// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Dino Brush & Crane - co-op paleontology dig. P1 scans + brushes, P2 cranes bones to the plinth.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const CFG = {"id":"fossil_dig_expedition","title":"Dino Brush & Crane","genre":"fossil_dig_expedition","tagline":"Scan, brush and crane glowing amber bones onto the plinth to wake a baby dino crew!","theme":{"sky":"#fdba74","ground":"#d6a756","accent":"#fbbf24"},"params":{"cols":9,"rows":6,"tile":2,"brushHits":3,"brushCooldown":0.2,"scanCooldown":1.6,"scanRadius":3.5,"scanGlow":5,"scanSpeed":9,"p1Speed":6.2,"p2Speed":6.8,"carrySlow":0.8,"pickupRange":1.9,"depositRange":3.7,"comboWindow":7,"comboMax":5,"comboStep":0.5,"brushPts":5,"uncoverPts":50,"bonePts":100,"completePts":500,"timePts":10,"slideWarn":2,"celebrate":4.5,"aiIdle":2.5,"digs":[{"name":"Baby T-Rex Gulch","bones":4,"time":90,"slide":0,"companion":"anim_baby_trex"},{"name":"Triceratops Ridge","bones":4,"time":85,"slide":0,"companion":"dino_triceratops"},{"name":"Stegosaurus Flats","bones":5,"time":90,"slide":18,"companion":"dino_stegosaurus"},{"name":"Brachiosaurus Basin","bones":5,"time":85,"slide":13,"companion":"dino_brachiosaurus"},{"name":"Ankylosaurus Canyon","bones":6,"time":95,"slide":10,"companion":"dino_ankylosaurus"}]}};
const P = CFG.params, TH = CFG.theme, NDIG = P.digs.length;
const PL = { x: 0, z: -10.5 };
const WB = { x0: -11, x1: 11, z0: -12.6, z1: 7.8 };
const GX0 = -P.cols * P.tile / 2, GZ0 = -P.rows * P.tile / 2;
const P1K = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'];
const P2K = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
const keys = {}, just = {};
const nowS = () => G.t; // simulation clock (stays consistent when frames are slow or sped up)

const G = {
  state: 'play', stateT: 0, score: 0, combo: 0, comboT: 0, comboBest: 0, dig: 0, digStartScore: 0,
  timeLeft: 0, need: 0, placed: 0, t: 0, toast: '', toastT: 0, slideT: 0, retries: 0, frames: 0,
  aiOn: true, aiTouched: false, aiTgt: -1, aiArrive: -1, bornAt: 0, gesture: false, greeted: false,
  lastIn: { p1: -99, p2: -99 }, seen: { p1: false, p2: false },
  p1: { x: -2, z: 6.8, face: 0, moving: false, brushCd: 0, scanCd: 0, scoutT: 0 },
  p2: { x: 3, z: -7, face: 0, moving: false, carry: -1 },
  tiles: [], bones: [], comps: [],
};

function noteSide(s) { const k = s === 0 ? 'p1' : 'p2'; G.seen[k] = true; G.lastIn[k] = nowS(); }
function pressKey(code) {
  if (!keys[code]) just[code] = true;
  keys[code] = true;
  if (P1K.indexOf(code) >= 0) noteSide(0); else if (P2K.indexOf(code) >= 0) noteSide(1);
}
function snapshot() {
  let exposed = 0, cleared = 0;
  for (const b of G.bones) if (b.state === 'exposed') exposed++;
  for (const t of G.tiles) if (t.depth <= 0) cleared++;
  return {
    game_id: CFG.id, genre: CFG.genre, state: G.state, stage: G.dig + 1, stages: NDIG, dig_name: P.digs[G.dig] ? P.digs[G.dig].name : '',
    score: G.score, combo: G.combo, best_combo: G.comboBest, time_left: Math.round(G.timeLeft * 10) / 10,
    bones_needed: G.need, bones_placed: G.placed, bones_exposed: exposed, tiles_cleared: cleared,
    companions: G.comps.filter((c) => c.active).length,
    ai: { on: G.aiOn, side: aiLabelSide() },
    p1: { x: +G.p1.x.toFixed(2), z: +G.p1.z.toFixed(2) },
    p2: { x: +G.p2.x.toFixed(2), z: +G.p2.z.toFixed(2), carrying: G.p2.carry >= 0 },
    frames: G.frames,
  };
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: CFG.id,
  genre: CFG.genre,
  getState: () => { try { return snapshot(); } catch (e) { return { game_id: CFG.id, genre: CFG.genre, error: true }; } },
  sendKey: (code, holdMs) => {
    try {
      const c = String(code);
      pressKey(c);
      setTimeout(() => { keys[c] = false; }, holdMs == null ? 120 : Math.max(0, +holdMs || 0));
      return true;
    } catch (e) { return false; }
  },
});

// ---------------------------------------------------------------- helpers
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

// ---------------------------------------------------------------- audio
let AC = null;
function ac() {
  try {
    if (!G.gesture) return null;
    if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); }
    if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
  } catch (e) { AC = null; }
  return AC;
}
function tone(f0, f1, dur, type, vol, delay) {
  try {
    const c = ac(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1 || f0), t + dur);
    g.gain.setValueAtTime(vol || 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.03);
  } catch (e) { /* audio is optional */ }
}
function noise(dur, vol, fc) {
  try {
    const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc || 1800;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start();
  } catch (e) { /* audio is optional */ }
}
function sfx(kind, k) {
  if (kind === 'brush') { noise(0.09, 0.22, 1400 + (k || 0) * 2200); tone(180 + (k || 0) * 260, 120, 0.06, 'triangle', 0.08); }
  else if (kind === 'scan') { tone(300, 1100, 0.5, 'sine', 0.12); tone(600, 1500, 0.4, 'sine', 0.05, 0.08); }
  else if (kind === 'find') { tone(660, 660, 0.1, 'square', 0.09); tone(880, 880, 0.1, 'square', 0.09, 0.09); tone(1320, 1320, 0.2, 'square', 0.09, 0.18); }
  else if (kind === 'clear') { tone(240, 160, 0.08, 'triangle', 0.08); }
  else if (kind === 'dull') { tone(110, 90, 0.06, 'square', 0.05); }
  else if (kind === 'pickup') { tone(420, 760, 0.12, 'triangle', 0.14); }
  else if (kind === 'drop') { tone(300, 140, 0.14, 'triangle', 0.12); }
  else if (kind === 'place') { tone(520, 520, 0.1, 'square', 0.1); tone(780, 780, 0.14, 'square', 0.1, 0.09); }
  else if (kind === 'combo') { tone(880, 1760, 0.3, 'triangle', 0.12); tone(1174, 2093, 0.3, 'sine', 0.08, 0.1); }
  else if (kind === 'complete') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.22, 'square', 0.1, i * 0.1)); }
  else if (kind === 'lose') { tone(300, 80, 0.8, 'sawtooth', 0.12); }
  else if (kind === 'tick') { tone(900, 900, 0.05, 'square', 0.07); }
  else if (kind === 'rumble') { noise(0.5, 0.25, 220); }
  else if (kind === 'win') { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, 0.2, 'square', 0.1, i * 0.12)); }
}
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* optional */ } }
function say(id) { if (G.gesture) voice(id); }

// ---------------------------------------------------------------- renderer / scene
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(TH.sky);
scene.fog = new THREE.Fog(TH.sky, 40, 100);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.1, 300);
camera.position.set(0, 18.5, 14.6);
camera.lookAt(0, 0, -2.4);

const keyLight = new THREE.DirectionalLight(0xffe0b0, 2.7);
keyLight.position.set(-11, 19, 9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
Object.assign(keyLight.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);
scene.add(new THREE.HemisphereLight(0xbcd6ff, 0xd6a756, 0.95));
const rimLight = new THREE.DirectionalLight(0xffa860, 1.5);
rimLight.position.set(9, 7, -20);
scene.add(rimLight);

function stdMat(color, rough, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color), roughness: rough == null ? 0.9 : rough }, extra || {})); }
function addMesh(parent, geo, mat, x, y, z, cast) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = cast !== false; m.receiveShadow = true; parent.add(m); return m; }

