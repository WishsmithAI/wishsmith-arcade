// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Flagship #3 (G19): Skybridge Ace Wing PS2 — Dedicated 120 Hz 4-Force Fixed-Wing Flight
// & 20-Sortie Campaign Kernel with 4 Unlockable Aircraft, 30 km Island Archipelago,
// 3 Paved Runways with PAPI Glideslope Beacons, Diegetic PS2 Flight Instrument HUD,
// Console Juice Bus, 3D Spatial Audio Bus, PS2 Chapter Atmospheres, Mercy Assist, & Carrier NPC.

import { THREE, Showcase3DCore } from '../showcase_3d_engine.js';
import {
  FIXED_DT,
  clamp,
  lerp,
  AERO_AIRCRAFT_ROSTER,
  AERO_RUNWAYS,
  getIslandTerrainHeight,
  stepAircraft4Force120Hz,
  buildAeroFlight20SortieCampaign,
  DIEGETIC_ONBOARDING_V1,
  MERCY_ASSIST_POLICY_V1,
  PS2_CHAPTER_ATMOSPHERE_PRESETS,
  interpolateAtmospherePreset,
  evaluateHubNpcDialogue
} from './campaign_cartridge_abi_v1.js';
import { createConsoleJuiceBus } from './console_juice_bus.js';
import { createSpatialAudioBus } from './spatial_audio_bus.js';
import {
  HERO60_URLS,
  createSmartGlbTracker,
  createPs2PixelAtlas
} from './ps2_asset_loader.js';
import {
  applyEraPipeline,
  notifyPassGateStage1Complete,
  ERA_IDS,
  ERA_PROFILES,
  ACCESS_TIERS,
  ACCESS_BADGES
} from './era_pipeline_router.js';
import { createChronoFeelController, attachChronoFeelStageVisuals } from './chrono_feel_v1.js';
import { getChronoFeelSpec } from './feel/index.js';

const MAX_WAYPOINT_RINGS = 12;
const MAX_THERMALS = 8;
const CONVOY_SHIP_COUNT = 5;
const CLOUD_PUFF_COUNT = 72;
const RAIN_PARTICLE_COUNT = 360;
const ARCHIPELAGO_SIZE = 7200; // Covers active 30 km visual horizon with crisp terrain around all 3 runways
const OCEAN_SIZE = 30000; // Full 30 km archipelago ocean expanse

