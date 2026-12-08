// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Sprint 2: one_input_many_players
 * "Four-Button Barnyard Bonanza"
 * 4-player one-button slapstick chaos across 3 rotating 12-second micro-rounds:
 *   1. Sweeper Beam Jump-Off (tap = quick-hop, hold & release = super-flip spin)
 *   2. Trampoline Ring Sumo (tap = radial shockwave hop bumping rivals off-ring)
 *   3. Confetti Balloon Pop (timed spring-launches pop floating golden balloons)
 */

export function buildPassport(recipe = {}) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id || 'one_input_many_players',
    genre: recipe.genre || 'one_input_many_players',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: [
      'p1_tap',
      'p1_hold',
      'p1_release',
      'p2_tap',
      'p3_tap',
      'p4_tap',
      'restart',
    ],
    rollback_supported: false,
  };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildWeb(recipe = {}) {
  const title = recipe.title || 'Four-Button Barnyard Bonanza';
  const safeTitle = escapeHtml(title);
  const theme = recipe.theme || {
    sky: '#ec4899',
    ground: '#fde047',
    accent: '#38bdf8',
  };

  const cfg = {
    id: recipe.id || 'one_input_many_players',
    genre: recipe.genre || 'one_input_many_players',
    title,
    theme,
    pantry_assets: recipe.pantry_assets || [
      'anim_koala_cute',
      'anim_penguin_waddle',
      'anim_red_panda',
      'anim_rain_frog',
      'party_cannon_confetti',
      'party_podium_winners',
    ],
  };

  const dataJson = JSON.stringify(cfg).replace(/<\/script/gi, '<\\/script');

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
      background: #1e1b4b;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      color: #f8fafc;
      user-select: none;
    }
    #game-canvas {
      display: block;
      width: 1280px;
      height: 720px;
      max-width: 100vw;
      max-height: 100vh;
      margin: 0 auto;
      cursor: pointer;
    }
    #hud-tl {
      position: fixed;
      top: 14px;
      left: 18px;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(56, 189, 248, 0.9);
      border-radius: 14px;
      padding: 9px 16px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
      pointer-events: none;
    }
    #hud-tl .t {
      font-size: 19px;
      font-weight: 800;
      color: #fde047;
      letter-spacing: 0.2px;
    }
    #hud-tl .s {
      font-size: 13px;
      font-weight: 600;
      color: #fbcfe8;
      margin-top: 2px;
    }
    #score-box {
      position: fixed;
      top: 14px;
      right: 18px;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(250, 204, 21, 0.9);
      border-radius: 14px;
      padding: 9px 16px;
      font-size: 15px;
      font-weight: 800;
      color: #fef08a;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
      pointer-events: none;
      text-align: right;
    }
    #hint-box {
      position: fixed;
      left:180px;right:196px;bottom:14px;
      text-align: center;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(236, 72, 153, 0.85);
      border-radius: 12px;
      padding: 9px 16px;
      font-size: 14px;
      font-weight: 700;
      color: #f1f5f9;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
      pointer-events: none;
    }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true">
    <div class="t">${safeTitle}</div>
    <div class="s" id="round-sub">Round 1/3: Sweeper Beam Jump-Off — Tap to Hop, Hold for Super-Flip!</div>
  </div>
  <div id="score-box" data-hud="true">12s | P1:0 P2:0 P3:0 P4:0</div>
  <div id="hint-box" data-hud="true">One-Button Party: P1 SPACE/Click · P2 ENTER · P3 Q · P4 P · Gamepads 1–4 · R Restart</div>
  <script type="module" src="./game.js"></script>
</body>
</html>`;

  const js = `import { createToyboxApp } from './toybox_juice/toybox_3d_runtime.js';

const CFG = ${dataJson};

const ROUND_DURATION = 12;
const PODIUM_DURATION = 5.0;
const STAGE_RADIUS = 7.2;
const GRAVITY = 28.0;

const ROUNDS = [
  {
    id: 'sweeper',
    name: 'Sweeper Beam Jump-Off',
    desc: 'Tap to Quick-Hop, Hold & Release for Super-Flip Spin!',
  },
  {
    id: 'sumo',
    name: 'Trampoline Ring Sumo',
    desc: 'Tap to launch Radial Shockwave Hops & bump rivals off-ring!',
  },
  {
    id: 'balloons',
    name: 'Confetti Balloon Pop',
    desc: 'Time your Vertical Spring-Launches to pop floating Golden Balloons!',
  },
];

const PLAYER_DEFS = [
  { id: 0, label: 'P1', name: 'Koala', asset: 'anim_koala_cute', color: '#38bdf8', key: 'Space', keyLabel: 'SPACE' },
  { id: 1, label: 'P2', name: 'Penguin', asset: 'anim_penguin_waddle', color: '#f472b6', key: 'Enter', keyLabel: 'ENTER' },
  { id: 2, label: 'P3', name: 'Red Panda', asset: 'anim_red_panda', color: '#fb923c', key: 'KeyQ', keyLabel: 'Q' },
  { id: 3, label: 'P4', name: 'Rain Frog', asset: 'anim_rain_frog', color: '#4ade80', key: 'KeyP', keyLabel: 'P' },
];

const app = createToyboxApp({
  width: 1280,
  height: 720,
  skyColor: CFG.theme?.sky || '#ec4899',
  groundColor: CFG.theme?.ground || '#fde047',
  fogColor: '#f472b6',
  cameraPos: [0, 9.8, 14.8],
  cameraLookAt: [0, 1.0, -0.4],
  gameMeta: { id: CFG.id, genre: CFG.genre },
});

