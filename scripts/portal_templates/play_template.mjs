// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Modular template & flagship world metadata for https://wishsmith.ai/play/.

export const PLAYABLE_WORLDS_META = [
  {
    slug: 'skybridge_ik_mech_3d',
    title: 'Skybridge IK Mech & Coral Glider 3D',
    shortTitle: 'Skybridge 3D',
    category: 'WebGL2 3D',
    mode: 'WebGL2 #version 300 es',
    engine: 'webgl2',
    players: '1P Flight',
    summary: 'Steer through a live WebGL2 #version 300 es coral skybridge canyon, bank through luminous beacon rings, and fire turbo boost.',
    controlsHint: 'WASD / Arrows or Mouse steer · Space Boost',
    sprites: ['vehicle_airship_cozy', 'prop_flag_beacon']
  },
  {
    slug: 'castle_fortress_voxel',
    title: 'Castle Fortress Voxel Architect',
    shortTitle: 'Voxel Fortress',
    category: '3D Voxel Builder',
    mode: 'Isometric 12×8 · 4 Materials',
    engine: 'canvas2d',
    players: '1P Sandbox',
    summary: 'Construct a 4-story isometric castle fortress across a 12×8 grid using Timber, Stone, Emerald, and Lantern Gold voxels with 30-step undo.',
    controlsHint: 'Click or WASD + Space build · Q remove · 1-4 material · Z undo',
    sprites: ['voxel_brick', 'medieval_castle_blue']
  },
  {
    slug: 'canyon_drift_kart',
    title: 'Canyon Drift Turbo Kart',
    shortTitle: 'Canyon Drift Kart',
    category: 'Arcade Racing',
    mode: '3-Lap Circuit · Boost Pads',
    engine: 'canvas2d',
    players: '1P vs 2 AI',
    summary: 'Carve red-rock canyon corners, hit cyan turbo pads, drift-boost past two AI rival karts, and clock a fast 3-lap finish.',
    controlsHint: 'W/Up gas · A/D steer · Space drift-boost',
    sprites: ['vehicle_kart_racer', 'vehicle_kart_green', 'vehicle_kart_purple', 'race_boost_pad']
  },
  {
    slug: 'starlight_coop_joust',
    title: 'Couch Co-Op Starlight Rescue',
    shortTitle: 'Starlight Co-Op',
    category: '1P / 2P Co-Op',
    mode: 'WASD + Arrows or Buddy AI',
    engine: 'canvas2d',
    players: '1P + AI / 2P',
    summary: 'Two tethered knights sweep starlight crystals and repel violet shadow wisps together — solo with Buddy AI or local 2-player couch co-op.',
    controlsHint: 'P1 WASD · P2 Arrows (2P mode) · Space tether pulse',
    sprites: ['char_knight', 'char_mage', 'plat_star_coin']
  },
  {
    slug: 'clockwork_domino_foundry',
    title: 'Clockwork Domino Contraption',
    shortTitle: 'Domino Foundry',
    category: 'Physics Sandbox',
    mode: 'Chain Reaction · Golden Bell',
    engine: 'canvas2d',
    players: '1P Contraption',
    summary: 'Arrange brass dominoes and chime springs on the foundry blueprint, then launch the starter marble to cascade into the Golden Bell.',
    controlsHint: 'Click / Q place domino or spring · Space / Enter launch marble',
    sprites: ['plat_spring_bumper', 'prop_flag_beacon']
  },
  {
    slug: 'math_quarry_fractions',
    title: 'Math Quarry Fractions Lab',
    shortTitle: 'Fractions Lab',
    category: 'STEM · Grades 2–6',
    mode: 'Visual Fraction Bridge',
    engine: 'canvas2d',
    players: 'STEM Lab',
    summary: 'Select proportional stone fraction slabs (1/2, 1/3, 1/4, 1/6, 1/8, 1/12) to bridge the quarry gap to the exact target fraction without overflowing.',
    controlsHint: 'Click slab or keys 1–6 add · Q/Z undo · H hint ruler',
    sprites: ['platform_stone']
  },
  {
    slug: 'biology_food_web_lab',
    title: 'Reef & Meadow Food-Web Lab',
    shortTitle: 'Food-Web Lab',
    category: 'STEM · Grades 3–8',
    mode: 'Trophic Equilibrium Sim',
    engine: 'canvas2d',
    players: 'STEM Sim',
    summary: 'Balance sunlight and nutrients across producers, herbivores, and apex swimmers to sustain a 30-second ecosystem equilibrium badge.',
    controlsHint: 'Left/Right sunlight · Up/Down nutrients · Space seed pulse · Q biome',
    sprites: ['animal_clownfish', 'animal_turtle']
  },
  {
    slug: 'lantern_fox_reading_town',
    title: 'Lantern Fox Bilingual Reading',
    shortTitle: 'Lantern Fox EN/ES',
    category: 'Reading · Grades K–3',
    mode: 'EN / ES (tú) Dolch · OKLCH',
    engine: 'canvas2d',
    players: 'Bilingual K–3',
    summary: 'Guide the Lantern Fox to matching Dolch sight-word stones in high-contrast OKLCH color with instant English and Spanish (tú) flipping.',
    controlsHint: 'Click word stone or WASD/Arrows · Q/L flip EN ↔ ES (tú)',
    sprites: ['animal_fox']
  }
];

