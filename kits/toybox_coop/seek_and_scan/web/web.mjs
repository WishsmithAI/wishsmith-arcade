// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade Sprint 2 — Flagship #5: seek_and_scan ("Lantern Meadow Treasure Hunt")
 * Cozy lantern-sonar treasure hunt with hot/cold chime feedback & 2P beam triangulation!
 * MIT License — Original clean-room code using Wishsmith Toybox 3D Runtime.
 */

export function buildPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id || 'seek_and_scan',
    genre: 'seek_and_scan',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: [
      'move_p1',
      'move_p2',
      'dig_p1',
      'dig_p2',
      'toggle_ai_p2',
      'reset_hunt',
    ],
    rollback_supported: false,
  };
}

export function buildWeb(recipe) {
  const title = recipe.title || 'Lantern Meadow Treasure Hunt';
  const cfgJson = JSON.stringify({
    id: recipe.id || 'seek_and_scan',
    title,
    genre: recipe.genre || 'seek_and_scan',
    theme: {
      sky: recipe.theme?.sky || '#1e1b4b',
      ground: recipe.theme?.ground || '#14532d',
      accent: recipe.theme?.accent || '#fbbf24',
    },
    pantry_assets: recipe.pantry_assets || [
      'anim_hero_gardener',
      'anim_cozy_lantern_sway',
      'anim_party_treasure_chest',
      'anim_earthworm_buddy',
      'plat_star_coin',
      'party_gift_box',
    ],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f0d2e; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:8px 16px; min-width:250px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bae6fd; margin-top:2px; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(56,189,248,0.85); border-radius:12px; padding:10px 18px; font-size:16px; font-weight:800; color:#fde047; text-align:right; }
    #hint-box { position:fixed; left:180px;right:196px;bottom:14px; text-align:center; background:rgba(15,23,42,0.86); border:1px solid rgba(251,191,36,0.45); border-radius:10px; padding:9px 16px; font-size:14px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true">
    <div class="t">${title}</div>
    <div class="s" id="sonar-sub">Sonar: Scanning Meadow · P2 Scout: AI ON</div>
  </div>
  <div id="score-box" data-hud="true">Chests: 0/5 · Score: 0</div>
  <div id="hint-box" data-hud="true">P1: WASD + Space (Dig) · P2: Arrows + Enter (Dig) · Tab: Toggle P2 AI Scout · Triangulate both lanterns for 2x Bonus! · R: New Hunt</div>
  <script type="module" src="./game.js"></script>
</body>
</html>`;

  const js = `import { createToyboxApp } from './toybox_juice/toybox_3d_runtime.js';

const CFG = ${cfgJson};

const canvas = document.getElementById('game-canvas');
const sonarSubEl = document.getElementById('sonar-sub');
const scoreBoxEl = document.getElementById('score-box');
const hintBoxEl = document.getElementById('hint-box');

const app = createToyboxApp({
  canvas,
  width: 1280,
  height: 720,
  skyColor: CFG.theme.sky || '#1e1b4b',
  groundColor: CFG.theme.ground || '#14532d',
  fogColor: '#13103a',
  cameraPos: [0, 14.5, 16.5],
  cameraLookAt: [0, 0.4, 0.5],
  gameMeta: { id: CFG.id, genre: CFG.genre },
});

const { THREE, scene, camera, input, shake, hitStop, loadGlbActor, spawnBurst, playSfx, triggerVoice, registerPassport, startLoop } = app;

const FIELD_W = 10.5;
const FIELD_D = 7.4;
const TRIANGULATE_RANGE = 4.1;
const DIG_RANGE = 2.6;

const COL_COLD = new THREE.Color('#38bdf8');
const COL_WARM = new THREE.Color('#fbbf24');
const COL_HOT = new THREE.Color('#fb7185');
const COL_TRI = new THREE.Color('#fef08a');

// Safe harmonic sonar chime synthesizer (zero-CDN, headless-safe)
let chimeCtx = null;
function playSonarChime(warmth, isTriangulated) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!chimeCtx) chimeCtx = new Ctx();
    if (chimeCtx.state === 'suspended') {
      chimeCtx.resume().catch(() => {});
    }
    const now = chimeCtx.currentTime;
    const osc = chimeCtx.createOscillator();
    const gain = chimeCtx.createGain();
    const baseHz = isTriangulated ? 987.77 : 330 + warmth * 550;
    osc.type = isTriangulated ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * (isTriangulated ? 1.25 : 1.12), now + 0.14);
    gain.gain.setValueAtTime(0.045 + warmth * 0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(chimeCtx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {
    // Headless or muted context safe no-op
  }
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function dist2D(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

function warmthToColor(warmth, outColor) {
  if (warmth < 0.5) {
    outColor.copy(COL_COLD).lerp(COL_WARM, warmth * 2);
  } else {
    outColor.copy(COL_WARM).lerp(COL_HOT, (warmth - 0.5) * 2);
  }
  return outColor;
}

function warmthLabel(warmth, triangulated) {
  if (triangulated) return '2x TRIANGULATED!';
  if (warmth >= 0.72) return 'RED-HOT!';
  if (warmth >= 0.35) return 'WARM';
  return 'COLD';
}

// --- Enchanted Twilight Meadow Scenery (immediate frame 1) ---
const meadowGroup = new THREE.Group();
scene.add(meadowGroup);

const groundMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(16.5, 17.2, 0.7, 48),
  new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9, metalness: 0.04 })
);
groundMesh.position.y = -0.35;
groundMesh.receiveShadow = true;
meadowGroup.add(groundMesh);

const innerGlade = new THREE.Mesh(
  new THREE.CircleGeometry(12.2, 48),
  new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.88, metalness: 0.02 })
);
innerGlade.rotation.x = -Math.PI / 2;
innerGlade.position.y = 0.01;
innerGlade.receiveShadow = true;
meadowGroup.add(innerGlade);