// ---------------------------------------------------------------- textures + VFX pools
function makeTex(draw) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = makeTex((g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
const starTex = makeTex((g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 40);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.translate(64, 64);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    const l = g.createLinearGradient(0, 0, 62, 0);
    l.addColorStop(0, 'rgba(255,255,255,0.95)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = l; g.fillRect(0, -(i % 2 ? 2 : 4), 62, i % 2 ? 4 : 8);
  }
});
const FX = { rings: [], stars: [], sparks: [], chips: [], pops: [] };
const ringGeo = new THREE.RingGeometry(0.9, 1.0, 64); ringGeo.rotateX(-Math.PI / 2);
for (let i = 0; i < 28; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(ringGeo, mat); m.visible = false; scene.add(m);
  FX.rings.push({ m, mat, life: 0, max: 1, r0: 1, r1: 2, op: 0.9 });
}
for (let i = 0; i < 16; i++) {
  const mat = new THREE.SpriteMaterial({ map: starTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const s = new THREE.Sprite(mat); s.visible = false; scene.add(s);
  FX.stars.push({ s, mat, life: 0, max: 1, size: 3, spin: 0 });
}
for (let i = 0; i < 90; i++) {
  const mat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const s = new THREE.Sprite(mat); s.visible = false; scene.add(s);
  FX.sparks.push({ s, mat, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 0.3 });
}
const chipGeo = new THREE.BoxGeometry(0.16, 0.12, 0.16);
const chipMat = stdMat(TH.ground, 1);
for (let i = 0; i < 48; i++) {
  const m = new THREE.Mesh(chipGeo, chipMat); m.visible = false; scene.add(m);
  FX.chips.push({ m, life: 0, vx: 0, vy: 0, vz: 0 });
}
let fxCursor = 0;
function fxRing(x, y, z, color, r0, r1, life, op) {
  const r = FX.rings[fxCursor++ % FX.rings.length];
  r.life = r.max = life; r.r0 = r0; r.r1 = r1; r.op = op == null ? 0.9 : op;
  r.mat.color.set(color); r.m.position.set(x, y, z); r.m.visible = true; r.m.scale.setScalar(r0);
}
function fxStar(x, y, z, color, size, life) {
  const s = FX.stars[fxCursor++ % FX.stars.length];
  s.life = s.max = life; s.size = size; s.mat.color.set(color); s.s.position.set(x, y, z); s.s.visible = true; s.s.scale.setScalar(size * 0.3);
}
function fxSparks(x, y, z, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const s = FX.sparks[fxCursor++ % FX.sparks.length];
    const a = Math.random() * Math.PI * 2, e = Math.random() * 0.9 + 0.1;
    s.life = s.max = 0.5 + Math.random() * 0.6; s.size = 0.25 + Math.random() * 0.3;
    s.vx = Math.cos(a) * speed * e; s.vz = Math.sin(a) * speed * e; s.vy = speed * (0.5 + Math.random());
    s.mat.color.set(color); s.s.position.set(x, y, z); s.s.visible = true; s.s.scale.setScalar(s.size);
  }
}
function fxBurst(x, y, z, color, big) {
  fxStar(x, y + 0.4, z, color, big ? 6 : 3.2, big ? 0.9 : 0.6);
  fxRing(x, y + 0.08, z, color, 0.4, big ? 6.5 : 3.2, big ? 0.9 : 0.6);
  fxSparks(x, y + 0.4, z, color, big ? 26 : 12, big ? 6 : 3.5);
}
function fxChips(x, z, n) {
  for (let i = 0; i < n; i++) {
    const c = FX.chips[fxCursor++ % FX.chips.length];
    c.life = 0.6 + Math.random() * 0.3; c.vx = (Math.random() - 0.5) * 3; c.vz = (Math.random() - 0.5) * 3; c.vy = 2 + Math.random() * 2;
    c.m.position.set(x + (Math.random() - 0.5) * 0.8, 0.5, z + (Math.random() - 0.5) * 0.8); c.m.visible = true;
  }
}
function makeTextSprite(text, color, scale) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 34px Trebuchet MS, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7; g.strokeStyle = 'rgba(40,20,0,0.9)'; g.strokeText(text, 128, 34); g.fillStyle = color; g.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false });
  const s = new THREE.Sprite(mat); s.scale.set(scale * 4, scale, 1); s.renderOrder = 20; return s;
}
function fxPop(text, x, y, z, color) {
  const s = makeTextSprite(text, color || '#fff3c4', 0.8);
  s.position.set(x, y, z); scene.add(s); FX.pops.push({ s, life: 1.3 });
}
function updateFx(dt) {
  for (const r of FX.rings) {
    if (r.life <= 0) continue;
    r.life -= dt; const t = clamp(1 - r.life / r.max, 0, 1), e = 1 - (1 - t) * (1 - t);
    r.m.scale.setScalar(lerp(r.r0, r.r1, e)); r.mat.opacity = (1 - t) * r.op;
    if (r.life <= 0) { r.m.visible = false; r.mat.opacity = 0; }
  }
  for (const s of FX.stars) {
    if (s.life <= 0) continue;
    s.life -= dt; const t = clamp(1 - s.life / s.max, 0, 1);
    s.s.scale.setScalar(s.size * (0.3 + 0.9 * Math.sqrt(t))); s.mat.opacity = (1 - t); s.mat.rotation += dt * 1.5;
    if (s.life <= 0) { s.s.visible = false; s.mat.opacity = 0; }
  }
  for (const s of FX.sparks) {
    if (s.life <= 0) continue;
    s.life -= dt; s.vy -= 7 * dt;
    s.s.position.x += s.vx * dt; s.s.position.y = Math.max(0.1, s.s.position.y + s.vy * dt); s.s.position.z += s.vz * dt;
    s.mat.opacity = clamp(s.life / s.max, 0, 1); s.s.scale.setScalar(s.size * (0.5 + s.life / s.max));
    if (s.life <= 0) { s.s.visible = false; s.mat.opacity = 0; }
  }
  for (const c of FX.chips) {
    if (c.life <= 0) continue;
    c.life -= dt; c.vy -= 12 * dt;
    c.m.position.x += c.vx * dt; c.m.position.z += c.vz * dt; c.m.position.y = Math.max(0.06, c.m.position.y + c.vy * dt);
    c.m.rotation.x += dt * 6; c.m.rotation.z += dt * 5;
    if (c.life <= 0) c.m.visible = false;
  }
  for (let i = FX.pops.length - 1; i >= 0; i--) {
    const p = FX.pops[i]; p.life -= dt; p.s.position.y += dt * 1.4; p.s.material.opacity = clamp(p.life / 0.5, 0, 1);
    if (p.life <= 0) { scene.remove(p.s); p.s.material.map.dispose(); p.s.material.dispose(); FX.pops.splice(i, 1); }
  }
}
function disposeFx() {
  try {
    ringGeo.dispose(); chipGeo.dispose(); glowTex.dispose(); starTex.dispose();
    for (const r of FX.rings) r.mat.dispose();
    for (const s of FX.stars) s.mat.dispose();
    for (const s of FX.sparks) s.mat.dispose();
    renderer.dispose();
  } catch (e) { /* page is closing */ }
}
window.addEventListener('pagehide', disposeFx);

