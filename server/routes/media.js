const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { db, logActivity } = require('../db');
const { indexExistingMedia } = require('../seed');

const router = express.Router();
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const UPLOADS_DIR = path.join(ROOT_DIR, 'assets', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
]);

const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.pdf']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = String(req.body.folder || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '') || 'uploads';
    const dest = path.join(UPLOADS_DIR, folder === 'uploads' ? '' : folder);
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60) || 'file';
    cb(null, `${base}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Unsupported file type. Allowed: PNG, JPG, WEBP, GIF, SVG, PDF.'));
    }
    cb(null, true);
  },
});

// List media with optional folder, type, search
router.get('/', (req, res) => {
  indexExistingMedia();
  const { folder, type, search } = req.query;
  const conditions = [];
  const params = [];

  if (folder && folder !== 'all') {
    conditions.push('folder = ?');
    params.push(folder);
  }
  if (type === 'image') {
    conditions.push("mime_type LIKE 'image/%'");
  } else if (type === 'pdf') {
    conditions.push("mime_type = 'application/pdf'");
  }
  if (search) {
    conditions.push('(filename LIKE ? OR original_name LIKE ? OR alt_text LIKE ? OR relative_path LIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q, q);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const items = db.prepare(`SELECT * FROM media ${where} ORDER BY created_at DESC, id DESC`).all(...params);
  const folders = db.prepare('SELECT DISTINCT folder FROM media ORDER BY folder ASC').all().map((r) => r.folder);

  return res.json({ items, folders });
});

// Upload file
router.post('/upload', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const folder = String(req.body.folder || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '') || 'uploads';
    const relPath = path.relative(ROOT_DIR, req.file.path).split(path.sep).join('/');
    const altText = req.body.alt_text || req.file.originalname.replace(/\.[^.]+$/, '');

    const result = db
      .prepare(
        `INSERT INTO media (filename, original_name, relative_path, mime_type, size_bytes, folder, alt_text)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.file.filename,
        req.file.originalname,
        relPath,
        req.file.mimetype,
        req.file.size,
        folder,
        altText
      );

    const created = db.prepare('SELECT * FROM media WHERE id = ?').get(result.lastInsertRowid);
    logActivity('upload', 'media', req.file.originalname, `Uploaded to ${relPath}`, req.user?.name || 'Admin');
    return res.status(201).json({ item: created });
  });
});

// Rename / update metadata
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const item = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  if (!item) return res.status(404).json({ error: 'Media item not found' });

  const { original_name, alt_text, folder } = req.body;
  db.prepare('UPDATE media SET original_name = ?, alt_text = ?, folder = ? WHERE id = ?').run(
    original_name ?? item.original_name,
    alt_text ?? item.alt_text,
    folder ?? item.folder,
    id
  );

  const updated = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  logActivity('update', 'media', updated.original_name, 'Updated media metadata', req.user?.name || 'Admin');
  return res.json({ item: updated });
});

// Delete media item (only removes physical file if inside assets/uploads)
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const item = db.prepare('SELECT * FROM media WHERE id = ?').get(id);
  if (!item) return res.status(404).json({ error: 'Media item not found' });

  const absPath = path.resolve(ROOT_DIR, item.relative_path);
  if (absPath.startsWith(UPLOADS_DIR) && fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
  }
  db.prepare('DELETE FROM media WHERE id = ?').run(id);
  logActivity('delete', 'media', item.original_name, `Removed ${item.relative_path}`, req.user?.name || 'Admin');
  return res.json({ ok: true });
});

module.exports = router;