function createDetRng(seed) {
  let s = (Number(seed) >>> 0) || 1337;
  return function next() {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function calcMedal(stars) {
  if (stars >= 3) return 'Gold';
  if (stars === 2) return 'Silver';
  return 'Bronze';
}

// ============================================================================
// 1. 30 km Archipelago Heightmap & Gerstner Ocean Builders
// ============================================================================

function buildArchipelagoTerrainMesh(terrainTex = null) {
  const segs = 112;
  const geo = new THREE.PlaneGeometry(ARCHIPELAGO_SIZE, ARCHIPELAGO_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  // Center mesh around archipelago action core (-200, -1400) so all 3 runways & sorties sit on rich terrain
  const offsetX = 0;
  const offsetZ = -1400;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = lx + offsetX;
    const wz = lz + offsetZ;
    const h = getIslandTerrainHeight(wx, wz);
    pos.setY(i, h > 0.05 ? h : -3.5);

    if (h <= 0.2) {
      c.setHex(0x164e63); // submerged reef floor
    } else if (h < 3.6) {
      c.setHex(0xe7d2a7); // coral sand beach
    } else if (h < 14.5) {
      c.setHex(0x3f8f4e); // coastal emerald foliage
    } else if (h < 27.0) {
      c.setHex(0x5f7b46); // highland olive ridge
    } else if (h < 38.0) {
      c.setHex(0x8c735b); // amber volcanic cliff
    } else {
      c.setHex(0xd8e2ea); // mist peak
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: terrainTex || null,
    roughness: 0.86,
    metalness: 0.04,
    flatShading: true
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(offsetX, 0, offsetZ);
  mesh.receiveShadow = true;
  return mesh;
}

function buildGerstnerOceanMesh() {
  const geo = new THREE.PlaneGeometry(OCEAN_SIZE, OCEAN_SIZE, 64, 64);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uWaveAmp: { value: 0.28 },
    uDeepColor: { value: new THREE.Color(0x0b4c74) },
    uShallowColor: { value: new THREE.Color(0x1494b8) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.78, 0.35).normalize() },
    uSunTint: { value: new THREE.Color(0xfff3d1) }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: false,
    vertexShader: `
      uniform float uTime;
      uniform float uWaveAmp;
      varying vec3 vWorldPos;
      varying float vCrest;
      varying vec3 vNorm;
      void main() {
        vec3 p = position;
        float t = uTime;
        float amp = max(0.08, uWaveAmp) * 2.2;
        float w1 = sin(p.x * 0.018 + p.z * 0.012 + t * 1.45) * amp;
        float w2 = cos(p.x * 0.011 - p.z * 0.022 + t * 1.12) * amp * 0.72;
        float w3 = sin((p.x - p.z) * 0.031 - t * 2.0) * amp * 0.35;
        p.y += w1 + w2 + w3;
        float dx = cos(p.x * 0.018 + p.z * 0.012 + t * 1.45) * 0.04 * amp;
        float dz = -sin(p.x * 0.011 - p.z * 0.022 + t * 1.12) * 0.04 * amp;
        vNorm = normalize(vec3(-dx, 1.0, -dz));
        vCrest = clamp((w1 + w2 + w3) / (amp * 2.0) + 0.5, 0.0, 1.0);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunTint;
      varying vec3 vWorldPos;
      varying float vCrest;
      varying vec3 vNorm;
      void main() {
        vec3 N = normalize(vNorm);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        float glintWave = sin(vWorldPos.x * 0.075 + uTime * 1.9) * cos(vWorldPos.z * 0.068 - uTime * 1.5);
        vec3 col = mix(uDeepColor, uShallowColor, clamp(vCrest * 0.65 + fresnel * 0.35, 0.0, 1.0));
        float foam = smoothstep(0.76, 0.96, vCrest + glintWave * 0.14);
        col = mix(col, vec3(0.88, 0.96, 1.0), foam * 0.28);
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0);
        col += uSunTint * spec * 0.72;
        col += vec3(0.45, 0.76, 0.95) * fresnel * 0.24;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, -1400);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ============================================================================
// 2. Paved Runways, Glowing PAPI Glideslope Beacons & Carrier Deck Officer NPC
// ============================================================================

function buildRunwaysAndCarrierNpc(scene, atlases, glbTracker) {
  const runwayGroup = new THREE.Group();
  const tarmacMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    map: atlases?.runwayTex || null,
    roughness: 0.85,
    metalness: 0.08
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    map: atlases?.warpStoneTex || null,
    roughness: 0.45,
    emissive: 0x78350f,
    emissiveIntensity: 0.35
  });
  const hangarMat = Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.55, metalness: 0.25, flatShading: true });
  const roofMat = Showcase3DCore.createRimMaterial(0x38bdf8, { roughness: 0.4, metalness: 0.2 });
  if (atlases?.liveryTex) {
    hangarMat.map = atlases.liveryTex;
    hangarMat.needsUpdate = true;
    roofMat.map = atlases.liveryTex;
    roofMat.needsUpdate = true;
  }
  const towerMat = Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.6, metalness: 0.2, flatShading: true });
  if (atlases?.warpStoneTex) {
    towerMat.map = atlases.warpStoneTex;
    towerMat.needsUpdate = true;
  }

  const papiMatrices = [];
  const papiColors = [];
  const dummy = new THREE.Object3D();

  for (const rw of AERO_RUNWAYS) {
    const grp = new THREE.Group();
    grp.position.set(rw.x, rw.y, rw.z);
    grp.rotation.y = rw.headingRad || 0;

    // Runway slab
    const deckGeo = new THREE.BoxGeometry(rw.width, 1.2, rw.length);
    const deck = new THREE.Mesh(deckGeo, tarmacMat);
    deck.position.y = -0.55;
    deck.receiveShadow = true;
    grp.add(deck);

    // Center dashed line (merged into 1 instanced or simple bar strip)
    const centerGeo = new THREE.BoxGeometry(1.1, 0.08, rw.length * 0.86);
    const centerLine = new THREE.Mesh(centerGeo, stripeMat);
    centerLine.position.y = 0.06;
    grp.add(centerLine);

    // Threshold piano keys
    const threshGeo = new THREE.BoxGeometry(rw.width * 0.72, 0.08, 4.5);
    const tFront = new THREE.Mesh(threshGeo, accentMat);
    tFront.position.set(0, 0.07, -rw.length * 0.44);
    grp.add(tFront);
    const tBack = new THREE.Mesh(threshGeo, accentMat);
    tBack.position.set(0, 0.07, rw.length * 0.44);
    grp.add(tBack);

    // Control tower / Hangar beside Harbor Runway Alpha & Carrier Spire
    if (rw.id === 'runway_alpha' || rw.id === 'carrier_spire') {
      const hangar = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 28), hangarMat);
      hangar.position.set(rw.width * 0.5 + 16, 4.8, 12);
      hangar.castShadow = true;
      grp.add(hangar);

      const roof = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 28, 8, 1, false, 0, Math.PI), roofMat);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.y = Math.PI / 2;
      roof.position.set(rw.width * 0.5 + 16, 9.6, 12);
      grp.add(roof);

      const tower = new THREE.Mesh(new THREE.BoxGeometry(7, 22, 7), towerMat);
      tower.position.set(rw.width * 0.5 + 14, 11, -18);
      grp.add(tower);

      if (glbTracker) {
        if (rw.id === 'runway_alpha') {
          const domeAnchor = new THREE.Group();
          domeAnchor.position.set(rw.width * 0.5 + 14, 21.5, -18);
          grp.add(domeAnchor);
          glbTracker.attach(domeAnchor, HERO60_URLS.observatory_dome, { targetHeight: 16 });

          const oakAnchor = new THREE.Group();
          oakAnchor.position.set(-(rw.width * 0.5 + 26), 0, -28);
          grp.add(oakAnchor);
          glbTracker.attach(oakAnchor, HERO60_URLS.hollow_oak, { targetHeight: 22 });
        } else if (rw.id === 'carrier_spire') {
          const archAnchor = new THREE.Group();
          archAnchor.position.set(0, 0, -rw.length * 0.48);
          grp.add(archAnchor);
          glbTracker.attach(archAnchor, HERO60_URLS.crystal_arch, { targetHeight: 34 });
        }
      }
    }

    runwayGroup.add(grp);

    // Compute world-space positions for edge & PAPI glideslope beacons
    const cosH = Math.cos(rw.headingRad || 0);
    const sinH = Math.sin(rw.headingRad || 0);
    const toWorld = (lx, ly, lz) => ({
      x: rw.x + lx * cosH + lz * sinH,
      y: rw.y + ly,
      z: rw.z - lx * sinH + lz * cosH
    });

    // Edge beacons (8 pairs along length)
    for (let k = 0; k < 8; k++) {
      const lz = lerp(-rw.length * 0.46, rw.length * 0.46, k / 7);
      for (const side of [-1, 1]) {
        const wp = toWorld(side * (rw.width * 0.5 + 1.5), 1.4, lz);
        dummy.position.set(wp.x, wp.y, wp.z);
        dummy.scale.set(1.2, 1.2, 1.2);
        dummy.updateMatrix();
        papiMatrices.push(dummy.matrix.clone());
        papiColors.push(k === 0 || k === 7 ? 0x22c55e : 0xfacc15);
      }
    }

    // 4-light PAPI glideslope bar on left side of approach threshold (2 white, 2 red)
    for (let p = 0; p < 4; p++) {
      const wp = toWorld(-(rw.width * 0.5 + 5 + p * 3.4), 2.1, -rw.length * 0.38);
      dummy.position.set(wp.x, wp.y, wp.z);
      dummy.scale.set(1.9, 1.9, 1.9);
      dummy.updateMatrix();
      papiMatrices.push(dummy.matrix.clone());
      papiColors.push(p < 2 ? 0xffffff : 0xef4444);
    }
  }

  // Single InstancedMesh for ALL runway & PAPI glowing beacons
  const beaconGeo = new THREE.OctahedronGeometry(0.95, 0);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const beaconInst = new THREE.InstancedMesh(beaconGeo, beaconMat, papiMatrices.length);
  const col = new THREE.Color();
  for (let i = 0; i < papiMatrices.length; i++) {
    beaconInst.setMatrixAt(i, papiMatrices[i]);
    col.setHex(papiColors[i]);
    beaconInst.setColorAt(i, col);
  }
  beaconInst.instanceMatrix.needsUpdate = true;
  if (beaconInst.instanceColor) beaconInst.instanceColor.needsUpdate = true;
  runwayGroup.add(beaconInst);

  // Carrier Deck Officer Vance Hub NPC standing on apron beside Runway Alpha (Hero-60 Stagehand Bot Smart GLB)
  const npcGroup = new THREE.Group();
  npcGroup.position.set(27, AERO_RUNWAYS[0].y + 0.1, 24);
  const npcVestMat = Showcase3DCore.createRimMaterial(0xfacc15, { roughness: 0.45, emissive: 0x854d0e, emissiveIntensity: 0.35 });
  const npcSuitMat = Showcase3DCore.createRimMaterial(0x1e3a5f, { roughness: 0.6 });
  const npcHelmetMat = Showcase3DCore.createRimMaterial(0xf8fafc, { roughness: 0.35 });
  if (atlases?.liveryTex) {
    npcVestMat.map = atlases.liveryTex;
    npcVestMat.needsUpdate = true;
    npcSuitMat.map = atlases.liveryTex;
    npcSuitMat.needsUpdate = true;
  }
  const npcWandMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const npcFallback = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.6, 8), npcVestMat);
  body.position.y = 1.65;
  npcFallback.add(body);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 1.0, 8), npcSuitMat);
  legs.position.y = 0.5;
  npcFallback.add(legs);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), npcHelmetMat);
  head.position.y = 2.8;
  npcFallback.add(head);
  npcGroup.add(npcFallback);

  if (glbTracker) {
    glbTracker.attach(npcGroup, HERO60_URLS.stagehand_bot, {
      targetHeight: 3.15,
      fallbackNodes: [npcFallback]
    });
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.75, 2.2, 0);
  const wandL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.18), npcWandMat);
  wandL.position.y = 0.55;
  leftArm.add(wandL);
  npcGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.75, 2.2, 0);
  const wandR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.18), npcWandMat);
  wandR.position.y = 0.55;
  rightArm.add(wandR);
  npcGroup.add(rightArm);

  const npcHalo = Showcase3DCore.createGlowHalo(0xfacc15, 5.2);
  npcHalo.position.set(0, 3.8, 0);
  npcGroup.add(npcHalo);

  runwayGroup.add(npcGroup);
  scene.add(runwayGroup);

  return {
    runwayGroup,
    beaconInst,
    npcRig: { group: npcGroup, leftArm, rightArm, halo: npcHalo }
  };
}

// ============================================================================
// 3. Crisp Low-Poly PS2 Meshes for All 4 Unlockable Aircraft
// ============================================================================

function buildAircraftMesh(aircraftId, liveryTex) {
  const group = new THREE.Group();
  let prop = null;
  let afterburner = null;
  const leftAileron = new THREE.Group();
  const rightAileron = new THREE.Group();
  let wingSpanHalf = 5.1;
  let cockpitOffset = new THREE.Vector3(0, 1.15, -0.45);
  const applyLivery = (mat) => {
    if (liveryTex && mat) {
      mat.map = liveryTex;
      mat.needsUpdate = true;
    }
    return mat;
  };

  const glassMat = Showcase3DCore.createRimMaterial(0x38bdf8, {
    roughness: 0.14,
    metalness: 0.65,
    rimColor: 0xe0f2fe,
    rimStrength: 0.55
  });
  const darkMat = applyLivery(Showcase3DCore.createRimMaterial(0x334155, { roughness: 0.6, metalness: 0.3 }));
  const aileronMat = applyLivery(Showcase3DCore.createRimMaterial(0xfacc15, { roughness: 0.42, flatShading: true }));

  if (aircraftId === 'coral_biplane') {
    wingSpanHalf = 5.1;
    cockpitOffset.set(0, 1.35, -0.2);
    const bodyMat = applyLivery(Showcase3DCore.createRimMaterial(0xe11d48, { roughness: 0.42, flatShading: true }));
    const wingMat = applyLivery(Showcase3DCore.createRimMaterial(0xfef3c7, { roughness: 0.48, flatShading: true }));

    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 6.2), bodyMat);
    fuselage.castShadow = true;
    group.add(fuselage);

    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 1.1, 8), darkMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -3.45;
    group.add(nose);

    const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 1.65), wingMat);
    lowerWing.position.set(0, -0.25, -0.75);
    lowerWing.castShadow = true;
    group.add(lowerWing);

    const upperWing = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.22, 1.65), bodyMat);
    upperWing.position.set(0, 1.45, -0.95);
    upperWing.castShadow = true;
    group.add(upperWing);

    for (const sx of [-3.4, -1.2, 1.2, 3.4]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.7, 0.16), darkMat);
      strut.position.set(sx, 0.6, -0.85);
      group.add(strut);
    }

    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 1.35), bodyMat);
    tailV.position.set(0, 0.9, 2.75);
    group.add(tailV);
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 1.05), wingMat);
    tailH.position.set(0, 0.35, 2.75);
    group.add(tailH);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 1.25), glassMat);
    canopy.position.set(0, 0.75, 0.2);
    group.add(canopy);

    // Animated wooden propeller
    prop = new THREE.Group();
    prop.position.set(0, 0, -4.05);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.22, 0.08), aileronMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.55, 0.08), aileronMat);
    prop.add(blade, blade2);
    group.add(prop);

    // Subtle exhaust boost glow
    afterburner = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.75 })
    );
    afterburner.rotation.x = Math.PI / 2;
    afterburner.position.set(0, -0.1, 3.9);
    group.add(afterburner);

    leftAileron.position.set(-3.7, -0.25, 0.1);
    leftAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.46), aileronMat));
    rightAileron.position.set(3.7, -0.25, 0.1);
    rightAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.46), aileronMat));
    group.add(leftAileron, rightAileron);
  } else if (aircraftId === 'canyon_interceptor') {
    wingSpanHalf = 5.7;
    cockpitOffset.set(0, 1.05, -0.95);
    const hullMat = applyLivery(Showcase3DCore.createRimMaterial(0xf97316, { roughness: 0.36, metalness: 0.22, flatShading: true }));
    const trimMat = applyLivery(Showcase3DCore.createRimMaterial(0x475569, { roughness: 0.45, metalness: 0.4, flatShading: true }));

    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.92, 7.6), hullMat);
    fuselage.castShadow = true;
    group.add(fuselage);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.4, 6), trimMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -4.95;
    group.add(nose);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.2, 2.2), hullMat);
    wing.position.set(0, -0.05, -0.35);
    wing.castShadow = true;
    group.add(wing);

    for (const sx of [-1.85, 1.85]) {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 4.6), trimMat);
      boom.position.set(sx, 0.1, 1.65);
      group.add(boom);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 1.45), hullMat);
      fin.position.set(sx, 0.95, 3.35);
      group.add(fin);
    }
    const tailBridge = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 0.95), trimMat);
    tailBridge.position.set(0, 1.45, 3.35);
    group.add(tailBridge);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 2.1), glassMat);
    canopy.position.set(0, 0.68, -1.1);
    group.add(canopy);

    afterburner = new THREE.Group();
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.86 });
    for (const sx of [-0.55, 0.55]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.6, 8), flameMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(sx, 0, 4.85);
      afterburner.add(cone);
    }
    group.add(afterburner);

    leftAileron.position.set(-4.3, -0.05, 0.82);
    leftAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.48), aileronMat));
    rightAileron.position.set(4.3, -0.05, 0.82);
    rightAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.48), aileronMat));
    group.add(leftAileron, rightAileron);
  } else if (aircraftId === 'sea_rescue_amphibian') {
    wingSpanHalf = 7.4;
    cockpitOffset.set(0, 1.15, -1.25);
    const hullMat = applyLivery(Showcase3DCore.createRimMaterial(0xfacc15, { roughness: 0.42, flatShading: true }));
    const whiteMat = applyLivery(Showcase3DCore.createRimMaterial(0xf8fafc, { roughness: 0.46, flatShading: true }));

    const boatHull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.3, 7.8), whiteMat);
    boatHull.position.y = -0.25;
    boatHull.castShadow = true;
    group.add(boatHull);

    const highWing = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.24, 1.9), hullMat);
    highWing.position.set(0, 1.05, -0.45);
    highWing.castShadow = true;
    group.add(highWing);

    for (const sx of [-4.6, 4.6]) {
      const floatPod = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 2.6), hullMat);
      floatPod.position.set(sx, -0.45, -0.5);
      group.add(floatPod);
      const pStrut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.2), darkMat);
      pStrut.position.set(sx, 0.3, -0.5);
      group.add(pStrut);
    }

    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 1.6), hullMat);
    tailV.position.set(0, 1.25, 3.3);
    group.add(tailV);
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.1), whiteMat);
    tailH.position.set(0, 1.85, 3.3);
    group.add(tailH);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 1.85), glassMat);
    canopy.position.set(0, 0.55, -2.0);
    group.add(canopy);

    prop = new THREE.Group();
    prop.position.set(0, 1.45, -1.65);
    prop.add(
      new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 0.08), darkMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.08), darkMat)
    );
    group.add(prop);

    afterburner = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 1.9, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    afterburner.rotation.x = Math.PI / 2;
    afterburner.position.set(0, 1.35, 1.1);
    group.add(afterburner);

    leftAileron.position.set(-5.7, 1.05, 0.58);
    leftAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 0.5), whiteMat));
    rightAileron.position.set(5.7, 1.05, 0.58);
    rightAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 0.5), whiteMat));
    group.add(leftAileron, rightAileron);
  } else {
    // supersonic_striker ("Starforged Delta Striker")
    wingSpanHalf = 5.4;
    cockpitOffset.set(0, 0.95, -1.35);
    const deltaMat = applyLivery(Showcase3DCore.createRimMaterial(0x312e81, { roughness: 0.28, metalness: 0.45, rimColor: 0x38bdf8, rimStrength: 0.48, flatShading: true }));
    const goldMat = applyLivery(Showcase3DCore.createRimMaterial(0xfacc15, { roughness: 0.3, metalness: 0.6, flatShading: true }));

    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.95, 9.2, 6), deltaMat);
    fuselage.rotation.x = -Math.PI / 2;
    fuselage.scale.set(1.25, 1.0, 0.65);
    fuselage.castShadow = true;
    group.add(fuselage);

    const deltaWing = new THREE.Mesh(new THREE.ConeGeometry(5.6, 5.8, 3), deltaMat);
    deltaWing.rotation.x = -Math.PI / 2;
    deltaWing.scale.set(1.0, 1.0, 0.06);
    deltaWing.position.set(0, -0.08, 0.85);
    deltaWing.castShadow = true;
    group.add(deltaWing);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 5.4), goldMat);
    stripe.position.set(0, 0.38, 0.3);
    group.add(stripe);

    for (const sx of [-1.45, 1.45]) {
      const stab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 1.85), goldMat);
      stab.position.set(sx, 0.85, 3.05);
      stab.rotation.z = sx < 0 ? 0.26 : -0.26;
      group.add(stab);
    }

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.54, 2.35), glassMat);
    canopy.position.set(0, 0.56, -1.2);
    group.add(canopy);

    afterburner = new THREE.Group();
    const abOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 3.4, 10),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.82 })
    );
    abOuter.rotation.x = Math.PI / 2;
    abOuter.position.set(0, 0, 5.3);
    const abCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 2.2, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 })
    );
    abCore.rotation.x = Math.PI / 2;
    abCore.position.set(0, 0, 4.9);
    afterburner.add(abOuter, abCore);
    group.add(afterburner);

    leftAileron.position.set(-3.3, -0.08, 3.25);
    leftAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.52), goldMat));
    rightAileron.position.set(3.3, -0.08, 3.25);
    rightAileron.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.52), goldMat));
    group.add(leftAileron, rightAileron);
  }

  // Shared compact 3-point landing gear struts (visible underneath)
  const gearMat = darkMat;
  for (const [gx, gz] of [[0, -2.2], [-1.4, 0.8], [1.4, 0.8]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 6), gearMat);
    strut.position.set(gx, -1.05, gz);
    group.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8), gearMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, -1.72, gz);
    group.add(wheel);
  }

  return { group, prop, afterburner, leftAileron, rightAileron, wingSpanHalf, cockpitOffset };
}

// ============================================================================
// 4. Diegetic PS2 Flight Instrument HUD (Single Reusable CanvasTexture Quad)
// ============================================================================

function createFlightInstrumentHud(renderer) {
  const hudW = 640;
  const hudH = 360;
  const hasDoc = typeof document !== 'undefined';
  const canvas = hasDoc ? document.createElement('canvas') : null;
  if (canvas) {
    canvas.width = hudW;
    canvas.height = hudH;
  }
  const g = canvas ? canvas.getContext('2d') : null;

  const tex = canvas ? new THREE.CanvasTexture(canvas) : new THREE.DataTexture(new Uint8Array(4), 1, 1);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

  const hudScene = new THREE.Scene();
  const hudCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const quadMesh = new THREE.Mesh(quadGeo, quadMat);
  hudScene.add(quadMesh);

  let redrawAccum = 0;

  function draw(state, info, dt) {
    if (!g) return;
    redrawAccum += dt;
    if (redrawAccum < 0.032) return; // ~30 Hz crisp HUD refresh, zero texture allocs
    redrawAccum = 0;

    g.clearRect(0, 0, hudW, hudH);
    const cx = hudW * 0.5;
    const cy = hudH * 0.5;

    // 1. Afterburner radial speed-lines (from Console Juice Bus)
    if (info.speedLinesAlpha > 0.02) {
      g.save();
      g.strokeStyle = `rgba(186, 230, 253, ${(info.speedLinesAlpha * 0.72).toFixed(2)})`;
      g.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + (info.elapsed * 0.45);
        const rIn = 155 + ((i * 23) % 35);
        const rOut = 320;
        g.beginPath();
        g.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn * 0.65);
        g.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut * 0.65);
        g.stroke();
      }
      g.restore();
    }

    const hudCol = state.stalled ? '#f87171' : '#38f9b4';
    g.strokeStyle = hudCol;
    g.fillStyle = hudCol;
    g.lineWidth = 1.6;
    g.font = '700 12px ui-monospace, Consolas, monospace';

    // 2. Artificial Horizon Bank Bar & Pitch Ladder (center reticle)
    g.save();
    g.translate(cx, cy);
    g.rotate(-state.roll);
    const pitchPx = clamp(state.pitch * 135, -72, 72);
    for (let deg = -20; deg <= 20; deg += 10) {
      const y = pitchPx - deg * 2.4;
      if (Math.abs(y) > 70) continue;
      const half = deg === 0 ? 52 : 28;
      g.beginPath();
      if (deg < 0) g.setLineDash([4, 4]);
      else g.setLineDash([]);
      g.moveTo(-half, y);
      g.lineTo(-14, y);
      g.moveTo(14, y);
      g.lineTo(half, y);
      g.stroke();
    }
    g.setLineDash([]);
    // Bank pointer arc
    g.beginPath();
    g.arc(0, 0, 76, -Math.PI * 0.75, -Math.PI * 0.25);
    g.stroke();
    g.restore();

    // Fixed aircraft boresight chevron
    g.beginPath();
    g.moveTo(cx - 12, cy + 4);
    g.lineTo(cx, cy - 3);
    g.lineTo(cx + 12, cy + 4);
    g.stroke();

    // 3. Compass Heading Tape (top center)
    const hdgDeg = ((Math.round((-state.yaw * 180) / Math.PI) % 360) + 360) % 360;
    g.fillStyle = 'rgba(15, 23, 42, 0.45)';
    g.fillRect(cx - 95, 10, 190, 22);
    g.strokeStyle = hudCol;
    g.strokeRect(cx - 95, 10, 190, 22);
    g.fillStyle = hudCol;
    g.textAlign = 'center';
    g.fillText(`HDG ${String(hdgDeg).padStart(3, '0')}°  ·  ${info.cameraMode === 'cockpit' ? 'COCKPIT' : 'CHASE'}`, cx, 25);

    // 4. Airspeed Tape (Knots) + Soft-Stall Chevron Warning (left)
    const knots = Math.round(state.speed * 1.94384);
    g.fillStyle = 'rgba(15, 23, 42, 0.48)';
    g.fillRect(16, cy - 42, 84, 84);
    g.strokeRect(16, cy - 42, 84, 84);
    g.fillStyle = hudCol;
    g.textAlign = 'left';
    g.fillText('SPD KTS', 22, cy - 26);
    g.font = '800 22px ui-monospace, Consolas, monospace';
    g.fillText(String(knots).padStart(3, '0'), 22, cy + 2);
    g.font = '700 11px ui-monospace, Consolas, monospace';
    g.fillText(info.airbrake ? 'AIRBRAKE' : (info.boost ? 'AFTERBURN' : 'CRUISE'), 22, cy + 26);

    if (state.stalled) {
      g.fillStyle = '#ef4444';
      g.textAlign = 'center';
      g.font = '800 14px ui-monospace, Consolas, monospace';
      g.fillText('▼ STALL — NOSE DOWN ▼', cx, cy - 86);
    }

    // 5. Digital Altimeter & Radar Ceiling Warning (right)
    const altM = Math.max(0, Math.round(state.y));
    g.fillStyle = 'rgba(15, 23, 42, 0.48)';
    g.fillRect(hudW - 102, cy - 42, 86, 84);
    g.strokeStyle = info.radarWarn ? '#f59e0b' : hudCol;
    g.strokeRect(hudW - 102, cy - 42, 86, 84);
    g.fillStyle = info.radarWarn ? '#fbbf24' : hudCol;
    g.textAlign = 'left';
    g.font = '700 12px ui-monospace, Consolas, monospace';
    g.fillText('ALT M', hudW - 94, cy - 26);
    g.font = '800 22px ui-monospace, Consolas, monospace';
    g.fillText(String(altM).padStart(3, '0'), hudW - 94, cy + 2);
    g.font = '700 11px ui-monospace, Consolas, monospace';
    g.fillText(
      info.radarCeilingM ? `CEIL ${info.radarCeilingM}m` : (state.onGround ? 'ON GEAR' : 'AIRBORNE'),
      hudW - 94,
      cy + 26
    );

    // 6. Throttle / Boost Bar (bottom-left)
    g.fillStyle = 'rgba(15, 23, 42, 0.55)';
    g.fillRect(16, hudH - 66, 148, 48);
    g.strokeStyle = hudCol;
    g.strokeRect(16, hudH - 66, 148, 48);
    g.fillStyle = hudCol;
    g.fillText(`THR ${Math.round(state.throttle * 100)}% · ${info.aircraftShort}`, 24, hudH - 48);
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fillRect(24, hudH - 38, 132, 10);
    g.fillStyle = info.boost ? '#38bdf8' : '#34d399';
    g.fillRect(24, hudH - 38, Math.round(132 * clamp(state.throttle, 0, 1)), 10);

    // 7. Sortie Waypoint Radar (bottom-right circular scope)
    const rx = hudW - 58;
    const ry = hudH - 58;
    const rr = 40;
    g.fillStyle = 'rgba(15, 23, 42, 0.62)';
    g.beginPath();
    g.arc(rx, ry, rr, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = hudCol;
    g.stroke();

    // Forward triangle at radar center
    g.beginPath();
    g.moveTo(rx, ry - 5);
    g.lineTo(rx - 4, ry + 4);
    g.lineTo(rx + 4, ry + 4);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.fill();

    // Active waypoint blip rotated into aircraft heading space
    if (info.activeWaypoint) {
      const dx = info.activeWaypoint.x - state.x;
      const dz = info.activeWaypoint.z - state.z;
      const cosY = Math.cos(state.yaw);
      const sinY = Math.sin(state.yaw);
      const localX = dx * cosY - dz * sinY;
      const localZ = dx * sinY + dz * cosY;
      const scale = rr / 950;
      const bx = clamp(localX * scale, -rr + 5, rr - 5);
      const by = clamp(localZ * scale, -rr + 5, rr - 5);
      g.fillStyle = info.activeWaypoint.isTouchdownGate ? '#22c55e' : '#facc15';
      g.beginPath();
      g.arc(rx + bx, ry + by, 4.2, 0, Math.PI * 2);
      g.fill();
    }

    // 8. Zero-Text Diegetic Onboarding Pulse Chevron (Sortie 1 only, dissolves on verb execute)
    if (info.onboardingBeat >= 0 && info.onboardingBeat < 3) {
      const pulse = 0.55 + 0.45 * Math.sin(info.elapsed * 5.2);
      g.save();
      g.globalAlpha = pulse;
      g.strokeStyle = '#fde047';
      g.lineWidth = 3;
      if (info.onboardingBeat === 0) {
        // Straight-ahead golden ring chevron
        g.beginPath();
        g.arc(cx, cy, 34, 0, Math.PI * 2);
        g.stroke();
      } else if (info.onboardingBeat === 1) {
        // Gentle bank arc icon
        g.beginPath();
        g.arc(cx, cy, 46, -Math.PI * 0.8, -Math.PI * 0.2);
        g.stroke();
      } else {
        // Afterburner twin chevron up
        g.beginPath();
        g.moveTo(cx - 14, cy + 44);
        g.lineTo(cx, cy + 30);
        g.lineTo(cx + 14, cy + 44);
        g.stroke();
      }
      g.restore();
    }

    // 9. Mercy Assist badge (when active)
    if (info.mercyAssistActive) {
      g.fillStyle = 'rgba(14, 116, 144, 0.72)';
      g.fillRect(16, 10, 178, 22);
      g.fillStyle = '#e0f2fe';
      g.textAlign = 'left';
      g.font = '700 11px ui-monospace, Consolas, monospace';
      g.fillText('✦ THERMAL GLIDESLOPE ASSIST', 22, 24);
    }

    // 10. Carrier Deck Officer Vance compact radio strip (fades cleanly)
    if (info.radioLine && info.radioTimer > 0) {
      const alpha = clamp(info.radioTimer, 0, 1);
      const boxX = 166;
      const boxW = Math.max(240, hudW - 332);
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = 'rgba(15, 23, 42, 0.78)';
      g.fillRect(boxX, hudH - 42, boxW, 26);
      g.strokeStyle = '#38bdf8';
      g.strokeRect(boxX, hudH - 42, boxW, 26);
      g.fillStyle = '#f8fafc';
      g.textAlign = 'center';
      g.font = '600 10.5px system-ui, sans-serif';
      g.fillText(info.radioLine.slice(0, 54), boxX + boxW * 0.5, hudH - 25);
      g.restore();
    }

    tex.needsUpdate = true;
  }

  function renderOverlay() {
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(hudScene, hudCamera);
    renderer.autoClear = prevAutoClear;
  }

  function dispose() {
    quadGeo.dispose();
    quadMat.dispose();
    tex.dispose();
  }

  return { draw, renderOverlay, dispose };
}

// ============================================================================
// 5. Flagship #3 Export: WORLD_SKYBRIDGE_ACE_WING_PS2
// ============================================================================

export const WORLD_SKYBRIDGE_ACE_WING_PS2 = {
  slug: 'skybridge_ace_wing_ps2',
  genreId: 'G19',
  aliases: ['ace_wing_ps2', 'skybridge_flight_ps2', 'skybridge_ace_wing'],
  title: 'Skybridge Ace Wing',
  shortTitle: 'Skybridge Ace Wing',
  eraId: ERA_IDS.ERA_II,
  eraLabel: ERA_PROFILES[ERA_IDS.ERA_II].label,
  accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
  accessBadge: ACCESS_BADGES.ALL_ACCESS_PASS,
  category: '3D 4-Force Flight Sim',
  engine: 'three-webgl2',
  players: '1P · Keyboard / Mouse / Gamepad',
  controlsHint: 'W/S Pitch · A/D Roll · Q/E Yaw · Shift/R Throttle · Space Afterburner · B Airbrake · C Cam · H Hangar',
  actions: [
    { id: 'afterburner', label: '🔥 Afterburner' },
    { id: 'cam-toggle', label: '🎥 Cockpit / Chase' },
    { id: 'cycle-aircraft', label: '✈ Hangar Craft' },
    { id: 'next-sortie', label: '🗺 Next Sortie' },
    { id: 'hardcore-toggle', label: '⚔ Hardcore' },
    { id: 'lang-toggle', label: '🌐 EN / ES' }
  ],

  create(ctx) {
    const campaign = buildAeroFlight20SortieCampaign(4040);
    const flightPresets = PS2_CHAPTER_ATMOSPHERE_PRESETS.flight;
    const initAtmo = flightPresets[0];

    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 54,
      near: 0.4,
      far: 6500,
      fogColor: initAtmo.fogColor,
      skyTop: initAtmo.skyGradient[0],
      skyMid: initAtmo.skyGradient[1],
      skyBot: initAtmo.skyGradient[2],
      shadowExtent: 90,
      exposure: 1.14
    });

    let elapsed = 0;
    let hudDrawAcc = 0.05;
    let lastMainCalls = 0;
    let lastMainTris = 0;
    if (studio.sun) studio.sun.castShadow = false;
    if (studio.renderer) {
      studio.renderer.shadowMap.enabled = false;
      studio.renderer.setPixelRatio(1);
    }
    let comfortMode = Boolean(ctx.getComfort?.() ?? ctx.comfortMode);
    let hardcoreMode = false;
    let lang = 'en';
    let cameraMode = 'chase'; // 'chase' | 'cockpit'

    // Campaign progression & Memory Card persistence
    const saved = (() => {
      try {
        return ctx.memoryCard?.loadCampaignState?.('skybridge_ace_wing_ps2') || null;
      } catch (_e) {
        return null;
      }
    })();

    let sortieIdx = clamp(Number(saved?.currentSortieIdx || 0), 0, campaign.totalSorties - 1);
    const clearedSet = new Set(Array.isArray(saved?.clearedSorties) ? saved.clearedSorties : []);
    const medalsBySortie = Object.assign({}, saved?.medals || {});
    let scoreNum = Number(saved?.scoreNum || 0);
    let activeAircraftIdx = clamp(Number(saved?.activeAircraftIdx || 0), 0, AERO_AIRCRAFT_ROSTER.length - 1);
    let closeCalls = Number(saved?.closeCalls || 0);
    let lastEvent = '';
    let consecutiveFailures = 0;
    let mercyAssistActive = false;

    function getUnlockedAircraftIndices() {
      const cleared = clearedSet.size;
      const out = [];
      for (let i = 0; i < AERO_AIRCRAFT_ROSTER.length; i++) {
        if (cleared >= AERO_AIRCRAFT_ROSTER[i].unlockSorties) out.push(i);
      }
      return out.length ? out : [0];
    }

    function persistCampaign() {
      const payload = {
        slug: 'skybridge_ace_wing_ps2',
        currentSortieIdx: sortieIdx,
        clearedSorties: Array.from(clearedSet),
        medals: medalsBySortie,
        scoreNum,
        activeAircraftIdx,
        closeCalls,
        sortiesCleared: clearedSet.size
      };
      try {
        ctx.memoryCard?.saveCampaignState?.('skybridge_ace_wing_ps2', payload);
      } catch (_e) {}
    }

    // Fallback path when WebGL2 is unavailable
    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Skybridge Ace Wing', 'WebGL2 unavailable — 2.5D flight telemetry', elapsed);
          ctx.onHud?.({
            score: `${scoreNum} pts`,
            sub: `Sortie ${sortieIdx + 1}/20 · 2.5D Fallback`,
            stage: sortieIdx + 1,
            maxStage: 20,
            stars: medalsBySortie[sortieIdx + 1] || 0,
            medal: calcMedal(medalsBySortie[sortieIdx + 1] || 0),
            victory: clearedSet.size >= 20
          });
        },
        loadSortie(idx) { sortieIdx = clamp(Math.floor(idx), 0, 19); },
        getStats: () => ({
          webgl2: false,
          meshCount: 0,
          stage: sortieIdx + 1,
          maxStage: 20,
          stars: medalsBySortie[sortieIdx + 1] || 0,
          scoreNum,
          geometries: 0,
          textures: 0,
          calls: 0,
          triangles: 0
        }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, sun, skyDome, updateParticles } = studio;

    // Replace FogExp2 with linear Fog so PS2_CHAPTER_ATMOSPHERE_PRESETS.flight.fogNearFar applies 1:1
    scene.fog = new THREE.Fog(initAtmo.fogColor, initAtmo.fogNearFar[0], initAtmo.fogNearFar[1]);
    skyDome.scale.setScalar(18);
    scene.add(sun.target);

    // 1. Section-10 Shared Buses
    const juice = createConsoleJuiceBus({
      baseFov: 54,
      maxBoostFovKick: 10,
      maxShakeRad: 0.048,
      calmMode: comfortMode
    });
    const spatialAudio = createSpatialAudioBus({ calmMode: comfortMode });
    const debrisBurst = juice.createPooledDebrisBurst(THREE, scene, 96);
    const leftTrail = juice.createRibbonTrail(THREE, scene, 0xe0f2fe, 22);
    const rightTrail = juice.createRibbonTrail(THREE, scene, 0xe0f2fe, 22);

    // 2. World Environment (Allocated ONCE — 0 allocations on sortie reload)
    const glbTracker = createSmartGlbTracker();
    const runwayTex = createPs2PixelAtlas('runway_asphalt');
    runwayTex.repeat.set(1, 14);
    const liveryTex = createPs2PixelAtlas('aircraft_livery');
    const warpStoneTex = createPs2PixelAtlas('warp_stone');
    const bossRuneTex = createPs2PixelAtlas('boss_rune');
    const terrainTex = createPs2PixelAtlas('voxel_terrain_sheet');
    terrainTex.repeat.set(42, 42);
    const ps2Atlases = { runwayTex, liveryTex, warpStoneTex, bossRuneTex, terrainTex };

    const terrainMesh = buildArchipelagoTerrainMesh(terrainTex);
    scene.add(terrainMesh);

    const ocean = buildGerstnerOceanMesh();
    scene.add(ocean.mesh);

    const { npcRig } = buildRunwaysAndCarrierNpc(scene, ps2Atlases, glbTracker);

    // Pre-allocated Aerial Escort Wingmen / Sky Guardians (Hero-60 Wyvern, Griffin, Phoenix Smart GLBs)
    const escortSpecs = [
      { url: HERO60_URLS.cloud_wyvern, targetHeight: 9.5, cx: 45, cy: 96, cz: -380, rad: 155, speed: 0.32, phase: 0.2, tint: 0xe0f2fe },
      { url: HERO60_URLS.clockwork_griffin, targetHeight: 9.0, cx: -140, cy: 112, cz: -920, rad: 185, speed: -0.28, phase: 2.1, tint: 0xfef3c7 },
      { url: HERO60_URLS.sunbeam_phoenix, targetHeight: 11.5, cx: 220, cy: 138, cz: -1750, rad: 210, speed: 0.24, phase: 4.0, tint: 0xffedd5 }
    ];
    const escortFallbackMat = Showcase3DCore.createRimMaterial(0xf8fafc, { roughness: 0.42, flatShading: true });
    escortFallbackMat.map = liveryTex;
    escortFallbackMat.needsUpdate = true;
    const escortWingGeo = new THREE.BoxGeometry(10.5, 0.32, 2.2);
    const escortBodyGeo = new THREE.ConeGeometry(0.85, 6.2, 6);
    escortBodyGeo.rotateX(-Math.PI / 2);
    const escortCraft = escortSpecs.map((spec) => {
      const grp = new THREE.Group();
      const fb = new THREE.Group();
      fb.add(new THREE.Mesh(escortWingGeo, escortFallbackMat), new THREE.Mesh(escortBodyGeo, escortFallbackMat));
      grp.add(fb);
      grp.position.set(spec.cx, spec.cy, spec.cz);
      scene.add(grp);
      glbTracker.attach(grp, spec.url, {
        targetHeight: spec.targetHeight,
        tint: spec.tint,
        fallbackNodes: [fb]
      });
      return { grp, ...spec };
    });

    // Volumetric cloud rings / puffs (1 InstancedMesh)
    const cloudRng = createDetRng(9091);
    const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.86,
      flatShading: true
    });
    const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, CLOUD_PUFF_COUNT);
    const cloudData = [];
    const tmpObj = new THREE.Object3D();
    for (let i = 0; i < CLOUD_PUFF_COUNT; i++) {
      const ang = (i / CLOUD_PUFF_COUNT) * Math.PI * 2 * 5;
      const dist = 260 + cloudRng() * 2600;
      const cx = Math.cos(ang) * dist;
      const cz = -1200 + Math.sin(ang) * dist;
      const cy = 135 + cloudRng() * 145;
      const sx = 34 + cloudRng() * 54;
      const sy = 14 + cloudRng() * 18;
      const sz = 28 + cloudRng() * 48;
      cloudData.push({ x: cx, y: cy, z: cz, sx, sy, sz, drift: 4 + cloudRng() * 6 });
      tmpObj.position.set(cx, cy, cz);
      tmpObj.scale.set(sx, sy, sz);
      tmpObj.rotation.set(0, cloudRng() * Math.PI, 0);
      tmpObj.updateMatrix();
      cloudInst.setMatrixAt(i, tmpObj.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
    scene.add(cloudInst);

    // Pre-allocated Convoy Ships (2 InstancedMeshes: hulls + bridges, textured with crisp aircraft_livery!)
    const shipHullGeo = new THREE.BoxGeometry(14, 5, 48);
    const shipHullMat = Showcase3DCore.createRimMaterial(0x64748b, { roughness: 0.65, flatShading: true });
    shipHullMat.map = liveryTex;
    shipHullMat.needsUpdate = true;
    const shipHullInst = new THREE.InstancedMesh(shipHullGeo, shipHullMat, CONVOY_SHIP_COUNT);
    const shipBridgeGeo = new THREE.BoxGeometry(8, 8, 12);
    const shipBridgeMat = Showcase3DCore.createRimMaterial(0xf8fafc, { roughness: 0.55, flatShading: true });
    shipBridgeMat.map = warpStoneTex;
    shipBridgeMat.needsUpdate = true;
    const shipBridgeInst = new THREE.InstancedMesh(shipBridgeGeo, shipBridgeMat, CONVOY_SHIP_COUNT);
    const convoyShips = [];
    for (let i = 0; i < CONVOY_SHIP_COUNT; i++) {
      convoyShips.push({
        x: -420 + i * 210,
        z: -520 - i * 310,
        speed: 7.5 + (i % 3) * 1.4,
        chimeCooldown: 0
      });
    }
    scene.add(shipHullInst, shipBridgeInst);

    // Pre-allocated Waypoint Ring Pool (MAX_WAYPOINT_RINGS — ZERO allocations on sortie reload)
    const ringOuterGeo = new THREE.TorusGeometry(1, 0.085, 8, 28);
    const ringInnerGeo = new THREE.TorusGeometry(0.84, 0.032, 6, 24);
    const ringPool = [];
    for (let i = 0; i < MAX_WAYPOINT_RINGS; i++) {
      const grp = new THREE.Group();
      const outerMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        map: bossRuneTex,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.3
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        map: bossRuneTex,
        transparent: true,
        opacity: 0.78
      });
      const outer = new THREE.Mesh(ringOuterGeo, outerMat);
      const inner = new THREE.Mesh(ringInnerGeo, innerMat);
      grp.add(outer, inner);
      grp.visible = false;
      scene.add(grp);
      ringPool.push({ grp, outer, inner, outerMat, innerMat });
    }

    // Pre-allocated Thermal Updraft Columns Pool (MAX_THERMALS)
    const thermalGeo = new THREE.CylinderGeometry(18, 22, 130, 14, 1, true);
    const thermalMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const thermalPool = [];
    for (let i = 0; i < MAX_THERMALS; i++) {
      const mesh = new THREE.Mesh(thermalGeo, thermalMat);
      mesh.visible = false;
      scene.add(mesh);
      thermalPool.push({ mesh, x: 0, z: 0, baseY: 0, topY: 160, radius: 26, active: false });
    }

    // Pre-allocated Weather Rain Particles (for Acts 3–4)
    const rainPos = new Float32Array(RAIN_PARTICLE_COUNT * 3);
    const rainRng = createDetRng(7711);
    for (let i = 0; i < RAIN_PARTICLE_COUNT; i++) {
      rainPos[i * 3] = (rainRng() - 0.5) * 140;
      rainPos[i * 3 + 1] = (rainRng() - 0.5) * 80;
      rainPos[i * 3 + 2] = (rainRng() - 0.5) * 140;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbeafe,
      size: 0.65,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.frustumCulled = false;
    rainPoints.visible = false;
    scene.add(rainPoints);

    // 3. Pre-allocated 4 Unlockable Aircraft Models inside 1 Player Rig (PS2 Livery Textured)
    const aircraftRig = new THREE.Group();
    const aircraftModels = new Map();
    for (const spec of AERO_AIRCRAFT_ROSTER) {
      const built = buildAircraftMesh(spec.id, liveryTex);
      built.group.visible = false;
      aircraftRig.add(built.group);
      aircraftModels.set(spec.id, built);
    }
    scene.add(aircraftRig);

    // 4. Diegetic Flight Instrument HUD + Era II Shader Pipeline
    const flightHud = createFlightInstrumentHud(renderer);
    const eraPipeline = applyEraPipeline({
      eraId: ERA_IDS.ERA_II,
      genreId: 'G19',
      renderer,
      scene,
      camera,
      canvas: ctx.canvas,
      THREE,
      calmMode: comfortMode,
      heroMeshes: [aircraftRig]
    });
    const chronoFeelSpec = getChronoFeelSpec('G19');
    const chronoFeel = createChronoFeelController({ genreId: 'G19', vector: chronoFeelSpec?.vector, calmMode: comfortMode });
    chronoFeel.initBreadcrumbs({ x: 0, y: 76, z: -8 }, { x: 0, z: -1 });
    const chronoFeelVisuals = attachChronoFeelStageVisuals(THREE, scene, chronoFeel, { accentHex: 0x6ee7f9, sparkHex: 0xfbbf24 });

    // 5. Flight State & Atmosphere Interpolation State
    const flightState = {
      x: 0, y: 76, z: 0,
      vx: 0, vy: 0, vz: -58,
      yaw: 0, pitch: 0, roll: 0,
      speed: 58, throttle: 0.72,
      stalled: false, onGround: false, gearCompression: 0
    };

    let currentSortie = campaign.sorties[sortieIdx];
    let nextWpIdx = 0;
    let sortieElapsed = 0;
    let physicsAcc = 0;
    let boostHeldTimer = 0;
    let mouseSteerX = 0;
    let mouseSteerY = 0;
    let mouseActive = false;
    let wasStalled = false;
    let prevOnGround = false;
    let preTouchVy = 0;
    let radarExceedTimer = 0;

    // Zero-text Sortie-1 3-beat Diegetic Onboarding (`DIEGETIC_ONBOARDING_V1.byGenre.G19`)
    let onboardingBeat = sortieIdx === 0 ? 0 : 3;

    // Carrier Deck Officer radio banner state
    let radioLine = '';
    let radioTimer = 0;
    let lastNpcKnot = 'start';

    function triggerNpcCallout(overrideEvent) {
      if (overrideEvent) lastEvent = overrideEvent;
      const res = evaluateHubNpcDialogue(
        'carrier_deck_officer',
        { sortiesCleared: clearedSet.size, closeCalls, lastEvent },
        lang
      );
      lastNpcKnot = res.knot;
      radioLine = res.text;
      radioTimer = 5.5;
    }

    // Atmosphere smooth interpolation
    let atmoFrom = flightPresets[0];
    let atmoTo = flightPresets[0];
    let atmoT = 1.0;

    function applyAtmosphere(preset) {
      scene.background.setHex(preset.fogColor);
      scene.fog.color.setHex(preset.fogColor);
      scene.fog.near = preset.fogNearFar[0];
      scene.fog.far = preset.fogNearFar[1];
      skyDome.setColors(preset.skyGradient[0], preset.skyGradient[1], preset.skyGradient[2]);
      sun.color.setHex(preset.sunDirTint.tint);
      ocean.uniforms.uWaveAmp.value = preset.waterWaveAmp;
      ocean.uniforms.uSunDir.value.set(
        preset.sunDirTint.dir[0],
        preset.sunDirTint.dir[1],
        preset.sunDirTint.dir[2]
      ).normalize();
      ocean.uniforms.uSunTint.value.setHex(preset.sunDirTint.tint);
      rainPoints.visible = !comfortMode && preset.weatherParticles === 'rain';
    }

    function selectAircraft(idx) {
      const unlocked = getUnlockedAircraftIndices();
      const safeIdx = unlocked.includes(idx) ? idx : unlocked[0];
      activeAircraftIdx = safeIdx;
      const activeId = AERO_AIRCRAFT_ROSTER[activeAircraftIdx].id;
      for (const [id, model] of aircraftModels) {
        model.group.visible = id === activeId;
      }
      persistCampaign();
    }

    function loadSortie(idx, { preserveFailures = false } = {}) {
      sortieIdx = clamp(Math.floor(idx), 0, campaign.totalSorties - 1);
      currentSortie = campaign.sorties[sortieIdx];
      nextWpIdx = 0;
      sortieElapsed = 0;
      radarExceedTimer = 0;
      wasStalled = false;
      prevOnGround = false;
      preTouchVy = 0;
      if (!preserveFailures) {
        consecutiveFailures = 0;
        mercyAssistActive = false;
      }

      // Reset onboarding beats only on Sortie 1
      onboardingBeat = sortieIdx === 0 ? 0 : 3;

      // Reset 4-force flight state to sortie spawn
      const sp = currentSortie.spawn;
      flightState.x = sp.x;
      flightState.y = sp.y;
      flightState.z = sp.z;
      flightState.vx = sp.vx;
      flightState.vy = sp.vy;
      flightState.vz = sp.vz;
      flightState.yaw = sp.yaw;
      flightState.pitch = sp.pitch;
      flightState.roll = sp.roll;
      flightState.throttle = sp.throttle;
      flightState.speed = Math.hypot(sp.vx, sp.vy, sp.vz);
      flightState.stalled = false;
      flightState.onGround = false;
      flightState.gearCompression = 0;

      // Interpolate Act atmosphere (Acts 1–4)
      const actIdx = clamp((currentSortie.act || 1) - 1, 0, flightPresets.length - 1);
      atmoFrom = interpolateAtmospherePreset(atmoFrom, atmoTo, atmoT);
      atmoTo = flightPresets[actIdx];
      atmoT = 0.0;

      // Position pooled waypoint rings (ZERO new geometries/textures!)
      const mercyMult = mercyAssistActive ? MERCY_ASSIST_POLICY_V1.grants.G19.ringRadiusMult : 1.0;
      let thermalUsed = 0;
      for (let i = 0; i < MAX_WAYPOINT_RINGS; i++) {
        const slot = ringPool[i];
        if (i < currentSortie.waypoints.length) {
          const wp = currentSortie.waypoints[i];
          const rad = wp.radius * mercyMult;
          slot.grp.position.set(wp.x, wp.y, wp.z);
          slot.grp.scale.set(rad, rad, rad);
          slot.grp.visible = true;
          const ringHex = wp.isTouchdownGate ? 0x22c55e : (wp.isThermal ? 0x38bdf8 : 0xfacc15);
          slot.outerMat.color.setHex(ringHex);
          slot.outerMat.emissive.setHex(ringHex);
          slot.outerMat.emissiveIntensity = i === 0 ? 0.9 : 0.35;

          if ((wp.isThermal || mercyAssistActive) && thermalUsed < MAX_THERMALS) {
            const th = thermalPool[thermalUsed++];
            const groundY = getIslandTerrainHeight(wp.x, wp.z);
            th.x = wp.x;
            th.z = wp.z;
            th.baseY = groundY;
            th.topY = wp.y + 42;
            th.radius = wp.radius * 1.15;
            th.active = true;
            th.mesh.position.set(wp.x, groundY + 65, wp.z);
            th.mesh.visible = true;
          }
        } else {
          slot.grp.visible = false;
        }
      }
      for (let t = thermalUsed; t < MAX_THERMALS; t++) {
        thermalPool[t].active = false;
        thermalPool[t].mesh.visible = false;
      }

      // Snap trail positions to aircraft start so no long streak jumps across map
      const startPt = new THREE.Vector3(sp.x, sp.y, sp.z);
      for (let k = 0; k < 22; k++) {
        leftTrail.push(startPt, startPt);
        rightTrail.push(startPt, startPt);
      }

      triggerNpcCallout('');
      persistCampaign();
    }

    function registerSortieFailure(reason) {
      consecutiveFailures++;
      if (
        !hardcoreMode &&
        consecutiveFailures >= MERCY_ASSIST_POLICY_V1.triggerConsecutiveFailures
      ) {
        mercyAssistActive = true;
      }
      juice.addTrauma(0.65);
      juice.triggerGamepadRumble({ durationMs: 180, weakMagnitude: 0.6, strongMagnitude: 0.85 });
      ctx.audio?.play('bump', 0.9);
      radioLine = reason;
      radioTimer = 4.0;
      loadSortie(sortieIdx, { preserveFailures: true });
    }

    function completeSortie(touchdownBonus = 0, touchdownLabel = '') {
      const prevUnlockedCount = getUnlockedAircraftIndices().length;
      const isGold = sortieElapsed <= currentSortie.goldTimeS;
      const isSilver = sortieElapsed <= currentSortie.goldTimeS * 1.35;
      const earnedStars = isGold ? 3 : (isSilver ? 2 : 1);
      const prevStars = medalsBySortie[currentSortie.sortieNumber] || 0;
      medalsBySortie[currentSortie.sortieNumber] = Math.max(prevStars, earnedStars);
      clearedSet.add(currentSortie.sortieNumber);
      scoreNum += 500 + earnedStars * 250 + touchdownBonus;
      consecutiveFailures = 0;
      mercyAssistActive = false;

      const newUnlockedCount = getUnlockedAircraftIndices().length;
      if (newUnlockedCount > prevUnlockedCount) {
        lastEvent = 'aircraft_unlocked';
      }
      triggerNpcCallout(lastEvent);
      persistCampaign();

      ctx.audio?.play('victory');
      juice.triggerGamepadRumble({ durationMs: 140, weakMagnitude: 0.4, strongMagnitude: 0.65 });

      if (currentSortie.sortieNumber === 1) {
        notifyPassGateStage1Complete({
          genreId: 'G19',
          slug: 'skybridge_ace_wing_ps2',
          title: 'Skybridge Ace Wing',
          eraId: ERA_IDS.ERA_II,
          stage: 1
        });
      }

      ctx.onStageComplete?.({
        stage: currentSortie.sortieNumber,
        maxStage: campaign.totalSorties,
        stars: earnedStars,
        medal: calcMedal(earnedStars),
        scoreNum,
        title: `${currentSortie.title} Cleared!`,
        message: `${calcMedal(earnedStars)} Medal in ${sortieElapsed.toFixed(1)}s${touchdownLabel ? ' · ' + touchdownLabel : ''}${newUnlockedCount > prevUnlockedCount ? ' · New Hangar Airframe Unlocked!' : ''}`
      });
    }

    // Initialize default aircraft & Sortie
    selectAircraft(activeAircraftIdx);
    applyAtmosphere(initAtmo);
    loadSortie(sortieIdx);

    // Scratch vectors (reused every frame — 0 GC churn)
    const vWingL1 = new THREE.Vector3();
    const vWingL2 = new THREE.Vector3();
    const vWingR1 = new THREE.Vector3();
    const vWingR2 = new THREE.Vector3();
    const vCamTarget = new THREE.Vector3();
    const vLookTarget = new THREE.Vector3();
    const vForward = new THREE.Vector3();
    const vUp = new THREE.Vector3(0, 1, 0);
    const vBurstPos = new THREE.Vector3();
    const eulerAircraft = new THREE.Euler(0, 0, 0, 'YXZ');

    return {
      update(rawDt, input = {}) {
        const clampedRawDt = clamp(rawDt || 0.016, 0.001, 0.05);
        elapsed += clampedRawDt;
        sortieElapsed += clampedRawDt;
        if (radioTimer > 0) radioTimer = Math.max(0, radioTimer - clampedRawDt);

        // Sync Spatial Audio enabled flag with console audio
        const audioOn = Boolean(ctx.audio?.isEnabled?.());
        spatialAudio.setEnabled(audioOn);

        // 1. Console Juice Bus hitstop gating
        const { simDt } = juice.consumeFrameDt(clampedRawDt);

        // 2. Smooth 6-parameter PS2 Chapter Atmosphere interpolation
        if (atmoT < 1.0) {
          atmoT = Math.min(1.0, atmoT + clampedRawDt * 0.85);
          applyAtmosphere(interpolateAtmospherePreset(atmoFrom, atmoTo, atmoT));
        }

        // 3. Gather 4-force flight controls (Keyboard + Gamepad + Optional Mouse)
        const keys = input.keys || {};
        const gp = input.gamepad || {};
        let pitchIn = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
        let rollIn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        let yawIn = (keys.KeyE ? -1 : 0) + (keys.KeyQ ? 1 : 0);

        if (gp.connected) {
          if (Math.abs(gp.ly || 0) > 0.14) pitchIn = clamp(gp.ly, -1, 1);
          if (Math.abs(gp.lx || 0) > 0.14) rollIn = clamp(gp.lx, -1, 1);
          const gpYaw = (gp.lb ? 1 : 0) - (gp.rb ? 1 : 0) - (Math.abs(gp.rx || 0) > 0.16 ? gp.rx : 0);
          if (Math.abs(gpYaw) > 0.05) yawIn = clamp(gpYaw, -1, 1);
        } else if (mouseActive && Math.abs(pitchIn) < 0.05 && Math.abs(rollIn) < 0.05) {
          rollIn = clamp(mouseSteerX * 1.1, -1, 1);
          pitchIn = clamp(-mouseSteerY * 0.9, -1, 1);
        }

        // Throttle adjustment (Shift/KeyR/RT up, KeyF/Control/LT down)
        let throttle = flightState.throttle;
        if (keys.ShiftLeft || keys.ShiftRight || keys.KeyR) throttle = clamp(throttle + clampedRawDt * 0.45, 0.18, 1.0);
        if (keys.ControlLeft || keys.KeyF) throttle = clamp(throttle - clampedRawDt * 0.45, 0.18, 1.0);
        if (gp.connected) {
          if ((gp.rt || 0) > 0.12) throttle = clamp(throttle + gp.rt * clampedRawDt * 0.65, 0.18, 1.0);
          if ((gp.lt || 0) > 0.12) throttle = clamp(throttle - gp.lt * clampedRawDt * 0.65, 0.18, 1.0);
        }

        if (boostHeldTimer > 0) boostHeldTimer = Math.max(0, boostHeldTimer - clampedRawDt);
        const boost = Boolean(keys.Space || input.action || boostHeldTimer > 0 || (gp.connected && (gp.a || (gp.rt || 0) > 0.88)));
        const airbrake = Boolean(keys.KeyB || (gp.connected && (gp.b || (gp.lt || 0) > 0.65)));

        const activeAircraft = AERO_AIRCRAFT_ROSTER[activeAircraftIdx];
        const controls = { pitchIn, rollIn, yawIn, throttle, boost, airbrake };

        // 4. Fixed 120 Hz 4-Force Aerodynamic Integration Loop
        physicsAcc = Math.min(0.1, physicsAcc + simDt);
        while (physicsAcc >= FIXED_DT) {
          preTouchVy = flightState.vy;
          prevOnGround = flightState.onGround;

          stepAircraft4Force120Hz(flightState, controls, activeAircraft, FIXED_DT, getIslandTerrainHeight);

          // Thermal updraft columns (with Mercy Assist +22% lift when active)
          const liftMult = mercyAssistActive ? MERCY_ASSIST_POLICY_V1.grants.G19.thermalLiftMult : 1.0;
          for (let i = 0; i < MAX_THERMALS; i++) {
            const th = thermalPool[i];
            if (!th.active) continue;
            const dHoriz = Math.hypot(flightState.x - th.x, flightState.z - th.z);
            if (dHoriz < th.radius + 14 && flightState.y >= th.baseY && flightState.y <= th.topY) {
              flightState.vy += 12.5 * liftMult * FIXED_DT;
            }
          }

          // Runway touchdown detection & smoothness feedback
          if (flightState.onGround && !prevOnGround) {
            const impactRate = Math.abs(preTouchVy);
            juice.addTrauma(clamp(impactRate * 0.085, 0.16, 0.55));
            juice.triggerGamepadRumble({ durationMs: 110, weakMagnitude: 0.35, strongMagnitude: clamp(impactRate * 0.12, 0.25, 0.8) });
            spatialAudio.playSpatialModalHit({
              x: flightState.x,
              y: flightState.y,
              z: flightState.z,
              material: 'metal',
              impulse: clamp(impactRate * 0.12, 0.35, 0.9)
            });

            // Check runway landing completion on runway_landing sorties
            if (
              currentSortie.landingRunwayId &&
              nextWpIdx >= currentSortie.waypoints.length - 1
            ) {
              const rw = AERO_RUNWAYS.find((r) => r.id === currentSortie.landingRunwayId) || AERO_RUNWAYS[0];
              if (
                Math.abs(flightState.x - rw.x) < rw.width * 1.1 &&
                Math.abs(flightState.z - rw.z) < rw.length * 0.65
              ) {
                const tdBonus = impactRate <= 2.5 ? 500 : (impactRate <= 5.0 ? 250 : 100);
                const tdLabel = impactRate <= 2.5 ? 'Butter Touchdown (+500)' : (impactRate <= 5.0 ? 'Clean Flare (+250)' : 'Firm Landing (+100)');
                completeSortie(tdBonus, tdLabel);
                break;
              }
            }
          }

          // Soft-stall buffeting & close-call recovery tracking
          if (flightState.stalled) {
            juice.addTrauma(0.42 * FIXED_DT);
          } else if (wasStalled && flightState.y > 16) {
            closeCalls++;
            triggerNpcCallout('close_call');
          }
          wasStalled = flightState.stalled;

          // Water splash / hard terrain crash guard (non-runway ocean ditching)
          const groundH = getIslandTerrainHeight(flightState.x, flightState.z);
          if (groundH <= 0.1 && flightState.y <= 2.5) {
            registerSortieFailure(
              lang === 'es'
                ? 'Amarizaje forzado — reintentando salida'
                : 'Ocean splashdown — resetting sortie approach'
            );
            break;
          }

          physicsAcc -= FIXED_DT;
        }

        // Canyon radar ceiling monitor (Sortie type: canyon_radar)
        const radarWarn = Boolean(currentSortie.radarCeilingM && flightState.y > currentSortie.radarCeilingM);
        if (radarWarn) {
          radarExceedTimer += clampedRawDt;
          if (radarExceedTimer > 4.5) {
            registerSortieFailure(
              lang === 'es'
                ? 'Techo de radar excedido — mantente bajo'
                : 'Radar ceiling exceeded — stay low in the canyon'
            );
          }
        } else {
          radarExceedTimer = Math.max(0, radarExceedTimer - clampedRawDt * 1.5);
        }

        // 5. Evaluate Active Waypoint Ring Passage & 3-Beat Diegetic Onboarding
        const activeWp = currentSortie.waypoints[nextWpIdx] || null;
        if (activeWp) {
          const mercyMult = mercyAssistActive ? MERCY_ASSIST_POLICY_V1.grants.G19.ringRadiusMult : 1.0;
          const hitDist = activeWp.radius * mercyMult + 6.5;
          const distToWp = Math.hypot(
            flightState.x - activeWp.x,
            flightState.y - activeWp.y,
            flightState.z - activeWp.z
          );

          // Beat 2 dissolves early when player demonstrates gentle bank + turn
          if (onboardingBeat === 1 && Math.abs(flightState.roll) > 0.18) {
            onboardingBeat = 2;
          }
          // Beat 3 dissolves on afterburner verb
          if (onboardingBeat === 2 && boost) {
            onboardingBeat = 3;
          }

          if (distToWp <= hitDist) {
            // Ring Hit! Trigger 50ms hitstop, debris burst, spatial chime, and rumble
            juice.triggerHitstop(50);
            juice.addTrauma(0.24);
            juice.triggerGamepadRumble({ durationMs: 80, weakMagnitude: 0.35, strongMagnitude: 0.5 });

            vBurstPos.set(activeWp.x, activeWp.y, activeWp.z);
            debrisBurst.spawn(vBurstPos, activeWp.isThermal ? 0x38bdf8 : 0xfacc15, 16, 15.0);
            spatialAudio.playSpatialModalHit({
              x: activeWp.x,
              y: activeWp.y,
              z: activeWp.z,
              material: 'crystal',
              impulse: 0.82
            });
            ctx.audio?.play('crystalChime');
            scoreNum += 150;

            if (onboardingBeat === 0) onboardingBeat = 1;

            // Hide passed ring and brighten next
            if (ringPool[nextWpIdx]) ringPool[nextWpIdx].grp.visible = false;
            nextWpIdx++;
            if (ringPool[nextWpIdx]) {
              ringPool[nextWpIdx].outerMat.emissiveIntensity = 0.95;
            }

            if (nextWpIdx >= currentSortie.waypoints.length && !currentSortie.landingRunwayId) {
              completeSortie(0, '');
            }
          }
        }

        // 6. Animate Aircraft Mesh, Prop, Afterburner, Ailerons & Wingtip Ribbon Contrails
        const model = aircraftModels.get(activeAircraft.id);
        aircraftRig.position.set(flightState.x, flightState.y, flightState.z);
        eulerAircraft.set(flightState.pitch, flightState.yaw, -flightState.roll, 'YXZ');
        aircraftRig.quaternion.setFromEuler(eulerAircraft);

        if (model) {
          if (model.prop) {
            model.prop.rotation.z += clampedRawDt * (18 + flightState.throttle * 34);
          }
          if (model.afterburner) {
            const abScale = boost ? 1.55 + Math.sin(elapsed * 40) * 0.2 : 0.45 + flightState.throttle * 0.45;
            model.afterburner.scale.set(1, 1, abScale);
            model.afterburner.visible = boost || flightState.throttle > 0.35;
          }
          model.leftAileron.rotation.x = clamp(rollIn * 0.42 + pitchIn * 0.22, -0.55, 0.55);
          model.rightAileron.rotation.x = clamp(-rollIn * 0.42 + pitchIn * 0.22, -0.55, 0.55);

          // Push twin vertex-ring wingtip ribbon trails
          const span = model.wingSpanHalf;
          vWingL1.set(-span, 0.05, 0.4).applyQuaternion(aircraftRig.quaternion).add(aircraftRig.position);
          vWingL2.set(-(span - 0.55), 0.05, 0.4).applyQuaternion(aircraftRig.quaternion).add(aircraftRig.position);
          vWingR1.set(span - 0.55, 0.05, 0.4).applyQuaternion(aircraftRig.quaternion).add(aircraftRig.position);
          vWingR2.set(span, 0.05, 0.4).applyQuaternion(aircraftRig.quaternion).add(aircraftRig.position);
          leftTrail.push(vWingL1, vWingL2);
          rightTrail.push(vWingR1, vWingR2);
        }

        // 7. Animate Waypoint Rings, Thermals, Clouds, Convoy Ships, Rain, & Carrier Officer
        for (let i = 0; i < MAX_WAYPOINT_RINGS; i++) {
          const slot = ringPool[i];
          if (!slot.grp.visible) continue;
          slot.outer.rotation.z = elapsed * (i === nextWpIdx ? 1.15 : 0.45);
          slot.inner.rotation.z = -elapsed * 1.4;
        }

        for (let i = 0; i < MAX_THERMALS; i++) {
          if (thermalPool[i].active) {
            thermalPool[i].mesh.rotation.y = elapsed * 0.65 + i;
          }
        }

        for (let i = 0; i < CONVOY_SHIP_COUNT; i++) {
          const sh = convoyShips[i];
          sh.z -= sh.speed * clampedRawDt;
          if (sh.z < -3600) sh.z = -240;
          const bob = Math.sin(elapsed * 1.4 + i) * 0.55;
          tmpObj.position.set(sh.x, 2.2 + bob, sh.z);
          tmpObj.rotation.set(0, 0, Math.sin(elapsed * 0.9 + i) * 0.04);
          tmpObj.scale.set(1, 1, 1);
          tmpObj.updateMatrix();
          shipHullInst.setMatrixAt(i, tmpObj.matrix);

          tmpObj.position.set(sh.x, 8.2 + bob, sh.z + 10);
          tmpObj.updateMatrix();
          shipBridgeInst.setMatrixAt(i, tmpObj.matrix);

          // Positional convoy beacon ping on convoy_escort sorties
          if (sh.chimeCooldown > 0) sh.chimeCooldown -= clampedRawDt;
          if (currentSortie.type === 'convoy_escort' && sh.chimeCooldown <= 0) {
            const dShip = Math.hypot(flightState.x - sh.x, flightState.z - sh.z);
            if (dShip < 220) {
              spatialAudio.playSpatialModalHit({ x: sh.x, y: 12, z: sh.z, material: 'water', impulse: 0.55 });
              sh.chimeCooldown = 3.2;
            }
          }
        }
        shipHullInst.instanceMatrix.needsUpdate = true;
        shipBridgeInst.instanceMatrix.needsUpdate = true;

        // Animate Carrier Deck Officer Vance marshaling wands & Aerial Escort Wingmen
        npcRig.leftArm.rotation.z = 0.45 + Math.sin(elapsed * 3.8) * 0.42;
        npcRig.rightArm.rotation.z = -0.45 - Math.sin(elapsed * 3.8) * 0.42;
        npcRig.halo.pulse(elapsed, 2.4, 0.14);

        for (let ei = 0; ei < escortCraft.length; ei++) {
          const esc = escortCraft[ei];
          const ang = elapsed * esc.speed + esc.phase;
          const ex = esc.cx + Math.cos(ang) * esc.rad;
          const ez = esc.cz + Math.sin(ang) * esc.rad;
          const ey = esc.cy + Math.sin(elapsed * 1.3 + ei * 2.1) * 8.5;
          esc.grp.position.set(ex, ey, ez);
          const dirSign = esc.speed >= 0 ? 1 : -1;
          esc.grp.rotation.set(0, -ang + (dirSign > 0 ? 0 : Math.PI), dirSign * 0.24);
        }

        // Animate rain streaks around aircraft when in rain acts (Acts 3–4)
        if (rainPoints.visible) {
          const arr = rainGeo.attributes.position.array;
          for (let i = 0; i < RAIN_PARTICLE_COUNT; i++) {
            arr[i * 3 + 1] -= 78 * clampedRawDt;
            if (arr[i * 3 + 1] < -40) arr[i * 3 + 1] += 80;
          }
          rainGeo.attributes.position.needsUpdate = true;
          rainPoints.position.set(flightState.x, flightState.y, flightState.z);
        }

        // Update Gerstner Ocean & Sun Shadow Focus
        ocean.uniforms.uTime.value = elapsed;
        sun.position.set(
          flightState.x + ocean.uniforms.uSunDir.value.x * 160,
          flightState.y + ocean.uniforms.uSunDir.value.y * 160,
          flightState.z + ocean.uniforms.uSunDir.value.z * 160
        );
        sun.target.position.set(flightState.x, flightState.y, flightState.z);
        sun.target.updateMatrixWorld();

        // 8. Spring-Lag Chase Camera / First-Person Cockpit Toggle + Juice FOV & Trauma Shake
        const boostRatio = boost ? 1.0 : clamp((flightState.speed - activeAircraft.cruiseSpeed) / 45, 0, 0.45);
        const rig = juice.sampleCameraRig(clampedRawDt, boostRatio);
        if (Math.abs(camera.fov - rig.fovDeg) > 0.05) {
          camera.fov = rig.fovDeg;
          camera.updateProjectionMatrix();
        }

        vForward.set(
          -Math.sin(flightState.yaw) * Math.cos(flightState.pitch),
          Math.sin(flightState.pitch),
          -Math.cos(flightState.yaw) * Math.cos(flightState.pitch)
        ).normalize();

        if (cameraMode === 'cockpit' && model) {
          vCamTarget.copy(model.cockpitOffset).applyQuaternion(aircraftRig.quaternion).add(aircraftRig.position);
          camera.position.copy(vCamTarget);
          camera.quaternion.copy(aircraftRig.quaternion);
          camera.rotateX(rig.shakePitch * 0.5);
          camera.rotateY(rig.shakeYaw * 0.5);
          camera.rotateZ(rig.shakeRoll * 0.5);
        } else {
          // Spring-lag chase camera behind tail
          const lagDist = 17.5 + (boost ? 2.4 : 0);
          vCamTarget.set(
            flightState.x - vForward.x * lagDist,
            flightState.y - vForward.y * lagDist + 4.4,
            flightState.z - vForward.z * lagDist
          );
          camera.position.lerp(vCamTarget, clamp(clampedRawDt * 7.5, 0, 1));
          vLookTarget.set(
            flightState.x + vForward.x * 42,
            flightState.y + vForward.y * 42 + 1.2,
            flightState.z + vForward.z * 42
          );
          camera.lookAt(vLookTarget);
          camera.rotation.z += -flightState.roll * 0.28 + rig.shakeRoll;
          camera.rotation.x += rig.shakePitch;
          camera.rotation.y += rig.shakeYaw;
        }

        skyDome.position.copy(camera.position);

        // 9. Update 3D Spatial Audio Listener & Airspeed Wind Pitch
        spatialAudio.updateListener(
          [camera.position.x, camera.position.y, camera.position.z],
          [vForward.x, vForward.y, vForward.z],
          [vUp.x, vUp.y, vUp.z]
        );
        spatialAudio.updateAirspeedWind(
          flightState.speed,
          flightState.stalled ? 0.9 : 0,
          !flightState.onGround || flightState.speed > 18
        );

        // 10. Step Pooled Debris + Era II Pipeline + Render Main 3D Scene + Flight Instrument HUD
        debrisBurst.update(clampedRawDt);
        eraPipeline.update(clampedRawDt);
        updateParticles(clampedRawDt);
        renderer.render(scene, camera);
        lastMainCalls = renderer.info?.render?.calls || 0;
        lastMainTris = renderer.info?.render?.triangles || 0;

        hudDrawAcc += clampedRawDt;
        if (hudDrawAcc >= 0.08) {
          hudDrawAcc = 0;
          flightHud.draw(
            flightState,
            {
              elapsed,
              speedLinesAlpha: rig.speedLinesAlpha,
              cameraMode,
              boost,
              airbrake,
              radarWarn,
              radarCeilingM: currentSortie.radarCeilingM,
              aircraftShort: activeAircraft.id.replace(/_/g, ' ').toUpperCase(),
              activeWaypoint: activeWp,
              onboardingBeat,
              mercyAssistActive,
              radioLine,
              radioTimer
            },
            0.08
          );
        }
        flightHud.renderOverlay();

        // 11. Emit Console HUD Telemetry
        const starsForSortie = medalsBySortie[currentSortie.sortieNumber] || 0;
        ctx.onHud?.({
          score: `${scoreNum} pts · ${Math.round(flightState.speed * 1.94384)} kt`,
          sub: `${currentSortie.title} · Gates ${nextWpIdx}/${currentSortie.waypoints.length} · ${activeAircraft.name}`,
          stage: currentSortie.sortieNumber,
          maxStage: campaign.totalSorties,
          stars: starsForSortie,
          medal: calcMedal(starsForSortie),
          victory: clearedSet.size >= campaign.totalSorties,
          extraHud: `${mercyAssistActive ? '✦ Assist · ' : ''}${hardcoreMode ? 'Hardcore · ' : ''}${clearedSet.size}/20 Cleared`
        });
      },

      onGamepadButton(btn) {
        if (btn === 'north' || btn === 'r3') {
          this.onAction('cam-toggle');
        } else if (btn === 'west') {
          this.onAction('cycle-aircraft');
        } else if (btn === 'select') {
          this.onAction('lang-toggle');
        } else if (btn === 'dpadRight') {
          this.onAction('next-sortie');
        } else if (btn === 'dpadLeft') {
          loadSortie((sortieIdx + campaign.totalSorties - 1) % campaign.totalSorties);
          ctx.audio?.play('marimbaNote', 2);
        }
      },

      onKeyDown(code) {
        if (code === 'KeyC') {
          cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
          ctx.audio?.play('marimbaNote', cameraMode === 'cockpit' ? 5 : 2);
        } else if (code === 'KeyH') {
          const unlocked = getUnlockedAircraftIndices();
          const pos = unlocked.indexOf(activeAircraftIdx);
          selectAircraft(unlocked[(pos + 1) % unlocked.length]);
          ctx.audio?.play('chime');
        } else if (code === 'Space') {
          boostHeldTimer = 0.65;
          ctx.audio?.play('turboWhoosh');
        } else if (code === 'KeyN') {
          loadSortie((sortieIdx + 1) % campaign.totalSorties);
        } else if (code === 'KeyL') {
          lang = lang === 'en' ? 'es' : 'en';
          triggerNpcCallout('');
        }
      },

      onPointerMove(ndcX, ndcY) {
        mouseSteerX = ndcX;
        mouseSteerY = ndcY;
        mouseActive = true;
      },

      onPointerDown() {
        boostHeldTimer = 0.7;
        ctx.audio?.play('turboWhoosh');
      },

      onAction(actionId) {
        if (actionId === 'afterburner') {
          boostHeldTimer = 1.25;
          ctx.audio?.play('turboWhoosh');
        } else if (actionId === 'cam-toggle') {
          cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
          ctx.audio?.play('marimbaNote', cameraMode === 'cockpit' ? 6 : 3);
        } else if (actionId === 'cycle-aircraft') {
          const unlocked = getUnlockedAircraftIndices();
          const pos = unlocked.indexOf(activeAircraftIdx);
          selectAircraft(unlocked[(pos + 1) % unlocked.length]);
          ctx.audio?.play('chime');
        } else if (actionId === 'next-sortie') {
          loadSortie((sortieIdx + 1) % campaign.totalSorties);
          ctx.audio?.play('marimbaNote', 4);
        } else if (actionId === 'hardcore-toggle') {
          hardcoreMode = !hardcoreMode;
          if (hardcoreMode) mercyAssistActive = false;
          ctx.audio?.play('marimbaNote', hardcoreMode ? 8 : 1);
        } else if (actionId === 'lang-toggle') {
          lang = lang === 'en' ? 'es' : 'en';
          triggerNpcCallout('');
        }
      },

      setComfort(val) {
        comfortMode = Boolean(val);
        juice.setCalmMode(comfortMode);
        spatialAudio.setCalmMode(comfortMode);
        if (comfortMode) rainPoints.visible = false;
      },

      nextStage() {
        loadSortie((sortieIdx + 1) % campaign.totalSorties);
      },

      reset() {
        loadSortie(sortieIdx);
      },

      loadSortie(idx) {
        loadSortie(idx);
      },

      resize(w, h) {
        studio.resize(w, h);
      },

      getStats() {
        const mem = renderer.info?.memory || { geometries: 0, textures: 0 };
        const calls = lastMainCalls + 1;
        const triangles = lastMainTris + 2;
        return {
          webgl2: studio.isWebGL2,
          genreId: 'G19',
          eraId: ERA_IDS.ERA_II,
          eraLabel: ERA_PROFILES[ERA_IDS.ERA_II].label,
          accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
          accessBadge: ACCESS_BADGES.ALL_ACCESS_PASS,
          eraTelemetry: eraPipeline.getTelemetry(),
          meshCount: studio.countMeshes(),
          stage: currentSortie.sortieNumber,
          maxStage: campaign.totalSorties,
          stars: medalsBySortie[currentSortie.sortieNumber] || 0,
          scoreNum,
          aircraftId: AERO_AIRCRAFT_ROSTER[activeAircraftIdx].id,
          unlockedAircraftCount: getUnlockedAircraftIndices().length,
          sortiesCleared: clearedSet.size,
          mercyAssistActive,
          hardcoreMode,
          cameraMode,
          onboardingBeat,
          onboardingSpec: DIEGETIC_ONBOARDING_V1.byGenre.G19,
          npcKnot: lastNpcKnot,
          memory: { geometries: mem.geometries, textures: mem.textures },
          render: { calls, triangles },
          geometries: mem.geometries,
          textures: mem.textures,
          calls,
          triangles,
          activeGlbCount: glbTracker.getLoadedCount()
        };
      },

      dispose() {
        chronoFeelVisuals.dispose();
        eraPipeline.dispose();
        flightHud.dispose();
        debrisBurst.dispose();
        leftTrail.dispose();
        rightTrail.dispose();
        juice.dispose();
        spatialAudio.dispose();
        glbTracker.dispose();
        runwayTex.dispose();
        liveryTex.dispose();
        warpStoneTex.dispose();
        bossRuneTex.dispose();
        terrainTex.dispose();
        studio.dispose();
      }
    };
  }
};

export default WORLD_SKYBRIDGE_ACE_WING_PS2;