// ---------------------------------------------------------------- world
const sandCols = [new THREE.Color('#e3b868'), new THREE.Color('#dcae5c')];
const clearedCol = new THREE.Color('#a87a36');
const warmCol = new THREE.Color(TH.accent).lerp(new THREE.Color('#ff7a00'), 0.6);
const coldCol = new THREE.Color('#3b6bff');
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), stdMat(TH.ground, 1));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// subtle dune patches
for (let i = 0; i < 14; i++) {
  const r = mulberry(40 + i);
  const d = new THREE.Mesh(new THREE.CircleGeometry(3 + r() * 5, 24), stdMat(r() > 0.5 ? '#e0b665' : '#c99b49', 1));
  d.rotation.x = -Math.PI / 2; d.position.set((r() - 0.5) * 70, 0.01 + i * 0.0006, -4 + (r() - 0.5) * 50); d.receiveShadow = true; scene.add(d);
}
const woodMat = stdMat('#6b4423', 0.8);
function beam(x, z, w, d) { addMesh(scene, new THREE.BoxGeometry(w, 0.5, d), woodMat, x, 0.25, z); }
const gw = P.cols * P.tile, gd = P.rows * P.tile;
beam(0, GZ0 - 0.25, gw + 1, 0.5); beam(0, -GZ0 + 0.25, gw + 1, 0.5); beam(GX0 - 0.25, 0, 0.5, gd); beam(-GX0 + 0.25, 0, 0.5, gd);
const tileGeo = new THREE.BoxGeometry(P.tile * 0.95, 1, P.tile * 0.95); tileGeo.translate(0, 0.5, 0);
const tileH = (d) => (d <= 0 ? 0.07 : 0.1 + d * 0.14);
for (let r = 0; r < P.rows; r++) {
  for (let c = 0; c < P.cols; c++) {
    const mat = stdMat(sandCols[(c + r) % 2], 0.95);
    const mesh = new THREE.Mesh(tileGeo, mat); mesh.castShadow = false; mesh.receiveShadow = true;
    const x = GX0 + (c + 0.5) * P.tile, z = GZ0 + (r + 0.5) * P.tile;
    mesh.position.set(x, 0, z); scene.add(mesh);
    G.tiles.push({ c, r, x, z, depth: P.brushHits, bone: -1, mesh, mat, glow: 0, w: 0, pendOn: false, pend: 0, pendW: 0, shake: 0, h: tileH(P.brushHits) });
  }
}
// decor: rocks, cacti, mesas
function addRock(x, z, s, seed) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), stdMat(hash2(seed, 1) > 0.5 ? '#b9824a' : '#a06a3c', 1)); m.scale.set(s * 1.2, s * 0.8, s); m.position.set(x, s * 0.4, z); m.rotation.y = seed; m.castShadow = true; m.receiveShadow = true; scene.add(m); }
function addCactus(x, z, s) {
  const g = new THREE.Group(), m = stdMat('#4d9a52', 0.8);
  addMesh(g, new THREE.CylinderGeometry(0.28 * s, 0.32 * s, 2.2 * s, 10), m, 0, 1.1 * s, 0);
  addMesh(g, new THREE.CylinderGeometry(0.16 * s, 0.18 * s, 0.9 * s, 8), m, 0.5 * s, 1.3 * s, 0);
  addMesh(g, new THREE.CylinderGeometry(0.16 * s, 0.18 * s, 0.7 * s, 8), m, -0.45 * s, 1.0 * s, 0);
  g.position.set(x, 0, z); scene.add(g);
}
for (let i = 0; i < 16; i++) {
  const r = mulberry(900 + i); const side = r() > 0.5 ? 1 : -1;
  addRock(side * (13 + r() * 10), -14 + r() * 26, 0.6 + r() * 1.2, i + 3);
  if (i % 2 === 0) addCactus(side * (13.5 + r() * 9), -12 + r() * 24, 0.9 + r() * 0.6);
}
for (let i = 0; i < 6; i++) {
  const r = mulberry(300 + i); const w = 8 + r() * 10, h = 6 + r() * 8;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), stdMat(i % 2 ? '#c2703a' : '#b4602f', 1));
  m.position.set(-46 + i * 18 + r() * 5, h / 2 - 0.2, -48 - r() * 10); scene.add(m);
}
const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd9a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sun.scale.set(34, 34, 1); sun.position.set(-26, 26, -70); scene.add(sun);
// exhibit plinth
const plinth = new THREE.Group(); plinth.position.set(PL.x, 0, PL.z); scene.add(plinth);
addMesh(plinth, new THREE.CylinderGeometry(2.2, 2.4, 0.5, 40), stdMat('#e7d5b0', 0.7), 0, 0.25, 0);
addMesh(plinth, new THREE.CylinderGeometry(1.95, 2.1, 0.12, 40), stdMat('#caa968', 0.6), 0, 0.56, 0);
const plinthGlow = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.3, 48), new THREE.MeshBasicMaterial({ color: TH.accent, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
plinthGlow.rotation.x = -Math.PI / 2; plinthGlow.position.set(PL.x, 0.04, PL.z); scene.add(plinthGlow);
const signSprite = makeTextSprite('EXHIBIT', '#fbbf24', 0.9); signSprite.position.set(PL.x, 3.6, PL.z - 0.5); scene.add(signSprite);
const slots = [];
for (let i = 0; i < 6; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); slots.push(m);
}
const slotPos = (i, n) => ({ x: PL.x + (i - (n - 1) / 2) * 0.62, y: 0.72, z: PL.z + 0.2 });
// tile cursor + foot ring
const cursor = new THREE.Group(); scene.add(cursor);
const curMat = new THREE.MeshBasicMaterial({ color: TH.accent, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
for (const s of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(s[0] ? 0.09 : P.tile * 0.98, 0.06, s[1] ? 0.09 : P.tile * 0.98), curMat);
  m.position.set(s[0] * P.tile * 0.49, 0, s[1] * P.tile * 0.49); cursor.add(m);
}
const footGeo = new THREE.RingGeometry(0.85, 1.0, 40); footGeo.rotateX(-Math.PI / 2);
const footRing = new THREE.Mesh(footGeo, new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
scene.add(footRing);

// ---------------------------------------------------------------- bones
const boneMat = stdMat('#fff0c0', 0.5, { emissive: new THREE.Color(TH.accent), emissiveIntensity: 0.85 });
function makeBoneMesh(kind) {
  const g = new THREE.Group();
  if (kind === 0) { addMesh(g, new THREE.BoxGeometry(0.55, 0.38, 0.62), boneMat, 0, 0, 0); addMesh(g, new THREE.BoxGeometry(0.5, 0.14, 0.4), boneMat, 0, -0.24, 0.12); }
  else if (kind === 1) { const c = addMesh(g, new THREE.CapsuleGeometry(0.1, 0.7, 4, 8), boneMat, 0, 0, 0); c.rotation.z = Math.PI / 2; addMesh(g, new THREE.SphereGeometry(0.17, 10, 8), boneMat, -0.5, 0.05, 0); addMesh(g, new THREE.SphereGeometry(0.17, 10, 8), boneMat, 0.5, -0.05, 0); }
  else if (kind === 2) { const t = addMesh(g, new THREE.TorusGeometry(0.34, 0.07, 8, 16, Math.PI), boneMat, 0, -0.1, 0); t.rotation.z = 0; }
  else if (kind === 3) { for (let i = 0; i < 4; i++) addMesh(g, new THREE.SphereGeometry(0.15, 10, 8), boneMat, -0.45 + i * 0.3, 0, 0); const c = addMesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), boneMat, 0, 0, 0); c.rotation.z = Math.PI / 2; }
  else if (kind === 4) { const c = addMesh(g, new THREE.ConeGeometry(0.17, 0.65, 10), boneMat, 0, 0, 0); c.rotation.z = -Math.PI / 2; }
  else { const c = addMesh(g, new THREE.CylinderGeometry(0.05, 0.17, 0.95, 10), boneMat, 0, 0, 0); c.rotation.z = Math.PI / 2; }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc43a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  gl.scale.set(2.2, 2.2, 1); gl.name = 'glow'; g.add(gl);
  return g;
}
function clearBones() {
  for (const b of G.bones) { scene.remove(b.mesh); const gl = b.mesh.getObjectByName('glow'); if (gl) gl.material.dispose(); b.mesh.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
  G.bones = [];
}

// ---------------------------------------------------------------- actors (procedural fallback first, GLB swapped in later)
const SPEC = {
  anim_baby_trex: { kind: 'dino', h: 1.9, c1: '#4ade80', c2: '#166534', cheer: ['wave', 'jump'] },
  dino_triceratops: { kind: 'dino', h: 1.5, c1: '#60a5fa', c2: '#1e3a8a', horns: true, cheer: ['charge'] },
  dino_stegosaurus: { kind: 'dino', h: 1.6, c1: '#f472b6', c2: '#9d174d', plates: true, cheer: [] },
  dino_brachiosaurus: { kind: 'dino', h: 2.1, c1: '#a78bfa', c2: '#5b21b6', neck: true, cheer: ['eat'] },
  dino_ankylosaurus: { kind: 'dino', h: 1.2, c1: '#fb923c', c2: '#9a3412', cheer: [] },
  human_explorer_safari: { kind: 'human', h: 2.3, c1: '#d6b370', c2: '#7c5a22', cheer: [] },
  anim_hero_adventurer: { kind: 'human', h: 2.3, c1: '#f97316', c2: '#7c2d12', cheer: [] },
  party_trophy_cup: { kind: 'trophy', h: 2.0, c1: '#fbbf24', c2: '#b45309', cheer: [] },
};
function buildFallback(sp) {
  const g = new THREE.Group(), m1 = stdMat(sp.c1, 0.7), m2 = stdMat(sp.c2, 0.8), h = sp.h;
  if (sp.kind === 'human') {
    const body = addMesh(g, new THREE.CapsuleGeometry(h * 0.17, h * 0.4, 4, 10), m1, 0, h * 0.42, 0);
    addMesh(g, new THREE.SphereGeometry(h * 0.14, 14, 12), stdMat('#f1c79a', 0.8), 0, h * 0.84, 0);
    addMesh(g, new THREE.CylinderGeometry(h * 0.2, h * 0.2, 0.06, 14), m2, 0, h * 0.95, 0);
    addMesh(g, new THREE.CylinderGeometry(h * 0.11, h * 0.13, 0.12, 14), m2, 0, h * 0.99, 0);
    body.scale.z = 0.85;
  } else if (sp.kind === 'trophy') {
    const gold = stdMat(sp.c1, 0.25, { metalness: 0.85 });
    addMesh(g, new THREE.CylinderGeometry(0.55, 0.3, h * 0.45, 20), gold, 0, h * 0.62, 0);
    addMesh(g, new THREE.CylinderGeometry(0.12, 0.12, h * 0.25, 10), gold, 0, h * 0.3, 0);
    addMesh(g, new THREE.CylinderGeometry(0.45, 0.5, h * 0.1, 16), m2, 0, h * 0.06, 0);
    const t1 = addMesh(g, new THREE.TorusGeometry(0.3, 0.06, 8, 16), gold, 0.62, h * 0.66, 0), t2 = addMesh(g, new THREE.TorusGeometry(0.3, 0.06, 8, 16), gold, -0.62, h * 0.66, 0);
    t1.rotation.y = 0; t2.rotation.y = 0;
  } else {
    const inner = new THREE.Group(); inner.rotation.y = -Math.PI / 2; g.add(inner);
    const body = addMesh(inner, new THREE.SphereGeometry(1, 16, 12), m1, 0, h * 0.5, 0); body.scale.set(h * 0.62, h * 0.36, h * 0.4);
    const headY = sp.neck ? h * 0.95 : h * 0.62;
    if (sp.neck) { const n = addMesh(inner, new THREE.CylinderGeometry(h * 0.09, h * 0.14, h * 0.6, 10), m1, h * 0.5, h * 0.72, 0); n.rotation.z = -0.35; }
    addMesh(inner, new THREE.SphereGeometry(h * 0.17, 12, 10), m1, h * (sp.neck ? 0.62 : 0.58), headY, 0);
    const tail = addMesh(inner, new THREE.ConeGeometry(h * 0.16, h * 0.9, 10), m1, -h * 0.75, h * 0.42, 0); tail.rotation.z = Math.PI / 2 + 0.2;
    for (const lx of [-0.3, 0.3]) for (const lz of [-0.2, 0.2]) addMesh(inner, new THREE.CylinderGeometry(h * 0.07, h * 0.07, h * 0.28, 8), m2, h * lx, h * 0.14, h * lz);
    if (sp.horns) for (const hz of [-0.1, 0.1]) { const c = addMesh(inner, new THREE.ConeGeometry(h * 0.05, h * 0.3, 8), m2, h * 0.72, h * 0.78, h * hz); c.rotation.z = -1.0; }
    if (sp.plates) for (let i = 0; i < 4; i++) { const c = addMesh(inner, new THREE.ConeGeometry(h * 0.1, h * 0.28, 4), m2, h * (0.3 - i * 0.22), h * 0.82, 0); c.rotation.y = Math.PI / 4; }
  }
  return g;
}
const ACT = {};
function makeActor(id) {
  const sp = SPEC[id] || { kind: 'dino', h: 1.2, c1: '#a3e635', c2: '#3f6212', cheer: [] };
  const root = new THREE.Group(), holder = new THREE.Group(); root.add(holder);
  const fb = buildFallback(sp); holder.add(fb);
  const a = { id, sp, root, holder, fb, mixer: null, actions: {}, cur: '', hasClips: false, t: Math.random() * 6 };
  a.play = function (names, fade) {
    if (!a.mixer) return false;
    for (const n of names) {
      const act = a.actions[n];
      if (act) {
        if (a.cur === n) return true;
        const prev = a.actions[a.cur];
        act.reset().fadeIn(fade == null ? 0.2 : fade).play();
        if (prev) prev.fadeOut(fade == null ? 0.2 : fade);
        a.cur = n; return true;
      }
    }
    return false;
  };
  a.has = (n) => !!a.actions[n];
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(root);
  ACT[id] = a;
  return a;
}
function attachModel(a, gltf) {
  const model = SkeletonUtils.clone(gltf.scene);
  const wrap = new THREE.Group(); wrap.add(model); wrap.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(wrap), size = new THREE.Vector3(); box.getSize(size);
  if (!(size.y > 0.001)) return;
  const s = Math.min(a.sp.h / size.y, (a.sp.h * (a.sp.kind === 'human' ? 1.1 : 1.9)) / Math.max(size.x, size.z, 0.001));
  model.scale.setScalar(s); wrap.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(wrap);
  model.position.y -= box.min.y; model.position.x -= (box.min.x + box.max.x) / 2; model.position.z -= (box.min.z + box.max.z) / 2;
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  a.holder.remove(a.fb);
  a.fb.traverse((o) => { if (o.isMesh) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); } });
  a.holder.add(wrap); a.model = model;
  const clips = gltf.animations || [];
  if (clips.length) {
    a.mixer = new THREE.AnimationMixer(model);
    for (const cl of clips) a.actions[cl.name.toLowerCase()] = a.mixer.clipAction(cl);
    for (const n of Object.keys(a.actions)) { const key = n.toLowerCase(); if (key.indexOf('|') >= 0) a.actions[key.split('|').pop()] = a.actions[n]; }
    a.hasClips = true; a.cur = '';
    a.play(['idle'], 0);
  }
}
const loader = new GLTFLoader();
async function loadAssets() {
  for (const id of Object.keys(SPEC)) {
    try {
      const gltf = await loader.loadAsync('./assets/' + id + '.glb');
      if (ACT[id]) attachModel(ACT[id], gltf);
    } catch (e) { /* procedural fallback stays */ }
  }
}
for (const id of Object.keys(SPEC)) makeActor(id);
const A1 = ACT.human_explorer_safari, A2 = ACT.anim_hero_adventurer, TROPHY = ACT.party_trophy_cup;
TROPHY.root.visible = false;
const tag1 = makeTextSprite('P1 DIGGER', '#7dd3fc', 0.5); tag1.position.y = 3.2; A1.root.add(tag1);
const tag2 = makeTextSprite('P2 CRANE', '#fdba74', 0.5); tag2.position.y = 3.2; A2.root.add(tag2);
// crane rig that follows P2
const crane = new THREE.Group(); scene.add(crane);
const craneMat = stdMat('#8a5a2b', 0.6), cableMat = stdMat('#222222', 0.5), hookMat = stdMat('#d8d8d8', 0.3, { metalness: 0.8 });
addMesh(crane, new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), craneMat, 0.85, 1.8, 0);
addMesh(crane, new THREE.BoxGeometry(0.95, 0.09, 0.09), craneMat, 0.38, 3.6, 0);
const cable = addMesh(crane, new THREE.CylinderGeometry(0.02, 0.02, 1, 6), cableMat, 0, 3, 0, false);
const hook = addMesh(crane, new THREE.TorusGeometry(0.12, 0.035, 6, 12, Math.PI * 1.5), hookMat, 0, 2.6, 0, false);
// companions
for (let i = 0; i < NDIG; i++) {
  const id = P.digs[i].companion;
  G.comps.push({ id, actor: ACT[id] || makeActor(id), active: false, x: PL.x, z: PL.z + 3, cheer: 0, spawnT: 0, moving: false, face: 0 });
  G.comps[i].actor.root.visible = false;
}

