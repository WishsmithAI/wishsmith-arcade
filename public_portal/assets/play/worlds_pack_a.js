// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith Arcade Console-Grade 3D Worlds Pack A (Worlds 1-4):
// 1. Bramble Isles: Lantern Harbor Co-Op 3D (lantern_fox_reading_town)
// 2. Skybridge IK Mech & Coral Glider 3D (skybridge_ik_mech_3d)
// 3. Canyon Drift 3D Turbo Kart (canyon_drift_kart)
// 4. Castle Fortress Voxel Architect 3D (castle_fortress_voxel)

import { THREE, Showcase3DCore } from './showcase_3d_engine.js';

function calcMedal(stars) {
  if (stars >= 3) return 'Gold';
  if (stars === 2) return 'Silver';
  return 'Bronze';
}

function projectToNormalizedScreen(worldVec, camera) {
  const v = worldVec.clone().project(camera);
  if (v.z > 1) return { x: 0.5, y: 0.5 };
  return {
    x: Math.max(0.05, Math.min(0.95, (v.x + 1) * 0.5)),
    y: Math.max(0.05, Math.min(0.95, (1 - v.y) * 0.5))
  };
}

function makeWordPlaqueTexture(enWord, esWord, lang, highlighted, lit) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');

  // Rich parchment / obsidian plaque frame
  const bgGrad = g.createLinearGradient(0, 0, 0, 256);
  if (lit) {
    bgGrad.addColorStop(0, '#fef3c7');
    bgGrad.addColorStop(1, '#f59e0b');
  } else if (highlighted) {
    bgGrad.addColorStop(0, '#0f2942');
    bgGrad.addColorStop(1, '#1e3a5f');
  } else {
    bgGrad.addColorStop(0, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
  }
  g.fillStyle = bgGrad;
  g.fillRect(0, 0, 512, 256);

  g.strokeStyle = lit ? '#ffffff' : (highlighted ? '#fbbf24' : '#64748b');
  g.lineWidth = highlighted || lit ? 14 : 8;
  g.strokeRect(10, 10, 492, 236);

  const primary = lang === 'es' ? esWord : enWord;
  const secondary = lang === 'es' ? enWord : esWord;

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = lit ? '#451a03' : '#f8fafc';
  g.font = '800 76px system-ui, -apple-system, sans-serif';
  g.fillText(primary, 256, 108);

  g.fillStyle = lit ? '#78350f' : (highlighted ? '#fde047' : '#94a3b8');
  g.font = '600 36px system-ui, -apple-system, sans-serif';
  g.fillText(lit ? '★ ' + secondary + ' ★' : secondary, 256, 188);

  const tex = new THREE.CanvasTexture(c);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// WORLD 1: Bramble Isles: Lantern Harbor Co-Op 3D
// ============================================================================

const READING_WORDS = [
  { en: 'warm', es: 'cálida' },
  { en: 'lantern', es: 'farol' },
  { en: 'bridge', es: 'puente' },
  { en: 'oak', es: 'roble' }
];

const WORLD_BRAMBLE_ISLES = {
  slug: 'lantern_fox_reading_town',
  aliases: ['bramble_isles_harbor_3d'],
  title: 'Bramble Isles: Lantern Harbor Co-Op 3D',
  shortTitle: 'Bramble Isles 3D',
  category: '3D Co-Op Adventure',
  engine: 'three-webgl2',
  players: '1P + Buddy AI / 2P Co-Op · Gamepad',
  controlsHint: 'Click word stone or WASD/Arrows · Space leap · 2P Arrows · EN/ES toggle',
  actions: [
    { id: 'toggle-lang', label: 'EN / ES (tú)' },
    { id: 'boot-godot4', label: '⚡ Godot 4.4.1 WASM' }
  ],
  create(ctx) {
    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 46,
      fogColor: 0x9ed8f5,
      fogDensity: 0.0052,
      skyTop: 0x1e6bb8,
      skyMid: 0xa2dcfa,
      skyBot: 0x1d5f80,
      shadowExtent: 34,
      exposure: 1.14
    });

    let elapsed = 0;
    let stage = 1;
    const maxStage = 3;
    let stageStartT = 0;
    let scoreNum = 0;
    let stars = 0;
    let victory = false;
    let lang = 'en';
    let isCoop = Boolean(ctx.isCoop);
    let comfortMode = Boolean(ctx.comfortMode);
    let activeWordIdx = 0;
    let litCount = 0;
    let bridgeProgress = 0;
    let bridgeRaised = false;
    let bellRung = false;
    let statusBanner = '';

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Bramble Isles 3D', 'WebGL2 unavailable — 2.5D harbor preview', elapsed);
          ctx.onHud?.({ score: 'Lanterns 0/4', sub: '2.5D Fallback', stage, maxStage, stars, medal: 'Bronze', victory: false });
        },
        getStats: () => ({ webgl2: false, meshCount: 0, stage, maxStage, stars, scoreNum, targetScreenPos: { x: 0.5, y: 0.5 } }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, raycaster, spawnBurst, updateParticles } = studio;

    // Animated coastal ocean
    const water = Showcase3DCore.createWaterMesh(180, 180, 0x1588bd);
    water.position.y = -0.85;
    scene.add(water);

    // Main Harbor Island (South)
    const grassMat = Showcase3DCore.createRimMaterial(0x4ea847, { roughness: 0.72, rimColor: 0xfff3b0, rimStrength: 0.28 });
    const sandMat = Showcase3DCore.createRimMaterial(0xeed296, { roughness: 0.82, rimStrength: 0.2 });
    const rockMat = Showcase3DCore.createRimMaterial(0x64748b, { roughness: 0.85, flatShading: true });
    const cobbleMat = Showcase3DCore.createRimMaterial(0xb7b5ac, { roughness: 0.78 });
    const woodMat = Showcase3DCore.createRimMaterial(0x8b5a2b, { roughness: 0.75 });
    const goldMat = Showcase3DCore.createRimMaterial(0xfbbf24, { roughness: 0.28, metalness: 0.72, emissive: 0x6b4400, emissiveIntensity: 0.35 });

    const mainSand = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 14.4, 1.35, 24), sandMat);
    mainSand.position.set(0, -0.65, 4.0);
    mainSand.receiveShadow = true;
    scene.add(mainSand);

    const mainGrass = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 11.4, 0.55, 24), grassMat);
    mainGrass.position.set(0, -0.15, 4.0);
    mainGrass.receiveShadow = true;
    scene.add(mainGrass);

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.14, 18), cobbleMat);
    plaza.position.set(0, 0.12, 4.0);
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Clickable invisible ground plane for smooth point-to-walk raycasting
    const groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 56),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.set(0, 0.15, -4);
    scene.add(groundPlane);

    // Wooden Harbor Pier jutting South-East
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 7.2), woodMat);
    pier.position.set(7.4, 0.18, 11.4);
    pier.rotation.y = 0.22;
    pier.castShadow = true;
    pier.receiveShadow = true;
    scene.add(pier);
    for (const px of [-1.4, 1.4]) {
      for (const pz of [-2.8, 0.2, 3.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.8, 7), woodMat);
        post.position.set(7.4 + px * 0.95, -0.35, 11.4 + pz);
        post.castShadow = true;
        scene.add(post);
      }
    }

    // Sanctuary Isle (North)
    const northCliff = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.8, 1.65, 18), rockMat);
    northCliff.position.set(0, -0.5, -15.5);
    northCliff.receiveShadow = true;
    scene.add(northCliff);

    const northGrass = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 7.0, 0.45, 18), grassMat);
    northGrass.position.set(0, 0.35, -15.5);
    northGrass.receiveShadow = true;
    scene.add(northGrass);

    // Cozy Cottage Silhouette on west bank
    const cottage = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.1, 2.5), Showcase3DCore.createRimMaterial(0xfef3c7, { roughness: 0.7 }));
    walls.position.y = 1.05;
    walls.castShadow = true;
    walls.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.65, 4), Showcase3DCore.createRimMaterial(0xdc2626, { roughness: 0.55 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.85;
    roof.castShadow = true;
    cottage.add(walls, roof);
    cottage.position.set(-7.6, 0.12, 7.6);
    cottage.rotation.y = 0.55;
    scene.add(cottage);

    // Wind-swaying golden oaks & coastal trees
    const trees = [];
    const treeSpecs = [
      [-8.5, 0.1, 1.5, 0x7c4d2b, 0xdf9222, 1.15],
      [8.6, 0.1, 2.2, 0x7c4d2b, 0x3b9a4f, 1.2],
      [-6.8, 0.1, 10.2, 0x6b4226, 0xe8a530, 0.95],
      [7.4, 0.1, -1.8, 0x7c4d2b, 0x2f8f5b, 1.05],
      [-7.8, 0.1, -2.1, 0x7c4d2b, 0xd97706, 1.0],
      [-4.8, 0.5, -17.5, 0x6b4226, 0xf59e0b, 1.15],
      [4.9, 0.5, -17.2, 0x6b4226, 0x2e8b57, 1.1],
      [0.4, 0.5, -20.5, 0x6b4226, 0xeab308, 1.25]
    ];
    for (const [tx, ty, tz, tr, lf, sc] of treeSpecs) {
      const trObj = Showcase3DCore.createWindSwayTree(tr, lf, sc);
      trObj.position.set(tx, ty, tz);
      scene.add(trObj);
      trees.push(trObj);
    }

    // Wooden Skybridge (rises smoothly during Stage 2)
    const bridgeGroup = new THREE.Group();
    const bridgePlanks = [];
    for (let i = 0; i < 9; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.84), woodMat);
      plank.position.set(0, -1.6, -2.4 - i * 0.94);
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridgeGroup.add(plank);
      bridgePlanks.push(plank);
    }
    const railGeo = new THREE.BoxGeometry(0.14, 0.14, 8.6);
    const railL = new THREE.Mesh(railGeo, goldMat);
    railL.position.set(-1.62, -1.1, -6.2);
    const railR = railL.clone();
    railR.position.x = 1.62;
    bridgeGroup.add(railL, railR);
    scene.add(bridgeGroup);

    // Stage 2 Co-Op Golden Pressure Plates
    const platePosA = new THREE.Vector3(-2.6, 0.2, -1.5);
    const platePosB = new THREE.Vector3(2.6, 0.2, -1.5);
    function makePlate(pos) {
      const g = new THREE.Group();
      g.position.copy(pos);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.16, 14), rockMat);
      const padMat = Showcase3DCore.createRimMaterial(0xf59e0b, { roughness: 0.35, emissive: 0xb45309, emissiveIntensity: 0.35 });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.18, 14), padMat);
      pad.position.y = 0.12;
      const halo = Showcase3DCore.createGlowHalo(0xfbbf24, 2.3);
      halo.position.y = 0.65;
      halo.visible = false;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.5;
      g.add(base, pad, halo, hit);
      scene.add(g);
      return { group: g, pad, padMat, halo, hit, pos };
    }
    const plateA = makePlate(platePosA);
    const plateB = makePlate(platePosB);

    // Stage 3 Sanctuary Bell Tower
    const bellPos = new THREE.Vector3(0, 0.55, -16.8);
    const bellTower = new THREE.Group();
    bellTower.position.copy(bellPos);
    for (const [px, pz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 4.6, 8), cobbleMat);
      col.position.set(px, 2.3, pz);
      col.castShadow = true;
      bellTower.add(col);
    }
    const belfryRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.1, 4), Showcase3DCore.createRimMaterial(0x1d4ed8, { roughness: 0.45 }));
    belfryRoof.rotation.y = Math.PI / 4;
    belfryRoof.position.y = 5.4;
    belfryRoof.castShadow = true;
    bellTower.add(belfryRoof);

    const bellPivot = new THREE.Group();
    bellPivot.position.y = 4.2;
    const bellMesh = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.15, 12), goldMat);
    bellMesh.position.y = -0.6;
    bellMesh.castShadow = true;
    const bellHalo = Showcase3DCore.createGlowHalo(0xfde047, 3.2);
    bellHalo.position.y = -0.5;
    bellPivot.add(bellMesh, bellHalo);
    bellTower.add(bellPivot);

    const bellHit = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    bellHit.position.y = 2.2;
    bellTower.add(bellHit);
    scene.add(bellTower);

    // 4 Glowing Harbor Lanterns + Elevated 3D Bilingual Sight-Word Stones
    const stonePositions = [
      new THREE.Vector3(-5.8, 0.15, 4.2),
      new THREE.Vector3(5.8, 0.15, 4.2),
      new THREE.Vector3(-3.3, 0.15, 8.2),
      new THREE.Vector3(3.3, 0.15, 8.2)
    ];

    const wordStones = [];
    const wordHitTargets = [];

    for (let i = 0; i < READING_WORDS.length; i++) {
      const wp = stonePositions[i];
      const word = READING_WORDS[i];
      const grp = new THREE.Group();
      grp.position.copy(wp);

      // Sculpted stone pedestal
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.28, 0.72, 8), rockMat);
      ped.position.y = 0.36;
      ped.castShadow = true;
      ped.receiveShadow = true;
      grp.add(ped);

      // Harbor lantern post beside stone
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 7), woodMat);
      post.position.set(0.95, 1.35, -0.35);
      post.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.09, 0.09), woodMat);
      arm.position.set(0.68, 2.6, -0.35);
      const bulbMat = Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.25, emissive: 0xf59e0b, emissiveIntensity: 0.15 });
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bulbMat);
      bulb.position.set(0.4, 2.34, -0.35);
      const lanternHalo = Showcase3DCore.createGlowHalo(0xfbbf24, 2.4);
      lanternHalo.position.set(0.4, 2.34, -0.35);
      lanternHalo.visible = false;
      grp.add(post, arm, bulb, lanternHalo);

      // Elevated 3D Word Plaque angled toward the camera
      const plaqueTex = makeWordPlaqueTexture(word.en, word.es, lang, i === 0, false);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.38,
        metalness: 0.08,
        emissive: new THREE.Color(0x1e293b),
        emissiveIntensity: 0.22
      });
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.28, 0.22), plaqueMat);
      plaque.position.set(0, 1.48, 0);
      plaque.rotation.x = -0.24;
      plaque.castShadow = true;
      plaque.userData.stoneIdx = i;
      grp.add(plaque);

      // Generous invisible 3D hit-sphere collider (Defect #4c fix!)
      const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.65, 10, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.001, depthWrite: false })
      );
      hitSphere.position.set(0, 1.35, 0);
      hitSphere.userData.stoneIdx = i;
      grp.add(hitSphere);

      scene.add(grp);
      wordHitTargets.push(hitSphere, plaque);
      wordStones.push({
        idx: i,
        word,
        group: grp,
        plaque,
        plaqueMat,
        bulbMat,
        lanternHalo,
        pos: wp.clone(),
        lit: false
      });
    }

    function refreshAllPlaques() {
      for (let i = 0; i < wordStones.length; i++) {
        const ws = wordStones[i];
        const isTarget = stage === 1 && !ws.lit && i === activeWordIdx;
        const oldMap = ws.plaqueMat.map;
        ws.plaqueMat.map = makeWordPlaqueTexture(ws.word.en, ws.word.es, lang, isTarget, ws.lit);
        ws.plaqueMat.emissive.set(ws.lit ? 0x78350f : (isTarget ? 0x0369a1 : 0x0f172a));
        ws.plaqueMat.emissiveIntensity = ws.lit ? 0.38 : (isTarget ? 0.32 : 0.14);
        ws.plaqueMat.needsUpdate = true;
        if (oldMap && typeof oldMap.dispose === 'function') oldMap.dispose();
        ws.bulbMat.emissiveIntensity = ws.lit ? 1.55 : (isTarget ? 0.5 : 0.12);
        ws.lanternHalo.visible = ws.lit || isTarget;
      }
    }

    // Articulated 3D Fox (P1) & Buddy Knight (P2 / AI)
    const fox = Showcase3DCore.buildArticulatedFox();
    fox.position.set(0, 0.18, 5.2);
    scene.add(fox);
    camera.position.set(0, 11.2, 19.4);
    camera.lookAt(0, 1.1, 2.6);
    camera.updateMatrixWorld();

    const buddy = Showcase3DCore.buildArticulatedKnight(0x2563eb);
    buddy.position.set(1.8, 0.18, 6.1);
    scene.add(buddy);

    let foxTarget = null;
    let foxJumpVel = 0;
    let foxY = 0.18;
    let bellSwingAmp = 0;
    let fireworksTimer = 0;

    function clampHarborPos(p) {
      if (bridgeRaised && Math.abs(p.x) < 1.85 && p.z < -1.5 && p.z > -11.5) {
        p.x = Math.max(-1.6, Math.min(1.6, p.x));
        return;
      }
      if (p.z < -9.5 && bridgeRaised) {
        const dx = p.x;
        const dz = p.z + 15.5;
        const d = Math.hypot(dx, dz);
        if (d > 5.9) {
          p.x = (dx / d) * 5.9;
          p.z = -15.5 + (dz / d) * 5.9;
        }
        return;
      }
      // Main island circular boundary
      const dx = p.x;
      const dz = p.z - 4.0;
      const d = Math.hypot(dx, dz);
      if (d > 9.7) {
        p.x = (dx / d) * 9.7;
        p.z = 4.0 + (dz / d) * 9.7;
      }
    }

    function collectWordStone(idx) {
      const ws = wordStones[idx];
      if (!ws || ws.lit || stage !== 1) return;
      if (idx !== activeWordIdx) {
        ctx.audio?.play('bump', 0.7);
        const cur = READING_WORDS[activeWordIdx];
        statusBanner = lang === 'es'
          ? `Busca «${cur.es}» (${cur.en})`
          : `Find "${cur.en}" (${cur.es})`;
        return;
      }
      ws.lit = true;
      litCount++;
      scoreNum += 250;
      foxJumpVel = 6.2;
      spawnBurst(ws.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfbbf24, 28, 7.8);
      spawnBurst(ws.pos.clone().add(new THREE.Vector3(0.4, 2.3, -0.35)), 0x38bdf8, 16, 5.5);
      ctx.audio?.play('crystalChime');
      ctx.audio?.play('marimbaNote', litCount + 2);
      statusBanner = lang === 'es'
        ? `¡Farol encendido: ${ws.word.es}!`
        : `Lantern lit: ${ws.word.en}!`;

      if (litCount >= wordStones.length) {
        stars = Math.max(stars, 1);
        stage = 2;
        stageStartT = elapsed;
        plateA.halo.visible = true;
        plateB.halo.visible = true;
        ctx.onStageComplete?.({
          stage: 1,
          stars: 3,
          medal: 'Gold',
          title: 'Harbor Lanterns Lit!',
          message: 'Step onto the twin Golden Pressure Plates with your Buddy Knight to raise the Skybridge!'
        });
      } else {
        activeWordIdx = litCount;
      }
      refreshAllPlaques();
    }

    function ringSanctuaryBell() {
      if (bellRung) return;
      bellRung = true;
      victory = true;
      bellSwingAmp = 0.65;
      scoreNum += 600;
      const runTime = elapsed;
      stars = runTime < 45 ? 3 : (runTime < 85 ? 2 : 1);
      ctx.audio?.play('bellToll');
      ctx.audio?.play('victory');
      for (const hex of [0xfbbf24, 0x38bdf8, 0xf43f5e, 0x34d399]) {
        spawnBurst(bellPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 4.6, (Math.random() - 0.5) * 2)), hex, 30, 9.5);
      }
      fireworksTimer = 4.5;
      ctx.onStageComplete?.({
        stage: 3,
        stars,
        medal: calcMedal(stars),
        title: 'Bramble Isles Sanctuary Restored!',
        message: `You lit all 4 bilingual lanterns, raised the Co-Op Skybridge, and rang the Sanctuary Bell (${calcMedal(stars)} Medal)!`
      });
    }

    function resetWorld() {
      stage = 1;
      stageStartT = elapsed;
      scoreNum = 0;
      stars = 0;
      victory = false;
      activeWordIdx = 0;
      litCount = 0;
      bridgeProgress = 0;
      bridgeRaised = false;
      bellRung = false;
      bellSwingAmp = 0;
      statusBanner = '';
      foxTarget = null;
      fox.position.set(0, 0.18, 5.2);
      buddy.position.set(1.8, 0.18, 6.1);
      camera.position.set(0, 11.2, 19.4);
      camera.lookAt(0, 1.1, 2.6);
      camera.updateMatrixWorld();
      plateA.halo.visible = false;
      plateB.halo.visible = false;
      for (const ws of wordStones) ws.lit = false;
      refreshAllPlaques();
    }

    function advanceStage() {
      if (stage === 1) {
        for (const ws of wordStones) ws.lit = true;
        litCount = wordStones.length;
        stage = 2;
        stars = Math.max(stars, 1);
        plateA.halo.visible = true;
        plateB.halo.visible = true;
        refreshAllPlaques();
      } else if (stage === 2) {
        bridgeProgress = 1;
        bridgeRaised = true;
        stage = 3;
        stars = Math.max(stars, 2);
        fox.position.set(0, 0.58, -12.6);
        buddy.position.set(1.5, 0.58, -12.6);
      } else {
        resetWorld();
      }
    }

    refreshAllPlaques();

    function getActiveObjectivePos() {
      if (stage === 1 && wordStones[activeWordIdx]) {
        return wordStones[activeWordIdx].pos.clone().add(new THREE.Vector3(0, 1.48, 0));
      }
      if (stage === 2) {
        return bridgeRaised ? new THREE.Vector3(0, 0.7, -12.8) : platePosA.clone().add(new THREE.Vector3(0, 0.5, 0));
      }
      return bellPos.clone().add(new THREE.Vector3(0, 2.8, 0));
    }

    return {
      update(dt, input) {
        const clampedDt = Math.min(0.05, Math.max(0.001, dt));
        elapsed += clampedDt;
        water.update(elapsed);
        for (const tr of trees) tr.update(elapsed);

        const gp = input?.gamepad || Showcase3DCore.pollGamepad();
        let mx = ((input?.right ? 1 : 0) - (input?.left ? 1 : 0)) + (gp.connected ? gp.lx : 0);
        let mz = ((input?.down ? 1 : 0) - (input?.up ? 1 : 0)) + (gp.connected ? gp.ly : 0);
        if (Math.hypot(mx, mz) > 0.12) {
          foxTarget = null;
        } else if (foxTarget) {
          const dx = foxTarget.x - fox.position.x;
          const dz = foxTarget.z - fox.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.45) {
            mx = dx / dist;
            mz = dz / dist;
          } else {
            foxTarget = null;
          }
        }

        const speed = 7.4;
        const mag = Math.hypot(mx, mz);
        if (mag > 0.05) {
          const nx = mx / Math.max(1, mag);
          const nz = mz / Math.max(1, mag);
          fox.position.x += nx * speed * clampedDt;
          fox.position.z += nz * speed * clampedDt;
          const desiredYaw = Math.atan2(nx, nz);
          fox.rotation.y = THREE.MathUtils.lerp(fox.rotation.y, desiredYaw, Math.min(1, clampedDt * 12));
          clampHarborPos(fox.position);
        }

        if ((input?.action || gp.a) && foxY <= 0.62) {
          foxJumpVel = 6.8;
          ctx.audio?.play('jump');
        }
        const groundY = fox.position.z < -9.5 ? 0.58 : 0.18;
        foxJumpVel -= 18.5 * clampedDt;
        foxY = Math.max(groundY, foxY + foxJumpVel * clampedDt);
        if (foxY <= groundY) foxJumpVel = 0;
        fox.position.y = foxY;
        fox.animate(elapsed, mag > 0.05 ? speed : 0);

        // Buddy Knight (2P Arrows or Smart AI)
        let bmx = 0;
        let bmz = 0;
        if (isCoop) {
          bmx = (input?.p2Right ? 1 : 0) - (input?.p2Left ? 1 : 0);
          bmz = (input?.p2Down ? 1 : 0) - (input?.p2Up ? 1 : 0);
        } else {
          let goal = fox.position.clone().add(new THREE.Vector3(2.0, 0, 1.1));
          if (stage === 2 && !bridgeRaised) {
            const foxOnA = fox.position.distanceTo(platePosA) < 2.2;
            const foxOnB = fox.position.distanceTo(platePosB) < 2.2;
            goal = foxOnB ? platePosA : (foxOnA ? platePosB : platePosB);
          } else if (stage === 3) {
            goal = fox.position.clone().add(new THREE.Vector3(1.8, 0, 0.8));
          }
          const dx = goal.x - buddy.position.x;
          const dz = goal.z - buddy.position.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.45) {
            bmx = dx / d;
            bmz = dz / d;
          }
        }
        const bMag = Math.hypot(bmx, bmz);
        if (bMag > 0.05) {
          const nx = bmx / Math.max(1, bMag);
          const nz = bmz / Math.max(1, bMag);
          buddy.position.x += nx * 6.4 * clampedDt;
          buddy.position.z += nz * 6.4 * clampedDt;
          buddy.rotation.y = THREE.MathUtils.lerp(buddy.rotation.y, Math.atan2(nx, nz), Math.min(1, clampedDt * 10));
          clampHarborPos(buddy.position);
        }
        buddy.position.y = buddy.position.z < -9.5 ? 0.58 : 0.18;
        buddy.animate(elapsed, bMag > 0.05 ? 6.0 : 0);

        // Stage 1: Proximity collection for active word stone + gentle bobbing plaques
        for (let i = 0; i < wordStones.length; i++) {
          const ws = wordStones[i];
          const isTarget = stage === 1 && !ws.lit && i === activeWordIdx;
          ws.plaque.position.y = 1.48 + Math.sin(elapsed * 2.8 + i) * (isTarget ? 0.16 : 0.05);
          ws.plaque.scale.setScalar(isTarget ? (1.06 + Math.sin(elapsed * 4.5) * 0.04) : 1.0);
          if (ws.lanternHalo.visible) ws.lanternHalo.pulse(elapsed + i, 3.2, 0.16);
          if (isTarget && fox.position.distanceTo(ws.pos) < 2.15) {
            collectWordStone(i);
          }
        }

        // Stage 2: Twin Pressure Plates raise Skybridge
        if (stage >= 2) {
          const aDown = fox.position.distanceTo(platePosA) < 1.85 || buddy.position.distanceTo(platePosA) < 1.85;
          const bDown = fox.position.distanceTo(platePosB) < 1.85 || buddy.position.distanceTo(platePosB) < 1.85;
          plateA.pad.position.y = aDown ? 0.05 : 0.14;
          plateB.pad.position.y = bDown ? 0.05 : 0.14;
          plateA.padMat.emissiveIntensity = aDown ? 1.4 : 0.35;
          plateB.padMat.emissiveIntensity = bDown ? 1.4 : 0.35;
          if (plateA.halo.visible) plateA.halo.pulse(elapsed, 3.6, 0.14);
          if (plateB.halo.visible) plateB.halo.pulse(elapsed + 1, 3.6, 0.14);

          if (aDown && bDown && !bridgeRaised) {
            bridgeProgress = Math.min(1, bridgeProgress + clampedDt * 0.95);
            if (bridgeProgress >= 1) {
              bridgeRaised = true;
              scoreNum += 350;
              stars = Math.max(stars, 2);
              spawnBurst(new THREE.Vector3(0, 1.2, -6.2), 0xfbbf24, 34, 8.5);
              ctx.audio?.play('crystalChime');
              ctx.audio?.play('marimbaNote', 7);
              statusBanner = lang === 'es' ? '¡Puente elevado! Cruza a la campana' : 'Skybridge raised! Cross to the Bell Tower!';
            }
          }
        }

        // Animate Skybridge planks rising out of the sea
        const bEase = bridgeRaised ? 1 : bridgeProgress;
        for (let i = 0; i < bridgePlanks.length; i++) {
          const targetY = THREE.MathUtils.lerp(-1.6, 0.28 + Math.sin((i / 8) * Math.PI) * 0.42, bEase);
          bridgePlanks[i].position.y = THREE.MathUtils.lerp(bridgePlanks[i].position.y, targetY, Math.min(1, clampedDt * 8));
        }
        railL.position.y = THREE.MathUtils.lerp(-1.1, 0.95, bEase);
        railR.position.y = railL.position.y;

        if (stage === 2 && bridgeRaised && fox.position.z < -10.5) {
          stage = 3;
          ctx.audio?.play('marimbaNote', 9);
          ctx.onStageComplete?.({
            stage: 2,
            stars: 3,
            medal: 'Gold',
            title: 'Skybridge Crossed!',
            message: 'Approach or click the Golden Sanctuary Bell Tower to restore Bramble Isles!'
          });
        }

        // Stage 3: Ring the Sanctuary Bell
        bellHalo.pulse(elapsed, 3.2, 0.18);
        if (stage === 3 && !bellRung && fox.position.distanceTo(bellPos) < 3.0) {
          ringSanctuaryBell();
        }
        if (bellSwingAmp > 0.005) {
          bellPivot.rotation.z = Math.sin(elapsed * 9.5) * bellSwingAmp;
          bellSwingAmp *= Math.pow(0.45, clampedDt);
        }
        if (fireworksTimer > 0) {
          fireworksTimer -= clampedDt;
          if (Math.random() < clampedDt * 4.5) {
            const palette = [0xfbbf24, 0x38bdf8, 0xf43f5e, 0x34d399, 0xc084fc];
            spawnBurst(
              bellPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 7, 4.2 + Math.random() * 3, (Math.random() - 0.5) * 4)),
              palette[Math.floor(Math.random() * palette.length)],
              22,
              8.0
            );
          }
        }

        // Smooth framing camera following Fox smoothly from harbor to sanctuary
        const camGoal = new THREE.Vector3(
          fox.position.x * 0.42,
          stage === 3 ? 11.8 : 11.2,
          fox.position.z + (stage === 3 ? 13.5 : 14.2)
        );
        camera.position.lerp(camGoal, Math.min(1, clampedDt * (comfortMode ? 3.2 : 5.2)));
        const lookGoal = new THREE.Vector3(fox.position.x * 0.45, 1.1, fox.position.z - 2.6);
        camera.lookAt(lookGoal);

        updateParticles(clampedDt);
        renderer.render(scene, camera);

        const curWord = READING_WORDS[Math.min(activeWordIdx, READING_WORDS.length - 1)];
        let sub = statusBanner;
        if (stage === 1) {
          sub = lang === 'es'
            ? `Enciende «${curWord.es}» (${curWord.en}) · ${litCount}/4`
            : `Light "${curWord.en}" (${curWord.es}) · ${litCount}/4`;
        } else if (stage === 2) {
          sub = bridgeRaised
            ? (lang === 'es' ? '¡Cruza el puente hacia el norte!' : 'Cross the Skybridge north!')
            : (lang === 'es' ? 'Pisen ambas placas doradas (Co-Op)' : 'Stand on both Golden Plates (Co-Op)');
        } else {
          sub = bellRung
            ? (lang === 'es' ? '¡Campana del Santuario tocada!' : 'Sanctuary Bell Rung! ★★★')
            : (lang === 'es' ? 'Toca la Campana Dorada del Santuario' : 'Ring the Golden Sanctuary Bell!');
        }

        ctx.onHud?.({
          score: `${scoreNum} pts · Lanterns ${litCount}/4`,
          sub,
          stage,
          maxStage,
          stars,
          medal: calcMedal(stars),
          victory,
          extraHud: lang === 'es' ? 'ES (tú)' : 'EN'
        });
      },

      onPointerDown(ndcX, ndcY) {
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

        // Priority 1: Direct 3D Raycaster Click-to-Collect on Sight-Word Stones (Defect #4c)
        if (stage === 1) {
          camera.updateMatrixWorld();
          const hits = raycaster.intersectObjects(wordHitTargets, false);
          if (hits.length > 0) {
            const activeHit = hits.find((h) => h.object?.userData?.stoneIdx === activeWordIdx);
            const unlitHit = hits.find((h) => {
              const sIdx = h.object?.userData?.stoneIdx;
              return typeof sIdx === 'number' && wordStones[sIdx] && !wordStones[sIdx].lit;
            });
            const chosen = activeHit || unlitHit || hits[0];
            const idx = chosen.object.userData.stoneIdx;
            if (typeof idx === 'number' && wordStones[idx]) {
              foxTarget = wordStones[idx].pos.clone();
              // Immediately leap & collect when clicking the active target stone!
              if (idx === activeWordIdx) {
                fox.position.lerp(wordStones[idx].pos, 0.55);
              }
              collectWordStone(idx);
              return;
            }
          }
          // Screen-space proximity fallback for touch & direct stone clicks
          const tapNormX = (ndcX + 1) * 0.5;
          const tapNormY = (1 - ndcY) * 0.5;
          let bestIdx = -1;
          let bestDist = 0.16;
          for (let i = 0; i < wordStones.length; i++) {
            const ws = wordStones[i];
            if (!ws || ws.lit) continue;
            const sp = projectToNormalizedScreen(ws.pos.clone().add(new THREE.Vector3(0, 1.48, 0)), camera);
            const dist = Math.hypot(tapNormX - sp.x, tapNormY - sp.y);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = i;
            }
          }
          if (bestIdx >= 0) {
            foxTarget = wordStones[bestIdx].pos.clone();
            if (bestIdx === activeWordIdx) {
              fox.position.lerp(wordStones[bestIdx].pos, 0.55);
            }
            collectWordStone(bestIdx);
            return;
          }
        }

        // Priority 2: Clicking pressure plates in Stage 2
        if (stage === 2) {
          const pHits = raycaster.intersectObjects([plateA.hit, plateB.hit], false);
          if (pHits.length > 0) {
            foxTarget = pHits[0].object === plateA.hit ? platePosA.clone() : platePosB.clone();
            ctx.audio?.play('putt', 0.8);
            return;
          }
        }

        // Priority 3: Clicking Sanctuary Bell Tower in Stage 3
        if (stage === 3 && !bellRung) {
          const bHits = raycaster.intersectObjects([bellHit, bellMesh], false);
          if (bHits.length > 0) {
            fox.position.set(0, 0.58, -14.8);
            ringSanctuaryBell();
            return;
          }
        }

        // Fallback: Walk Fox to clicked harbor island ground point
        const gHits = raycaster.intersectObject(groundPlane, false);
        if (gHits.length > 0) {
          const pt = gHits[0].point.clone();
          clampHarborPos(pt);
          foxTarget = pt;
          spawnBurst(pt.clone().add(new THREE.Vector3(0, 0.25, 0)), 0x38bdf8, 8, 3.2);
          ctx.audio?.play('putt', 0.65);
        }
      },

      onAction(actionId) {
        if (actionId === 'toggle-lang') {
          lang = lang === 'en' ? 'es' : 'en';
          ctx.audio?.play('marimbaNote', lang === 'es' ? 5 : 2);
          refreshAllPlaques();
        } else if (actionId === 'boot-godot4') {
          ctx.audio?.play('crystalChime');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('wishsmith:boot-godot4', { detail: { slug: 'lantern_fox_reading_town' } }));
          }
          statusBanner = 'Godot 4.4.1 WASM Pack Requested';
        }
      },

      setCoop(val) {
        isCoop = Boolean(val);
      },

      setComfort(val) {
        comfortMode = Boolean(val);
      },

      nextStage: advanceStage,
      reset: resetWorld,

      getStats() {
        camera.updateMatrixWorld();
        const objPos = getActiveObjectivePos();
        return {
          webgl2: studio.isWebGL2,
          meshCount: studio.countMeshes(),
          stage,
          maxStage,
          stars,
          scoreNum,
          targetScreenPos: projectToNormalizedScreen(objPos, camera)
        };
      },

      dispose() {
        studio.dispose();
      }
    };
  }
};

