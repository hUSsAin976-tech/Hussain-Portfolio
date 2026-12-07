const express = require('express');
const path = require('path');
const { execFileSync } = require('child_process');
const { z } = require('zod');
const { db, parseJsonSafe, logActivity, saveVersion } = require('../db');
const { DEFAULT_THEME } = require('../seed');
const { syncPublishedJson, publishAll } = require('../publisher');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const router = express.Router();

function actorName(req) {
  return req.user?.name || req.user?.email || 'Admin';
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function maybeSync(status) {
  if (status === 'published') {
    syncPublishedJson();
  }
}

// ============================================================================
// OVERVIEW & ANALYTICS
// ============================================================================
router.get('/overview', (req, res) => {
  const totalProjects = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  const publishedProjects = db.prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'published'").get().c;
  const draftProjects = db.prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'draft'").get().c;

  const totalCertificates = db.prepare('SELECT COUNT(*) as c FROM certificates').get().c;
  const publishedCertificates = db.prepare("SELECT COUNT(*) as c FROM certificates WHERE status = 'published'").get().c;
  const draftCertificates = db.prepare("SELECT COUNT(*) as c FROM certificates WHERE status = 'draft'").get().c;

  const totalAchievements = db.prepare('SELECT COUNT(*) as c FROM achievements').get().c;
  const totalSkills = db.prepare('SELECT COUNT(*) as c FROM skills').get().c;
  const visibleSkills = db.prepare('SELECT COUNT(*) as c FROM skills WHERE is_visible = 1').get().c;

  const totalExperiences = db.prepare('SELECT COUNT(*) as c FROM experiences').get().c;
  const totalEducation = db.prepare('SELECT COUNT(*) as c FROM education').get().c;
  const totalMedia = db.prepare('SELECT COUNT(*) as c FROM media').get().c;

  const totalSections = db.prepare('SELECT COUNT(*) as c FROM sections').get().c;
  const publishedSections = db.prepare("SELECT COUNT(*) as c FROM sections WHERE is_visible = 1 AND status = 'published'").get().c;

  const draftExperiences = db.prepare("SELECT COUNT(*) as c FROM experiences WHERE status = 'draft'").get().c;
  const draftEducation = db.prepare("SELECT COUNT(*) as c FROM education WHERE status = 'draft'").get().c;
  const draftAchievements = db.prepare("SELECT COUNT(*) as c FROM achievements WHERE status = 'draft'").get().c;
  const draftSections = db.prepare("SELECT COUNT(*) as c FROM sections WHERE status = 'draft'").get().c;

  const draftContent = draftProjects + draftCertificates + draftExperiences + draftEducation + draftAchievements + draftSections;

  const recentProjects = db
    .prepare('SELECT id, slug, title, category, status, is_featured, thumbnail, updated_at FROM projects ORDER BY updated_at DESC, id DESC LIMIT 5')
    .all()
    .map((p) => ({ ...p, is_featured: Boolean(p.is_featured) }));

  const recentCertificates = db
    .prepare('SELECT id, title, issuer, issue_date, status, category, group_name, image_url, updated_at FROM certificates ORDER BY updated_at DESC, id DESC LIMIT 5')
    .all();

  const recentActivity = db
    .prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 12')
    .all();

  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get() || {};
  const themeRow = db.prepare('SELECT * FROM theme_settings WHERE id = 1').get();
  const hasUnpublishedTheme = themeRow ? themeRow.draft_config !== themeRow.published_config : false;

  // Portfolio completion checklist (real metrics)
  const completionChecks = [
    { key: 'profile', label: 'Profile & Hero Identity', done: Boolean(profile.full_name && profile.headline && profile.email) },
    { key: 'avatar', label: 'Profile / Hero Image', done: Boolean(profile.profile_image) },
    { key: 'projects', label: 'At least 3 Published Projects', done: publishedProjects >= 3 },
    { key: 'certificates', label: 'Verified Certificates', done: publishedCertificates >= 1 },
    { key: 'experience', label: 'Work Experience', done: totalExperiences >= 1 },
    { key: 'education', label: 'Education Details', done: totalEducation >= 1 },
    { key: 'skills', label: 'Skills & Technical Stack', done: visibleSkills >= 5 },
    { key: 'socials', label: 'GitHub & LinkedIn Connected', done: Boolean(profile.github_url && profile.linkedin_url) },
  ];
  const completionScore = Math.round(
    (completionChecks.filter((c) => c.done).length / completionChecks.length) * 100
  );

  return res.json({
    stats: {
      totalProjects,
      publishedProjects,
      totalCertificates,
      publishedCertificates,
      totalAchievements,
      totalSkills,
      visibleSkills,
      totalExperiences,
      totalEducation,
      totalMedia,
      totalSections,
      publishedSections,
      draftContent,
      hasUnpublishedTheme,
      lastPublishedAt: themeRow?.published_at || null,
    },
    completion: {
      score: completionScore,
      checks: completionChecks,
    },
    recentProjects,
    recentCertificates,
    recentActivity,
  });
});

// ============================================================================
// GLOBAL SEARCH
// ============================================================================
router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ results: [] });
  const like = `%${q}%`;

  const projects = db
    .prepare('SELECT id, title, category as subtitle, status FROM projects WHERE title LIKE ? OR short_description LIKE ? OR category LIKE ? OR technologies LIKE ? LIMIT 6')
    .all(like, like, like, like)
    .map((r) => ({ ...r, type: 'project', route: '/projects' }));

  const certificates = db
    .prepare('SELECT id, title, issuer as subtitle, status FROM certificates WHERE title LIKE ? OR issuer LIKE ? OR category LIKE ? LIMIT 6')
    .all(like, like, like)
    .map((r) => ({ ...r, type: 'certificate', route: '/certificates' }));

  const experiences = db
    .prepare('SELECT id, title, organization as subtitle, status FROM experiences WHERE title LIKE ? OR organization LIKE ? OR description LIKE ? LIMIT 5')
    .all(like, like, like)
    .map((r) => ({ ...r, type: 'experience', route: '/experience' }));

  const skills = db
    .prepare("SELECT id, name as title, category as subtitle, CASE WHEN is_visible=1 THEN 'published' ELSE 'draft' END as status FROM skills WHERE name LIKE ? OR category LIKE ? LIMIT 5")
    .all(like, like)
    .map((r) => ({ ...r, type: 'skill', route: '/skills' }));

  const sections = db
    .prepare('SELECT id, title, section_type as subtitle, status FROM sections WHERE title LIKE ? OR section_key LIKE ? OR description LIKE ? LIMIT 5')
    .all(like, like, like)
    .map((r) => ({ ...r, type: 'section', route: '/sections' }));

  const media = db
    .prepare("SELECT id, original_name as title, relative_path as subtitle, 'published' as status FROM media WHERE original_name LIKE ? OR alt_text LIKE ? LIMIT 5")
    .all(like, like)
    .map((r) => ({ ...r, type: 'media', route: '/media' }));

  return res.json({
    results: [...projects, ...certificates, ...experiences, ...skills, ...sections, ...media],
  });
});

