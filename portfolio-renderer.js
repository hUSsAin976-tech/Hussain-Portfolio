// ==========================================================================
// DYNAMIC PORTFOLIO RENDERER & VISUAL EDITOR BRIDGE
// Hydrates index.html from the CMS API (/api/public/portfolio) or static
// Netlify snapshot (data/portfolio-published.json), applies Theme Studio
// tokens, renders built-in & custom sections in configured order, and
// supports live Visual Editor preview via postMessage.
// ==========================================================================

(function () {
  const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
  let currentData = null;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function applyTheme(theme) {
    if (!theme) return;
    const root = document.documentElement;
    if (theme.primaryColor) root.style.setProperty('--blue', theme.primaryColor);
    if (theme.secondaryColor) root.style.setProperty('--blue-bright', theme.secondaryColor);
    if (theme.deepAccentColor) root.style.setProperty('--blue-deep', theme.deepAccentColor);
    if (theme.darkBgColor) root.style.setProperty('--black', theme.darkBgColor);
    if (theme.lightBgColor) root.style.setProperty('--white', theme.lightBgColor);
    if (theme.cardColor) root.style.setProperty('--card', theme.cardColor);
    if (theme.borderRadius !== undefined) {
      root.style.setProperty('--radius-lg', `${theme.borderRadius}px`);
      root.style.setProperty('--radius-sm', `${Math.max(6, Math.round(theme.borderRadius * 0.62))}px`);
    }
    if (theme.baseFontSize) {
      document.body.style.fontSize = `${theme.baseFontSize}px`;
    }
    if (theme.fontFamily) {
      root.style.setProperty('--font-main', `'${theme.fontFamily}', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`);
    }
    if (theme.monoFontFamily) {
      root.style.setProperty('--font-mono', `'${theme.monoFontFamily}', SFMono-Regular, Consolas, monospace`);
    }
    if (theme.sectionSpacing) {
      root.style.setProperty('--section-spacing', `${theme.sectionSpacing}px`);
    }
    document.body.dataset.btnStyle = theme.buttonStyle || 'pill';
    document.body.dataset.portfolioMode = theme.mode || 'dark';
  }

  function renderProfileAndNav(data) {
    const { profile = {}, sections = [] } = data;

    // Document title
    if (profile.full_name && profile.headline) {
      document.title = `${profile.full_name} — ${profile.headline}`;
    }

    // Brand
    const brandSpan = document.querySelector('.nav-brand span:first-child');
    if (brandSpan && profile.full_name) brandSpan.textContent = profile.full_name;

    // Dynamic Nav Links
    const navMenu = document.querySelector('.nav-links-menu');
    if (navMenu && sections.length) {
      const visibleNavSections = sections.filter((s) => s.is_visible && s.show_in_nav);
      if (visibleNavSections.length) {
        navMenu.innerHTML = visibleNavSections
          .map((s) => `<li><a href="#${esc(s.section_key)}" class="nav-link">${esc(s.nav_label || s.title)}</a></li>`)
          .join('');
      }
    }

    // Social Rail
    const socialRail = document.querySelector('.social-rail');
    if (socialRail) {
      const links = socialRail.querySelectorAll('a.social-link');
      if (links[0] && profile.github_url) links[0].href = profile.github_url;
      if (links[1] && profile.linkedin_url) links[1].href = profile.linkedin_url;
      if (links[2] && profile.email) links[2].href = `mailto:${profile.email}`;
    }

    // Hero Section
    const heroImg = document.querySelector('.hero-portrait-img');
    if (heroImg && profile.profile_image) heroImg.src = profile.profile_image;

    const heroBadge = document.querySelector('.hero-meta-row .tag-info span');
    if (heroBadge && profile.hero_badge) heroBadge.textContent = profile.hero_badge;

    const heroTitle = document.querySelector('.hero-title-main');
    if (heroTitle && profile.hero_heading) {
      heroTitle.innerHTML = `${esc(profile.hero_heading)} <span class="blue-accent">${esc(profile.hero_highlight || '')}</span>.`;
    }

    const heroSub = document.querySelector('.hero-sub');
    if (heroSub && profile.hero_subtext) heroSub.textContent = profile.hero_subtext;

    const btnGroup = document.querySelector('.hero-btn-group');
    if (btnGroup) {
      const primaryBtn = btnGroup.querySelector('.btn-pill-primary');
      if (primaryBtn && profile.cta_primary_label) {
        primaryBtn.href = profile.cta_primary_href || '#projects';
        const span = primaryBtn.querySelector('span');
        if (span) span.textContent = profile.cta_primary_label;
      }
      const secondaryBtn = btnGroup.querySelector('.btn-pill-secondary');
      if (secondaryBtn && profile.cta_secondary_label) {
        secondaryBtn.href = profile.cta_secondary_href || '#contact';
        secondaryBtn.textContent = profile.cta_secondary_label;
      }
      const splitLinks = btnGroup.querySelectorAll('.btn-split-half');
      if (splitLinks[0] && profile.resume_url) splitLinks[0].href = profile.resume_url;
      if (splitLinks[1] && profile.cv_url) splitLinks[1].href = profile.cv_url;
    }

    // Contact & Footer
    const contactQuote = document.querySelector('.contact-big-quote');
    if (contactQuote && profile.contact_quote) contactQuote.textContent = profile.contact_quote;
    const contactSub = document.querySelector('.contact-info-left p');
    if (contactSub && profile.contact_subtext) contactSub.textContent = profile.contact_subtext;
    const directEmail = document.querySelector('.contact-direct-link');
    if (directEmail && profile.email) {
      directEmail.href = `mailto:${profile.email}`;
      directEmail.textContent = profile.email;
    }
    const linkedinPill = document.querySelector('.panel-linkedin-pill');
    if (linkedinPill && profile.linkedin_url) linkedinPill.href = profile.linkedin_url;

    const footerCols = document.querySelectorAll('.footer-tri-col > div');
    if (footerCols.length >= 3) {
      if (profile.footer_left_title) {
        footerCols[0].innerHTML = `${esc(profile.footer_left_title)}<br><span style="color: var(--white);">${esc(profile.footer_left_sub || '')}</span>`;
      }
      if (profile.footer_center_title) {
        footerCols[1].innerHTML = `${esc(profile.footer_center_title)}<br><a href="#projects" style="color: var(--blue-bright); text-decoration: underline;">View Work</a>`;
      }
      if (profile.footer_right_title) {
        footerCols[2].innerHTML = `${esc(profile.footer_right_title)}<br><span style="color: var(--white);">${esc(profile.footer_copyright || '')}</span>`;
      }
    }
  }

  function renderSkills(skills, section) {
    const grid = document.querySelector('#skills .skills-glass-grid');
    if (!grid || !Array.isArray(skills)) return;

    if (section) {
      const tag = document.querySelector('#skills .tag-pill');
      const title = document.querySelector('#skills .section-title-giant');
      const desc = document.querySelector('#skills .section-sub-lead');
      if (tag && section.badge) tag.textContent = section.badge;
      if (title && section.title) {
        const words = section.title.split(' ');
        if (words.length > 1) {
          const last = words.pop();
          title.innerHTML = `${esc(words.join(' '))} <span class="title-highlight">${esc(last)}</span>`;
        } else {
          title.textContent = section.title;
        }
      }
      if (desc && section.description) desc.textContent = section.description;
    }

    const showBars = Boolean(section?.config?.showProficiencyBars);
    const grouped = new Map();
    skills.filter((s) => s.is_visible).forEach((skill) => {
      if (!grouped.has(skill.category)) {
        grouped.set(skill.category, { tag: skill.category_tag || 'CORE', items: [] });
      }
      grouped.get(skill.category).items.push(skill);
    });

    grid.innerHTML = Array.from(grouped.entries())
      .map(
        ([category, group]) => `
        <div class="glass-card" data-focus>
          <div class="skill-card-head">
            <span class="skill-card-title">${esc(category)}</span>
            <span style="font-family: var(--font-mono); font-size: 11px; color: var(--grey);">${esc(group.tag)}</span>
          </div>
          <div class="skill-rows">
            ${group.items
              .map(
                (item) => `
              <div class="skill-row">
                <span class="skill-name">${esc(item.name)}</span>
                ${
                  showBars
                    ? `<div class="skill-bar-track" style="margin-top:6px;height:4px;background:rgba(255,255,255,0.08);border-radius:99px;overflow:hidden;"><div class="skill-bar-fill" data-width="${Number(item.proficiency || 85)}%" style="height:100%;width:${Number(item.proficiency || 85)}%;background:var(--blue-bright);"></div></div>`
                    : ''
                }
              </div>`
              )
              .join('')}
          </div>
        </div>`
      )
      .join('');
  }

  function syncProjectModals(projects) {
    if (!window.PROJECT_OUTPUTS) window.PROJECT_OUTPUTS = {};
    projects.forEach((p) => {
      const md = p.modal_data || {};
      const metrics = Array.isArray(md.metrics) && md.metrics.length
        ? md.metrics
        : [
            { label: 'Category', value: p.category || 'ML' },
            { label: 'Stack', value: (p.technologies || []).slice(0, 2).join(', ') || 'Python' },
            { label: 'Status', value: p.live_url ? 'Live Deployed' : 'Open Source' },
            { label: 'Highlight', value: p.stat_badge || p.meta_label || 'Verified' },
          ];

      let chartHtml = '';
      if (md.vizImage || p.thumbnail) {
        const imgSrc = md.vizImage || p.thumbnail;
        chartHtml = `
          <div class="modal-viz-panel">
            <div class="modal-viz-title">${esc(md.vizTitle || '[PROJECT PREVIEW]')}</div>
            <div style="background: #FFFFFF; border: 1px solid var(--line); border-radius: var(--radius-sm); padding: 12px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
              <img src="${esc(imgSrc)}" alt="${esc(p.title)}" style="width: 100%; max-height: 360px; object-fit: contain; display: block; border-radius: 4px;">
            </div>
          </div>`;
      } else if (Array.isArray(md.vizItems) && md.vizItems.length) {
        chartHtml = `
          <div class="modal-viz-panel">
            <div class="modal-viz-title">${esc(md.vizTitle || '[KEY HIGHLIGHTS]')}</div>
            <div class="modal-viz-grid">
              ${md.vizItems.map((it) => `<div class="modal-viz-item"><span class="modal-viz-dot"></span><span>${esc(it)}</span></div>`).join('')}
            </div>
          </div>`;
      } else {
        chartHtml = `
          <div class="modal-viz-panel">
            <div class="modal-viz-title">[TECHNOLOGIES &amp; ARCHITECTURE]</div>
            <div class="modal-viz-grid">
              ${(p.technologies || []).map((t) => `<div class="modal-viz-item"><span class="modal-viz-dot"></span><span>${esc(t)}</span></div>`).join('')}
            </div>
          </div>`;
      }

      window.PROJECT_OUTPUTS[p.slug] = {
        title: p.title,
        domain: md.domain || p.category || 'Machine Learning',
        repo: p.github_url || '#',
        dataset: md.dataset || '',
        summary: md.summary || p.detailed_description || p.short_description,
        metrics,
        chartHtml,
      };
    });
  }

  function renderProjects(projects, section, theme) {
    const deck = document.querySelector('#projects .flagship-deck');
    const grid = document.querySelector('#projects .cinematic-grid');
    if (!deck || !grid || !Array.isArray(projects)) return;

    if (section) {
      const tag = document.querySelector('#projects .projects-head-left .tag-pill');
      const title = document.querySelector('#projects .projects-head-left .section-title-giant');
      const desc = document.querySelector('#projects .projects-head-left .section-sub-lead');
      if (tag && section.badge) tag.textContent = section.badge;
      if (title && section.title) title.textContent = section.title;
      if (desc && section.description) desc.textContent = section.description;
    }

    syncProjectModals(projects);

    const maxItems = Number(section?.config?.maxItems || theme?.maxProjectsDisplayed || 20);
    const list = projects.slice(0, maxItems);
    const featured = list.filter((p) => p.is_featured);
    const regular = list.filter((p) => !p.is_featured);

    deck.innerHTML = featured
      .map(
        (p, idx) => `
      <article class="flagship-card is-in" data-reveal>
        <div class="flagship-top">
          <span class="tag-pill ${idx === 0 ? 'tag-pill-green' : ''}">${esc(p.badge_text || p.category)}</span>
          <span style="font-family: var(--font-mono); font-size: 11px; color: var(--grey); margin-left: auto;">${esc(p.meta_label || (p.live_url ? 'Live' : p.completion_date || ''))}</span>
        </div>
        <div class="flagship-body">
          <div>
            <div style="display: flex; align-items: baseline; gap: 16px;">
              <span class="flagship-num outline">${String(idx + 1).padStart(2, '0')}</span>
              <h3 class="flagship-title">${esc(p.title)}</h3>
            </div>
            <p class="flagship-desc">${esc(p.short_description)}</p>
            <div class="tech-chips-row" style="margin-bottom: 24px;">
              ${(p.technologies || []).map((t) => `<span class="tech-chip">${esc(t)}</span>`).join('')}
            </div>
            <div style="display: flex; gap: 14px; flex-wrap: wrap;">
              ${p.github_url ? `<a href="${esc(p.github_url)}" target="_blank" rel="noopener" class="btn-pill btn-pill-secondary">View on GitHub</a>` : ''}
              ${p.live_url ? `<a href="${esc(p.live_url)}" target="_blank" rel="noopener" class="btn-pill btn-pill-blue">Try Live Demo →</a>` : ''}
              <button class="btn-pill ${p.live_url ? 'btn-pill-ghost' : 'btn-pill-blue'}" data-project="${esc(p.slug)}">
                ${p.live_url ? 'View Metrics' : 'Preview Output & Results →'}
              </button>
            </div>
          </div>
          ${
            p.thumbnail
              ? `<div class="flagship-img-preview"><img src="${esc(p.thumbnail)}" alt="${esc(p.title)}" loading="lazy"></div>`
              : `<div class="flagship-img-preview" style="display:flex;align-items:center;justify-content:center;color:var(--grey);font-family:var(--font-mono);font-size:12px;">${esc(p.category)}</div>`
          }
        </div>
      </article>`
      )
      .join('');

    grid.innerHTML = regular
      .map(
        (p) => `
      <article class="cinematic-card" data-focus>
        <div>
          <div class="cinematic-card-top">
            <div class="card-icon-tile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
            </div>
            <span class="card-mono-stat">${esc(p.stat_badge || p.category)}</span>
          </div>
          ${p.thumbnail ? `<div style="margin: 12px 0; border-radius: 10px; overflow: hidden; border: 1px solid var(--line); max-height: 150px;"><img src="${esc(p.thumbnail)}" alt="${esc(p.title)}" style="width:100%;height:150px;object-fit:cover;display:block;" loading="lazy"></div>` : ''}
          <h4 class="card-content-title">${esc(p.title)}</h4>
          <p class="card-content-desc">${esc(p.short_description)}</p>
        </div>
        <div class="card-action-bar">
          <button class="btn-pill btn-pill-ghost" style="padding: 8px 16px; font-size: 12px;" data-project="${esc(p.slug)}">
            Preview Output
          </button>
          ${
            p.github_url
              ? `<a href="${esc(p.github_url)}" target="_blank" rel="noopener" class="card-repo-link">
                  View Repo
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </a>`
              : p.live_url
                ? `<a href="${esc(p.live_url)}" target="_blank" rel="noopener" class="card-repo-link">Live Demo →</a>`
                : ''
          }
        </div>
      </article>`
      )
      .join('');
  }

  function renderProcess(section) {
    if (!section) return;
    const tag = document.querySelector('#how-i-work .tag-pill');
    const title = document.querySelector('#how-i-work h2');
    const desc = document.querySelector('#how-i-work p');
    if (tag && section.badge) tag.textContent = section.badge;
    if (title && section.title) title.textContent = section.title;
    if (desc && section.description) desc.textContent = section.description;

    const steps = section.content?.steps;
    const notesGrid = document.querySelector('#how-i-work .process-notes-grid');
    if (notesGrid && Array.isArray(steps) && steps.length) {
      notesGrid.innerHTML = steps
        .map(
          (st, idx) => `
        <div class="sticky-note sticky-note-${(idx % 4) + 1} ${idx === 0 ? 'is-active' : ''}">
          <div class="sticky-thumbtack"></div>
          <span class="sticky-num">${esc(st.num || `0${idx + 1} // STEP`)}</span>
          <h3 class="sticky-title">${esc(st.title)}</h3>
          <p class="sticky-desc">${esc(st.description)}</p>
        </div>`
        )
        .join('');
    }
  }

  function renderExperiences(experiences, section) {
    const flow = document.querySelector('#experience-timeline .timeline-items-flow');
    if (!flow || !Array.isArray(experiences)) return;

    if (section) {
      const tag = document.querySelector('#experience .tag-pill');
      const title = document.querySelector('#experience .exp-band-title');
      const desc = document.querySelector('#experience .exp-band-sub');
      if (tag && section.badge) tag.textContent = section.badge;
      if (title && section.title) title.textContent = section.title;
      if (desc && section.description) desc.textContent = section.description;
    }

    flow.innerHTML = experiences
      .map((exp) => {
        const dates = [exp.start_date, exp.is_current ? 'Present' : exp.end_date].filter(Boolean).join(' – ');
        return `
        <div class="timeline-card-item is-in" data-reveal>
          <div class="timeline-dot"></div>
          <div class="timeline-box" data-focus>
            <div class="timeline-box-top">
              <span class="tag-pill">${esc(exp.tag_label || exp.employment_type)}</span>
              ${dates ? `<span class="timeline-box-dates">${esc(dates.toUpperCase())}</span>` : ''}
            </div>
            <h3 class="timeline-box-title">${esc(exp.title)}</h3>
            <div class="timeline-box-role">${esc(exp.role_subtitle || exp.organization)}</div>
            <p class="timeline-box-desc">${esc(exp.description)}</p>
            ${
              Array.isArray(exp.technologies) && exp.technologies.length
                ? `<div class="tech-chips-row" style="margin: 12px 0 8px;">${exp.technologies.map((t) => `<span class="tech-chip">${esc(t)}</span>`).join('')}</div>`
                : ''
            }
            <div style="display: flex; gap: 12px; margin-top: 12px; flex-wrap: wrap;">
              ${exp.project_modal_key ? `<button class="btn-pill btn-pill-blue" style="padding: 8px 16px; font-size: 12px;" data-project="${esc(exp.project_modal_key)}">Preview Workflow</button>` : ''}
              ${exp.live_url ? `<a href="${esc(exp.live_url)}" target="_blank" rel="noopener" class="btn-pill btn-pill-blue" style="padding: 8px 16px; font-size: 12px;">Live System</a>` : ''}
              ${exp.repo_url ? `<a href="${esc(exp.repo_url)}" target="_blank" rel="noopener" class="btn-pill btn-pill-ghost" style="padding: 8px 16px; font-size: 12px;">View Repo</a>` : ''}
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderLogoStage(cert) {
    if (cert.logo_type === 'ibm') {
      return `
        <div class="cert-logo-stage cert-logo-stage--ibm">
          <svg width="108" height="44" viewBox="0 0 108 44" fill="none" aria-label="IBM Logo">
            <text x="54" y="34" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="40" letter-spacing="4" fill="#0F62FE">IBM</text>
            <line x1="8" y1="9" x2="100" y2="9" stroke="#F0F5FF" stroke-width="2" />
            <line x1="8" y1="15" x2="100" y2="15" stroke="#F0F5FF" stroke-width="2" />
            <line x1="8" y1="21" x2="100" y2="21" stroke="#F0F5FF" stroke-width="2" />
            <line x1="8" y1="27" x2="100" y2="27" stroke="#F0F5FF" stroke-width="2" />
            <line x1="8" y1="33" x2="100" y2="33" stroke="#F0F5FF" stroke-width="2" />
          </svg>
          <span class="cert-logo-subtag">COURSERA VERIFIED</span>
        </div>`;
    }
    if (cert.logo_type === 'hp') {
      return `
        <div class="cert-logo-stage cert-logo-stage--hp">
          <div style="display: flex; align-items: center; gap: 10px;">
            <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-label="HP Logo">
              <circle cx="24" cy="24" r="23" fill="#0096D6" />
              <text x="24" y="32" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-style="italic" font-size="24" fill="#FFFFFF">hp</text>
            </svg>
            <span style="font-family: Inter, sans-serif; font-weight: 800; font-size: 26px; letter-spacing: 0.06em; color: #0F172A;">LIFE</span>
          </div>
          <span class="cert-logo-subtag">HP FOUNDATION CREDENTIAL</span>
        </div>`;
    }
    if (cert.image_url) {
      return `<img src="${esc(cert.image_url)}" alt="${esc(cert.title)}" class="cert-half-preview" loading="lazy"><div class="cert-visual-fade"></div>`;
    }
    return `
      <div class="cert-logo-stage" style="background: #F4F6FA; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px;">
        <span style="font-family: Inter, sans-serif; font-weight: 800; font-size: 18px; color: #0F172A; text-align:center; padding:0 12px;">${esc(cert.issuer)}</span>
        <span class="cert-logo-subtag">${esc(cert.category || 'VERIFIED CREDENTIAL')}</span>
      </div>`;
  }

  function renderCertificates(certificates, section) {
    const grid = document.querySelector('#certifications .cert-grid-3x2');
    if (!grid || !Array.isArray(certificates)) return;

    if (section) {
      const tag = document.querySelector('#certifications .tag-pill');
      const title = document.querySelector('#certifications h2');
      const desc = document.querySelector('#certifications p');
      if (tag && section.badge) tag.textContent = section.badge;
      if (title && section.title) title.textContent = section.title;
      if (desc && section.description) desc.textContent = section.description;
    }

    const anthropicCerts = certificates.filter((c) => c.group_name === 'Anthropic Academy');
    const standaloneCerts = certificates.filter((c) => c.group_name !== 'Anthropic Academy');

    const cardsHtml = standaloneCerts
      .map((cert) => {
        const issuerLine = `${cert.issuer}${cert.issue_date ? ` · ${cert.issue_date}` : ''}`;
        if (cert.image_url) {
          return `
          <div class="cert-deep-card cert-lightbox-trigger"
            data-cert-img="${esc(cert.image_url)}"
            data-cert-title="${esc(cert.title)}"
            data-cert-issuer="${esc(issuerLine)}${cert.credential_id ? ` · ID: ${esc(cert.credential_id)}` : ''}"
            data-cert-pdf="${esc(cert.pdf_url || cert.image_url)}"
            ${cert.verification_url ? `data-cert-verify="${esc(cert.verification_url)}"` : ''}
            data-cert-cta="Open Full Resolution →">
            <div class="cert-card-visual">${renderLogoStage(cert)}</div>
            <div class="cert-card-details">
              <div class="cert-deep-issuer">${esc(issuerLine.toUpperCase())}</div>
              <h4 class="cert-deep-title">${esc(cert.title)}</h4>
              <p class="cert-card-desc">${esc(cert.description)}</p>
              <div class="cert-meta-row">
                ${cert.badge_label ? `<span class="cert-badge-gold">${esc(cert.badge_label)}</span>` : `<span>${esc(cert.issue_date || cert.credential_id || 'Verified')}</span>`}
                <span>Preview &amp; verify →</span>
              </div>
            </div>
          </div>`;
        }
        return `
        <a href="${esc(cert.verification_url || cert.pdf_url || '#')}" target="_blank" rel="noopener" class="cert-deep-card">
          <div class="cert-card-visual">${renderLogoStage(cert)}</div>
          <div class="cert-card-details">
            <div class="cert-deep-issuer">${esc(issuerLine.toUpperCase())}</div>
            <h4 class="cert-deep-title">${esc(cert.title)}</h4>
            <p class="cert-card-desc">${esc(cert.description)}</p>
            <div class="cert-meta-row">
              <span>${cert.credential_id ? `ID: ${esc(cert.credential_id)}` : 'Verified Credential'}</span>
              <span>Verify online →</span>
            </div>
          </div>
        </a>`;
      })
      .join('');

    let anthropicCardHtml = '';
    if (anthropicCerts.length > 0) {
      anthropicCardHtml = `
      <div class="cert-deep-card anthropic-folder-trigger" id="openAnthropicFolderBtn" role="button" tabindex="0">
        <div class="cert-card-visual">
          <div class="cert-logo-stage cert-logo-stage--anthropic">
            <div style="display: flex; align-items: center; gap: 10px;">
              <svg width="32" height="24" viewBox="0 0 36 26" fill="none" aria-label="Anthropic Mark">
                <path d="M21.2 1H26.4L35 25H29.7L21.2 1Z" fill="#141413" />
                <path d="M10.8 1H16.2L24.8 25H19.4L17.6 19.6H9.3L7.5 25H2.2L10.8 1ZM10.9 14.9H16L13.5 7.2L10.9 14.9Z" fill="#141413" />
              </svg>
              <span style="font-family: Inter, sans-serif; font-weight: 800; font-size: 20px; letter-spacing: 0.12em; color: #141413;">ANTHROPIC</span>
            </div>
            <span class="cert-logo-subtag">${anthropicCerts.length} VERIFIED COURSES · SKILLJAR</span>
          </div>
        </div>
        <div class="cert-card-details">
          <div class="cert-deep-issuer">ANTHROPIC ACADEMY · ${anthropicCerts.length} CREDENTIALS</div>
          <h4 class="cert-deep-title">Anthropic Academy Courses</h4>
          <p class="cert-card-desc">
            ${esc(anthropicCerts.slice(0, 3).map((c) => c.title).join(', '))}${anthropicCerts.length > 3 ? `, and ${anthropicCerts.length - 3} more verified courses.` : '.'} Click to view all and verify credentials.
          </p>
          <div class="cert-meta-row">
            <span>${anthropicCerts.length} Verified Courses</span>
            <span>View &amp; verify all →</span>
          </div>
        </div>
      </div>`;

      const folderGrid = document.querySelector('#anthropicFolderModal .folder-certs-grid');
      if (folderGrid) {
        folderGrid.innerHTML = anthropicCerts
          .map(
            (c) => `
          <a href="${esc(c.pdf_url || c.image_url)}"
            class="folder-cert-thumb-card cert-lightbox-trigger"
            data-cert-img="${esc(c.image_url)}"
            data-cert-title="${esc(c.title)}"
            data-cert-issuer="${esc(c.issuer)}"
            data-cert-pdf="${esc(c.pdf_url || c.image_url)}"
            ${c.verification_url ? `data-cert-verify="${esc(c.verification_url)}"` : ''}>
            <div class="folder-cert-thumb-img-wrap">
              <img src="${esc(c.image_url)}" alt="${esc(c.title)}" loading="lazy">
            </div>
            <div class="folder-cert-caption">
              <span class="folder-cert-name">${esc(c.title)}</span>
              <span class="folder-cert-verify-hint">Preview &amp; verify →</span>
            </div>
          </a>`
          )
          .join('');
      }
    }

    grid.innerHTML = cardsHtml + anthropicCardHtml;
  }

  function renderDynamicSectionElement(section, data) {
    const el = document.createElement('section');
    el.id = section.section_key;
    el.className = 'cms-dynamic-section grid-texture';
    el.setAttribute('data-theme', 'light');
    el.setAttribute('data-section-key', section.section_key);
    el.setAttribute('data-dynamic-rendered', 'true');

    let bodyHtml = '';

    if (section.section_type === 'education') {
      const items = data.education || [];
      bodyHtml = `
        <div class="cms-cards-grid">
          ${items
            .map(
              (edu) => `
            <article class="glass-card" style="padding: 28px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;flex-wrap:wrap;">
                <span class="tag-pill">${esc(edu.field_of_study || 'EDUCATION')}</span>
                <span style="font-family:var(--font-mono);font-size:12px;color:var(--grey);">${esc([edu.start_date, edu.graduation_date].filter(Boolean).join(' – '))}</span>
              </div>
              <h3 style="font-size:22px;margin-bottom:6px;color:var(--white);">${esc(edu.degree)}</h3>
              <div style="color:var(--blue-bright);font-weight:600;margin-bottom:10px;">${esc(edu.institution)}${edu.grade ? ` · ${esc(edu.grade)}` : ''}</div>
              <p style="color:var(--grey);font-size:15px;">${esc(edu.description)}</p>
            </article>`
            )
            .join('')}
        </div>`;
    } else if (section.section_type === 'achievements') {
      const items = data.achievements || [];
      bodyHtml = `
        <div class="cms-cards-grid">
          ${items
            .map(
              (ach) => `
            <article class="glass-card" style="padding: 28px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;">
                <span class="tag-pill">${esc(ach.issuer || 'ACHIEVEMENT')}</span>
                <span style="font-family:var(--font-mono);font-size:12px;color:var(--grey);">${esc(ach.date)}</span>
              </div>
              <h3 style="font-size:20px;margin-bottom:8px;color:var(--white);">${esc(ach.title)}</h3>
              <p style="color:var(--grey);font-size:15px;margin-bottom:14px;">${esc(ach.description)}</p>
              ${ach.link_url ? `<a href="${esc(ach.link_url)}" target="_blank" rel="noopener" class="card-repo-link">View Verification →</a>` : ''}
            </article>`
            )
            .join('')}
        </div>`;
    } else {
      // Reusable custom section templates (custom-cards, custom-list, custom-richtext, custom-timeline)
      const items = Array.isArray(section.content?.items) ? section.content.items : [];
      const bodyText = section.content?.body || '';
      if (section.section_type === 'custom-richtext' || (!items.length && bodyText)) {
        bodyHtml = `<div class="glass-card" style="padding:32px;max-width:860px;margin:0 auto;color:var(--grey);font-size:16px;line-height:1.75;white-space:pre-line;">${esc(bodyText)}</div>`;
      } else {
        bodyHtml = `
          <div class="cms-cards-grid">
            ${items
              .map(
                (item) => `
              <article class="glass-card" style="padding: 26px;">
                ${item.meta ? `<div style="font-family:var(--font-mono);font-size:11px;color:var(--blue-bright);margin-bottom:8px;">${esc(item.meta)}</div>` : ''}
                <h3 style="font-size:20px;margin-bottom:8px;color:var(--white);">${esc(item.title || 'Untitled')}</h3>
                <p style="color:var(--grey);font-size:15px;margin-bottom:12px;">${esc(item.description || '')}</p>
                ${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener" class="card-repo-link">Learn More →</a>` : ''}
              </article>`
              )
              .join('')}
          </div>`;
      }
    }

    el.innerHTML = `
      <div class="container">
        <div class="section-head-center is-in" data-reveal style="margin-bottom: 48px;">
          ${section.badge ? `<span class="tag-pill">${esc(section.badge)}</span>` : ''}
          <h2 class="section-title-giant" style="margin-top: 12px;">${esc(section.title)}</h2>
          ${section.description ? `<p class="section-sub-lead">${esc(section.description)}</p>` : ''}
        </div>
        ${bodyHtml}
      </div>`;
    return el;
  }

  function applySectionVisibilityAndOrder(data) {
    const main = document.querySelector('main');
    if (!main || !Array.isArray(data.sections)) return;

    // Remove previously dynamically-inserted sections before re-rendering
    main.querySelectorAll('[data-dynamic-rendered="true"]').forEach((el) => el.remove());

    // Map built-in section keys to their existing DOM elements (including paired elements like experience + timeline)
    const builtInMap = {
      home: [document.getElementById('home')],
      skills: [document.getElementById('skills')],
      projects: [document.getElementById('projects')],
      'how-i-work': [document.getElementById('how-i-work')],
      experience: [document.getElementById('experience'), document.getElementById('experience-timeline')],
      certifications: [document.getElementById('certifications')],
      contact: [document.getElementById('contact')],
    };

    Object.entries(builtInMap).forEach(([key, els]) => {
      els.filter(Boolean).forEach((el) => el.setAttribute('data-section-key', key));
    });

    const contactEl = document.getElementById('contact');

    data.sections.forEach((sec) => {
      const existingEls = builtInMap[sec.section_key];
      if (existingEls && existingEls[0]) {
        existingEls.filter(Boolean).forEach((el) => {
          el.style.display = sec.is_visible ? '' : 'none';
        });
      } else if (sec.is_visible) {
        const dynEl = renderDynamicSectionElement(sec, data);
        if (contactEl && contactEl.parentNode === main) {
          main.insertBefore(dynEl, contactEl);
        } else {
          main.appendChild(dynEl);
        }
      }
    });

    // Visually annotate sections in Visual Editor Preview Mode
    if (isPreview) {
      document.body.classList.add('cms-preview-mode');
      main.querySelectorAll('[data-section-key]').forEach((el) => {
        if (el.dataset.previewBound) return;
        el.dataset.previewBound = '1';
        el.addEventListener('click', (e) => {
          // Allow selecting section without navigating away
          const link = e.target.closest('a');
          if (link) e.preventDefault();
          const key = el.getAttribute('data-section-key');
          main.querySelectorAll('[data-section-key]').forEach((s) => s.classList.remove('cms-preview-selected'));
          el.classList.add('cms-preview-selected');
          window.parent.postMessage({ type: 'PORTFOLIO_SECTION_SELECTED', sectionKey: key }, '*');
        });
      });
    }
  }

  function hydratePortfolio(data) {
    if (!data) return;
    currentData = data;
    applyTheme(data.theme);
    renderProfileAndNav(data);

    const sectionByKey = new Map((data.sections || []).map((s) => [s.section_key, s]));
    renderSkills(data.skills, sectionByKey.get('skills'));
    renderProjects(data.projects, sectionByKey.get('projects'), data.theme);
    renderProcess(sectionByKey.get('how-i-work'));
    renderExperiences(data.experiences, sectionByKey.get('experience'));
    renderCertificates(data.certificates, sectionByKey.get('certifications'));
    applySectionVisibilityAndOrder(data);

    if (typeof window.reinitPortfolioInteractive === 'function') {
      window.reinitPortfolioInteractive();
    }
  }

  async function bootstrap() {
    let data = null;
    if (isPreview) {
      try {
        const res = await fetch('/api/public/portfolio/preview', { credentials: 'include' });
        if (res.ok) data = await res.json();
      } catch {
        // ignore
      }
    }
    if (!data) {
      try {
        const res = await fetch('/api/public/portfolio');
        if (res.ok) data = await res.json();
      } catch {
        // ignore and try static JSON fallback
      }
    }
    if (!data) {
      try {
        const res = await fetch('data/portfolio-published.json');
        if (res.ok) data = await res.json();
      } catch {
        // Static HTML remains intact as graceful fallback
      }
    }
    if (data) {
      hydratePortfolio(data);
    }

    if (isPreview) {
      window.parent.postMessage({ type: 'PORTFOLIO_PREVIEW_READY' }, '*');
    }
  }

  // Listen for live Visual Editor updates from parent dashboard iframe
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'PORTFOLIO_PREVIEW_UPDATE' && msg.payload) {
      hydratePortfolio(msg.payload);
    } else if (msg.type === 'PORTFOLIO_HIGHLIGHT_SECTION' && msg.sectionKey) {
      const target = document.querySelector(`[data-section-key="${msg.sectionKey}"]`);
      document.querySelectorAll('[data-section-key]').forEach((s) => s.classList.remove('cms-preview-selected'));
      if (target) {
        target.classList.add('cms-preview-selected');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
