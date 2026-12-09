// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Consumer-First Flagship Homepage template for wishsmith.ai (strict < 42 KB, zero inline scripts, COEP-safe).

const SHOWCASE_GAMES = [
  {
    slug: 'lantern_fox_reading_town',
    group: 'coop',
    title: 'Bramble Isles: Lantern Harbor Co-Op 3D',
    tag: '3D Cozy Co-Op · EN/ES (tú)',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Explore a moonlit 3D harbor with the Lantern Fox, lighting bilingual Dolch sight-word lanterns together in CVD-safe OKLCH color.'
  },
  {
    slug: 'skybridge_ik_mech_3d',
    group: 'action',
    title: 'Skybridge IK Mech Arena 3D',
    tag: '3D WebGL2 · Shader Flight',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Pilot an articulated FABRIK sky-mech across sunlit coral skybridges, banking through luminous rings at 60 FPS.'
  },
  {
    slug: 'canyon_drift_kart',
    group: 'action',
    title: 'Canyon Drift Turbo Kart 3D',
    tag: '3D Arcade Racing · Drift Physics',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Carve red-rock canyon hairpins, charge turbo boosts, and race rival karts across a sunlit 3-lap desert circuit.'
  },
  {
    slug: 'castle_fortress_voxel',
    group: 'sandbox',
    title: 'Castle Fortress Voxel Architect',
    tag: '3D Voxel · Creative Builder',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Sculpt multi-story 3D keeps with Timber, Stone, Emerald, and Lantern Gold blocks and share builds via zero-login #room= links.'
  },
  {
    slug: 'clockwork_domino_foundry',
    group: 'sandbox',
    title: 'Clockwork Domino Foundry 3D',
    tag: '3D Physics Sandbox · Contraptions',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Design brass domino cascades, chime springs, and chain-reaction marble runs that ring the Golden Foundry Bell.'
  },
  {
    slug: 'starlight_coop_joust',
    group: 'coop',
    title: 'Starlight Co-Op Joust Arena',
    tag: '3D Couch Co-Op · Elastic Tether',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Team up with a friend or Buddy AI in a floating starlight arena, sweeping crystals with magnetic tether pulses.'
  },
  {
    slug: 'math_quarry_fractions',
    group: 'stem',
    title: 'Math Quarry Fractions 3D Lab',
    tag: '3D K-8 STEM · Grades 2–6 Math',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Bridge sunlit quarry chasms using proportional 3D stone fraction slabs aligned to Florida B.E.S.T. math benchmarks.'
  },
  {
    slug: 'biology_food_web_lab',
    group: 'stem',
    title: 'Coral Reef Food-Web 3D Lab',
    tag: '3D K-8 STEM · Grades 3–8 Ecology',
    badge: '1P / 2P Couch Co-Op · Gamepad Ready',
    desc: 'Balance sunlight, kelp, reef grazers, and apex swimmers in a living 3D marine ecosystem equilibrium simulation.'
  }
];

