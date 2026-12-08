// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Flagship #4: physics_ball_sport
 * "Dino-Koala Mega Bounce Cup"
 * 2v2 springy 3D physics soccer with Batch 7 animated GLBs, bouncy mushroom pinball
 * corners, turbo boost pads, sideline trophies, SpringSquashStretch, HitStop & Kokoro voices.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPassport(recipe = {}) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id || 'physics_ball_sport',
    genre: recipe.genre || 'physics_ball_sport',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'dash_kick', 'toggle_p2_ai', 'reset_match'],
    rollback_supported: false,
  };
}

export function buildWeb(recipe = {}) {
  const title = recipe.title || 'Dino-Koala Mega Bounce Cup';
  const safeTitle = escapeHtml(title);
  const theme = recipe.theme || {};
  const cfg = {
    id: recipe.id || 'physics_ball_sport',
    genre: recipe.genre || 'physics_ball_sport',
    title,
    theme: {
      sky: theme.sky || '#0ea5e9',
      ground: theme.ground || '#15803d',
      accent: theme.accent || '#facc15',
    },
  };
  const dataJson = JSON.stringify(cfg);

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
      background: #0c4a6e;
      font-family: system-ui, -apple-system, Segoe UI, sans-serif;
      color: #f8fafc;
      user-select: none;
    }
    canvas#game-canvas {
      display: block;
      width: 1280px;
      height: 720px;
      margin: 0 auto;
    }
    #hud-tl {
      position: fixed;
      top: 14px;
      left: 18px;
      background: rgba(15, 23, 42, 0.88);
      border: 2px solid rgba(56, 189, 248, 0.8);
      border-radius: 14px;
      padding: 8px 16px;
      box-shadow: 0 6px 20px rgba(2, 6, 23, 0.35);
    }
    #hud-tl .t {
      font-size: 19px;
      font-weight: 800;
      color: #facc15;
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
      background: rgba(15, 23, 42, 0.9);
      border: 2px solid rgba(250, 204, 21, 0.88);
      border-radius: 14px;
      padding: 10px 18px;
      font-size: 18px;
      font-weight: 800;
      color: #fde047;
      box-shadow: 0 6px 20px rgba(2, 6, 23, 0.35);
      text-align: right;
    }
    #hint-box {
      position: fixed;
      left: 180px;
      right: 196px;
      bottom: 14px;
      text-align: center;
      background: rgba(15, 23, 42, 0.86);
      border: 1px solid rgba(148, 163, 184, 0.35);
      border-radius: 12px;
      padding: 9px 16px;
      font-size: 14px;
      font-weight: 600;
      color: #e2e8f0;
      box-shadow: 0 6px 20px rgba(2, 6, 23, 0.35);
    }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true">
    <div class="t">${safeTitle}</div>
    <div class="s" id="sub-box">Blue (Koala + Cow) vs Red (T-Rex Duo) · First to 5!</div>
  </div>
  <div id="score-box" data-hud="true">BLUE 0 - 0 RED</div>
  <div id="hint-box" data-hud="true">P1 Koala: WASD + SPACE Kick · P2 Cow: Arrows + ENTER Kick (Tab: AI/Human) · R: Reset</div>
  <script type="module" src="./game.js"></script>
</body>
</html>`;

  const js = `import { createToyboxApp, SpringSquashStretch } from './toybox_juice/toybox_3d_runtime.js';

const CFG = ${dataJson};

const PITCH_W = 22;
const PITCH_D = 14;
const HALF_W = PITCH_W * 0.5;
const HALF_D = PITCH_D * 0.5;
const GOAL_HALF_Z = 2.65;
const GOAL_HEIGHT = 2.85;
const GOAL_DEPTH = 1.65;
const BALL_R = 1.1;
const PLAYER_R = 0.72;
const MUSHROOM_R = 0.95;
const BOOST_R = 1.15;
const GRAVITY = 22.0;
const WIN_GOALS = 5;

const subBox = document.getElementById('sub-box');
const scoreBox = document.getElementById('score-box');
const hintBox = document.getElementById('hint-box');

const app = createToyboxApp({
  width: 1280,
  height: 720,
  skyColor: CFG.theme.sky || '#0ea5e9',
  groundColor: CFG.theme.ground || '#15803d',
  fogColor: '#bae6fd',
  cameraPos: [0, 14.5, 16.5],
  cameraLookAt: [0, 0.5, 0],
  gameMeta: { id: CFG.id, genre: CFG.genre },
});

const THREE = app.THREE;
const scene = app.scene;

