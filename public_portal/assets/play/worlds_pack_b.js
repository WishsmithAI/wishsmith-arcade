// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Worlds Pack B (Worlds 5-8): Full Three.js WebGL2 PBR 3D Playable Worlds
// 5. Clockwork Domino & Marble Foundry 3D (clockwork_domino_foundry)
// 6. Starlight Tether Co-Op Arena 3D (starlight_coop_joust)
// 7. Math Quarry 3D Bridge Engineer (math_quarry_fractions)
// 8. Reef & Meadow 3D Living Ecosystem (biology_food_web_lab)

import { THREE, Showcase3DCore } from './showcase_3d_engine.js';

const W = 960;
const H = 540;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function playSfx(ctx, name, arg) {
  if (!ctx || !ctx.audio) return;
  try {
    if (typeof ctx.audio.play === 'function') {
      ctx.audio.play(name, arg);
    } else if (typeof ctx.audio.sfx === 'function') {
      ctx.audio.sfx(name, arg);
    }
  } catch (_e) {}
}

function safeStudio(canvas, opts) {
  const o = opts || {};
  if (Showcase3DCore && typeof Showcase3DCore.createStudioScene === 'function') {
    try {
      const st = Showcase3DCore.createStudioScene(canvas, {
        fov: o.fov || 46,
        fogColor: o.fogHex != null ? o.fogHex : (o.bgHex != null ? o.bgHex : 0x0d152a),
        fogDensity: o.fogDensity != null ? o.fogDensity : 0.012,
        skyTop: o.skyTop != null ? o.skyTop : (o.bgHex != null ? o.bgHex : 0x0d152a),
        skyMid: o.skyMid != null ? o.skyMid : (o.bgHex != null ? o.bgHex : 0x162447),
        skyBot: o.skyBot != null ? o.skyBot : (o.bgHex != null ? o.bgHex : 0x0b1020)
      });
      if (st && st.renderer && st.scene && st.camera) {
        st.renderer.setSize(W, H, false);
        if (o.exposure != null && 'toneMappingExposure' in st.renderer) {
          st.renderer.toneMappingExposure = o.exposure;
        }
        if (o.camPos) {
          st.camera.position.set(o.camPos[0], o.camPos[1], o.camPos[2]);
        }
        if (o.camLook) {
          st.camera.lookAt(o.camLook[0], o.camLook[1], o.camLook[2]);
        }
        if (o.bgHex != null && typeof st.setFog === 'function') {
          st.setFog(o.bgHex, o.fogDensity != null ? o.fogDensity : 0.012);
        }
        if (st.skyDome && o.hideSkyDome) {
          st.skyDome.visible = false;
        }
        return st;
      }
    } catch (_e) {}
  }
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (THREE.ACESFilmicToneMapping !== undefined) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = o.exposure || 1.12;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(o.bgHex != null ? o.bgHex : 0x0d152a);
  if (o.fogHex != null) {
    scene.fog = new THREE.FogExp2(o.fogHex, o.fogDensity || 0.015);
  }

  const camera = new THREE.PerspectiveCamera(o.fov || 46, W / H, 0.1, 240);
  if (o.camPos) {
    camera.position.set(o.camPos[0], o.camPos[1], o.camPos[2]);
  } else {
    camera.position.set(0, 10, 14);
  }
  if (o.camLook) {
    camera.lookAt(o.camLook[0], o.camLook[1], o.camLook[2]);
  } else {
    camera.lookAt(0, 0, 0);
  }

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 1.45);
  sun.position.set(10, 18, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  const d = 16;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x6ee7f9, 0.55);
  rim.position.set(-12, 8, -10);
  scene.add(rim);

  return {
    renderer,
    scene,
    camera,
    hemi,
    sun,
    rim,
    dispose() {
      renderer.dispose();
    }
  };
}

function disposeSceneResources(studio) {
  if (!studio) return;
  if (studio.scene) {
    studio.scene.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) {
            if (m && typeof m.dispose === 'function') m.dispose();
          }
        } else if (typeof obj.material.dispose === 'function') {
          obj.material.dispose();
        }
      }
    });
  }
  if (typeof studio.dispose === 'function') {
    studio.dispose();
  } else if (studio.renderer && typeof studio.renderer.dispose === 'function') {
    studio.renderer.dispose();
  }
}

function countSceneMeshes(scene) {
  let count = 0;
  if (!scene) return 0;
  scene.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh || obj.isLine || obj.isPoints) count++;
  });
  return count;
}

function projectToNorm(worldPos, camera) {
  if (!worldPos || !camera) return { x: 0.5, y: 0.5 };
  const v = worldPos.clone().project(camera);
  return {
    x: clamp(v.x * 0.5 + 0.5, 0.04, 0.96),
    y: clamp(0.5 - v.y * 0.5, 0.04, 0.96)
  };
}

function createBurstPool(scene) {
  const particles = [];
  const geo = new THREE.OctahedronGeometry(0.14, 0);

  function emit(pos, colorHex, count, speedMul) {
    const n = count || 12;
    const spd = speedMul || 4.5;
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.65,
        roughness: 0.3,
        metalness: 0.2
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const a = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.9;
      const r = (0.35 + Math.random() * 0.85) * spd;
      scene.add(mesh);
      particles.push({
        mesh,
        mat,
        vx: Math.cos(a) * r,
        vy: up * spd,
        vz: Math.sin(a) * r,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.0
      });
    }
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mat.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 9.2 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 5.5 * dt;
      p.mesh.rotation.y += 4.2 * dt;
      const s = clamp(p.life / p.maxLife, 0.01, 1.0);
      p.mesh.scale.setScalar(s);
    }
  }

  function clear() {
    for (const p of particles) {
      scene.remove(p.mesh);
      p.mat.dispose();
    }
    particles.length = 0;
  }

  return { emit, update, clear };
}

