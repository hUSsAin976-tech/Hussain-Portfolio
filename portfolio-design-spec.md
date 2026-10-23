# Portfolio Design Spec — Hussain Afroz Khan

Site: hussainafrozkhanportfolio.netlify.app
Stack: plain HTML / CSS / vanilla JS, deployed on Netlify. No framework.

This spec recreates the look and feel of the reference portfolio (colour-blocked sections, wave dividers, glass cards, sticky-note process path, timeline, giant CONTACT type) in **white, blue and black only**, with scroll transitions on every section.

---

## 0. Rules for the agent building this

1. **Do not remove, rename or skip the Experience and Certifications sections.** They were built locally and are not in the repo yet. Keep whatever content exists in the local files and apply the layouts in sections 10 and 11 to it. Where this spec shows placeholder entries, they are only examples of the data shape.
2. **No red anywhere.** Every place the reference uses red uses blue here.
3. **No self-introduction block.** No "Hello! my name is…" section and no "Play Reel" video button. The hero uses a statement headline, not "Hi, I'm …".
4. **Use `assets/hero-avatar.jpg`** in the hero. Do not replace it with a stock or generated image.
5. Keep the existing resume link (`/resume`), the Netlify setup, the GitHub / LinkedIn / email links, and all real project metrics (section 8).
6. Plain HTML/CSS/JS. One optional CDN library is fine (GSAP + ScrollTrigger) if it makes the scroll work simpler, but everything must also work without it.

---

## 1. Reference analysis (what is being copied)

| Reference section | What makes it work | Our version |
|---|---|---|
| Hero | Full-bleed rounded frame, solid colour, big portrait, bold + outlined headline, pill buttons, social icons on the left edge, round button bottom-right, sparkle star | Blue frame, `hero-avatar.jpg`, headline "Machine learning / that proves itself.", scroll button instead of Play Reel |
| About ("Hello!") with hanging ID badge | Skipped (self-introduction) | Not built |
| Skillset | Dark, grid texture, pill label, centred big title, 3-column glass cards with progress bars | Same layout, blue bars, real skills |
| Creative / Cinematic cards | Icon tile, mono stat, title, description, "View Reels →" | Not built (no matching content). The card style is reused for projects 02–06 |
| Process path | White, big heading, tilted sticky notes joined by a dashed curve, active note in colour with glow | "How I work" path: Baseline → Model → Evaluate → Report |
| Work Experience | Colour band with wave top and centred heading | Blue band, then timeline |
| Timeline | Centre line, glowing dots, cards with tag pill, title, mono role, description | Experience timeline |
| Certifications | Colour band, 3×2 compact cards, "View All" pill | Blue band, same grid |
| Projects ("Work that speaks for itself") | Flagship card with big numeral, tech chips, GitHub and Demo buttons | Flagship = Stock Price Forecasting |
| Contact | Giant cropped CONTACT, colour form panel overlapping it, mono footer in three columns | Same, blue panel |

**Reference bug to avoid:** the nav text turns invisible over the white section. Section 4 fixes this with a theme-aware nav.

---

## 2. Colour system

Three colours only: white, blue, black. Greys are tints of black.

```css
:root {
  /* White */
  --white:       #FFFFFF;
  --paper:       #F5F6F8;   /* soft white bands, form wells */

  /* Black */
  --black:       #0A0A0B;   /* dark section background */
  --ink:         #111114;   /* text on white */
  --card:        #131316;   /* glass card base on dark */
  --line:        #26262B;   /* hairlines on dark */
  --grey:        #8A8D94;   /* secondary text on dark */

  /* Blue */
  --blue:        #1F4FE0;   /* main blue: hero, bands, buttons */
  --blue-bright: #4D74FF;   /* text, bars and glow on dark backgrounds */
  --blue-deep:   #1639B0;   /* cards sitting on a blue band */
  --blue-glow:   rgba(77, 116, 255, .35);

  --radius-xl: 28px;
  --radius-lg: 16px;
  --radius-sm: 10px;
  --ease: cubic-bezier(.22, 1, .36, 1);
}
```

**Where each colour goes**

