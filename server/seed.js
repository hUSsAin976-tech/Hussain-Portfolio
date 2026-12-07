const fs = require('fs');
const path = require('path');
const { db, logActivity, saveVersion } = require('./db');
const { hashPassword } = require('./auth');

const ROOT_DIR = path.resolve(__dirname, '..');

const DEFAULT_THEME = {
  mode: 'dark',
  primaryColor: '#1F4FE0',
  secondaryColor: '#4D74FF',
  deepAccentColor: '#1639B0',
  darkBgColor: '#0A0A0B',
  lightBgColor: '#FFFFFF',
  cardColor: '#131316',
  fontFamily: 'Inter',
  monoFontFamily: 'JetBrains Mono',
  baseFontSize: 17,
  headingScale: 1,
  buttonStyle: 'pill',
  borderRadius: 16,
  sectionSpacing: 112,
  maxProjectsDisplayed: 6,
};

function guessMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.pdf': 'application/pdf',
  };
  return map[ext] || 'application/octet-stream';
}

function indexExistingMedia() {
  const dirs = [
    { dir: path.join(ROOT_DIR, 'assets'), folder: 'assets', baseRel: 'assets' },
    { dir: path.join(ROOT_DIR, 'assets', 'certs'), folder: 'certificates', baseRel: 'assets/certs' },
    { dir: path.join(ROOT_DIR, 'assets', 'uploads'), folder: 'uploads', baseRel: 'assets/uploads' },
    { dir: path.join(ROOT_DIR, 'Anthropic certification'), folder: 'anthropic-certs', baseRel: 'Anthropic certification' },
  ];

  const allowedExt = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.pdf']);
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO media (filename, original_name, relative_path, mime_type, size_bytes, folder, alt_text)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const { dir, folder, baseRel } of dirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!allowedExt.has(ext)) continue;
      const fullPath = path.join(dir, entry.name);
      const stat = fs.statSync(fullPath);
      const relPath = `${baseRel}/${entry.name}`;
      insertStmt.run(
        entry.name,
        entry.name,
        relPath,
        guessMime(fullPath),
        stat.size,
        folder,
        entry.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
      );
    }
  }
}

