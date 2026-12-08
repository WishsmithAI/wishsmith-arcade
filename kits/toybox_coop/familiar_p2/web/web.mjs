// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade Sprint 2 — Flagship #6: familiar_p2 ("Frog & Wizard Sky-Builder")
 * Asymmetric Drop-In Familiar Co-Op (Three.js WebGL2, MIT License)
 */

export function buildPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: (recipe && recipe.id) || 'familiar_p2',
    genre: (recipe && recipe.genre) || 'familiar_p2',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: [
      'move_vector',
      'jump',
      'p2_move',
      'p2_place',
      'p2_cycle_tool',
      'toggle_ai',
      'restart',
    ],
    rollback_supported: false,
  };
}

export function buildWeb(recipe) {
  const title = (recipe && recipe.title) || 'Frog & Wizard Sky-Builder';
  const theme = (recipe && recipe.theme) || {
    sky: '#38bdf8',
    ground: '#22c55e',
    accent: '#a855f7',
  };

  const cfgJson = JSON.stringify({
    id: (recipe && recipe.id) || 'familiar_p2',
    genre: (recipe && recipe.genre) || 'familiar_p2',
    title,
    theme,
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade Co-Op</title>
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
    #game-canvas {
      display: block;
      width: 1280px;
      height: 720px;
      cursor: crosshair;
    }
    #hud-tl {
      position: fixed;
      top: 14px;
      left: 18px;
      background: rgba(15, 23, 42, 0.88);
      border: 2px solid rgba(56, 189, 248, 0.78);
      border-radius: 12px;
      padding: 8px 16px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.45);
    }
    #hud-tl .t {
      font-size: 19px;
      font-weight: 800;
      color: #fef08a;
      letter-spacing: 0.01em;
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
      background: rgba(15, 23, 42, 0.88);
      border: 2px solid rgba(168, 85, 247, 0.85);
      border-radius: 12px;
      padding: 10px 18px;
      font-size: 16px;
      font-weight: 800;
      color: #f5d0fe;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.45);
    }
    #hint-box {
      position: fixed;
      left: 180px;
      right: 196px;
      bottom: 14px;
      text-align: center;
      background: rgba(15, 23, 42, 0.86);
      border: 1px solid rgba(148, 163, 184, 0.4);
      border-radius: 10px;
      padding: 9px 16px;
      font-size: 14px;
      color: #e2e8f0;
    }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true">
    <div class="t">${title}</div>
    <div class="s" id="sub-box">Cross the fractured sky islands to the Goal Flagpole!</div>
  </div>
  <div id="score-box" data-hud="true">Tool: Spring Pad · AI Rescue: ON · Stars: 0/10</div>
  <div id="hint-box" data-hud="true">P1: WASD + Space Jump · P2 Familiar: Arrows/Mouse Aim, Enter/Click Place, RightShift Cycle Tool · Tab: Rescue AI · R: Restart</div>
  <script type="module" src="./game.js"></script>
</body>
</html>`;

  const js = `import { createToyboxApp } from './toybox_juice/toybox_3d_runtime.js';

const CFG = ${cfgJson};
const TOOLS = ['Spring Pad', 'Cloud Bridge', 'Updraft'];
const TOOL_COLORS = {
  'Spring Pad': '#a855f7',
  'Cloud Bridge': '#e0f2fe',
  'Updraft': '#22d3ee',
};

const ISLANDS = [
  { x: 0.0, y: 0.0, z: 0.0, rx: 3.1, rz: 2.9 },
  { x: 13.0, y: 0.7, z: -1.2, rx: 2.8, rz: 2.7 },
  { x: 26.2, y: 1.5, z: 1.3, rx: 2.8, rz: 2.7 },
  { x: 39.4, y: 2.2, z: -1.0, rx: 2.8, rz: 2.7 },
  { x: 52.8, y: 3.0, z: 1.0, rx: 2.8, rz: 2.7 },
  { x: 66.5, y: 3.6, z: 0.0, rx: 3.7, rz: 3.3 },
];

const STAR_SPOTS = [
  [5.2, 2.8, -0.4],
  [8.4, 3.3, -0.8],
  [18.0, 3.6, 0.0],
  [21.4, 4.1, 0.7],
  [31.2, 4.4, 0.2],
  [34.8, 4.8, -0.4],
  [44.6, 5.2, 0.0],
  [48.2, 5.6, 0.5],
  [58.4, 6.0, 0.5],
  [62.0, 6.1, 0.2],
];

const app = createToyboxApp({
  width: 1280,
  height: 720,
  skyColor: CFG.theme?.sky || '#38bdf8',
  groundColor: CFG.theme?.ground || '#22c55e',
  fogColor: '#bae6fd',
  cameraPos: [3.2, 7.6, 14.5],
  cameraLookAt: [2.2, 1.0, 0.0],
  gameMeta: { id: CFG.id, genre: CFG.genre },
});