// Fairy ring border & stepping stones
const ringGeo = new THREE.RingGeometry(11.4, 11.75, 48);
const ringMat = new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.28, side: THREE.DoubleSide });
const fairyRing = new THREE.Mesh(ringGeo, ringMat);
fairyRing.rotation.x = -Math.PI / 2;
fairyRing.position.y = 0.02;
meadowGroup.add(fairyRing);

const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
const stonePositions = [
  [-6, -4], [-2.5, -2.5], [1.5, -3.5], [6, -2],
  [-5.5, 3.5], [-1.5, 2], [2.5, 3.8], [6.5, 4.2],
];
for (const [sx, sz] of stonePositions) {
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.08, 10), stoneMat);
  stone.position.set(sx, 0.03, sz);
  stone.receiveShadow = true;
  meadowGroup.add(stone);
}

// Cozy twilight shrubs & glowing mushroom clusters around the perimeter
const shrubMat = new THREE.MeshStandardMaterial({ color: '#0f3f24', roughness: 0.85 });
const capMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.7, roughness: 0.3 });
const stemMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 });

for (let i = 0; i < 16; i++) {
  const ang = (i / 16) * Math.PI * 2;
  const rad = 12.6 + (i % 3) * 0.7;
  const x = Math.cos(ang) * rad;
  const z = Math.sin(ang) * (rad * 0.78);
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + (i % 2) * 0.25, 1), shrubMat);
  bush.position.set(x, 0.45, z);
  bush.castShadow = true;
  meadowGroup.add(bush);

  if (i % 2 === 0) {
    const mushStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8), stemMat);
    mushStem.position.set(x * 0.88, 0.12, z * 0.88);
    meadowGroup.add(mushStem);
    const mushCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 10), capMat);
    mushCap.position.set(x * 0.88, 0.28, z * 0.88);
    meadowGroup.add(mushCap);
  }
}

// Corner landmark gift boxes (Pantry asset: party_gift_box)
const cornerLandmarks = [
  [-9.8, -6.5],
  [9.8, -6.5],
  [-9.8, 6.5],
  [9.8, 6.5],
];
for (const [lx, lz] of cornerLandmarks) {
  loadGlbActor('party_gift_box', {
    position: [lx, 0, lz],
    scale: 0.85,
    fallbackColor: '#f472b6',
    fallbackShape: 'box',
    upright: true,
  });
}

