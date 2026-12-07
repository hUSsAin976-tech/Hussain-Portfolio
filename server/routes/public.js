const express = require('express');
const { buildPortfolioPayload } = require('../publisher');
const { requireAuth } = require('../auth');

const router = express.Router();

// Public published portfolio payload (used by index.html / portfolio-renderer.js)
router.get('/portfolio', (req, res) => {
  try {
    const payload = buildPortfolioPayload({ includeDrafts: false });
    res.set('Cache-Control', 'no-store');
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Authenticated preview payload (includes drafts + draft theme for Visual Editor)
router.get('/portfolio/preview', requireAuth, (req, res) => {
  try {
    const payload = buildPortfolioPayload({ includeDrafts: true });
    res.set('Cache-Control', 'no-store');
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Public CV / Resume document payload (used by cv.html and resume.html)
router.get('/document/:docType', (req, res) => {
  const { docType } = req.params;
  if (docType !== 'cv' && docType !== 'resume') {
    return res.status(404).json({ error: 'Unknown document type' });
  }
  const payload = buildPortfolioPayload({ includeDrafts: false });
  res.set('Cache-Control', 'no-store');
  return res.json({
    docType,
    document: payload.documents?.[docType] || null,
    certificates: payload.certificates || [],
  });
});

// Authenticated preview for CV / Resume Studio iframe
router.get('/document/:docType/preview', requireAuth, (req, res) => {
  const { docType } = req.params;
  if (docType !== 'cv' && docType !== 'resume') {
    return res.status(404).json({ error: 'Unknown document type' });
  }
  const payload = buildPortfolioPayload({ includeDrafts: true });
  res.set('Cache-Control', 'no-store');
  return res.json({
    docType,
    document: payload.documents?.[docType] || null,
    certificates: payload.certificates || [],
  });
});

module.exports = router;
