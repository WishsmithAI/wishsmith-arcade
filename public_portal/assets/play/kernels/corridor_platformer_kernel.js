// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Flagship #2 (G07): Bramble Warp Hub PS1/PS2 3D Corridor Platformer Kernel
// 5-World x 5-Portal Circular Warp Room Hub (25 Deterministic Levels), 120 Hz Fixed-Substep
// Platforming Physics, Catmull-Rom Spline Camera Rails, Multi-Phase Bosses, Smashable Crate FSMs,
// Diegetic Zero-Text Onboarding, Dynamic Mercy Assist, 3D HRTF Spatial Audio, and Zero-Leak Pooling.

import { THREE, Showcase3DCore } from '../showcase_3d_engine.js';
import {
  PLATFORMER_ABI,
  FIXED_DT,
  evalCatmullRom3D,
  buildPlatformer25LevelCampaign,
  clamp,
  lerp,
  DIEGETIC_ONBOARDING_V1,
  MERCY_ASSIST_POLICY_V1,
  PS2_CHAPTER_ATMOSPHERE_PRESETS,
  interpolateAtmospherePreset,
  evaluateHubNpcDialogue
} from './campaign_cartridge_abi_v1.js';
import { initRapier3D, resolveSweptCapsuleAabbs } from './rapier3d_runtime.js';
import { createConsoleJuiceBus, createActionFrameWindow } from './console_juice_bus.js';
import { createSpatialAudioBus } from './spatial_audio_bus.js';
import {
  HERO60_URLS,
  createSmartGlbTracker,
  createPs2PixelAtlas
} from './ps2_asset_loader.js';
import {
  applyEraPipeline,
  ERA_IDS,
  ERA_PROFILES,
  ACCESS_TIERS,
  ACCESS_BADGES
} from './era_pipeline_router.js';
import { createChronoFeelController, attachChronoFeelStageVisuals } from './chrono_feel_v1.js';
import { getChronoFeelSpec } from './feel/index.js';

const SLUG = 'bramble_warp_hub_ps1';
const STORAGE_KEY = 'wishsmith_mc_' + SLUG;
const MAX_PLATFORMS = 20;
const MAX_CRATES = 32;
const MAX_FRUITS = 64;
const MAX_HAZARDS = 16;
const MAX_SCENERY = 24;
const MAX_WEATHER = 180;
const HUB_RADIUS = 10.6;
const PORTAL_RING_RADIUS = 7.2;

// ============================================================================
// 1. Clean-Room Nearest-Neighbor PS1/PS2 Procedural Texture Generators (Created Once)
// ============================================================================