| Surface | Background | Text | Accent |
|---|---|---|---|
| Hero | `--blue` | white | white outline text, white sparkle |
| Skills, Projects, Timeline, Contact, Footer | `--black` with faint grid | white / `--grey` | `--blue-bright` |
| How I work | `--white` | `--ink` | `--blue` active note |
| Experience band, Certifications | `--blue` | white | cards in `--blue-deep` |
| Contact form panel | `--blue` | white | white button |

**Contrast note.** The reference sets black headings on its red bands. Black on this blue is only about 3:1, so headings on blue bands are **white** here. White on `--blue` is about 6.5:1. On black sections, use `--blue-bright` for blue text, not `--blue`.

**Ratio.** The earlier 60/30/10 rule cannot hold with this reference, because the hero, experience, certifications and contact panel are large blue blocks. The rule becomes: white and black carry all reading text, blue is the structural colour block, and **blue is never used for body text**. If you want the strict 60/30/10 back, the fallback is a white hero with a blue image frame, and blue bands reduced to thin dividers. Say so and the spec will be adjusted.

---

## 3. Typography

| Use | Font | Notes |
|---|---|---|
| Headings, body, buttons | **Inter** | Headings 800, tight tracking (`-0.03em`), body 400 |
| Labels, stats, roles, footer, card links | **JetBrains Mono** | 11–13px, uppercase for tags, matches the reference mono details |
| Giant CONTACT word | **Anton** | Condensed, 25vw, white on black, cropped by the panel |

Scale (desktop): hero 88px, section titles 64px, card titles 22px, body 17px. Mobile: hero 44px, titles 36px.

**Outline text** (second line of the hero headline, and one word in some section titles):

```css
.outline {
  color: transparent;
  -webkit-text-stroke: 1.5px currentColor;
}
```

---

## 4. Global components

### Nav
- Fixed, centred links: **Home · Skills · Projects · Experience · Certifications · Contact**. Logo left: `Hussain Afroz Khan` with a small dot after it. Right: **Hire Me** pill (links to `#contact`).
- Pill uses a translucent fill with backdrop blur. 
- **Theme-aware:** a script reads which section is under the nav and sets `data-nav="light"` (white text, for blue and black sections) or `data-nav="dark"` (ink text, for the white section). Transition 250ms.
- On scroll down the nav shrinks slightly (padding 20px → 12px); it stays visible on scroll up.
- Mobile: links collapse into a full-screen black sheet that slides down, links staggered in.

### Social rail
Vertical, fixed on the left edge, vertically centred: GitHub, LinkedIn, Mail (inline SVG, 18px). White on blue and black sections, ink on white (same `data-nav` switch). Hidden under 900px.

### Buttons
| Type | Look |
|---|---|
| Primary | White fill, ink text, pill, 14×28px. Hover: scale 1.04, shadow `0 10px 30px rgba(0,0,0,.25)` |
| Secondary | Black fill, white text, pill. Hover: blue-bright text glow |
| Ghost | 1px white border at 40% opacity, white text. Hover: fill white at 12% |
| On white sections | Primary becomes `--blue` fill / white text |

### Cards (dark, "glass")
`background: rgba(255,255,255,.04)`, `border: 1px solid var(--line)`, `backdrop-filter: blur(14px)`, `border-radius: 16px`. Hover: border becomes `--blue-bright` at 60%, outer glow `0 0 40px var(--blue-glow)`, lift 4px.

### Vector decoration (all inline SVG)
- **Four-point sparkle** star, white at 30% on blue sections, blue-bright on black. Two or three per section, slowly rotating (20s linear loop).
- **Wave dividers** between sections (section 5).
- **Thumbtack** for sticky notes (grey circle with highlight).
- **Dashed curve** for the process path.
- **Icon tiles**: rounded 44px squares with a line icon, used on project cards and certifications.
- Faint **grid texture** on black sections: `background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 64px 64px;` at 35% opacity, fading out toward the section edges with a mask.

---

## 5. Wave dividers

Each colour change between sections is a wave, not a straight line. The wave is an SVG placed at the top of the incoming section, filled with the incoming section's colour.

```html
<div class="wave wave--to-blue">
  <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0,60 C240,120 480,0 720,50 C960,100 1200,10 1440,60 L1440,120 L0,120 Z" fill="var(--blue)"/>
  </svg>
</div>
```

