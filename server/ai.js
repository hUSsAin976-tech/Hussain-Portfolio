const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

function getGeminiConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  };
}

async function callGemini(prompt, inlinePart = null) {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) return null;

  const parts = [{ text: prompt }];
  if (inlinePart) {
    parts.push({ inline_data: inlinePart });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : null;
  }
}

function parseGitHubRepoUrl(repoUrl) {
  if (!repoUrl) return null;
  const match = repoUrl.trim().match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!match) return null;
  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/i, ''),
  };
}

function extractTechnologiesFromText(text, languages = [], topics = []) {
  const knownTech = [
    'Python', 'PyTorch', 'TensorFlow', 'Keras', 'Scikit-Learn', 'Pandas', 'NumPy',
    'Matplotlib', 'Seaborn', 'FastAPI', 'Flask', 'Django', 'React', 'Next.js',
    'TypeScript', 'JavaScript', 'Node.js', 'Express', 'Tailwind CSS', 'SQLite',
    'PostgreSQL', 'MySQL', 'MongoDB', 'Docker', 'LSTM', 'Transformers', 'OpenCV',
    'LangChain', 'Gemini', 'OpenAI', 'Tkinter', 'Streamlit', 'WebSockets', 'Git',
    'Jupyter', 'Netlify', 'Vercel', 'HTML', 'CSS', 'PCA', 'XGBoost',
  ];
  const found = new Set([...languages, ...topics.map((t) => t.replace(/-/g, ' '))]);
  const lower = (text || '').toLowerCase();
  for (const tech of knownTech) {
    if (lower.includes(tech.toLowerCase())) {
      found.add(tech);
    }
  }
  return Array.from(found).slice(0, 8);
}

function guessCategory(text, technologies = []) {
  const combined = `${text} ${technologies.join(' ')}`.toLowerCase();
  if (/biometric|security|password|auth|cyber/.test(combined)) return 'Security & AI';
  if (/stock|forecast|time.?series|lstm|financial/.test(combined)) return 'Time-Series & Forecasting';
  if (/diabetes|medical|clinical|health/.test(combined)) return 'Healthcare ML';
  if (/agent|llm|gemini|claude|chatbot|rag|genai/.test(combined)) return 'Generative & Agentic AI';
  if (/react|next\.js|web|fastapi|full.?stack|dashboard/.test(combined)) return 'Full-Stack Web';
  if (/pca|cluster|data|analytics|visualization/.test(combined)) return 'Data Science & ML';
  return 'Machine Learning';
}

function extractBulletsFromReadme(readme) {
  if (!readme) return [];
  const lines = readme.split('\n');
  const bullets = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[-*•]\s+.{12,180}$/.test(trimmed)) {
      const cleaned = trimmed.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '').replace(/`([^`]+)`/g, '$1').trim();
      if (!cleaned.startsWith('http') && !cleaned.startsWith('![')) {
        bullets.push(cleaned);
      }
    }
    if (bullets.length >= 5) break;
  }
  return bullets;
}

function extractFirstParagraph(readme) {
  if (!readme) return '';
  const cleaned = readme
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_`]/g, '');
  const paragraphs = cleaned
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 40 && !/^badges?$/i.test(p));
  return paragraphs[0] ? paragraphs[0].slice(0, 320) : '';
}

