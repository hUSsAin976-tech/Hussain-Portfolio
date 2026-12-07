// ==========================================================================
// PORTFOLIO SCRIPT — HUSSAIN AFROZ KHAN
// Implements Portfolio Design Spec:
// Theme-aware Nav, Process Path Draw, Timeline Fill, Glass Cards Focus,
// Project Output Modal, Anthropic Folder Modal, and Certificate Lightbox.
// ==========================================================================

// Project Evaluation Data for Modal
const PROJECT_OUTPUTS = {
  'toyota-stock': {
    title: 'Stock Price Forecasting (LSTM vs Linear Regression)',
    domain: 'Deep Learning / Financial Time-Series',
    repo: 'https://github.com/hUSsAin976-tech/Stock-price-Forecasting-Project-Using-LSTM-and-Linear-Regression',
    dataset: 'Toyota 20-Year Daily Stock Data (toyota_stock_20y.csv)',
    summary: 'Trained a 4-layer Deep LSTM against a Linear Regression baseline to predict Close price on a held-out test set (1,007 days). Linear Regression won on every metric — lower RMSE, lower MAE, lower MSE, and superior R² generalization.',
    metrics: [
      { label: 'R² (LR vs LSTM)', value: '0.99 vs 0.98' },
      { label: 'MSE (Lower = Better)', value: '9.99 vs 17.75' },
      { label: 'RMSE (Lower = Better)', value: '3.20 vs 4.44' },
      { label: 'MAE (Lower = Better)', value: '1.42 vs 2.23' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[NOTEBOOK EVALUATION BENCHMARK: LSTM vs LINEAR REGRESSION]</div>
        <div style="background: #FFFFFF; border: 1px solid var(--line); border-radius: var(--radius-sm); padding: 16px; display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.25);">
          <img src="assets/toyota-benchmark-metrics.png" alt="Performance Comparison: LSTM vs. Linear Regression" style="width: 100%; max-height: 360px; object-fit: contain; display: block; border-radius: 4px;">
        </div>
      </div>
    `
  },
  'keyguard-ai': {
    title: 'KeyGuard AI — Keystroke Authentication Chatbot',
    domain: 'Biometric Security & Deep Learning',
    repo: 'https://github.com/hUSsAin976-tech/Keystroke-Authentication-Chatbot',
    dataset: 'Continuous Keystroke Latency & Flight Dynamics',
    summary: 'Real-time zero-password biometric authentication using multi-user LSTM neural network. Analyzes latency, dwell-time, and digraph patterns with temporal risk smoothing and anomaly rejection.',
    metrics: [
      { label: 'Architecture', value: 'Multi-User LSTM' },
      { label: 'Signals Tracked', value: '6 Dynamics' },
      { label: 'Auth Method', value: 'Zero-Password' },
      { label: 'Backend', value: 'FastAPI + WSS' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[KEYGUARD AI BIOMETRIC SIGNALS TRACKED]</div>
        <div class="modal-viz-grid">
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Dwell Time</span>
          </div>
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Flight Time</span>
          </div>
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Typing rhythm</span>
          </div>
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Time between specific key pairs</span>
          </div>
        </div>
      </div>
    `
  },
  'password-checker': {
    title: 'Intelligent Password Strength Checker',
    domain: 'Security Machine Learning & Information Theory',
    repo: 'https://github.com/hUSsAin976-tech/Intelligent-Password-Strength-Checker',
    dataset: 'RockYou Breach Corpus (100,000+ leaked passwords)',
    summary: 'Analyzes password complexity against real-world breach data using Shannon character entropy and n-gram statistical frequency to audit crack vulnerability in under 1 millisecond.',
    metrics: [
      { label: 'Breach Corpus', value: '100k+ Leaked' },
      { label: 'Audit Speed', value: '< 1ms / Audit' },
      { label: 'Entropy Metric', value: 'Shannon Bits' },
      { label: 'Interface', value: 'Interactive GUI' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[ROCKYOU CORPUS ENTROPY AUDIT BENCHMARK]</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
          <div class="modal-viz-item" style="flex-direction: column; align-items: flex-start; gap: 4px;">
            <div style="color: var(--white); font-weight: 600;">"password123"</div>
            <div style="color: var(--grey); font-size: 11px;">Crack: Instant (&lt;1ms)</div>
          </div>
          <div class="modal-viz-item" style="flex-direction: column; align-items: flex-start; gap: 4px;">
            <div style="color: var(--white); font-weight: 600;">"Hussain_976"</div>
            <div style="color: var(--grey); font-size: 11px;">Crack: ~34 Days</div>
          </div>
          <div class="modal-viz-item" style="flex-direction: column; align-items: flex-start; gap: 4px; border-color: rgba(77, 116, 255, 0.4); background: rgba(77, 116, 255, 0.08);">
            <div style="color: var(--white); font-weight: 600;">"H@k#976!Aero"</div>
            <div style="color: var(--blue-bright); font-size: 11px; font-weight: 600;">Crack: 4.8M Years</div>
          </div>
        </div>
      </div>
    `
  },
  'diabetes-prediction': {
    title: 'Clinical Diabetes Prediction Classifier',
    domain: 'Healthcare ML / Supervised Classification',
    repo: 'https://github.com/hUSsAin976-tech/Diabetes-Prediction-Using-Clinical-Dataset',
    dataset: 'Pima Indians Diabetes Dataset (diabetes.csv)',
    summary: 'Benchmarked Random Forest, Logistic Regression, and KNN. Logistic Regression was selected for deployment despite Random Forest having marginally higher ROC-AUC (0.816 vs 0.813) because screening prioritizes recall (70.4%).',
    metrics: [
      { label: 'Chosen Model', value: 'Logistic Reg' },
      { label: 'Recall', value: '70.4%' },
      { label: 'ROC-AUC', value: '0.813' },
      { label: 'Clinical Focus', value: 'Screening Priority' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[ROC-AUC &amp; SENSITIVITY BENCHMARK]</div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div class="modal-viz-item" style="justify-content: space-between;">
            <span style="display: flex; align-items: center; gap: 8px;"><span class="modal-viz-dot"></span>Logistic Regression (Selected)</span>
            <span style="color: var(--blue-bright); font-weight: 700;">ROC-AUC 0.813 · Recall: 70.4%</span>
          </div>
          <div class="modal-viz-item" style="justify-content: space-between;">
            <span style="display: flex; align-items: center; gap: 8px;"><span class="modal-viz-dot" style="background: var(--grey);"></span>Random Forest</span>
            <span style="color: var(--grey); font-weight: 600;">ROC-AUC 0.816 · Recall: 63.8%</span>
          </div>
          <div class="modal-viz-item" style="justify-content: space-between;">
            <span style="display: flex; align-items: center; gap: 8px;"><span class="modal-viz-dot" style="background: var(--grey);"></span>KNN Classifier</span>
            <span style="color: var(--grey); font-weight: 600;">ROC-AUC 0.772 · Recall: 59.2%</span>
          </div>
        </div>
      </div>
    `
  },
  'career-advisory': {
    title: 'AI-Driven Career & Course Advisory System',
    domain: 'Expert Decision Engine / Python Tkinter GUI',
    repo: 'https://github.com/hUSsAin976-tech/AI-Driven-Career-Course-Advisory-Management-System',
    dataset: 'Academic profiling & Course prerequisite graphs',
    summary: 'Desktop AI engine developed in Python with Tkinter. Ingests student CGPA, subject competencies, and aptitude to generate customized career roadmaps across 40+ decision paths.',
    metrics: [
      { label: 'Interface', value: 'Python Tkinter' },
      { label: 'Decision Nodes', value: '40+ Paths' },
      { label: 'Logic Method', value: 'Weighted Rules' },
      { label: 'Output', value: 'Custom Roadmap' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[ROADMAP HEURISTIC PROFILE RUN]</div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Ingested Aptitude: Math (92%), Programming (96%), Logic (89%)</span>
          </div>
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Optimal Specialization: <strong style="color: var(--blue-bright);">Applied Machine Learning Engineer</strong></span>
          </div>
          <div class="modal-viz-item">
            <span class="modal-viz-dot"></span>
            <span>Recommended Sequence: Linear Algebra ➔ Deep Learning ➔ MLOps</span>
          </div>
        </div>
      </div>
    `
  },
  'pca-reduction': {
    title: 'Dimensionality Reduction with PCA Pipeline',
    domain: 'Unsupervised Feature Engineering & Eigendecomposition',
    repo: 'https://github.com/hUSsAin976-tech/Dimensionality-Reduction-with-PCA',
    dataset: 'UCI Wine Recognition Dataset (178 samples, 13 features)',
    summary: 'Standardized 13 chemical features, computed covariance eigendecomposition, and reduced to 2 principal components retaining 55.4% of total variance, with reconstruction error verified.',
    metrics: [
      { label: 'Input Features', value: '13 Dimensions' },
      { label: 'Reduced Space', value: '2 Components' },
      { label: 'Variance Retained', value: '55.4%' },
      { label: 'Loss Audit', value: 'Reconstruction Err' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[SCREE VARIANCE DISTRIBUTION (UCI WINE)]</div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div class="modal-viz-item" style="justify-content: space-between;">
            <span style="display: flex; align-items: center; gap: 8px;"><span class="modal-viz-dot"></span>PC1 (Eigenvector 1)</span>
            <span style="color: var(--grey); font-weight: 600;">36.2% variance</span>
          </div>
          <div class="modal-viz-item" style="justify-content: space-between;">
            <span style="display: flex; align-items: center; gap: 8px;"><span class="modal-viz-dot"></span>PC2 (Eigenvector 2)</span>
            <span style="color: var(--grey); font-weight: 600;">19.2% variance</span>
          </div>
          <div class="modal-viz-item" style="justify-content: space-between;">
            <span style="display: flex; align-items: center; gap: 8px;"><span class="modal-viz-dot"></span>Cumulative (PC1 + PC2)</span>
            <span style="color: var(--blue-bright); font-weight: 700;">55.4% retained in 2D space</span>
          </div>
        </div>
      </div>
    `
  },
  'flyrank-internship': {
    title: 'Machine Learning Internship at FlyRank',
    domain: 'Applied Industry ML & Production Pipelines',
    repo: 'https://github.com/hUSsAin976-tech/ML-internship-at-FlyRank',
    dataset: 'Production analytics & Ranking experimentation logs',
    summary: 'Developed missing-value imputation and feature scaling pipelines, evaluated model baselines against empirical benchmarks, and maintained reproducible PyTorch & Scikit-Learn research logs.',
    metrics: [
      { label: 'Company', value: 'FlyRank' },
      { label: 'Role', value: 'ML Intern' },
      { label: 'Pipelines', value: 'Ingest & Clean' },
      { label: 'Validation', value: 'PyTorch Benchmarks' }
    ],
    chartHtml: `
      <div class="modal-viz-panel">
        <div class="modal-viz-title">[FLYRANK PRODUCTION PIPELINE FLOW]</div>
        <div class="modal-viz-item" style="line-height: 1.6;">
          <span class="modal-viz-dot"></span>
          <span>1. Raw Ingestion &nbsp;➔&nbsp; 2. Missing Value Imputation &nbsp;➔&nbsp; 3. Feature Scaling &nbsp;➔&nbsp; <strong style="color: var(--blue-bright);">4. Benchmark Evaluation</strong></span>
        </div>
      </div>
    `
  }
};

document.addEventListener('DOMContentLoaded', () => {
  window.PROJECT_OUTPUTS = PROJECT_OUTPUTS;
  initScrollReveals();
  initThemeAwareNav();
  initNavScrollSpy();
  initScrollProgressEngines();
  initProcessNotesActive();
  initSkillsBarsFill();
  initModals();
  initMobileNav();
  initBackToTop();

  // Exposed for portfolio-renderer.js after dynamic CMS hydration
  window.reinitPortfolioInteractive = () => {
    initScrollReveals();
    initThemeAwareNav();
    initNavScrollSpy();
    initProcessNotesActive();
    initSkillsBarsFill();
    bindDynamicModalTriggers();
  };
});

// --------------------------------------------------------------------------
// 1. ONE-TIME SCROLL REVEALS ([data-reveal])
// --------------------------------------------------------------------------
function initScrollReveals() {
  const revealElements = document.querySelectorAll('[data-reveal]');
  if (!revealElements.length) return;

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -8% 0px'
  });

  revealElements.forEach((el, index) => {
    el.style.setProperty('--d', `${(index % 6) * 90}ms`);
    revealObserver.observe(el);
  });
}

// --------------------------------------------------------------------------
// 2. THEME-AWARE NAV ([data-nav="light" | "dark"])
// --------------------------------------------------------------------------
function initThemeAwareNav() {
  const nav = document.querySelector('.site-nav');
  const sections = document.querySelectorAll('section[data-theme], header[data-theme]');
  if (!nav || !sections.length) return;

  const themeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const theme = entry.target.getAttribute('data-theme');
        if (theme) {
          nav.setAttribute('data-nav', theme);
        }
      }
    });
  }, {
    rootMargin: '-40px 0px -85% 0px',
    threshold: 0
  });

  sections.forEach(s => themeObserver.observe(s));
}