function makeFallbackWater(w, d, hex) {
  if (Showcase3DCore && typeof Showcase3DCore.createWaterMesh === 'function') {
    try {
      const m = Showcase3DCore.createWaterMesh(w, d, hex);
      if (m && m.isObject3D) return m;
    } catch (_e) {}
  }
  const geo = new THREE.PlaneGeometry(w, d, 24, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: hex || 0x16809e,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.84
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function makeFallbackGlowHalo(hex, r) {
  if (Showcase3DCore && typeof Showcase3DCore.createGlowHalo === 'function') {
    try {
      const m = Showcase3DCore.createGlowHalo(hex, r);
      if (m && m.isObject3D) return m;
    } catch (_e) {}
  }
  const geo = new THREE.RingGeometry((r || 1) * 0.72, r || 1, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: hex || 0xf6c95d,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  return new THREE.Mesh(geo, mat);
}

// ============================================================================
// WORLD 5: Clockwork Domino & Marble Foundry 3D (clockwork_domino_foundry)
// ============================================================================
function createClockworkDominoWorld(ctx) {
  const studio = safeStudio(ctx.canvas, {
    bgHex: 0x141827,
    fogHex: 0x141827,
    fogDensity: 0.014,
    fov: 44,
    camPos: [0, 10.6, 13.8],
    camLook: [0, 0.3, 0.3],
    exposure: 1.15
  });
  const { renderer, scene, camera } = studio;
  const bursts = createBurstPool(scene);

  // Subtle workshop floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x0e1320, roughness: 0.92, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Tilted 3D Hardwood Inventor's Workbench with Brass Trim
  const benchRoot = new THREE.Group();
  benchRoot.rotation.x = 0.04;
  scene.add(benchRoot);

  const BENCH_W = 14.4;
  const BENCH_D = 8.4;
  const BENCH_H = 0.65;

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6f472b,
    roughness: 0.62,
    metalness: 0.08
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x4d2e1b,
    roughness: 0.72,
    metalness: 0.06
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.24,
    metalness: 0.86
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb86f3e,
    roughness: 0.32,
    metalness: 0.78
  });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(BENCH_W, BENCH_H, BENCH_D), woodMat);
  slab.position.y = -BENCH_H * 0.5;
  slab.receiveShadow = true;
  slab.castShadow = true;
  benchRoot.add(slab);

  // Subtle plank grooves across bench
  for (let i = -3; i <= 3; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(BENCH_W - 0.3, 0.02, 0.04), woodDarkMat);
    strip.position.set(0, 0.005, i * 1.12);
    benchRoot.add(strip);
  }

  // Brass rim rails & corner rivets
  const railFB = new THREE.BoxGeometry(BENCH_W + 0.36, 0.38, 0.24);
  const railLR = new THREE.BoxGeometry(0.24, 0.38, BENCH_D + 0.12);
  const frontRail = new THREE.Mesh(railFB, brassMat);
  frontRail.position.set(0, 0.06, BENCH_D * 0.5 + 0.08);
  const backRail = new THREE.Mesh(railFB, brassMat);
  backRail.position.set(0, 0.06, -BENCH_D * 0.5 - 0.08);
  const leftRail = new THREE.Mesh(railLR, brassMat);
  leftRail.position.set(-BENCH_W * 0.5 - 0.08, 0.06, 0);
  const rightRail = new THREE.Mesh(railLR, brassMat);
  rightRail.position.set(BENCH_W * 0.5 + 0.08, 0.06, 0);
  [frontRail, backRail, leftRail, rightRail].forEach((r) => {
    r.castShadow = true;
    r.receiveShadow = true;
    benchRoot.add(r);
  });

  // Corner brass bolts & table legs
  const corners = [
    [-BENCH_W * 0.5, -BENCH_D * 0.5],
    [BENCH_W * 0.5, -BENCH_D * 0.5],
    [-BENCH_W * 0.5, BENCH_D * 0.5],
    [BENCH_W * 0.5, BENCH_D * 0.5]
  ];
  for (const [cx, cz] of corners) {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), brassMat);
    rivet.position.set(cx, 0.24, cz);
    benchRoot.add(rivet);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 0.55), woodDarkMat);
    leg.position.set(cx * 0.88, -1.45, cz * 0.85);
    benchRoot.add(leg);
  }

  // Spiral Brass Chute Launcher at left side
  const launcherGroup = new THREE.Group();
  benchRoot.add(launcherGroup);
  const chutePts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const ang = t * Math.PI * 2.1;
    const rad = lerp(0.95, 0.45, t);
    chutePts.push(new THREE.Vector3(-5.9 + Math.cos(ang) * rad, 2.6 * (1 - t) + 0.26, -0.4 + Math.sin(ang) * rad));
  }
  chutePts.push(new THREE.Vector3(-4.9, 0.24, 0));
  const chuteCurve = new THREE.CatmullRomCurve3(chutePts);
  const chuteMesh = new THREE.Mesh(new THREE.TubeGeometry(chuteCurve, 36, 0.14, 10, false), brassMat);
  chuteMesh.castShadow = true;
  launcherGroup.add(chuteMesh);

  const chuteStand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 2.6, 12), copperMat);
  chuteStand.position.set(-5.9, 1.3, -0.4);
  chuteStand.castShadow = true;
  launcherGroup.add(chuteStand);

  // Gleaming PBR Brass Marble
  const marble = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xf7d06b, roughness: 0.14, metalness: 0.94, emissive: 0x3b2605, emissiveIntensity: 0.25 })
  );
  marble.castShadow = true;
  benchRoot.add(marble);

  // Resonant 3D Golden Bell at right end
  const bellGroup = new THREE.Group();
  bellGroup.position.set(5.8, 0, 0);
  benchRoot.add(bellGroup);

  const yokeMat = new THREE.MeshStandardMaterial({ color: 0x422616, roughness: 0.65 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 0.22), yokeMat);
  postL.position.set(0, 1.12, -0.82);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 0.22), yokeMat);
  postR.position.set(0, 1.12, 0.82);
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.95), brassMat);
  beamTop.position.set(0, 2.18, 0);
  [postL, postR, beamTop].forEach((m) => {
    m.castShadow = true;
    bellGroup.add(m);
  });

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 2.05, 0);
  bellGroup.add(bellPivot);

  const bellProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, -0.08),
    new THREE.Vector2(0.34, -0.32),
    new THREE.Vector2(0.45, -0.78),
    new THREE.Vector2(0.66, -1.16),
    new THREE.Vector2(0.58, -1.18),
    new THREE.Vector2(0.38, -0.74),
    new THREE.Vector2(0.15, -0.18)
  ];
  const bellMesh = new THREE.Mesh(
    new THREE.LatheGeometry(bellProfile, 28),
    new THREE.MeshStandardMaterial({ color: 0xffd152, roughness: 0.18, metalness: 0.92, emissive: 0x473104, emissiveIntensity: 0.28 })
  );
  bellMesh.castShadow = true;
  bellPivot.add(bellMesh);

  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), copperMat);
  clapper.position.set(0, -1.12, 0);
  bellPivot.add(clapper);

  const bellHalo = makeFallbackGlowHalo(0xf6c95d, 1.05);
  bellHalo.position.set(0, 0.03, 0);
  bellGroup.add(bellHalo);

  // Target guide halo showing recommended placement slot
  const guideHalo = makeFallbackGlowHalo(0x5eead4, 0.62);
  guideHalo.position.set(0, 0.04, 0);
  benchRoot.add(guideHalo);

  // Placement ghost cursor
  const cursorGroup = new THREE.Group();
  const cursorRing = makeFallbackGlowHalo(0x6ee7f9, 0.45);
  cursorRing.position.y = 0.05;
  cursorGroup.add(cursorRing);
  benchRoot.add(cursorGroup);

  const pieceGroup = new THREE.Group();
  benchRoot.add(pieceGroup);

  const BLUEPRINTS = [
    {
      name: 'Gap Jumper',
      par: 2,
      bellPos: [5.8, 0],
      hintPos: [-0.2, 0],
      fixed: [
        { type: 'domino', x: -3.7, z: 0, rot: 0 },
        { type: 'domino', x: -2.6, z: 0, rot: 0 },
        { type: 'domino', x: -1.5, z: 0, rot: 0 },
        { type: 'domino', x: 1.9, z: 0, rot: 0 },
        { type: 'domino', x: 3.0, z: 0, rot: 0 },
        { type: 'domino', x: 4.1, z: 0, rot: 0 },
        { type: 'domino', x: 5.0, z: 0, rot: 0 }
      ]
    },
    {
      name: 'Split Cascade',
      par: 3,
      bellPos: [5.8, 1.4],
      hintPos: [1.0, 0.9],
      fixed: [
        { type: 'domino', x: -3.7, z: 0, rot: 0 },
        { type: 'domino', x: -2.6, z: 0, rot: 0 },
        { type: 'domino', x: -1.5, z: 0.25, rot: -0.2 },
        { type: 'domino', x: -0.4, z: 0.65, rot: -0.25 },
        { type: 'domino', x: -1.5, z: -0.65, rot: 0.3 },
        { type: 'domino', x: -0.4, z: -1.2, rot: 0.3 },
        { type: 'domino', x: 2.9, z: 1.4, rot: 0 },
        { type: 'domino', x: 3.9, z: 1.4, rot: 0 },
        { type: 'domino', x: 4.9, z: 1.4, rot: 0 }
      ]
    },
    {
      name: 'Bumper Ricochet',
      par: 2,
      bellPos: [5.8, -1.6],
      hintPos: [0.4, 1.4],
      fixed: [
        { type: 'domino', x: -3.7, z: 0, rot: 0 },
        { type: 'domino', x: -2.6, z: 0.35, rot: -0.25 },
        { type: 'domino', x: -1.5, z: 0.85, rot: -0.3 },
        { type: 'domino', x: -0.4, z: 1.25, rot: -0.25 },
        { type: 'domino', x: 2.6, z: -0.35, rot: 0.45 },
        { type: 'domino', x: 3.6, z: -0.95, rot: 0.4 },
        { type: 'domino', x: 4.7, z: -1.45, rot: 0.2 }
      ]
    },
    {
      name: 'Grand Carillon',
      par: 4,
      bellPos: [5.8, 0.2],
      hintPos: [0.2, -1.2],
      fixed: [
        { type: 'domino', x: -3.8, z: 0, rot: 0 },
        { type: 'domino', x: -2.7, z: -0.45, rot: 0.3 },
        { type: 'domino', x: -1.6, z: -1.0, rot: 0.35 },
        { type: 'spring', x: -0.5, z: -1.35, rot: 0 },
        { type: 'ramp', x: 2.0, z: -0.5, rot: -0.25 },
        { type: 'domino', x: 3.6, z: 0.1, rot: 0 },
        { type: 'domino', x: 4.7, z: 0.2, rot: 0 }
      ]
    }
  ];

  const MATERIALS_DEF = ['domino', 'spring', 'ramp'];

  let stage = 1;
  let matIdx = 0;
  let pieces = [];
  let userPlacedCount = 0;
  let simRunning = false;
  let simTime = 0;
  let marbleChuteT = 0;
  let marblePos = new THREE.Vector3(-4.9, 0.24, 0);
  let marbleVel = new THREE.Vector3(0, 0, 0);
  let bellRung = false;
  let bellSwing = 0;
  let bellSwingVel = 0;
  let chimeIndex = 0;
  let cursorX = -0.2;
  let cursorZ = 0;
  let stars = 0;
  let scoreNum = 0;
  let totalToppled = 0;

  const raycaster = new THREE.Raycaster();
  const benchPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function buildDominoMesh(isFixed) {
    const pivot = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.96, 0.52),
      new THREE.MeshStandardMaterial({
        color: isFixed ? 0xd8b47c : 0xf59e0b,
        roughness: 0.42,
        metalness: 0.18
      })
    );
    body.position.y = 0.48;
    body.castShadow = true;
    body.receiveShadow = true;
    pivot.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.46), brassMat);
    stripe.position.y = 0.48;
    pivot.add(stripe);

    const pipGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const pipMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
    for (const py of [0.24, 0.72]) {
      const pip = new THREE.Mesh(pipGeo, pipMat);
      pip.position.set(0.11, py, 0);
      pivot.add(pip);
    }
    return pivot;
  }

  function buildSpringMesh() {
    const group = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.16, 18), brassMat);
    base.position.y = 0.08;
    base.castShadow = true;
    group.add(base);

    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 10, 20), brassMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.24 + i * 0.14;
      coil.castShadow = true;
      group.add(coil);
    }

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.38, 0.18, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.65 })
    );
    cap.position.y = 0.78;
    cap.castShadow = true;
    group.add(cap);
    return group;
  }

  function buildRampMesh() {
    const group = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.14, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35, metalness: 0.45 })
    );
    deck.position.y = 0.28;
    deck.rotation.z = 0.18;
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    for (const rz of [-0.34, 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.07), brassMat);
      rail.position.set(0, 0.38, rz);
      rail.rotation.z = 0.18;
      group.add(rail);
    }
    return group;
  }

  function addPiece(type, x, z, rot, isFixed) {
    let mesh;
    if (type === 'spring') mesh = buildSpringMesh();
    else if (type === 'ramp') mesh = buildRampMesh();
    else mesh = buildDominoMesh(isFixed);

    mesh.position.set(x, 0, z);
    mesh.rotation.y = rot || 0;
    pieceGroup.add(mesh);
    const p = {
      type,
      x,
      z,
      rot: rot || 0,
      isFixed: Boolean(isFixed),
      mesh,
      fallen: false,
      fallAngle: 0,
      fallVel: 0,
      fallDirX: 1,
      fallDirZ: 0,
      bounce: 0
    };
    pieces.push(p);
    return p;
  }

  function clearPieces() {
    while (pieceGroup.children.length > 0) {
      pieceGroup.remove(pieceGroup.children[0]);
    }
    pieces = [];
    userPlacedCount = 0;
  }

  function loadBlueprint(stageNum) {
    stage = ((stageNum - 1) % BLUEPRINTS.length) + 1;
    const bp = BLUEPRINTS[stage - 1];
    clearPieces();
    simRunning = false;
    simTime = 0;
    marbleChuteT = 0;
    bellRung = false;
    bellSwing = 0;
    bellSwingVel = 0;
    bellPivot.rotation.z = 0;
    chimeIndex = 0;
    totalToppled = 0;

    bellGroup.position.set(bp.bellPos[0], 0, bp.bellPos[1]);
    guideHalo.position.set(bp.hintPos[0], 0.04, bp.hintPos[1]);
    guideHalo.visible = true;
    cursorX = bp.hintPos[0];
    cursorZ = bp.hintPos[1];

    const startPt = chuteCurve.getPoint(0);
    marblePos.copy(startPt);
    marble.position.copy(startPt);
    marbleVel.set(0, 0, 0);

    for (const f of bp.fixed) {
      addPiece(f.type, f.x, f.z, f.rot, true);
    }

    // Restore remix seed pieces if provided on stage 1
    if (ctx.remix && Array.isArray(ctx.remix.pieces) && stage === 1) {
      for (const rp of ctx.remix.pieces.slice(0, 12)) {
        if (rp && typeof rp.x === 'number' && typeof rp.z === 'number') {
          addPiece(rp.t || 'domino', clamp(rp.x, -4.5, 5.0), clamp(rp.z, -3.4, 3.4), 0, false);
          userPlacedCount++;
        }
      }
    }
    updateHud();
  }

  function placeAt(x, z) {
    if (simRunning) {
      resetSimulationOnly();
    }
    const cx = clamp(x, -4.4, 5.1);
    const cz = clamp(z, -3.5, 3.5);
    // Avoid exact overlap
    for (const p of pieces) {
      if (Math.hypot(p.x - cx, p.z - cz) < 0.55) {
        playSfx(ctx, 'bump');
        return;
      }
    }
    const bp = BLUEPRINTS[stage - 1];
    const dirToBell = Math.atan2(-(bp.bellPos[1] - cz), bp.bellPos[0] - cx);
    const type = MATERIALS_DEF[matIdx] || 'domino';
    addPiece(type, cx, cz, dirToBell, false);
    userPlacedCount++;
    scoreNum += 15;
    bursts.emit(new THREE.Vector3(cx, 0.5, cz), type === 'spring' ? 0x38bdf8 : type === 'ramp' ? 0xa855f7 : 0xf59e0b, 8, 2.8);
    playSfx(ctx, 'marimbaNote', userPlacedCount % 8);
    updateHud();
  }

  function undoPiece() {
    if (simRunning) resetSimulationOnly();
    for (let i = pieces.length - 1; i >= 0; i--) {
      if (!pieces[i].isFixed) {
        pieceGroup.remove(pieces[i].mesh);
        pieces.splice(i, 1);
        userPlacedCount = Math.max(0, userPlacedCount - 1);
        playSfx(ctx, 'chime');
        updateHud();
        return;
      }
    }
    playSfx(ctx, 'bump');
  }

  function resetSimulationOnly() {
    simRunning = false;
    simTime = 0;
    marbleChuteT = 0;
    bellRung = false;
    chimeIndex = 0;
    totalToppled = 0;
    const startPt = chuteCurve.getPoint(0);
    marblePos.copy(startPt);
    marble.position.copy(startPt);
    marbleVel.set(0, 0, 0);
    for (const p of pieces) {
      p.fallen = false;
      p.fallAngle = 0;
      p.fallVel = 0;
      p.bounce = 0;
      p.mesh.rotation.z = 0;
      p.mesh.scale.set(1, 1, 1);
    }
  }

  function startCascade() {
    resetSimulationOnly();
    simRunning = true;
    guideHalo.visible = false;
    playSfx(ctx, 'boost');
    updateHud();
  }

  function triggerBellVictory() {
    if (bellRung) return;
    bellRung = true;
    bellSwingVel = 7.5;
    const bp = BLUEPRINTS[stage - 1];
    stars = userPlacedCount <= bp.par + 1 ? 3 : userPlacedCount <= bp.par + 3 ? 2 : 1;
    scoreNum += 250 + totalToppled * 25;
    bursts.emit(new THREE.Vector3(bellGroup.position.x, 1.4, bellGroup.position.z), 0xf6c95d, 26, 5.5);
    playSfx(ctx, 'victory');
    updateHud();
    if (typeof ctx.onStageComplete === 'function') {
      ctx.onStageComplete({
        stage,
        maxStage: BLUEPRINTS.length,
        stars,
        scoreNum,
        title: bp.name + ' Complete!',
        summary: 'Golden Bell rung with ' + totalToppled + ' topples (' + userPlacedCount + ' placed pieces).'
      });
    }
  }

  function updateHud() {
    const bp = BLUEPRINTS[stage - 1];
    const modeLabel = simRunning ? (bellRung ? 'GOLDEN BELL RUNG!' : 'Chain Running...') : 'Build & Click ▶ Topple!';
    ctx.setHud?.(
      'Blueprint ' + stage + '/4: ' + bp.name + ' · Pieces: ' + userPlacedCount + ' · Score: ' + scoreNum,
      modeLabel + ' · Selected: ' + (MATERIALS_DEF[matIdx] || 'domino').toUpperCase(),
      { stage, maxStage: BLUEPRINTS.length, stars, scoreNum }
    );
  }

  loadBlueprint(1);

  return {
    scene,
    camera,
    renderer,
    reset() {
      loadBlueprint(stage);
    },
    nextStage() {
      loadBlueprint(stage + 1);
    },
    setMaterial(idx) {
      matIdx = clamp(idx, 0, MATERIALS_DEF.length - 1);
      playSfx(ctx, 'chime');
      updateHud();
    },
    onAction(actionId) {
      if (actionId === 'run-chain' || actionId === 'Enter') {
        startCascade();
      } else if (actionId === 'next-puzzle') {
        loadBlueprint(stage + 1);
      } else if (actionId === 'undo-piece' || actionId === 'KeyZ' || actionId === 'KeyQ') {
        undoPiece();
      } else if (actionId === 'Space') {
        placeAt(cursorX, cursorZ);
      } else if (actionId === 'Digit1') {
        this.setMaterial(0);
      } else if (actionId === 'Digit2') {
        this.setMaterial(1);
      } else if (actionId === 'Digit3') {
        this.setMaterial(2);
      }
    },
    onPointerMove(ndcX, ndcY) {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(benchPlane, hit)) {
        cursorX = clamp(hit.x, -4.4, 5.1);
        cursorZ = clamp(hit.z, -3.5, 3.5);
      }
    },
    onPointerDown(ndcX, ndcY) {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(benchPlane, hit)) {
        if (hit.x < -4.5) {
          startCascade();
          return;
        }
        cursorX = clamp(hit.x, -4.4, 5.1);
        cursorZ = clamp(hit.z, -3.5, 3.5);
        placeAt(cursorX, cursorZ);
      }
    },
    update(dt, input) {
      const t = performance.now() * 0.001;
      const moveSpd = 5.4;
      const ax = input.ax || 0;
      const ay = input.ay || 0;
      if (Math.abs(ax) > 0.08 || Math.abs(ay) > 0.08) {
        cursorX = clamp(cursorX + ax * moveSpd * dt, -4.4, 5.1);
        cursorZ = clamp(cursorZ - ay * moveSpd * dt, -3.5, 3.5);
      }
      cursorGroup.position.set(cursorX, 0, cursorZ);
      guideHalo.rotation.z = t * 1.4;
      const pulse = 1 + Math.sin(t * 4.0) * 0.1;
      guideHalo.scale.setScalar(pulse);
      bellHalo.scale.setScalar(1 + Math.sin(t * 3.0) * 0.06);

      // Damped harmonic bell swing
      const bellAcc = -24.0 * bellSwing - 2.4 * bellSwingVel;
      bellSwingVel += bellAcc * dt;
      bellSwing += bellSwingVel * dt;
      bellPivot.rotation.z = bellSwing;

      if (simRunning) {
        simTime += dt;
        const speedMult = (ctx.remix && ctx.remix.speed) || 1.0;
        if (marbleChuteT < 1.0) {
          marbleChuteT = Math.min(1.0, marbleChuteT + dt * 0.85 * speedMult);
          marblePos.copy(chuteCurve.getPoint(marbleChuteT));
          if (marbleChuteT >= 1.0) {
            marbleVel.set(5.4 * speedMult, 0, 0);
            playSfx(ctx, 'marimbaNote', 0);
          }
        } else {
          marblePos.x += marbleVel.x * dt;
          marblePos.z += marbleVel.z * dt;
          marbleVel.multiplyScalar(Math.pow(0.84, dt));

          // Bounce off workbench brass rails
          if (marblePos.z > BENCH_D * 0.45) {
            marblePos.z = BENCH_D * 0.45;
            marbleVel.z = -Math.abs(marbleVel.z) * 0.8;
          } else if (marblePos.z < -BENCH_D * 0.45) {
            marblePos.z = -BENCH_D * 0.45;
            marbleVel.z = Math.abs(marbleVel.z) * 0.8;
          }

          // Check marble striking pieces
          for (const p of pieces) {
            const dx = p.x - marblePos.x;
            const dz = p.z - marblePos.z;
            const dist = Math.hypot(dx, dz);
            if (p.type === 'domino' && !p.fallen && dist < 0.85) {
              p.fallen = true;
              p.fallVel = 5.4;
              totalToppled++;
              playSfx(ctx, 'marimbaNote', chimeIndex++ % 10);
              bursts.emit(new THREE.Vector3(p.x, 0.7, p.z), 0xf6c95d, 5, 2.2);
              marbleVel.multiplyScalar(0.55);
            } else if (p.type === 'spring' && dist < 0.85 && p.bounce <= 0.05) {
              p.bounce = 1.0;
              const bp = BLUEPRINTS[stage - 1];
              const toBell = new THREE.Vector2(bp.bellPos[0] - p.x, bp.bellPos[1] - p.z).normalize();
              marbleVel.set(toBell.x * 7.8, 0, toBell.y * 7.8);
              playSfx(ctx, 'jump');
              bursts.emit(new THREE.Vector3(p.x, 0.8, p.z), 0x38bdf8, 10, 3.2);
            } else if (p.type === 'ramp' && dist < 1.05) {
              const bp = BLUEPRINTS[stage - 1];
              const toBell = new THREE.Vector2(bp.bellPos[0] - p.x, bp.bellPos[1] - p.z).normalize();
              marbleVel.set(toBell.x * 8.2, 0, toBell.y * 8.2);
              playSfx(ctx, 'boost');
            }
          }

          // Check marble hitting Golden Bell
          const dBellM = Math.hypot(bellGroup.position.x - marblePos.x, bellGroup.position.z - marblePos.z);
          if (dBellM < 1.1 && !bellRung) {
            triggerBellVictory();
          }
        }
        marble.position.copy(marblePos);

        // Domino impulse cascade & spring bounce animations
        for (const p of pieces) {
          if (p.type === 'spring' && p.bounce > 0) {
            p.bounce = Math.max(0, p.bounce - dt * 3.5);
            const sy = 1 - Math.sin(p.bounce * Math.PI * 2) * 0.28;
            p.mesh.scale.set(1 + (1 - sy) * 0.35, sy, 1 + (1 - sy) * 0.35);
          }
          if (p.type === 'domino' && p.fallen && p.fallAngle < 1.26) {
            p.fallVel += 15.5 * dt;
            p.fallAngle = Math.min(1.26, p.fallAngle + p.fallVel * dt);
            p.mesh.rotation.z = -p.fallAngle;

            // Propagate topple impulse when crossing mid-arc
            if (p.fallAngle > 0.42) {
              const fwdX = Math.cos(p.rot);
              const fwdZ = -Math.sin(p.rot);
              const tipX = p.x + fwdX * 0.85;
              const tipZ = p.z + fwdZ * 0.85;

              for (const q of pieces) {
                if (q === p) continue;
                const d = Math.hypot(q.x - tipX, q.z - tipZ);
                if (q.type === 'domino' && !q.fallen && d < 1.28) {
                  q.fallen = true;
                  q.fallVel = 5.2;
                  totalToppled++;
                  playSfx(ctx, 'marimbaNote', chimeIndex++ % 10);
                  bursts.emit(new THREE.Vector3(q.x, 0.7, q.z), 0xf59e0b, 4, 2.0);
                } else if (q.type === 'spring' && d < 1.35 && q.bounce <= 0.05) {
                  q.bounce = 1.0;
                  marblePos.set(q.x, 0.26, q.z);
                  const bp = BLUEPRINTS[stage - 1];
                  const toBell = new THREE.Vector2(bp.bellPos[0] - q.x, bp.bellPos[1] - q.z).normalize();
                  marbleVel.set(toBell.x * 8.4, 0, toBell.y * 8.4);
                  playSfx(ctx, 'jump');
                  bursts.emit(new THREE.Vector3(q.x, 0.8, q.z), 0x38bdf8, 12, 3.6);
                } else if (q.type === 'ramp' && d < 1.4) {
                  marblePos.set(q.x, 0.38, q.z);
                  const bp = BLUEPRINTS[stage - 1];
                  const toBell = new THREE.Vector2(bp.bellPos[0] - q.x, bp.bellPos[1] - q.z).normalize();
                  marbleVel.set(toBell.x * 8.6, 0, toBell.y * 8.6);
                  playSfx(ctx, 'boost');
                }
              }

              // Domino hitting Golden Bell
              const dBell = Math.hypot(bellGroup.position.x - tipX, bellGroup.position.z - tipZ);
              if (dBell < 1.35 && !bellRung) {
                triggerBellVictory();
              }
            }
          }
        }
      }

      bursts.update(dt);
      renderer.render(scene, camera);
    },
    getRemixPayload() {
      return {
        pieces: pieces
          .filter((p) => !p.isFixed)
          .slice(0, 12)
          .map((p) => ({ t: p.type, x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 }))
      };
    },
    getTelemetry() {
      const bp = BLUEPRINTS[stage - 1];
      const targetVec = new THREE.Vector3(bp.hintPos[0], 0.2, bp.hintPos[1]);
      return {
        webgl2: true,
        meshCount: countSceneMeshes(scene),
        stage,
        maxStage: BLUEPRINTS.length,
        stars,
        scoreNum,
        targetScreenPos: projectToNorm(targetVec, camera)
      };
    },
    getStats() {
      return this.getTelemetry();
    },
    dispose() {
      bursts.clear();
      disposeSceneResources(studio);
    }
  };
}