// ---------------------------------------------------------------- dig logic
function tileAt(x, z) {
  const c = Math.floor((x - GX0) / P.tile), r = Math.floor((z - GZ0) / P.tile);
  if (c < 0 || r < 0 || c >= P.cols || r >= P.rows) return null;
  return G.tiles[r * P.cols + c];
}
function warmthAt(x, z, range) {
  let best = 0;
  for (const b of G.bones) {
    if (b.state !== 'buried') continue;
    const w = 1 - (Math.hypot(b.x - x, b.z - z) / P.tile) / (range + 0.5);
    if (w > best) best = w;
  }
  return best;
}
function refreshTile(t) {
  t.mat.color.copy(t.depth > 0 ? sandCols[(t.c + t.r) % 2] : clearedCol);
  t.h = tileH(t.depth);
}
function toast(msg, secs) { G.toast = msg; G.toastT = secs || 2.5; }
function digOf() { return P.digs[G.dig]; }
function startDig(i) {
  G.dig = clamp(i, 0, NDIG - 1);
  const d = digOf(), rnd = mulberry(G.dig * 977 + G.retries * 131 + 7);
  G.need = d.bones; G.placed = 0; G.timeLeft = d.time; G.slideT = d.slide; G.combo = 0; G.comboT = 0; G.digStartScore = G.score;
  G.state = 'play'; G.stateT = 0; G.aiTgt = -1; G.aiArrive = -1;
  for (const t of G.tiles) { t.depth = P.brushHits; t.bone = -1; t.glow = 0; t.pendOn = false; t.shake = 0; refreshTile(t); t.mesh.scale.y = t.h; }
  clearBones();
  const chosen = [];
  for (let n = 0, guard = 0; n < G.need && guard < 2000; guard++) {
    const c = Math.floor(rnd() * P.cols), r = Math.floor(rnd() * P.rows);
    if (chosen.some((q) => Math.max(Math.abs(q.c - c), Math.abs(q.r - r)) < 2)) continue;
    chosen.push({ c, r }); n++;
  }
  for (let k = 0; k < chosen.length; k++) {
    const t = G.tiles[chosen[k].r * P.cols + chosen[k].c];
    const mesh = makeBoneMesh(k % 6); mesh.visible = false; scene.add(mesh);
    t.bone = k;
    G.bones.push({ kind: k % 6, state: 'buried', x: t.x, z: t.z, mesh, warn: 0, placeT: 0, slot: -1, bob: rnd() * 6 });
  }
  G.need = G.bones.length;
  for (let i2 = 0; i2 < slots.length; i2++) {
    slots[i2].visible = i2 < G.need;
    if (i2 < G.need) { const sp = slotPos(i2, G.need); slots[i2].position.set(sp.x, sp.y - 0.1, sp.z); slots[i2].material.opacity = 0.45; }
  }
  G.p2.carry = -1;
  G.p1.brushCd = 0; G.p1.scanCd = 0;
  TROPHY.root.visible = false;
  if (G.dig > 0) say('guide_party_start');
  toast('DIG ' + (G.dig + 1) + ': ' + d.name + ' - find ' + G.need + ' bones!', 3.2);
}
function fullReset() {
  G.score = 0; G.retries = 0; G.comboBest = 0;
  for (const c of G.comps) { c.active = false; c.actor.root.visible = false; }
  startDig(0);
}
function scan() {
  const p = G.p1;
  if (p.scanCd > 0) return;
  p.scanCd = P.scanCooldown; p.scoutT = 0.7;
  fxRing(p.x, 0.12, p.z, 0xffe9a8, 0.5, (P.scanRadius + 0.5) * P.tile, (P.scanRadius + 0.5) * P.tile / P.scanSpeed, 0.95);
  fxRing(p.x, 0.14, p.z, 0xffffff, 0.2, P.scanRadius * P.tile * 0.7, 0.6, 0.6);
  sfx('scan');
  for (const t of G.tiles) {
    if (t.depth <= 0) continue;
    const d = Math.hypot(t.x - p.x, t.z - p.z);
    if (d / P.tile > P.scanRadius + 0.5) continue;
    t.pendOn = true; t.pend = d / P.scanSpeed; t.pendW = warmthAt(t.x, t.z, P.scanRadius);
  }
}
function brush() {
  const p = G.p1, t = tileAt(p.x, p.z);
  if (!t || t.depth <= 0 || G.state === 'lost') { sfx('dull'); return; }
  t.depth--; t.shake = 0.2; G.score += P.brushPts;
  fxChips(t.x, t.z, 6);
  sfx('brush', warmthAt(p.x, p.z, 5));
  if (t.depth <= 0) {
    refreshTile(t);
    if (t.bone >= 0) {
      const b = G.bones[t.bone]; b.state = 'exposed'; b.x = t.x; b.z = t.z; b.mesh.visible = true; b.mesh.scale.setScalar(1);
      G.score += P.uncoverPts; fxBurst(t.x, 0.6, t.z, 0xffc43a, false); fxPop('+' + (P.uncoverPts + P.brushPts) + ' BONE!', t.x, 2.1, t.z, '#ffe28a');
      sfx('find'); toast('Bone uncovered! P2: haul it to the plinth with Enter!', 2.5);
    } else sfx('clear');
    for (const q of G.tiles) q.pendOn = q.pendOn && q.depth > 0;
  }
}
function nearPlinth(p) { return Math.hypot(p.x - PL.x, p.z - PL.z) < P.depositRange; }
function haulAction() {
  const h = G.p2;
  if (G.state === 'lost') return;
  if (h.carry >= 0) {
    const b = G.bones[h.carry];
    if (b && nearPlinth(h) && G.state === 'play') placeBone(b);
    else if (b) {
      b.state = 'exposed'; b.x = clamp(h.x + Math.sin(h.face) * 1.0, WB.x0, WB.x1); b.z = clamp(h.z + Math.cos(h.face) * 1.0, WB.z0, WB.z1);
      if (Math.hypot(b.x - PL.x, b.z - PL.z) < 2.6) { b.x = PL.x; b.z = PL.z + 3.0; }
      b.mesh.scale.setScalar(1); sfx('drop');
    }
    h.carry = -1;
  } else {
    let best = -1, bd = P.pickupRange;
    G.bones.forEach((b, i) => { if (b.state === 'exposed') { const d = Math.hypot(b.x - h.x, b.z - h.z); if (d < bd) { bd = d; best = i; } } });
    if (best >= 0) {
      const b = G.bones[best]; b.state = 'carried'; b.warn = 0; h.carry = best; sfx('pickup');
      fxRing(h.x, 0.1, h.z, 0xffd27a, 0.3, 1.8, 0.4, 0.8);
    }
  }
}
function placeBone(b) {
  b.state = 'placed'; b.slot = G.placed; b.placeT = 0; G.placed++;
  if (G.comboT > 0) G.combo = Math.min(P.comboMax, G.combo + 1); else G.combo = 1;
  G.comboT = P.comboWindow; G.comboBest = Math.max(G.comboBest, G.combo);
  const pts = Math.round(P.bonePts * (1 + P.comboStep * (G.combo - 1)));
  G.score += pts;
  const sp = slotPos(b.slot, G.need);
  slots[b.slot].material.opacity = 1;
  fxBurst(sp.x, sp.y, sp.z, 0xfbbf24, false);
  fxPop('+' + pts + (G.combo > 1 ? '  x' + G.combo : ''), sp.x, 2.6, sp.z, '#fff3c4');
  sfx('place');
  for (const c of G.comps) if (c.active) c.cheer = 1.0;
  if (G.combo >= 3) { sfx('combo'); say('guide_celebrate'); toast('COMBO x' + G.combo + '! Keep the crane swinging!', 2.2); }
  if (G.placed >= G.need) completeDig();
}
function completeDig() {
  const bonus = P.completePts + Math.round(G.timeLeft) * P.timePts;
  G.score += bonus; G.state = 'celebrate'; G.stateT = 0;
  const c = G.comps[G.dig]; c.active = true; c.actor.root.visible = true; c.x = PL.x + 1.0; c.z = PL.z + 2.8; c.spawnT = 0; c.cheer = 2.5;
  fxBurst(PL.x, 0.7, PL.z, 0xffd27a, true); fxRing(PL.x, 0.1, PL.z, 0xffffff, 0.5, 9, 1.2, 0.8);
  fxPop('SKELETON! +' + bonus, PL.x, 4.2, PL.z, '#ffe28a');
  sfx('complete'); say('guide_follow');
  if (G.dig >= NDIG - 1) {
    G.state = 'won'; TROPHY.root.visible = true; TROPHY.root.position.set(PL.x, 1.0, PL.z - 0.4);
    sfx('win'); say('guide_party_win');
  }
}
function loseDig() {
  G.state = 'lost'; G.stateT = 0; sfx('lose');
  if (G.p2.carry >= 0) { G.bones[G.p2.carry].state = 'exposed'; G.p2.carry = -1; }
}
function retryDig() { G.retries++; G.score = G.digStartScore; startDig(G.dig); }

