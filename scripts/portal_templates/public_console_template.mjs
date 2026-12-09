// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Staged Public Console Storefront Template for wishsmith.ai:
//   - Locked behind `launchMode: "stealth_foundry"` until Founder gamepad sign-off.
//   - Features ONLY the 3 PS1/PS2 Flagship 3D Games (G01, G07, G19) + G20 Calm/AAC Sanctuary
//     playable in 1 click via /play/?game=<slug>.
//   - < 30 KB HTML, zero inline executable scripts, full Brand JSON-LD, 1200x630 R2 og:image,
//     COEP-safe, Copyright (c) 2026 Wishsmith AI, strictly respecting cfg.floridaSunbizActive.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PUBLIC_FLAGSHIP_CARTRIDGES = Object.freeze([
  {
    code: 'G01',
    slug: 'voxel_frontier_ps2',
    anchorId: 'voxel-frontier-ps2',
    title: 'Voxel Frontier PS2',
    subtitle: '3D Voxel Survival Campaign',
    genre: 'G01 · 3D Voxel Survival · 3–5 Hour Campaign',
    playHref: '/play/?game=voxel_frontier_ps2',
    summary:
      '64-bit binary greedy WebWorker chunk meshing at 60 FPS, per-vertex ambient occlusion, dual-BFS sunlight and torchlight, 5 underground cave biomes, 4-tier Petri-net crafting (Wood to Starforged), 5 telegraphed shrine bosses, and 3-slot .wsh Memory Cards.',
    specs: ['60 FPS Greedy WebWorker', '4-Tier Petri Crafting', '5 Bosses · 3-Slot Save'],
  },
  {
    code: 'G07',
    slug: 'bramble_warp_hub_ps1',
    anchorId: 'bramble-warp-hub-ps1',
    title: 'Bramble Warp Hub PS1',
    subtitle: '25-Level 3D Corridor Platformer & Warp Hub',
    genre: 'G07 · 3D Corridor Platformer · 25 Stages',
    playHref: '/play/?game=bramble_warp_hub_ps1',
    summary:
      'True PlayStation 1/2 platforming feel with 110 ms coyote-time forgiveness, 120 ms jump buffering, 2.4x fast-fall gravity, crisp foot drop-shadows, 3-mode Catmull-Rom spline cameras, Bayer-dithered retro shaders, smashable crates, and a 3D Warp Hub.',
    specs: ['110ms Coyote · 120ms Buffer', 'Catmull-Rom Camera Rails', '25 Stages · 5 Bosses'],
  },
  {
    code: 'G19',
    slug: 'skybridge_ace_wing_ps2',
    anchorId: 'skybridge-ace-wing-ps2',
    title: 'Skybridge Ace Wing PS2',
    subtitle: '20-Sortie 4-Force 3D Aero Flight Campaign',
    genre: 'G19 · 120 Hz 4-Force Flight · 20 Sorties',
    playHref: '/play/?game=skybridge_ace_wing_ps2',
    summary:
      '120 Hz 4-force drag-polar aerodynamics (Lift, Drag, Thrust, Gravity) with smooth cubic post-stall recovery, bank-coupled coordinated yaw turns, Wieselsberger ground effect, raycast landing gear, diegetic pitch-ladder HUD, and 4 unlockable aircraft.',
    specs: ['120 Hz Drag-Polar Aero', 'Ground Effect & Gear', '4 Aircraft · 20 Sorties'],
  },
  {
    code: 'G20',
    slug: 'calm_aac_discovery_island',
    anchorId: 'calm-aac-discovery-island',
    title: 'Calm & Bilingual AAC Sanctuary',
    subtitle: '1-Click Calm/Standard/Arcade + 1,200 MIT EN/ES (tú) AAC',
    genre: 'G20 · -18 LUFS Calm Sensory · Bilingual AAC',
    playHref: '/play/?game=calm_aac_discovery_island',
    summary:
      'Global 1-click Calm, Standard, or Arcade play with -18 LUFS / -1 dBFS brickwall audio, warm pink-noise AudioWorklet beds, pentatonic modal chimes, and 1,200 clean-room MIT bilingual English / Latin American Spanish (tú) core-word AAC tiles.',
    specs: ['1-Click Calm / Std / Arcade', '1,200 MIT EN/ES (tú) AAC', '-18 LUFS · Zero Pressure'],
  },
]);

function defaultEscapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveEntityName(cfg) {
  const baseLegal = String(cfg.legalName || cfg.brandName || 'Wishsmith AI').trim();
  const suffix = cfg.floridaSunbizActive === true && cfg.entitySuffix ? ` ${String(cfg.entitySuffix).trim()}` : '';
  const computed = `${baseLegal}${suffix}`.trim();
  const effective = cfg.floridaSunbizActive === true && cfg.entityName ? String(cfg.entityName).trim() : computed;
  if (cfg.floridaSunbizActive !== true && /\bLLC\b/i.test(effective)) {
    throw new Error('Pre-LLC entity guard triggered: floridaSunbizActive is false but entityName includes LLC.');
  }
  return effective;
}

function renderPublicNav(cfg, entityName, escapeHtml) {
  const packsOrigin = escapeHtml(String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, ''));
  const logoPath = String(cfg.brandLogoPath || '/brand/wishsmith_mark_512.png');
  const logoUrl = `${packsOrigin}${escapeHtml(logoPath.startsWith('/') ? logoPath : '/' + logoPath)}`;
  const links = [
    { href: '/', label: 'Console', active: true },
    { href: '/play/?game=voxel_frontier_ps2', label: 'Play Now', active: false },
    { href: '/curriculum/', label: 'K-8 Curriculum', active: false },
    { href: '/compliance/', label: 'Compliance', active: false },
    { href: '/disclosures/', label: 'Prior Art (TR-01..09)', active: false },
  ];
  const navItems = links
    .map((item) => `<a href="${item.href}"${item.active ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`)
    .join('\n        ');

  return `    <div class="top-bar">
      <a class="brand-mark" href="/"><img class="brand-logo" src="${logoUrl}" width="26" height="26" alt="" crossorigin="anonymous" /><span>${escapeHtml(entityName)}</span></a>
      <nav class="site-nav" aria-label="Primary Navigation">
        ${navItems}
      </nav>
    </div>`;
}

function renderFallbackSocialMeta(cfg, entityName, opts, escapeHtml) {
  const brand = cfg.brandName || entityName;
  const canonicalOrigin = String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, '');
  const packsOrigin = String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, '');
  const socialPath = String(cfg.socialPreviewImagePath || '/social/og_showcase_1200x630.png');
  const ogImage = `${packsOrigin}${socialPath.startsWith('/') ? socialPath : '/' + socialPath}`;
  const ogUrl = `${canonicalOrigin}/`;
  return [
    `  <meta property="og:type" content="website" />`,
    `  <meta property="og:site_name" content="${escapeHtml(brand)}" />`,
    `  <meta property="og:title" content="${escapeHtml(opts.title)}" />`,
    `  <meta property="og:description" content="${escapeHtml(opts.description)}" />`,
    `  <meta property="og:url" content="${escapeHtml(ogUrl)}" />`,
    `  <meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `  <meta property="og:image:width" content="1200" />`,
    `  <meta property="og:image:height" content="630" />`,
    `  <meta property="og:image:alt" content="${escapeHtml(opts.imageAlt)}" />`,
    `  <meta name="twitter:card" content="summary_large_image" />`,
    `  <meta name="twitter:title" content="${escapeHtml(opts.title)}" />`,
    `  <meta name="twitter:description" content="${escapeHtml(opts.description)}" />`,
    `  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
  ].join('\n');
}

function renderFallbackFooter(cfg, entityName, escapeHtml) {
  const e = escapeHtml(entityName);
  const c = cfg.contacts || {
    support: 'support@wishsmith.ai',
    legal: 'legal@wishsmith.ai',
    dmca: 'dmca@wishsmith.ai',
  };
  return `  <footer>
    <div>
      Copyright &copy; 2026 ${e}. Portal runtime &amp; scripts licensed <code>MIT OR Apache-2.0</code>; creator export templates <code>MIT / CC0-1.0</code>; <code>TR-01..TR-09</code> defensive disclosures <code>CC-BY-4.0</code>. Zero third-party cookies, zero trackers, zero external CDNs.
    </div>
    <div class="contact-strip">
      <span>Support: <a href="mailto:${escapeHtml(c.support)}">${escapeHtml(c.support)}</a></span>
      <span>Legal: <a href="mailto:${escapeHtml(c.legal)}">${escapeHtml(c.legal)}</a></span>
      <span>DMCA Agent: <a href="mailto:${escapeHtml(c.dmca)}">${escapeHtml(c.dmca)}</a></span>
      <span>Security: <a href="/.well-known/security.txt">/.well-known/security.txt</a></span>
      <span>Provenance: <a href="/disclosures/PROVENANCE.json">WSH1 PQC JSON</a></span>
    </div>
  </footer>`;
}