async function analyzeProject({ githubUrl = '', readmeText = '' }) {
  let repoInfo = null;
  let fetchedReadme = readmeText.trim();
  let languages = [];
  let topics = [];

  const parsed = parseGitHubRepoUrl(githubUrl);
  if (parsed) {
    try {
      const headers = { 'User-Agent': 'Hussain-Portfolio-CMS', Accept: 'application/vnd.github+json' };
      const [repoRes, langRes, readmeRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, { headers }),
        fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/languages`, { headers }),
        !fetchedReadme
          ? fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/readme`, { headers })
          : Promise.resolve(null),
      ]);

      if (repoRes.ok) {
        repoInfo = await repoRes.json();
        topics = Array.isArray(repoInfo.topics) ? repoInfo.topics : [];
      }
      if (langRes.ok) {
        const langObj = await langRes.json();
        languages = Object.keys(langObj || {});
      }
      if (readmeRes && readmeRes.ok) {
        const rJson = await readmeRes.json();
        if (rJson.content) {
          fetchedReadme = Buffer.from(rJson.content, 'base64').toString('utf-8');
        }
      }
    } catch {
      // Fall back gracefully to provided README or URL slug
    }
  }

  const rawTitle = repoInfo?.name
    ? repoInfo.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : parsed?.repo
      ? parsed.repo.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Untitled Project';

  const contextText = [
    repoInfo ? `Repository: ${repoInfo.full_name}\nDescription: ${repoInfo.description || 'N/A'}\nHomepage: ${repoInfo.homepage || 'N/A'}\nLanguages: ${languages.join(', ')}\nTopics: ${topics.join(', ')}` : '',
    fetchedReadme ? `README:\n${fetchedReadme.slice(0, 8000)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  if (!contextText && !githubUrl) {
    throw new Error('Provide a GitHub repository URL or paste a README to analyze.');
  }

  // Try Gemini first if configured
  if (getGeminiConfig().apiKey && contextText) {
    try {
      const prompt = `You are a technical portfolio editor. Analyze ONLY the provided repository metadata and README. Do NOT invent metrics, features, or claims that are not present in the source text.
Return strict JSON with keys:
{
  "title": "Concise professional project title",
  "short_description": "2-3 sentence empirical summary for a portfolio card",
  "detailed_description": "Detailed technical overview grounded strictly in the README",
  "technologies": ["Tech1", "Tech2"],
  "category": "Single concise category",
  "key_features": ["Feature 1", "Feature 2"],
  "live_url": "Live demo URL if explicitly present else empty string"
}

SOURCE DATA:
${contextText}`;
      const aiResult = await callGemini(prompt);
      if (aiResult && aiResult.title) {
        return {
          provider: 'gemini',
          suggestion: {
            title: aiResult.title,
            short_description: aiResult.short_description || '',
            detailed_description: aiResult.detailed_description || '',
            technologies: Array.isArray(aiResult.technologies) ? aiResult.technologies : [],
            category: aiResult.category || 'Machine Learning',
            key_features: Array.isArray(aiResult.key_features) ? aiResult.key_features : [],
            github_url: githubUrl || repoInfo?.html_url || '',
            live_url: aiResult.live_url || repoInfo?.homepage || '',
          },
        };
      }
    } catch {
      // Fallback to deterministic GitHub/README analyzer
    }
  }

  // Deterministic, grounded fallback analyzer
  const technologies = extractTechnologiesFromText(`${repoInfo?.description || ''} ${fetchedReadme}`, languages, topics);
  const firstPara = extractFirstParagraph(fetchedReadme);
  const shortDesc = repoInfo?.description || firstPara || `Software project repository: ${rawTitle}.`;
  const keyFeatures = extractBulletsFromReadme(fetchedReadme);
  const category = guessCategory(`${rawTitle} ${shortDesc} ${fetchedReadme.slice(0, 1500)}`, technologies);

  return {
    provider: 'github-analyzer',
    suggestion: {
      title: rawTitle,
      short_description: shortDesc,
      detailed_description: firstPara && firstPara !== shortDesc ? `${shortDesc}\n\n${firstPara}` : shortDesc,
      technologies: technologies.length ? technologies : ['Python'],
      category,
      key_features: keyFeatures,
      github_url: githubUrl || repoInfo?.html_url || '',
      live_url: repoInfo?.homepage || '',
    },
  };
}

async function analyzeCertificate({ filename = '', relativePath = '', notes = '' }) {
  // Try Gemini Vision if API key is set and image file exists
  if (getGeminiConfig().apiKey && relativePath) {
    const absPath = path.resolve(ROOT_DIR, relativePath);
    if (absPath.startsWith(ROOT_DIR) && fs.existsSync(absPath)) {
      const ext = path.extname(absPath).toLowerCase();
      const mimeMap = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf' };
      const mimeType = mimeMap[ext];
      if (mimeType) {
        try {
          const base64 = fs.readFileSync(absPath).toString('base64');
          const prompt = `Extract ONLY factual information visible on this certificate document/image. Do NOT invent credentials or dates that are not visible. Return strict JSON:
{
  "title": "Certificate title",
  "issuer": "Issuing organization",
  "issue_date": "Date shown on certificate or empty string",
  "credential_id": "Credential ID or serial if shown else empty string",
  "category": "Relevant category",
  "description": "1-2 sentence factual description based only on the certificate"
}
Additional notes: ${notes || 'None'}`;
          const aiResult = await callGemini(prompt, { mime_type: mimeType, data: base64 });
          if (aiResult && aiResult.title) {
            return { provider: 'gemini', suggestion: aiResult };
          }
        } catch {
          // fallback below
        }
      }
    }
  }

  // Deterministic filename & notes metadata extraction
  const base = (filename || path.basename(relativePath || 'Certificate')).replace(/\.[^.]+$/, '');
  const cleanTitle = base
    .replace(/^certificate[-_\s]*/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const combined = `${base} ${relativePath} ${notes}`.toLowerCase();
  let issuer = 'Verified Organization';
  let category = 'Certification';
  if (combined.includes('anthropic') || combined.includes('claude')) {
    issuer = 'Anthropic Academy';
    category = 'Anthropic Academy';
  } else if (combined.includes('ibm') || combined.includes('coursera')) {
    issuer = 'IBM · Coursera';
    category = 'Generative AI';
  } else if (combined.includes('flyrank')) {
    issuer = 'FlyRank AI Corp.';
    category = 'Machine Learning';
  } else if (combined.includes('pak') || combined.includes('aspire')) {
    issuer = 'Pak Angels · ASPIRE Pakistan';
    category = 'Generative AI';
  } else if (combined.includes('niit')) {
    issuer = 'NASTP Institute of Information Technology (NIIT), Lahore';
    category = 'Software Engineering';
  } else if (combined.includes('hp')) {
    issuer = 'HP LIFE';
    category = 'Data Analytics';
  }

  const yearMatch = combined.match(/\b(202\d)\b/);
  return {
    provider: 'metadata-analyzer',
    suggestion: {
      title: cleanTitle || 'New Certificate',
      issuer,
      issue_date: yearMatch ? yearMatch[1] : '',
      credential_id: '',
      category,
      description: notes.trim() || `Verified credential in ${cleanTitle} issued by ${issuer}.`,
    },
  };
}

async function refineText({ field = 'bio', text = '', context = '' }) {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    throw new Error('Provide text to refine.');
  }

  if (getGeminiConfig().apiKey) {
    try {
      const prompt = `You are a concise, grounded technical editor for a Machine Learning Engineer's portfolio.
Improve clarity, impact, and professionalism of the provided ${field} text WITHOUT inventing any new credentials, metrics, employers, or skills.
Return strict JSON:
{
  "refined": "Improved version of the text",
  "alternatives": ["Alternative concise phrasing 1", "Alternative concise phrasing 2"],
  "notes": "Brief explanation of edits made"
}
Context: ${context || 'Personal ML Engineering Portfolio'}
Original text:
${trimmed}`;
      const aiResult = await callGemini(prompt);
      if (aiResult && aiResult.refined) {
        return { provider: 'gemini', suggestion: aiResult };
      }
    } catch {
      // Fallback below
    }
  }

  // Grounded local editorial cleanup
  const normalized = trimmed.replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1');
  const capitalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const refined = /[.!?]$/.test(capitalized) || field === 'headline' ? capitalized : `${capitalized}.`;

  const alternatives =
    field === 'headline'
      ? [
          refined,
          `${refined.replace(/\.$/, '')} — Empirical ML & Applied AI`,
          `Applied Machine Learning Engineer | ${refined.replace(/\.$/, '')}`,
        ]
      : [refined];

  return {
    provider: 'editorial-assistant',
    suggestion: {
      refined,
      alternatives,
      notes: 'Cleaned whitespace, punctuation, and phrasing while preserving all original facts. Add GEMINI_API_KEY in .env for deeper LLM rewriting.',
    },
  };
}

async function assistDocument({ docType = 'cv', action = 'tailor', targetRole = '', jobDescription = '', currentDoc = {}, portfolio = {} }) {
  const projects = portfolio.projects || [];
  const experiences = portfolio.experiences || [];
  const certificates = portfolio.certificates || [];
  const skills = portfolio.skills || [];
  const education = portfolio.education || [];
  const profile = portfolio.profile || {};

  // 1. Detect real portfolio items missing from the current CV/Resume
  const docProjTitles = new Set((currentDoc.projects || []).map((p) => String(p.title || '').toLowerCase()));
  const missingProjects = projects.filter((p) => {
    const t = p.title.toLowerCase();
    return !Array.from(docProjTitles).some((dt) => dt.includes(t.slice(0, 18)) || t.includes(dt.slice(0, 18)));
  });

  const docExpTitles = new Set((currentDoc.experiences || []).map((e) => String(e.title || '').toLowerCase()));
  const missingExperiences = experiences.filter((e) => {
    const t = e.title.toLowerCase();
    return !Array.from(docExpTitles).some((dt) => dt.includes(t.slice(0, 15)) || t.includes(dt.slice(0, 15)));
  });

  const docSkillText = (currentDoc.competencies || []).map((c) => c.items).join(' ').toLowerCase();
  const missingSkills = skills.filter((s) => s.is_visible && !docSkillText.includes(s.name.toLowerCase()));

  const suggestedAdditions = {
    projects: missingProjects.map((p) => ({
      title: p.title,
      techLine: (p.technologies || []).slice(0, 3).join(' · ') || p.category,
      repoUrl: p.github_url || '',
      liveUrl: p.live_url || '',
      bullets: [p.short_description || p.detailed_description].filter(Boolean),
    })),
    experiences: missingExperiences.map((e) => ({
      title: e.title,
      organization: e.organization,
      dates: [e.start_date, e.is_current ? 'Present' : e.end_date].filter(Boolean).join(' – '),
      subtitle: e.role_subtitle || '',
      bullets: (e.responsibilities && e.responsibilities.length ? e.responsibilities : [e.description]).filter(Boolean),
    })),
    skills: missingSkills.map((s) => ({ name: s.name, category: s.category })),
  };

  // 2. Try Gemini API if configured
  if (getGeminiConfig().apiKey) {
    try {
      const prompt = `You are a career coach and technical resume/CV editor for a Machine Learning Engineer.
Work STRICTLY with the candidate's real data below. NEVER invent employers, degrees, certifications, projects, or metrics.
Document type: ${docType === 'cv' ? 'Concise 1-2 Page Formal CV' : 'Comprehensive Detailed Resume'}
Action: ${action}
Target Role: ${targetRole || 'Machine Learning / AI Engineer'}
Job Description / Focus Notes: ${jobDescription || 'General ML / AI Engineering'}

REAL CANDIDATE DATA:
Name: ${profile.full_name}
Headline: ${profile.headline}
Education: ${JSON.stringify(education)}
Experiences: ${JSON.stringify(experiences.map((e) => ({ title: e.title, org: e.organization, dates: `${e.start_date}-${e.end_date}`, desc: e.description })))}
Projects: ${JSON.stringify(projects.map((p) => ({ title: p.title, tech: p.technologies, desc: p.short_description, stat: p.stat_badge })))}
Skills: ${skills.map((s) => s.name).join(', ')}
Certificates count: ${certificates.length}
Current Summary: ${JSON.stringify(currentDoc.summaryParagraphs || [])}

Return strict JSON:
{
  "subtitle": "Tailored professional subtitle for the header",
  "summaryParagraphs": ["1-2 crisp, factual paragraphs tailored to the target role"],
  "recommendations": ["3-4 concrete, factual suggestions to strengthen this ${docType.toUpperCase()} for the target role"],
  "highlightedSkills": ["Top 6-10 real skills from the candidate's list most relevant to the target role"]
}`;
      const aiResult = await callGemini(prompt);
      if (aiResult && Array.isArray(aiResult.summaryParagraphs)) {
        return {
          provider: 'gemini',
          suggestion: {
            subtitle: aiResult.subtitle || currentDoc.header?.subtitle || profile.headline,
            summaryParagraphs: aiResult.summaryParagraphs,
            recommendations: Array.isArray(aiResult.recommendations) ? aiResult.recommendations : [],
            highlightedSkills: Array.isArray(aiResult.highlightedSkills) ? aiResult.highlightedSkills : [],
            suggestedAdditions,
          },
        };
      }
    } catch {
      // Fall through to grounded local analyzer
    }
  }

  // 3. Deterministic, 100% grounded Resume & CV Assistant (no API key needed)
  const roleLabel = targetRole.trim() || (docType === 'cv' ? 'Machine Learning Engineer' : 'Machine Learning & Artificial Intelligence Engineer');
  const jdLower = `${targetRole} ${jobDescription}`.toLowerCase();

  // Rank candidate's real skills against JD/role keywords
  const matchedSkills = skills
    .filter((s) => s.is_visible)
    .map((s) => ({
      name: s.name,
      score: jdLower && jdLower.includes(s.name.toLowerCase().split(' ')[0]) ? 2 : 1,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.name);

  const topProjects = projects.slice(0, 3).map((p) => p.title.split('—')[0].trim());
  const topEdu = education[0];
  const topExp = experiences[0];

  const summary1 = `${topEdu ? `${topEdu.degree} in ${topEdu.field_of_study || 'Artificial Intelligence'} candidate at ${topEdu.institution}` : 'BS Artificial Intelligence candidate'} targeting ${roleLabel} opportunities${topExp ? `, with hands-on industry experience as ${topExp.title} at ${topExp.organization}` : ''}. Proven track record building ${topProjects.join(', ')}, backed by ${certificates.length} verified credentials across ML, Generative AI, and empirical evaluation.`;

  const summary2 = `Grounded in baseline-first modeling, held-out benchmark validation, and reproducible engineering across ${matchedSkills.slice(0, 6).join(', ')}.`;

  const recommendations = [];
  if (missingProjects.length > 0) {
    recommendations.push(`Add ${missingProjects.length} portfolio project(s) not yet listed in your ${docType.toUpperCase()}: ${missingProjects.map((p) => p.title).join(', ')}.`);
  }
  if (missingExperiences.length > 0) {
    recommendations.push(`Include ${missingExperiences.length} experience entry(s) from your portfolio: ${missingExperiences.map((e) => e.title).join(', ')}.`);
  }
  if (missingSkills.length > 0) {
    recommendations.push(`Consider adding ${missingSkills.length} visible portfolio skill(s) to Competencies: ${missingSkills.slice(0, 5).map((s) => s.name).join(', ')}.`);
  }
  if (jobDescription.trim()) {
    recommendations.push(`Tailored summary and skill emphasis toward "${roleLabel}" using only your verified portfolio projects and metrics.`);
  } else {
    recommendations.push('Tip: Paste a target job title or job description above to tailor your summary and highlight the most relevant real skills.');
  }

  return {
    provider: 'portfolio-resume-analyzer',
    suggestion: {
      subtitle: roleLabel,
      summaryParagraphs: docType === 'cv' ? [summary1] : [summary1, summary2],
      recommendations,
      highlightedSkills: matchedSkills,
      suggestedAdditions,
    },
  };
}

module.exports = {
  getGeminiConfig,
  analyzeProject,
  analyzeCertificate,
  refineText,
  assistDocument,
};
