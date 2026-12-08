// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Reef Explorer Sub: asymmetric 2P underwater co-op (P1 pilots the sub, P2 runs the sonar).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"submarine_sonar_duo","title":"Reef Explorer Sub","genre":"submarine_sonar_duo","theme":{"sky":"#0e7490","ground":"#fcd34d","accent":"#fb7185"},"params":{"world_h":20,"world_len":240,"zone_len":80,"sub_radius":0.95,"sub_speed":7.5,"sub_accel":3.4,"boost_mult":1.9,"boost_drain":2.2,"oxygen_max":90,"oxygen_drain":[0.95,1.15,1.35],"friend_drain_cut":0.06,"friend_drain_cut_max":0.3,"bump_oxygen":3,"bump_speed":4,"ping_range":22,"ping_half_deg":34,"ping_cooldown":1.5,"ping_duration":0.8,"aim_turn_rate":7,"reveal_seconds":[8,7,5.5],"lamp_radius":[6,5.5,4.5],"pearl_radius":1.5,"pearl_points":100,"creature_points":250,"chest_points":400,"chest_range":9,"chest_pearls":2,"chest_oxygen":10,"vent_oxygen":22,"vent_cooldown":14,"vent_radius":2.4,"vent_height":9,"zone_clear_oxygen":20,"zone_clear_points":500,"win_oxygen_points":10,"combo_window":7,"combo_max":5,"hit_decay":5,"shy_radius":[7,8,9],"shy_speed":[4,5,6],"friend_speed":8,"quotas":[6,8,10],"zone_names":["Sunny Shallows","Kelp Canyon","Deep Trench"],"need":{"clownfish":1,"seahorse":1,"crab":1,"dolphin":2,"whale":2},"pearls":[[14,4],[17,11],[26,9],[28,3],[37,12],[48,6],[50,15],[60,10],[84,6],[93,8],[96,15],[106,5],[118,15],[128,4],[139,8],[141,15],[152,6],[164,6],[175,15],[176,4],[187,8],[197,16],[198,5],[209,6],[209,15],[220,9],[232,15]],"chests":[16,59,95,138,186,208],"creatures":[["clownfish",24,8],["clownfish",47,9],["seahorse",60,12],["crab",128,0],["seahorse",118,9],["clownfish",150,10],["dolphin",176,8],["whale",209,10],["crab",233,0]],"vents":[26,48,108,150,177,218],"pillars":[[10,3,6],[32,4,8],[54,3,7],[101,4,9],[123,5,10],[145,4,11],[170,4,10],[192,5,12],[214,4,13]],"overhangs":[[21,5,15],[43,5,14],[65,6,14],[90,5,14],[112,6,13],[134,5,12],[181,6,13],[203,5,11],[225,6,12]]}};
const P = RECIPE.params;
const TH = RECIPE.theme;
const keys = {};
const seen = { p1: false, p2: false };
const lastHuman = { p1: -99, p2: -99 };
const S = { phase: 'boot', t: 0, score: 0, combo: 0, comboT: 0, oxy: 100, got: [0, 0, 0], gate: [false, false, false],
  friends: 0, chests: 0, calmed: 0, pings: 0, pearlsTotal: 0, best: 0, zone: 0, ai: true, aiRole: 'BOTH',
  hint: '', hintT: 0, pingCd: 0, ping: null, shake: 0, endT: 0, bumpCd: 0, exploreDir: 1, lastAiPing: 0, lastMult: 1,
  sub: { x: 4, y: 7, vx: 0, vy: 0, face: 1, boost: false }, aim: 0, p1Act: false, p2Act: false };

function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down;
  const who = PK(code);
  if (down && who) { seen[who] = true; lastHuman[who] = S.t; if (human !== false) audio(); }
}
function snapshot() {
  try {
    return { phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, zone: S.zone, stage: S.zone + 1,
      pearls: S.got[S.zone], quota: P.quotas[S.zone], pearls_total: S.pearlsTotal, oxygen: Math.round(S.oxy * 10) / 10,
      combo: S.combo, friends: S.friends, chests_opened: S.chests, calmed: S.calmed, pings: S.pings, gates: S.gate.slice(),
      p1: { x: S.sub.x, y: S.sub.y, boost: S.sub.boost }, p2: { aim_deg: Math.round(S.aim * 57.2958), ping_ready: S.pingCd <= 0 },
      p1_pos: [S.sub.x, S.sub.y], p2_aim: S.aim, ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2], ai_target: S.aiTgt || null };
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
  if (k === 'ping') { tone(1100, 0.5, 'sine', 0.12, 330); tone(1650, 0.35, 'sine', 0.05, 500, 0.04); }
  else if (k === 'pearl') { tone(880, 0.12, 'triangle', 0.12); tone(1320, 0.18, 'triangle', 0.1, null, 0.07); }
  else if (k === 'calm') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'sine', 0.1, null, i * 0.07)); }
  else if (k === 'chest') { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.06)); }
  else if (k === 'bump') { tone(130, 0.18, 'square', 0.12, 60); }
  else if (k === 'vent') { tone(300, 0.25, 'sine', 0.08, 900); tone(420, 0.25, 'sine', 0.06, 1200, 0.05); }
  else if (k === 'zone') { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.25, 'square', 0.07, null, i * 0.1)); }
  else if (k === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.11)); }
  else if (k === 'lose') { tone(300, 0.7, 'sawtooth', 0.1, 70); }
  else if (k === 'low') { tone(200, 0.12, 'square', 0.06); }
}
const voiceAt = {};
function voice(id) {
  const now = performance.now();
  if (voiceAt[id] && now - voiceAt[id] < 4000) return;
  voiceAt[id] = now;
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* optional */ }
}

// ---------- scene ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const ZCOL = [new THREE.Color(TH.sky), new THREE.Color('#0b5d7c'), new THREE.Color('#0a3252')];
scene.background = ZCOL[0].clone();
scene.fog = new THREE.FogExp2(ZCOL[0].clone(), 0.016);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.5, 200);
camera.position.set(15, 10.3, 24);
const H = P.world_h, ZL = P.zone_len, XEND = P.world_len;
const zoneOf = (x) => Math.max(0, Math.min(2, Math.floor(x / ZL)));

scene.add(new THREE.HemisphereLight(0x9be7ff, 0x0b3b4a, 1.0));
const key = new THREE.DirectionalLight(0xfff1d0, 1.9);
key.position.set(10, 22, 14); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -26, right: 26, top: 16, bottom: -16, near: 1, far: 70 });
scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffb48a, 1.3);
rim.position.set(-8, 9, -16); scene.add(rim);
const lamp = new THREE.PointLight(0xfff0c0, 55, 16, 2);
scene.add(lamp);

const rngState = { s: 1234567 };
function rnd() { rngState.s = (rngState.s * 48271) % 2147483647; return rngState.s / 2147483647; }
function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
const disposables = [];
function track(o) { disposables.push(o); return o; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 40 : 62, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.restore(); } }
  return track(new THREE.CanvasTexture(c));
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);