// ============================================================================
// WORLD 2: Skybridge IK Mech & Coral Glider 3D
// ============================================================================

const SKY_SECTORS = [
  { name: 'Coral Dawn', top: 0x1e5aa8, mid: 0x7dd3fc, bot: 0xf59e0b, fog: 0x8ccff2, water: 0x0e86b8, speed: 30, rings: 6 },
  { name: 'Cloud Foundry', top: 0x3b1f6e, mid: 0xf97316, bot: 0xfde68a, fog: 0xe6a17c, water: 0x1d6896, speed: 37, rings: 7 },
  { name: 'Starlight Spire', top: 0x090d29, mid: 0x312e81, bot: 0x0ea5e9, fog: 0x1e2554, water: 0x0c4a6e, speed: 44, rings: 7 }
];

const WORLD_SKYBRIDGE_MECH = {
  slug: 'skybridge_ik_mech_3d',
  aliases: [],
  title: 'Skybridge IK Mech & Coral Glider 3D',
  shortTitle: 'Skybridge Mech 3D',
  category: '3D Mech Flight',
  engine: 'three-webgl2',
  players: '1P · Keyboard / Mouse / Gamepad',
  controlsHint: 'WASD / Arrows / Mouse steer · Space Barrel-Roll Boost · Q Sector Sky',
  actions: [
    { id: 'boost', label: '⚡ Barrel Roll' },
    { id: 'cycle-sky', label: 'Sector Sky' }
  ],
  create(ctx) {
    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 54,
      fogColor: SKY_SECTORS[0].fog,
      fogDensity: 0.0046,
      skyTop: SKY_SECTORS[0].top,
      skyMid: SKY_SECTORS[0].mid,
      skyBot: SKY_SECTORS[0].bot,
      shadowExtent: 40,
      exposure: 1.15
    });

    let elapsed = 0;
    let stage = 1;
    const maxStage = 3;
    let scoreNum = 0;
    let stars = 0;
    let victory = false;
    let comfortMode = Boolean(ctx.comfortMode);
    let ringsClearedInSector = 0;
    let streak = 0;
    let boostTimer = 0;
    let barrelRollAngle = 0;
    let mouseSteerX = 0;
    let mouseSteerY = 0;
    let mouseActive = false;

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Skybridge IK Mech 3D', 'WebGL2 unavailable — 2.5D flight preview', elapsed);
          ctx.onHud?.({ score: '0 pts', sub: '2.5D Fallback', stage, maxStage, stars, medal: 'Bronze', victory: false });
        },
        getStats: () => ({ webgl2: false, meshCount: 0, stage, maxStage, stars, scoreNum }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, skyDome, setFog, spawnBurst, updateParticles } = studio;

    const ocean = Showcase3DCore.createWaterMesh(240, 260, 0x0e86b8);
    ocean.position.set(0, -12, -55);
    scene.add(ocean);

    // Articulated IK Mech-Glider
    const mech = Showcase3DCore.buildIkMechGlider();
    mech.position.set(0, 2, 0);
    mech.rotation.y = Math.PI; // Face forward down -Z canyon
    scene.add(mech);

    // Twin Plasma Contrail Ribbons
    const TRAIL_PTS = 24;
    function makeContrail(colorHex) {
      const arr = new Float32Array(TRAIL_PTS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      scene.add(line);
      return { line, arr, geo };
    }
    const trailL = makeContrail(0x38bdf8);
    const trailR = makeContrail(0xfbbf24);

    // Floating Stone Sky-Arches lining the canyon
    const archMat = Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.78, flatShading: true, rimColor: 0xffe4b5, rimStrength: 0.3 });
    const archMossMat = Showcase3DCore.createRimMaterial(0x22c55e, { roughness: 0.65, flatShading: true });
    const arches = [];
    for (let i = 0; i < 6; i++) {
      const a = new THREE.Group();
      const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.3, 24, 7), archMat);
      pillarL.position.set(-15, -2, 0);
      const pillarR = pillarL.clone();
      pillarR.position.x = 15;
      const span = new THREE.Mesh(new THREE.TorusGeometry(15, 1.55, 7, 18, Math.PI), archMat);
      span.position.set(0, 9.5, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(11, 0.9, 3.2), archMossMat);
      cap.position.set(0, 24.4, 0);
      a.add(pillarL, pillarR, span, cap);
      a.position.set((i % 2 === 0 ? -2.5 : 2.5), -1, -30 - i * 38);
      scene.add(a);
      arches.push(a);
    }

    // Volumetric 3D Cloud Clusters
    const cloudMat = Showcase3DCore.createRimMaterial(0xf8fafc, { roughness: 0.92, rimColor: 0xfff7ed, rimStrength: 0.45 });
    const clouds = [];
    for (let i = 0; i < 14; i++) {
      const cl = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 + (k % 2) * 1.1, 1), cloudMat);
        puff.position.set((k - 1.5) * 1.8, Math.sin(k) * 0.7, (k % 2) * 1.1);
        cl.add(puff);
      }
      cl.position.set((i % 2 === 0 ? -1 : 1) * (12 + (i * 5) % 16), 5 + (i * 3) % 12, -20 - i * 18);
      scene.add(cl);
      clouds.push(cl);
    }

    // Ring Gates + Rotating Energy Barriers + Boss Beacon
    const ringGoldMat = Showcase3DCore.createRimMaterial(0xfbbf24, { roughness: 0.25, metalness: 0.7, emissive: 0xd97706, emissiveIntensity: 0.65 });
    const ringCyanMat = Showcase3DCore.createRimMaterial(0x38bdf8, { roughness: 0.2, metalness: 0.6, emissive: 0x0284c7, emissiveIntensity: 0.85 });
    const barrierMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    const gates = [];
    function spawnGate(zPos, idx) {
      const grp = new THREE.Group();
      const isBoss = stage === 3 && ringsClearedInSector + idx >= SKY_SECTORS[2].rings - 1;
      const rad = isBoss ? 5.6 : 3.7;
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(rad, isBoss ? 0.42 : 0.28, 10, 24),
        isBoss ? ringCyanMat : (idx % 2 === 0 ? ringGoldMat : ringCyanMat)
      );
      const halo = Showcase3DCore.createGlowHalo(isBoss ? 0x38bdf8 : 0xfbbf24, isBoss ? 10.5 : 6.2);
      grp.add(torus, halo);

      // Rotating energy barrier bar on Stage 2+ (barrel roll through for bonus!)
      const bar = new THREE.Mesh(new THREE.BoxGeometry(rad * 1.85, 0.36, 0.36), barrierMat);
      bar.visible = stage >= 2 && !isBoss && (idx % 2 === 1);
      grp.add(bar);

      grp.position.set(
        Math.sin(idx * 1.9 + stage) * (isBoss ? 1.5 : 7.5),
        1.5 + Math.cos(idx * 1.3) * (isBoss ? 1.2 : 4.2),
        zPos
      );
      scene.add(grp);
      return { grp, torus, halo, bar, rad, isBoss, passed: false, spinSpeed: (idx % 2 === 0 ? 1 : -1) * (1.2 + stage * 0.4) };
    }

    function applySectorTheme(sectorIdx) {
      const sec = SKY_SECTORS[Math.min(SKY_SECTORS.length - 1, Math.max(0, sectorIdx))];
      skyDome.setColors(sec.top, sec.mid, sec.bot);
      setFog(sec.fog, 0.0044);
    }

    function rebuildGates() {
      for (const g of gates) scene.remove(g.grp);
      gates.length = 0;
      for (let i = 0; i < 6; i++) {
        gates.push(spawnGate(-34 - i * 32, i));
      }
    }

    function triggerBoost() {
      if (boostTimer > 0.35) return;
      boostTimer = 1.05;
      barrelRollAngle = Math.PI * 2;
      ctx.audio?.play('turboWhoosh');
      spawnBurst(mech.position.clone().add(new THREE.Vector3(0, 0, 1.2)), 0x38bdf8, 22, 7.2);
    }

    function setStage(s) {
      stage = Math.max(1, Math.min(maxStage, s));
      ringsClearedInSector = 0;
      applySectorTheme(stage - 1);
      rebuildGates();
    }

    function resetWorld() {
      scoreNum = 0;
      stars = 0;
      streak = 0;
      victory = false;
      boostTimer = 0;
      barrelRollAngle = 0;
      mech.position.set(0, 2, 0);
      setStage(1);
    }

    setStage(1);
    const posVel = new THREE.Vector2(0, 0);

    return {
      update(dt, input) {
        const cDt = Math.min(0.05, Math.max(0.001, dt));
        elapsed += cDt;
        ocean.update(elapsed);

        const sec = SKY_SECTORS[stage - 1];
        const gp = input?.gamepad || Showcase3DCore.pollGamepad();
        let ix = ((input?.right ? 1 : 0) - (input?.left ? 1 : 0)) + (gp.connected ? gp.lx : 0);
        let iy = ((input?.up ? 1 : 0) - (input?.down ? 1 : 0)) - (gp.connected ? gp.ly : 0);
        if (Math.abs(ix) < 0.05 && Math.abs(iy) < 0.05 && mouseActive) {
          ix = THREE.MathUtils.clamp((mouseSteerX * 11 - mech.position.x) * 0.22, -1, 1);
          iy = THREE.MathUtils.clamp(((mouseSteerY * 6 + 2) - mech.position.y) * 0.25, -1, 1);
        }

        if (input?.action || gp.a) triggerBoost();
        if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - cDt);

        const fwdSpeed = sec.speed * (boostTimer > 0 ? 1.55 : 1.0);
        posVel.x = THREE.MathUtils.lerp(posVel.x, ix * 16.5, Math.min(1, cDt * 7.5));
        posVel.y = THREE.MathUtils.lerp(posVel.y, iy * 12.5, Math.min(1, cDt * 7.5));

        mech.position.x = THREE.MathUtils.clamp(mech.position.x + posVel.x * cDt, -11.2, 11.2);
        mech.position.y = THREE.MathUtils.clamp(mech.position.y + posVel.y * cDt, -4.8, 10.5);

        if (barrelRollAngle > 0.01) {
          const step = Math.min(barrelRollAngle, cDt * 11.5);
          barrelRollAngle -= step;
        }
        const bank = THREE.MathUtils.clamp(-posVel.x * 0.045, -0.68, 0.68);
        const pitch = THREE.MathUtils.clamp(posVel.y * 0.032, -0.42, 0.42);
        mech.rotation.z = bank + (comfortMode ? 0 : barrelRollAngle);
        mech.rotation.x = -pitch;
        mech.animate(elapsed, boostTimer > 0 ? 1 : 0, bank);

        // Update twin wingtip plasma contrails
        function pushTrail(trail, side) {
          const a = trail.arr;
          for (let i = TRAIL_PTS - 1; i > 0; i--) {
            a[i * 3] = a[(i - 1) * 3];
            a[i * 3 + 1] = a[(i - 1) * 3 + 1];
            a[i * 3 + 2] = a[(i - 1) * 3 + 2] + fwdSpeed * cDt * 0.85;
          }
          const tip = new THREE.Vector3(side * 2.55, 0.05, 0.35).applyEuler(mech.rotation).add(mech.position);
          a[0] = tip.x;
          a[1] = tip.y;
          a[2] = tip.z;
          trail.geo.attributes.position.needsUpdate = true;
        }
        pushTrail(trailL, -1);
        pushTrail(trailR, 1);

        // Scroll sky-arches & clouds
        for (const a of arches) {
          a.position.z += fwdSpeed * cDt;
          if (a.position.z > 24) {
            a.position.z -= 228;
          }
        }
        for (const cl of clouds) {
          cl.position.z += fwdSpeed * cDt * 0.68;
          if (cl.position.z > 22) cl.position.z -= 252;
        }

        // Scroll & evaluate ring gates
        for (let i = 0; i < gates.length; i++) {
          const g = gates[i];
          g.grp.position.z += fwdSpeed * cDt;
          g.torus.rotation.z += cDt * 0.85;
          g.halo.pulse(elapsed + i, 3.8, 0.14);
          if (g.bar.visible) g.bar.rotation.z += g.spinSpeed * cDt;

          if (!g.passed && g.grp.position.z >= -1.6 && g.grp.position.z <= 2.4) {
            const distXY = Math.hypot(mech.position.x - g.grp.position.x, mech.position.y - g.grp.position.y);
            if (distXY < g.rad + 1.15) {
              g.passed = true;
              ringsClearedInSector++;
              streak++;
              const bonus = (boostTimer > 0 && g.bar.visible) ? 300 : (g.isBoss ? 500 : 150);
              scoreNum += bonus + streak * 20;
              spawnBurst(g.grp.position, g.isBoss ? 0x38bdf8 : 0xfbbf24, g.isBoss ? 40 : 24, 9.0);
              ctx.audio?.play(g.isBoss ? 'victory' : 'crystalChime');
              ctx.audio?.play('marimbaNote', streak);

              if (ringsClearedInSector >= sec.rings) {
                if (stage < maxStage) {
                  const finished = stage;
                  stars = Math.max(stars, finished);
                  ctx.onStageComplete?.({
                    stage: finished,
                    stars: 3,
                    medal: 'Gold',
                    title: `${sec.name} Cleared!`,
                    message: `Entering Sector ${finished + 1}: ${SKY_SECTORS[finished].name}!`
                  });
                  setStage(stage + 1);
                  break;
                } else {
                  victory = true;
                  stars = scoreNum >= 2600 ? 3 : (scoreNum >= 1700 ? 2 : 1);
                  ctx.onStageComplete?.({
                    stage: 3,
                    stars,
                    medal: calcMedal(stars),
                    title: 'Starlight Boss Beacon Cleared!',
                    message: `Final Flight Score: ${scoreNum} pts (${calcMedal(stars)} Medal)!`
                  });
                  ringsClearedInSector = 0;
                }
              }
            } else {
              g.passed = true;
              streak = 0;
              ctx.audio?.play('bump', 0.6);
            }
          }

          if (g.grp.position.z > 14) {
            g.grp.position.z -= 192;
            g.passed = false;
            g.grp.position.x = Math.sin(elapsed * 1.7 + i * 2.1) * 7.8;
            g.grp.position.y = 1.6 + Math.cos(elapsed * 1.1 + i * 1.5) * 4.2;
          }
        }

        // Spring-damped chase camera + optional FOV boost warp (disabled in comfort mode)
        const targetFov = (!comfortMode && boostTimer > 0) ? 66 : 54;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, cDt * 6));
          camera.updateProjectionMatrix();
        }
        camera.position.lerp(
          new THREE.Vector3(mech.position.x * 0.62, mech.position.y * 0.55 + 3.2, 11.2),
          Math.min(1, cDt * 6.5)
        );
        camera.lookAt(mech.position.x * 0.72, mech.position.y * 0.75 + 0.4, -22);

        updateParticles(cDt);
        renderer.render(scene, camera);

        ctx.onHud?.({
          score: `${scoreNum} pts · Streak x${Math.max(1, streak)}`,
          sub: `Sector ${stage}: ${sec.name} · Gates ${ringsClearedInSector}/${sec.rings}`,
          stage,
          maxStage,
          stars,
          medal: calcMedal(stars),
          victory,
          extraHud: boostTimer > 0 ? '⚡ TURBO ROLL' : `${Math.round(fwdSpeed * 5)} km/h`
        });
      },

      onPointerMove(ndcX, ndcY) {
        mouseSteerX = ndcX;
        mouseSteerY = ndcY;
        mouseActive = true;
      },

      onPointerDown() {
        triggerBoost();
      },

      onAction(actionId) {
        if (actionId === 'boost') triggerBoost();
        if (actionId === 'cycle-sky') {
          setStage((stage % maxStage) + 1);
          ctx.audio?.play('marimbaNote', stage * 2);
        }
      },

      setComfort(val) {
        comfortMode = Boolean(val);
      },

      nextStage() {
        setStage((stage % maxStage) + 1);
      },

      reset: resetWorld,

      getStats() {
        return {
          webgl2: studio.isWebGL2,
          meshCount: studio.countMeshes(),
          stage,
          maxStage,
          stars,
          scoreNum
        };
      },

      dispose() {
        studio.dispose();
      }
    };
  }
};

