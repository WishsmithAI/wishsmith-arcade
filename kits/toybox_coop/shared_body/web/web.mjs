// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Flagship #2: shared_body ("Turbo Turtle Mech")
 * MIT License — Original WebGL2 Three.js implementation using toybox_3d_runtime.js.
 *
 * Dual-driver giant articulated Turtle-Mech:
 *   - P1 (Driver, anim_dairy_cow at front helm): WASD steers & drives hull,
 *     ShiftLeft triggers Turbo Stomp Shockwave, Space triggers Boost Dash.
 *   - P2 (Gunner, anim_hero_wizard on rotating turret): Arrows / Mouse aims water cannon,
 *     Enter / Click fires high-pressure bursts with Newtonian recoil on the shared hull!
 *   - Tab toggles smart AI Co-Gunner / Co-Driver (default ON until P2 presses Arrows/Enter).
 */

export function buildPassport(recipe = {}) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id || 'shared_body',
    genre: recipe.genre || 'shared_body',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: [
      'steer_drive',
      'boost_dash',
      'turbo_stomp',
      'aim_turret',
      'fire_cannon',
      'toggle_ai_copilot',
      'reset_arena',
    ],
    rollback_supported: false,
  };
}

export function buildWeb(recipe = {}) {
  const title = recipe.title || 'Turbo Turtle Mech';
  const cfg = {
    id: recipe.id || 'shared_body',
    title,
    genre: recipe.genre || 'shared_body',
    tagline:
      recipe.tagline ||
      'Dual-driver giant turtle-mech: P1 steers & stomps while P2 aims the recoil water cannon!',
    theme: {
      sky: recipe.theme?.sky || '#0284c7',
      ground: recipe.theme?.ground || '#0f766e',
      accent: recipe.theme?.accent || '#fb923c',
    },
  };
  const dataJson = JSON.stringify(cfg);

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade Co-op</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #082f49;
      font-family: system-ui, -apple-system, Segoe UI, sans-serif;
      color: #f8fafc;
      user-select: none;
    }
    #game-canvas {
      display: block;
      width: 1280px;
      height: 720px;
      margin: 0 auto;
      cursor: crosshair;
    }
    #hud-tl {
      position: fixed;
      top: 14px;
      left: 18px;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(56, 189, 248, 0.8);
      border-radius: 14px;
      padding: 9px 16px;
      pointer-events: none;
      box-shadow: 0 6px 20px rgba(2, 6, 23, 0.45);
    }
    #hud-tl .t {
      font-size: 19px;
      font-weight: 800;
      color: #fde047;
      letter-spacing: 0.2px;
    }
    #hud-tl #sub-box {
      font-size: 13px;
      color: #bae6fd;
      margin-top: 2px;
    }
    #score-box {
      position: fixed;
      top: 14px;
      right: 18px;
      background: rgba(15, 23, 42, 0.86);
      border: 2px solid rgba(251, 146, 60, 0.9);
      border-radius: 14px;
      padding: 10px 18px;
      font-size: 17px;
      font-weight: 800;
      color: #fed7aa;
      pointer-events: none;
      box-shadow: 0 6px 20px rgba(2, 6, 23, 0.45);
    }
    #hint-box {
      position: fixed;
      left:180px;right:196px;bottom:14px;
      text-align: center;
      background: rgba(15, 23, 42, 0.86);
      border: 1px solid rgba(56, 189, 248, 0.45);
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
    <div class="t">${title}</div>
    <div id="sub-box">Fires: 0/6 · AI Co-Gunner: ON (Arrows/Enter for P2)</div>
  </div>
  <div id="score-box" data-hud="true">Score: 0 · Combo x1</div>
  <div id="hint-box" data-hud="true">P1 Driver (Cow): WASD Steer · Space Boost · ShiftLeft Stomp | P2 Gunner (Wizard): Arrows/Mouse Aim · Enter/Click Water Cannon | Tab AI · R Reset</div>
  <script type="module" src="./game.js"></script>
</body>
</html>`;

  const js = `import {
  createToyboxApp,
  THREE,
  SpringScalar,
  SpringSquashStretch,
} from './toybox_juice/toybox_3d_runtime.js';

const CFG = ${dataJson};

const subBox = document.getElementById('sub-box');
const scoreBox = document.getElementById('score-box');

const app = createToyboxApp({
  width: 1280,
  height: 720,
  skyColor: CFG.theme.sky || '#0284c7',
  groundColor: CFG.theme.ground || '#0f766e',
  fogColor: '#0369a1',
  cameraPos: [0, 15.5, 21.5],
  cameraLookAt: [0, 0.9, -1.0],
  gameMeta: {
    id: CFG.id,
    genre: CFG.genre,
  },
});

const { scene, camera, input, shake, hitStop } = app;

// Prevent page scroll / tab focus stealing on arcade keys
if (typeof window !== 'undefined') {
  window.addEventListener(
    'keydown',
    (e) => {
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );
}

// ============================================================================
// 1. Cozy Harbor Courtyard Arena (Grounded at y = 0)
// ============================================================================
const ARENA_HALF = 18.0;
const MECH_BOUND = 16.4;

const arenaGroup = new THREE.Group();
scene.add(arenaGroup);

// Shimmering outer harbor sea
const seaGeo = new THREE.PlaneGeometry(140, 140, 16, 16);
seaGeo.rotateX(-Math.PI / 2);
const seaMat = new THREE.MeshStandardMaterial({
  color: '#0369a1',
  roughness: 0.28,
  metalness: 0.15,
  emissive: '#0c4a6e',
  emissiveIntensity: 0.35,
});
const seaMesh = new THREE.Mesh(seaGeo, seaMat);
seaMesh.position.y = -0.42;
seaMesh.receiveShadow = true;
arenaGroup.add(seaMesh);

// Harbor courtyard deck (grounded at y = 0)
const deckGeo = new THREE.BoxGeometry(ARENA_HALF * 2 + 1.2, 0.7, ARENA_HALF * 2 + 1.2);
const deckMat = new THREE.MeshStandardMaterial({
  color: '#115e59',
  roughness: 0.72,
  metalness: 0.08,
});
const deckMesh = new THREE.Mesh(deckGeo, deckMat);
deckMesh.position.y = -0.35;
deckMesh.receiveShadow = true;
arenaGroup.add(deckMesh);

// Inlaid warm stone harbor plaza tiles & center compass emblem
const plazaGeo = new THREE.BoxGeometry(ARENA_HALF * 2 - 2.6, 0.04, ARENA_HALF * 2 - 2.6);
const plazaMat = new THREE.MeshStandardMaterial({
  color: '#0f766e',
  roughness: 0.65,
  metalness: 0.05,
});
const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
plazaMesh.position.y = 0.02;
plazaMesh.receiveShadow = true;
arenaGroup.add(plazaMesh);

const laneMat = new THREE.MeshStandardMaterial({
  color: '#14b8a6',
  roughness: 0.5,
  emissive: '#0d9488',
  emissiveIntensity: 0.18,
});
const centerRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.65, 36), laneMat);
centerRing.rotation.x = -Math.PI / 2;
centerRing.position.y = 0.05;
centerRing.receiveShadow = true;
arenaGroup.add(centerRing);

const crossLaneX = new THREE.Mesh(new THREE.BoxGeometry(28, 0.03, 1.1), laneMat);
crossLaneX.position.y = 0.04;
crossLaneX.receiveShadow = true;
arenaGroup.add(crossLaneX);