const {
  THREE,
  scene,
  camera,
  shake,
  hitStop,
  input,
  loadGlbActor,
  spawnBurst,
  playSfx,
  triggerVoice,
  registerPassport,
  startLoop,
} = app;

const roundSubEl = typeof document !== 'undefined' ? document.getElementById('round-sub') : null;
const scoreBoxEl = typeof document !== 'undefined' ? document.getElementById('score-box') : null;
const hintBoxEl = typeof document !== 'undefined' ? document.getElementById('hint-box') : null;

// --- Stage & Party Props ---
const stageGroup = new THREE.Group();
scene.add(stageGroup);

// Lower colorful barnyard fiesta floor
const meadowMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(24, 24, 0.8, 48),
  new THREE.MeshStandardMaterial({ color: '#84cc16', roughness: 0.78 })
);
meadowMesh.position.y = -1.75;
meadowMesh.receiveShadow = true;
stageGroup.add(meadowMesh);

// Raised main circular party stage (top at y = 0)
const stageBase = new THREE.Mesh(
  new THREE.CylinderGeometry(STAGE_RADIUS, STAGE_RADIUS + 0.5, 1.35, 48),
  new THREE.MeshStandardMaterial({
    color: CFG.theme?.ground || '#fde047',
    roughness: 0.42,
    metalness: 0.08,
  })
);
stageBase.position.y = -0.675;
stageBase.receiveShadow = true;
stageBase.castShadow = true;
stageGroup.add(stageBase);

// Colorful pie-slice stage wedges for rotation & spatial readability
const wedgeColors = ['#fef08a', '#fed7aa', '#fbcfe8', '#bae6fd'];
for (let w = 0; w < 8; w++) {
  const wedge = new THREE.Mesh(
    new THREE.CylinderGeometry(STAGE_RADIUS - 0.35, STAGE_RADIUS - 0.35, 0.04, 12, 1, false, (w * Math.PI) / 4, Math.PI / 4),
    new THREE.MeshStandardMaterial({ color: wedgeColors[w % wedgeColors.length], roughness: 0.5 })
  );
  wedge.position.y = 0.005;
  wedge.receiveShadow = true;
  stageGroup.add(wedge);
}

// Outer bumper/rim ring
const outerRimMat = new THREE.MeshStandardMaterial({
  color: CFG.theme?.accent || '#38bdf8',
  emissive: '#0284c7',
  emissiveIntensity: 0.25,
  roughness: 0.28,
});
const outerRim = new THREE.Mesh(new THREE.TorusGeometry(STAGE_RADIUS, 0.24, 14, 48), outerRimMat);
outerRim.rotation.x = Math.PI / 2;
outerRim.position.y = 0.03;
outerRim.castShadow = true;
stageGroup.add(outerRim);

// Trampoline / Spring Pad glowing inner rings
const innerRingMat = new THREE.MeshStandardMaterial({
  color: '#f43f5e',
  emissive: '#e11d48',
  emissiveIntensity: 0.35,
  roughness: 0.3,
});
const innerRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.11, 10, 40), innerRingMat);
innerRing.rotation.x = Math.PI / 2;
innerRing.position.y = 0.04;
stageGroup.add(innerRing);

// Festive perimeter star pillars
const pillarColors = ['#38bdf8', '#f472b6', '#fb923c', '#4ade80', '#facc15', '#a78bfa'];
for (let i = 0; i < 6; i++) {
  const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
  const px = Math.cos(ang) * 10.6;
  const pz = Math.sin(ang) * 10.6;
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.26, 3.2, 10),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
  );
  post.position.set(px, 0.25, pz);
  post.castShadow = true;
  stageGroup.add(post);

  const topper = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: pillarColors[i],
      emissive: pillarColors[i],
      emissiveIntensity: 0.3,
      roughness: 0.25,
    })
  );
  topper.position.set(px, 2.15, pz);
  topper.castShadow = true;
  stageGroup.add(topper);
}

// --- Round 1 Sweeper Beam Assembly ---
const sweeperGroup = new THREE.Group();
scene.add(sweeperGroup);

const hubMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.75, 0.95, 1.35, 20),
  new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.32, metalness: 0.15 })
);
hubMesh.position.y = 0.675;
hubMesh.castShadow = true;
sweeperGroup.add(hubMesh);

const hubCap = new THREE.Mesh(
  new THREE.SphereGeometry(0.58, 16, 12),
  new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.35 })
);
hubCap.position.y = 1.45;
sweeperGroup.add(hubCap);

const sweeperPivot = new THREE.Group();
sweeperPivot.position.y = 0.66;
sweeperGroup.add(sweeperPivot);

// Double-sided padded foam sweeper bar (arm A & arm B for fast, readable rhythm)
const beamMatA = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#991b1b', emissiveIntensity: 0.2, roughness: 0.35 });
const beamMatB = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
const beamLength = STAGE_RADIUS - 0.3;

for (const dir of [1, -1]) {
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, beamLength, 14), beamMatA);
  arm.rotation.z = Math.PI / 2;
  arm.position.x = dir * (beamLength * 0.5);
  arm.castShadow = true;
  sweeperPivot.add(arm);

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 1.4, 14), beamMatB);
  stripe.rotation.z = Math.PI / 2;
  stripe.position.x = dir * (beamLength * 0.55);
  sweeperPivot.add(stripe);

  const bumper = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.3 })
  );
  bumper.position.x = dir * beamLength;
  bumper.castShadow = true;
  sweeperPivot.add(bumper);
}

// --- Batch 7 Pantry Props: Confetti Cannons & Winners Podium ---
const cannonLeft = loadGlbActor('party_cannon_confetti', {
  position: [-8.4, -0.35, -3.2],
  scale: 1.25,
  fallbackColor: '#f43f5e',
  fallbackShape: 'cone',
  upright: true,
});
cannonLeft.setFacing(Math.PI * 0.35);