const { THREE, scene, camera } = app;
const subBox = document.getElementById('sub-box');
const scoreBox = document.getElementById('score-box');

const GRAVITY = 25.0;
const JUMP_VEL = 10.4;
const P1_SPEED = 7.8;
const P2_SPEED = 13.5;
const COYOTE_MAX = 0.13;
const JUMP_BUF_MAX = 0.13;
const MAX_PLACEMENTS = 12;

// Prevent browser scroll or tab focus steal during play
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
});

// Ambient sky clouds for parallax depth
const cloudGroup = new THREE.Group();
scene.add(cloudGroup);
const cloudMat = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.85,
  metalness: 0.0,
});
const puffGeo = new THREE.SphereGeometry(1.0, 12, 10);
const skyClouds = [];
for (let i = 0; i < 14; i++) {
  const c = new THREE.Group();
  const bx = -10 + i * 7.2;
  const by = -4.5 + (i % 3) * 3.8;
  const bz = -10 - (i % 4) * 4.5;
  c.position.set(bx, by, bz);
  for (let p = 0; p < 3; p++) {
    const puff = new THREE.Mesh(puffGeo, cloudMat);
    puff.position.set((p - 1) * 1.15, p === 1 ? 0.35 : 0, 0);
    puff.scale.set(p === 1 ? 1.45 : 1.0, p === 1 ? 0.95 : 0.72, 1.0);
    c.add(puff);
  }
  cloudGroup.add(c);
  skyClouds.push({ group: c, baseX: bx, speed: 0.35 + (i % 3) * 0.15 });
}

// Build 6 fractured floating sky islands (procedural grass-stone deck + GLB plat_floating_island)
const islandVisuals = [];
const grassMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.48, metalness: 0.05 });
const trimMat = new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.4 });
const rockMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.75 });
const runeMat = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0284c7',
  emissiveIntensity: 0.55,
  roughness: 0.25,
});

for (let i = 0; i < ISLANDS.length; i++) {
  const isl = ISLANDS[i];
  const deck = new THREE.Group();
  deck.position.set(isl.x, isl.y, isl.z);

  // Solid grassy landing plateau aligned exactly to y = isl.y
  const topSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(isl.rx, isl.rx * 0.94, 0.42, 20),
    grassMat
  );
  topSlab.position.y = -0.21;
  topSlab.scale.set(1, 1, isl.rz / isl.rx);
  topSlab.receiveShadow = true;
  topSlab.castShadow = true;
  deck.add(topSlab);

  const edgeRing = new THREE.Mesh(
    new THREE.TorusGeometry(isl.rx * 0.96, 0.08, 8, 24),
    i === ISLANDS.length - 1 ? runeMat : trimMat
  );
  edgeRing.rotation.x = Math.PI / 2;
  edgeRing.scale.set(1, isl.rz / isl.rx, 1);
  edgeRing.position.y = -0.02;
  deck.add(edgeRing);

  const rockCone = new THREE.Mesh(
    new THREE.ConeGeometry(isl.rx * 0.88, 2.3, 9),
    rockMat
  );
  rockCone.rotation.x = Math.PI;
  rockCone.position.y = -1.55;
  rockCone.scale.set(1, 1, isl.rz / isl.rx);
  rockCone.castShadow = true;
  deck.add(rockCone);

  scene.add(deck);

  // Stream pantry plat_floating_island GLB cleanly beneath deck surface
  const glbIsland = app.loadGlbActor('plat_floating_island', {
    position: [isl.x, isl.y - 2.25, isl.z],
    scale: i === ISLANDS.length - 1 ? 2.15 : 1.75,
    fallbackColor: '#4ade80',
    fallbackShape: 'prop',
    upright: true,
  });
  islandVisuals.push({ deck, glbIsland, baseY: isl.y });
}

// Goal Flagpole on final island
const goalIsl = ISLANDS[ISLANDS.length - 1];
const goalPos = { x: goalIsl.x + 0.9, y: goalIsl.y, z: goalIsl.z };
const goalFlagActor = app.loadGlbActor('plat_goal_flagpole', {
  position: [goalPos.x, goalPos.y, goalPos.z],
  scale: 1.35,
  fallbackColor: '#facc15',
  fallbackShape: 'cone',
  upright: true,
});

// Glowing goal beacon ring
const goalRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.15, 0.09, 10, 28),
  new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85 })
);
goalRing.rotation.x = Math.PI / 2;
goalRing.position.set(goalPos.x, goalPos.y + 0.1, goalPos.z);
scene.add(goalRing);

// Collectible Sky Stars
const starGeo = new THREE.OctahedronGeometry(0.42, 0);
const starMat = new THREE.MeshStandardMaterial({
  color: '#fde047',
  emissive: '#f59e0b',
  emissiveIntensity: 0.55,
  roughness: 0.2,
  metalness: 0.35,
});
const stars = STAR_SPOTS.map((pt) => {
  const mesh = new THREE.Mesh(starGeo, starMat);
  mesh.position.set(pt[0], pt[1], pt[2]);
  mesh.castShadow = true;
  scene.add(mesh);
  return { x: pt[0], y: pt[1], z: pt[2], taken: false, mesh };
});