const crossLaneZ = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 28), laneMat);
crossLaneZ.position.y = 0.04;
crossLaneZ.receiveShadow = true;
arenaGroup.add(crossLaneZ);

// Harbor stone seawall curbs + wooden mooring bollards + glowing lanterns
const wallMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
const woodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });
const goldMat = new THREE.MeshStandardMaterial({
  color: '#fbbf24',
  roughness: 0.25,
  metalness: 0.55,
  emissive: '#d97706',
  emissiveIntensity: 0.2,
});
const lanternGlowMat = new THREE.MeshBasicMaterial({ color: '#fde047' });

const wallSegments = [
  [0, -ARENA_HALF - 0.35, ARENA_HALF * 2 + 1.4, 0.9, 0.8],
  [0, ARENA_HALF + 0.35, ARENA_HALF * 2 + 1.4, 0.9, 0.8],
  [-ARENA_HALF - 0.35, 0, 0.8, 0.9, ARENA_HALF * 2 + 1.4],
  [ARENA_HALF + 0.35, 0, 0.8, 0.9, ARENA_HALF * 2 + 1.4],
];
for (const [wx, wz, sx, sy, sz] of wallSegments) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMat);
  wall.position.set(wx, sy * 0.5, wz);
  wall.castShadow = true;
  wall.receiveShadow = true;
  arenaGroup.add(wall);
}

const lanternCoords = [
  [-17.6, -17.6],
  [17.6, -17.6],
  [-17.6, 17.6],
  [17.6, 17.6],
  [-17.6, 0],
  [17.6, 0],
];
for (const [lx, lz] of lanternCoords) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 10), woodMat);
  post.position.set(lx, 1.1, lz);
  post.castShadow = true;
  arenaGroup.add(post);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.25, 8), goldMat);
  cap.position.set(lx, 2.3, lz);
  arenaGroup.add(cap);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lanternGlowMat);
  bulb.position.set(lx, 2.05, lz);
  arenaGroup.add(bulb);
}

// Raised Harbor Treasure Shrine Dais at North end (z = -15.5)
const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.36, 20), wallMat);
dais.position.set(0, 0.18, -15.5);
dais.receiveShadow = true;
dais.castShadow = true;
arenaGroup.add(dais);

const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.08, 8, 28), goldMat);
daisTrim.rotation.x = Math.PI / 2;
daisTrim.position.set(0, 0.37, -15.5);
arenaGroup.add(daisTrim);

// Two Glowing Golden Scoring Rings on West & East Harbor Edges
const SCORING_RINGS = [
  { x: -15.2, z: 0, side: 'West', pulse: 0 },
  { x: 15.2, z: 0, side: 'East', pulse: 0 },
];
const ringMeshes = [];
for (const ringDef of SCORING_RINGS) {
  const rg = new THREE.Group();
  rg.position.set(ringDef.x, 0, ringDef.z);
  rg.rotation.y = Math.PI / 2;

  const basePad = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.45, 0.12, 24),
    new THREE.MeshStandardMaterial({
      color: '#0284c7',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.35,
      roughness: 0.3,
    })
  );
  basePad.position.y = 0.06;
  basePad.receiveShadow = true;
  rg.add(basePad);

  const torusMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 0.7,
    roughness: 0.2,
    metalness: 0.6,
  });
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.17, 12, 30), torusMat);
  hoop.position.y = 2.0;
  hoop.castShadow = true;
  rg.add(hoop);

  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.0, 10), wallMat);
  pillarL.position.set(-1.9, 1.0, 0);
  rg.add(pillarL);
  const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.0, 10), wallMat);
  pillarR.position.set(1.9, 1.0, 0);
  rg.add(pillarR);

  arenaGroup.add(rg);
  ringMeshes.push({ group: rg, hoop, torusMat, def: ringDef });
}

// ============================================================================
// 2. Giant Articulated Turtle-Mech Rig + Mounted Batch 7 Pilots
// ============================================================================
const mechRoot = new THREE.Group();
scene.add(mechRoot);

const mechVisual = new THREE.Group();
mechRoot.add(mechVisual);

const mechSquash = new SpringSquashStretch(mechVisual, { stiffness: 240, damping: 16 });
const mechPitchSpring = new SpringScalar({ value: 0, stiffness: 180, damping: 14 });
const mechRollSpring = new SpringScalar({ value: 0, stiffness: 180, damping: 14 });
const barrelRecoilSpring = new SpringScalar({ value: 0, stiffness: 280, damping: 18 });

const mechBody = new THREE.Group();
mechVisual.add(mechBody);

// Materials for the giant armored turtle-mech
const mechArmorMat = new THREE.MeshStandardMaterial({
  color: '#0d9488',
  roughness: 0.32,
  metalness: 0.28,
  emissive: '#0f766e',
  emissiveIntensity: 0.15,
});
const mechDarkMat = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.5,
  metalness: 0.45,
});
const mechGoldMat = new THREE.MeshStandardMaterial({
  color: '#fbbf24',
  roughness: 0.22,
  metalness: 0.65,
  emissive: '#d97706',
  emissiveIntensity: 0.18,
});
const mechGlowCyanMat = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0ea5e9',
  emissiveIntensity: 0.9,
  roughness: 0.15,
});
const mechExhaustMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });

// Lower chassis frame
const chassis = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.45, 16), mechDarkMat);
chassis.position.y = 0.72;
chassis.scale.set(1.06, 1, 1.24);
chassis.castShadow = true;
chassis.receiveShadow = true;
mechBody.add(chassis);

// Armored teal dome shell
const shellGeo = new THREE.SphereGeometry(1.58, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
const shellMesh = new THREE.Mesh(shellGeo, mechArmorMat);
shellMesh.position.y = 0.86;
shellMesh.scale.set(1.06, 0.78, 1.26);
shellMesh.castShadow = true;
shellMesh.receiveShadow = true;
mechBody.add(shellMesh);

// Gold armored rim around shell
const shellRim = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.13, 10, 28), mechGoldMat);
shellRim.rotation.x = Math.PI / 2;
shellRim.scale.set(1.06, 1.26, 1);
shellRim.position.y = 0.9;
shellRim.castShadow = true;
mechBody.add(shellRim);

// Decorative shell crest ridges
for (let i = -1; i <= 1; i++) {
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 1.35), mechGoldMat);
  ridge.position.set(i * 0.62, 1.72 - Math.abs(i) * 0.16, -0.05);
  ridge.castShadow = true;
  mechBody.add(ridge);
}

// Rear dual turbo exhaust vents + boost flame cones
const boostFlames = [];
for (const side of [-0.62, 0.62]) {
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.6, 12), mechDarkMat);
  pipe.rotation.x = Math.PI * 0.42;
  pipe.position.set(side, 0.95, -1.78);
  pipe.castShadow = true;
  mechBody.add(pipe);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 10), mechExhaustMat);
  flame.rotation.x = -Math.PI * 0.58;
  flame.position.set(side, 0.85, -2.35);
  flame.scale.set(0.5, 0.3, 0.5);
  mechBody.add(flame);
  boostFlames.push(flame);
}