// ============================================================================
// WORLD 3: Canyon Drift 3D Turbo Kart
// ============================================================================

function buildRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  // Rich canyon asphalt
  g.fillStyle = '#334155';
  g.fillRect(0, 0, 256, 512);
  // Alternating red/white rumble curbs on outer edges
  const stripes = 8;
  const sh = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? '#ef4444' : '#f8fafc';
    g.fillRect(0, i * sh, 24, sh);
    g.fillRect(232, i * sh, 24, sh);
  }
  // Warm dashed center line
  g.fillStyle = '#fde047';
  for (let y = 16; y < 512; y += 64) {
    g.fillRect(122, y, 12, 34);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 34);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildExtrudedTrackMesh(curve, samples, halfWidth) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= samples; i++) {
    const t = (i % samples) / samples;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    // Subtle canyon banking on curves
    const nextTan = curve.getTangentAt((t + 0.015) % 1).normalize();
    const curv = Math.max(-0.22, Math.min(0.22, tan.clone().cross(nextTan).y * 6.0));
    const bankLift = curv * 2.2;

    const pL = p.clone().addScaledVector(right, -halfWidth);
    const pR = p.clone().addScaledVector(right, halfWidth);
    pL.y -= bankLift;
    pR.y += bankLift;

    positions.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
    uvs.push(0, i / samples, 1, i / samples);

    if (i < samples) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: buildRoadTexture(),
    roughness: 0.78,
    metalness: 0.06,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildChevronBoostPad() {
  const grp = new THREE.Group();
  const baseMat = Showcase3DCore.createRimMaterial(0x0f172a, { roughness: 0.45, metalness: 0.4 });
  const chevMat = Showcase3DCore.createRimMaterial(0x38bdf8, {
    roughness: 0.15,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5
  });
  const goldChevMat = Showcase3DCore.createRimMaterial(0xfacc15, {
    roughness: 0.15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5
  });

  const plate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 4.4), baseMat);
  grp.add(plate);

  // 3 sculpted glowing V-chevrons (zero plain white boxes!)
  for (let i = 0; i < 3; i++) {
    const zOff = -1.2 + i * 1.2;
    const mat = i === 1 ? goldChevMat : chevMat;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.34), mat);
    armL.position.set(-0.52, 0.1, zOff);
    armL.rotation.y = 0.48;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.34), mat);
    armR.position.set(0.52, 0.1, zOff);
    armR.rotation.y = -0.48;
    grp.add(armL, armR);
  }
  const halo = Showcase3DCore.createGlowHalo(0x38bdf8, 4.2);
  halo.position.y = 0.8;
  grp.add(halo);
  grp.userData.halo = halo;
  return grp;
}

