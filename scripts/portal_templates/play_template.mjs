// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Upgraded 3D WebGL2 Virtual Console template & flagship 8-world metadata for https://wishsmith.ai/play/.

export const PLAYABLE_WORLDS_META = [
  {
    slug: 'lantern_fox_reading_town',
    aliases: ['bramble_isles_harbor_3d'],
    title: 'Bramble Isles: Lantern Harbor Co-Op 3D',
    shortTitle: 'Lantern Harbor 3D',
    category: 'Hero 3D Co-Op · EN/ES',
    mode: 'Three.js WebGL2 + Godot 4.4.1 WASM',
    engine: 'three-webgl2',
    players: '1P / 2P Co-Op · Bilingual K-3',
    summary: 'Explore the 3D sunlit harbor with the Lantern Fox, light bilingual EN/ES (tú) beacon piers, or launch the live Godot 4.4.1 WASM slice.',
    controlsHint: 'WASD / Arrows move · Click beacon or Space light · Q flip EN ↔ ES (tú)'
  },
  {
    slug: 'skybridge_ik_mech_3d',
    aliases: [],
    title: 'Skybridge IK Mech & Coral Glider 3D',
    shortTitle: 'Skybridge Mech 3D',
    category: '3D WebGL2 Flight',
    mode: 'Three.js WebGL2 · Coral Canyon',
    engine: 'three-webgl2',
    players: '1P Flight · Gamepad',
    summary: 'Pilot an articulated 3D glider mech across sunlit coral skybridges, weave through luminous beacon rings, and fire turbo boost.',
    controlsHint: 'WASD / Arrows steer · Space Boost · Click rings to lock'
  },
  {
    slug: 'canyon_drift_kart',
    aliases: [],
    title: 'Canyon Drift Turbo Kart 3D',
    shortTitle: 'Canyon Drift 3D',
    category: '3D Arcade Racing',
    mode: '3-Lap Circuit · Boost Pads',
    engine: 'three-webgl2',
    players: '1P vs AI · Gamepad',
    summary: 'Carve 3D red-rock canyon hairpins, nail cyan turbo pads, drift-boost past rival karts, and clock a 3-lap podium finish.',
    controlsHint: 'W/Up accelerate · A/D steer · Space drift-boost'
  },
  {
    slug: 'castle_fortress_voxel',
    aliases: [],
    title: 'Castle Fortress 3D Voxel Architect',
    shortTitle: 'Voxel Fortress 3D',
    category: '3D Voxel Sandbox',
    mode: '3D Orbit Camera · 4 Materials',
    engine: 'three-webgl2',
    players: '1P Sandbox · #r= Share',
    summary: 'Construct a multi-story 3D castle fortress with PBR Timber, Stone, Emerald, and Lantern Gold voxels, orbit camera, and undo stack.',
    controlsHint: 'Click or WASD + Space build · Q remove · 1-4 material · Z undo'
  },
  {
    slug: 'clockwork_domino_foundry',
    aliases: [],
    title: 'Clockwork Domino & Marble Foundry 3D',
    shortTitle: 'Clockwork Domino 3D',
    category: '3D Physics Contraption',
    mode: '4 Blueprints · Golden Bell',
    engine: 'three-webgl2',
    players: '1P · Click / Keys / Seed Share',
    summary: 'Place carved 3D dominoes, brass spring bumpers, and ramps on the hardwood workbench, then release the marble to ring the Golden Bell.',
    controlsHint: 'Click workbench or WASD+Space place · 1-3 piece · Enter topple'
  },
  {
    slug: 'starlight_coop_joust',
    aliases: [],
    title: 'Starlight Tether Co-Op Arena 3D',
    shortTitle: 'Starlight Tether 3D',
    category: '3D Co-Op Arena',
    mode: '5 Waves · Prism Golem Boss',
    engine: 'three-webgl2',
    players: '1P + Buddy AI / 2P Co-Op · Gamepad',
    summary: 'Stretch a glowing 3D catenary starlight tether between Knight and Mage to clothesline shadow wisps off the crystal sky-platform.',
    controlsHint: 'P1 WASD · P2 Arrows (2P) or Buddy AI · Space Tether Pulse'
  },
  {
    slug: 'math_quarry_fractions',
    aliases: [],
    title: 'Math Quarry 3D Bridge Engineer',
    shortTitle: 'Math Quarry 3D',
    category: '3D STEM Engineering',
    mode: '3 Stages · Laser Fraction Ruler',
    engine: 'three-webgl2',
    players: '1P · Grades 2-6 Math',
    summary: 'Lower crystal-inlaid 3D stone fraction beams via steel gantry crane to match the quarry gorge and drive the dump truck safely across.',
    controlsHint: 'Click fraction pill or 1-6 add · H Laser Ruler · Space Drive'
  },
  {
    slug: 'biology_food_web_lab',
    aliases: [],
    title: 'Reef & Meadow 3D Living Ecosystem',
    shortTitle: 'Reef & Meadow 3D',
    category: '3D Living Ecosystem',
    mode: '3 Missions · Lotka-Volterra Sim',
    engine: 'three-webgl2',
    players: '1P · Grades 3-8 Ecology',
    summary: 'Guide a living 3D coral reef & oak meadow terrarium with boids fish, sea turtles, and swaying kelp into 3-tier ecological balance.',
    controlsHint: 'Arrows Sun/Nutrients · Click seed · Q Morph Reef ↔ Meadow'
  }
];