// Front armored turtle head / helm deck (+Z is forward)
const helmDeck = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 1.05), mechArmorMat);
helmDeck.position.set(0, 0.82, 1.62);
helmDeck.castShadow = true;
helmDeck.receiveShadow = true;
mechBody.add(helmDeck);

const helmBumper = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 0.24), mechGoldMat);
helmBumper.position.set(0, 0.68, 2.12);
helmBumper.castShadow = true;
mechBody.add(helmBumper);

for (const hx of [-0.45, 0.45]) {
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), lanternGlowMat);
  headlight.position.set(hx, 0.86, 2.15);
  mechBody.add(headlight);
}

// Steering handlebars at front helm
const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 8), mechDarkMat);
stem.position.set(0, 1.15, 1.92);
mechBody.add(stem);
const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), mechGoldMat);
handlebar.rotation.z = Math.PI / 2;
handlebar.position.set(0, 1.36, 1.92);
mechBody.add(handlebar);

// Mount for P1 Driver (anim_dairy_cow) at the front helm
const helmPilotMount = new THREE.Group();
helmPilotMount.position.set(0, 1.02, 1.48);
mechBody.add(helmPilotMount);

// 4 Articulated Walking Legs (FL, FR, RL, RR)
const LEG_SPECS = [
  { name: 'FL', x: -1.35, z: 1.05, phaseOffset: 0 },
  { name: 'FR', x: 1.35, z: 1.05, phaseOffset: Math.PI },
  { name: 'RL', x: -1.35, z: -1.05, phaseOffset: Math.PI },
  { name: 'RR', x: 1.35, z: -1.05, phaseOffset: 0 },
];
const mechLegs = [];
for (const spec of LEG_SPECS) {
  const hipPivot = new THREE.Group();
  hipPivot.position.set(spec.x, 0.68, spec.z);
  mechBody.add(hipPivot);

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mechGoldMat);
  hipPivot.add(shoulder);

  const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.56, 12), mechArmorMat);
  thigh.position.set(Math.sign(spec.x) * 0.16, -0.26, 0);
  thigh.rotation.z = Math.sign(spec.x) * -0.22;
  thigh.castShadow = true;
  hipPivot.add(thigh);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.24, 14), mechDarkMat);
  foot.position.set(Math.sign(spec.x) * 0.24, -0.56, 0.05);
  foot.castShadow = true;
  foot.receiveShadow = true;
  hipPivot.add(foot);

  const toeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.22), mechGoldMat);
  toeTrim.position.set(Math.sign(spec.x) * 0.24, -0.58, 0.34);
  hipPivot.add(toeTrim);

  mechLegs.push({ hipPivot, spec });
}

// Rotating Top Water Cannon Turret (World-space independent yaw!)
const turretPivot = new THREE.Group();
turretPivot.position.set(0, 1.88, -0.05);
mechBody.add(turretPivot);

const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.92, 0.22, 18), mechGoldMat);
turretRing.castShadow = true;
turretPivot.add(turretRing);

const turretDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.18, 16), mechDarkMat);
turretDeck.position.y = 0.18;
turretDeck.castShadow = true;
turretPivot.add(turretDeck);

// Mount for P2 Gunner (anim_hero_wizard) standing on top turret
const turretGunnerMount = new THREE.Group();
turretGunnerMount.position.set(-0.26, 0.27, -0.18);
turretPivot.add(turretGunnerMount);

// Recoiling Water Cannon Barrel Assembly
const barrelPitchGroup = new THREE.Group();
barrelPitchGroup.position.set(0.42, 0.46, 0.05);
turretPivot.add(barrelPitchGroup);

const barrelRecoilGroup = new THREE.Group();
barrelPitchGroup.add(barrelRecoilGroup);

const cannonBreech = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.75), mechDarkMat);
cannonBreech.castShadow = true;
barrelRecoilGroup.add(cannonBreech);

const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.65, 12), mechGlowCyanMat);
waterTank.rotation.x = Math.PI / 2;
waterTank.position.set(0, 0.26, -0.08);
barrelRecoilGroup.add(waterTank);

const barrelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 1.25, 14), mechArmorMat);
barrelTube.rotation.x = Math.PI / 2;
barrelTube.position.set(0, 0.02, 0.82);
barrelTube.castShadow = true;
barrelRecoilGroup.add(barrelTube);

const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 16), mechGoldMat);
muzzleRing.position.set(0, 0.02, 1.44);
barrelRecoilGroup.add(muzzleRing);

const muzzleCore = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mechGlowCyanMat);
muzzleCore.position.set(0, 0.02, 1.45);
barrelRecoilGroup.add(muzzleCore);

// Ground turret aim indicator ring
const aimReticle = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.58, 24),
  new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
);
aimReticle.rotation.x = -Math.PI / 2;
aimReticle.position.y = 0.06;
scene.add(aimReticle);

// Load Batch 7 Pilots and mount them directly onto the shared Turtle-Mech!
const cowActor = app.loadGlbActor('anim_dairy_cow', {
  position: [0, 0, 0],
  scale: 0.92,
  fallbackColor: '#fef3c7',
  fallbackShape: 'capsule',
});
helmPilotMount.add(cowActor.group);
cowActor.group.position.set(0, 0, 0);

const wizardActor = app.loadGlbActor('anim_hero_wizard', {
  position: [0, 0, 0],
  scale: 0.9,
  fallbackColor: '#6366f1',
  fallbackShape: 'capsule',
});
turretGunnerMount.add(wizardActor.group);
wizardActor.group.position.set(0, 0, 0);