// ---------------------------------------------------------------------------
// Sunlit 3D Stadium Pitch, Markings, Walls & Glowing Goals
// ---------------------------------------------------------------------------
function buildStadium() {
  const stadium = new THREE.Group();

  // Outer lush stadium apron
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.4, 24),
    new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9 })
  );
  apron.position.y = -0.22;
  apron.receiveShadow = true;
  stadium.add(apron);

  // 22m x 14m alternating mowed grass strips
  const stripeCount = 11;
  const stripeW = PITCH_W / stripeCount;
  const stripeGeo = new THREE.BoxGeometry(stripeW, 0.04, PITCH_D);
  const matLight = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.82 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.84 });
  for (let i = 0; i < stripeCount; i++) {
    const strip = new THREE.Mesh(stripeGeo, i % 2 === 0 ? matLight : matDark);
    strip.position.set(-HALF_W + stripeW * (i + 0.5), -0.015, 0);
    strip.receiveShadow = true;
    stadium.add(strip);
  }

  // White chalk markings
  const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const addLine = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.014, z);
    stadium.add(m);
  };
  addLine(PITCH_W, 0.14, 0, -HALF_D + 0.07);
  addLine(PITCH_W, 0.14, 0, HALF_D - 0.07);
  addLine(0.14, PITCH_D, -HALF_W + 0.07, 0);
  addLine(0.14, PITCH_D, HALF_W - 0.07, 0);
  addLine(0.14, PITCH_D, 0, 0);

  // Center circle + spot
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.5, 40), lineMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.015;
  stadium.add(centerRing);

  const centerSpot = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), lineMat);
  centerSpot.rotation.x = -Math.PI / 2;
  centerSpot.position.y = 0.016;
  stadium.add(centerSpot);

  // Penalty box lines
  for (const side of [-1, 1]) {
    const bx = side * (HALF_W - 2.6);
    addLine(0.12, 6.8, bx, 0);
    addLine(2.6, 0.12, side * (HALF_W - 1.3), -3.4);
    addLine(2.6, 0.12, side * (HALF_W - 1.3), 3.4);
  }

  // Cushioned rebound perimeter walls (outside goals)
  const wallMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.25 });
  const blueTrimMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const redTrimMat = new THREE.MeshStandardMaterial({
    color: '#fb7185',
    emissive: '#e11d48',
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#ca8a04',
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const addWall = (w, h, d, x, y, z, trimMat) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    wall.position.set(x, y, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    stadium.add(wall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.16, d + 0.04), trimMat);
    rail.position.set(x, y + h * 0.5 + 0.06, z);
    stadium.add(rail);
  };

  // North & South sideline walls
  addWall(PITCH_W + 0.8, 0.72, 0.4, 0, 0.36, -HALF_D - 0.22, goldTrimMat);
  addWall(PITCH_W + 0.8, 0.72, 0.4, 0, 0.36, HALF_D + 0.22, goldTrimMat);

  // Endline walls flanking goals
  const segLen = HALF_D - GOAL_HALF_Z;
  const segZ = GOAL_HALF_Z + segLen * 0.5;
  addWall(0.4, 0.72, segLen, -HALF_W - 0.22, 0.36, -segZ, blueTrimMat);
  addWall(0.4, 0.72, segLen, -HALF_W - 0.22, 0.36, segZ, blueTrimMat);
  addWall(0.4, 0.72, segLen, HALF_W + 0.22, 0.36, -segZ, redTrimMat);
  addWall(0.4, 0.72, segLen, HALF_W + 0.22, 0.36, segZ, redTrimMat);

  // Glowing 3D Goals
  const buildGoal = (side, glowColor) => {
    const gx = side * HALF_W;
    const postMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: glowColor,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const netMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const goalGroup = new THREE.Group();

    const postGeo = new THREE.CylinderGeometry(0.14, 0.14, GOAL_HEIGHT, 12);
    for (const pz of [-GOAL_HALF_Z, GOAL_HALF_Z]) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(gx, GOAL_HEIGHT * 0.5, pz);
      post.castShadow = true;
      goalGroup.add(post);

      const backPost = new THREE.Mesh(postGeo, postMat);
      backPost.position.set(gx + side * GOAL_DEPTH, GOAL_HEIGHT * 0.5, pz);
      goalGroup.add(backPost);
    }

    const crossbar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, GOAL_HALF_Z * 2 + 0.28, 12),
      postMat
    );
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(gx, GOAL_HEIGHT, 0);
    goalGroup.add(crossbar);

    // Goal-line neon strip
    const glowLine = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, GOAL_HALF_Z * 2),
      new THREE.MeshBasicMaterial({ color: glowColor })
    );
    glowLine.rotation.x = -Math.PI / 2;
    glowLine.position.set(gx, 0.022, 0);
    goalGroup.add(glowLine);

    // Translucent glowing net panels
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HALF_Z * 2, GOAL_HEIGHT), netMat);
    backNet.rotation.y = Math.PI / 2;
    backNet.position.set(gx + side * GOAL_DEPTH, GOAL_HEIGHT * 0.5, 0);
    goalGroup.add(backNet);

    const topNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HALF_Z * 2), netMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(gx + side * GOAL_DEPTH * 0.5, GOAL_HEIGHT, 0);
    goalGroup.add(topNet);

    for (const pz of [-GOAL_HALF_Z, GOAL_HALF_Z]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT), netMat);
      sideNet.position.set(gx + side * GOAL_DEPTH * 0.5, GOAL_HEIGHT * 0.5, pz);
      goalGroup.add(sideNet);
    }

    stadium.add(goalGroup);
  };

  buildGoal(-1, '#38bdf8');
  buildGoal(1, '#f43f5e');

  // Festive stadium corner light towers
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.4, roughness: 0.4 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  for (const [px, pz] of [[-12.6, -8.8], [12.6, -8.8], [-12.6, 8.8], [12.6, 8.8]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.8, 10), poleMat);
    pole.position.set(px, 2.4, pz);
    pole.castShadow = true;
    stadium.add(pole);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.55), lampMat);
    lamp.position.set(px, 4.9, pz);
    lamp.lookAt(0, 0, 0);
    stadium.add(lamp);
  }

  scene.add(stadium);
}

