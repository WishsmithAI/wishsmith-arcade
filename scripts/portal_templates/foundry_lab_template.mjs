// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Private Gated Foundry Lab Console template for /foundry-lab/index.html:
//   - 3-Slot Console Memory Card UI bar (Slot 1/2/3 selector, Save, Export .wsh, Import .wsh, Hardcore Relic toggle)
//   - Calm Sensory (-23 LUFS) toggle & Bilingual Core-Word AAC Dock toggle
//   - USB / Bluetooth Gamepad status badge
//   - 4 Historical Era Shelves (Era I 1994, Era II 2002, Era III 2015, Era IV 2026) with upfront Free-Forever / Pass badges
//   - Strict CSP external scripts (wishsmith_cold_boot_v1.js, wsh_provenance_inspector.js, parental_gate_and_pass.js)

export const FLAGSHIP_KERNELS_META = [
  {
    id: 'G01',
    slug: 'voxel_frontier_ps2',
    title: 'Voxel Realms: Five Shrines',
    shortTitle: 'Voxel Realms',
    era: 'Era III · 2015 HD PBR',
    accessBadge: 'FREE FOREVER • FULL GAME',
    isFree: true,
    category: 'G01 · 2015 HD PBR Voxel',
    mode: 'WebGL2 + Rapier3D · Binary Greedy Worker',
    controlsHint: 'WASD Move · Space Jump · Click Mine/Place · 1-4 Tier · E Craft · M Save Slot',
  },
  {
    id: 'G07',
    slug: 'bramble_warp_hub_ps1',
    title: 'Bramble Warp-Hub Odyssey',
    shortTitle: 'Bramble Odyssey',
    era: 'Era II · 2002 6th-Gen',
    accessBadge: 'FREE FOREVER • FULL GAME',
    isFree: true,
    category: 'G07 · 2002 6th-Gen Platformer',
    mode: 'WebGL2 + Rapier3D · Cel-Shaded 25-Stage Warp Hub',
    controlsHint: 'WASD Move · Space Jump (110ms Coyote) · E/Click Spin · Shift Slide · 1-5 Warp',
  },
  {
    id: 'G19',
    slug: 'skybridge_ace_wing_ps2',
    title: 'Skybridge Ace Wing',
    shortTitle: 'Skybridge Ace Wing',
    era: 'Era II · 2002 6th-Gen',
    accessBadge: 'STAGE 1 FREE • FULL CAMPAIGN IN PASS',
    isFree: false,
    category: 'G19 · 120Hz 4-Force Flight',
    mode: 'WebGL2 Drag-Polar · 4 Aircraft · 20 Sorties',
    controlsHint: 'W/S Pitch · A/D Bank-Yaw · Shift Throttle · Space Boost · C Cockpit Cam',
  },
  {
    id: 'G20',
    slug: 'calm_aac_discovery_island',
    title: 'Whisperwood Sound, Sand & Story Garden',
    shortTitle: 'Whisperwood Garden',
    era: 'Era IV · 2026 Splat & Sensory',
    accessBadge: 'FREE FOREVER • FULL GAME',
    isFree: true,
    category: 'G20 · -23 LUFS · EN/ES AAC',
    mode: 'Pink-Noise Worklet · Pentatonic Chimes · Core-Word AAC',
    controlsHint: 'Click / Tap Tiles or Sanctuary Props · Q Flip EN/ES (tú) · Zero Pressure',
  },
];

