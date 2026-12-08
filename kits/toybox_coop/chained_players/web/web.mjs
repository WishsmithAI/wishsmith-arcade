// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Flagship #1: chained_players ("Tethered Tower Tumble")
 * Clean-room MIT WebGL2 Three.js kit with 10-segment Verlet/Hooke elastic sky-rope,
 * 7 stepped floating islands, bouncy spring pads, collectible star coins, smart AI buddy,
 * and Wishsmith Passport runtime hook.
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe?.id || 'chained_players',
    genre: recipe?.genre || 'chained_players',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: [
      'move_vector',
      'jump',
      'anchor_reel',
      'toggle_ai',
      'reset',
      'chat_callout',
    ],
    rollback_supported: false,
  };
}

export function buildWeb(recipe = {}) {
  const id = recipe.id || 'chained_players';
  const genre = recipe.genre || 'chained_players';
  const title = recipe.title || 'Tethered Tower Tumble';
  const tagline =
    recipe.tagline ||
    'Two heroes linked by a stretchy Verlet sky-rope scale floating islands together!';
  const theme = {
    sky: recipe.theme?.sky || '#38bdf8',
    ground: recipe.theme?.ground || '#16a34a',
    accent: recipe.theme?.accent || '#facc15',
  };

  const cfgJson = JSON.stringify({
    id,
    genre,
    title,
    tagline,
    theme,
    pantry_assets: recipe.pantry_assets || [
      'anim_hero_adventurer',
      'anim_hero_knight',
      'plat_floating_island',
      'anim_plat_spring_bounce',
      'plat_star_coin',
      'plat_goal_flagpole',
    ],
  });

  const safeTitle = escapeHtml(title);

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${safeTitle} — Wishsmith Arcade</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #0c192c;
      font-family: system-ui, -apple-system, Segoe UI, sans-serif;
      color: #f8fafc;
      user-select: none;
    }
    canvas#game-canvas {
      display: block;
      width: 1280px;
      height: 720px;
      max-width: 100vw;
      max-height: 100vh;
      margin: 0 auto;
    }
    #hud-tl {
      position: fixed;
      top: 14px;
      left: 18px;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(56, 189, 248, 0.8);
      border-radius: 14px;
      padding: 8px 16px;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(2, 6, 23, 0.45);
    }
    #hud-tl .t {
      font-size: 19px;
      font-weight: 800;
      color: #fef08a;
      letter-spacing: 0.2px;
    }
    #hud-tl .s {
      font-size: 13px;
      color: #bae6fd;
      margin-top: 2px;
    }
    #score-box {
      position: fixed;
      top: 14px;
      right: 18px;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(250, 204, 21, 0.88);
      border-radius: 14px;
      padding: 10px 18px;
      font-size: 16px;
      font-weight: 800;
      color: #fde047;
      pointer-events: none;
      box-shadow: 0 8px 24px rgba(2, 6, 23, 0.45);
    }
    #hint-box {
      position: fixed;
      left: 180px;
      right: 196px;
      bottom: 14px;
      text-align: center;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(148, 163, 184, 0.4);
      border-radius: 12px;
      padding: 9px 16px;
      font-size: 14px;
      color: #e2e8f0;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true">
    <div class="t">${safeTitle}</div>
    <div class="s" id="sub-box">Climb the sky islands together!</div>
  </div>
  <div id="score-box" data-hud="true">Coins: 0/10 · Alt: 0m · Buddy: AI</div>
  <div id="hint-box" data-hud="true">P1: WASD + Space Jump + L-Shift Anchor/Reel · P2: Arrows + Enter + R-Shift · Tab: Toggle AI Buddy · R: Reset</div>
  <script type="module" src="./game.js"></script>
</body>
</html>`;

  const js = `import { createToyboxApp } from './toybox_juice/toybox_3d_runtime.js';

const CFG = ${cfgJson};

const subBox = typeof document !== 'undefined' ? document.getElementById('sub-box') : null;
const scoreBox = typeof document !== 'undefined' ? document.getElementById('score-box') : null;

const app = createToyboxApp({
  width: 1280,
  height: 720,
  skyColor: CFG.theme.sky || '#38bdf8',
  groundColor: CFG.theme.ground || '#16a34a',
  fogColor: '#bae6fd',
  cameraPos: [0, 8.5, 13.5],
  cameraLookAt: [0, 1.5, -1.5],
  gameMeta: { id: CFG.id, genre: CFG.genre || 'chained_players' },
});

const { THREE, scene, camera } = app;

// Prevent browser scroll or tab focus steal during play
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code === 'Space' || String(e.code || '').startsWith('Arrow')) {
      e.preventDefault();
    }
  }, { passive: false });
}

// ---------------------------------------------------------------------------
// World Geometry: 7 Stepped Floating Islands, Springs, Coins, Summit Flagpole
// ---------------------------------------------------------------------------
const ISLANDS = [
  { id: 0, name: 'Base Meadow', x: 0.0, y: 0.0, z: 0.0, w: 7.4, d: 6.2, topColor: '#22c55e', rimColor: '#86efac' },
  { id: 1, name: 'East Step', x: 7.2, y: 2.0, z: -1.6, w: 5.4, d: 4.8, topColor: '#16a34a', rimColor: '#86efac' },
  { id: 2, name: 'Sunburst Ledge', x: 2.0, y: 6.1, z: -5.2, w: 5.8, d: 5.2, topColor: '#22c55e', rimColor: '#bef264' },
  { id: 3, name: 'Breeze Bridge', x: -5.2, y: 8.1, z: -4.2, w: 5.4, d: 4.8, topColor: '#16a34a', rimColor: '#86efac' },
  { id: 4, name: 'Cloud Perch', x: -3.0, y: 12.4, z: -9.6, w: 5.6, d: 5.0, topColor: '#22c55e', rimColor: '#a7f3d0' },
  { id: 5, name: 'Twin Plateau', x: 3.8, y: 14.6, z: -11.4, w: 5.4, d: 4.8, topColor: '#16a34a', rimColor: '#fde047' },
  { id: 6, name: 'Summit Crown', x: 0.0, y: 18.8, z: -15.6, w: 7.2, d: 6.4, topColor: '#4ade80', rimColor: '#facc15' },
];