buildStadium();

// ---------------------------------------------------------------------------
// Arena Props: 4 Bouncy Mushroom Corner Bumpers, 4 Boost Pads, Sideline Trophies
// ---------------------------------------------------------------------------
const MUSHROOM_COORDS = [
  [-8.6, -5.0],
  [-8.6, 5.0],
  [8.6, -5.0],
  [8.6, 5.0],
];

const mushrooms = MUSHROOM_COORDS.map(([mx, mz]) => {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.1, 24),
    new THREE.MeshBasicMaterial({ color: '#f43f5e', side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(mx, 0.025, mz);
  scene.add(ring);

  const actor = app.loadGlbActor('plat_bouncy_mushroom', {
    position: [mx, 0, mz],
    scale: 1.25,
    fallbackColor: '#fb7185',
    fallbackShape: 'tree',
    upright: true,
  });
  actor.group.rotation.set(0, 0, 0);
  return { x: mx, z: mz, actor, cooldown: 0 };
});

const BOOST_COORDS = [
  [-4.2, -3.9],
  [-4.2, 3.9],
  [4.2, -3.9],
  [4.2, 3.9],
];

const boostPads = BOOST_COORDS.map(([bx, bz]) => {
  const padGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.03, 1.15),
    new THREE.MeshBasicMaterial({ color: '#facc15' })
  );
  padGlow.position.set(bx, 0.02, bz);
  scene.add(padGlow);

  const actor = app.loadGlbActor('race_boost_pad', {
    position: [bx, 0.02, bz],
    scale: 1.1,
    fallbackColor: '#facc15',
    fallbackShape: 'box',
    upright: true,
  });
  return { x: bx, z: bz, actor, glow: padGlow };
});

const TROPHY_COORDS = [
  [-5.2, -8.35],
  [5.2, -8.35],
  [-5.2, 8.35],
  [5.2, 8.35],
];

const trophies = TROPHY_COORDS.map(([tx, tz], idx) => {
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.65, 0.55, 14),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35 })
  );
  ped.position.set(tx, 0.275, tz);
  ped.castShadow = true;
  scene.add(ped);

  const actor = app.loadGlbActor('party_trophy_cup', {
    position: [tx, 0.55, tz],
    scale: 1.15,
    fallbackColor: '#facc15',
    fallbackShape: 'cone',
    upright: true,
  });
  actor.group.rotation.set(0, 0, 0);
  return { actor, baseAngle: idx * 0.7 };
});

// ---------------------------------------------------------------------------
// Giant Bouncy Mega-Ball (1.1m Checkered/Striped Sphere + SpringSquashStretch)
// ---------------------------------------------------------------------------
function makeMegaBallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  const cols = 8;
  const rows = 4;
  const cw = 512 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      if ((r + k) % 2 === 0) {
        ctx.fillStyle = r === 1 || r === 2 ? '#0f172a' : '#2563eb';
        ctx.fillRect(k * cw, r * ch, cw, ch);
      }
    }
  }
  // Golden equator stripe
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 114, 512, 28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ballRoot = new THREE.Group();
const ballSquashGroup = new THREE.Group();
ballRoot.add(ballSquashGroup);
scene.add(ballRoot);

const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R, 28, 20),
  new THREE.MeshStandardMaterial({
    map: makeMegaBallTexture(),
    roughness: 0.28,
    metalness: 0.08,
  })
);
ballMesh.castShadow = true;
ballMesh.receiveShadow = true;
ballSquashGroup.add(ballMesh);

const ballSquash = new SpringSquashStretch(ballSquashGroup, { stiffness: 310, damping: 16 });

const ballShadow = new THREE.Mesh(
  new THREE.CircleGeometry(BALL_R * 0.96, 24),
  new THREE.MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.32 })
);
ballShadow.rotation.x = -Math.PI / 2;
ballShadow.position.y = 0.03;
scene.add(ballShadow);

// ---------------------------------------------------------------------------
// Cast: Blue Team (P1 Koala, P2 Cow) & Red Team (Baby T-Rex Striker + Blocker)
// ---------------------------------------------------------------------------
function makeTeamRing(color) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.78, 24),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  return ring;
}

function createPlayer({ id, name, team, role, glbId, spawn, ringColor, fallbackColor, scale = 1.05 }) {
  const actor = app.loadGlbActor(glbId, {
    position: [spawn[0], 0, spawn[1]],
    scale,
    fallbackColor,
    fallbackShape: 'capsule',
  });
  actor.group.add(makeTeamRing(ringColor));
  return {
    id,
    name,
    team,
    role,
    spawnX: spawn[0],
    spawnZ: spawn[1],
    x: spawn[0],
    z: spawn[1],
    vx: 0,
    vz: 0,
    facing: team === 'blue' ? Math.PI * 0.5 : -Math.PI * 0.5,
    dashTimer: 0,
    dashCooldown: 0,
    boostTimer: 0,
    actor,
  };
}

const p1 = createPlayer({
  id: 'p1_koala',
  name: 'Koala',
  team: 'blue',
  role: 'p1',
  glbId: 'anim_koala_cute',
  spawn: [-3.4, 0],
  ringColor: '#38bdf8',
  fallbackColor: '#60a5fa',
  scale: 1.15,
});