// backdrop gradient + surface + floor
const gradC = document.createElement('canvas'); gradC.width = 4; gradC.height = 256;
{ const g = gradC.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(160,245,255,0.75)'); gr.addColorStop(0.5, 'rgba(60,170,200,0.12)'); gr.addColorStop(1, 'rgba(0,20,40,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }
const backdrop = mesh(new THREE.PlaneGeometry(220, 70), track(new THREE.MeshBasicMaterial({ map: track(new THREE.CanvasTexture(gradC)), transparent: true, depthWrite: false, fog: false })), 15, 10, -26);
scene.add(backdrop);
const surface = mesh(new THREE.PlaneGeometry(320, 60), track(new THREE.MeshBasicMaterial({ color: 0x8cf0ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, fog: false })), 120, H, 0);
surface.rotation.x = -Math.PI / 2; scene.add(surface);
const floor = mesh(new THREE.BoxGeometry(280, 1, 40), mat(TH.ground, { roughness: 0.95 }), 120, -0.5, 0);
floor.receiveShadow = true; scene.add(floor);
for (let i = 0; i < 46; i++) { const m = mesh(new THREE.SphereGeometry(1, 10, 6), mat(i % 3 ? TH.ground : '#f6c443', { roughness: 1 }), rnd() * 250, -0.15, -9 + rnd() * 16); m.scale.set(1.5 + rnd() * 3, 0.25 + rnd() * 0.5, 1 + rnd() * 2); m.receiveShadow = true; scene.add(m); }

// level geometry
const boxes = [];
P.pillars.forEach((a) => boxes.push({ kind: 'pillar', x0: a[0] - a[1] / 2, x1: a[0] + a[1] / 2, y0: 0, y1: a[2] }));
P.overhangs.forEach((a) => boxes.push({ kind: 'over', x0: a[0] - a[1] / 2, x1: a[0] + a[1] / 2, y0: a[2], y1: H }));
const CORAL = [[0xfb7185, 0xfda4af, 0xfdba74, 0xfcd34d], [0xc084fc, 0xfb7185, 0xf9a8d4, 0x5eead4], [0x38bdf8, 0x818cf8, 0x22d3ee, 0xf472b6]];
boxes.forEach((b, bi) => {
  const z = zoneOf((b.x0 + b.x1) / 2), pal = CORAL[z], w = b.x1 - b.x0, g = new THREE.Group();
  const h = b.y1 - b.y0 + (b.kind === 'over' ? 3 : 0);
  const body = mesh(new THREE.CylinderGeometry(w * (b.kind === 'over' ? 0.55 : 0.42), w * (b.kind === 'over' ? 0.38 : 0.55), h, 9), mat(pal[bi % 4], { roughness: 0.9 }), 0, 0, 0);
  body.scale.z = 1.6; body.castShadow = true; body.receiveShadow = true; g.add(body);
  for (let i = 0; i < 5; i++) {
    const r = 0.3 + rnd() * 0.45, s = mesh(new THREE.SphereGeometry(r, 8, 6), mat(pal[(bi + i + 1) % 4]), (rnd() - 0.5) * w * 0.9, (b.kind === 'over' ? -h / 2 + 0.2 : h / 2 - 0.2) + (rnd() - 0.5) * 1.2, 1.2 + rnd() * 1.4);
    g.add(s);
  }
  g.position.set((b.x0 + b.x1) / 2, b.kind === 'over' ? b.y0 + h / 2 : h / 2, (rnd() - 0.5) * 0.6);
  scene.add(g);
});
const kelp = [];
for (let i = 0; i < 80; i++) {
  const h = 2.5 + rnd() * 5, fg = i % 9 === 0, g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.2, fg ? 1.6 : h, 5), mat(i % 2 ? 0x16a34a : 0x65a30d, { roughness: 0.8 }), 0, (fg ? 1.6 : h) / 2, 0));
  g.position.set(rnd() * 250, 0, fg ? 5 + rnd() * 4 : -2 - rnd() * 8); g.userData.ph = rnd() * 6; scene.add(g); kelp.push(g);
}
for (let i = 0; i < 36; i++) {
  const c = mesh(new THREE.SphereGeometry(1, 10, 7), mat(i % 2 ? 0x0f6a85 : 0x0c5a74, { roughness: 1 }), rnd() * 260, 0, -20 - rnd() * 12);
  c.scale.set(5 + rnd() * 8, 3 + rnd() * 6, 4); scene.add(c);
}
// gates
const gates = [];
for (let z = 0; z < 3; z++) {
  const g = new THREE.Group(), gx = (z + 1) * ZL;
  const curtain = mesh(new THREE.PlaneGeometry(12, H), track(new THREE.MeshBasicMaterial({ color: new THREE.Color(TH.accent), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), 0, H / 2, 0);
  curtain.rotation.y = Math.PI / 2; g.add(curtain);
  const postM = mat(TH.accent, { emissive: new THREE.Color(TH.accent), emissiveIntensity: 0.6 });
  [-5, 5].forEach((dz) => g.add(mesh(new THREE.CylinderGeometry(0.7, 0.9, H, 8), postM, 0, H / 2, dz)));
  g.position.set(gx, 0, 0); scene.add(g); gates.push({ g, curtain, postM, x: gx });
}

// bubbles
const NB = 260, bubPos = new Float32Array(NB * 3), bubVel = new Float32Array(NB), bubHome = new Float32Array(NB);
for (let i = 0; i < NB; i++) { bubPos[i * 3] = rnd() * 40; bubPos[i * 3 + 1] = rnd() * H; bubPos[i * 3 + 2] = -6 + rnd() * 10; bubVel[i] = 0.6 + rnd() * 1.4; bubHome[i] = -1; }
const bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
const bubbles = new THREE.Points(bubGeo, track(new THREE.PointsMaterial({ size: 0.4, map: TEX_GLOW, transparent: true, opacity: 0.7, depthWrite: false, color: 0xcffafe })));
bubbles.frustumCulled = false; scene.add(bubbles);

// ---------- models ----------
const ASSETS = {
  sub: { id: 'vehicle_submarine_yellow', size: 3.3, ry: Math.PI, loop: ['idle'] },
  diver: { id: 'human_diver_reef', size: 2.4, loop: ['swim', 'idle'] },
  clownfish: { id: 'animal_clownfish', size: 1.2, loop: ['swim', 'idle'] },
  seahorse: { id: 'animal_seahorse', size: 1.6, rz: Math.PI / 2, loop: ['bob', 'idle'] },
  crab: { id: 'animal_crab_reef', size: 1.3, rx: -Math.PI / 2, loop: ['scuttle', 'idle'], ground: true },
  dolphin: { id: 'animal_dolphin', size: 2.6, rz: -Math.PI / 2, loop: ['swim', 'idle'] },
  whale: { id: 'animal_whale_baby', size: 3.2, loop: ['swim', 'idle'] },
  chest: { id: 'anim_party_treasure_chest', size: 1.7, loop: ['idle'], ground: true }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function sph(r, c, sx, sy, sz, x, y, z) { const m = mesh(new THREE.SphereGeometry(r, 12, 8), mat(c), x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function fallback(kind) {
  const g = new THREE.Group(), add = (m) => { g.add(m); return m; };
  if (kind === 'sub') {
    add(sph(1, 0xfacc15, 1.45, 0.85, 0.85)); add(mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.55, 10), mat(0xf59e0b), -0.1, 0.95, 0)); add(sph(0.3, 0x67e8f9, 1, 1, 0.6, 0.85, 0.2, 0.75));
    add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), mat(0x94a3b8), 0.1, 1.45, 0)); add(mesh(new THREE.BoxGeometry(0.1, 1.2, 0.18), mat(0xfb7185), -1.5, 0, 0)); add(mesh(new THREE.BoxGeometry(0.1, 0.18, 1.2), mat(0xfb7185), -1.5, 0, 0));
  } else if (kind === 'diver') {
    add(mesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), mat(0x0ea5e9), 0, 0, 0)).rotation.z = Math.PI / 2; add(sph(0.3, 0xfde68a, 1, 1, 1, 0.85, 0, 0)); add(sph(0.2, 0x67e8f9, 1, 1, 0.7, 0.98, 0.05, 0.2)); add(mesh(new THREE.BoxGeometry(0.5, 0.08, 0.3), mat(0xfb7185), -0.95, -0.1, 0));
  } else if (kind === 'clownfish') {
    add(sph(0.5, 0xfb923c, 1.3, 0.85, 0.7)); add(mesh(new THREE.ConeGeometry(0.3, 0.5, 6), mat(0xfb923c), -0.75, 0, 0)).rotation.z = Math.PI / 2; add(mesh(new THREE.BoxGeometry(0.08, 0.9, 0.5), mat(0xffffff), 0.1, 0, 0));
  } else if (kind === 'seahorse') {
    add(mesh(new THREE.CapsuleGeometry(0.2, 0.9, 4, 8), mat(0xfde047))); add(sph(0.26, 0xfde047, 1, 1, 1, 0.12, 0.7, 0)); add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6), mat(0xfde047), 0.3, 0.7, 0)).rotation.z = -Math.PI / 2; add(sph(0.18, 0xfb923c, 1, 1, 1, -0.2, -0.65, 0));
  } else if (kind === 'crab') {
    add(sph(0.5, 0xef4444, 1.3, 0.6, 1)); [-1, 1].forEach((s) => { add(sph(0.2, 0xf87171, 1, 1, 1, 0.65, 0.1, s * 0.5)); add(mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), mat(0xdc2626), 0, -0.1, s * 0.7)); });
  } else if (kind === 'dolphin') {
    add(sph(1, 0x7dd3fc, 1.7, 0.6, 0.6)); add(mesh(new THREE.ConeGeometry(0.2, 0.9, 6), mat(0x7dd3fc), 1.9, 0, 0)).rotation.z = -Math.PI / 2; add(mesh(new THREE.ConeGeometry(0.3, 0.6, 4), mat(0x38bdf8), 0, 0.7, 0)); add(mesh(new THREE.BoxGeometry(0.15, 0.2, 1.1), mat(0x38bdf8), -1.9, 0, 0));
  } else if (kind === 'whale') {
    add(sph(1, 0x93c5fd, 1.4, 0.9, 0.9)); add(sph(0.18, 0x111827, 1, 1, 1, 1.0, 0.25, 0.7)); add(mesh(new THREE.BoxGeometry(0.2, 0.2, 1.8), mat(0x60a5fa), -1.9, 0.2, 0));
  } else if (kind === 'chest') {
    add(mesh(new THREE.BoxGeometry(1.3, 0.7, 0.9), mat(0xb45309), 0, 0.35, 0)); add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 10, 1, false, 0, Math.PI), mat(0x92400e), 0, 0.7, 0)).rotation.z = Math.PI / 2; add(mesh(new THREE.BoxGeometry(0.2, 0.3, 0.95), mat(0xfcd34d), 0.45, 0.75, 0));
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
function collectMats(o) { const out = []; o.traverse((m) => { if (m.isMesh) { (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => { if (out.indexOf(q) < 0) out.push(q); }); } }); return out; }
function newEnt(kind, size) {
  const holder = new THREE.Group(), fb = fallback(kind);
  const A = ASSETS[kind]; const sc = size || A.size; fb.scale.setScalar(sc / (kind === 'chest' ? 1.8 : (kind === 'sub' ? 3.4 : (kind === 'dolphin' ? 4.2 : 1.7))));
  if (kind === 'crab') fb.position.y = 0.3 * fb.scale.x;
  holder.add(fb); scene.add(holder);
  const e = { kind, holder, fb, size: sc, mats: collectMats(fb), mixer: null, acts: {}, op: -1, yaw: 0 };
  users[kind].push(e); return e;
}
function setGhost(e, o) {
  if (Math.abs(o - e.op) < 0.01) return; e.op = o;
  e.mats.forEach((m) => { m.transparent = o < 0.99; m.opacity = o; m.depthWrite = o > 0.99; });
}
function pickClip(clips, names) { for (const n of names) { const f = clips.find((c) => c.name.toLowerCase() === n); if (f) return f; } for (const n of names) { const f = clips.find((c) => c.name.toLowerCase().indexOf(n) >= 0); if (f) return f; } return null; }
function dress(e) {
  const A = ASSETS[e.kind], g = tpl[e.kind]; if (!g || e.dressed) return; e.dressed = true;
  const clone = SkeletonUtils.clone(g.scene);
  clone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = Array.isArray(o.material) ? o.material.map((q) => q.clone()) : o.material.clone(); } });
  const inner = new THREE.Group(); inner.add(clone); inner.rotation.set(A.rx || 0, A.ry || 0, A.rz || 0); inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = e.size / Math.max(sz.x, sz.y, sz.z, 0.001);
  inner.position.sub(c);
  const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
  if (A.ground) wrap.position.y = sz.y * k / 2;
  e.holder.remove(e.fb); e.holder.add(wrap); e.wrap = wrap; e.mats = collectMats(wrap); e.op = -1;
  if (g.animations && g.animations.length) {
    e.mixer = new THREE.AnimationMixer(clone); mixers.push(e.mixer);
    const idle = pickClip(g.animations, A.loop), act = pickClip(g.animations, ['activate']);
    if (idle) { e.acts.idle = e.mixer.clipAction(idle); e.acts.idle.play(); }
    if (act) { e.acts.act = e.mixer.clipAction(act); e.acts.act.setLoop(THREE.LoopOnce, 1); e.acts.act.clampWhenFinished = true; }
  }
}
async function loadAll() {
  const loader = new GLTFLoader();
  for (const k of Object.keys(ASSETS)) {
    try { tpl[k] = await loader.loadAsync('./assets/' + ASSETS[k].id + '.glb'); users[k].forEach(dress); } catch (e) { /* procedural fallback stays */ }
  }
}