// ============================================================================
// 3. Interactive Pantry Props & Arena Objectives
// ============================================================================
// A. 2 Race Boost Pads
const BOOST_PADS = [
  { x: 0, z: 5.5, cooldown: 0 },
  { x: 0, z: -6.5, cooldown: 0 },
];
for (const pad of BOOST_PADS) {
  pad.actor = app.loadGlbActor('race_boost_pad', {
    position: [pad.x, 0.02, pad.z],
    scale: 1.35,
    fallbackColor: '#fb923c',
    fallbackShape: 'box',
    upright: true,
  });
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.45, 24),
    new THREE.MeshBasicMaterial({ color: '#fb923c', side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(pad.x, 0.06, pad.z);
  arenaGroup.add(glowRing);
  pad.glowRing = glowRing;
}

// B. 4 Spring Bumpers
const BUMPERS = [
  { x: -13.2, z: 9.8, cooldown: 0 },
  { x: 13.2, z: 9.8, cooldown: 0 },
  { x: -13.2, z: -10.2, cooldown: 0 },
  { x: 13.2, z: -10.2, cooldown: 0 },
];
for (const b of BUMPERS) {
  b.actor = app.loadGlbActor('plat_spring_bumper', {
    position: [b.x, 0, b.z],
    scale: 1.25,
    fallbackColor: '#f43f5e',
    fallbackShape: 'sphere',
    upright: true,
  });
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 20),
    new THREE.MeshBasicMaterial({ color: '#fb7185', side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.set(b.x, 0.05, b.z);
  arenaGroup.add(baseRing);
}

// C. 6 Flickering Ember Fire Pits
const FIRE_COORDS = [
  [-8.5, 4.0],
  [8.5, 4.0],
  [-9.5, -5.0],
  [9.5, -5.0],
  [-5.8, -12.0],
  [5.8, -12.0],
];

const firePits = FIRE_COORDS.map(([fx, fz], idx) => {
  const g = new THREE.Group();
  g.position.set(fx, 0, fz);
  arenaGroup.add(g);

  const stoneRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.22, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 })
  );
  stoneRing.rotation.x = Math.PI / 2;
  stoneRing.position.y = 0.14;
  stoneRing.castShadow = true;
  stoneRing.receiveShadow = true;
  g.add(stoneRing);

  const emberMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    emissive: '#f97316',
    emissiveIntensity: 1.2,
    roughness: 0.4,
  });
  const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 16), emberMat);
  emberBed.position.y = 0.07;
  g.add(emberBed);

  const flames = [];
  const flameColors = ['#ef4444', '#f97316', '#fde047'];
  const flameOffsets = [
    [0, 0, 1.0],
    [-0.36, 0.22, 0.72],
    [0.34, -0.2, 0.76],
  ];
  for (let i = 0; i < 3; i++) {
    const fMat = new THREE.MeshBasicMaterial({
      color: flameColors[i],
      transparent: true,
      opacity: 0.92,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42 * flameOffsets[i][2], 1.55 * flameOffsets[i][2], 8), fMat);
    cone.position.set(flameOffsets[i][0], 0.75 * flameOffsets[i][2], flameOffsets[i][1]);
    g.add(cone);
    flames.push({ mesh: cone, mat: fMat, baseScale: flameOffsets[i][2], phase: idx * 1.3 + i * 2.1 });
  }

  // Cozy bloom flower sprout revealed once extinguished
  const bloomGroup = new THREE.Group();
  bloomGroup.visible = false;
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4, roughness: 0.2 })
  );
  pool.position.y = 0.08;
  bloomGroup.add(pool);
  const lotus = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 0.5 })
  );
  lotus.position.y = 0.36;
  bloomGroup.add(lotus);
  g.add(bloomGroup);

  return {
    id: idx + 1,
    x: fx,
    z: fz,
    hp: 2,
    maxHp: 2,
    extinguished: false,
    group: g,
    emberMat,
    flames,
    bloomGroup,
  };
});

// D. 4 Floating/Bouncy Golden Target Barrels (party_gift_box)
const TARGET_SPAWNS = [
  [-5.2, 0.5],
  [5.2, 0.5],
  [-4.2, -3.8],
  [4.2, -3.8],
];
const giftTargets = TARGET_SPAWNS.map(([tx, tz], idx) => {
  const actor = app.loadGlbActor('party_gift_box', {
    position: [tx, 0.15, tz],
    scale: 1.15,
    fallbackColor: '#facc15',
    fallbackShape: 'box',
  });
  const shadowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.85, 18),
    new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  shadowRing.rotation.x = -Math.PI / 2;
  shadowRing.position.set(tx, 0.05, tz);
  arenaGroup.add(shadowRing);

  return {
    id: idx + 1,
    spawnX: tx,
    spawnZ: tz,
    x: tx,
    y: 0.15,
    z: tz,
    vx: 0,
    vy: 0,
    vz: 0,
    scored: false,
    respawnTimer: 0,
    actor,
    shadowRing,
  };
});

// E. Harbor Treasure Chest (anim_party_treasure_chest)
const chestActor = app.loadGlbActor('anim_party_treasure_chest', {
  position: [0, 0.36, -15.5],
  scale: 1.45,
  fallbackColor: '#f59e0b',
  fallbackShape: 'box',
  upright: true,
});
const chestLockMat = new THREE.MeshBasicMaterial({
  color: '#fb923c',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.72,
});
const chestLockRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.11, 8, 32), chestLockMat);
chestLockRing.rotation.x = Math.PI / 2;
chestLockRing.position.set(0, 0.55, -15.5);
arenaGroup.add(chestLockRing);

// ============================================================================
// 4. Water Cannon Projectiles & Shockwave Rings
// ============================================================================
const waterBolts = [];
const shockwaves = [];
const boltGeo = new THREE.SphereGeometry(0.28, 12, 10);
const boltCoreMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
const boltShellMat = new THREE.MeshBasicMaterial({
  color: '#38bdf8',
  transparent: true,
  opacity: 0.82,
});

function spawnWaterBurst(wx, wy, wz, dirX, dirZ, speed = 22.0) {
  for (let i = 0; i < 2; i++) {
    const spread = (i - 0.5) * 0.06;
    const cos = Math.cos(spread);
    const sin = Math.sin(spread);
    const vx = (dirX * cos - dirZ * sin) * speed;
    const vz = (dirX * sin + dirZ * cos) * speed;

    const holder = new THREE.Group();
    const core = new THREE.Mesh(boltGeo, boltCoreMat);
    core.scale.setScalar(0.62);
    const outer = new THREE.Mesh(boltGeo, boltShellMat);
    outer.scale.setScalar(1.15);
    holder.add(core);
    holder.add(outer);
    holder.position.set(wx, wy, wz);
    scene.add(holder);

    waterBolts.push({
      mesh: holder,
      x: wx,
      y: wy,
      z: wz,
      vx,
      vy: 2.2 + i * 0.6,
      vz,
      life: 1.4,
    });
  }
}

function spawnShockwaveRing(x, z) {
  const mat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 32), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.14, z);
  scene.add(ring);
  shockwaves.push({ mesh: ring, mat, age: 0, maxAge: 0.48 });
}

// ============================================================================
// 5. Game State & Shared-Body Physics
// ============================================================================
const mech = {
  x: 0,
  y: 0,
  z: 11.5,
  vx: 0,
  vy: 0,
  vz: 0,
  heading: Math.PI, // Facing -Z toward courtyard center & chest
  turretYaw: Math.PI,
  barrelPitch: 0.06,
  walkPhase: 0,
  boostTimer: 0,
  boostCooldown: 0,
  stompCooldown: 0,
  fireCooldown: 0,
};

let score = 0;
let combo = 1;
let comboTimer = 0;
let firesExtinguished = 0;
let targetsScored = 0;
let chestUnlocked = false;
let won = false;
let elapsedTime = 0;
let aiCoPilot = true;
let aiRole = 'gunner';
let lastP1InputTime = 0;
let lastP2InputTime = 0;
let lastPointerNdcX = 0;
let lastPointerNdcY = 0;
let mouseAimActive = false;

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4);
const rayHitPoint = new THREE.Vector3();

function addScore(points) {
  const gained = Math.round(points * combo);
  score += gained;
  combo = Math.min(8, combo + 1);
  comboTimer = 4.5;
  return gained;
}

function updateHud() {
  const aiLabel = aiCoPilot
    ? 'AI Co-' + (aiRole === 'driver' ? 'Driver' : 'Gunner') + ': ON (Tab)'
    : 'P2 Manual Gunner (Tab for AI)';
  const statusPrefix = chestUnlocked
    ? 'TREASURE UNLOCKED! All 6 Fires Out'
    : 'Fires Out: ' + firesExtinguished + '/6 · Rings: ' + targetsScored;
  if (subBox) subBox.textContent = statusPrefix + ' · ' + aiLabel;
  if (scoreBox) scoreBox.textContent = 'Score: ' + score + ' · Combo x' + combo;
}