// Actors: P1 Adventurer, P2 Flying Rain Frog Familiar, P2 Wizard Companion
const p1Actor = app.loadGlbActor('anim_hero_adventurer', {
  position: [0, 0, 0],
  scale: 1.05,
  fallbackColor: '#22c55e',
  fallbackShape: 'capsule',
});

const frogActor = app.loadGlbActor('anim_rain_frog', {
  position: [5.4, 2.2, 0],
  scale: 0.95,
  fallbackColor: '#4ade80',
  fallbackShape: 'sphere',
});

const wizardActor = app.loadGlbActor('anim_hero_wizard', {
  position: [4.2, 3.0, -1.5],
  scale: 0.95,
  fallbackColor: '#a855f7',
  fallbackShape: 'cone',
});

// Glowing halo around the flying frog familiar
const haloGroup = new THREE.Group();
const haloOuter = new THREE.Mesh(
  new THREE.TorusGeometry(0.85, 0.06, 10, 28),
  new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.88 })
);
haloOuter.rotation.x = Math.PI / 2;
haloGroup.add(haloOuter);
const haloInner = new THREE.Mesh(
  new THREE.TorusGeometry(0.55, 0.04, 8, 20),
  new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85 })
);
haloInner.rotation.x = Math.PI / 2;
haloGroup.add(haloInner);
frogActor.group.add(haloGroup);

// Placement reticle on chasm plane
const reticleGroup = new THREE.Group();
const reticleRingMat = new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.9 });
const reticleRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.075, 10, 32), reticleRingMat);
reticleRing.rotation.x = Math.PI / 2;
reticleGroup.add(reticleRing);

const reticleDiscMat = new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.25 });
const reticleDisc = new THREE.Mesh(new THREE.CircleGeometry(1.05, 24), reticleDiscMat);
reticleDisc.rotation.x = -Math.PI / 2;
reticleGroup.add(reticleDisc);
scene.add(reticleGroup);

// Game State
const p1 = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  onGround: true,
  coyote: COYOTE_MAX,
  jumpBuf: 0,
  facing: Math.PI / 2,
  islandIndex: 0,
  checkpoint: { x: 0, y: 0, z: 0 },
};

const p2 = {
  x: 5.8,
  y: 0.2,
  z: 0.0,
  toolIdx: 0,
  manualActed: false,
  lastPointerX: null,
  lastPointerY: null,
};

let rescueAi = true;
let rescueCooldown = 0;
let starsCollected = 0;
let bounces = 0;
let rescues = 0;
let score = 0;
let won = false;
let elapsedTime = 0;
let startedVoice = false;
let camPos = new THREE.Vector3(3.2, 7.6, 14.5);
let camLook = new THREE.Vector3(2.2, 1.0, 0.0);

const placements = [];
const raycaster = new THREE.Raycaster();
const ndcVec = new THREE.Vector2();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function getLocalGroundElevation(x) {
  let best = ISLANDS[0];
  let bestDist = Infinity;
  for (let i = 0; i < ISLANDS.length; i++) {
    const d = Math.abs(x - ISLANDS[i].x);
    if (d < bestDist) {
      bestDist = d;
      best = ISLANDS[i];
    }
  }
  return best.y;
}

function findSupportingIsland(x, z, y) {
  for (let i = 0; i < ISLANDS.length; i++) {
    const isl = ISLANDS[i];
    const nx = (x - isl.x) / (isl.rx + 0.25);
    const nz = (z - isl.z) / (isl.rz + 0.25);
    if (nx * nx + nz * nz <= 1.0 && y >= isl.y - 0.8 && y <= isl.y + 0.65) {
      return { index: i, island: isl };
    }
  }
  return null;
}

function isOverIsland(x, z) {
  for (let i = 0; i < ISLANDS.length; i++) {
    const isl = ISLANDS[i];
    const nx = (x - isl.x) / (isl.rx + 0.35);
    const nz = (z - isl.z) / (isl.rz + 0.35);
    if (nx * nx + nz * nz <= 1.0) return true;
  }
  return false;
}

function updateHud() {
  const toolName = TOOLS[p2.toolIdx];
  const aiLabel = rescueAi ? 'ON' : 'OFF (P2)';
  scoreBox.textContent =
    'Tool: ' + toolName + ' · AI Rescue: ' + aiLabel + ' · Stars: ' + starsCollected + '/' + stars.length + ' · Score: ' + score;
  if (won) {
    subBox.textContent = 'SKY GOAL REACHED! Team Victory! Press R to Play Again';
  } else if (rescueAi) {
    subBox.textContent = 'Leap the chasms! Rain Frog AI catches your fall, or P2 takes over anytime!';
  } else {
    subBox.textContent = 'P2 Active! Place ' + toolName + ' over gaps to launch P1 skyward!';
  }
}