// ============================================================================
// WORLD 6: Starlight Tether Co-Op Arena 3D (starlight_coop_joust)
// ============================================================================
function createStarlightTetherWorld(ctx) {
  const studio = safeStudio(ctx.canvas, {
    bgHex: 0x070a1c,
    fogHex: 0x070a1c,
    fogDensity: 0.012,
    fov: 46,
    camPos: [0, 14.5, 13.5],
    camLook: [0, 0, 0.4],
    exposure: 1.18
  });
  const { renderer, scene, camera } = studio;
  const bursts = createBurstPool(scene);

  const ARENA_R = 8.4;

  // Cosmic starfield
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [new THREE.Color(0xffffff), new THREE.Color(0x6ee7f9), new THREE.Color(0xf6c95d), new THREE.Color(0xc4b5fd)];
  for (let i = 0; i < starCount; i++) {
    const r = 24 + Math.random() * 48;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    const c = palette[i % palette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, opacity: 0.9 })
  );
  scene.add(starField);

  // Hexagonal Crystal Sky-Platform with Glowing Bloom Rim Edges
  const deckGeo = new THREE.CylinderGeometry(ARENA_R, ARENA_R * 0.88, 0.9, 6);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x162447,
    roughness: 0.28,
    metalness: 0.42,
    emissive: 0x0b1736,
    emissiveIntensity: 0.35
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = -0.45;
  deck.receiveShadow = true;
  scene.add(deck);

  // Glowing crystal inlay ring
  const innerRing = makeFallbackGlowHalo(0x38bdf8, 4.4);
  innerRing.position.y = 0.02;
  scene.add(innerRing);

  // 6 glowing edge crystals around the hexagon
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.3
  });
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const a2 = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
    const p1 = new THREE.Vector3(Math.cos(a1) * ARENA_R, 0.04, Math.sin(a1) * ARENA_R);
    const p2 = new THREE.Vector3(Math.cos(a2) * ARENA_R, 0.04, Math.sin(a2) * ARENA_R);
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const len = p1.distanceTo(p2);
    const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.2), edgeMat);
    edgeBar.position.copy(mid);
    edgeBar.lookAt(p2);
    edgeBar.rotateY(Math.PI / 2);
    scene.add(edgeBar);

    // Corner spire crystal
    const spire = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0xf6c95d, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.2 })
    );
    spire.position.set(p1.x * 1.01, 0.22, p1.z * 1.01);
    scene.add(spire);
  }

  // Build Articulated 3D Knight (P1) & 3D Mage (P2 / Buddy AI)
  function createKnight() {
    if (Showcase3DCore && typeof Showcase3DCore.buildArticulatedKnight === 'function') {
      try {
        const k = Showcase3DCore.buildArticulatedKnight(0x38bdf8);
        if (k && k.isObject3D) return k;
      } catch (_e) {}
    }
    const g = new THREE.Group();
    const armor = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.25 });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf6c95d, metalness: 0.85, roughness: 0.22 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.45), armor);
    torso.position.y = 0.92;
    torso.castShadow = true;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), armor);
    head.position.y = 1.56;
    head.castShadow = true;
    g.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), goldMat);
    visor.position.set(0, 1.56, 0.24);
    g.add(visor);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.08), capeMat);
    cape.position.set(0, 0.9, -0.3);
    cape.rotation.x = 0.22;
    g.add(cape);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.1, 6), goldMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.48, 0.94, 0.2);
    g.add(shield);
    for (const lx of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 10), armor);
      leg.position.set(lx, 0.28, 0);
      g.add(leg);
    }
    const aura = makeFallbackGlowHalo(0x6ee7f9, 0.72);
    aura.position.y = 0.04;
    g.add(aura);
    return g;
  }

  function createMage() {
    if (Showcase3DCore && typeof Showcase3DCore.buildArticulatedMage === 'function') {
      try {
        const m = Showcase3DCore.buildArticulatedMage(0xf59e0b);
        if (m && m.isObject3D) return m;
      } catch (_e) {}
    }
    const g = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x115e59, emissiveIntensity: 0.3, roughness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf6c95d, emissive: 0xd97706, emissiveIntensity: 0.4, roughness: 0.28, metalness: 0.7 });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.25, 14), robeMat);
    robe.position.y = 0.65;
    robe.castShadow = true;
    g.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 }));
    head.position.y = 1.44;
    g.add(head);
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.08, 16), robeMat);
    hatBrim.position.y = 1.66;
    g.add(hatBrim);
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 14), robeMat);
    hatCone.position.y = 2.0;
    hatCone.rotation.z = -0.14;
    g.add(hatCone);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), trimMat);
    staff.position.set(0.46, 0.9, 0.14);
    g.add(staff);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 1),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.1, roughness: 0.1 })
    );
    orb.position.set(0.46, 1.82, 0.14);
    g.add(orb);
    const aura = makeFallbackGlowHalo(0xf6c95d, 0.72);
    aura.position.y = 0.04;
    g.add(aura);
    return g;
  }

  const p1Mesh = createKnight();
  const p2Mesh = createMage();
  scene.add(p1Mesh);
  scene.add(p2Mesh);

  // Dynamic 3D Glowing Catenary Starlight Tether
  const tetherMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.25,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.92
  });
  let tetherMesh = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([new THREE.Vector3(-2, 0.9, 0), new THREE.Vector3(0, 0.7, 0), new THREE.Vector3(2, 0.9, 0)]),
      16,
      0.09,
      8,
      false
    ),
    tetherMat
  );
  scene.add(tetherMesh);

  // 3 starlight orbs gliding along the tether
  const tetherOrbs = [];
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf6c95d, emissiveIntensity: 1.2 })
    );
    scene.add(o);
    tetherOrbs.push(o);
  }

  // Tether pulse shockwave torus
  const pulseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.1, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xf6c95d, transparent: true, opacity: 0 })
  );
  pulseRing.rotation.x = Math.PI / 2;
  pulseRing.position.y = 0.55;
  scene.add(pulseRing);

  const enemyGroup = new THREE.Group();
  scene.add(enemyGroup);

  const MAX_WAVE = 5;
  let wave = 1;
  let p1 = { x: -2.6, z: 0.8, vx: 0, vz: 0 };
  let p2 = { x: 2.6, z: -0.8, vx: 0, vz: 0 };
  let clickTarget = null;
  let enemies = [];
  let pulseTimer = 0;
  let pulseCooldown = 0;
  let hitStopTimer = 0;
  let scoreNum = 0;
  let stars = 0;
  let knockedTotal = 0;
  let waveCleared = false;

  const raycaster = new THREE.Raycaster();
  const arenaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Strict foe-only #5B357E shadow wisps & Heavy Prism Golem boss
  function createWispMesh(isBoss) {
    const g = new THREE.Group();
    const scale = isBoss ? 2.15 : 1.0;
    const foeMat = new THREE.MeshStandardMaterial({
      color: 0x5b357e,
      emissive: 0x3b1a5e,
      emissiveIntensity: 0.72,
      roughness: 0.28,
      metalness: 0.35
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.56 * scale, isBoss ? 1 : 0), foeMat);
    core.position.y = 0.88 * scale;
    core.castShadow = true;
    g.add(core);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09 * scale, 8, 8), eyeMat);
      eye.position.set(ex * scale, 0.94 * scale, 0.42 * scale);
      g.add(eye);
    }

    const shardCount = isBoss ? 5 : 3;
    const shards = [];
    for (let i = 0; i < shardCount; i++) {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * scale, 0), foeMat);
      g.add(sh);
      shards.push(sh);
    }
    g.userData.shards = shards;
    g.userData.scale = scale;
    return g;
  }

  function clearEnemies() {
    while (enemyGroup.children.length > 0) {
      enemyGroup.remove(enemyGroup.children[0]);
    }
    enemies = [];
  }

  function spawnWave(waveNum) {
    wave = ((waveNum - 1) % MAX_WAVE) + 1;
    clearEnemies();
    waveCleared = false;
    p1 = { x: -2.8, z: 0.9, vx: 0, vz: 0 };
    p2 = { x: 2.8, z: -0.9, vx: 0, vz: 0 };
    clickTarget = null;
    pulseTimer = 0;
    pulseCooldown = 0;

    const counts = [4, 6, 7, 9, 4];
    const n = counts[wave - 1];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + wave * 0.4;
      const r = 4.2 + (i % 2) * 1.4;
      const mesh = createWispMesh(false);
      mesh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      enemyGroup.add(mesh);
      enemies.push({
        mesh,
        x: Math.cos(a) * r,
        y: 0,
        z: Math.sin(a) * r,
        vx: 0,
        vz: 0,
        hp: 1,
        isBoss: false,
        falling: false,
        hitCd: 0
      });
    }

    if (wave === MAX_WAVE) {
      const bossMesh = createWispMesh(true);
      bossMesh.position.set(0, 0, -4.6);
      enemyGroup.add(bossMesh);
      enemies.push({
        mesh: bossMesh,
        x: 0,
        y: 0,
        z: -4.6,
        vx: 0,
        vz: 0,
        hp: 5,
        isBoss: true,
        falling: false,
        hitCd: 0
      });
    }
    updateHud();
  }

  function fireTetherPulse() {
    if (pulseCooldown > 0) return;
    pulseTimer = 0.42;
    pulseCooldown = 0.72;
    const midX = (p1.x + p2.x) * 0.5;
    const midZ = (p1.z + p2.z) * 0.5;
    pulseRing.position.set(midX, 0.55, midZ);
    playSfx(ctx, 'boost');
    bursts.emit(new THREE.Vector3(midX, 0.85, midZ), 0x6ee7f9, 16, 4.8);

    // Shockwave radial push on nearby wisps
    for (const e of enemies) {
      if (e.falling) continue;
      const dx = e.x - midX;
      const dz = e.z - midZ;
      const d = Math.hypot(dx, dz);
      if (d < 5.6) {
        const nx = d > 0.01 ? dx / d : 1;
        const nz = d > 0.01 ? dz / d : 0;
        const impulse = e.isBoss ? 8.5 : 14.5;
        e.vx += nx * impulse;
        e.vz += nz * impulse;
        e.hp -= 1;
        if (e.isBoss && e.hp <= 0) {
          e.vx += nx * 12;
          e.vz += nz * 12;
        }
        hitStopTimer = ctx.getComfort?.() ? 0 : 0.035;
        bursts.emit(new THREE.Vector3(e.x, 1.0, e.z), 0xf6c95d, 10, 4.2);
        playSfx(ctx, 'coin');
      }
    }
  }

  function distPointToSegment(px, pz, ax, az, bx, bz) {
    const abx = bx - ax;
    const abz = bz - az;
    const abLenSq = abx * abx + abz * abz;
    if (abLenSq < 1e-5) return { dist: Math.hypot(px - ax, pz - az), cx: ax, cz: az };
    const t = clamp(((px - ax) * abx + (pz - az) * abz) / abLenSq, 0, 1);
    const cx = ax + abx * t;
    const cz = az + abz * t;
    return { dist: Math.hypot(px - cx, pz - cz), cx, cz };
  }

  function updateHud() {
    const remaining = enemies.filter((e) => !e.falling).length;
    const coopLabel = ctx.getCoop?.() ? '2P Local Co-Op' : '1P + Buddy AI';
    const bossTag = wave === MAX_WAVE ? ' · BOSS: Prism Golem' : '';
    ctx.setHud?.(
      'Wave ' + wave + '/' + MAX_WAVE + ' · Wisps Left: ' + remaining + ' · Score: ' + scoreNum,
      coopLabel + bossTag + ' · Clothesline wisps off the crystal edge!',
      { stage: wave, maxStage: MAX_WAVE, stars, scoreNum }
    );
  }

  spawnWave(1);

  return {
    scene,
    camera,
    renderer,
    reset() {
      spawnWave(wave);
    },
    nextStage() {
      spawnWave(wave + 1);
    },
    onAction(actionId) {
      if (actionId === 'tether-pulse' || actionId === 'Space') {
        fireTetherPulse();
      } else if (actionId === 'next-wave') {
        spawnWave(wave + 1);
      }
    },
    onPointerDown(ndcX, ndcY) {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(arenaPlane, hit)) {
        clickTarget = { x: clamp(hit.x, -7.2, 7.2), z: clamp(hit.z, -7.2, 7.2) };
        // If clicking near an enemy, also fire pulse!
        for (const e of enemies) {
          if (!e.falling && Math.hypot(e.x - hit.x, e.z - hit.z) < 2.4) {
            fireTetherPulse();
            break;
          }
        }
      }
    },
    update(dt, input) {
      if (hitStopTimer > 0) {
        hitStopTimer = Math.max(0, hitStopTimer - dt);
        renderer.render(scene, camera);
        return;
      }

      const t = performance.now() * 0.001;
      const spd = 6.8 * ((ctx.remix && ctx.remix.speed) || 1.0);
      const is2p = Boolean(ctx.getCoop?.());
      starField.rotation.y += dt * 0.025;

      // P1 movement (WASD + stick + gamepad + click-to-move)
      let p1dx = (input.keys.KeyD ? 1 : 0) - (input.keys.KeyA ? 1 : 0);
      let p1dz = (input.keys.KeyS ? 1 : 0) - (input.keys.KeyW ? 1 : 0);
      if (!is2p) {
        p1dx += (input.keys.ArrowRight ? 1 : 0) - (input.keys.ArrowLeft ? 1 : 0);
        p1dz += (input.keys.ArrowDown ? 1 : 0) - (input.keys.ArrowUp ? 1 : 0);
      }
      if (input.stick && (Math.abs(input.stick.x) > 0.08 || Math.abs(input.stick.y) > 0.08)) {
        p1dx = input.stick.x;
        p1dz = -input.stick.y;
      } else if (input.gamepad && input.gamepad.connected && (Math.abs(input.gamepad.lx) > 0.14 || Math.abs(input.gamepad.ly) > 0.14)) {
        p1dx = input.gamepad.lx;
        p1dz = input.gamepad.ly;
      }
      if (Math.hypot(p1dx, p1dz) > 0.08) {
        clickTarget = null;
        const n = Math.hypot(p1dx, p1dz);
        p1.vx = lerp(p1.vx, (p1dx / n) * spd, clamp(dt * 10, 0, 1));
        p1.vz = lerp(p1.vz, (p1dz / n) * spd, clamp(dt * 10, 0, 1));
      } else if (clickTarget) {
        const dx = clickTarget.x - p1.x;
        const dz = clickTarget.z - p1.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          p1.vx = lerp(p1.vx, (dx / d) * spd, clamp(dt * 10, 0, 1));
          p1.vz = lerp(p1.vz, (dz / d) * spd, clamp(dt * 10, 0, 1));
        } else {
          clickTarget = null;
          p1.vx *= 0.8;
          p1.vz *= 0.8;
        }
      } else {
        p1.vx *= Math.pow(0.05, dt);
        p1.vz *= Math.pow(0.05, dt);
      }

      // P2 movement (Arrows in 2P, or smart Buddy AI flanking nearest wisp!)
      if (is2p) {
        const p2dx = (input.keys.ArrowRight ? 1 : 0) - (input.keys.ArrowLeft ? 1 : 0);
        const p2dz = (input.keys.ArrowDown ? 1 : 0) - (input.keys.ArrowUp ? 1 : 0);
        if (Math.hypot(p2dx, p2dz) > 0.05) {
          const n = Math.hypot(p2dx, p2dz);
          p2.vx = lerp(p2.vx, (p2dx / n) * spd, clamp(dt * 10, 0, 1));
          p2.vz = lerp(p2.vz, (p2dz / n) * spd, clamp(dt * 10, 0, 1));
        } else {
          p2.vx *= Math.pow(0.05, dt);
          p2.vz *= Math.pow(0.05, dt);
        }
      } else {
        // Smart Buddy AI: flank opposite the nearest active wisp from P1 so tether slices through it
        let targetE = null;
        let bestD = 999;
        for (const e of enemies) {
          if (e.falling) continue;
          const d = Math.hypot(e.x - p1.x, e.z - p1.z);
          if (d < bestD) {
            bestD = d;
            targetE = e;
          }
        }
        let goalX = -p1.x * 0.65;
        let goalZ = -p1.z * 0.65;
        if (targetE) {
          const dx = targetE.x - p1.x;
          const dz = targetE.z - p1.z;
          const len = Math.max(0.5, Math.hypot(dx, dz));
          goalX = clamp(targetE.x + (dx / len) * 2.4, -6.5, 6.5);
          goalZ = clamp(targetE.z + (dz / len) * 2.4, -6.5, 6.5);
        }
        const bdx = goalX - p2.x;
        const bdz = goalZ - p2.z;
        const bd = Math.hypot(bdx, bdz);
        if (bd > 0.25) {
          p2.vx = lerp(p2.vx, (bdx / bd) * spd * 0.92, clamp(dt * 6, 0, 1));
          p2.vz = lerp(p2.vz, (bdz / bd) * spd * 0.92, clamp(dt * 6, 0, 1));
        }
      }

      p1.x += p1.vx * dt;
      p1.z += p1.vz * dt;
      p2.x += p2.vx * dt;
      p2.z += p2.vz * dt;

      // Keep heroes safely on the crystal platform
      for (const h of [p1, p2]) {
        const r = Math.hypot(h.x, h.z);
        if (r > ARENA_R - 0.95) {
          h.x = (h.x / r) * (ARENA_R - 0.95);
          h.z = (h.z / r) * (ARENA_R - 0.95);
        }
      }

      p1Mesh.position.set(p1.x, Math.abs(Math.sin(t * 7)) * (Math.hypot(p1.vx, p1.vz) > 0.4 ? 0.14 : 0.03), p1.z);
      if (Math.hypot(p1.vx, p1.vz) > 0.3) p1Mesh.rotation.y = Math.atan2(p1.vx, p1.vz);

      p2Mesh.position.set(p2.x, Math.abs(Math.sin(t * 7 + 1.4)) * (Math.hypot(p2.vx, p2.vz) > 0.4 ? 0.14 : 0.03), p2.z);
      if (Math.hypot(p2.vx, p2.vz) > 0.3) p2Mesh.rotation.y = Math.atan2(p2.vx, p2.vz);

      // Update dynamic 3D catenary starlight tether geometry
      const midX = (p1.x + p2.x) * 0.5;
      const midZ = (p1.z + p2.z) * 0.5;
      const dist12 = Math.hypot(p2.x - p1.x, p2.z - p1.z);
      const sag = clamp(0.85 - dist12 * 0.04, 0.25, 0.8) + Math.sin(t * 6) * 0.06;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(p1.x, 0.95, p1.z),
        new THREE.Vector3(lerp(p1.x, midX, 0.5), lerp(0.95, sag, 0.6), lerp(p1.z, midZ, 0.5)),
        new THREE.Vector3(midX, sag, midZ),
        new THREE.Vector3(lerp(p2.x, midX, 0.5), lerp(0.95, sag, 0.6), lerp(p2.z, midZ, 0.5)),
        new THREE.Vector3(p2.x, 0.95, p2.z)
      ]);
      const radius = pulseTimer > 0 ? 0.19 : 0.085;
      const newTube = new THREE.TubeGeometry(curve, 18, radius, 8, false);
      tetherMesh.geometry.dispose();
      tetherMesh.geometry = newTube;
      tetherMat.emissive.setHex(pulseTimer > 0 ? 0xf6c95d : 0x38bdf8);
      tetherMat.emissiveIntensity = pulseTimer > 0 ? 2.1 : 1.15;

      for (let i = 0; i < tetherOrbs.length; i++) {
        const u = (t * 0.45 + i / tetherOrbs.length) % 1;
        tetherOrbs[i].position.copy(curve.getPoint(u));
      }

      if (pulseCooldown > 0) pulseCooldown = Math.max(0, pulseCooldown - dt);
      if (pulseTimer > 0) {
        pulseTimer = Math.max(0, pulseTimer - dt);
        const pNorm = 1 - pulseTimer / 0.42;
        pulseRing.scale.setScalar(0.8 + pNorm * 5.2);
        pulseRing.material.opacity = (1 - pNorm) * 0.85;
      } else {
        pulseRing.material.opacity = 0;
      }

      // Update Shadow Wisps & Tether Clothesline Physics
      let aliveCount = 0;
      for (const e of enemies) {
        if (e.hitCd > 0) e.hitCd = Math.max(0, e.hitCd - dt);
        if (e.falling) {
          e.y -= 13.5 * dt;
          e.x += e.vx * dt;
          e.z += e.vz * dt;
          e.mesh.position.set(e.x, e.y, e.z);
          e.mesh.rotation.x += 4.5 * dt;
          e.mesh.rotation.z += 3.5 * dt;
          e.mesh.visible = e.y > -12;
          continue;
        }
        aliveCount++;

        // Orbit & drift toward center / heroes
        const toCenterX = -e.x * 0.35 + Math.cos(t * 1.4 + e.z) * 1.8;
        const toCenterZ = -e.z * 0.35 + Math.sin(t * 1.4 + e.x) * 1.8;
        const aiSpd = e.isBoss ? 1.8 : 2.3 + wave * 0.22;
        const mag = Math.max(0.1, Math.hypot(toCenterX, toCenterZ));
        e.vx = lerp(e.vx, (toCenterX / mag) * aiSpd, clamp(dt * 1.4, 0, 1));
        e.vz = lerp(e.vz, (toCenterZ / mag) * aiSpd, clamp(dt * 1.4, 0, 1));

        // Tether clothesline collision
        const seg = distPointToSegment(e.x, e.z, p1.x, p1.z, p2.x, p2.z);
        const hitRad = e.isBoss ? 1.25 : 0.78;
        if (seg.dist < hitRad && e.hitCd <= 0) {
          let nx = e.x - seg.cx;
          let nz = e.z - seg.cz;
          const nLen = Math.hypot(nx, nz);
          if (nLen < 0.05) {
            nx = e.x;
            nz = e.z;
          }
          const outLen = Math.max(0.05, Math.hypot(nx, nz));
          nx /= outLen;
          nz /= outLen;

          const knock = e.isBoss ? 9.5 : 15.2;
          e.vx = nx * knock;
          e.vz = nz * knock;
          e.hitCd = 0.28;
          e.hp -= 1;
          scoreNum += e.isBoss ? 120 : 40;
          hitStopTimer = ctx.getComfort?.() ? 0 : 0.035;
          bursts.emit(new THREE.Vector3(e.x, 1.0, e.z), 0x6ee7f9, 12, 4.4);
          playSfx(ctx, 'coin');
          if (e.isBoss && e.hp <= 0) {
            e.vx = nx * 18;
            e.vz = nz * 18;
          }
        }

        e.x += e.vx * dt;
        e.z += e.vz * dt;

        // Check platform edge ring-out!
        if (Math.hypot(e.x, e.z) > ARENA_R + 0.25) {
          e.falling = true;
          knockedTotal++;
          scoreNum += e.isBoss ? 500 : 100;
          bursts.emit(new THREE.Vector3(e.x, 0.5, e.z), 0xf6c95d, 18, 5.2);
          playSfx(ctx, 'chime');
          updateHud();
        }

        e.mesh.position.set(e.x, Math.sin(t * 4 + e.x) * 0.16, e.z);
        e.mesh.rotation.y = t * (e.isBoss ? 1.1 : 2.0);
        const shards = e.mesh.userData.shards || [];
        const sc = e.mesh.userData.scale || 1;
        for (let si = 0; si < shards.length; si++) {
          const sa = t * 3.2 + (si / shards.length) * Math.PI * 2;
          shards[si].position.set(Math.cos(sa) * 0.85 * sc, 0.88 * sc + Math.sin(sa * 2) * 0.15, Math.sin(sa) * 0.85 * sc);
        }
      }

      if (aliveCount === 0 && !waveCleared) {
        waveCleared = true;
        stars = 3;
        scoreNum += 300;
        playSfx(ctx, 'victory');
        updateHud();
        if (typeof ctx.onStageComplete === 'function') {
          ctx.onStageComplete({
            stage: wave,
            maxStage: MAX_WAVE,
            stars,
            scoreNum,
            title: wave === MAX_WAVE ? 'Prism Golem Defeated!' : 'Wave ' + wave + ' Cleared!',
            summary: 'Shadow wisps clotheslined into the starfield (' + knockedTotal + ' total knockouts).'
          });
        }
      }

      bursts.update(dt);
      renderer.render(scene, camera);
    },
    getTelemetry() {
      let targetVec = new THREE.Vector3(0, 0.8, 0);
      for (const e of enemies) {
        if (!e.falling) {
          targetVec.set(e.x, 0.8, e.z);
          break;
        }
      }
      return {
        webgl2: true,
        meshCount: countSceneMeshes(scene),
        stage: wave,
        maxStage: MAX_WAVE,
        stars,
        scoreNum,
        targetScreenPos: projectToNorm(targetVec, camera)
      };
    },
    getStats() {
      return this.getTelemetry();
    },
    dispose() {
      bursts.clear();
      disposeSceneResources(studio);
    }
  };
}