// Warm golden fireflies drifting over the meadow
const fireflies = [];
const fireflyGeo = new THREE.SphereGeometry(0.085, 8, 8);
for (let i = 0; i < 42; i++) {
  const fMat = new THREE.MeshBasicMaterial({
    color: i % 4 === 0 ? '#fde047' : '#fbbf24',
    transparent: true,
    opacity: 0.85,
  });
  const mesh = new THREE.Mesh(fireflyGeo, fMat);
  const baseX = (Math.random() - 0.5) * FIELD_W * 2.1;
  const baseZ = (Math.random() - 0.5) * FIELD_D * 2.1;
  const baseY = 0.7 + Math.random() * 2.6;
  mesh.position.set(baseX, baseY, baseZ);
  scene.add(mesh);
  fireflies.push({
    mesh,
    mat: fMat,
    baseX,
    baseY,
    baseZ,
    phase: Math.random() * Math.PI * 2,
    speed: 0.8 + Math.random() * 1.1,
    radius: 0.4 + Math.random() * 0.7,
  });
}

// --- Cast: P1 Gardener + Lantern, P2 Earthworm Buddy + Lantern ---
function createLanternAttachment(parentGroup, offset) {
  const lanternActor = loadGlbActor('anim_cozy_lantern_sway', {
    position: [0, 0, 0],
    scale: 0.68,
    fallbackColor: '#fbbf24',
    fallbackShape: 'sphere',
  });
  parentGroup.add(lanternActor.group);
  lanternActor.group.position.set(offset[0], offset[1], offset[2]);

  const orbMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), orbMat);
  orb.position.set(0, 0.35, 0);
  lanternActor.group.add(orb);

  const light = new THREE.PointLight(0x38bdf8, 3.6, 9.5, 1.35);
  light.position.set(0, 0.48, 0);
  lanternActor.group.add(light);

  const haloMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.95, 28), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, 0.03, 0);
  parentGroup.add(halo);

  return { lanternActor, orbMat, light, haloMat, halo };
}

const p1Actor = loadGlbActor('anim_hero_gardener', {
  position: [-3.2, 0, 2.2],
  scale: 1.0,
  fallbackColor: '#38bdf8',
  fallbackShape: 'capsule',
});
const p1Lantern = createLanternAttachment(p1Actor.group, [0.55, 0.58, 0.32]);

const p2Actor = loadGlbActor('anim_earthworm_buddy', {
  position: [3.2, 0, 2.2],
  scale: 1.0,
  fallbackColor: '#fb7185',
  fallbackShape: 'capsule',
});
const p2Lantern = createLanternAttachment(p2Actor.group, [-0.52, 0.52, 0.3]);

// --- Expanding Ground Sonar Rings ---
const sonarRings = [];
const sonarRingGeo = new THREE.RingGeometry(0.84, 1.0, 32);

function emitSonarRing(x, z, color, maxRadius, speed) {
  const mat = new THREE.MeshBasicMaterial({
    color: color.clone(),
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(sonarRingGeo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.04, z);
  mesh.scale.setScalar(0.45);
  scene.add(mesh);
  sonarRings.push({
    mesh,
    mat,
    radius: 0.45,
    maxRadius,
    speed,
  });
}

// --- 2P Triangulation Beam Visuals ---
function makeTriBeam() {
  const geo = new THREE.CylinderGeometry(0.06, 0.14, 1, 10, 1, true);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}
const triBeam1 = makeTriBeam();
const triBeam2 = makeTriBeam();

const triBeaconMat = new THREE.MeshBasicMaterial({
  color: '#fef08a',
  transparent: true,
  opacity: 0.85,
  side: THREE.DoubleSide,
});
const triBeacon = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 32), triBeaconMat);
triBeacon.rotation.x = -Math.PI / 2;
triBeacon.position.y = 0.06;
triBeacon.visible = false;
scene.add(triBeacon);

// --- Buried Treasure Chests & Star Coins ---
const TOTAL_CHESTS = 5;
const chests = [];
const coins = [];

const CHEST_PRESET_SPOTS = [
  [-6.8, -3.8],
  [0.2, -4.8],
  [6.9, -2.6],
  [-5.2, 3.8],
  [5.8, 3.4],
];

const COIN_PRESET_SPOTS = [
  [-3.8, -1.2],
  [3.6, -1.4],
  [0.0, 0.8],
  [-7.5, 0.5],
  [7.6, 0.6],
  [0.0, 5.2],
];