function seedDatabase() {
  // 1. Ensure default admin user exists
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (userCount === 0) {
    const email = process.env.ADMIN_EMAIL || 'admin@hussainportfolio.local';
    const password = process.env.ADMIN_PASSWORD || 'Admin@1234';
    const name = process.env.ADMIN_NAME || 'Hussain Afroz Khan';
    db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)').run(
      email,
      name,
      hashPassword(password),
      'admin'
    );
  }

  // 2. Seed Profile
  const profileCount = db.prepare('SELECT COUNT(*) as c FROM profile').get().c;
  if (profileCount === 0) {
    db.prepare(`
      INSERT INTO profile (
        id, full_name, headline, hero_badge, hero_heading, hero_highlight, hero_subtext,
        biography, introduction, profile_image, location, email,
        github_url, linkedin_url, resume_url, cv_url,
        cta_primary_label, cta_primary_href, cta_secondary_label, cta_secondary_href,
        contact_quote, contact_subtext,
        footer_left_title, footer_left_sub, footer_center_title, footer_right_title, footer_copyright
      ) VALUES (
        1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `).run(
      'Hussain Afroz Khan',
      'Machine Learning Engineer & BS AI Student',
      'AI Student @ NIIT LAHORE',
      'Building pragmatic machine learning systems with',
      'Honest Engineering',
      'BS AI student specializing in deep neural architectures, time-series forecasting, and empirical data classification. Moving past ungrounded marketing hype to deliver reproducible, benchmark-proven results.',
      'BS Artificial Intelligence student at NASTP Institute of Information Technology (NIIT), Lahore and Machine Learning Intern at FlyRank AI. Focused on empirical benchmarking, deep neural networks, continuous behavioral biometrics, and reproducible ML pipelines.',
      'I build machine learning models grounded in honest empirical evaluation—starting with simple baselines, validating rigorously, and shipping what actually wins.',
      'assets/hero-avatar.jpg',
      'Lahore, Pakistan',
      'khanhussainafroz@gmail.com',
      'https://github.com/hUSsAin976-tech',
      'https://www.linkedin.com/in/hussain-afroz-khan-5b0a012b5',
      'resume.html',
      'cv.html',
      'My Projects',
      '#projects',
      'Contact',
      '#contact',
      "Let's engineer models that prove themselves.",
      'Open to research, machine learning internships, and engineering opportunities.',
      'AI & MACHINE LEARNING',
      'Python · Scikit-Learn · PyTorch',
      'BS AI · NIIT LAHORE',
      'AVAILABLE FOR OPPORTUNITIES',
      '© 2026 Hussain Afroz Khan'
    );
  }

  // 3. Seed Projects (Real 6 projects from index.html & script.js)
  const projectCount = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  if (projectCount === 0) {
    const projects = [
      {
        slug: 'keyguard-ai',
        title: 'KeyGuard AI — Keystroke Authentication Chatbot',
        short_description:
          'Real-time continuous biometric authentication using keystroke dynamics. A multi-user LSTM neural network identifies the authorized typist through latency, dwell-time, and flight-time patterns — with temporal risk smoothing, anomaly rejection, and zero passwords required.',
        detailed_description:
          'Real-time zero-password biometric authentication using multi-user LSTM neural network. Analyzes latency, dwell-time, and digraph patterns with temporal risk smoothing and anomaly rejection.',
        thumbnail: 'assets/keyguard-interface.png',
        images: ['assets/keyguard-interface.png'],
        technologies: ['PyTorch LSTM', 'FastAPI', 'Biometrics', 'Gemini AI'],
        category: 'AI Biometrics',
        badge_text: 'AI BIOMETRICS',
        meta_label: 'Live',
        stat_badge: 'Zero-Password',
        github_url: 'https://github.com/hUSsAin976-tech/Keystroke-Authentication-Chatbot',
        live_url: 'https://keyguardai.netlify.app/',
        start_date: '2026-08',
        completion_date: '2026-10',
        is_featured: 1,
        sort_order: 1,
        modal_data: {
          domain: 'Biometric Security & Deep Learning',
          dataset: 'Continuous Keystroke Latency & Flight Dynamics',
          summary:
            'Real-time zero-password biometric authentication using multi-user LSTM neural network. Analyzes latency, dwell-time, and digraph patterns with temporal risk smoothing and anomaly rejection.',
          metrics: [
            { label: 'Architecture', value: 'Multi-User LSTM' },
            { label: 'Signals Tracked', value: '6 Dynamics' },
            { label: 'Auth Method', value: 'Zero-Password' },
            { label: 'Backend', value: 'FastAPI + WSS' },
          ],
          vizTitle: '[KEYGUARD AI BIOMETRIC SIGNALS TRACKED]',
          vizItems: ['Dwell Time', 'Flight Time', 'Typing rhythm', 'Time between specific key pairs'],
        },
      },
      {
        slug: 'toyota-stock',
        title: 'Stock Price Forecasting (LSTM vs Linear Regression)',
        short_description:
          'Rigorous comparative financial modeling on Toyota 20-year daily stock data (1,007-day held-out test set). Linear Regression outperformed a 4-layer Deep LSTM on every evaluated metric — lower RMSE, lower MAE, and superior generalization.',
        detailed_description:
          'Trained a 4-layer Deep LSTM against a Linear Regression baseline to predict Close price on a held-out test set (1,007 days). Linear Regression won on every metric — lower RMSE, lower MAE, lower MSE, and superior R² generalization.',
        thumbnail: 'assets/toyota-benchmark-metrics.png',
        images: ['assets/toyota-benchmark-metrics.png'],
        technologies: ['Python', 'LSTM / Keras', 'Linear Regression', 'Pandas', 'Matplotlib'],
        category: 'Time-Series',
        badge_text: 'FLAGSHIP BENCHMARK // TIME-SERIES',
        meta_label: 'TOYOTA 20Y CORPUS',
        stat_badge: 'R² 0.99',
        github_url: 'https://github.com/hUSsAin976-tech/Stock-price-Forecasting-Project-Using-LSTM-and-Linear-Regression',
        live_url: '',
        start_date: '2026-05',
        completion_date: '2026-06',
        is_featured: 1,
        sort_order: 2,
        modal_data: {
          domain: 'Deep Learning / Financial Time-Series',
          dataset: 'Toyota 20-Year Daily Stock Data (toyota_stock_20y.csv)',
          summary:
            'Trained a 4-layer Deep LSTM against a Linear Regression baseline to predict Close price on a held-out test set (1,007 days). Linear Regression won on every metric — lower RMSE, lower MAE, lower MSE, and superior R² generalization.',
          metrics: [
            { label: 'R² (LR vs LSTM)', value: '0.99 vs 0.98' },
            { label: 'MSE (Lower = Better)', value: '9.99 vs 17.75' },
            { label: 'RMSE (Lower = Better)', value: '3.20 vs 4.44' },
            { label: 'MAE (Lower = Better)', value: '1.42 vs 2.23' },
          ],
          vizTitle: '[NOTEBOOK EVALUATION BENCHMARK: LSTM vs LINEAR REGRESSION]',
          vizImage: 'assets/toyota-benchmark-metrics.png',
        },
      },
      {
        slug: 'diabetes-prediction',
        title: 'Clinical Diabetes Prediction Classifier',
        short_description:
          'Benchmarked Random Forest, Logistic Regression, and KNN on Pima Indians clinical dataset. Selected Logistic Regression because medical screening demands catching true positives (higher recall) rather than marginal ROC-AUC.',
        detailed_description:
          'Benchmarked Random Forest, Logistic Regression, and KNN. Logistic Regression was selected for deployment despite Random Forest having marginally higher ROC-AUC (0.816 vs 0.813) because screening prioritizes recall (70.4%).',
        thumbnail: '',
        images: [],
        technologies: ['Python', 'Scikit-Learn', 'Logistic Regression', 'Random Forest', 'Pandas'],
        category: 'Healthcare ML',
        badge_text: 'HEALTHCARE ML',
        meta_label: 'Pima Clinical Dataset',
        stat_badge: 'Recall 70.4%',
        github_url: 'https://github.com/hUSsAin976-tech/Diabetes-Prediction-Using-Clinical-Dataset',
        live_url: '',
        start_date: '2026-03',
        completion_date: '2026-04',
        is_featured: 0,
        sort_order: 3,
        modal_data: {
          domain: 'Healthcare ML / Supervised Classification',
          dataset: 'Pima Indians Diabetes Dataset (diabetes.csv)',
          summary:
            'Benchmarked Random Forest, Logistic Regression, and KNN. Logistic Regression was selected for deployment despite Random Forest having marginally higher ROC-AUC (0.816 vs 0.813) because screening prioritizes recall (70.4%).',
          metrics: [
            { label: 'Chosen Model', value: 'Logistic Reg' },
            { label: 'Recall', value: '70.4%' },
            { label: 'ROC-AUC', value: '0.813' },
            { label: 'Clinical Focus', value: 'Screening Priority' },
          ],
        },
      },
      {
        slug: 'password-checker',
        title: 'Intelligent Password Strength Checker',
        short_description:
          'Machine learning security implementation trained on 100,000+ authentic leaked records from the RockYou breach corpus to calculate Shannon character entropy and predict brute-force crack vulnerability.',
        detailed_description:
          'Analyzes password complexity against real-world breach data using Shannon character entropy and n-gram statistical frequency to audit crack vulnerability in under 1 millisecond.',
        thumbnail: '',
        images: [],
        technologies: ['Python', 'Scikit-Learn', 'Information Theory', 'Tkinter'],
        category: 'Security ML',
        badge_text: 'SECURITY ML',
        meta_label: 'RockYou Corpus',
        stat_badge: '< 1 ms / audit',
        github_url: 'https://github.com/hUSsAin976-tech/Intelligent-Password-Strength-Checker',
        live_url: '',
        start_date: '2026-02',
        completion_date: '2026-03',
        is_featured: 0,
        sort_order: 4,
        modal_data: {
          domain: 'Security Machine Learning & Information Theory',
          dataset: 'RockYou Breach Corpus (100,000+ leaked passwords)',
          summary:
            'Analyzes password complexity against real-world breach data using Shannon character entropy and n-gram statistical frequency to audit crack vulnerability in under 1 millisecond.',
          metrics: [
            { label: 'Breach Corpus', value: '100k+ Leaked' },
            { label: 'Audit Speed', value: '< 1ms / Audit' },
            { label: 'Entropy Metric', value: 'Shannon Bits' },
            { label: 'Interface', value: 'Interactive GUI' },
          ],
        },
      },
      {
        slug: 'pca-reduction',
        title: 'Dimensionality Reduction with PCA Pipeline',
        short_description:
          'UCI Wine Recognition dataset (178 samples, 13 chemical features) reduced to 2 principal components. Includes standardization, scree variance plot, 2D scatter, and inverse-transform reconstruction error reporting.',
        detailed_description:
          'Standardized 13 chemical features, computed covariance eigendecomposition, and reduced to 2 principal components retaining 55.4% of total variance, with reconstruction error verified.',
        thumbnail: '',
        images: [],
        technologies: ['Python', 'NumPy', 'Scikit-Learn', 'PCA', 'Matplotlib'],
        category: 'Feature Engineering',
        badge_text: 'UNSUPERVISED ML',
        meta_label: 'UCI Wine Dataset',
        stat_badge: '55.4% variance',
        github_url: 'https://github.com/hUSsAin976-tech/Dimensionality-Reduction-with-PCA',
        live_url: '',
        start_date: '2026-01',
        completion_date: '2026-02',
        is_featured: 0,
        sort_order: 5,
        modal_data: {
          domain: 'Unsupervised Feature Engineering & Eigendecomposition',
          dataset: 'UCI Wine Recognition Dataset (178 samples, 13 features)',
          summary:
            'Standardized 13 chemical features, computed covariance eigendecomposition, and reduced to 2 principal components retaining 55.4% of total variance, with reconstruction error verified.',
          metrics: [
            { label: 'Input Features', value: '13 Dimensions' },
            { label: 'Reduced Space', value: '2 Components' },
            { label: 'Variance Retained', value: '55.4%' },
            { label: 'Loss Audit', value: 'Reconstruction Err' },
          ],
        },
      },
      {
        slug: 'career-advisory',
        title: 'AI-Driven Career & Course Advisory System',
        short_description:
          'Algorithmic recommendation engine built in Python with Tkinter. Ingests student CGPA, subject proficiencies, and preferences to output customized curriculum sequences across 40+ decision branches.',
        detailed_description:
          'Desktop AI engine developed in Python with Tkinter. Ingests student CGPA, subject competencies, and aptitude to generate customized career roadmaps across 40+ decision paths.',
        thumbnail: '',
        images: [],
        technologies: ['Python', 'Tkinter', 'Rule-Based AI', 'Graph Algorithms'],
        category: 'Decision Systems',
        badge_text: 'DECISION ENGINE',
        meta_label: '40+ Decision Paths',
        stat_badge: '40+ paths',
        github_url: 'https://github.com/hUSsAin976-tech/AI-Driven-Career-Course-Advisory-Management-System',
        live_url: '',
        start_date: '2025-10',
        completion_date: '2025-12',
        is_featured: 0,
        sort_order: 6,
        modal_data: {
          domain: 'Expert Decision Engine / Python Tkinter GUI',
          dataset: 'Academic profiling & Course prerequisite graphs',
          summary:
            'Desktop AI engine developed in Python with Tkinter. Ingests student CGPA, subject competencies, and aptitude to generate customized career roadmaps across 40+ decision paths.',
          metrics: [
            { label: 'Interface', value: 'Python Tkinter' },
            { label: 'Decision Nodes', value: '40+ Paths' },
            { label: 'Logic Method', value: 'Weighted Rules' },
            { label: 'Output', value: 'Custom Roadmap' },
          ],
        },
      },
    ];

    const stmt = db.prepare(`
      INSERT INTO projects (
        slug, title, short_description, detailed_description, thumbnail, images,
        technologies, category, badge_text, meta_label, stat_badge,
        github_url, live_url, start_date, completion_date, is_featured, status, sort_order, modal_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
    `);

    for (const p of projects) {
      stmt.run(
        p.slug, p.title, p.short_description, p.detailed_description, p.thumbnail,
        JSON.stringify(p.images), JSON.stringify(p.technologies), p.category,
        p.badge_text, p.meta_label, p.stat_badge, p.github_url, p.live_url,
        p.start_date, p.completion_date, p.is_featured, p.sort_order, JSON.stringify(p.modal_data)
      );
    }
  }

  // 4. Seed Certificates (5 main + 10 Anthropic Academy grouped certs)
  const certCount = db.prepare('SELECT COUNT(*) as c FROM certificates').get().c;
  if (certCount === 0) {
    const certs = [
      {
        title: 'Generative & Agentic AI Developer',
        issuer: 'Pak Angels · ASPIRE Pakistan (HEC · NCEAC · PEC · iCodeGuru)',
        issue_date: 'Oct 2026',
        credential_id: 'PAGAI-TP-1049',
        verification_url: 'https://aspirepk.org/hub/certificate/3cef82c5-e43a-46f3-a6fc-764cab627dc1/',
        description: 'Awarded Top Performer in HEC, NCEAC & PEC Cohort 11 (ID: PAGAI-TP-1049). Built KeyGuard AI and multi-agent systems.',
        category: 'Generative AI',
        group_name: '',
        image_url: 'assets/certs/pak-angels-genai-top-performer.jpg',
        pdf_url: 'https://aspirepk.org/hub/certificate/3cef82c5-e43a-46f3-a6fc-764cab627dc1/',
        badge_label: 'Top Performer',
        logo_type: 'image',
        sort_order: 1,
      },
      {
        title: 'Machine Learning Internship',
        issuer: 'FlyRank AI Corp.',
        issue_date: 'Jul – Aug 2026',
        credential_id: 'FR-D11-8F666-BFA37',
        verification_url: 'https://internship.flyrank.ai/verify',
        description: 'Completed 25 hands-on ML engineering assignments & Google Search Ranking Capstone (ID: FR-D11-8F666-BFA37).',
        category: 'Machine Learning',
        group_name: '',
        image_url: 'assets/certs/flyrank-ml-internship.jpg',
        pdf_url: 'https://internship.flyrank.ai/verify',
        badge_label: '',
        logo_type: 'image',
        sort_order: 2,
      },
      {
        title: 'Generative AI: Prompt Engineering Basics',
        issuer: 'IBM · Coursera',
        issue_date: '2025',
        credential_id: '4PXUT9XNLGAI',
        verification_url: 'https://www.coursera.org/account/accomplishments/verify/4PXUT9XNLGAI',
        description: 'Structured prompt design, zero-shot and few-shot prompting, and reliable LLM evaluation workflows.',
        category: 'Generative AI',
        group_name: '',
        image_url: '',
        pdf_url: '',
        badge_label: '',
        logo_type: 'ibm',
        sort_order: 3,
      },
      {
        title: 'Data Analysis',
        issuer: 'HP LIFE',
        issue_date: '2025',
        credential_id: '1032158f-63de-4cf2-972f-431c6077ceb2',
        verification_url: 'https://www.life-global.org/certificate/1032158f-63de-4cf2-972f-431c6077ceb2',
        description: 'Data collection, exploratory analysis, KPI interpretation, and evidence-backed business decision making.',
        category: 'Data Analytics',
        group_name: '',
        image_url: '',
        pdf_url: '',
        badge_label: '',
        logo_type: 'hp',
        sort_order: 4,
      },
      {
        title: 'Web Application Development',
        issuer: 'NASTP Institute of Information Technology (NIIT), Lahore',
        issue_date: 'Aug 2025',
        credential_id: 'NIIT/WD/2025/09',
        verification_url: '',
        description: 'Practical web application development certification completed at NASTP Institute of IT (Serial: NIIT/WD/2025/09).',
        category: 'Web Development',
        group_name: '',
        image_url: 'assets/certs/web-app-dev-cert.jpg',
        pdf_url: 'assets/certs/web-app-dev-cert.jpg',
        badge_label: '',
        logo_type: 'image',
        sort_order: 5,
      },
      // 10 Anthropic Academy Certificates
      {
        title: 'Claude 101',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'tbn2zcz7yoat',
        verification_url: 'https://verify.skilljar.com/c/tbn2zcz7yoat',
        description: 'Anthropic Academy Credential covering Claude fundamentals and applied workflows.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/Claude 101 Certificate.png',
        pdf_url: 'Anthropic certification/Claude 101 Certificate.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 6,
      },
      {
        title: 'AI Fluency for Builders',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'cviktsjfxm79',
        verification_url: 'https://verify.skilljar.com/c/cviktsjfxm79',
        description: 'Anthropic Engineering Track for AI application builders.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-AI Fluency for builders.png',
        pdf_url: 'Anthropic certification/certificate-AI Fluency for builders.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 7,
      },
      {
        title: 'Introduction to Claude Cowork',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'dx6crc7robya',
        verification_url: 'https://verify.skilljar.com/c/dx6crc7robya',
        description: 'Anthropic Workflow Credential for collaborative AI assistance.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-Introduction to cloude Cowork.png',
        pdf_url: 'Anthropic certification/certificate-Introduction to cloude Cowork.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 8,
      },
      {
        title: 'AI Fluency: Framework & Foundations',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'vc6xsni3qzbc',
        verification_url: 'https://verify.skilljar.com/c/vc6xsni3qzbc',
        description: 'Anthropic Foundational Credential on the 4D AI Fluency Framework.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-AI Fluency Framework and Foundation.png',
        pdf_url: 'Anthropic certification/certificate-AI Fluency Framework and Foundation.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 9,
      },
      {
        title: 'AI Capabilities and Limitations',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'e2okzvdg75fk',
        verification_url: 'https://verify.skilljar.com/c/e2okzvdg75fk',
        description: 'Anthropic Evaluation Credential on assessing model capabilities and failure modes.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-AI Fluency Capibilities and limitaion.png',
        pdf_url: 'Anthropic certification/certificate-AI Fluency Capibilities and limitaion.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 10,
      },
      {
        title: 'AI Fluency for Students',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'rwhc39w5isjs',
        verification_url: 'https://verify.skilljar.com/c/rwhc39w5isjs',
        description: 'Anthropic Academic Credential for responsible and effective AI use in research and study.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate- AI fluency for students.png',
        pdf_url: 'Anthropic certification/certificate- AI fluency for students.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 11,
      },
      {
        title: 'Teaching AI Fluency',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: '69shf36zhh2s',
        verification_url: 'https://verify.skilljar.com/c/69shf36zhh2s',
        description: 'Anthropic Pedagogy Credential for teaching AI fluency frameworks.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-Teaching AI fluency Framework.png',
        pdf_url: 'Anthropic certification/certificate-Teaching AI fluency Framework.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 12,
      },
      {
        title: 'AI Fluency for Small Businesses',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 's4c7aa6amm7y',
        verification_url: 'https://verify.skilljar.com/c/s4c7aa6amm7y',
        description: 'Anthropic Industry Credential for practical small-business AI adoption.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-AI Flluency for small business.png',
        pdf_url: 'Anthropic certification/certificate-AI Flluency for small business.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 13,
      },
      {
        title: 'AI Fluency for Educators',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'rae7j6owqcgr',
        verification_url: 'https://verify.skilljar.com/c/rae7j6owqcgr',
        description: 'Anthropic Education Credential for integrating AI into curriculum design.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-AI Fluency for Educators.png',
        pdf_url: 'Anthropic certification/certificate-AI Fluency for Educators.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 14,
      },
      {
        title: 'AI Fluency for Nonprofits',
        issuer: 'Anthropic Academy · Skilljar Verified',
        issue_date: '2026',
        credential_id: 'c98qcvevo6so',
        verification_url: 'https://verify.skilljar.com/c/c98qcvevo6so',
        description: 'Anthropic Non-Profit Credential for high-impact mission-driven AI workflows.',
        category: 'Anthropic Academy',
        group_name: 'Anthropic Academy',
        image_url: 'Anthropic certification/certificate-AI fluency for non profit.png',
        pdf_url: 'Anthropic certification/certificate-AI fluency for non profit.pdf',
        badge_label: '',
        logo_type: 'image',
        sort_order: 15,
      },
    ];

    const stmt = db.prepare(`
      INSERT INTO certificates (
        title, issuer, issue_date, credential_id, verification_url, description,
        category, group_name, image_url, pdf_url, badge_label, logo_type, status, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
    `);

    for (const c of certs) {
      stmt.run(
        c.title, c.issuer, c.issue_date, c.credential_id, c.verification_url, c.description,
        c.category, c.group_name, c.image_url, c.pdf_url, c.badge_label, c.logo_type, c.sort_order
      );
    }
  }

  // 5. Seed Achievements
  const achCount = db.prepare('SELECT COUNT(*) as c FROM achievements').get().c;
  if (achCount === 0) {
    db.prepare(`
      INSERT INTO achievements (title, issuer, date, description, media_url, link_url, status, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, 'published', 1)
    `).run(
      'Top Performer — Generative & Agentic AI Cohort 11',
      'Pak Angels · ASPIRE Pakistan (HEC · NCEAC · PEC · iCodeGuru)',
      'Oct 2026',
      'Recognized as Top Performer in Cohort 11 for building KeyGuard AI (continuous keystroke biometric authentication) and multi-agent AI systems.',
      'assets/certs/pak-angels-genai-top-performer.jpg',
      'https://aspirepk.org/hub/certificate/3cef82c5-e43a-46f3-a6fc-764cab627dc1/'
    );
  }

  // 6. Seed Experiences (Real 2 entries from index.html)
  const expCount = db.prepare('SELECT COUNT(*) as c FROM experiences').get().c;
  if (expCount === 0) {
    const stmt = db.prepare(`
      INSERT INTO experiences (
        title, organization, role_subtitle, employment_type, tag_label,
        start_date, end_date, is_current, description, responsibilities, technologies,
        repo_url, live_url, project_modal_key, status, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
    `);

    stmt.run(
      'Machine Learning Intern',
      'FlyRank',
      'FlyRank · Applied Analytics & Modeling',
      'Internship',
      'INDUSTRY INTERNSHIP',
      'Jul 2026',
      'Aug 2026',
      0,
      'Engineered automated missing-value imputation and feature scaling pipelines for production analytics. Evaluated baseline models against empirical validation targets to benchmark iterative accuracy improvements. Maintained reproducible Jupyter experimentation logs using PyTorch, Pandas, and Scikit-Learn.',
      JSON.stringify([
        'Engineered automated missing-value imputation and feature scaling pipelines',
        'Evaluated baseline models against empirical validation targets',
        'Completed 25 hands-on ML engineering assignments & Google Search Ranking Capstone',
      ]),
      JSON.stringify(['PyTorch', 'Pandas', 'Scikit-Learn', 'Jupyter']),
      'https://github.com/hUSsAin976-tech/ML-internship-at-FlyRank',
      '',
      'flyrank-internship',
      1
    );

    stmt.run(
      'KeyGuard AI — Biometric Authentication',
      'AI Security Research',
      'Lead Architect · PyTorch & FastAPI',
      'Research Project',
      'AI SECURITY RESEARCH',
      'Aug 2026',
      'Present',
      1,
      'Designed continuous behavioral biometric authentication using temporal keystroke dynamics. Implemented multi-user LSTM classification in PyTorch with WebSocket telemetry and automated anomaly rejection layers.',
      JSON.stringify([
        'Implemented multi-user LSTM classification in PyTorch',
        'Built real-time WebSocket telemetry in FastAPI',
        'Engineered temporal risk smoothing and automated anomaly rejection layers',
      ]),
      JSON.stringify(['PyTorch', 'FastAPI', 'WebSockets', 'Gemini AI']),
      'https://github.com/hUSsAin976-tech/Keystroke-Authentication-Chatbot',
      'https://keyguardai.netlify.app/',
      'keyguard-ai',
      2
    );
  }

  // 7. Seed Education (Real NIIT Lahore BS AI entry)
  const eduCount = db.prepare('SELECT COUNT(*) as c FROM education').get().c;
  if (eduCount === 0) {
    db.prepare(`
      INSERT INTO education (institution, degree, field_of_study, start_date, graduation_date, grade, description, status, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'published', 1)
    `).run(
      'NASTP Institute of Information Technology (NIIT), Lahore',
      'Bachelor of Science (BS)',
      'Artificial Intelligence',
      '2024',
      '2028 (Expected)',
      '',
      'Focusing on deep neural architectures, time-series modeling, statistical learning theory, and reproducible machine learning systems.'
    );
  }

  // 8. Seed Skills (All real 6 cards from index.html)
  const skillCount = db.prepare('SELECT COUNT(*) as c FROM skills').get().c;
  if (skillCount === 0) {
    const skills = [
      ['Python', 'LANGUAGES', 'CORE', 92, 1],
      ['HTML / CSS / React', 'LANGUAGES', 'CORE', 85, 2],
      ['MySQL', 'LANGUAGES', 'CORE', 80, 3],
      ['Pandas', 'DATA STACK', 'ANALYTICS', 92, 4],
      ['NumPy', 'DATA STACK', 'ANALYTICS', 90, 5],
      ['Matplotlib & Seaborn', 'DATA STACK', 'ANALYTICS', 88, 6],
      ['Scikit-Learn', 'MACHINE LEARNING', 'FRAMEWORKS', 92, 7],
      ['TensorFlow / Keras', 'MACHINE LEARNING', 'FRAMEWORKS', 85, 8],
      ['PyTorch', 'MACHINE LEARNING', 'FRAMEWORKS', 88, 9],
      ['Deep LSTM & Time-Series', 'MODELS', 'ALGORITHMS', 88, 10],
      ['Linear & Logistic Regression', 'MODELS', 'ALGORITHMS', 94, 11],
      ['PCA Dimensionality Reduction', 'MODELS', 'ALGORITHMS', 86, 12],
      ['RMSE, MAE & R²', 'EVALUATION', 'METRICS', 92, 13],
      ['ROC-AUC & Recall Diagnostics', 'EVALUATION', 'METRICS', 90, 14],
      ['Confusion Matrices', 'EVALUATION', 'METRICS', 92, 15],
      ['Jupyter Notebooks / Google Colab', 'TOOLS', 'DEV STACK', 95, 16],
      ['Git & GitHub', 'TOOLS', 'DEV STACK', 90, 17],
      ['FastAPI & Netlify', 'TOOLS', 'DEV STACK', 86, 18],
    ];
    const stmt = db.prepare(
      'INSERT INTO skills (name, category, category_tag, proficiency, is_visible, sort_order) VALUES (?, ?, ?, ?, 1, ?)'
    );
    for (const s of skills) stmt.run(...s);
  }

  // 9. Seed Pages & Dynamic Sections Registry
  const pageCount = db.prepare('SELECT COUNT(*) as c FROM pages').get().c;
  if (pageCount === 0) {
    db.prepare(
      'INSERT INTO pages (slug, title, description, is_system, status) VALUES (?, ?, ?, 1, ?)'
    ).run('home', 'Main Portfolio', 'Primary single-page portfolio at index.html', 'published');
  }

  const secCount = db.prepare('SELECT COUNT(*) as c FROM sections').get().c;
  if (secCount === 0) {
    const sections = [
      {
        section_key: 'home',
        section_type: 'hero',
        title: 'Hero',
        badge: 'AI Student @ NIIT LAHORE',
        description: 'Hero banner with portrait, headline, CTA buttons, and social links.',
        layout_variant: 'default',
        nav_label: 'Home',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 1,
        config: {},
        content: {},
      },
      {
        section_key: 'skills',
        section_type: 'skills',
        title: 'MY SKILLSET',
        badge: 'Technical Stack',
        description: 'Languages, architectures, and empirical evaluation methods I use on real datasets.',
        layout_variant: 'grid-3x2',
        nav_label: 'Skills',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 2,
        config: { showProficiencyBars: false },
        content: {},
      },
      {
        section_key: 'projects',
        section_type: 'projects',
        title: 'Work that speaks for itself.',
        badge: 'PRODUCTION & RESEARCH REPOSITORIES',
        description: 'Real repositories from my GitHub (@hUSsAin976-tech). Real benchmarks, real evaluations.',
        layout_variant: 'flagship-plus-grid',
        nav_label: 'Projects',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 3,
        config: { maxItems: 6 },
        content: {},
      },
      {
        section_key: 'how-i-work',
        section_type: 'process',
        title: 'From raw data to results you can trust.',
        badge: 'Method',
        description: 'A repeatable, disciplined engineering process for every machine learning pipeline I build.',
        layout_variant: 'sticky-notes',
        nav_label: 'How I work',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 4,
        config: {},
        content: {
          steps: [
            { num: '01 // STEP', title: 'Baseline', description: 'Start with the simplest linear model so every subsequent gain from deep architectures is empirically measured, not assumed.' },
            { num: '02 // STEP', title: 'Model', description: 'Train deeper candidates (multi-layer LSTMs, random forests) on authentic, cleaned distributions with rigorous cross-validation.' },
            { num: '03 // STEP', title: 'Evaluate', description: 'Compare RMSE, MAE, R², ROC-AUC, and recall. Pick the metric that fits the real decision stakes rather than chasing vanity accuracy.' },
            { num: '04 // STEP', title: 'Report', description: 'Deploy the model that wins — even when it is the simpler linear baseline — and publish reproducible notebook verification logs.' },
          ],
        },
      },
      {
        section_key: 'experience',
        section_type: 'experience',
        title: 'WORK EXPERIENCE',
        badge: 'TRACK RECORD & INDUSTRY',
        description: 'Practical machine learning pipelines and research where I applied engineering to real work.',
        layout_variant: 'timeline',
        nav_label: 'Experience',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 5,
        config: {},
        content: {},
      },
      {
        section_key: 'education',
        section_type: 'education',
        title: 'EDUCATION',
        badge: 'ACADEMIC FOUNDATION',
        description: 'Formal computer science and artificial intelligence training.',
        layout_variant: 'cards',
        nav_label: 'Education',
        show_in_nav: 0,
        is_visible: 0,
        is_system: 1,
        sort_order: 6,
        config: {},
        content: {},
      },
      {
        section_key: 'certifications',
        section_type: 'certificates',
        title: 'CERTIFICATIONS',
        badge: 'CREDENTIALS & SPECIALIZATIONS',
        description: 'Verified credentials from Pak Angels (HEC · NCEAC · PEC), FlyRank AI, IBM, HP LIFE, NIIT Lahore, and Anthropic Academy.',
        layout_variant: 'grid-3x2',
        nav_label: 'Certifications',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 7,
        config: { groupAnthropic: true },
        content: {},
      },
      {
        section_key: 'achievements',
        section_type: 'achievements',
        title: 'ACHIEVEMENTS & HONORS',
        badge: 'RECOGNITION',
        description: 'Awards, cohort distinctions, and verified milestones.',
        layout_variant: 'cards',
        nav_label: 'Achievements',
        show_in_nav: 0,
        is_visible: 0,
        is_system: 1,
        sort_order: 8,
        config: {},
        content: {},
      },
      {
        section_key: 'contact',
        section_type: 'contact',
        title: 'CONTACT',
        badge: 'REACH ME DIRECTLY',
        description: 'Open to research, machine learning internships, and engineering opportunities.',
        layout_variant: 'default',
        nav_label: 'Contact',
        show_in_nav: 1,
        is_visible: 1,
        is_system: 1,
        sort_order: 9,
        config: {},
        content: {},
      },
    ];

    const stmt = db.prepare(`
      INSERT INTO sections (
        page_slug, section_key, section_type, title, badge, description,
        layout_variant, nav_label, show_in_nav, is_visible, is_system, sort_order, config, content, status
      ) VALUES ('home', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')
    `);

    for (const s of sections) {
      stmt.run(
        s.section_key, s.section_type, s.title, s.badge, s.description,
        s.layout_variant, s.nav_label, s.show_in_nav, s.is_visible, s.is_system,
        s.sort_order, JSON.stringify(s.config), JSON.stringify(s.content)
      );
    }
  }

  // 10. Seed Theme Settings
  const themeCount = db.prepare('SELECT COUNT(*) as c FROM theme_settings').get().c;
  if (themeCount === 0) {
    const json = JSON.stringify(DEFAULT_THEME);
    db.prepare(
      `INSERT INTO theme_settings (id, draft_config, published_config, published_at) VALUES (1, ?, ?, datetime('now'))`
    ).run(json, json);
  }

  // 11. Index existing media files
  indexExistingMedia();

  // 11b. Seed CV & Resume Documents from existing cv.html and resume.html
  const docCount = db.prepare('SELECT COUNT(*) as c FROM documents').get().c;
  if (docCount === 0) {
    const defaultCv = {
      header: {
        fullName: 'Hussain Afroz Khan',
        subtitle: 'Machine Learning Engineer',
        institutionLine: '',
        location: 'Lahore, Punjab, Pakistan',
        email: 'khanhussainafroz@gmail.com',
        linkedin: 'https://www.linkedin.com/in/hussain-afroz-khan-5b0a012b5',
        github: 'https://github.com/hUSsAin976-tech',
      },
      summaryTitle: 'Executive Summary',
      summaryParagraphs: [
        'Undergraduate Bachelor of Science in Artificial Intelligence candidate at NASTP Institute of Information Technology (NIIT), Lahore, with applied industry experience as a Machine Learning Intern at FlyRank AI Corp. Recognized as a Top Performer in the Pak Angels Generative and Agentic AI Training Program (HEC, NCEAC, and PEC Cohort 11). Specializes in deep neural architectures, behavioral biometrics, time-series forecasting, and empirical model evaluation with a strict commitment to baseline benchmarking and reproducible engineering.',
      ],
      education: [
        {
          degree: 'Bachelor of Science in Artificial Intelligence (BS AI)',
          dates: 'Sep 2024 – Jun 2028 (Expected)',
          institution: 'NASTP Institute of Information Technology (NIIT), Lahore, Pakistan',
          bullets: [],
        },
        {
          degree: 'Intermediate / Pre-University Studies',
          dates: '2022 – 2024',
          institution: 'Government College University (GCU), Lahore, Pakistan',
          bullets: [],
        },
      ],
      experiences: [
        {
          title: 'Machine Learning Intern',
          organization: 'FlyRank AI Corp.',
          dates: 'Jul 2026 – Sep 2026 | Remote',
          subtitle: '',
          bullets: [
            'Completed 25 structured machine learning assignments covering data wrangling, embeddings and clustering, intent and opportunity modeling, and production analytics workflows in Python, PyTorch, Pandas, and Scikit-Learn.',
            'Implemented automated missing-value imputation, feature scaling, and baseline-versus-candidate evaluation pipelines with reproducible Jupyter experimentation logs.',
            'Completed the Google Search Ranking & Discoverability Capstone, formally reviewed and accepted by the lead track mentor (Certificate ID: FR-D11-8F666-BFA37).',
          ],
        },
        {
          title: 'Generative & Agentic AI Fellow (Top Performer)',
          organization: 'Pak Angels & ASPIRE Pakistan',
          dates: 'Aug 2026 – Oct 2026 | Cohort 11',
          subtitle: '',
          bullets: [
            'Awarded Top Performer in the national HEC, NCEAC, PEC, and iCodeGuru Generative and Agentic AI program (Certificate ID: PAGAI-TP-1049).',
            'Engineered KeyGuard AI (Mid-Hackathon) for continuous keystroke biometric authentication and a multi-agent student assistant featuring the Fahmly LMS agent (Grand Hackathon).',
          ],
        },
      ],
      projects: [
        {
          title: 'KeyGuard AI — Continuous Keystroke Biometric Authentication Chatbot',
          techLine: 'PyTorch LSTM · FastAPI · Gemini AI',
          repoUrl: 'https://github.com/hUSsAin976-tech/Keystroke-Authentication-Chatbot',
          liveUrl: 'https://keyguardai.netlify.app/',
          bullets: [
            'Built a zero-password behavioral biometric authentication system tracking six keystroke dynamics (dwell time, flight time, digraph rhythm) with temporal risk smoothing and anomaly rejection (keyguardai.netlify.app).',
          ],
        },
        {
          title: 'Stock Price Forecasting Benchmark (4-Layer Deep LSTM vs. Linear Regression)',
          techLine: 'TensorFlow/Keras · Time-Series',
          repoUrl: 'https://github.com/hUSsAin976-tech/Stock-price-Forecasting-Project-Using-LSTM-and-Linear-Regression',
          liveUrl: '',
          bullets: [
            'Evaluated a 4-layer Deep LSTM against a Linear Regression baseline on 20 years of Toyota daily stock data (1,007-day held-out test set), empirically demonstrating Linear Regression superiority across all metrics (RMSE 3.20 vs. 4.44, MAE 1.42 vs. 2.23, R² 0.99 vs. 0.98).',
          ],
        },
        {
          title: 'Clinical Diabetes Prediction Classifier',
          techLine: 'Scikit-Learn · Healthcare ML',
          repoUrl: 'https://github.com/hUSsAin976-tech/Diabetes-Prediction-Using-Clinical-Dataset',
          liveUrl: '',
          bullets: [
            'Benchmarked Logistic Regression, Random Forest, and KNN on the Pima Indians clinical dataset; selected Logistic Regression (70.4% recall, 0.813 ROC-AUC) to minimize false negatives in clinical screening.',
          ],
        },
        {
          title: 'Intelligent Password Strength Checker',
          techLine: 'Security ML · RockYou 100k+ Corpus',
          repoUrl: 'https://github.com/hUSsAin976-tech/Intelligent-Password-Strength-Checker',
          liveUrl: '',
          bullets: [
            'Trained on over 100,000 leaked passwords from the RockYou breach corpus combining Shannon character entropy and n-gram statistics to audit brute-force vulnerability in under 1 ms.',
          ],
        },
      ],
      competencies: [
        { label: 'Programming & Web', items: 'Python, SQL / MySQL, HTML, CSS, JavaScript, React, FastAPI' },
        { label: 'Machine Learning & AI', items: 'TensorFlow/Keras, PyTorch, Scikit-Learn, Deep LSTM, Agentic AI, Prompt Engineering & Clustering, PCA' },
        { label: 'Data & Evaluation', items: 'Pandas, NumPy, Matplotlib, Seaborn, RMSE/MAE/MSE/R², ROC-AUC, Recall Diagnostics, Confusion Matrices' },
        { label: 'Platforms & Tooling', items: 'Git, GitHub, Jupyter Notebook, Google Colab, Gemini API, Claude' },
      ],
      honors: [],
      references: '',
      includeLiveCertificates: true,
    };

    const defaultResume = {
      header: {
        fullName: 'Hussain Afroz Khan',
        subtitle: 'Machine Learning & Artificial Intelligence Engineer',
        institutionLine: 'Bachelor of Science in Artificial Intelligence · NASTP Institute of Information Technology (NIIT), Lahore',
        location: 'Lahore, Punjab, Pakistan',
        email: 'khanhussainafroz@gmail.com',
        linkedin: 'https://www.linkedin.com/in/hussain-afroz-khan-5b0a012b5',
        github: 'https://github.com/hUSsAin976-tech',
      },
      summaryTitle: 'Professional Profile & Engineering Philosophy',
      summaryParagraphs: [
        'Undergraduate Bachelor of Science in Artificial Intelligence student at NASTP Institute of Information Technology (NIIT), Lahore, with practical industry experience as a Machine Learning Intern at FlyRank AI Corp. and national recognition as a Top Performer in the Pak Angels Generative and Agentic AI Training Program (HEC, NCEAC, and PEC Cohort 11).',
        'My engineering practice centers on empirical rigor and honest evaluation: establishing simple, interpretable baselines before introducing deep neural architectures; selecting metrics aligned with domain risk (such as recall in clinical screening or RMSE/MAE on held-out temporal splits); and documenting reproducible experimentation workflows from raw data ingestion through production deployment.',
      ],
      education: [
        {
          degree: 'Bachelor of Science in Artificial Intelligence (BS AI)',
          dates: 'Sep 2024 – Jun 2028 (Expected)',
          institution: 'NASTP Institute of Information Technology (NIIT), Lahore — Computer and Information Sciences',
          bullets: [
            'Core Focus Areas: Deep Neural Architectures, Machine Learning Systems, Time-Series Forecasting, Pattern Recognition, Statistical Evaluation, and Algorithmic Decision Systems.',
            'Relevant Coursework & Technical Foundations: Programming Fundamentals (Python), Data Structures and Algorithms, Linear Algebra and Probability, Database Management Systems (MySQL), Machine Learning, and Web Application Development.',
          ],
        },
        {
          degree: 'Intermediate / Pre-University Education',
          dates: '2022 – 2024',
          institution: 'Government College University (GCU), Lahore, Pakistan',
          bullets: [],
        },
      ],
      experiences: [
        {
          title: 'Machine Learning Intern',
          organization: 'FlyRank AI Corp.',
          dates: 'Jul 1, 2026 – Sep 6, 2026 | Remote',
          subtitle: 'Applied Analytics, Search Ranking & Machine Learning Pipelines · Certificate ID: FR-D11-8F666-BFA37',
          bullets: [
            'Structured ML Curriculum & Execution: Completed 25 hands-on technical assignments across four progressive modules: Data Wrangling, Embeddings and Clustering, Intent and Opportunity Modeling, and Insight-to-Action analytics.',
            'Data Engineering & Preprocessing Pipelines: Engineered automated missing-value imputation, feature scaling, and data validation workflows designed to support reliable downstream modeling on real-world analytics datasets.',
            'Empirical Benchmarking & Experiment Tracking: Evaluated baseline models against empirical validation targets using PyTorch, Pandas, and Scikit-Learn, maintaining clean, reproducible Jupyter experimentation logs for mentor review.',
            'Capstone Delivery: Researched, implemented, and defended the Google Search Ranking & Discoverability Capstone, formally reviewed and accepted by the lead track mentor.',
            'Applied AI Literacy: Completed all 10 verified Anthropic Academy credentials during the internship track to strengthen structured LLM prompting and agentic workflow design.',
          ],
        },
        {
          title: 'Generative & Agentic AI Fellow (Top Performer)',
          organization: 'Pak Angels & ASPIRE Pakistan',
          dates: 'Aug 2026 – Oct 2026 | Cohort 11',
          subtitle: 'HEC, NCEAC & PEC National Program (Technical Lead: iCodeGuru) · Certificate ID: PAGAI-TP-1049',
          bullets: [
            'National Recognition: Awarded the Top Performer distinction upon completion of the Cohort 11 Generative and Agentic AI Application Developer program (issued October 17, 2026).',
            'Mid-Hackathon Delivery (KeyGuard AI): Designed and deployed a real-time keystroke-dynamics biometric authentication chatbot combining a multi-user PyTorch LSTM network with Google Gemini conversational AI.',
            'Grand Hackathon Delivery (Multi-Agent Student Assistant): Engineered a multi-agent student life assistant incorporating Fahmly, an autonomous LMS agent coordinating academic schedules, coursework queries, and student workflows.',
          ],
        },
      ],
      projects: [
        {
          title: '1. KeyGuard AI — Continuous Keystroke Biometric Authentication Chatbot',
          techLine: 'PyTorch LSTM · FastAPI · Gemini AI',
          repoUrl: 'https://github.com/hUSsAin976-tech/Keystroke-Authentication-Chatbot',
          liveUrl: 'https://keyguardai.netlify.app/',
          bullets: [
            'Objective: Eliminate static password vulnerabilities by continuously verifying a user identity in real time through behavioral typing biometrics during live conversational sessions.',
            'Architecture & Methodology: Built a multi-user LSTM neural network in PyTorch trained on six temporal keystroke dynamics (dwell time, flight time, typing rhythm, and key-pair digraph latencies) with FastAPI WebSocket telemetry, temporal risk smoothing, and anomaly rejection.',
          ],
        },
        {
          title: '2. Stock Price Forecasting Benchmark (4-Layer Deep LSTM vs. Linear Regression)',
          techLine: 'TensorFlow/Keras · Time-Series · Toyota 20Y',
          repoUrl: 'https://github.com/hUSsAin976-tech/Stock-price-Forecasting-Project-Using-LSTM-and-Linear-Regression',
          liveUrl: '',
          bullets: [
            'Objective: Conduct an unbiased empirical comparison between a deep sequential neural architecture and a classical linear baseline on long-horizon financial time-series data.',
            'Empirical Results: Linear Regression outperformed the 4-layer Deep LSTM on every metric on a 1,007-day held-out test split (R² 0.99 vs. 0.98, RMSE 3.20 vs. 4.44, MAE 1.42 vs. 2.23, MSE 9.99 vs. 17.75).',
          ],
        },
        {
          title: '3. Clinical Diabetes Prediction Classifier',
          techLine: 'Scikit-Learn · Pima Indians Clinical Dataset',
          repoUrl: 'https://github.com/hUSsAin976-tech/Diabetes-Prediction-Using-Clinical-Dataset',
          liveUrl: '',
          bullets: [
            'Methodology & Empirical Results: Benchmarked Logistic Regression, Random Forest, and KNN; selected Logistic Regression (70.4% recall, 0.813 ROC-AUC) over Random Forest (63.8% recall, 0.816 ROC-AUC) because medical screening prioritizes sensitivity.',
          ],
        },
        {
          title: '4. Intelligent Password Strength Checker',
          techLine: 'Security ML · RockYou 100k+ Breach Corpus',
          repoUrl: 'https://github.com/hUSsAin976-tech/Intelligent-Password-Strength-Checker',
          liveUrl: '',
          bullets: [
            'Methodology & Results: Trained on 100,000+ leaked passwords from the RockYou breach corpus, integrating Shannon character entropy and n-gram statistics inside an interactive desktop GUI delivering audits in under 1 ms.',
          ],
        },
        {
          title: '5. Dimensionality Reduction with Principal Component Analysis (PCA) Pipeline',
          techLine: 'Unsupervised ML · UCI Wine (178 × 13)',
          repoUrl: 'https://github.com/hUSsAin976-tech/Dimensionality-Reduction-with-PCA',
          liveUrl: '',
          bullets: [
            'Methodology & Results: Standardization, covariance eigendecomposition, 2-component projection retaining 55.4% cumulative variance (PC1 36.2%, PC2 19.2%), and inverse-transform reconstruction error quantification.',
          ],
        },
        {
          title: '6. AI-Driven Career & Course Advisory Management System',
          techLine: 'Python · Tkinter · Expert System',
          repoUrl: 'https://github.com/hUSsAin976-tech/AI-Driven-Career-Course-Advisory-Management-System',
          liveUrl: '',
          bullets: [
            'Methodology & Results: Desktop advisory engine in Python/Tkinter using weighted rule-based inference over student CGPA, subject competencies, and aptitude profiles across 40+ decision paths.',
          ],
        },
      ],
      competencies: [
        { label: 'Programming Languages', items: 'Python (3.11+), SQL / MySQL, HTML5, CSS3, JavaScript, React' },
        { label: 'Machine Learning & Deep Learning', items: 'PyTorch, TensorFlow / Keras, Scikit-Learn, Multi-Layer LSTM, Linear & Logistic Regression, Random Forest, KNN, PCA' },
        { label: 'Generative & Agentic AI', items: 'Multi-Agent Orchestration, Prompt Engineering (Zero-Shot, Few-Shot, Structured), Embeddings & Clustering, Google Gemini API, Anthropic Claude Frameworks' },
        { label: 'Data Science & Statistical Evaluation', items: 'Pandas, NumPy, Matplotlib, Seaborn, Missing-Value Imputation, Feature Scaling, RMSE/MAE/MSE/R², ROC-AUC, Recall Diagnostics, Confusion Matrices' },
        { label: 'Backend, GUI & Deployment', items: 'FastAPI, WebSockets (WSS), Python Tkinter GUI, Git & GitHub, Jupyter Notebook, Google Colab, Netlify' },
        { label: 'Engineering Methodology', items: 'Baseline-first modeling, held-out temporal and clinical validation, transparent failure-mode reporting, reproducible notebook logging' },
      ],
      honors: [
        'Top Performer Award — Pak Angels Generative & Agentic AI Training (Cohort 11): Recognized among top national participants in the HEC, NCEAC, PEC, ASPIRE Pakistan, and iCodeGuru program (October 2026).',
        'Capstone Mentor Acceptance — FlyRank AI Corp.: Google Search Ranking & Discoverability Capstone formally reviewed and accepted by the lead track mentor upon completion of the Machine Learning Internship (September 2026).',
      ],
      references: 'Academic and professional references are available upon request.',
      includeLiveCertificates: true,
    };

    const insertDoc = db.prepare(
      `INSERT INTO documents (doc_type, draft_data, published_data, published_at) VALUES (?, ?, ?, datetime('now'))`
    );
    insertDoc.run('cv', JSON.stringify(defaultCv), JSON.stringify(defaultCv));
    insertDoc.run('resume', JSON.stringify(defaultResume), JSON.stringify(defaultResume));
  }

  // 12. Initial version & activity log if empty
  const actCount = db.prepare('SELECT COUNT(*) as c FROM activity_logs').get().c;
  if (actCount === 0) {
    logActivity('seed', 'system', 'Portfolio CMS', 'Initialized CMS database from existing Hussain-Portfolio repository', 'System');
    saveVersion('theme', '1', 'Portfolio Theme', 'publish', 'Initial theme synced from style.css', DEFAULT_THEME, 'System');
  }
}

module.exports = {
  DEFAULT_THEME,
  seedDatabase,
  indexExistingMedia,
};