function resetArena() {
  mech.x = 0;
  mech.y = 0;
  mech.z = 11.5;
  mech.vx = 0;
  mech.vy = 0;
  mech.vz = 0;
  mech.heading = Math.PI;
  mech.turretYaw = Math.PI;
  mech.barrelPitch = 0.06;
  mech.walkPhase = 0;
  mech.boostTimer = 0;
  mech.boostCooldown = 0;
  mech.stompCooldown = 0;
  mech.fireCooldown = 0;

  score = 0;
  combo = 1;
  comboTimer = 0;
  firesExtinguished = 0;
  targetsScored = 0;
  chestUnlocked = false;
  won = false;
  aiCoPilot = true;
  aiRole = 'gunner';
  mouseAimActive = false;

  for (const fp of firePits) {
    fp.hp = fp.maxHp;
    fp.extinguished = false;
    fp.bloomGroup.visible = false;
    fp.emberMat.emissiveIntensity = 1.2;
    for (const fl of fp.flames) fl.mesh.visible = true;
  }

  for (const t of giftTargets) {
    t.x = t.spawnX;
    t.y = 0.15;
    t.z = t.spawnZ;
    t.vx = 0;
    t.vy = 0;
    t.vz = 0;
    t.scored = false;
    t.respawnTimer = 0;
    t.actor.group.visible = true;
    t.actor.group.position.set(t.x, t.y, t.z);
    t.shadowRing.visible = true;
  }

  for (const b of waterBolts) scene.remove(b.mesh);
  waterBolts.length = 0;
  for (const sw of shockwaves) {
    scene.remove(sw.mesh);
    sw.mat.dispose();
  }
  shockwaves.length = 0;

  chestLockRing.visible = true;
  chestActor.setAnim('idle');
  cowActor.setAnim('idle');
  wizardActor.setAnim('idle');

  app.spawnBurst([mech.x, 1.2, mech.z], '#38bdf8', 16);
  app.playSfx('boost');
  app.triggerVoice('race_go', { cooldownMs: 2500 });
  updateHud();
}

function extinguishFire(fp) {
  if (fp.extinguished) return;
  fp.hp = 0;
  fp.extinguished = true;
  firesExtinguished += 1;
  for (const fl of fp.flames) fl.mesh.visible = false;
  fp.emberMat.emissiveIntensity = 0.08;
  fp.bloomGroup.visible = true;

  addScore(150);
  app.spawnBurst([fp.x, 0.8, fp.z], '#38bdf8', 20);
  app.spawnBurst([fp.x, 1.1, fp.z], '#e2e8f0', 12);
  app.playSfx('coin');

  if (firesExtinguished >= firePits.length && !chestUnlocked) {
    chestUnlocked = true;
    won = true;
    chestLockRing.visible = false;
    chestActor.setAnim('activate');
    chestActor.squash(1.28, 0.74, 1.28);
    addScore(1000);
    app.spawnBurst([0, 1.6, -15.5], '#fde047', 32);
    app.spawnBurst([0, 2.2, -15.5], '#fb923c', 22);
    shake.addTrauma(0.45);
    app.playSfx('win');
    app.triggerVoice('guide_party_win', { cooldownMs: 3000 });
  }
}

function triggerBoostDash(fromPad = false) {
  const dirX = Math.sin(mech.heading);
  const dirZ = Math.cos(mech.heading);
  const impulse = fromPad ? 16.5 : 13.5;
  mech.vx += dirX * impulse;
  mech.vz += dirZ * impulse;
  mech.boostTimer = fromPad ? 1.15 : 0.75;
  if (!fromPad) mech.boostCooldown = 1.05;

  mechSquash.squash(0.84, 1.14, 1.26);
  mechPitchSpring.impulse(-2.2);
  cowActor.setAnim('wave');
  app.spawnBurst([mech.x - dirX * 1.6, 0.9, mech.z - dirZ * 1.6], '#fb923c', 14);
  app.playSfx('boost');
  if (fromPad) {
    app.triggerVoice('race_boost', { cooldownMs: 2500 });
  }
}

function triggerTurboStomp() {
  if (mech.stompCooldown > 0) return false;
  mech.stompCooldown = 1.05;
  mech.vy = 6.2;
  mechSquash.squash(1.42, 0.58, 1.42);
  hitStop.trigger(0.045);
  shake.addTrauma(0.48);
  spawnShockwaveRing(mech.x, mech.z);
  app.spawnBurst([mech.x, 0.4, mech.z], '#38bdf8', 24);
  app.spawnBurst([mech.x, 0.5, mech.z], '#fde047', 14);
  app.playSfx('hit');
  cowActor.squash(1.25, 0.72, 1.25);

  // Extinguish nearby fires
  for (const fp of firePits) {
    if (fp.extinguished) continue;
    const dist = Math.hypot(fp.x - mech.x, fp.z - mech.z);
    if (dist <= 5.2) {
      extinguishFire(fp);
    }
  }

  // Launch nearby golden gift-box targets
  for (const t of giftTargets) {
    if (t.scored) continue;
    const dx = t.x - mech.x;
    const dz = t.z - mech.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 5.5 && dist > 0.01) {
      const nx = dx / dist;
      const nz = dz / dist;
      t.vx += nx * 13.5;
      t.vz += nz * 13.5;
      t.vy = 5.4;
      t.actor.squash(1.32, 0.7, 1.32);
    }
  }
  return true;
}

function fireWaterCannon() {
  if (mech.fireCooldown > 0) return false;
  mech.fireCooldown = 0.24;

  const dirX = Math.sin(mech.turretYaw);
  const dirZ = Math.cos(mech.turretYaw);
  const muzzleX = mech.x + dirX * 1.85;
  const muzzleY = mech.y + 2.35;
  const muzzleZ = mech.z + dirZ * 1.85;

  spawnWaterBurst(muzzleX, muzzleY, muzzleZ, dirX, dirZ, 23.0);
  app.spawnBurst([muzzleX, muzzleY, muzzleZ], '#38bdf8', 8);

  // Real Newtonian recoil impulse backward onto the shared Turtle-Mech hull!
  const RECOIL_IMPULSE = 3.4;
  mech.vx -= dirX * RECOIL_IMPULSE;
  mech.vz -= dirZ * RECOIL_IMPULSE;

  barrelRecoilSpring.impulse(-5.2);
  mechSquash.squash(1.12, 0.88, 1.12);
  const relYaw = mech.turretYaw - mech.heading;
  mechPitchSpring.impulse(Math.cos(relYaw) * 1.8);
  mechRollSpring.impulse(-Math.sin(relYaw) * 1.6);

  shake.addTrauma(0.22);
  wizardActor.setAnim('activate');
  wizardActor.squash(1.22, 0.8, 1.22);
  app.playSfx('shoot');
  return true;
}

// Sync initial positions & register Passport immediately on script load
mechRoot.position.set(mech.x, mech.y, mech.z);
mechRoot.rotation.y = mech.heading;
turretPivot.rotation.y = mech.turretYaw - mech.heading;
updateHud();