```css
.wave { margin-bottom: -1px; line-height: 0; }
.wave svg { width: 100%; height: clamp(60px, 9vw, 140px); display: block; }
```

Transition: the wave path animates its shape slowly (see section 13) and translates up 24px as the section enters.

---

## 6. Section: Hero

**Frame:** the hero sits inside a rounded frame (`border-radius: 28px`, 12px margin from the viewport edge on desktop), background `--blue`, height `100svh`.

**Layout (desktop)**
- Nav across the top, social rail on the left.
- **`assets/hero-avatar.jpg`** large, centred and bottom-aligned, about 75% of the frame height, overlapping the headline area slightly.
- Bottom-left text block:
  - Line 1, solid white: **Machine learning**
  - Line 2, white outline (`.outline`): **that proves itself.**
  - Sub line: *BS AI student at NIIT Lahore · ML Intern at FlyRank. I benchmark deep models against simple baselines before I recommend either.*
  - Buttons: **View My Work** (primary), **Contact Me** (secondary black), **Download Resume** (ghost, links to `/resume`).
- Bottom-right: a round 72px white-outline **SCROLL ↓** button (smooth-scrolls to Skills) and a white four-point sparkle.
- A soft reflection or ground line under the image (a 1px white line at 25% opacity plus a faded mirrored copy of the bottom 60px of the image) echoes the table reflection in the reference.

**Image handling.** The file is a JPG, so it has no transparent background, and it has not been inspected for this spec.
- Preferred: export a cut-out as `assets/hero-avatar-cutout.png` (or WebP) with a transparent background so the person sits directly on the blue like the reference. Keep `hero-avatar.jpg` as the source and the fallback.
- Fallback if no cut-out exists: show the JPG in a rounded 24px frame, tinted with a `mix-blend-mode: multiply` blue overlay at 12%, so it still feels part of the blue field.
- Always set `width`, `height`, `fetchpriority="high"`, and alt text: "Hussain Afroz Khan".

**Mobile:** image on top (60vh), text below, buttons stack full width, social rail hidden, headline 44px.

---

## 7. Section: Skills

Black background with grid texture. Wave from the hero (to black).

- Centred pill label: `Technical Stack`
- Title (centred, 64px, one word outlined): **MY SKILLSET**
- Sub: *Languages, models and evaluation methods I use for real datasets.*
- Six glass cards in a 3×2 grid. Each card: uppercase mono heading, hairline under it, rows of **name + bar + level label**.

| Card | Rows |
|---|---|
| Languages | Python, HTML / CSS / JS |
| Data stack | NumPy, Pandas, Matplotlib, Seaborn |
| Machine learning | scikit-learn, TensorFlow / Keras, PyTorch |
| Models | LSTM, Linear Regression, PCA, Supervised classifiers |
| Evaluation | RMSE / MAE / R², ROC-AUC, Confusion matrices |
| Tools | Git / GitHub, Jupyter, Netlify, Tkinter |

**Bars:** blue-bright gradient fill on a `--line` track. The reference shows percentages; for this site, bars map to **honest levels** instead of invented numbers (Daily use 90%, Comfortable 70%, Learning 45%) with the label shown, not a percentage. Switch to percentages only if real ones exist.

**Transition:** cards reveal in focus rows (section 13). Bars fill from 0 when their card enters focus.

---

## 8. Section: Projects

Black background. Title (left aligned, 64px): **Work that speaks for itself**. Sub: *Real repositories, real metrics.*

**Flagship card (full width)**
- Tag pill: `FLAGSHIP PROJECT` (blue-bright on blue at 15%)
- Large numeral `01` in outline text, title beside it: **Stock Price Forecasting — LSTM vs Linear Regression**
- Description: Toyota 20-year stock data. Linear Regression beat the 4-layer LSTM on every metric.
- Metric row (mono, blue-bright): `R² 0.9905 vs 0.9820` · `RMSE 3.05 vs 4.18` · `MAE 2.19 vs 3.00`
- Tech chips: Python, Keras, Linear Regression, Pandas, Matplotlib
- Buttons: **GitHub** (ghost) and **Results** (opens the real output, see below)