export function renderPlayHtml(cfg, helpers) {
  const { renderTopNav, renderFooter, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const canonicalOrigin = escapeHtml(cfg.canonicalOrigin);
  const packsOrigin = escapeHtml(cfg.packsCdnOrigin);

  const worldPills = PLAYABLE_WORLDS_META.map((w, idx) => {
    const activeCls = idx === 0 ? ' play-pill is-active' : ' play-pill';
    const pressed = idx === 0 ? 'true' : 'false';
    return `          <button type="button" class="${activeCls.trim()}" data-game-slug="${escapeHtml(w.slug)}" aria-pressed="${pressed}">
            <span class="play-pill-cat">${escapeHtml(w.category)}</span>
            <span class="play-pill-title">${escapeHtml(w.shortTitle)}</span>
          </button>`;
  }).join('\n');

  const first = PLAYABLE_WORLDS_META[0];

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (${e}) -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${e} Cross-Origin Isolated WebGL2, 3D Voxel, Co-Op Arcade &amp; STEM Playable Console powered by zero-egress R2 packs." />
  <link rel="canonical" href="${canonicalOrigin}/play/" />
  <title>Play Virtual Console — ${e}</title>
  <link rel="stylesheet" href="/assets/home/styles.css" />
  <style>
    .play-selector-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(136px, 1fr));
      gap: 0.5rem;
      margin-bottom: 0.9rem;
    }
    .play-pill {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.16rem;
      text-align: left;
      padding: 0.5rem 0.68rem;
      border-radius: 9px;
      background: var(--panel-alt);
      border: 1px solid var(--border);
      color: var(--fg);
      cursor: pointer;
      transition: border-color 0.15s ease, transform 0.12s ease, background 0.15s ease;
    }
    .play-pill:hover,
    .play-pill:focus-visible {
      border-color: var(--cyan);
      color: var(--fg);
      transform: translateY(-1px);
      outline: none;
    }
    .play-pill.is-active {
      border-color: var(--gold);
      background: linear-gradient(145deg, #25345d 0%, #1a2647 100%);
      box-shadow: 0 0 0 1px rgba(246, 201, 93, 0.35);
    }
    .play-pill-cat {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.68rem;
      color: var(--mint);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .play-pill-title {
      font-size: 0.83rem;
      font-weight: 700;
      color: var(--fg);
      line-height: 1.25;
    }
    .play-pill.is-active .play-pill-title {
      color: var(--gold);
    }
    .play-hud-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.72rem 0.95rem;
      background: #0d152a;
      border: 1px solid var(--border);
      border-radius: 10px 10px 0 0;
      border-bottom: none;
    }
    .play-hud-meta {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      min-width: 220px;
    }
    .play-hud-title {
      margin: 0;
      font-size: 1.02rem;
      color: var(--gold);
      font-weight: 700;
    }
    .play-hud-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: baseline;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.8rem;
    }
    #play-hud-score {
      color: var(--mint);
      font-weight: 700;
    }
    #play-hud-sub {
      color: var(--muted);
    }
    .play-hud-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      align-items: center;
    }
    .play-hud-actions button.is-on {
      border-color: var(--mint);
      color: var(--mint);
      background: #143642;
    }
    .play-viewport-wrap {
      position: relative;
      width: 100%;
      background: #070c18;
      border: 1px solid var(--border);
      border-radius: 0 0 10px 10px;
      overflow: hidden;
    }
    .play-viewport-wrap canvas.console-viewport {
      border: none;
      border-radius: 0;
      touch-action: none;
      cursor: crosshair;
    }
    .play-viewport-wrap canvas[hidden] {
      display: none !important;
    }
    .play-pad-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.65rem;
      margin-top: 0.7rem;
      padding: 0.6rem 0.8rem;
      background: var(--panel-alt);
      border: 1px solid var(--border);
      border-radius: 10px;
    }
    .play-pad-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      align-items: center;
    }
    .play-pad-btn {
      min-width: 2.55rem;
      justify-content: center;
      font-weight: 700;
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
    }
    .play-pad-btn.primary {
      background: #274175;
      border-color: var(--cyan);
      color: var(--fg);
      padding-left: 0.95rem;
      padding-right: 0.95rem;
    }
    .play-controls-hint {
      font-size: 0.8rem;
      color: var(--muted);
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    }
    .play-remix-banner {
      margin-top: 0.55rem;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.78rem;
      color: var(--cyan);
      min-height: 1.2rem;
    }
  </style>
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'play')}
    <div class="badge-row">
      <span class="badge gold">${e} · Playable Virtual Console</span>
      <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      <span class="badge">8 Instant Playable Worlds · 60 FPS</span>
      <span class="badge">COOP: same-origin · COEP: require-corp</span>
      <span class="badge">Zero-Egress R2 Packs: packs.wishsmith.ai</span>
    </div>
    <h1>Cross-Origin Isolated WebGL2, Arcade &amp; STEM Console</h1>
    <p class="subtitle">
      Play 8 clean-room worlds right in your browser — WebGL2 <code>#version 300 es</code> 3D flight, isometric voxel building, drift kart racing, local 1P/2P couch co-op, physics contraptions, and K–8 STEM &amp; bilingual reading labs backed by signed R2 packs from <code>${packsOrigin}</code> with <code>\$0.00</code> egress.
    </p>
  </header>

  <main>
    <section class="wing" id="playable-deck" aria-label="Playable 8-World Arcade and STEM Deck">
      <div class="wing-header">
        <h2>Interactive 8-World Playable Deck</h2>
        <span class="wing-tag">Zero Login · Zero Trackers · Procedural WebAudio · #r= Remix</span>
      </div>

      <div class="play-selector-strip" role="group" aria-label="Select Playable World">
