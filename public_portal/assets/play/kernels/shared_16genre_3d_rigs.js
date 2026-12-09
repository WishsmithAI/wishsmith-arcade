// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Six Reusable 60 FPS Three.js WebGL2 + Rapier3D Camera-and-Control Rigs (Rig A..F)
// unifying Wishsmith Genres G02..G06 and G08..G18 with Console Juice Bus, 3D Spatial Audio,
// PS2 Nearest-Neighbor Pixel Textures, IndexedDB Memory Card, and R2 Smart GLB Slots.

import { THREE as T, Showcase3DCore } from '../showcase_3d_engine.js';
import { createPixelAtlasTexture, createFootDropShadow } from '../ps2_retro_pipeline.js';
import * as ConsoleMemoryCard from '../console_memory_card.js';
import { createConsoleJuiceBus, createActionFrameWindow } from './console_juice_bus.js';
import { createSpatialAudioBus } from './spatial_audio_bus.js';
import { initRapier3D, getRapierStatus, resolveSweptCapsuleAabbs } from './rapier3d_runtime.js';
import { createSmartGlbTracker, HERO60_URLS } from './ps2_asset_loader.js';
import {
  clamp, lerp, evalCatmullRom3D, PS2_CHAPTER_ATMOSPHERE_PRESETS,
  interpolateAtmospherePreset, evaluateHubNpcDialogue as evalAbiNpc
} from './campaign_cartridge_abi_v1.js';

const GENRE_HERO60_MAP = Object.freeze({
  G02: HERO60_URLS.hollow_oak,
  G03: HERO60_URLS.stagehand_bot,
  G04: HERO60_URLS.clockwork_griffin,
  G05: HERO60_URLS.lantern_fox,
  G06: HERO60_URLS.wise_owl,
  G08: HERO60_URLS.magma_golem,
  G09: HERO60_URLS.sunbeam_phoenix,
  G10: HERO60_URLS.stagehand_bot,
  G11: HERO60_URLS.crystal_arch,
  G12: HERO60_URLS.cloud_wyvern,
  G13: HERO60_URLS.triceratops,
  G14: HERO60_URLS.observatory_dome,
  G15: HERO60_URLS.frost_mammoth,
  G16: HERO60_URLS.lantern_fox,
  G17: HERO60_URLS.crystal_arch,
  G18: HERO60_URLS.wise_owl
});
const VF = new T.Vector3(), VA = new T.Vector3(), VB = new T.Vector3();

function rng32(seed) {
  let s = (Number(seed) >>> 0) || 0x2026cafe;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}
function axes(inp) {
  const mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0) + (Math.abs(inp.ax || 0) > 0.14 ? inp.ax : 0);
  const mz = (inp.down ? 1 : 0) - (inp.up ? 1 : 0) - (Math.abs(inp.ay || 0) > 0.14 ? inp.ay : 0);
  return { mx: clamp(mx, -1, 1), mz: clamp(mz, -1, 1) };
}
function hideInst(inst, d, i) { d.position.set(0, -99, 0); d.scale.setScalar(0.001); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }

function makePixelTex(kind, c1Hex = 0x5aa864, c2Hex = 0x2e4b3c, rx = 1, ry = 1) {
  if (['voxel', 'runway', 'stone', 'crate', 'metal', 'grass'].includes(kind)) {
    const tex = createPixelAtlasTexture(kind);
    tex.repeat.set(rx, ry); tex.needsUpdate = true;
    return tex;
  }
  const sz = 64, data = new Uint8Array(sz * sz * 4), c1 = new T.Color(c1Hex), c2 = new T.Color(c2Hex);
  const rng = rng32((c1Hex ^ (c2Hex << 3) ^ kind.length * 997) >>> 0);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      let m = 0, sh = (rng() - 0.5) * 0.08;
      if (kind === 'check' || kind === 'tile') {
        m = (((x >> 4) ^ (y >> 4)) & 1) ? 0.85 : 0.12;
        if (x % 16 === 0 || y % 16 === 0) sh -= 0.16;
      } else if (kind === 'track') {
        const k = x < 6 || x >= sz - 6, d = Math.abs(x - sz * 0.5) < 2 && (y % 16) < 9;
        m = k ? (((y >> 3) & 1) ? 0.95 : 0.05) : d ? 0.92 : 0.2;
        if (k || d) sh += 0.15;
      } else if (kind === 'grid' || kind === 'circuit') {
        m = (x < 2 || y < 2 || x >= sz - 2 || y >= sz - 2) ? 0.9 : ((x === 32 || y === 32) && kind === 'circuit') ? 0.65 : 0.1;
      } else if (kind === 'wood') {
        m = clamp(0.3 + Math.sin(x * 0.35 + (y >> 4) * 1.7) * 0.14 + (y % 16 === 0 ? 0.5 : 0), 0, 1);
      } else {
        m = ((((x + (((y >> 3) & 1) * 8)) & 15) === 0) || (y & 7) === 0) ? 0.85 : 0.15;
      }
      const idx = (y * sz + x) * 4;
      data[idx] = (clamp(lerp(c1.r, c2.r, m) + sh, 0, 1) * 255) | 0;
      data[idx + 1] = (clamp(lerp(c1.g, c2.g, m) + sh, 0, 1) * 255) | 0;
      data[idx + 2] = (clamp(lerp(c1.b, c2.b, m) + sh, 0, 1) * 255) | 0;
      data[idx + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, sz, sz, T.RGBAFormat);
  tex.magFilter = T.NearestFilter; tex.minFilter = T.NearestFilter; tex.generateMipmaps = false;
  tex.wrapS = T.RepeatWrapping; tex.wrapT = T.RepeatWrapping; tex.repeat.set(rx, ry);
  if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function disposeTree(root, { maps = false, mats = true } = {}) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((o) => {
    if (o.geometry?.dispose) o.geometry.dispose();
    if (mats && o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (maps && m.map?.dispose) m.map.dispose();
        if (m.dispose) m.dispose();
      }
    }
  });
}

