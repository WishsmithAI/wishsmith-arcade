// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Stealth Console Foundry Landing Page for wishsmith.ai (< 40 KB, zero inline scripts, COEP-safe,
// ZERO links to legacy demo slugs, ZERO /play/ links, ZERO gated-route strings).

const UPCOMING_FLAGSHIP_KERNELS = [
  {
    id: 'voxel-frontier-ps2',
    code: 'G01',
    title: 'Voxel Frontier PS2 — 3D Voxel Survival Campaign',
    genre: '3D Voxel Survival · 3–5 Hour Campaign',
    status: 'In Private Foundry Playtest',
    summary:
      '64-bit binary greedy WebWorker chunk meshing at 60 FPS, diagonal-flipped per-vertex ambient occlusion, dual-BFS sunlight and torchlight, 5 underground cave biomes, 4-tier Petri-net-verified crafting (Wood to Starforged), 5 telegraphed shrine bosses, and 3-slot RLE + RFC-6902 Memory Card persistence.',
    specs: ['64-Bit Greedy WebWorker Mesher', '4-Tier Petri Crafting DAG', '5 Shrine Bosses · 3-Slot Memory Card'],
  },
  {
    id: 'bramble-warp-hub-ps1',
    code: 'G07',
    title: 'Bramble Warp Hub PS1 — 3D Corridor & Warp-Hub Platformer',
    genre: '3D Corridor Platformer · 25-Stage Campaign',
    status: 'In Private Foundry Playtest',
    summary:
      'PlayStation 1/2 console platforming feel with 110 ms coyote-time ledge forgiveness, 120 ms jump buffering, 2.4x fast-fall gravity, crisp foot drop-shadows, 3-mode Catmull-Rom spline camera rails, virtual-grid vertex-snapped Bayer-dithered shaders, smashable crate FSMs, and a 3D Warp Room spanning 25 stages and 5 bosses.',
    specs: ['110ms Coyote · 120ms Buffer · 2.4x Fall', 'Catmull-Rom 3-Mode Camera Rails', '25 Stages · 5 Multi-Phase Bosses'],
  },
  {
    id: 'skybridge-ace-wing-ps2',
    code: 'G19',
    title: 'Skybridge Ace Wing PS2 — 4-Force 3D Flight Campaign',
    genre: '3D Arcade-Sim Flight · 20-Sortie Campaign',
    status: 'In Private Foundry Playtest',
    summary:
      'True 120 Hz 4-force drag-polar aerodynamics (Lift, Drag, Thrust, Gravity) with smooth cubic post-stall recovery, bank-coupled coordinated yaw turns, Wieselsberger ground effect, raycast landing gear suspension, diegetic pitch-ladder cockpit HUD, 30 km island archipelago, 4 unlockable aircraft, and 20 chained sorties.',
    specs: ['120 Hz 4-Force Drag-Polar Physics', 'Wieselsberger Ground Effect & Gear', '4 Unlockable Aircraft · 20 Sorties'],
  },
];

function renderStealthNav(cfg, escapeHtml) {
  const packsOrigin = escapeHtml(String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, ''));
  const logoPath = String(cfg.brandLogoPath || '/brand/wishsmith_mark_512.png');
  const logoUrl = `${packsOrigin}${escapeHtml(logoPath.startsWith('/') ? logoPath : '/' + logoPath)}`;
  const links = [
    { href: '/', label: 'Console Foundry', active: true },
    { href: '/curriculum/', label: 'K-8 Curriculum', active: false },
    { href: '/compliance/', label: 'Compliance', active: false },
    { href: '/disclosures/', label: 'Prior Art (TR-01..09)', active: false },
  ];
  const navItems = links
    .map((item) => `<a href="${item.href}"${item.active ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`)
    .join('\n        ');

  return `    <div class="top-bar">
      <a class="brand-mark" href="/"><img class="brand-logo" src="${logoUrl}" width="26" height="26" alt="" crossorigin="anonymous" /><span>${escapeHtml(cfg.entityName)}</span></a>
      <nav class="site-nav" aria-label="Primary Navigation">
        ${navItems}
      </nav>
    </div>`;
}