const p2 = createPlayer({
  id: 'p2_cow',
  name: 'Dairy Cow',
  team: 'blue',
  role: 'p2',
  glbId: 'anim_dairy_cow',
  spawn: [-6.8, -2.4],
  ringColor: '#22d3ee',
  fallbackColor: '#e2e8f0',
  scale: 1.12,
});

const r1 = createPlayer({
  id: 'red_trex_striker',
  name: 'Baby T-Rex',
  team: 'red',
  role: 'striker',
  glbId: 'anim_baby_trex',
  spawn: [3.4, 0],
  ringColor: '#ef4444',
  fallbackColor: '#f87171',
  scale: 1.18,
});

const r2 = createPlayer({
  id: 'red_trex_blocker',
  name: 'Rex Blocker',
  team: 'red',
  role: 'blocker',
  glbId: 'anim_baby_trex',
  spawn: [7.6, 1.8],
  ringColor: '#fb923c',
  fallbackColor: '#fb923c',
  scale: 0.98,
});

const players = [p1, p2, r1, r2];

// ---------------------------------------------------------------------------
// Match State, P2 Smart AI / Human Toggle, & Passport Hook
// ---------------------------------------------------------------------------
const ball = { x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0 };

let blueScore = 0;
let redScore = 0;
let phase = 'playing'; // 'playing' | 'goal' | 'gameover'
let phaseTimer = 0;
let matchTime = 0;
let winner = null;

let p2ManualAi = false;
let p2LastInputTime = -99;
let p2Mode = 'ai'; // 'human' | 'ai'

const passportAction = {
  p1MoveX: 0,
  p1MoveZ: 0,
  p1Timer: 0,
  p2MoveX: 0,
  p2MoveZ: 0,
  p2Timer: 0,
  p1DashQueued: false,
  p2DashQueued: false,
};

function updateHud() {
  scoreBox.textContent = 'BLUE ' + blueScore + ' - ' + redScore + ' RED';
  if (phase === 'gameover') {
    subBox.textContent = (winner === 'blue' ? 'BLUE TEAM WINS THE CUP!' : 'RED TEAM WINS THE CUP!') + ' Press R to Rematch!';
  } else if (phase === 'goal') {
    subBox.textContent = 'GOOOAAAL! Next kickoff coming up...';
  } else {
    subBox.textContent = 'Blue (Koala + Cow) vs Red (T-Rex Duo) · P2 Cow: ' + (p2Mode === 'human' ? 'HUMAN' : 'SMART AI');
  }
}

function resetPositions() {
  ball.x = 0;
  ball.y = BALL_R + 2.2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ballSquash.squash(0.88, 1.15, 0.88);

  for (const p of players) {
    p.x = p.spawnX;
    p.z = p.spawnZ;
    p.vx = 0;
    p.vz = 0;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.boostTimer = 0;
    p.facing = p.team === 'blue' ? Math.PI * 0.5 : -Math.PI * 0.5;
    p.actor.group.position.set(p.x, 0, p.z);
    p.actor.setFacing(p.facing);
  }
}

function resetMatch() {
  blueScore = 0;
  redScore = 0;
  winner = null;
  phase = 'playing';
  phaseTimer = 0;
  matchTime = 0;
  resetPositions();
  updateHud();
  app.triggerVoice('race_go', { cooldownMs: 1200 });
}

resetMatch();

function triggerDashKick(p, dirX, dirZ) {
  if (p.dashCooldown > 0 || phase !== 'playing') return;
  const len = Math.hypot(dirX, dirZ);
  const nx = len > 0.05 ? dirX / len : Math.sin(p.facing);
  const nz = len > 0.05 ? dirZ / len : Math.cos(p.facing);

  p.dashTimer = 0.22;
  p.dashCooldown = 0.72;
  p.vx = nx * 13.5;
  p.vz = nz * 13.5;
  p.facing = Math.atan2(nx, nz);
  p.actor.squash(0.8, 1.24, 1.2);
  p.actor.setAnim('activate');
  app.playSfx('boost');
  app.spawnBurst([p.x, 0.45, p.z], p.team === 'blue' ? '#38bdf8' : '#fb7185', 8);

  // Strike ball if within power dash-kick reach
  const dx = ball.x - p.x;
  const dz = ball.z - p.z;
  const dist = Math.hypot(dx, dz);
  if (dist < PLAYER_R + BALL_R + 1.45 && ball.y < 3.0) {
    const bLen = Math.max(0.01, dist);
    const kx = dx / bLen;
    const kz = dz / bLen;
    const power = 20.5;
    ball.vx = kx * power + p.vx * 0.22;
    ball.vz = kz * power + p.vz * 0.22;
    ball.vy = Math.max(ball.vy, 7.6);
    ballSquash.squash(1.52, 0.52, 1.52);
    app.hitStop.trigger(0.055);
    app.shake.addTrauma(0.45);
    app.playSfx('hit');
    app.spawnBurst([ball.x, ball.y, ball.z], '#facc15', 18);
    if (p.team === 'blue') {
      app.triggerVoice('race_overtake', { cooldownMs: 3600 });
    }
  }
}