export function renderPlayHtml(cfg, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, renderKnowledgeGraphJsonLd, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const canonicalOrigin = escapeHtml(cfg.canonicalOrigin);
  const packsOrigin = escapeHtml(cfg.packsCdnOrigin);
  const playTitle = `Play 3D Virtual Console — ${cfg.entityName}`;
  const playDesc = `Play 8 hardware-accelerated Three.js WebGL2 3D worlds and the Godot 4.4.1 WASM Bramble Isles slice directly in your browser — 100% free, zero ads, zero tracking.`;
  const iconTags = typeof renderBrandIcons === 'function' ? renderBrandIcons(cfg) : '';
  const socialTags = typeof renderSocialMetaTags === 'function'
    ? renderSocialMetaTags(cfg, {
        title: playTitle,
        description: playDesc,
        urlPath: '/play/',
        imageAlt: `${cfg.entityName} — 3D WebGL2 & Godot 4.4.1 WASM Playable Console`
      })
    : '';
  const jsonLdTag = typeof renderKnowledgeGraphJsonLd === 'function'
    ? renderKnowledgeGraphJsonLd(cfg, PLAYABLE_WORLDS_META)
    : '';

  const worldPills = PLAYABLE_WORLDS_META.map((w, idx) => {
    const activeCls = idx === 0 ? 'play-pill is-active' : 'play-pill';
    const pressed = idx === 0 ? 'true' : 'false';
    return `          <button type="button" class="${activeCls}" data-game-slug="${escapeHtml(w.slug)}" aria-pressed="${pressed}">
            <span class="play-pill-cat">${escapeHtml(w.category)}</span>
            <span class="play-pill-title">${escapeHtml(w.shortTitle)}</span>
          </button>`;
  }).join('\n');

  const first = PLAYABLE_WORLDS_META[0];

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${e} Cross-Origin Isolated Three.js WebGL2 3D &amp; Godot 4.4.1 WASM Playable Virtual Console powered by zero-egress R2 packs." />
  <link rel="canonical" href="${canonicalOrigin}/play/" />
  <title>Play 3D Virtual Console — ${e}</title>
${iconTags}
${socialTags}
${jsonLdTag}
  <link rel="stylesheet" href="/assets/home/styles.css" />
  <style>
    .play-selector-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(144px, 1fr));
      gap: 0.48rem;
      margin-bottom: 0.85rem;
    }
    .play-pill {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.14rem;
      text-align: left;
      padding: 0.48rem 0.66rem;
      border-radius: 10px;
      background: var(--panel-alt);
      border: 1px solid var(--border);
      color: var(--fg);
      cursor: pointer;
      white-space: normal;
      overflow-wrap: anywhere;
      min-width: 0;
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
      box-shadow: 0 0 0 1px rgba(246, 201, 93, 0.38);
    }
    .play-pill-cat {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.67rem;
      color: var(--mint);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .play-pill-title {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--fg);
      line-height: 1.24;
    }
    .play-pill.is-active .play-pill-title {
      color: var(--gold);
    }

    .play-hud-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.65rem;
      padding: 0.7rem 0.9rem;
      background: #0d152a;
      border: 1px solid var(--border);
      border-radius: 11px 11px 0 0;
      border-bottom: 1px solid rgba(42, 58, 100, 0.65);
    }
    .play-hud-meta {
      display: flex;
      flex-direction: column;
      gap: 0.22rem;
      min-width: 0;
      flex: 1 1 280px;
    }
    .play-hud-title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
    }
    .play-hud-title {
      margin: 0;
      font-size: 1rem;
      color: var(--gold);
      font-weight: 700;
    }
    .play-hud-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 0.55rem;
      align-items: baseline;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.79rem;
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
      gap: 0.4rem;
      align-items: center;
    }
    .play-hud-actions button {
      padding: 0.36rem 0.68rem;
      font-size: 0.78rem;
      white-space: normal;
    }
    .play-hud-actions button.is-on {
      border-color: var(--mint);
      color: var(--mint);
      background: #143642;
    }

    .play-toolbar-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0.85rem;
      background: #111b36;
      border-left: 1px solid var(--border);
      border-right: 1px solid var(--border);
    }
    .play-toolbar-row[hidden] {
      display: none !important;
    }
    .play-chip-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      min-width: 0;
    }
    .play-chip-group[hidden] {
      display: none !important;
    }
    .play-swatch-btn,
    .play-action-btn {
      padding: 0.34rem 0.68rem;
      font-size: 0.78rem;
      border-radius: 999px;
      line-height: 1.2;
      white-space: normal;
      max-width: 100%;
    }
    .play-swatch-btn.is-selected {
      border-color: var(--gold);
      background: rgba(246, 201, 93, 0.2);
      color: var(--gold);
    }
    .play-swatch-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
      flex: 0 0 10px;
      border: 1px solid rgba(255, 255, 255, 0.4);
    }
    .play-action-btn.primary {
      background: linear-gradient(135deg, #274885, #1e3a6e);
      border-color: var(--cyan);
      color: var(--fg);
    }

    .play-viewport-wrap {
      position: relative;
      width: 100%;
      background: #070c18;
      border: 1px solid var(--border);
      border-radius: 0 0 11px 11px;
      overflow: hidden;
    }
    #play-stage-container {
      position: relative;
      width: 100%;
    }
    #play-stage-container canvas.console-viewport {
      border: none;
      border-radius: 0;
      touch-action: none;
      cursor: crosshair;
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
    }

    .play-victory-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      background: rgba(7, 12, 24, 0.78);
      backdrop-filter: blur(6px);
      z-index: 12;
    }
    .play-victory-overlay[hidden] {
      display: none !important;
    }
    .play-victory-card {
      width: min(440px, 100%);
      background: linear-gradient(155deg, #1b2a52, #0f172e);
      border: 1px solid var(--gold);
      border-radius: 14px;
      padding: 1.25rem 1.35rem;
      text-align: center;
      box-shadow: 0 20px 44px rgba(0, 0, 0, 0.55);
    }
    .victory-stars {
      font-size: 1.9rem;
      letter-spacing: 0.25rem;
      color: var(--gold);
      margin-bottom: 0.35rem;
    }
    .play-victory-card h4 {
      margin: 0 0 0.35rem;
      font-size: 1.15rem;
      color: var(--fg);
    }
    .play-victory-card p {
      margin: 0 0 0.9rem;
      font-size: 0.86rem;
      color: var(--muted);
    }
    .play-victory-btns {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
    }

    .play-godot-bar {
      position: absolute;
      left: 0.75rem;
      right: 0.75rem;
      bottom: 0.75rem;
      z-index: 14;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
      padding: 0.6rem 0.85rem;
      background: rgba(11, 18, 36, 0.92);
      border: 1px solid var(--cyan);
      border-radius: 10px;
    }
    .play-godot-bar[hidden] {
      display: none !important;
    }
    .godot-progress-wrap {
      flex: 1 1 220px;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }
    .godot-progress-track {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: #1d2c54;
      overflow: hidden;
    }
    #godot-progress-fill {
      width: 8%;
      height: 100%;
      background: linear-gradient(90deg, var(--cyan), var(--gold));
      transition: width 0.2s ease;
    }
    #godot-progress-label {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.76rem;
      color: var(--cyan);
    }

    .play-pad-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.65rem;
      margin-top: 0.7rem;
      padding: 0.62rem 0.85rem;
      background: var(--panel-alt);
      border: 1px solid var(--border);
      border-radius: 10px;
    }
    .play-stick-wrap {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    #virtual-stick-zone {
      position: relative;
      width: 68px;
      height: 68px;
      border-radius: 50%;
      background: radial-gradient(circle, #1e315c 0%, #0f1a36 78%);
      border: 1px solid var(--border);
      touch-action: none;
      user-select: none;
      cursor: grab;
      flex: 0 0 68px;
    }
    #virtual-stick-zone:active {
      cursor: grabbing;
      border-color: var(--cyan);
    }
    #virtual-stick-knob {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 28px;
      height: 28px;
      margin: -14px 0 0 -14px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--cyan), #38bdf8);
      box-shadow: 0 0 12px rgba(110, 231, 249, 0.45);
      pointer-events: none;
    }
    .play-pad-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.38rem;
      align-items: center;
    }
    .play-pad-btn {
      padding: 0.38rem 0.7rem;
      justify-content: center;
      font-weight: 700;
      font-size: 0.8rem;
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
    }
    .play-pad-btn.primary {
      background: #274175;
      border-color: var(--cyan);
      color: var(--fg);
    }
    .play-controls-hint {
      font-size: 0.78rem;
      color: var(--muted);
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      flex: 1 1 200px;
      text-align: center;
    }
    .play-remix-banner {
      margin-top: 0.5rem;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.77rem;
      color: var(--cyan);
      min-height: 1.15rem;
      overflow-wrap: anywhere;
    }
    body.is-calm-mode * {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
    }
  </style>
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'play')}
    <div class="badge-row">
      <span class="badge gold">${e} · 3D Playable Virtual Console</span>
      <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      <span class="badge">8 Full Three.js WebGL2 3D Worlds · 60 FPS</span>
      <span class="badge">COOP: same-origin · COEP: require-corp</span>
      <span class="badge">Zero-Egress R2 Packs: packs.wishsmith.ai</span>
    </div>
    <h1>Cross-Origin Isolated 3D WebGL2, Co-Op &amp; STEM Console</h1>
    <p class="subtitle">
      Play 8 real-time Three.js WebGL2 PBR 3D worlds right in your browser — anchored by <strong>Bramble Isles: Lantern Harbor Co-Op 3D</strong> (with 1-click live Godot 4.4.1 WASM slice), coral skybridge flight, canyon drift karting, 3D voxel castles, clockwork dominoes, starlight co-op tether, and K–8 math &amp; ecology labs backed by <code>${packsOrigin}</code> at <code>\$0.00</code> egress.
    </p>
  </header>

  <main>
    <section class="wing" id="playable-deck" aria-label="Playable 8-World 3D Arcade and STEM Deck">
      <div class="wing-header">
        <h2>Interactive 8-World 3D Playable Deck</h2>
        <span class="wing-tag">Zero Login · Zero Trackers · Procedural WebAudio · Gamepad &amp; Touch · #r= Remix</span>
      </div>

      <div class="play-selector-strip" role="group" aria-label="Select Playable 3D World">
