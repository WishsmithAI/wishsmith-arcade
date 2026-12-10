// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Website v3.0 School-DNS-Safe Landing Page (< 36 KB net budget, 0 inline scripts, COEP-safe,
// 0 /play/ or /foundry-lab/ leaks while stealth_foundry, 0 "AI/LLM/engine/kernels/chatbot" in visible copy).

const FLAGSHIP_PREVIEW_CARDS = [
  {
    id: 'voxel-frontier-6thgen',
    code: 'G01',
    era: 'Era III · 2015',
    tier: 'Free Forever',
    title: 'Voxel Realms: Five Shrines — 3D Voxel Survival Adventure',
    genre: '3D Voxel Survival · 1–4P Couch Co-Op',
    summary:
      'Explore 5 underground cave biomes, craft 4 tiers of tools with zero soft-locks, topple 5 shrine guardians, and save across 3 offline Memory Card slots with Kyle, Dustin, and Co-Star Builder-Wisp.',
    specs: ['60 FPS 3D Voxel World', '1–4P Drop-In Co-Op', '3-Slot Offline Memory Card'],
  },
  {
    id: 'bramble-warp-hub-32bit',
    code: 'G07',
    era: 'Era II · 2002',
    tier: 'Free Forever',
    title: 'Bramble Warp-Hub Odyssey — 3D Corridor & Hub Platformer',
    genre: '3D Platformer · 25 Stages · 1–4P Co-Op',
    summary:
      'Tight 115 ms ledge forgiveness, responsive jump buffering, apex hang-time, smashable crate chains, and a 3D Warp Room connecting 5 worlds and 5 playful bosses with Kyle, Clover, and Toffy.',
    specs: ['25 Handcrafted Stages', 'Gamepad + Touch Ready', 'Instant Seat 2–4 Co-Op'],
  },
  {
    id: 'skybridge-ace-wing-6thgen',
    code: 'G19',
    era: 'Era II · 2002',
    tier: 'Stage 1 Free · Pass',
    title: 'Skybridge Ace Wing — 3D Island Flight Adventure',
    genre: '3D Flight · 20 Sorties · 1–4P Co-Op',
    summary:
      'Soar across a 30 km sunlit island archipelago with auto-level assist, thermal ring boost tunnels, smooth runway landings, 4 unlockable planes, and Sadie piloting the Ring-Magnet Drone.',
    specs: ['20 Chained Flight Sorties', 'Auto-Level Kid Assist', '4 Unlockable Aircraft'],
  },
];

const SHELF_GAMES_20 = [
  ['G01', 'Voxel Realms: Five Shrines', 'Era III', 'Free Forever', '1-4P', '6+', 'Kyle & Dustin'],
  ['G02', 'Sunmeadow Clockwork Town & Farm', 'Era III', 'Free Forever', '1-4P', '4+', 'Dustin & Kip'],
  ['G03', "Star-Vector Prism Blaster '95", 'Era I', 'Stage 1 Free', '1-4P', '6+', 'Sadie & Clover'],
  ['G04', 'Tether Duo: Hover-Park Co-Op', 'Era II', 'Free Forever', '2-4P', '6+', 'Kyle & Clover'],
  ['G05', 'Starling Isle Resort & Pets', 'Era II', 'Stage 1 Free', '1-4P', '4+', 'Toffy & Kip'],
  ['G06', 'Hearthside Living Storybook Bistro', 'Era IV', 'Stage 1 Free', '1-4P', '4+', 'Dustin & Toffy'],
  ['G07', 'Bramble Warp-Hub Odyssey', 'Era II', 'Free Forever', '1-4P', '6+', 'Kyle & Clover'],
  ['G08', "Pixel-Keep Ember Crypt '93", 'Era I', 'Free Forever', '1-4P', '6+', 'Kyle & Dustin'],
  ['G09', 'Starfall Horde Survivor', 'Era III', 'Stage 1 Free', '1-4P', '9+', 'Sadie & Tucker'],
  ['G10', 'Gearworks Contraption Foundry', 'Era III', 'Stage 1 Free', '1-4P', '6+', 'Dustin & Sadie'],
  ['G11', 'Bastion Ridge Logic Defense', 'Era III', 'Stage 1 Free', '1-4P', '6+', 'Sadie & Kip'],
  ['G12', "Sunset Circuit '94", 'Era I', 'Free Forever', '1-4P', '4+', 'Tucker & Waffles'],
  ['G13', "Iron-Gear Mech Bowl '96", 'Era I', 'Stage 1 Free', '1-4P', '6+', 'Dustin & Waffles'],
  ['G14', 'Solaris Tactile Sanctuary Builder', 'Era IV', 'Free · Calm', '1-4P', '4+', 'Toffy & Kip'],
  ['G15', 'Runic Gambit Island Tour', 'Era II', 'Stage 1 Free', '2-4P', '4+', 'Full Troupe'],
  ['G16', "Chrono-Spotlight Arcade '95", 'Era I', 'Stage 1 Free', '1-4P', '4+', 'Clover & Sadie'],
  ['G17', 'Portal Vault: Quantum Logic', 'Era IV', 'Stage 1 Free', '1-4P', '6+', 'Sadie & Clover'],
  ['G18', 'Clocktower Splat-Diorama Mystery', 'Era IV', 'Stage 1 Free', '1-4P', '6+', 'Kyle & Toffy'],
  ['G19', 'Skybridge Ace Wing', 'Era II', 'Stage 1 Free', '1-4P', '6+', 'Sadie & Tucker'],
  ['G20', 'Whisperwood Sound & Story Garden', 'Era IV', 'Free · Calm', '1-4P', '4+', 'Toffy & Kip'],
];