function createRuntime(ctx, cfg) {
  const sc = ctx || {}, pal = cfg.palette || {};
  let calm = Boolean(typeof sc.getComfort === 'function' ? sc.getComfort() : sc.comfortMode);
  let coop = Boolean(typeof sc.getCoop === 'function' ? sc.getCoop() : sc.isCoop);
  let lang = 'en', dead = false, stage = 1, stars = 0, score = 0, calls = 0, tris = 0;
  const maxStage = cfg.maxStage || 3;
  let slot = null, npcLine = '', rapierReady = getRapierStatus().wasmReady;
  const texs = new Set(), geos = new Set(), mats = new Set(), cleanups = [];

  initRapier3D().then((r) => { if (!dead && r) rapierReady = Boolean(r.wasmReady); }).catch(() => {});
  const loadSlot = sc.memoryCard?.loadSlot || ConsoleMemoryCard.loadSlot;
  if (typeof loadSlot === 'function') Promise.resolve(loadSlot('slot_1')).then((s) => { if (!dead && s) slot = s; }).catch(() => {});

  const studio = sc.canvas
    ? Showcase3DCore.createStudioScene(sc.canvas, {
        fov: cfg.baseFov || 50, near: 0.25, far: 420,
        fogColor: pal.fog ?? 0x8ccff2, fogDensity: cfg.fogDensity ?? 0.005,
        skyTop: pal.skyTop ?? 0x1d4ed8, skyMid: pal.skyMid ?? 0x93c5fd, skyBot: pal.skyBot ?? 0x1e3a5f, exposure: 1.12
      })
    : { isWebGL2: false, dispose: () => {}, resize: () => {}, countMeshes: () => 0 };

  if (studio.isWebGL2 && studio.renderer) {
    studio.renderer.shadowMap.enabled = false;
    studio.renderer.setPixelRatio(1);
    if (studio.sun) studio.sun.castShadow = false;
  }

  const juice = createConsoleJuiceBus({ baseFov: cfg.baseFov || 50, maxBoostFovKick: cfg.maxBoostFovKick || 8, maxShakeRad: cfg.maxShakeRad || 0.045, calmMode: calm });
  const spatial = createSpatialAudioBus({ calmMode: calm });
  const debris = studio.isWebGL2 ? juice.createPooledDebrisBurst(T, studio.scene, 64) : { spawn: () => {}, update: () => {}, dispose: () => {} };

  const tex = (k, c1, c2, rx = 1, ry = 1) => { const x = makePixelTex(k, c1, c2, rx, ry); texs.add(x); return x; };
  const mat = (mp, o = {}) => {
    const m = new T.MeshStandardMaterial({
      map: mp || null, color: o.color ?? 0xffffff, roughness: o.roughness ?? 0.68, metalness: o.metalness ?? 0.08,
      emissive: new T.Color(o.emissive ?? 0), emissiveIntensity: o.emissiveIntensity ?? 0,
      transparent: Boolean(o.transparent), opacity: o.opacity ?? 1, side: o.side ?? T.FrontSide
    });
    mats.add(m); return m;
  };
  const geo = (g) => { geos.add(g); return g; };
  const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo(g), m); o.position.set(x, y, z); p.add(o); return o; };
  const inst = (p, g, m, n) => { const im = new T.InstancedMesh(geo(g), m, n); im.frustumCulled = false; p.add(im); return im; };
  const onClean = (fn) => { if (typeof fn === 'function') cleanups.push(fn); };

  const glbTracker = createSmartGlbTracker();
  onClean(() => glbTracker.dispose());

  function glbSlot(parent, rel, { scale = 1, yOffset = 0, fallback = null } = {}) {
    const grp = new T.Group(); grp.name = `smart_glb_slot_${cfg.genreId}`;
    if (fallback) grp.add(fallback); parent.add(grp);
    const resolvedUrl = GENRE_HERO60_MAP[cfg.genreId] || HERO60_URLS.crystal_arch;
    if (!resolvedUrl || typeof window === 'undefined') return grp;
    glbTracker.attach(grp, resolvedUrl, {
      targetHeight: Math.max(1.2, scale),
      yOffset,
      castShadow: false,
      receiveShadow: false,
      fallbackNodes: fallback ? [fallback] : []
    });
    return grp;
  }

  function setAtmo(bankName, chIdx) {
    if (!studio.isWebGL2) return;
    const bank = PS2_CHAPTER_ATMOSPHERE_PRESETS[bankName] || PS2_CHAPTER_ATMOSPHERE_PRESETS.platformer;
    const i = Math.abs(Math.floor(chIdx)) % bank.length;
    const pr = interpolateAtmospherePreset(bank[i], bank[(i + 1) % bank.length], 0.12);
    studio.setFog(pr.fogColor, cfg.fogDensity || 0.0048);
    if (studio.sun) { studio.sun.color.setHex(pr.sunDirTint.tint); studio.sun.position.set(...pr.sunDirTint.dir); }
    const u = studio.skyDome?.material?.uniforms;
    if (u) { u.uTop?.value.setHex(pr.skyGradient[0]); u.uMid?.value.setHex(pr.skyGradient[1]); u.uBot?.value.setHex(pr.skyGradient[2]); }
  }

  function talkNpc(npcId = 'lantern_keeper') {
    const mRes = ConsoleMemoryCard.evaluateHubNpcDialogue(slot, npcId, lang);
    const aRes = evalAbiNpc(cfg.hubBankId || 'warp_room_guide', {
      bossesDefeated: slot?.bossesDefeated?.length || 0, relicsEarned: stars, sortiesCleared: stage - 1,
      craftingTier: Math.min(4, stage), closeCalls: slot?.closeCalls || 0
    }, lang);
    return (npcLine = mRes?.line || aRes?.text || 'Welcome to Wishsmith 3D!');
  }

  function sfx(name, arg, pos = null, mType = 'crystal') {
    const on = typeof sc.audio?.isEnabled === 'function' ? sc.audio.isEnabled() : false;
    spatial.setEnabled(on); sc.audio?.play(name, arg);
    if (on && pos) spatial.playSpatialModalHit({ x: pos.x || 0, y: pos.y || 0, z: pos.z || 0, material: mType, impulse: 0.72 });
  }

  function hud(sText, sub, tPos = null) {
    let targetScreenPos = { x: 0.5, y: 0.5 };
    if (tPos && studio.isWebGL2) {
      VA.copy(tPos).project(studio.camera);
      if (VA.z <= 1) targetScreenPos = { x: clamp((VA.x + 1) * 0.5, 0.06, 0.94), y: clamp((1 - VA.y) * 0.5, 0.06, 0.94) };
    }
    sc.setHud?.({ score: sText, sub, stage, maxStage, stars, scoreNum: score, targetScreenPos });
  }

  function win(title, summary) {
    stars = 3; sfx('victory', 1);
    const save = sc.memoryCard?.saveCampaignState;
    if (typeof save === 'function') Promise.resolve(save(cfg.slug, { genreId: cfg.genreId, stage, stars, scoreNum: score, cleared: true, updatedAt: Date.now() })).catch(() => {});
    sc.onStageComplete?.({ stage, maxStage, stars, scoreNum: score, title, summary });
  }

  function render() {
    if (!studio.isWebGL2 || dead) return;
    studio.renderer.render(studio.scene, studio.camera);
    const r = studio.renderer.info?.render;
    if (r) { calls = r.calls || 0; tris = r.triangles || 0; }
  }

  function info(extra = {}) {
    const mem = studio.isWebGL2 && studio.renderer?.info?.memory ? studio.renderer.info.memory : { geometries: 0, textures: 0 };
    return {
      slug: cfg.slug, genreId: cfg.genreId, rigId: cfg.rigId, webgl2: Boolean(studio.isWebGL2),
      meshCount: studio.isWebGL2 ? studio.countMeshes() : 0, stage, maxStage, stars, scoreNum: score,
      comfortMode: calm, coopMode: coop, lang, rapierReady, npcLine, calls, triangles: tris,
      geometries: mem.geometries || 0, textures: mem.textures || 0,
      memory: { geometries: mem.geometries || 0, textures: mem.textures || 0 }, render: { calls, triangles: tris },
      targetScreenPos: { x: 0.5, y: 0.5 }, ...extra
    };
  }

  function setCalm(v) { calm = Boolean(v); juice.setCalmMode(calm); spatial.setCalmMode(calm); }
  function setCoop(v) { coop = Boolean(v); }
  function flipLang() { lang = lang === 'en' ? 'es' : 'en'; talkNpc(); sfx('marimbaNote', lang === 'es' ? 6 : 3); }
  function dispose() {
    if (dead) return; dead = true;
    for (const fn of cleanups) { try { fn(); } catch (_e) {} }
    debris.dispose(); juice.dispose(); spatial.dispose();
    if (studio.isWebGL2) studio.dispose();
    for (const s of [texs, mats, geos]) { for (const x of s) { try { x.dispose(); } catch (_e) {} } s.clear(); }
  }
  function stub() {
    const n = () => {}, gi = () => info({ webgl2: false });
    return { step: n, update: n, render: n, resize: n, triggerAction: n, onAction: n, onKeyDown: n, onPointerDown: n, onPointerMove: n, setComfort: setCalm, setCoop, reset: n, nextStage: n, getInfo: gi, getStats: gi, dispose };
  }

  return {
    studio, juice, spatial, debris, tex, mat, geo, mesh, inst, onClean, glbSlot, setAtmo, talkNpc, sfx, hud, win, render, info, setCalm, setCoop, flipLang, dispose, stub,
    get gl() { return Boolean(studio.isWebGL2); }, get calm() { return calm; }, get coop() { return coop; },
    get stage() { return stage; }, set stage(v) { stage = clamp(v, 1, maxStage); }, get maxStage() { return maxStage; },
    get score() { return score; }, set score(v) { score = v; }
  };
}

function wrapRig(rt, h) {
  const step = (dt, inp) => {
    const raw = clamp(Number(dt) || 0.016, 0.001, 0.05), fr = rt.juice.consumeFrameDt(raw);
    h.step(fr.simDt, inp || {}, raw, fr.frozen);
    rt.debris.update(fr.simDt);
    if (rt.gl) {
      rt.studio.updateParticles?.(fr.simDt);
      rt.studio.camera.getWorldDirection(VF);
      rt.spatial.updateListener([rt.studio.camera.position.x, rt.studio.camera.position.y, rt.studio.camera.position.z], [VF.x, VF.y, VF.z]);
    }
  };
  const act = (id) => {
    if (id === 'lang-toggle') rt.flipLang();
    else if (id === 'calm-toggle') { rt.setCalm(!rt.calm); rt.sfx('marimbaNote', rt.calm ? 2 : 5); }
    else if (id === 'next-stage') h.next?.();
    else h.act?.(id);
  };
  const gi = () => rt.info(h.info ? h.info() : {});
  return {
    step, update: step, render: () => rt.render(), resize: (w, ht) => rt.studio.resize(w, ht),
    triggerAction: act, onAction: act, onKeyDown: (c) => h.key?.(c), onPointerDown: (x, y) => h.ptr?.(x, y), onPointerMove: () => {},
    setComfort: (v) => rt.setCalm(v), setCoop: (v) => rt.setCoop(v), reset: () => h.reset?.(), nextStage: () => h.next?.(),
    getInfo: gi, getStats: gi, dispose: () => rt.dispose()
  };
}