**Cards 02–06** in a 2-column grid, styled like the reference's "Cinematic" cards: icon tile top-left, mono stat top-right, title, short description, mono link row `View Repo →` with a hairline above it.

| # | Project | Mono stat | One-line description |
|---|---|---|---|
| 02 | Diabetes Prediction Classifier | `Recall 70.4%` | Logistic Regression chosen over Random Forest (AUC 0.813 vs 0.816) because screening needs recall. |
| 03 | Intelligent Password Strength Checker | `< 1 ms / audit` | Entropy and n-gram analysis trained on 100k+ RockYou passwords. |
| 04 | Dimensionality Reduction with PCA | `55.4% variance` | UCI Wine data, 13 features reduced to 2 components, reconstruction error reported. |
| 05 | AI Career & Course Advisory System | `40+ paths` | Weighted rule-based recommender in Python / Tkinter. |
| 06 | Machine Learning at FlyRank | `ML Intern` | Pipelines, research notebooks and benchmarks from the internship. |

**Results panel:** the old "Preview Output" modal showed an illustrative chart. Replace it with a slide-over panel on the right that shows the **actual figure exported from the notebook** and the metrics table. If no real figure exists yet, show the metrics table only, not a made-up chart.

**Hover:** glass-card hover (section 4). The icon tile tilts 6° and the arrow moves 6px right.

---

## 9. Section: How I work (white)

The reference's process path, adapted. Wave from black to white.

- Pill label: `Method`
- Big heading (ink, 72px, "trustworthy" in blue): **From raw data to results you can trust.**
- Sub: *A repeatable process for every model I build.*
- Four **sticky-note cards**, each tilted a different angle (−3°, 2°, −2°, 3°), white with a soft shadow, thumbtack at the top, mono number, bold title, short text. They are laid out in a zigzag down the page and joined by one **dashed curved path** (SVG).

| Note | Title | Text |
|---|---|---|
| 01 | Baseline | Start with the simplest model so every later gain is measured, not assumed. |
| 02 | Model | Train the deeper or more complex candidates on real, cleaned data. |
| 03 | Evaluate | Compare on RMSE, MAE, R², ROC-AUC, recall. Pick the metric that fits the decision. |
| 04 | Report | Ship the model that wins, including when it is the simple one, and publish the notebook. |

**Active state:** the note nearest the viewport centre becomes solid `--blue` with white text and a blue glow (`0 20px 50px var(--blue-glow)`), straightens to 0° and scales to 1.04. Others stay white at 70% opacity.
**Path:** the dashed line draws itself with scroll progress (section 13).

---

## 10. Section: Experience

Two parts: a **blue header band** with a wave top, then a **black timeline**.

### Header band
- Wave from white into blue.
- Centred title, white, 72px, uppercase: **WORK EXPERIENCE**
- Sub (white at 80%): *Practical internships and leadership where I applied engineering to real work.*
- Sparkle stars at left and right edges. Wave out to black at the bottom.

### Timeline (black, grid texture)
- A vertical line in the centre (`--line`, 2px). A second blue-bright line of the same shape **fills downward** as you scroll.
- Dots on the line: 14px, blue-bright, with a glowing ring. A dot pulses once when its card enters focus.
- Cards alternate left and right of the line (desktop). On mobile the line moves to the left edge and cards stack to its right.
- Card anatomy (glass card, section 4):
  1. Tag pill, top corner: `INTERNSHIP`, `LEADERSHIP`, `VOLUNTEER`, `PROGRAM`
  2. Title (white, 20px, bold), aligned toward the line
  3. Mono role line in blue-bright, uppercase
  4. Description, grey, 2–3 lines
  5. Mono date range in the far corner

**Entry data shape**

```json
{
  "tag": "INTERNSHIP",
  "title": "FlyRank",
  "role": "ML INTERN",
  "dates": "<dates from the local file>",
  "summary": "Applied machine learning pipelines, research notebooks and data processing, with PyTorch model benchmarks."
}
```

Add every other experience entry from the local file in this same shape, newest first. Do not drop any.

**Focus effect:** same as the reference. The card in the centre of the screen is sharp and full opacity; cards above and below are at 35% opacity with a 3px blur, and unblur as they approach.

---

## 11. Section: Certifications