function updateRules(dt) {
  if (G.toastT > 0) G.toastT -= dt;
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  if (G.state === 'play') {
    const before = Math.ceil(G.timeLeft);
    G.timeLeft -= dt;
    if (G.timeLeft <= 10 && Math.ceil(G.timeLeft) < before && G.timeLeft > 0) sfx('tick');
    if (G.timeLeft <= 0) { G.timeLeft = 0; loseDig(); }
    const d = digOf();
    if (d.slide > 0) {
      G.slideT -= dt;
      if (G.slideT <= 0) {
        G.slideT = d.slide;
        const cand = [];
        G.bones.forEach((b, i) => { if (b.state === 'exposed' && b.warn <= 0) { const t = tileAt(b.x, b.z); if (t && t.bone < 0) cand.push(i); } });
        if (cand.length) { G.bones[cand[Math.floor(Math.random() * cand.length)]].warn = P.slideWarn; sfx('rumble'); toast('Sand slide! Grab that bone before it gets buried!', 2.4); }
      }
    }
    G.bones.forEach((b, i) => {
      if (b.warn > 0 && b.state === 'exposed') {
        b.warn -= dt;
        if (b.warn <= 0) {
          const t = tileAt(b.x, b.z);
          if (t && t.bone < 0) {
            t.bone = i; t.depth = 2; refreshTile(t); b.state = 'buried'; b.x = t.x; b.z = t.z; b.mesh.visible = false;
            fxChips(t.x, t.z, 14); fxRing(t.x, 0.1, t.z, 0xd6a756, 0.3, 3, 0.5, 0.5); sfx('dull'); toast('The bone got buried again - scan and re-brush!', 2.4);
          }
        }
      } else if (b.state !== 'exposed') b.warn = 0;
    });
  } else if (G.state === 'celebrate') {
    G.stateT += dt;
    if (G.stateT >= P.celebrate) startDig(G.dig + 1);
  } else G.stateT += dt;
}