function createSpringPadVisual(pos, isAi) {
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.5, 0.22, 20),
    new THREE.MeshStandardMaterial({
      color: isAi ? '#22d3ee' : '#a855f7',
      emissive: isAi ? '#0891b2' : '#7e22ce',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  ring.position.set(pos[0], pos[1] + 0.11, pos[2]);
  ring.receiveShadow = true;
  scene.add(ring);

  const actor = app.loadGlbActor('anim_plat_spring_bounce', {
    position: [pos[0], pos[1] + 0.08, pos[2]],
    scale: 1.18,
    fallbackColor: '#c084fc',
    fallbackShape: 'box',
    upright: true,
  });
  actor.squash(1.32, 0.65, 1.32);
  return { root: ring, actor };
}

function createCloudBridgeVisual(pos) {
  const grp = new THREE.Group();
  grp.position.set(pos[0], pos[1], pos[2]);
  const mat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#bae6fd',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.48, 2.9), mat);
  top.position.y = -0.24;
  top.castShadow = true;
  top.receiveShadow = true;
  grp.add(top);
  const puffG = new THREE.SphereGeometry(0.85, 12, 10);
  for (let i = -1; i <= 1; i++) {
    const pf = new THREE.Mesh(puffG, mat);
    pf.position.set(i * 1.25, -0.35, 0);
    pf.scale.set(1.1, 0.55, 1.25);
    grp.add(pf);
  }
  scene.add(grp);
  return { root: grp, actor: null };
}

function createUpdraftVisual(pos) {
  const grp = new THREE.Group();
  grp.position.set(pos[0], pos[1], pos[2]);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.78 });
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.35 - i * 0.12, 0.07, 8, 24), ringMat);
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.35 + i * 1.1;
    grp.add(r);
    rings.push(r);
  }
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.45, 5.2, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  col.position.y = 2.6;
  grp.add(col);
  scene.add(grp);
  return { root: grp, actor: null, rings };
}

function removePlacement(item) {
  if (!item) return;
  if (item.root) scene.remove(item.root);
  if (item.actor && item.actor.group) scene.remove(item.actor.group);
}

function placeTool(kind, x, y, z, { byAi = false } = {}) {
  while (placements.length >= MAX_PLACEMENTS) {
    const oldest = placements.shift();
    removePlacement(oldest);
  }
  const px = clamp(x, -4, 72);
  const py = clamp(y, -3.5, 9.0);
  const pz = clamp(z, -6.5, 6.5);

  let visual;
  if (kind === 'Spring Pad') {
    visual = createSpringPadVisual([px, py, pz], byAi);
  } else if (kind === 'Cloud Bridge') {
    visual = createCloudBridgeVisual([px, py, pz]);
  } else {
    visual = createUpdraftVisual([px, py, pz]);
  }

  const item = {
    kind,
    x: px,
    y: py,
    z: pz,
    byAi,
    cooldown: 0,
    bobOffset: 0,
    root: visual.root,
    actor: visual.actor,
    rings: visual.rings || null,
  };
  placements.push(item);

  const burstColor = byAi ? '#22d3ee' : TOOL_COLORS[kind] || '#a855f7';
  app.spawnBurst([px, py + 0.35, pz], burstColor, 14);
  frogActor.squash(1.26, 0.76, 1.26);
  wizardActor.setAnim('wave');
  if (byAi) {
    app.playSfx('coin');
    app.triggerVoice('guide_qa_healed');
  } else {
    app.playSfx('pop');
    app.triggerVoice('builder_edit_done');
  }
  updateHud();
  return item;
}

function hasSupportNearby(x, z) {
  for (let i = 0; i < placements.length; i++) {
    const pl = placements[i];
    const dx = pl.x - x;
    const dz = pl.z - z;
    if (dx * dx + dz * dz < 6.8) return true;
  }
  return false;
}

function triggerP1Jump() {
  p1.vy = JUMP_VEL;
  p1.onGround = false;
  p1.coyote = 0;
  p1.jumpBuf = 0;
  p1Actor.squash(0.76, 1.32, 0.76);
  p1Actor.setAnim('jump');
  app.playSfx('jump');
  app.spawnBurst([p1.x, p1.y + 0.1, p1.z], '#e2e8f0', 7);
}