// ============================================================================
// RIG A — Spline Arcade Kart / Outrun / Vehicle Racer
// ============================================================================
export function createSplineRacerRig(ctx, cfg) {
  const rt = createRuntime(ctx, { ...cfg, baseFov: 54, maxBoostFovKick: 8, fogDensity: 0.0038 });
  if (!rt.gl) return rt.stub();
  const { scene, camera } = rt.studio, pal = cfg.palette || {};
  const water = Showcase3DCore.createWaterMesh(240, 240, pal.water || 0x1685b8); water.position.y = -2.4; scene.add(water);
  const gnd = rt.mesh(scene, new T.CircleGeometry(105, 36), rt.mat(rt.tex('grass', pal.ground || 0x4ea847, pal.groundAlt || 0x2f6c35, 16, 16), { roughness: 0.9 }), 0, -1.2, 0);
  gnd.rotation.x = -Math.PI / 2;

  const trackGrp = new T.Group(); scene.add(trackGrp);
  const roadMat = rt.mat(rt.tex('track', pal.road || 0x3b4252, pal.kerb || 0xef4444, 1, 28), { roughness: 0.72, side: T.DoubleSide });
  const pilMat = rt.mat(rt.tex('stone', pal.pillar || 0x94a3b8, 0x475569, 2, 4), { roughness: 0.8 });
  const archMat = rt.mat(rt.tex('check', 0xf8fafc, 0x0f172a, 4, 1), { emissive: pal.accent || 0xf59e0b, emissiveIntensity: 0.25 });

  let pts = [], cps = [], road = null; const arches = [];
  const sample = (u) => {
    const t = ((u % 1) + 1) % 1, p = evalCatmullRom3D(pts, t), q = evalCatmullRom3D(pts, (t + 0.008) % 1);
    const pos = new T.Vector3(...p), tan = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    return { pos, tan, right: new T.Vector3().crossVectors(tan, T.Object3D.DEFAULT_UP).normalize() };
  };

  function buildTrack(st) {
    if (road) { trackGrp.remove(road); road.geometry.dispose(); }
    for (const m of arches) { trackGrp.remove(m); disposeTree(m, { mats: false }); }
    arches.length = 0;
    const rb = 36 + (st - 1) * 4, lb = st + 1; pts = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = rb + Math.sin(a * lb) * 11 + Math.cos(a * 2) * 5;
      pts.push([Math.cos(a) * r, 1.4 + Math.sin(a * lb + st) * 1.9, Math.sin(a) * r]);
    }
    pts.push([...pts[0]]);
    const segs = 144, hw = 5.4, v = [], uv = [], ix = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, f = sample(u), bk = Math.sin(u * Math.PI * 2 * lb) * 0.24;
      v.push(f.pos.x - f.right.x * hw, f.pos.y - bk, f.pos.z - f.right.z * hw, f.pos.x + f.right.x * hw, f.pos.y + bk, f.pos.z + f.right.z * hw);
      uv.push(0, u, 1, u);
      if (i < segs) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    road = new T.Mesh(g, roadMat); trackGrp.add(road);

    cps = [];
    for (let c = 0; c < 6; c++) {
      const f = sample(c / 6); cps.push({ pos: f.pos.clone() });
      const ar = new T.Group(), pg = new T.BoxGeometry(0.65, 5.2, 0.65);
      const l = new T.Mesh(pg, pilMat), r = new T.Mesh(pg, pilMat), bar = new T.Mesh(new T.BoxGeometry(hw * 2 + 1.1, 1, 0.7), archMat);
      l.position.set(-hw, 2.5, 0); r.position.set(hw, 2.5, 0); bar.position.set(0, 5.1, 0);
      ar.add(l, r, bar); ar.position.copy(f.pos); ar.lookAt(f.pos.clone().add(f.tan));
      trackGrp.add(ar); arches.push(ar);
    }
    rt.setAtmo('flight', st - 1);
  }

  const kart = new T.Group(); scene.add(kart);
  const kv = Showcase3DCore.buildArcadeKart3D(pal.hero || 0xef4444, pal.accent || 0xfbbf24); kv.scale.setScalar(0.88);
  rt.glbSlot(kart, cfg.glbSlot, { scale: 2.6, yOffset: 0.35, fallback: kv });
  const sh = createFootDropShadow(1.05); sh.position.y = 0.08; kart.add(sh);
  const ribbon = rt.juice.createRibbonTrail(T, scene, pal.accent || 0x38bdf8, 18); rt.onClean(() => ribbon.dispose());
  const rivals = [0x3b82f6, 0x10b981, 0xa855f7].map((h, i) => {
    const m = Showcase3DCore.buildArcadeKart3D(h, 0xf8fafc); m.scale.setScalar(0.82); scene.add(m);
    return { m, u: 0.04 + i * 0.045, lat: (i - 1) * 2.1, spd: 0.036 + i * 0.003 };
  });

  let u = 0, lat = 0, spd = 0.024, drift = 0, boost = 0, lap = 1, cpIdx = 1, lapT = 0, bumpCam = false, t = 0;
  const reset = () => { u = 0; lat = 0; spd = 0.022; drift = 0; boost = 0; lap = 1; cpIdx = 1; lapT = 0; buildTrack(rt.stage); };
  reset();

  return wrapRig(rt, {
    step(dt, inp) {
      t += dt; water.update(t); if (!rt.calm) lapT += dt;
      const { mx, mz } = axes(inp), acc = mz < -0.1 ? 1 : mz > 0.2 ? -0.6 : 0.45;
      if ((inp.secondary || Math.abs(mx) > 0.65) && spd > 0.03) drift = clamp(drift + dt * 0.85, 0, 1.5);
      else if (drift > 0.45) { boost = Math.max(boost, 0.95); drift = 0; rt.sfx('turboWhoosh', 1, kart.position, 'metal'); rt.juice.addTrauma(0.28); rt.juice.triggerGamepadRumble({ durationMs: 110, weakMagnitude: 0.4, strongMagnitude: 0.6 }); }
      else drift = Math.max(0, drift - dt * 0.6);
      if (inp.action && boost <= 0.1) { boost = 0.85; rt.sfx('turboWhoosh', 1, kart.position, 'metal'); rt.juice.triggerGamepadRumble({ durationMs: 90, weakMagnitude: 0.35, strongMagnitude: 0.5 }); }

      boost = Math.max(0, boost - dt);
      spd = clamp(spd + acc * dt * 0.048, 0.012, (rt.calm ? 0.044 : 0.056) * (boost > 0 ? 1.42 : 1));
      u = (u + spd * dt) % 1; lat = clamp(lat + mx * dt * 7.8, -4.4, 4.4);

      const f = sample(u);
      kart.position.copy(f.pos).addScaledVector(f.right, lat); kart.position.y += 0.22 + Math.sin(t * 18) * 0.025;
      kart.lookAt(f.pos.clone().addScaledVector(f.tan, 4.5).addScaledVector(f.right, lat * 0.9)); kart.rotateZ(-mx * 0.22);
      ribbon.push(kart.position.clone().addScaledVector(f.right, -0.55), kart.position.clone().addScaledVector(f.right, 0.55));

      for (const rv of rivals) {
        rv.u = (rv.u + rv.spd * dt) % 1; const rf = sample(rv.u);
        rv.m.position.copy(rf.pos).addScaledVector(rf.right, rv.lat).setY(rf.pos.y + 0.22); rv.m.lookAt(rf.pos.clone().addScaledVector(rf.tan, 4));
      }
      const cp = cps[cpIdx];
      if (cp && kart.position.distanceTo(cp.pos) < 8.5) {
        rt.score += 150; rt.sfx('coin', 1, cp.pos, 'crystal'); rt.debris.spawn(cp.pos, pal.accent || 0xfbbf24, 14, 6);
        cpIdx = (cpIdx + 1) % cps.length;
        if (cpIdx === 1 && ++lap > 3) { lap = 1; rt.win(`${cfg.shortTitle}: Track ${rt.stage} Clear!`, `Score ${rt.score} · ${rt.calm ? 'Calm Cruise' : lapT.toFixed(1) + 's'}`); }
      }
      const rc = rt.juice.sampleCameraRig(dt, boost > 0 ? 1 : 0);
      camera.fov = rc.fovDeg; camera.updateProjectionMatrix();
      VA.copy(kart.position).addScaledVector(f.tan, bumpCam ? -1.2 : -8.2).addScaledVector(T.Object3D.DEFAULT_UP, bumpCam ? 1.8 : 4.2);
      camera.position.lerp(VA, Math.min(1, dt * 8.5)); camera.lookAt(VB.copy(kart.position).addScaledVector(f.tan, 8)); camera.rotation.z += rc.shakeRoll;
      rt.spatial.updateAirspeedWind(spd * 1300, 0, true);
      rt.hud(`Lap ${lap}/3 · ${Math.round(spd * 2600)} km/h · ${rt.score} pts`, `${rt.calm ? 'Calm Cruise' : lapT.toFixed(1) + 's'} · Track ${rt.stage}/${rt.maxStage}`, cp?.pos);
    },
    act(id) {
      if (id === 'boost') { boost = 1.1; rt.sfx('turboWhoosh', 1, kart.position, 'metal'); rt.juice.addTrauma(0.25); rt.juice.triggerGamepadRumble({ durationMs: 100, weakMagnitude: 0.4, strongMagnitude: 0.65 }); }
      else if (id === 'cam-toggle') { bumpCam = !bumpCam; rt.sfx('marimbaNote', bumpCam ? 6 : 3); }
    },
    key(c) { if (c === 'KeyC') bumpCam = !bumpCam; }, reset, next() { rt.stage = (rt.stage % rt.maxStage) + 1; reset(); },
    info: () => ({ lap, totalLaps: 3, speedKmh: Math.round(spd * 2600) })
  });
}

