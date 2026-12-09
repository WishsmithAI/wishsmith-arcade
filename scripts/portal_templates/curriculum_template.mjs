// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Secular K-8 Curriculum & Itemized Fee Schedule route (/curriculum/) for wishsmith.ai.

export function renderCurriculumHtml(cfg, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const supportEmail = escapeHtml(cfg.contacts.support);
  const iconTags = typeof renderBrandIcons === 'function' ? renderBrandIcons(cfg) : '';
  const socialTags = typeof renderSocialMetaTags === 'function'
    ? renderSocialMetaTags(cfg, {
        title: `K-8 Secular STEM & Reading Curriculum — ${cfg.entityName}`,
        description: `${cfg.entityName} Secular K-8 STEM, Computer Science, Mathematics, and Bilingual EN/ES Reading Curriculum and non-discriminatory itemized fee schedule for Florida Step Up For Students (FES-UA, PEP, FTC, EMA) review.`,
        urlPath: '/curriculum/'
      })
    : '';

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${e} Secular K-8 STEM, Computer Science, Mathematics, and Bilingual EN/ES Reading Curriculum and non-discriminatory itemized fee schedule for Florida Step Up For Students (FES-UA, PEP, FTC, EMA) review." />
  <link rel="canonical" href="${escapeHtml(cfg.canonicalOrigin)}/curriculum/" />
  <title>K-8 Secular STEM &amp; Reading Curriculum — ${e}</title>
${iconTags}
${socialTags}
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'curriculum')}
    <div class="badge-row">
      <span class="badge gold">${e} · K-8 Secular Curriculum</span>
      <span class="badge mint">Florida § 1002.394 / § 1002.395 Review-Ready</span>
      <span class="badge mint">B.E.S.T. Math/ELA &amp; NGSSS Science</span>
      <span class="badge">Amended COPPA (90 FR 16918) Zero-PII</span>
      <span class="badge">Identical Non-Discriminatory Pricing</span>
    </div>
    <h1>Secular K-8 STEM, Coding &amp; Bilingual Reading Curriculum</h1>
    <p class="subtitle">
      Publicly reviewable instructional scope, Florida B.E.S.T. / NGSSS standards alignments, live interactive browser laboratories, and transparent non-discriminatory standard fee schedule structured for Florida Statute § 1002.394 / § 1002.395 <strong>Step Up For Students</strong> (<code>FES-UA</code>, <code>PEP</code>, <code>FTC</code>, <code>EMA</code> / <em>MyScholarShop</em>) review.
    </p>
  </header>

  <main>
    <section class="wing" id="secular-attestation">
      <div class="wing-header">
        <h2>1. Secular Instructional Attestation &amp; Amended COPPA Child Privacy Guarantee</h2>
        <span class="wing-tag">100% Secular · Hardware Sensor Lock · Zero Accounts / Zero PII</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>100% Secular, Evidence-Based Instruction</h3>
          <p>All ${e} K-8 curricula, interactive browser labs, and print companions are strictly secular and non-sectarian, covering foundational mathematics, physical and life sciences, computational thinking, spatial engineering, and bilingual English / Latin American Spanish (<code>tú</code>) reading fluency.</p>
        </div>
        <div class="card">
          <h3>Amended COPPA &amp; Hardware Sensor Lock</h3>
          <p>Every educational route enforces <code>Permissions-Policy: microphone=(), camera=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()</code> at the HTTP header layer. Zero student accounts, zero behavioral advertising, zero third-party cookies, zero open chat, and zero PII collection.</p>
        </div>
        <div class="card">
          <h3>Accessibility &amp; Offline-Capable Delivery</h3>
          <p>Visual palettes pass Machado deuteranopia color-vision deficiency verification (<code>OKLCH delta &gt;= 21.0</code>), interactive labs run directly in modern browsers or offline local packages with zero external CDN dependencies, and print companions meet 300-DPI typography legibility standards.</p>
        </div>
      </div>
    </section>

    <section class="wing" id="scope-and-sequence">
      <div class="wing-header">
        <h2>2. K-8 Grade-Band Scope &amp; Sequence (Florida B.E.S.T. &amp; NGSSS)</h2>
        <span class="wing-tag">Grades K–2 · Grades 3–5 · Grades 6–8 · Live Interactive Labs</span>
      </div>
      <p class="section-note">
        Every grade band pairs measurable mastery rubrics with zero-login WebGL2 / WASM laboratories that families, scholarship reviewers, and educators can test immediately in the browser.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Grade Band</th>
              <th>Core Subjects</th>
              <th>Florida B.E.S.T. Math/ELA &amp; NGSSS Science Alignments</th>
              <th>Live Interactive Browser Labs</th>
              <th>Mastery Rubrics</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Grades K–2</strong><br /><code>Ages 5–8</code></td>
              <td>Foundational Reading (<code>EN/ES tú</code>), Dolch Sight Fluency, Number Sense, Spatial Shapes, Basic Life Cycles</td>
              <td>
                <strong>ELA B.E.S.T.:</strong> <code>ELA.K.F.1</code>, <code>ELA.1.F.1</code>, <code>ELA.2.R.1</code> (phonics, print concepts, comprehension).<br />
                <strong>Math B.E.S.T.:</strong> <code>MA.K.NSO.1</code>, <code>MA.1.NSO.2</code>, <code>MA.2.FR.1</code> (counting, place value, equal shares).<br />
                <strong>NGSSS Science:</strong> <code>SC.K.L.14</code>, <code>SC.1.L.17</code>, <code>SC.2.P.8</code> (living needs, observable properties).
              </td>
              <td>
                <a href="/play/?game=lantern_fox_reading_town">Lantern Fox Reading Town</a><br />
                <a href="/play/?game=math_quarry_fractions">Math Quarry Fractions (Intro)</a>
              </td>
              <td>
                90%+ Dolch fluency across 24p/32p bilingual spreads; partition wholes into halves/fourths visually; classify living vs. non-living habitat needs in lab checkpoints.
              </td>
            </tr>
            <tr>
              <td><strong>Grades 3–5</strong><br /><code>Ages 8–11</code></td>
              <td>Fractions &amp; Equivalent Ratios, Ecosystem Food Webs, Forces &amp; Simple Machines, Structured 3D Geometry</td>
              <td>
                <strong>Math B.E.S.T.:</strong> <code>MA.3.FR.1</code>, <code>MA.4.FR.2</code>, <code>MA.5.FR.2</code> (unit fractions, equivalence, operations).<br />
                <strong>NGSSS Science:</strong> <code>SC.3.L.17</code>, <code>SC.4.L.17</code>, <code>SC.5.P.13</code> (trophic energy flow, forces, motion).<br />
                <strong>ELA B.E.S.T.:</strong> <code>ELA.3.V.1</code>, <code>ELA.4.R.2</code>, <code>ELA.5.R.2</code> (informational STEM vocabulary).
              </td>
              <td>
                <a href="/play/?game=math_quarry_fractions">Math Quarry Fractions</a><br />
                <a href="/play/?game=biology_food_web_lab">Biology Food Web Lab</a><br />
                <a href="/play/?game=clockwork_domino_foundry">Clockwork Domino Foundry</a>
              </td>
              <td>
                Solve multi-step fraction equivalences with visual quarry verification; balance 3-tier producer/consumer webs across 5 perturbations; construct working chain-reaction energy transfers.
              </td>
            </tr>
            <tr>
              <td><strong>Grades 6–8</strong><br /><code>Ages 11–14</code></td>
              <td>Pre-Algebra &amp; Proportional Reasoning, Systems Ecology, Kinematics &amp; State Machines, 3D Voxel CSG &amp; Computational Logic</td>
              <td>
                <strong>Math B.E.S.T.:</strong> <code>MA.6.AR.3</code>, <code>MA.7.GR.1</code>, <code>MA.8.F.1</code> (ratios, 3D geometry, linear functions).<br />
                <strong>NGSSS Science:</strong> <code>SC.6.P.13</code>, <code>SC.7.L.17</code>, <code>SC.8.N.1</code> (force/motion, ecological interdependence, scientific modeling).<br />
                <strong>CS &amp; Engineering:</strong> Deterministic state graphs, spatial coordinates, reproducible verification.
              </td>
              <td>
                <a href="/play/?game=biology_food_web_lab">Biology Food Web Lab (Systems)</a><br />
                <a href="/play/?game=clockwork_domino_foundry">Clockwork Domino Foundry</a><br />
                <a href="/play/?game=castle_fortress_voxel">Castle Fortress Voxel</a>
              </td>
              <td>
                Model population carrying-capacity curves; debug deterministic contraption state transitions to 100% completion; engineer symmetrical 3D voxel structures within volume/material constraints.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="wing" id="fee-schedule">
      <div class="wing-header">
        <h2>3. Transparent, Non-Discriminatory Itemized Standard Fee Schedule</h2>
        <span class="wing-tag">Identical Published Rates · Zero Scholarship Markup</span>
      </div>
      <p class="section-note">
        <strong>Non-Discrimination Pricing Attestation:</strong> ${e} publishes identical standard rates for all scholarship-funded and non-scholarship private-pay families. No surcharge, enrollment markup, or differential fee is ever applied to Florida scholarship orders.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item SKU</th>
              <th>Curriculum / Educational Material Description</th>
              <th>Delivery &amp; Compliance Notes</th>
              <th>Published Standard Rate</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>WS-OPEN-FREE</code></td>
              <td><strong>Open-Commons Browser Arcade &amp; Starter STEM Labs</strong></td>
              <td>Instant public WebGL2/WASM browser access; zero login, zero PII, zero cookies.</td>
              <td><strong>\$0.00</strong> (Free public access)</td>
            </tr>
            <tr>
              <td><code>WS-EDU-K8-1Y</code></td>
              <td><strong>Annual K-8 Adaptive STEM, Coding &amp; Bilingual Reading Digital Lab Curriculum (Single Student, Offline-Capable)</strong></td>
              <td>12-month single-student secular curriculum license; offline-capable lab bundle, B.E.S.T./NGSSS scope guides &amp; printable mastery rubrics.</td>
              <td><strong>\$149.00 / academic year</strong></td>
            </tr>
            <tr>
              <td><code>WS-BOOK-HC-24P</code></td>
              <td><strong>300-DPI Hardcover Bilingual Reader Companion (24p/32p Casewrap Print Edition, Ages 4+, CPSIA Sec. 103 Stamped, Ordinary Paper Book <code>PL 112-28</code>)</strong></td>
              <td>300-DPI <code>/DeviceCMYK</code> hardcover casewrap print volume; bilingual <code>EN/ES (tú)</code> Dolch reader; CVD-verified typography.</td>
              <td><strong>\$24.00 / hardcover volume</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="callout-notice" role="note">
        <strong>Enrollment &amp; Ordering Status:</strong> Published Instructional Scope &amp; Non-Discriminatory Standard Fee Schedule. Direct EMA / MyScholarShop catalog ordering activates upon completion of annual provider enrollment; educator &amp; family inquiries: <a href="mailto:${supportEmail}"><code>${supportEmail}</code></a>.
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