export const FOUR_ERA_SHELVES = [
  {
    id: 'era_1_1994',
    label: 'Era I · 1994 32-Bit Polygon (2 Free · 3 Pass)',
    games: [
      { id: 'G12', slug: 'sunset_circuit_kart_3d', shortTitle: "Sunset Circuit '94", badge: 'FREE FOREVER', free: true },
      { id: 'G08', slug: 'ember_crypt_lockkey_3d', shortTitle: "Ember Crypt '93", badge: 'FREE FOREVER', free: true },
      { id: 'G03', slug: 'prism_arena_blaster_3d', shortTitle: "Prism Blaster '95", badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G13', slug: 'turbo_mech_arena_sports_3d', shortTitle: "Mech Bowl '96", badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G16', slug: 'spotlight_rhythm_stage_3d', shortTitle: "Spotlight '95", badge: 'STAGE 1 FREE • PASS', free: false },
    ],
  },
  {
    id: 'era_2_2002',
    label: 'Era II · 2002 6th-Gen Shader (2 Free · 3 Pass)',
    games: [
      { id: 'G07', slug: 'bramble_warp_hub_ps1', shortTitle: 'Bramble Odyssey', badge: 'FREE FOREVER', free: true },
      { id: 'G04', slug: 'tether_duo_foundry_3d', shortTitle: 'Tether Duo Co-Op', badge: 'FREE FOREVER', free: true },
      { id: 'G19', slug: 'skybridge_ace_wing_ps2', shortTitle: 'Skybridge Ace Wing', badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G05', slug: 'starling_sanctuary_pets_3d', shortTitle: 'Starling Resort', badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G15', slug: 'runic_tabletop_deck_3d', shortTitle: 'Runic Gambit', badge: 'STAGE 1 FREE • PASS', free: false },
    ],
  },
  {
    id: 'era_3_2015',
    label: 'Era III · 2015 HD Indie PBR (2 Free · 3 Pass)',
    games: [
      { id: 'G01', slug: 'voxel_frontier_ps2', shortTitle: 'Voxel Realms', badge: 'FREE FOREVER', free: true },
      { id: 'G02', slug: 'sunmeadow_cozy_village_3d', shortTitle: 'Sunmeadow Town', badge: 'FREE FOREVER', free: true },
      { id: 'G11', slug: 'bastion_lane_defense_3d', shortTitle: 'Bastion Defense', badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G09', slug: 'starfall_horde_survivor_3d', shortTitle: 'Starfall Survivor', badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G10', slug: 'gearworks_factory_belt_3d', shortTitle: 'Gearworks Foundry', badge: 'STAGE 1 FREE • PASS', free: false },
    ],
  },
  {
    id: 'era_4_2026',
    label: 'Era IV · 2026 Next-Gen Splat & Sensory (2 Free · 3 Pass)',
    games: [
      { id: 'G20', slug: 'calm_aac_discovery_island', shortTitle: 'Whisperwood Garden', badge: 'FREE FOREVER', free: true },
      { id: 'G14', slug: 'solaris_colony_builder_3d', shortTitle: 'Solaris Sanctuary', badge: 'FREE FOREVER', free: true },
      { id: 'G18', slug: 'clocktower_stealth_mystery_3d', shortTitle: 'Clocktower Mystery', badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G17', slug: 'portal_vault_sokoban_3d', shortTitle: 'Portal Vault', badge: 'STAGE 1 FREE • PASS', free: false },
      { id: 'G06', slug: 'hearthside_kitchen_tycoon_3d', shortTitle: 'Hearthside Bistro', badge: 'STAGE 1 FREE • PASS', free: false },
    ],
  },
];

export const GENRE_16_BENCH_META = [
  { slug: 'sunmeadow_cozy_village_3d', shortTitle: 'Sunmeadow Farm', category: 'G02 · FREE FOREVER' },
  { slug: 'prism_arena_blaster_3d', shortTitle: 'Prism Blaster', category: 'G03 · STAGE 1 FREE' },
  { slug: 'tether_duo_foundry_3d', shortTitle: 'Tether Duo 3D', category: 'G04 · FREE FOREVER' },
  { slug: 'starling_sanctuary_pets_3d', shortTitle: 'Starling Pets', category: 'G05 · STAGE 1 FREE' },
  { slug: 'hearthside_kitchen_tycoon_3d', shortTitle: 'Hearthside Kitchen', category: 'G06 · STAGE 1 FREE' },
  { slug: 'ember_crypt_lockkey_3d', shortTitle: 'Ember Crypt', category: 'G08 · FREE FOREVER' },
  { slug: 'starfall_horde_survivor_3d', shortTitle: 'Starfall Survivor', category: 'G09 · STAGE 1 FREE' },
  { slug: 'gearworks_factory_belt_3d', shortTitle: 'Gearworks Factory', category: 'G10 · STAGE 1 FREE' },
  { slug: 'bastion_lane_defense_3d', shortTitle: 'Bastion Defense', category: 'G11 · STAGE 1 FREE' },
  { slug: 'sunset_circuit_kart_3d', shortTitle: 'Sunset Kart 3D', category: 'G12 · FREE FOREVER' },
  { slug: 'turbo_mech_arena_sports_3d', shortTitle: 'Turbo Mech Sports', category: 'G13 · STAGE 1 FREE' },
  { slug: 'solaris_colony_builder_3d', shortTitle: 'Solaris Colony', category: 'G14 · FREE FOREVER' },
  { slug: 'runic_tabletop_deck_3d', shortTitle: 'Runic Deck Grid', category: 'G15 · STAGE 1 FREE' },
  { slug: 'spotlight_rhythm_stage_3d', shortTitle: 'Spotlight Rhythm', category: 'G16 · STAGE 1 FREE' },
  { slug: 'portal_vault_sokoban_3d', shortTitle: 'Portal Vault', category: 'G17 · STAGE 1 FREE' },
  { slug: 'clocktower_stealth_mystery_3d', shortTitle: 'Clocktower Mystery', category: 'G18 · STAGE 1 FREE' },
];

export const LEGACY_BENCH_META = [
  { slug: 'lantern_fox_reading_town', shortTitle: 'Lantern Harbor 3D', category: 'Legacy Bench · Co-Op' },
  { slug: 'skybridge_ik_mech_3d', shortTitle: 'Skybridge Mech 3D', category: 'Legacy Bench · Flight' },
  { slug: 'canyon_drift_kart', shortTitle: 'Canyon Drift 3D', category: 'Legacy Bench · Racing' },
  { slug: 'castle_fortress_voxel', shortTitle: 'Voxel Fortress 3D', category: 'Legacy Bench · Voxel' },
  { slug: 'clockwork_domino_foundry', shortTitle: 'Clockwork Domino 3D', category: 'Legacy Bench · Physics' },
  { slug: 'starlight_coop_joust', shortTitle: 'Starlight Tether 3D', category: 'Legacy Bench · Arena' },
  { slug: 'math_quarry_fractions', shortTitle: 'Math Quarry 3D', category: 'Legacy Bench · STEM' },
  { slug: 'biology_food_web_lab', shortTitle: 'Reef & Meadow 3D', category: 'Legacy Bench · Ecology' },
];

const AAC_CORE_WORDS = [
  { id: 'more', en: 'More', es: 'Más', icon: '+' },
  { id: 'go', en: 'Go', es: 'Ir', icon: '▶' },
  { id: 'stop', en: 'Stop', es: 'Parar', icon: '■' },
  { id: 'help', en: 'Help', es: 'Ayuda', icon: '★' },
  { id: 'build', en: 'Build', es: 'Construir', icon: '▲' },
  { id: 'jump', en: 'Jump', es: 'Saltar', icon: '↑' },
  { id: 'fly', en: 'Fly', es: 'Volar', icon: '✈' },
  { id: 'calm', en: 'Calm', es: 'Calma', icon: '◌' },
];

export function renderFoundryLabHtml(cfg, helpers) {
  const { renderFooter, renderBrandIcons, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const packsOrigin = escapeHtml(String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, ''));
  const logoPath = String(cfg.brandLogoPath || '/brand/wishsmith_mark_512.png');
  const logoUrl = `${packsOrigin}${escapeHtml(logoPath.startsWith('/') ? logoPath : '/' + logoPath)}`;
  const iconTags = typeof renderBrandIcons === 'function' ? renderBrandIcons(cfg) : '';

  const flagshipTabs = FLAGSHIP_KERNELS_META.map((k, idx) => {
    const activeCls = idx === 0 ? 'play-pill flagship-pill is-active' : 'play-pill flagship-pill';
    const pressed = idx === 0 ? 'true' : 'false';
    return `          <button type="button" class="${activeCls}" data-game-slug="${escapeHtml(k.slug)}" data-game-id="${escapeHtml(k.id)}" aria-pressed="${pressed}">
            <span class="play-pill-cat">${escapeHtml(k.category)}</span>
            <span class="play-pill-title">${escapeHtml(k.shortTitle)}</span>
            <span class="play-pill-tier ${k.isFree ? 'tier-free' : 'tier-pass'}">${escapeHtml(k.accessBadge)}</span>
          </button>`;
  }).join('\n');

  const eraShelvesHtml = FOUR_ERA_SHELVES.map(
    (shelf) => `        <div class="era-shelf-block" data-era-id="${escapeHtml(shelf.id)}">
          <div class="era-shelf-title">${escapeHtml(shelf.label)}</div>
          <div class="legacy-bench-grid" role="group" aria-label="${escapeHtml(shelf.label)}">
${shelf.games
  .map(
    (g) => `            <button type="button" class="play-pill legacy-pill" data-game-slug="${escapeHtml(g.slug)}" data-game-id="${escapeHtml(g.id)}" aria-pressed="false">
              <span class="play-pill-cat">${escapeHtml(g.id)} · ${escapeHtml(g.badge)}</span>
              <span class="play-pill-title">${escapeHtml(g.shortTitle)}</span>
            </button>`
  )
  .join('\n')}
          </div>
        </div>`
  ).join('\n');

  const legacyPills = LEGACY_BENCH_META.map(
    (w) => `          <button type="button" class="play-pill legacy-pill" data-game-slug="${escapeHtml(w.slug)}" aria-pressed="false">
            <span class="play-pill-cat">${escapeHtml(w.category)}</span>
            <span class="play-pill-title">${escapeHtml(w.shortTitle)}</span>
          </button>`
  ).join('\n');

  const aacTiles = AAC_CORE_WORDS.map(
    (t) =>
      `          <button type="button" class="aac-tile" data-aac-word="${escapeHtml(t.id)}" data-aac-en="${escapeHtml(t.en)}" data-aac-es="${escapeHtml(t.es)}"><span class="aac-icon" aria-hidden="true">${t.icon}</span><span class="aac-en">${escapeHtml(t.en)}</span><span class="aac-es">${escapeHtml(t.es)}</span></button>`
  ).join('\n');

  const first = FLAGSHIP_KERNELS_META[0];

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${e} Private Console Foundry Playtest Lab — 4-Era Flagship 3D Kernels (1994 to 2026), 3-Slot Memory Card, Calm Sensory -23 LUFS &amp; Bilingual AAC." />
  <title>Foundry Lab Console — ${e}</title>
${iconTags}
  <link rel="stylesheet" href="/assets/home/styles.css" />
  <style>
    .mc-bar {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 0.65rem; padding: 0.72rem 0.9rem; margin-bottom: 0.85rem;
      background: linear-gradient(145deg, #132042 0%, #0d162e 100%);
      border: 1px solid #35508e; border-radius: 12px;
    }
    .mc-group { display: flex; flex-wrap: wrap; align-items: center; gap: 0.42rem; }
    .mc-slot-btn {
      padding: 0.36rem 0.72rem; border-radius: 8px; font-size: 0.78rem; font-weight: 700;
      border: 1px solid var(--border); background: #101933; color: var(--fg); cursor: pointer;
    }
    .mc-slot-btn.is-active {
      border-color: var(--gold); color: var(--gold); background: rgba(246, 201, 93, 0.16);
      box-shadow: 0 0 0 1px rgba(246, 201, 93, 0.35);
    }
    .mc-meta {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.76rem; color: var(--cyan);
    }
    .mc-npc-strip {
      width: 100%; padding-top: 0.45rem; border-top: 1px solid rgba(53, 80, 142, 0.45);
      font-size: 0.8rem; color: var(--muted); display: flex; flex-wrap: wrap;
      justify-content: space-between; gap: 0.5rem; align-items: center;
    }
    .play-selector-strip {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(205px, 1fr));
      gap: 0.55rem; margin-bottom: 0.85rem;
    }
    .play-pill {
      display: flex; flex-direction: column; align-items: flex-start; gap: 0.18rem;
      text-align: left; padding: 0.56rem 0.74rem; border-radius: 10px;
      background: var(--panel-alt); border: 1px solid var(--border); color: var(--fg);
      cursor: pointer; min-width: 0; white-space: normal; overflow-wrap: anywhere;
    }
    .play-pill.is-active {
      border-color: var(--gold);
      background: linear-gradient(145deg, #25345d 0%, #1a2647 100%);
      box-shadow: 0 0 0 1px rgba(246, 201, 93, 0.38);
    }
    .play-pill-cat {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.68rem; color: var(--mint); text-transform: uppercase;
    }
    .play-pill-title { font-size: 0.86rem; font-weight: 700; color: var(--fg); }
    .play-pill.is-active .play-pill-title { color: var(--gold); }
    .play-pill-tier {
      font-size: 0.66rem; font-weight: 700; letter-spacing: 0.02em;
    }
    .play-pill-tier.tier-free { color: var(--mint); }
    .play-pill-tier.tier-pass { color: var(--gold); }
    .era-shelf-block { margin-top: 0.75rem; }
    .era-shelf-title {
      font-size: 0.8rem; font-weight: 700; color: var(--cyan);
      margin-bottom: 0.35rem; text-transform: uppercase; letter-spacing: 0.03em;
    }
    .play-hud-bar {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 0.65rem; padding: 0.7rem 0.9rem; background: #0d152a;
      border: 1px solid var(--border); border-radius: 11px 11px 0 0;
    }
    .play-hud-meta { display: flex; flex-direction: column; gap: 0.2rem; flex: 1 1 260px; }
    .play-hud-title-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
    .play-hud-title { margin: 0; font-size: 1rem; color: var(--gold); font-weight: 700; }
    .play-hud-stats {
      display: flex; flex-wrap: wrap; gap: 0.55rem;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 0.78rem;
    }
    #play-hud-score { color: var(--mint); font-weight: 700; }
    #play-hud-sub { color: var(--muted); }
    .play-hud-actions { display: flex; flex-wrap: wrap; gap: 0.38rem; align-items: center; }
    .play-hud-actions button { padding: 0.35rem 0.65rem; font-size: 0.77rem; white-space: normal; }
    .play-hud-actions button.is-on { border-color: var(--mint); color: var(--mint); background: #143642; }
    .play-toolbar-row {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 0.5rem; padding: 0.5rem 0.85rem; background: #111b36;
      border-left: 1px solid var(--border); border-right: 1px solid var(--border);
    }
    .play-toolbar-row[hidden], .play-chip-group[hidden], .aac-dock[hidden] { display: none !important; }
    .play-chip-group { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
    .play-viewport-wrap {
      position: relative; width: 100%; background: #070c18;
      border: 1px solid var(--border); border-radius: 0 0 11px 11px; overflow: hidden;
    }
    #play-stage-container { position: relative; width: 100%; }
    #play-stage-container canvas.console-viewport {
      display: block; width: 100%; aspect-ratio: 16 / 9; border: none; touch-action: none;
    }
    .play-victory-overlay {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      padding: 1rem; background: rgba(7, 12, 24, 0.78); z-index: 12;
    }
    .play-victory-overlay[hidden], .play-godot-bar[hidden] { display: none !important; }
    .play-victory-card {
      width: min(440px, 100%); background: linear-gradient(155deg, #1b2a52, #0f172e);
      border: 1px solid var(--gold); border-radius: 14px; padding: 1.2rem; text-align: center;
    }
    .aac-dock {
      margin-top: 0.75rem; padding: 0.75rem 0.9rem; border-radius: 11px;
      background: #101b36; border: 1px solid #3c5999;
    }
    .aac-dock-header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 0.5rem; margin-bottom: 0.6rem;
    }
    .aac-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(108px, 1fr)); gap: 0.45rem;
    }
    .aac-tile {
      display: flex; flex-direction: column; align-items: center; gap: 0.14rem;
      padding: 0.55rem 0.45rem; border-radius: 10px; border: 1px solid #35508e;
      background: #17264a; color: var(--fg); cursor: pointer;
    }
    .aac-icon { font-size: 1.1rem; color: var(--gold); }
    .aac-en { font-size: 0.82rem; font-weight: 700; }
    .aac-es { font-size: 0.72rem; color: var(--cyan); }
    .play-pad-bar {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 0.65rem; margin-top: 0.7rem; padding: 0.62rem 0.85rem;
      background: var(--panel-alt); border: 1px solid var(--border); border-radius: 10px;
    }
    .play-stick-wrap { display: flex; align-items: center; gap: 0.6rem; }
    #virtual-stick-zone {
      position: relative; width: 68px; height: 68px; border-radius: 50%;
      background: radial-gradient(circle, #1e315c 0%, #0f1a36 78%);
      border: 1px solid var(--border); touch-action: none; flex: 0 0 68px;
    }
    #virtual-stick-knob {
      position: absolute; top: 50%; left: 50%; width: 28px; height: 28px;
      margin: -14px 0 0 -14px; border-radius: 50%;
      background: linear-gradient(135deg, var(--cyan), #38bdf8); pointer-events: none;
    }
    .play-pad-group { display: flex; flex-wrap: wrap; gap: 0.38rem; align-items: center; }
    .play-pad-btn { padding: 0.38rem 0.7rem; font-weight: 700; font-size: 0.8rem; }
    .play-controls-hint {
      font-size: 0.78rem; color: var(--muted);
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      flex: 1 1 200px; text-align: center;
    }
    .legacy-bench-drawer {
      margin-top: 1rem; padding: 0.75rem 0.9rem; border-radius: 11px;
      background: #0d152a; border: 1px solid var(--border);
    }
    .legacy-bench-drawer summary { cursor: pointer; font-weight: 700; color: var(--muted); }
    .legacy-bench-grid {
      margin-top: 0.55rem; display: grid;
      grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 0.45rem;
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
    <div class="top-bar">
      <a class="brand-mark" href="/"><img class="brand-logo" src="${logoUrl}" width="26" height="26" alt="" crossorigin="anonymous" /><span>${e} · Foundry Lab</span></a>
      <nav class="site-nav" aria-label="Foundry Navigation">
        <a href="/">Public Overview</a>
        <a href="/parents/">Parents</a>
        <a href="/trust/">Trust</a>
        <a href="/training-data/">AB 2013</a>
        <a href="/curriculum/">K-8 Curriculum</a>
      </nav>
    </div>
    <div class="badge-row">
      <span class="badge gold">Private Console Foundry · Authenticated Session</span>
      <span class="badge mint" data-coi-badge>COI: Verifying SharedArrayBuffer...</span>
      <span class="badge" id="calm-audio-badge">Audio: Calm -23 LUFS Ready</span>
      <span class="badge" id="play-gamepad-pill">Gamepad: Ready (USB / Bluetooth Gamepad)</span>
    </div>
    <h1>4-Era 3D Flagship Console Playtest Bench</h1>
  </header>

  <main>
    <section class="wing" id="foundry-memory-card" aria-label="3-Slot Console Memory Card Manager">
      <div class="mc-bar">
        <div class="mc-group" role="group" aria-label="Select Console Memory Card Slot">
          <span class="badge gold">3-Slot Memory Card</span>
          <button type="button" class="mc-slot-btn is-active" id="btn-mc-slot-1" data-mc-slot="slot_1" aria-pressed="true">Slot 1</button>
          <button type="button" class="mc-slot-btn" id="btn-mc-slot-2" data-mc-slot="slot_2" aria-pressed="false">Slot 2</button>
          <button type="button" class="mc-slot-btn" id="btn-mc-slot-3" data-mc-slot="slot_3" aria-pressed="false">Slot 3</button>
          <span class="mc-meta" id="mc-slot-summary">Slot 1 · 00:00:00 · 0 Bosses · 0 Relics</span>
        </div>
        <div class="mc-group">
          <button type="button" id="btn-mc-save">Save Slot</button>
          <button type="button" id="btn-mc-export">Export .wsh</button>
          <button type="button" id="btn-mc-import">Import .wsh</button>
          <input type="file" id="input-mc-import" accept=".wsh,text/plain" hidden />
          <button type="button" id="btn-hardcore-relic" aria-pressed="false">Hardcore Relic: OFF</button>
          <button type="button" id="btn-mc-clear">Clear Slot</button>
          <button type="button" id="btn-wsh1-pqc-inspect" data-wsh1-pqc-trigger="1" aria-label="Verify WSH1 post-quantum provenance certificate">[WSH1 PQC VERIFIED &#10003;]</button>
          <button type="button" id="btn-parent-pass-drawer" data-open-parent-drawer="true">Parent Pass</button>
        </div>
        <div class="mc-npc-strip">
          <span id="mc-npc-dialogue">Hub Keeper: Welcome to Memory Card Slot 1. Select any flagship 3D portal to begin.</span>
          <span class="mc-meta" id="mc-mercy-badge">Mercy Assist: Standby</span>
        </div>
      </div>
    </section>

    <section class="wing" id="playable-deck" aria-label="Primary 4-Era Flagship Kernels">
      <div class="wing-header">
        <h2>Primary Flagship 3D Kernels (<code>CampaignCartridgeABI v1</code>)</h2>
        <span class="wing-tag">8 Free-Forever Full Games · 12 Stage-1-Free Pass Campaigns</span>
      </div>

      <div class="play-selector-strip" role="group" aria-label="Select Primary Flagship Kernel">
${flagshipTabs}
      </div>

      <div class="play-hud-bar">
        <div class="play-hud-meta">
          <div class="play-hud-title-row">
            <h3 class="play-hud-title" id="play-hud-title">${escapeHtml(first.title)}</h3>
            <span class="badge" id="play-stage-badge">Stage 1</span>
            <span class="badge gold" id="play-medal-badge">&#9734;&#9734;&#9734;</span>
          </div>
          <div class="play-hud-stats">
            <span id="play-hud-score">Ready — Click 3D stage or connect gamepad</span>
            <span id="play-hud-sub">${escapeHtml(first.mode)}</span>
          </div>
        </div>
        <div class="play-hud-actions">
          <button type="button" id="btn-play-audio" aria-pressed="false">&#9835; Sound</button>
          <button type="button" id="btn-play-comfort" aria-pressed="false">Calm (-23 LUFS)</button>
          <button type="button" id="btn-aac-dock" aria-pressed="false">Bilingual AAC</button>
          <button type="button" id="btn-play-coop" aria-pressed="false">1P / 2P</button>
          <button type="button" id="btn-play-reset">Reset</button>
          <button type="button" id="btn-play-remix">Share #r=</button>
        </div>
      </div>

      <div class="play-toolbar-row" id="play-toolbar-row">
        <div class="play-chip-group" id="play-materials-bar" role="group" aria-label="World Materials" hidden></div>
        <div class="play-chip-group" id="play-actions-bar" role="group" aria-label="World Actions"></div>
      </div>

      <div class="play-viewport-wrap">
        <div id="play-stage-container">
          <canvas id="play-webgl2-canvas" class="console-viewport" width="960" height="540" aria-label="Three.js WebGL2 3D Flagship Viewport"></canvas>
          <div class="play-victory-overlay" id="play-victory-overlay" role="dialog" aria-modal="false" aria-labelledby="victory-title" hidden>
            <div class="play-victory-card">
              <div class="victory-stars" id="victory-stars">&#9733;&#9733;&#9733;</div>
              <h4 id="victory-title">Stage Complete!</h4>
              <p id="victory-summary">Saved automatically to active 3-Slot Console Memory Card.</p>
              <div class="play-victory-btns">
                <button type="button" class="btn-primary" id="btn-victory-next">Next Stage &rarr;</button>
                <button type="button" id="btn-victory-replay">Replay</button>
              </div>
            </div>
          </div>
          <div class="play-godot-bar" id="play-godot-bar" hidden>
            <div class="godot-progress-wrap">
              <span id="godot-progress-label">Streaming Godot 4.4.1 WASM...</span>
              <div class="godot-progress-track"><div id="godot-progress-fill"></div></div>
            </div>
            <button type="button" id="btn-return-threejs">Return to Three.js 3D</button>
          </div>
        </div>
      </div>

      <div class="aac-dock" id="aac-core-dock" aria-label="Bilingual Core-Word AAC Dock" hidden>
        <div class="aac-dock-header">
          <strong>Bilingual Core-Word AAC Dock (EN / ES tú · Clean-Room MIT)</strong>
          <span class="mc-meta" id="aac-last-spoken">Tap any core word to trigger pentatonic chime &amp; prompt</span>
        </div>
        <div class="aac-grid">
${aacTiles}
        </div>
      </div>

      <div class="play-pad-bar" aria-label="Touch Thumbstick and Console Controls">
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
          <button type="button" class="play-pad-btn primary" data-pad-key="Space">Jump / Action</button>
          <button type="button" class="play-pad-btn" data-pad-key="KeyQ">Swap / Alt</button>
        </div>
      </div>
      <div class="play-remix-banner" id="play-remix-status" aria-live="polite"></div>

      <details class="legacy-bench-drawer" id="genre-20-gallery-drawer">
        <summary>4 Historical Era Shelves (All 20 3D Worlds · Era I 1994 to Era IV 2026)</summary>
${eraShelvesHtml}
      </details>

      <details class="legacy-bench-drawer" id="legacy-rd-drawer">
        <summary>Secondary Legacy R&amp;D Bench (8 Earlier 3D Worlds — Internal Reference Only)</summary>
        <div class="legacy-bench-grid" role="group" aria-label="Legacy R&amp;D Bench Worlds">
${legacyPills}
        </div>
      </details>
    </section>

    <section class="wing" id="runtime-telemetry">
      <div class="wing-header">
        <h2>Runtime, COI &amp; WebGL2 Performance Telemetry</h2>
        <span class="wing-tag">Draw Calls &lt;= 150 · Triangles &lt;= 250k · 0 Geometry/Texture Leaks</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Live Isolation &amp; Renderer Status</h3>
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
            <a class="btn-link" href="/trust/">Trust &amp; WSH1 Provenance</a>
          </div>
        </div>
        <div class="card">
          <h3>Live R2 Byte-Range &amp; Pack Telemetry Log</h3>
          <p>Streams signed packs from <code>${packsOrigin}</code> under strict <code>COOP: same-origin</code> + <code>COEP: require-corp</code> isolation.</p>
          <pre class="readout" id="packs-probe-log">Waiting for R2 HTTP 206 byte-range probe...</pre>
        </div>
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/shared/wishsmith_cold_boot_v1.js" defer></script>
  <script src="/assets/shared/wsh_provenance_inspector.js" defer></script>
  <script src="/assets/shared/parental_gate_and_pass.js" defer></script>
  <script src="/assets/net/wishlan_rtc.js" defer></script>
  <script src="/assets/hub/digital_concierge_and_lrud.js" defer></script>
  <script src="/assets/input/universal_input_bus.js" defer></script>
  <script src="/assets/vault/wishvault_and_bitpack.js" defer></script>
  <script type="module" src="/assets/play/arcade_worlds.js"></script>
  <script src="/assets/play/console.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