app.registerPassport({
  getState: () => ({
    phase,
    time_s: Number(matchTime.toFixed(2)),
    blue_score: blueScore,
    red_score: redScore,
    winner,
    p2_mode: p2Mode,
    ball: {
      x: Number(ball.x.toFixed(2)),
      y: Number(ball.y.toFixed(2)),
      z: Number(ball.z.toFixed(2)),
      vx: Number(ball.vx.toFixed(2)),
      vy: Number(ball.vy.toFixed(2)),
      vz: Number(ball.vz.toFixed(2)),
    },
    players: players.map((p) => ({
      id: p.id,
      team: p.team,
      x: Number(p.x.toFixed(2)),
      z: Number(p.z.toFixed(2)),
    })),
  }),
  sendAction: (payload) => {
    const cmd = typeof payload === 'string' ? { action: payload } : (payload || {});
    const type = cmd.action || cmd.type;
    if (type === 'reset_match') {
      resetMatch();
      return;
    }
    if (type === 'toggle_p2_ai') {
      p2ManualAi = !p2ManualAi;
      p2Mode = p2ManualAi ? 'ai' : 'human';
      updateHud();
      return;
    }
    if (type === 'dash_kick') {
      if (cmd.player === 1) passportAction.p2DashQueued = true;
      else passportAction.p1DashQueued = true;
      return;
    }
    if (type === 'move_vector') {
      const dx = Number(cmd.dx ?? cmd.x ?? 0) || 0;
      const dz = Number(cmd.dz ?? cmd.dy ?? cmd.z ?? 0) || 0;
      if (cmd.player === 1) {
        passportAction.p2MoveX = dx;
        passportAction.p2MoveZ = dz;
        passportAction.p2Timer = 0.25;
      } else {
        passportAction.p1MoveX = dx;
        passportAction.p1MoveZ = dz;
        passportAction.p1Timer = 0.25;
      }
    }
  },
});

// ---------------------------------------------------------------------------
// Smart AI Controllers
// ---------------------------------------------------------------------------
function computeSmartTeammateInput(p, dt) {
  // Cow supports attack from behind ball or guards Blue half if ball is deep left
  let tx;
  let tz;
  if (ball.x < -2.5) {
    // Defend / clear out of Blue half
    tx = Math.max(-HALF_W + 1.2, ball.x - 1.2);
    tz = ball.z * 0.85;
  } else {
    // Support wing / line up shot toward Red goal (+HALF_W, 0)
    const toGoalX = HALF_W - ball.x;
    const toGoalZ = 0 - ball.z;
    const gLen = Math.max(0.1, Math.hypot(toGoalX, toGoalZ));
    tx = ball.x - (toGoalX / gLen) * 1.45;
    tz = ball.z - (toGoalZ / gLen) * 1.45;
    if (Math.hypot(p1.x - ball.x, p1.z - ball.z) < 2.5) {
      // Spread to opposite wing for pass
      tz = ball.z >= 0 ? -3.0 : 3.0;
    }
  }
  const dx = tx - p.x;
  const dz = tz - p.z;
  const dist = Math.hypot(dx, dz);
  const ballDist = Math.hypot(ball.x - p.x, ball.z - p.z);
  if (ballDist < PLAYER_R + BALL_R + 1.1 && p.x < ball.x && p.dashCooldown <= 0 && Math.random() < dt * 2.8) {
    triggerDashKick(p, HALF_W - p.x, -p.z);
  }
  if (dist < 0.35) return { ax: 0, az: 0 };
  return { ax: dx / dist, az: dz / dist };
}

function computeRivalAiInput(p, dt) {
  let tx;
  let tz;
  if (p.role === 'striker') {
    // Line up behind ball toward Blue goal (-HALF_W, 0)
    const toGoalX = -HALF_W - ball.x;
    const toGoalZ = 0 - ball.z;
    const gLen = Math.max(0.1, Math.hypot(toGoalX, toGoalZ));
    tx = ball.x - (toGoalX / gLen) * 1.25;
    tz = ball.z - (toGoalZ / gLen) * 1.25;

    const ballDist = Math.hypot(ball.x - p.x, ball.z - p.z);
    if (ballDist < PLAYER_R + BALL_R + 1.15 && p.x > ball.x && p.dashCooldown <= 0 && Math.random() < dt * 3.0) {
      triggerDashKick(p, -HALF_W - p.x, -p.z);
    }
  } else {
    // Agile AI Blocker patrols Red goal area and intercepts incoming balls
    if (ball.x > 2.2) {
      tx = Math.min(HALF_W - 1.0, ball.x + 0.6);
      tz = Math.max(-GOAL_HALF_Z - 1.2, Math.min(GOAL_HALF_Z + 1.2, ball.z));
      const ballDist = Math.hypot(ball.x - p.x, ball.z - p.z);
      if (ballDist < PLAYER_R + BALL_R + 1.1 && p.dashCooldown <= 0 && Math.random() < dt * 2.5) {
        triggerDashKick(p, -1, (Math.random() - 0.5) * 0.8);
      }
    } else {
      tx = 7.8;
      tz = Math.max(-2.4, Math.min(2.4, ball.z * 0.55));
    }
  }
  const dx = tx - p.x;
  const dz = tz - p.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.3) return { ax: 0, az: 0 };
  return { ax: dx / dist, az: dz / dist };
}