// ============================================================================
// WORLD 7: Math Quarry 3D Bridge Engineer (math_quarry_fractions)
// ============================================================================
function createMathQuarryWorld(ctx) {
  const studio = safeStudio(ctx.canvas, {
    bgHex: 0x1a2844,
    fogHex: 0x1a2844,
    fogDensity: 0.011,
    fov: 44,
    camPos: [0, 8.2, 16.4],
    camLook: [0, 1.4, 0],
    exposure: 1.15
  });
  const { renderer, scene, camera } = studio;
  const bursts = createBurstPool(scene);

  const GAP_FULL = 12.0; // 12 units = 12/12 = 1 whole
  const BRIDGE_START_X = -6.0;
  const BRIDGE_Y = 0.5;

  const FRACTIONS = [
    { id: '1/2', num: 1, den: 2, twelfths: 6, color: 0xf59e0b },
    { id: '1/3', num: 1, den: 3, twelfths: 4, color: 0x38bdf8 },
    { id: '1/4', num: 1, den: 4, twelfths: 3, color: 0x34d399 },
    { id: '1/6', num: 1, den: 6, twelfths: 2, color: 0xa78bfa },
    { id: '1/8', num: 1, den: 8, twelfths: 1.5, color: 0xfb7185 },
    { id: '1/12', num: 1, den: 12, twelfths: 1, color: 0xfbbf24 }
  ];

  const STAGES = [
    { label: '3/4', twelfths: 9, name: 'Canyon Overpass (3/4)' },
    { label: '5/6', twelfths: 10, name: 'Crystal Viaduct (5/6)' },
    { label: '11/12', twelfths: 11, name: 'Grand Quarry Span (11/12)' }
  ];

  // Shimmering quarry gorge river far below
  const river = makeFallbackWater(42, 26, 0x1889a8);
  river.position.set(0, -4.6, 0);
  scene.add(river);

  // Red-rock quarry cliffs (left & right banks)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.82, metalness: 0.05 });
  const rockTopMat = new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.74, metalness: 0.06 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.68, metalness: 0.14 });

  const leftBank = new THREE.Mesh(new THREE.BoxGeometry(10, 6.2, 8.2), rockMat);
  leftBank.position.set(-11.0, -2.55, 0);
  leftBank.receiveShadow = true;
  scene.add(leftBank);

  const leftRoad = new THREE.Mesh(new THREE.BoxGeometry(10, 0.32, 3.6), roadMat);
  leftRoad.position.set(-11.0, BRIDGE_Y + 0.06, 0);
  leftRoad.receiveShadow = true;
  scene.add(leftRoad);

  // Distant layered canyon mesas for rich 3D parallax depth
  for (let i = -2; i <= 2; i++) {
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(6.5 + Math.abs(i) * 1.4, 5.5 + (i % 2) * 2.2, 4.2), rockTopMat);
    mesa.position.set(i * 7.8, 0.4, -10.5 - Math.abs(i) * 1.6);
    scene.add(mesa);
  }

  // Dynamic right abutment (moves inward so open gap equals exact target fraction!)
  const rightBankGroup = new THREE.Group();
  scene.add(rightBankGroup);
  const rightCliff = new THREE.Mesh(new THREE.BoxGeometry(12, 6.2, 8.2), rockMat);
  rightCliff.position.set(6.0, -2.55, 0);
  rightCliff.receiveShadow = true;
  rightBankGroup.add(rightCliff);
  const rightRoad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.32, 3.6), roadMat);
  rightRoad.position.set(6.0, BRIDGE_Y + 0.06, 0);
  rightRoad.receiveShadow = true;
  rightBankGroup.add(rightRoad);
  const finishArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.14, 10, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf6c95d, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.25 })
  );
  finishArch.position.set(1.6, BRIDGE_Y + 0.22, 0);
  rightBankGroup.add(finishArch);

  // Overhead 3D Steel Gantry Crane
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.65 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.75 });
  const craneTowerL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.2, 0.55), steelMat);
  craneTowerL.position.set(-6.8, 4.1, -2.6);
  const craneTowerR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.2, 0.55), steelMat);
  craneTowerR.position.set(6.8, 4.1, -2.6);
  const craneGirder = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.55, 0.7), steelMat);
  craneGirder.position.set(0, 7.9, -2.6);
  [craneTowerL, craneTowerR, craneGirder].forEach((m) => {
    m.castShadow = true;
    scene.add(m);
  });

  const craneTrolley = new THREE.Group();
  craneTrolley.position.set(-4, 7.45, -2.6);
  scene.add(craneTrolley);
  const trolleyBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.9), darkSteelMat);
  craneTrolley.add(trolleyBox);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 8), darkSteelMat);
  cable.position.set(0, -1.9, 1.3);
  cable.rotation.x = 0.62;
  craneTrolley.add(cable);

  // Toggleable Glowing 3D Laser Denominator Ruler (12ths grid + target laser!)
  const rulerGroup = new THREE.Group();
  rulerGroup.visible = true;
  scene.add(rulerGroup);
  const rulerLaserMat = new THREE.MeshBasicMaterial({ color: 0x6ee7f9, transparent: true, opacity: 0.85 });
  const rulerMainBar = new THREE.Mesh(new THREE.BoxGeometry(GAP_FULL, 0.06, 0.06), rulerLaserMat);
  rulerMainBar.position.set(0, BRIDGE_Y + 1.45, 1.85);
  rulerGroup.add(rulerMainBar);
  for (let i = 0; i <= 12; i++) {
    const isMajor = i % 3 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.08 : 0.04, isMajor ? 0.65 : 0.36, 0.06),
      new THREE.MeshBasicMaterial({ color: isMajor ? 0xf6c95d : 0x6ee7f9, transparent: true, opacity: 0.88 })
    );
    tick.position.set(BRIDGE_START_X + i * (GAP_FULL / 12), BRIDGE_Y + 1.45, 1.85);
    rulerGroup.add(tick);
  }
  const targetMarker = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.2, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.9 })
  );
  rulerGroup.add(targetMarker);

  // Chunky 3D Yellow Quarry Dump Truck
  function createTruck() {
    if (Showcase3DCore && typeof Showcase3DCore.buildQuarryDumpTruck3D === 'function') {
      try {
        const t = Showcase3DCore.buildQuarryDumpTruck3D();
        if (t && t.isObject3D) return t;
      } catch (_e) {}
    }
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.38 });
    const cabGlass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 1.35), darkSteelMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    bodyGroup.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.95, 1.24), yellowMat);
    cab.position.set(0.68, 1.15, 0);
    cab.castShadow = true;
    bodyGroup.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 1.02), cabGlass);
    windshield.position.set(1.12, 1.26, 0);
    bodyGroup.add(windshield);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.78, 1.32), yellowMat);
    bed.position.set(-0.48, 1.14, 0);
    bed.castShadow = true;
    bodyGroup.add(bed);

    const cargo = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x0f766e, emissiveIntensity: 0.4, roughness: 0.25 })
    );
    cargo.position.set(-0.48, 1.55, 0);
    bodyGroup.add(cargo);

    const wheels = [];
    const wheelCoords = [
      [-0.75, 0.38, 0.72],
      [-0.75, 0.38, -0.72],
      [0.72, 0.38, 0.72],
      [0.72, 0.38, -0.72]
    ];
    for (const [wx, wy, wz] of wheelCoords) {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), tireMat);
      tire.rotation.x = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 8), rimMat);
      rim.rotation.x = Math.PI / 2;
      wg.add(rim);
      g.add(wg);
      wheels.push(wg);
    }
    g.userData.wheels = wheels;
    g.userData.bodyGroup = bodyGroup;
    return g;
  }

  const truck = createTruck();
  truck.position.set(-8.6, BRIDGE_Y + 0.22, 0);
  scene.add(truck);

  const beamsGroup = new THREE.Group();
  scene.add(beamsGroup);

  let stage = 1;
  let matIdx = 0;
  let placedBeams = [];
  let craneTargetX = BRIDGE_START_X + 1.5;
  let truckState = 'idle'; // 'idle' | 'driving' | 'wobble' | 'reversing' | 'victory'
  let truckX = -8.6;
  let truckWobbleT = 0;
  let feedbackText = 'Select fraction beams to match the quarry gap!';
  let stars = 0;
  let scoreNum = 0;

  function totalTwelfths() {
    let s = 0;
    for (const b of placedBeams) s += b.frac.twelfths;
    return Math.round(s * 100) / 100;
  }

  function formatSumLabel(tw) {
    const whole = Math.round(tw * 2) / 2;
    if (Math.abs(whole - Math.round(whole)) > 0.1) {
      return Math.round(whole * 2) + '/24';
    }
    const n = Math.round(whole);
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(n, 12);
    return n === 0 ? '0' : (n / g) + '/' + (12 / g) + ' (' + n + '/12)';
  }

  function buildBeamMesh(frac) {
    const len = (frac.twelfths / 12) * GAP_FULL;
    const g = new THREE.Group();
    const stone = new THREE.Mesh(
      new THREE.BoxGeometry(len - 0.08, 0.56, 2.75),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.58, metalness: 0.2 })
    );
    stone.castShadow = true;
    stone.receiveShadow = true;
    g.add(stone);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: frac.color,
      emissive: frac.color,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.35
    });
    const topInlay = new THREE.Mesh(new THREE.BoxGeometry(len - 0.26, 0.1, 0.65), crystalMat);
    topInlay.position.y = 0.28;
    g.add(topInlay);

    const sideStrip = new THREE.Mesh(new THREE.BoxGeometry(len - 0.18, 0.2, 2.82), crystalMat);
    g.add(sideStrip);
    return g;
  }

  function loadStage(stageNum) {
    stage = ((stageNum - 1) % STAGES.length) + 1;
    while (beamsGroup.children.length > 0) beamsGroup.remove(beamsGroup.children[0]);
    placedBeams = [];
    truckState = 'idle';
    truckX = -8.6;
    truck.position.set(truckX, BRIDGE_Y + 0.22, 0);
    truck.rotation.set(0, 0, 0);

    const st = STAGES[stage - 1];
    const targetEndX = BRIDGE_START_X + (st.twelfths / 12) * GAP_FULL;
    rightBankGroup.position.set(targetEndX, 0, 0);
    targetMarker.position.set(targetEndX, BRIDGE_Y + 1.1, 1.85);
    craneTargetX = BRIDGE_START_X + 1.5;
    feedbackText = 'Build exact ' + st.label + ' (' + st.twelfths + '/12) span, then Drive Truck!';
    updateHud();
  }

  function addBeamByIndex(idx) {
    if (truckState !== 'idle') return;
    if (placedBeams.length >= 10) {
      playSfx(ctx, 'bump');
      return;
    }
    const frac = FRACTIONS[clamp(idx, 0, FRACTIONS.length - 1)];
    const curTw = totalTwelfths();
    const startX = BRIDGE_START_X + (curTw / 12) * GAP_FULL;
    const len = (frac.twelfths / 12) * GAP_FULL;
    const mesh = buildBeamMesh(frac);
    const centerX = startX + len * 0.5;
    mesh.position.set(centerX, BRIDGE_Y + 4.2, 0);
    beamsGroup.add(mesh);

    placedBeams.push({
      frac,
      mesh,
      targetY: BRIDGE_Y - 0.08,
      centerX,
      endX: startX + len
    });
    craneTargetX = centerX;
    scoreNum += 10;
    playSfx(ctx, 'marimbaNote', placedBeams.length % 8);
    bursts.emit(new THREE.Vector3(centerX, BRIDGE_Y + 0.5, 0), frac.color, 8, 2.8);
    feedbackText = 'Added ' + frac.id + ' · Bridge = ' + formatSumLabel(totalTwelfths());
    updateHud();
  }

  function undoBeam() {
    if (truckState !== 'idle') return;
    const last = placedBeams.pop();
    if (!last) {
      playSfx(ctx, 'bump');
      return;
    }
    beamsGroup.remove(last.mesh);
    playSfx(ctx, 'chime');
    feedbackText = 'Removed ' + last.frac.id + ' · Bridge = ' + formatSumLabel(totalTwelfths());
    updateHud();
  }

  function driveTruck() {
    if (truckState !== 'idle') return;
    truckState = 'driving';
    truckWobbleT = 0;
    playSfx(ctx, 'boost');
    updateHud();
  }

  function updateHud() {
    const st = STAGES[stage - 1];
    ctx.setHud?.(
      'Stage ' + stage + '/3: Target ' + st.label + ' · Built: ' + formatSumLabel(totalTwelfths()) + ' · Score: ' + scoreNum,
      feedbackText,
      { stage, maxStage: STAGES.length, stars, scoreNum }
    );
  }

  loadStage(1);

  return {
    scene,
    camera,
    renderer,
    reset() {
      loadStage(stage);
    },
    nextStage() {
      loadStage(stage + 1);
    },
    setMaterial(idx) {
      matIdx = clamp(idx, 0, FRACTIONS.length - 1);
      addBeamByIndex(matIdx);
    },
    onAction(actionId) {
      if (actionId === 'drive-truck' || actionId === 'Space' || actionId === 'Enter') {
        driveTruck();
      } else if (actionId === 'toggle-ruler' || actionId === 'KeyH') {
        rulerGroup.visible = !rulerGroup.visible;
        playSfx(ctx, 'chime');
      } else if (actionId === 'undo-beam' || actionId === 'KeyZ' || actionId === 'KeyQ') {
        undoBeam();
      } else if (actionId && actionId.startsWith('Digit')) {
        const d = parseInt(actionId.replace('Digit', ''), 10) - 1;
        if (d >= 0 && d < FRACTIONS.length) addBeamByIndex(d);
      }
    },
    onPointerDown(_ndcX, _ndcY) {
      const st = STAGES[stage - 1];
      const curTw = totalTwelfths();
      if (Math.abs(curTw - st.twelfths) < 0.01) {
        driveTruck();
      } else {
        addBeamByIndex(matIdx);
      }
    },
    update(dt, _input) {
      const t = performance.now() * 0.001;
      craneTrolley.position.x = lerp(craneTrolley.position.x, clamp(craneTargetX, -5.8, 5.8), clamp(dt * 4.5, 0, 1));

      // Drop beams smoothly from crane
      for (const b of placedBeams) {
        b.mesh.position.y = lerp(b.mesh.position.y, b.targetY, clamp(dt * 8.5, 0, 1));
      }

      const st = STAGES[stage - 1];
      const curTw = totalTwelfths();
      const targetEndX = BRIDGE_START_X + (st.twelfths / 12) * GAP_FULL;
      const builtEndX = BRIDGE_START_X + (curTw / 12) * GAP_FULL;

      const spinWheels = (vel) => {
        const wheels = truck.userData.wheels || [];
        for (const w of wheels) w.rotation.z -= vel * dt * 2.2;
      };

      if (truckState === 'driving') {
        const vel = 5.8;
        truckX += vel * dt;
        spinWheels(vel);
        const body = truck.userData.bodyGroup;
        if (body) body.position.y = Math.sin(t * 22) * 0.05;

        const exactMatch = Math.abs(curTw - st.twelfths) < 0.05;
        if (!exactMatch && curTw < st.twelfths && truckX >= builtEndX - 0.55) {
          truckState = 'wobble';
          truckWobbleT = 0.9;
          const diff = st.twelfths - curTw;
          feedbackText = 'Too short by ' + formatSumLabel(diff) + '! Reversing safely...';
          playSfx(ctx, 'bump');
          updateHud();
        } else if (!exactMatch && curTw > st.twelfths && truckX >= targetEndX - 0.85) {
          truckState = 'wobble';
          truckWobbleT = 0.9;
          const diff = curTw - st.twelfths;
          feedbackText = 'Overflow by ' + formatSumLabel(diff) + '! Undo a beam & retry.';
          playSfx(ctx, 'bump');
          updateHud();
        } else if (exactMatch && truckX >= targetEndX + 2.4) {
          truckState = 'victory';
          stars = rulerGroup.visible ? 2 : 3;
          if (placedBeams.length <= 4) stars = 3;
          scoreNum += 300;
          feedbackText = 'Exact ' + st.label + ' Bridge! Truck delivered crystal cargo!';
          bursts.emit(new THREE.Vector3(truckX, BRIDGE_Y + 2.0, 0), 0xf6c95d, 28, 5.5);
          playSfx(ctx, 'victory');
          updateHud();
          if (typeof ctx.onStageComplete === 'function') {
            ctx.onStageComplete({
              stage,
              maxStage: STAGES.length,
              stars,
              scoreNum,
              title: st.name + ' Verified!',
              summary: 'Exact sum ' + st.label + ' engineered with ' + placedBeams.length + ' beams.'
            });
          }
        }
      } else if (truckState === 'wobble') {
        truckWobbleT -= dt;
        truck.rotation.z = Math.sin(truckWobbleT * 20) * 0.22;
        if (truckWobbleT <= 0) {
          truck.rotation.z = 0;
          truckState = 'reversing';
        }
      } else if (truckState === 'reversing') {
        const vel = -6.8;
        truckX += vel * dt;
        spinWheels(vel);
        if (truckX <= -8.6) {
          truckX = -8.6;
          truckState = 'idle';
        }
      }

      truck.position.x = truckX;
      bursts.update(dt);
      renderer.render(scene, camera);
    },
    getTelemetry() {
      const targetVec = new THREE.Vector3(BRIDGE_START_X + 3.0, BRIDGE_Y + 0.5, 0);
      return {
        webgl2: true,
        meshCount: countSceneMeshes(scene),
        stage,
        maxStage: STAGES.length,
        stars,
        scoreNum,
        targetScreenPos: projectToNorm(targetVec, camera)
      };
    },
    getStats() {
      return this.getTelemetry();
    },
    dispose() {
      bursts.clear();
      disposeSceneResources(studio);
    }
  };
}

