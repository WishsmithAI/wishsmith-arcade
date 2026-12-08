// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Living Reef Caretakers: 2P STEM reef co-op (P1 diver tends coral, P2 crab steers currents).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';
const RECIPE = {"id":"coral_garden_ecosystem","title":"Living Reef Caretakers","genre":"coral_garden_ecosystem","theme":{"sky":"#22c3c9","ground":"#ecd49a","accent":"#ff7a93"},"params":{"arena_hw":22,"arena_hd":12,"diver_speed":7.2,"diver_accel":7,"diver_radius":0.7,"diver_current_k":0.3,"crab_speed":6.2,"current_strength":3.4,"current_grace":5,"current_ramp":4,"tend_radius":3.4,"tend_rate":0.11,"symb_bonus":0.3,"spread_radius":7,"spread_rate":0.015,"sanct_radius":4.8,"sanct_cap":2,"seek_radius":8,"seek_pull":0.9,"call_radius":8,"call_pull":0.85,"wander":0.5,"friend_drag":2.2,"wall_push":1.2,"gate_reach":3.6,"act_cd":0.45,"frag_start":1,"frag_max":5,"frag_per_bloom":1,"plant_gap":3.2,"plant_bloom":0.35,"coral_cap":14,"chest_radius":2.4,"chest_points":400,"chest_frags":2,"chest_stay":3,"bloom_points":300,"shelter_points":250,"combo_window":8,"combo_max":5,"time_bonus":5,"coral_bonus":50,"clear_pause":3.6,"intro_auto":2.5,"kinds":{"clownfish":{"size":1.3,"speed":2.6,"sus":1,"y":1.2,"pts":250},"seahorse":{"size":1.7,"speed":2,"sus":1.15,"y":1.5,"pts":300},"turtle":{"size":1.9,"speed":1.9,"sus":0.65,"y":0.9,"pts":300},"dolphin":{"size":3,"speed":3.2,"sus":0.45,"y":1.9,"pts":400},"whale":{"size":3.6,"speed":2.3,"sus":0.4,"y":1.9,"pts":500}},"levels":[{"name":"Sunny Shallows","time":150,"quota":5,"corals":[[-13,-6,0.7],[-4,5,0],[3,-5,0],[12,6,0],[16,-4,0]],"gates":[[-16,4,7,3.5,2],[10,-8,5.5,4,3]],"friends":[["clownfish",-10,3],["clownfish",-1,0],["seahorse",9,-6],["clownfish",14,3],["turtle",-9,-8],["seahorse",0,8],["turtle",4,3]],"chest":[-18,-9,25]},{"name":"Kelp Channel","time":160,"quota":7,"corals":[[-16,-7,0.5],[-8,5,0],[-1,-3,0],[6,8,0],[13,-6,0],[18,5,0]],"gates":[[-14,4,7,3.5,2],[3,-9,6,4,3],[16,0,5,6,0]],"friends":[["clownfish",-12,2],["seahorse",-3,5],["clownfish",2,-8],["turtle",8,-2],["seahorse",12,-7],["clownfish",15,2],["turtle",-8,-6],["clownfish",5,7],["dolphin",-17,-2],["clownfish",-16,-9]],"chest":[20,10,28]},{"name":"Open Blue","time":170,"quota":9,"corals":[[-18,-8,0.5],[-10,7,0],[-3,-5,0],[4,6,0],[10,-9,0],[17,7,0],[19,-3,0]],"gates":[[-15,-3,7,4,2],[2,-9,5,4,3],[8,5,5,3.5,0],[18,-5,5,4,1]],"friends":[["clownfish",-12,-6],["seahorse",-8,3],["turtle",-4,-9],["dolphin",0,2],["whale",6,-2],["clownfish",10,3],["seahorse",13,-6],["turtle",16,5],["dolphin",-14,8],["clownfish",3,-7],["whale",-6,-3],["seahorse",19,9]],"chest":[0,10,35]}],"hints":["Healthy coral hosts more fish: tend the pale coral until its color returns!","Bleached coral turns white when the water is too warm. Gentle care brings it back to bloom.","Fish and coral help each other. That teamwork is called symbiosis!","Currents carry food, but they can sweep small friends away. Crab, turn the current!","Clownfish and coral are partners: sheltered friends make nearby coral heal faster.","A blooming coral is a sanctuary. Guide friends inside its glowing ring!"]}};
const P = RECIPE.params;
const TH = RECIPE.theme;
const HW = P.arena_hw, HD = P.arena_hd;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const keys = {};
const seen = { p1: false, p2: false };
const lastHuman = { p1: -99, p2: -99 };
const S = { phase: 'intro', t: 0, introT: 0, lvl: 0, score: 0, combo: 0, comboT: 0, best: 0, ai: true, hint: '', hintT: 0, hintIdx: 0,
  shake: 0, endT: 0, frags: 0, aiRole: 'BOTH', act2Prev: false, cdCrab: 0, lastScoreLvl: 0, moved: 0 };