function renderStealthJsonLd(cfg) {
  const brand = cfg.brandName || cfg.entityName;
  const canonicalOrigin = String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, '');
  const packsOrigin = String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, '');
  const logoPath = String(cfg.brandLogoPath || '/brand/wishsmith_mark_512.png');
  const logoUrl = `${packsOrigin}${logoPath.startsWith('/') ? logoPath : '/' + logoPath}`;
  const socialPath = String(cfg.socialPreviewImagePath || '/social/og_showcase_1200x630.png');
  const socialUrl = `${packsOrigin}${socialPath.startsWith('/') ? socialPath : '/' + socialPath}`;

  const socialObj = cfg.socialLinks || {};
  const sameAs = [socialObj.githubUrl, socialObj.youtubeUrl, socialObj.xUrl, socialObj.steamUrl]
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter((u) => /^https:\/\//i.test(u));

  const orgNode = {
    '@type': 'Organization',
    '@id': `${canonicalOrigin}/#organization`,
    name: brand,
    legalName: cfg.entityName,
    url: `${canonicalOrigin}/`,
    logo: logoUrl,
    image: socialUrl,
    email: cfg.contacts?.support || 'support@wishsmith.ai',
  };
  if (sameAs.length > 0) {
    orgNode.sameAs = sameAs;
  }

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${canonicalOrigin}/#website`,
    url: `${canonicalOrigin}/`,
    name: `${brand} Console Foundry`,
    description: `${brand} Console Foundry — Clean-Room PS1/PS2-Grade 3D Cartridge Engine, 47-Cartridge Orthogonal Architecture, and Neuro-Safe Calm/AAC Play. 100% free forever with zero ads and zero child data collected.`,
    publisher: { '@id': `${canonicalOrigin}/#organization` },
    inLanguage: ['en', 'es'],
  };

  const upcomingGamesNode = {
    '@type': 'ItemList',
    '@id': `${canonicalOrigin}/#flagship-kernels`,
    name: `${brand} Upcoming PS1/PS2 Flagship 3D Kernels`,
    numberOfItems: UPCOMING_FLAGSHIP_KERNELS.length,
    itemListElement: UPCOMING_FLAGSHIP_KERNELS.map((k, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'VideoGame',
        name: k.title,
        url: `${canonicalOrigin}/#${k.id}`,
        image: socialUrl,
        description: k.summary,
        genre: k.genre,
        playMode: ['SinglePlayer', 'CoOp'],
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web Browser (WebGL2 / WASM)',
        isAccessibleForFree: true,
        typicalAgeRange: '6-99',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@id': `${canonicalOrigin}/#organization` },
      },
    })),
  };

  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [orgNode, websiteNode, upcomingGamesNode],
  }).replaceAll('</', '<\\/');

  return `  <script type="application/ld+json">${json}</script>`;
}

