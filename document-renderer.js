// ==========================================================================
// DYNAMIC CV & RESUME RENDERER + LIVE PREVIEW BRIDGE
// Hydrates cv.html and resume.html from the CMS API or static Netlify JSON,
// preserving the exact print-ready A4 layout and typography.
// ==========================================================================

(function () {
  const scriptEl = document.currentScript;
  const docType = scriptEl?.getAttribute('data-doc-type') || (location.pathname.includes('resume') ? 'resume' : 'cv');
  const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';

  let latestCerts = [];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanUrlLabel(url) {
    return String(url || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  }

  function renderCv(doc, certs) {
    const main = document.querySelector('main.document');
    if (!main || !doc) return;
    const h = doc.header || {};
    const standaloneCerts = (certs || []).filter((c) => c.group_name !== 'Anthropic Academy');
    const anthropicCerts = (certs || []).filter((c) => c.group_name === 'Anthropic Academy');

    main.innerHTML = `
      <header class="doc-header">
        <h1>${esc(h.fullName)}</h1>
        <div class="doc-subtitle">${esc(h.subtitle)}</div>
        <div class="contact-bar">
          ${h.location ? `<span>${esc(h.location)}</span>` : ''}
          ${h.email ? `<span class="sep">|</span><a href="mailto:${esc(h.email)}">${esc(h.email)}</a>` : ''}
          ${h.linkedin ? `<span class="sep">|</span><a href="${esc(h.linkedin)}" target="_blank" rel="noopener">${esc(cleanUrlLabel(h.linkedin))}</a>` : ''}
          ${h.github ? `<span class="sep">|</span><a href="${esc(h.github)}" target="_blank" rel="noopener">${esc(cleanUrlLabel(h.github))}</a>` : ''}
        </div>
      </header>

      ${
        (doc.summaryParagraphs || []).length
          ? `<section>
              <h2>${esc(doc.summaryTitle || 'Executive Summary')}</h2>
              ${(doc.summaryParagraphs || []).map((p) => `<p class="summary">${esc(p)}</p>`).join('')}
            </section>`
          : ''
      }

      ${
        (doc.education || []).length
          ? `<section>
              <h2>Education</h2>
              ${(doc.education || [])
                .map(
                  (ed) => `
                <div class="entry">
                  <div class="entry-row">
                    <span class="entry-title">${esc(ed.degree)}</span>
                    <span class="entry-date">${esc(ed.dates)}</span>
                  </div>
                  <div class="entry-sub">${esc(ed.institution)}</div>
                  ${
                    (ed.bullets || []).length
                      ? `<ul class="formal-list">${ed.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
                )
                .join('')}
            </section>`
          : ''
      }

      ${
        (doc.experiences || []).length
          ? `<section>
              <h2>Professional Experience &amp; Training</h2>
              ${(doc.experiences || [])
                .map(
                  (exp) => `
                <div class="entry">
                  <div class="entry-row">
                    <span class="entry-title">${esc(exp.title)}${exp.organization ? ` <span class="entry-org">&mdash; ${esc(exp.organization)}</span>` : ''}</span>
                    <span class="entry-date">${esc(exp.dates)}</span>
                  </div>
                  ${exp.subtitle ? `<div class="entry-sub">${esc(exp.subtitle)}</div>` : ''}
                  ${
                    (exp.bullets || []).length
                      ? `<ul class="formal-list">${exp.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
                )
                .join('')}
            </section>`
          : ''
      }

      ${
        (doc.projects || []).length
          ? `<section>
              <h2>Selected Projects</h2>
              ${(doc.projects || [])
                .map(
                  (proj) => `
                <div class="entry">
                  <div class="entry-row">
                    <span class="entry-title">${
                      proj.repoUrl
                        ? `<a href="${esc(proj.repoUrl)}" target="_blank" rel="noopener">${esc(proj.title)}</a>`
                        : esc(proj.title)
                    }</span>
                    <span class="entry-date">${esc(proj.techLine)}</span>
                  </div>
                  ${
                    (proj.bullets || []).length
                      ? `<ul class="formal-list">${proj.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
                )
                .join('')}
            </section>`
          : ''
      }

      ${
        (doc.competencies || []).length
          ? `<section>
              <h2>Core Technical Competencies</h2>
              <table class="skills-table">
                ${(doc.competencies || [])
                  .map((row) => `<tr><th>${esc(row.label)}</th><td>${esc(row.items)}</td></tr>`)
                  .join('')}
              </table>
            </section>`
          : ''
      }

      ${
        doc.includeLiveCertificates !== false && (standaloneCerts.length || anthropicCerts.length)
          ? `<section>
              <h2>Verified Certifications &amp; Honors</h2>
              <table class="cert-table">
                ${standaloneCerts
                  .map(
                    (c) => `
                  <tr>
                    <td><span class="cert-title">${esc(c.title)}</span> &mdash; ${esc(c.issuer)}</td>
                    <td class="cert-ref">${esc(c.issue_date || '')}${
                      c.verification_url
                        ? ` &middot; <a href="${esc(c.verification_url)}" target="_blank" rel="noopener">${esc(c.credential_id || 'Verify')}</a>`
                        : c.credential_id
                          ? ` &middot; ${esc(c.credential_id)}`
                          : ''
                    }</td>
                  </tr>`
                  )
                  .join('')}
                ${
                  anthropicCerts.length
                    ? `<tr>
                        <td><span class="cert-title">Anthropic Academy &mdash; ${anthropicCerts.length} Verified AI Fluency &amp; Claude Credentials</span> (${esc(anthropicCerts.slice(0, 3).map((c) => c.title).join(', '))}${anthropicCerts.length > 3 ? `, +${anthropicCerts.length - 3}` : ''})</td>
                        <td class="cert-ref">2026 &middot; <a href="resume.html#certifications-registry">All ${anthropicCerts.length} Verified</a></td>
                      </tr>`
                    : ''
                }
              </table>
            </section>`
          : ''
      }

      ${
        (doc.honors || []).length
          ? `<section>
              <h2>Honors &amp; Awards</h2>
              <ul class="formal-list">${doc.honors.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
            </section>`
          : ''
      }

      ${
        doc.references
          ? `<section><h2>References</h2><p class="summary">${esc(doc.references)}</p></section>`
          : ''
      }
    `;
  }

  function renderResume(doc, certs) {
    const main = document.querySelector('main.document');
    if (!main || !doc) return;
    const h = doc.header || {};
    const standaloneCerts = (certs || []).filter((c) => c.group_name !== 'Anthropic Academy');
    const anthropicCerts = (certs || []).filter((c) => c.group_name === 'Anthropic Academy');

    main.innerHTML = `
      <header class="doc-header">
        <div>
          <h1>${esc(h.fullName)}</h1>
          <div class="doc-subtitle">${esc(h.subtitle)}</div>
          ${h.institutionLine ? `<div class="doc-institution">${esc(h.institutionLine)}</div>` : ''}
        </div>
        <div class="contact-col">
          ${h.location ? `<div>${esc(h.location)}</div>` : ''}
          ${h.email ? `<div><a href="mailto:${esc(h.email)}">${esc(h.email)}</a></div>` : ''}
          ${h.linkedin ? `<div><a href="${esc(h.linkedin)}" target="_blank" rel="noopener">${esc(cleanUrlLabel(h.linkedin))}</a></div>` : ''}
          ${h.github ? `<div><a href="${esc(h.github)}" target="_blank" rel="noopener">${esc(cleanUrlLabel(h.github))}</a></div>` : ''}
        </div>
      </header>

      ${
        (doc.summaryParagraphs || []).length
          ? `<section>
              <h2>${esc(doc.summaryTitle || 'Professional Profile & Engineering Philosophy')}</h2>
              ${(doc.summaryParagraphs || []).map((p) => `<p class="body-para">${esc(p)}</p>`).join('')}
            </section>`
          : ''
      }

      ${
        (doc.education || []).length
          ? `<section>
              <h2>Education &amp; Academic Foundation</h2>
              ${(doc.education || [])
                .map(
                  (ed) => `
                <div class="entry">
                  <div class="entry-row">
                    <span class="entry-title">${esc(ed.degree)}</span>
                    <span class="entry-date">${esc(ed.dates)}</span>
                  </div>
                  <div class="entry-sub">${esc(ed.institution)}</div>
                  ${
                    (ed.bullets || []).length
                      ? `<ul class="formal-list">${ed.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
                )
                .join('')}
            </section>`
          : ''
      }

      ${
        (doc.experiences || []).length
          ? `<section>
              <h2>Professional Experience &amp; Intensive Fellowships</h2>
              ${(doc.experiences || [])
                .map(
                  (exp) => `
                <div class="entry">
                  <div class="entry-row">
                    <span class="entry-title">${esc(exp.title)}${exp.organization ? ` &mdash; ${esc(exp.organization)}` : ''}</span>
                    <span class="entry-date">${esc(exp.dates)}</span>
                  </div>
                  ${exp.subtitle ? `<div class="entry-sub">${esc(exp.subtitle)}</div>` : ''}
                  ${
                    (exp.bullets || []).length
                      ? `<ul class="formal-list">${exp.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
                )
                .join('')}
            </section>`
          : ''
      }

      <div class="page-divider">
        ${
          (doc.projects || []).length
            ? `<section>
                <h2>Detailed Engineering &amp; Research Projects</h2>
                ${(doc.projects || [])
                  .map(
                    (proj) => `
                  <div class="project-block">
                    <div class="entry-row">
                      <span class="entry-title">${
                        proj.repoUrl
                          ? `<a href="${esc(proj.repoUrl)}" target="_blank" rel="noopener">${esc(proj.title)}</a>`
                          : esc(proj.title)
                      }</span>
                      <span class="entry-date">${esc(proj.techLine)}</span>
                    </div>
                    <ul class="project-detail-list">
                      ${(proj.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}
                      ${
                        proj.liveUrl || proj.repoUrl
                          ? `<li><strong>Links:</strong> ${
                              proj.liveUrl ? `<a href="${esc(proj.liveUrl)}" target="_blank" rel="noopener">Live Demo</a>` : ''
                            }${proj.liveUrl && proj.repoUrl ? ' &middot; ' : ''}${
                              proj.repoUrl ? `<a href="${esc(proj.repoUrl)}" target="_blank" rel="noopener">GitHub Repository</a>` : ''
                            }</li>`
                          : ''
                      }
                    </ul>
                  </div>`
                  )
                  .join('')}
              </section>`
            : ''
        }

        ${
          (doc.competencies || []).length
            ? `<section>
                <h2>Comprehensive Technical Competencies</h2>
                <table class="formal-table">
                  ${(doc.competencies || [])
                    .map((row) => `<tr><th>${esc(row.label)}</th><td>${esc(row.items)}</td></tr>`)
                    .join('')}
                </table>
              </section>`
            : ''
        }
      </div>

      <div class="page-divider">
        ${
          doc.includeLiveCertificates !== false && (standaloneCerts.length || anthropicCerts.length)
            ? `<section id="certifications-registry">
                <h2>Complete Licenses &amp; Verified Certifications Registry (${standaloneCerts.length + anthropicCerts.length} Credentials)</h2>
                ${
                  standaloneCerts.length
                    ? `<div class="subheading">Industry, Academic &amp; Institutional Credentials</div>
                      <table class="cert-registry">
                        <thead><tr><th>Credential Title &amp; Scope</th><th>Issuing Institution</th><th>Date</th><th style="text-align:right;">Verification</th></tr></thead>
                        <tbody>
                          ${standaloneCerts
                            .map(
                              (c) => `
                            <tr>
                              <td class="col-name">${esc(c.title)}<br><span style="font-weight:400;color:var(--body);">${esc(c.description)}</span></td>
                              <td>${esc(c.issuer)}</td>
                              <td class="col-date">${esc(c.issue_date)}</td>
                              <td class="col-verify">${
                                c.verification_url
                                  ? `<a href="${esc(c.verification_url)}" target="_blank" rel="noopener">${esc(c.credential_id || 'Verify Online')}</a>`
                                  : esc(c.credential_id || 'Verified')
                              }</td>
                            </tr>`
                            )
                            .join('')}
                        </tbody>
                      </table>`
                    : ''
                }
                ${
                  anthropicCerts.length
                    ? `<div class="subheading">Anthropic Academy &mdash; Verified Credentials (${anthropicCerts.length} Courses via Skilljar)</div>
                      <table class="cert-registry">
                        <thead><tr><th>Course Title</th><th>Track / Focus</th><th style="text-align:right;">Skilljar Verification</th></tr></thead>
                        <tbody>
                          ${anthropicCerts
                            .map(
                              (c) => `
                            <tr>
                              <td class="col-name">${esc(c.title)}</td>
                              <td>${esc(c.description || c.category)}</td>
                              <td class="col-verify">${
                                c.verification_url
                                  ? `<a href="${esc(c.verification_url)}" target="_blank" rel="noopener">${esc(cleanUrlLabel(c.verification_url))}</a>`
                                  : esc(c.credential_id || 'Verified')
                              }</td>
                            </tr>`
                            )
                            .join('')}
                        </tbody>
                      </table>`
                    : ''
                }
              </section>`
            : ''
        }

        ${
          (doc.honors || []).length
            ? `<section>
                <h2>Honors, Awards &amp; Recognition</h2>
                <ul class="formal-list">${doc.honors.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
              </section>`
            : ''
        }

        ${
          doc.references
            ? `<section><h2>References</h2><p class="body-para">${esc(doc.references)}</p></section>`
            : ''
        }
      </div>
    `;
  }

  function render(doc, certs) {
    if (!doc) return;
    if (Array.isArray(certs)) latestCerts = certs;
    if (docType === 'resume') renderResume(doc, latestCerts);
    else renderCv(doc, latestCerts);
  }

  async function bootstrap() {
    if (isPreview) {
      const bar = document.querySelector('.action-bar');
      if (bar) bar.style.display = 'none';
      document.body.style.padding = '12px';
    }

    let data = null;
    if (isPreview) {
      try {
        const res = await fetch(`/api/public/document/${docType}/preview`, { credentials: 'include' });
        if (res.ok) data = await res.json();
      } catch { /* ignore */ }
    }
    if (!data) {
      try {
        const res = await fetch(`/api/public/document/${docType}`);
        if (res.ok) data = await res.json();
      } catch { /* fallback below */ }
    }
    if (!data) {
      try {
        const res = await fetch('data/portfolio-published.json');
        if (res.ok) {
          const full = await res.json();
          data = { document: full.documents?.[docType], certificates: full.certificates || [] };
        }
      } catch { /* keep static HTML */ }
    }

    if (data && data.document) {
      render(data.document, data.certificates || []);
    }

    if (isPreview) {
      window.parent.postMessage({ type: 'DOCUMENT_PREVIEW_READY', docType }, '*');
    }
  }

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (msg?.type === 'DOCUMENT_PREVIEW_UPDATE' && msg.document) {
      render(msg.document, msg.certificates);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
