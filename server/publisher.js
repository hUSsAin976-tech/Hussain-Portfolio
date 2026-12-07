const fs = require('fs');
const path = require('path');
const { db, parseJsonSafe, saveVersion, logActivity } = require('./db');
const { DEFAULT_THEME } = require('./seed');

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLISHED_JSON_PATH = path.join(ROOT_DIR, 'data', 'portfolio-published.json');

function buildPortfolioPayload({ includeDrafts = false } = {}) {
  const statusClause = includeDrafts ? "status != 'archived'" : "status = 'published'";

  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get() || {};

  const projects = db
    .prepare(`SELECT * FROM projects WHERE ${statusClause} ORDER BY sort_order ASC, id ASC`)
    .all()
    .map((p) => ({
      ...p,
      is_featured: Boolean(p.is_featured),
      images: parseJsonSafe(p.images, []),
      technologies: parseJsonSafe(p.technologies, []),
      modal_data: parseJsonSafe(p.modal_data, {}),
    }));

  const certificates = db
    .prepare(`SELECT * FROM certificates WHERE ${statusClause} ORDER BY sort_order ASC, id ASC`)
    .all();

  const achievements = db
    .prepare(`SELECT * FROM achievements WHERE ${statusClause} ORDER BY sort_order ASC, id ASC`)
    .all();

  const experiences = db
    .prepare(`SELECT * FROM experiences WHERE ${statusClause} ORDER BY sort_order ASC, id ASC`)
    .all()
    .map((e) => ({
      ...e,
      is_current: Boolean(e.is_current),
      responsibilities: parseJsonSafe(e.responsibilities, []),
      technologies: parseJsonSafe(e.technologies, []),
    }));

  const education = db
    .prepare(`SELECT * FROM education WHERE ${statusClause} ORDER BY sort_order ASC, id ASC`)
    .all();

  const skills = db
    .prepare(
      includeDrafts
        ? 'SELECT * FROM skills ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM skills WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'
    )
    .all()
    .map((s) => ({ ...s, is_visible: Boolean(s.is_visible) }));

  const sections = db
    .prepare(`SELECT * FROM sections WHERE page_slug = 'home' ${includeDrafts ? '' : "AND status = 'published'"} ORDER BY sort_order ASC, id ASC`)
    .all()
    .map((s) => ({
      ...s,
      show_in_nav: Boolean(s.show_in_nav),
      is_visible: Boolean(s.is_visible),
      is_system: Boolean(s.is_system),
      config: parseJsonSafe(s.config, {}),
      content: parseJsonSafe(s.content, {}),
    }));

  const themeRow = db.prepare('SELECT * FROM theme_settings WHERE id = 1').get();
  const theme = themeRow
    ? parseJsonSafe(includeDrafts ? themeRow.draft_config : themeRow.published_config, DEFAULT_THEME)
    : DEFAULT_THEME;

  const docRows = db.prepare('SELECT * FROM documents').all();
  const documents = {};
  for (const row of docRows) {
    documents[row.doc_type] = parseJsonSafe(includeDrafts ? row.draft_data : row.published_data, null);
  }

  return {
    generated_at: new Date().toISOString(),
    mode: includeDrafts ? 'preview' : 'published',
    profile,
    theme,
    sections,
    projects,
    certificates,
    achievements,
    experiences,
    education,
    skills,
    documents,
  };
}

function syncPublishedJson() {
  const dir = path.dirname(PUBLISHED_JSON_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const payload = buildPortfolioPayload({ includeDrafts: false });
  fs.writeFileSync(PUBLISHED_JSON_PATH, JSON.stringify(payload, null, 2), 'utf-8');
  return payload;
}

function publishAll(actor = 'Admin') {
  const themeRow = db.prepare('SELECT * FROM theme_settings WHERE id = 1').get();
  if (themeRow) {
    db.prepare(`UPDATE theme_settings SET published_config = draft_config, published_at = datetime('now'), updated_at = datetime('now') WHERE id = 1`).run();
    saveVersion('theme', '1', 'Portfolio Theme', 'publish', 'Published theme configuration', parseJsonSafe(themeRow.draft_config, DEFAULT_THEME), actor);
  }
  const payload = syncPublishedJson();
  saveVersion('portfolio', 'snapshot', 'Full Portfolio Publish', 'publish', 'Published full portfolio snapshot to live site', {
    projectsCount: payload.projects.length,
    certificatesCount: payload.certificates.length,
    sectionsCount: payload.sections.filter((s) => s.is_visible).length,
    theme: payload.theme,
  }, actor);
  logActivity('publish', 'portfolio', 'Live Portfolio', 'Synced published portfolio snapshot to live site & static JSON', actor);
  return payload;
}

module.exports = {
  PUBLISHED_JSON_PATH,
  buildPortfolioPayload,
  syncPublishedJson,
  publishAll,
};