function renderPublicBrandJsonLd(cfg, entityName) {
  const brand = cfg.brandName || entityName;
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
    legalName: entityName,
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
    name: `${brand} Public 3D Console`,
    description: `${brand} Public 3D Console — Play 3 PS1/PS2-grade 3D flagship campaigns (G01 Voxel Survival, G07 Corridor Platformer, G19 4-Force Flight) and the G20 Calm/AAC Sanctuary in 1 click. 100% free forever, zero ads, zero child data.`,
    publisher: { '@id': `${canonicalOrigin}/#organization` },
    inLanguage: ['en', 'es'],
  };

  const consoleAppNode = {
    '@type': 'SoftwareApplication',
    '@id': `${canonicalOrigin}/play/#console`,
    name: `${brand} 3D WebGL2 & Rapier3D Console`,
    url: `${canonicalOrigin}/play/`,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web Browser (WebGL2 / WASM)',
    isAccessibleForFree: true,
    typicalAgeRange: '6-99',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@id': `${canonicalOrigin}/#organization` },
  };

  const flagshipListNode = {
    '@type': 'ItemList',
    '@id': `${canonicalOrigin}/#flagship-console-deck`,
    name: `${brand} Flagship 3D Games & Calm AAC Sanctuary`,
    numberOfItems: PUBLIC_FLAGSHIP_CARTRIDGES.length,
    itemListElement: PUBLIC_FLAGSHIP_CARTRIDGES.map((game, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'VideoGame',
        name: `${game.title} — ${game.subtitle}`,
        url: `${canonicalOrigin}${game.playHref}`,
        image: socialUrl,
        description: game.summary,
        genre: game.genre,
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
    '@graph': [orgNode, websiteNode, consoleAppNode, flagshipListNode],
  }).replaceAll('</', '<\\/');

  return `  <script type="application/ld+json">${json}</script>`;
}