function resetGame() {
  for (const pl of placements) removePlacement(pl);
  placements.length = 0;

  p1.x = 0;
  p1.y = 0;
  p1.z = 0;
  p1.vx = 0;
  p1.vy = 0;
  p1.vz = 0;
  p1.onGround = true;
  p1.coyote = COYOTE_MAX;
  p1.jumpBuf = 0;
  p1.facing = Math.PI / 2;
  p1.islandIndex = 0;
  p1.checkpoint = { x: 0, y: 0, z: 0 };

  p2.x = 5.8;
  p2.y = 0.2;
  p2.z = 0.0;
  p2.toolIdx = 0;
  p2.manualActed = false;

  rescueAi = true;
  rescueCooldown = 0;
  starsCollected = 0;
  bounces = 0;
  rescues = 0;
  score = 0;
  won = false;

  for (const st of stars) {
    st.taken = false;
    st.mesh.visible = true;
  }

  p1Actor.group.position.set(0, 0, 0);
  p1Actor.setAnim('idle');
  frogActor.group.position.set(p2.x, p2.y + 1.8, p2.z);
  wizardActor.group.position.set(p2.x - 1.3, p2.y + 2.5, p2.z - 1.4);
  updateHud();
  app.triggerVoice('builder_start');
}

function cycleTool() {
  p2.toolIdx = (p2.toolIdx + 1) % TOOLS.length;
  const col = TOOL_COLORS[TOOLS[p2.toolIdx]] || '#a855f7';
  reticleRingMat.color.set(col);
  reticleDiscMat.color.set(col);
  app.playSfx('click');
  updateHud();
}

function markP2Manual() {
  if (!p2.manualActed) {
    p2.manualActed = true;
    rescueAi = false;
  }
}

// Register Wishsmith Passport immediately on load
app.registerPassport({
  getState: () => ({
    p1: {
      x: Number(p1.x.toFixed(2)),
      y: Number(p1.y.toFixed(2)),
      z: Number(p1.z.toFixed(2)),
      vx: Number(p1.vx.toFixed(2)),
      vy: Number(p1.vy.toFixed(2)),
      onGround: p1.onGround,
      islandIndex: p1.islandIndex,
    },
    p2: {
      x: Number(p2.x.toFixed(2)),
      y: Number(p2.y.toFixed(2)),
      z: Number(p2.z.toFixed(2)),
      tool: TOOLS[p2.toolIdx],
      rescueAi,
    },
    placements: placements.length,
    starsCollected,
    totalStars: stars.length,
    bounces,
    rescues,
    score,
    won,
    time: Number(elapsedTime.toFixed(2)),
  }),
  sendAction: (action) => {
    if (!action || typeof action !== 'object') return;
    if (action.type === 'restart') {
      resetGame();
      return;
    }
    if (action.type === 'jump') {
      p1.jumpBuf = JUMP_BUF_MAX;
      return;
    }
    if (action.type === 'move_vector') {
      const mx = Number(action.x ?? action.dx ?? 0);
      const mz = Number(action.y ?? action.dz ?? 0);
      p1.vx = clamp(mx, -1, 1) * P1_SPEED;
      p1.vz = clamp(mz, -1, 1) * P1_SPEED;
      return;
    }
    if (action.type === 'p2_move') {
      markP2Manual();
      if (typeof action.x === 'number') p2.x = clamp(action.x, -4, 72);
      else p2.x = clamp(p2.x + Number(action.dx || 0), -4, 72);
      if (typeof action.z === 'number') p2.z = clamp(action.z, -6.5, 6.5);
      else p2.z = clamp(p2.z + Number(action.dz || 0), -6.5, 6.5);
      p2.y = typeof action.y === 'number' ? clamp(action.y, -3.5, 8.5) : getLocalGroundElevation(p2.x);
      return;
    }
    if (action.type === 'p2_place') {
      markP2Manual();
      const tool = action.tool && TOOLS.includes(action.tool) ? action.tool : TOOLS[p2.toolIdx];
      placeTool(tool, p2.x, p2.y, p2.z, { byAi: false });
      return;
    }
    if (action.type === 'p2_cycle_tool') {
      markP2Manual();
      cycleTool();
      return;
    }
    if (action.type === 'toggle_ai') {
      rescueAi = !rescueAi;
      updateHud();
    }
  },
});

updateHud();

