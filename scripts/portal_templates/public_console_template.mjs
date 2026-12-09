// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Staged Public 4-Era Console Storefront Template for wishsmith.ai:
//   - Locked behind `launchMode: "stealth_foundry"` until Founder gamepad sign-off.
//   - Showcases 4 Historical Era Shelves (Era I 1994, Era II 2002, Era III 2015, Era IV 2026)
//     across 20 3D worlds: 8 Free-Forever full games + 12 Stage-1-Free All-Access Pass campaigns.
//   - Zero console trademarks, < 30 KB HTML, zero inline executable scripts, full Brand JSON-LD,
//     1200x630 R2 og:image, COEP-safe, strictly respecting cfg.floridaSunbizActive.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PUBLIC_FLAGSHIP_CARTRIDGES = Object.freeze([
  {
    code: 'G01',
    slug: 'voxel_frontier_ps2',
    anchorId: 'g01-voxel-frontier',
    title: 'Voxel Frontier',
    subtitle: '2002 6th-Gen 3D Voxel Survival Campaign',
    genre: 'G01 · 3D Voxel Survival · Era II (2002)',
    accessBadge: 'FREE FOREVER • FULL GAME',
    isFreeForever: true,
    playHref: '/play/?game=voxel_frontier_ps2',
    landingHref: '/games/g01/',
    summary:
      '60 FPS binary-greedy voxel worlds across 5 biomes, 4-tier crafting from Wood to Starforged, 5 telegraphed shrine bosses, and 3-slot portable Memory Cards.',
    specs: ['FREE FOREVER • FULL GAME', '2002 6th-Gen Shader', '3-Slot Portable Save'],
  },
  {
    code: 'G07',
    slug: 'bramble_warp_hub_ps1',
    anchorId: 'g07-bramble-warp-hub',
    title: 'Bramble Warp Hub',
    subtitle: '25-Stage 1994 32-Bit Corridor Platformer',
    genre: 'G07 · 3D Corridor Platformer · Era I (1994)',
    accessBadge: 'FREE FOREVER • FULL GAME',
    isFreeForever: true,
    playHref: '/play/?game=bramble_warp_hub_ps1',
    landingHref: '/games/g07/',
    summary:
      'Crisp 1994 32-bit polygon platforming with 110 ms coyote forgiveness, 120 ms jump buffering, Bayer-dithered shaders, smashable crates, and a 25-stage Warp Hub.',
    specs: ['FREE FOREVER • FULL GAME', '1994 32-Bit Polygon', '25 Stages · 5 Bosses'],
  },
  {
    code: 'G19',
    slug: 'skybridge_ace_wing_ps2',
    anchorId: 'g19-skybridge-ace-wing',
    title: 'Skybridge Ace Wing',
    subtitle: '20-Sortie 120 Hz 4-Force 3D Flight Campaign',
    genre: 'G19 · 120 Hz 4-Force Flight · Era II (2002)',
    accessBadge: 'STAGE 1 FREE • FULL CAMPAIGN IN PASS',
    isFreeForever: false,
    playHref: '/play/?game=skybridge_ace_wing_ps2',
    landingHref: '/games/g19/',
    summary:
      '120 Hz 4-force aerodynamics with smooth stall recovery, ground effect, landing gear suspension, cockpit pitch ladder, and 4 aircraft. Sortie 1 free forever.',
    specs: ['STAGE 1 FREE • PASS', '2002 6th-Gen Shader', '4 Aircraft · 20 Sorties'],
  },
  {
    code: 'G20',
    slug: 'calm_aac_discovery_island',
    anchorId: 'g20-calm-aac-island',
    title: 'Calm & Bilingual AAC Sanctuary',
    subtitle: '-23 LUFS Calm Sensory + 1,200 MIT EN/ES (tú) AAC',
    genre: 'G20 · Calm Sensory & AAC · Era IV (2026)',
    accessBadge: 'FREE FOREVER • FULL GAME',
    isFreeForever: true,
    playHref: '/play/?game=calm_aac_discovery_island',
    landingHref: '/games/g20/',
    summary:
      '1-click Calm, Standard, or Arcade play with -23 LUFS / -1 dBFS brickwall audio, warm pink-noise beds, pentatonic chimes, and 1,200 bilingual EN/ES (tú) AAC tiles.',
    specs: ['FREE FOREVER • FULL GAME', '2026 Splat & Sensory', '-23 LUFS · Zero Pressure'],
  },
]);