Blue band, continuing the visual weight of the Experience header. Wave from black into blue.

- Centred title, white, 56px: **CERTIFICATIONS**
- Sub: *Industry-recognised courses and credentials that back up the work.*
- **3×2 grid** of compact cards (`--blue-deep` at 85%, 14px radius, 1px white border at 12%). Each card: 36px icon tile, title (white, bold, 16px, max 2 lines), issuer in mono uppercase at 70% white.
- Centred pill button below: **View All Certificates →** (white fill, blue text), linking to the full list or credential page.
- Sparkle star bottom-right.
- Wave from blue into black (toward Contact).

**Entry data shape**

```json
{ "title": "<certificate name>", "issuer": "<ISSUER>", "icon": "cloud | code | chart | shield | cpu | award", "url": "<credential link>" }
```

Use the real certificate list from the local files. If there are more than six, show the six most relevant and put the rest behind **View All Certificates**.

**Hover:** card lifts 4px, background brightens to `--blue-deep` at 100%, icon tile rotates 8°.

---

## 12. Section: Contact and footer

Black background. Wave in from the blue certifications band.

- A giant **CONTACT** word (Anton, about 28vw, white), sitting at the top of the section and **cropped** by the form panel overlapping it, exactly like the reference.
- Blue form panel (`--blue`, right-aligned, 16px radius on the left corners only, overlapping CONTACT by about 40%):
  - Mono label `REACH ME`, and a pill `ON LINKEDIN` at the top right
  - Two-column layout: left has First Name, Last Name, Email (underline-only fields, white 40% line, white text, placeholder at 70%); right has the message area
  - Checkbox: *I give permission to contact me at this email address.*
  - Small text: *Your message will be sent directly to my inbox.* and *For urgent inquiries, reach me at* `khanhussainafroz@gmail.com`
  - White pill **Send Message →**
  - Implement with **Netlify Forms** (`<form name="contact" data-netlify="true">` plus a hidden `form-name` input and honeypot), with an inline success state instead of a page reload.
- **Footer** (near-black, mono 12px, three columns):
  - Left: `AI & Machine Learning` / `Python · scikit-learn · PyTorch`
  - Centre: `BS AI · NIIT Lahore` / `View Work` (underlined link to `#projects`)
  - Right: `Available for opportunities` / `2026`

---

## 13. Transitions and motion

The reference's most important quality is that every section moves in on scroll. All of this must exist.

**Global settings**

| Token | Value |
|---|---|
| Easing | `cubic-bezier(.22, 1, .36, 1)` |
| Reveal duration | 700–900ms |
| Stagger between siblings | 90ms |
| Hover duration | 200ms |
| Smooth scroll | `scroll-behavior: smooth`, or Lenis for inertia scrolling if wanted |

**Per-section transitions**

| Section | Entrance | While scrolling | Exit |
|---|---|---|---|
| Page load | Frame scales from 0.96 and fades in; nav drops from −20px; headline lines slide up from a mask, 120ms apart; image rises 40px; buttons fade in last | Hero image moves up 8% slower than the page (parallax); sparkle rotates | Hero text fades and moves up 40px as Skills approaches |
| Wave dividers | Wave rises 24px and fades in | Wave shape morphs slowly between two paths | none |
| Skills | Title and pill rise and fade; cards enter row by row (row 2 delayed 150ms) | Out-of-focus rows dim and blur; bars fill when a card is in focus | Cards stay revealed |
| Projects | Flagship card slides up, numeral outlines then fills blue; cards 02–06 stagger from below | Hover glow and tilt | none |
| How I work | Heading words reveal one by one | Dashed path draws with scroll; active note changes, straightens and glows; inactive notes tilt back | none |
| Experience band | Title scales from 0.9 and fades in; sparkles spin in | none | none |
| Timeline | Cards slide in from their own side (left cards from −40px, right from +40px) | Blue line fills; dots pulse in focus; non-focus cards dim and blur | none |
| Certifications | Cards pop in with scale 0.92 → 1, stagger 70ms | none | none |
| Contact | CONTACT slides up from below the crop; panel slides in from the right | none | none |
| Page sections | Section background colour does not snap; the wave carries the change | | |

**Reveal and focus (vanilla JS)**