const diver = { x: -18, z: 0, vx: 0, vz: 0, face: 0, tending: false, target: null, bob: 0 };
const crab = { x: -16, z: 3, vx: 0, vz: 0, face: 0, near: null };
let L = null;
function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down;
  const who = PK(code);
  if (down && who) {
    seen[who] = true; lastHuman[who] = S.t;
    if (human !== false) audio();
    if (S.phase === 'intro') startPlay();
  }
}
function snapshot() {
  try {
    return { phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, level: S.lvl, stage: S.lvl + 1,
      sheltered: L ? L.sheltered : 0, quota: L ? L.quota : 0, swept: L ? L.swept : 0, slack: L ? L.slack : 0,
      time_left: L ? Math.round(L.timeLeft * 10) / 10 : 0, combo: S.combo, fragments: S.frags,
      corals_blooming: L ? L.corals.filter((c) => c.bloom >= 1).length : 0, corals: L ? L.corals.length : 0,
      p1: { x: Math.round(diver.x * 100) / 100, z: Math.round(diver.z * 100) / 100, tending: diver.tending },
      p2: { x: Math.round(crab.x * 100) / 100, z: Math.round(crab.z * 100) / 100 },
      p1_pos: [diver.x, diver.z], p2_pos: [crab.x, crab.z], ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2] };
  } catch (e) { return { phase: 'boot' }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre,
  getState: () => snapshot(),
  sendKey: (code, holdMs) => { const h = Number(holdMs); setKey(code, true, true); setTimeout(() => setKey(code, false), (isFinite(h) && h >= 0) ? h : 120); }
});
// ---------- audio ----------
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
function tone(f0, dur, type, vol, f1, delay) {
  const a = AC; if (!a) return;
  try {
    if (a.state === 'suspended') a.resume().catch(() => {});
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* audio is optional */ }
}
function sfx(k) {
  if (k === 'tend') { tone(700 + Math.random() * 300, 0.1, 'sine', 0.05); }
  else if (k === 'bloom') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.07)); }
  else if (k === 'shelter') { tone(880, 0.14, 'sine', 0.1); tone(1320, 0.2, 'sine', 0.09, null, 0.08); }
  else if (k === 'turn') { tone(300, 0.16, 'square', 0.07, 520); }
  else if (k === 'plant') { tone(440, 0.12, 'triangle', 0.1, 660); tone(660, 0.16, 'triangle', 0.08, null, 0.08); }
  else if (k === 'chest') { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.06)); }
  else if (k === 'swept') { tone(260, 0.4, 'sawtooth', 0.08, 90); }
  else if (k === 'clear') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'square', 0.07, null, i * 0.09)); }
  else if (k === 'win') { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.36, 'triangle', 0.12, null, i * 0.11)); }
  else if (k === 'lose') { tone(300, 0.7, 'sawtooth', 0.1, 70); }
}
const voiceAt = {};
function voice(id) {
  const now = performance.now();
  if (voiceAt[id] && now - voiceAt[id] < 4000) return;
  voiceAt[id] = now;
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* optional */ }
}
// ---------- scene ----------
const canvas = $('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(TH.sky);
scene.fog = new THREE.FogExp2(new THREE.Color(TH.sky), 0.013);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.5, 220);
const CAM0 = new THREE.Vector3(0, 27, 19);
camera.position.copy(CAM0);
camera.lookAt(0, 0, 1);
scene.add(new THREE.HemisphereLight(0xb8fbff, 0x2a8c96, 0.55));
const key = new THREE.DirectionalLight(0xfff1d0, 1.45);
key.position.set(10, 26, 12); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 70 });
scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffb48a, 1.2);
rim.position.set(-14, 9, -16); scene.add(rim);
let seed = 24681357;
function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.04 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 40 : 62, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.restore(); } }
  return new THREE.CanvasTexture(c);
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);
const BLEACH = new THREE.Color(0xe6efee);
const TINTS = [0xff7a93, 0xff9f68, 0xf472b6, 0xffb86b, 0xc77dff].map((c) => new THREE.Color(c));
// sand floor, ripples, rocks, kelp (static decor)
const water = mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshBasicMaterial({ color: 0x0ea5c9, transparent: true, opacity: 0.12, depthWrite: false, fog: false }), 0, 5, 0); water.rotation.x = -Math.PI / 2; scene.add(water);
const caus = []; for (let i = 0; i < 9; i++) { const q = mesh(new THREE.CircleGeometry(3 + rnd() * 3, 20), new THREE.MeshBasicMaterial({ color: 0xbffcff, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), (rnd() - 0.5) * 50, 0.03, (rnd() - 0.5) * 30); q.rotation.x = -Math.PI / 2; q.userData.ph = rnd() * 6; scene.add(q); caus.push(q); }
const floor = mesh(new THREE.BoxGeometry(64, 1, 42), mat(TH.ground, { roughness: 0.96 }), 0, -0.5, 0);
floor.receiveShadow = true; scene.add(floor);
for (let i = 0; i < 40; i++) { const m = mesh(new THREE.SphereGeometry(1, 10, 6), mat(i % 3 ? TH.ground : '#ead08e', { roughness: 1 }), (rnd() - 0.5) * 60, -0.1, (rnd() - 0.5) * 38); m.scale.set(1.5 + rnd() * 3, 0.14 + rnd() * 0.2, 1 + rnd() * 1.8); m.receiveShadow = true; scene.add(m); }
const kelp = [];
for (let i = 0; i < 44; i++) {
  const side = i % 2 ? 1 : -1, onZ = i % 4 < 2;
  const g = new THREE.Group(), h = 2 + rnd() * 3;
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.18, h, 5), mat(i % 3 ? 0x16a34a : 0x65a30d), 0, h / 2, 0));
  g.add(mesh(new THREE.SphereGeometry(0.28, 6, 5), mat(0x34d399), 0, h, 0));
  g.position.set(onZ ? (rnd() - 0.5) * 56 : side * (HW + 2 + rnd() * 5), 0, onZ ? side * (HD + 2.5 + rnd() * 4) : (rnd() - 0.5) * 36);
  g.userData.ph = rnd() * 6; scene.add(g); kelp.push(g);
}
for (let i = 0; i < 16; i++) {
  const m = mesh(new THREE.DodecahedronGeometry(1.2 + rnd() * 1.6, 0), mat(i % 2 ? 0x5b7f86 : 0x7aa0a6, { roughness: 1 }), (rnd() < 0.5 ? -1 : 1) * (HW + 3 + rnd() * 7), 0.4, (rnd() - 0.5) * 36);
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
}
const NB = 160, bubPos = new Float32Array(NB * 3), bubVel = new Float32Array(NB);
for (let i = 0; i < NB; i++) { bubPos[i * 3] = (rnd() - 0.5) * 50; bubPos[i * 3 + 1] = rnd() * 14; bubPos[i * 3 + 2] = (rnd() - 0.5) * 30; bubVel[i] = 0.5 + rnd() * 1.2; }
const bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ size: 0.35, map: TEX_GLOW, transparent: true, opacity: 0.6, depthWrite: false, color: 0xe0ffff }));
bubbles.frustumCulled = false; scene.add(bubbles);
// ---------- models ----------
const ASSETS = {
  diver: { id: 'human_diver_reef', size: 2.6, loop: ['swim', 'idle'] },
  crab: { id: 'animal_crab_reef', size: 1.5, rx: -Math.PI / 2, loop: ['scuttle', 'idle'], ground: true },
  clownfish: { id: 'animal_clownfish', size: 1.3, loop: ['swim', 'idle'] },
  seahorse: { id: 'animal_seahorse', size: 1.7, rz: Math.PI / 2, loop: ['bob', 'idle'] },
  turtle: { id: 'animal_turtle', size: 1.9, loop: ['walk', 'idle'] },
  dolphin: { id: 'animal_dolphin', size: 3.0, rz: -Math.PI / 2, loop: ['swim', 'idle'] },
  whale: { id: 'animal_whale_baby', size: 3.6, loop: ['swim', 'idle'] },
  chest: { id: 'anim_party_treasure_chest', size: 1.9, loop: ['idle'], ground: true }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function sph(r, c, sx, sy, sz, x, y, z) { const m = mesh(new THREE.SphereGeometry(r, 12, 8), mat(c), x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function fallback(kind) {
  const g = new THREE.Group(), add = (m) => { g.add(m); return m; };
  if (kind === 'diver') {
    add(mesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), mat(0x0ea5e9))).rotation.z = Math.PI / 2; add(sph(0.3, 0xfde68a, 1, 1, 1, 0.85, 0, 0)); add(sph(0.2, 0x67e8f9, 1, 1, 0.7, 0.98, 0.05, 0.2)); add(mesh(new THREE.BoxGeometry(0.5, 0.08, 0.3), mat(0xff7a93), -0.95, -0.1, 0));
  } else if (kind === 'crab') {
    add(sph(0.5, 0xef4444, 1.3, 0.6, 1, 0, 0.3, 0)); [-1, 1].forEach((s) => { add(sph(0.2, 0xf87171, 1, 1, 1, 0.65, 0.4, s * 0.5)); add(mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), mat(0xdc2626), 0, 0.2, s * 0.7)); });
  } else if (kind === 'clownfish') {
    add(sph(0.5, 0xfb923c, 1.3, 0.85, 0.7)); add(mesh(new THREE.ConeGeometry(0.3, 0.5, 6), mat(0xfb923c), -0.75, 0, 0)).rotation.z = Math.PI / 2; add(mesh(new THREE.BoxGeometry(0.08, 0.9, 0.5), mat(0xffffff), 0.1, 0, 0));
  } else if (kind === 'seahorse') {
    add(mesh(new THREE.CapsuleGeometry(0.2, 0.9, 4, 8), mat(0xfde047), 0, 0, 0)).rotation.z = Math.PI / 2; add(sph(0.26, 0xfde047, 1, 1, 1, 0.6, 0.15, 0)); add(sph(0.18, 0xfb923c, 1, 1, 1, -0.6, -0.2, 0));
  } else if (kind === 'turtle') {
    add(sph(0.7, 0x4ade80, 1.2, 0.5, 1)); add(sph(0.25, 0x86efac, 1, 1, 1, 0.9, 0, 0)); [-1, 1].forEach((s) => { add(sph(0.22, 0x86efac, 1.4, 0.4, 0.8, 0.3, -0.1, s * 0.85)); });
  } else if (kind === 'dolphin') {
    add(sph(1, 0x7dd3fc, 1.7, 0.6, 0.6)); add(mesh(new THREE.ConeGeometry(0.2, 0.9, 6), mat(0x7dd3fc), 1.9, 0, 0)).rotation.z = -Math.PI / 2; add(mesh(new THREE.ConeGeometry(0.3, 0.6, 4), mat(0x38bdf8), 0, 0.7, 0)); add(mesh(new THREE.BoxGeometry(0.15, 0.2, 1.1), mat(0x38bdf8), -1.9, 0, 0));
  } else if (kind === 'whale') {
    add(sph(1, 0x93c5fd, 1.4, 0.9, 0.9)); add(sph(0.18, 0x111827, 1, 1, 1, 1.0, 0.25, 0.7)); add(mesh(new THREE.BoxGeometry(0.2, 0.2, 1.8), mat(0x60a5fa), -1.9, 0.2, 0));
  } else if (kind === 'chest') {
    add(mesh(new THREE.BoxGeometry(1.3, 0.7, 0.9), mat(0xb45309), 0, 0.35, 0)); add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 10, 1, false, 0, Math.PI), mat(0x92400e), 0, 0.7, 0)).rotation.z = Math.PI / 2; add(mesh(new THREE.BoxGeometry(0.2, 0.3, 0.95), mat(0xfcd34d), 0.45, 0.75, 0));
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const FB_NAT = { diver: 2.4, crab: 1.5, clownfish: 1.7, seahorse: 1.6, turtle: 2.2, dolphin: 4.2, whale: 4.0, chest: 1.8 };
function newEnt(kind, size) {
  const holder = new THREE.Group(), fb = fallback(kind);
  const sc = size || ASSETS[kind].size;
  fb.scale.setScalar(sc / FB_NAT[kind]);
  holder.add(fb); scene.add(holder);
  const e = { kind, holder, fb, wrap: fb, size: sc, mixer: null, acts: {}, dressed: false };
  users[kind].push(e); dress(e); return e;
}
function pickClip(clips, names) { for (const n of names) { const f = clips.find((c) => c.name.toLowerCase() === n); if (f) return f; } for (const n of names) { const f = clips.find((c) => c.name.toLowerCase().indexOf(n) >= 0); if (f) return f; } return null; }
function dress(e) {
  const A = ASSETS[e.kind], g = tpl[e.kind]; if (!g || e.dressed) return; e.dressed = true;
  try {
    const clone = SkeletonUtils.clone(g.scene);
    clone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = Array.isArray(o.material) ? o.material.map((q) => q.clone()) : o.material.clone(); } });
    const inner = new THREE.Group(); inner.add(clone); inner.rotation.set(A.rx || 0, A.ry || 0, A.rz || 0); inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = e.size / Math.max(sz.x, sz.y, sz.z, 0.001);
    inner.position.sub(c);
    const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
    if (A.ground) wrap.position.y = sz.y * k / 2;
    e.holder.remove(e.fb); e.holder.add(wrap); e.wrap = wrap;
    if (g.animations && g.animations.length) {
      e.mixer = new THREE.AnimationMixer(clone); e.mixer.keep = (e.kind === 'diver' || e.kind === 'crab'); mixers.push(e.mixer);
      const idle = pickClip(g.animations, A.loop), act = pickClip(g.animations, ['activate']);
      if (idle) { e.acts.idle = e.mixer.clipAction(idle); e.acts.idle.play(); }
      if (act) { e.acts.act = e.mixer.clipAction(act); e.acts.act.setLoop(THREE.LoopOnce, 1); e.acts.act.clampWhenFinished = true; }
    }
  } catch (err) { e.dressed = false; }
}
async function loadAll() {
  const loader = new GLTFLoader();
  for (const k of Object.keys(ASSETS)) {
    try { tpl[k] = await loader.loadAsync('./assets/' + ASSETS[k].id + '.glb'); users[k].forEach(dress); } catch (e) { /* procedural fallback stays */ }
  }
}
// ---------- vfx ----------
const FX = [];
for (let i = 0; i < 48; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_STAR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.visible = false; scene.add(sp); FX.push({ o: sp, t: 9, life: 1, vx: 0, vy: 0, vz: 0, sc: 1 });
}
let fxHead = 0;
function burst(x, y, z, color, n, sc) {
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const p = FX[fxHead = (fxHead + 1) % FX.length], a = rnd() * 6.283, s = 1.5 + rnd() * 3;
    p.t = 0; p.life = 0.7 + rnd() * 0.4; p.sc = (sc || 1) * (0.6 + rnd() * 0.8); p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = 1 + rnd() * 3;
    p.o.material.color.copy(c); p.o.position.set(x, y, z); p.o.visible = true;
  }
}
function updFx(dt) {
  FX.forEach((p) => {
    if (!p.o.visible) return; p.t += dt;
    if (p.t >= p.life) { p.o.visible = false; return; }
    const u = p.t / p.life;
    p.o.position.x += p.vx * dt; p.o.position.y += p.vy * dt; p.o.position.z += p.vz * dt; p.vy -= 3 * dt;
    p.o.scale.setScalar(p.sc * (1 - u * 0.6)); p.o.material.opacity = 1 - u * u;
  });
}
const popEls = [];
function pop(txt, x, y, z, color) {
  const v = new THREE.Vector3(x, y, z).project(camera), el = document.createElement('div');
  el.className = 'pop'; el.textContent = txt; el.style.color = color || '#fff';
  el.style.left = ((v.x + 1) * 640) + 'px'; el.style.top = ((1 - v.y) * 360) + 'px';
  $('pops').appendChild(el); popEls.push({ el, t: 0, y0: (1 - v.y) * 360 });
}
function updPops(dt) {
  for (let i = popEls.length - 1; i >= 0; i--) {
    const p = popEls[i]; p.t += dt; p.el.style.top = (p.y0 - p.t * 40) + 'px'; p.el.style.opacity = String(Math.max(0, 1 - p.t / 1.3));
    if (p.t > 1.3) { p.el.remove(); popEls.splice(i, 1); }
  }
}
function setHint(t, secs) { S.hint = t; S.hintT = secs || 3; }
// ---------- level building ----------
const world = new THREE.Group(); scene.add(world);
function clearWorld() {
  while (world.children.length) world.remove(world.children[0]);
  Object.keys(users).forEach((k) => { if (k !== 'diver' && k !== 'crab') users[k] = []; });
  for (let i = mixers.length - 1; i >= 0; i--) if (!mixers[i].keep) mixers.splice(i, 1);
  [diver.ent, crab.ent].forEach((e) => { if (e) world.add(e.holder); });
}
function makeCoral(x, z, b0) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const m = mat(BLEACH.clone(), { roughness: 0.65 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + rnd(), r = 0.35 + rnd() * 1.0, h = 1 + rnd() * 1.4;
    const cn = mesh(new THREE.ConeGeometry(0.34, h, 6), m, Math.cos(a) * r, h / 2, Math.sin(a) * r);
    cn.rotation.z = (rnd() - 0.5) * 0.4; cn.rotation.x = (rnd() - 0.5) * 0.4; cn.castShadow = true; g.add(cn);
    g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), m, Math.cos(a) * r, h, Math.sin(a) * r));
  }
  const dome = mesh(new THREE.SphereGeometry(0.95, 12, 8), m, 0, 0.4, 0); dome.scale.y = 0.8; dome.castShadow = true; g.add(dome);
  world.add(g);
  const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(TH.accent), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ring = mesh(new THREE.RingGeometry(P.sanct_radius - 0.3, P.sanct_radius, 56), rm, x, 0.06, z); ring.rotation.x = -Math.PI / 2; world.add(ring);
  const bar = new THREE.Group(); bar.position.set(x, 3.4, z); world.add(bar);
  const bg = mesh(new THREE.PlaneGeometry(2.4, 0.26).translate(1.2, 0, 0), new THREE.MeshBasicMaterial({ color: 0x06323a, transparent: true, opacity: 0.8, depthTest: false, fog: false }), -1.2, 0, 0);
  const fl = mesh(new THREE.PlaneGeometry(2.4, 0.2).translate(1.2, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(TH.accent), depthTest: false, fog: false }), -1.2, 0, 0.01);
  bg.renderOrder = 10; fl.renderOrder = 11; bar.add(bg); bar.add(fl);
  const c = { x, z, bloom: b0, g, mat: m, ring, rm, bar, fill: fl, count: 0, flash: 0, tint: TINTS[L.corals.length % TINTS.length], done: b0 >= 1, ph: rnd() * 6 };
  L.corals.push(c); return c;
}
function makeGate(d) {
  const g = new THREE.Group(); g.position.set(d[0], 0, d[1]); world.add(g);
  const zone = mesh(new THREE.PlaneGeometry(d[2] * 2, d[3] * 2), new THREE.MeshBasicMaterial({ color: 0xc8fbff, transparent: true, opacity: 0.22, depthWrite: false, fog: false }), 0, 0.05, 0); zone.rotation.x = -Math.PI / 2; g.add(zone);
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.4, 10), mat(0x0e7490, { emissive: new THREE.Color(0x0e7490), emissiveIntensity: 0.5 }), 0, 0.7, 0));
  const arrow = new THREE.Group(); arrow.position.y = 1.9;
  const am = mat(0xfff3b0, { emissive: new THREE.Color(0xffd166), emissiveIntensity: 0.7 });
  arrow.add(mesh(new THREE.BoxGeometry(2, 0.28, 0.45), am, 0.3, 0, 0)); const hd = mesh(new THREE.ConeGeometry(0.6, 1.1, 8), am, 1.7, 0, 0); hd.rotation.z = -Math.PI / 2; arrow.add(hd); g.add(arrow);
  const reach = mesh(new THREE.RingGeometry(P.gate_reach - 0.15, P.gate_reach, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 0.07, 0); reach.rotation.x = -Math.PI / 2; reach.visible = false; g.add(reach);
  const N = 26, arr = new Float32Array(N * 3), pts = [];
  for (let i = 0; i < N; i++) { const px = (rnd() * 2 - 1) * d[2], pz = (rnd() * 2 - 1) * d[3]; arr[i * 3] = px; arr[i * 3 + 1] = 0.5 + rnd() * 1.2; arr[i * 3 + 2] = pz; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pp = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: TEX_GLOW, transparent: true, opacity: 0.85, depthWrite: false, color: 0xc8ffff, blending: THREE.AdditiveBlending })); pp.frustumCulled = false; g.add(pp);
  const ang = Math.atan2(DIRS[d[4]][1], DIRS[d[4]][0]);
  const gt = { cx: d[0], cz: d[1], hx: d[2], hz: d[3], dir: d[4], ang: -ang, g, arrow, reach, arr, N, geo };
  arrow.rotation.y = gt.ang; L.gates.push(gt); return gt;
}
function makeFriend(kind, x, z) {
  const K = P.kinds[kind], e = newEnt(kind, K.size);
  world.add(e.holder);
  const sh = mesh(new THREE.CircleGeometry(K.size * 0.4, 16), new THREE.MeshBasicMaterial({ color: 0x0a5560, transparent: true, opacity: 0.28, depthWrite: false }), x, 0.04, z); sh.rotation.x = -Math.PI / 2; world.add(sh);
  const f = { kind, K, ent: e, shadow: sh, x, z, vx: 0, vz: 0, face: rnd() * 6.283, safe: false, gone: false, coral: null, ang: 0, orbit: 2, ph: rnd() * 6, cur: [0, 0], flash: 0 };
  L.friends.push(f); return f;
}
function loadLevel(i) {
  const D = P.levels[i];
  S.lvl = i; clearWorld();
  L = { def: D, t: 0, timeLeft: D.time, corals: [], gates: [], friends: [], chest: null, sheltered: 0, swept: 0, quota: D.quota, total: D.friends.length, slack: D.friends.length - D.quota, blooms: 0 };
  D.corals.forEach((c) => makeCoral(c[0], c[1], c[2]));
  D.gates.forEach((g) => makeGate(g));
  D.friends.forEach((f) => makeFriend(f[0], f[1], f[2]));
  const ce = newEnt('chest', ASSETS.chest.size); ce.holder.visible = false; world.add(ce.holder);
  L.chest = { x: D.chest[0], z: D.chest[1], at: D.chest[2], state: 'wait', ent: ce, t: 0 };
  L.corals.forEach((c) => { if (c.bloom >= 1) c.count = 0; });
  diver.x = -18; diver.z = 0; diver.vx = diver.vz = 0; crab.x = -16; crab.z = 3; crab.vx = crab.vz = 0;
  if (i > 0) { S.frags = Math.min(P.frag_max, S.frags + 1); }
  S.hintIdx = (i * 2) % P.hints.length;
  setHint('Level ' + (i + 1) + ': ' + D.name + ' - shelter ' + D.quota + ' friends in blooming coral!', 5);
}
function startGame() {
  S.score = 0; S.combo = 0; S.comboT = 0; S.frags = P.frag_start; S.endT = 0; S.phase = 'intro'; S.introT = 0;
  $('end-box').style.display = 'none';
  loadLevel(0);
  setHint('Healthy coral hosts more fish! P1 tends coral, P2 turns currents.', 6);
}
function startPlay() {
  if (S.phase !== 'intro') return;
  S.phase = 'play'; voice('guide_coop_join');
}
// ---------- scoring ----------
function comboMult() { return Math.min(P.combo_max, 1 + Math.floor(S.combo / 2)); }
function award(base, x, z, color) {
  S.combo += 1; S.comboT = P.combo_window;
  const pts = base * comboMult(); S.score += pts;
  pop('+' + pts, x, 2.6, z, color || '#fff');
}
function onBloom(c) {
  c.done = true; L.blooms += 1; c.flash = 1;
  award(P.bloom_points, c.x, c.z, '#ffd1dc'); burst(c.x, 2, c.z, c.tint.getHex(), 18, 1.6); sfx('bloom');
  S.frags = Math.min(P.frag_max, S.frags + P.frag_per_bloom);
  setHint(['A new coral bloomed! Healthy coral hosts more fish.', 'Color is back! Friends will swim over to shelter here.'][L.blooms % 2], 3.5);
}
function onShelter(f, c) {
  f.safe = true; f.coral = c; f.flash = 1; L.sheltered += 1;
  f.ang = Math.atan2(f.z - c.z, f.x - c.x); f.orbit = 1.8 + rnd() * 1.8;
  award(f.K.pts, f.x, f.z, '#a7f3d0'); burst(f.x, 2, f.z, 0xfff3b0, 14, 1.3); sfx('shelter');
  if (L.sheltered === 1) setHint('Sheltered! Fish keep coral clean and make nearby coral heal faster.', 4);
  voice(L.sheltered >= L.quota ? 'guide_celebrate' : 'guide_follow');
}
function onSwept(f) {
  f.gone = true; L.swept += 1; S.combo = 0; S.shake = 0.5; f.ent.holder.visible = false; f.shadow.visible = false;
  pop('Swept away!', clamp(f.x, -HW, HW), 2, clamp(f.z, -HD, HD), '#fecaca'); sfx('swept'); voice('race_bump');
  setHint('Oh no! A friend was swept away. Crab: turn the current!', 3.5);
}
// ---------- input ----------
const pads = [{ x: 0, z: 0, a: false }, { x: 0, z: 0, a: false }];
function pollPads() {
  pads.forEach((p) => { p.x = 0; p.z = 0; p.a = false; });
  try {
    const gp = navigator.getGamepads ? navigator.getGamepads() : []; let n = 0;
    for (let i = 0; i < gp.length; i++) {
      const g = gp[i]; if (!g || !g.connected) continue;
      const p = pads[Math.min(n, 1)]; n++;
      let ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (Math.abs(ax) < 0.2) ax = 0; if (Math.abs(ay) < 0.2) ay = 0;
      const b = (j) => !!(g.buttons[j] && g.buttons[j].pressed);
      if (b(14)) ax -= 1; if (b(15)) ax += 1; if (b(12)) ay -= 1; if (b(13)) ay += 1;
      p.x = clamp(p.x + ax, -1, 1); p.z = clamp(p.z + ay, -1, 1); p.a = p.a || b(0);
    }
  } catch (e) { /* gamepads optional */ }
}
function humanActive(who) { return S.t - lastHuman[who] < 1.5; }
// ---------- AI buddy ----------
function nearestCoral(x, z, pred) { let best = null, bd = 1e9; for (const c of L.corals) { if (pred && !pred(c)) continue; const d = dist(x, z, c.x, c.z); if (d < bd) { bd = d; best = c; } } return best; }
function sanctFor(f) { return nearestCoral(f.x, f.z, (c) => c.bloom >= 1 && c.count < P.sanct_cap) || nearestCoral(f.x, f.z, (c) => c.bloom < 1); }
function steerTo(from, tx, tz, stop) {
  const dx = tx - from.x, dz = tz - from.z, d = Math.hypot(dx, dz);
  if (d < stop) return { x: 0, z: 0 };
  return { x: dx / d, z: dz / d };
}
function aiDiverCmd() {
  const d = diver; let tgt = null, bw = 1e9;
  for (const c of L.corals) {
    if (c.bloom >= 1) continue;
    let w = dist(d.x, d.z, c.x, c.z);
    for (const f of L.friends) if (!f.safe && !f.gone && dist(f.x, f.z, c.x, c.z) < P.sanct_radius + 4) w -= 3;
    if (w < bw) { bw = w; tgt = c; }
  }
  const ch = L.chest;
  if (ch.state === 'ready' && dist(d.x, d.z, ch.x, ch.z) < 14) { const m = steerTo(d, ch.x, ch.z, 0.3); return { x: m.x, z: m.z, act: false }; }
  if (tgt) {
    const dd = dist(d.x, d.z, tgt.x, tgt.z);
    if (dd > P.tend_radius * 0.7) { const m = steerTo(d, tgt.x, tgt.z, 0.2); return { x: m.x, z: m.z, act: false }; }
    return { x: 0, z: 0, act: true };
  }
  let fr = null, fd = 1e9;
  for (const f of L.friends) { if (f.safe || f.gone) continue; const q = dist(d.x, d.z, f.x, f.z); if (q < fd) { fd = q; fr = f; } }
  if (fr) {
    if (fd > 3.2) { const m = steerTo(d, fr.x, fr.z, 0.2); return { x: m.x, z: m.z, act: false }; }
    const c = sanctFor(fr); if (c) { const m = steerTo(d, c.x, c.z, 0.5); return { x: m.x, z: m.z, act: false }; }
  }
  return { x: 0, z: 0, act: false };
}
function bestGateDir(g) {
  const sc = [0, 0, 0, 0]; let n = 0;
  for (const f of L.friends) {
    if (f.safe || f.gone || Math.abs(f.x - g.cx) > g.hx + 1.5 || Math.abs(f.z - g.cz) > g.hz + 1.5) continue;
    const c = sanctFor(f); if (!c) continue;
    const dx = c.x - f.x, dz = c.z - f.z, dl = Math.max(0.01, Math.hypot(dx, dz)); n++;
    for (let k = 0; k < 4; k++) sc[k] += (DIRS[k][0] * dx + DIRS[k][1] * dz) / dl;
  }
  if (!n) return -1;
  let bk = 0; for (let k = 1; k < 4; k++) if (sc[k] > sc[bk]) bk = k;
  return bk;
}
function aiCrabCmd() {
  let need = null, nd = 1e9;
  for (const g of L.gates) {
    const b = bestGateDir(g); if (b < 0 || b === g.dir) continue;
    const dd = dist(crab.x, crab.z, g.cx, g.cz); if (dd < nd) { nd = dd; need = g; }
  }
  if (need) {
    if (nd > P.gate_reach * 0.6) { const m = steerTo(crab, need.cx, need.cz, 0.2); return { x: m.x, z: m.z, act: false }; }
    return { x: 0, z: 0, act: S.cdCrab <= 0 };
  }
  if (S.frags > 0 && L.corals.length < P.coral_cap) {
    let fr = null, fd = 1e9;
    for (const f of L.friends) { if (f.safe || f.gone) continue; const q = dist(crab.x, crab.z, f.x, f.z); if (q < fd) { fd = q; fr = f; } }
    if (fr) {
      const sx = fr.x * 0.8, sz = fr.z * 0.8;
      const ok = !nearestCoral(sx, sz, (c) => dist(sx, sz, c.x, c.z) < P.plant_gap) && !L.gates.some((g) => dist(sx, sz, g.cx, g.cz) < P.gate_reach + 0.5);
      if (ok) { const dd = dist(crab.x, crab.z, sx, sz); if (dd > 0.8) { const m = steerTo(crab, sx, sz, 0.2); return { x: m.x, z: m.z, act: false }; } return { x: 0, z: 0, act: S.cdCrab <= 0 }; }
    }
  }
  const m = steerTo(crab, 0, 6, 1.5); return { x: m.x * 0.5, z: m.z * 0.5, act: false };
}
// ---------- simulation ----------
function currentAt(x, z, ramp) {
  let cx = 0, cz = 0;
  for (const g of L.gates) {
    if (Math.abs(x - g.cx) <= g.hx && Math.abs(z - g.cz) <= g.hz) { cx += DIRS[g.dir][0]; cz += DIRS[g.dir][1]; }
  }
  const s = P.current_strength * ramp;
  return [cx * s, cz * s];
}
function plantCoral() {
  if (S.frags <= 0 || L.corals.length >= P.coral_cap) return false;
  if (nearestCoral(crab.x, crab.z, (c) => dist(crab.x, crab.z, c.x, c.z) < P.plant_gap)) { pop('Too close!', crab.x, 2, crab.z, '#fff'); return false; }
  if (Math.abs(crab.x) > HW - 2 || Math.abs(crab.z) > HD - 1.5) return false;
  S.frags -= 1; const c = makeCoral(crab.x, crab.z, P.plant_bloom);
  burst(c.x, 1, c.z, 0xfff3b0, 10, 1.2); sfx('plant'); pop('Planted!', c.x, 2, c.z, '#d9f99d');
  setHint('You planted a coral fragment! Ask the diver to tend it.', 3);
  return true;
}
function updDiver(dt, c1, ramp) {
  const k = 1 - Math.exp(-P.diver_accel * dt), l = Math.hypot(c1.x, c1.z), s = l > 1 ? 1 / l : 1;
  diver.vx += (c1.x * s * P.diver_speed - diver.vx) * k; diver.vz += (c1.z * s * P.diver_speed - diver.vz) * k;
  const cur = currentAt(diver.x, diver.z, ramp);
  diver.x = clamp(diver.x + (diver.vx + cur[0] * P.diver_current_k) * dt, -HW + 1, HW - 1);
  diver.z = clamp(diver.z + (diver.vz + cur[1] * P.diver_current_k) * dt, -HD + 1, HD - 1);
  if (Math.abs(diver.vx) + Math.abs(diver.vz) > 0.8) { const t = Math.atan2(diver.vz, diver.vx); let dd = t - diver.face; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; diver.face += dd * Math.min(1, dt * 9); }
  diver.tending = false; diver.target = null;
  if (c1.act) {
    const c = nearestCoral(diver.x, diver.z, (q) => q.bloom < 1 && dist(diver.x, diver.z, q.x, q.z) < P.tend_radius);
    if (c) { diver.tending = true; diver.target = c; c.bloom = Math.min(1, c.bloom + P.tend_rate * (1 + P.symb_bonus * c.count) * dt); if (Math.random() < dt * 8) { burst(c.x + (rnd() - 0.5) * 2, 1.4, c.z + (rnd() - 0.5) * 2, c.tint.getHex(), 1, 0.7); sfx('tend'); } if (c.bloom >= 1 && !c.done) onBloom(c); }
  }
  const ch = L.chest;
  if (ch.state === 'ready' && dist(diver.x, diver.z, ch.x, ch.z) < P.chest_radius) {
    ch.state = 'open'; ch.t = 0; S.frags = Math.min(P.frag_max, S.frags + P.chest_frags);
    if (ch.ent.acts.act) { ch.ent.acts.act.reset(); ch.ent.acts.act.play(); }
    award(P.chest_points, ch.x, ch.z, '#fde68a'); burst(ch.x, 1.5, ch.z, 0xfde047, 22, 1.8); sfx('chest'); setHint('Treasure chest! +' + P.chest_frags + ' coral fragments for the crab to plant.', 4);
  }
}
function updCrab(dt, c2, act) {
  const k = 1 - Math.exp(-9 * dt), l = Math.hypot(c2.x, c2.z), s = l > 1 ? 1 / l : 1;
  crab.vx += (c2.x * s * P.crab_speed - crab.vx) * k; crab.vz += (c2.z * s * P.crab_speed - crab.vz) * k;
  crab.x = clamp(crab.x + crab.vx * dt, -HW + 1, HW - 1); crab.z = clamp(crab.z + crab.vz * dt, -HD + 1, HD - 1);
  if (Math.abs(crab.vx) + Math.abs(crab.vz) > 0.8) { const t = Math.atan2(crab.vz, crab.vx); let dd = t - crab.face; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; crab.face += dd * Math.min(1, dt * 9); }
  let g = null, gd = 1e9;
  for (const q of L.gates) { const d = dist(crab.x, crab.z, q.cx, q.cz); if (d < P.gate_reach && d < gd) { gd = d; g = q; } }
  crab.near = g; S.cdCrab = Math.max(0, S.cdCrab - dt);
  const edge = act && !S.act2Prev; S.act2Prev = act;
  if (edge && S.cdCrab <= 0) {
    S.cdCrab = P.act_cd;
    if (g) { g.dir = (g.dir + 1) % 4; sfx('turn'); burst(g.cx, 2, g.cz, 0xffe08a, 8, 1); pop('Current turned', g.cx, 2.8, g.cz, '#fff3b0'); if (!S.turned) { S.turned = true; setHint('Nice! Currents carry food and fish. Point them at a blooming coral.', 3.5); } }
    else plantCoral();
  }
}
function updFriends(dt, ramp) {
  for (const c of L.corals) c.count = 0;
  for (const f of L.friends) if (f.safe && !f.gone) f.coral.count++;
  for (const f of L.friends) {
    if (f.gone) continue;
    if (f.safe) {
      f.ang += dt * (0.5 + 0.1 * (f.ph % 3)); const tx = f.coral.x + Math.cos(f.ang) * f.orbit, tz = f.coral.z + Math.sin(f.ang) * f.orbit, kk = Math.min(1, dt * 3);
      const ox = f.x, oz = f.z; f.x += (tx - f.x) * kk; f.z += (tz - f.z) * kk; f.vx = (f.x - ox) / Math.max(dt, 0.001); f.vz = (f.z - oz) / Math.max(dt, 0.001); f.cur = [0, 0];
      f.flash = Math.max(0, f.flash - dt); continue;
    }
    const sp = f.K.speed; let dx = Math.sin(S.t * 0.7 + f.ph) * P.wander, dz = Math.cos(S.t * 0.9 + f.ph * 1.3) * P.wander;
    const sc = nearestCoral(f.x, f.z, (c) => c.bloom >= 1 && c.count < P.sanct_cap && dist(f.x, f.z, c.x, c.z) < P.seek_radius);
    if (sc) { const d = Math.max(0.01, dist(f.x, f.z, sc.x, sc.z)); dx += (sc.x - f.x) / d * P.seek_pull; dz += (sc.z - f.z) / d * P.seek_pull; }
    const dd = dist(f.x, f.z, diver.x, diver.z);
    if (dd < P.call_radius && dd > 2.4) { dx += (diver.x - f.x) / dd * P.call_pull; dz += (diver.z - f.z) / dd * P.call_pull; }
    if (f.x > HW - 2) dx -= P.wall_push; if (f.x < -HW + 2) dx += P.wall_push; if (f.z > HD - 2) dz -= P.wall_push; if (f.z < -HD + 2) dz += P.wall_push;
    const dl = Math.hypot(dx, dz); if (dl > 1) { dx /= dl; dz /= dl; }
    const kk = 1 - Math.exp(-P.friend_drag * dt); f.vx += (dx * sp - f.vx) * kk; f.vz += (dz * sp - f.vz) * kk;
    f.cur = currentAt(f.x, f.z, ramp); f.cur = [f.cur[0] * f.K.sus, f.cur[1] * f.K.sus];
    f.x += (f.vx + f.cur[0]) * dt; f.z += (f.vz + f.cur[1]) * dt;
    if (Math.abs(f.x) > HW + 1.5 || Math.abs(f.z) > HD + 1.5) { onSwept(f); continue; }
    const c = nearestCoral(f.x, f.z, (q) => q.bloom >= 1 && q.count < P.sanct_cap && dist(f.x, f.z, q.x, q.z) < P.sanct_radius);
    if (c) { c.count++; onShelter(f, c); }
  }
  // symbiosis: friends sheltering at a blooming coral help bleached neighbours heal
  for (const c of L.corals) {
    if (c.bloom >= 1 || c.count > 0) continue;
    let h = 0; for (const o of L.corals) if (o.bloom >= 1 && o.count > 0 && dist(c.x, c.z, o.x, o.z) < P.spread_radius) h += o.count;
    if (h > 0) { c.bloom = Math.min(1, c.bloom + P.spread_rate * h * dt); if (c.bloom >= 1 && !c.done) onBloom(c); }
  }
}
function updChest(dt) {
  const ch = L.chest;
  if (ch.state === 'wait' && L.t >= ch.at) { ch.state = 'ready'; ch.ent.holder.visible = true; ch.ent.holder.position.set(ch.x, 0, ch.z); burst(ch.x, 1.5, ch.z, 0xfde047, 12, 1.4); pop('Treasure!', ch.x, 2.8, ch.z, '#fde68a'); setHint('A treasure chest appeared! Diver, swim over to open it.', 4); }
  else if (ch.state === 'open') { ch.t += dt; if (ch.t > P.chest_stay) { ch.state = 'done'; ch.ent.holder.visible = false; } }
}
function endLevel() {
  S.phase = 'clear'; S.endT = 0;
  const bonus = Math.floor(L.timeLeft) * P.time_bonus + L.corals.filter((c) => c.bloom >= 1).length * P.coral_bonus;
  S.score += bonus; L.bonus = bonus; sfx('clear'); voice('guide_celebrate'); S.shake = 0.3;
  L.friends.forEach((f) => { if (f.safe) burst(f.x, 2, f.z, 0xfff3b0, 4, 1.2); });
  S.best = Math.max(S.best, S.score);
  showEnd(S.lvl === P.levels.length - 1 ? 'win' : 'clear');
}
function endGame(win) {
  S.phase = win ? 'win' : 'lose'; S.endT = 0; S.best = Math.max(S.best, S.score);
  sfx(win ? 'win' : 'lose'); voice(win ? 'guide_party_win' : 'race_behind'); showEnd(win ? 'win' : 'lose');
}
function showEnd(kind) {
  const b = $('end-box'); let h;
  if (kind === 'clear') h = '<h2>Reef Restored!</h2><p>Level ' + (S.lvl + 1) + ': ' + L.def.name + ' complete</p><p>Bonus +' + L.bonus + ' &middot; Score ' + S.score + '</p><p>Next reef coming up...</p>';
  else if (kind === 'win') h = '<h2>Living Reef Saved!</h2><p>All three reefs are blooming and full of friends.</p><p>Score ' + S.score + ' &middot; Best ' + S.best + '</p><p>Press R or Enter to play again</p>';
  else h = '<h2>Reef Needs Another Try</h2><p>' + (L.swept > L.slack ? 'Too many friends were swept away.' : 'Time ran out before enough friends found shelter.') + '</p><p>Score ' + S.score + ' &middot; Best ' + S.best + '</p><p>Press R or Enter to try again</p>';
  b.innerHTML = h; b.style.display = 'block';
}
function update(dt) {
  S.t += dt;
  if (S.hintT > 0) S.hintT -= dt;
  const k = keys;
  const h1 = { x: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), z: (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0), act: !!k.Space };
  const h2 = { x: (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), z: (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0), act: !!k.Enter };
  pollPads();
  h1.x = clamp(h1.x + pads[0].x, -1, 1); h1.z = clamp(h1.z + pads[0].z, -1, 1); h1.act = h1.act || pads[0].a;
  h2.x = clamp(h2.x + pads[1].x, -1, 1); h2.z = clamp(h2.z + pads[1].z, -1, 1); h2.act = h2.act || pads[1].a;
  if (h1.x || h1.z || h1.act) { seen.p1 = true; lastHuman.p1 = S.t; }
  if (h2.x || h2.z || h2.act) { seen.p2 = true; lastHuman.p2 = S.t; }
  if (S.phase === 'intro') { S.introT += dt; if (S.introT > P.intro_auto || h1.x || h1.z || h1.act || h2.x || h2.z || h2.act) startPlay(); }
  if (S.phase !== 'play') {
    S.endT += dt;
    if (S.phase === 'clear' && S.endT > P.clear_pause) { $('end-box').style.display = 'none'; loadLevel(S.lvl + 1); S.phase = 'play'; }
    if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (h1.act || h2.act)) startGame();
    if (S.phase === 'intro' || S.phase === 'play') return;
  }
  let c1 = h1, c2 = h2, role = '';
  if (S.ai && S.phase === 'play') {
    const a1 = !humanActive('p1'), a2 = !humanActive('p2');
    if (a1) { c1 = aiDiverCmd(); role += 'P1 '; }
    if (a2) { c2 = aiCrabCmd(); role += 'P2'; }
    S.aiRole = role.trim() || 'standby';
  }
  const ramp = clamp((L.t - P.current_grace) / P.current_ramp, 0, 1);
  if (S.phase === 'play') {
    L.t += dt; L.timeLeft -= dt;
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
  }
  updDiver(dt, c1, ramp); updCrab(dt, c2, c2.act); updFriends(dt, ramp); updChest(dt);
  if (S.phase === 'play') {
    if (L.sheltered >= L.quota) { if (S.lvl === P.levels.length - 1) { const bonus = Math.floor(L.timeLeft) * P.time_bonus; S.score += bonus; L.bonus = bonus; endGame(true); } else endLevel(); }
    else if (L.swept > L.slack || L.timeLeft <= 0) { L.timeLeft = Math.max(0, L.timeLeft); endGame(false); }
  }
}
// ---------- visuals ----------
const tmpV = new THREE.Vector3();
function faceRot(e, ang, roll) { e.holder.rotation.set(0, -ang, 0); e.wrap.rotation.z = roll || 0; }
function updVisuals(dt) {
  const t = S.t;
  mixers.forEach((m) => m.update(dt));
  // corals
  L.corals.forEach((c) => {
    c.mat.color.copy(BLEACH).lerp(c.tint, clamp(c.bloom, 0, 1));
    c.mat.emissive.copy(c.tint).multiplyScalar(c.bloom >= 1 ? 0.18 + 0.1 * Math.sin(t * 3 + c.ph) + c.flash * 0.5 : c.bloom * 0.06);
    c.flash = Math.max(0, c.flash - dt * 1.5);
    c.g.scale.setScalar(0.78 + 0.32 * clamp(c.bloom, 0, 1) + (c.bloom >= 1 ? 0.03 * Math.sin(t * 2 + c.ph) : 0));
    c.rm.opacity = c.bloom >= 1 ? 0.55 + 0.2 * Math.sin(t * 2.5 + c.ph) : 0;
    const showBar = c.bloom > 0 && c.bloom < 1;
    c.bar.visible = showBar; if (showBar) { c.bar.quaternion.copy(camera.quaternion); c.fill.scale.x = Math.max(0.001, c.bloom); }
  });
  // gates
  L.gates.forEach((g) => {
    const want = -Math.atan2(DIRS[g.dir][1], DIRS[g.dir][0]); let dd = want - g.ang; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283;
    g.ang += dd * Math.min(1, dt * 8); g.arrow.rotation.y = g.ang; g.arrow.position.y = 1.9 + 0.12 * Math.sin(t * 3);
    g.reach.visible = crab.near === g; g.reach.material.opacity = 0.5 + 0.3 * Math.sin(t * 6);
    const sp = (2.2 + P.current_strength) * dt, d = DIRS[g.dir], a = g.arr;
    for (let i = 0; i < g.N; i++) {
      let px = a[i * 3] + d[0] * sp, pz = a[i * 3 + 2] + d[1] * sp;
      if (px > g.hx) px -= g.hx * 2; if (px < -g.hx) px += g.hx * 2; if (pz > g.hz) pz -= g.hz * 2; if (pz < -g.hz) pz += g.hz * 2;
      a[i * 3] = px; a[i * 3 + 2] = pz;
    }
    g.geo.attributes.position.needsUpdate = true;
  });
  // friends
  L.friends.forEach((f) => {
    if (f.gone) return;
    const sp = Math.hypot(f.vx + f.cur[0], f.vz + f.cur[1]);
    if (sp > 0.3) { const tgt = Math.atan2(f.vz + f.cur[1], f.vx + f.cur[0]); let dd = tgt - f.face; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; f.face += dd * Math.min(1, dt * 6); }
    const bob = Math.sin(t * 2.2 + f.ph) * 0.15, pulse = f.flash > 0 ? 1 + 0.25 * f.flash : 1;
    f.ent.holder.position.set(f.x, f.K.y + bob, f.z); f.ent.holder.scale.setScalar(pulse);
    faceRot(f.ent, f.face, Math.sin(t * 5 + f.ph) * 0.08 * Math.min(1, sp / 2));
    f.shadow.position.set(f.x, 0.04, f.z);
  });
  // diver, crab, chest
  if (!diver.ent) { diver.ent = newEnt('diver'); crab.ent = newEnt('crab'); world.add(diver.ent.holder); world.add(crab.ent.holder); }
  diver.ent.holder.position.set(diver.x, 1.5 + Math.sin(t * 2.4) * 0.12, diver.z);
  faceRot(diver.ent, diver.face, diver.tending ? Math.sin(t * 14) * 0.12 : 0);
  crab.ent.holder.position.set(crab.x, 0, crab.z); faceRot(crab.ent, crab.face, Math.sin(t * 12) * 0.06 * Math.min(1, Math.hypot(crab.vx, crab.vz) / 3));
  const ch = L.chest; if (ch.ent.holder.visible) { ch.ent.holder.position.set(ch.x, 0, ch.z); ch.ent.holder.rotation.y = Math.sin(t) * 0.2; if (ch.state === 'ready') ch.ent.holder.position.y = 0.15 + 0.12 * Math.abs(Math.sin(t * 3)); }
  // ambient
  caus.forEach((q) => { q.scale.setScalar(1 + 0.25 * Math.sin(t * 0.8 + q.userData.ph)); q.position.x += Math.sin(t * 0.3 + q.userData.ph) * dt * 0.8; });
  kelp.forEach((k) => { k.rotation.z = Math.sin(t * 0.9 + k.userData.ph) * 0.12; });
  for (let i = 0; i < NB; i++) { bubPos[i * 3 + 1] += bubVel[i] * dt; if (bubPos[i * 3 + 1] > 14) { bubPos[i * 3 + 1] = 0; bubPos[i * 3] = (rnd() - 0.5) * 50; bubPos[i * 3 + 2] = (rnd() - 0.5) * 30; } }
  bubGeo.attributes.position.needsUpdate = true;
  S.shake = Math.max(0, S.shake - dt);
  camera.position.set(CAM0.x + (S.shake > 0 ? (Math.random() - 0.5) * S.shake * 0.8 : 0), CAM0.y, CAM0.z + (S.shake > 0 ? (Math.random() - 0.5) * S.shake * 0.6 : 0));
  camera.lookAt(0, 0, 1);
  updFx(dt); updPops(dt);
}
let hudT = 0;
function updHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const bl = L.corals.filter((c) => c.bloom >= 1).length;
  $('hud-tl').innerHTML = '<b>REEF CARETAKERS</b><br>Level ' + (S.lvl + 1) + ': ' + L.def.name + '<br>Sheltered ' + L.sheltered + ' / ' + L.quota + '<br>Coral ' + bl + ' / ' + L.corals.length + ' blooming';
  const tl = Math.max(0, Math.ceil(L.timeLeft)), mm = Math.floor(tl / 60), ss = tl % 60;
  $('score-box').innerHTML = '<b>SCORE ' + S.score + '</b><br>Combo x' + comboMult() + (S.combo > 0 ? ' (' + S.combo + ')' : '') + '<br>Lost ' + L.swept + ' / ' + (L.slack + 1) + ' &middot; Time ' + mm + ':' + (ss < 10 ? '0' : '') + ss;
  $('sub-box').innerHTML = 'P1 diver: W A S D swim, hold Space tend coral &nbsp;|&nbsp; P2 crab: Arrows move, Enter turns current / plants coral &nbsp;|&nbsp; Fragments ' + S.frags + ' &nbsp;|&nbsp; AI buddy ' + (S.ai ? 'ON (' + S.aiRole + ')' : 'off') + ' [Tab] &nbsp;|&nbsp; R reset';
  let h = S.hint;
  if (S.hintT <= 0 || !h) { h = P.hints[Math.floor(S.t / 9 + S.hintIdx) % P.hints.length]; }
  if (S.phase === 'intro') h = 'Press any key to dive in! ' + P.hints[0];
  $('hint-box').textContent = h;
}
// ---------- boot ----------
const LOOP = { last: performance.now() };
const SIMX = Math.max(1, Math.min(20, Number(new URLSearchParams(location.search).get('simx')) || 1));
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - LOOP.last) / 1000)); LOOP.last = now;
  for (let i = 0; i < SIMX; i++) update(dt);
  updVisuals(dt); updHud(dt);
  renderer.render(scene, camera);
}
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'Tab') { if (!e.repeat) { S.ai = !S.ai; S.aiRole = S.ai ? 'P1 P2' : 'off'; setHint('AI buddy ' + (S.ai ? 'ON: it plays whoever is missing' : 'off'), 2.5); } return; }
  if (e.code === 'KeyR') { startGame(); return; }
  if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (e.code === 'Enter' || e.code === 'Space')) { startGame(); return; }
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });
window.addEventListener('beforeunload', () => { try { renderer.dispose(); } catch (e) { /* ignore */ } });
startGame();
updVisuals(0.016);
loadAll();
requestAnimationFrame(frame);