app.registerPassport({
  getState: () => ({
    score,
    combo,
    firesExtinguished,
    firesRemaining: firePits.length - firesExtinguished,
    targetsScored,
    chestUnlocked,
    won,
    aiCoPilot,
    aiRole,
    elapsed: Number(elapsedTime.toFixed(2)),
    mech: {
      x: Number(mech.x.toFixed(2)),
      y: Number(mech.y.toFixed(2)),
      z: Number(mech.z.toFixed(2)),
      vx: Number(mech.vx.toFixed(2)),
      vz: Number(mech.vz.toFixed(2)),
      heading: Number(mech.heading.toFixed(3)),
      turretYaw: Number(mech.turretYaw.toFixed(3)),
      speed: Number(Math.hypot(mech.vx, mech.vz).toFixed(2)),
      boostTimer: Number(mech.boostTimer.toFixed(2)),
      stompCooldown: Number(mech.stompCooldown.toFixed(2)),
    },
    p1: { role: 'driver', pilot: 'anim_dairy_cow' },
    p2: { role: 'gunner', pilot: 'anim_hero_wizard', aiActive: aiCoPilot && aiRole === 'gunner' },
    fires: firePits.map((fp) => ({ id: fp.id, x: fp.x, z: fp.z, extinguished: fp.extinguished })),
    targets: giftTargets.map((t) => ({
      id: t.id,
      x: Number(t.x.toFixed(2)),
      z: Number(t.z.toFixed(2)),
      scored: t.scored,
    })),
  }),
  sendAction: (action, payload = {}) => {
    const act = String(action || '').toLowerCase();
    if (act === 'boost' || act === 'boost_dash') {
      triggerBoostDash(false);
    } else if (act === 'stomp' || act === 'turbo_stomp') {
      triggerTurboStomp();
    } else if (act === 'fire' || act === 'fire_cannon') {
      fireWaterCannon();
    } else if (act === 'toggle_ai' || act === 'toggle_ai_copilot') {
      aiCoPilot = !aiCoPilot;
      updateHud();
    } else if (act === 'reset' || act === 'reset_arena') {
      resetArena();
    } else if (act === 'aim_turret' && Number.isFinite(payload.yaw)) {
      mech.turretYaw = payload.yaw;
    } else if (act === 'steer_drive') {
      const fwd = Number(payload.throttle || 0);
      const turn = Number(payload.steer || 0);
      mech.heading -= turn * 0.35;
      mech.vx += Math.sin(mech.heading) * fwd * 4.0;
      mech.vz += Math.cos(mech.heading) * fwd * 4.0;
    }
  },
});

// ============================================================================
// 6. Main 60Hz Toybox Loop
// ============================================================================
app.triggerVoice('race_go', { cooldownMs: 2500 });