function clearHuntEntities() {
  for (const c of chests) {
    if (c.actor && c.actor.group) scene.remove(c.actor.group);
    if (c.mound) scene.remove(c.mound);
    if (c.shimmer) scene.remove(c.shimmer);
  }
  chests.length = 0;

  for (const coin of coins) {
    if (coin.actor && coin.actor.group) scene.remove(coin.actor.group);
  }
  coins.length = 0;
}

function generateChestCoords() {
  const spots = [];
  for (let i = 0; i < TOTAL_CHESTS; i++) {
    const base = CHEST_PRESET_SPOTS[i];
    const jx = (Math.random() - 0.5) * 2.2;
    const jz = (Math.random() - 0.5) * 1.8;
    spots.push([
      clamp(base[0] + jx, -FIELD_W + 1.4, FIELD_W - 1.4),
      clamp(base[1] + jz, -FIELD_D + 1.4, FIELD_D - 1.4),
    ]);
  }
  return spots;
}

let phase = 'play';
let score = 0;
let chestsFound = 0;
let triangulatedCount = 0;
let p2AiEnabled = true;
let p2HumanOverrideTimer = 0;
let p2AiAngle = 0;
let lastSparkTime = 0;

const p1State = {
  x: -3.2,
  z: 2.2,
  vx: 0,
  vz: 0,
  facing: 0,
  warmth: 0,
  nearestDist: 99,
  pulseTimer: 0.1,
  chimeTimer: 0.15,
};

const p2State = {
  x: 3.2,
  z: 2.2,
  vx: 0,
  vz: 0,
  facing: 0,
  warmth: 0,
  nearestDist: 99,
  pulseTimer: 0.35,
  chimeTimer: 0.4,
};

function spawnHunt() {
  clearHuntEntities();
  phase = 'play';
  score = 0;
  chestsFound = 0;
  triangulatedCount = 0;

  p1State.x = -3.2;
  p1State.z = 2.2;
  p1Actor.group.position.set(p1State.x, 0, p1State.z);

  p2State.x = 3.2;
  p2State.z = 2.2;
  p2Actor.group.position.set(p2State.x, 0, p2State.z);

  const coords = generateChestCoords();
  coords.forEach(([cx, cz], idx) => {
    const actor = loadGlbActor('anim_party_treasure_chest', {
      position: [cx, -1.35, cz],
      scale: 0.95,
      fallbackColor: '#fbbf24',
      fallbackShape: 'box',
      upright: true,
    });
    actor.group.visible = false;

    const mound = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.72, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: '#3f2e1d', roughness: 0.95 })
    );
    mound.position.set(cx, 0.04, cz);
    mound.receiveShadow = true;
    scene.add(mound);

    const shimmerMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
    });
    const shimmer = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.85, 24), shimmerMat);
    shimmer.rotation.x = -Math.PI / 2;
    shimmer.position.set(cx, 0.05, cz);
    scene.add(shimmer);

    chests.push({
      id: idx + 1,
      x: cx,
      z: cz,
      actor,
      mound,
      shimmer,
      shimmerMat,
      found: false,
      triangulated: false,
      popY: -1.35,
    });
  });

  COIN_PRESET_SPOTS.forEach(([sx, sz], idx) => {
    const actor = loadGlbActor('plat_star_coin', {
      position: [sx, 0.55, sz],
      scale: 0.85,
      fallbackColor: '#fde047',
      fallbackShape: 'sphere',
    });
    coins.push({
      id: idx + 1,
      x: sx,
      z: sz,
      actor,
      collected: false,
    });
  });

  triBeam1.visible = false;
  triBeam2.visible = false;
  triBeacon.visible = false;
  updateHud();
}