// ============================================================================
// RIG B — Isometric Tactical Diorama / Tower Defense / Factory / Colony
// ============================================================================
export function createIsometricTacticalRig(ctx, cfg) {
  const rt = createRuntime(ctx, { ...cfg, baseFov: 35, maxBoostFovKick: 4, fogDensity: 0.0028 });
  if (!rt.gl) return rt.stub();
  const { scene, camera, raycaster } = rt.studio, pal = cfg.palette || {}, sub = cfg.subMode || 'tower_defense';
  const G = 9, TL = 2.4, HF = ((G - 1) * TL) * 0.5, g2w = (x, z, y = 0) => new T.Vector3(x * TL - HF, y, z * TL - HF);

  const pathMat = rt.mat(rt.tex(sub === 'colony' ? 'circuit' : 'stone', pal.path || 0x94a3b8, pal.pathAlt || 0x475569, 2, 2), { roughness: 0.78 });
  const padMat = rt.mat(rt.tex('grid', pal.pad || 0x38bdf8, 0x0f172a, 1, 1), { roughness: 0.6 });
  const towTex = rt.tex('metal', pal.hero || 0x6366f1, pal.accent || 0x22d3ee, 1, 2);
  rt.mesh(scene, new T.BoxGeometry(G * TL + 2.4, 1.4, G * TL + 2.4), rt.mat(rt.tex(sub === 'factory' ? 'metal' : 'grass', pal.ground || 0x4ea847, pal.groundAlt || 0x2d5a34, 6, 6), { roughness: 0.85 }), 0, -0.7, 0);

  const laneGrp = new T.Group(), bldGrp = new T.Group(), hqGrp = new T.Group(); scene.add(laneGrp, bldGrp, hqGrp);
  const hqF = new T.Mesh(rt.geo(new T.CylinderGeometry(1.1, 1.35, 2.4, 8)), rt.mat(towTex, { emissive: pal.accent || 0x22d3ee, emissiveIntensity: 0.35 })); hqF.position.y = 1.2;
  rt.glbSlot(hqGrp, cfg.glbSlot, { scale: 2.8, yOffset: 0.1, fallback: hqF });
  const cur = rt.mesh(scene, new T.RingGeometry(0.85, 1.12, 4), rt.mat(null, { color: pal.accent || 0xfbbf24, emissive: pal.accent || 0xfbbf24, emissiveIntensity: 0.6, side: T.DoubleSide }), 0, 0.22, 0);
  cur.rotation.set(-Math.PI / 2, 0, Math.PI / 4);

  const U_N = 64, P_N = 48, dm = new T.Object3D();
  const uInst = rt.inst(scene, new T.BoxGeometry(0.95, 0.95, 0.95), rt.mat(rt.tex('crate', pal.unit || 0xf59e0b, 0x78350f, 1, 1), { roughness: 0.5 }), U_N);
  const pInst = rt.inst(scene, new T.OctahedronGeometry(0.32, 0), rt.mat(null, { color: pal.accent || 0x38bdf8, emissive: pal.accent || 0x38bdf8, emissiveIntensity: 0.7 }), P_N);
  const units = Array.from({ length: U_N }, () => ({ on: false, seg: 0, t: 0, hp: 10, mhp: 10, spd: 1.4, x: 0, z: 0 }));
  const projs = Array.from({ length: P_N }, () => ({ on: false, x: 0, y: 1, z: 0, ui: -1, l: 0 }));
  const pads = [], built = new Map(), cols = [pal.hero || 0x38bdf8, pal.accent || 0xf59e0b, pal.secondary || 0xa855f7];
  let path = [], res = 120, goal = 18, done = 0, sel = 0, cIdx = 0, spT = 0.6, camA = Math.PI * 0.25, navCd = 0, t = 0;

  function rebuild(st) {
    while (laneGrp.children.length) disposeTree(laneGrp.children.pop(), { mats: false });
    while (bldGrp.children.length) disposeTree(bldGrp.children.pop());
    pads.length = 0; built.clear(); units.forEach((u) => { u.on = false; }); projs.forEach((p) => { p.on = false; });
    const cells = [], mid = st === 1 ? 4 : st === 2 ? 2 : 6;
    for (let x = 0; x <= 3; x++) cells.push([x, 1]);
    for (let z = 2; z <= mid; z++) cells.push([3, z]);
    for (let x = 4; x <= 6; x++) cells.push([x, mid]);
    for (let z = mid + 1; z <= G - 2; z++) cells.push([6, z]);
    for (let x = 7; x < G; x++) cells.push([x, G - 2]);
    const pSet = new Set(cells.map(([x, z]) => `${x},${z}`));
    path = cells.map(([x, z]) => g2w(x, z, 0.55));
    const tg = new T.BoxGeometry(TL * 0.94, 0.22, TL * 0.94), pg = new T.BoxGeometry(TL * 0.78, 0.24, TL * 0.78);
    for (const [x, z] of cells) { const m = new T.Mesh(tg, pathMat); m.position.copy(g2w(x, z, 0.08)); laneGrp.add(m); }
    hqGrp.position.set(path[path.length - 1].x, 0, path[path.length - 1].z);
    for (let x = 1; x < G - 1; x++) for (let z = 1; z < G - 1; z++) {
      if (pSet.has(`${x},${z}`) || pads.length >= 16) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => pSet.has(`${x + dx},${z + dz}`))) continue;
      const p = new T.Mesh(pg, padMat); p.position.copy(g2w(x, z, 0.12)); p.userData = { key: `${x},${z}` }; laneGrp.add(p); pads.push(p);
    }
    res = 120; done = 0; goal = 14 + st * 6; cIdx = 0; rt.setAtmo('voxel', st - 1);
  }

  function place(pad) {
    if (!pad) return;
    const { key } = pad.userData;
    if (res < 25 && !rt.calm) { rt.sfx('bump', 0.7); return; }
    if (built.has(key)) { const e = built.get(key); e.ty = (e.ty + 1) % 3; e.m.scale.y = 1 + e.ty * 0.35; rt.score += 30; rt.sfx('marimbaNote', e.ty + 4, pad.position, 'metal'); return; }
    res = Math.max(0, res - (rt.calm ? 10 : 25));
    const m = new T.Mesh(new T.CylinderGeometry(0.58, 0.78, 1.5 + sel * 0.35, 6), rt.mat(towTex, { color: cols[sel], emissive: cols[sel], emissiveIntensity: 0.22 }));
    m.position.set(pad.position.x, 0.9, pad.position.z); bldGrp.add(m);
    built.set(key, { ty: sel, m, cd: 0, pos: m.position.clone() });
    rt.score += 65; rt.debris.spawn(m.position, cols[sel], 12, 4.5); rt.sfx('place', 1, m.position, 'stone');
  }

  const spawnU = () => {
    const u = units.find((s) => !s.on); if (!u) return;
    u.on = true; u.seg = 0; u.t = 0; u.mhp = 8 + rt.stage * 4; u.hp = u.mhp;
    u.spd = (rt.calm ? 0.78 : 1.15) + rt.stage * 0.14; u.x = path[0].x; u.z = path[0].z;
  };
  rebuild(rt.stage);

  return wrapRig(rt, {
    step(dt, inp) {
      t += dt; navCd = Math.max(0, navCd - dt);
      if (inp.orbitLeft) camA -= dt * 1.1; if (inp.orbitRight) camA += dt * 1.1;
      if (navCd <= 0 && pads.length) {
        const d = (inp.right || inp.down ? 1 : 0) - (inp.left || inp.up ? 1 : 0);
        if (d) { cIdx = (cIdx + d + pads.length) % pads.length; navCd = 0.16; rt.sfx('putt', 0.5); }
      }
      const cp = pads[cIdx]; if (cp) cur.position.set(cp.position.x, 0.28 + Math.sin(t * 5) * 0.04, cp.position.z);
      if ((spT -= dt) <= 0) { spawnU(); spT = rt.calm ? 1.55 : Math.max(0.65, 1.35 - rt.stage * 0.16); }

      for (let i = 0; i < U_N; i++) {
        const u = units[i]; if (!u.on) { hideInst(uInst, dm, i); continue; }
        if (!path[u.seg + 1]) {
          u.on = false;
          if (sub !== 'tower_defense') { done++; res += 18; rt.score += 80; rt.sfx('coin', 1, hqGrp.position, 'crystal'); }
          else if (!rt.calm) { rt.juice.addTrauma(0.25); rt.sfx('bump', 0.8, hqGrp.position, 'stone'); }
          continue;
        }
        if ((u.t += u.spd * dt) >= 1) { u.t -= 1; u.seg++; }
        const a = path[Math.min(u.seg, path.length - 1)], b = path[Math.min(u.seg + 1, path.length - 1)];
        u.x = lerp(a.x, b.x, u.t); u.z = lerp(a.z, b.z, u.t);
        dm.position.set(u.x, 0.65 + Math.abs(Math.sin(t * 6 + i)) * 0.12, u.z);
        dm.rotation.set(0, t * 1.4 + i, 0); dm.scale.setScalar(0.85 + (u.hp / u.mhp) * 0.25); dm.updateMatrix(); uInst.setMatrixAt(i, dm.matrix);
      }
      uInst.instanceMatrix.needsUpdate = true;

      for (const st of built.values()) {
        st.cd -= dt; st.m.rotation.y += dt * (0.8 + st.ty * 0.4); if (st.cd > 0) continue;
        let bi = -1, bd = 7.6;
        for (let i = 0; i < U_N; i++) { if (!units[i].on) continue; const d = Math.hypot(units[i].x - st.pos.x, units[i].z - st.pos.z); if (d < bd) { bd = d; bi = i; } }
        const ps = bi >= 0 ? projs.find((p) => !p.on) : null;
        if (ps) { ps.on = true; ps.x = st.pos.x; ps.y = 1.65; ps.z = st.pos.z; ps.ui = bi; ps.l = 0.45; st.cd = Math.max(0.35, 0.9 - st.ty * 0.18); }
      }
      for (let i = 0; i < P_N; i++) {
        const p = projs[i], tg = p.on ? units[p.ui] : null;
        if (!p.on || !tg || !tg.on || (p.l -= dt) <= 0) { p.on = false; hideInst(pInst, dm, i); continue; }
        p.x = lerp(p.x, tg.x, Math.min(1, dt * 14)); p.z = lerp(p.z, tg.z, Math.min(1, dt * 14));
        if (Math.hypot(p.x - tg.x, p.z - tg.z) < 0.85) {
          p.on = false;
          if (sub !== 'tower_defense') { tg.spd = Math.min(2.6, tg.spd + 0.35); rt.score += 20; res += 6; }
          else if ((tg.hp -= 6) <= 0) { tg.on = false; done++; res += 16; rt.score += 90; rt.debris.spawn(new T.Vector3(tg.x, 0.7, tg.z), pal.accent || 0xf59e0b, 10, 4.5); rt.sfx('woodClack', 0.9, { x: tg.x, y: 0.7, z: tg.z }, 'metal'); }
        }
        dm.position.set(p.x, p.y, p.z); dm.rotation.set(t * 5, t * 5, 0); dm.scale.setScalar(1); dm.updateMatrix(); pInst.setMatrixAt(i, dm.matrix);
      }
      pInst.instanceMatrix.needsUpdate = true;
      if (done >= goal) { done = 0; rt.win(`${cfg.shortTitle}: Sector ${rt.stage} Clear!`, `Built ${built.size} modules · Score ${rt.score}`); }

      const rc = rt.juice.sampleCameraRig(dt, 0);
      camera.position.set(Math.cos(camA) * 30, 22, Math.sin(camA) * 30); camera.lookAt(0, 0.2, 0); camera.rotation.z += rc.shakeRoll;
      const v = sub === 'factory' ? 'Shipped' : sub === 'colony' ? 'Powered' : 'Cleared';
      rt.hud(`${v} ${done}/${goal} · Energy ${res} · ${rt.score} pts`, `Pads ${built.size}/${pads.length} · Module #${sel + 1}`, cp?.position);
    },
    ptr(x, y) { raycaster.setFromCamera(new T.Vector2(x, y), camera); const h = raycaster.intersectObjects(pads, false); if (h.length) { cIdx = pads.indexOf(h[0].object); place(h[0].object); } },
    key(c) { if (c === 'Space' || c === 'Enter') place(pads[cIdx]); else if (c === 'Digit1') sel = 0; else if (c === 'Digit2') sel = 1; else if (c === 'Digit3') sel = 2; },
    act(id) { if (id === 'build-pad') place(pads[cIdx]); else if (id === 'cycle-module') { sel = (sel + 1) % 3; rt.sfx('marimbaNote', sel + 2); } else if (id === 'wave-surge') { spawnU(); spawnU(); spawnU(); rt.sfx('chime', 1); } },
    reset: () => rebuild(rt.stage), next() { rt.stage = (rt.stage % rt.maxStage) + 1; rebuild(rt.stage); },
    info: () => ({ builtCount: built.size, resources: res, progress: done, goalTarget: goal })
  });
}