export const PUBLIC_FOUR_ERA_SHELVES = Object.freeze([
  {
    id: 'era-1-1994',
    title: 'Era I — 1994 32-Bit Polygon',
    games: [
      { id: 'G07', title: 'Bramble Warp Hub', href: '/games/g07/', free: true },
      { id: 'G08', title: 'Ember Crypt', href: '/games/g08/', free: true },
      { id: 'G12', title: 'Sunset Circuit', href: '/games/g12/', free: true },
      { id: 'G16', title: 'Spotlight Stage', href: '/games/g16/', free: false },
      { id: 'G18', title: 'Clocktower Manor', href: '/games/g18/', free: false },
    ],
  },
  {
    id: 'era-2-2002',
    title: 'Era II — 2002 6th-Gen Shader',
    games: [
      { id: 'G01', title: 'Voxel Frontier', href: '/games/g01/', free: true },
      { id: 'G03', title: 'Prism Arena', href: '/games/g03/', free: false },
      { id: 'G11', title: 'Bastion Ridge', href: '/games/g11/', free: false },
      { id: 'G13', title: 'Turbo Mech Bowl', href: '/games/g13/', free: false },
      { id: 'G19', title: 'Skybridge Ace Wing', href: '/games/g19/', free: false },
    ],
  },
  {
    id: 'era-3-2015',
    title: 'Era III — 2015 HD Indie PBR',
    games: [
      { id: 'G02', title: 'Sunmeadow Village', href: '/games/g02/', free: true },
      { id: 'G05', title: 'Starling Sanctuary', href: '/games/g05/', free: false },
      { id: 'G06', title: 'Hearthside Kitchen', href: '/games/g06/', free: false },
      { id: 'G10', title: 'Gearworks Foundry', href: '/games/g10/', free: false },
      { id: 'G14', title: 'Solaris Haven', href: '/games/g14/', free: true },
      { id: 'G15', title: 'Runic Gambit', href: '/games/g15/', free: false },
    ],
  },
  {
    id: 'era-4-2026',
    title: 'Era IV — 2026 Next-Gen Splat & Sensory',
    games: [
      { id: 'G04', title: 'Tether Duo', href: '/games/g04/', free: true },
      { id: 'G09', title: 'Starfall Arena', href: '/games/g09/', free: false },
      { id: 'G17', title: 'Portal Vault', href: '/games/g17/', free: false },
      { id: 'G20', title: 'Calm AAC Island', href: '/games/g20/', free: true },
    ],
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
    { href: '/', label: '4-Era Console', active: true },
    { href: '/play/?game=voxel_frontier_ps2', label: 'Play Now', active: false },
    { href: '/parents/', label: 'Parents & Calm', active: false },
    { href: '/trust/', label: 'Trust', active: false },
    { href: '/training-data/', label: 'AB 2013', active: false },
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
      Copyright &copy; 2026 ${e}. Core runtime licensed <code>MIT OR Apache-2.0</code>; creator exports <code>MIT / CC0-1.0</code>. Zero ads, zero cookies, zero trackers.
    </div>
    <div class="contact-strip">
      <span><a href="/parents/">Parents</a></span>
      <span><a href="/trust/">Trust</a></span>
      <span><a href="/training-data/">AB 2013</a></span>
      <span><a href="/compliance/">Compliance</a></span>
      <span>Support: <a href="mailto:${escapeHtml(c.support)}">${escapeHtml(c.support)}</a></span>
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
  if (sameAs.length > 0) orgNode.sameAs = sameAs;

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${canonicalOrigin}/#website`,
    url: `${canonicalOrigin}/`,
    name: `${brand} 4-Era Family 3D Console`,
    description: `${brand} 4-Era Family 3D Console — Play 8 Free-Forever full 3D worlds and Stage 1 Free across 12 Pass campaigns spanning 1994 32-Bit Polygon to 2026 Next-Gen Splat & Sensory. Zero ads, zero child data.`,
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
    name: `${brand} Flagship 4-Era 3D Games`,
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

  const pageTitle = `${entityName} — 4-Era Family 3D Console & Calm Bilingual AAC`;
  const pageDesc = `${entityName} 4-Era Family 3D Console — Play 8 Free-Forever 3D worlds and Stage 1 Free across 12 Pass campaigns from 1994 32-Bit Polygon to 2026 Next-Gen Splat & Sensory, with -23 LUFS Calm audio and USB / Bluetooth Gamepad support.`;

  const iconTags = typeof helpers.renderBrandIcons === 'function' ? helpers.renderBrandIcons(safeCfg) : '';
  const socialOpts = {
    title: pageTitle,
    description: pageDesc,
    urlPath: '/',
    imageAlt: `${entityName} — 4-Era Family 3D Console & Calm Bilingual AAC Sanctuary`,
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
            <div class="trust-pills">${g.specs.map((s) => `<span class="badge">${escapeHtml(s)}</span>`).join('')}</div>
            <span class="game-card-cta">Play ${escapeHtml(g.code)} &rarr;</span>
          </div>
        </a>`
  ).join('\n');

  const eraShelvesHtml = PUBLIC_FOUR_ERA_SHELVES.map(
    (era) => `        <article class="card" id="${escapeHtml(era.id)}">
          <h3>${escapeHtml(era.title)}</h3>
          <div class="trust-pills">${era.games
            .map(
              (g) =>
                `<a class="badge ${g.free ? 'mint' : 'gold'}" href="${escapeHtml(g.href)}">${escapeHtml(g.id)} ${escapeHtml(g.title)} · ${g.free ? 'FREE FOREVER' : 'STAGE 1 FREE'}</a>`
            )
            .join('')}</div>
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
      <span class="badge gold">${e} · 4-Era Family 3D Console</span>
      <span class="badge mint">8 Games Free Forever · 12 Stage-1-Free Pass Worlds</span>
      <span class="badge">Calm -23 LUFS · USB / Bluetooth Gamepad</span>
      <span class="badge">Zero Ads · Zero Child Data</span>
    </div>
    <h1>Play 4 Eras of Classic &amp; Next-Gen 3D Worlds Together</h1>
    <p class="subtitle">
      Jump straight into 60 FPS 3D adventures spanning 1994 32-Bit Polygon to 2026 Next-Gen Splat &amp; Sensory — with 3-slot portable saves, USB / Bluetooth Gamepad support, 1-click <code>-23 LUFS</code> Calm Sensory mode, and bilingual <code>EN/ES (tú)</code> AAC. Zero logins, zero ads, zero trackers.
    </p>
    <div class="cta-row">
      <a class="btn-link btn-primary" href="/play/?game=voxel_frontier_ps2">Play G01 Voxel Frontier (Free Forever) &rarr;</a>
      <a class="btn-link" href="/play/?game=bramble_warp_hub_ps1">Play G07 Bramble Warp Hub</a>
      <a class="btn-link" href="/play/?game=skybridge_ace_wing_ps2">Play G19 Skybridge Ace Wing</a>
      <a class="btn-link" href="/play/?game=calm_aac_discovery_island">Open G20 Calm AAC Sanctuary</a>
      <button type="button" data-open-parent-drawer="true">Parent Pass Drawer</button>
    </div>
  </header>

  <main>
    <section class="wing" id="flagship-console-deck">
      <div class="wing-header">
        <h2>Flagship 3D Console Deck — 1-Click Play</h2>
        <span class="wing-tag">FREE FOREVER • FULL GAME &amp; STAGE 1 FREE • PASS</span>
      </div>
      <div class="arcade-grid">
${cartridgeCards}
      </div>
    </section>

    <section class="wing" id="four-era-shelves">
      <div class="wing-header">
        <h2>4 Historical Era Shelves (All 20 3D Worlds)</h2>
        <span class="wing-tag">Era I 1994 · Era II 2002 · Era III 2015 · Era IV 2026</span>
      </div>
      <div class="grid-2">
${eraShelvesHtml}
      </div>
    </section>

    <section class="wing" id="family-guarantees">
      <div class="wing-header">
        <h2>Calm Sensory, Homeschool Co-Op &amp; Clean-Room Trust</h2>
        <span class="wing-tag">Zero Ads · Zero Trackers · 194-Rule Clean-Room</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Parents &amp; Sensory Portal</h3>
          <p>Special-interest makers (Trains, Marble Runs, Dino Sorting, Waterwheels, Solar System), 15-minute homeschool lessons, and <code>-23 LUFS</code> audio guarantees. <a href="/parents/">Parents Portal &rarr;</a></p>
        </div>
        <div class="card">
          <h3>Zero-PII Trust &amp; Provenance</h3>
          <p>194-rule SPDX clean-room firewall, <code>WSH1</code> post-quantum signatures, C2PA 2.5, and hardware sensor locks under Amended COPPA. <a href="/trust/">Trust Center &rarr;</a></p>
        </div>
        <div class="card">
          <h3>AB 2013 Training Data</h3>
          <p>Full 12-heading statutory training-data transparency disclosure — zero frontier-LLM distillation and zero scraped art. <a href="/training-data/">AB 2013 Report &rarr;</a></p>
        </div>
      </div>
    </section>
  </main>

${footerHtml}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/shared/wishsmith_cold_boot_v1.js" defer></script>
  <script src="/assets/shared/wsh_provenance_inspector.js" defer></script>
  <script src="/assets/shared/parental_gate_and_pass.js" defer></script>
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
  for (const eraId of ['era-1-1994', 'era-2-2002', 'era-3-2015', 'era-4-2026']) {
    assert.ok(html.includes(eraId), `Missing 4-Era shelf: ${eraId}`);
  }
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
  assert.throws(
    () => renderPublicConsoleHtml({ ...rawCfg, floridaSunbizActive: false, legalName: 'Wishsmith AI LLC' }, {}),
    /Pre-LLC entity guard/
  );

  console.log(
    'PUBLIC_CONSOLE_TEMPLATE_SELFTEST_OK ' +
      JSON.stringify({
        bytes: byteLen,
        under_30kb: byteLen < 30720,
        four_era_shelves: 4,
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
