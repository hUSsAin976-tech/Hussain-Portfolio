const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'portfolio.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      full_name TEXT NOT NULL,
      headline TEXT NOT NULL,
      hero_badge TEXT NOT NULL DEFAULT '',
      hero_heading TEXT NOT NULL DEFAULT '',
      hero_highlight TEXT NOT NULL DEFAULT '',
      hero_subtext TEXT NOT NULL DEFAULT '',
      biography TEXT NOT NULL DEFAULT '',
      introduction TEXT NOT NULL DEFAULT '',
      profile_image TEXT NOT NULL DEFAULT 'assets/hero-avatar.jpg',
      location TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      linkedin_url TEXT NOT NULL DEFAULT '',
      twitter_url TEXT NOT NULL DEFAULT '',
      website_url TEXT NOT NULL DEFAULT '',
      resume_url TEXT NOT NULL DEFAULT 'resume.html',
      cv_url TEXT NOT NULL DEFAULT 'cv.html',
      cta_primary_label TEXT NOT NULL DEFAULT 'My Projects',
      cta_primary_href TEXT NOT NULL DEFAULT '#projects',
      cta_secondary_label TEXT NOT NULL DEFAULT 'Contact',
      cta_secondary_href TEXT NOT NULL DEFAULT '#contact',
      contact_quote TEXT NOT NULL DEFAULT '',
      contact_subtext TEXT NOT NULL DEFAULT '',
      footer_left_title TEXT NOT NULL DEFAULT '',
      footer_left_sub TEXT NOT NULL DEFAULT '',
      footer_center_title TEXT NOT NULL DEFAULT '',
      footer_right_title TEXT NOT NULL DEFAULT '',
      footer_copyright TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      short_description TEXT NOT NULL DEFAULT '',
      detailed_description TEXT NOT NULL DEFAULT '',
      thumbnail TEXT NOT NULL DEFAULT '',
      images TEXT NOT NULL DEFAULT '[]',
      technologies TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT 'Machine Learning',
      badge_text TEXT NOT NULL DEFAULT '',
      meta_label TEXT NOT NULL DEFAULT '',
      stat_badge TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      live_url TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL DEFAULT '',
      completion_date TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      modal_data TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL,
      issue_date TEXT NOT NULL DEFAULT '',
      credential_id TEXT NOT NULL DEFAULT '',
      verification_url TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'AI & ML',
      group_name TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      pdf_url TEXT NOT NULL DEFAULT '',
      badge_label TEXT NOT NULL DEFAULT '',
      logo_type TEXT NOT NULL DEFAULT 'image',
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      media_url TEXT NOT NULL DEFAULT '',
      link_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      organization TEXT NOT NULL,
      role_subtitle TEXT NOT NULL DEFAULT '',
      employment_type TEXT NOT NULL DEFAULT 'Internship',
      tag_label TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      is_current INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL DEFAULT '',
      responsibilities TEXT NOT NULL DEFAULT '[]',
      technologies TEXT NOT NULL DEFAULT '[]',
      repo_url TEXT NOT NULL DEFAULT '',
      live_url TEXT NOT NULL DEFAULT '',
      project_modal_key TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS education (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      institution TEXT NOT NULL,
      degree TEXT NOT NULL,
      field_of_study TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL DEFAULT '',
      graduation_date TEXT NOT NULL DEFAULT '',
      grade TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      category_tag TEXT NOT NULL DEFAULT 'CORE',
      proficiency INTEGER NOT NULL DEFAULT 85,
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_system INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_slug TEXT NOT NULL DEFAULT 'home',
      section_key TEXT UNIQUE NOT NULL,
      section_type TEXT NOT NULL,
      title TEXT NOT NULL,
      badge TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      layout_variant TEXT NOT NULL DEFAULT 'default',
      nav_label TEXT NOT NULL DEFAULT '',
      show_in_nav INTEGER NOT NULL DEFAULT 1,
      is_visible INTEGER NOT NULL DEFAULT 1,
      is_system INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      config TEXT NOT NULL DEFAULT '{}',
      content TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS theme_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      draft_config TEXT NOT NULL,
      published_config TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      relative_path TEXT UNIQUE NOT NULL,
      mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      size_bytes INTEGER NOT NULL DEFAULT 0,
      folder TEXT NOT NULL DEFAULT 'uploads',
      alt_text TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      entity_label TEXT NOT NULL DEFAULT '',
      action TEXT NOT NULL,
      change_summary TEXT NOT NULL DEFAULT '',
      snapshot TEXT NOT NULL,
      created_by TEXT NOT NULL DEFAULT 'Admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_label TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL DEFAULT 'Admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      doc_type TEXT PRIMARY KEY CHECK (doc_type IN ('cv', 'resume')),
      draft_data TEXT NOT NULL,
      published_data TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      published_at TEXT
    );
  `);
}

function parseJsonSafe(str, fallback) {
  if (typeof str !== 'string') return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function logActivity(action, entityType, entityLabel = '', details = '', actor = 'Admin') {
  db.prepare(
    'INSERT INTO activity_logs (action, entity_type, entity_label, details, actor) VALUES (?, ?, ?, ?, ?)'
  ).run(action, entityType, entityLabel, details, actor);
}

function saveVersion(entityType, entityId, entityLabel, action, changeSummary, snapshotObj, actor = 'Admin') {
  db.prepare(
    `INSERT INTO versions (entity_type, entity_id, entity_label, action, change_summary, snapshot, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entityType,
    String(entityId),
    entityLabel || '',
    action,
    changeSummary || '',
    JSON.stringify(snapshotObj),
    actor
  );
}

module.exports = {
  db,
  DB_PATH,
  initSchema,
  parseJsonSafe,
  logActivity,
  saveVersion,
};