export function renderPublicConsoleHtml(cfg, helpers = {}) {
  const escapeHtml = typeof helpers.escapeHtml === 'function' ? helpers.escapeHtml : defaultEscapeHtml;
  const launchMarker = helpers.launchMarker || '<!-- WISHSMITH_AUTOGENERATED_LAUNCH_PORTAL -->';
  const entityName = resolveEntityName(cfg);
  const safeCfg = { ...cfg, entityName };
  const e = escapeHtml(entityName);

  const pageTitle = `${entityName} — Play PS1/PS2 Flagship 3D Campaigns & Calm AAC Sanctuary`;
  const pageDesc = `${entityName} Public 3D Console — Play 3 PS1/PS2-grade 3D flagship games (G01 Voxel Survival, G07 25-Stage Platformer, G19 20-Sortie Aero Flight) plus the G20 Calm/Standard/Arcade & Bilingual EN/ES (tú) AAC Sanctuary in 1 click. 100% free forever, zero ads, zero child data.`;

  const iconTags = typeof helpers.renderBrandIcons === 'function' ? helpers.renderBrandIcons(safeCfg) : '';
  const socialOpts = {
    title: pageTitle,
    description: pageDesc,
    urlPath: '/',
    imageAlt: `${entityName} — PS1/PS2 Flagship 3D Console & Calm Bilingual AAC Sanctuary`,
  };
  const socialTags =
    typeof helpers.renderSocialMetaTags === 'function'
      ? helpers.renderSocialMetaTags(safeCfg, socialOpts)
      : renderFallbackSocialMeta(safeCfg, entityName, socialOpts, escapeHtml);
  const jsonLdTag = renderPublicBrandJsonLd(safeCfg, entityName);
  const footerHtml =
    typeof helpers.renderFooter === 'function'
      ? helpers.renderFooter(safeCfg)
      : renderFallbackFooter(safeCfg, entityName, escapeHtml);

  const cartridgeCards = PUBLIC_FLAGSHIP_CARTRIDGES.map(
    (g) => `        <a class="game-card" id="${escapeHtml(g.anchorId)}" href="${escapeHtml(g.playHref)}">
          <div class="game-card-body">
            <span class="game-card-cat">${escapeHtml(g.genre)}</span>
            <h3 class="game-card-title">${escapeHtml(g.title)}</h3>
            <p class="game-card-desc">${escapeHtml(g.summary)}</p>
            <div class="trust-pills">
${g.specs.map((s) => `              <span class="badge">${escapeHtml(s)}</span>`).join('\n')}
            </div>
            <span class="game-card-cta">Play ${escapeHtml(g.code)} in 1 Click &rarr;</span>
          </div>
        </a>`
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
  <meta name="description" content="${escapeHtml(pageDesc)}" />
  <link rel="canonical" href="${escapeHtml(safeCfg.canonicalOrigin || 'https://wishsmith.ai')}/" />
  <title>${escapeHtml(pageTitle)}</title>
${iconTags}
${socialTags}
${jsonLdTag}
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderPublicNav(safeCfg, entityName, escapeHtml)}
    <div class="badge-row">
      <span class="badge gold">${e} · Public 3D Console</span>
      <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      <span class="badge">60 FPS WebGL2 + Rapier3D · Gamepad Ready</span>
      <span class="badge">100% Free Forever · Zero Ads · Zero Child Data</span>
    </div>
    <h1>Play 3 PS1/PS2-Grade 3D Campaigns &amp; Calm Bilingual AAC in 1 Click</h1>
    <p class="subtitle">
      Boot directly into deterministic 60 FPS WebGL2 + Rapier3D campaigns with 3-slot <code>.wsh</code> Memory Cards, full Xbox / DualShock / Switch Pro gamepad support, 1-click <code>Calm (-18 LUFS) / Standard / Arcade</code> audio modes, and 1,200 clean-room MIT bilingual <code>EN/ES (tú)</code> core-word AAC tiles — zero logins, zero ads, and 0% creator royalty forever.
    </p>
    <div class="cta-row">
      <a class="btn-link btn-primary" href="/play/?game=voxel_frontier_ps2">Play G01 Voxel Frontier PS2 &rarr;</a>
      <a class="btn-link" href="/play/?game=bramble_warp_hub_ps1">Play G07 Bramble Warp Hub PS1</a>
      <a class="btn-link" href="/play/?game=skybridge_ace_wing_ps2">Play G19 Skybridge Ace Wing PS2</a>
      <a class="btn-link" href="/play/?game=calm_aac_discovery_island">Open G20 Calm &amp; AAC Sanctuary</a>
    </div>
  </header>

  <main>
    <section class="wing" id="flagship-console-deck">
      <div class="wing-header">
        <h2>Flagship 3D Console Deck — 1-Click Play</h2>
        <span class="wing-tag">G01 Voxel · G07 25-Stage Platformer · G19 20-Sortie Flight · G20 Calm AAC</span>
      </div>
      <p class="section-note">
        Select any cartridge below to launch immediately in the Cross-Origin Isolated 3D console. Progress saves locally to your 3-slot browser Memory Card with portable <code>.wsh</code> export and zero cloud account required.
      </p>
      <div class="arcade-grid">
${cartridgeCards}
      </div>
    </section>

    <section class="wing" id="neuro-safe-and-open-commons">
      <div class="wing-header">
        <h2>Neuro-Safe Calm Sensory, Bilingual AAC &amp; Open-Commons Charter</h2>
        <span class="wing-tag">126-Rule SPDX Clean-Room · WSH1 PQC Signed · Amended COPPA</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>1-Click Calm / Standard / Arcade</h3>
          <p>
            Calm Sensory mode clamps all synthesis to <code>-18 LUFS</code> / <code>-1 dBFS</code> with warm pink-noise beds and pentatonic chimes — zero countdown stress, zero harsh buzzers, and non-medical general-wellness inclusive play.
          </p>
        </div>
        <div class="card">
          <h3>Zero-PII Child Privacy Lock</h3>
          <p>
            Hardware permissions are strictly locked (<code>microphone=()</code>, <code>camera=()</code>, <code>geolocation=()</code>) under Amended COPPA (<code>90 FR 16918</code>), with zero third-party cookies, zero trackers, and zero external CDNs. <a href="/compliance/">Compliance &rarr;</a>
          </p>
        </div>
        <div class="card">
          <h3>0% Creator Royalty &amp; K-8 STEM</h3>
          <p>
            Core runtime ships <code>MIT OR Apache-2.0</code>; creator exports ship <code>MIT / CC0-1.0</code> with 0% royalty forever, alongside secular Florida B.E.S.T. K-8 STEM labs and <code>TR-01..TR-09</code> prior art. <a href="/curriculum/">Curriculum &rarr;</a> · <a href="/disclosures/">Prior Art &rarr;</a>
          </p>
        </div>
      </div>
    </section>
  </main>

${footerHtml}
  <script src="/assets/shared/edge_guard.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}

function runSelfTest() {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const cfgPath = resolve(__dirname, '..', '..', 'public_portal', 'site_config.json');
  const rawCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const html = renderPublicConsoleHtml(rawCfg, {});
  const byteLen = Buffer.byteLength(html, 'utf8');

  assert.ok(byteLen < 30720, `Expected < 30 KB HTML, got ${byteLen} bytes`);
  const gatedRouteToken = ['foundry', 'lab'].join('-');
  assert.equal(html.toLowerCase().includes(gatedRouteToken), false, 'Public template must contain ZERO gated-route strings');
  for (const legacySlug of [
    'lantern_fox_reading_town',
    'skybridge_ik_mech_3d',
    'canyon_drift_kart',
    'castle_fortress_voxel',
    'clockwork_domino_foundry',
    'starlight_coop_joust',
    'math_quarry_fractions',
    'biology_food_web_lab',
    'canvas2d',
  ]) {
    assert.equal(html.toLowerCase().includes(legacySlug), false, `Legacy slug forbidden: ${legacySlug}`);
  }
  for (const canonical of [
    '/play/?game=voxel_frontier_ps2',
    '/play/?game=bramble_warp_hub_ps1',
    '/play/?game=skybridge_ace_wing_ps2',
    '/play/?game=calm_aac_discovery_island',
  ]) {
    assert.ok(html.includes(canonical), `Missing 1-click flagship link: ${canonical}`);
  }
  // Zero inline executable scripts (allow only application/ld+json or scripts with src=)
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const [, attrs, body] of scriptTags) {
    const isJsonLd = /type\s*=\s*["']application\/ld\+json["']/i.test(attrs);
    const hasSrc = /\bsrc\s*=\s*["'][^"']+["']/i.test(attrs);
    assert.ok(isJsonLd || (hasSrc && body.trim() === ''), `Disallowed inline script detected: <script ${attrs}>`);
    if (isJsonLd) {
      const parsed = JSON.parse(body.replaceAll('<\\/', '</'));
      assert.equal(parsed['@context'], 'https://schema.org');
      assert.ok(Array.isArray(parsed['@graph']) && parsed['@graph'].length === 4);
    }
  }
  assert.ok(html.includes('https://packs.wishsmith.ai/social/og_showcase_1200x630.png'));
  assert.ok(html.includes('content="1200"') && html.includes('content="630"'));
  assert.ok(html.includes('Copyright &copy; 2026 Wishsmith AI'));
  assert.equal(/\bLLC\b/i.test(html), false, 'Must NOT claim LLC when floridaSunbizActive is false');

  // Verify LLC guard throws if entityName includes LLC while floridaSunbizActive is false
  assert.throws(
    () => renderPublicConsoleHtml({ ...rawCfg, floridaSunbizActive: false, legalName: 'Wishsmith AI LLC' }, {}),
    /Pre-LLC entity guard/
  );

  console.log(
    'PUBLIC_CONSOLE_TEMPLATE_SELFTEST_OK ' +
      JSON.stringify({
        bytes: byteLen,
        under_30kb: byteLen < 30720,
        flagship_links_4_of_4: true,
        zero_legacy_toys: true,
        zero_inline_exec_scripts: true,
        brand_jsonld_nodes: 4,
        og_image_1200x630: true,
        pre_llc_guard_enforced: true,
      })
  );
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli && process.argv.includes('--self-test')) {
  runSelfTest();
}