```js
// 1. One-time reveal
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('is-in');
      revealIO.unobserve(e.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

document.querySelectorAll('[data-reveal]').forEach((el, i) => {
  el.style.setProperty('--d', `${(i % 6) * 90}ms`);
  revealIO.observe(el);
});

// 2. Focus band: dim + blur items away from screen centre (skills rows, timeline cards)
const focusIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => e.target.classList.toggle('in-focus', e.isIntersecting));
}, { rootMargin: '-25% 0px -25% 0px', threshold: 0.01 });

document.querySelectorAll('[data-focus]').forEach((el) => focusIO.observe(el));

// 3. Theme-aware nav
const nav = document.querySelector('.nav');
const themeIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) nav.dataset.nav = e.target.dataset.theme; // "light" | "dark"
  });
}, { rootMargin: '-40px 0px -90% 0px' });

document.querySelectorAll('section[data-theme]').forEach((s) => themeIO.observe(s));
```

```css
[data-reveal] {
  opacity: 0;
  transform: translateY(32px);
  transition: opacity .8s var(--ease) var(--d, 0ms),
              transform .8s var(--ease) var(--d, 0ms);
}
[data-reveal].is-in { opacity: 1; transform: none; }

[data-focus] {
  opacity: .35;
  filter: blur(3px);
  transition: opacity .5s var(--ease), filter .5s var(--ease);
}
[data-focus].in-focus { opacity: 1; filter: none; }
```

**Scroll-linked path and timeline fill**

```js
// Draw an SVG path or fill a line based on how far its section has scrolled
function scrollProgress(section) {
  const r = section.getBoundingClientRect();
  const vh = window.innerHeight;
  return Math.min(1, Math.max(0, (vh * 0.6 - r.top) / (r.height * 0.9)));
}

const path = document.querySelector('.process-path');      // <path> in the process SVG
const fill = document.querySelector('.timeline-fill');      // blue line over the grey one
const len  = path.getTotalLength();
path.style.strokeDasharray = len;

function onScroll() {
  path.style.strokeDashoffset = len * (1 - scrollProgress(path.closest('section')));
  fill.style.transform = `scaleY(${scrollProgress(fill.closest('section'))})`;
  document.documentElement.style.setProperty('--hero-shift', `${window.scrollY * -0.08}px`);
}
window.addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
onScroll();
```

**Reduced motion:** if `prefers-reduced-motion: reduce`, remove all transforms, blur and parallax; show everything at full opacity; keep only 150ms colour fades.

---

## 14. Responsive

| Breakpoint | Changes |
|---|---|
| ≥ 1200px | Full layouts as described |
| 900–1199px | Skills and Certifications go 2 columns; hero image 65% height |
| < 900px | Hero stacks (image above text); social rail hidden; skills 1 column; project cards 1 column; timeline line moves left; process notes stack in a single column with the dashed path running down the left; contact panel goes full width below CONTACT, which drops to 22vw |
| Touch devices | Hover effects replaced by tap states; parallax disabled |

---

## 15. Accessibility and performance

- Body text at least 4.5:1 against its background. White on `--blue` passes; black on `--blue` does not, so it is not used.
- Visible focus ring: 2px white outline on blue and black sections, 2px `--blue` on white, 3px offset.
- All icons `aria-hidden` unless they are the only content of a link (then give the link an `aria-label`).
- Hero image preloaded, other images lazy-loaded; fonts limited to Inter, JetBrains Mono and Anton with `font-display: swap`.
- Animate only `transform` and `opacity` (plus `filter` for the focus blur). Avoid animating layout properties.
- Target Lighthouse 90+ on mobile.

---

## 16. Build order

1. Tokens, fonts, global nav, social rail, buttons, cards.
2. Hero with `hero-avatar.jpg` (cut-out if available).
3. Wave dividers and the section scaffold with all backgrounds in place.
4. Skills, then Projects.
5. How I work path.
6. **Experience and Certifications** using the existing local content.
7. Contact form and footer.
8. Transitions pass: reveal, focus band, path and timeline fill, parallax, theme-aware nav.
9. Responsive and reduced-motion pass, then Lighthouse.
10. Push to the repo, **including the Experience and Certifications files**, and confirm they appear on the live Netlify build.