const cannonRight = loadGlbActor('party_cannon_confetti', {
  position: [8.4, -0.35, -3.2],
  scale: 1.25,
  fallbackColor: '#38bdf8',
  fallbackShape: 'cone',
  upright: true,
});
cannonRight.setFacing(-Math.PI * 0.35);

const podiumProp = loadGlbActor('party_podium_winners', {
  position: [0, -0.1, -9.2],
  scale: 1.35,
  fallbackColor: '#facc15',
  fallbackShape: 'box',
  upright: true,
});

// --- Dynamic Pools: Sumo Shockwaves & Floating Balloons ---
const shockwaves = [];
const shockGeo = new THREE.TorusGeometry(1, 0.09, 10, 32);

function spawnShockwave(x, z, color, maxRadius = 3.5) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
  const mesh = new THREE.Mesh(shockGeo, mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, 0.1, z);
  mesh.scale.set(0.45, 0.45, 1);
  scene.add(mesh);
  shockwaves.push({ mesh, mat, radius: 0.45, maxRadius, life: 0.42, maxLife: 0.42 });
}

const balloons = [];
const balloonGeo = new THREE.SphereGeometry(0.55, 16, 14);
const balloonCrownGeo = new THREE.OctahedronGeometry(0.26, 0);
const balloonShadowGeo = new THREE.CircleGeometry(0.46, 16);

function spawnBalloon(golden = false) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 1.2 + Math.random() * (STAGE_RADIUS - 2.2);
  const bx = Math.cos(angle) * dist;
  const bz = Math.sin(angle) * dist;
  const baseY = golden ? 4.1 + Math.random() * 0.9 : 2.35 + Math.random() * 1.1;
  const color = golden ? '#fde047' : ['#38bdf8', '#f472b6', '#fb923c', '#4ade80', '#c084fc'][Math.floor(Math.random() * 5)];

  const group = new THREE.Group();
  const body = new THREE.Mesh(
    balloonGeo,
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: golden ? 0.45 : 0.2,
      roughness: 0.22,
      metalness: golden ? 0.35 : 0.05,
    })
  );
  body.scale.set(1, 1.18, 1);
  body.castShadow = true;
  group.add(body);

  if (golden) {
    const crown = new THREE.Mesh(
      balloonCrownGeo,
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#facc15', emissiveIntensity: 0.6 })
    );
    crown.position.y = 0.82;
    group.add(crown);
  }

  const shadow = new THREE.Mesh(
    balloonShadowGeo,
    new THREE.MeshBasicMaterial({ color: golden ? '#facc15' : '#0f172a', transparent: true, opacity: golden ? 0.42 : 0.22 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(bx, 0.03, bz);

  group.position.set(bx, baseY, bz);
  scene.add(group);
  scene.add(shadow);

  balloons.push({
    group,
    shadow,
    x: bx,
    y: baseY,
    baseY,
    z: bz,
    golden,
    value: golden ? 3 : 1,
    phase: Math.random() * Math.PI * 2,
    color,
  });
}

function clearBalloons() {
  for (const b of balloons) {
    scene.remove(b.group);
    scene.remove(b.shadow);
  }
  balloons.length = 0;
}

function fireConfettiCannons(colorA = '#fde047', colorB = '#38bdf8') {
  cannonLeft.kick(4.5);
  cannonRight.kick(4.5);
  cannonLeft.setAnim('activate');
  cannonRight.setAnim('activate');
  spawnBurst([-7.4, 1.4, -2.5], colorA, 18);
  spawnBurst([7.4, 1.4, -2.5], colorB, 18);
}

// --- 4 Animated Critter Players ---
const players = PLAYER_DEFS.map((def, idx) => {
  const startAngle = (idx / 4) * Math.PI * 2 + Math.PI / 4;
  const startR = 4.1;
  const sx = Math.cos(startAngle) * startR;
  const sz = Math.sin(startAngle) * startR;

  const actor = loadGlbActor(def.asset, {
    position: [sx, 0, sz],
    scale: 1.08,
    fallbackColor: def.color,
    fallbackShape: 'capsule',
  });

  // Colored foot ring for instant P1..P4 identification
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: def.color, side: THREE.DoubleSide })
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.set(sx, 0.035, sz);
  scene.add(footRing);

  // Charge halo ring (glows when holding one-button for Super-Flip / Sky-Launch)
  const chargeHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.08, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0 })
  );
  chargeHalo.rotation.x = Math.PI / 2;
  chargeHalo.position.set(sx, 0.14, sz);
  scene.add(chargeHalo);

  return {
    ...def,
    actor,
    footRing,
    chargeHalo,
    x: sx,
    y: 0,
    z: sz,
    vx: 0,
    vy: 0,
    vz: 0,
    orbitAngle: startAngle,
    grounded: true,
    score: 0,
    humanEverPressed: false,
    wasHeld: false,
    charging: false,
    chargeTime: 0,
    flipAngle: 0,
    flipSpinSpeed: 0,
    superJumpActive: false,
    stunTimer: 0,
    respawnTimer: 0,
    lastHitBy: -1,
    lastHitTimer: 0,
    beamCooldown: 0,
    aiHoldRemaining: 0,
    aiCooldown: 0.4 + idx * 0.25,
    actionCooldown: 0,
  };
});

// --- Match State ---
let phase = 'play'; // 'play' | 'podium'
let roundIdx = 0;
let roundTimer = ROUND_DURATION;
let podiumTimer = PODIUM_DURATION;
let cycleCount = 1;
let sweeperAngle = 0;
let sweeperSpeed = 1.95;