const CARTRIDGES = [
  ['00', '00_passport_director', 'v1.4-Gold', '1.0000', 'c47b7b442974291f88cb7a319ef0fd36ff385a1df5ed5ab48acb8b2e3f57c001'],
  ['01', '01_recipe_remix', 'v1.4-Gold', '1.0000', '924a36e8921e29ce0a053c93e14490b0bdae4fddcc6d9f56c86f0557256cc458'],
  ['02', '02_godot4_pro', 'v1.4-Gold', '1.0000', '84216d31af12248eda042b851e61f29a4506db79cbf24122bbaf6b1335f58190'],
  ['03', '03_web_unity', 'v1.4-Gold', '1.0000', '71aef34eb604446858ec09f95d9ae510810f563b6dd962e42e73d228f144eb67'],
  ['04', '04_debugger_search_replace', 'v1.4-Gold', '1.0000', 'ffc534a2533f64fe44008c777e52a1b49fe652cdb42b3be3623dbf9077e777a5'],
  ['05', '05_saboteur_chaos', 'v1.4-Gold', '1.0000', 'f147728e1178510f9c0cdf81504480eb38098400012a700b940b71801751611a'],
  ['06', '06_tool_retriever_patcher', 'Wave-4A Qwen3.5-4B', '0.9994', 'f99cb830160944e74c138634d18286aa1163b7be2cd234e821e197da093d5451'],
  ['07', '07_tscn_subresource_scene_surgeon', 'Wave-4A Qwen3.5-4B', '0.9965', 'beb38da8fb35e468acf9ef8ef2af9c74a338123b9fd87312074013221f3ae641'],
  ['08', '08_threejs_webgl2_3d_specialist', 'Wave-4C Qwen3.5-4B', '0.9932', 'f814674f6a2e3f636c7089d9fa2dc27a9ede6eccba49d15dc69cdb2d1bf09b9f'],
  ['09', '09_mmproj_som_visual_healer', 'Wave-4C Qwen3.5-4B', '1.0047', 'dcf8913350abaf50b203ef96b3dfcb24061ac5564e845cb8a110fe9d3b999e0a'],
  ['10', '10_sector_streamer_rfc6902', 'Wave-4C Qwen3.5-4B', '0.9832', '87633053755475782d4add8180203b1553db0806fa962ba4a918a0393dc0533a'],
  ['11', '11_phys_kinematic_fault_patcher', 'Wave-4B Pareto (18/24)', '0.9942', 'dfc709a9d3d9a0cd0fcd2c809c7ec18cee714e9505d7ab6c162215316f47f4b7'],
  ['12', '12_stateful_wish_delta_editor', 'Wave-4B Qwen3.5-4B', '1.0061', '9f49b9f5013bd2ae55fa9de87ee401f6d6ea698ff9839a64f21a9faf1e63ff1d'],
  ['13', '13_silent_noop_wiring_healer', 'Wave-5 Datalog (8/15)', '1.0107', 'e912268d0481570f465c04d2af4831285f1217161e7c18742981e99022c2d73d'],
  ['14', '14_coop_toybox_verb_choreographer', 'Wave-4B Qwen3.5-4B', '1.0325', '1528a96b48e2aa1dadb64872540acd4f7cb13b71515e305d911dbcd89861b333'],
  ['15', '15_contraption_state_machine_wirer', 'Wave-4B Qwen3.5-4B', '1.0059', 'b9c65ab40f478589d2a1099eca78a9a4b4b166dbc4183c064efaff4c1554e423']
];