// ---------- vfx ----------
const fx = { star: [], ring: [], head: 0 };
for (let i = 0; i < 24; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_STAR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.visible = false; scene.add(sp);
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); rg.visible = false; scene.add(rg);
  fx.star.push({ o: sp, t: 9, life: 1, sc: 1 }); fx.ring.push({ o: rg, t: 9, life: 1, sc: 1 });
}
function burst(x, y, z, color, sc) {
  const i = fx.head = (fx.head + 1) % fx.star.length, a = fx.star[i], b = fx.ring[i], c = new THREE.Color(color);
  a.t = 0; a.life = 0.7; a.sc = sc; a.o.material.color.copy(c); a.o.position.set(x, y, z + 0.5); a.o.visible = true;
  b.t = 0; b.life = 0.9; b.sc = sc; b.o.material.color.copy(c); b.o.position.set(x, y, z + 0.4); b.o.visible = true;
}
function updFx(dt) {
  fx.star.forEach((a, i) => {
    const b = fx.ring[i];
    if (a.t < a.life) { a.t += dt; const k = Math.min(1, a.t / a.life); a.o.scale.setScalar(a.sc * (0.6 + 2.2 * k)); a.o.material.opacity = 1 - k; a.o.material.rotation = k * 1.5; if (k >= 1) a.o.visible = false; }
    if (b.t < b.life) { b.t += dt; const k = Math.min(1, b.t / b.life); b.o.scale.setScalar(b.sc * (0.5 + 3.4 * k)); b.o.material.opacity = (1 - k) * 0.9; if (k >= 1) b.o.visible = false; }
  });
}
// sonar visuals
const HALF = P.ping_half_deg * Math.PI / 180;
const sonar = new THREE.Group(); scene.add(sonar);
const aimFill = mesh(new THREE.RingGeometry(0.01, 1, 24, 1, -HALF, 2 * HALF), track(new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))); aimFill.scale.setScalar(7); sonar.add(aimFill);
const pingRing = mesh(new THREE.RingGeometry(0.9, 1, 48, 1, -HALF, 2 * HALF), track(new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))); pingRing.visible = false; sonar.add(pingRing);
const pingFill = mesh(new THREE.RingGeometry(0.01, 1, 32, 1, -HALF, 2 * HALF), track(new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))); pingFill.visible = false; sonar.add(pingFill);