// ============================================================================
// PROFILE / ABOUT
// ============================================================================
router.get('/profile', (req, res) => {
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  return res.json({ profile });
});

router.put('/profile', (req, res) => {
  const existing = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  if (!existing) return res.status(404).json({ error: 'Profile not found' });

  const fields = [
    'full_name', 'headline', 'hero_badge', 'hero_heading', 'hero_highlight', 'hero_subtext',
    'biography', 'introduction', 'profile_image', 'location', 'email',
    'github_url', 'linkedin_url', 'twitter_url', 'website_url', 'resume_url', 'cv_url',
    'cta_primary_label', 'cta_primary_href', 'cta_secondary_label', 'cta_secondary_href',
    'contact_quote', 'contact_subtext',
    'footer_left_title', 'footer_left_sub', 'footer_center_title', 'footer_right_title', 'footer_copyright',
    'status',
  ];

  const next = { ...existing };
  const changedFields = [];
  for (const f of fields) {
    if (req.body[f] !== undefined && req.body[f] !== existing[f]) {
      next[f] = req.body[f];
      changedFields.push(f);
    }
  }

  saveVersion('profile', '1', existing.full_name, 'update', `Updated profile (${changedFields.join(', ') || 'saved'})`, existing, actorName(req));

  const setClause = fields.map((f) => `${f} = ?`).join(', ');
  db.prepare(`UPDATE profile SET ${setClause}, updated_at = datetime('now') WHERE id = 1`).run(
    ...fields.map((f) => next[f] ?? '')
  );

  const updated = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  logActivity('update', 'profile', updated.full_name, `Updated ${changedFields.length} profile field(s)`, actorName(req));
  syncPublishedJson();
  return res.json({ profile: updated });
});

// ============================================================================
// PROJECTS CRUD
// ============================================================================
const projectSchema = z.object({
  title: z.string().min(1, 'Project title is required'),
  slug: z.string().optional(),
  short_description: z.string().default(''),
  detailed_description: z.string().default(''),
  thumbnail: z.string().default(''),
  images: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  category: z.string().default('Machine Learning'),
  badge_text: z.string().default(''),
  meta_label: z.string().default(''),
  stat_badge: z.string().default(''),
  github_url: z.string().default(''),
  live_url: z.string().default(''),
  start_date: z.string().default(''),
  completion_date: z.string().default(''),
  is_featured: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'unpublished']).default('draft'),
  modal_data: z.record(z.any()).default({}),
});

function formatProject(p) {
  return {
    ...p,
    is_featured: Boolean(p.is_featured),
    images: parseJsonSafe(p.images, []),
    technologies: parseJsonSafe(p.technologies, []),
    modal_data: parseJsonSafe(p.modal_data, {}),
  };
}

router.get('/projects', (req, res) => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id DESC').all();
  return res.json({ items: rows.map(formatProject) });
});

router.post('/projects', (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
  }
  const d = parsed.data;
  let slug = d.slug ? slugify(d.slug) : slugify(d.title);
  if (db.prepare('SELECT id FROM projects WHERE slug = ?').get(slug)) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM projects').get().m;

  const result = db.prepare(`
    INSERT INTO projects (
      slug, title, short_description, detailed_description, thumbnail, images,
      technologies, category, badge_text, meta_label, stat_badge,
      github_url, live_url, start_date, completion_date, is_featured, status, sort_order, modal_data
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug, d.title, d.short_description, d.detailed_description, d.thumbnail,
    JSON.stringify(d.images), JSON.stringify(d.technologies), d.category,
    d.badge_text || d.category.toUpperCase(), d.meta_label, d.stat_badge,
    d.github_url, d.live_url, d.start_date, d.completion_date,
    d.is_featured ? 1 : 0, d.status, maxOrder + 1, JSON.stringify(d.modal_data)
  );

  const created = formatProject(db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid));
  saveVersion('project', created.id, created.title, 'create', `Created project (${created.status})`, created, actorName(req));
  logActivity('create', 'project', created.title, `Status: ${created.status}`, actorName(req));
  maybeSync(created.status);
  return res.status(201).json({ item: created });
});

router.put('/projects/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  const prevFormatted = formatProject(existing);
  const parsed = projectSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
  }
  const d = { ...prevFormatted, ...parsed.data };

  saveVersion('project', id, prevFormatted.title, 'update', `Updated project (${d.status})`, prevFormatted, actorName(req));

  db.prepare(`
    UPDATE projects SET
      title = ?, short_description = ?, detailed_description = ?, thumbnail = ?, images = ?,
      technologies = ?, category = ?, badge_text = ?, meta_label = ?, stat_badge = ?,
      github_url = ?, live_url = ?, start_date = ?, completion_date = ?,
      is_featured = ?, status = ?, modal_data = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.title, d.short_description, d.detailed_description, d.thumbnail,
    JSON.stringify(d.images), JSON.stringify(d.technologies), d.category,
    d.badge_text, d.meta_label, d.stat_badge, d.github_url, d.live_url,
    d.start_date, d.completion_date, d.is_featured ? 1 : 0, d.status,
    JSON.stringify(d.modal_data), id
  );

  const updated = formatProject(db.prepare('SELECT * FROM projects WHERE id = ?').get(id));
  logActivity('update', 'project', updated.title, `Status: ${updated.status}`, actorName(req));
  syncPublishedJson();
  return res.json({ item: updated });
});

