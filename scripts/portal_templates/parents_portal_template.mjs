// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Neurodivergent Sensory & Homeschool Parent Portal (/parents/index.html):
//   - Special-Interest Game Maker (Trains, Marble Runs, Dino Sorting, Waterwheels, Solar System)
//   - 15-Minute Homeschool Co-Op Lesson Starters
//   - Calm -23 LUFS Audio Guarantees
//   - Bilingual EN / ES (tú) Core-Word AAC Overview
//   - Transparent 8 Free-Forever / 12 Pass Family Model & Parent Drawer trigger (zero inline JS)

const SPECIAL_INTEREST_MAKERS = Object.freeze([
  {
    id: 'trains',
    badge: 'Predictable Timetables',
    title: 'Trains & Railway Switches',
    desc: 'Build looping wooden and mountain railway switches with gentle station bells, color-coded turnouts, and zero derailment failure screens.',
    stem: 'Patterning, cause-and-effect routing, and timetable arithmetic',
  },
  {
    id: 'marble-runs',
    badge: 'Tactile Chain Reactions',
    title: 'Marble Runs & Gravity Chutes',
    desc: 'Snap ramps, funnels, and musical xylophone paddles together so marbles cascade at calm speeds with soft wooden clinks.',
    stem: 'Gravity, potential-to-kinetic energy, and angle prediction',
  },
  {
    id: 'dino-sorting',
    badge: 'Scientific Classification',
    title: 'Dino Sorting & Paleontology Labs',
    desc: 'Classify Tyrannosaurus, Triceratops, Stegosaurus, Brachiosaurus, and Ankylosaurus fossils by diet, era, and skeletal traits.',
    stem: 'Taxonomy, measurement scales, and herbivore/carnivore habitats',
  },
  {
    id: 'waterwheels',
    badge: 'Fluid Mechanical Rhythm',
    title: 'Waterwheels & Canal Locks',
    desc: 'Open peaceful timber sluice gates to spin mill wheels, balance water levels, and float wooden barges down sunlit terraced canals.',
    stem: 'Hydrostatics, gear ratios, and mechanical work',
  },
  {
    id: 'solar-system',
    badge: 'Predictable Orbits',
    title: 'Solar System & Orbital Timers',
    desc: 'Explore calm scale-adjustable planetary orbits, moon phases, and gentle acoustic chime beats synchronized to orbital periods.',
    stem: 'Astronomy, ratios, and periodic cycles',
  },
]);

const COOP_LESSON_STARTERS = Object.freeze([
  {
    title: '1. Railway Coordinate Grids (15 min)',
    grades: 'Grades K–3',
    pair: 'Trains Blueprint + G07 Bramble Warp Hub',
    goal: 'Use North/South/East/West switch tiles to guide a train to three numbered stations, then count total track segments.',
  },
  {
    title: '2. Waterwheel Fractions & Ratios (15 min)',
    grades: 'Grades 3–5',
    pair: 'Waterwheels Blueprint + G14 Solaris Haven',
    goal: 'Compare half-open and quarter-open sluice gates to predict wheel rotations per minute and balance solar-water power output.',
  },
  {
    title: '3. Paleontology Field Journal (15 min)',
    grades: 'Grades 1–4',
    pair: 'Dino Sorting Lab + G02 Sunmeadow Village',
    goal: 'Sort five scientific dinosaur genera by period and habitat, then write or dictate two bilingual English / Spanish (tú) habitat sentences.',
  },
  {
    title: '4. Marble Run Energy & Friction (15 min)',
    grades: 'Grades 4–6',
    pair: 'Marble Runs Blueprint + G04 Tether Duo',
    goal: 'Test gentle vs. steep chute angles and predict how mass and elastic rebound change the final marble chime sequence.',
  },
  {
    title: '5. Bilingual Core-Word Story Walk (15 min)',
    grades: 'Grades K–8 (Inclusive AAC)',
    pair: 'G20 Calm AAC Island + Solar System Blueprint',
    goal: 'Combine core AAC tiles (More / Más, Go / Ir, Build / Construir, Calm / Calma) to narrate a calm cooperative planet voyage.',
  },
]);

export function renderParentsHtml(cfg, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const canonicalOrigin = escapeHtml(String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, ''));
  const title = `Parents, Calm Sensory & Homeschool Portal — ${cfg.entityName}`;
  const description = `${cfg.entityName} Neurodivergent Sensory & Homeschool Portal: Special-Interest Game Maker (Trains, Marble Runs, Dino Sorting, Waterwheels, Solar System), 15-minute Co-Op Lesson Starters, -23 LUFS Calm Audio, and Bilingual EN/ES (tú) AAC — zero ads, zero trackers.`;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonicalOrigin}/parents/#webpage`,
        url: `${canonicalOrigin}/parents/`,
        name: title,
        description,
        audience: { '@type': 'EducationalAudience', educationalRole: 'parent' },
        inLanguage: ['en', 'es'],
      },
    ],
  }).replaceAll('</', '<\\/');

  const makerCards = SPECIAL_INTEREST_MAKERS.map(
    (m) => `        <article class="card" id="maker-${escapeHtml(m.id)}">
          <span class="badge mint">${escapeHtml(m.badge)}</span>
          <h3>${escapeHtml(m.title)}</h3>
          <p>${escapeHtml(m.desc)}</p>
          <p class="section-note"><strong>STEM Focus:</strong> ${escapeHtml(m.stem)}</p>
        </article>`
  ).join('\n');

  const lessonRows = COOP_LESSON_STARTERS.map(
    (l) => `          <tr>
            <td><strong>${escapeHtml(l.title)}</strong></td>
            <td>${escapeHtml(l.grades)}</td>
            <td>${escapeHtml(l.pair)}</td>
            <td>${escapeHtml(l.goal)}</td>
          </tr>`
  ).join('\n');

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${canonicalOrigin}/parents/" />
  <title>${escapeHtml(title)}</title>
