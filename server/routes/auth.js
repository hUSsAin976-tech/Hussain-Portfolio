const express = require('express');
const { z } = require('zod');
const { db, logActivity } = require('../db');
const { COOKIE_NAME, verifyPassword, hashPassword, signToken, requireAuth } = require('../auth');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid email and password are required.' });
  }

  const { email, password } = parsed.data;
  const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signToken(user);
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  logActivity('login', 'auth', user.email, 'Administrator signed into CMS dashboard', user.name);

  return res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  return res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, email, name, role, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(401).json({ error: 'User not found' });
  return res.json({ user });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

router.put('/account', requireAuth, (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }
  const { currentPassword, newPassword, name, email } = parsed.data;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const nextName = name || user.name;
  const nextEmail = email || user.email;
  db.prepare(
    `UPDATE users SET name = ?, email = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextName, nextEmail, hashPassword(newPassword), user.id);

  logActivity('update', 'auth', nextEmail, 'Updated administrator account credentials', nextName);
  return res.json({ ok: true, user: { id: user.id, name: nextName, email: nextEmail, role: user.role } });
});

module.exports = router;