// --------------------------------------------------------------------------
// 3. SCROLL PROGRESS (PROCESS PATH & TIMELINE FILL)
// --------------------------------------------------------------------------
function initScrollProgressEngines() {
  const processSection = document.getElementById('how-i-work');
  const processPath = document.querySelector('.process-path');
  const timelineSection = document.getElementById('experience-timeline');
  const timelineFill = document.querySelector('.timeline-fill');

  let pathLength = 0;
  if (processPath) {
    try {
      pathLength = processPath.getTotalLength();
      processPath.style.strokeDasharray = pathLength;
      processPath.style.strokeDashoffset = pathLength;
    } catch (e) {
      pathLength = 1000;
    }
  }

  function getProgress(section) {
    if (!section) return 0;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    return Math.min(1, Math.max(0, (vh * 0.6 - rect.top) / (rect.height * 0.9)));
  }

  function onScroll() {
    // Process path draw
    if (processPath && processSection) {
      const p = getProgress(processSection);
      processPath.style.strokeDashoffset = pathLength * (1 - p);
    }

    // Timeline fill line
    if (timelineFill && timelineSection) {
      const t = getProgress(timelineSection);
      timelineFill.style.transform = `scaleY(${t})`;
    }
  }

  window.addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  onScroll();
}

// --------------------------------------------------------------------------
// 4. PROCESS STICKY NOTES ACTIVE STATE (SEQUENTIAL 1 -> 2 -> 3 -> 4 TRANSITION)
// --------------------------------------------------------------------------
function initProcessNotesActive() {
  const section = document.getElementById('how-i-work');
  const notes = document.querySelectorAll('.sticky-note');
  if (!section || !notes.length) return;

  function updateActiveNote() {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;

    // Check if section is within or near the viewport
    if (rect.bottom < 50 || rect.top > vh - 50) {
      return;
    }

    // Scroll progress as section travels through viewport
    const scrollRange = rect.height + vh * 0.35;
    const scrolled = (vh * 0.7) - rect.top;
    const progress = Math.min(1, Math.max(0, scrolled / scrollRange));

    // Evenly divided stages for the 4 cards:
    // Scrolling DOWN: Card 1 -> Card 2 -> Card 3 -> Card 4
    // Scrolling UP:   Card 4 -> Card 3 -> Card 2 -> Card 1
    let activeIndex = 0;
    if (progress < 0.25) {
      activeIndex = 0; // 01 // STEP Baseline
    } else if (progress < 0.50) {
      activeIndex = 1; // 02 // STEP Model
    } else if (progress < 0.75) {
      activeIndex = 2; // 03 // STEP Evaluate
    } else {
      activeIndex = 3; // 04 // STEP Report
    }

    notes.forEach((note, idx) => {
      if (idx === activeIndex) {
        note.classList.add('is-active');
      } else {
        note.classList.remove('is-active');
      }
    });
  }

  window.addEventListener('scroll', () => requestAnimationFrame(updateActiveNote), { passive: true });
  updateActiveNote();
}

