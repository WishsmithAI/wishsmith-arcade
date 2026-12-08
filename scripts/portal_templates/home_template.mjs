// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Flagship Homepage template for wishsmith.ai (strict < 42 KB, zero inline scripts, COEP-safe).

const SHOWCASE_GAMES = [
  {
    slug: 'skybridge_ik_mech_3d',
    title: 'Skybridge IK Mech Arena',
    tag: '3D WebGL2 · Shader Flight',
    desc: 'Closed-chain FABRIK mech flight across sunlit skybridges with live shader telemetry.'
  },
  {
    slug: 'castle_fortress_voxel',
    title: 'Castle Fortress Voxel',
    tag: '3D Voxel · Creative Builder',
    desc: 'Dirty-sector voxel keep builder with deterministic CSG snapping and #room= sharing.'
  },
  {
    slug: 'canyon_drift_kart',
    title: 'Canyon Drift Kart',
    tag: 'Arcade Racing · Drift Physics',
    desc: '60Hz deterministic drift physics through red-rock canyon hairpins and boost gates.'
  },
  {
    slug: 'starlight_coop_joust',
    title: 'Starlight Co-Op Joust',
    tag: 'Couch Co-Op · 1P/2P Tether',
    desc: 'Shared-screen cooperative starlight arena with elastic tether assists and modal foley.'
  },
  {
    slug: 'clockwork_domino_foundry',
    title: 'Clockwork Domino Foundry',
    tag: 'Physics Sandbox · Contraptions',
    desc: 'Chain-reaction levers, gears, and domino cascades backed by zero-float Q16.16 physics.'
  },
  {
    slug: 'math_quarry_fractions',
    title: 'Math Quarry Fractions',
    tag: 'K-8 STEM · Grades 2–6 Math',
    desc: 'Hands-on visual fraction quarries aligned to Florida B.E.S.T. equivalence benchmarks.'
  },
  {
    slug: 'biology_food_web_lab',
    title: 'Biology Food Web Lab',
    tag: 'K-8 STEM · Grades 3–8 Ecology',
    desc: 'Interactive producer-consumer ecosystem simulation measuring trophic energy flow.'
  },
  {
    slug: 'lantern_fox_reading_town',
    title: 'Lantern Fox Reading Town',
    tag: 'Bilingual EN/ES · Grades K–3',
    desc: 'Dolch fluency town in English and LatAm Spanish (tú) with OKLCH CVD-safe contrast.'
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
  const { renderTopNav, renderFooter, escapeHtml, launchMarker } = helpers;
  const e = escapeHtml(cfg.entityName);
  const packsOrigin = escapeHtml((cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, ''));

  const gameCards = SHOWCASE_GAMES.map(
    (g) => `        <a class="game-card" href="/play/?game=${encodeURIComponent(g.slug)}">
          <div class="game-card-media">
            <img src="${packsOrigin}/thumbs/${encodeURIComponent(g.slug)}.png" crossorigin="anonymous" loading="lazy" alt="${escapeHtml(g.title)} — ${escapeHtml(g.tag)}" class="game-card-thumb" width="640" height="360" />
          </div>
          <div class="game-card-body">
            <span class="game-card-cat">${escapeHtml(g.tag)}</span>
            <h3 class="game-card-title">${escapeHtml(g.title)}</h3>
            <p class="game-card-desc">${escapeHtml(g.desc)}</p>
            <span class="game-card-cta">Play Instantly &rarr;</span>
          </div>
        </a>`
  ).join('\n');

  const cartridgeRows = CARTRIDGES.map(
    ([slot, name, wave, htok, sha]) =>
      `          <tr><td><code>${slot}</code></td><td><code>${name}</code></td><td><code>${wave}</code></td><td><code>${htok}</code></td><td><code>${sha}</code></td></tr>`
  ).join('\n');

  return `<!DOCTYPE html>
${launchMarker}
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (${e}) -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${e} — Clean-room open multimedia foundry, instant-play WebGL2 3D worlds, secular K-8 STEM and bilingual reading curriculum, and post-quantum signed prior art." />
  <link rel="canonical" href="${escapeHtml(cfg.canonicalOrigin)}/" />
  <title>${e} — Open Multimedia &amp; Creative Commons Foundry</title>
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'home')}
    <div class="hero-grid">
      <div class="hero-copy">
        <div class="badge-row">
          <span class="badge gold">${e} · Clean-Room Open Multimedia Foundry</span>
          <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
          <span class="badge mint">SPDX Gate #19: 117 Rules · 0 Violations</span>
          <span class="badge">Gate #18: 225/225 Mutant Kill</span>
          <span class="badge">0% Creator Royalty Forever</span>
          <span class="badge">Zero Cookies · Zero Trackers</span>
        </div>
        <h1>Interactive 3D Worlds, K-8 STEM Labs &amp; Clean-Room Multimedia Foundry</h1>
        <p class="subtitle">
          Built for <strong>families &amp; homeschoolers</strong>, <strong>indie game creators</strong>, and <strong>AI researchers</strong>:
          launch zero-login WebGL2 worlds with hardware-enforced child privacy, explore Florida B.E.S.T. &amp; NGSSS secular K-8 STEM and bilingual <code>EN/ES (tú)</code> labs, and export <code>0%</code>-royalty books, shaders, audio, and 3D scenes backed by post-quantum <code>WSH1</code> provenance.
        </p>
        <div class="cta-row">
          <a class="btn-link btn-primary" href="/play/">Play 8 Live Worlds Now &rarr;</a>
          <a class="btn-link" href="/curriculum/">K-8 STEM &amp; Reading Curriculum</a>
          <a class="btn-link" href="/disclosures/">TR-01..09 Prior Art &amp; Compliance</a>
        </div>
      </div>

      <div class="hero-stage">
        <canvas id="hero-webgl2-canvas" class="hero-viewport" width="720" height="420" aria-label="Interactive WebGL2 3D Foundry Diorama"></canvas>
        <div class="hero-stage-bar">
          <div class="controls" role="group" aria-label="3D Diorama Biome Presets">
            <button type="button" class="is-active" data-hero-biome="starlight" aria-pressed="true">Starlight Foundry</button>
            <button type="button" data-hero-biome="coral" aria-pressed="false">Coral Reef</button>
            <button type="button" data-hero-biome="oak" aria-pressed="false">Golden Oak</button>
          </div>
          <span class="badge mint" id="hero-fps-pill">60 FPS · WebGL2 #version 300 es</span>
        </div>
      </div>
    </div>
  </header>

  <main>
    <section class="wing" id="arcade-showcase">
      <div class="wing-header">
        <h2>Play Live in Your Browser — 8 Instant-Play Flagship Worlds</h2>
        <span class="wing-tag">\$0.00 Egress R2 CDN · Zero-Login · Cross-Origin Isolated</span>
      </div>
      <div class="arcade-grid">
${gameCards}
      </div>
    </section>

    <section class="wing" id="studio-workbench">
      <div class="wing-header">
        <h2>Interactive 6-Vertical Studio Workbench</h2>
        <span class="wing-tag">TR-09 300-DPI Print · Modal Foley · Zero-PII #room= Loro CRDT</span>
      </div>

      <div class="grid-2 workbench-top">
        <div>
          <canvas id="storybook-canvas" class="studio-plate" width="360" height="360" aria-label="12-Int OKLCH Procedural Storybook Spread Preview"></canvas>
        </div>
        <div class="card">
          <h3>Living Literature &amp; 300-DPI Lulu Casewrap Proofs (<code>TR-09</code>)</h3>
          <p>Zero raster blobs: 12-integer procedural spreads pass Machado deuteranopia contrast (<code>OKLCH delta &gt;= 21.0</code>), foe-only <code>#5B357E</code> reservation, and <code>0</code> child-seat color collisions. Pure-Node PDF-1.4 <code>/DeviceCMYK</code> provers verify <code>24p/32p</code> interiors (<code>2625x2625 px</code>, <code>0.125 in</code> bleed, <code>TAC &lt;= 280%</code>) and casewrap covers.</p>
          <div class="controls">
            <select id="sel-palette" aria-label="Select OKLCH Palette">
              <option value="0">Palette 0 · Starlight Indigo &amp; Lantern Gold</option>
              <option value="1">Palette 1 · Cream Parchment &amp; Deep Slate</option>
              <option value="2">Palette 2 · Pine Canopy &amp; Sunlit Birch</option>
            </select>
            <button type="button" id="btn-toggle-cvd">Toggle Deuteranopia CVD</button>
            <button type="button" id="btn-toggle-bleed">Toggle 300-DPI Lulu Bleed</button>
            <button type="button" id="btn-toggle-lang">Switch EN / ES (tú)</button>
          </div>
          <div class="controls">
            <button type="button" id="btn-story-prev">&larr; Prev Spread</button>
            <span class="badge" id="story-page-pill">Spread 1 / 4 · The Lantern Fox &amp; The Oak</span>
            <button type="button" id="btn-story-next">Next Spread &rarr;</button>
          </div>
          <p id="story-prose" class="story-prose">
            "Look at the red fox by the old oak tree. Can you help him find the warm lantern?"
          </p>
          <pre class="readout" id="storybook-telemetry">spread=1/4 | recipe12=[1,0,620,500,480,1000,1,45,35,60,3,1] | OKLCH_delta=67.63 (&gt;=21.0 PASS) | 300-DPI=2625x2625px | child_sockets=0</pre>
        </div>
      </div>

      <div class="grid-2 workbench-bottom">
        <div class="card">
          <h3>Zero-GPL Procedural Audio (<code>ModalCollisionFoley</code>) &amp; Virtual Cinema</h3>
          <p><code>2,273 B</code> WebAudio modal resonator synthesizes crystal, wood, and ceramic impacts with <strong>0 network requests</strong>, paired with offline <code>Kokoro-82M + misaki</code> (<code>Apache-2.0</code>), 15-viseme lip-sync (<code>-16.0 LUFS</code>), <code>24/24 @wishsmith/motion-packs</code> (<code>22.2 KB</code>), and deterministic <code>12fps</code> brickfilm / <em>Metastream</em> replay cinema.</p>
          <div class="controls">
            <button type="button" id="btn-foley-crystal">Strike Crystal Chime</button>
            <button type="button" id="btn-foley-marimba">Strike Oak Marimba</button>
            <button type="button" id="btn-foley-bell">Strike Terracotta Bell</button>
          </div>
          <small id="foley-status" class="status-ok">Offline synthesis ready (0 network requests).</small>
        </div>

        <div class="card">
          <h3>Zero-PII <code>#room=</code> <code>Loro</code> Movable-Tree CRDT Co-Build Simulator</h3>
          <p>Serverless URL-fragment scene surgery using cycle-free <code>61 B</code> Zstd-Dict <code>Loro</code> movable-tree ops + <code>33.7 KB</code> zero-float <code>Augur</code> <code>Q16.16</code> coordinates and forced-TURN child-safe relay. Launch the full Cross-Origin Isolated runtime at <a href="/play/"><code>/play/</code></a>.</p>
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
          <p>100% secular, evidence-based math, science, coding, and bilingual <code>EN/ES (tú)</code> labs aligned to Florida B.E.S.T. &amp; NGSSS standards with published non-discriminatory pricing for Step Up For Students (<code>FES-UA</code>, <code>PEP</code>, <code>FTC</code>, <code>EMA</code>) review. <a href="/curriculum/">Inspect Curriculum &amp; Fee Schedule &rarr;</a></p>
        </div>
        <div class="card">
          <h3>Creator-First 0% Royalty (Optional 90% / 10%)</h3>
          <p>Tier 1 runtime &amp; verifiers ship <code>MIT OR Apache-2.0</code> (Sec. 3 patent shield). Tier 2 creator exports ship <code>MIT / CC0-1.0</code> with <strong>0% off-platform royalty forever</strong>. Optional hosted Commons distribution returns <strong>90%</strong> to creators and <strong>10%</strong> to clean-room stewardship.</p>
        </div>
        <div class="card">
          <h3>Statutory Compliance &amp; Official Contacts</h3>
          <p>Audited <a href="/compliance/">California AB 2013</a> (<code>3,868</code> shards, <code>0</code> PII), EU AI Act Art. 50 / C2PA 2.5, Amended COPPA (<code>90 FR 16918</code>), and 17 U.S.C. § 512 DMCA.<br />
          Support: <a href="mailto:${escapeHtml(cfg.contacts.support)}">${escapeHtml(cfg.contacts.support)}</a> · Legal: <a href="mailto:${escapeHtml(cfg.contacts.legal)}">${escapeHtml(cfg.contacts.legal)}</a> · DMCA: <a href="mailto:${escapeHtml(cfg.contacts.dmca)}">${escapeHtml(cfg.contacts.dmca)}</a></p>
        </div>
      </div>
    </section>

    <section class="wing" id="cartridge-provenance">
      <div class="wing-header">
        <h2>Unified 16-Slot <code>r=8</code> Cartridge Provenance Fleet</h2>
        <span class="wing-tag">Bench Lock: 441f2c4eb10290b7... · WSH1 Ed25519 + ML-DSA-65</span>
      </div>
      <p class="section-note">
        Anchored to immutable <code>v1.4-Gold</code> (<code>7276e041...</code>), <code>CLEANROOM_DATA_MANIFEST</code> (<code>da24b71fbf1fcb8d29a0320157e021f3795fad77a60f0924e3722f9cefa96dcb</code>, <code>3,868</code> shards), and <code>SHA256SUMS_BENCH_LOCK</code> (<code>441f2c4eb10290b7f05f12265401d63de8cc4a06d6515ee06f0adfb385589628</code>). View full monographs at <a href="/disclosures/"><code>/disclosures/</code></a>.
      </p>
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
    </section>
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