// ---------- entities ----------
const pearls = [], chests = [], creatures = [], vents = [];
P.pearls.forEach((a) => {
  const m = track(new THREE.MeshStandardMaterial({ color: 0xfdf4ff, emissive: 0xc4b5fd, emissiveIntensity: 0.9, roughness: 0.2, transparent: true }));
  const o = mesh(new THREE.SphereGeometry(0.42, 14, 10), m, a[0], a[1], 0);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xe9d5ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(2.4); o.add(halo);
  scene.add(o); pearls.push({ x: a[0], y: a[1], got: false, reveal: 0, o, halo, m, ph: rnd() * 6 });
});
P.chests.forEach((x) => { const e = newEnt('chest'); e.holder.position.set(x, 0, 0.3); chests.push({ x, y: 0.6, open: false, reveal: 0, e, flash: 0 }); });
P.creatures.forEach((a) => {
  const e = newEnt(a[0]), crab = a[0] === 'crab';
  creatures.push({ kind: a[0], x: a[1], y: crab ? 0 : a[2], hx: a[1], hy: crab ? 0 : a[2], vx: 0, vy: 0, state: 'shy', hits: 0, hitT: 0, reveal: 0, e, ph: rnd() * 6, r: a[0] === 'whale' ? 1.3 : (a[0] === 'dolphin' ? 1.1 : 0.55), tgt: null, face: 1, z: (rnd() - 0.5) * 2 });
});
P.vents.forEach((x) => { const o = mesh(new THREE.ConeGeometry(0.7, 0.8, 8), mat(0x64748b), x, 0.4, 0.5); scene.add(o); vents.push({ x, cd: 0, o }); });
const subE = newEnt('sub'), diverE = newEnt('diver');
let bi = 0; vents.forEach((v) => { for (let k = 0; k < 14; k++) { const i = bi++; bubHome[i] = v.x; bubPos[i * 3 + 1] = rnd() * P.vent_height; bubVel[i] = 1.5 + rnd() * 1.5; } });
loadAll();

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const popBox = $('pops');
const pops = [];
function pop(txt, x, y, color) {
  const d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.color = color || '#fff'; popBox.appendChild(d);
  pops.push({ d, x, y, t: 0 });
}
function updPops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt;
    const v = new THREE.Vector3(p.x, p.y + p.t * 1.6, 1).project(camera);
    p.d.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; p.d.style.top = ((-v.y * 0.5 + 0.5) * 720) + 'px'; p.d.style.opacity = String(Math.max(0, 1.2 - p.t));
    if (p.t > 1.2) { p.d.remove(); pops.splice(i, 1); }
  }
}
function setHint(t, secs) { S.hint = t; S.hintT = secs || 3; }

// ---------- gameplay ----------
function comboMult() { return Math.min(P.combo_max, 1 + Math.floor(S.combo / 2)); }
function award(base, x, y, color) {
  const m = comboMult(); S.score += base * m; S.combo++; S.comboT = P.combo_window;
  pop('+' + (base * m) + (m > 1 ? ' x' + m : ''), x, y + 0.8, color);
  const m2 = comboMult();
  if (m2 > m) { burst(S.sub.x, S.sub.y + 1.2, 0.5, 0xfcd34d, 2.2); voice('guide_celebrate'); pop('COMBO x' + m2 + '!', S.sub.x, S.sub.y + 2.4, '#fcd34d'); }
}
function checkGate(z) {
  if (!S.gate[z] && S.got[z] >= P.quotas[z]) {
    S.gate[z] = true; S.score += P.zone_clear_points; S.oxy = Math.min(P.oxygen_max, S.oxy + P.zone_clear_oxygen);
    burst(gates[z].x, 9, 0, 0x5eead4, 4); sfx('zone'); voice('guide_party_start');
    setHint(z === 2 ? 'Exit grotto open! Swim to the far right to finish!' : 'Gate open! Swim on to the next reef zone ->', 5);
    pop('GATE OPEN +' + P.zone_clear_points, S.sub.x, S.sub.y + 2.5, '#5eead4');
  }
}
function gainPearl(n, zone) { S.got[zone] += n; S.pearlsTotal += n; checkGate(zone); }
function openChest(c) {
  c.open = true; S.chests++; S.oxy = Math.min(P.oxygen_max, S.oxy + P.chest_oxygen);
  award(P.chest_points, c.x, c.y + 1, '#fcd34d'); gainPearl(P.chest_pearls, zoneOf(c.x));
  burst(c.x, c.y + 0.8, 0.5, 0xfcd34d, 3); sfx('chest'); voice('guide_celebrate'); setHint('Chest opened! +' + P.chest_pearls + ' pearls and fresh air!', 3);
  const a = c.e.acts; if (a.act) { if (a.idle) a.idle.fadeOut(0.2); a.act.reset().play(); }
}
function calm(c) {
  c.state = 'friend'; S.friends++; S.calmed++; award(P.creature_points, c.x, c.y + 1, '#fb7185');
  burst(c.x, c.y, 0.5, 0xfb7185, 2.4); sfx('calm'); voice('guide_follow'); setHint('New friend! Follow it - it knows where the pearls are!', 3.5);
}
function onPingHit(kind, o) {
  const z = zoneOf(S.sub.x), rv = P.reveal_seconds[z];
  if (kind === 'pearl') { o.reveal = rv; burst(o.x, o.y, 0.5, 0xc4b5fd, 0.9); }
  else if (kind === 'chest') {
    o.reveal = rv;
    if (!o.open) { if (Math.hypot(o.x - S.sub.x, o.y - S.sub.y) <= P.chest_range) openChest(o); else { burst(o.x, o.y + 0.6, 0.5, 0x67e8f9, 1.2); setHint('Chest is sealed - bring the sub within ' + P.chest_range + 'm and ping it!', 2.5); } }
  } else if (kind === 'creature') {
    o.reveal = rv; if (o.state !== 'shy') return;
    o.hits++; o.hitT = P.hit_decay; burst(o.x, o.y, 0.5, 0x67e8f9, 1.2);
    pop(o.hits + '/' + P.need[o.kind], o.x, o.y + 1, '#a5f3fc');
    if (o.hits >= P.need[o.kind]) calm(o);
  }
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); }
function startPing() {
  S.pingCd = P.ping_cooldown; S.pings++; S.ping = { t: 0, a: S.aim, hit: new Set() }; sfx('ping');
  burst(S.sub.x + Math.cos(S.aim) * 1.2, S.sub.y + Math.sin(S.aim) * 1.2, 1, 0x67e8f9, 1.0);
}
function updPing(dt) {
  S.pingCd = Math.max(0, S.pingCd - dt);
  const p = S.ping; if (!p) { pingRing.visible = false; pingFill.visible = false; return; }
  p.t += dt; const k = Math.min(1, p.t / P.ping_duration), R = P.ping_range * (1 - (1 - k) * (1 - k));
  const test = (kind, o, oy) => {
    if (p.hit.has(o)) return; const dx = o.x - S.sub.x, dy = (oy === undefined ? o.y : oy) - S.sub.y, d = Math.hypot(dx, dy);
    if (d <= R && (d < 1.5 || angDiff(Math.atan2(dy, dx), p.a) <= HALF)) { p.hit.add(o); onPingHit(kind, o); }
  };
  pearls.forEach((o) => { if (!o.got) test('pearl', o); });
  chests.forEach((o) => test('chest', o));
  creatures.forEach((o) => test('creature', o));
  sonar.position.set(S.sub.x, S.sub.y, 1.2);
  pingRing.visible = pingFill.visible = true; pingRing.scale.setScalar(Math.max(0.1, R)); pingFill.scale.setScalar(Math.max(0.1, R));
  pingRing.material.opacity = 1 - k * 0.8; pingFill.material.opacity = 0.22 * (1 - k);
  pingRing.rotation.z = pingFill.rotation.z = p.a; // keep the ring where the ping was fired
  if (k >= 1) S.ping = null;
}