// ============================================================================
// RIG C — 3/4 Action-RPG / Cozy Life-Sim / Twin-Stick Arena Hub
// ============================================================================
export function createActionHubRig(ctx, cfg) {
  const rt = createRuntime(ctx, { ...cfg, baseFov: 48, maxBoostFovKick: 6, fogDensity: 0.0045 });
  if (!rt.gl) return rt.stub();
  const { scene, camera } = rt.studio, pal = cfg.palette || {}, sub = cfg.subMode || 'cozy_farm';

  const fl = rt.mesh(scene, new T.PlaneGeometry(42, 42), rt.mat(rt.tex(sub === 'cozy_farm' ? 'grass' : sub === 'stealth_mystery' ? 'check' : 'stone', pal.ground || 0x4ea847, pal.groundAlt || 0x2f6c35, 10, 10), { roughness: 0.88 }));
  fl.rotation.x = -Math.PI / 2;
  const wMat = rt.mat(rt.tex('stone', pal.wall || 0x64748b, 0x334155, 4, 2), { roughness: 0.8 }), pTex = rt.tex('crate', pal.accent || 0xf59e0b, 0x78350f, 1, 1);
  const cols = [];
  for (const [px, pz] of [[-11, -11], [11, -11], [-11, 11], [11, 11], [0, -13]]) {
    rt.mesh(scene, new T.BoxGeometry(2.6, 3.2, 2.6), wMat, px, 1.6, pz);
    cols.push({ minX: px - 1.3, maxX: px + 1.3, minY: 0, maxY: 3.2, minZ: pz - 1.3, maxZ: pz + 1.3 });
  }
  const lm = new T.Group(); lm.position.set(0, 0, -6.5); scene.add(lm);
  const lmf = new T.Mesh(rt.geo(new T.OctahedronGeometry(1.35, 0)), rt.mat(pTex, { emissive: pal.accent || 0xfbbf24, emissiveIntensity: 0.45 })); lmf.position.y = 2;
  rt.glbSlot(lm, cfg.glbSlot, { scale: 2.8, yOffset: 0.2, fallback: lmf });

  const hero = sub === 'cozy_farm' ? Showcase3DCore.buildArticulatedFox(pal.hero || 0xea580c)
    : sub === 'horde_survivor' ? Showcase3DCore.buildArticulatedKnight(pal.hero || 0x38bdf8, pal.accent || 0xfbbf24)
    : Showcase3DCore.buildArticulatedMage(pal.hero || 0x8b5cf6, pal.accent || 0xfde047);
  const sh = createFootDropShadow(0.7); sh.position.y = 0.04; scene.add(hero, sh);
  const ring = rt.mesh(scene, new T.RingGeometry(0.6, 2.5, 24), rt.mat(null, { color: pal.accent || 0xfbbf24, emissive: pal.accent || 0xfbbf24, emissiveIntensity: 0.9, transparent: true, opacity: 0, side: T.DoubleSide }), 0, 0.14, 0);
  ring.rotation.x = -Math.PI / 2;

  const npc = Showcase3DCore.buildArticulatedMage(0x14b8a6, 0xfef08a); npc.position.set(-5.2, 0, -4.8);
  const halo = Showcase3DCore.createGlowHalo(0xfde047, 1.9); halo.position.set(-5.2, 2.35, -4.8); scene.add(npc, halo);

  const N = sub === 'horde_survivor' ? 40 : 12;
  const iInst = rt.inst(scene, sub === 'cozy_farm' ? new T.ConeGeometry(0.55, 1.3, 6) : new T.DodecahedronGeometry(0.55, 0), rt.mat(pTex, { color: pal.item || 0x34d399, emissive: pal.item || 0x10b981, emissiveIntensity: 0.25 }), N);
  const cone = sub === 'stealth_mystery' ? rt.mesh(scene, new T.ConeGeometry(2.8, 7.5, 16), rt.mat(null, { color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.4, transparent: true, opacity: 0.26 }), 0, 0.8, 0) : null;
  if (cone) cone.rotation.x = Math.PI / 2;

  const aw = createActionFrameWindow({ startupMs: 45, activeMs: 210, recoveryMs: 110, cancelAfterMs: 40 });
  const body = { x: 0, y: 0, z: 6, vx: 0, vy: 0, vz: 0, radius: 0.55, height: 1.4, grounded: true }, dm = new T.Object3D(), ents = [];
  let face = 0, t = 0, got = 0, goal = 8, banner = rt.talkNpc(cfg.npcId || 'lantern_keeper');

  function init() {
    ents.length = 0; const r = rng32(rt.stage * 1337 + cfg.genreId.charCodeAt(2));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + r() * 0.4, rad = sub === 'horde_survivor' ? 11 + r() * 6 : 5 + r() * 9;
      ents.push({ on: true, x: Math.cos(a) * rad, z: Math.sin(a) * rad, g: sub === 'cozy_farm' ? 0.35 : 1 });
    }
    body.x = 0; body.z = 6; got = 0; goal = sub === 'horde_survivor' ? 20 + rt.stage * 8 : 6 + rt.stage * 2;
    rt.setAtmo('voxel', rt.stage - 1);
  }
  function actNow() {
    if (!aw.trigger()) return;
    rt.sfx(sub === 'cozy_farm' ? 'splash' : 'turboWhoosh', 0.9, { x: body.x, y: 1, z: body.z }, 'crystal');
    if (Math.hypot(body.x - npc.position.x, body.z - npc.position.z) < 4.2) { banner = rt.talkNpc(cfg.npcId || 'lantern_keeper'); rt.sfx('chime', 1, npc.position, 'crystal'); }
  }
  init();

  return wrapRig(rt, {
    step(dt, inp) {
      t += dt; const { mx, mz } = axes(inp), len = Math.hypot(mx, mz);
      body.vx = len > 0.05 ? (mx / Math.max(1, len)) * 7.4 : 0; body.vz = len > 0.05 ? (mz / Math.max(1, len)) * 7.4 : 0; body.vy = 0;
      resolveSweptCapsuleAabbs(body, cols, dt); body.x = clamp(body.x, -18, 18); body.z = clamp(body.z, -18, 18);
      if (len > 0.05) face = Math.atan2(body.vx, body.vz);
      hero.position.set(body.x, 0, body.z); hero.rotation.y = face; hero.animate?.(t, len > 0.05 ? 1 : 0);
      sh.position.set(body.x, 0.04, body.z); lm.rotation.y += dt * 0.7; npc.rotation.y = Math.atan2(body.x - npc.position.x, body.z - npc.position.z);

      if (inp.action) actNow();
      const st = aw.step(dt);
      ring.position.set(body.x, 0.15, body.z); ring.material.opacity = st === 'active' ? 0.65 : st === 'startup' ? 0.25 : 0; ring.scale.setScalar(st === 'active' ? 1.15 : 0.7);
      if (cone) { const a = t * (rt.calm ? 0.45 : 0.9); cone.position.set(Math.cos(a) * 5.2, 0.8, Math.sin(a) * 5.2); cone.rotation.z = -a; }

      for (let i = 0; i < N; i++) {
        const e = ents[i]; if (!e.on) { hideInst(iInst, dm, i); continue; }
        if (sub === 'horde_survivor') { const dx = body.x - e.x, dz = body.z - e.z, d = Math.hypot(dx, dz) || 1, s = rt.calm ? 1.4 : 2.3 + rt.stage * 0.35; e.x += (dx / d) * s * dt; e.z += (dz / d) * s * dt; }
        if (st === 'active' && Math.hypot(e.x - body.x, e.z - body.z) < 3.4) {
          if (sub === 'cozy_farm') {
            if ((e.g = Math.min(1.5, e.g + dt * 4.5)) >= 1.35) { e.on = false; got++; rt.score += 100; rt.debris.spawn(new T.Vector3(e.x, 0.8, e.z), 0x34d399, 12, 4.5); rt.sfx('coin', 1, { x: e.x, y: 0.8, z: e.z }, 'crystal'); }
          } else {
            e.on = false; got++; rt.score += 110; rt.juice.triggerHitstop(45); rt.juice.addTrauma(0.22); rt.juice.triggerHitFlash(iInst, 60);
            rt.debris.spawn(new T.Vector3(e.x, 0.8, e.z), pal.accent || 0xfbbf24, 12, 5.2); rt.sfx('woodClack', 0.9, { x: e.x, y: 0.8, z: e.z }, 'metal');
          }
        }
        dm.position.set(e.x, 0.65 + Math.sin(t * 3 + i) * 0.14, e.z); dm.rotation.set(0, t + i, 0); dm.scale.setScalar(e.g); dm.updateMatrix(); iInst.setMatrixAt(i, dm.matrix);
      }
      iInst.instanceMatrix.needsUpdate = true;
      if (got >= goal) { got = 0; rt.win(`${cfg.shortTitle}: Chapter ${rt.stage} Clear!`, banner); init(); }

      const rc = rt.juice.sampleCameraRig(dt, st === 'active' ? 0.35 : 0);
      VA.set(body.x + body.vx * 0.22, 11.5, body.z + 12.2 + body.vz * 0.22);
      camera.position.lerp(VA, Math.min(1, dt * 6.5)); camera.lookAt(body.x, 0.9, body.z); camera.rotation.z += rc.shakeRoll;
      const lb = sub === 'cozy_farm' ? 'Harvest' : sub === 'horde_survivor' ? 'Swarm' : 'Clues';
      rt.hud(`${lb} ${got}/${goal} · ${rt.score} pts`, banner, npc.position);
    },
    key(c) { if (c === 'Space' || c === 'KeyE') actNow(); else if (c === 'KeyT') { banner = rt.talkNpc(cfg.npcId || 'lantern_keeper'); rt.sfx('chime', 1, npc.position, 'crystal'); } },
    ptr: actNow, act(id) { if (id === 'primary-act') actNow(); else if (id === 'talk-npc') { banner = rt.talkNpc(cfg.npcId || 'lantern_keeper'); rt.sfx('chime', 1, npc.position, 'crystal'); } },
    reset: init, next() { rt.stage = (rt.stage % rt.maxStage) + 1; init(); },
    info: () => ({ collected: got, goalCount: goal, actionState: aw.getState(), npcBanner: banner })
  });
}