// --------------------------------------------------------------------------
// 5. SKILLS BARS FILL ON SCROLL
// --------------------------------------------------------------------------
function initSkillsBarsFill() {
  const skillCards = document.querySelectorAll('.skills-section .glass-card');
  if (!skillCards.length) return;

  const skillsObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const bars = entry.target.querySelectorAll('.skill-bar-fill');
        bars.forEach(bar => {
          const targetWidth = bar.getAttribute('data-width');
          if (targetWidth) {
            bar.style.width = targetWidth;
          }
        });
        obs.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.2
  });

  skillCards.forEach(c => skillsObserver.observe(c));
}

// --------------------------------------------------------------------------
// 6. MODALS LOGIC (PREVIEW, ANTHROPIC FOLDER, CERTIFICATE LIGHTBOX)
// --------------------------------------------------------------------------
function bindDynamicModalTriggers() {
  const previewModal = document.getElementById('previewModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalDomain = document.getElementById('modalDomain');
  const modalSummary = document.getElementById('modalSummary');
  const modalMetrics = document.getElementById('modalMetrics');
  const modalChart = document.getElementById('modalChart');
  const modalRepoLink = document.getElementById('modalRepoLink');
  const anthropicFolderModal = document.getElementById('anthropicFolderModal');
  const certModal = document.getElementById('certModal');
  const certModalTitle = document.getElementById('certModalTitle');
  const certModalIssuer = document.getElementById('certModalIssuer');
  const certModalImg = document.getElementById('certModalImg');
  const certModalDirectLink = document.getElementById('certModalDirectLink');
  const certModalVerifyLink = document.getElementById('certModalVerifyLink');

  document.querySelectorAll('[data-project]').forEach(trigger => {
    if (trigger.dataset.modalBound) return;
    trigger.dataset.modalBound = '1';
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const projKey = trigger.getAttribute('data-project');
      const data = (window.PROJECT_OUTPUTS || PROJECT_OUTPUTS)[projKey];
      if (!data || !previewModal) return;

      modalTitle.textContent = data.title;
      modalDomain.textContent = data.domain;
      modalSummary.textContent = data.summary;
      modalRepoLink.setAttribute('href', data.repo);

      modalMetrics.innerHTML = data.metrics.map(m => `
        <div class="modal-metric-card">
          <div class="modal-metric-label">${m.label}</div>
          <div class="modal-metric-val">${m.value}</div>
        </div>
      `).join('');

      modalChart.innerHTML = data.chartHtml;
      previewModal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });
  });

  document.querySelectorAll('.anthropic-folder-trigger').forEach(trigger => {
    if (trigger.dataset.modalBound) return;
    trigger.dataset.modalBound = '1';
    const openFolder = (e) => {
      e.preventDefault();
      if (anthropicFolderModal) {
        anthropicFolderModal.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      }
    };
    trigger.addEventListener('click', openFolder);
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') openFolder(e);
    });
  });

  document.querySelectorAll('.cert-lightbox-trigger').forEach(trigger => {
    if (trigger.dataset.modalBound) return;
    trigger.dataset.modalBound = '1';
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      if (!certModal) return;
      const img = trigger.getAttribute('data-cert-img') || trigger.getAttribute('href');
      const title = trigger.getAttribute('data-cert-title') || 'Verified Credential';
      const issuer = trigger.getAttribute('data-cert-issuer') || 'Anthropic Academy';
      const pdf = trigger.getAttribute('data-cert-pdf') || img;
      const verifyUrl = trigger.getAttribute('data-cert-verify');
      const cta = trigger.getAttribute('data-cert-cta') || 'Open Full Resolution / PDF →';

      if (certModalImg) certModalImg.src = img;
      if (certModalTitle) certModalTitle.textContent = title;
      if (certModalIssuer) certModalIssuer.textContent = issuer;
      if (certModalDirectLink) {
        certModalDirectLink.href = pdf || img;
        certModalDirectLink.textContent = cta;
        certModalDirectLink.classList.toggle('btn-pill-ghost', Boolean(verifyUrl));
        certModalDirectLink.classList.toggle('btn-pill-blue', !verifyUrl);
      }
      if (certModalVerifyLink) {
        if (verifyUrl) {
          certModalVerifyLink.href = verifyUrl;
          certModalVerifyLink.style.display = 'inline-flex';
        } else {
          certModalVerifyLink.style.display = 'none';
        }
      }

      certModal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });
  });
}