function collide(o, r, limX) {
  let imp = 0;
  if (limX !== undefined && o.x > limX) { if (o.vx > 0) { imp = Math.max(imp, o.vx); o.vx = 0; } o.x = limX; }
  if (o.x < 1.2) { o.x = 1.2; if (o.vx < 0) o.vx = 0; }
  if (o.y < r) { if (o.vy < 0) { imp = Math.max(imp, -o.vy * 0.3); o.vy = 0; } o.y = r; }
  if (o.y > H - r) { if (o.vy > 0) { imp = Math.max(imp, o.vy * 0.3); o.vy = 0; } o.y = H - r; }
  for (const b of boxes) {
    const cx = Math.max(b.x0, Math.min(o.x, b.x1)), cy = Math.max(b.y0, Math.min(o.y, b.y1)), dx = o.x - cx, dy = o.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    let nx, ny, pen;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; pen = r - d; }
    else { const l = o.x - b.x0, rr = b.x1 - o.x, t = b.y1 - o.y, bt = o.y - b.y0, m = Math.min(l, rr, t, bt); nx = m === l ? -1 : (m === rr ? 1 : 0); ny = m === t ? 1 : (m === bt ? -1 : 0); if (nx !== 0) ny = 0; pen = m + r; }
    o.x += nx * pen; o.y += ny * pen;
    const vn = o.vx * nx + o.vy * ny; if (vn < 0) { imp = Math.max(imp, -vn); o.vx -= vn * nx; o.vy -= vn * ny; }
  }
  return imp;
}
function gateLimit() { for (let z = 0; z < 3; z++) if (!S.gate[z]) return (z + 1) * ZL - P.sub_radius - 0.3; return XEND + 6; }

// steering helper shared by the AI pilot and friendly creatures
function corridor(x0, x1, rad) {
  let lo = rad, hi = H - rad;
  for (const b of boxes) { if (b.x1 > x0 && b.x0 < x1) { if (b.kind === 'pillar') lo = Math.max(lo, b.y1 + rad + 0.3); else hi = Math.min(hi, b.y0 - rad - 0.3); } }
  return [lo, hi];
}
function steerVec(x, y, tx, ty, rad) {
  const dir = tx >= x ? 1 : -1, lk = Math.min(4, Math.abs(tx - x)), c = dir > 0 ? corridor(x - rad, x + rad + lk, rad) : corridor(x - rad - lk, x + rad, rad);
  const ty2 = c[0] > c[1] ? (c[0] + c[1]) / 2 : Math.max(c[0], Math.min(c[1], ty));
  const my = Math.max(-1, Math.min(1, (ty2 - y) * 1.3));
  const mx = Math.abs(tx - x) < 0.5 ? 0 : dir * (Math.abs(y - ty2) < 1.6 ? 1 : 0.12);
  return { x: mx, y: my };
}

// ---------- AI buddy ----------
function aiRoleNow() { return (!seen.p1 && !seen.p2) ? 'BOTH' : ((seen.p2 && !seen.p1) ? 'P1' : 'P2'); }
function aiPilot() {
  const s = S.sub, z = zoneOf(s.x); let tgt = null, bd = 1e9;
  const lampR = P.lamp_radius[z];
  pearls.forEach((p) => { if (p.got || zoneOf(p.x) !== z) return; const d = Math.hypot(p.x - s.x, p.y - s.y); if ((p.reveal > 0.6 || d < lampR) && d < bd) { bd = d; tgt = { x: p.x, y: p.y }; } });
  chests.forEach((c) => { if (c.open || c.reveal <= 0.6 || zoneOf(c.x) !== z) return; const d = Math.hypot(c.x - s.x, c.y - s.y); if (d < 40 && d - 6 < bd) { bd = d - 6; tgt = { x: c.x, y: c.y + 2.2 }; } });
  creatures.forEach((c) => { if (c.state === 'friend' && c.tgt && Math.hypot(c.x - s.x, c.y - s.y) < 40 && bd > 12) { tgt = { x: c.tgt.x, y: c.tgt.y }; bd = 12; } });
  if (S.gate[z]) tgt = { x: (z + 1) * ZL + 3, y: 9 }; else if (!tgt) {
    const lo = z * ZL + 8, hi = (z + 1) * ZL - 6;
    if (s.x > hi) S.exploreDir = -1; else if (s.x < lo) S.exploreDir = 1;
    tgt = { x: s.x + 12 * S.exploreDir, y: 8 + 5 * Math.sin(S.t * 0.45) };
  }
  S.aiTgt = [Math.round(tgt.x), Math.round(tgt.y)];
  const v = steerVec(s.x, s.y, tgt.x, tgt.y, P.sub_radius);
  const far = Math.abs(tgt.x - s.x) > 18 && S.oxy > 45;
  return { x: v.x, y: v.y, boost: far };
}
function aiSonar() {
  const s = S.sub; let best = null, bd = 1e9;
  const consider = (x, y, w) => { const d = Math.hypot(x - s.x, y - s.y); if (d < P.ping_range - 2 && d * w < bd) { bd = d * w; best = { x, y }; } };
  pearls.forEach((p) => { if (!p.got && p.reveal < 1.5) consider(p.x, p.y, 1); });
  chests.forEach((c) => { if (c.open) return; const d = Math.hypot(c.x - s.x, c.y - s.y); consider(c.x, c.y, d <= P.chest_range ? 0.1 : (c.reveal < 1.5 ? 1 : 4)); });
  creatures.forEach((c) => { if (c.state !== 'friend') consider(c.x, c.y, 1.0); });
  let ang, fire = false;
  if (best) { ang = Math.atan2(best.y - s.y, best.x - s.x); fire = S.pingCd <= 0 && angDiff(ang, S.aim) < HALF * 0.55; }
  else { ang = (s.face > 0 ? 0 : Math.PI) + Math.sin(S.t * 1.3) * 0.75; fire = S.pingCd <= 0 && S.t - S.lastAiPing > 2.2; }
  if (fire) S.lastAiPing = S.t;
  return { ang, fire };
}