// ============================================================================
// RIG D — 2.5D Side-Plane Brawler / Metroidvania / Arena Shooter
// ============================================================================
export function createSidePlaneRig(ctx, cfg) {
  const rt = createRuntime(ctx, { ...cfg, baseFov: 48, maxBoostFovKick: 6, fogDensity: 0.0042 });
  if (!rt.gl) return rt.stub();
  const { scene, camera } = rt.studio, pal = cfg.palette || {}, blaster = cfg.subMode === 'blaster';

  const pMat = rt.mat(rt.tex('stone', pal.platform || 0x475569, 0x1e293b, 3, 1), { roughness: 0.82 }), mTex = rt.tex('metal', pal.accent || 0x38bdf8, 0x0f172a, 2, 2);
  rt.mesh(scene, new T.PlaneGeometry(78, 22), rt.mat(rt.tex('brick', pal.bg || 0x1e1b4b, 0x0f172a, 8, 3), { roughness: 0.9 }), 16, 6, -5.5);

  const aabbs = [];
  for (const p of [{ x: 0, y: -0.6, w: 14, h: 1.2 }, { x: 11, y: 1.6, w: 7, h: 1 }, { x: 20, y: 3.4, w: 7, h: 1 }, { x: 29, y: 1.4, w: 9, h: 1.2 }, { x: 39, y: 0, w: 12, h: 1.2 }]) {
    rt.mesh(scene, new T.BoxGeometry(p.w, p.h, 3.6), pMat, p.x, p.y, 0);
    aabbs.push({ minX: p.x - p.w * 0.5, maxX: p.x + p.w * 0.5, minY: p.y - p.h * 0.5, maxY: p.y + p.h * 0.5, minZ: -1.8, maxZ: 1.8 });
  }

  const hero = Showcase3DCore.buildArticulatedKnight(pal.hero || 0xef4444, pal.accent || 0x38bdf8), sh = createFootDropShadow(0.6); scene.add(hero, sh);
  const keyM = rt.mesh(scene, new T.OctahedronGeometry(0.65, 0), rt.mat(mTex, { color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.7 }), 20, 4.9, 0);
  const gate = new T.Group(); gate.position.set(42.5, 0.6, 0); scene.add(gate);
  const gf = new T.Mesh(rt.geo(new T.BoxGeometry(1.6, 4.4, 2.4)), rt.mat(mTex, { color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.35 })); gf.position.y = 2.2;
  rt.glbSlot(gate, cfg.glbSlot, { scale: 4.2, yOffset: 0, fallback: gf });

  const fSpec = [{ x: 11, y: 2.8, hp: 3 }, { x: 29, y: 2.7, hp: 4 }, { x: 37, y: 1.3, hp: 5 }];
  const foes = fSpec.map((s) => ({ ...s, hx: s.x, vx: 0, on: true, m: rt.mesh(scene, new T.BoxGeometry(1.15, 1.5, 1.15), rt.mat(mTex, { color: pal.foe || 0xf43f5e, emissive: 0x4c0519, emissiveIntensity: 0.25 }), s.x, s.y, 0) }));
  const B_N = 24, bInst = rt.inst(scene, new T.SphereGeometry(0.28, 8, 8), rt.mat(null, { color: pal.accent || 0x38bdf8, emissive: pal.accent || 0x38bdf8, emissiveIntensity: 0.9 }), B_N);
  const bolts = Array.from({ length: B_N }, () => ({ on: false, x: 0, y: 0, vx: 0, l: 0 })), dm = new T.Object3D();

  const body = { x: -3, y: 0.2, z: 0, vx: 0, vy: 0, vz: 0, radius: 0.42, height: 1.35, grounded: false, groundY: 0 };
  const aw = createActionFrameWindow({ startupMs: 40, activeMs: 170, recoveryMs: 95, cancelAfterMs: 35 });
  let dir = 1, coy = 0, jBuf = 0, hasKey = false, t = 0;

  function reset() {
    body.x = -3; body.y = 0.2; body.vx = 0; body.vy = 0; hasKey = false; keyM.visible = true; gate.position.y = 0.6;
    foes.forEach((f, i) => { f.on = true; f.hp = fSpec[i].hp + rt.stage - 1; f.x = f.hx; f.vx = 0; f.m.visible = true; f.m.position.set(f.x, f.y, 0); });
    bolts.forEach((b) => { b.on = false; }); rt.setAtmo('platformer', rt.stage - 1);
  }
  function attack() {
    if (!aw.trigger()) return;
    if (blaster) {
      const b = bolts.find((x) => !x.on); if (b) { b.on = true; b.x = body.x + dir * 0.9; b.y = body.y + 0.9; b.vx = dir * 22; b.l = 1.2; }
      rt.sfx('turboWhoosh', 0.85, { x: body.x, y: body.y, z: 0 }, 'metal');
    } else rt.sfx('woodClack', 1, { x: body.x, y: body.y, z: 0 }, 'metal');
  }
  function hitFoe(f, d) {
    f.hp -= 1; f.vx = d * 9.5;
    rt.juice.triggerHitstop(52); rt.juice.triggerHitFlash(f.m, 65); rt.juice.addTrauma(0.32);
    rt.juice.triggerGamepadRumble({ durationMs: 85, weakMagnitude: 0.4, strongMagnitude: 0.6 });
    rt.debris.spawn(f.m.position, pal.accent || 0xf59e0b, 14, 5.5); rt.sfx('bump', 1, f.m.position, 'stone');
    if (f.hp <= 0) { f.on = false; f.m.visible = false; rt.score += 220; rt.sfx('coin', 1, f.m.position, 'crystal'); }
  }
  reset();

  return wrapRig(rt, {
    step(dt, inp) {
      t += dt; const { mx } = axes(inp); if (Math.abs(mx) > 0.1) dir = mx > 0 ? 1 : -1;
      body.vx = mx * 9.2; body.vz = 0; body.vy -= (body.vy < 0 ? 34 : 25) * dt;
      coy = body.grounded ? 115 : Math.max(0, coy - dt * 1000); jBuf = Math.max(0, jBuf - dt * 1000);
      if (jBuf > 0 && coy > 0) { body.vy = 13.4; body.grounded = false; coy = 0; jBuf = 0; rt.sfx('jump', 1, { x: body.x, y: body.y, z: 0 }, 'wood'); }
      resolveSweptCapsuleAabbs(body, aabbs, dt); body.z = 0;
      if (body.y < -8) { body.x = -3; body.y = 1; body.vy = 0; rt.sfx('bump', 0.7); }

      hero.position.set(body.x, body.y, 0); hero.rotation.y = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5; hero.animate?.(t, Math.abs(body.vx) > 0.3 ? 1 : 0);
      sh.position.set(body.x, Math.max(-0.02, body.groundY + 0.04), 0);
      const st = aw.step(dt); keyM.rotation.y += dt * 2.4;
      if (!hasKey && Math.hypot(body.x - keyM.position.x, body.y + 0.7 - keyM.position.y) < 1.8) {
        hasKey = true; keyM.visible = false; rt.score += 300; rt.debris.spawn(keyM.position, 0xfacc15, 18, 6); rt.sfx('crystalChime', 1, keyM.position, 'crystal');
      }
      if (hasKey) gate.position.y = lerp(gate.position.y, 4.8, Math.min(1, dt * 4));

      for (const f of foes) {
        if (!f.on) continue;
        f.vx *= Math.max(0, 1 - dt * 7); f.x += (f.vx + Math.sin(t * 2 + f.hx) * (rt.calm ? 0.6 : 1.4)) * dt; f.m.position.set(f.x, f.y, 0);
        if (!blaster && st === 'active' && Math.hypot(f.x - (body.x + dir * 1.4), f.y - (body.y + 0.7)) < 2.2) { hitFoe(f, dir); aw.reset(); }
      }
      for (let i = 0; i < B_N; i++) {
        const b = bolts[i]; if (!b.on || (b.l -= dt) <= 0) { b.on = false; hideInst(bInst, dm, i); continue; }
        b.x += b.vx * dt;
        for (const f of foes) { if (f.on && Math.hypot(b.x - f.x, b.y - f.y) < 1.15) { b.on = false; hitFoe(f, b.vx >= 0 ? 1 : -1); break; } }
        dm.position.set(b.x, b.y, 0); dm.scale.setScalar(1); dm.updateMatrix(); bInst.setMatrixAt(i, dm.matrix);
      }
      bInst.instanceMatrix.needsUpdate = true;
      if (hasKey && body.x > 41) { rt.win(`${cfg.shortTitle}: Vault ${rt.stage} Clear!`, `Score ${rt.score} · Key-Before-Lock Verified`); body.x = -3; body.y = 0.4; }

      const rc = rt.juice.sampleCameraRig(dt, 0);
      VA.set(body.x + dir * 2.5, body.y + 3, 14.5); camera.position.lerp(VA, Math.min(1, dt * 7));
      camera.lookAt(body.x + dir * 1.8, body.y + 1.6, 0); camera.rotation.z += rc.shakeRoll;
      rt.hud(`${hasKey ? 'Key Held' : 'Find Key'} · Foes ${foes.filter((f) => f.on).length} · ${rt.score} pts`, `Corridor ${rt.stage}/${rt.maxStage} · Jump [Space] · ${blaster ? 'Fire' : 'Cleave'} [E/Click]`, hasKey ? gate.position : keyM.position);
    },
    key(c) { if (c === 'Space' || c === 'KeyW' || c === 'ArrowUp') jBuf = 125; else if (c === 'KeyE' || c === 'KeyF' || c === 'KeyQ') attack(); },
    ptr: attack, act(id) { if (id === 'jump') jBuf = 125; else if (id === 'attack') attack(); },
    reset, next() { rt.stage = (rt.stage % rt.maxStage) + 1; reset(); }, info: () => ({ hasKey, coyoteMs: Math.round(coy) })
  });
}