// ---------------------------------------------------------------- input
const padPrev = [false, false];
let pads = [{ x: 0, z: 0, act: false }, { x: 0, z: 0, act: false }];
function pollPads() {
  pads = [{ x: 0, z: 0, act: false }, { x: 0, z: 0, act: false }];
  try {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const g = list && list[i]; if (!g) continue;
      const side = i % 2, o = pads[side];
      let x = g.axes[0] || 0, z = g.axes[1] || 0;
      if (Math.hypot(x, z) < 0.18) { x = 0; z = 0; }
      const b = (n) => !!(g.buttons[n] && g.buttons[n].pressed);
      if (b(14)) x -= 1; if (b(15)) x += 1; if (b(12)) z -= 1; if (b(13)) z += 1;
      o.x += x; o.z += z; o.act = o.act || b(0);
      if (Math.abs(x) > 0.01 || Math.abs(z) > 0.01 || b(0)) { noteSide(side); G.gesture = true; }
    }
  } catch (e) { /* no gamepads */ }
}
function readInput(side) {
  const k = side === 0 ? { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', a: 'Space' } : { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', a: 'Enter' };
  let x = (keys[k.r] ? 1 : 0) - (keys[k.l] ? 1 : 0) + pads[side].x, z = (keys[k.d] ? 1 : 0) - (keys[k.u] ? 1 : 0) + pads[side].z;
  const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; }
  const held = !!keys[k.a] || pads[side].act;
  const edge = !!just[k.a] || (pads[side].act && !padPrev[side]);
  return { x, z, held, edge };
}
window.addEventListener('keydown', (e) => {
  G.gesture = true;
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) { G.aiOn = !G.aiOn; G.aiTouched = true; toast('AI buddy ' + (G.aiOn ? 'ON' : 'OFF'), 1.8); say('guide_fetch'); } return; }
  if (e.code === 'KeyR') { if (!e.repeat) fullReset(); return; }
  if (P1K.indexOf(e.code) >= 0 || P2K.indexOf(e.code) >= 0) { e.preventDefault(); if (!e.repeat) { pressKey(e.code); } else keys[e.code] = true; }
  if (!G.greeted) { G.greeted = true; say('guide_coop_join'); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('pointerdown', () => { G.gesture = true; });
window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; });