// ============================================================================
// WORLD 8: Reef & Meadow 3D Living Ecosystem (biology_food_web_lab)
// ============================================================================
function createBiologyFoodWebWorld(ctx) {
  const studio = safeStudio(ctx.canvas, {
    bgHex: 0x0a1c2e,
    fogHex: 0x0a1c2e,
    fogDensity: 0.015,
    fov: 45,
    camPos: [0, 7.6, 15.2],
    camLook: [0, 1.8, 0],
    exposure: 1.15
  });
  const { renderer, scene, camera, sun, hemi } = studio;
  const bursts = createBurstPool(scene);

  const TANK_W = 12.0;
  const TANK_H = 6.2;
  const TANK_D = 7.2;

  // Walnut/Slate Diorama Plinth Base
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(TANK_W + 0.9, 1.0, TANK_D + 0.9),
    new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.65, metalness: 0.15 })
  );
  plinth.position.y = -0.5;
  plinth.receiveShadow = true;
  scene.add(plinth);

  // Sculpted Seabed / Meadow Floor (morphs color between coral sand & lush oak meadow)
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd9c28b, roughness: 0.85, metalness: 0.04 });
  const seabedGeo = new THREE.PlaneGeometry(TANK_W - 0.2, TANK_D - 0.2, 20, 14);
  seabedGeo.rotateX(-Math.PI / 2);
  const posAttr = seabedGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, 0.25 + Math.sin(x * 0.65) * 0.22 + Math.cos(z * 0.75) * 0.18);
  }
  seabedGeo.computeVertexNormals();
  const seabed = new THREE.Mesh(seabedGeo, floorMat);
  seabed.receiveShadow = true;
  scene.add(seabed);

  // Glass-walled 3D Terrarium Frame (brass corner pillars + translucent glass walls)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.3, metalness: 0.78 });
  const pillarCoords = [
    [-TANK_W * 0.5, -TANK_D * 0.5],
    [TANK_W * 0.5, -TANK_D * 0.5],
    [-TANK_W * 0.5, TANK_D * 0.5],
    [TANK_W * 0.5, TANK_D * 0.5]
  ];
  for (const [px, pz] of pillarCoords) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, TANK_H, 10), frameMat);
    post.position.set(px, TANK_H * 0.5, pz);
    scene.add(post);
  }
  const topRimF = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 0.24, 0.14, 0.16), frameMat);
  topRimF.position.set(0, TANK_H, TANK_D * 0.5);
  const topRimB = topRimF.clone();
  topRimB.position.z = -TANK_D * 0.5;
  const topRimL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, TANK_D + 0.24), frameMat);
  topRimL.position.set(-TANK_W * 0.5, TANK_H, 0);
  const topRimR = topRimL.clone();
  topRimR.position.x = TANK_W * 0.5;
  scene.add(topRimF, topRimB, topRimL, topRimR);

  // Subtle back & side glass panes (transparent, never opaque!)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.11,
    depthWrite: false
  });
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(TANK_W, TANK_H), glassMat);
  backGlass.position.set(0, TANK_H * 0.5, -TANK_D * 0.5);
  scene.add(backGlass);

  // Water surface cap
  const waterSurface = makeFallbackWater(TANK_W - 0.2, TANK_D - 0.2, 0x22d3ee);
  waterSurface.position.y = TANK_H - 0.25;
  waterSurface.material.opacity = 0.28;
  scene.add(waterSurface);

  // Animated Caustic Light Rays (additive translucent 3D shafts)
  const rays = [];
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x99f6e4,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 5; i++) {
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.05, TANK_H - 0.4, 10, 1, true), rayMat);
    ray.position.set(-4.0 + i * 2.0, TANK_H * 0.5, -0.6 + (i % 2) * 1.2);
    ray.rotation.z = -0.18;
    scene.add(ray);
    rays.push(ray);
  }

  // Swaying 3D Kelp / Meadow Wildflower Clusters
  const floraGroup = new THREE.Group();
  scene.add(floraGroup);
  const floraStems = [];
  const kelpMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.48, metalness: 0.08 });
  const leafTipMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x065f46, emissiveIntensity: 0.25, roughness: 0.4 });
  for (let i = 0; i < 16; i++) {
    const fx = -4.8 + (i % 8) * 1.38 + ((i % 3) - 1) * 0.2;
    const fz = -2.2 + Math.floor(i / 8) * 3.8 + Math.sin(i) * 0.5;
    const stemGroup = new THREE.Group();
    stemGroup.position.set(fx, 0.22, fz);
    for (let seg = 0; seg < 4; seg++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.08), seg === 3 ? leafTipMat : kelpMat);
      frond.position.set(0, 0.36 + seg * 0.65, 0);
      frond.rotation.y = seg * 0.7;
      stemGroup.add(frond);
    }
    floraGroup.add(stemGroup);
    floraStems.push({ group: stemGroup, phase: i * 0.65 });
  }

  // Boids 3D Clownfish (Herbivores)
  function createFishMesh() {
    if (Showcase3DCore && typeof Showcase3DCore.buildClownfish3D === 'function') {
      try {
        const f = Showcase3DCore.buildClownfish3D();
        if (f && f.isObject3D) return f;
      } catch (_e) {}
    }
    const g = new THREE.Group();
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.15 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), orangeMat);
    body.scale.set(0.72, 0.85, 1.55);
    g.add(body);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.11, 10), whiteMat);
    stripe.rotation.x = Math.PI / 2;
    g.add(stripe);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 6), orangeMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.45;
    g.add(tail);
    g.userData.tail = tail;
    return g;
  }

  // 3D Swimming Sea Turtles (Apex Consumers)
  function createTurtleMesh() {
    if (Showcase3DCore && typeof Showcase3DCore.buildSeaTurtle3D === 'function') {
      try {
        const t = Showcase3DCore.buildSeaTurtle3D();
        if (t && t.isObject3D) return t;
      } catch (_e) {}
    }
    const g = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.38, metalness: 0.2 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.5 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 10), shellMat);
    shell.scale.set(0.95, 0.45, 1.25);
    shell.castShadow = true;
    g.add(shell);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), skinMat);
    head.position.set(0, 0.02, 0.72);
    g.add(head);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.26), skinMat);
    fl.position.set(-0.62, -0.04, 0.26);
    const fr = fl.clone();
    fr.position.x = 0.62;
    g.add(fl, fr);
    g.userData.fl = fl;
    g.userData.fr = fr;
    return g;
  }

  const fishBoids = [];
  for (let i = 0; i < 14; i++) {
    const m = createFishMesh();
    scene.add(m);
    fishBoids.push({
      mesh: m,
      pos: new THREE.Vector3((Math.random() - 0.5) * 9, 1.4 + Math.random() * 3.4, (Math.random() - 0.5) * 4.8),
      vel: new THREE.Vector3((Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 2.5),
      phase: Math.random() * 6.28
    });
  }

  const turtles = [];
  for (let i = 0; i < 4; i++) {
    const m = createTurtleMesh();
    scene.add(m);
    turtles.push({
      mesh: m,
      angle: (i / 4) * Math.PI * 2,
      radiusX: 3.4 + (i % 2) * 1.1,
      radiusZ: 1.8 + (i % 2) * 0.6,
      yBase: 2.8 + (i % 3) * 0.85,
      speed: 0.42 + i * 0.07
    });
  }

  // Live 3D Trophic Population Bar Columns on Front Plinth
  const barMats = [
    new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 })
  ];
  const barMeshes = [];
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.0, 0.35), barMats[i]);
    bar.position.set(-2.2 + i * 2.2, 0.2, TANK_D * 0.5 + 0.32);
    scene.add(bar);
    barMeshes.push(bar);
  }

  const MISSIONS = [
    { name: 'Kelp Recovery', targetSec: 6.0, initSun: 0.32, initNut: 0.38, initP: 26, initH: 22, initA: 12, pRange: [48, 92], hRange: [24, 70], aRange: [10, 50] },
    { name: 'Bloom Balance', targetSec: 8.0, initSun: 0.92, initNut: 0.92, initP: 88, initH: 18, initA: 12, pRange: [38, 76], hRange: [26, 65], aRange: [12, 48] },
    { name: 'Peak Equilibrium', targetSec: 10.0, initSun: 0.45, initNut: 0.85, initP: 34, initH: 58, initA: 10, pRange: [40, 76], hRange: [28, 62], aRange: [14, 46] }
  ];

  let stage = 1;
  let biome = 'reef'; // 'reef' | 'meadow'
  let sunlight = 0.65;
  let nutrients = 0.62;
  let producers = 55;
  let herbivores = 36;
  let apex = 20;
  let holdTimer = 0;
  let stageDone = false;
  let stars = 0;
  let scoreNum = 0;

  const raycaster = new THREE.Raycaster();
  const midPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  function applyBiomeVisuals() {
    if (biome === 'reef') {
      scene.background.setHex(0x0a1c2e);
      if (scene.fog) scene.fog.color.setHex(0x0a1c2e);
      floorMat.color.setHex(0xd9c28b);
      kelpMat.color.setHex(0x10b981);
      leafTipMat.color.setHex(0x34d399);
      waterSurface.visible = true;
      rayMat.color.setHex(0x99f6e4);
    } else {
      scene.background.setHex(0x172b28);
      if (scene.fog) scene.fog.color.setHex(0x172b28);
      floorMat.color.setHex(0x4d7c46);
      kelpMat.color.setHex(0x65a30d);
      leafTipMat.color.setHex(0xfacc15);
      waterSurface.visible = false;
      rayMat.color.setHex(0xfef08a);
    }
  }

  function loadMission(stageNum) {
    stage = ((stageNum - 1) % MISSIONS.length) + 1;
    const m = MISSIONS[stage - 1];
    sunlight = m.initSun;
    nutrients = m.initNut;
    producers = m.initP;
    herbivores = m.initH;
    apex = m.initA;
    holdTimer = 0;
    stageDone = false;
    applyBiomeVisuals();
    updateHud();
  }

  function updateHud() {
    const m = MISSIONS[stage - 1];
    const bLabel = biome === 'reef' ? 'Coral Reef' : 'Oak Meadow';
    ctx.setHud?.(
      'Mission ' + stage + '/3: ' + m.name + ' · Balance: ' + holdTimer.toFixed(1) + '/' + m.targetSec.toFixed(0) + 's · Score: ' + scoreNum,
      bLabel + ' · Sun ' + Math.round(sunlight * 100) + '% · Nut ' + Math.round(nutrients * 100) + '% · P:' + Math.round(producers) + ' H:' + Math.round(herbivores) + ' A:' + Math.round(apex),
      { stage, maxStage: MISSIONS.length, stars, scoreNum }
    );
  }

  loadMission(1);

  return {
    scene,
    camera,
    renderer,
    reset() {
      loadMission(stage);
    },
    nextStage() {
      loadMission(stage + 1);
    },
    onAction(actionId) {
      if (actionId === 'sun-up') {
        sunlight = clamp(sunlight + 0.12, 0.1, 1.0);
        playSfx(ctx, 'chime');
      } else if (actionId === 'sun-down') {
        sunlight = clamp(sunlight - 0.12, 0.1, 1.0);
        playSfx(ctx, 'putt');
      } else if (actionId === 'nutrient-up' || actionId === 'Space') {
        nutrients = clamp(nutrients + 0.12, 0.1, 1.0);
        producers = clamp(producers + 4, 8, 98);
        bursts.emit(new THREE.Vector3(0, 2.8, 0), 0x34d399, 10, 2.6);
        playSfx(ctx, 'coin');
      } else if (actionId === 'morph-biome' || actionId === 'KeyQ') {
        biome = biome === 'reef' ? 'meadow' : 'reef';
        applyBiomeVisuals();
        bursts.emit(new THREE.Vector3(0, 3.0, 0), biome === 'reef' ? 0x38bdf8 : 0xfacc15, 16, 3.8);
        playSfx(ctx, 'boost');
      }
      updateHud();
    },
    onPointerDown(ndcX, ndcY) {
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(midPlane, hit)) {
        const pt = new THREE.Vector3(clamp(hit.x, -5, 5), clamp(hit.y, 1, 5), 0);
        // Smart ecological nudge toward healthy midpoint on click
        sunlight = lerp(sunlight, 0.68, 0.25);
        nutrients = lerp(nutrients, 0.62, 0.25);
        producers = clamp(lerp(producers, 62, 0.22), 10, 95);
        herbivores = clamp(lerp(herbivores, 40, 0.18), 8, 85);
        apex = clamp(lerp(apex, 24, 0.16), 6, 70);
        scoreNum += 15;
        bursts.emit(pt, 0x5eead4, 12, 3.0);
        playSfx(ctx, 'marimbaNote', Math.floor(Math.random() * 8));
        updateHud();
      }
    },
    update(dt, input) {
      const t = performance.now() * 0.001;
      // Continuous keyboard/stick tuning
      const ax = input.ax || 0;
      const ay = input.ay || 0;
      if (Math.abs(ax) > 0.1) sunlight = clamp(sunlight + ax * dt * 0.38, 0.1, 1.0);
      if (Math.abs(ay) > 0.1) nutrients = clamp(nutrients + ay * dt * 0.38, 0.1, 1.0);

      // Update lighting intensity with sunlight slider
      if (sun) sun.intensity = 0.65 + sunlight * 1.15;
      if (hemi) hemi.intensity = 0.45 + sunlight * 0.6;
      rayMat.opacity = 0.04 + sunlight * 0.14;

      // Real-time Lotka-Volterra Trophic ODE (smoothly damped with safe floors)
      const simDt = dt * 1.45;
      const dP = (0.72 * sunlight * nutrients * producers * (1 - producers / 104)) - (0.0062 * producers * herbivores) + (sunlight * nutrients * 2.4);
      const dH = (0.0056 * producers * herbivores) - (0.14 * herbivores) - (0.0068 * herbivores * apex);
      const dA = (0.0046 * herbivores * apex) - (0.11 * apex);
      producers = clamp(producers + dP * simDt, 8, 98);
      herbivores = clamp(herbivores + dH * simDt, 8, 92);
      apex = clamp(apex + dA * simDt, 6, 75);

      // Check Mission Equilibrium Window
      const m = MISSIONS[stage - 1];
      const inBand =
        producers >= m.pRange[0] && producers <= m.pRange[1] &&
        herbivores >= m.hRange[0] && herbivores <= m.hRange[1] &&
        apex >= m.aRange[0] && apex <= m.aRange[1];

      if (inBand && !stageDone) {
        holdTimer += dt;
        scoreNum += Math.round(dt * 30);
        if (holdTimer >= m.targetSec) {
          stageDone = true;
          stars = 3;
          scoreNum += 350;
          bursts.emit(new THREE.Vector3(0, 3.2, 0), 0xf6c95d, 26, 4.8);
          playSfx(ctx, 'victory');
          if (typeof ctx.onStageComplete === 'function') {
            ctx.onStageComplete({
              stage,
              maxStage: MISSIONS.length,
              stars,
              scoreNum,
              title: m.name + ' Restored!',
              summary: 'Sustained 3-tier trophic equilibrium for ' + m.targetSec.toFixed(0) + 's in the ' + (biome === 'reef' ? 'Coral Reef' : 'Oak Meadow') + '.'
            });
          }
        }
      } else if (!stageDone) {
        holdTimer = Math.max(0, holdTimer - dt * 0.35);
      }

      // Animate swaying kelp / wildflowers scaled by producer biomass
      const floraScale = 0.45 + (producers / 100) * 1.15;
      for (const f of floraStems) {
        f.group.scale.set(1, floraScale, 1);
        f.group.rotation.z = Math.sin(t * 2.1 + f.phase) * 0.14;
        f.group.rotation.x = Math.cos(t * 1.6 + f.phase) * 0.08;
      }

      // Animate caustic rays
      for (let i = 0; i < rays.length; i++) {
        rays[i].rotation.z = -0.18 + Math.sin(t * 0.9 + i) * 0.06;
      }

      // Boids Flocking for 3D Clownfish (visible count tracks herbivore population)
      const visibleFish = Math.max(3, Math.round((herbivores / 100) * fishBoids.length));
      for (let i = 0; i < fishBoids.length; i++) {
        const b = fishBoids[i];
        b.mesh.visible = i < visibleFish;
        if (!b.mesh.visible) continue;

        let sepX = 0, sepY = 0, sepZ = 0;
        let cohX = 0, cohY = 0, cohZ = 0;
        let aliX = 0, aliY = 0, aliZ = 0;
        let neighbors = 0;

        for (let j = 0; j < visibleFish; j++) {
          if (i === j) continue;
          const o = fishBoids[j];
          const dx = b.pos.x - o.pos.x;
          const dy = b.pos.y - o.pos.y;
          const dz = b.pos.z - o.pos.z;
          const d = Math.hypot(dx, dy, dz);
          if (d > 0.01 && d < 2.6) {
            neighbors++;
            cohX += o.pos.x;
            cohY += o.pos.y;
            cohZ += o.pos.z;
            aliX += o.vel.x;
            aliY += o.vel.y;
            aliZ += o.vel.z;
            if (d < 1.05) {
              sepX += dx / d;
              sepY += dy / d;
              sepZ += dz / d;
            }
          }
        }

        if (neighbors > 0) {
          b.vel.x += ((cohX / neighbors - b.pos.x) * 0.45 + (aliX / neighbors - b.vel.x) * 0.35 + sepX * 2.2) * dt;
          b.vel.y += ((cohY / neighbors - b.pos.y) * 0.45 + (aliY / neighbors - b.vel.y) * 0.35 + sepY * 2.2) * dt;
          b.vel.z += ((cohZ / neighbors - b.pos.z) * 0.45 + (aliZ / neighbors - b.vel.z) * 0.35 + sepZ * 2.2) * dt;
        }

        // Tank boundary steering
        if (b.pos.x > 4.8) b.vel.x -= 4.5 * dt;
        if (b.pos.x < -4.8) b.vel.x += 4.5 * dt;
        if (b.pos.y > 4.9) b.vel.y -= 4.0 * dt;
        if (b.pos.y < 1.2) b.vel.y += 4.0 * dt;
        if (b.pos.z > 2.6) b.vel.z -= 4.5 * dt;
        if (b.pos.z < -2.6) b.vel.z += 4.5 * dt;

        const vLen = b.vel.length();
        if (vLen > 0.01) {
          b.vel.multiplyScalar(clamp(vLen, 1.4, 3.0) / vLen);
        }
        b.pos.addScaledVector(b.vel, dt);
        b.mesh.position.copy(b.pos);
        b.mesh.lookAt(b.pos.clone().add(b.vel));
        if (b.mesh.userData.tail) {
          b.mesh.userData.tail.rotation.y = Math.sin(t * 14 + b.phase) * 0.38;
        }
      }

      // Swimming 3D Sea Turtles (visible count tracks apex population)
      const visibleTurtles = Math.max(1, Math.round((apex / 60) * turtles.length));
      for (let i = 0; i < turtles.length; i++) {
        const tu = turtles[i];
        tu.mesh.visible = i < visibleTurtles;
        if (!tu.mesh.visible) continue;
        tu.angle += tu.speed * dt;
        const nx = Math.cos(tu.angle) * tu.radiusX;
        const nz = Math.sin(tu.angle) * tu.radiusZ;
        const ny = tu.yBase + Math.sin(t * 1.4 + i) * 0.25;
        const nextX = Math.cos(tu.angle + 0.08) * tu.radiusX;
        const nextZ = Math.sin(tu.angle + 0.08) * tu.radiusZ;
        tu.mesh.position.set(nx, ny, nz);
        tu.mesh.lookAt(nextX, ny, nextZ);
        const flap = Math.sin(t * 3.5 + i) * 0.35;
        if (tu.mesh.userData.fl) tu.mesh.userData.fl.rotation.z = flap;
        if (tu.mesh.userData.fr) tu.mesh.userData.fr.rotation.z = -flap;
      }

      // Update live 3D population gauge bars
      const vals = [producers / 100, herbivores / 100, apex / 100];
      for (let i = 0; i < 3; i++) {
        const h = Math.max(0.12, vals[i] * 2.2);
        barMeshes[i].scale.y = h;
        barMeshes[i].position.y = h * 0.5 - 0.15;
      }

      updateHud();
      bursts.update(dt);
      renderer.render(scene, camera);
    },
    getTelemetry() {
      return {
        webgl2: true,
        meshCount: countSceneMeshes(scene),
        stage,
        maxStage: MISSIONS.length,
        stars,
        scoreNum,
        targetScreenPos: projectToNorm(new THREE.Vector3(0, 2.8, 0), camera)
      };
    },
    getStats() {
      return this.getTelemetry();
    },
    dispose() {
      bursts.clear();
      disposeSceneResources(studio);
    }
  };
}