export function renderHomeHtml(cfg, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, renderKnowledgeGraphJsonLd, escapeHtml, launchMarker } = helpers;
  const e = escapeHtml(cfg.entityName);
  const packsOrigin = escapeHtml((cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, ''));
  const homeTitle = `${cfg.entityName} — Build, Play & Print Magical 3D Worlds Together`;
  const homeDesc = `${cfg.entityName} — Build, play, and print magical 3D worlds, K-8 STEM labs, and bilingual storybooks together — 100% free forever with zero ads and zero child data collected.`;
  const iconTags = typeof renderBrandIcons === 'function' ? renderBrandIcons(cfg) : '';
  const socialTags = typeof renderSocialMetaTags === 'function'
    ? renderSocialMetaTags(cfg, {
        title: homeTitle,
        description: homeDesc,
        urlPath: '/',
        imageAlt: `${cfg.entityName} — Flagship 3D WebGL2 & Co-Op Worlds Showcase`
      })
    : '';
  const jsonLdTag = typeof renderKnowledgeGraphJsonLd === 'function'
    ? renderKnowledgeGraphJsonLd(cfg, SHOWCASE_GAMES)
    : '';

  const gameCards = SHOWCASE_GAMES.map(
    (g) => `        <a class="game-card" data-genre-group="${escapeHtml(g.group)}" href="/play/?game=${encodeURIComponent(g.slug)}">
          <div class="game-card-media">
            <img src="${packsOrigin}/thumbs/${encodeURIComponent(g.slug)}.png?v=3d20261208" crossorigin="anonymous" loading="lazy" alt="${escapeHtml(g.title)} — ${escapeHtml(g.tag)}" class="game-card-thumb" width="640" height="360" />
          </div>
          <div class="game-card-body">
            <span class="game-card-cat">${escapeHtml(g.tag)}</span>
            <span class="game-card-badge">${escapeHtml(g.badge)}</span>
            <h3 class="game-card-title">${escapeHtml(g.title)}</h3>
            <p class="game-card-desc">${escapeHtml(g.desc)}</p>
            <span class="game-card-cta">&#9654; Play 3D Now &rarr;</span>
          </div>
        </a>`
  ).join('\n');

  const cartridgeRows = CARTRIDGES.map(
    ([slot, name, wave, htok, sha]) =>
      `          <tr><td><code>${slot}</code></td><td><code>${name}</code></td><td><code>${wave}</code></td><td><code>${htok}</code></td><td><code>${sha}</code></td></tr>`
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
  <meta name="description" content="${e} — Build, play, and print magical 3D worlds, K-8 STEM labs, and bilingual storybooks together — 100% free forever with zero ads and zero child data collected." />
  <link rel="canonical" href="${escapeHtml(cfg.canonicalOrigin)}/" />
  <title>${e} — Build, Play &amp; Print Magical 3D Worlds Together</title>
${iconTags}
${socialTags}
${jsonLdTag}
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'home')}
    <div class="hero-grid">
      <div class="hero-copy">
        <h1>Build, Play &amp; Print Magical 3D Worlds Together — 100% Free Forever</h1>
        <p class="subtitle">
          Jump straight into cozy 3D co-op adventures, hands-on K-8 STEM &amp; bilingual reading labs, and 300-DPI printable storybooks right in your browser. Made for families, homeschoolers, and indie creators — no login, no downloads, and 0% creator royalty forever.
        </p>
        <div class="cta-row">
          <a class="btn-link btn-primary" href="/play/">&#9654; Play Flagship 3D Worlds</a>
          <a class="btn-link" href="/curriculum/">Explore K-8 STEM &amp; Story Kits</a>
        </div>
        <div class="trust-pills" aria-label="Family Privacy and Open Core Guarantees">
          <span class="badge gold">Zero Ads or Microtransactions</span>
          <span class="badge mint">Zero Child Data Collected</span>
          <span class="badge">100% Clean-Room Open Core</span>
        </div>
      </div>

      <div class="hero-stage">
        <canvas id="hero-webgl2-canvas" class="hero-viewport" width="720" height="420" aria-label="Interactive WebGL2 3D Foundry Diorama — drag to orbit"></canvas>
        <div class="hero-stage-bar">
          <div class="controls" role="group" aria-label="3D Diorama Biome Presets">
            <button type="button" class="is-active" data-hero-biome="starlight" aria-pressed="true">Starlight Foundry</button>
            <button type="button" data-hero-biome="coral" aria-pressed="false">Coral Glider Reef</button>
            <button type="button" data-hero-biome="oak" aria-pressed="false">Golden Oak Sanctuary</button>
          </div>
        </div>
        <div class="hero-fullscreen-row">
          <span class="badge mint" id="hero-fps-pill">60 FPS · WebGL2 · Starlight Foundry</span>
          <a class="btn-link hero-fullscreen-link" id="hero-fullscreen-link" href="/play/?game=lantern_fox_reading_town">Launch Fullscreen &rarr;</a>
        </div>
      </div>
    </div>
  </header>

  <main>
    <section class="wing" id="arcade-showcase">
      <div class="wing-header">
        <h2>Flagship 3D Worlds — Instant Browser Play</h2>
        <span class="wing-tag">8 Live 3D Worlds · 60 FPS WebGL2 · Zero Login · Gamepad &amp; Touch Ready</span>
      </div>
      <div class="showcase-filter-bar" role="group" aria-label="Filter 3D Worlds by Genre">
        <button type="button" class="filter-pill is-active" data-filter-genre="all" aria-pressed="true">All 8 Worlds</button>
        <button type="button" class="filter-pill" data-filter-genre="coop" aria-pressed="false">3D Co-Op</button>
        <button type="button" class="filter-pill" data-filter-genre="action" aria-pressed="false">Flight &amp; Kart Racing</button>
        <button type="button" class="filter-pill" data-filter-genre="sandbox" aria-pressed="false">Voxel &amp; Physics</button>
        <button type="button" class="filter-pill" data-filter-genre="stem" aria-pressed="false">K-8 STEM Labs</button>
      </div>
      <div class="arcade-grid">