const SPRINGS_CFG = [
  { id: 0, islandId: 1, x: 7.9, y: 2.0, z: -2.0, launchY: 18.6, dirX: -0.25, dirZ: -0.18 },
  { id: 1, islandId: 3, x: -5.9, y: 8.1, z: -4.6, launchY: 18.8, dirX: 0.14, dirZ: -0.24 },
  { id: 2, islandId: 5, x: 4.4, y: 14.6, z: -11.9, launchY: 18.8, dirX: -0.22, dirZ: -0.22 },
];

const COINS_CFG = [
  { x: 2.2, y: 1.0, z: -0.4 },
  { x: 6.4, y: 3.0, z: -1.4 },
  { x: 4.4, y: 6.4, z: -3.5 },
  { x: 1.6, y: 7.1, z: -5.3 },
  { x: -4.4, y: 9.1, z: -4.0 },
  { x: -4.5, y: 12.8, z: -7.1 },
  { x: -2.6, y: 13.4, z: -9.8 },
  { x: 3.3, y: 15.6, z: -11.2 },
  { x: 1.8, y: 19.6, z: -14.2 },
  { x: -1.5, y: 19.8, z: -15.2 },
];

const SUMMIT_POS = { x: 0.0, y: 18.8, z: -16.5 };

// Build crisp procedural floating island platforms so frame 1 is immediately readable
const islandMeshes = [];
const rockMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85, metalness: 0.05 });
const dirtMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.78 });

for (const isl of ISLANDS) {
  const grp = new THREE.Group();
  grp.position.set(isl.x, isl.y, isl.z);

  const grassMat = new THREE.MeshStandardMaterial({
    color: isl.topColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: isl.rimColor,
    roughness: 0.4,
    emissive: new THREE.Color(isl.rimColor).multiplyScalar(0.15),
  });

  // Top playable turf deck (top surface sits cleanly at y = isl.y)
  const deckGeo = new THREE.BoxGeometry(isl.w, 0.42, isl.d);
  const deck = new THREE.Mesh(deckGeo, grassMat);
  deck.position.y = -0.21;
  deck.receiveShadow = true;
  deck.castShadow = true;
  grp.add(deck);

  // Subtle glowing trim border around top deck
  const trimGeo = new THREE.BoxGeometry(isl.w + 0.16, 0.14, isl.d + 0.16);
  const trim = new THREE.Mesh(trimGeo, rimMat);
  trim.position.y = -0.32;
  trim.receiveShadow = true;
  grp.add(trim);

  // Tapered underside floating island rock cone
  const radTop = Math.min(isl.w, isl.d) * 0.48;
  const rockGeo = new THREE.ConeGeometry(radTop, 2.5, 7);
  rockGeo.rotateX(Math.PI);
  const rock = new THREE.Mesh(rockGeo, rockMat);
  rock.position.y = -1.62;
  rock.castShadow = true;
  grp.add(rock);

  const subGeo = new THREE.CylinderGeometry(radTop * 1.04, radTop * 0.82, 0.55, 8);
  const sub = new THREE.Mesh(subGeo, dirtMat);
  sub.position.y = -0.62;
  grp.add(sub);

  scene.add(grp);
  islandMeshes.push(grp);

  // Stream pantry plat_floating_island GLB as an under-island prop accent
  app.loadGlbActor('plat_floating_island', {
    position: [isl.x, isl.y - 2.35, isl.z],
    scale: Math.max(0.75, isl.w * 0.16),
    fallbackColor: '#92400e',
    fallbackShape: 'prop',
    upright: true,
  });
}

// Background vista islands & drifting clouds
const vistaOffsets = [
  [-13.5, 4.5, -13.5, 1.3],
  [14.5, 8.8, -11.0, 1.4],
  [-12.0, 15.2, -20.5, 1.5],
  [12.8, 17.5, -22.0, 1.4],
];
for (const [vx, vy, vz, sc] of vistaOffsets) {
  app.loadGlbActor('plat_floating_island', {
    position: [vx, vy, vz],
    scale: sc,
    fallbackColor: '#22c55e',
    fallbackShape: 'prop',
    upright: true,
  });
}

const clouds = [];
const cloudMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9, transparent: true, opacity: 0.9 });
for (let i = 0; i < 12; i++) {
  const cGrp = new THREE.Group();
  const baseX = ((i % 4) - 1.5) * 11 + (i % 2 ? 2.5 : -2.5);
  const baseY = -3.5 + i * 2.1;
  const baseZ = -6 - (i % 5) * 4.5;
  for (let p = 0; p < 3; p++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + (p === 1 ? 0.45 : 0), 1), cloudMat);
    puff.position.set((p - 1) * 1.15, p === 1 ? 0.35 : 0, 0);
    cGrp.add(puff);
  }
  cGrp.position.set(baseX, baseY, baseZ);
  scene.add(cGrp);
  clouds.push({ mesh: cGrp, baseX, speed: 0.35 + (i % 3) * 0.18, phase: i * 1.1 });
}