function renderStealthNav(cfg, escapeHtml) {
  const packsOrigin = escapeHtml(String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, ''));
  const logoPath = String(cfg.brandLogoPath || '/brand/wishsmith_mark_512.png');
  const logoUrl = `${packsOrigin}${escapeHtml(logoPath.startsWith('/') ? logoPath : '/' + logoPath)}`;
  const links = [
    { href: '/', label: 'Games', active: true },
    { href: '/parents/', label: 'Parents', active: false },
    { href: '/trust/', label: 'Trust X-Ray', active: false },
    { href: '/tools/', label: 'Free Tools', active: false },
    { href: '/curriculum/', label: 'K-8', active: false },
    { href: '/press/', label: 'Press', active: false },
  ];
  const navItems = links
    .map((item) => `<a href="${item.href}"${item.active ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`)
    .join('\n        ');

  return `    <div class="top-bar">
      <a class="brand-mark" href="/"><img class="brand-logo" src="${logoUrl}" width="26" height="26" alt="" crossorigin="anonymous" /><span>Wishsmith</span></a>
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
  if (sameAs.length > 0) orgNode.sameAs = sameAs;

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${canonicalOrigin}/#website`,
    url: `${canonicalOrigin}/`,
    name: 'Wishsmith — 20 Instant 3D Family & Couch Co-Op Games',
    description: 'Games that don\'t watch back. Twenty handcrafted 3D family and couch co-op browser games for 1 to 4 players with zero accounts, zero cookie banners, zero ads, and zero trackers.',
    publisher: { '@id': `${canonicalOrigin}/#organization` },
    inLanguage: ['en', 'es'],
  };

  const gamesListNode = {
    '@type': 'ItemList',
    '@id': `${canonicalOrigin}/#flagship-kernels`,
    name: 'Wishsmith 20 Instant 3D Family & Couch Co-Op Games',
    numberOfItems: SHELF_GAMES_20.length,
    itemListElement: SHELF_GAMES_20.map(([code, name, era, tier, players, age], idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'VideoGame',
        name,
        url: `${canonicalOrigin}/games/${code.toLowerCase()}/`,
        image: socialUrl,
        description: `${name} (${era}, ${tier}) — 1–4 player couch co-op 3D browser game with zero ads and zero tracking.`,
        genre: `3D Family & Couch Co-Op Game (${era})`,
        playMode: ['SinglePlayer', 'CoOp', 'MultiPlayer'],
        numberOfPlayers: { '@type': 'QuantitativeValue', minValue: players === '2-4P' ? 2 : 1, maxValue: 4 },
        gamePlatform: 'Web Browser',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web Browser',
        isAccessibleForFree: true,
        typicalAgeRange: age === '4+' ? '4-99' : age === '9+' ? '9-99' : '6-99',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@id': `${canonicalOrigin}/#organization` },
      },
    })),
  };

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': [orgNode, websiteNode, gamesListNode] }).replaceAll('</', '<\\/');
  return `  <script type="application/ld+json">${json}</script>`;
}