export const WORLDS_PACK_B = [
  {
    slug: 'clockwork_domino_foundry',
    aliases: [],
    title: 'Clockwork Domino & Marble Foundry 3D',
    shortTitle: 'Clockwork Domino 3D',
    category: '3D Physics Contraption',
    engine: 'three-webgl2',
    players: '1P · Click / Keys / Seed Share',
    controlsHint: 'Click workbench or WASD+Space place · 1-3 piece · Enter topple',
    materials: [
      { id: 'domino', label: 'Domino', color: '#f59e0b' },
      { id: 'spring', label: 'Spring', color: '#38bdf8' },
      { id: 'ramp', label: 'Ramp', color: '#a855f7' }
    ],
    actions: [
      { id: 'run-chain', label: '▶ Topple!' },
      { id: 'next-puzzle', label: 'Next Blueprint' },
      { id: 'undo-piece', label: 'Undo' }
    ],
    create: createClockworkDominoWorld
  },
  {
    slug: 'starlight_coop_joust',
    aliases: [],
    title: 'Starlight Tether Co-Op Arena 3D',
    shortTitle: 'Starlight Tether 3D',
    category: '3D Co-Op Arena',
    engine: 'three-webgl2',
    players: '1P + Buddy AI / 2P Co-Op · Gamepad',
    controlsHint: 'P1 WASD · P2 Arrows (2P) or Buddy AI · Space Tether Pulse',
    actions: [
      { id: 'tether-pulse', label: '⚡ Tether Pulse' },
      { id: 'next-wave', label: 'Next Wave' }
    ],
    create: createStarlightTetherWorld
  },
  {
    slug: 'math_quarry_fractions',
    aliases: [],
    title: 'Math Quarry 3D Bridge Engineer',
    shortTitle: 'Math Quarry 3D',
    category: '3D STEM Engineering',
    engine: 'three-webgl2',
    players: '1P · Grades 2-6 Math',
    controlsHint: 'Click fraction pill or 1-6 add · H Laser Ruler · Space Drive',
    materials: [
      { id: '1/2', label: '1/2', color: '#f59e0b' },
      { id: '1/3', label: '1/3', color: '#38bdf8' },
      { id: '1/4', label: '1/4', color: '#34d399' },
      { id: '1/6', label: '1/6', color: '#a78bfa' },
      { id: '1/8', label: '1/8', color: '#fb7185' },
      { id: '1/12', label: '1/12', color: '#fbbf24' }
    ],
    actions: [
      { id: 'drive-truck', label: '🚚 Drive Truck!' },
      { id: 'toggle-ruler', label: 'Laser Ruler (H)' },
      { id: 'undo-beam', label: 'Undo Beam' }
    ],
    create: createMathQuarryWorld
  },
  {
    slug: 'biology_food_web_lab',
    aliases: [],
    title: 'Reef & Meadow 3D Living Ecosystem',
    shortTitle: 'Reef & Meadow 3D',
    category: '3D Living Ecosystem',
    engine: 'three-webgl2',
    players: '1P · Grades 3-8 Ecology',
    controlsHint: 'Arrows Sun/Nutrients · Click seed · Q Morph Reef ↔ Meadow',
    actions: [
      { id: 'sun-up', label: 'Sun +' },
      { id: 'sun-down', label: 'Sun -' },
      { id: 'nutrient-up', label: 'Nutrients +' },
      { id: 'morph-biome', label: 'Reef ↔ Meadow' }
    ],
    create: createBiologyFoodWebWorld
  }
];