${renderBrandIcons(cfg)}
${renderSocialMetaTags(cfg, { title, description, urlPath: '/parents/' })}
  <script type="application/ld+json">${jsonLd}</script>
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'parents')}
    <div class="badge-row">
      <span class="badge gold">${e} · Parents &amp; Homeschool Portal</span>
      <span class="badge mint">Calm -23 LUFS Audio Guarantee</span>
      <span class="badge mint">Bilingual EN / ES (tú) AAC</span>
      <span class="badge">Zero Ads · Zero Trackers · Zero Accounts</span>
    </div>
    <h1>Neurodivergent Sensory Sanctuary &amp; Homeschool Co-Op Portal</h1>
    <p class="subtitle">
      Designed from day one for calm, joyful family play and homeschool learning — with special-interest game makers, meltdown-free stage endings, guaranteed <code>-23 LUFS</code> soft audio, and bilingual English / Spanish (<code>tú</code>) core-word AAC tiles. Zero ads, zero cookies, and zero child data ever collected.
    </p>
    <div class="cta-row">
      <button type="button" class="btn-primary" id="btn-open-parent-pass-drawer" data-open-parent-drawer="true">Parent Pass &amp; Web-Sync Drawer (Parental Gate)</button>
      <a class="btn-link" href="/curriculum/">K-8 Secular Curriculum</a>
      <a class="btn-link" href="/trust/">Trust &amp; COPPA Zero-Telemetry</a>
    </div>
  </header>

  <main>
    <section class="wing" id="special-interest-maker">
      <div class="wing-header">
        <h2>1. Special-Interest Game Maker Blueprints</h2>
        <span class="wing-tag">Trains · Marble Runs · Dino Sorting · Waterwheels · Solar System</span>
      </div>
      <p class="section-note">
        Meet kids right inside the topics they love most. Every blueprint prioritizes predictable physics, gentle tactile feedback, unlimited undo, and zero flashing countdown pressure.
      </p>
      <div class="grid-3">
${makerCards}
      </div>
    </section>

    <section class="wing" id="homeschool-lessons">
      <div class="wing-header">
        <h2>2. 15-Minute Homeschool Co-Op Lesson Starters</h2>
        <span class="wing-tag">Secular K-8 STEM · Print-Optional · Zero Setup Login</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Lesson Starter</th>
              <th>Suggested Grades</th>
              <th>Paired World / Maker</th>
              <th>15-Minute Co-Op Activity</th>
            </tr>
          </thead>
          <tbody>
${lessonRows}
          </tbody>
        </table>
      </div>
    </section>

    <section class="wing" id="calm-audio-and-aac">
      <div class="wing-header">
        <h2>3. Calm <code>-23 LUFS</code> Audio Guarantees &amp; Bilingual <code>EN / ES (tú)</code> AAC</h2>
        <span class="wing-tag">Non-Medical General-Wellness Inclusive Play · FDA § 3060(a) Safe</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Calm <code>-23 LUFS</code> / <code>-1 dBFS</code> Acoustic Floor</h3>
          <p>
            Toggle Calm Sensory Mode in one tap across every game to clamp integrated loudness to <code>-23 LUFS</code> with a strict <code>-1 dBFS</code> true-peak brickwall limiter, warm pink-noise beds, and soft pentatonic chimes — eliminating harsh buzzers, sudden volume spikes, and meltdown-inducing countdown timers.
          </p>
        </div>
        <div class="card">
          <h3>1,200 Clean-Room MIT Bilingual <code>EN / ES (tú)</code> AAC Tiles</h3>
          <p>
            Every game includes an optional Bilingual Core-Word AAC Dock using friendly Latin American Spanish (<code>tú</code>) and English core words with clear icons and gentle musical cues — 100% offline with hardware microphone/camera locks enforced by the browser.
          </p>
        </div>
      </div>
    </section>

    <section class="wing" id="pass-web-checkout">
      <div class="wing-header">
        <h2>4. Honest, Meltdown-Free Family Pricing &amp; Cross-Device Sync</h2>
        <span class="wing-tag">8 Games Free Forever · Stage 1 Free on All 12 Pass Worlds</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>8 Free-Forever Full Games</h3>
          <p>
            <code>G01</code> Voxel Frontier, <code>G02</code> Sunmeadow Village, <code>G04</code> Tether Duo, <code>G07</code> Bramble Warp Hub, <code>G08</code> Ember Crypt, <code>G12</code> Sunset Circuit, <code>G14</code> Solaris Haven, and <code>G20</code> Calm AAC Island are <strong>100% Free Forever</strong> from Stage 1 to the finale.
          </p>
        </div>
        <div class="card">
          <h3>Meltdown-Free Campfire Trophy</h3>
          <p>
            Every Pass game includes Stage 1 completely free and ends with a warm <strong>Campfire Trophy Celebration</strong> highlighting <strong>"Play Another Free Game"</strong> first — zero guilt, zero countdowns, and parent unlock links strictly behind a randomized 2-second hold + word-math Parental Gate.
          </p>
        </div>
        <div class="card">
          <h3>All-Access Family Pass (Up to 6 Devices)</h3>
          <p>
            Optional All-Access Pass (<code>\$3.99/mo</code> or <code>\$29.99/yr</code>, Apple Family Sharing supported) unlocks Stages 2–20 across all 12 Pass campaigns. Mobile subscribers can export a stateless zero-PII <code>WSH1</code> Web-Sync Code + offline QR to unlock family PCs and Chromebooks.
          </p>
        </div>
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/shared/parental_gate_and_pass.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