const WORLD_CANYON_KART = {
  slug: 'canyon_drift_kart',
  aliases: [],
  title: 'Canyon Drift 3D Turbo Kart',
  shortTitle: 'Canyon Drift 3D',
  category: '3D Kart Racer',
  engine: 'three-webgl2',
  players: '1P vs 3 AI · Gamepad',
  controlsHint: 'W/Up Gas · A/D Steer · Space Drift-Hop Boost · Mouse Steers',
  actions: [
    { id: 'drift-boost', label: '🔥 Drift Boost' },
    { id: 'cam-toggle', label: 'Chase / Close Cam' }
  ],
  create(ctx) {
    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 55,
      fogColor: 0xf5b982,
      fogDensity: 0.0038,
      skyTop: 0x2563eb,
      skyMid: 0xfdba74,
      skyBot: 0xc2410c,
      shadowExtent: 54,
      exposure: 1.14
    });

    let elapsed = 0;
    let stage = 1; // Maps to Lap 1..3 Cup progression
    const maxStage = 3;
    let scoreNum = 0;
    let stars = 0;
    let victory = false;
    let comfortMode = Boolean(ctx.comfortMode);
    let closeCam = false;
    let mouseSteer = 0;
    let mouseActive = false;

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Canyon Drift 3D', 'WebGL2 unavailable — 2.5D kart preview', elapsed);
          ctx.onHud?.({ score: 'Lap 1/3', sub: '2.5D Fallback', stage, maxStage, stars, medal: 'Bronze', victory: false });
        },
        getStats: () => ({ webgl2: false, meshCount: 0, stage, maxStage, stars, scoreNum }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, spawnBurst, updateParticles } = studio;

    // Red-Rock Canyon Desert Floor
    const desertFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      Showcase3DCore.createRimMaterial(0xc96b3b, { roughness: 0.92, rimColor: 0xffd7a8, rimStrength: 0.18 })
    );
    desertFloor.rotation.x = -Math.PI / 2;
    desertFloor.position.y = -0.35;
    desertFloor.receiveShadow = true;
    scene.add(desertFloor);

    // Closed 3D Banked Red-Rock Canyon Circuit Spline (includes elevated suspension bridge jump!)
    const trackCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.25, 42),
        new THREE.Vector3(34, 0.5, 40),
        new THREE.Vector3(58, 1.4, 14),
        new THREE.Vector3(52, 2.2, -24),
        new THREE.Vector3(22, 4.2, -46), // Suspension bridge apex & jump crest!
        new THREE.Vector3(-18, 2.0, -48),
        new THREE.Vector3(-54, 0.8, -28),
        new THREE.Vector3(-56, 0.4, 12),
        new THREE.Vector3(-34, 0.25, 38)
      ],
      true,
      'catmullrom',
      0.5
    );

    const ROAD_HALF_W = 6.2;
    const roadMesh = buildExtrudedTrackMesh(trackCurve, 180, ROAD_HALF_W);
    scene.add(roadMesh);

    // Suspension Bridge Towers flanking the north jump crest (t ~ 0.45)
    const bridgeMat = Showcase3DCore.createRimMaterial(0x92400e, { roughness: 0.72 });
    const cableMat = Showcase3DCore.createRimMaterial(0xe2e8f0, { roughness: 0.35, metalness: 0.7 });
    for (const bt of [0.39, 0.50]) {
      const bp = trackCurve.getPointAt(bt);
      const bTan = trackCurve.getTangentAt(bt).normalize();
      const bRight = new THREE.Vector3().crossVectors(bTan, new THREE.Vector3(0, 1, 0)).normalize();
      for (const s of [-1, 1]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.9, 11.5, 0.9), bridgeMat);
        tower.position.copy(bp).addScaledVector(bRight, s * (ROAD_HALF_W + 0.9));
        tower.position.y += 4.2;
        tower.castShadow = true;
        scene.add(tower);
      }
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry((ROAD_HALF_W + 1.1) * 2, 0.7, 0.8), cableMat);
      crossBeam.position.copy(bp).add(new THREE.Vector3(0, 9.2, 0));
      crossBeam.lookAt(bp.clone().add(bTan).add(new THREE.Vector3(0, 9.2, 0)));
      scene.add(crossBeam);
    }

    // Start / Finish Checkered Gantry Banner at t = 0
    const startP = trackCurve.getPointAt(0);
    const startTan = trackCurve.getTangentAt(0).normalize();
    const startRight = new THREE.Vector3().crossVectors(startTan, new THREE.Vector3(0, 1, 0)).normalize();
    const gantry = new THREE.Group();
    gantry.position.copy(startP);
    gantry.lookAt(startP.clone().add(startTan));
    const postMat = Showcase3DCore.createRimMaterial(0xe2e8f0, { roughness: 0.35, metalness: 0.5 });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.2, 8), postMat);
    postL.position.set(-ROAD_HALF_W - 0.7, 3.6, 0);
    const postR = postL.clone();
    postR.position.x = ROAD_HALF_W + 0.7;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry((ROAD_HALF_W + 0.9) * 2, 1.35, 0.4),
      Showcase3DCore.createRimMaterial(0xfacc15, { roughness: 0.35, emissive: 0x92400e, emissiveIntensity: 0.3 })
    );
    banner.position.set(0, 6.7, 0);
    gantry.add(postL, postR, banner);
    scene.add(gantry);

    // 4 Glowing 3D Chevron Boost Pads placed cleanly along the spline
    const boostTs = [0.12, 0.36, 0.62, 0.86];
    const boostPads = boostTs.map((bt) => {
      const p = trackCurve.getPointAt(bt);
      const tan = trackCurve.getTangentAt(bt).normalize();
      const pad = buildChevronBoostPad();
      pad.position.copy(p).add(new THREE.Vector3(0, 0.08, 0));
      pad.lookAt(p.clone().add(tan).add(new THREE.Vector3(0, 0.08, 0)));
      scene.add(pad);
      return { t: bt, pad, pos: p };
    });

    // Layered Red-Rock Canyon Mesas & Buttes
    const mesaMat1 = Showcase3DCore.createRimMaterial(0xb45309, { roughness: 0.88, flatShading: true });
    const mesaMat2 = Showcase3DCore.createRimMaterial(0x9a3412, { roughness: 0.9, flatShading: true });
    const mesaPositions = [
      [0, 0, 0, 14, 16],
      [-20, 0, -4, 9, 11],
      [22, 0, 6, 10, 12],
      [82, 0, 32, 18, 22],
      [86, 0, -28, 16, 20],
      [-84, 0, -24, 17, 24],
      [-82, 0, 36, 15, 19],
      [6, 0, -82, 22, 26],
      [4, 0, 78, 18, 18]
    ];
    for (let i = 0; i < mesaPositions.length; i++) {
      const [mx, my, mz, r, h] = mesaPositions[i];
      const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r, h, 7), i % 2 === 0 ? mesaMat1 : mesaMat2);
      base.position.set(mx, my + h * 0.45, mz);
      base.castShadow = true;
      base.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.64, h * 0.25, 7), mesaMat2);
      cap.position.set(mx, my + h * 0.95, mz);
      scene.add(base, cap);
    }

    // 4 Articulated 3D Karts (Player + 3 AI Rivals)
    const racers = [
      { isPlayer: true, name: 'You', mesh: Showcase3DCore.buildArcadeKart3D(0xef4444, 0xfacc15), t: 0.0, lap: 1, lane: -1.8, speed: 0, baseMax: 0.056, boost: 0, driftCharge: 0, drifting: false, hopY: 0, hopVel: 0, steer: 0, padCooldown: 0 },
      { isPlayer: false, name: 'Nova', mesh: Showcase3DCore.buildArcadeKart3D(0x10b981, 0xfef08a), t: 0.014, lap: 1, lane: 1.8, speed: 0.044, baseMax: 0.050, boost: 0, driftCharge: 0, drifting: false, hopY: 0, hopVel: 0, steer: 0, padCooldown: 0 },
      { isPlayer: false, name: 'Vex', mesh: Showcase3DCore.buildArcadeKart3D(0x8b5cf6, 0x38bdf8), t: 0.008, lap: 1, lane: -3.2, speed: 0.042, baseMax: 0.048, boost: 0, driftCharge: 0, drifting: false, hopY: 0, hopVel: 0, steer: 0, padCooldown: 0 },
      { isPlayer: false, name: 'Sky', mesh: Showcase3DCore.buildArcadeKart3D(0x0ea5e9, 0xf8fafc), t: 0.004, lap: 1, lane: 3.1, speed: 0.041, baseMax: 0.0465, boost: 0, driftCharge: 0, drifting: false, hopY: 0, hopVel: 0, steer: 0, padCooldown: 0 }
    ];
    for (const r of racers) scene.add(r.mesh);
    const player = racers[0];
    let purrTimer = 0;

    function positionKartOnSpline(r, dt) {
      const tNorm = ((r.t % 1) + 1) % 1;
      const p = trackCurve.getPointAt(tNorm);
      const tan = trackCurve.getTangentAt(tNorm).normalize();
      const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();

      // Bridge jump airtime crest around t ~ 0.44
      const bridgeJump = Math.max(0, 1 - Math.abs(tNorm - 0.445) / 0.045) * (r.speed > 0.045 ? 1.15 : 0.25);

      r.mesh.position.copy(p).addScaledVector(right, r.lane);
      r.mesh.position.y += 0.14 + r.hopY + bridgeJump;
      const lookPos = r.mesh.position.clone().add(tan);
      r.mesh.lookAt(lookPos);
      if (r.drifting) {
        r.mesh.rotateY(r.steer * 0.34);
      }
      r.mesh.animate(dt, r.speed * 440, r.steer, r.boost);
    }

    function triggerDriftBoost() {
      const tier = player.driftCharge >= 1.15 ? 1.55 : (player.driftCharge >= 0.55 ? 1.15 : 0.85);
      player.boost = Math.max(player.boost, tier);
      player.driftCharge = 0;
      scoreNum += Math.round(tier * 120);
      ctx.audio?.play('turboWhoosh');
      spawnBurst(player.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), tier > 1.3 ? 0x38bdf8 : 0xf97316, 20, 7.5);
    }

    function resetRace() {
      stage = 1;
      scoreNum = 0;
      stars = 0;
      victory = false;
      player.t = 0;
      player.lap = 1;
      player.lane = -1.8;
      player.speed = 0.02;
      player.boost = 0;
      player.driftCharge = 0;
      racers[1].t = 0.012; racers[1].lap = 1;
      racers[2].t = 0.007; racers[2].lap = 1;
      racers[3].t = 0.003; racers[3].lap = 1;
    }

    // Place karts cleanly on Frame 0
    for (const r of racers) positionKartOnSpline(r, 0.016);

    return {
      update(dt, input) {
        const cDt = Math.min(0.05, Math.max(0.001, dt));
        elapsed += cDt;

        for (const bp of boostPads) {
          bp.pad.userData.halo.pulse(elapsed + bp.t * 10, 4.2, 0.16);
        }

        const gp = input?.gamepad || Showcase3DCore.pollGamepad();
        let steerIn = ((input?.left ? 1 : 0) - (input?.right ? 1 : 0)) - (gp.connected ? gp.lx : 0);
        if (Math.abs(steerIn) < 0.05 && mouseActive) {
          steerIn = THREE.MathUtils.clamp(-mouseSteer * 1.4, -1, 1);
        }
        const gas = input?.up || gp.a || !input?.down; // Smooth arcade auto-drive unless braking!
        const brake = Boolean(input?.down || gp.b);
        const wantDrift = Boolean(input?.action || gp.x);

        player.steer = THREE.MathUtils.lerp(player.steer, steerIn, Math.min(1, cDt * 10));

        // Mario-Kart style Drift Hop & Tier Spark Charge (Blue -> Orange -> Cyan)
        if (wantDrift && !player.drifting && player.hopY <= 0.02) {
          player.drifting = true;
          player.hopVel = 4.8;
          ctx.audio?.play('jump');
        }
        if (player.drifting) {
          if (wantDrift) {
            player.driftCharge = Math.min(1.6, player.driftCharge + cDt * (0.75 + Math.abs(player.steer) * 0.85));
            if (Math.random() < cDt * 14) {
              const sparkHex = player.driftCharge > 1.15 ? 0x38bdf8 : (player.driftCharge > 0.55 ? 0xf97316 : 0x60a5fa);
              spawnBurst(player.mesh.position.clone().add(new THREE.Vector3(0, 0.25, 0)), sparkHex, 4, 4.2);
            }
          } else {
            player.drifting = false;
            if (player.driftCharge > 0.32) triggerDriftBoost();
            else player.driftCharge = 0;
          }
        }

        player.hopVel -= 18 * cDt;
        player.hopY = Math.max(0, player.hopY + player.hopVel * cDt);
        if (player.hopY <= 0) player.hopVel = 0;

        if (player.boost > 0) player.boost = Math.max(0, player.boost - cDt);
        if (player.padCooldown > 0) player.padCooldown -= cDt;

        const targetMax = player.baseMax * (1 + (stage - 1) * 0.08) * (player.boost > 0 ? 1.42 : 1.0);
        if (brake) {
          player.speed = Math.max(0.015, player.speed - 0.045 * cDt);
        } else if (gas) {
          player.speed = THREE.MathUtils.lerp(player.speed, targetMax, Math.min(1, cDt * (player.boost > 0 ? 5.5 : 2.1)));
        }

        const prevT = player.t;
        player.t += player.speed * cDt;
        player.lane = THREE.MathUtils.clamp(player.lane - player.steer * (player.drifting ? 11.2 : 8.4) * cDt, -ROAD_HALF_W + 1.1, ROAD_HALF_W - 1.1);

        // Check chevron boost pads
        const ptNorm = player.t % 1;
        for (const bp of boostPads) {
          if (player.padCooldown <= 0 && Math.abs(ptNorm - bp.t) < 0.018 && Math.abs(player.lane) < 2.6) {
            player.boost = 1.25;
            player.padCooldown = 1.4;
            scoreNum += 180;
            ctx.audio?.play('turboWhoosh');
            spawnBurst(bp.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x38bdf8, 22, 8.2);
          }
        }

        // Lap / Cup Stage Progression
        if (Math.floor(player.t) > Math.floor(prevT)) {
          player.lap++;
          scoreNum += 350;
          ctx.audio?.play('crystalChime');
          if (player.lap <= maxStage) {
            stage = player.lap;
            stars = Math.max(stars, stage - 1);
            ctx.onStageComplete?.({
              stage: stage - 1,
              stars: 3,
              medal: 'Gold',
              title: `Lap ${stage - 1} Complete!`,
              message: stage === maxStage ? 'FINAL LAP! Unleash your Canyon Drift Boosts!' : `Starting Lap ${stage} of ${maxStage}!`
            });
          } else if (!victory) {
            victory = true;
            const rank = computeRank();
            stars = rank === 1 ? 3 : (rank === 2 ? 2 : 1);
            ctx.audio?.play('victory');
            ctx.onStageComplete?.({
              stage: 3,
              stars,
              medal: calcMedal(stars),
              title: `Finished #${rank} in Canyon Drift Cup!`,
              message: `Earned ${calcMedal(stars)} Medal with ${scoreNum} pts!`
            });
          }
        }

        // Subtle rhythmic engine purr when audio is enabled
        purrTimer -= cDt;
        if (purrTimer <= 0) {
          purrTimer = 0.24;
          ctx.audio?.play('kartPurr', player.speed / 0.06);
        }

        // Update AI Rivals
        for (let i = 1; i < racers.length; i++) {
          const ai = racers[i];
          const rubberBand = THREE.MathUtils.clamp((player.t - ai.t) * 0.05, -0.008, 0.011);
          const aiMax = ai.baseMax * (1 + (stage - 1) * 0.06) + rubberBand;
          ai.speed = THREE.MathUtils.lerp(ai.speed, aiMax, Math.min(1, cDt * 2.5));
          ai.t += ai.speed * cDt;
          const desiredLane = Math.sin(elapsed * 0.75 + i * 2.3) * 3.4;
          ai.steer = THREE.MathUtils.clamp((ai.lane - desiredLane) * 0.35, -1, 1);
          ai.lane = THREE.MathUtils.lerp(ai.lane, desiredLane, Math.min(1, cDt * 1.8));
          ai.lap = Math.floor(ai.t) + 1;
          positionKartOnSpline(ai, cDt);
        }
        positionKartOnSpline(player, cDt);

        function computeRank() {
          let r = 1;
          for (let i = 1; i < racers.length; i++) {
            if (racers[i].t > player.t) r++;
          }
          return r;
        }
        const rank = computeRank();
        const rankSuffix = rank === 1 ? '1st' : (rank === 2 ? '2nd' : (rank === 3 ? '3rd' : '4th'));

        // Spring-damped third-person chase camera behind player kart
        const tan = trackCurve.getTangentAt(((player.t % 1) + 1) % 1).normalize();
        const backDist = closeCam ? 6.2 : 9.4;
        const camH = closeCam ? 3.2 : 4.6;
        const camTarget = player.mesh.position.clone().addScaledVector(tan, -backDist).add(new THREE.Vector3(0, camH, 0));
        camera.position.lerp(camTarget, Math.min(1, cDt * 7.5));
        camera.lookAt(player.mesh.position.clone().addScaledVector(tan, 8.5).add(new THREE.Vector3(0, 1.1, 0)));

        const wantFov = (!comfortMode && player.boost > 0.1) ? 67 : 55;
        if (Math.abs(camera.fov - wantFov) > 0.1) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, wantFov, Math.min(1, cDt * 6));
          camera.updateProjectionMatrix();
        }

        updateParticles(cDt);
        renderer.render(scene, camera);

        const mph = Math.round(player.speed * 1850);
        const driftLabel = player.drifting
          ? (player.driftCharge > 1.15 ? 'CYAN TURBO!' : (player.driftCharge > 0.55 ? 'ORANGE SPARK' : 'BLUE DRIFT'))
          : `${mph} km/h`;

        ctx.onHud?.({
          score: `${rankSuffix} / 4 · ${scoreNum} pts`,
          sub: `Lap ${Math.min(maxStage, player.lap)}/${maxStage} · ${player.boost > 0 ? '⚡ TURBO BOOST' : 'Hold Space to Drift'}`,
          stage,
          maxStage,
          stars,
          medal: calcMedal(stars),
          victory,
          extraHud: driftLabel
        });
      },

      onPointerMove(ndcX) {
        mouseSteer = ndcX;
        mouseActive = true;
      },

      onPointerDown() {
        triggerDriftBoost();
      },

      onAction(actionId) {
        if (actionId === 'drift-boost') triggerDriftBoost();
        if (actionId === 'cam-toggle') closeCam = !closeCam;
      },

      setComfort(val) {
        comfortMode = Boolean(val);
      },

      nextStage() {
        stage = (stage % maxStage) + 1;
        player.lap = stage;
        player.t = stage - 1;
      },

      reset: resetRace,

      getStats() {
        return {
          webgl2: studio.isWebGL2,
          meshCount: studio.countMeshes(),
          stage,
          maxStage,
          stars,
          scoreNum
        };
      },

      dispose() {
        studio.dispose();
      }
    };
  }
};