function makePixelTexture(size, drawFn) {
  if (typeof document === 'undefined') {
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 180; data[i + 1] = 140; data[i + 2] = 90; data[i + 3] = 255;
    }
    const tex = new THREE.DataTexture(data, size, size);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildCrateTextures() {
  return {
    wood: createPs2PixelAtlas('crate_wood'),
    fruit: createPs2PixelAtlas('crate_fruit'),
    bounce: createPs2PixelAtlas('crate_bounce'),
    fuse_3s: createPs2PixelAtlas('crate_tnt'),
    checkpoint: createPs2PixelAtlas('crate_checkpoint'),
    iron: createPs2PixelAtlas('crate_iron')
  };
}

function buildStoneFloorTexture() {
  return createPs2PixelAtlas('voxel_terrain_sheet');
}

function buildHubFloorTexture() {
  return createPs2PixelAtlas('warp_stone');
}

function buildDropShadowTexture() {
  return makePixelTexture(64, (g, s) => {
    g.clearRect(0, 0, s, s);
    const cx = s / 2;
    // Crisp high-contrast PS1 platformer foot shadow with subtle golden depth ring
    const grad = g.createRadialGradient(cx, cx, 4, cx, cx, s * 0.46);
    grad.addColorStop(0, 'rgba(5, 8, 18, 0.94)');
    grad.addColorStop(0.68, 'rgba(8, 12, 24, 0.84)');
    grad.addColorStop(0.86, 'rgba(250, 204, 21, 0.42)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cx, s * 0.46, 0, Math.PI * 2);
    g.fill();
  });
}

function buildStageBadgeTextures() {
  const labels = ['1', '2', '3', '4', 'BOSS'];
  const colors = ['#38bdf8', '#4ade80', '#f59e0b', '#c084fc', '#fb7185'];
  return labels.map((lbl, idx) =>
    makePixelTexture(64, (g, s) => {
      g.fillStyle = '#0f172a';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = colors[idx];
      g.lineWidth = 5;
      g.strokeRect(4, 4, s - 8, s - 8);
      g.fillStyle = '#f8fafc';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = idx === 4 ? '900 18px monospace' : '900 34px monospace';
      g.fillText(lbl, s / 2, s / 2 + 2);
    })
  );
}

function buildDiegeticGlyphTextures() {
  // Zero prose walls: 3 crisp visual symbol glyphs for Level 1-1 Beats 1, 2, 3
  // Beat 1: Spin vortex icon, Beat 2: Jump arc + shadow circle icon, Beat 3: Spin + Bounce arrow icon
  const beat1 = makePixelTexture(64, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(15, 23, 42, 0.82)';
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 4;
    g.beginPath(); g.arc(32, 32, 22, 0.2, Math.PI * 1.65); g.stroke();
    g.fillStyle = '#fde047';
    g.beginPath(); g.moveTo(50, 14); g.lineTo(57, 26); g.lineTo(43, 24); g.closePath(); g.fill();
    g.fillStyle = '#f97316';
    g.fillRect(24, 24, 16, 16);
  });

  const beat2 = makePixelTexture(64, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(15, 23, 42, 0.82)';
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fde047';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(12, 42);
    g.quadraticCurveTo(32, 8, 52, 42);
    g.stroke();
    g.fillStyle = '#0f172a';
    g.strokeStyle = '#facc15';
    g.lineWidth = 3;
    g.beginPath(); g.ellipse(48, 46, 9, 4, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  });

  const beat3 = makePixelTexture(64, (g, s) => {
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(15, 23, 42, 0.82)';
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fb923c';
    g.fillRect(20, 34, 24, 16);
    g.fillStyle = '#fef08a';
    g.beginPath();
    g.moveTo(32, 10); g.lineTo(46, 26); g.lineTo(37, 26); g.lineTo(37, 36);
    g.lineTo(27, 36); g.lineTo(27, 26); g.lineTo(18, 26);
    g.closePath();
    g.fill();
  });

  return [beat1, beat2, beat3];
}

// ============================================================================
// 2. PS1 Vertex-Snap Shader Hook (Zero Recompile Uniform Toggle)
// ============================================================================

function applyPsxVertexSnap(material, psxUniforms) {
  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    shader.uniforms.uPsxSnap = psxUniforms.uPsxSnap;
    shader.uniforms.uPsxRes = psxUniforms.uPsxRes;
    shader.vertexShader =
      'uniform float uPsxSnap;\nuniform vec2 uPsxRes;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        if (uPsxSnap > 0.5) {
          vec4 psxPos = gl_Position;
          float invW = 1.0 / max(0.0001, psxPos.w);
          psxPos.xyz *= invW;
          psxPos.xy = floor(uPsxRes * psxPos.xy + 0.5) / uPsxRes;
          psxPos.xyz *= gl_Position.w;
          gl_Position = psxPos;
        }
        `
      );
  };
  material.customProgramCacheKey = () => 'wishsmith_psx_snap_v1';
  return material;
}

// ============================================================================
// 3. Low-Poly PS1/PS2 Articulated Hero, Warp Guide NPC, & Multi-Phase Boss Rigs
// ============================================================================

function buildPs1HeroRig(psxUniforms) {
  const root = new THREE.Group();
  const squashPivot = new THREE.Group();
  root.add(squashPivot);

  const furMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62, flatShading: true }),
    psxUniforms
  );
  const creamMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72, flatShading: true }),
    psxUniforms
  );
  const scarfMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.48, emissive: 0x083344, emissiveIntensity: 0.25, flatShading: true }),
    psxUniforms
  );
  const bootMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, flatShading: true }),
    psxUniforms
  );
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.62;
  squashPivot.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.38), furMat);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.12), creamMat);
  belly.position.set(0, -0.02, 0.17);
  bodyPivot.add(belly);

  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 7), scarfMat);
  scarf.position.set(0, 0.3, 0);
  bodyPivot.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.48), scarfMat);
  scarfTail.position.set(0.08, 0.24, -0.34);
  bodyPivot.add(scarfTail);

  const head = new THREE.Group();
  head.position.set(0, 0.58, 0.04);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.48), furMat);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 5), creamMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.06, 0.32);
  head.add(snout);

  const earGeo = new THREE.ConeGeometry(0.13, 0.38, 4);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(-0.2, 0.36, -0.04);
  earL.rotation.z = 0.24;
  const earR = new THREE.Mesh(earGeo, furMat);
  earR.position.set(0.2, 0.36, -0.04);
  earR.rotation.z = -0.24;
  head.add(earL, earR);

  const eyeGeo = new THREE.BoxGeometry(0.08, 0.1, 0.06);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.14, 0.05, 0.23);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.14, 0.05, 0.23);
  head.add(eyeL, eyeR);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.1, -0.2);
  bodyPivot.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.66, 6), furMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.08, -0.26);
  const tailTip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), creamMat);
  tailTip.position.set(0, 0.18, -0.54);
  tailPivot.add(tail, tailTip);

  const armGeo = new THREE.BoxGeometry(0.16, 0.42, 0.16);
  const armL = new THREE.Group();
  armL.position.set(-0.36, 0.2, 0);
  const armLMesh = new THREE.Mesh(armGeo, furMat);
  armLMesh.position.y = -0.18;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.36, 0.2, 0);
  const armRMesh = new THREE.Mesh(armGeo, furMat);
  armRMesh.position.y = -0.18;
  armR.add(armRMesh);
  bodyPivot.add(armR);

  const legGeo = new THREE.BoxGeometry(0.19, 0.36, 0.22);
  const bootGeo = new THREE.BoxGeometry(0.22, 0.14, 0.32);
  const makeLeg = (sx) => {
    const leg = new THREE.Group();
    leg.position.set(sx, 0.36, 0);
    const lMesh = new THREE.Mesh(legGeo, furMat);
    lMesh.position.y = -0.16;
    const bMesh = new THREE.Mesh(bootGeo, bootMat);
    bMesh.position.set(0, -0.3, 0.06);
    leg.add(lMesh, bMesh);
    squashPivot.add(leg);
    return leg;
  };
  const legL = makeLeg(-0.16);
  const legR = makeLeg(0.16);

  // Spin Attack Whirlwind Vortex Mesh (toggled visible during active spin window)
  const vortexGroup = new THREE.Group();
  vortexGroup.position.y = 0.66;
  vortexGroup.visible = false;
  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const vortexRingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const vortexCone = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.44, 0.92, 10, 1, true), vortexMat);
  const vortexRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.06, 6, 16), vortexRingMat);
  vortexRing1.rotation.x = Math.PI / 2;
  vortexRing1.position.y = 0.18;
  const vortexRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 6, 14), vortexRingMat);
  vortexRing2.rotation.x = Math.PI / 2;
  vortexRing2.position.y = -0.2;
  vortexGroup.add(vortexCone, vortexRing1, vortexRing2);
  root.add(vortexGroup);

  root.userData.parts = { squashPivot, bodyPivot, head, scarfTail, tailPivot, armL, armR, legL, legR, vortexGroup, torso };
  root.animate = (t, horizSpeed, airborne, spinning, sliding, squashY) => {
    const stride = clamp(horizSpeed / PLATFORMER_ABI.RUN_SPEED, 0, 1.3);
    const freq = 13.5;
    if (spinning) {
      squashPivot.rotation.y += 0.68;
      armL.rotation.z = -1.35;
      armR.rotation.z = 1.35;
      legL.rotation.x = 0.2;
      legR.rotation.x = -0.2;
      vortexGroup.visible = true;
      vortexGroup.rotation.y = t * 22;
      vortexGroup.scale.setScalar(0.95 + Math.sin(t * 36) * 0.08);
    } else {
      squashPivot.rotation.y = lerp(squashPivot.rotation.y, 0, 0.35);
      vortexGroup.visible = false;
      if (sliding) {
        bodyPivot.rotation.x = 0.72;
        bodyPivot.position.y = 0.42;
        armL.rotation.z = -0.4;
        armR.rotation.z = 0.4;
        legL.rotation.x = -0.95;
        legR.rotation.x = 0.65;
      } else if (airborne) {
        bodyPivot.rotation.x = 0.14;
        bodyPivot.position.y = 0.64;
        armL.rotation.z = -0.85;
        armR.rotation.z = 0.85;
        armL.rotation.x = -0.45;
        armR.rotation.x = -0.45;
        legL.rotation.x = 0.55;
        legR.rotation.x = -0.35;
      } else {
        bodyPivot.rotation.x = stride * 0.18;
        bodyPivot.position.y = 0.62 + Math.abs(Math.sin(t * freq)) * 0.07 * stride;
        armL.rotation.z = -0.14;
        armR.rotation.z = 0.14;
        armL.rotation.x = Math.sin(t * freq) * 0.85 * stride;
        armR.rotation.x = -Math.sin(t * freq) * 0.85 * stride;
        legL.rotation.x = -Math.sin(t * freq) * 0.92 * stride;
        legR.rotation.x = Math.sin(t * freq) * 0.92 * stride;
      }
    }
    scarfTail.rotation.x = Math.sin(t * 8.5) * 0.18 + stride * 0.25;
    tailPivot.rotation.y = Math.sin(t * (5.2 + stride * 7.0)) * 0.38;
    const sy = clamp(squashY, 0.72, 1.35);
    const sxz = 1 / Math.sqrt(sy);
    squashPivot.scale.set(sxz, sy, sxz);
  };
  return root;
}

function buildWarpGuideNpc(psxUniforms, warpTex) {
  const grp = new THREE.Group();
  const robeMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0x4338ca, map: warpTex || null, roughness: 0.7, flatShading: true }),
    psxUniforms
  );
  const trimMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, emissive: 0x451a03, emissiveIntensity: 0.28, flatShading: true }),
    psxUniforms
  );
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2,
    roughness: 0.25
  });

  const fallbackGroup = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.25, 7), robeMat);
  robe.position.y = 0.62;
  robe.castShadow = true;
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), trimMat);
  head.position.y = 1.42;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.56, 6), robeMat);
  hat.position.y = 1.84;
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 5), trimMat);
  staff.position.set(0.56, 0.9, 0.12);
  fallbackGroup.add(robe, head, hat, staff);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lanternMat);
  lantern.position.set(0.56, 1.82, 0.18);
  grp.add(fallbackGroup, lantern);
  grp.userData.lantern = lantern;
  grp.userData.fallbackGroup = fallbackGroup;
  return grp;
}

function buildMultiPhaseBossRig(psxUniforms, bossRuneTex) {
  const grp = new THREE.Group();
  const armorMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0x64748b, map: bossRuneTex || null, roughness: 0.45, metalness: 0.42, flatShading: true }),
    psxUniforms
  );
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    flatShading: true
  });
  const crownMat = applyPsxVertexSnap(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, map: bossRuneTex || null, roughness: 0.35, metalness: 0.55, flatShading: true }),
    psxUniforms
  );

  const fallbackGroup = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), armorMat);
  torso.position.y = 1.7;
  torso.castShadow = true;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), coreMat);
  core.position.set(0, 1.75, 1.05);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.48, 6), crownMat);
  crown.position.y = 3.05;

  const armGeo = new THREE.BoxGeometry(0.68, 1.65, 0.68);
  const armL = new THREE.Group();
  armL.position.set(-1.62, 2.0, 0);
  const armLMesh = new THREE.Mesh(armGeo, armorMat);
  armLMesh.position.y = -0.65;
  armLMesh.castShadow = true;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(1.62, 2.0, 0);
  const armRMesh = new THREE.Mesh(armGeo, armorMat);
  armRMesh.position.y = -0.65;
  armRMesh.castShadow = true;
  armR.add(armRMesh);
  fallbackGroup.add(torso, core, crown, armL, armR);

  // Telegraph & shockwave rings (reused zero-alloc)
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.35, 24), telegraphMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.08;

  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 28), shockMat);
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.y = 0.14;

  const worldSlots = [];
  for (let w = 0; w < 5; w++) {
    const slot = new THREE.Group();
    slot.visible = false;
    slot.userData = { loaded: false, meshes: [] };
    grp.add(slot);
    worldSlots.push(slot);
  }

  grp.add(fallbackGroup, telegraphRing, shockRing);
  grp.userData = {
    torso, core, crown, armL, armR, armorMat, coreMat, crownMat,
    telegraphRing, telegraphMat, shockRing, shockMat,
    fallbackGroup, worldSlots, activeWorldIdx: 0
  };
  return grp;
}

// ============================================================================
// 4. PS1/PS2 Stylized Animated Water Plane (WaterWaveAmp-Driven)
// ============================================================================

function buildPresetWaterPlane() {
  const geo = new THREE.PlaneGeometry(240, 240, 28, 28);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uWaveAmp: { value: 0.14 },
    uDeep: { value: new THREE.Color(0x0c4a6e) },
    uShallow: { value: new THREE.Color(0x0ea5e9) }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      uniform float uWaveAmp;
      varying float vWave;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.16 + uTime * 1.9) * cos(p.z * 0.14 - uTime * 1.4) * uWaveAmp;
        p.y += w;
        vWave = clamp(w / max(0.05, uWaveAmp) * 0.5 + 0.5, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      varying float vWave;
      void main() {
        vec3 col = mix(uDeep, uShallow, vWave);
        gl_FragColor = vec4(col, 0.88);
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -4.6;
  mesh.userData.uniforms = uniforms;
  return mesh;
}

// ============================================================================
// 5. Flagship #2 World Cartridge Export: WORLD_BRAMBLE_WARP_HUB_PS1
// ============================================================================

export const WORLD_BRAMBLE_WARP_HUB_PS1 = {
  slug: SLUG,
  genreId: 'G07',
  aliases: ['bramble_warp_hub', 'corridor_platformer_ps1', 'bramble_platformer_3d'],
  title: 'Bramble Warp-Hub Odyssey',
  shortTitle: 'Bramble Odyssey',
  eraId: ERA_IDS.ERA_II,
  eraLabel: ERA_PROFILES[ERA_IDS.ERA_II].label,
  accessTier: ACCESS_TIERS.FREE_FOREVER,
  accessBadge: ACCESS_BADGES.FREE_FOREVER,
  category: '3D Platformer · 25 Levels',
  engine: 'three-webgl2',
  players: '1P · Keys / Gamepad / Click',
  controlsHint: 'WASD/Arrows move · Space jump · X/J/Shift/Click spin · C+Space slide-jump · Enter warp · H hub',
  actions: [
    { id: 'return-hub', label: '🏛 Warp Hub' },
    { id: 'next-world', label: '🌍 World W1→W5' },
    { id: 'psx-shader', label: '📺 Retro Vertex Snap' },
    { id: 'hardcore-relic', label: '🏆 Hardcore Relic' },
    { id: 'toggle-lang', label: 'EN / ES' }
  ],

  create(ctx) {
    const campaign = buildPlatformer25LevelCampaign(2026);
    const initialPreset = PS2_CHAPTER_ATMOSPHERE_PRESETS.platformer[0];

    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 52,
      fogColor: initialPreset.fogColor,
      fogDensity: 0.0045,
      skyTop: initialPreset.skyGradient[0],
      skyMid: initialPreset.skyGradient[1],
      skyBot: initialPreset.skyGradient[2],
      shadowExtent: 30,
      exposure: 1.1
    });
    if (studio.sun) studio.sun.castShadow = false;
    if (studio.renderer) {
      studio.renderer.shadowMap.enabled = false;
      studio.renderer.setPixelRatio(1);
    }

    let elapsed = 0;
    let comfortMode = Boolean(typeof ctx.getComfort === 'function' ? ctx.getComfort() : ctx.comfortMode);
    let lang = 'en';
    let psxShaderOn = false;
    let hardcoreRelic = false;
    let rapierStatus = { backend: 'deterministic_swept_cpu', wasmReady: false, bytes: 0 };

    // Non-blocking Rapier3D WASM verification (Frame 0 uses synchronous swept-capsule physics)
    initRapier3D().then((res) => {
      if (res) rapierStatus = res;
    }).catch(() => {});

    // Persistent Memory Card state
    const saveState = {
      version: 1,
      slug: SLUG,
      activeWorld: 1,
      fruits: 0,
      lives: 5,
      crystals: {},
      crateGems: {},
      relics: {},
      bossesDefeated: 0,
      closeCalls: 0,
      lastEvent: '',
      hardcoreRelic: false,
      lastCheckpoint: null
    };

    function applyLoadedSave(loaded) {
      if (!loaded || typeof loaded !== 'object') return;
      if (typeof loaded.activeWorld === 'number') saveState.activeWorld = clamp(Math.floor(loaded.activeWorld), 1, 5);
      if (typeof loaded.fruits === 'number') saveState.fruits = Math.max(0, Math.floor(loaded.fruits));
      if (typeof loaded.lives === 'number') saveState.lives = clamp(Math.floor(loaded.lives), 1, 99);
      if (loaded.crystals && typeof loaded.crystals === 'object') saveState.crystals = { ...loaded.crystals };
      if (loaded.crateGems && typeof loaded.crateGems === 'object') saveState.crateGems = { ...loaded.crateGems };
      if (loaded.relics && typeof loaded.relics === 'object') saveState.relics = { ...loaded.relics };
      if (typeof loaded.bossesDefeated === 'number') saveState.bossesDefeated = clamp(Math.floor(loaded.bossesDefeated), 0, 5);
      if (typeof loaded.closeCalls === 'number') saveState.closeCalls = Math.max(0, Math.floor(loaded.closeCalls));
      if (typeof loaded.lastEvent === 'string') saveState.lastEvent = loaded.lastEvent;
      if (typeof loaded.hardcoreRelic === 'boolean') {
        saveState.hardcoreRelic = loaded.hardcoreRelic;
        hardcoreRelic = loaded.hardcoreRelic;
      }
    }

    function loadMemoryCard() {
      try {
        if (ctx.memoryCard && typeof ctx.memoryCard.loadCampaignState === 'function') {
          const maybe = ctx.memoryCard.loadCampaignState(SLUG);
          if (maybe && typeof maybe.then === 'function') {
            maybe.then((data) => {
              applyLoadedSave(data);
              refreshHubVisuals();
            }).catch(() => {});
          } else {
            applyLoadedSave(maybe);
          }
          return;
        }
      } catch (_e) {}
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) applyLoadedSave(JSON.parse(raw));
        }
      } catch (_e) {}
    }

    function saveMemoryCard() {
      saveState.hardcoreRelic = hardcoreRelic;
      const payload = {
        ...saveState,
        crystals: { ...saveState.crystals },
        crateGems: { ...saveState.crateGems },
        relics: { ...saveState.relics },
        updatedAt: Date.now()
      };
      try {
        if (ctx.memoryCard && typeof ctx.memoryCard.saveCampaignState === 'function') {
          ctx.memoryCard.saveCampaignState(SLUG, payload);
        }
      } catch (_e) {}
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (_e) {}
    }

    // Fallback when WebGL2 is unavailable
    if (!studio.isWebGL2) {
      loadMemoryCard();
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Bramble Warp Hub 3D', 'WebGL2 unavailable — 2.5D Warp Room preview (25 Levels)', elapsed);
          ctx.onHud?.({
            score: `Crystals ${Object.keys(saveState.crystals).length}/25`,
            sub: '2.5D Fallback',
            stage: saveState.activeWorld,
            maxStage: 25,
            stars: 0,
            victory: false
          });
        },
        getStats: () => ({
          webgl2: false,
          meshCount: 0,
          stage: saveState.activeWorld,
          maxStage: 25,
          stars: 0,
          scoreNum: 0,
          geometries: 0,
          textures: 0,
          calls: 0,
          triangles: 0
        }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, raycaster, sun, skyDome, spawnBurst, updateParticles } = studio;

    // Replace Exp2 fog with PS2 exact near/far linear fog driven by PS2_CHAPTER_ATMOSPHERE_PRESETS
    scene.fog = new THREE.Fog(initialPreset.fogColor, initialPreset.fogNearFar[0], initialPreset.fogNearFar[1]);

    // Shared Section-10 Console Juice Bus & 3D Spatial Audio Bus
    const juice = createConsoleJuiceBus({ baseFov: 52, maxBoostFovKick: 8, maxShakeRad: 0.048, calmMode: comfortMode });
    const spatialAudio = createSpatialAudioBus({ calmMode: comfortMode });
    const debrisPool = juice.createPooledDebrisBurst(THREE, scene, 96);
    const ribbonTrail = juice.createRibbonTrail(THREE, scene, 0x7dd3fc, 16);

    // Startup -> Active -> Cancelable Recovery action frame windows
    const spinWindow = createActionFrameWindow({ startupMs: 40, activeMs: 220, recoveryMs: 60, cancelAfterMs: 35 });
    const slideWindow = createActionFrameWindow({ startupMs: 30, activeMs: 280, recoveryMs: 90, cancelAfterMs: 40 });

    // Shared PS1 Vertex-Snap Uniforms (0 = crisp PS2, 1 = authentic PS1 320x240 vertex snap)
    const psxUniforms = {
      uPsxSnap: { value: 0.0 },
      uPsxRes: { value: new THREE.Vector2(320, 240) }
    };

    // ========================================================================
    // 6. One-Time Asset Allocation (Zero Allocations Across 20+ Level Loads!)
    // ========================================================================
    const glbTracker = createSmartGlbTracker();
    const crateTextures = buildCrateTextures();
    const stoneFloorTex = buildStoneFloorTexture();
    const hubFloorTex = buildHubFloorTexture();
    hubFloorTex.repeat.set(4, 4);
    const bossRuneTex = createPs2PixelAtlas('boss_rune');
    const dropShadowTex = buildDropShadowTexture();
    const stageBadgeTextures = buildStageBadgeTextures();
    const diegeticGlyphTextures = buildDiegeticGlyphTextures();

    const extraTexturesToDispose = [
      crateTextures.wood,
      crateTextures.fruit,
      crateTextures.bounce,
      crateTextures.fuse_3s,
      crateTextures.checkpoint,
      crateTextures.iron,
      stoneFloorTex,
      hubFloorTex,
      bossRuneTex,
      dropShadowTex,
      ...stageBadgeTextures,
      ...diegeticGlyphTextures
    ];

    // Water plane (visible in levels, driven by preset.waterWaveAmp)
    const waterPlane = buildPresetWaterPlane();
    scene.add(waterPlane);

    // Weather Particle System (reused across all 5 chapters: clear / snow / spores / rain)
    const weatherPos = new Float32Array(MAX_WEATHER * 3);
    const weatherSeed = new Float32Array(MAX_WEATHER);
    for (let i = 0; i < MAX_WEATHER; i++) {
      weatherPos[i * 3] = ((i * 37) % 100 - 50) * 0.55;
      weatherPos[i * 3 + 1] = ((i * 53) % 100) * 0.24;
      weatherPos[i * 3 + 2] = ((i * 71) % 100 - 50) * 0.55;
      weatherSeed[i] = (i * 0.6180339) % 1;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPos, 3));
    const weatherMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    scene.add(weatherPoints);

    // Hero Rig + Hero-60 Lantern Fox Smart GLB + Always-Visible Circular Contact Drop Shadow
    const hero = buildPs1HeroRig(psxUniforms);
    scene.add(hero);
    glbTracker.attach(hero, HERO60_URLS.lantern_fox, {
      targetHeight: 1.48,
      psxSnap: psxUniforms,
      mountParent: hero.userData.parts.squashPivot,
      fallbackNodes: [hero.userData.parts.bodyPivot, hero.userData.parts.legL, hero.userData.parts.legR]
    });

    const dropShadowGeo = new THREE.PlaneGeometry(1.18, 1.18);
    dropShadowGeo.rotateX(-Math.PI / 2);
    const dropShadowMat = new THREE.MeshBasicMaterial({
      map: dropShadowTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const dropShadowMesh = new THREE.Mesh(dropShadowGeo, dropShadowMat);
    dropShadowMesh.renderOrder = 3;
    scene.add(dropShadowMesh);

    // Aku-style Dynamic Mercy Assist Guardian Mask (orbits hero when Mercy Shield > 0)
    const rescueMaskGroup = new THREE.Group();
    const maskWoodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, map: crateTextures.wood, emissive: 0x78350f, emissiveIntensity: 0.4, flatShading: true });
    const maskFeatherMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, map: bossRuneTex, emissive: 0xca8a04, emissiveIntensity: 0.7, flatShading: true });
    const maskFace = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.14), maskWoodMat);
    const maskFeather1 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), maskFeatherMat);
    maskFeather1.position.set(-0.1, 0.3, 0); maskFeather1.rotation.z = 0.25;
    const maskFeather2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), maskFeatherMat);
    maskFeather2.position.set(0.02, 0.34, 0);
    const maskFeather3 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), maskFeatherMat);
    maskFeather3.position.set(0.13, 0.29, 0); maskFeather3.rotation.z = -0.25;
    rescueMaskGroup.add(maskFace, maskFeather1, maskFeather2, maskFeather3);
    rescueMaskGroup.visible = false;
    scene.add(rescueMaskGroup);

    // Mercy Assist Glowing Jump-Arc Guide Line (pre-allocated 24-vertex BufferGeometry)
    const ARC_PTS = 24;
    const jumpArcPositions = new Float32Array(ARC_PTS * 3);
    const jumpArcGeo = new THREE.BufferGeometry();
    jumpArcGeo.setAttribute('position', new THREE.BufferAttribute(jumpArcPositions, 3));
    const jumpArcMat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 });
    const jumpArcLine = new THREE.Line(jumpArcGeo, jumpArcMat);
    jumpArcLine.visible = false;
    jumpArcLine.frustumCulled = false;
    scene.add(jumpArcLine);

    // Diegetic Level 1-1 Zero-Text Onboarding Signifier (pre-allocated)
    const onboardingGroup = new THREE.Group();
    const onboardingMat = new THREE.SpriteMaterial({
      map: diegeticGlyphTextures[0],
      transparent: true,
      opacity: 0.95,
      depthTest: false
    });
    const onboardingSprite = new THREE.Sprite(onboardingMat);
    onboardingSprite.scale.set(1.5, 1.5, 1);
    const onboardingBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const onboardingBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.52, 2.2, 8, 1, true), onboardingBeamMat);
    onboardingBeam.position.y = -1.1;
    onboardingGroup.add(onboardingSprite, onboardingBeam);
    onboardingGroup.visible = false;
    scene.add(onboardingGroup);

    // ========================================================================
    // 7. Circular 3D PS1 Warp Room Hub (5 Portals + World Selector + Guide NPC)
    // ========================================================================
    const hubGroup = new THREE.Group();
    scene.add(hubGroup);

    const hubFloorMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ map: hubFloorTex, color: 0xcbd5e1, roughness: 0.78, flatShading: true }),
      psxUniforms
    );
    const hubFloor = new THREE.Mesh(new THREE.CylinderGeometry(HUB_RADIUS, HUB_RADIUS + 1.2, 1.2, 24), hubFloorMat);
    hubFloor.position.y = -0.6;
    hubFloor.receiveShadow = true;
    hubGroup.add(hubFloor);

    const hubRimMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, map: hubFloorTex, roughness: 0.72, flatShading: true }),
      psxUniforms
    );
    const hubCenterDais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.08, 12), hubRimMat);
    hubCenterDais.position.y = 0.04;
    hubCenterDais.receiveShadow = true;
    hubGroup.add(hubCenterDais);

    const worldCrystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      map: bossRuneTex,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.25,
      flatShading: true
    });
    const worldCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), worldCrystalMat);
    worldCrystal.position.set(0, 2.6, 0);
    hubGroup.add(worldCrystal);

    // 8 Stone Temple Columns + Upper Carved Cornice Ring around Hub perimeter
    const hubPillarGeo = new THREE.CylinderGeometry(0.46, 0.58, 5.4, 7);
    const hubPillarsInst = new THREE.InstancedMesh(hubPillarGeo, hubRimMat, 8);
    const tmpDummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      tmpDummy.position.set(Math.cos(ang) * (HUB_RADIUS - 0.65), 2.7, Math.sin(ang) * (HUB_RADIUS - 0.65));
      tmpDummy.rotation.set(0, ang, 0);
      tmpDummy.scale.set(1, 1, 1);
      tmpDummy.updateMatrix();
      hubPillarsInst.setMatrixAt(i, tmpDummy.matrix);
    }
    hubPillarsInst.castShadow = true;
    hubPillarsInst.receiveShadow = true;
    hubGroup.add(hubPillarsInst);

    const hubCornice = new THREE.Mesh(
      new THREE.TorusGeometry(HUB_RADIUS - 0.65, 0.34, 6, 32),
      hubRimMat
    );
    hubCornice.rotation.x = Math.PI / 2;
    hubCornice.position.y = 5.35;
    hubGroup.add(hubCornice);

    const hubOuterWall = new THREE.Mesh(
      new THREE.CylinderGeometry(HUB_RADIUS + 0.15, HUB_RADIUS + 0.35, 1.35, 24, 1, true),
      hubRimMat
    );
    hubOuterWall.position.y = 0.65;
    hubGroup.add(hubOuterWall);

    // 5 World Chamber Selector Pads (W1..W5) arranged on the south side of the central dais
    const worldPads = [];
    const worldPadGeo = new THREE.CylinderGeometry(0.62, 0.7, 0.08, 8);
    for (let w = 0; w < 5; w++) {
      const ang = Math.PI * 0.22 + (w / 4) * Math.PI * 0.56;
      const wx = Math.cos(ang) * 4.05;
      const wz = Math.sin(ang) * 4.05;
      const mat = new THREE.MeshStandardMaterial({
        color: PLATFORMER_ABI.WORLDS[w].palette.accent,
        map: bossRuneTex,
        emissive: PLATFORMER_ABI.WORLDS[w].palette.accent,
        emissiveIntensity: 0.28,
        roughness: 0.4,
        flatShading: true
      });
      const pad = new THREE.Mesh(worldPadGeo, mat);
      pad.position.set(wx, 0.04, wz);
      pad.userData = { worldPadIndex: w + 1 };
      hubGroup.add(pad);
      worldPads.push({ world: w + 1, x: wx, z: wz, mesh: pad, mat });
    }

    // 5 Glowing Warp Portal Pedestals (4 Stages + 1 Boss Chamber) arranged in a grand northern arc
    const warpPortals = [];
    const pedestalGeo = new THREE.CylinderGeometry(1.18, 1.38, 0.32, 10);
    const archGeo = new THREE.TorusGeometry(1.16, 0.14, 7, 16, Math.PI);
    const swirlGeo = new THREE.CircleGeometry(1.02, 14);
    const badgeGeo = new THREE.PlaneGeometry(0.86, 0.86);
    const trophyGeo = new THREE.OctahedronGeometry(0.18, 0);

    for (let s = 0; s < 5; s++) {
      // Semicircle from West-North (-150 deg) to East-North (-30 deg)
      const ang = -Math.PI * 0.85 + (s / 4) * Math.PI * 0.7;
      const px = Math.cos(ang) * PORTAL_RING_RADIUS;
      const pz = Math.sin(ang) * PORTAL_RING_RADIUS;
      const pGroup = new THREE.Group();
      pGroup.position.set(px, 0, pz);
      pGroup.lookAt(0, 0, 0);

      const baseMat = applyPsxVertexSnap(
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, map: hubFloorTex, roughness: 0.65, flatShading: true }),
        psxUniforms
      );
      const base = new THREE.Mesh(pedestalGeo, baseMat);
      base.position.y = 0.16;
      base.receiveShadow = true;

      const archMat = new THREE.MeshStandardMaterial({
        color: s === 4 ? 0xfb7185 : 0x38bdf8,
        map: bossRuneTex,
        emissive: s === 4 ? 0x9f1239 : 0x0369a1,
        emissiveIntensity: 0.55,
        roughness: 0.3,
        flatShading: true
      });
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.y = 1.15;

      const swirlMat = new THREE.MeshBasicMaterial({
        color: s === 4 ? 0xf43f5e : 0x38bdf8,
        map: bossRuneTex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide
      });
      const swirl = new THREE.Mesh(swirlGeo, swirlMat);
      swirl.position.y = 1.25;

      const badgeMat = new THREE.MeshBasicMaterial({ map: stageBadgeTextures[s], side: THREE.DoubleSide });
      const badge = new THREE.Mesh(badgeGeo, badgeMat);
      badge.position.y = 2.68;

      // Trophy indicator crystals above pedestal (Crystal / Crate-Gem / Relic)
      const crystalMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, map: bossRuneTex, emissive: 0xa21caf, emissiveIntensity: 0.85, flatShading: true });
      const gemMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, map: bossRuneTex, emissive: 0x15803d, emissiveIntensity: 0.85, flatShading: true });
      const relicMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, map: bossRuneTex, emissive: 0xca8a04, emissiveIntensity: 0.85, flatShading: true });
      const tCrystal = new THREE.Mesh(trophyGeo, crystalMat); tCrystal.position.set(-0.55, 3.32, 0);
      const tGem = new THREE.Mesh(trophyGeo, gemMat); tGem.position.set(0, 3.45, 0);
      const tRelic = new THREE.Mesh(trophyGeo, relicMat); tRelic.position.set(0.55, 3.32, 0);

      base.userData = { portalStageIdx: s };
      swirl.userData = { portalStageIdx: s };
      badge.userData = { portalStageIdx: s };

      pGroup.add(base, arch, swirl, badge, tCrystal, tGem, tRelic);
      if (s === 0 || s === 4) {
        glbTracker.attach(pGroup, HERO60_URLS.crystal_arch, {
          targetHeight: s === 4 ? 3.25 : 2.95,
          yOffset: 0.25,
          psxSnap: psxUniforms,
          fallbackNodes: [arch]
        });
      }
      hubGroup.add(pGroup);
      warpPortals.push({
        stageIdx: s,
        x: px,
        z: pz,
        group: pGroup,
        base,
        archMat,
        swirl,
        swirlMat,
        badge,
        tCrystal,
        tGem,
        tRelic
      });
    }

    // Warp-Room Guide Hub NPC ("Lantern Keeper" — Hero-60 Wise Owl Smart GLB + Hub Landmarks)
    const hubNpc = buildWarpGuideNpc(psxUniforms, hubFloorTex);
    hubNpc.position.set(-3.4, 0, 1.8);
    hubNpc.lookAt(0, 0, 2.5);
    hubGroup.add(hubNpc);
    glbTracker.attach(hubNpc, HERO60_URLS.wise_owl, {
      targetHeight: 1.95,
      psxSnap: psxUniforms,
      fallbackNodes: [hubNpc.userData.fallbackGroup]
    });

    const hubDomeLandmark = new THREE.Group();
    hubDomeLandmark.position.set(0, 4.4, 0);
    hubGroup.add(hubDomeLandmark);
    glbTracker.attach(hubDomeLandmark, HERO60_URLS.observatory_dome, {
      targetHeight: 3.6,
      psxSnap: psxUniforms
    });

    const hubOakLandmark = new THREE.Group();
    hubOakLandmark.position.set(7.6, 0, 4.6);
    hubOakLandmark.rotation.y = -0.8;
    hubGroup.add(hubOakLandmark);
    glbTracker.attach(hubOakLandmark, HERO60_URLS.hollow_oak, {
      targetHeight: 4.8,
      psxSnap: psxUniforms
    });

    // Iconic PS1 Warp-Room Decorative Fruit & Wood Crate Clusters (1 InstancedMesh = 1 draw call!)
    const hubCrateGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
    const hubCrateMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ map: crateTextures.fruit, roughness: 0.65, flatShading: true }),
      psxUniforms
    );
    const hubCrateInst = new THREE.InstancedMesh(hubCrateGeo, hubCrateMat, 10);
    [
      [-6.2, 0.46, 3.8, 0.25], [-5.2, 0.46, 4.4, -0.18], [-5.7, 1.38, 4.1, 0.4],
      [5.8, 0.46, 3.5, -0.32], [6.6, 0.46, 2.7, 0.14], [6.2, 1.38, 3.1, 0.55],
      [-7.4, 0.46, -1.6, 0.12], [7.4, 0.46, -1.8, -0.22],
      [-2.8, 0.46, 5.4, 0.3], [2.8, 0.46, 5.4, -0.3]
    ].forEach(([cx, cy, cz, rotY], idx) => {
      tmpDummy.position.set(cx, cy, cz);
      tmpDummy.rotation.set(0, rotY, 0);
      tmpDummy.scale.set(1, 1, 1);
      tmpDummy.updateMatrix();
      hubCrateInst.setMatrixAt(idx, tmpDummy.matrix);
    });
    hubCrateInst.instanceMatrix.needsUpdate = true;
    hubGroup.add(hubCrateInst);

    // ========================================================================
    // 8. Pre-Allocated Level Scene Pools (Zero GC & Zero GPU Delta on Load!)
    // ========================================================================
    const levelGroup = new THREE.Group();
    levelGroup.visible = false;
    scene.add(levelGroup);

    const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const platStaticMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ map: stoneFloorTex, color: 0x4ea847, roughness: 0.82, flatShading: true }),
      psxUniforms
    );
    const platMovingMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ map: stoneFloorTex, color: 0xf59e0b, roughness: 0.62, emissive: 0x451a03, emissiveIntensity: 0.22, flatShading: true }),
      psxUniforms
    );
    const platArenaMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ map: hubFloorTex, color: 0x94a3b8, roughness: 0.72, flatShading: true }),
      psxUniforms
    );

    const platformPool = [];
    for (let i = 0; i < MAX_PLATFORMS; i++) {
      const mesh = new THREE.Mesh(sharedBoxGeo, platStaticMat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.visible = false;
      levelGroup.add(mesh);
      platformPool.push(mesh);
    }

    // Pre-allocated Crate Pool (1 shared BoxGeometry, 5 shared textures, 32 pre-allocated materials)
    const crateGeo = new THREE.BoxGeometry(0.84, 0.84, 0.84);
    const cratePool = [];
    for (let i = 0; i < MAX_CRATES; i++) {
      const mat = applyPsxVertexSnap(
        new THREE.MeshStandardMaterial({ map: crateTextures.fruit, roughness: 0.68, flatShading: true }),
        psxUniforms
      );
      const mesh = new THREE.Mesh(crateGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      levelGroup.add(mesh);
      cratePool.push({ mesh, mat });
    }

    // InstancedMesh for Collectible Lantern Fruit (1 draw call for up to 64 glowing fruits!)
    const fruitGeo = new THREE.OctahedronGeometry(0.24, 0);
    const fruitMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      flatShading: true
    });
    const fruitInst = new THREE.InstancedMesh(fruitGeo, fruitMat, MAX_FRUITS);
    fruitInst.frustumCulled = false;
    levelGroup.add(fruitInst);

    // InstancedMesh for Flanking Corridor Pillars/Spires (1 draw call, textured with crisp warp_stone!)
    const sceneryGeo = new THREE.ConeGeometry(0.85, 5.2, 6);
    const sceneryMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ color: 0x64748b, map: hubFloorTex, roughness: 0.85, flatShading: true }),
      psxUniforms
    );
    const sceneryInst = new THREE.InstancedMesh(sceneryGeo, sceneryMat, MAX_SCENERY);
    sceneryInst.frustumCulled = false;
    levelGroup.add(sceneryInst);

    // Pre-allocated Patrol Hazard Pool (16 low-poly PS1 temple crabs / hazard bots)
    const hazardBodyGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const hazardSpikeGeo = new THREE.ConeGeometry(0.14, 0.36, 4);
    const hazardMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x450a0a, emissiveIntensity: 0.35, roughness: 0.45, flatShading: true }),
      psxUniforms
    );
    const hazardSpikeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35, flatShading: true });
    const hazardPool = [];
    for (let i = 0; i < MAX_HAZARDS; i++) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(hazardBodyGeo, hazardMat);
      body.castShadow = true;
      const spL = new THREE.Mesh(hazardSpikeGeo, hazardSpikeMat);
      spL.position.set(-0.32, 0.28, 0); spL.rotation.z = 0.55;
      const spR = new THREE.Mesh(hazardSpikeGeo, hazardSpikeMat);
      spR.position.set(0.32, 0.28, 0); spR.rotation.z = -0.55;
      grp.add(body, spL, spR);
      grp.visible = false;
      levelGroup.add(grp);
      hazardPool.push(grp);
    }

    // Giant Tumbling Stone Boulder (visible in boulder_chase stages)
    const boulderGroup = new THREE.Group();
    const boulderMat = applyPsxVertexSnap(
      new THREE.MeshStandardMaterial({ map: stoneFloorTex, color: 0x78716c, roughness: 0.9, flatShading: true }),
      psxUniforms
    );
    const boulderMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.95, 1), boulderMat);
    boulderMesh.castShadow = true;
    boulderGroup.add(boulderMesh);
    boulderGroup.visible = false;
    levelGroup.add(boulderGroup);

    // Multi-Phase Boss Rig (visible in boss_arena stages, backed by 5 World Hero-60 Smart GLBs)
    const bossRig = buildMultiPhaseBossRig(psxUniforms, bossRuneTex);
    bossRig.visible = false;
    levelGroup.add(bossRig);
    const WORLD_BOSS_GLBS = [
      { url: HERO60_URLS.triceratops, targetHeight: 3.35 },
      { url: HERO60_URLS.magma_golem, targetHeight: 3.55 },
      { url: HERO60_URLS.frost_mammoth, targetHeight: 3.55 },
      { url: HERO60_URLS.clockwork_griffin, targetHeight: 3.55 },
      { url: HERO60_URLS.sunbeam_phoenix, targetHeight: 3.75 }
    ];
    for (let wi = 0; wi < WORLD_BOSS_GLBS.length; wi++) {
      const slot = bossRig.userData.worldSlots[wi];
      const specGlb = WORLD_BOSS_GLBS[wi];
      glbTracker.attach(bossRig, specGlb.url, {
        targetHeight: specGlb.targetHeight,
        psxSnap: psxUniforms,
        mountParent: slot,
        onLoaded(_wrapper, meta) {
          slot.userData.loaded = true;
          slot.userData.meshes = meta.meshes;
          if (bossRig.userData.activeWorldIdx === wi) {
            slot.visible = true;
            bossRig.userData.fallbackGroup.visible = false;
          }
        }
      });
    }

    // Goal Power Crystal & Warp Exit Pad
    const goalGroup = new THREE.Group();
    const goalPadMat = new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa21caf,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      flatShading: true
    });
    const goalPad = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.22, 12), goalPadMat);
    const goalCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      emissive: 0xd946ef,
      emissiveIntensity: 1.0,
      roughness: 0.15,
      flatShading: true
    });
    const goalCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), goalCrystalMat);
    goalCrystal.position.y = 1.45;
    goalGroup.add(goalPad, goalCrystal);
    goalGroup.visible = false;
    levelGroup.add(goalGroup);

    // ========================================================================
    // 9. Runtime Gameplay State & Physics Body
    // ========================================================================
    let mode = 'hub'; // 'hub' | 'level'
    let activeWorld = 1;
    let activeLevelNumber = 1;
    let activeLevel = null;
    let levelTime = 0;
    let levelCleared = false;
    let statusBanner = '';
    let statusBannerT = 0;
    let hubPortalCooldown = 0;
    let nearbyPortalIdx = -1;
    let stars = 0;

    // Atmosphere interpolation state (6-parameter PS2_CHAPTER_ATMOSPHERE_PRESETS)
    let atmoFrom = initialPreset;
    let atmoTo = initialPreset;
    let atmoBlend = 1.0;
    let currentWeatherKind = initialPreset.weatherParticles;

    // 120 Hz fixed-step body & input edges
    const body = {
      x: 0, y: 0.2, z: 3.4,
      vx: 0, vy: 0, vz: 0,
      radius: PLATFORMER_ABI.PLAYER_RADIUS,
      height: PLATFORMER_ABI.PLAYER_HEIGHT,
      grounded: true,
      groundY: 0,
      groundBox: null
    };
    let heroYaw = Math.PI;
    let squashY = 1.0;
    let coyoteMs = 0;
    let jumpBufferMs = 0;
    let prevJumpDown = false;
    let prevSpinDown = false;
    let prevSlideDown = false;
    let prevEnterDown = false;
    let invulnTimer = 0;
    let slideBoostTimer = 0;
    let simAcc = 0;
    let camPosCurrent = new THREE.Vector3(0, 7.5, 13.5);
    let camLookCurrent = new THREE.Vector3(0, 1.2, 0);
    const scratchDesiredPos = new THREE.Vector3();
    const scratchDesiredLook = new THREE.Vector3();
    const scratchFwd = new THREE.Vector3();
    const scratchTargetProj = new THREE.Vector3();
    const scratchPtrNdc = new THREE.Vector2();
    const scratchColor = new THREE.Color();

    // Active level dynamic entity arrays (reference pre-allocated meshes!)
    let activePlatforms = [];
    let activeCrates = [];
    let activeFruits = [];
    let activeHazards = [];
    let respawnPos = [0, 1.0, 0];
    let totalBreakableCrates = 0;
    let smashedCrates = 0;
    let consecutiveFailures = 0;
    let mercyAssistActive = false;
    let rescueShieldHits = 0;

    // Level 1-1 Zero-Text Diegetic Onboarding state (Beats 1 -> 2 -> 3 -> 4 done)
    let onboardingBeat = 1;
    let onboardingAlpha = 1.0;

    // Boulder & Boss dynamic state
    const boulderState = { active: false, x: 0, y: 2.0, z: 10.0, speed: 6.4, rumbleCd: 0 };
    const bossState = {
      active: false,
      x: 0, y: 0.5, z: -4.2,
      hp: 3, maxHp: 3, phase: 1,
      fsm: 'patrol', // 'patrol' | 'telegraph' | 'slam' | 'vulnerable' | 'defeated'
      timer: 0,
      angle: 0,
      shockRadius: 0,
      shockActive: false,
      shockHitThisWave: false
    };

    // Hub click-to-walk target
    let hubWalkTarget = null;

    function showBanner(msg, dur = 2.6) {
      statusBanner = msg;
      statusBannerT = dur;
    }

    function setTargetAtmosphere(worldIdx) {
      const list = PS2_CHAPTER_ATMOSPHERE_PRESETS.platformer;
      const idx = clamp(worldIdx, 0, list.length - 1);
      atmoFrom = interpolateAtmospherePreset(atmoFrom, atmoTo, atmoBlend);
      atmoTo = list[idx];
      atmoBlend = 0.0;
    }

    function applyAtmosphereStep(dt) {
      if (atmoBlend < 1.0) {
        atmoBlend = Math.min(1.0, atmoBlend + dt * 1.4);
      }
      const p = interpolateAtmospherePreset(atmoFrom, atmoTo, atmoBlend);
      scene.background.setHex(p.fogColor);
      if (scene.fog) {
        scene.fog.color.setHex(p.fogColor);
        if ('near' in scene.fog) {
          scene.fog.near = p.fogNearFar[0];
          scene.fog.far = p.fogNearFar[1];
        }
      }
      skyDome.setColors(p.skyGradient[0], p.skyGradient[1], p.skyGradient[2]);
      sun.position.set(p.sunDirTint.dir[0], p.sunDirTint.dir[1], p.sunDirTint.dir[2]);
      sun.color.setHex(p.sunDirTint.tint);
      waterPlane.userData.uniforms.uWaveAmp.value = p.waterWaveAmp;
      currentWeatherKind = p.weatherParticles;
    }

    function updateWeatherParticles(dt) {
      const posAttr = weatherGeo.attributes.position;
      const cx = body.x;
      const cz = body.z;
      if (currentWeatherKind === 'clear') {
        weatherMat.color.setHex(0xfef9c3);
        weatherMat.opacity = comfortMode ? 0.18 : 0.34;
        weatherMat.size = 0.16;
      } else if (currentWeatherKind === 'snow') {
        weatherMat.color.setHex(0xe0f2fe);
        weatherMat.opacity = 0.78;
        weatherMat.size = 0.24;
      } else if (currentWeatherKind === 'spores') {
        weatherMat.color.setHex(0x5eead4);
        weatherMat.opacity = 0.72;
        weatherMat.size = 0.26;
      } else {
        weatherMat.color.setHex(0x93c5fd);
        weatherMat.opacity = comfortMode ? 0.35 : 0.64;
        weatherMat.size = 0.2;
      }
      const speedMult = comfortMode ? 0.55 : 1.0;
      for (let i = 0; i < MAX_WEATHER; i++) {
        let px = weatherPos[i * 3];
        let py = weatherPos[i * 3 + 1];
        let pz = weatherPos[i * 3 + 2];
        const s = weatherSeed[i];
        if (currentWeatherKind === 'rain') {
          py -= (14.0 + s * 6.0) * dt * speedMult;
          px -= 2.2 * dt * speedMult;
        } else if (currentWeatherKind === 'snow') {
          py -= (2.2 + s * 1.4) * dt * speedMult;
          px += Math.sin(elapsed * 1.7 + s * 12) * 1.1 * dt;
        } else if (currentWeatherKind === 'spores') {
          py += (0.85 + s * 0.75) * dt * speedMult;
          px += Math.cos(elapsed * 1.2 + s * 9) * 0.7 * dt;
          pz += Math.sin(elapsed * 1.1 + s * 7) * 0.7 * dt;
        } else {
          py += Math.sin(elapsed * 0.9 + s * 10) * 0.35 * dt;
          px += Math.cos(elapsed * 0.6 + s * 8) * 0.4 * dt;
        }
        if (py < -2) py = 18;
        if (py > 20) py = 0.5;
        if (px - cx > 24) px -= 48;
        if (px - cx < -24) px += 48;
        if (pz - cz > 24) pz -= 48;
        if (pz - cz < -24) pz += 48;
        weatherPos[i * 3] = px;
        weatherPos[i * 3 + 1] = py;
        weatherPos[i * 3 + 2] = pz;
      }
      posAttr.needsUpdate = true;
    }

    // ========================================================================
    // 10. Hub Visual Refresh & Seamless Hub <-> Level Transitions (Zero Leak)
    // ========================================================================
    function refreshHubVisuals() {
      const wMeta = PLATFORMER_ABI.WORLDS[activeWorld - 1] || PLATFORMER_ABI.WORLDS[0];
      worldCrystalMat.color.setHex(wMeta.palette.accent);
      worldCrystalMat.emissive.setHex(wMeta.palette.accent);
      hubFloorMat.color.setHex(wMeta.palette.ground).lerp(scratchColor.setHex(0xcbd5e1), 0.62);

      for (const wp of worldPads) {
        const isCur = wp.world === activeWorld;
        wp.mat.emissiveIntensity = isCur ? 0.95 : 0.18;
        wp.mesh.scale.y = isCur ? 1.6 : 1.0;
      }

      for (let s = 0; s < 5; s++) {
        const lvlNum = (activeWorld - 1) * 5 + (s + 1);
        const portal = warpPortals[s];
        const hasCrystal = Boolean(saveState.crystals[lvlNum]);
        const hasGem = Boolean(saveState.crateGems[lvlNum]);
        const hasRelic = Boolean(saveState.relics[lvlNum]);
        portal.tCrystal.visible = hasCrystal;
        portal.tGem.visible = hasGem;
        portal.tRelic.visible = hasRelic;
        const baseCol = hasCrystal ? 0xe879f9 : (s === 4 ? 0xfb7185 : wMeta.palette.accent);
        portal.archMat.color.setHex(baseCol);
        portal.archMat.emissive.setHex(baseCol);
        portal.swirlMat.color.setHex(baseCol);
      }
    }

    function hideAllLevelPools() {
      juice.dispose(); // Clear any pending hit-flashes before reusing pooled materials
      for (let i = 0; i < MAX_PLATFORMS; i++) platformPool[i].visible = false;
      for (let i = 0; i < MAX_CRATES; i++) cratePool[i].mesh.visible = false;
      for (let i = 0; i < MAX_HAZARDS; i++) hazardPool[i].visible = false;
      tmpDummy.position.set(0, -999, 0);
      tmpDummy.scale.set(0.001, 0.001, 0.001);
      tmpDummy.updateMatrix();
      for (let i = 0; i < MAX_FRUITS; i++) fruitInst.setMatrixAt(i, tmpDummy.matrix);
      fruitInst.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < MAX_SCENERY; i++) sceneryInst.setMatrixAt(i, tmpDummy.matrix);
      sceneryInst.instanceMatrix.needsUpdate = true;
      boulderGroup.visible = false;
      bossRig.visible = false;
      goalGroup.visible = false;
      onboardingGroup.visible = false;
      jumpArcLine.visible = false;
      rescueMaskGroup.visible = false;
    }

    function enterHub(preserveWorld = true) {
      mode = 'hub';
      levelCleared = false;
      activeLevel = null;
      hubWalkTarget = null;
      hubPortalCooldown = 0.65;
      consecutiveFailures = 0;
      mercyAssistActive = false;
      rescueShieldHits = 0;
      if (!preserveWorld) activeWorld = 1;
      saveState.activeWorld = activeWorld;

      hideAllLevelPools();
      levelGroup.visible = false;
      waterPlane.visible = false;
      hubGroup.visible = true;

      body.x = 0;
      body.y = 0.25;
      body.z = 3.2;
      body.vx = 0;
      body.vy = 0;
      body.vz = 0;
      body.grounded = true;
      body.groundY = 0;
      heroYaw = Math.PI;
      spinWindow.reset();
      slideWindow.reset();
      setTargetAtmosphere(activeWorld - 1);
      refreshHubVisuals();

      camPosCurrent.set(0, 7.2, 13.6);
      camLookCurrent.set(0, 1.4, -1.5);
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
    }

    function addFruitAt(x, y, z, vx = 0, vy = 0, vz = 0) {
      if (activeFruits.length >= MAX_FRUITS) return;
      activeFruits.push({ x, y, z, vx, vy, vz, collected: false, flying: vx !== 0 || vy !== 0 || vz !== 0, phase: activeFruits.length * 0.7 });
    }

    function loadLevel(levelNumber) {
      const idx = clamp(Math.floor(levelNumber) - 1, 0, campaign.levels.length - 1);
      const lvl = campaign.levels[idx];
      if (!lvl) return;

      mode = 'level';
      activeLevel = lvl;
      activeLevelNumber = lvl.levelNumber;
      activeWorld = lvl.world;
      saveState.activeWorld = activeWorld;
      levelTime = 0;
      levelCleared = false;
      consecutiveFailures = 0;
      mercyAssistActive = false;
      rescueShieldHits = 0;
      invulnTimer = 0.4;
      smashedCrates = 0;
      totalBreakableCrates = 0;
      onboardingBeat = lvl.levelNumber === 1 ? 1 : 4;
      onboardingAlpha = lvl.levelNumber === 1 ? 1.0 : 0.0;

      hideAllLevelPools();
      hubGroup.visible = false;
      levelGroup.visible = true;
      waterPlane.visible = true;

      setTargetAtmosphere(lvl.world - 1);
      platStaticMat.color.setHex(lvl.palette.ground);
      platMovingMat.color.setHex(lvl.palette.accent);
      sceneryMat.color.setHex(lvl.palette.ground).multiplyScalar(0.55);
      waterPlane.userData.uniforms.uDeep.value.setHex(lvl.palette.skyTop).multiplyScalar(0.5);
      waterPlane.userData.uniforms.uShallow.value.setHex(lvl.palette.accent).lerp(scratchColor.setHex(0x0ea5e9), 0.6);

      // 1. Populate Platforms from pre-allocated pool
      activePlatforms = [];
      for (let i = 0; i < Math.min(MAX_PLATFORMS, lvl.platforms.length); i++) {
        const p = lvl.platforms[i];
        const mesh = platformPool[i];
        mesh.material = p.kind === 'arena' ? platArenaMat : (p.kind === 'moving' ? platMovingMat : platStaticMat);
        mesh.scale.set(p.w, p.h, p.d);
        mesh.position.set(p.x, p.y, p.z);
        mesh.visible = true;
        activePlatforms.push({
          ...p,
          baseX: p.x,
          baseY: p.y,
          baseZ: p.z,
          prevX: p.x,
          prevZ: p.z,
          mesh
        });
      }

      // 2. Populate Crates (deterministic campaign crates + 1 iron step crate for full 5-FSM coverage)
      activeCrates = [];
      const crateSpecs = lvl.crates.slice();
      if (!lvl.isBoss && activePlatforms.length > 3 && crateSpecs.length < MAX_CRATES) {
        const pIron = activePlatforms[2];
        crateSpecs.push({
          id: 'c_iron_step',
          type: 'iron',
          x: Number((pIron.x + 1.55).toFixed(2)),
          y: Number((pIron.y + 0.92).toFixed(2)),
          z: Number(pIron.z.toFixed(2))
        });
      }
      for (let i = 0; i < Math.min(MAX_CRATES, crateSpecs.length); i++) {
        const c = crateSpecs[i];
        const slot = cratePool[i];
        const tex = crateTextures[c.type] || crateTextures.fruit;
        slot.mat.map = tex;
        slot.mat.color.setHex(0xffffff);
        slot.mat.emissive.setHex(c.type === 'checkpoint' ? 0x0d9488 : (c.type === 'fuse_3s' ? 0x7f1d1d : 0x000000));
        slot.mat.emissiveIntensity = c.type === 'checkpoint' ? 0.35 : (c.type === 'fuse_3s' ? 0.28 : 0.0);
        slot.mat.needsUpdate = true;
        slot.mesh.position.set(c.x, c.y, c.z);
        slot.mesh.scale.set(1, 1, 1);
        slot.mesh.visible = true;
        if (c.type !== 'iron') totalBreakableCrates++;
        activeCrates.push({
          ...c,
          mesh: slot.mesh,
          mat: slot.mat,
          broken: false,
          bouncesLeft: c.type === 'bounce' ? 5 : 1,
          fuseActive: false,
          fuseTimer: 3.0,
          hitCooldown: 0,
          popScale: 1.0
        });
      }

      // 3. Populate Guide Lantern Fruits along platforms (classic PS1 jump-arc breadcrumbs)
      activeFruits = [];
      for (let i = 0; i < activePlatforms.length - 1; i++) {
        const a = activePlatforms[i];
        const b = activePlatforms[i + 1];
        for (let k = 1; k <= 2; k++) {
          const t = k / 3;
          const fx = lerp(a.x, b.x, t);
          const fz = lerp(a.z, b.z, t);
          const fy = lerp(a.y, b.y, t) + 1.15 + Math.sin(t * Math.PI) * 1.15;
          addFruitAt(fx, fy, fz);
        }
      }

      // 4. Populate Flanking Scenery Spires (InstancedMesh, 1 draw call)
      let scIdx = 0;
      for (let i = 0; i < activePlatforms.length && scIdx < MAX_SCENERY - 1; i++) {
        const p = activePlatforms[i];
        const sideOffset = p.w * 0.5 + 4.2 + (i % 3) * 1.4;
        for (const dir of [-1, 1]) {
          if (scIdx >= MAX_SCENERY) break;
          tmpDummy.position.set(
            lvl.railMode === 'side_bridge' ? p.x : p.x + dir * sideOffset,
            p.y - 1.2,
            lvl.railMode === 'side_bridge' ? p.z - 5.2 - (dir > 0 ? 3.0 : 0) : p.z
          );
          tmpDummy.rotation.set(0, i * 0.7 + dir, 0);
          const sc = 0.85 + (i % 4) * 0.25;
          tmpDummy.scale.set(sc, sc * 1.3, sc);
          tmpDummy.updateMatrix();
          sceneryInst.setMatrixAt(scIdx++, tmpDummy.matrix);
        }
      }
      sceneryInst.instanceMatrix.needsUpdate = true;

      // 5. Populate Hazards (patrol crabs)
      activeHazards = [];
      for (let i = 0; i < Math.min(MAX_HAZARDS, lvl.hazards.length); i++) {
        const h = lvl.hazards[i];
        if (h.kind === 'boulder_chaser') continue; // handled by Giant Boulder!
        const grp = hazardPool[i];
        grp.position.set(h.x, h.y, h.z);
        grp.visible = true;
        activeHazards.push({
          ...h,
          baseX: h.x,
          baseZ: h.z,
          alive: true,
          phase: i * 1.3,
          grp
        });
      }

      // 6. Configure Giant Boulder (boulder_chase) & Multi-Phase Boss (boss_arena)
      if (lvl.railMode === 'boulder_chase') {
        boulderState.active = true;
        boulderState.x = lvl.spawn[0];
        boulderState.y = lvl.spawn[1] + 1.4;
        boulderState.z = lvl.spawn[2] + 9.5;
        boulderState.speed = 6.2 + (lvl.world - 1) * 0.35;
        boulderState.rumbleCd = 0;
        boulderGroup.position.set(boulderState.x, boulderState.y, boulderState.z);
        boulderGroup.visible = true;
      } else {
        boulderState.active = false;
        boulderGroup.visible = false;
      }

      if (lvl.isBoss && lvl.bossSpec) {
        bossState.active = true;
        bossState.x = 0;
        bossState.y = 0.5;
        bossState.z = -4.2;
        bossState.maxHp = lvl.bossSpec.hp;
        bossState.hp = lvl.bossSpec.hp;
        bossState.phase = 1;
        bossState.fsm = 'patrol';
        bossState.timer = 1.6;
        bossState.angle = 0;
        bossState.shockRadius = 0;
        bossState.shockActive = false;
        bossState.shockHitThisWave = false;
        const wIdx = clamp((lvl.world || 1) - 1, 0, 4);
        bossRig.userData.activeWorldIdx = wIdx;
        let bossGlbShown = false;
        for (let wi = 0; wi < bossRig.userData.worldSlots.length; wi++) {
          const s = bossRig.userData.worldSlots[wi];
          const show = wi === wIdx && s.userData.loaded;
          s.visible = show;
          if (show) bossGlbShown = true;
        }
        bossRig.userData.fallbackGroup.visible = !bossGlbShown;
        bossRig.userData.armorMat.color.setHex(lvl.palette.ground).lerp(scratchColor.setHex(0x64748b), 0.55);
        bossRig.userData.crownMat.color.setHex(lvl.palette.accent);
        bossRig.position.set(bossState.x, bossState.y, bossState.z);
        bossRig.visible = true;
        goalGroup.visible = false; // Unlocks upon boss defeat!
      } else {
        bossState.active = false;
        bossRig.visible = false;
        goalGroup.position.set(lvl.goal[0], lvl.goal[1] - 0.7, lvl.goal[2]);
        goalGroup.visible = true;
      }

      // 7. Spawn Hero cleanly
      respawnPos = [...lvl.spawn];
      if (lvl.isBoss) respawnPos = [0, 1.0, 5.4];
      body.x = respawnPos[0];
      body.y = respawnPos[1];
      body.z = respawnPos[2];
      body.vx = 0;
      body.vy = 0;
      body.vz = 0;
      body.grounded = false;
      body.groundY = respawnPos[1] - 0.5;
      heroYaw = lvl.railMode === 'side_bridge' ? Math.PI * 0.5 : Math.PI;
      spinWindow.reset();
      slideWindow.reset();

      // Snap initial camera cleanly along rail
      if (lvl.railMode === 'boulder_chase') {
        camPosCurrent.set(body.x, body.y + 3.4, body.z - 8.2);
      } else if (lvl.railMode === 'side_bridge') {
        camPosCurrent.set(body.x + 1.2, body.y + 2.8, body.z + 11.2);
      } else if (lvl.railMode === 'boss_arena') {
        camPosCurrent.set(0, 8.2, 14.5);
      } else {
        camPosCurrent.set(body.x, body.y + 3.6, body.z + 7.6);
      }
      camLookCurrent.set(body.x, body.y + 1.0, body.z - 3.0);
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);

      ctx.audio?.play('turboWhoosh', 0.85);
      showBanner(lvl.title, 2.2);
    }

    // ========================================================================
    // 11. Crate FSM Mechanics, Mercy Assist, Respawn, & Victory
    // ========================================================================
    function awardFruits(count, srcPos) {
      for (let i = 0; i < count; i++) {
        saveState.fruits++;
        if (saveState.fruits >= 100) {
          saveState.fruits -= 100;
          saveState.lives = Math.min(99, saveState.lives + 1);
          ctx.audio?.play('victory', 0.9);
          showBanner('+1 Extra Life!', 2.0);
        }
      }
      if (srcPos) spawnBurst(srcPos, 0xf97316, 10, 4.8);
    }

    function breakCrate(crate, cause = 'spin') {
      if (crate.broken) return;
      if (crate.type === 'iron') {
        spatialAudio.playSpatialModalHit({ x: crate.x, y: crate.y, z: crate.z, material: 'metal', impulse: 0.8 });
        ctx.audio?.play('putt', 0.9);
        return;
      }

      if (crate.type === 'checkpoint') {
        crate.broken = true;
        crate.mesh.visible = false;
        smashedCrates++;
        respawnPos = [crate.x, crate.y + 0.5, crate.z];
        saveState.lastCheckpoint = { levelNumber: activeLevelNumber, pos: [...respawnPos] };
        saveMemoryCard();
        juice.triggerHitstop(48);
        juice.addTrauma(0.22);
        debrisPool.spawn({ x: crate.x, y: crate.y, z: crate.z }, 0x14b8a6, 14, 5.2);
        spawnBurst({ x: crate.x, y: crate.y + 0.5, z: crate.z }, 0xfde047, 22, 6.0);
        spatialAudio.playSpatialModalHit({ x: crate.x, y: crate.y, z: crate.z, material: 'crystal', impulse: 0.9 });
        ctx.audio?.play('crystalChime', 1.0);
        showBanner('Checkpoint [C] Saved!', 2.0);
        return;
      }

      if (crate.type === 'fuse_3s') {
        if (cause === 'spin' || cause === 'chain' || crate.fuseTimer <= 0) {
          detonateFuseCrate(crate);
        } else if (!crate.fuseActive) {
          crate.fuseActive = true;
          crate.fuseTimer = 3.0;
          crate.hitCooldown = 0.25;
          juice.triggerHitFlash(crate.mesh, 60);
          spatialAudio.playSpatialModalHit({ x: crate.x, y: crate.y, z: crate.z, material: 'stone', impulse: 0.7 });
          ctx.audio?.play('woodClack', 0.9);
        }
        return;
      }

      if (crate.type === 'bounce' && cause === 'stomp' && crate.bouncesLeft > 1) {
        crate.bouncesLeft--;
        crate.hitCooldown = 0.14;
        crate.popScale = 1.32;
        juice.triggerHitstop(45);
        juice.triggerHitFlash(crate.mesh, 60);
        juice.addTrauma(0.2);
        awardFruits(2, { x: crate.x, y: crate.y + 0.6, z: crate.z });
        spatialAudio.playSpatialModalHit({ x: crate.x, y: crate.y, z: crate.z, material: 'wood', impulse: 0.85 });
        ctx.audio?.play('marimbaNote', 5 - crate.bouncesLeft);
        if (onboardingBeat === 3) advanceOnboarding(4);
        return;
      }

      // Standard smash (fruit crate, final bounce crate hit, or spun bounce crate)
      crate.broken = true;
      crate.mesh.visible = false;
      smashedCrates++;
      juice.triggerHitstop(52);
      juice.addTrauma(0.28);
      juice.triggerGamepadRumble({ durationMs: 75, weakMagnitude: 0.35, strongMagnitude: 0.5 });
      debrisPool.spawn({ x: crate.x, y: crate.y, z: crate.z }, 0xd97706, 14, 5.8);
      spatialAudio.playSpatialModalHit({ x: crate.x, y: crate.y, z: crate.z, material: 'wood', impulse: 0.9 });
      ctx.audio?.play('woodClack', 1.1);
      awardFruits(crate.type === 'bounce' ? 5 : 3, { x: crate.x, y: crate.y + 0.4, z: crate.z });

      if (onboardingBeat === 1) advanceOnboarding(2);
      if (onboardingBeat === 3 && crate.type === 'bounce') advanceOnboarding(4);
    }

    function detonateFuseCrate(crate) {
      if (crate.broken) return;
      crate.broken = true;
      crate.fuseActive = false;
      crate.mesh.visible = false;
      smashedCrates++;

      juice.triggerHitstop(65);
      juice.addTrauma(0.62);
      juice.triggerGamepadRumble({ durationMs: 140, weakMagnitude: 0.6, strongMagnitude: 0.85 });
      debrisPool.spawn({ x: crate.x, y: crate.y, z: crate.z }, 0xef4444, 20, 7.8);
      spawnBurst({ x: crate.x, y: crate.y + 0.4, z: crate.z }, 0xf97316, 28, 8.2);
      spatialAudio.playSpatialModalHit({ x: crate.x, y: crate.y, z: crate.z, material: 'stone', impulse: 1.0 });
      ctx.audio?.play('bump', 1.25);

      // Chain detonation of neighboring crates within 3.4m
      for (const other of activeCrates) {
        if (other.broken || other === crate) continue;
        const dist = Math.hypot(other.x - crate.x, other.y - crate.y, other.z - crate.z);
        if (dist <= 3.4 && other.type !== 'iron') {
          breakCrate(other, 'chain');
        }
      }

      // Hurt player if standing right on the blast
      const pDist = Math.hypot(body.x - crate.x, body.y - crate.y, body.z - crate.z);
      if (pDist < 2.05) {
        damagePlayer('fuse_blast');
      }
    }

    function advanceOnboarding(nextBeat) {
      if (nextBeat <= onboardingBeat) return;
      onboardingBeat = nextBeat;
      if (onboardingBeat <= 3) {
        onboardingMat.map = diegeticGlyphTextures[onboardingBeat - 1];
        onboardingMat.needsUpdate = true;
        onboardingAlpha = 1.0;
      } else {
        onboardingAlpha = 0.0;
        onboardingGroup.visible = false;
      }
    }

    function damagePlayer(reason = 'hazard') {
      if (invulnTimer > 0 || levelCleared) return;

      // Dynamic Mercy Assist Rescue Mask absorbs 1 hit!
      if (rescueShieldHits > 0 && !hardcoreRelic) {
        rescueShieldHits--;
        invulnTimer = 1.65;
        body.vy = Math.max(body.vy, 7.5);
        saveState.closeCalls++;
        saveState.lastEvent = 'close_call';
        saveMemoryCard();
        juice.triggerHitstop(55);
        juice.addTrauma(0.35);
        spawnBurst({ x: body.x, y: body.y + 0.8, z: body.z }, 0xfacc15, 24, 6.5);
        ctx.audio?.play('crystalChime', 1.0);
        showBanner('Rescue Mask Shield Saved You!', 2.0);
        if (rescueShieldHits <= 0) rescueMaskGroup.visible = false;
        return;
      }

      consecutiveFailures++;
      saveState.lives = Math.max(1, saveState.lives - 1);
      if (reason === 'boulder') {
        saveState.closeCalls++;
        saveState.lastEvent = 'close_call';
      }

      // Activate Aku-style Dynamic Mercy Assist after 3 consecutive failures (unless Hardcore Relic)
      if (
        !hardcoreRelic &&
        consecutiveFailures >= MERCY_ASSIST_POLICY_V1.triggerConsecutiveFailures
      ) {
        mercyAssistActive = true;
        rescueShieldHits = MERCY_ASSIST_POLICY_V1.grants.G07.shieldHits;
        rescueMaskGroup.visible = true;
        showBanner('Mercy Mask Shield + Jump-Arc Active!', 2.4);
      } else {
        showBanner('Respawning at Checkpoint...', 1.5);
      }

      juice.triggerHitstop(60);
      juice.addTrauma(0.55);
      juice.triggerGamepadRumble({ durationMs: 130, weakMagnitude: 0.45, strongMagnitude: 0.75 });
      ctx.audio?.play('bump', 1.15);

      // Respawn cleanly at last [C] checkpoint or stage spawn
      body.x = respawnPos[0];
      body.y = respawnPos[1] + 0.4;
      body.z = respawnPos[2];
      body.vx = 0;
      body.vy = 0;
      body.vz = 0;
      invulnTimer = 1.5;

      // Reset boulder behind respawn if in boulder_chase
      if (boulderState.active) {
        boulderState.x = body.x;
        boulderState.y = body.y + 1.4;
        boulderState.z = body.z + 9.8;
      }
    }

    function completeActiveLevel() {
      if (levelCleared || !activeLevel) return;
      levelCleared = true;

      const lvlNum = activeLevel.levelNumber;
      saveState.crystals[lvlNum] = true;
      const gotCrateGem = totalBreakableCrates === 0 || smashedCrates >= totalBreakableCrates;
      if (gotCrateGem) saveState.crateGems[lvlNum] = true;
      const gotRelic = levelTime <= activeLevel.timeRelicTargetS;
      if (gotRelic) {
        const prev = saveState.relics[lvlNum];
        if (!prev || levelTime < prev) saveState.relics[lvlNum] = Number(levelTime.toFixed(2));
      }
      if (activeLevel.isBoss) {
        let bCount = 0;
        for (let w = 1; w <= 5; w++) {
          if (saveState.crystals[w * 5]) bCount++;
        }
        saveState.bossesDefeated = bCount;
      }
      saveState.lastEvent = gotRelic ? 'relic' : 'crystal';
      saveMemoryCard();

      stars = 1 + (gotCrateGem ? 1 : 0) + (gotRelic ? 1 : 0);
      spawnBurst({ x: body.x, y: body.y + 1.2, z: body.z }, 0xf0abfc, 36, 8.0);
      ctx.audio?.play('victory', 1.0);
      spatialAudio.playSpatialModalHit({ x: body.x, y: body.y + 1.0, z: body.z, material: 'crystal', impulse: 1.0 });

      const badges = ['Crystal'];
      if (gotCrateGem) badges.push('Crate-Gem');
      if (gotRelic) badges.push(`Relic (${levelTime.toFixed(1)}s)`);

      ctx.onStageComplete?.({
        title: `${activeLevel.title} Clear!`,
        summary: `Earned: ${badges.join(' + ')} · Crates ${smashedCrates}/${totalBreakableCrates}`,
        stage: lvlNum,
        maxStage: 25,
        stars,
        scoreNum: Object.keys(saveState.crystals).length * 1000 + Object.keys(saveState.relics).length * 750
      });
    }

    // ========================================================================
    // 12. 120 Hz Fixed-Substep Physics & Entity Simulation
    // ========================================================================
    function buildActiveAabbs() {
      const aabbs = [];
      if (mode === 'hub') {
        aabbs.push({ minX: -HUB_RADIUS, maxX: HUB_RADIUS, minY: -1.2, maxY: 0.0, minZ: -HUB_RADIUS, maxZ: HUB_RADIUS });
        return aabbs;
      }
      for (const p of activePlatforms) {
        aabbs.push({
          minX: p.x - p.w * 0.5,
          maxX: p.x + p.w * 0.5,
          minY: p.y - p.h * 0.5,
          maxY: p.y + p.h * 0.5,
          minZ: p.z - p.d * 0.5,
          maxZ: p.z + p.d * 0.5,
          platformRef: p
        });
      }
      for (const c of activeCrates) {
        if (c.broken) continue;
        aabbs.push({
          minX: c.x - 0.42,
          maxX: c.x + 0.42,
          minY: c.y - 0.42,
          maxY: c.y + 0.42,
          minZ: c.z - 0.42,
          maxZ: c.z + 0.42,
          crateRef: c
        });
      }
      return aabbs;
    }

    function stepFixed120Hz(dt, ctrl) {
      // Update moving platforms first so we know their per-step delta
      if (mode === 'level') {
        for (let i = 0; i < activePlatforms.length; i++) {
          const p = activePlatforms[i];
          p.prevX = p.x;
          p.prevZ = p.z;
          if (p.kind === 'moving' && p.moveAmp > 0) {
            const offset = Math.sin(elapsed * 1.65 + i * 1.1) * p.moveAmp;
            if (activeLevel?.railMode === 'side_bridge') {
              p.y = p.baseY + offset * 0.65;
            } else {
              p.x = p.baseX + offset;
            }
            p.mesh.position.set(p.x, p.y, p.z);
          }
        }
      }

      // Carry hero if standing on a moving platform
      if (body.grounded && body.groundBox && body.groundBox.platformRef) {
        const pr = body.groundBox.platformRef;
        body.x += (pr.x - pr.prevX);
        body.z += (pr.z - pr.prevZ);
      }

      // Advance action frame windows (Startup -> Active -> Cancelable Recovery)
      spinWindow.step(dt);
      slideWindow.step(dt);
      if (slideBoostTimer > 0) slideBoostTimer = Math.max(0, slideBoostTimer - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

      // Edge-triggered Spin & Slide
      if (ctrl.spinPressed && spinWindow.trigger()) {
        ctx.audio?.play('turboWhoosh', 0.65);
        spatialAudio.playSpatialModalHit({ x: body.x, y: body.y + 0.6, z: body.z, material: 'wood', impulse: 0.45 });
      }
      if (ctrl.slidePressed && body.grounded && slideWindow.trigger()) {
        slideBoostTimer = 0.34;
        ctx.audio?.play('putt', 0.8);
      }

      // Compute camera-aligned movement vector
      let moveX = ctrl.ax;
      let moveZ = -ctrl.ay; // Up/W = -Z forward into corridor
      if (mode === 'hub' && Math.hypot(moveX, moveZ) < 0.12 && hubWalkTarget) {
        const dx = hubWalkTarget.x - body.x;
        const dz = hubWalkTarget.z - body.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          moveX = dx / dist;
          moveZ = dz / dist;
        } else {
          hubWalkTarget = null;
        }
      } else if (Math.hypot(moveX, moveZ) >= 0.12) {
        hubWalkTarget = null;
      }

      if (mode === 'level' && activeLevel) {
        if (activeLevel.railMode === 'side_bridge') {
          // 2.5D side-scroller: Right/D = +X along bridge, Up/Down adjusts bridge depth slightly
          moveX = ctrl.ax;
          moveZ = -ctrl.ay * 0.55;
        } else if (activeLevel.railMode === 'boulder_chase') {
          // Camera is ahead facing +Z: invert screen-X so Left/A always steers screen-left!
          // Both W/Up or S/Down? Keep W/Up advancing ahead of boulder (-Z) and S/Down slowing gently
          moveX = -ctrl.ax;
          moveZ = -ctrl.ay;
        }
      }

      const inputMag = Math.hypot(moveX, moveZ);
      const isSliding = slideWindow.isActive() && body.grounded;
      const maxSpeed = isSliding || slideBoostTimer > 0
        ? PLATFORMER_ABI.SLIDE_SPEED
        : PLATFORMER_ABI.RUN_SPEED;

      if (inputMag > 0.08) {
        const nx = moveX / Math.max(1, inputMag);
        const nz = moveZ / Math.max(1, inputMag);
        const accel = body.grounded ? 52 : 28;
        body.vx = lerp(body.vx, nx * maxSpeed, clamp(accel * dt, 0, 1));
        body.vz = lerp(body.vz, nz * maxSpeed, clamp(accel * dt, 0, 1));
        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - heroYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        heroYaw += diff * clamp(14 * dt, 0, 1);
      } else {
        const decel = body.grounded ? 18 : 4.5;
        body.vx = lerp(body.vx, 0, clamp(decel * dt, 0, 1));
        body.vz = lerp(body.vz, 0, clamp(decel * dt, 0, 1));
      }

      // Coyote Time (110ms) & Jump Buffer (120ms)
      if (body.grounded) coyoteMs = PLATFORMER_ABI.COYOTE_MS;
      else coyoteMs = Math.max(0, coyoteMs - dt * 1000);

      if (ctrl.jumpPressed) jumpBufferMs = PLATFORMER_ABI.JUMP_BUFFER_MS;
      else jumpBufferMs = Math.max(0, jumpBufferMs - dt * 1000);

      if (jumpBufferMs > 0 && (coyoteMs > 0 || body.grounded)) {
        const doingSlideJump = slideWindow.isActive() || slideBoostTimer > 0.05;
        body.vy = doingSlideJump ? PLATFORMER_ABI.SLIDE_JUMP_VEL : PLATFORMER_ABI.JUMP_VEL;
        if (doingSlideJump) {
          body.vx += Math.sin(heroYaw) * 3.2;
          body.vz += Math.cos(heroYaw) * 3.2;
          slideBoostTimer = 0.42;
          slideWindow.reset();
        }
        body.grounded = false;
        coyoteMs = 0;
        jumpBufferMs = 0;
        squashY = 1.28;
        ctx.audio?.play('jump', doingSlideJump ? 1.15 : 1.0);
        spatialAudio.playSpatialModalHit({ x: body.x, y: body.y, z: body.z, material: 'stone', impulse: 0.4 });
      }

      // Variable jump release + Asymmetric FAST_FALL_MULT (2.4x)
      let grav = PLATFORMER_ABI.GRAVITY_RISE;
      if (body.vy < 0) {
        grav = PLATFORMER_ABI.GRAVITY_RISE * PLATFORMER_ABI.FAST_FALL_MULT;
      } else if (!ctrl.jumpHeld && body.vy > 2.5) {
        grav = PLATFORMER_ABI.GRAVITY_RISE * 2.05;
      }
      body.vy += grav * dt;
      body.vy = Math.max(body.vy, -34);

      const wasGrounded = body.grounded;
      const prevVy = body.vy;
      const aabbs = buildActiveAabbs();
      resolveSweptCapsuleAabbs(body, aabbs, dt);

      // Landing squash feedback & Beat-2 onboarding check
      if (!wasGrounded && body.grounded && prevVy < -4.5) {
        squashY = 0.78;
        if (onboardingBeat === 2 && body.groundBox?.platformRef && body.groundBox.platformRef.id !== 'p_0') {
          advanceOnboarding(3);
        }
      }

      // Hub circular boundary clamp
      if (mode === 'hub') {
        const dist = Math.hypot(body.x, body.z);
        if (dist > HUB_RADIUS - 0.8) {
          const s = (HUB_RADIUS - 0.8) / dist;
          body.x *= s;
          body.z *= s;
        }
      }

      // Crate Stomp / Headbonk / Spin Hitbox Checks
      if (mode === 'level') {
        if (body.grounded && body.groundBox && body.groundBox.crateRef) {
          const c = body.groundBox.crateRef;
          if (!c.broken && c.hitCooldown <= 0) {
            if (c.type === 'bounce') {
              body.vy = PLATFORMER_ABI.BOUNCE_CRATE_VEL;
              body.grounded = false;
              squashY = 1.34;
              slideBoostTimer = 0.35;
              breakCrate(c, 'stomp');
            } else if (c.type === 'fuse_3s') {
              body.vy = 10.6;
              body.grounded = false;
              breakCrate(c, 'stomp');
            } else if (c.type === 'fruit' || c.type === 'checkpoint') {
              body.vy = 8.4;
              body.grounded = false;
              breakCrate(c, 'stomp');
            }
          }
        }

        // Spin Attack Radial Hitbox (1.65m)
        if (spinWindow.isActive()) {
          for (const c of activeCrates) {
            if (c.broken || c.hitCooldown > 0) continue;
            const d = Math.hypot(c.x - body.x, c.y - (body.y + 0.65), c.z - body.z);
            if (d <= 1.65) {
              c.hitCooldown = 0.2;
              breakCrate(c, 'spin');
            }
          }
          for (const h of activeHazards) {
            if (!h.alive) continue;
            const d = Math.hypot(h.x - body.x, h.y - (body.y + 0.5), h.z - body.z);
            if (d <= 1.75) {
              h.alive = false;
              h.grp.visible = false;
              juice.triggerHitstop(55);
              juice.addTrauma(0.32);
              juice.triggerGamepadRumble({ durationMs: 85, weakMagnitude: 0.4, strongMagnitude: 0.6 });
              debrisPool.spawn({ x: h.x, y: h.y, z: h.z }, 0xef4444, 12, 6.2);
              spatialAudio.playSpatialModalHit({ x: h.x, y: h.y, z: h.z, material: 'stone', impulse: 0.85 });
              ctx.audio?.play('woodClack', 1.2);
              awardFruits(2, { x: h.x, y: h.y, z: h.z });
            }
          }
          // Boss Spin-Vulnerability Strike!
          if (bossState.active && bossState.fsm === 'vulnerable') {
            const bd = Math.hypot(bossState.x - body.x, bossState.z - body.z);
            if (bd <= 2.95) {
              hitBoss();
            }
          }
        }

        // Abyss fall check
        if (body.y < -8.5) {
          damagePlayer('abyss');
        }
      }
    }

    function hitBoss() {
      bossState.hp--;
      juice.triggerHitstop(68);
      juice.addTrauma(0.6);
      const activeBossSlot = bossRig.userData.worldSlots[bossRig.userData.activeWorldIdx];
      if (activeBossSlot && activeBossSlot.userData.loaded && activeBossSlot.userData.meshes.length > 0) {
        for (let mi = 0; mi < activeBossSlot.userData.meshes.length; mi++) {
          juice.triggerHitFlash(activeBossSlot.userData.meshes[mi], 60);
        }
      } else {
        juice.triggerHitFlash(bossRig.userData.torso, 60);
        juice.triggerHitFlash(bossRig.userData.core, 60);
      }
      juice.triggerGamepadRumble({ durationMs: 160, weakMagnitude: 0.65, strongMagnitude: 0.9 });
      debrisPool.spawn({ x: bossState.x, y: bossState.y + 1.6, z: bossState.z }, 0xf59e0b, 22, 7.5);
      spatialAudio.playSpatialModalHit({ x: bossState.x, y: bossState.y + 1.5, z: bossState.z, material: 'crystal', impulse: 1.0 });
      ctx.audio?.play('crystalChime', 1.2);

      // Push hero back cleanly
      const dx = body.x - bossState.x;
      const dz = body.z - bossState.z;
      const d = Math.max(0.1, Math.hypot(dx, dz));
      body.vx = (dx / d) * 8.5;
      body.vz = (dz / d) * 8.5;
      body.vy = 6.5;

      if (bossState.hp <= 0) {
        bossState.fsm = 'defeated';
        bossState.active = false;
        bossRig.visible = false;
        spawnBurst({ x: bossState.x, y: bossState.y + 2.0, z: bossState.z }, 0xfacc15, 42, 9.0);
        goalGroup.position.set(0, 0.6, 0);
        goalGroup.visible = true;
        showBanner(`${activeLevel.bossSpec.name} Defeated! Claim the Crystal!`, 3.0);
      } else {
        const hpRatio = bossState.hp / bossState.maxHp;
        bossState.phase = hpRatio <= 0.36 ? 3 : hpRatio <= 0.7 ? 2 : 1;
        bossState.fsm = 'patrol';
        bossState.timer = Math.max(0.95, 1.8 - bossState.phase * 0.28);
        showBanner(`Boss Hit! Phase ${bossState.phase} (${bossState.hp} HP left)`, 1.8);
      }
    }

    // ========================================================================
    // 13. Per-Frame World Systems (Crates, Fruits, Boulder, Boss, Camera, HUD)
    // ========================================================================
    function updateLevelEntities(dt) {
      if (!activeLevel) return;
      if (!levelCleared) levelTime += dt;

      // Crates: Fuse 3s countdown + bounce scale spring
      for (const c of activeCrates) {
        if (c.broken) continue;
        if (c.hitCooldown > 0) c.hitCooldown = Math.max(0, c.hitCooldown - dt);
        if (c.popScale > 1.0) {
          c.popScale = lerp(c.popScale, 1.0, clamp(dt * 12, 0, 1));
          c.mesh.scale.setScalar(c.popScale);
        }
        if (c.fuseActive) {
          const prevSec = Math.ceil(c.fuseTimer);
          c.fuseTimer -= dt;
          const curSec = Math.ceil(c.fuseTimer);
          if (curSec !== prevSec && curSec > 0) {
            spatialAudio.playSpatialModalHit({ x: c.x, y: c.y, z: c.z, material: 'metal', impulse: 0.55 });
          }
          const pulse = Math.sin(elapsed * 26) > 0;
          c.mat.emissive.setHex(pulse ? 0xfef08a : 0xef4444);
          c.mat.emissiveIntensity = pulse ? 1.25 : 0.4;
          const s = 1.0 + (pulse ? 0.1 : -0.04);
          c.mesh.scale.setScalar(s);
          if (c.fuseTimer <= 0) {
            detonateFuseCrate(c);
          }
        }
      }

      // Collectible Lantern Fruits (InstancedMesh update)
      for (let i = 0; i < MAX_FRUITS; i++) {
        const f = activeFruits[i];
        if (!f || f.collected) {
          tmpDummy.position.set(0, -999, 0);
          tmpDummy.scale.set(0.001, 0.001, 0.001);
          tmpDummy.updateMatrix();
          fruitInst.setMatrixAt(i, tmpDummy.matrix);
          continue;
        }
        const bob = Math.sin(elapsed * 4.2 + f.phase) * 0.18;
        const dist = Math.hypot(f.x - body.x, (f.y + bob) - (body.y + 0.65), f.z - body.z);
        if (dist < 1.18) {
          f.collected = true;
          awardFruits(1, null);
          ctx.audio?.play('coin', 0.9);
          tmpDummy.position.set(0, -999, 0);
          tmpDummy.scale.set(0.001, 0.001, 0.001);
        } else {
          tmpDummy.position.set(f.x, f.y + bob, f.z);
          tmpDummy.rotation.set(0, elapsed * 2.8 + f.phase, 0);
          tmpDummy.scale.setScalar(1.0);
        }
        tmpDummy.updateMatrix();
        fruitInst.setMatrixAt(i, tmpDummy.matrix);
      }
      fruitInst.instanceMatrix.needsUpdate = true;

      // Patrol Crab Hazards
      for (const h of activeHazards) {
        if (!h.alive) continue;
        h.x = h.baseX + Math.sin(elapsed * 2.2 + h.phase) * (h.span || 1.8);
        h.grp.position.set(h.x, h.y + Math.abs(Math.sin(elapsed * 6.5 + h.phase)) * 0.12, h.z);
        h.grp.rotation.y = elapsed * 2.4 + h.phase;
        const dist = Math.hypot(h.x - body.x, h.y - (body.y + 0.45), h.z - body.z);
        if (dist < 0.95 && !spinWindow.isActive()) {
          if (body.vy < -1.0 && body.y > h.y + 0.25) {
            // Classic stomp!
            h.alive = false;
            h.grp.visible = false;
            body.vy = 10.2;
            juice.triggerHitstop(48);
            debrisPool.spawn({ x: h.x, y: h.y, z: h.z }, 0xef4444, 10, 5.5);
            ctx.audio?.play('woodClack', 1.1);
          } else {
            damagePlayer('hazard');
          }
        }
      }

      // Giant Tumbling Boulder (boulder_chase)
      if (boulderState.active) {
        const distAhead = boulderState.z - body.z;
        const catchup = distAhead > 11 ? 2.4 : 0;
        boulderState.z -= (boulderState.speed + catchup) * dt;
        boulderState.x = lerp(boulderState.x, body.x, clamp(dt * 1.8, 0, 1));
        boulderState.y = lerp(boulderState.y, body.y + 1.55, clamp(dt * 3.5, 0, 1));
        boulderGroup.position.set(boulderState.x, boulderState.y, boulderState.z);
        boulderMesh.rotation.x -= (boulderState.speed + catchup) * dt * 0.65;
        boulderState.rumbleCd -= dt;
        if (boulderState.rumbleCd <= 0 && distAhead < 14) {
          boulderState.rumbleCd = 0.42;
          spatialAudio.playSpatialModalHit({ x: boulderState.x, y: boulderState.y, z: boulderState.z, material: 'stone', impulse: 0.72 });
          juice.addTrauma(0.08);
        }
        const bDist = Math.hypot(boulderState.x - body.x, boulderState.z - body.z);
        if (bDist < 2.15 && Math.abs(boulderState.y - (body.y + 0.9)) < 2.4) {
          damagePlayer('boulder');
        }
      }

      // Multi-Phase Boss Encounter (18-frame telegraph -> Slam shockwave -> Spin Vulnerability)
      if (bossState.active) {
        const bd = bossRig.userData;
        bossState.timer -= dt;
        const phaseSpd = 0.85 + (bossState.phase - 1) * 0.35;

        if (bossState.fsm === 'patrol') {
          bossState.angle += dt * phaseSpd;
          bossState.x = Math.sin(bossState.angle) * 4.4;
          bossState.z = Math.cos(bossState.angle) * 4.4 - 1.2;
          bossRig.position.set(bossState.x, bossState.y + Math.sin(elapsed * 4) * 0.14, bossState.z);
          bossRig.lookAt(body.x, bossState.y, body.z);
          bd.armL.rotation.x = Math.sin(elapsed * 5) * 0.35;
          bd.armR.rotation.x = -Math.sin(elapsed * 5) * 0.35;
          bd.coreMat.color.setHex(0xef4444);
          bd.coreMat.emissive.setHex(0x991b1b);
          bd.telegraphMat.opacity = 0;
          if (bossState.timer <= 0) {
            bossState.fsm = 'telegraph';
            // Exact 18-frame telegraph window at 60 FPS (0.30s)
            bossState.timer = (activeLevel.bossSpec?.telegraphFrames || 18) / 60;
            spatialAudio.playSpatialModalHit({ x: bossState.x, y: bossState.y + 2, z: bossState.z, material: 'metal', impulse: 0.8 });
          }
        } else if (bossState.fsm === 'telegraph') {
          bd.armL.rotation.x = -2.4;
          bd.armR.rotation.x = -2.4;
          bd.coreMat.color.setHex(0xfef08a);
          bd.coreMat.emissive.setHex(0xf97316);
          bd.telegraphMat.opacity = 0.82;
          const pulse = 1.0 + Math.sin(elapsed * 32) * 0.14;
          bd.telegraphRing.scale.setScalar(pulse);
          if (bossState.timer <= 0) {
            bossState.fsm = 'slam';
            bossState.timer = 0.72;
            bossState.shockRadius = 1.2;
            bossState.shockActive = true;
            bossState.shockHitThisWave = false;
            bd.armL.rotation.x = 0.85;
            bd.armR.rotation.x = 0.85;
            bd.telegraphMat.opacity = 0;
            juice.addTrauma(0.45);
            spatialAudio.playSpatialModalHit({ x: bossState.x, y: bossState.y, z: bossState.z, material: 'stone', impulse: 1.0 });
            ctx.audio?.play('bump', 1.1);
          }
        } else if (bossState.fsm === 'slam') {
          bossState.shockRadius += (6.8 + bossState.phase * 1.4) * dt;
          bd.shockRing.scale.setScalar(bossState.shockRadius);
          bd.shockMat.opacity = clamp(1.0 - bossState.shockRadius / 11.5, 0, 0.85);
          // Check jumpable shockwave ring collision
          const distHero = Math.hypot(body.x - bossState.x, body.z - bossState.z);
          if (!bossState.shockHitThisWave && Math.abs(distHero - bossState.shockRadius) < 0.72 && body.y < 1.35) {
            bossState.shockHitThisWave = true;
            damagePlayer('boss_shockwave');
          }
          if (bossState.timer <= 0) {
            bossState.fsm = 'vulnerable';
            bossState.timer = Math.max(1.85, 2.75 - bossState.phase * 0.22);
            bossState.shockActive = false;
            bd.shockMat.opacity = 0;
          }
        } else if (bossState.fsm === 'vulnerable') {
          // Dizzy vulnerability window: glowing cyan-gold weak-spot!
          bd.armL.rotation.x = 0.25;
          bd.armR.rotation.x = 0.25;
          bd.coreMat.color.setHex(0x38bdf8);
          bd.coreMat.emissive.setHex(0x0284c7);
          bossRig.rotation.y += dt * 4.2;
          bd.telegraphMat.color.setHex(0x38bdf8);
          bd.telegraphMat.opacity = 0.55;
          bd.telegraphRing.scale.setScalar(1.25);
          if (bossState.timer <= 0) {
            bd.telegraphMat.color.setHex(0xf97316);
            bd.telegraphMat.opacity = 0;
            bossState.fsm = 'patrol';
            bossState.timer = Math.max(1.0, 1.9 - bossState.phase * 0.25);
          }
        }
      }

      // Goal Crystal spin & collection
      if (goalGroup.visible) {
        goalCrystal.rotation.y = elapsed * 2.4;
        goalCrystal.position.y = 1.45 + Math.sin(elapsed * 3.4) * 0.22;
        const gd = Math.hypot(goalGroup.position.x - body.x, goalGroup.position.z - body.z);
        if (gd < 1.55 && Math.abs(body.y - goalGroup.position.y) < 2.2) {
          completeActiveLevel();
        }
      }

      // Level 1-1 Zero-Text Diegetic Onboarding Signifier placement
      if (activeLevel.levelNumber === 1 && onboardingBeat <= 3) {
        onboardingGroup.visible = true;
        if (onboardingBeat === 1 && activeCrates[0] && !activeCrates[0].broken) {
          onboardingGroup.position.set(activeCrates[0].x, activeCrates[0].y + 2.1 + Math.sin(elapsed * 4) * 0.16, activeCrates[0].z);
        } else if (onboardingBeat === 2 && activePlatforms[1]) {
          onboardingGroup.position.set(activePlatforms[1].x, activePlatforms[1].y + 2.5 + Math.sin(elapsed * 4) * 0.16, activePlatforms[1].z);
        } else if (onboardingBeat === 3) {
          const bounceC = activeCrates.find((c) => c.type === 'bounce' && !c.broken);
          if (bounceC) {
            onboardingGroup.position.set(bounceC.x, bounceC.y + 2.2 + Math.sin(elapsed * 4) * 0.16, bounceC.z);
          } else {
            advanceOnboarding(4);
          }
        }
      } else {
        onboardingGroup.visible = false;
      }

      // Dynamic Mercy Assist: Orbiting Rescue Mask + Glowing Jump-Arc Guide Line
      if (mercyAssistActive && !hardcoreRelic) {
        if (rescueShieldHits > 0) {
          rescueMaskGroup.visible = true;
          const mAng = elapsed * 3.2;
          rescueMaskGroup.position.set(
            body.x + Math.cos(mAng) * 0.85,
            body.y + 1.25 + Math.sin(elapsed * 5.0) * 0.14,
            body.z + Math.sin(mAng) * 0.85
          );
          rescueMaskGroup.rotation.y = -mAng;
        } else {
          rescueMaskGroup.visible = false;
        }
        // Find next platform ahead to draw glowing parabolic jump arc
        let nextP = null;
        let bestScore = Infinity;
        for (const p of activePlatforms) {
          const ahead = activeLevel.railMode === 'side_bridge' ? (p.x - body.x) : (body.z - p.z);
          if (ahead > 1.2 && ahead < bestScore) {
            bestScore = ahead;
            nextP = p;
          }
        }
        if (nextP) {
          jumpArcLine.visible = true;
          for (let i = 0; i < ARC_PTS; i++) {
            const t = i / (ARC_PTS - 1);
            const ax = lerp(body.x, nextP.x, t);
            const az = lerp(body.z, nextP.z, t);
            const ay = lerp(body.y + 0.15, nextP.y + 0.55, t) + Math.sin(t * Math.PI) * 2.15;
            jumpArcPositions[i * 3] = ax;
            jumpArcPositions[i * 3 + 1] = ay;
            jumpArcPositions[i * 3 + 2] = az;
          }
          jumpArcGeo.attributes.position.needsUpdate = true;
        } else {
          jumpArcLine.visible = false;
        }
      } else {
        rescueMaskGroup.visible = false;
        jumpArcLine.visible = false;
      }
    }

    function updateHubInteractions(dt, enterPressed) {
      if (hubPortalCooldown > 0) hubPortalCooldown = Math.max(0, hubPortalCooldown - dt);
      worldCrystal.rotation.y = elapsed * 1.4;
      worldCrystal.position.y = 2.55 + Math.sin(elapsed * 2.6) * 0.22;
      hubNpc.userData.lantern.position.y = 1.82 + Math.sin(elapsed * 3.4) * 0.08;

      // Animate Warp Portals & check proximity
      nearbyPortalIdx = -1;
      for (const p of warpPortals) {
        p.swirl.rotation.z = elapsed * 1.8 + p.stageIdx;
        p.tCrystal.rotation.y = elapsed * 2.2;
        p.tGem.rotation.y = -elapsed * 2.4;
        p.tRelic.rotation.y = elapsed * 2.6;
        const d = Math.hypot(body.x - p.x, body.z - p.z);
        if (d < 2.2) nearbyPortalIdx = p.stageIdx;
        if (d < 1.25 && hubPortalCooldown <= 0) {
          const targetLvl = (activeWorld - 1) * 5 + (p.stageIdx + 1);
          loadLevel(targetLvl);
          return;
        }
      }

      // Check World Selector Floor Pads (W1..W5)
      if (hubPortalCooldown <= 0) {
        for (const wp of worldPads) {
          const d = Math.hypot(body.x - wp.x, body.z - wp.z);
          if (d < 0.72 && wp.world !== activeWorld) {
            activeWorld = wp.world;
            saveState.activeWorld = activeWorld;
            hubPortalCooldown = 0.45;
            setTargetAtmosphere(activeWorld - 1);
            refreshHubVisuals();
            ctx.audio?.play('marimbaNote', activeWorld);
            showBanner(`World ${activeWorld}: ${PLATFORMER_ABI.WORLDS[activeWorld - 1].name}`, 2.0);
          }
        }
      }

      // Pressing Enter in Hub warps into nearest portal (or Stage 1 of active World)
      if (enterPressed && hubPortalCooldown <= 0) {
        const sIdx = nearbyPortalIdx >= 0 ? nearbyPortalIdx : 0;
        loadLevel((activeWorld - 1) * 5 + (sIdx + 1));
      }
    }

    function computeExactShadowY() {
      if (mode === 'hub') return 0.03;
      let bestY = -999;
      for (const p of activePlatforms) {
        if (Math.abs(body.x - p.x) <= p.w * 0.5 + 0.35 && Math.abs(body.z - p.z) <= p.d * 0.5 + 0.35) {
          const topY = p.y + p.h * 0.5;
          if (topY <= body.y + 0.2 && topY > bestY) bestY = topY;
        }
      }
      for (const c of activeCrates) {
        if (c.broken) continue;
        if (Math.abs(body.x - c.x) <= 0.52 && Math.abs(body.z - c.z) <= 0.52) {
          const topY = c.y + 0.42;
          if (topY <= body.y + 0.2 && topY > bestY) bestY = topY;
        }
      }
      return bestY > -500 ? bestY + 0.03 : null;
    }

    function updateCameraRail(dt) {
      const desiredPos = scratchDesiredPos;
      const desiredLook = scratchDesiredLook;

      if (mode === 'hub') {
        desiredPos.set(body.x * 0.58, 6.8, body.z + 10.6);
        desiredLook.set(body.x * 0.4, 1.35, body.z - 4.2);
      } else if (activeLevel) {
        // Evaluate Catmull-Rom 3D Spline Rail from campaign level railPoints
        const s0 = activeLevel.spawn;
        const g0 = activeLevel.goal;
        let tNorm = 0;
        if (activeLevel.railMode === 'side_bridge') {
          tNorm = clamp((body.x - s0[0]) / Math.max(1, g0[0] - s0[0]), 0, 1);
        } else {
          tNorm = clamp((s0[2] - body.z) / Math.max(1, s0[2] - g0[2]), 0, 1);
        }
        const railPt = evalCatmullRom3D(activeLevel.railPoints, tNorm);

        if (activeLevel.railMode === 'side_bridge') {
          desiredPos.set(lerp(railPt[0], body.x + 1.4, 0.72), Math.max(railPt[1] + 0.2, body.y + 2.5), body.z + 11.4);
          desiredLook.set(body.x + 1.6, body.y + 0.9, body.z);
        } else if (activeLevel.railMode === 'boulder_chase') {
          // Camera pulls ahead facing hero & giant boulder!
          desiredPos.set(lerp(railPt[0], body.x, 0.58), Math.max(railPt[1] + 0.7, body.y + 3.2), body.z - 8.2);
          desiredLook.set(body.x * 0.85, body.y + 1.15, body.z + 2.8);
        } else if (activeLevel.railMode === 'boss_arena') {
          const midX = bossState.active ? lerp(body.x, bossState.x, 0.42) : body.x;
          const midZ = bossState.active ? lerp(body.z, bossState.z, 0.42) : body.z;
          desiredPos.set(midX * 0.75, 8.6, 14.8 + body.z * 0.18);
          desiredLook.set(midX, 1.4, midZ);
        } else {
          // Classic Crash Bandicoot forward corridor chase
          desiredPos.set(lerp(railPt[0], body.x, 0.58), Math.max(railPt[1] + 0.7, body.y + 3.2), body.z + 7.4);
          desiredLook.set(body.x * 0.72, body.y + 1.05, body.z - 5.4);
        }
      }

      const smooth = clamp(dt * 6.8, 0, 1);
      camPosCurrent.lerp(desiredPos, smooth);
      camLookCurrent.lerp(desiredLook, smooth);

      // Apply Console Juice Bus trauma-squared shake + dynamic +8 deg FOV boost kick
      const boostRatio = slideBoostTimer > 0 ? clamp(slideBoostTimer / 0.35, 0, 1) : 0;
      const rig = juice.sampleCameraRig(dt, boostRatio);
      if (Math.abs(camera.fov - rig.fovDeg) > 0.05) {
        camera.fov = rig.fovDeg;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);
      camera.rotation.x += rig.shakePitch;
      camera.rotation.y += rig.shakeYaw;
      camera.rotation.z += rig.shakeRoll;

      // Keep 3D Spatial Audio HRTF listener synced to camera
      scratchFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      spatialAudio.updateListener(
        [camera.position.x, camera.position.y, camera.position.z],
        [scratchFwd.x, scratchFwd.y, scratchFwd.z],
        [0, 1, 0]
      );
    }

    function computeTargetScreenPos() {
      const target = scratchTargetProj;
      if (mode === 'hub') {
        const p = warpPortals[nearbyPortalIdx >= 0 ? nearbyPortalIdx : 0];
        target.set(p.x, 1.6, p.z);
      } else if (goalGroup.visible) {
        target.set(goalGroup.position.x, goalGroup.position.y + 1.4, goalGroup.position.z);
      } else if (bossState.active) {
        target.set(bossState.x, bossState.y + 2.0, bossState.z);
      } else {
        target.set(body.x, body.y + 1.2, body.z);
      }
      target.project(camera);
      return {
        x: clamp((target.x + 1) * 0.5, 0.05, 0.95),
        y: clamp((1 - target.y) * 0.5, 0.05, 0.95)
      };
    }

    function emitHud() {
      const totalCrystals = Object.keys(saveState.crystals).length;
      const totalGems = Object.keys(saveState.crateGems).length;
      const totalRelics = Object.keys(saveState.relics).length;
      const wMeta = PLATFORMER_ABI.WORLDS[activeWorld - 1] || PLATFORMER_ABI.WORLDS[0];

      let scoreText = '';
      let subText = '';
      if (mode === 'hub') {
        scoreText = `W${activeWorld} ${wMeta.name} · 💎 ${totalCrystals}/25 · 📦 ${totalGems} · ⏱ ${totalRelics}`;
        const deeds = {
          bossesDefeated: saveState.bossesDefeated,
          relicsEarned: totalRelics,
          closeCalls: saveState.closeCalls,
          lastEvent: saveState.lastEvent
        };
        const npcLine = evaluateHubNpcDialogue('warp_room_guide', deeds, lang).text;
        subText = statusBannerT > 0
          ? statusBanner
          : (nearbyPortalIdx >= 0
            ? `Press Enter / Click to Warp → W${activeWorld}-${nearbyPortalIdx + 1} (${nearbyPortalIdx === 4 ? 'Boss' : 'Stage'})`
            : npcLine);
      } else if (activeLevel) {
        const hpStr = bossState.active ? ` · Boss HP ${bossState.hp}/${bossState.maxHp}` : '';
        scoreText = `${activeLevel.title} · 🍊 ${saveState.fruits} · ♥ ${saveState.lives} · 📦 ${smashedCrates}/${totalBreakableCrates}${hpStr}`;
        const modeTag = activeLevel.railMode === 'boulder_chase'
          ? 'RUN! Boulder Chase!'
          : activeLevel.railMode === 'boss_arena'
            ? (bossState.fsm === 'vulnerable' ? 'BOSS DIZZY — SPIN ATTACK NOW!' : 'Jump Shockwave · Wait for Opening')
            : `Time ${levelTime.toFixed(1)}s / Relic ${activeLevel.timeRelicTargetS}s`;
        const flags = [
          psxShaderOn ? 'Retro-Snap' : '',
          hardcoreRelic ? 'Hardcore' : (mercyAssistActive ? 'Mercy-Shield' : '')
        ].filter(Boolean).join(' · ');
        subText = statusBannerT > 0 ? statusBanner : (flags ? `${modeTag} · ${flags}` : modeTag);
      }

      ctx.onHud?.({
        score: scoreText,
        sub: subText,
        stage: mode === 'hub' ? activeWorld : activeLevelNumber,
        maxStage: 25,
        stars: Math.min(3, Math.floor(totalCrystals / 8) + (totalRelics > 0 ? 1 : 0)),
        scoreNum: totalCrystals * 1000 + totalGems * 500 + totalRelics * 750 + saveState.fruits * 10,
        targetScreenPos: computeTargetScreenPos()
      });
    }

    // Boot cleanly into the 3D Warp Room Hub
    loadMemoryCard();
    enterHub(true);

    const eraPipeline = applyEraPipeline({
      eraId: ERA_IDS.ERA_II,
      genreId: 'G07',
      renderer,
      scene,
      camera,
      canvas: ctx.canvas,
      THREE,
      calmMode: comfortMode,
      heroMeshes: [hero]
    });
    const chronoFeelSpec = getChronoFeelSpec('G07');
    const chronoFeel = createChronoFeelController({ genreId: 'G07', vector: chronoFeelSpec?.vector, calmMode: comfortMode });
    chronoFeel.initBreadcrumbs({ x: 0, y: 0.9, z: 0 }, { x: 0, z: -1 });
    const chronoFeelVisuals = attachChronoFeelStageVisuals(THREE, scene, chronoFeel, { accentHex: 0xfbbf24, sparkHex: 0x38bdf8 });

    // ========================================================================
    // 14. Public World Instance Interface
    // ========================================================================
    return {
      update(dt, input) {
        const rawDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
        if (statusBannerT > 0) statusBannerT = Math.max(0, statusBannerT - rawDt);

        // Sync Spatial Audio state with console Sound button
        spatialAudio.setEnabled(Boolean(ctx.audio?.isEnabled?.()));
        spatialAudio.setCalmMode(comfortMode);

        // Hitstop & hit-flash decay from Console Juice Bus
        const { simDt } = juice.consumeFrameDt(rawDt);
        elapsed += simDt;

        // Read keyboard + virtual stick + gamepad
        const gp = input?.gamepad || Showcase3DCore.pollGamepad();
        const keys = input?.keys || {};
        const ax = Number(input?.ax || 0) || ((input?.right ? 1 : 0) - (input?.left ? 1 : 0));
        const ay = Number(input?.ay || 0) || ((input?.up ? 1 : 0) - (input?.down ? 1 : 0));

        const jumpDown = Boolean(input?.action || keys.Space || gp.a);
        const spinDown = Boolean(keys.KeyX || keys.KeyJ || keys.ShiftLeft || keys.ShiftRight || gp.x || gp.rtPressed);
        const slideDown = Boolean(keys.KeyC || keys.ControlLeft || keys.ControlRight || gp.b || gp.ltPressed);
        const enterDown = Boolean(input?.enter || keys.Enter || gp.start || (mode === 'hub' && nearbyPortalIdx >= 0 && (gp.a || gp.y)));

        const ctrl = {
          ax: clamp(ax, -1, 1),
          ay: clamp(ay, -1, 1),
          jumpHeld: jumpDown,
          jumpPressed: jumpDown && !prevJumpDown,
          spinPressed: spinDown && !prevSpinDown,
          slidePressed: slideDown && !prevSlideDown
        };
        const enterPressed = enterDown && !prevEnterDown;
        prevJumpDown = jumpDown;
        prevSpinDown = spinDown;
        prevSlideDown = slideDown;
        prevEnterDown = enterDown;

        // Fixed 120 Hz Physics Substep Loop
        simAcc = Math.min(0.06, simAcc + simDt);
        let substeps = 0;
        let firstSub = true;
        while (simAcc >= FIXED_DT && substeps < 6) {
          stepFixed120Hz(FIXED_DT, firstSub ? ctrl : { ...ctrl, jumpPressed: false, spinPressed: false, slidePressed: false });
          simAcc -= FIXED_DT;
          substeps++;
          firstSub = false;
        }

        // Update mode-specific world systems
        if (mode === 'hub') {
          updateHubInteractions(simDt, enterPressed);
        } else {
          updateLevelEntities(simDt);
        }

        // Hero visual transform + squash-and-stretch + ribbon trail
        eraPipeline.update(simDt);
        squashY = lerp(squashY, 1.0, clamp(rawDt * 12, 0, 1));
        hero.position.set(body.x, body.y, body.z);
        hero.rotation.y = heroYaw;
        const horizSpeed = Math.hypot(body.vx, body.vz);
        hero.animate(elapsed, horizSpeed, !body.grounded, spinWindow.isActive(), slideWindow.isActive(), squashY);

        // Push subtle spin/slide ribbon trail
        if (spinWindow.isActive() || slideBoostTimer > 0) {
          const rOff = 0.55;
          ribbonTrail.push(
            { x: body.x - Math.cos(heroYaw) * rOff, y: body.y + 0.62, z: body.z + Math.sin(heroYaw) * rOff },
            { x: body.x + Math.cos(heroYaw) * rOff, y: body.y + 0.62, z: body.z - Math.sin(heroYaw) * rOff }
          );
        }

        // Always-visible high-contrast circular foot contact drop-shadow directly under character
        const shadowY = computeExactShadowY();
        if (shadowY !== null) {
          dropShadowMesh.visible = true;
          dropShadowMesh.position.set(body.x, shadowY, body.z);
          const heightAbove = Math.max(0, body.y - (shadowY - 0.03));
          const shadowScale = lerp(1.04, 0.44, clamp(heightAbove / 5.5, 0, 1));
          dropShadowMesh.scale.setScalar(shadowScale);
          dropShadowMat.opacity = lerp(0.94, 0.48, clamp(heightAbove / 6.5, 0, 1));
        } else {
          dropShadowMesh.visible = false;
        }

        // Atmosphere, Weather, Water, Pooled Debris & Particles
        applyAtmosphereStep(rawDt);
        updateWeatherParticles(rawDt);
        waterPlane.userData.uniforms.uTime.value = elapsed;
        debrisPool.update(simDt);
        updateParticles(simDt);

        // Catmull-Rom Spline Camera Rail + Render
        updateCameraRail(rawDt);
        renderer.render(scene, camera);
        emitHud();
      },

      onPointerDown(ndcX, ndcY) {
        scratchPtrNdc.set(ndcX, ndcY);
        raycaster.setFromCamera(scratchPtrNdc, camera);
        if (mode === 'hub') {
          // Clicking any Warp Portal warps directly into that stage!
          const portalMeshes = [];
          for (const p of warpPortals) portalMeshes.push(p.base, p.swirl, p.badge);
          const pHits = raycaster.intersectObjects(portalMeshes, false);
          if (pHits.length > 0 && typeof pHits[0].object.userData.portalStageIdx === 'number') {
            const sIdx = pHits[0].object.userData.portalStageIdx;
            loadLevel((activeWorld - 1) * 5 + (sIdx + 1));
            return;
          }
          // Clicking any World Pad W1..W5 switches chamber
          const wHits = raycaster.intersectObjects(worldPads.map((w) => w.mesh), false);
          if (wHits.length > 0 && typeof wHits[0].object.userData.worldPadIndex === 'number') {
            activeWorld = wHits[0].object.userData.worldPadIndex;
            saveState.activeWorld = activeWorld;
            setTargetAtmosphere(activeWorld - 1);
            refreshHubVisuals();
            ctx.audio?.play('marimbaNote', activeWorld);
            return;
          }
          // Clicking Hub floor walks hero there
          const fHits = raycaster.intersectObject(hubFloor, false);
          if (fHits.length > 0) {
            hubWalkTarget = { x: fHits[0].point.x, z: fHits[0].point.z };
          }
        } else {
          // Clicking inside a level executes a crisp Spin Attack!
          if (spinWindow.trigger()) {
            ctx.audio?.play('turboWhoosh', 0.65);
          }
        }
      },

      onGamepadButton(btn) {
        if (mode === 'hub' && (btn === 'lb' || btn === 'rb')) {
          activeWorld = ((activeWorld - 1 + (btn === 'rb' ? 1 : 4)) % 5) + 1;
          saveState.activeWorld = activeWorld;
          setTargetAtmosphere(activeWorld - 1);
          refreshHubVisuals();
          ctx.audio?.play('marimbaNote', activeWorld);
          showBanner(`World ${activeWorld}: ${PLATFORMER_ABI.WORLDS[activeWorld - 1].name}`, 2.0);
        } else if (btn === 'select' || (btn === 'north' && mode === 'level')) {
          enterHub(true);
          ctx.audio?.play('chime');
        } else if (btn === 'r3') {
          this.onAction('psx-shader');
        }
      },

      onKeyDown(code) {
        if (code === 'KeyH' || code === 'Escape') {
          enterHub(true);
        } else if (code === 'KeyP') {
          this.onAction('psx-shader');
        } else if (mode === 'hub' && code >= 'Digit1' && code <= 'Digit5') {
          const w = Number(code.slice(-1));
          activeWorld = clamp(w, 1, 5);
          saveState.activeWorld = activeWorld;
          setTargetAtmosphere(activeWorld - 1);
          refreshHubVisuals();
          ctx.audio?.play('marimbaNote', activeWorld);
        }
      },

      onAction(actionId) {
        if (actionId === 'return-hub') {
          enterHub(true);
          ctx.audio?.play('chime');
        } else if (actionId === 'next-world') {
          activeWorld = (activeWorld % 5) + 1;
          saveState.activeWorld = activeWorld;
          if (mode === 'hub') {
            setTargetAtmosphere(activeWorld - 1);
            refreshHubVisuals();
          } else {
            loadLevel((activeWorld - 1) * 5 + 1);
          }
          ctx.audio?.play('marimbaNote', activeWorld);
          showBanner(`World ${activeWorld}: ${PLATFORMER_ABI.WORLDS[activeWorld - 1].name}`, 2.0);
        } else if (actionId === 'psx-shader') {
          psxShaderOn = !psxShaderOn;
          psxUniforms.uPsxSnap.value = psxShaderOn ? 1.0 : 0.0;
          ctx.audio?.play('putt', 0.9);
          showBanner(psxShaderOn ? '320x240 Vertex Snap: ON' : '6th-Gen Smooth Shading: ON', 1.8);
        } else if (actionId === 'hardcore-relic') {
          hardcoreRelic = !hardcoreRelic;
          if (hardcoreRelic) {
            mercyAssistActive = false;
            rescueShieldHits = 0;
            rescueMaskGroup.visible = false;
            jumpArcLine.visible = false;
          }
          saveMemoryCard();
          ctx.audio?.play('crystalChime', 0.85);
          showBanner(hardcoreRelic ? 'Hardcore Relic Mode: Mercy Assist OFF' : 'Standard Mode: Mercy Assist Ready', 2.0);
        } else if (actionId === 'toggle-lang') {
          lang = lang === 'en' ? 'es' : 'en';
          ctx.audio?.play('chime');
        } else if (typeof actionId === 'string' && actionId.startsWith('world-')) {
          const w = clamp(Number(actionId.slice(6)) || 1, 1, 5);
          activeWorld = w;
          saveState.activeWorld = activeWorld;
          setTargetAtmosphere(activeWorld - 1);
          refreshHubVisuals();
        } else if (typeof actionId === 'string' && actionId.startsWith('warp-level-')) {
          const n = clamp(Number(actionId.slice(11)) || 1, 1, 25);
          loadLevel(n);
        }
      },

      enterHub,
      loadLevel,

      nextStage() {
        if (mode === 'hub') {
          loadLevel((activeWorld - 1) * 5 + 1);
        } else {
          const nextNum = (activeLevelNumber % 25) + 1;
          loadLevel(nextNum);
        }
      },

      setComfort(val) {
        comfortMode = Boolean(val);
        juice.setCalmMode(comfortMode);
        spatialAudio.setCalmMode(comfortMode);
        if (comfortMode && psxShaderOn) {
          psxShaderOn = false;
          psxUniforms.uPsxSnap.value = 0.0;
        }
      },

      resize(w, h) {
        studio.resize(w, h);
      },

      reset() {
        if (mode === 'level' && activeLevel) {
          loadLevel(activeLevel.levelNumber);
        } else {
          enterHub(true);
        }
      },

      getStats() {
        const mem = renderer?.info?.memory || { geometries: 0, textures: 0 };
        const ren = renderer?.info?.render || { calls: 0, triangles: 0 };
        const totalCrystals = Object.keys(saveState.crystals).length;
        const totalCrateGems = Object.keys(saveState.crateGems).length;
        const totalRelics = Object.keys(saveState.relics).length;
        return {
          webgl2: studio.isWebGL2,
          genreId: 'G07',
          eraId: ERA_IDS.ERA_II,
          eraLabel: ERA_PROFILES[ERA_IDS.ERA_II].label,
          accessTier: ACCESS_TIERS.FREE_FOREVER,
          accessBadge: ACCESS_BADGES.FREE_FOREVER,
          eraTelemetry: eraPipeline.getTelemetry(),
          meshCount: studio.countMeshes(),
          mode,
          activeWorld,
          activeLevelNumber,
          stage: mode === 'hub' ? activeWorld : activeLevelNumber,
          maxStage: 25,
          stars,
          scoreNum: totalCrystals * 1000 + totalCrateGems * 500 + totalRelics * 750 + saveState.fruits * 10,
          crystals: totalCrystals,
          crateGems: totalCrateGems,
          relics: totalRelics,
          fruits: saveState.fruits,
          lives: saveState.lives,
          bossesDefeated: saveState.bossesDefeated,
          mercyAssistActive,
          hardcoreRelic,
          psxShaderOn,
          onboardingBeat,
          onboardingPolicy: DIEGETIC_ONBOARDING_V1.byGenre.G07,
          rapierBackend: rapierStatus.backend,
          geometries: mem.geometries,
          textures: mem.textures,
          calls: ren.calls,
          triangles: ren.triangles,
          activeGlbCount: glbTracker.getLoadedCount(),
          memory: { geometries: mem.geometries, textures: mem.textures },
          render: { calls: ren.calls, triangles: ren.triangles },
          targetScreenPos: computeTargetScreenPos()
        };
      },

      dispose() {
        chronoFeelVisuals.dispose();
        eraPipeline.dispose();
        debrisPool.dispose();
        ribbonTrail.dispose();
        juice.dispose();
        spatialAudio.dispose();
        glbTracker.dispose();
        for (const tex of extraTexturesToDispose) {
          if (tex && typeof tex.dispose === 'function') tex.dispose();
        }
        studio.dispose();
      }
    };
  }
};

export default WORLD_BRAMBLE_WARP_HUB_PS1;