// ---------------------------------------------------------------- AI buddy
function humanRecent(k) { return nowS() - G.lastIn[k] < P.aiIdle; }
function aiDrives(k) {
  if (!G.aiOn || humanRecent(k)) return false;
  if (k === 'p2') return true;
  const age = nowS() - G.bornAt;
  return (G.seen.p2 && !G.seen.p1) || (!G.seen.p1 && !G.seen.p2 && age > 6);
}
function aiLabelSide() { return G.aiOn ? ((G.seen.p2 && !G.seen.p1) ? 'P1' : 'P2') : 'off'; }
function steer(p, tx, tz, stop) {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (d < (stop || 0.3)) return { x: 0, z: 0, d };
  return { x: dx / d, z: dz / d, d };
}
function aiHauler() {
  const h = G.p2; let tx = h.x, tz = h.z, edge = false;
  if (G.state === 'lost') return { x: 0, z: 0, held: false, edge: false };
  if (h.carry >= 0) {
    tx = PL.x + 0.3; tz = PL.z + 2.9;
    if (nearPlinth(h) && G.state === 'play') edge = true;
  } else {
    let best = -1, bd = 1e9;
    G.bones.forEach((b, i) => { if (b.state === 'exposed') { const d = Math.hypot(b.x - h.x, b.z - h.z); if (d < bd) { bd = d; best = i; } } });
    if (best >= 0) { tx = G.bones[best].x; tz = G.bones[best].z; if (bd < P.pickupRange * 0.7) edge = true; }
    else { tx = 4 + Math.sin(G.t * 0.5) * 2; tz = -6.8; }
  }
  const s = steer(h, tx, tz, 0.3);
  return { x: s.x, z: s.z, held: false, edge };
}
function aiDigger() {
  const p = G.p1;
  if (G.state !== 'play') return { x: 0, z: 0, held: false, edge: false };
  let tgt = G.aiTgt >= 0 ? G.tiles[G.aiTgt] : null;
  if (!tgt || tgt.depth <= 0) {
    tgt = null; let best = -1e9;
    for (const t of G.tiles) {
      if (t.depth <= 0) continue;
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      const sense = d < 8 ? warmthAt(t.x, t.z, 3.5) : 0;
      const sc = sense * 14 - d * 0.7 + hash2(t.c, t.r + G.dig * 7) * 1.5;
      if (sc > best) { best = sc; tgt = t; }
    }
    G.aiTgt = tgt ? tgt.r * P.cols + tgt.c : -1; G.aiArrive = -1;
  }
  if (!tgt) return { x: 0, z: 0, held: false, edge: false };
  const s = steer(p, tgt.x, tgt.z, 0.25);
  if (s.d < 0.5) { const first = G.aiArrive !== G.aiTgt; G.aiArrive = G.aiTgt; return { x: s.x * (s.d < 0.25 ? 0 : 0.4), z: s.z * (s.d < 0.25 ? 0 : 0.4), held: true, edge: first }; }
  return { x: s.x, z: s.z, held: false, edge: false };
}

// ---------------------------------------------------------------- movement + per-frame update
function movePlayer(p, inp, speed, dt) {
  const vx = inp.x * speed, vz = inp.z * speed;
  p.x = clamp(p.x + vx * dt, WB.x0, WB.x1); p.z = clamp(p.z + vz * dt, WB.z0, WB.z1);
  const dx = p.x - PL.x, dz = p.z - PL.z, d = Math.hypot(dx, dz);
  if (d < 2.45 && d > 0.001) { p.x = PL.x + dx / d * 2.45; p.z = PL.z + dz / d * 2.45; }
  p.moving = Math.hypot(vx, vz) > 0.3;
  if (p.moving) p.face = angLerp(p.face, Math.atan2(vx, vz), 1 - Math.exp(-dt * 14));
}
function updateTiles(dt) {
  for (const t of G.tiles) {
    if (t.pendOn) { t.pend -= dt; if (t.pend <= 0) { t.pendOn = false; t.glow = P.scanGlow; t.w = t.pendW; } }
    if (t.glow > 0) t.glow -= dt;
    const g = clamp(t.glow / (P.scanGlow * 0.5), 0, 1);
    if (g > 0 && t.depth > 0) {
      if (t.w > 0.08) {
        const k = (0.2 + 0.9 * t.w) * (0.8 + 0.2 * Math.sin(G.t * 9 + t.c));
        t.mat.emissive.copy(coldCol).lerp(warmCol, clamp(t.w * 1.6, 0, 1)).multiplyScalar(k * g);
      } else t.mat.emissive.copy(coldCol).multiplyScalar(0.3 * g);
    } else t.mat.emissive.setScalar(0);
    if (t.shake > 0) { t.shake -= dt; t.mesh.position.x = t.x + (Math.random() - 0.5) * 0.14; } else t.mesh.position.x = t.x;
    t.mesh.scale.y = lerp(t.mesh.scale.y, t.h, 1 - Math.exp(-dt * 16));
  }
}
function updateBones(dt) {
  const h = G.p2;
  G.bones.forEach((b, i) => {
    const m = b.mesh; b.bob += dt * 3;
    if (b.state === 'buried') { m.visible = false; return; }
    m.visible = true;
    const gl = m.getObjectByName('glow');
    if (b.state === 'exposed') {
      m.position.set(b.x + (b.warn > 0 ? (Math.random() - 0.5) * 0.2 : 0), 0.75 + Math.sin(b.bob) * 0.12, b.z);
      m.rotation.y += dt * 1.2; m.scale.setScalar(lerp(m.scale.x, 1, 0.2)); if (gl) gl.material.opacity = 0.55 + 0.35 * Math.sin(b.bob * 2);
    } else if (b.state === 'carried') {
      m.position.set(h.x, 2.25 + Math.sin(b.bob) * 0.05, h.z); m.rotation.y += dt * 1.6; m.scale.setScalar(lerp(m.scale.x, 0.8, 0.2));
    } else if (b.state === 'placed') {
      b.placeT = Math.min(1, b.placeT + dt * 2.5);
      const sp = slotPos(b.slot, G.need);
      m.position.set(lerp(m.position.x, sp.x, 0.25), lerp(m.position.y, sp.y + 0.2 + Math.sin(G.t * 3 + i) * 0.03, 0.25), lerp(m.position.z, sp.z, 0.25));
      m.rotation.y = angLerp(m.rotation.y, 0, 0.2); m.scale.setScalar(lerp(m.scale.x, G.state === 'celebrate' || G.state === 'won' ? 0.5 + 0.1 * Math.sin(G.t * 10 + i) : 0.55, 0.3));
      if (gl) gl.material.opacity = 0.6;
    }
  });
}
function animateActor(a, moving, dt, extra) {
  a.t += dt;
  if (a.mixer) { a.mixer.update(dt); a.play(extra || [moving ? 'walk' : 'idle'], 0.2); }
  else a.holder.position.y = moving ? Math.abs(Math.sin(a.t * 12)) * 0.12 : Math.sin(a.t * 3) * 0.02;
}
function updateActors(dt) {
  const p1 = G.p1, p2 = G.p2;
  A1.root.position.set(p1.x, 0, p1.z); A1.root.rotation.y = p1.face;
  if (p1.scoutT > 0) p1.scoutT -= dt;
  animateActor(A1, p1.moving, dt, p1.scoutT > 0 && A1.has('scout') ? ['scout'] : null);
  A2.root.position.set(p2.x, 0, p2.z); A2.root.rotation.y = p2.face;
  animateActor(A2, p2.moving, dt, [p2.moving ? (A2.has('walk') ? 'walk' : 'run') : 'idle']);
  crane.position.set(p2.x, 0, p2.z);
  const carrying = p2.carry >= 0, hy = carrying ? 2.55 : 2.9;
  cable.scale.y = 3.6 - hy; cable.position.y = (3.6 + hy) / 2; hook.position.y = hy - 0.1;
  crane.rotation.y = Math.sin(G.t * 2) * 0.03;
  // tile cursor + foot ring
  const t = tileAt(p1.x, p1.z);
  cursor.visible = !!t && t.depth > 0 && G.state !== 'lost';
  if (t) { cursor.position.set(t.x, t.h + 0.04, t.z); curMat.opacity = 0.6 + 0.3 * Math.sin(G.t * 8); }
  const w = t && t.depth > 0 ? warmthAt(p1.x, p1.z, 5) : 0;
  footRing.position.set(p1.x, 0.1, p1.z);
  footRing.material.color.copy(coldCol).lerp(warmCol, clamp(w * 1.7, 0, 1));
  footRing.scale.setScalar(1 + 0.18 * Math.sin(G.t * (3 + w * 12)) + w * 0.3);
  footRing.material.opacity = 0.55 + 0.4 * w;
  // companions
  G.comps.forEach((c, i) => {
    if (!c.active) return;
    const lead = i % 2 === 0 ? p1 : p2;
    const ang = i * 1.15 + 2.6, rad = 2.3 + 0.35 * i;
    let tx = lead.x + Math.sin(ang) * rad, tz = lead.z + Math.cos(ang) * rad;
    if (G.state === 'celebrate' || G.state === 'won') { tx = PL.x + Math.sin(i * 1.3) * 3.4; tz = PL.z + 3.2 + Math.cos(i * 1.7) * 1.2; }
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), sp = Math.min(6.2, d * 2.2);
    c.moving = d > 0.5;
    if (c.moving) { c.x += dx / d * sp * dt; c.z += dz / d * sp * dt; c.face = angLerp(c.face, Math.atan2(dx, dz), 1 - Math.exp(-dt * 10)); }
    c.x = clamp(c.x, WB.x0 - 1, WB.x1 + 1); c.z = clamp(c.z, WB.z0, WB.z1 + 1);
    const dxp = c.x - PL.x, dzp = c.z - PL.z, dp = Math.hypot(dxp, dzp);
    if (dp < 2.6 && dp > 0.001) { c.x = PL.x + dxp / dp * 2.6; c.z = PL.z + dzp / dp * 2.6; }
    c.spawnT = Math.min(1, c.spawnT + dt * 1.4); if (c.cheer > 0) c.cheer -= dt;
    const hop = c.cheer > 0 ? Math.abs(Math.sin(c.cheer * 9)) * 0.9 : 0;
    const e = 1 - Math.pow(1 - c.spawnT, 3);
    c.actor.root.position.set(c.x, hop + (1 - e) * 1.5, c.z); c.actor.root.rotation.y = c.face; c.actor.root.scale.setScalar(Math.max(0.01, e));
    const cheerClip = c.cheer > 0 ? c.actor.sp.cheer.filter((n) => c.actor.has(n)) : [];
    animateActor(c.actor, c.moving, dt, cheerClip.length ? cheerClip : null);
  });
  if (TROPHY.root.visible) {
    TROPHY.root.rotation.y += dt * 1.2; TROPHY.root.position.y = 0.62 + Math.sin(G.t * 2) * 0.1;
    if (G.state === 'won' && Math.floor(G.t * 2) !== Math.floor((G.t - dt) * 2)) { const a = G.t * 2.3; fxBurst(PL.x + Math.sin(a) * 3.2, 1.6 + Math.abs(Math.sin(a * 1.7)) * 2.5, PL.z + Math.cos(a) * 1.8, [0xfbbf24, 0xff7a7a, 0x7dd3fc, 0xa3e635][Math.floor(G.t * 2) % 4], true); }
  }
  plinthGlow.material.opacity = 0.35 + 0.2 * Math.sin(G.t * 3) + (nearPlinth(p2) && p2.carry >= 0 ? 0.35 : 0);
  // camera drift
  const mx = (p1.x + p2.x) / 2;
  camera.position.x = lerp(camera.position.x, mx * 0.2, 1 - Math.exp(-dt * 2));
  camera.lookAt(camera.position.x * 0.8, 0, -2.4);
}