// Passport virtual button queue
const virtualActions = players.map(() => ({ press: false, hold: false, release: false }));

function isGamepadAnyPressed(playerIdx) {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return false;
  const pads = navigator.getGamepads() || [];
  const gp = pads[playerIdx];
  if (!gp || !gp.buttons) return false;
  for (let i = 0; i < gp.buttons.length; i++) {
    if (gp.buttons[i]?.pressed) return true;
  }
  return false;
}

function resetPositionsForRound(idx) {
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const r = idx === 0 ? 4.35 : 3.2;
    p.orbitAngle = ang;
    p.x = Math.cos(ang) * r;
    p.y = 0;
    p.z = Math.sin(ang) * r;
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    p.grounded = true;
    p.charging = false;
    p.chargeTime = 0;
    p.flipAngle = 0;
    p.flipSpinSpeed = 0;
    p.superJumpActive = false;
    p.stunTimer = 0;
    p.respawnTimer = 0;
    p.lastHitBy = -1;
    p.lastHitTimer = 0;
    p.beamCooldown = 0;
    p.aiHoldRemaining = 0;
    p.aiCooldown = 0.3 + i * 0.18;
    p.actor.group.position.set(p.x, 0, p.z);
    p.actor.group.rotation.set(0, 0, 0);
    p.actor.squash(1.22, 0.8, 1.22);
    p.actor.setAnim('idle');
  }
}

function startRound(idx) {
  phase = 'play';
  roundIdx = idx;
  roundTimer = ROUND_DURATION;
  clearBalloons();

  if (idx === 0) {
    sweeperAngle = 0.6;
    sweeperSpeed = 1.85;
  } else if (idx === 2) {
    for (let i = 0; i < 6; i++) spawnBalloon(i < 2);
  }

  resetPositionsForRound(idx);
  fireConfettiCannons(CFG.theme?.accent || '#38bdf8', '#fde047');
  playSfx('boost');
  if (idx === 0) {
    triggerVoice('guide_party_start');
  }
  updateHud();
}

function enterPodium() {
  phase = 'podium';
  podiumTimer = PODIUM_DURATION;
  clearBalloons();
  const sorted = [...players].sort((a, b) => b.score - a.score);
  sorted.forEach((p, rank) => {
    p.x = (rank - 1.5) * 2.1;
    p.z = -3.8 + rank * 0.45;
    p.y = Math.max(0, (3 - rank) * 0.35);
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    p.grounded = true;
    p.flipAngle = 0;
    p.stunTimer = 0;
    p.actor.group.position.set(p.x, p.y, p.z);
    p.actor.group.rotation.set(0, 0, 0);
    p.actor.setFacing(0);
    p.actor.setAnim(rank === 0 ? 'wave' : 'idle');
    p.actor.kick(rank === 0 ? 6.0 : 3.5);
  });
  fireConfettiCannons('#fde047', '#f472b6');
  spawnBurst([0, 2.2, -3.5], '#fde047', 26);
  playSfx('win');
  triggerVoice('guide_party_win');
  shake.addTrauma(0.28);
  updateHud();
}

function restartBonanza() {
  cycleCount = 1;
  for (const p of players) {
    p.score = 0;
  }
  startRound(0);
}

function updateHud() {
  if (roundSubEl) {
    if (phase === 'podium') {
      const top = [...players].sort((a, b) => b.score - a.score)[0];
      roundSubEl.textContent =
        'PODIUM CELEBRATION! Leader: ' + top.label + ' ' + top.name + ' (' + top.score + ' pts) · Next Bonanza in ' + Math.ceil(podiumTimer) + 's!';
    } else {
      const r = ROUNDS[roundIdx];
      roundSubEl.textContent = 'Round ' + (roundIdx + 1) + '/3: ' + r.name + ' — ' + r.desc;
    }
  }
  if (scoreBoxEl) {
    const timeLabel = phase === 'podium' ? 'PODIUM ' + Math.ceil(podiumTimer) + 's' : Math.ceil(roundTimer) + 's';
    const scoreLine = players
      .map((p) => p.label + (p.humanEverPressed ? '(YOU)' : '(AI)') + ':' + p.score)
      .join(' · ');
    scoreBoxEl.textContent = timeLabel + ' | ' + scoreLine;
  }
  if (hintBoxEl) {
    hintBoxEl.textContent =
      'One-Button Chaos: P1 SPACE/Click · P2 ENTER · P3 Q · P4 P · Gamepads 1–4 · R Restart';
  }
}

function executeQuickTap(p) {
  if (p.stunTimer > 0 || p.respawnTimer > 0) return;

  if (roundIdx === 0) {
    if (!p.grounded) return;
    p.vy = 9.6;
    p.grounded = false;
    p.superJumpActive = false;
    p.actor.squash(0.76, 1.36, 0.76);
    p.actor.setAnim('jump');
    playSfx('jump');
    spawnBurst([p.x, 0.15, p.z], p.color, 6);
  } else if (roundIdx === 1) {
    if (p.actionCooldown > 0) return;
    p.actionCooldown = 0.42;
    p.vy = Math.max(p.vy, 7.2);
    p.grounded = false;
    p.actor.kick(5.4);
    p.actor.setAnim('jump');
    playSfx('boost');
    spawnShockwave(p.x, p.z, p.color, 3.6);
    shake.addTrauma(0.14);

    // Radial shockwave bumps nearby rivals outward
    for (const other of players) {
      if (other.id === p.id || other.respawnTimer > 0) continue;
      const dx = other.x - p.x;
      const dz = other.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.6 && dist > 0.01) {
        const push = (1 - dist / 3.6) * 10.5 + 4.8;
        other.vx += (dx / dist) * push;
        other.vz += (dz / dist) * push;
        other.vy = Math.max(other.vy, 4.2);
        other.grounded = false;
        other.lastHitBy = p.id;
        other.lastHitTimer = 2.6;
        other.actor.squash(1.32, 0.72, 1.32);
        spawnBurst([other.x, other.y + 0.6, other.z], p.color, 10);
      }
    }
  } else if (roundIdx === 2) {
    if (!p.grounded) return;
    p.vy = 11.4;
    p.grounded = false;
    p.actor.squash(0.72, 1.42, 0.72);
    p.actor.setAnim('jump');
    playSfx('jump');
    spawnBurst([p.x, 0.15, p.z], p.color, 8);
  }
}