${worldPills}
      </div>

      <div class="play-hud-bar">
        <div class="play-hud-meta">
          <h3 class="play-hud-title" id="play-hud-title">${escapeHtml(first.title)}</h3>
          <div class="play-hud-stats">
            <span id="play-hud-score">Ready — Click canvas or press keys to play</span>
            <span id="play-hud-sub">${escapeHtml(first.mode)}</span>
          </div>
        </div>
        <div class="play-hud-actions">
          <button type="button" id="btn-play-audio" aria-pressed="false">&#9835; Sound</button>
          <button type="button" id="btn-play-coop" aria-pressed="false">1P / 2P Co-Op</button>
          <button type="button" id="btn-play-reset">Reset World</button>
          <button type="button" id="btn-play-remix">Copy #r= Remix Link</button>
        </div>
      </div>

      <div class="play-viewport-wrap">
        <canvas id="play-webgl2-canvas" class="console-viewport" width="960" height="540" aria-label="WebGL2 3D Viewport"></canvas>
        <canvas id="play-arcade-canvas" class="console-viewport" width="960" height="540" aria-label="Interactive Arcade &amp; STEM Canvas" hidden></canvas>
      </div>

      <div class="play-pad-bar" aria-label="On-Screen Controls">
        <div class="play-pad-group">
          <button type="button" class="play-pad-btn" data-pad-key="ArrowLeft" aria-label="Left">&larr; Left</button>
          <button type="button" class="play-pad-btn" data-pad-key="ArrowUp" aria-label="Up">&uarr; Up</button>
          <button type="button" class="play-pad-btn" data-pad-key="ArrowDown" aria-label="Down">&darr; Down</button>
          <button type="button" class="play-pad-btn" data-pad-key="ArrowRight" aria-label="Right">&rarr; Right</button>
        </div>
        <div class="play-controls-hint" id="play-controls-hint">${escapeHtml(first.controlsHint)}</div>
        <div class="play-pad-group">
          <button type="button" class="play-pad-btn primary" data-pad-key="Space">Action / Space</button>
          <button type="button" class="play-pad-btn" data-pad-key="KeyQ">Secondary / Undo</button>
        </div>
      </div>
      <div class="play-remix-banner" id="play-remix-status" aria-live="polite"></div>
    </section>

    <section class="wing" id="runtime-telemetry">
      <div class="wing-header">
        <h2>Runtime &amp; Edge Isolation Telemetry</h2>
        <span class="wing-tag">Safari/WebKit + Chromium SharedArrayBuffer &amp; WSH1 R2 Pack Verification</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Live Browser Security &amp; Streaming Checks</h3>
          <table>
            <tbody>
              <tr><th>Cross-Origin Isolated</th><td id="status-coi">Checking...</td></tr>
              <tr><th>SharedArrayBuffer</th><td id="status-sab">Checking...</td></tr>
              <tr><th>WebAssembly Engine</th><td id="status-wasm">Checking...</td></tr>
              <tr><th>WebGL2 Pipeline</th><td id="status-webgl2">Checking...</td></tr>
              <tr><th>R2 Pack CDN (HTTP 206)</th><td id="status-r2">Checking...</td></tr>
              <tr><th>R2 WSH1 Pack Catalog</th><td id="status-r2-catalog">Checking...</td></tr>
              <tr><th>COPPA Hardware Lock</th><td class="status-ok">microphone=(), camera=(), geolocation=()</td></tr>
            </tbody>
          </table>
          <div class="controls">
            <button type="button" id="btn-probe-packs">Re-Probe R2 HTTP 206 Range</button>
            <a class="btn-link" href="/disclosures/PROVENANCE.json">Inspect WSH1 Provenance</a>
          </div>
        </div>
        <div class="card">
          <h3>Live R2 Byte-Range &amp; Pack Telemetry Log</h3>
          <p>Verifies <code>COEP: require-corp</code> CORS streaming from <code>${packsOrigin}</code>, HTTP <code>206</code> partial byte-range requests, and <code>WSH1</code> (<code>Ed25519 + ML-DSA-65</code>) signed catalog metadata.</p>
          <pre class="readout" id="packs-probe-log">Waiting for R2 HTTP 206 byte-range probe...</pre>
        </div>
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/play/arcade_worlds.js" defer></script>
  <script src="/assets/play/console.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