export function renderHomeHtml(cfg, helpers) {
  const { renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml, launchMarker } = helpers;
  const e = escapeHtml(cfg.entityName);
  const homeTitle = 'Wishsmith — 20 Instant 3D Family & Couch Co-Op Games';
  const homeDesc = 'Games that don\'t watch back. Play 20 handcrafted 3D family and couch co-op browser games for 1 to 4 players — zero accounts, zero cookie banners, zero ads, and zero trackers.';
  const iconTags = typeof renderBrandIcons === 'function' ? renderBrandIcons(cfg) : '';
  const socialTags =
    typeof renderSocialMetaTags === 'function'
      ? renderSocialMetaTags(cfg, {
          title: homeTitle,
          description: homeDesc,
          urlPath: '/',
          imageAlt: homeTitle,
        })
      : '';
  const jsonLdTag = renderStealthJsonLd(cfg);

  const flagshipCards = FLAGSHIP_PREVIEW_CARDS.map(
    (k) => `        <article class="card ws-tilt-card" id="${escapeHtml(k.id)}" data-era="${escapeHtml(k.era)}" data-tier="${escapeHtml(k.tier)}">
          <div class="badge-row">
            <span class="badge gold">${escapeHtml(k.code)} · ${escapeHtml(k.era)}</span>
            <span class="badge mint">${escapeHtml(k.tier)}</span>
          </div>
          <h3>${escapeHtml(k.title)}</h3>
          <p class="section-note">${escapeHtml(k.genre)}</p>
          <p>${escapeHtml(k.summary)}</p>
          <div class="trust-pills">
${k.specs.map((s) => `            <span class="badge">${escapeHtml(s)}</span>`).join('\n')}
          </div>
        </article>`
  ).join('\n');

  const shelfRows = SHELF_GAMES_20.map(
    ([code, name, era, tier, players, age, cast]) =>
      `        <div class="card ws-shelf-item ws-tilt-card" data-code="${code}" data-name="${escapeHtml(name.toLowerCase())}" data-era="${escapeHtml(era)}" data-tier="${escapeHtml(tier.toLowerCase())}" data-age="${escapeHtml(age)}">
          <div class="badge-row"><span class="badge gold">${code} · ${escapeHtml(era)}</span><span class="badge mint">${escapeHtml(tier)}</span><span class="badge">${escapeHtml(players)} · ${escapeHtml(age)}</span></div>
          <h4><a href="/games/${code.toLowerCase()}/">${escapeHtml(name)}</a></h4>
          <p class="section-note">Starring ${escapeHtml(cast)}</p>
        </div>`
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
<body class="ws-paper-grain">
<!--email_off-->
  <header>
${renderStealthNav(cfg, escapeHtml)}
    <div class="badge-row">
      <span class="badge gold">20 Instant 3D Family &amp; Couch Co-Op Games</span>
      <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      <span class="badge">Zero Accounts · Zero Cookie Banners · Zero Ads</span>
      <button type="button" class="badge" id="ws-calm-toggle" aria-pressed="false">Calm Mode: Off</button>
      <button type="button" class="badge" id="ws-tilt-toggle" aria-pressed="false">Tilt: Off</button>
      <button type="button" class="badge" id="ws-finder-open">Find Game (Cmd+K)</button>
    </div>
    <h1>Games that don&apos;t watch back.</h1>
    <p class="subtitle">
      Twenty handcrafted 3D family and couch co-op browser games for one to four players — instant on your laptop, tablet, or living-room TV with zero accounts, zero cookie banners, zero ads, and zero trackers. Eight full games stay free forever, and every world runs offline with gamepads or phones as controllers.
    </p>
    <div class="cta-row">
      <a class="btn-link btn-primary" href="#flagship-kernels">Explore All 20 3D Games</a>
      <a class="btn-link" href="#network-xray-drawer">Run Live Zero-Creep X-Ray</a>
      <a class="btn-link" href="/parents/">Parent Privacy Summary</a>
    </div>
  </header>

  <main>
    <section class="wing" id="family-trust-band">
      <div class="wing-header">
        <h2>No chat. No shop. Just play.</h2>
        <span class="wing-tag">1–4P Living-Room Couch Drop-In · Press South/A on Controllers 2–4</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Zero Stranger Chat or Accounts</h3>
          <p>Kids never create logins, share emails, or enter public lobbies. Every family game opens directly into shared living-room play using player colors instead of child names.</p>
        </div>
        <div class="card">
          <h3>Everyone Plays Together — No Fail, No Timer</h3>
          <p>Seat 2–4 siblings or parents drop in immediately as Co-Op partners or zero-fail Co-Star helpers, with Calm Sensory mode clamping sound to a gentle -23 LUFS.</p>
        </div>
        <div class="card">
          <h3>Meet the 8-Character Troupe</h3>
          <p>Play across all 20 worlds with Kyle, Dustin, Sadie, Toffy, Clover, Kip, Tucker, and goofy rival Captain Waffles — complete with wordless sibling-care animations.</p>
        </div>
      </div>
    </section>

    <section class="wing" id="flagship-kernels">
      <div class="wing-header">
        <h2>All game. No hook.</h2>
        <span class="wing-tag">20 Handcrafted 3D Worlds Across 4 Classic Eras · 60 FPS WebGL2</span>
      </div>
      <p class="section-note">
        No daily streaks, no loot boxes, and no 80 GB downloads. Eight full games are Free Forever, and all twelve deep campaigns include Stage 1 free with zero pressure.
      </p>
      <div class="grid-3">
${flagshipCards}
      </div>
      <div class="badge-row" id="ws-shelf-filters" style="margin-top:1rem">
        <button type="button" class="badge mint" data-filter="all">All 20 Games</button>
        <button type="button" class="badge" data-filter="free">Free Forever (8)</button>
        <button type="button" class="badge" data-filter="calm">Calm Sensory (2)</button>
        <button type="button" class="badge" data-filter="era i">Era I · 1990s</button>
        <button type="button" class="badge" data-filter="era ii">Era II · 2000s</button>
        <button type="button" class="badge" data-filter="era iii">Era III · 2010s</button>
        <button type="button" class="badge" data-filter="era iv">Era IV · 2020s</button>
      </div>
      <div class="grid-3" id="ws-shelf-grid" style="margin-top:0.75rem">
${shelfRows}
      </div>
    </section>

    <section class="wing" id="network-xray-drawer">
      <div class="wing-header">
        <h2>Nothing to turn off.</h2>
        <span class="wing-tag">Live Zero-Creep Network X-Ray · Verified in Your Browser Tab</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Press Play. Not &ldquo;Accept All.&rdquo;</h3>
          <p>Click below to inspect real live entries from <code>window.performance.getEntriesByType(&apos;resource&apos;)</code>, <code>document.cookie</code>, and Cache Storage right inside this tab.</p>
          <p><button type="button" class="btn-link btn-primary" id="ws-run-xray">Run Live Tab X-Ray</button></p>
          <pre class="readout" id="ws-xray-output">Ready — click Run Live Tab X-Ray to audit this page live.</pre>
        </div>
        <div class="card">
          <h3>Honest Technical Disclosure &amp; CLI Proof</h3>
          <p>
            <strong>Cookies &amp; Trackers:</strong> 0 third-party requests, 0 analytics beacons, 0 ad pixels. (JavaScript cannot inspect <code>HttpOnly</code> cookies; Cloudflare&apos;s edge network routes packets transiently while Wishsmith stores 0 visitor IPs and disables Workers invocation logs.)<br /><br />
            <strong>Verify from any terminal:</strong><br />
            <code>curl -I https://wishsmith.ai</code> (check <code>Content-Security-Policy: connect-src &apos;self&apos;</code>)
          </p>
        </div>
      </div>
    </section>

    <section class="wing" id="workshop-shelf">
      <div class="wing-header">
        <h2>Free Family Tools, K-8 Secular Labs &amp; Institutional Trust</h2>
        <span class="wing-tag">COPPA Zero-PII · WCAG 2.2 AA · WSH1 Post-Quantum Provenance</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Free Zero-Backend Tools</h3>
          <p>Test up to 4 USB/Bluetooth gamepads for stick drift and latency, or print a 1-sheet folded bedtime mini-zine right in your browser. <a href="/tools/">Open Free Tools &rarr;</a></p>
        </div>
        <div class="card">
          <h3>Schools, Libraries &amp; K-8 Labs</h3>
          <p>100% secular Florida B.E.S.T. &amp; NGSSS K-8 math, reading, and bilingual <code>EN/ES (tú)</code> labs plus our one-page IT &amp; Library Kiosk Whitelist Packet. <a href="/trust/kiosk/">IT Trust Packet &rarr;</a> · <a href="/curriculum/">K-8 Labs &rarr;</a></p>
        </div>
        <div class="card">
          <h3>Press Kit &amp; Statutory Disclosures</h3>
          <p>Zero-cookie creator press kit, clean-room provenance manifest, and official contacts. <a href="/press/">Press Kit &rarr;</a> · <a href="/compliance/">Compliance &rarr;</a> · <a href="/llms.txt">/llms.txt</a></p>
        </div>
      </div>
    </section>
  </main>

  <dialog id="ws-finder-dialog" aria-label="Find a Wishsmith Game">
    <h3>Find a Game (Esc to close)</h3>
    <input id="ws-finder-input" type="search" placeholder="Search 20 games (e.g. voxel, flight, calm, kart)..." autocomplete="off" />
    <div id="ws-finder-results"></div>
    <p><button type="button" id="ws-finder-close">Close</button></p>
  </dialog>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/home/tactile_shelf_v3.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