// Spring pads: procedural bright launch disc + anim_plat_spring_bounce GLB actor
const springs = SPRINGS_CFG.map((s) => {
  const padGeo = new THREE.CylinderGeometry(1.05, 1.2, 0.22, 18);
  const padMat = new THREE.MeshStandardMaterial({
    color: '#fb923c',
    emissive: '#ea580c',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.set(s.x, s.y + 0.11, s.z);
  pad.receiveShadow = true;
  scene.add(pad);

  const ringGeo = new THREE.TorusGeometry(1.08, 0.08, 8, 24);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(s.x, s.y + 0.23, s.z);
  scene.add(ring);

  const actor = app.loadGlbActor('anim_plat_spring_bounce', {
    position: [s.x, s.y + 0.15, s.z],
    scale: 1.05,
    fallbackColor: '#f97316',
    fallbackShape: 'cone',
    upright: true,
  });

  return { ...s, pad, ring, actor, cooldown: 0 };
});

// Collectible star coins
const coins = COINS_CFG.map((c, idx) => {
  const actor = app.loadGlbActor('plat_star_coin', {
    position: [c.x, c.y, c.z],
    scale: 0.85,
    fallbackColor: '#facc15',
    fallbackShape: 'sphere',
  });
  const haloGeo = new THREE.TorusGeometry(0.46, 0.05, 8, 20);
  const haloMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.65 });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.set(c.x, c.y + 0.45, c.z);
  scene.add(halo);
  return { id: idx, x: c.x, y: c.y, z: c.z, taken: false, actor, halo };
});

// Summit Goal Flagpole + glowing beacon ring
const goalActor = app.loadGlbActor('plat_goal_flagpole', {
  position: [SUMMIT_POS.x, SUMMIT_POS.y, SUMMIT_POS.z],
  scale: 1.4,
  fallbackColor: '#facc15',
  fallbackShape: 'cone',
  upright: true,
});
const goalRingGeo = new THREE.TorusGeometry(1.55, 0.1, 10, 32);
goalRingGeo.rotateX(Math.PI / 2);
const goalRingMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
const goalRing = new THREE.Mesh(goalRingGeo, goalRingMat);
goalRing.position.set(SUMMIT_POS.x, SUMMIT_POS.y + 0.25, SUMMIT_POS.z);
scene.add(goalRing);

// ---------------------------------------------------------------------------
// Players (P1 Adventurer + P2 Knight) & Anchor Rings
// ---------------------------------------------------------------------------
function makePlayerRing(color) {
  const geo = new THREE.TorusGeometry(0.62, 0.07, 8, 24);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);
  return { mesh, mat };
}

const p1Actor = app.loadGlbActor('anim_hero_adventurer', {
  position: [-1.4, 0, 0.5],
  scale: 1.0,
  fallbackColor: '#38bdf8',
  fallbackShape: 'capsule',
});
const p2Actor = app.loadGlbActor('anim_hero_knight', {
  position: [1.4, 0, 0.5],
  scale: 1.0,
  fallbackColor: '#fb7185',
  fallbackShape: 'capsule',
});

const p1Ring = makePlayerRing('#38bdf8');
const p2Ring = makePlayerRing('#fb7185');

function createPlayerState(id, actor, ring, baseColor) {
  return {
    id,
    actor,
    ring,
    baseColor,
    x: id === 1 ? -1.4 : 1.4,
    y: 0.0,
    z: 0.5,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: Math.PI,
    grounded: true,
    coyote: 0,
    jumpBuf: 0,
    anchored: false,
    islandId: 0,
  };
}

const p1 = createPlayerState(1, p1Actor, p1Ring, '#38bdf8');
const p2 = createPlayerState(2, p2Actor, p2Ring, '#fb7185');

// ---------------------------------------------------------------------------
// 10-Segment Verlet / Hooke Elastic Physics Sky-Rope
// ---------------------------------------------------------------------------
const ROPE_SEGMENTS = 10;
const ROPE_NODES = ROPE_SEGMENTS + 1;
const ROPE_REST_LEN = 4.6;
const ROPE_MAX_LEN = 8.4;
const SEG_REST_LEN = ROPE_REST_LEN / ROPE_SEGMENTS;

const ropeNodes = [];
const ropeSpheres = [];
const ropeLinks = [];

const ropeNodeGeo = new THREE.SphereGeometry(0.14, 10, 8);
const ropeLinkGeo = new THREE.CylinderGeometry(0.085, 0.085, 1, 8);
const ropeNodeMat = new THREE.MeshStandardMaterial({
  color: '#fde047',
  emissive: '#facc15',
  emissiveIntensity: 0.35,
  roughness: 0.3,
});
const ropeLinkMat = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0284c7',
  emissiveIntensity: 0.3,
  roughness: 0.35,
});

for (let i = 0; i < ROPE_NODES; i++) {
  ropeNodes.push({ x: 0, y: 0.85, z: 0.5, ox: 0, oy: 0.85, oz: 0.5 });
  const sp = new THREE.Mesh(ropeNodeGeo, ropeNodeMat);
  sp.castShadow = true;
  scene.add(sp);
  ropeSpheres.push(sp);
}