function nearestUnfoundChest(px, pz) {
  let best = null;
  let bestDist = 999;
  for (const c of chests) {
    if (c.found) continue;
    const d = dist2D(px, pz, c.x, c.z);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return { chest: best, dist: bestDist };
}

function tryDig(player, isP1) {
  const actor = isP1 ? p1Actor : p2Actor;
  actor.setAnim('activate');
  actor.squash(1.28, 0.72, 1.28);
  actor.kick(4.2);

  if (phase !== 'play') return false;

  const { chest, dist } = nearestUnfoundChest(player.x, player.z);
  if (chest && dist <= DIG_RANGE) {
    chest.found = true;
    chest.popY = 0;
    chest.actor.group.visible = true;
    chest.actor.group.position.set(chest.x, 0, chest.z);
    chest.actor.setAnim('activate');
    chest.actor.squash(1.34, 0.72, 1.34);
    chest.actor.kick(5.6);
    chest.mound.visible = false;
    chest.shimmerMat.opacity = 0;

    const bonus = chest.triangulated ? 200 : 100;
    score += bonus;
    chestsFound += 1;
    if (chest.triangulated) triangulatedCount += 1;

    spawnBurst([chest.x, 0.7, chest.z], chest.triangulated ? '#fb7185' : '#fbbf24', chest.triangulated ? 28 : 18);
    if (chest.triangulated) {
      spawnBurst([chest.x, 1.1, chest.z], '#38bdf8', 18);
    }
    hitStop.trigger(chest.triangulated ? 0.065 : 0.045);
    shake.addTrauma(chest.triangulated ? 0.28 : 0.18);
    playSfx(chest.triangulated ? 'win' : 'coin');

    if (chestsFound >= TOTAL_CHESTS) {
      phase = 'win';
      playSfx('win');
      triggerVoice('guide_party_win', { cooldownMs: 800 });
      spawnBurst([p1State.x, 1.2, p1State.z], '#fde047', 24);
      spawnBurst([p2State.x, 1.2, p2State.z], '#38bdf8', 24);
    } else {
      triggerVoice(chest.triangulated ? 'guide_celebrate' : 'guide_wish_ready', { cooldownMs: 1200 });
    }
    updateHud();
    return true;
  }

  spawnBurst([player.x, 0.25, player.z], '#94a3b8', 7);
  playSfx('pop');
  return false;
}

function updateHud() {
  if (scoreBoxEl) {
    scoreBoxEl.textContent = 'Chests: ' + chestsFound + '/' + TOTAL_CHESTS + ' · Score: ' + score + (triangulatedCount > 0 ? ' (2x: ' + triangulatedCount + ')' : '');
  }
  if (sonarSubEl) {
    const t1 = warmthLabel(p1State.warmth, chests.some((c) => !c.found && c.triangulated));
    const t2 = warmthLabel(p2State.warmth, false);
    sonarSubEl.textContent = 'P1: ' + t1 + ' · P2: ' + t2 + ' · Scout AI: ' + (p2AiEnabled ? 'ON' : 'OFF');
  }
  if (hintBoxEl) {
    if (phase === 'win') {
      hintBoxEl.textContent = 'All ' + TOTAL_CHESTS + ' Lantern Meadow Treasures Found! Score: ' + score + ' · Press R for a New Treasure Hunt!';
    } else if (chests.some((c) => !c.found && c.triangulated)) {
      hintBoxEl.textContent = '2P TRIANGULATION LOCKED! Press Space or Enter near the shimmering spot for 2x DOUBLE TREASURE!';
    } else {
      hintBoxEl.textContent = 'P1: WASD + Space (Dig) · P2: Arrows + Enter (Dig) · Tab: Toggle P2 AI · Cyan=Cold → Amber=Warm → Coral=Hot!';
    }
  }
}

// Register Passport immediately on script load
registerPassport({
  getState: () => ({
    phase,
    score,
    chestsFound,
    totalChests: TOTAL_CHESTS,
    triangulatedCount,
    p2AiEnabled,
    p1: {
      x: Number(p1State.x.toFixed(2)),
      z: Number(p1State.z.toFixed(2)),
      nearestDist: Number(p1State.nearestDist.toFixed(2)),
      warmth: Number(p1State.warmth.toFixed(2)),
    },
    p2: {
      x: Number(p2State.x.toFixed(2)),
      z: Number(p2State.z.toFixed(2)),
      nearestDist: Number(p2State.nearestDist.toFixed(2)),
      warmth: Number(p2State.warmth.toFixed(2)),
    },
    chests: chests.map((c) => ({
      id: c.id,
      x: Number(c.x.toFixed(2)),
      z: Number(c.z.toFixed(2)),
      found: c.found,
      triangulated: c.triangulated,
    })),
  }),
  sendAction: (action) => {
    if (action === 'dig_p1') return tryDig(p1State, true);
    if (action === 'dig_p2') return tryDig(p2State, false);
    if (action === 'toggle_ai_p2') {
      p2AiEnabled = !p2AiEnabled;
      updateHud();
      return p2AiEnabled;
    }
    if (action === 'reset_hunt') {
      spawnHunt();
      return true;
    }
    if (action && typeof action === 'object') {
      if (action.type === 'move_p1') {
        p1State.x = clamp(p1State.x + (Number(action.dx) || 0), -FIELD_W, FIELD_W);
        p1State.z = clamp(p1State.z + (Number(action.dz) || 0), -FIELD_D, FIELD_D);
      } else if (action.type === 'move_p2') {
        p2HumanOverrideTimer = 2.0;
        p2State.x = clamp(p2State.x + (Number(action.dx) || 0), -FIELD_W, FIELD_W);
        p2State.z = clamp(p2State.z + (Number(action.dz) || 0), -FIELD_D, FIELD_D);
      }
    }
    return false;
  },
});

spawnHunt();
triggerVoice('guide_welcome', { cooldownMs: 1000 });

const tmpCol1 = new THREE.Color();
const tmpCol2 = new THREE.Color();

function positionBeam(beamMesh, ax, ay, az, bx, by, bz) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.05) {
    beamMesh.visible = false;
    return;
  }
  beamMesh.visible = true;
  beamMesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  beamMesh.scale.set(1, 1, len);
  beamMesh.lookAt(bx, by, bz);
}