app.startLoop((dt, rawDt, elapsed) => {
  elapsedTime = elapsed;

  if (!startedVoice && elapsed > 0.25) {
    startedVoice = true;
    app.triggerVoice('builder_start');
  }

  // Hotkey actions
  if (app.input.justPressed('KeyR')) {
    resetGame();
    return;
  }
  if (app.input.justPressed('Tab')) {
    rescueAi = !rescueAi;
    app.playSfx('click');
    updateHud();
  }
  if (app.input.justPressed('ShiftRight')) {
    markP2Manual();
    cycleTool();
  }

  // Animate sky clouds, goal ring, stars, and familiar halo even smoothly
  for (let i = 0; i < skyClouds.length; i++) {
    const sc = skyClouds[i];
    sc.group.position.x = sc.baseX + Math.sin(elapsed * 0.18 * sc.speed + i) * 2.2;
  }
  goalRing.rotation.z = elapsed * 1.4;
  goalRing.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.08);
  haloOuter.rotation.z = elapsed * 2.4;
  haloInner.rotation.z = -elapsed * 3.2;
  reticleRing.rotation.z = elapsed * 1.9;

  for (let i = 0; i < stars.length; i++) {
    const st = stars[i];
    if (st.taken) continue;
    st.mesh.rotation.y = elapsed * 2.4 + i * 0.5;
    st.mesh.position.y = st.y + Math.sin(elapsed * 3.1 + i) * 0.2;
  }

  if (dt <= 0) {
    // Still render actors smoothly during hitstop freeze
    p1Actor.update(0, false);
    frogActor.update(0, false);
    wizardActor.update(0, false);
    return;
  }

  rescueCooldown = Math.max(0, rescueCooldown - dt);

  // P1 Input & Movement
  if (!won) {
    const axis1 = app.input.axisP1();
    const hasMove1 = Math.abs(axis1.x) > 0.05 || Math.abs(axis1.y) > 0.05;
    if (hasMove1) {
      const len = Math.hypot(axis1.x, axis1.y) || 1;
      const nx = axis1.x / len;
      const nz = axis1.y / len;
      const targetVx = nx * P1_SPEED;
      const targetVz = nz * P1_SPEED;
      const accel = p1.onGround ? 14 : 6.5;
      p1.vx += (targetVx - p1.vx) * Math.min(1, accel * dt);
      p1.vz += (targetVz - p1.vz) * Math.min(1, accel * dt);
      p1.facing = Math.atan2(p1.vx, p1.vz);
    } else if (p1.onGround) {
      p1.vx *= Math.pow(0.001, dt);
      p1.vz *= Math.pow(0.001, dt);
      if (Math.abs(p1.vx) < 0.08) p1.vx = 0;
      if (Math.abs(p1.vz) < 0.08) p1.vz = 0;
    }

    if (app.input.p1Action()) {
      p1.jumpBuf = JUMP_BUF_MAX;
    } else {
      p1.jumpBuf = Math.max(0, p1.jumpBuf - dt);
    }

    if (p1.onGround) {
      p1.coyote = COYOTE_MAX;
    } else {
      p1.coyote = Math.max(0, p1.coyote - dt);
    }

    if (p1.jumpBuf > 0 && p1.coyote > 0) {
      triggerP1Jump();
    }

    // Gravity & position step
    const prevY = p1.y;
    p1.vy -= GRAVITY * dt;
    p1.x += p1.vx * dt;
    p1.y += p1.vy * dt;
    p1.z += p1.vz * dt;
    p1.z = clamp(p1.z, -7.2, 7.2);

    let landed = false;

    // 1. Check 6 floating islands
    const sup = findSupportingIsland(p1.x, p1.z, p1.y);
    if (sup && p1.vy <= 0 && prevY >= sup.island.y - 0.45) {
      if (!p1.onGround && p1.vy < -4) {
        p1Actor.squash(1.26, 0.74, 1.26);
        app.playSfx('click');
      }
      p1.y = sup.island.y;
      p1.vy = 0;
      p1.onGround = true;
      p1.islandIndex = sup.index;
      p1.checkpoint = { x: sup.island.x, y: sup.island.y + 0.1, z: sup.island.z };
      landed = true;
    }

    // 2. Check P2 placed tools (Spring Pad, Cloud Bridge, Updraft)
    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      pl.cooldown = Math.max(0, pl.cooldown - dt);
      if (pl.rings) {
        for (let r = 0; r < pl.rings.length; r++) {
          const ring = pl.rings[r];
          ring.position.y = ((elapsed * 2.8 + r * 1.1) % 4.4) + 0.25;
          ring.rotation.z = elapsed * (2.2 + r * 0.5);
        }
      }

      const dx = p1.x - pl.x;
      const dz = p1.z - pl.z;
      const distXZ = Math.hypot(dx, dz);

      if (pl.kind === 'Spring Pad') {
        if (pl.actor) pl.actor.update(dt, false);
        if (pl.cooldown <= 0 && distXZ < 1.85 && p1.y >= pl.y - 0.6 && p1.y <= pl.y + 1.55 && p1.vy <= 4.0) {
          pl.cooldown = 0.35;
          p1.y = pl.y + 0.35;
          p1.vy = 17.2;
          // Sky-launch arc forward across the chasm
          p1.vx = Math.max(p1.vx, 10.6);
          p1.onGround = false;
          p1.coyote = 0;
          bounces += 1;
          score += 50;

          if (pl.actor) {
            pl.actor.setAnim('activate');
            pl.actor.squash(1.42, 0.55, 1.42);
            pl.actor.kick(6.5);
          }
          p1Actor.squash(0.72, 1.38, 0.72);
          p1Actor.setAnim('jump');
          app.hitStop.trigger(0.045);
          app.shake.addTrauma(0.28);
          app.spawnBurst([pl.x, pl.y + 0.5, pl.z], pl.byAi ? '#22d3ee' : '#a855f7', 16);
          app.playSfx('boost');
          app.triggerVoice(pl.byAi ? 'guide_qa_healed' : 'builder_edit_done');
          updateHud();
        }
      } else if (pl.kind === 'Cloud Bridge') {
        if (Math.abs(dx) <= 2.25 && Math.abs(dz) <= 1.65 && p1.vy <= 0 && prevY >= pl.y - 0.5 && p1.y <= pl.y + 0.55) {
          if (!p1.onGround && p1.vy < -3) {
            pl.bobOffset = -0.25;
            p1Actor.squash(1.2, 0.8, 1.2);
            app.spawnBurst([p1.x, pl.y + 0.1, p1.z], '#e0f2fe', 8);
          }
          p1.y = pl.y;
          p1.vy = 0;
          p1.onGround = true;
          landed = true;
        }
        pl.bobOffset *= Math.pow(0.01, dt);
        if (pl.root) pl.root.position.y = pl.y + pl.bobOffset + Math.sin(elapsed * 2.5 + i) * 0.06;
      } else if (pl.kind === 'Updraft') {
        if (distXZ < 2.05 && p1.y >= pl.y - 0.8 && p1.y <= pl.y + 5.8) {
          p1.vy = Math.max(p1.vy + 26 * dt, 12.2);
          p1.vx = Math.max(p1.vx, 9.4);
          p1.onGround = false;
          if (pl.cooldown <= 0) {
            pl.cooldown = 0.45;
            app.spawnBurst([p1.x, p1.y, p1.z], '#22d3ee', 10);
            app.playSfx('jump');
          }
        }
      }
    }

    if (!landed && p1.vy < 0) {
      p1.onGround = false;
    }

    // Collect sky stars
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      if (st.taken) continue;
      const d = Math.hypot(p1.x - st.x, p1.y + 0.7 - st.y, p1.z - st.z);
      if (d < 1.35) {
        st.taken = true;
        st.mesh.visible = false;
        starsCollected += 1;
        score += 100;
        app.spawnBurst([st.x, st.y, st.z], '#fde047', 14);
        app.playSfx('coin');
        p1Actor.kick(3.2);
        updateHud();
      }
    }

    // Smart Rescue AI: if P1 leaps off a ledge over a gap, Frog swoops under P1 and drops a live Spring Pad!
    if (rescueAi && !p1.onGround && !isOverIsland(p1.x, p1.z)) {
      const fallingTowardGap = p1.vy < 4.5 || p1.y < getLocalGroundElevation(p1.x) + 1.2;
      if (fallingTowardGap && rescueCooldown <= 0 && !hasSupportNearby(p1.x, p1.z)) {
        const rx = p1.x + clamp(p1.vx * 0.14, -1.0, 2.2);
        const ry = Math.max(-2.6, p1.y - 1.15);
        const rz = p1.z + clamp(p1.vz * 0.12, -0.8, 0.8);
        p2.x = rx;
        p2.y = ry;
        p2.z = rz;
        placeTool('Spring Pad', rx, ry, rz, { byAi: true });
        rescues += 1;
        rescueCooldown = 0.72;
        updateHud();
      }
    }

    // Respawn on last island if fallen below the sky clouds
    if (p1.y < -8.5) {
      p1.x = p1.checkpoint.x;
      p1.y = p1.checkpoint.y + 0.6;
      p1.z = p1.checkpoint.z;
      p1.vx = 0;
      p1.vy = 0;
      p1.vz = 0;
      app.playSfx('hit');
      app.shake.addTrauma(0.25);
      app.spawnBurst([p1.x, p1.y, p1.z], '#38bdf8', 14);
    }

    // Goal Flagpole check
    const distGoal = Math.hypot(p1.x - goalPos.x, p1.y - goalPos.y, p1.z - goalPos.z);
    if (distGoal < 2.25) {
      won = true;
      score += 500;
      p1.vx = 0;
      p1.vz = 0;
      p1Actor.setAnim('wave');
      wizardActor.setAnim('wave');
      frogActor.setAnim('wave');
      app.playSfx('win');
      app.triggerVoice('guide_celebrate');
      app.spawnBurst([goalPos.x, goalPos.y + 1.6, goalPos.z], '#fde047', 28);
      app.shake.addTrauma(0.32);
      updateHud();
    }
  }

  // P2 Familiar Control (Arrows or Mouse aim + Enter/Click place)
  const axis2 = app.input.axisP2();
  const arrowMoving = Math.abs(axis2.x) > 0.05 || Math.abs(axis2.y) > 0.05;
  if (arrowMoving) {
    markP2Manual();
    p2.x = clamp(p2.x + axis2.x * P2_SPEED * dt, -4, 72);
    p2.z = clamp(p2.z + axis2.y * P2_SPEED * dt, -6.5, 6.5);
    p2.y = getLocalGroundElevation(p2.x);
  }

  // Mouse cursor raycast onto local sky plane
  const ptr = app.input.pointer;
  if (ptr.x !== 0 || ptr.y !== 0) {
    if (p2.lastPointerX === null) {
      p2.lastPointerX = ptr.x;
      p2.lastPointerY = ptr.y;
    } else if (Math.hypot(ptr.x - p2.lastPointerX, ptr.y - p2.lastPointerY) > 18) {
      p2.lastPointerX = ptr.x;
      p2.lastPointerY = ptr.y;
      markP2Manual();
    }
    if (p2.manualActed || ptr.justDown) {
      ndcVec.set(ptr.ndcX, ptr.ndcY);
      raycaster.setFromCamera(ndcVec, camera);
      aimPlane.constant = -getLocalGroundElevation(p1.x + 5.0);
      if (raycaster.ray.intersectPlane(aimPlane, hitPoint)) {
        p2.x = clamp(hitPoint.x, -4, 72);
        p2.z = clamp(hitPoint.z, -6.5, 6.5);
        p2.y = getLocalGroundElevation(p2.x);
      }
    }
  }

  if (app.input.justPressed('Enter') || ptr.justDown) {
    markP2Manual();
    placeTool(TOOLS[p2.toolIdx], p2.x, p2.y, p2.z, { byAi: false });
  }

  // When AI Rescue is ON and P2 hasn't acted, Rain Frog Familiar hovers ahead over the next chasm
  if (rescueAi && rescueCooldown <= 0.15) {
    const hoverTargetX = p1.x + 4.4;
    const hoverTargetZ = p1.z * 0.7;
    const hoverTargetY = getLocalGroundElevation(hoverTargetX);
    p2.x += (hoverTargetX - p2.x) * Math.min(1, 5.5 * dt);
    p2.z += (hoverTargetZ - p2.z) * Math.min(1, 5.5 * dt);
    p2.y += (hoverTargetY - p2.y) * Math.min(1, 5.5 * dt);
  }

  // Update P1 actor visual
  p1Actor.group.position.set(p1.x, p1.y, p1.z);
  p1Actor.setFacing(p1.facing);
  const p1Moving = Math.hypot(p1.vx, p1.vz) > 0.35;
  if (!won) {
    if (!p1.onGround) p1Actor.setAnim('jump');
    else if (p1Moving) p1Actor.setAnim('run');
    else p1Actor.setAnim('idle');
  }
  p1Actor.update(dt, p1Moving && p1.onGround);

  // Update Flying Rain Frog & Wizard Familiar visuals + placement reticle
  const frogTargetX = p2.x;
  const frogTargetY = p2.y + 1.85 + Math.sin(elapsed * 3.6) * 0.22;
  const frogTargetZ = p2.z;
  frogActor.group.position.x += (frogTargetX - frogActor.group.position.x) * Math.min(1, 12 * dt);
  frogActor.group.position.y += (frogTargetY - frogActor.group.position.y) * Math.min(1, 12 * dt);
  frogActor.group.position.z += (frogTargetZ - frogActor.group.position.z) * Math.min(1, 12 * dt);
  frogActor.setFacing(Math.sin(elapsed * 1.4) * 0.35);
  frogActor.setAnim(won ? 'wave' : 'idle');
  frogActor.update(dt, true);

  const wizTargetX = frogActor.group.position.x - 1.5;
  const wizTargetY = frogActor.group.position.y + 0.85 + Math.cos(elapsed * 2.8) * 0.25;
  const wizTargetZ = frogActor.group.position.z - 1.5;
  wizardActor.group.position.x += (wizTargetX - wizardActor.group.position.x) * Math.min(1, 7 * dt);
  wizardActor.group.position.y += (wizTargetY - wizardActor.group.position.y) * Math.min(1, 7 * dt);
  wizardActor.group.position.z += (wizTargetZ - wizardActor.group.position.z) * Math.min(1, 7 * dt);
  wizardActor.setFacing(Math.atan2(p2.x - wizTargetX, p2.z - wizTargetZ));
  wizardActor.update(dt, true);

  reticleGroup.position.set(p2.x, p2.y + 0.05, p2.z);
  const pulse = 1 + Math.sin(elapsed * 5.0) * 0.08;
  reticleGroup.scale.set(pulse, 1, pulse);

  goalFlagActor.update(dt, false);

  // Smooth spring camera tracking P1 + P2 cursor
  const targetCamX = p1.x * 0.78 + p2.x * 0.22 + 2.8;
  const targetCamY = Math.max(p1.y, 0) * 0.55 + 7.4;
  const targetCamZ = p1.z * 0.35 + 14.4;
  const targetLookX = p1.x * 0.75 + p2.x * 0.25 + 1.8;
  const targetLookY = Math.max(p1.y, 0) * 0.55 + 0.9;
  const targetLookZ = p1.z * 0.3;

  camPos.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), Math.min(1, 5.5 * dt));
  camLook.lerp(new THREE.Vector3(targetLookX, targetLookY, targetLookZ), Math.min(1, 6.5 * dt));
  camera.position.copy(camPos);
  camera.lookAt(camLook);
});
`;

  return { html, js };
}