// ============================================================================
// WORLD 4: Castle Fortress Voxel Architect 3D
// ============================================================================

const VOXEL_MATERIALS = [
  { id: 'timber', label: 'Timber', color: '#d97706' },
  { id: 'cobble', label: 'Cobble', color: '#94a3b8' },
  { id: 'slate', label: 'Slate', color: '#475569' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
  { id: 'gold', label: 'Gold', color: '#facc15' },
  { id: 'roof', label: 'Roof', color: '#dc2626' },
  { id: 'canal', label: 'Canal', color: '#0ea5e9' },
  { id: 'bridge', label: 'Bridge', color: '#92400e' }
];

const BLUEPRINT_STAGES = [
  { name: 'Watchtower', goalBlocks: 24, goalHeight: 3, guide: 'Build a 3-story Watchtower (24 blocks)' },
  { name: 'Harbor Keep', goalBlocks: 42, goalHeight: 4, guide: 'Expand into a 4-story Harbor Keep (42 blocks)' },
  { name: 'Grand Citadel', goalBlocks: 64, goalHeight: 5, guide: 'Crown the Grand Citadel (64 blocks) & test Catapult Siege!' }
];

const WORLD_CASTLE_VOXEL = {
  slug: 'castle_fortress_voxel',
  aliases: [],
  title: 'Castle Fortress Voxel Architect 3D',
  shortTitle: 'Castle Voxel 3D',
  category: '3D Voxel Sandbox',
  engine: 'three-webgl2',
  players: '1P · Orbit / Click / Keys',
  controlsHint: 'Click stack voxel · Drag or Q/E orbit · Space build · Z undo · 1–8 material',
  materials: VOXEL_MATERIALS,
  actions: [
    { id: 'mirror-x', label: 'Mirror-X' },
    { id: 'siege-test', label: '☄ Catapult Siege!' },
    { id: 'undo', label: 'Undo' }
  ],
  create(ctx) {
    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 46,
      fogColor: 0x9cd6f2,
      fogDensity: 0.0048,
      skyTop: 0x1d4ed8,
      skyMid: 0xa5d8fa,
      skyBot: 0x1e4e6e,
      shadowExtent: 26,
      exposure: 1.12
    });

    const GRID = 12;
    const HALF = GRID / 2;
    const MAX_VOXELS = 900;
    let elapsed = 0;
    let stage = 1;
    const maxStage = 3;
    let scoreNum = 0;
    let stars = 0;
    let victory = false;
    let comfortMode = Boolean(ctx.comfortMode);
    let activeMatIdx = 1; // Cobble default
    let mirrorX = false;
    let orbitYaw = 0.72;
    let orbitPitch = 0.56;
    let orbitDist = 20.5;
    let cursorX = 6;
    let cursorZ = 6;
    let prevPointerX = null;
    let prevPointerY = null;
    let keyMoveCooldown = 0;
    let shakeAmp = 0;
    let siegeMsg = '';

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Castle Voxel 3D', 'WebGL2 unavailable — 2.5D blueprint preview', elapsed);
          ctx.onHud?.({ score: '0 blocks', sub: '2.5D Fallback', stage, maxStage, stars, medal: 'Bronze', victory: false });
        },
        getStats: () => ({ webgl2: false, meshCount: 0, stage, maxStage, stars, scoreNum }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, raycaster, spawnBurst, updateParticles } = studio;

    // Surrounding moat water & lush hilltop base
    const moat = Showcase3DCore.createWaterMesh(160, 160, 0x1680b4);
    moat.position.y = -1.35;
    scene.add(moat);

    const hillRock = new THREE.Mesh(
      new THREE.CylinderGeometry(9.6, 12.2, 2.2, 16),
      Showcase3DCore.createRimMaterial(0x64748b, { roughness: 0.88, flatShading: true })
    );
    hillRock.position.y = -1.15;
    hillRock.receiveShadow = true;
    scene.add(hillRock);

    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(GRID + 0.5, 0.36, GRID + 0.5),
      Showcase3DCore.createRimMaterial(0x4ea847, { roughness: 0.78 })
    );
    lawn.position.y = -0.18;
    lawn.receiveShadow = true;
    scene.add(lawn);

    // Subtle 12x12 architectural grid lines
    const gridHelper = new THREE.GridHelper(GRID, GRID, 0xdbeafe, 0x3b8242);
    gridHelper.position.y = 0.015;
    scene.add(gridHelper);

    // Decorative outer bank trees & Catapult silhouette
    const trees = [];
    for (const [tx, tz, sc] of [[-8.2, -7.8, 0.95], [8.4, -7.5, 1.05], [-8.5, 7.6, 1.0], [8.2, 7.9, 0.9]]) {
      const tr = Showcase3DCore.createWindSwayTree(0x7c4d2b, 0x2e8b57, sc);
      tr.position.set(tx, -0.35, tz);
      scene.add(tr);
      trees.push(tr);
    }

    // 3D Catapult Siege Engine on the outer bank
    const catapult = new THREE.Group();
    const catWood = Showcase3DCore.createRimMaterial(0x78350f, { roughness: 0.78 });
    const catBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 3.0), catWood);
    catBase.position.y = 0.2;
    const catArm = new THREE.Group();
    catArm.position.set(0, 0.85, 0.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 3.2), catWood);
    beam.position.z = -1.2;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.32, 8), Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.5 }));
    cup.position.set(0, 0.2, -2.6);
    catArm.add(beam, cup);
    catapult.add(catBase, catArm);
    catapult.position.set(-10.2, -0.35, 10.6);
    catapult.lookAt(0, 0, 0);
    scene.add(catapult);

    // Beveled-look InstancedMesh for 3D Voxels (with per-instance AO tinting + PCF shadows!)
    const voxelGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
    const voxelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.52,
      metalness: 0.08
    });
    const instMesh = new THREE.InstancedMesh(voxelGeo, voxelMat, MAX_VOXELS);
    instMesh.castShadow = true;
    instMesh.receiveShadow = true;
    instMesh.count = 0;
    scene.add(instMesh);

    // Pool of 6 live warm PointLights + Glow Halos for placed Lantern Gold blocks!
    const lanternPool = [];
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight(0xffcf56, 3.2, 8.5, 1.6);
      pl.visible = false;
      const halo = Showcase3DCore.createGlowHalo(0xfacc15, 2.0);
      halo.visible = false;
      scene.add(pl, halo);
      lanternPool.push({ light: pl, halo });
    }

    // Translucent Holographic Build Cursor Cube
    const cursorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.02, 1.02),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
    );
    scene.add(cursorMesh);

    // Subtle Blueprint Corner Guide Posts (shows target fortress height!)
    const blueprintMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, wireframe: true });
    const blueprintGuides = new THREE.Group();
    scene.add(blueprintGuides);

    function rebuildBlueprintGuides() {
      blueprintGuides.clear();
      const h = BLUEPRINT_STAGES[Math.min(stage - 1, BLUEPRINT_STAGES.length - 1)].goalHeight;
      const corners = [[2, 2], [9, 2], [2, 9], [9, 9]];
      for (const [cx, cz] of corners) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.98, h, 0.98), blueprintMat);
        col.position.set(cx - HALF + 0.5, h * 0.5, cz - HALF + 0.5);
        blueprintGuides.add(col);
      }
    }

    // Voxel data store: key "x,y,z" -> { x, y, z, matIdx }
    const voxels = new Map();
    const undoStack = [];
    const instanceToKey = [];
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    function keyOf(x, y, z) {
      return `${x},${y},${z}`;
    }

    function columnHeight(x, z) {
      let top = 0;
      for (const v of voxels.values()) {
        if (v.x === x && v.z === z && v.y + 1 > top) top = v.y + 1;
      }
      return top;
    }

    function maxFortressHeight() {
      let h = 0;
      for (const v of voxels.values()) {
        if (v.y + 1 > h) h = v.y + 1;
      }
      return h;
    }

    function syncInstancedMesh() {
      let idx = 0;
      let goldIdx = 0;
      instanceToKey.length = 0;

      for (const pl of lanternPool) {
        pl.light.visible = false;
        pl.halo.visible = false;
      }

      for (const [k, v] of voxels.entries()) {
        if (idx >= MAX_VOXELS) break;
        const wx = v.x - HALF + 0.5;
        const wy = v.y + 0.5;
        const wz = v.z - HALF + 0.5;
        dummy.position.set(wx, wy, wz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instMesh.setMatrixAt(idx, dummy.matrix);

        // Subtle ambient-occlusion shade by neighbor count & height
        let neighbors = 0;
        if (voxels.has(keyOf(v.x - 1, v.y, v.z))) neighbors++;
        if (voxels.has(keyOf(v.x + 1, v.y, v.z))) neighbors++;
        if (voxels.has(keyOf(v.x, v.y, v.z - 1))) neighbors++;
        if (voxels.has(keyOf(v.x, v.y, v.z + 1))) neighbors++;
        const aoShade = 0.86 + Math.min(0.18, v.y * 0.03) - neighbors * 0.025;
        const mInfo = VOXEL_MATERIALS[v.matIdx] || VOXEL_MATERIALS[1];
        tmpCol.set(mInfo.color).multiplyScalar(Math.max(0.68, Math.min(1.12, aoShade)));
        instMesh.setColorAt(idx, tmpCol);
        instanceToKey[idx] = k;
        idx++;

        // Attach live PointLight + Glow Halo to placed Lantern Gold blocks!
        if (mInfo.id === 'gold' && goldIdx < lanternPool.length) {
          const lp = lanternPool[goldIdx++];
          lp.light.position.set(wx, wy + 0.7, wz);
          lp.light.visible = true;
          lp.halo.position.set(wx, wy + 0.65, wz);
          lp.halo.visible = true;
        }
      }
      instMesh.count = idx;
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      instMesh.computeBoundingSphere();
    }

    function checkBlueprintProgress() {
      const bp = BLUEPRINT_STAGES[Math.min(stage - 1, BLUEPRINT_STAGES.length - 1)];
      const cnt = voxels.size;
      const maxH = maxFortressHeight();
      scoreNum = cnt * 25 + maxH * 60;
      if (cnt >= bp.goalBlocks && maxH >= bp.goalHeight) {
        if (stage < maxStage) {
          const doneStage = stage;
          stars = Math.max(stars, doneStage);
          stage++;
          rebuildBlueprintGuides();
          ctx.audio?.play('victory');
          spawnBurst(new THREE.Vector3(0, maxH + 1, 0), 0xfacc15, 32, 8.5);
          ctx.onStageComplete?.({
            stage: doneStage,
            stars: 3,
            medal: 'Gold',
            title: `${bp.name} Completed!`,
            message: `Blueprint upgraded to Stage ${stage}: ${BLUEPRINT_STAGES[stage - 1].name}!`
          });
        } else if (!victory) {
          victory = true;
          stars = 3;
          ctx.audio?.play('victory');
          ctx.onStageComplete?.({
            stage: 3,
            stars: 3,
            medal: 'Gold',
            title: 'Grand Citadel Masterpiece!',
            message: 'Your Grand Citadel is ready! Click "☄ Catapult Siege!" to test its defenses or continue free-building!'
          });
        }
      }
    }

    function placeVoxel(x, y, z, matIdx, recordUndo = true) {
      if (x < 0 || x >= GRID || z < 0 || z >= GRID || y < 0 || y >= 9) return false;
      const added = [];
      const putOne = (px, py, pz) => {
        const k = keyOf(px, py, pz);
        if (voxels.has(k)) return;
        voxels.set(k, { x: px, y: py, z: pz, matIdx });
        added.push(k);
        const colHex = new THREE.Color((VOXEL_MATERIALS[matIdx] || VOXEL_MATERIALS[1]).color).getHex();
        spawnBurst(new THREE.Vector3(px - HALF + 0.5, py + 0.5, pz - HALF + 0.5), colHex, 10, 4.2);
      };
      putOne(x, y, z);
      if (mirrorX) {
        const mx = GRID - 1 - x;
        if (mx !== x) putOne(mx, y, z);
      }
      if (added.length > 0) {
        if (recordUndo) undoStack.push(added);
        syncInstancedMesh();
        ctx.audio?.play('woodClack', 0.9);
        ctx.audio?.play('marimbaNote', y + matIdx);
        checkBlueprintProgress();
        return true;
      }
      return false;
    }

    function undoLast() {
      const batch = undoStack.pop();
      if (!batch || batch.length === 0) return;
      for (const k of batch) voxels.delete(k);
      syncInstancedMesh();
      ctx.audio?.play('putt', 0.7);
    }

    // Seed charming starter castle courtyard so Frame 0 looks architectural & inviting!
    function seedStarterCastle() {
      voxels.clear();
      undoStack.length = 0;
      const starter = [
        // Four corner turrets (Cobble + Slate + Lantern Gold toppers)
        [2, 0, 2, 1], [2, 1, 2, 1], [2, 2, 2, 4],
        [9, 0, 2, 1], [9, 1, 2, 1], [9, 2, 2, 4],
        [2, 0, 9, 1], [2, 1, 9, 1], [2, 2, 9, 5],
        [9, 0, 9, 1], [9, 1, 9, 1], [9, 2, 9, 5],
        // Front timber & stone wall + bridge entrance
        [3, 0, 9, 2], [4, 0, 9, 2], [7, 0, 9, 2], [8, 0, 9, 2],
        [5, 0, 10, 7], [6, 0, 10, 7]
      ];
      for (const [x, y, z, m] of starter) {
        voxels.set(keyOf(x, y, z), { x, y, z, matIdx: m });
      }
      syncInstancedMesh();
      scoreNum = voxels.size * 25 + maxFortressHeight() * 60;
    }

    // Catapult Siege Physics Boulders
    const boulders = [];
    const boulderGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const boulderMat = Showcase3DCore.createRimMaterial(0x475569, { roughness: 0.9, flatShading: true });
    let catapultRecoil = 0;

    function launchCatapultSiege() {
      siegeMsg = '☄ Catapult Siege Underway!';
      catapultRecoil = 1.0;
      ctx.audio?.play('turboWhoosh');
      const origin = catapult.position.clone().add(new THREE.Vector3(0, 2.2, 0));
      for (let i = 0; i < 5; i++) {
        const mesh = new THREE.Mesh(boulderGeo, boulderMat);
        mesh.castShadow = true;
        mesh.position.copy(origin);
        scene.add(mesh);

        // Aim at random spots on the castle plateau
        const target = new THREE.Vector3((Math.random() - 0.5) * 8, 1.5, (Math.random() - 0.5) * 8);
        const flightTime = 1.15 + i * 0.14;
        const g = 18.0;
        const vx = (target.x - origin.x) / flightTime;
        const vz = (target.z - origin.z) / flightTime;
        const vy = (target.y - origin.y + 0.5 * g * flightTime * flightTime) / flightTime;
        boulders.push({ mesh, vx, vy, vz, delay: i * 0.22, active: true });
      }
    }

    function resetWorld() {
      stage = 1;
      stars = 0;
      victory = false;
      siegeMsg = '';
      for (const b of boulders) scene.remove(b.mesh);
      boulders.length = 0;
      seedStarterCastle();
      rebuildBlueprintGuides();
    }

    seedStarterCastle();
    rebuildBlueprintGuides();

    return {
      update(dt, input) {
        const cDt = Math.min(0.05, Math.max(0.001, dt));
        elapsed += cDt;
        moat.update(elapsed);
        for (const tr of trees) tr.update(elapsed);

        for (let i = 0; i < lanternPool.length; i++) {
          if (lanternPool[i].halo.visible) lanternPool[i].halo.pulse(elapsed + i, 3.4, 0.15);
        }

        // Orbit with Q / E or Gamepad right stick
        const gp = input?.gamepad || Showcase3DCore.pollGamepad();
        const keys = input?.keys;
        const rotL = Boolean(keys && (keys.has('KeyQ') || keys.has('q')));
        const rotR = Boolean(keys && (keys.has('KeyE') || keys.has('e')));
        if (rotL) orbitYaw -= 1.65 * cDt;
        if (rotR) orbitYaw += 1.65 * cDt;
        if (gp.connected && Math.abs(gp.rx) > 0.15) orbitYaw += gp.rx * 2.0 * cDt;

        // Cursor movement via WASD / Arrows
        keyMoveCooldown = Math.max(0, keyMoveCooldown - cDt);
        const dx = (input?.right ? 1 : 0) - (input?.left ? 1 : 0);
        const dz = (input?.down ? 1 : 0) - (input?.up ? 1 : 0);
        if ((dx !== 0 || dz !== 0) && keyMoveCooldown <= 0) {
          cursorX = Math.max(0, Math.min(GRID - 1, cursorX + dx));
          cursorZ = Math.max(0, Math.min(GRID - 1, cursorZ + dz));
          keyMoveCooldown = 0.14;
        }
        if (input?.action && keyMoveCooldown <= 0) {
          const y = columnHeight(cursorX, cursorZ);
          placeVoxel(cursorX, y, cursorZ, activeMatIdx, true);
          keyMoveCooldown = 0.18;
        }
        if (input?.undo && keyMoveCooldown <= 0) {
          undoLast();
          keyMoveCooldown = 0.22;
        }

        const curH = columnHeight(cursorX, cursorZ);
        cursorMesh.position.set(cursorX - HALF + 0.5, curH + 0.5, cursorZ - HALF + 0.5);

        // Animate Catapult arm & physics boulders
        if (catapultRecoil > 0) {
          catapultRecoil = Math.max(0, catapultRecoil - cDt * 1.4);
          catArm.rotation.x = Math.sin(catapultRecoil * Math.PI) * 1.15;
        } else {
          catArm.rotation.x = 0;
        }

        for (let i = boulders.length - 1; i >= 0; i--) {
          const b = boulders[i];
          if (b.delay > 0) {
            b.delay -= cDt;
            continue;
          }
          b.vy -= 18.0 * cDt;
          b.mesh.position.x += b.vx * cDt;
          b.mesh.position.y += b.vy * cDt;
          b.mesh.position.z += b.vz * cDt;
          b.mesh.rotation.x += cDt * 6;
          b.mesh.rotation.z += cDt * 4;

          // Check collision with fortress voxels or ground
          const gx = Math.floor(b.mesh.position.x + HALF);
          const gy = Math.floor(b.mesh.position.y);
          const gz = Math.floor(b.mesh.position.z + HALF);
          const hitVoxel = voxels.has(keyOf(gx, gy, gz));
          if (hitVoxel || b.mesh.position.y <= 0.35) {
            spawnBurst(b.mesh.position, hitVoxel ? 0xfbbf24 : 0x94a3b8, 22, 7.2);
            ctx.audio?.play(hitVoxel ? 'woodClack' : 'bump', 1.15);
            if (!comfortMode) shakeAmp = 0.38;
            if (hitVoxel) {
              scoreNum += 45;
              siegeMsg = 'Fortress Walls Held Strong! +45';
            }
            scene.remove(b.mesh);
            boulders.splice(i, 1);
          }
        }

        // Orbit Camera with optional siege impact micro-shake
        const shakeX = (!comfortMode && shakeAmp > 0.01) ? (Math.random() - 0.5) * shakeAmp : 0;
        const shakeY = (!comfortMode && shakeAmp > 0.01) ? (Math.random() - 0.5) * shakeAmp : 0;
        shakeAmp *= Math.pow(0.08, cDt);

        const camX = Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist + shakeX;
        const camY = Math.sin(orbitPitch) * orbitDist + 1.8 + shakeY;
        const camZ = Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist;
        camera.position.set(camX, camY, camZ);
        camera.lookAt(0, 1.4, 0);

        updateParticles(cDt);
        renderer.render(scene, camera);

        const bp = BLUEPRINT_STAGES[Math.min(stage - 1, BLUEPRINT_STAGES.length - 1)];
        const matLabel = (VOXEL_MATERIALS[activeMatIdx] || VOXEL_MATERIALS[1]).label;
        ctx.onHud?.({
          score: `${voxels.size} blocks · Height ${maxFortressHeight()}`,
          sub: siegeMsg || `${bp.name}: ${bp.guide}`,
          stage,
          maxStage,
          stars,
          medal: calcMedal(stars),
          victory,
          extraHud: `${matLabel}${mirrorX ? ' · Mirror-X' : ''}`
        });
      },

      onPointerMove(ndcX, ndcY, dragging) {
        if (dragging) {
          if (prevPointerX !== null && prevPointerY !== null) {
            orbitYaw -= (ndcX - prevPointerX) * 3.0;
            orbitPitch = THREE.MathUtils.clamp(orbitPitch + (ndcY - prevPointerY) * 1.9, 0.25, 1.25);
          }
          prevPointerX = ndcX;
          prevPointerY = ndcY;
        } else {
          prevPointerX = null;
          prevPointerY = null;
        }
      },

      onPointerDown(ndcX, ndcY) {
        prevPointerX = ndcX;
        prevPointerY = ndcY;
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

        // Priority 1: Stack onto clicked voxel face
        const vHits = raycaster.intersectObject(instMesh, false);
        if (vHits.length > 0 && typeof vHits[0].instanceId === 'number') {
          const hit = vHits[0];
          const key = instanceToKey[hit.instanceId];
          const v = key ? voxels.get(key) : null;
          if (v && hit.face) {
            const n = hit.face.normal;
            const nx = v.x + Math.round(n.x);
            const ny = v.y + Math.round(n.y);
            const nz = v.z + Math.round(n.z);
            cursorX = Math.max(0, Math.min(GRID - 1, nx));
            cursorZ = Math.max(0, Math.min(GRID - 1, nz));
            placeVoxel(nx, ny, nz, activeMatIdx, true);
            return;
          }
        }

        // Priority 2: Place directly onto lawn grid tile
        const fHits = raycaster.intersectObject(lawn, false);
        if (fHits.length > 0) {
          const p = fHits[0].point;
          const gx = Math.floor(p.x + HALF);
          const gz = Math.floor(p.z + HALF);
          if (gx >= 0 && gx < GRID && gz >= 0 && gz < GRID) {
            cursorX = gx;
            cursorZ = gz;
            placeVoxel(gx, columnHeight(gx, gz), gz, activeMatIdx, true);
          }
        }
      },

      onAction(actionId) {
        if (actionId === 'mirror-x') {
          mirrorX = !mirrorX;
          ctx.audio?.play('putt', 0.9);
        } else if (actionId === 'siege-test') {
          launchCatapultSiege();
        } else if (actionId === 'undo') {
          undoLast();
        }
      },

      setMaterial(idx) {
        if (typeof idx === 'number' && idx >= 0 && idx < VOXEL_MATERIALS.length) {
          activeMatIdx = idx;
          ctx.audio?.play('marimbaNote', idx);
        }
      },

      setComfort(val) {
        comfortMode = Boolean(val);
      },

      nextStage() {
        stage = (stage % maxStage) + 1;
        rebuildBlueprintGuides();
      },

      reset: resetWorld,

      getStats() {
        return {
          webgl2: studio.isWebGL2,
          meshCount: studio.countMeshes(),
          stage,
          maxStage,
          stars,
          scoreNum
        };
      },

      dispose() {
        studio.dispose();
      }
    };
  }
};

export const WORLDS_PACK_A = [
  WORLD_BRAMBLE_ISLES,
  WORLD_SKYBRIDGE_MECH,
  WORLD_CANYON_KART,
  WORLD_CASTLE_VOXEL
];