startLoop((dt, rawDt, elapsed) => {
  // Global controls
  if (input.justPressed('Tab')) {
    p2AiEnabled = !p2AiEnabled;
    p2HumanOverrideTimer = 0;
    playSfx('click');
    triggerVoice(p2AiEnabled ? 'guide_follow' : 'guide_coop_join', { cooldownMs: 1200 });
    updateHud();
  }
  if (input.justPressed('KeyR')) {
    playSfx('click');
    spawnHunt();
  }

  // P1 Movement (WASD + Gamepad 0)
  const a1 = input.axisP1();
  const moveSpeed = 5.4;
  let m1x = a1.x;
  let m1z = a1.y;
  const m1Len = Math.hypot(m1x, m1z);
  if (m1Len > 1) {
    m1x /= m1Len;
    m1z /= m1Len;
  }
  const p1Moving = m1Len > 0.05;
  if (p1Moving) {
    p1State.x = clamp(p1State.x + m1x * moveSpeed * dt, -FIELD_W, FIELD_W);
    p1State.z = clamp(p1State.z + m1z * moveSpeed * dt, -FIELD_D, FIELD_D);
    p1State.facing = Math.atan2(m1x, m1z);
    p1Actor.setFacing(p1State.facing);
    p1Actor.setAnim('walk');
  } else {
    p1Actor.setAnim('idle');
  }
  p1Actor.group.position.set(p1State.x, 0, p1State.z);
  p1Actor.update(dt, p1Moving);
  p1Lantern.lanternActor.group.rotation.z = Math.sin(elapsed * 3.4) * (p1Moving ? 0.2 : 0.08);
  p1Lantern.lanternActor.update(dt, false);

  // P2 Movement (Arrows / Gamepad 1, or AI Scout helper)
  const a2 = input.axisP2();
  const p2Manual = Math.hypot(a2.x, a2.y) > 0.05;
  if (p2Manual) {
    p2HumanOverrideTimer = 2.5;
  } else if (p2HumanOverrideTimer > 0) {
    p2HumanOverrideTimer = Math.max(0, p2HumanOverrideTimer - dt);
  }

  let m2x = a2.x;
  let m2z = a2.y;
  if (!p2Manual && p2AiEnabled && p2HumanOverrideTimer <= 0 && phase === 'play') {
    const p1Target = nearestUnfoundChest(p1State.x, p1State.z).chest;
    const p2Target = nearestUnfoundChest(p2State.x, p2State.z).chest;
    const target = p1Target && p1State.warmth > 0.4 ? p1Target : p2Target;
    if (target) {
      p2AiAngle += dt * 0.85;
      const orbitX = target.x + Math.cos(p2AiAngle) * 1.9;
      const orbitZ = target.z + Math.sin(p2AiAngle) * 1.9;
      const dx = orbitX - p2State.x;
      const dz = orbitZ - p2State.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.2) {
        m2x = dx / d;
        m2z = dz / d;
      }
    }
  }

  const m2Len = Math.hypot(m2x, m2z);
  if (m2Len > 1) {
    m2x /= m2Len;
    m2z /= m2Len;
  }
  const p2Moving = m2Len > 0.05;
  if (p2Moving) {
    const p2Speed = p2Manual ? 5.4 : 3.6;
    p2State.x = clamp(p2State.x + m2x * p2Speed * dt, -FIELD_W, FIELD_W);
    p2State.z = clamp(p2State.z + m2z * p2Speed * dt, -FIELD_D, FIELD_D);
    p2State.facing = Math.atan2(m2x, m2z);
    p2Actor.setFacing(p2State.facing);
    p2Actor.setAnim('walk');
  } else {
    p2Actor.setAnim('idle');
  }
  p2Actor.group.position.set(p2State.x, 0, p2State.z);
  p2Actor.update(dt, p2Moving);
  p2Lantern.lanternActor.group.rotation.z = Math.sin(elapsed * 3.1 + 1.1) * (p2Moving ? 0.2 : 0.08);
  p2Lantern.lanternActor.update(dt, false);

  // Dig actions
  if (input.p1Action()) {
    tryDig(p1State, true);
  }
  if (input.p2Action()) {
    tryDig(p2State, false);
  }

  // Star coin pickup checks & animation
  for (const coin of coins) {
    if (coin.collected) continue;
    coin.actor.group.rotation.y += dt * 2.4;
    coin.actor.group.position.y = 0.52 + Math.sin(elapsed * 3.2 + coin.id) * 0.14;
    coin.actor.update(dt, false);

    if (
      dist2D(p1State.x, p1State.z, coin.x, coin.z) < 1.25 ||
      dist2D(p2State.x, p2State.z, coin.x, coin.z) < 1.25
    ) {
      coin.collected = true;
      coin.actor.group.visible = false;
      score += 25;
      spawnBurst([coin.x, 0.7, coin.z], '#fde047', 12);
      playSfx('coin');
      updateHud();
    }
  }

  // Hot/Cold sonar calculation + triangulation check
  const n1 = nearestUnfoundChest(p1State.x, p1State.z);
  const n2 = nearestUnfoundChest(p2State.x, p2State.z);
  p1State.nearestDist = n1.dist;
  p2State.nearestDist = n2.dist;
  p1State.warmth = n1.chest ? clamp(1 - (n1.dist - 1.2) / 10.5, 0, 1) : 0;
  p2State.warmth = n2.chest ? clamp(1 - (n2.dist - 1.2) / 10.5, 0, 1) : 0;

  let activeTriChest = null;
  for (const c of chests) {
    if (c.found) {
      c.actor.update(dt, false);
      continue;
    }
    const d1 = dist2D(p1State.x, p1State.z, c.x, c.z);
    const d2 = dist2D(p2State.x, p2State.z, c.x, c.z);
    c.triangulated = d1 <= TRIANGULATE_RANGE && d2 <= TRIANGULATE_RANGE;

    if (c.triangulated) {
      activeTriChest = c;
      c.shimmerMat.color.copy(COL_TRI);
      c.shimmerMat.opacity = 0.55 + Math.sin(elapsed * 12) * 0.35;
      c.shimmer.scale.setScalar(1.25 + Math.sin(elapsed * 8) * 0.25);
    } else {
      const near = Math.min(d1, d2);
      const localWarmth = clamp(1 - (near - 1.2) / 10.5, 0, 1);
      c.shimmerMat.color.copy(COL_WARM);
      c.shimmerMat.opacity = 0.06 + localWarmth * 0.22;
      c.shimmer.scale.setScalar(0.95 + Math.sin(elapsed * 3) * 0.08);
    }
  }

  // Update triangulation beams
  if (activeTriChest && phase === 'play') {
    const p1World = new THREE.Vector3();
    const p2World = new THREE.Vector3();
    p1Lantern.lanternActor.group.getWorldPosition(p1World);
    p2Lantern.lanternActor.group.getWorldPosition(p2World);
    positionBeam(triBeam1, p1World.x, p1World.y + 0.35, p1World.z, activeTriChest.x, 0.12, activeTriChest.z);
    positionBeam(triBeam2, p2World.x, p2World.y + 0.35, p2World.z, activeTriChest.x, 0.12, activeTriChest.z);
    triBeacon.visible = true;
    triBeacon.position.set(activeTriChest.x, 0.06, activeTriChest.z);
    triBeacon.scale.setScalar(1.0 + Math.sin(elapsed * 9) * 0.2);

    if (elapsed - lastSparkTime > 0.25) {
      lastSparkTime = elapsed;
      spawnBurst([activeTriChest.x, 0.25, activeTriChest.z], '#fef08a', 4);
    }
  } else {
    triBeam1.visible = false;
    triBeam2.visible = false;
    triBeacon.visible = false;
  }

  // Update lantern colors, lights, and sonar pulses
  const players = [
    { state: p1State, lantern: p1Lantern, col: tmpCol1 },
    { state: p2State, lantern: p2Lantern, col: tmpCol2 },
  ];
  for (const pl of players) {
    warmthToColor(pl.state.warmth, pl.col);
    pl.lantern.light.color.copy(pl.col);
    pl.lantern.light.intensity = 3.2 + pl.state.warmth * 3.4;
    pl.lantern.orbMat.color.copy(pl.col);
    pl.lantern.haloMat.color.copy(pl.col);
    pl.lantern.haloMat.opacity = 0.2 + pl.state.warmth * 0.3;

    if (phase === 'play') {
      const pulseInterval = 1.2 - pl.state.warmth * 0.85;
      pl.state.pulseTimer -= dt;
      if (pl.state.pulseTimer <= 0) {
        pl.state.pulseTimer = pulseInterval;
        emitSonarRing(pl.state.x, pl.state.z, pl.col, 2.8 + pl.state.warmth * 1.4, 2.4 + pl.state.warmth * 2.6);
      }

      const chimeInterval = 1.35 - pl.state.warmth * 0.92;
      pl.state.chimeTimer -= dt;
      if (pl.state.chimeTimer <= 0) {
        pl.state.chimeTimer = chimeInterval;
        playSonarChime(pl.state.warmth, Boolean(activeTriChest));
        if (pl.state.warmth >= 0.72) {
          playSfx('click');
        }
      }
    }
  }

  // Expand & fade ground sonar rings
  for (let i = sonarRings.length - 1; i >= 0; i--) {
    const r = sonarRings[i];
    r.radius += r.speed * dt;
    if (r.radius >= r.maxRadius) {
      scene.remove(r.mesh);
      r.mat.dispose();
      sonarRings.splice(i, 1);
      continue;
    }
    r.mesh.scale.setScalar(r.radius);
    const t = r.radius / r.maxRadius;
    r.mat.opacity = Math.max(0, (1 - t) * 0.72);
  }

  // Animate twilight fireflies
  for (const f of fireflies) {
    f.mesh.position.x = f.baseX + Math.sin(elapsed * f.speed + f.phase) * f.radius;
    f.mesh.position.y = f.baseY + Math.sin(elapsed * f.speed * 1.3 + f.phase) * 0.42;
    f.mesh.position.z = f.baseZ + Math.cos(elapsed * f.speed * 0.9 + f.phase) * f.radius;
    f.mat.opacity = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(elapsed * 3.5 + f.phase));
  }

  // Gentle camera follow midpoint
  const midX = (p1State.x + p2State.x) * 0.25;
  const midZ = (p1State.z + p2State.z) * 0.2;
  camera.position.x += (midX - camera.position.x) * Math.min(1, dt * 3.0);
  camera.position.z += (16.5 + midZ - camera.position.z) * Math.min(1, dt * 3.0);
  camera.lookAt(midX * 0.85, 0.4, 0.5 + midZ * 0.7);

  if (Math.floor(elapsed * 6) !== Math.floor((elapsed - dt) * 6)) {
    updateHud();
  }
});
`;

  return { html, js };
}
