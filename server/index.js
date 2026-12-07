const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const { initSchema } = require('./db');
const { seedDatabase } = require('./seed');
const { syncPublishedJson } = require('./publisher');
const { requireAuth } = require('./auth');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const mediaRoutes = require('./routes/media');
const aiRoutes = require('./routes/ai');

// Initialize SQLite schema, seed real portfolio data, and ensure static published JSON exists
initSchema();
seedDatabase();
syncPublishedJson();

const app = express();
const PORT = Number(process.env.PORT || 4000);
app.set('trust proxy', 1);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : []),
];

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', requireAuth, adminRoutes);
app.use('/api/admin/media', requireAuth, mediaRoutes);
app.use('/api/admin/ai', requireAuth, aiRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Serve built Admin Dashboard at /admin
const ADMIN_DIST = path.join(ROOT_DIR, 'admin');
if (fs.existsSync(ADMIN_DIST)) {
  app.use('/admin', express.static(ADMIN_DIST));
  app.get('/admin/*', (req, res) => {
    res.sendFile(path.join(ADMIN_DIST, 'index.html'));
  });
}

// Serve the Public Portfolio (index.html, style.css, script.js, assets, Anthropic certification, data, resume.html, cv.html)
app.use(
  express.static(ROOT_DIR, {
    index: 'index.html',
    dotfiles: 'ignore',
  })
);

// JSON error handler for API routes
app.use('/api', (err, req, res, next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Portfolio + CMS Server running at http://localhost:${PORT}`);
  console.log(`   Public Portfolio : http://localhost:${PORT}/`);
  console.log(`   Admin Dashboard  : http://localhost:${PORT}/admin`);
  console.log(`   Public API       : http://localhost:${PORT}/api/public/portfolio\n`);
});