${worldPills}
      </div>

      <div class="play-hud-bar">
        <div class="play-hud-meta">
          <div class="play-hud-title-row">
            <h3 class="play-hud-title" id="play-hud-title">${escapeHtml(first.title)}</h3>
            <span class="badge" id="play-stage-badge">Stage 1 / 3</span>
            <span class="badge gold" id="play-medal-badge">&#9734;&#9734;&#9734;</span>
          </div>
          <div class="play-hud-stats">
            <span id="play-hud-score">Ready — Click 3D stage or press keys to play</span>
            <span id="play-hud-sub">${escapeHtml(first.mode)}</span>
          </div>
        </div>
        <div class="play-hud-actions">
          <button type="button" id="btn-play-audio" aria-pressed="false">&#9835; Sound</button>
          <button type="button" id="btn-play-coop" aria-pressed="false">1P / 2P</button>
          <button type="button" id="btn-play-comfort" aria-pressed="false">Calm Mode</button>
          <button type="button" id="btn-play-reset">Reset</button>
          <button type="button" id="btn-play-remix">Share #r=</button>
          <span class="badge" id="play-gamepad-pill">Gamepad: Ready</span>
        </div>
      </div>

      <div class="play-toolbar-row" id="play-toolbar-row">
        <div class="play-chip-group" id="play-materials-bar" role="group" aria-label="World Materials" hidden></div>
        <div class="play-chip-group" id="play-actions-bar" role="group" aria-label="World Actions"></div>
      </div>

      <div class="play-viewport-wrap">
        <div id="play-stage-container">
          <canvas id="play-webgl2-canvas" class="console-viewport" width="960" height="540" aria-label="Three.js WebGL2 3D Viewport"></canvas>
          <div class="play-victory-overlay" id="play-victory-overlay" role="dialog" aria-modal="false" aria-labelledby="victory-title" hidden>
            <div class="play-victory-card">
              <div class="victory-stars" id="victory-stars">&#9733;&#9733;&#9733;</div>
              <h4 id="victory-title">Stage Complete!</h4>
              <p id="victory-summary">Great work! Ready for the next stage?</p>
              <div class="play-victory-btns">
                <button type="button" class="btn-primary" id="btn-victory-next">Next Stage &rarr;</button>
                <button type="button" id="btn-victory-replay">Replay</button>
              </div>
            </div>
          </div>
          <div class="play-godot-bar" id="play-godot-bar" hidden>
            <div class="godot-progress-wrap">
              <span id="godot-progress-label">Streaming Godot 4.4.1 WASM from packs.wishsmith.ai...</span>
              <div class="godot-progress-track"><div id="godot-progress-fill"></div></div>
            </div>
            <button type="button" id="btn-return-threejs">Return to Three.js 3D</button>
          </div>
        </div>
      </div>

      <div class="play-pad-bar" aria-label="Touch Thumbstick and Tactile Controls">
        <div class="play-stick-wrap">
          <div id="virtual-stick-zone" role="slider" aria-label="Virtual Thumbstick" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0" tabindex="0">
            <div id="virtual-stick-knob"></div>
          </div>
          <div class="play-pad-group">
            <button type="button" class="play-pad-btn" data-pad-key="ArrowLeft" aria-label="Left">&larr;</button>
            <button type="button" class="play-pad-btn" data-pad-key="ArrowUp" aria-label="Up">&uarr;</button>
            <button type="button" class="play-pad-btn" data-pad-key="ArrowDown" aria-label="Down">&darr;</button>
            <button type="button" class="play-pad-btn" data-pad-key="ArrowRight" aria-label="Right">&rarr;</button>
          </div>
        </div>
        <div class="play-controls-hint" id="play-controls-hint">${escapeHtml(first.controlsHint)}</div>
        <div class="play-pad-group">
          <button type="button" class="play-pad-btn primary" data-pad-key="Space">Action</button>
          <button type="button" class="play-pad-btn" data-pad-key="KeyQ">Alt / Undo</button>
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
  <script type="module" src="/assets/play/arcade_worlds.js"></script>
  <script src="/assets/play/console.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