function executeChargedRelease(p, chargeSec) {
  if (p.stunTimer > 0 || p.respawnTimer > 0) return;
  const strong = chargeSec >= 0.16;
  if (!strong) {
    executeQuickTap(p);
    return;
  }

  if (roundIdx === 0) {
    if (!p.grounded) return;
    p.vy = 13.8;
    p.grounded = false;
    p.superJumpActive = true;
    p.flipAngle = 0.01;
    p.flipSpinSpeed = Math.PI * 4.4;
    p.actor.squash(0.66, 1.5, 0.66);
    p.actor.setAnim('jump');
    playSfx('boost');
    spawnBurst([p.x, 0.25, p.z], '#fde047', 14);
  } else if (roundIdx === 1) {
    // Charged mega-shockwave
    p.actionCooldown = 0.5;
    p.vy = 8.4;
    p.grounded = false;
    p.actor.kick(6.2);
    p.actor.setAnim('jump');
    playSfx('boost');
    spawnShockwave(p.x, p.z, '#fde047', 4.4);
    shake.addTrauma(0.22);
    for (const other of players) {
      if (other.id === p.id || other.respawnTimer > 0) continue;
      const dx = other.x - p.x;
      const dz = other.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.4 && dist > 0.01) {
        const push = (1 - dist / 4.4) * 13.5 + 6.0;
        other.vx += (dx / dist) * push;
        other.vz += (dz / dist) * push;
        other.vy = Math.max(other.vy, 5.4);
        other.grounded = false;
        other.lastHitBy = p.id;
        other.lastHitTimer = 2.8;
        other.actor.squash(1.38, 0.66, 1.38);
      }
    }
  } else if (roundIdx === 2) {
    if (!p.grounded) return;
    const ratio = Math.min(1, chargeSec / 0.45);
    p.vy = 13.2 + ratio * 3.6;
    p.grounded = false;
    p.flipAngle = 0.01;
    p.flipSpinSpeed = Math.PI * 3.2;
    p.actor.squash(0.65, 1.52, 0.65);
    p.actor.setAnim('jump');
    playSfx('boost');
    spawnBurst([p.x, 0.25, p.z], '#fde047', 16);
  }
}

function runSmartAI(p, dt) {
  p.aiCooldown = Math.max(0, p.aiCooldown - dt);
  if (p.stunTimer > 0 || p.respawnTimer > 0) {
    p.charging = false;
    p.chargeTime = 0;
    p.aiHoldRemaining = 0;
    return;
  }

  if (p.aiHoldRemaining > 0) {
    p.aiHoldRemaining -= dt;
    p.charging = true;
    p.chargeTime += dt;
    if (p.aiHoldRemaining <= 0) {
      const held = p.chargeTime;
      p.charging = false;
      p.chargeTime = 0;
      executeChargedRelease(p, held);
      p.aiCooldown = 0.48 + Math.random() * 0.25;
    }
    return;
  }

  if (p.aiCooldown > 0) return;

  if (roundIdx === 0 && p.grounded) {
    // Check angular distance to either arm of the spinning sweeper beam
    const pAngle = Math.atan2(p.z, p.x);
    let minDiff = Math.PI;
    for (const armOffset of [0, Math.PI]) {
      const armAng = sweeperAngle + armOffset;
      let diff = pAngle - armAng;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      // Sweeper rotates positively; positive diff means arm is approaching from behind
      const lead = diff >= 0 ? diff : diff + Math.PI * 2;
      if (lead < minDiff) minDiff = lead;
    }
    const timeToBeam = minDiff / Math.max(1.0, Math.abs(sweeperSpeed));
    if (timeToBeam < 0.34 && timeToBeam > 0.06) {
      if (Math.random() < 0.38) {
        p.aiHoldRemaining = 0.22;
        p.charging = true;
        p.chargeTime = 0;
      } else {
        executeQuickTap(p);
        p.aiCooldown = 0.42;
      }
    }
  } else if (roundIdx === 1 && p.actionCooldown <= 0) {
    const radialDist = Math.hypot(p.x, p.z);
    let nearestRival = 99;
    for (const other of players) {
      if (other.id === p.id || other.respawnTimer > 0) continue;
      const d = Math.hypot(other.x - p.x, other.z - p.z);
      if (d < nearestRival) nearestRival = d;
    }
    if (nearestRival < 3.1 || radialDist > STAGE_RADIUS - 2.2) {
      if (Math.random() < 0.28) {
        p.aiHoldRemaining = 0.2;
        p.charging = true;
        p.chargeTime = 0;
      } else {
        executeQuickTap(p);
        p.aiCooldown = 0.55 + Math.random() * 0.35;
      }
    }
  } else if (roundIdx === 2 && p.grounded) {
    let bestBalloon = null;
    let bestD = 99;
    for (const b of balloons) {
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (d < bestD) {
        bestD = d;
        bestBalloon = b;
      }
    }
    if (bestBalloon && bestD < 1.35) {
      if (bestBalloon.golden || bestBalloon.y > 3.35) {
        p.aiHoldRemaining = 0.28;
        p.charging = true;
        p.chargeTime = 0;
      } else {
        executeQuickTap(p);
        p.aiCooldown = 0.55;
      }
    }
  }
}