for (let i = 0; i < ROPE_SEGMENTS; i++) {
  const link = new THREE.Mesh(ropeLinkGeo, ropeLinkMat);
  link.castShadow = true;
  scene.add(link);
  ropeLinks.push(link);
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const tmpVecA = new THREE.Vector3();
const tmpVecB = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const tmpColorSlack = new THREE.Color('#38bdf8');
const tmpColorMid = new THREE.Color('#facc15');
const tmpColorTaut = new THREE.Color('#f97316');
const tmpColorOut = new THREE.Color();

function resetRopeToPlayers() {
  const ax1 = p1.x;
  const ay1 = p1.y + 0.85;
  const az1 = p1.z;
  const ax2 = p2.x;
  const ay2 = p2.y + 0.85;
  const az2 = p2.z;
  for (let i = 0; i < ROPE_NODES; i++) {
    const t = i / ROPE_SEGMENTS;
    const nx = ax1 + (ax2 - ax1) * t;
    const ny = ay1 + (ay2 - ay1) * t - Math.sin(t * Math.PI) * 0.35;
    const nz = az1 + (az2 - az1) * t;
    ropeNodes[i].x = nx;
    ropeNodes[i].y = ny;
    ropeNodes[i].z = nz;
    ropeNodes[i].ox = nx;
    ropeNodes[i].oy = ny;
    ropeNodes[i].oz = nz;
  }
}

// ---------------------------------------------------------------------------
// Game State, Checkpoint, AI Buddy & Agent Virtual Input
// ---------------------------------------------------------------------------
let won = false;
let coinsCollected = 0;
let checkpointIslandId = 0;
let highestIslandId = 0;
let aiBuddyEnabled = true;
let ropeTension = 0;
let ropeLength = 2.8;
let elapsedTime = 0;
let halfwayVoicePlayed = false;
let calloutOverride = '';
let calloutTimer = 0;

const agentControl = {
  p1: { x: 0, z: 0, jump: false, anchor: false, ttl: 0 },
  p2: { x: 0, z: 0, jump: false, anchor: false, ttl: 0 },
};

const camTarget = new THREE.Vector3(0, 1.5, -1.5);
const camDesired = new THREE.Vector3(0, 8.5, 13.5);

function updateHud() {
  const maxAlt = Math.max(0, Math.max(p1.y, p2.y));
  const modeLabel = aiBuddyEnabled ? 'AI' : '2P';
  if (scoreBox) {
    scoreBox.textContent =
      'Coins: ' + coinsCollected + '/' + coins.length +
      ' · Alt: ' + maxAlt.toFixed(1) + 'm · Buddy: ' + modeLabel;
  }
  if (subBox) {
    if (calloutTimer > 0 && calloutOverride) {
      subBox.textContent = calloutOverride;
    } else if (won) {
      subBox.textContent = 'SUMMIT REACHED! Press R to Climb Again!';
    } else if (ropeTension > 0.65) {
      subBox.textContent = 'Rope Taut! Hold Shift to Anchor & Reel Partner!';
    } else {
      subBox.textContent = 'Climb Island ' + (highestIslandId + 1) + '/7 — Reach the Summit Flag!';
    }
  }
}

function respawnAtIsland(islId) {
  const isl = ISLANDS[islId] || ISLANDS[0];
  p1.x = isl.x - 1.1;
  p1.y = isl.y + 0.1;
  p1.z = isl.z + 0.35;
  p1.vx = 0; p1.vy = 0; p1.vz = 0;
  p1.grounded = true; p1.anchored = false;

  p2.x = isl.x + 1.1;
  p2.y = isl.y + 0.1;
  p2.z = isl.z + 0.35;
  p2.vx = 0; p2.vy = 0; p2.vz = 0;
  p2.grounded = true; p2.anchored = false;

  resetRopeToPlayers();
  p1.actor.squash(1.25, 0.75, 1.25);
  p2.actor.squash(1.25, 0.75, 1.25);
}

function resetGame() {
  won = false;
  coinsCollected = 0;
  checkpointIslandId = 0;
  highestIslandId = 0;
  ropeTension = 0;
  halfwayVoicePlayed = false;
  calloutOverride = '';
  calloutTimer = 0;

  for (const c of coins) {
    c.taken = false;
    c.actor.group.visible = true;
    c.halo.visible = true;
  }
  for (const s of springs) {
    s.cooldown = 0;
  }

  respawnAtIsland(0);
  p1.x = -1.4; p1.z = 0.5;
  p2.x = 1.4; p2.z = 0.5;
  resetRopeToPlayers();
  updateHud();
  app.triggerVoice('guide_party_start');
}

// Register Passport immediately on load
app.registerPassport({
  getState: () => ({
    phase: won ? 'won' : 'climb',
    won,
    score: coinsCollected * 100 + highestIslandId * 250 + (won ? 1000 : 0),
    coinsCollected,
    totalCoins: coins.length,
    altitude: Number(Math.max(p1.y, p2.y).toFixed(2)),
    highestIsland: highestIslandId + 1,
    totalIslands: ISLANDS.length,
    ropeTension: Number(ropeTension.toFixed(3)),
    ropeLength: Number(ropeLength.toFixed(2)),
    aiBuddyEnabled,
    elapsed: Number(elapsedTime.toFixed(2)),
    p1: {
      x: Number(p1.x.toFixed(2)),
      y: Number(p1.y.toFixed(2)),
      z: Number(p1.z.toFixed(2)),
      vy: Number(p1.vy.toFixed(2)),
      grounded: p1.grounded,
      anchored: p1.anchored,
    },
    p2: {
      x: Number(p2.x.toFixed(2)),
      y: Number(p2.y.toFixed(2)),
      z: Number(p2.z.toFixed(2)),
      vy: Number(p2.vy.toFixed(2)),
      grounded: p2.grounded,
      anchored: p2.anchored,
    },
    summit: SUMMIT_POS,
  }),
  sendAction: (action) => {
    const act = typeof action === 'string' ? { type: action } : (action || {});
    const t = String(act.type || act.action || '').toLowerCase();
    if (t === 'reset') {
      resetGame();
      return { ok: true };
    }
    if (t === 'toggle_ai') {
      aiBuddyEnabled = typeof act.enabled === 'boolean' ? act.enabled : !aiBuddyEnabled;
      updateHud();
      return { ok: true, aiBuddyEnabled };
    }
    if (t === 'chat_callout' && act.text) {
      calloutOverride = String(act.text).slice(0, 72);
      calloutTimer = 3.0;
      updateHud();
      return { ok: true };
    }
    const target = act.player === 2 ? agentControl.p2 : agentControl.p1;
    if (act.player === 2) aiBuddyEnabled = false;
    if (t === 'jump') {
      target.jump = true;
      target.ttl = Math.max(target.ttl, 0.2);
      return { ok: true };
    }
    if (t === 'anchor_reel') {
      target.anchor = act.active !== false;
      target.ttl = Math.max(target.ttl, 0.45);
      return { ok: true };
    }
    if (t === 'move_vector') {
      target.x = Math.max(-1, Math.min(1, Number(act.x ?? act.dx ?? 0) || 0));
      target.z = Math.max(-1, Math.min(1, Number(act.z ?? act.dz ?? act.y ?? 0) || 0));
      target.ttl = 0.35;
      return { ok: true };
    }
    return { ok: false };
  },
});

// ---------------------------------------------------------------------------
// Physics Helpers: Island Landing, Smart AI Climbing Buddy, Verlet Rope
// ---------------------------------------------------------------------------
const GRAVITY = -24.0;
const MOVE_SPEED = 7.4;
const JUMP_VEL = 11.9;
const COYOTE_MAX = 0.13;
const JUMP_BUF_MAX = 0.13;

function computeSmartAiInput() {
  // If P1 is dangling below P2 while P2 is grounded, anchor and reel P1 up!
  const p1Dangling = !p1.grounded && p1.y < p2.y - 1.35;
  if (p2.grounded && p1Dangling) {
    return { ix: 0, iz: 0, jump: false, anchor: true };
  }

  // Pick goal target: either nearest spring on current island, or next higher island, or P1's island
  const desiredIslandIdx = Math.min(
    ISLANDS.length - 1,
    Math.max(p1.islandId, p2.islandId) + (p2.islandId >= p1.islandId ? 0 : 1)
  );

  let targetX = p1.x + 1.2;
  let targetY = p1.y;
  let targetZ = p1.z + 0.4;

  // Check if current island has a spring pad that leads upward
  const localSpring = SPRINGS_CFG.find((s) => s.islandId === p2.islandId);
  const p1Higher = p1.y > p2.y + 1.6;
  const nextIsl = ISLANDS[Math.min(ISLANDS.length - 1, p2.islandId + 1)];

  if (localSpring && (p1Higher || p2.islandId === p1.islandId)) {
    // Only seek spring if P1 is already on the higher island or approaching the spring too
    const p1DistSpring = Math.hypot(p1.x - localSpring.x, p1.z - localSpring.z);
    if (p1Higher || p1DistSpring < 2.6) {
      targetX = localSpring.x;
      targetY = localSpring.y;
      targetZ = localSpring.z;
    }
  } else if (p1Higher && nextIsl) {
    targetX = nextIsl.x;
    targetY = nextIsl.y;
    targetZ = nextIsl.z;
  } else if (won) {
    targetX = SUMMIT_POS.x + 1.1;
    targetZ = SUMMIT_POS.z + 0.6;
  }

  const dx = targetX - p2.x;
  const dz = targetZ - p2.z;
  const distXZ = Math.hypot(dx, dz);

  let ix = 0;
  let iz = 0;
  if (distXZ > 0.65) {
    ix = dx / distXZ;
    iz = dz / distXZ;
  }

  // Jump if approaching island edge while moving toward a higher/farther target
  let jump = false;
  const curIsl = ISLANDS[p2.islandId];
  if (p2.grounded && curIsl && distXZ > 1.4) {
    const nearEdgeX = Math.abs(p2.x - curIsl.x) > curIsl.w * 0.42;
    const nearEdgeZ = Math.abs(p2.z - curIsl.z) > curIsl.d * 0.42;
    if ((nearEdgeX || nearEdgeZ) && targetY >= p2.y - 0.5) {
      jump = true;
    }
  }

  return { ix, iz, jump, anchor: false };
}

function stepPlayer(p, ix, iz, jumpPressed, anchorHeld, dt) {
  const canAnchor = anchorHeld && p.grounded;
  p.anchored = canAnchor;

  const moveScale = canAnchor ? 0.22 : 1.0;
  const targetVx = ix * MOVE_SPEED * moveScale;
  const targetVz = iz * MOVE_SPEED * moveScale;

  const accel = p.grounded ? 14.0 : 7.5;
  p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
  p.vz += (targetVz - p.vz) * Math.min(1, accel * dt);

  if (p.grounded) {
    p.coyote = COYOTE_MAX;
  } else {
    p.coyote = Math.max(0, p.coyote - dt);
  }

  if (jumpPressed) {
    p.jumpBuf = JUMP_BUF_MAX;
  } else {
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
  }

  if (p.jumpBuf > 0 && p.coyote > 0) {
    p.vy = JUMP_VEL;
    p.grounded = false;
    p.coyote = 0;
    p.jumpBuf = 0;
    p.anchored = false;
    p.actor.squash(0.76, 1.3, 0.76);
    app.playSfx('jump');
    app.spawnBurst([p.x, p.y + 0.1, p.z], '#e2e8f0', 7);
  }

  p.vy += GRAVITY * dt;
  if (p.vy < -26) p.vy = -26;

  const prevY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;

  // Platform landing collision against the 7 floating islands
  const wasGrounded = p.grounded;
  p.grounded = false;
  for (const isl of ISLANDS) {
    const hw = isl.w * 0.5 + 0.25;
    const hd = isl.d * 0.5 + 0.25;
    const insideXZ = Math.abs(p.x - isl.x) <= hw && Math.abs(p.z - isl.z) <= hd;
    if (insideXZ && p.vy <= 0 && prevY >= isl.y - 0.45 && p.y <= isl.y + 0.05) {
      p.y = isl.y;
      p.vy = 0;
      p.grounded = true;
      p.islandId = isl.id;
      if (isl.id > highestIslandId) {
        highestIslandId = isl.id;
        checkpointIslandId = isl.id;
        if (highestIslandId >= 3 && !halfwayVoicePlayed) {
          halfwayVoicePlayed = true;
          app.triggerVoice('builder_start');
        }
      }
      if (!wasGrounded) {
        p.actor.squash(1.26, 0.74, 1.26);
      }
      break;
    }
  }

  // Spring pad collision
  for (const s of springs) {
    if (s.cooldown > 0) continue;
    const dist = Math.hypot(p.x - s.x, p.z - s.z);
    if (dist < 1.25 && Math.abs(p.y - s.y) < 0.95 && p.vy <= 3.5) {
      s.cooldown = 0.28;
      p.y = s.y + 0.3;
      p.vy = s.launchY;
      p.vx += s.dirX * 14.0;
      p.vz += s.dirZ * 14.0;
      p.grounded = false;
      p.anchored = false;
      p.actor.squash(0.7, 1.42, 0.7);
      s.actor.setAnim('activate');
      s.actor.squash(1.48, 0.52, 1.48);
      app.playSfx('boost');
      app.shake.addTrauma(0.24);
      app.hitStop.trigger(0.032);
      app.spawnBurst([s.x, s.y + 0.35, s.z], '#fb923c', 16);
    }
  }

  // Update facing toward motion
  const horizSpd = Math.hypot(p.vx, p.vz);
  if (horizSpd > 0.35) {
    const targetYaw = Math.atan2(p.vx, p.vz);
    p.facing = targetYaw;
    p.actor.setFacing(targetYaw);
  }
}

function stepVerletRopeAndCoupling(dt) {
  const ax1 = p1.x;
  const ay1 = p1.y + 0.85;
  const az1 = p1.z;
  const ax2 = p2.x;
  const ay2 = p2.y + 0.85;
  const az2 = p2.z;

  const dx = ax2 - ax1;
  const dy = ay2 - ay1;
  const dz = az2 - az1;
  ropeLength = Math.hypot(dx, dy, dz);

  // Hooke elastic force when stretched past rest length
  if (ropeLength > ROPE_REST_LEN && ropeLength > 0.001) {
    const stretch = ropeLength - ROPE_REST_LEN;
    ropeTension = Math.min(1, stretch / (ROPE_MAX_LEN - ROPE_REST_LEN));
    const ux = dx / ropeLength;
    const uy = dy / ropeLength;
    const uz = dz / ropeLength;

    let w1 = 0.5;
    let w2 = 0.5;
    if (p1.anchored && !p2.anchored) {
      w1 = 0.1;
      w2 = 0.9;
    } else if (p2.anchored && !p1.anchored) {
      w1 = 0.9;
      w2 = 0.1;
    } else if (p1.grounded && !p2.grounded) {
      w1 = 0.25;
      w2 = 0.75;
    } else if (p2.grounded && !p1.grounded) {
      w1 = 0.75;
      w2 = 0.25;
    }

    const hookeMag = stretch * 28.0 * dt;
    p1.vx += ux * hookeMag * w1;
    p1.vy += uy * hookeMag * w1;
    p1.vz += uz * hookeMag * w1;
    p2.vx -= ux * hookeMag * w2;
    p2.vy -= uy * hookeMag * w2;
    p2.vz -= uz * hookeMag * w2;

    // Velocity damping along rope axis to prevent jitter
    const relVx = p2.vx - p1.vx;
    const relVy = p2.vy - p1.vy;
    const relVz = p2.vz - p1.vz;
    const relProj = relVx * ux + relVy * uy + relVz * uz;
    if (relProj > 0) {
      const damp = relProj * Math.min(0.65, 8.0 * dt);
      p1.vx += ux * damp * w1;
      p1.vy += uy * damp * w1;
      p1.vz += uz * damp * w1;
      p2.vx -= ux * damp * w2;
      p2.vy -= uy * damp * w2;
      p2.vz -= uz * damp * w2;
    }

    // Hard safety cap at max rope length so dangling partner hangs cleanly
    if (ropeLength > ROPE_MAX_LEN) {
      const excess = ropeLength - ROPE_MAX_LEN;
      p1.x += ux * excess * w1;
      p1.y += uy * excess * w1;
      p1.z += uz * excess * w1;
      p2.x -= ux * excess * w2;
      p2.y -= uy * excess * w2;
      p2.z -= uz * excess * w2;
    }
  } else {
    ropeTension = Math.max(0, ropeTension - dt * 2.5);
  }

  // Active reel-up assist when one partner anchors
  if (p1.anchored && !p2.anchored && ropeLength > 1.35) {
    const inv = 1 / Math.max(0.01, ropeLength);
    p2.vx += (p1.x - p2.x) * inv * 18.0 * dt;
    p2.vz += (p1.z - p2.z) * inv * 18.0 * dt;
    if (p2.y < p1.y + 0.25) {
      p2.vy += 32.0 * dt;
    }
  }
  if (p2.anchored && !p1.anchored && ropeLength > 1.35) {
    const inv = 1 / Math.max(0.01, ropeLength);
    p1.vx += (p2.x - p1.x) * inv * 18.0 * dt;
    p1.vz += (p2.z - p1.z) * inv * 18.0 * dt;
    if (p1.y < p2.y + 0.25) {
      p1.vy += 32.0 * dt;
    }
  }

  // Verlet integration for interior rope nodes (1..9)
  const gravStep = -16.0 * dt * dt;
  for (let i = 1; i < ROPE_NODES - 1; i++) {
    const n = ropeNodes[i];
    const vx = (n.x - n.ox) * 0.95;
    const vy = (n.y - n.oy) * 0.95;
    const vz = (n.z - n.oz) * 0.95;
    n.ox = n.x;
    n.oy = n.y;
    n.oz = n.z;
    n.x += vx;
    n.y += vy + gravStep;
    n.z += vz;
  }

  // Distance constraint relaxation (8 iterations)
  for (let iter = 0; iter < 8; iter++) {
    ropeNodes[0].x = p1.x;
    ropeNodes[0].y = p1.y + 0.85;
    ropeNodes[0].z = p1.z;
    ropeNodes[ROPE_NODES - 1].x = p2.x;
    ropeNodes[ROPE_NODES - 1].y = p2.y + 0.85;
    ropeNodes[ROPE_NODES - 1].z = p2.z;

    for (let i = 0; i < ROPE_SEGMENTS; i++) {
      const a = ropeNodes[i];
      const b = ropeNodes[i + 1];
      const sdx = b.x - a.x;
      const sdy = b.y - a.y;
      const sdz = b.z - a.z;
      const dist = Math.hypot(sdx, sdy, sdz);
      if (dist < 0.0001) continue;
      const diff = (dist - SEG_REST_LEN) / dist;
      const pinA = i === 0;
      const pinB = i + 1 === ROPE_NODES - 1;
      if (pinA && !pinB) {
        b.x -= sdx * diff;
        b.y -= sdy * diff;
        b.z -= sdz * diff;
      } else if (!pinA && pinB) {
        a.x += sdx * diff;
        a.y += sdy * diff;
        a.z += sdz * diff;
      } else if (!pinA && !pinB) {
        a.x += sdx * diff * 0.5;
        a.y += sdy * diff * 0.5;
        a.z += sdz * diff * 0.5;
        b.x -= sdx * diff * 0.5;
        b.y -= sdy * diff * 0.5;
        b.z -= sdz * diff * 0.5;
      }
    }
  }

  // Update 3D rope spheres, cylinders & tension color glow
  if (ropeTension < 0.5) {
    tmpColorOut.lerpColors(tmpColorSlack, tmpColorMid, ropeTension * 2);
  } else {
    tmpColorOut.lerpColors(tmpColorMid, tmpColorTaut, (ropeTension - 0.5) * 2);
  }
  ropeLinkMat.color.copy(tmpColorOut);
  ropeLinkMat.emissive.copy(tmpColorOut);
  ropeLinkMat.emissiveIntensity = 0.25 + ropeTension * 1.1;
  ropeNodeMat.emissive.copy(tmpColorOut);
  ropeNodeMat.emissiveIntensity = 0.3 + ropeTension * 1.05;

  const thickness = 1.05 - ropeTension * 0.35;
  for (let i = 0; i < ROPE_NODES; i++) {
    const n = ropeNodes[i];
    ropeSpheres[i].position.set(n.x, n.y, n.z);
    ropeSpheres[i].scale.setScalar(thickness);
  }

  for (let i = 0; i < ROPE_SEGMENTS; i++) {
    const a = ropeNodes[i];
    const b = ropeNodes[i + 1];
    tmpVecA.set(a.x, a.y, a.z);
    tmpVecB.set(b.x, b.y, b.z);
    tmpDir.subVectors(tmpVecB, tmpVecA);
    const len = tmpDir.length();
    const link = ropeLinks[i];
    link.position.addVectors(tmpVecA, tmpVecB).multiplyScalar(0.5);
    link.scale.set(thickness, Math.max(0.01, len), thickness);
    if (len > 0.0001) {
      tmpDir.divideScalar(len);
      link.quaternion.setFromUnitVectors(UP_AXIS, tmpDir);
    }
  }
}

function updateActorVisuals(p, dt) {
  p.actor.group.position.set(p.x, p.y, p.z);
  const horiz = Math.hypot(p.vx, p.vz);
  if (!p.grounded) {
    p.actor.setAnim('jump');
  } else if (horiz > 4.6) {
    p.actor.setAnim('run');
  } else if (horiz > 0.4) {
    p.actor.setAnim('walk');
  } else {
    p.actor.setAnim('idle');
  }
  p.actor.update(dt, p.grounded && horiz > 0.4);

  p.ring.mesh.position.set(p.x, p.y + 0.06, p.z);
  if (p.anchored) {
    p.ring.mat.color.set('#facc15');
    p.ring.mesh.scale.setScalar(1.32 + Math.sin(elapsedTime * 14) * 0.08);
  } else {
    p.ring.mat.color.set(p.baseColor);
    p.ring.mesh.scale.setScalar(1.0);
  }
}

// ---------------------------------------------------------------------------
// Initialize & Start Main Loop
// ---------------------------------------------------------------------------
resetGame();

app.startLoop((dt, _rawDt, elapsed) => {
  elapsedTime = elapsed;

  if (calloutTimer > 0) {
    calloutTimer = Math.max(0, calloutTimer - dt);
  }

  if (app.input.justPressed('KeyR')) {
    resetGame();
  }
  if (app.input.justPressed('Tab')) {
    aiBuddyEnabled = !aiBuddyEnabled;
    app.playSfx('click');
  }

  // Detect any P2 manual input to automatically hand control to human P2
  const p2ManualAxis = app.input.axisP2();
  const p2ManualJump = app.input.p2Action();
  const p2ManualAnchor = app.input.isDown('ShiftRight');
  if (
    Math.abs(p2ManualAxis.x) > 0.05 ||
    Math.abs(p2ManualAxis.y) > 0.05 ||
    p2ManualJump ||
    p2ManualAnchor
  ) {
    aiBuddyEnabled = false;
  }

  // Decay spring cooldowns & virtual agent controls
  for (const s of springs) {
    if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
    const bounce = s.cooldown > 0 ? 1.35 : 1.0;
    s.ring.scale.setScalar(bounce + Math.sin(elapsed * 4 + s.id) * 0.06);
  }
  for (const ctrl of [agentControl.p1, agentControl.p2]) {
    if (ctrl.ttl > 0) {
      ctrl.ttl = Math.max(0, ctrl.ttl - dt);
      if (ctrl.ttl === 0) {
        ctrl.x = 0; ctrl.z = 0; ctrl.jump = false; ctrl.anchor = false;
      }
    }
  }

  // Animate background clouds & coins & summit beacon
  for (const c of clouds) {
    c.mesh.position.x = c.baseX + Math.sin(elapsed * c.speed + c.phase) * 2.2;
  }
  for (const c of coins) {
    if (c.taken) continue;
    c.actor.group.rotation.y += dt * 2.6;
    const bob = Math.sin(elapsed * 3.4 + c.id) * 0.16;
    c.actor.group.position.y = c.y + bob;
    c.halo.position.y = c.y + 0.45 + bob;
    c.halo.rotation.y -= dt * 2.0;
  }
  goalRing.scale.setScalar(1.0 + Math.sin(elapsed * 3.2) * 0.08);
  goalRing.rotation.z += dt * 0.9;

  // Gather P1 input
  const p1Axis = app.input.axisP1();
  const p1Ix = agentControl.p1.ttl > 0 && agentControl.p1.x !== 0 ? agentControl.p1.x : p1Axis.x;
  const p1Iz = agentControl.p1.ttl > 0 && agentControl.p1.z !== 0 ? agentControl.p1.z : p1Axis.y;
  const p1Jump = app.input.p1Action() || (agentControl.p1.ttl > 0 && agentControl.p1.jump);
  const p1Anchor = app.input.isDown('ShiftLeft') || (agentControl.p1.ttl > 0 && agentControl.p1.anchor);
  agentControl.p1.jump = false;

  // Gather P2 input (human or Smart AI Climbing Buddy)
  let p2Ix = p2ManualAxis.x;
  let p2Iz = p2ManualAxis.y;
  let p2Jump = p2ManualJump;
  let p2Anchor = p2ManualAnchor;
  if (agentControl.p2.ttl > 0) {
    p2Ix = agentControl.p2.x;
    p2Iz = agentControl.p2.z;
    p2Jump = p2Jump || agentControl.p2.jump;
    p2Anchor = p2Anchor || agentControl.p2.anchor;
    agentControl.p2.jump = false;
  } else if (aiBuddyEnabled) {
    const ai = computeSmartAiInput();
    p2Ix = ai.ix;
    p2Iz = ai.iz;
    p2Jump = ai.jump;
    p2Anchor = ai.anchor;
  }

  // Step players + Verlet sky-rope
  stepPlayer(p1, p1Ix, p1Iz, p1Jump, p1Anchor, dt);
  stepPlayer(p2, p2Ix, p2Iz, p2Jump, p2Anchor, dt);
  stepVerletRopeAndCoupling(dt);

  // Fall rescue: if both drop below safe altitude, respawn at checkpoint island
  const minSafeY = (ISLANDS[checkpointIslandId]?.y || 0) - 9.0;
  if (p1.y < minSafeY && p2.y < minSafeY) {
    app.playSfx('hit');
    app.shake.addTrauma(0.35);
    respawnAtIsland(checkpointIslandId);
  }

  // Coin pickups by either hero
  for (const c of coins) {
    if (c.taken) continue;
    const d1 = Math.hypot(p1.x - c.x, p1.y + 0.6 - c.y, p1.z - c.z);
    const d2 = Math.hypot(p2.x - c.x, p2.y + 0.6 - c.y, p2.z - c.z);
    if (d1 < 1.35 || d2 < 1.35) {
      c.taken = true;
      c.actor.group.visible = false;
      c.halo.visible = false;
      coinsCollected++;
      app.playSfx('coin');
      app.spawnBurst([c.x, c.y + 0.4, c.z], '#facc15', 16);
      if (d1 < d2) p1.actor.squash(1.2, 0.84, 1.2);
      else p2.actor.squash(1.2, 0.84, 1.2);
    }
  }

  // Summit victory check (either hero reaches summit flagpole, or both atop Crown!)
  if (!won) {
    const g1 = Math.hypot(p1.x - SUMMIT_POS.x, p1.y - SUMMIT_POS.y, p1.z - SUMMIT_POS.z);
    const g2 = Math.hypot(p2.x - SUMMIT_POS.x, p2.y - SUMMIT_POS.y, p2.z - SUMMIT_POS.z);
    if (g1 < 1.8 || g2 < 1.8) {
      won = true;
      goalActor.setAnim('activate');
      goalActor.squash(1.3, 0.78, 1.3);
      app.playSfx('win');
      app.shake.addTrauma(0.42);
      app.hitStop.trigger(0.05);
      app.spawnBurst([SUMMIT_POS.x, SUMMIT_POS.y + 1.5, SUMMIT_POS.z], '#facc15', 36);
      app.spawnBurst([SUMMIT_POS.x, SUMMIT_POS.y + 2.1, SUMMIT_POS.z], '#38bdf8', 24);
      app.triggerVoice('guide_party_win');
    }
  }

  // Update actor animations & rigs
  updateActorVisuals(p1, dt);
  updateActorVisuals(p2, dt);

  // Smooth third-person co-op follow camera
  const focusY = Math.max(p1.y, p2.y) * 0.62 + Math.min(p1.y, p2.y) * 0.38;
  const midX = (p1.x + p2.x) * 0.5;
  const midZ = (p1.z + p2.z) * 0.5;
  const spread = Math.min(4.5, ropeLength * 0.35);

  camTarget.lerp(tmpVecA.set(midX, focusY + 1.5, midZ - 1.2), Math.min(1, dt * 5.2));
  camDesired.set(midX * 0.85, focusY + 6.8 + spread * 0.45, midZ + 12.2 + spread * 0.7);
  camera.position.lerp(camDesired, Math.min(1, dt * 4.2));
  camera.lookAt(camTarget);

  updateHud();
});
`;

  return { html, js };
}