${gameCards}
      </div>
    </section>

    <section class="wing" id="studio-workbench">
      <div class="wing-header">
        <h2>Interactive 3-Card Studio Workbench</h2>
        <span class="wing-tag">300-DPI Bilingual Storybooks · Zero-Network Foley · #room= Co-Build</span>
      </div>

      <div class="workbench-grid-3">
        <div class="card workbench-story-card">
          <h3>1. Living Storybook &amp; 300-DPI Print Proof</h3>
          <canvas id="storybook-canvas" class="studio-plate" width="360" height="360" aria-label="12-Int OKLCH Procedural Storybook Spread Preview"></canvas>
          <div class="controls">
            <select id="sel-palette" aria-label="Select OKLCH Palette">
              <option value="0">Starlight Indigo &amp; Gold</option>
              <option value="1">Cream Parchment &amp; Slate</option>
              <option value="2">Pine Canopy &amp; Birch</option>
            </select>
            <button type="button" id="btn-toggle-cvd">CVD Check</button>
            <button type="button" id="btn-toggle-bleed">300-DPI Bleed</button>
            <button type="button" id="btn-toggle-lang">EN / ES (tú)</button>
          </div>
          <div class="controls">
            <button type="button" id="btn-story-prev">&larr; Prev</button>
            <span class="badge" id="story-page-pill">Spread 1 / 4 · The Lantern Fox &amp; The Oak</span>
            <button type="button" id="btn-story-next">Next &rarr;</button>
          </div>
          <p id="story-prose" class="story-prose">
            "Look at the red fox by the old oak tree. Can you help him find the warm lantern?"
          </p>
          <pre class="readout" id="storybook-telemetry">spread=1/4 | recipe12=[1,0,620,500,480,1000,1,45,35,60,3,1] | OKLCH_delta=67.63 (&gt;=21.0 PASS) | 300-DPI=2625x2625px | child_sockets=0</pre>
        </div>

        <div class="card">
          <h3>2. Physical-Modeling WebAudio Foley (<code>ModalCollisionFoley</code>)</h3>
          <p>Tap any instrument pad to synthesize crystal, oak marimba, and terracotta bell impacts live in your browser using a <code>2,273 B</code> modal resonator with <strong>0 network requests</strong> and zero audio file downloads.</p>
          <div class="controls">
            <button type="button" id="btn-foley-crystal">Strike Crystal Chime</button>
            <button type="button" id="btn-foley-marimba">Strike Oak Marimba</button>
            <button type="button" id="btn-foley-bell">Strike Terracotta Bell</button>
          </div>
          <small id="foley-status" class="status-ok">Offline synthesis ready (0 network requests).</small>
        </div>

        <div class="card">
          <h3>3. Zero-PII <code>#room=</code> <code>Loro</code> CRDT Co-Build Simulator</h3>
          <p>Co-build worlds safely with family using serverless URL-fragment <code>#room=</code> scene ops (<code>61 B</code> cycle-free movable-tree CRDT + <code>Q16.16</code> deterministic coordinates). No accounts, no tracking, and hardware-locked sensors.</p>
          <div class="controls">
            <button type="button" id="btn-crdt-lantern">Add Lantern Node</button>
            <button type="button" id="btn-crdt-bridge">Reparent Bridge Sector</button>
            <button type="button" id="btn-crdt-cycle">Test Cycle-Block Guard</button>
          </div>
          <pre class="readout" id="crdt-readout">#room=ws1_zstd61_root.meadow.oak_lantern@Q16(196608,65536) | bytes=61 | cycle_free=true | augur_ring=33.7KB</pre>
        </div>
      </div>
    </section>

    <section class="wing" id="commons-economics">
      <div class="wing-header">
        <h2>Families, Homeschool &amp; Open-Commons Creator Economics</h2>
        <span class="wing-tag">Secular K-8 · 0% Royalty Forever · AB 2013 &amp; COPPA</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Florida K-8 Secular STEM &amp; Reading</h3>
          <p>100% secular, evidence-based math, science, coding, and bilingual <code>EN/ES (tú)</code> labs aligned to Florida B.E.S.T. &amp; NGSSS standards for Step Up For Students (<code>FES-UA</code>, <code>PEP</code>, <code>FTC</code>, <code>EMA</code>) review. <a href="/curriculum/">Inspect Curriculum &amp; Fee Schedule &rarr;</a></p>
        </div>
        <div class="card">
          <h3>Creator-First 0% Royalty Forever</h3>
          <p>Core runtime &amp; verifiers ship <code>MIT OR Apache-2.0</code>. Creator exports ship <code>MIT / CC0-1.0</code> with <strong>0% off-platform royalty forever</strong>. Optional hosted Commons distribution returns <strong>90%</strong> to creators.</p>
        </div>
        <div class="card">
          <h3>Statutory Compliance &amp; Official Contacts</h3>
          <p>Audited <a href="/compliance/">California AB 2013</a> (<code>3,868</code> shards, <code>0</code> PII), EU AI Act Art. 50 / C2PA 2.5, Amended COPPA (<code>90 FR 16918</code>), and 17 U.S.C. § 512 DMCA.<br />
          Support: <a href="mailto:${escapeHtml(cfg.contacts.support)}">${escapeHtml(cfg.contacts.support)}</a> · Legal: <a href="mailto:${escapeHtml(cfg.contacts.legal)}">${escapeHtml(cfg.contacts.legal)}</a> · DMCA: <a href="mailto:${escapeHtml(cfg.contacts.dmca)}">${escapeHtml(cfg.contacts.dmca)}</a></p>
        </div>
      </div>
    </section>

    <details class="engineering-drawer" id="engineering-drawer">
      <summary>
        <span class="drawer-title">Under the Hood: Clean-Room 2B Multi-LoRA Engine, 117-Rule SPDX Firewall &amp; Post-Quantum Provenance (WSH1)</span>
        <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      </summary>
      <div class="engineering-drawer-body">
        <div class="vault-anchors">
          <div class="card">
            <h3><code>TR-01..TR-09</code> Cryptographic Vault Anchors</h3>
            <p>
              <strong>v1.4-Gold Anchor:</strong> <code>7276e041e44fbb8696a5f0335eb0aaa24ddc63ffcfece8050a884f32a268a1c2</code><br />
              <strong>CLEANROOM_DATA_MANIFEST (3,868 shards):</strong> <code>da24b71fbf1fcb8d29a0320157e021f3795fad77a60f0924e3722f9cefa96dcb</code><br />
              <strong>SHA256SUMS_BENCH_LOCK:</strong> <code>441f2c4eb10290b7f05f12265401d63de8cc4a06d6515ee06f0adfb385589628</code>
            </p>
            <div class="controls">
              <a class="btn-link" href="/disclosures/">Read TR-01..TR-09 Disclosures &rarr;</a>
              <a class="btn-link" href="/compliance/">Statutory Compliance &amp; AB 2013 &rarr;</a>
              <a class="btn-link" href="/disclosures/PROVENANCE.json">WSH1 Ed25519 + ML-DSA-65 JSON</a>
            </div>
          </div>
          <div class="card">
            <h3>Automated Clean-Room Verification Gates</h3>
            <p>
              Every release passes <strong>117-Rule SPDX Gate #19</strong> (<code>0</code> violations, zero copyleft/NC contamination), <strong>Gate #18</strong> (<code>225/225</code> mutant kill), strict <code>COOP: same-origin</code> + <code>COEP: require-corp</code> isolation, and post-quantum <code>WSH1</code> signing.
            </p>
          </div>
        </div>

        <h3 class="drawer-subhead">Unified 16-Slot <code>r=8</code> LoRA SHA-256 Provenance Fleet</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Slot</th><th>Core r=8 LoRA Cartridge</th><th>Provenance Wave</th><th><code>H_tok</code></th><th>SHA-256</th></tr>
            </thead>
            <tbody>
${cartridgeRows}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/home/hero_webgl2.js" defer></script>
  <script src="/assets/home/portal.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
