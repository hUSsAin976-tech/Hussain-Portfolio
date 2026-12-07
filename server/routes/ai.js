const express = require('express');
const { getGeminiConfig, analyzeProject, analyzeCertificate, refineText, assistDocument } = require('../ai');
const { buildPortfolioPayload } = require('../publisher');

const router = express.Router();

router.get('/status', (req, res) => {
  const { apiKey, model } = getGeminiConfig();
  return res.json({
    geminiConfigured: Boolean(apiKey),
    model,
    fallbackAvailable: true,
  });
});

router.post('/analyze-project', async (req, res) => {
  try {
    const { githubUrl, readmeText } = req.body || {};
    const result = await analyzeProject({ githubUrl, readmeText });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to analyze project' });
  }
});

router.post('/analyze-certificate', async (req, res) => {
  try {
    const { filename, relativePath, notes } = req.body || {};
    const result = await analyzeCertificate({ filename, relativePath, notes });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to analyze certificate' });
  }
});

router.post('/refine-text', async (req, res) => {
  try {
    const { field, text, context } = req.body || {};
    const result = await refineText({ field, text, context });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to refine text' });
  }
});

router.post('/assist-document', async (req, res) => {
  try {
    const { docType, action, targetRole, jobDescription, currentDoc } = req.body || {};
    const portfolio = buildPortfolioPayload({ includeDrafts: false });
    const result = await assistDocument({ docType, action, targetRole, jobDescription, currentDoc, portfolio });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Failed to generate CV/Resume suggestions' });
  }
});

module.exports = router;