// ============================================================================
// RIG E — Tactile 3D Tabletop / Puzzle / Tycoon / Creature Diorama
// ============================================================================
export function createTactileDioramaRig(ctx, cfg) {
  const rt = createRuntime(ctx, { ...cfg, baseFov: 42, maxBoostFovKick: 4, fogDensity: 0.0032 });
  if (!rt.gl) return rt.stub();
  const { scene, camera, raycaster } = rt.studio, pal = cfg.palette || {}, sub = cfg.subMode || 'sokoban_portal';

  const bTex = rt.tex(sub === 'deck_grid' ? 'check' : sub === 'cooking' ? 'wood' : 'tile', pal.board || 0x3b82f6, pal.boardAlt || 0x1e3a8a, 4, 4);
  const cTex = rt.tex('crate', pal.piece || 0xf59e0b, 0x78350f, 1, 1), gTex = rt.tex('metal', pal.accent || 0x22d3ee, 0x0e7490, 1, 1);
  rt.mesh(scene, new T.BoxGeometry(15.5, 0.9, 15.5), rt.mat(bTex, { roughness: 0.72 }), 0, -0.45, 0);
  rt.mesh(scene, new T.BoxGeometry(16.6, 0.7, 16.6), rt.mat(rt.tex('wood', pal.rim || 0x92400e, 0x451a03, 4, 1), { roughness: 0.8 }), 0, -0.62, 0);

  const deco = new T.Group(); deco.position.set(0, 0, -8.8); scene.add(deco);
  const df = new T.Mesh(rt.geo(new T.TorusKnotGeometry(0.75, 0.24, 32, 8)), rt.mat(gTex, { emissive: pal.accent || 0x22d3ee, emissiveIntensity: 0.35 })); df.position.y = 1.4;
  rt.glbSlot(deco, cfg.glbSlot, { scale: 2.2, yOffset: 0.1, fallback: df });

  const pA = rt.mesh(scene, new T.TorusGeometry(0.85, 0.14, 10, 20), rt.mat(null, { color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.8 }), -4.5, 0.16, -2.5);
  const pB = rt.mesh(scene, new T.TorusGeometry(0.85, 0.14, 10, 20), rt.mat(null, { color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8 }), 4.5, 0.16, 2.5);
  pA.rotation.x = Math.PI / 2; pB.rotation.x = Math.PI / 2;

  const tkGrp = new T.Group(); scene.add(tkGrp);
  const tks = [], goals = [];
  let sel = 0, orbA = 0.55, orbV = 0, moves = 0, solved = 0, hist = [], t = 0;

  function build(st) {
    while (tkGrp.children.length) disposeTree(tkGrp.children.pop());
    tks.length = 0; goals.length = 0; hist = []; moves = 0; solved = 0;
    const n = Math.min(6, 3 + st);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + st * 0.4, gx = Math.cos(a) * 4.8, gz = Math.sin(a) * 4.8;
      const gp = new T.Mesh(new T.CylinderGeometry(0.95, 1.05, 0.14, 16), rt.mat(gTex, { color: pal.accent || 0x34d399, emissive: pal.accent || 0x10b981, emissiveIntensity: 0.45 }));
      gp.position.set(gx, 0.08, gz); tkGrp.add(gp); goals.push({ x: gx, z: gz, ok: false });
      const g = sub === 'creature' ? new T.DodecahedronGeometry(0.75, 0) : sub === 'deck_grid' ? new T.BoxGeometry(1.1, 1.55, 0.35) : new T.BoxGeometry(1.18, 1.18, 1.18);
      const m = new T.Mesh(g, rt.mat(cTex, { color: i === 0 ? (pal.hero || 0xf97316) : (pal.piece || 0xfbbf24), roughness: 0.55 }));
      const sx = Math.cos(a + Math.PI * 0.65) * 2.4, sz = Math.sin(a + Math.PI * 0.65) * 2.4;
      m.position.set(sx, 0.7, sz); m.userData = { idx: i }; tkGrp.add(m);
      tks.push({ x: sx, y: 0.7, z: sz, vx: 0, vy: 0, vz: 0, m, pcd: 0 });
    }
    sel = 0; rt.setAtmo('voxel', st);
  }
  function push() {
    const tk = tks[sel], g = goals[sel] || goals[0]; if (!tk || !g) return;
    hist.push(tks.map((x) => ({ x: x.x, z: x.z }))); if (hist.length > 24) hist.shift();
    const dx = g.x - tk.x, dz = g.z - tk.z, d = Math.hypot(dx, dz) || 1, pw = rt.calm ? 7.5 : 10.5;
    tk.vx += (dx / d) * pw; tk.vz += (dz / d) * pw; tk.vy = 4.2; moves++;
    rt.sfx('putt', 0.9, tk.m.position, 'wood'); rt.juice.addTrauma(0.14);
  }
  function undo() {
    const sn = hist.pop(); if (!sn) return;
    sn.forEach((p, i) => { if (tks[i]) { tks[i].x = p.x; tks[i].z = p.z; tks[i].vx = 0; tks[i].vz = 0; } });
    rt.sfx('marimbaNote', 2);
  }
  build(rt.stage);

  return wrapRig(rt, {
    step(dt, inp) {
      t += dt; deco.rotation.y += dt * 0.6; pA.rotation.z += dt * 1.8; pB.rotation.z -= dt * 1.8;
      if (inp.orbitLeft) orbV -= dt * 3.8; if (inp.orbitRight) orbV += dt * 3.8;
      orbV *= Math.max(0, 1 - dt * 5.2); orbA += orbV * dt;
      if (tks[sel]) { const { mx, mz } = axes(inp); tks[sel].vx += mx * dt * 14; tks[sel].vz += mz * dt * 14; }

      solved = 0; goals.forEach((g) => { g.ok = false; });
      for (let i = 0; i < tks.length; i++) {
        const k = tks[i]; k.pcd = Math.max(0, k.pcd - dt);
        k.x = clamp(k.x + k.vx * dt, -6.7, 6.7); k.z = clamp(k.z + k.vz * dt, -6.7, 6.7);
        k.vy -= 18 * dt; k.y = Math.max(0.65, k.y + k.vy * dt); if (k.y <= 0.66 && k.vy < 0) k.vy *= -0.28;
        k.vx *= Math.max(0, 1 - dt * 4.4); k.vz *= Math.max(0, 1 - dt * 4.4);
        for (let j = i + 1; j < tks.length; j++) {
          const o = tks[j], dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz);
          if (d > 0.001 && d < 1.35) { const nx = dx / d, nz = dz / d, ps = (1.35 - d) * 0.5; k.x -= nx * ps; k.z -= nz * ps; o.x += nx * ps; o.z += nz * ps; o.vx += nx * 3.2; o.vz += nz * 3.2; }
        }
        if (k.pcd <= 0) {
          if (Math.hypot(k.x - pA.position.x, k.z - pA.position.z) < 0.9) { k.x = pB.position.x; k.z = pB.position.z; k.pcd = 1.4; rt.sfx('crystalChime', 1, pB.position, 'crystal'); }
          else if (Math.hypot(k.x - pB.position.x, k.z - pB.position.z) < 0.9) { k.x = pA.position.x; k.z = pA.position.z; k.pcd = 1.4; rt.sfx('crystalChime', 1, pA.position, 'crystal'); }
        }
        for (const g of goals) if (!g.ok && Math.hypot(k.x - g.x, k.z - g.z) < 1.15) { g.ok = true; solved++; k.x = lerp(k.x, g.x, dt * 6); k.z = lerp(k.z, g.z, dt * 6); break; }
        k.m.position.set(k.x, k.y + (i === sel ? Math.sin(t * 6) * 0.08 : 0), k.z); k.m.scale.setScalar(i === sel ? 1.12 : 1);
      }
      if (solved >= goals.length && goals.length) { rt.score += 350; rt.win(`${cfg.shortTitle}: Diorama ${rt.stage} Solved!`, `${moves} moves · Zero-Timer Calm Ready`); build(rt.stage); }

      const rc = rt.juice.sampleCameraRig(dt, 0);
      camera.position.set(Math.sin(orbA) * 19.5, 14.5, Math.cos(orbA) * 19.5); camera.lookAt(0, 0.5, 0); camera.rotation.z += rc.shakeRoll;
      rt.hud(`Goals ${solved}/${goals.length} · ${rt.score} pts`, `${rt.calm ? 'Calm Zero-Timer' : 'Moves ' + moves} · Click/Space Impulse · [Z] Undo`, tks[sel]?.m.position);
    },
    ptr(x, y) { raycaster.setFromCamera(new T.Vector2(x, y), camera); const h = raycaster.intersectObjects(tks.map((k) => k.m), false); if (h.length) sel = h[0].object.userData.idx || 0; push(); },
    key(c) { if (c === 'Space') push(); else if (c === 'Tab' || c === 'KeyE') { sel = (sel + 1) % Math.max(1, tks.length); rt.sfx('marimbaNote', sel + 2); } else if (c === 'KeyZ') undo(); },
    act(id) { if (id === 'impulse-play') push(); else if (id === 'cycle-piece') { sel = (sel + 1) % Math.max(1, tks.length); rt.sfx('marimbaNote', sel + 3); } else if (id === 'undo-move') undo(); },
    reset: () => build(rt.stage), next() { rt.stage = (rt.stage % rt.maxStage) + 1; build(rt.stage); },
    info: () => ({ moves, solvedCount: solved, totalGoals: goals.length })
  });
}