router.delete('/projects/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  saveVersion('project', id, existing.title, 'delete', 'Deleted project', formatProject(existing), actorName(req));
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  logActivity('delete', 'project', existing.title, 'Removed project', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

router.patch('/projects/reorder', (req, res) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds)) return res.status(400).json({ error: 'orderedIds array required' });
  const stmt = db.prepare('UPDATE projects SET sort_order = ? WHERE id = ?');
  orderedIds.forEach((id, idx) => stmt.run(idx + 1, Number(id)));
  logActivity('reorder', 'project', 'Projects', 'Updated project display order', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// CERTIFICATES CRUD
// ============================================================================
const certSchema = z.object({
  title: z.string().min(1, 'Certificate title is required'),
  issuer: z.string().min(1, 'Issuing organization is required'),
  issue_date: z.string().default(''),
  credential_id: z.string().default(''),
  verification_url: z.string().default(''),
  description: z.string().default(''),
  category: z.string().default('AI & ML'),
  group_name: z.string().default(''),
  image_url: z.string().default(''),
  pdf_url: z.string().default(''),
  badge_label: z.string().default(''),
  logo_type: z.string().default('image'),
  status: z.enum(['draft', 'published', 'unpublished']).default('draft'),
});

router.get('/certificates', (req, res) => {
  const items = db.prepare('SELECT * FROM certificates ORDER BY sort_order ASC, id DESC').all();
  return res.json({ items });
});

router.post('/certificates', (req, res) => {
  const parsed = certSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid certificate' });
  const d = parsed.data;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM certificates').get().m;

  const result = db.prepare(`
    INSERT INTO certificates (
      title, issuer, issue_date, credential_id, verification_url, description,
      category, group_name, image_url, pdf_url, badge_label, logo_type, status, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    d.title, d.issuer, d.issue_date, d.credential_id, d.verification_url, d.description,
    d.category, d.group_name, d.image_url, d.pdf_url, d.badge_label, d.logo_type, d.status, maxOrder + 1
  );

  const created = db.prepare('SELECT * FROM certificates WHERE id = ?').get(result.lastInsertRowid);
  saveVersion('certificate', created.id, created.title, 'create', `Created certificate (${created.status})`, created, actorName(req));
  logActivity('create', 'certificate', created.title, `Issuer: ${created.issuer}`, actorName(req));
  maybeSync(created.status);
  return res.status(201).json({ item: created });
});

router.put('/certificates/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM certificates WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Certificate not found' });

  const parsed = certSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid certificate' });
  const d = { ...existing, ...parsed.data };

  saveVersion('certificate', id, existing.title, 'update', `Updated certificate (${d.status})`, existing, actorName(req));

  db.prepare(`
    UPDATE certificates SET
      title = ?, issuer = ?, issue_date = ?, credential_id = ?, verification_url = ?,
      description = ?, category = ?, group_name = ?, image_url = ?, pdf_url = ?,
      badge_label = ?, logo_type = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.title, d.issuer, d.issue_date, d.credential_id, d.verification_url,
    d.description, d.category, d.group_name, d.image_url, d.pdf_url,
    d.badge_label, d.logo_type, d.status, id
  );

  const updated = db.prepare('SELECT * FROM certificates WHERE id = ?').get(id);
  logActivity('update', 'certificate', updated.title, `Status: ${updated.status}`, actorName(req));
  syncPublishedJson();
  return res.json({ item: updated });
});

router.delete('/certificates/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM certificates WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Certificate not found' });

  saveVersion('certificate', id, existing.title, 'delete', 'Deleted certificate', existing, actorName(req));
  db.prepare('DELETE FROM certificates WHERE id = ?').run(id);
  logActivity('delete', 'certificate', existing.title, 'Removed certificate', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// ACHIEVEMENTS CRUD
// ============================================================================
const achSchema = z.object({
  title: z.string().min(1, 'Achievement title is required'),
  issuer: z.string().default(''),
  date: z.string().default(''),
  description: z.string().default(''),
  media_url: z.string().default(''),
  link_url: z.string().default(''),
  status: z.enum(['draft', 'published', 'unpublished']).default('published'),
});

router.get('/achievements', (req, res) => {
  const items = db.prepare('SELECT * FROM achievements ORDER BY sort_order ASC, id DESC').all();
  return res.json({ items });
});

router.post('/achievements', (req, res) => {
  const parsed = achSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid achievement' });
  const d = parsed.data;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM achievements').get().m;
  const result = db.prepare(`
    INSERT INTO achievements (title, issuer, date, description, media_url, link_url, status, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(d.title, d.issuer, d.date, d.description, d.media_url, d.link_url, d.status, maxOrder + 1);
  const created = db.prepare('SELECT * FROM achievements WHERE id = ?').get(result.lastInsertRowid);
  logActivity('create', 'achievement', created.title, created.issuer, actorName(req));
  syncPublishedJson();
  return res.status(201).json({ item: created });
});

router.put('/achievements/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Achievement not found' });
  const d = { ...existing, ...req.body };
  db.prepare(`
    UPDATE achievements SET title = ?, issuer = ?, date = ?, description = ?, media_url = ?, link_url = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(d.title, d.issuer, d.date, d.description, d.media_url, d.link_url, d.status, id);
  const updated = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
  logActivity('update', 'achievement', updated.title, `Status: ${updated.status}`, actorName(req));
  syncPublishedJson();
  return res.json({ item: updated });
});

router.delete('/achievements/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM achievements WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Achievement not found' });
  db.prepare('DELETE FROM achievements WHERE id = ?').run(id);
  logActivity('delete', 'achievement', existing.title, 'Removed achievement', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// EXPERIENCE CRUD
// ============================================================================
function formatExperience(e) {
  return {
    ...e,
    is_current: Boolean(e.is_current),
    responsibilities: parseJsonSafe(e.responsibilities, []),
    technologies: parseJsonSafe(e.technologies, []),
  };
}

router.get('/experiences', (req, res) => {
  const items = db.prepare('SELECT * FROM experiences ORDER BY sort_order ASC, id DESC').all().map(formatExperience);
  return res.json({ items });
});

router.post('/experiences', (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.organization) return res.status(400).json({ error: 'Title and organization are required' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM experiences').get().m;
  const result = db.prepare(`
    INSERT INTO experiences (
      title, organization, role_subtitle, employment_type, tag_label,
      start_date, end_date, is_current, description, responsibilities, technologies,
      repo_url, live_url, project_modal_key, status, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.title, b.organization, b.role_subtitle || `${b.organization} · ${b.employment_type || 'Experience'}`,
    b.employment_type || 'Internship', b.tag_label || (b.employment_type || 'EXPERIENCE').toUpperCase(),
    b.start_date || '', b.end_date || '', b.is_current ? 1 : 0, b.description || '',
    JSON.stringify(Array.isArray(b.responsibilities) ? b.responsibilities : []),
    JSON.stringify(Array.isArray(b.technologies) ? b.technologies : []),
    b.repo_url || '', b.live_url || '', b.project_modal_key || '', b.status || 'published', maxOrder + 1
  );
  const created = formatExperience(db.prepare('SELECT * FROM experiences WHERE id = ?').get(result.lastInsertRowid));
  logActivity('create', 'experience', created.title, created.organization, actorName(req));
  syncPublishedJson();
  return res.status(201).json({ item: created });
});

router.put('/experiences/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM experiences WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Experience not found' });
  const d = { ...formatExperience(existing), ...req.body };
  db.prepare(`
    UPDATE experiences SET
      title = ?, organization = ?, role_subtitle = ?, employment_type = ?, tag_label = ?,
      start_date = ?, end_date = ?, is_current = ?, description = ?, responsibilities = ?,
      technologies = ?, repo_url = ?, live_url = ?, project_modal_key = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.title, d.organization, d.role_subtitle, d.employment_type, d.tag_label,
    d.start_date, d.end_date, d.is_current ? 1 : 0, d.description,
    JSON.stringify(d.responsibilities || []), JSON.stringify(d.technologies || []),
    d.repo_url || '', d.live_url || '', d.project_modal_key || '', d.status || 'published', id
  );
  const updated = formatExperience(db.prepare('SELECT * FROM experiences WHERE id = ?').get(id));
  logActivity('update', 'experience', updated.title, updated.organization, actorName(req));
  syncPublishedJson();
  return res.json({ item: updated });
});

router.delete('/experiences/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM experiences WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Experience not found' });
  db.prepare('DELETE FROM experiences WHERE id = ?').run(id);
  logActivity('delete', 'experience', existing.title, 'Removed experience', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// EDUCATION CRUD
// ============================================================================
router.get('/education', (req, res) => {
  const items = db.prepare('SELECT * FROM education ORDER BY sort_order ASC, id DESC').all();
  return res.json({ items });
});

router.post('/education', (req, res) => {
  const b = req.body || {};
  if (!b.institution || !b.degree) return res.status(400).json({ error: 'Institution and degree are required' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM education').get().m;
  const result = db.prepare(`
    INSERT INTO education (institution, degree, field_of_study, start_date, graduation_date, grade, description, status, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    b.institution, b.degree, b.field_of_study || '', b.start_date || '', b.graduation_date || '',
    b.grade || '', b.description || '', b.status || 'published', maxOrder + 1
  );
  const created = db.prepare('SELECT * FROM education WHERE id = ?').get(result.lastInsertRowid);
  logActivity('create', 'education', created.degree, created.institution, actorName(req));
  syncPublishedJson();
  return res.status(201).json({ item: created });
});

router.put('/education/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM education WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Education entry not found' });
  const d = { ...existing, ...req.body };
  db.prepare(`
    UPDATE education SET institution = ?, degree = ?, field_of_study = ?, start_date = ?, graduation_date = ?, grade = ?, description = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(d.institution, d.degree, d.field_of_study, d.start_date, d.graduation_date, d.grade, d.description, d.status, id);
  const updated = db.prepare('SELECT * FROM education WHERE id = ?').get(id);
  logActivity('update', 'education', updated.degree, updated.institution, actorName(req));
  syncPublishedJson();
  return res.json({ item: updated });
});

router.delete('/education/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM education WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Education entry not found' });
  db.prepare('DELETE FROM education WHERE id = ?').run(id);
  logActivity('delete', 'education', existing.degree, 'Removed education entry', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// SKILLS CRUD
// ============================================================================
router.get('/skills', (req, res) => {
  const items = db.prepare('SELECT * FROM skills ORDER BY sort_order ASC, id ASC').all().map((s) => ({
    ...s,
    is_visible: Boolean(s.is_visible),
  }));
  return res.json({ items });
});

router.post('/skills', (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.category) return res.status(400).json({ error: 'Skill name and category are required' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM skills').get().m;
  const result = db.prepare(`
    INSERT INTO skills (name, category, category_tag, proficiency, is_visible, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    b.name.trim(),
    b.category.trim().toUpperCase(),
    (b.category_tag || 'CORE').trim().toUpperCase(),
    Number(b.proficiency ?? 85),
    b.is_visible === false ? 0 : 1,
    maxOrder + 1
  );
  const created = db.prepare('SELECT * FROM skills WHERE id = ?').get(result.lastInsertRowid);
  logActivity('create', 'skill', created.name, created.category, actorName(req));
  syncPublishedJson();
  return res.status(201).json({ item: { ...created, is_visible: Boolean(created.is_visible) } });
});

router.put('/skills/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM skills WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Skill not found' });
  const d = { ...existing, ...req.body };
  db.prepare(`
    UPDATE skills SET name = ?, category = ?, category_tag = ?, proficiency = ?, is_visible = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.name,
    String(d.category).toUpperCase(),
    String(d.category_tag || 'CORE').toUpperCase(),
    Number(d.proficiency ?? 85),
    d.is_visible ? 1 : 0,
    id
  );
  const updated = db.prepare('SELECT * FROM skills WHERE id = ?').get(id);
  logActivity('update', 'skill', updated.name, updated.category, actorName(req));
  syncPublishedJson();
  return res.json({ item: { ...updated, is_visible: Boolean(updated.is_visible) } });
});

router.delete('/skills/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM skills WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Skill not found' });
  db.prepare('DELETE FROM skills WHERE id = ?').run(id);
  logActivity('delete', 'skill', existing.name, 'Removed skill', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// PAGES & DYNAMIC SECTIONS REGISTRY
// ============================================================================
function formatSection(s) {
  return {
    ...s,
    show_in_nav: Boolean(s.show_in_nav),
    is_visible: Boolean(s.is_visible),
    is_system: Boolean(s.is_system),
    config: parseJsonSafe(s.config, {}),
    content: parseJsonSafe(s.content, {}),
  };
}

router.get('/pages', (req, res) => {
  const pages = db.prepare('SELECT * FROM pages ORDER BY id ASC').all();
  const sections = db.prepare('SELECT * FROM sections ORDER BY sort_order ASC, id ASC').all().map(formatSection);
  return res.json({ pages, sections });
});

router.get('/sections', (req, res) => {
  const items = db.prepare('SELECT * FROM sections ORDER BY sort_order ASC, id ASC').all().map(formatSection);
  return res.json({ items });
});

router.post('/sections', (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Section title is required' });
  let key = b.section_key ? slugify(b.section_key) : slugify(b.title);
  if (db.prepare('SELECT id FROM sections WHERE section_key = ?').get(key)) {
    key = `${key}-${Date.now().toString().slice(-4)}`;
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM sections').get().m;

  const result = db.prepare(`
    INSERT INTO sections (
      page_slug, section_key, section_type, title, badge, description,
      layout_variant, nav_label, show_in_nav, is_visible, is_system, sort_order, config, content, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
  `).run(
    b.page_slug || 'home',
    key,
    b.section_type || 'custom-cards',
    b.title,
    b.badge || 'SECTION',
    b.description || '',
    b.layout_variant || 'cards',
    b.nav_label || b.title,
    b.show_in_nav === false ? 0 : 1,
    b.is_visible === false ? 0 : 1,
    maxOrder + 1,
    JSON.stringify(b.config || {}),
    JSON.stringify(b.content || { items: [] }),
    b.status || 'published'
  );

  const created = formatSection(db.prepare('SELECT * FROM sections WHERE id = ?').get(result.lastInsertRowid));
  saveVersion('section', created.id, created.title, 'create', `Created custom section (${created.section_type})`, created, actorName(req));
  logActivity('create', 'section', created.title, `Template: ${created.section_type}`, actorName(req));
  syncPublishedJson();
  return res.status(201).json({ item: created });
});

router.put('/sections/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM sections WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Section not found' });

  const prev = formatSection(existing);
  const d = { ...prev, ...req.body };

  saveVersion('section', id, prev.title, 'update', `Updated section configuration`, prev, actorName(req));

  db.prepare(`
    UPDATE sections SET
      title = ?, badge = ?, description = ?, section_type = ?, layout_variant = ?,
      nav_label = ?, show_in_nav = ?, is_visible = ?, config = ?, content = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.title, d.badge, d.description, d.section_type, d.layout_variant,
    d.nav_label, d.show_in_nav ? 1 : 0, d.is_visible ? 1 : 0,
    JSON.stringify(d.config || {}), JSON.stringify(d.content || {}), d.status || 'published', id
  );

  const updated = formatSection(db.prepare('SELECT * FROM sections WHERE id = ?').get(id));
  logActivity('update', 'section', updated.title, `Visible: ${updated.is_visible}`, actorName(req));
  syncPublishedJson();
  return res.json({ item: updated });
});

router.delete('/sections/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM sections WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Section not found' });
  if (existing.is_system) {
    return res.status(400).json({ error: 'Built-in portfolio sections cannot be deleted; hide them instead.' });
  }
  saveVersion('section', id, existing.title, 'delete', 'Deleted custom section', formatSection(existing), actorName(req));
  db.prepare('DELETE FROM sections WHERE id = ?').run(id);
  logActivity('delete', 'section', existing.title, 'Removed custom section', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

router.patch('/sections/reorder', (req, res) => {
  const { orderedIds } = req.body || {};
  if (!Array.isArray(orderedIds)) return res.status(400).json({ error: 'orderedIds array required' });
  const stmt = db.prepare('UPDATE sections SET sort_order = ? WHERE id = ?');
  orderedIds.forEach((id, idx) => stmt.run(idx + 1, Number(id)));
  logActivity('reorder', 'section', 'Portfolio Layout', 'Reordered portfolio sections', actorName(req));
  syncPublishedJson();
  return res.json({ ok: true });
});

// ============================================================================
// THEME & CUSTOMIZATION STUDIO
// ============================================================================
router.get('/theme', (req, res) => {
  const row = db.prepare('SELECT * FROM theme_settings WHERE id = 1').get();
  return res.json({
    draft: parseJsonSafe(row?.draft_config, DEFAULT_THEME),
    published: parseJsonSafe(row?.published_config, DEFAULT_THEME),
    defaults: DEFAULT_THEME,
    updated_at: row?.updated_at,
    published_at: row?.published_at,
  });
});

router.put('/theme', (req, res) => {
  const row = db.prepare('SELECT * FROM theme_settings WHERE id = 1').get();
  const prevDraft = parseJsonSafe(row?.draft_config, DEFAULT_THEME);
  const nextDraft = { ...prevDraft, ...(req.body || {}) };

  saveVersion('theme', '1', 'Portfolio Theme', 'draft', 'Saved draft theme settings', prevDraft, actorName(req));
  db.prepare(`UPDATE theme_settings SET draft_config = ?, updated_at = datetime('now') WHERE id = 1`).run(
    JSON.stringify(nextDraft)
  );
  logActivity('update', 'theme', 'Theme Studio', 'Saved draft appearance settings', actorName(req));
  return res.json({ draft: nextDraft, published: parseJsonSafe(row?.published_config, DEFAULT_THEME) });
});

router.post('/theme/publish', (req, res) => {
  const payload = publishAll(actorName(req));
  return res.json({ ok: true, theme: payload.theme, published_at: payload.generated_at });
});

router.post('/theme/reset', (req, res) => {
  const row = db.prepare('SELECT * FROM theme_settings WHERE id = 1').get();
  saveVersion('theme', '1', 'Portfolio Theme', 'reset', 'Reset theme to defaults', parseJsonSafe(row?.draft_config, DEFAULT_THEME), actorName(req));
  const json = JSON.stringify(DEFAULT_THEME);
  db.prepare(`UPDATE theme_settings SET draft_config = ?, updated_at = datetime('now') WHERE id = 1`).run(json);
  logActivity('reset', 'theme', 'Theme Studio', 'Reset draft theme to portfolio defaults', actorName(req));
  return res.json({ draft: DEFAULT_THEME });
});

// Global Publish Endpoint
router.post('/publish', (req, res) => {
  const payload = publishAll(actorName(req));
  return res.json({ ok: true, generated_at: payload.generated_at });
});

// 1-Click Publish & Deploy Live to GitHub -> Netlify
router.post('/deploy-live', (req, res) => {
  try {
    const actor = actorName(req);
    // 1. Publish draft theme & sync data/portfolio-published.json
    publishAll(actor);

    const runGit = (args) =>
      execFileSync('git', args, {
        cwd: ROOT_DIR,
        encoding: 'utf-8',
        timeout: 30000,
      }).trim();

    // 2. Stage only published snapshot and uploaded media assets
    runGit(['add', 'data/portfolio-published.json', 'assets/uploads']);

    const staged = runGit(['diff', '--cached', '--name-only']);
    let commitHash = runGit(['rev-parse', '--short', 'HEAD']);
    let committed = false;

    if (staged) {
      const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
      runGit(['commit', '-m', `Publish portfolio updates (${stamp})`]);
      commitHash = runGit(['rev-parse', '--short', 'HEAD']);
      committed = true;
    }

    // 3. Push to origin main (triggers Netlify auto-deploy)
    runGit(['push', 'origin', 'main']);

    logActivity(
      'deploy',
      'portfolio',
      'Live Netlify Site',
      committed
        ? `Published & pushed commit ${commitHash} to GitHub (Netlify auto-deploying)`
        : `Synced & verified origin/main is up to date (${commitHash})`,
      actor
    );

    return res.json({
      ok: true,
      committed,
      commitHash,
      message: committed
        ? `Deployed live! Commit ${commitHash} pushed to GitHub — Netlify is updating your site (~20s).`
        : `Portfolio is already live and up to date on GitHub & Netlify (${commitHash}).`,
    });
  } catch (err) {
    const detail = err?.stderr?.toString() || err?.message || 'Git push failed';
    return res.status(500).json({ error: `Deploy failed: ${detail.slice(0, 220)}` });
  }
});

// ============================================================================
// CV & RESUME DOCUMENT MANAGEMENT
// ============================================================================
router.get('/documents/:docType', (req, res) => {
  const { docType } = req.params;
  if (docType !== 'cv' && docType !== 'resume') {
    return res.status(404).json({ error: 'Invalid document type (use cv or resume)' });
  }
  const row = db.prepare('SELECT * FROM documents WHERE doc_type = ?').get(docType);
  if (!row) return res.status(404).json({ error: 'Document not found' });
  return res.json({
    docType,
    draft: parseJsonSafe(row.draft_data, {}),
    published: parseJsonSafe(row.published_data, {}),
    updated_at: row.updated_at,
    published_at: row.published_at,
    hasUnpublishedChanges: row.draft_data !== row.published_data,
  });
});

router.put('/documents/:docType', (req, res) => {
  const { docType } = req.params;
  if (docType !== 'cv' && docType !== 'resume') {
    return res.status(404).json({ error: 'Invalid document type' });
  }
  const existing = db.prepare('SELECT * FROM documents WHERE doc_type = ?').get(docType);
  if (!existing) return res.status(404).json({ error: 'Document not found' });

  const prev = parseJsonSafe(existing.draft_data, {});
  const next = req.body || {};
  saveVersion('document', docType, docType === 'cv' ? 'Formal CV' : 'Detailed Resume', 'draft', `Saved ${docType.toUpperCase()} draft`, prev, actorName(req));

  db.prepare(`UPDATE documents SET draft_data = ?, updated_at = datetime('now') WHERE doc_type = ?`).run(
    JSON.stringify(next),
    docType
  );
  logActivity('update', 'document', docType === 'cv' ? 'Formal CV' : 'Detailed Resume', 'Saved document draft', actorName(req));
  return res.json({ ok: true, draft: next });
});

router.post('/documents/:docType/publish', (req, res) => {
  const { docType } = req.params;
  if (docType !== 'cv' && docType !== 'resume') {
    return res.status(404).json({ error: 'Invalid document type' });
  }
  const existing = db.prepare('SELECT * FROM documents WHERE doc_type = ?').get(docType);
  if (!existing) return res.status(404).json({ error: 'Document not found' });

  const draft = req.body && Object.keys(req.body).length ? req.body : parseJsonSafe(existing.draft_data, {});
  const json = JSON.stringify(draft);
  saveVersion('document', docType, docType === 'cv' ? 'Formal CV' : 'Detailed Resume', 'publish', `Published ${docType.toUpperCase()} live`, parseJsonSafe(existing.published_data, {}), actorName(req));

  db.prepare(
    `UPDATE documents SET draft_data = ?, published_data = ?, updated_at = datetime('now'), published_at = datetime('now') WHERE doc_type = ?`
  ).run(json, json, docType);

  logActivity('publish', 'document', docType === 'cv' ? 'Formal CV' : 'Detailed Resume', `Published ${docType}.html live`, actorName(req));
  syncPublishedJson();
  return res.json({ ok: true, published: draft });
});

router.post('/documents/:docType/sync-from-portfolio', (req, res) => {
  const { docType } = req.params;
  if (docType !== 'cv' && docType !== 'resume') {
    return res.status(404).json({ error: 'Invalid document type' });
  }
  const existing = db.prepare('SELECT * FROM documents WHERE doc_type = ?').get(docType);
  if (!existing) return res.status(404).json({ error: 'Document not found' });

  const current = parseJsonSafe(existing.draft_data, {});
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get() || {};
  const projects = db.prepare("SELECT * FROM projects WHERE status = 'published' ORDER BY sort_order ASC").all().map(formatProject);
  const experiences = db.prepare("SELECT * FROM experiences WHERE status = 'published' ORDER BY sort_order ASC").all().map(formatExperience);
  const education = db.prepare("SELECT * FROM education WHERE status = 'published' ORDER BY sort_order ASC").all();
  const skills = db.prepare('SELECT * FROM skills WHERE is_visible = 1 ORDER BY sort_order ASC').all();
  const achievements = db.prepare("SELECT * FROM achievements WHERE status = 'published' ORDER BY sort_order ASC").all();

  const groupedSkills = new Map();
  for (const s of skills) {
    if (!groupedSkills.has(s.category)) groupedSkills.set(s.category, []);
    groupedSkills.get(s.category).push(s.name);
  }

  const synced = {
    ...current,
    header: {
      ...(current.header || {}),
      fullName: profile.full_name || current.header?.fullName || '',
      location: profile.location || current.header?.location || '',
      email: profile.email || current.header?.email || '',
      linkedin: profile.linkedin_url || current.header?.linkedin || '',
      github: profile.github_url || current.header?.github || '',
    },
    projects: (docType === 'cv' ? projects.slice(0, 4) : projects).map((p, idx) => ({
      title: docType === 'resume' ? `${idx + 1}. ${p.title}` : p.title,
      techLine: (p.technologies || []).slice(0, 3).join(' · ') || p.category,
      repoUrl: p.github_url || '',
      liveUrl: p.live_url || '',
      bullets: [p.short_description, docType === 'resume' && p.detailed_description && p.detailed_description !== p.short_description ? p.detailed_description : ''].filter(Boolean),
    })),
    experiences: experiences.map((e) => ({
      title: e.title,
      organization: e.organization,
      dates: [e.start_date, e.is_current ? 'Present' : e.end_date].filter(Boolean).join(' – '),
      subtitle: e.role_subtitle || '',
      bullets: (e.responsibilities && e.responsibilities.length ? e.responsibilities : [e.description]).filter(Boolean),
    })),
    education: education.length
      ? education.map((ed) => ({
          degree: `${ed.degree}${ed.field_of_study ? ` in ${ed.field_of_study}` : ''}`,
          dates: [ed.start_date, ed.graduation_date].filter(Boolean).join(' – '),
          institution: ed.institution,
          bullets: ed.description ? [ed.description] : [],
        }))
      : current.education || [],
    competencies: Array.from(groupedSkills.entries()).map(([cat, list]) => ({
      label: cat.charAt(0) + cat.slice(1).toLowerCase(),
      items: list.join(', '),
    })),
    honors: achievements.length
      ? achievements.map((a) => `${a.title}${a.issuer ? ` — ${a.issuer}` : ''}${a.date ? ` (${a.date})` : ''}: ${a.description}`)
      : current.honors || [],
  };

  db.prepare(`UPDATE documents SET draft_data = ?, updated_at = datetime('now') WHERE doc_type = ?`).run(
    JSON.stringify(synced),
    docType
  );
  logActivity('sync', 'document', docType === 'cv' ? 'Formal CV' : 'Detailed Resume', 'Synced latest portfolio projects, experience, education & skills into draft', actorName(req));
  return res.json({ ok: true, draft: synced });
});

// ============================================================================
// VERSION HISTORY & ROLLBACK
// ============================================================================
router.get('/versions', (req, res) => {
  const { entity_type } = req.query;
  const rows = entity_type && entity_type !== 'all'
    ? db.prepare('SELECT * FROM versions WHERE entity_type = ? ORDER BY id DESC LIMIT 100').all(entity_type)
    : db.prepare('SELECT * FROM versions ORDER BY id DESC LIMIT 100').all();
  return res.json({
    items: rows.map((r) => ({ ...r, snapshot: parseJsonSafe(r.snapshot, {}) })),
  });
});

router.post('/versions/:id/restore', (req, res) => {
  const id = Number(req.params.id);
  const ver = db.prepare('SELECT * FROM versions WHERE id = ?').get(id);
  if (!ver) return res.status(404).json({ error: 'Version not found' });

  const snap = parseJsonSafe(ver.snapshot, null);
  if (!snap) return res.status(400).json({ error: 'Corrupted version snapshot' });

  const actor = actorName(req);

  if (ver.entity_type === 'theme') {
    const json = JSON.stringify({ ...DEFAULT_THEME, ...snap });
    db.prepare(`UPDATE theme_settings SET draft_config = ?, published_config = ?, updated_at = datetime('now'), published_at = datetime('now') WHERE id = 1`).run(json, json);
  } else if (ver.entity_type === 'profile') {
    const fields = Object.keys(snap).filter((k) => k !== 'id' && k !== 'updated_at');
    const setClause = fields.map((f) => `${f} = ?`).join(', ');
    db.prepare(`UPDATE profile SET ${setClause}, updated_at = datetime('now') WHERE id = 1`).run(...fields.map((f) => snap[f] ?? ''));
  } else if (ver.entity_type === 'project') {
    const existing = db.prepare('SELECT id FROM projects WHERE id = ?').get(Number(ver.entity_id));
    if (existing) {
      db.prepare(`
        UPDATE projects SET
          title = ?, short_description = ?, detailed_description = ?, thumbnail = ?, images = ?,
          technologies = ?, category = ?, badge_text = ?, meta_label = ?, stat_badge = ?,
          github_url = ?, live_url = ?, start_date = ?, completion_date = ?,
          is_featured = ?, status = ?, modal_data = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        snap.title, snap.short_description || '', snap.detailed_description || '', snap.thumbnail || '',
        JSON.stringify(snap.images || []), JSON.stringify(snap.technologies || []), snap.category || 'Machine Learning',
        snap.badge_text || '', snap.meta_label || '', snap.stat_badge || '', snap.github_url || '', snap.live_url || '',
        snap.start_date || '', snap.completion_date || '', snap.is_featured ? 1 : 0, snap.status || 'draft',
        JSON.stringify(snap.modal_data || {}), Number(ver.entity_id)
      );
    } else {
      db.prepare(`
        INSERT INTO projects (
          slug, title, short_description, detailed_description, thumbnail, images,
          technologies, category, badge_text, meta_label, stat_badge,
          github_url, live_url, start_date, completion_date, is_featured, status, sort_order, modal_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `${slugify(snap.slug || snap.title)}-restored-${Date.now().toString().slice(-3)}`,
        snap.title, snap.short_description || '', snap.detailed_description || '', snap.thumbnail || '',
        JSON.stringify(snap.images || []), JSON.stringify(snap.technologies || []), snap.category || 'Machine Learning',
        snap.badge_text || '', snap.meta_label || '', snap.stat_badge || '', snap.github_url || '', snap.live_url || '',
        snap.start_date || '', snap.completion_date || '', snap.is_featured ? 1 : 0, snap.status || 'draft',
        snap.sort_order || 99, JSON.stringify(snap.modal_data || {})
      );
    }
  } else if (ver.entity_type === 'certificate') {
    const existing = db.prepare('SELECT id FROM certificates WHERE id = ?').get(Number(ver.entity_id));
    if (existing) {
      db.prepare(`
        UPDATE certificates SET
          title = ?, issuer = ?, issue_date = ?, credential_id = ?, verification_url = ?,
          description = ?, category = ?, group_name = ?, image_url = ?, pdf_url = ?,
          badge_label = ?, logo_type = ?, status = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        snap.title, snap.issuer, snap.issue_date || '', snap.credential_id || '', snap.verification_url || '',
        snap.description || '', snap.category || 'AI & ML', snap.group_name || '', snap.image_url || '',
        snap.pdf_url || '', snap.badge_label || '', snap.logo_type || 'image', snap.status || 'draft', Number(ver.entity_id)
      );
    } else {
      db.prepare(`
        INSERT INTO certificates (
          title, issuer, issue_date, credential_id, verification_url, description,
          category, group_name, image_url, pdf_url, badge_label, logo_type, status, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        snap.title, snap.issuer, snap.issue_date || '', snap.credential_id || '', snap.verification_url || '',
        snap.description || '', snap.category || 'AI & ML', snap.group_name || '', snap.image_url || '',
        snap.pdf_url || '', snap.badge_label || '', snap.logo_type || 'image', snap.status || 'draft', snap.sort_order || 99
      );
    }
  } else if (ver.entity_type === 'section') {
    const existing = db.prepare('SELECT id FROM sections WHERE id = ?').get(Number(ver.entity_id));
    if (existing) {
      db.prepare(`
        UPDATE sections SET
          title = ?, badge = ?, description = ?, section_type = ?, layout_variant = ?,
          nav_label = ?, show_in_nav = ?, is_visible = ?, config = ?, content = ?, status = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        snap.title, snap.badge || '', snap.description || '', snap.section_type || 'custom-cards',
        snap.layout_variant || 'default', snap.nav_label || snap.title, snap.show_in_nav ? 1 : 0,
        snap.is_visible ? 1 : 0, JSON.stringify(snap.config || {}), JSON.stringify(snap.content || {}),
        snap.status || 'published', Number(ver.entity_id)
      );
    }
  } else if (ver.entity_type === 'document') {
    const json = JSON.stringify(snap);
    db.prepare(
      `UPDATE documents SET draft_data = ?, published_data = ?, updated_at = datetime('now'), published_at = datetime('now') WHERE doc_type = ?`
    ).run(json, json, ver.entity_id);
  } else {
    return res.status(400).json({ error: `Rollback not supported for entity type: ${ver.entity_type}` });
  }

  saveVersion(ver.entity_type, ver.entity_id, ver.entity_label, 'restore', `Restored version #${ver.id}`, snap, actor);
  logActivity('restore', ver.entity_type, ver.entity_label, `Restored snapshot #${ver.id}`, actor);
  syncPublishedJson();
  return res.json({ ok: true });
});

module.exports = router;