function initModals() {
  const previewModal = document.getElementById('previewModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const anthropicFolderModal = document.getElementById('anthropicFolderModal');
  const anthropicFolderCloseBtn = document.getElementById('anthropicFolderCloseBtn');
  const certModal = document.getElementById('certModal');
  const certModalCloseBtn = document.getElementById('certModalCloseBtn');

  bindDynamicModalTriggers();

  if (modalCloseBtn && previewModal) {
    modalCloseBtn.addEventListener('click', () => {
      previewModal.classList.remove('is-open');
      document.body.style.overflow = '';
    });
  }

  if (anthropicFolderCloseBtn && anthropicFolderModal) {
    anthropicFolderCloseBtn.addEventListener('click', () => {
      anthropicFolderModal.classList.remove('is-open');
      document.body.style.overflow = '';
    });
  }

  if (certModalCloseBtn && certModal) {
    certModalCloseBtn.addEventListener('click', () => {
      certModal.classList.remove('is-open');
      if (!anthropicFolderModal || !anthropicFolderModal.classList.contains('is-open')) {
        document.body.style.overflow = '';
      }
    });
  }

  // Close modals on overlay backdrop click
  [previewModal, anthropicFolderModal, certModal].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('is-open');
          const anyStillOpen = [previewModal, anthropicFolderModal, certModal].some(
            m => m && m.classList.contains('is-open')
          );
          if (!anyStillOpen) document.body.style.overflow = '';
        }
      });
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      [previewModal, anthropicFolderModal, certModal].forEach(m => {
        if (m && m.classList.contains('is-open')) {
          m.classList.remove('is-open');
          document.body.style.overflow = '';
        }
      });
    }
  });
}