// ---------- input ----------
function readInputs() {
  const k = (c) => !!keys[c];
  const p1 = { x: (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), y: (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), boost: k('Space') };
  const p2 = { x: (k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0), y: (k('ArrowUp') ? 1 : 0) - (k('ArrowDown') ? 1 : 0), fire: k('Enter') };
  let pads = []; try { pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch (e) { pads = []; }
  for (let i = 0; i < 4; i++) {
    const gp = pads[i]; if (!gp || !gp.connected) continue;
    const seat = (i % 2 === 0) ? p1 : p2;
    let ax = gp.axes[0] || 0, ay = -(gp.axes[1] || 0);
    if (Math.abs(ax) < 0.18) ax = 0; if (Math.abs(ay) < 0.18) ay = 0;
    const b = (n) => !!(gp.buttons[n] && gp.buttons[n].pressed);
    if (b(14)) ax -= 1; if (b(15)) ax += 1; if (b(12)) ay += 1; if (b(13)) ay -= 1;
    seat.x = Math.max(-1, Math.min(1, seat.x + ax)); seat.y = Math.max(-1, Math.min(1, seat.y + ay));
    if (b(0)) { if (seat === p1) seat.boost = true; else seat.fire = true; }
    if (ax || ay || b(0)) { const w = seat === p1 ? 'p1' : 'p2'; seen[w] = true; lastHuman[w] = S.t; }
  }
  S.p1Act = !!(p1.x || p1.y || p1.boost); S.p2Act = !!(p2.x || p2.y || p2.fire);
  if (S.p1Act) lastHuman.p1 = S.t; if (S.p2Act) lastHuman.p2 = S.t;
  return { p1, p2 };
}

// ---------- update ----------
function resetGame() {
  S.phase = 'play'; S.t = 0; S.score = 0; S.combo = 0; S.comboT = 0; S.oxy = P.oxygen_max; S.got = [0, 0, 0]; S.gate = [false, false, false];
  S.friends = 0; S.chests = 0; S.calmed = 0; S.pings = 0; S.pearlsTotal = 0; S.zone = 0; S.hint = ''; S.hintT = 0; S.pingCd = 0; S.ping = null; S.endT = 0; S.bumpCd = 0;
  S.exploreDir = 1; S.aim = 0; S.lastAiPing = 0; S.lastMult = 1;
  Object.assign(S.sub, { x: 4, y: 7, vx: 0, vy: 0, face: 1, boost: false });
  lastHuman.p1 = lastHuman.p2 = -99;
  pearls.forEach((p) => { p.got = false; p.reveal = 0; p.o.visible = true; });
  chests.forEach((c) => { c.open = false; c.reveal = 0; const a = c.e.acts; if (a.act) { a.act.stop(); } if (a.idle) { a.idle.reset().play(); a.idle.setEffectiveWeight(1); } });
  creatures.forEach((c) => { c.state = 'shy'; c.hits = 0; c.x = c.hx; c.y = c.hy; c.vx = c.vy = 0; c.reveal = 0; c.tgt = null; });
  vents.forEach((v) => { v.cd = 0; });
  gates.forEach((g) => { g.curtain.material.opacity = 0.3; g.curtain.visible = true; });
  $('end-box').style.display = 'none'; voice('guide_coop_join'); setHint('P1 swims (WASD, Space = boost). P2 aims sonar (Arrows) and pings (Enter)!', 6);
}
function endGame(win) {
  S.phase = win ? 'win' : 'lose'; S.endT = 0;
  if (win) { S.score += Math.round(S.oxy * P.win_oxygen_points); sfx('win'); voice('guide_party_win'); burst(S.sub.x, S.sub.y, 1, 0xfcd34d, 5); } else sfx('lose');
  try { const b = Number(localStorage.getItem('wishsmith_reef_best') || 0); S.best = Math.max(b, S.score); localStorage.setItem('wishsmith_reef_best', String(S.best)); } catch (e) { S.best = Math.max(S.best, S.score); }
  const eb = $('end-box');
  eb.innerHTML = '<h2>' + (win ? 'Reef Explored!' : 'Out of Air!') + '</h2><p>Score ' + S.score + ' &middot; Best ' + S.best + '</p><p>Pearls ' + S.pearlsTotal + ' &middot; Friends ' + S.friends + ' &middot; Chests ' + S.chests + '</p><p class="sm">Press R to retry (or Enter / Space)</p>';
  eb.style.display = 'block';
}
function update(dt) {
  const inp = readInputs();
  S.t += dt;
  if (S.phase !== 'play') { S.endT += dt; return; }
  // AI seat management: the buddy fills whichever seat no human has used yet (Tab overrides)
  if (!S.aiManual) { S.ai = !(seen.p1 && seen.p2); S.aiRole = aiRoleNow(); }
  let p1 = inp.p1, p2 = inp.p2, aimAng = null;
  if (S.ai) {
    if (S.aiRole !== 'P1') { const a = aiSonar(); if (S.t - lastHuman.p2 > 1.2) { aimAng = a.ang; p2 = { x: 0, y: 0, fire: a.fire }; } }
    if (S.aiRole !== 'P2' && S.t - lastHuman.p1 > 1.2) p1 = aiPilot();
  }
  const sb = S.sub, z = zoneOf(sb.x);
  if (z !== S.zone) { S.zone = z; setHint('Zone ' + (z + 1) + ': ' + P.zone_names[z] + ' - ' + P.quotas[z] + ' pearls to open the gate', 4); sfx('zone'); if (z === 2) voice('race_final_lap'); }
  // sub motion (buoyancy drift, no gravity)
  const sp = P.sub_speed * (p1.boost ? P.boost_mult : 1); let ix = p1.x, iy = p1.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  const kk = 1 - Math.exp(-P.sub_accel * dt);
  sb.vx += (ix * sp - sb.vx) * kk; sb.vy += (iy * sp + Math.sin(S.t * 1.7) * 0.5 - sb.vy) * kk;
  sb.boost = !!p1.boost && (ix !== 0 || iy !== 0);
  sb.x += sb.vx * dt; sb.y += sb.vy * dt;
  const imp = collide(sb, P.sub_radius, gateLimit());
  S.bumpCd = Math.max(0, S.bumpCd - dt);
  if (imp > P.bump_speed && S.bumpCd <= 0) { S.bumpCd = 0.8; S.oxy -= P.bump_oxygen; S.shake = 0.3; sfx('bump'); burst(sb.x, sb.y, 0.5, 0xffffff, 1); pop('-' + P.bump_oxygen + ' air', sb.x, sb.y + 1.4, '#fda4af'); }
  if (Math.abs(sb.vx) > 0.6) sb.face = sb.vx > 0 ? 1 : -1;
  // sonar aim + ping
  let tx = p2.x, ty = p2.y;
  if (aimAng !== null) { tx = Math.cos(aimAng); ty = Math.sin(aimAng); }
  if (tx || ty) { const want = Math.atan2(ty, tx); let d = want - S.aim; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const st = P.aim_turn_rate * dt; S.aim += Math.abs(d) < st ? d : Math.sign(d) * st; }
  if (p2.fire && S.pingCd <= 0) startPing();
  updPing(dt);
  // pearls
  const lampR = P.lamp_radius[z];
  pearls.forEach((p) => {
    if (p.got) return; p.reveal = Math.max(0, p.reveal - dt);
    const d = Math.hypot(p.x - sb.x, p.y - sb.y), lv = Math.max(0, Math.min(1, 1.3 - d / lampR)) * 0.75, vis = Math.max(Math.min(1, p.reveal), lv);
    p.m.opacity = 0.06 + 0.94 * vis; p.m.emissiveIntensity = 0.3 + 1.2 * vis; p.halo.material.opacity = vis; p.o.position.y = p.y + Math.sin(S.t * 2 + p.ph) * 0.12;
    if (d < P.pearl_radius) { p.got = true; p.o.visible = false; gainPearl(1, zoneOf(p.x)); award(P.pearl_points, p.x, p.y, '#e9d5ff'); burst(p.x, p.y, 0.5, 0xe9d5ff, 1.6); sfx('pearl'); }
  });
  chests.forEach((c) => {
    c.reveal = Math.max(0, c.reveal - dt);
    const d = Math.hypot(c.x - sb.x, c.y - sb.y), lv = Math.max(0, Math.min(1, 1.3 - d / lampR)) * 0.75, vis = c.open ? 1 : Math.max(Math.min(1, c.reveal), lv);
    setGhost(c.e, 0.25 + 0.75 * vis);
  });
  // vents
  vents.forEach((v) => {
    v.cd = Math.max(0, v.cd - dt);
    if (v.cd <= 0 && Math.abs(sb.x - v.x) < P.vent_radius && sb.y < P.vent_height) { v.cd = P.vent_cooldown; S.oxy = Math.min(P.oxygen_max, S.oxy + P.vent_oxygen); sfx('vent'); burst(v.x, sb.y, 0.5, 0x67e8f9, 1.6); pop('+' + P.vent_oxygen + ' air', v.x, sb.y + 1.5, '#a5f3fc'); }
  });
  updCreatures(dt);
  // combo + oxygen
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  const cut = Math.min(P.friend_drain_cut_max, S.friends * P.friend_drain_cut);
  S.oxy -= (P.oxygen_drain[z] * (1 - cut) + (sb.boost ? P.boost_drain : 0)) * dt;
  if (S.oxy < 25 && Math.floor(S.t * 2) % 4 === 0 && Math.floor((S.t - dt) * 2) % 4 !== 0) sfx('low');
  if (S.oxy <= 0) { S.oxy = 0; endGame(false); return; }
  if (S.gate[2] && sb.x >= XEND) { endGame(true); return; }
}
function updCreatures(dt) {
  const sb = S.sub, z = zoneOf(sb.x), claimed = [];
  creatures.forEach((c) => {
    c.reveal = Math.max(0, c.reveal - dt); c.hitT = Math.max(0, c.hitT - dt); if (c.hitT <= 0) c.hits = 0;
    const d = Math.max(0.01, Math.hypot(c.x - sb.x, c.y - sb.y)), crab = c.kind === 'crab';
    let dx = 0, dy = 0, spd = 0;
    if (c.state === 'shy') {
      if (d < P.shy_radius[z]) { dx = (c.x - sb.x) / d; dy = crab ? 0 : (c.y - sb.y) / d; if (crab) dx = dx >= 0 ? 1 : -1; spd = P.shy_speed[z]; }
      else { const hx = c.hx + Math.sin(S.t * 0.5 + c.ph) * 2, hy = crab ? 0 : c.hy + Math.sin(S.t * 0.7 + c.ph); dx = hx - c.x; dy = hy - c.y; const l = Math.hypot(dx, dy); if (l > 0.25) { dx /= l; dy /= l; spd = Math.min(2, l * 1.5); } }
    } else {
      let tg = null, bd = 1e9;
      pearls.forEach((p) => { if (p.got || zoneOf(p.x) !== z || claimed.indexOf(p) >= 0) return; const dd = Math.hypot(p.x - sb.x, p.y - sb.y); if (dd < bd) { bd = dd; tg = p; } });
      chests.forEach((q) => { if (q.open || zoneOf(q.x) !== z || claimed.indexOf(q) >= 0) return; const dd = Math.hypot(q.x - sb.x, q.y - sb.y); if (dd < bd) { bd = dd; tg = q; } });
      if (tg) claimed.push(tg);
      c.tgt = tg ? { x: tg.x, y: tg.y + (tg.open === undefined ? 0 : 1.6) } : (S.gate[z] ? { x: (z + 1) * ZL - 1, y: 9 } : null);
      const goal = c.tgt || { x: sb.x - 2.5 * sb.face, y: sb.y + 1.8 };
      const away = Math.hypot(c.x - sb.x, c.y - sb.y);
      if (away > 55) { c.x = sb.x; c.y = sb.y + 1; }
      if (crab) { const gx = (c.tgt && c.tgt.y < 3) ? c.tgt.x : sb.x; dx = Math.abs(gx - c.x) < 0.6 ? 0 : (gx > c.x ? 1 : -1); spd = P.friend_speed * 0.5; }
      else if (away < 24 && Math.hypot(goal.x - c.x, goal.y - c.y) > 1.2) { const v = steerVec(c.x, c.y, goal.x, goal.y, c.r); dx = v.x; dy = v.y; spd = P.friend_speed; }
      else if (away >= 24) { const v = steerVec(c.x, c.y, sb.x, sb.y, c.r); dx = v.x; dy = v.y; spd = P.friend_speed; }
    }
    const kk = Math.min(1, dt * 4); c.vx += (dx * spd - c.vx) * kk; c.vy += (dy * spd - c.vy) * kk;
    c.x += c.vx * dt; c.y += c.vy * dt; collide(c, c.r);
    if (crab) c.y = 0;
    if (Math.abs(c.vx) > 0.4) c.face = c.vx > 0 ? 1 : -1;
    const lampR = P.lamp_radius[z], lv = Math.max(0, Math.min(1, 1.3 - d / lampR)) * 0.75;
    setGhost(c.e, c.state === 'friend' ? 1 : 0.3 + 0.7 * Math.max(Math.min(1, c.reveal), lv));
  });
}

// ---------- visuals ----------
function face(e, dirx, vy, dt, extraRoll) {
  const want = dirx > 0 ? 0 : Math.PI; let d = want - e.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  e.yaw += d * Math.min(1, dt * 8); e.holder.rotation.set(0, e.yaw, 0);
  e.holder.rotateZ(Math.max(-0.5, Math.min(0.5, vy * 0.05)) + (extraRoll || 0));
}
function updVisuals(dt) {
  const t = S.t, sb = S.sub;
  mixers.forEach((m) => m.update(dt));
  face(subE, sb.face, sb.vy, dt); subE.holder.position.set(sb.x, sb.y + Math.sin(t * 2.1) * 0.08, 0);
  // diver = sonar operator tethered behind the sub, pointing the cone
  const ax = Math.cos(S.aim), ay = Math.sin(S.aim), dxp = sb.x - sb.face * 2.4, dyp = sb.y + 1.5 + Math.sin(t * 1.9) * 0.2;
  diverE.holder.position.x += (dxp - diverE.holder.position.x) * Math.min(1, dt * 4); diverE.holder.position.y += (dyp - diverE.holder.position.y) * Math.min(1, dt * 4); diverE.holder.position.z = 0.6;
  diverE.yaw += ((ax >= 0 ? 0 : Math.PI) - diverE.yaw) * Math.min(1, dt * 6); diverE.holder.rotation.set(0, diverE.yaw, 0); diverE.holder.rotateZ(ay * 0.5);
  lamp.position.set(sb.x + sb.face * 1.8, sb.y + 0.5, 2.5);
  sonar.position.set(sb.x, sb.y, 1.2); aimFill.rotation.z = S.aim;
  aimFill.material.opacity = S.pingCd <= 0 ? 0.13 + 0.04 * Math.sin(t * 6) : 0.04;
  creatures.forEach((c) => {
    const crab = c.kind === 'crab', e = c.e;
    e.holder.position.set(c.x, c.y + (crab ? 0 : Math.sin(t * 2 + c.ph) * 0.12), c.z);
    face(e, c.face, c.vy, dt, c.kind === 'seahorse' ? Math.sin(t * 2 + c.ph) * 0.12 : 0);
    if (c.state === 'friend') e.holder.scale.setScalar(1 + 0.05 * Math.sin(t * 6 + c.ph)); else e.holder.scale.setScalar(1);
  });
  chests.forEach((c) => { c.e.holder.position.set(c.x, 0, 0.3); });
  pearls.forEach((p) => { p.o.rotation.y += dt; });
  kelp.forEach((k) => { k.rotation.z = Math.sin(t * 0.9 + k.userData.ph) * 0.12; });
  gates.forEach((g, i) => {
    const open = S.gate[i], tgt = open ? 0 : 0.28 + 0.06 * Math.sin(t * 3);
    g.curtain.material.opacity += (tgt - g.curtain.material.opacity) * Math.min(1, dt * 3);
    g.postM.emissive.set(open ? 0x5eead4 : TH.accent); g.postM.emissiveIntensity = 0.5 + 0.3 * Math.sin(t * 3 + i);
  });
  // bubbles
  const pa = bubGeo.attributes.position, cx = camera.position.x;
  for (let i = 0; i < NB; i++) {
    bubPos[i * 3 + 1] += bubVel[i] * dt; bubPos[i * 3] += Math.sin(t * 2 + i) * 0.1 * dt;
    if (bubHome[i] >= 0) { if (bubPos[i * 3 + 1] > P.vent_height) { bubPos[i * 3 + 1] = 0.6; bubPos[i * 3] = bubHome[i] + (rnd() - 0.5) * 0.9; } else if (Math.abs(bubPos[i * 3] - bubHome[i]) > 1) bubPos[i * 3] = bubHome[i]; }
    else { if (bubPos[i * 3 + 1] > H) bubPos[i * 3 + 1] = 0.3; if (bubPos[i * 3] < cx - 26) bubPos[i * 3] += 52; else if (bubPos[i * 3] > cx + 26) bubPos[i * 3] -= 52; }
  }
  pa.needsUpdate = true;
  // atmosphere by zone depth
  const f = Math.max(0, Math.min(2, sb.x / ZL)), a = Math.floor(f), b = Math.min(2, a + 1), u = f - a;
  scene.background.copy(ZCOL[a]).lerp(ZCOL[b], u); scene.fog.color.copy(scene.background); scene.fog.density = 0.014 + 0.004 * f;
  // camera
  S.shake = Math.max(0, S.shake - dt);
  const cxT = Math.max(15, Math.min(XEND - 12, sb.x + sb.face * 2.5));
  camera.position.x += (cxT - camera.position.x) * Math.min(1, dt * 3.2);
  camera.position.y = 10.3 + (sb.y - 10) * 0.18 + (S.shake > 0 ? (Math.random() - 0.5) * 0.4 : 0);
  camera.lookAt(camera.position.x, 9.6, 0);
  backdrop.position.x = camera.position.x; surface.position.x = camera.position.x;
  key.position.set(camera.position.x + 10, 22, 14); key.target.position.set(camera.position.x, 5, 0);
  updFx(dt); updPops(dt);
}
let hudT = 0;
function updHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const z = S.zone, q = P.quotas[z];
  $('hud-tl').innerHTML = '<b>REEF EXPLORER SUB</b><br>Zone ' + (z + 1) + ': ' + P.zone_names[z] + '<br>Pearls ' + S.got[z] + ' / ' + q + (S.gate[z] ? ' (gate open)' : '') + '<br>Friends ' + S.friends + ' &middot; Chests ' + S.chests;
  $('score-box').innerHTML = '<b>SCORE ' + S.score + '</b><br>Combo x' + comboMult() + (S.combo > 0 ? ' (' + S.combo + ')' : '') + '<br>Pearls total ' + S.pearlsTotal;
  const pc = Math.max(0, Math.min(100, S.oxy / P.oxygen_max * 100));
  $('sub-box').innerHTML = '<b>AIR ' + Math.ceil(S.oxy) + '</b><div class="bar"><i style="width:' + pc + '%;background:' + (pc < 25 ? '#ef4444' : '#5eead4') + '"></i></div>Sonar ' + (S.pingCd <= 0 ? 'READY' : (S.pingCd).toFixed(1) + 's') + '<br>AI buddy: ' + (S.ai ? 'ON (plays ' + S.aiRole + ')' : 'off') + ' [Tab]';
  let h = S.hint;
  if (S.hintT <= 0 || !h) { h = S.oxy < 25 ? 'Low air! Dive into a bubble vent or open a chest!' : (S.gate[z] ? 'Gate is open - swim on to the right!' : ['P2: ping (Enter) to light up hidden pearls, P1: grab them!', 'Calm shy sea friends with pings: they lead you to pearls.', 'Chests open when pinged with the sub close by.'][Math.floor(S.t / 8) % 3]); }
  if (S.phase !== 'play') h = S.phase === 'win' ? 'You explored the whole reef together!' : 'The air ran out - try again!';
  $('hint-box').textContent = h;
}

// ---------- boot ----------
const LOOP = { last: performance.now() };
const SIMX = Math.max(1, Math.min(20, Number(new URLSearchParams(location.search).get('simx')) || 1));
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - LOOP.last) / 1000)); LOOP.last = now;
  if (S.hintT > 0) S.hintT -= dt;
  for (let i = 0; i < SIMX; i++) update(dt);
  updVisuals(dt); updHud(dt);
  renderer.render(scene, camera);
}
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'Tab') { if (!e.repeat) { S.ai = !S.ai; S.aiManual = true; if (S.ai) S.aiRole = aiRoleNow(); setHint('AI buddy ' + (S.ai ? 'ON (plays ' + S.aiRole + ')' : 'off'), 2.5); } return; }
  if (e.code === 'KeyR') { resetGame(); return; }
  if (S.phase !== 'play' && S.endT > 1.2 && (e.code === 'Enter' || e.code === 'Space')) { resetGame(); return; }
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });
window.addEventListener('beforeunload', () => { disposables.forEach((d) => { try { d.dispose(); } catch (e) { /* ignore */ } }); renderer.dispose(); });
resetGame();
requestAnimationFrame(frame);