// Register Passport immediately on script load
registerPassport({
  getState: () => ({
    schema: 'wishsmith.passport_state/1',
    game_id: CFG.id,
    phase,
    round_index: roundIdx,
    round_name: ROUNDS[roundIdx]?.name || 'Podium',
    round_timer: Number((phase === 'podium' ? podiumTimer : roundTimer).toFixed(2)),
    cycle_count: cycleCount,
    players: players.map((p) => ({
      id: p.id,
      label: p.label,
      name: p.name,
      asset: p.asset,
      score: p.score,
      ai: !p.humanEverPressed,
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
      z: Number(p.z.toFixed(2)),
      grounded: p.grounded,
      stunned: p.stunTimer > 0,
    })),
  }),
  sendAction: (action) => {
    const act = typeof action === 'string' ? { type: action } : (action || {});
    const type = String(act.type || '').toLowerCase();
    if (type === 'restart') {
      restartBonanza();
      return;
    }
    const match = /^p([1-4])_(tap|hold|release)$/.exec(type);
    if (match) {
      const idx = Number(match[1]) - 1;
      const mode = match[2];
      players[idx].humanEverPressed = true;
      if (mode === 'tap') virtualActions[idx].press = true;
      if (mode === 'hold') virtualActions[idx].hold = true;
      if (mode === 'release') {
        virtualActions[idx].hold = false;
        virtualActions[idx].release = true;
      }
      return;
    }
    const pIdx = Number.isInteger(act.player) ? Math.max(0, Math.min(3, act.player)) : 0;
    players[pIdx].humanEverPressed = true;
    virtualActions[pIdx].press = true;
  },
});

// Start immediately in Round 1
startRound(0);