// ---------------------------------------------------------------- HUD
const elTL = document.getElementById('hud-tl'), elScore = document.getElementById('score-box'), elSub = document.getElementById('sub-box'), elHint = document.getElementById('hint-box'), elBanner = document.getElementById('banner');
const lastHtml = new Map();
function setHtml(el, html) { if (lastHtml.get(el) !== html) { lastHtml.set(el, html); el.innerHTML = html; } }
function hintText() {
  if (G.toastT > 0 && G.toast) return G.toast;
  if (G.state === 'lost') return 'Out of time! Press Space or Enter to retry this dig.';
  if (G.state === 'won') return 'Trophy time! Press Space or Enter to dig again.';
  if (G.state === 'celebrate') return 'The skeleton came alive! Next dig starting...';
  if (G.p2.carry >= 0) return 'P2: carry it to the glowing plinth and press Enter to place!';
  if (G.bones.some((b) => b.state === 'exposed')) return 'A bone is uncovered! P2: walk to it and press Enter to grab it.';
  if (G.t < 14) return 'P1: WASD + Space scans and brushes (warm glow = bone close). P2: Arrows + Enter hauls.';
  return 'P1: scan with Space, follow the warm glow, brush the hot tile 3 times!';
}
function updateHud() {
  const d = digOf(), tl = Math.ceil(G.timeLeft);
  setHtml(elTL, 'DIG ' + (G.dig + 1) + '/' + NDIG + '<br><span style="color:' + (tl <= 15 ? '#ff8a7a' : '#fff7e0') + '">TIME ' + tl + 's</span>');
  setHtml(elScore, 'SCORE ' + G.score + '<br>COMBO ' + (G.combo > 1 ? 'x' + G.combo : '-'));
  setHtml(elHint, hintText());
  const ai = G.aiOn ? 'ON (' + aiLabelSide() + ')' : 'OFF';
  setHtml(elSub, d.name + ' | Bones ' + G.placed + '/' + G.need + ' | Crew ' + G.comps.filter((c) => c.active).length + '/' + NDIG + ' | AI buddy: ' + ai + ' [Tab] | [R] reset | P1 WASD+Space  P2 Arrows+Enter');
  let b = '';
  if (G.state === 'lost') b = 'TIME\'S UP!<small>Press Space or Enter to retry this dig (R = full restart)</small>';
  else if (G.state === 'won') b = 'EXPEDITION COMPLETE!<small>Final score ' + G.score + ' - best combo x' + G.comboBest + ' - Space or Enter to dig again</small>';
  else if (G.state === 'celebrate') b = 'SKELETON COMPLETE!<small>' + d.name + ' crew member joined the team!</small>';
  elBanner.style.display = b ? 'block' : 'none'; setHtml(elBanner, b);
}

// ---------------------------------------------------------------- main loop
function frame(dt) {
  G.frames++; G.t += dt;
  pollPads();
  if (!G.aiTouched && nowS() - G.bornAt > 4 && G.seen.p1 && G.seen.p2) G.aiOn = false;
  const aiP1 = aiDrives('p1'), aiP2 = aiDrives('p2');
  const i1 = aiP1 ? aiDigger() : readInput(0), i2 = aiP2 ? aiHauler() : readInput(1);
  if (G.state === 'lost' || (G.state === 'won' && G.stateT > 1.5)) {
    if ((i1.edge || i2.edge) && !aiP1 && !aiP2) { if (G.state === 'lost') retryDig(); else fullReset(); }
    else if (G.state === 'lost' && G.stateT > 6 && (aiP1 || aiP2)) retryDig();
    else if (G.state === 'won' && G.stateT > 14 && (aiP1 || aiP2)) fullReset();
  }
  if (G.state !== 'lost') {
    movePlayer(G.p1, i1, P.p1Speed, dt);
    movePlayer(G.p2, i2, P.p2Speed * (G.p2.carry >= 0 ? P.carrySlow : 1), dt);
    const p1 = G.p1;
    p1.brushCd -= dt; p1.scanCd -= dt;
    if (G.state !== 'won') {
      if (i1.edge) { scan(); if (p1.brushCd <= 0) { brush(); p1.brushCd = P.brushCooldown; } }
      else if (i1.held && p1.brushCd <= 0) { brush(); p1.brushCd = P.brushCooldown; }
      if (i2.edge) haulAction();
    }
  }
  updateRules(dt);
  updateTiles(dt); updateBones(dt); updateActors(dt); updateFx(dt);
  updateHud();
  for (const k of Object.keys(just)) delete just[k];
  padPrev[0] = pads[0].act; padPrev[1] = pads[1].act;
  renderer.render(scene, camera);
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  try { frame(dt); } catch (e) { console.warn('frame hiccup', e && e.message); }
  requestAnimationFrame(loop);
}
function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  const st = document.getElementById('stage'); if (st) st.style.transform = 'scale(' + s + ')';
}
window.addEventListener('resize', fit); fit();
fullReset();
requestAnimationFrame(loop);
loadAssets().catch(() => {});