// --------------------------------------------------------------------------
// 7. MOBILE MENU TOGGLE
// --------------------------------------------------------------------------
function initMobileNav() {
  const toggleBtn = document.getElementById('navMobileToggle');
  const navMenu = document.querySelector('.nav-links-menu');
  if (!toggleBtn || !navMenu) return;

  toggleBtn.addEventListener('click', () => {
    const isVisible = navMenu.style.display === 'flex';
    navMenu.style.display = isVisible ? 'none' : 'flex';
    if (!isVisible) {
      navMenu.style.flexDirection = 'column';
      navMenu.style.position = 'fixed';
      navMenu.style.top = '70px';
      navMenu.style.left = '20px';
      navMenu.style.right = '20px';
      navMenu.style.background = '#0A0A0B';
      navMenu.style.padding = '24px';
      navMenu.style.borderRadius = '16px';
      navMenu.style.border = '1px solid #26262B';
      navMenu.style.zIndex = '300';
    }
  });

  navMenu.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 900) {
        navMenu.style.display = 'none';
      }
    });
  });
}

// --------------------------------------------------------------------------
// 8. BACK TO TOP
// --------------------------------------------------------------------------
function initBackToTop() {
  const backToTopBtn = document.getElementById('backToTopBtn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// --------------------------------------------------------------------------
// 9. NAV SCROLLSPY — HIGHLIGHT ACTIVE SECTION
// --------------------------------------------------------------------------
function initNavScrollSpy() {
  const navLinks = document.querySelectorAll('.nav-link');
  if (!navLinks.length) return;

  // Build a map of href -> link element
  const linkMap = new Map();
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href && href.startsWith('#')) {
      linkMap.set(href.substring(1), link);
    }
  });

  // Collect section IDs from the nav links
  const sectionIds = Array.from(linkMap.keys());
  const sections = sectionIds
    .map(id => document.getElementById(id))
    .filter(Boolean);

  if (!sections.length) return;

  function updateActiveLink() {
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    let currentId = sectionIds[0]; // default to first

    // If at the very bottom of the page, activate last section
    if ((scrollY + viewportHeight) >= document.documentElement.scrollHeight - 40) {
      currentId = sectionIds[sectionIds.length - 1];
    } else {
      // Find the section whose top is closest to being at or above 30% of viewport
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= viewportHeight * 0.35) {
          currentId = section.id;
        }
      }
    }

    navLinks.forEach(link => link.classList.remove('active'));
    const activeLink = linkMap.get(currentId);
    if (activeLink) {
      activeLink.classList.add('active');
    }
  }

  window.addEventListener('scroll', () => requestAnimationFrame(updateActiveLink), { passive: true });
  updateActiveLink();
}