// ---------------------------------------------------------------------------
// Goal Explosion & Scoring
// ---------------------------------------------------------------------------
function scoreGoal(scoringTeam) {
  if (phase !== 'playing') return;
  if (scoringTeam === 'blue') blueScore += 1;
  else redScore += 1;

  app.hitStop.trigger(0.055);
  app.shake.addTrauma(0.65);
  app.playSfx('goal');
  ballSquash.squash(1.55, 0.5, 1.55);

  const gx = scoringTeam === 'blue' ? HALF_W + 0.45 : -HALF_W - 0.45;
  const colors = ['#facc15', '#38bdf8', '#fb7185', '#4ade80'];
  app.spawnBurst([gx, 1.35, 0], '#fde047', 26);
  for (let i = 0; i < 4; i++) {
    app.spawnBurst([gx, 1.2 + i * 0.35, (i - 1.5) * 0.85], colors[i], 18);
  }
  for (const t of trophies) {
    t.actor.squash(1.3, 0.72, 1.3);
    t.actor.kick(4.0);
  }

  if (blueScore >= WIN_GOALS || redScore >= WIN_GOALS) {
    phase = 'gameover';
    winner = blueScore >= WIN_GOALS ? 'blue' : 'red';
    phaseTimer = 4.5;
    app.triggerVoice(winner === 'blue' ? 'race_win_player' : 'race_win_ai', { cooldownMs: 1200 });
  } else {
    phase = 'goal';
    phaseTimer = 1.75;
    if (scoringTeam === 'blue') {
      app.triggerVoice('race_win_player', { cooldownMs: 2200 });
    } else {
      app.triggerVoice('race_behind', { cooldownMs: 2200 });
    }
  }
  updateHud();
}