app.startLoop((dt, rawDt, elapsed) => {
  elapsedTime = elapsed;

  if (input.justPressed('KeyR')) {
    resetArena();
    return;
  }

  if (input.justPressed('Tab')) {
    aiCoPilot = !aiCoPilot;
    if (aiCoPilot) {
      // Assist whichever seat has been idle more recently
      aiRole = lastP2InputTime > lastP1InputTime ? 'driver' : 'gunner';
    }
    app.playSfx('click');
  }

  // Cooldowns & combo decay
  if (mech.boostTimer > 0) mech.boostTimer = Math.max(0, mech.boostTimer - dt);
  if (mech.boostCooldown > 0) mech.boostCooldown = Math.max(0, mech.boostCooldown - dt);
  if (mech.stompCooldown > 0) mech.stompCooldown = Math.max(0, mech.stompCooldown - dt);
  if (mech.fireCooldown > 0) mech.fireCooldown = Math.max(0, mech.fireCooldown - dt);
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // ---- P1 Driver Input (WASD + Space Boost + ShiftLeft Stomp) ----
  const p1Axis = input.axisP1();
  const p1Driving = Math.abs(p1Axis.x) > 0.05 || Math.abs(p1Axis.y) > 0.05;
  if (p1Driving || input.isDown('Space') || input.isDown('ShiftLeft')) {
    lastP1InputTime = elapsed;
    if (aiCoPilot && aiRole === 'driver') aiRole = 'gunner';
  }

  let steerCmd = p1Axis.x; // +1 right, -1 left
  let throttleCmd = -p1Axis.y; // +1 forward (W), -1 reverse (S)

  if (input.justPressed('ShiftLeft')) {
    triggerTurboStomp();
  }
  if (input.justPressed('Space') && mech.boostCooldown <= 0) {
    triggerBoostDash(false);
  }

  // ---- P2 Gunner Input (Arrows / Mouse Aim + Enter / Click Fire) ----
  const p2Axis = input.axisP2();
  const p2ArrowActive = Math.abs(p2Axis.x) > 0.05 || Math.abs(p2Axis.y) > 0.05;
  const p2ButtonHeld = input.isDown('Enter') || input.isDown('ShiftRight') || input.pointer.down;

  const pointerMoved =
    Math.abs(input.pointer.ndcX - lastPointerNdcX) > 0.004 ||
    Math.abs(input.pointer.ndcY - lastPointerNdcY) > 0.004;
  if (pointerMoved) {
    lastPointerNdcX = input.pointer.ndcX;
    lastPointerNdcY = input.pointer.ndcY;
    mouseAimActive = true;
  }

  if (p2ArrowActive || p2ButtonHeld || input.pointer.justDown || input.p2Action()) {
    lastP2InputTime = elapsed;
    if (aiCoPilot && aiRole === 'gunner') {
      aiCoPilot = false;
      app.triggerVoice('guide_coop_join', { cooldownMs: 3000 });
    }
  }

  let wantFire = p2ButtonHeld || input.p2Action() || input.pointer.justDown;

  if (p2ArrowActive) {
    mouseAimActive = false;
    mech.turretYaw -= p2Axis.x * 2.9 * dt;
    mech.barrelPitch = THREE.MathUtils.clamp(mech.barrelPitch - p2Axis.y * 0.8 * dt, -0.18, 0.35);
  } else if (mouseAimActive) {
    raycaster.setFromCamera({ x: input.pointer.ndcX, y: input.pointer.ndcY }, camera);
    if (raycaster.ray.intersectPlane(groundPlane, rayHitPoint)) {
      const dx = rayHitPoint.x - mech.x;
      const dz = rayHitPoint.z - mech.z;
      if (dx * dx + dz * dz > 0.25) {
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - mech.turretYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        mech.turretYaw += diff * Math.min(1, dt * 12);
      }
    }
  }

  // ---- Smart AI Co-Gunner / Co-Driver ----
  if (aiCoPilot) {
    // Pick nearest active fire pit, or nearest active gift-box target
    let bestTarget = null;
    let bestDist = Infinity;
    for (const fp of firePits) {
      if (fp.extinguished) continue;
      const d = Math.hypot(fp.x - mech.x, fp.z - mech.z);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = fp;
      }
    }
    if (!bestTarget) {
      for (const t of giftTargets) {
        if (t.scored) continue;
        const d = Math.hypot(t.x - mech.x, t.z - mech.z);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = t;
        }
      }
    }

    if (aiRole === 'gunner' && bestTarget) {
      const desiredYaw = Math.atan2(bestTarget.x - mech.x, bestTarget.z - mech.z);
      let diff = desiredYaw - mech.turretYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      mech.turretYaw += Math.sign(diff) * Math.min(Math.abs(diff), 3.4 * dt);
      if (Math.abs(diff) < 0.2 && bestDist < 18.0 && mech.fireCooldown <= 0) {
        wantFire = true;
      }
    } else if (aiRole === 'driver' && bestTarget && !p1Driving) {
      const desiredYaw = Math.atan2(bestTarget.x - mech.x, bestTarget.z - mech.z);
      let diff = desiredYaw - mech.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steerCmd = THREE.MathUtils.clamp(-diff * 1.8, -1, 1);
      throttleCmd = bestDist > 4.2 ? 0.85 : 0.2;
      if (bestDist < 3.6 && mech.stompCooldown <= 0) {
        triggerTurboStomp();
      }
    }
  }

  if (wantFire) {
    fireWaterCannon();
  }

  // ---- Shared Mech Movement & Articulated Leg Gait ----
  const turnSpeed = 2.45;
  mech.heading -= steerCmd * turnSpeed * dt;

  const fwdX = Math.sin(mech.heading);
  const fwdZ = Math.cos(mech.heading);
  const maxAccel = mech.boostTimer > 0 ? 36.0 : 24.0;
  mech.vx += fwdX * throttleCmd * maxAccel * dt;
  mech.vz += fwdZ * throttleCmd * maxAccel * dt;

  // Ground drag (lets Newtonian recoil slide clearly before damping!)
  const damping = Math.exp(-3.4 * dt);
  mech.vx *= damping;
  mech.vz *= damping;

  mech.x += mech.vx * dt;
  mech.z += mech.vz * dt;

  // Vertical hop for Turbo Stomp
  if (mech.y > 0 || mech.vy > 0) {
    mech.vy -= 22.0 * dt;
    mech.y += mech.vy * dt;
    if (mech.y <= 0) {
      mech.y = 0;
      mech.vy = 0;
      mechSquash.squash(1.26, 0.78, 1.26);
    }
  }

  // Arena seawall collisions
  if (mech.x < -MECH_BOUND) {
    mech.x = -MECH_BOUND;
    mech.vx = Math.abs(mech.vx) * 0.45;
  } else if (mech.x > MECH_BOUND) {
    mech.x = MECH_BOUND;
    mech.vx = -Math.abs(mech.vx) * 0.45;
  }
  if (mech.z < -MECH_BOUND) {
    mech.z = -MECH_BOUND;
    mech.vz = Math.abs(mech.vz) * 0.45;
  } else if (mech.z > MECH_BOUND) {
    mech.z = MECH_BOUND;
    mech.vz = -Math.abs(mech.vz) * 0.45;
  }

  const horizSpeed = Math.hypot(mech.vx, mech.vz);
  const stepEnergy = horizSpeed + Math.abs(steerCmd) * 2.5;
  const isMoving = stepEnergy > 0.35;

  if (isMoving) {
    mech.walkPhase += dt * (4.8 + horizSpeed * 1.15);
  }

  // Animate 4 articulated turtle legs with diagonal trot gait
  for (const leg of mechLegs) {
    const phase = mech.walkPhase + leg.spec.phaseOffset;
    if (mech.y > 0.08) {
      // Spread legs out during Turbo Stomp air-time
      leg.hipPivot.rotation.x = -0.35;
      leg.hipPivot.position.y = 0.78;
    } else if (isMoving) {
      const swing = Math.cos(phase) * 0.42;
      const lift = Math.max(0, Math.sin(phase)) * 0.24;
      leg.hipPivot.rotation.x = swing;
      leg.hipPivot.position.y = 0.68 + lift;
    } else {
      leg.hipPivot.rotation.x *= Math.exp(-10 * dt);
      leg.hipPivot.position.y += (0.68 - leg.hipPivot.position.y) * Math.min(1, dt * 10);
    }
  }

  // Boost exhaust flames
  const flamePower = mech.boostTimer > 0 ? 1.45 + Math.sin(elapsed * 40) * 0.25 : isMoving ? 0.55 : 0.22;
  for (const flame of boostFlames) {
    flame.scale.set(0.6 + flamePower * 0.4, flamePower, 0.6 + flamePower * 0.4);
  }

  // Update mech rig transforms & spring feel
  mechRoot.position.set(mech.x, mech.y, mech.z);
  mechRoot.rotation.y = mech.heading;
  turretPivot.rotation.y = mech.turretYaw - mech.heading;

  const pitchVal = mechPitchSpring.step(dt);
  const rollVal = mechRollSpring.step(dt);
  const recoilVal = barrelRecoilSpring.step(dt);
  mechBody.rotation.x = pitchVal;
  mechBody.rotation.z = rollVal;
  barrelPitchGroup.rotation.x = -mech.barrelPitch;
  barrelRecoilGroup.position.z = recoilVal;
  mechSquash.step(dt);

  // Update aim reticle on ground ahead of turret
  const aimX = THREE.MathUtils.clamp(mech.x + Math.sin(mech.turretYaw) * 6.5, -MECH_BOUND, MECH_BOUND);
  const aimZ = THREE.MathUtils.clamp(mech.z + Math.cos(mech.turretYaw) * 6.5, -MECH_BOUND, MECH_BOUND);
  aimReticle.position.set(aimX, 0.07, aimZ);
  aimReticle.rotation.z = elapsed * 2.0;

  // Update mounted Batch 7 pilots
  cowActor.setAnim(mech.boostTimer > 0 ? 'wave' : horizSpeed > 4.5 ? 'run' : isMoving ? 'walk' : 'idle');
  cowActor.update(dt, isMoving);
  wizardActor.setAnim(mech.fireCooldown > 0.08 ? 'activate' : 'idle');
  wizardActor.update(dt, mech.fireCooldown > 0);

  // ---- Boost Pads & Spring Bumpers ----
  for (const pad of BOOST_PADS) {
    if (pad.cooldown > 0) pad.cooldown -= dt;
    pad.glowRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.08);
    pad.actor.update(dt, false);
    const d = Math.hypot(mech.x - pad.x, mech.z - pad.z);
    if (d < 2.2 && pad.cooldown <= 0) {
      pad.cooldown = 1.4;
      pad.actor.squash(1.25, 0.75, 1.25);
      triggerBoostDash(true);
      addScore(50);
    }
  }

  for (const b of BUMPERS) {
    if (b.cooldown > 0) b.cooldown -= dt;
    b.actor.update(dt, false);
    const dx = mech.x - b.x;
    const dz = mech.z - b.z;
    const d = Math.hypot(dx, dz);
    if (d < 2.35 && d > 0.01 && b.cooldown <= 0) {
      b.cooldown = 0.45;
      const nx = dx / d;
      const nz = dz / d;
      mech.vx = nx * 13.5;
      mech.vz = nz * 13.5;
      mech.x = b.x + nx * 2.4;
      mech.z = b.z + nz * 2.4;
      b.actor.squash(1.38, 0.65, 1.38);
      mechSquash.squash(1.24, 0.78, 1.24);
      shake.addTrauma(0.28);
      app.spawnBurst([b.x, 0.9, b.z], '#fb7185', 14);
      app.playSfx('jump');
      addScore(50);
    }
  }

  // ---- Flickering Ember Fire Pits ----
  for (const fp of firePits) {
    if (fp.extinguished) {
      fp.bloomGroup.rotation.y = elapsed * 0.8;
      continue;
    }
    const hpRatio = fp.hp / fp.maxHp;
    for (const fl of fp.flames) {
      const flicker = 0.82 + Math.sin(elapsed * 16 + fl.phase) * 0.22;
      fl.mesh.scale.set(hpRatio * flicker, hpRatio * (0.9 + Math.cos(elapsed * 19 + fl.phase) * 0.25), hpRatio * flicker);
      fl.mesh.rotation.y = elapsed * 2.2 + fl.phase;
    }
    // Direct mech stomp/drive over fire pit also damages it slowly
    if (Math.hypot(fp.x - mech.x, fp.z - mech.z) < 2.1 && mech.boostTimer > 0) {
      extinguishFire(fp);
    }
  }

  // ---- Golden Gift Box Targets & Scoring Rings ----
  for (const t of giftTargets) {
    if (t.scored) {
      t.respawnTimer -= dt;
      if (t.respawnTimer <= 0) {
        t.scored = false;
        t.x = t.spawnX;
        t.y = 0.15;
        t.z = t.spawnZ;
        t.vx = 0;
        t.vy = 4.0;
        t.vz = 0;
        t.actor.group.visible = true;
        t.shadowRing.visible = true;
        t.actor.squash(1.3, 0.72, 1.3);
        app.spawnBurst([t.x, 0.8, t.z], '#fde047', 10);
      }
      continue;
    }

    // Mech bump pushes gift boxes
    const mdx = t.x - mech.x;
    const mdz = t.z - mech.z;
    const md = Math.hypot(mdx, mdz);
    if (md < 2.35 && md > 0.01) {
      const nx = mdx / md;
      const nz = mdz / md;
      t.vx = nx * (9.5 + horizSpeed * 0.6);
      t.vz = nz * (9.5 + horizSpeed * 0.6);
      t.vy = 3.2;
      t.actor.squash(1.25, 0.75, 1.25);
      app.playSfx('bump');
    }

    // Target physics
    t.vx *= Math.exp(-2.1 * dt);
    t.vz *= Math.exp(-2.1 * dt);
    t.x += t.vx * dt;
    t.z += t.vz * dt;
    t.vy -= 14.0 * dt;
    t.y += t.vy * dt;
    const hoverY = 0.18 + Math.sin(elapsed * 3.2 + t.id) * 0.08;
    if (t.y < hoverY) {
      if (t.vy < -2.0) {
        t.vy = -t.vy * 0.45;
        t.actor.squash(1.18, 0.82, 1.18);
      } else {
        t.y = hoverY;
        t.vy = 0;
      }
    }

    // Keep inside harbor walls
    if (t.x < -16.8 || t.x > 16.8) {
      t.x = THREE.MathUtils.clamp(t.x, -16.8, 16.8);
      t.vx *= -0.75;
    }
    if (t.z < -16.8 || t.z > 16.8) {
      t.z = THREE.MathUtils.clamp(t.z, -16.8, 16.8);
      t.vz *= -0.75;
    }

    t.actor.group.position.set(t.x, t.y, t.z);
    t.actor.group.rotation.y += dt * (1.2 + Math.hypot(t.vx, t.vz) * 0.4);
    t.shadowRing.position.set(t.x, 0.05, t.z);
    t.actor.update(dt, Math.hypot(t.vx, t.vz) > 0.5);

    // Check Scoring Rings
    for (const rm of ringMeshes) {
      const rd = Math.hypot(t.x - rm.def.x, t.z - rm.def.z);
      if (rd < 2.65) {
        t.scored = true;
        t.respawnTimer = 2.8;
        t.actor.group.visible = false;
        t.shadowRing.visible = false;
        targetsScored += 1;
        rm.def.pulse = 0.5;
        addScore(250);
        app.spawnBurst([rm.def.x, 1.8, rm.def.z], '#fde047', 24);
        app.spawnBurst([rm.def.x, 1.5, rm.def.z], '#38bdf8', 14);
        shake.addTrauma(0.3);
        app.playSfx('coin');
        app.triggerVoice('guide_celebrate', { cooldownMs: 2600 });
        break;
      }
    }
  }

  for (const rm of ringMeshes) {
    if (rm.def.pulse > 0) {
      rm.def.pulse = Math.max(0, rm.def.pulse - dt);
      const s = 1 + rm.def.pulse * 0.35;
      rm.hoop.scale.setScalar(s);
    } else {
      rm.hoop.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.03);
    }
  }

  // ---- Water Cannon Bolt Collisions ----
  for (let i = waterBolts.length - 1; i >= 0; i--) {
    const b = waterBolts[i];
    b.life -= dt;
    b.vy -= 11.5 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.mesh.position.set(b.x, b.y, b.z);

    let consumed = false;

    // Hit Fire Pits
    for (const fp of firePits) {
      if (fp.extinguished) continue;
      if (Math.hypot(b.x - fp.x, b.z - fp.z) < 1.85 && b.y < 2.4) {
        fp.hp -= 1;
        app.spawnBurst([fp.x, 0.85, fp.z], '#e0f2fe', 10);
        if (fp.hp <= 0) {
          extinguishFire(fp);
        } else {
          app.playSfx('pop');
          addScore(40);
        }
        consumed = true;
        break;
      }
    }

    // Hit Golden Gift Boxes
    if (!consumed) {
      for (const t of giftTargets) {
        if (t.scored) continue;
        if (Math.hypot(b.x - t.x, b.z - t.z) < 1.65 && Math.abs(b.y - (t.y + 0.6)) < 1.4) {
          t.vx += b.vx * 0.55;
          t.vz += b.vz * 0.55;
          t.vy = 4.2;
          t.actor.squash(1.32, 0.68, 1.32);
          app.spawnBurst([t.x, t.y + 0.7, t.z], '#38bdf8', 10);
          app.playSfx('pop');
          addScore(30);
          consumed = true;
          break;
        }
      }
    }

    // Hit Bumpers (boing!)
    if (!consumed) {
      for (const bmp of BUMPERS) {
        if (Math.hypot(b.x - bmp.x, b.z - bmp.z) < 1.45 && b.y < 2.2) {
          bmp.actor.squash(1.28, 0.74, 1.28);
          app.spawnBurst([bmp.x, 1.0, bmp.z], '#fb7185', 8);
          app.playSfx('jump');
          consumed = true;
          break;
        }
      }
    }

    // Ground / wall impact
    if (!consumed && (b.y <= 0.12 || b.life <= 0 || Math.abs(b.x) > ARENA_HALF || Math.abs(b.z) > ARENA_HALF)) {
      app.spawnBurst([b.x, Math.max(0.2, b.y), b.z], '#38bdf8', 6);
      consumed = true;
    }

    if (consumed) {
      scene.remove(b.mesh);
      waterBolts.splice(i, 1);
    }
  }

  // ---- Expanding Shockwaves ----
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.age += dt;
    if (sw.age >= sw.maxAge) {
      scene.remove(sw.mesh);
      sw.mat.dispose();
      shockwaves.splice(i, 1);
      continue;
    }
    const p = sw.age / sw.maxAge;
    sw.mesh.scale.setScalar(1 + p * 4.2);
    sw.mat.opacity = (1 - p) * 0.85;
  }

  // ---- Treasure Chest Lock Pulse ----
  if (!chestUnlocked) {
    chestLockRing.rotation.z = elapsed * 1.4;
    chestLockRing.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.05);
  }
  chestActor.update(dt, false);

  // ---- Smooth Follow Camera ----
  const targetCamX = mech.x * 0.56;
  const targetCamY = 14.8;
  const targetCamZ = mech.z * 0.52 + 17.5;
  camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 4.5);
  camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 4.5);
  camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 4.5);
  camera.lookAt(mech.x * 0.72, 1.0, mech.z * 0.72 - 1.2);

  updateHud();
});
`;

  return { html, js };
}