// ============================================================================
// RIG F — 3D Co-Op Physics Chaos / Mech / Rhythm Arena
// ============================================================================
export function createCoopPhysicsArenaRig(ctx, cfg) {
  const rt = createRuntime(ctx, { ...cfg, baseFov: 50, maxBoostFovKick: 7, fogDensity: 0.004 });
  if (!rt.gl) return rt.stub();
  const { scene, camera } = rt.studio, pal = cfg.palette || {}, sub = cfg.subMode || 'coop_chaos';

  const aTex = rt.tex(sub === 'rhythm_stage' ? 'circuit' : 'metal', pal.floor || 0x334155, pal.floorAlt || 0x1e293b, 8, 8), pTex = rt.tex('grid', pal.accent || 0x38bdf8, 0x0f172a, 1, 1);
  rt.mesh(scene, new T.CylinderGeometry(16.5, 17.5, 1, 28), rt.mat(aTex, { roughness: 0.72 }), 0, -0.5, 0);
  const core = new T.Group(); core.position.set(0, 0, -10.5); scene.add(core);
  const cf = new T.Mesh(rt.geo(new T.OctahedronGeometry(1.15, 0)), rt.mat(pTex, { color: pal.accent || 0xfbbf24, emissive: pal.accent || 0xfbbf24, emissiveIntensity: 0.6 })); cf.position.y = 2.6;
  rt.glbSlot(core, cfg.glbSlot, { scale: 2.5, yOffset: 0.6, fallback: cf });

  const m1 = Showcase3DCore.buildIkMechGlider(pal.hero || 0xef4444), m2 = Showcase3DCore.buildIkMechGlider(pal.partner || 0x38bdf8);
  m1.scale.setScalar(0.85); m2.scale.setScalar(0.85);
  const s1 = createFootDropShadow(0.75), s2 = createFootDropShadow(0.75); scene.add(m1, m2, s1, s2);
  const tMat = new T.LineBasicMaterial({ color: pal.accent || 0x22d3ee }); rt.onClean(() => tMat.dispose());
  const tether = new T.Line(rt.geo(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()])), tMat); scene.add(tether);

  const plates = [[-6.5, -3.5], [6.5, -3.5], [-6.5, 4.5], [6.5, 4.5]].map(([px, pz], i) => ({
    x: px, z: pz, on: false, m: rt.mesh(scene, new T.CylinderGeometry(1.7, 1.9, 0.35, 16), rt.mat(pTex, { color: i % 2 === 0 ? (pal.accent || 0xf59e0b) : (pal.partner || 0x38bdf8) }), px, 0.18, pz)
  }));
  const ballM = rt.mesh(scene, new T.IcosahedronGeometry(1.05, 1), rt.mat(pTex, { color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.3 }), 0, 1.1, 0);

  const p1 = { x: -4.5, z: 3.5, vx: 0, vz: 0 }, p2 = { x: 4.5, z: 3.5, vx: 0, vz: 0 }, bl = { x: 0, y: 1.1, z: 0, vx: 0, vy: 0, vz: 0 };
  let pair = 0, hits = 0, goal = 6, atmo = 0, beat = 0, t = 0;

  function reset() {
    p1.x = -4.5; p1.z = 3.5; p1.vx = 0; p1.vz = 0; p2.x = 4.5; p2.z = 3.5; p2.vx = 0; p2.vz = 0;
    bl.x = 0; bl.y = 1.1; bl.z = 0; bl.vx = 0; bl.vy = 0; bl.vz = 0;
    hits = 0; goal = 4 + rt.stage * 2; pair = 0; atmo = (rt.stage - 1) % 5; rt.setAtmo('platformer', atmo);
  }
  function pulse() {
    const dx = bl.x - p1.x, dz = bl.z - p1.z, d = Math.hypot(dx, dz) || 1;
    p1.vx += (dx / d) * 8.5; p1.vz += (dz / d) * 8.5;
    if (d < 3.6) {
      bl.vx += (dx / d) * 14; bl.vz += (dz / d) * 14; bl.vy = 4.5;
      rt.juice.triggerHitstop(48); rt.juice.addTrauma(0.3); rt.juice.triggerGamepadRumble({ durationMs: 120, weakMagnitude: 0.45, strongMagnitude: 0.72 });
      rt.debris.spawn(ballM.position, pal.accent || 0xfacc15, 16, 6); rt.sfx('woodClack', 1, ballM.position, 'metal');
    } else rt.sfx('jump', 0.9, m1.position, 'metal');
  }
  reset();

  return wrapRig(rt, {
    step(dt, inp) {
      t += dt; core.rotation.y += dt * 0.9;
      const ix1 = (inp.KeyD || (!rt.coop && inp.ArrowRight) ? 1 : 0) - (inp.KeyA || (!rt.coop && inp.ArrowLeft) ? 1 : 0) + (Math.abs(inp.ax || 0) > 0.14 ? inp.ax : 0);
      const iz1 = (inp.KeyS || (!rt.coop && inp.ArrowDown) ? 1 : 0) - (inp.KeyW || (!rt.coop && inp.ArrowUp) ? 1 : 0) - (Math.abs(inp.ay || 0) > 0.14 ? inp.ay : 0);
      p1.vx = lerp(p1.vx, clamp(ix1, -1, 1) * 9, Math.min(1, dt * 8)); p1.vz = lerp(p1.vz, clamp(iz1, -1, 1) * 9, Math.min(1, dt * 8)); p1.x += p1.vx * dt; p1.z += p1.vz * dt;

      const tp = plates[(pair * 2 + 1) % plates.length];
      if (rt.coop) {
        p2.vx = lerp(p2.vx, ((inp.p2Right ? 1 : 0) - (inp.p2Left ? 1 : 0)) * 9, Math.min(1, dt * 8));
        p2.vz = lerp(p2.vz, ((inp.p2Down ? 1 : 0) - (inp.p2Up ? 1 : 0)) * 9, Math.min(1, dt * 8));
      } else {
        const dx = (sub === 'mech_sports' ? bl.x + 2.2 : tp.x) - p2.x, dz = (sub === 'mech_sports' ? bl.z : tp.z) - p2.z, d = Math.hypot(dx, dz) || 1, s = d > 0.5 ? 6.6 : 0;
        p2.vx = lerp(p2.vx, (dx / d) * s, Math.min(1, dt * 6)); p2.vz = lerp(p2.vz, (dz / d) * s, Math.min(1, dt * 6));
      }
      p2.x += p2.vx * dt; p2.z += p2.vz * dt;
      for (const p of [p1, p2]) { const r = Math.hypot(p.x, p.z); if (r > 14.8) { p.x = (p.x / r) * 14.8; p.z = (p.z / r) * 14.8; } }
      m1.position.set(p1.x, 0.25, p1.z); m1.rotation.y = Math.atan2(p1.vx, p1.vz || -1); m1.animate?.(t, Math.hypot(p1.vx, p1.vz) * 0.14);
      m2.position.set(p2.x, 0.25, p2.z); m2.rotation.y = Math.atan2(p2.vx, p2.vz || -1); m2.animate?.(t, Math.hypot(p2.vx, p2.vz) * 0.14);
      s1.position.set(p1.x, 0.04, p1.z); s2.position.set(p2.x, 0.04, p2.z);
      const pa = tether.geometry.attributes.position; pa.setXYZ(0, p1.x, 1.3, p1.z); pa.setXYZ(1, p2.x, 1.3, p2.z); pa.needsUpdate = true;

      bl.x += bl.vx * dt; bl.z += bl.vz * dt; bl.vy -= 18 * dt; bl.y = Math.max(1.05, bl.y + bl.vy * dt);
      if (bl.y <= 1.06 && bl.vy < 0) bl.vy *= -0.55; bl.vx *= Math.max(0, 1 - dt * 1.4); bl.vz *= Math.max(0, 1 - dt * 1.4);
      for (const p of [p1, p2]) { const dx = bl.x - p.x, dz = bl.z - p.z, d = Math.hypot(dx, dz); if (d > 0.01 && d < 2) { bl.vx += (dx / d) * 9.5; bl.vz += (dz / d) * 9.5; rt.sfx('putt', 0.85, ballM.position, 'metal'); } }
      const br = Math.hypot(bl.x, bl.z);
      if (br > 14.5) { const nx = bl.x / br, nz = bl.z / br, dot = bl.vx * nx + bl.vz * nz; bl.x = nx * 14.5; bl.z = nz * 14.5; bl.vx -= 1.85 * dot * nx; bl.vz -= 1.85 * dot * nz; rt.sfx('bump', 0.65, ballM.position, 'stone'); }
      ballM.position.set(bl.x, bl.y, bl.z); ballM.rotation.x += bl.vz * dt; ballM.rotation.z -= bl.vx * dt;

      if (sub === 'rhythm_stage' && (beat += dt) > (rt.calm ? 3.2 : 2.1)) { beat = 0; pair = (pair + 1) % 2; rt.sfx('marimbaNote', pair * 3 + 2); }
      const pA = plates[pair * 2], pB = plates[pair * 2 + 1];
      for (const pl of plates) {
        pl.on = Math.hypot(p1.x - pl.x, p1.z - pl.z) < 2 || Math.hypot(p2.x - pl.x, p2.z - pl.z) < 2 || Math.hypot(bl.x - pl.x, bl.z - pl.z) < 2.1;
        const tg = pl === pA || pl === pB;
        pl.m.position.y = lerp(pl.m.position.y, pl.on ? 0.04 : 0.18, Math.min(1, dt * 12));
        pl.m.material.emissive.setHex(tg ? (pl.on ? 0x22c55e : 0xfacc15) : 0); pl.m.material.emissiveIntensity = tg ? (pl.on ? 0.95 : 0.45) : 0;
      }
      if (sub === 'mech_sports' ? Math.hypot(bl.x - core.position.x, bl.z - core.position.z) < 3.2 : (pA.on && pB.on)) {
        hits++; rt.score += 250; pair = (pair + 1) % 2; bl.x = 0; bl.z = 0; bl.vx = 0; bl.vz = 0;
        rt.juice.addTrauma(0.32); rt.juice.triggerGamepadRumble({ durationMs: 140, weakMagnitude: 0.5, strongMagnitude: 0.78 });
        rt.debris.spawn(core.position, 0x22c55e, 18, 6.2); rt.sfx('crystalChime', 1, core.position, 'crystal');
        if (hits >= goal) { hits = 0; rt.win(`${cfg.shortTitle}: Stage ${rt.stage} Sync!`, `Score ${rt.score} · Co-Op Plates Verified`); }
      }

      const rc = rt.juice.sampleCameraRig(dt, 0), mx = (p1.x + p2.x) * 0.25, mz = (p1.z + p2.z) * 0.25;
      VA.set(mx, 16.5, mz + 20.5); camera.position.lerp(VA, Math.min(1, dt * 5)); camera.lookAt(mx, 0.8, mz - 1.5); camera.rotation.z += rc.shakeRoll;
      rt.hud(`Sync ${hits}/${goal} · ${rt.score} pts`, `${rt.coop ? '2P Co-Op' : '1P + Buddy AI'} · Atmo Ch.${atmo + 1} · Space Dash`, pA.m.position);
    },
    key(c) { if (c === 'Space') pulse(); else if (c === 'KeyV') { atmo = (atmo + 1) % 5; rt.setAtmo('platformer', atmo); rt.sfx('marimbaNote', atmo + 2); } },
    ptr: pulse,
    act(id) {
      if (id === 'coop-pulse') pulse();
      else if (id === 'cycle-atmo') { atmo = (atmo + 1) % 5; rt.setAtmo('platformer', atmo); rt.sfx('marimbaNote', atmo + 2); }
      else if (id === 'toggle-buddy') { rt.setCoop(!rt.coop); rt.sfx('chime', 1); }
    },
    reset, next() { rt.stage = (rt.stage % rt.maxStage) + 1; reset(); }, info: () => ({ objectiveHits: hits, objectiveGoal: goal, atmosphereChapter: atmo })
  });
}

export const RIG_BUILDERS = Object.freeze({
  rig_a: createSplineRacerRig, rig_b: createIsometricTacticalRig, rig_c: createActionHubRig,
  rig_d: createSidePlaneRig, rig_e: createTactileDioramaRig, rig_f: createCoopPhysicsArenaRig
});