// ---------------------------------------------------------------------------
// Main Physics & Animation Loop
// ---------------------------------------------------------------------------
app.startLoop((dt, rawDt, elapsed) => {
  if (app.input.justPressed('KeyR')) {
    resetMatch();
  }
  if (app.input.justPressed('Tab')) {
    p2ManualAi = !p2ManualAi;
    p2Mode = p2ManualAi ? 'ai' : 'human';
    updateHud();
  }

  // Rotate & keep sideline trophies and corner mushrooms strictly upright
  for (const t of trophies) {
    t.actor.group.rotation.x = 0;
    t.actor.group.rotation.z = 0;
    t.actor.setFacing(elapsed * 0.9 + t.baseAngle);
    t.actor.update(dt, false);
  }
  for (const b of boostPads) {
    const pulse = 1 + Math.sin(elapsed * 5.0) * 0.08;
    b.glow.scale.set(pulse, 1, pulse);
    b.actor.update(dt, false);
  }
  for (const m of mushrooms) {
    if (m.cooldown > 0) m.cooldown = Math.max(0, m.cooldown - dt);
    m.actor.group.position.y = 0;
    m.actor.group.rotation.x = 0;
    m.actor.group.rotation.z = 0;
    m.actor.update(dt, false);
  }

  if (phase === 'goal') {
    phaseTimer -= rawDt;
    if (phaseTimer <= 0) {
      phase = 'playing';
      resetPositions();
      updateHud();
      app.triggerVoice('race_go', { cooldownMs: 2500 });
    }
  } else if (phase === 'gameover') {
    if (app.input.p1Action()) {
      resetMatch();
    }
  }

  // Decay passport move timers
  if (passportAction.p1Timer > 0) passportAction.p1Timer = Math.max(0, passportAction.p1Timer - dt);
  if (passportAction.p2Timer > 0) passportAction.p2Timer = Math.max(0, passportAction.p2Timer - dt);

  if (phase === 'playing') {
    matchTime += dt;

    // P1 input
    const axis1 = app.input.axisP1();
    let p1Ax = axis1.x;
    let p1Az = axis1.y;
    if (passportAction.p1Timer > 0 && p1Ax === 0 && p1Az === 0) {
      p1Ax = passportAction.p1MoveX;
      p1Az = passportAction.p1MoveZ;
    }

    // P2 human detection vs Smart AI
    const axis2 = app.input.axisP2();
    const p2DashInput = app.input.p2Action() || passportAction.p2DashQueued;
    const p2HumanActive = Math.hypot(axis2.x, axis2.y) > 0.05 || p2DashInput || passportAction.p2Timer > 0;
    if (p2HumanActive) {
      p2LastInputTime = elapsed;
      if (!p2ManualAi && p2Mode !== 'human') {
        p2Mode = 'human';
        updateHud();
      }
    } else if (!p2ManualAi && elapsed - p2LastInputTime > 4.5 && p2Mode !== 'ai') {
      p2Mode = 'ai';
      updateHud();
    }

    const p1DashInput = app.input.p1Action() || passportAction.p1DashQueued;
    passportAction.p1DashQueued = false;
    passportAction.p2DashQueued = false;

    for (const p of players) {
      if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);

      let ax = 0;
      let az = 0;

      if (p === p1) {
        ax = p1Ax;
        az = p1Az;
        if (p1DashInput) triggerDashKick(p, ax, az);
      } else if (p === p2) {
        if (p2Mode === 'human') {
          ax = passportAction.p2Timer > 0 && axis2.x === 0 && axis2.y === 0 ? passportAction.p2MoveX : axis2.x;
          az = passportAction.p2Timer > 0 && axis2.x === 0 && axis2.y === 0 ? passportAction.p2MoveZ : axis2.y;
          if (p2DashInput) triggerDashKick(p, ax, az);
        } else {
          const ai = computeSmartTeammateInput(p, dt);
          ax = ai.ax;
          az = ai.az;
        }
      } else {
        const ai = computeRivalAiInput(p, dt);
        ax = ai.ax;
        az = ai.az;
      }

      const aLen = Math.hypot(ax, az);
      const maxSpeed = (p.role === 'p1' ? 7.6 : p.role === 'p2' ? 7.2 : p.role === 'striker' ? 6.6 : 6.2) * (p.boostTimer > 0 ? 1.48 : 1.0);

      if (p.dashTimer <= 0) {
        if (aLen > 0.05) {
          const nx = ax / aLen;
          const nz = az / aLen;
          p.vx += (nx * maxSpeed - p.vx) * Math.min(1, dt * 11.5);
          p.vz += (nz * maxSpeed - p.vz) * Math.min(1, dt * 11.5);
          p.facing = Math.atan2(nx, nz);
        } else {
          p.vx *= Math.pow(0.0015, dt);
          p.vz *= Math.pow(0.0015, dt);
        }
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;

      // Keep players inside arena bounds
      p.x = Math.max(-HALF_W + PLAYER_R, Math.min(HALF_W - PLAYER_R, p.x));
      p.z = Math.max(-HALF_D + PLAYER_R, Math.min(HALF_D - PLAYER_R, p.z));

      // Boost pad check
      for (const pad of boostPads) {
        if (Math.hypot(p.x - pad.x, p.z - pad.z) < BOOST_R) {
          if (p.boostTimer <= 0.15) {
            p.boostTimer = 1.35;
            p.actor.squash(0.84, 1.2, 1.24);
            app.playSfx('boost');
            app.spawnBurst([p.x, 0.35, p.z], '#facc15', 10);
            if (p.team === 'blue') {
              app.triggerVoice('race_boost', { cooldownMs: 3600 });
            }
          } else {
            p.boostTimer = 1.35;
          }
        }
      }

      // Mushroom bumper collision for players
      for (const m of mushrooms) {
        const mdx = p.x - m.x;
        const mdz = p.z - m.z;
        const mDist = Math.hypot(mdx, mdz);
        const minD = PLAYER_R + MUSHROOM_R;
        if (mDist < minD && mDist > 0.001) {
          const nx = mdx / mDist;
          const nz = mdz / mDist;
          p.x = m.x + nx * minD;
          p.z = m.z + nz * minD;
          p.vx = nx * 9.5;
          p.vz = nz * 9.5;
          if (m.cooldown <= 0) {
            m.cooldown = 0.2;
            m.actor.squash(1.36, 0.64, 1.36);
            app.playSfx('hit');
          }
        }
      }

      // Player vs Giant Mega-Ball collision
      const bdx = ball.x - p.x;
      const bdz = ball.z - p.z;
      const bDist = Math.hypot(bdx, bdz);
      const touchDist = PLAYER_R + BALL_R;
      if (bDist < touchDist && bDist > 0.001 && ball.y < 2.75) {
        const nx = bdx / bDist;
        const nz = bdz / bDist;
        ball.x = p.x + nx * (touchDist + 0.03);
        ball.z = p.z + nz * (touchDist + 0.03);

        const pSpeed = Math.hypot(p.vx, p.vz);
        const kickPower = p.dashTimer > 0 ? 19.5 : Math.max(9.2, pSpeed * 1.45);
        ball.vx = nx * kickPower + p.vx * 0.35;
        ball.vz = nz * kickPower + p.vz * 0.35;
        ball.vy = Math.max(ball.vy, p.dashTimer > 0 ? 7.0 : 3.4);

        ballSquash.squash(1.34, 0.68, 1.34);
        p.actor.squash(0.86, 1.18, 1.16);
        app.playSfx(p.dashTimer > 0 ? 'hit' : 'shoot');
        app.spawnBurst([ball.x - nx * BALL_R * 0.7, Math.max(0.5, ball.y), ball.z - nz * BALL_R * 0.7], '#f8fafc', 7);
        if (p.dashTimer > 0) {
          app.hitStop.trigger(0.04);
          app.shake.addTrauma(0.32);
        }
      }

      const speed = Math.hypot(p.vx, p.vz);
      const isMoving = speed > 0.6;
      if (p.dashTimer > 0) p.actor.setAnim('activate');
      else if (speed > 4.6) p.actor.setAnim('run');
      else if (isMoving) p.actor.setAnim('walk');
      else p.actor.setAnim('idle');

      p.actor.group.position.set(p.x, 0, p.z);
      p.actor.setFacing(p.facing);
      p.actor.update(dt, isMoving);
    }

    // Player-vs-Player separation
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i];
        const b = players[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const minP = PLAYER_R * 2;
        if (d < minP && d > 0.001) {
          const nx = dx / d;
          const nz = dz / d;
          const overlap = (minP - d) * 0.5;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;
        }
      }
    }
  } else {
    // Keep players animated during goal/gameover celebration
    for (const p of players) {
      p.actor.setAnim(phase === 'goal' || phase === 'gameover' ? 'wave' : 'idle');
      p.actor.update(dt, false);
    }
  }

  // -------------------------------------------------------------------------
  // Giant Mega-Ball 3D Physics (Gravity, Arc Bounces, Walls, Mushroom Pinball)
  // -------------------------------------------------------------------------
  ball.vy -= GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // Air & turf drag
  const groundDrag = ball.y <= BALL_R + 0.05 ? Math.pow(0.46, dt) : Math.pow(0.88, dt);
  ball.vx *= groundDrag;
  ball.vz *= groundDrag;

  // Ground bounce (y >= BALL_R)
  if (ball.y <= BALL_R) {
    ball.y = BALL_R;
    if (ball.vy < -1.8) {
      const impact = Math.min(1, Math.abs(ball.vy) / 14);
      ball.vy = -ball.vy * 0.76;
      ballSquash.squash(1 + impact * 0.34, Math.max(0.56, 1 - impact * 0.38), 1 + impact * 0.34);
      if (impact > 0.25) app.playSfx('shoot');
    } else {
      ball.vy = 0;
    }
  }

  // Sideline walls (z = ±HALF_D)
  if (ball.z - BALL_R < -HALF_D) {
    ball.z = -HALF_D + BALL_R;
    ball.vz = Math.abs(ball.vz) * 0.86;
    ballSquash.squash(1.22, 1.12, 0.72);
    app.playSfx('hit');
  } else if (ball.z + BALL_R > HALF_D) {
    ball.z = HALF_D - BALL_R;
    ball.vz = -Math.abs(ball.vz) * 0.86;
    ballSquash.squash(1.22, 1.12, 0.72);
    app.playSfx('hit');
  }

  // Endlines & Goal Mouth Detection
  const inGoalMouthZ = Math.abs(ball.z) < GOAL_HALF_Z - 0.12 && ball.y < GOAL_HEIGHT;
  if (ball.x - BALL_R < -HALF_W) {
    if (inGoalMouthZ) {
      if (ball.x < -HALF_W - 0.35 && phase === 'playing') {
        scoreGoal('red');
      }
      // Keep ball inside goal net box
      if (ball.x - BALL_R < -HALF_W - GOAL_DEPTH) {
        ball.x = -HALF_W - GOAL_DEPTH + BALL_R;
        ball.vx = Math.abs(ball.vx) * 0.45;
      }
    } else {
      ball.x = -HALF_W + BALL_R;
      ball.vx = Math.abs(ball.vx) * 0.86;
      ballSquash.squash(0.72, 1.14, 1.24);
      app.playSfx('hit');
    }
  } else if (ball.x + BALL_R > HALF_W) {
    if (inGoalMouthZ) {
      if (ball.x > HALF_W + 0.35 && phase === 'playing') {
        scoreGoal('blue');
      }
      if (ball.x + BALL_R > HALF_W + GOAL_DEPTH) {
        ball.x = HALF_W + GOAL_DEPTH - BALL_R;
        ball.vx = -Math.abs(ball.vx) * 0.45;
      }
    } else {
      ball.x = HALF_W - BALL_R;
      ball.vx = -Math.abs(ball.vx) * 0.86;
      ballSquash.squash(0.72, 1.14, 1.24);
      app.playSfx('hit');
    }
  }

  // Corner Mushroom Pinball Ricochets
  for (const m of mushrooms) {
    const dx = ball.x - m.x;
    const dz = ball.z - m.z;
    const dist = Math.hypot(dx, dz);
    const minD = BALL_R + MUSHROOM_R;
    if (dist < minD && dist > 0.001 && ball.y < 2.8) {
      const nx = dx / dist;
      const nz = dz / dist;
      ball.x = m.x + nx * (minD + 0.04);
      ball.z = m.z + nz * (minD + 0.04);
      const curSpeed = Math.hypot(ball.vx, ball.vz);
      const launchSpeed = Math.max(13.5, Math.min(23, curSpeed * 1.22));
      ball.vx = nx * launchSpeed;
      ball.vz = nz * launchSpeed;
      ball.vy = Math.max(ball.vy, 5.6);

      ballSquash.squash(1.42, 0.58, 1.42);
      if (m.cooldown <= 0) {
        m.cooldown = 0.16;
        m.actor.squash(1.46, 0.54, 1.46);
        app.playSfx('hit');
        app.shake.addTrauma(0.3);
        app.spawnBurst([m.x, 1.0, m.z], '#fb7185', 14);
      }
    }
  }

  // Ball visual transforms + rolling spin + shadow scale
  ballRoot.position.set(ball.x, ball.y, ball.z);
  ballMesh.rotation.z -= (ball.vx * dt) / BALL_R;
  ballMesh.rotation.x += (ball.vz * dt) / BALL_R;
  ballSquash.step(dt);

  const heightScale = Math.max(0.42, 1 - (ball.y - BALL_R) * 0.12);
  ballShadow.position.set(ball.x, 0.03, ball.z);
  ballShadow.scale.setScalar(heightScale);
  ballShadow.material.opacity = 0.34 * heightScale;

  // Dynamic sunlit stadium camera tracking
  const targetCamX = ball.x * 0.22;
  const targetCamZ = 16.2 + ball.z * 0.18;
  app.camera.position.x += (targetCamX - app.camera.position.x) * Math.min(1, rawDt * 4.5);
  app.camera.position.z += (targetCamZ - app.camera.position.z) * Math.min(1, rawDt * 4.5);
  app.camera.lookAt(ball.x * 0.28, 0.5, ball.z * 0.16);
});
`;

  return { html, js };
}