export function renderHomeHtml(cfg, helpers) {
  const { renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml, launchMarker } = helpers;
  const e = escapeHtml(cfg.entityName);
  const homeTitle = `${cfg.entityName} Console Foundry — Clean-Room PS1/PS2-Grade 3D Cartridge Engine`;
  const homeDesc = `${cfg.entityName} Console Foundry — Clean-room PS1/PS2-grade 3D genre kernels, 47-cartridge orthogonal architecture, and neuro-safe calm sensory & bilingual AAC play. 100% free forever, zero ads, zero child data collected.`;
  const iconTags = typeof renderBrandIcons === 'function' ? renderBrandIcons(cfg) : '';
  const socialTags =
    typeof renderSocialMetaTags === 'function'
      ? renderSocialMetaTags(cfg, {
          title: homeTitle,
          description: homeDesc,
          urlPath: '/',
          imageAlt: `${cfg.entityName} Console Foundry — Clean-Room PS1/PS2-Grade 3D Cartridge Engine`,
        })
      : '';
  const jsonLdTag = renderStealthJsonLd(cfg);

  const kernelCards = UPCOMING_FLAGSHIP_KERNELS.map(
    (k) => `        <article class="card" id="${escapeHtml(k.id)}">
          <div class="badge-row">
            <span class="badge gold">${escapeHtml(k.code)} Flagship Kernel</span>
            <span class="badge mint">${escapeHtml(k.status)}</span>
          </div>
          <h3>${escapeHtml(k.title)}</h3>
          <p class="section-note">${escapeHtml(k.genre)}</p>
          <p>${escapeHtml(k.summary)}</p>
          <div class="trust-pills">
${k.specs.map((s) => `            <span class="badge">${escapeHtml(s)}</span>`).join('\n')}
          </div>
        </article>`
  ).join('\n');

  return `<!DOCTYPE html>
${launchMarker}
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${escapeHtml(homeDesc)}" />
  <link rel="canonical" href="${escapeHtml(cfg.canonicalOrigin)}/" />
  <title>${escapeHtml(homeTitle)}</title>
${iconTags}
${socialTags}
${jsonLdTag}
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderStealthNav(cfg, escapeHtml)}
    <div class="badge-row">
      <span class="badge gold">${e} Console Foundry · Private Playtest Preview</span>
      <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      <span class="badge">126-Rule Clean-Room SPDX Firewall</span>
      <span class="badge">Zero Ads · Zero Child Data</span>
    </div>
    <h1>Wishsmith Console Foundry — Clean-Room PS1/PS2-Grade 3D Cartridge Engine</h1>
    <p class="subtitle">
      We are engineering genuine PlayStation 1 &amp; PlayStation 2-era 3-to-5-hour 3D browser campaigns powered by deterministic WebGL2 + Rapier3D genre kernels, 47 orthogonal <code>r=8</code> open-commons cartridges, 3-slot <code>IndexedDB</code> Memory Cards, and neuro-safe calm sensory &amp; bilingual AAC design. Public playtest opens only when every flagship hits locked 60 FPS console craft — 100% free forever with 0% creator royalty.
    </p>
    <div class="cta-row">
      <a class="btn-link btn-primary" href="#flagship-kernels">Inspect 3 Flagship 3D Kernels</a>
      <a class="btn-link" href="/curriculum/">K-8 Secular Curriculum</a>
      <a class="btn-link" href="/disclosures/">Read TR-01..TR-09 Disclosures</a>
    </div>
  </header>

  <main>
    <section class="wing" id="flagship-kernels">
      <div class="wing-header">
        <h2>Three Upcoming PS1 / PS2 Flagship 3D Kernels</h2>
        <span class="wing-tag">60 FPS WebGL2 + Rapier3D · Gamepad Ready · 3-Slot .wsh Memory Cards</span>
      </div>
      <p class="section-note">
        Every flagship runs on a hardened deterministic 3D genre kernel paired with sub-5ms headless playthrough provers (3D jump-arc reachability, Petri-net crafting fixpoint, and 60 Hz pure-pursuit flight autopilot) so generated 20-to-25-stage campaigns ship free of soft-locks.
      </p>
      <div class="grid-3">
${kernelCards}
      </div>
    </section>

    <section class="wing" id="cartridge-architecture">
      <div class="wing-header">
        <h2>47-Cartridge Clean-Room Architecture (<code>CampaignCartridgeABI v1</code>)</h2>
        <span class="wing-tag">807 MiB Disk · 618 MiB Active Bus · Uniform r=8 · 126-Rule SPDX Gate #19</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Layer 1 — Hardened 60 FPS 3D Kernels</h3>
          <p>
            Clean-room <code>MIT OR Apache-2.0</code> WebGL2, Three.js, and Rapier3D runtimes own chunk meshing, swept-capsule physics, Catmull-Rom spline cameras, 120 Hz drag-polar flight, PS1/PS2 Bayer-dithered shaders, and 3-slot <code>IndexedDB</code> / <code>.wsh</code> Memory Card persistence.
          </p>
        </div>
        <div class="card">
          <h3>Layer 2 — 47 Orthogonal <code>r=8</code> Cartridges</h3>
          <p>
            16 Horizontal engine specialists (<code>H00..H15</code>), 20 Vertical genre-chassis cartridges (<code>G01..G20</code>), and 11 Multimodal compile-time polish adapters (<code>M16..M26</code>) compile validated multi-hour campaign graphs into <code>CampaignCartridgeABI v1</code> with zero proprietary frontier-LLM distillation.
          </p>
        </div>
        <div class="card">
          <h3>Layer 3 — Sub-5ms Playthrough Provers &amp; WSH1</h3>
          <p>
            Automated kinematic reachability, Petri-net zero-softlock, Datalog signal-wiring, and flight autopilot bots verify every campaign stage before post-quantum <code>WSH1</code> (<code>Ed25519 + ML-DSA-65</code>) signing and zero-egress R2 distribution.
          </p>
        </div>
      </div>
    </section>

    <section class="wing" id="calm-aac-mission">
      <div class="wing-header">
        <h2>Neuro-Safe Calm Sensory &amp; Bilingual Core-Word AAC Mission (<code>G20</code>)</h2>
        <span class="wing-tag">-18 LUFS / -1 dBFS Brickwall · EN / ES (tú) · General-Wellness Inclusive Play</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Calm Sensory ("Healthy ASMR") Acoustic Sanctuary</h3>
          <p>
            A global 1-click Calm Sensory mode clamps all WebAudio synthesis to <code>-18 LUFS</code> / <code>-1 dBFS</code> true-peak with warm pink-noise <code>AudioWorklet</code> beds and pentatonic modal chimes — zero countdown stress, zero harsh failure buzzers, zero manipulative dark patterns, and zero ads.
          </p>
        </div>
        <div class="card">
          <h3>Bilingual Core-Word AAC &amp; Zero-PII Child Privacy</h3>
          <p>
            Built strictly as non-medical inclusive educational play (FDA 21st Century Cures Act § 3060(a)) with clean-room <code>MIT</code> core-word tiles, offline bilingual <code>EN / ES (tú)</code> voice synthesis, and browser-enforced hardware sensor locks (<code>microphone=()</code>, <code>camera=()</code>, <code>geolocation=()</code>) under Amended COPPA (<code>90 FR 16918</code>).
          </p>
        </div>
      </div>
    </section>

    <section class="wing" id="commons-governance">
      <div class="wing-header">
        <h2>Open-Commons Economics, K-8 Secular Curriculum &amp; Statutory Governance</h2>
        <span class="wing-tag">0% Off-Platform Royalty · California AB 2013 · WSH1 Post-Quantum Provenance</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Florida K-8 Secular STEM &amp; Reading</h3>
          <p>
            100% secular math, science, coding, and bilingual <code>EN/ES (tú)</code> learning labs aligned to Florida B.E.S.T. &amp; NGSSS standards for Step Up For Students review. <a href="/curriculum/">Inspect Curriculum &rarr;</a>
          </p>
        </div>
        <div class="card">
          <h3>0% Creator Royalty Forever</h3>
          <p>
            Core runtime &amp; verifiers ship <code>MIT OR Apache-2.0</code>. Creator exports ship <code>MIT / CC0-1.0</code> with <strong>0% off-platform royalty forever</strong>, backed by <code>TR-01..TR-09</code> global defensive prior art. <a href="/disclosures/">Read Disclosures &rarr;</a>
          </p>
        </div>
        <div class="card">
          <h3>Audited Compliance &amp; Official Contacts</h3>
          <p>
            Published <a href="/compliance/">California AB 2013</a> (<code>3,868</code> clean-room shards, <code>0</code> PII), EU AI Act Art. 50 / C2PA 2.5, Amended COPPA, and 17 U.S.C. § 512 DMCA notices.<br />
            Support: <a href="mailto:${escapeHtml(cfg.contacts.support)}">${escapeHtml(cfg.contacts.support)}</a> · Legal: <a href="mailto:${escapeHtml(cfg.contacts.legal)}">${escapeHtml(cfg.contacts.legal)}</a>
          </p>
        </div>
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