// --- Main Toybox Loop ---
startLoop((dt, _rawDt, elapsed) => {
  if (input.justPressed('KeyR')) {
    restartBonanza();
  }

  // Smooth stage ring pulse & sweeper visibility
  const targetSweeperY = phase === 'play' && roundIdx === 0 ? 0 : -1.9;
  sweeperGroup.position.y += (targetSweeperY - sweeperGroup.position.y) * Math.min(1, dt * 8);

  const ringPulse = 1 + Math.sin(elapsed * 5.2) * (roundIdx === 1 && phase === 'play' ? 0.08 : 0.02);
  innerRing.scale.set(ringPulse, ringPulse, 1);
  innerRingMat.color.set(roundIdx === 1 ? '#38bdf8' : roundIdx === 2 ? '#fde047' : '#f43f5e');

  // Update shockwave rings
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.life -= dt;
    if (sw.life <= 0) {
      scene.remove(sw.mesh);
      sw.mat.dispose();
      shockwaves.splice(i, 1);
      continue;
    }
    const prog = 1 - sw.life / sw.maxLife;
    const rad = 0.45 + prog * (sw.maxRadius - 0.45);
    sw.mesh.scale.set(rad, rad, 1);
    sw.mat.opacity = (1 - prog) * 0.85;
  }

  if (phase === 'podium') {
    podiumTimer -= dt;
    // Gentle celebratory camera framing
    camera.position.x += (Math.sin(elapsed * 0.7) * 1.4 - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (6.6 - camera.position.y) * Math.min(1, dt * 3);
    camera.position.z += (10.8 - camera.position.z) * Math.min(1, dt * 3);
    camera.lookAt(0, 1.3, -3.5);

    const sorted = [...players].sort((a, b) => b.score - a.score);
    sorted.forEach((p, rank) => {
      const bounce = rank === 0 ? Math.abs(Math.sin(elapsed * 6.5)) * 0.55 : Math.abs(Math.sin(elapsed * 4.2 + rank)) * 0.2;
      p.actor.group.position.set(p.x, p.y + bounce, p.z);
      p.footRing.position.set(p.x, 0.035, p.z);
      p.chargeHalo.material.opacity = 0;
      p.actor.update(dt, false);
    });

    if (podiumTimer <= 0) {
      cycleCount += 1;
      startRound(0);
    }
    updateHud();
    return;
  }

  // Active Gameplay Camera
  camera.position.x += (0 - camera.position.x) * Math.min(1, dt * 4);
  camera.position.y += (9.8 - camera.position.y) * Math.min(1, dt * 4);
  camera.position.z += (14.8 - camera.position.z) * Math.min(1, dt * 4);
  camera.lookAt(0, 1.0, -0.4);

  roundTimer -= dt;
  if (roundTimer <= 0) {
    if (roundIdx + 1 < ROUNDS.length) {
      startRound(roundIdx + 1);
    } else {
      enterPodium();
    }
    return;
  }

  // Round 1: Accelerate sweeper beam & survive checks
  if (roundIdx === 0) {
    const progress = 1 - Math.max(0, roundTimer) / ROUND_DURATION;
    sweeperSpeed = 1.9 + progress * 2.9;
    sweeperAngle += sweeperSpeed * dt;
    sweeperPivot.rotation.y = -sweeperAngle;
    // Slight vertical bounce wave late in the round
    sweeperPivot.position.y = 0.64 + (progress > 0.55 ? Math.sin(elapsed * 6.5) * 0.14 : 0);
  }

  // Round 3: Animate floating balloons
  if (roundIdx === 2) {
    for (const b of balloons) {
      b.phase += dt * 2.4;
      b.y = b.baseY + Math.sin(b.phase) * 0.32;
      b.group.position.set(b.x, b.y, b.z);
      b.group.rotation.y += dt * (b.golden ? 2.2 : 1.0);
    }
  }

  // Step all 4 players
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    p.actionCooldown = Math.max(0, p.actionCooldown - dt);
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.beamCooldown = Math.max(0, p.beamCooldown - dt);
    p.lastHitTimer = Math.max(0, p.lastHitTimer - dt);
    if (p.lastHitTimer <= 0) p.lastHitBy = -1;

    // Handle off-ring respawn (Round 2 Sumo)
    if (p.respawnTimer > 0) {
      p.respawnTimer -= dt;
      p.vy -= GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.actor.group.position.set(p.x, p.y, p.z);
      p.actor.group.rotation.z += dt * 10;
      p.footRing.visible = false;
      p.chargeHalo.material.opacity = 0;
      p.actor.update(dt, false);

      if (p.respawnTimer <= 0) {
        const ang = Math.random() * Math.PI * 2;
        p.x = Math.cos(ang) * 1.4;
        p.z = Math.sin(ang) * 1.4;
        p.y = 2.4;
        p.vx = 0;
        p.vy = -2;
        p.vz = 0;
        p.grounded = false;
        p.actor.group.rotation.set(0, 0, 0);
        p.footRing.visible = true;
        spawnBurst([p.x, p.y, p.z], p.color, 10);
      }
      continue;
    }

    // One-button input detection (keyboard + P1 pointer + gamepads + passport)
    const va = virtualActions[i];
    const keyJust = input.anyButton(i) || (i === 0 && input.pointer.justDown) || va.press;
    const keyHeld = input.isDown(p.key) || (i === 0 && input.pointer.down) || isGamepadAnyPressed(i) || va.hold;
    const keyReleased = (!keyHeld && p.wasHeld) || va.release;
    va.press = false;
    va.release = false;

    if (keyJust || keyHeld) {
      p.humanEverPressed = true;
    }

    if (p.humanEverPressed) {
      if (keyJust && p.stunTimer <= 0) {
        if (roundIdx === 1) {
          // Instant shockwave hop on press in Sumo!
          executeQuickTap(p);
          p.charging = true;
          p.chargeTime = 0;
        } else {
          p.charging = true;
          p.chargeTime = 0;
        }
      }
      if (p.charging && keyHeld) {
        p.chargeTime += dt;
        if (p.chargeTime > 0.14 && p.grounded) {
          p.actor.squash(1.26, 0.74, 1.26);
        }
      }
      if (p.charging && keyReleased) {
        const held = p.chargeTime;
        p.charging = false;
        p.chargeTime = 0;
        if (roundIdx !== 1 || held >= 0.22) {
          executeChargedRelease(p, held);
        }
      }
      p.wasHeld = keyHeld;
    } else {
      runSmartAI(p, dt);
    }

    // Auto-steering locomotion per round (since controls are strictly 1-button!)
    let moveSpeed = 0;
    if (p.stunTimer <= 0) {
      if (roundIdx === 0) {
        // Cheerful orbit around the sweeper arena
        p.orbitAngle -= dt * 0.72;
        const targetR = 3.75 + Math.sin(elapsed * 1.4 + i * 1.7) * 0.9;
        const tx = Math.cos(p.orbitAngle) * targetR;
        const tz = Math.sin(p.orbitAngle) * targetR;
        p.vx += (tx - p.x) * 6.5 * dt;
        p.vz += (tz - p.z) * 6.5 * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vz *= Math.pow(0.08, dt);
        moveSpeed = Math.hypot(p.vx, p.vz);
      } else if (roundIdx === 1) {
        // Sumo pull toward nearest rival & away from cliff
        let targetX = 0;
        let targetZ = 0;
        let bestDist = 99;
        for (const other of players) {
          if (other.id === p.id || other.respawnTimer > 0) continue;
          const d = Math.hypot(other.x - p.x, other.z - p.z);
          if (d < bestDist) {
            bestDist = d;
            targetX = other.x;
            targetZ = other.z;
          }
        }
        const radial = Math.hypot(p.x, p.z);
        const dirX = radial > 5.0 ? -p.x : (targetX - p.x);
        const dirZ = radial > 5.0 ? -p.z : (targetZ - p.z);
        const len = Math.hypot(dirX, dirZ) || 1;
        p.vx += (dirX / len) * 5.8 * dt;
        p.vz += (dirZ / len) * 5.8 * dt;
        p.vx *= Math.pow(0.28, dt);
        p.vz *= Math.pow(0.28, dt);
        moveSpeed = Math.hypot(p.vx, p.vz);
      } else if (roundIdx === 2) {
        // Orbit toward nearest balloon shadow
        let best = balloons[0];
        let bestDist = 99;
        for (const b of balloons) {
          const d = Math.hypot(b.x - p.x, b.z - p.z);
          if (d < bestDist) {
            bestDist = d;
            best = b;
          }
        }
        if (best) {
          const dx = best.x - p.x;
          const dz = best.z - p.z;
          const len = Math.hypot(dx, dz) || 1;
          const accel = len > 0.4 ? 8.2 : 2.0;
          p.vx += (dx / len) * accel * dt;
          p.vz += (dz / len) * accel * dt;
        }
        p.vx *= Math.pow(0.12, dt);
        p.vz *= Math.pow(0.12, dt);
        moveSpeed = Math.hypot(p.vx, p.vz);
      }
    } else {
      p.vx *= Math.pow(0.2, dt);
      p.vz *= Math.pow(0.2, dt);
    }

    // Integrate motion & gravity
    const prevY = p.y;
    p.vy -= GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;

    // Ground / stage boundary check
    const radialDist = Math.hypot(p.x, p.z);
    if (roundIdx === 1 && radialDist > STAGE_RADIUS + 0.15) {
      // Ring-out in Sumo!
      p.respawnTimer = 1.15;
      p.vy = -3.5;
      if (p.lastHitBy >= 0 && p.lastHitBy !== p.id) {
        players[p.lastHitBy].score += 4;
      } else {
        for (const o of players) {
          if (o.id !== p.id && o.respawnTimer <= 0) o.score += 1;
        }
      }
      hitStop.trigger(0.048);
      shake.addTrauma(0.36);
      playSfx('bonk');
      triggerVoice('race_bump');
      spawnBurst([p.x, 0.4, p.z], p.color, 20);
      fireConfettiCannons(p.color, '#fde047');
    } else {
      // Keep inside stage rim for Rounds 1 & 3
      if (radialDist > STAGE_RADIUS - 0.65) {
        const s = (STAGE_RADIUS - 0.65) / radialDist;
        p.x *= s;
        p.z *= s;
      }
      if (p.y <= 0) {
        if (!p.grounded && prevY > 0.15) {
          p.actor.squash(1.34, 0.68, 1.34);
          if (p.superJumpActive) {
            p.score += 1;
            spawnBurst([p.x, 0.15, p.z], '#fde047', 10);
          }
        }
        p.y = 0;
        p.vy = 0;
        p.grounded = true;
        p.flipAngle = 0;
        p.flipSpinSpeed = 0;
        p.superJumpActive = false;
      }
    }

    // Round 1 Sweeper Beam collision vs clean clear
    if (roundIdx === 0 && p.beamCooldown <= 0 && p.stunTimer <= 0) {
      const pAngle = Math.atan2(p.z, p.x);
      const rDist = Math.hypot(p.x, p.z);
      if (rDist > 0.9 && rDist < STAGE_RADIUS - 0.2) {
        for (const armOffset of [0, Math.PI]) {
          let diff = pAngle - (sweeperAngle + armOffset);
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < 0.16) {
            p.beamCooldown = 0.55;
            if (p.y < 1.12) {
              // BONK!
              p.stunTimer = 0.85;
              p.vy = 5.4;
              p.grounded = false;
              const tangX = -Math.sin(pAngle) * 6.5;
              const tangZ = Math.cos(pAngle) * 6.5;
              p.vx += tangX;
              p.vz += tangZ;
              p.actor.squash(1.45, 0.58, 1.45);
              hitStop.trigger(0.045);
              shake.addTrauma(0.32);
              playSfx('bonk');
              triggerVoice('race_bump');
              spawnBurst([p.x, p.y + 0.6, p.z], '#f43f5e', 16);
            } else {
              // Clean hop over the sweeper beam!
              p.score += p.superJumpActive ? 3 : 2;
              playSfx('coin');
              spawnBurst([p.x, p.y + 0.3, p.z], '#fde047', 10);
            }
            break;
          }
        }
      }
    }

    // Round 3 Balloon Pop collision
    if (roundIdx === 2) {
      for (let bi = balloons.length - 1; bi >= 0; bi--) {
        const b = balloons[bi];
        const dist3 = Math.hypot(b.x - p.x, (b.y - (p.y + 0.7)), b.z - p.z);
        if (dist3 < 1.18) {
          p.score += b.value;
          p.actor.squash(1.32, 0.72, 1.32);
          playSfx(b.golden ? 'win' : 'coin');
          spawnBurst([b.x, b.y, b.z], b.color, b.golden ? 24 : 14);
          if (b.golden) {
            hitStop.trigger(0.032);
            shake.addTrauma(0.22);
            fireConfettiCannons('#fde047', p.color);
          }
          scene.remove(b.group);
          scene.remove(b.shadow);
          balloons.splice(bi, 1);
          spawnBalloon(b.golden || Math.random() < 0.32);
          break;
        }
      }
    }

    // Update flip spin, facing, animations & visual markers
    if (!p.grounded && p.flipAngle > 0) {
      p.flipAngle += p.flipSpinSpeed * dt;
    }

    p.actor.group.position.set(p.x, p.y, p.z);
    if (moveSpeed > 0.35) {
      p.actor.setFacing(Math.atan2(p.vx, p.vz));
    }
    p.actor.group.rotation.x = p.flipAngle;
    p.actor.group.rotation.z = p.stunTimer > 0 ? Math.sin(elapsed * 24) * 0.45 : 0;

    if (!p.grounded) {
      p.actor.setAnim('jump');
    } else if (moveSpeed > 1.8) {
      p.actor.setAnim('run');
    } else if (moveSpeed > 0.35) {
      p.actor.setAnim('walk');
    } else {
      p.actor.setAnim('idle');
    }

    p.footRing.visible = true;
    p.footRing.position.set(p.x, 0.035, p.z);
    const chargeAlpha = p.charging && p.chargeTime > 0.08 ? Math.min(1, p.chargeTime * 3.5) : 0;
    p.chargeHalo.material.opacity = chargeAlpha;
    p.chargeHalo.position.set(p.x, p.y + 0.18, p.z);
    const haloScale = 0.85 + Math.min(0.65, p.chargeTime * 1.4);
    p.chargeHalo.scale.set(haloScale, haloScale, 1);

    p.actor.update(dt, p.grounded && moveSpeed > 0.35);
  }

  // Player-to-player soft slapstick bump collisions
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      if (a.respawnTimer > 0 || b.respawnTimer > 0) continue;
      if (Math.abs(a.y - b.y) > 1.2) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.15 && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (1.15 - dist) * 0.5;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;
        const bump = roundIdx === 1 ? 3.2 : 1.6;
        a.vx -= nx * bump;
        a.vz -= nz * bump;
        b.vx += nx * bump;
        b.vz += nz * bump;
      }
    }
  }

  updateHud();
});
`;

  return { html, js };
}
