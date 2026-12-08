// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Parade Groove March (critter_band_parade): dual-target kit (Three.js WebGL2 + Godot 4.4).
// Two twin leaders (red panda + penguin) march to a tempo-locked groove, recruit sleepy critters
// into a sine-wiggling conga line, hit beat gates and hop parade obstacles in sync.
// Exports: buildPassport(recipe), buildWeb(recipe), buildGodot(recipe) (+ helpers defaultParams, genStages).

const CRITTER_TYPES = ['koala', 'frog', 'worm'];

const STAGE_THEMES = [
  { name: 'Sunny Street Stroll', sky_top: '#4fb8ff', sky_bottom: '#dff6ff', ground_a: '#7bd66b', ground_b: '#6cc95d', road: '#f3d9a4', accent: '#ffd23f', fog: '#dff6ff' },
  { name: 'Balloon Boulevard', sky_top: '#ff8fc7', sky_bottom: '#ffe6f2', ground_a: '#8ee3c3', ground_b: '#7ad9b7', road: '#ffd1e8', accent: '#ff5fa8', fog: '#ffe6f2' },
  { name: 'Disco Drive', sky_top: '#3a2a8f', sky_bottom: '#ff7ac6', ground_a: '#4a3d82', ground_b: '#3c3170', road: '#3a2f6b', accent: '#5df2ff', fog: '#9b4fb0' },
  { name: 'Confetti Canyon', sky_top: '#ff9f43', sky_bottom: '#ffecb3', ground_a: '#e08a4a', ground_b: '#d27b3d', road: '#ffe0a0', accent: '#ff4d6d', fog: '#ffecb3' },
  { name: 'Grand Finale Gala', sky_top: '#1b1464', sky_bottom: '#ff9ee5', ground_a: '#5a3fa3', ground_b: '#4b3290', road: '#fff0b3', accent: '#ffe14d', fog: '#b36ad0' },
];

const STAGE_PATTERNS = [
  'S G H S G H S G H S G H',
  'S G B H S G H B G S H G B H',
  'S H G B S G H G B H S G H B G H',
  'S G H G B S H B G H S G B H G H B',
  'S G H G B H S G G H B G H G B H G H',
];

// Deterministic course layout. Units: beat distance D (metres per beat at base march speed).
export function genStages() {
  const D = 3;
  const bpms = [100, 112, 124, 136, 148];
  const lens = [150, 168, 186, 204, 216];
  const gapBase = { S: 12, G: 18, H: 18, B: 15 };
  const lanes = [-1.7, 1.7, 0, 1.7, -1.7];
  const stages = [];
  for (let i = 0; i < 5; i++) {
    const th = STAGE_THEMES[i];
    const len = lens[i];
    const tighten = [0, 3, 3, 6, 6][i];
    const sleepers = [];
    const gates = [];
    const hurdles = [];
    const coins = [];
    let x = 27;
    let k = 0;
    const toks = STAGE_PATTERNS[i].split(' ');
    for (let t = 0; t < toks.length; t++) {
      const tok = toks[t];
      if (x > len - 24) break;
      if (tok === 'S') {
        const l0 = lanes[k % 5];
        sleepers.push([x, l0, (i + k) % 3]);
        sleepers.push([x + 3, -l0 === 0 ? 1.5 : -l0, (i + k + 1) % 3]);
        for (let c = 0; c < 4; c++) coins.push([x + 6 + c * 1.5, 0.8, l0 * 0.5]);
        k++;
      } else if (tok === 'G') {
        gates.push(x);
        coins.push([x - 2, 0.8, 0], [x, 1.3, 0], [x + 2, 0.8, 0]);
      } else if (tok === 'H') {
        hurdles.push({ x: x, kind: 'bar', z: 0, hw: 99 });
        const hs = [0.9, 1.4, 1.7, 1.4, 0.9];
        for (let c = 0; c < 5; c++) coins.push([x - 3 + c * 1.5, hs[c], 0]);
      } else if (tok === 'B') {
        const bz = (t % 2 === 0) ? -1.2 : 1.2;
        hurdles.push({ x: x, kind: 'drum', z: bz, hw: 0.9 });
        const hs = [0.9, 1.4, 1.7, 1.4, 0.9];
        for (let c = 0; c < 5; c++) coins.push([x - 3 + c * 1.5, hs[c], bz]);
      }
      x += Math.max(9, gapBase[tok] - tighten);
    }
    stages.push({
      name: th.name,
      bpm: bpms[i],
      length: len,
      theme: { sky_top: th.sky_top, sky_bottom: th.sky_bottom, ground_a: th.ground_a, ground_b: th.ground_b, road: th.road, accent: th.accent, fog: th.fog },
      sleepers: sleepers,
      gates: gates,
      hurdles: hurdles,
      coins: coins,
    });
  }
  return stages;
}

export function defaultParams() {
  return {
    gravity: 34,
    jump_v: 9.8,
    dist_per_beat: 3,
    speed_input: 0.35,
    lane_half: 2.7,
    leash: 4.5,
    slot_gap: 1.1,
    max_line: 12,
    wiggle_amp: 0.8,
    wiggle_beats: 4,
    hop_height: 0.22,
    beat_perfect: 0.07,
    beat_good: 0.14,
    gate_zone: 1.7,
    sync_window: 0.25,
    hurdle_h: 0.8,
    crash_stun: 0.7,
    crash_invuln: 1.4,
    drop_on_crash: 2,
    drop_on_miss: 1,
    morale_start: 100,
    morale_crash: 22,
    morale_miss: 12,
    morale_sloppy: 4,
    morale_perfect: 5,
    morale_good: 2,
    morale_recruit: 6,
    countin_beats: 4,
    stages: genStages(),
  };
}

function mergeParams(recipe) {
  const d = defaultParams();
  const p = (recipe && recipe.params && typeof recipe.params === 'object') ? recipe.params : {};
  const out = Object.assign({}, d, p);
  if (!Array.isArray(out.stages) || out.stages.length < 1) out.stages = d.stages;
  return out;
}

function safeJson(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function recipeCore(recipe) {
  const r = recipe || {};
  return {
    id: r.id || 'critter_band_parade',
    genre: r.genre || 'critter_band_parade',
    title: r.title || 'Parade Groove March',
    theme: Object.assign({ sky: '#4fb8ff', ground: '#7bd66b', accent: '#ffd23f' }, r.theme || {}),
    params: mergeParams(r),
  };
}

function tabify(src) {
  return src.replace(/^( {4})+/gm, (m) => '\t'.repeat(m.length / 4));
}

export function buildPassport(recipe) {
  const core = recipeCore(recipe);
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: core.id,
    genre: core.genre,
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_jump', 'p2_jump', 'toggle_ai_partner', 'hop_on_beat'],
    rollback_supported: false,
  };
}

const WEB_JS = String.raw`// MIT License - Wishsmith
// Parade Groove March - Three.js WebGL2 target (generated by critter_band_parade.mjs)
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = __RECIPE_JSON__;
const P = RECIPE.params;
const STAGES = P.stages;
const CRITTERS = ['koala', 'frog', 'worm'];
const FIXED = 1 / 120;
const TAU = Math.PI * 2;

// ---------- small helpers ----------
const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const hash01 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }

// ---------- state (declared before passport so getState works at once) ----------
const G = {
  score: 0, combo: 0, bestCombo: 0, syncHops: 0, perfects: 0, gatesHit: 0, coinsGot: 0, recruited: 0,
  stageIdx: 0, phase: 'countin', phaseT: 0, morale: P.morale_start, time: 0, songT: 0, origin: 0, beatLen: 0.6,
  epoch: 0, ai: true, p2Human: false, fails: 0, won: false, ready: false, rippleT0: -99, shake: 0,
  lastBeat: -99, beatPulse: 0, speedBase: 5, startBarked: false, finishX: 100,
};
const keys = {};
const pad = { prev: [false, false], seen: [false, false] };

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: RECIPE.id,
  genre: RECIPE.genre,
  getState: () => ({
    score: G.score, combo: G.combo, best_combo: G.bestCombo, sync_hops: G.syncHops, perfects: G.perfects,
    gates_hit: G.gatesHit, coins: G.coinsGot, recruited: G.recruited,
    stage: G.stageIdx + 1, stages_total: STAGES.length, phase: G.phase, won: G.won, lost: G.phase === 'fail',
    morale: Math.round(G.morale), line_length: line.length, bpm: STAGES[G.stageIdx].bpm,
    beat_pos: G.phase === 'march' || G.phase === 'countin' ? (G.songT - G.origin) / G.beatLen : 0,
    time: G.time, ai_helper: G.ai, fails: G.fails, finish_x: G.finishX,
    p1: { x: L[0].x, y: L[0].y, z: L[0].z }, p2: { x: L[1].x, y: L[1].y, z: L[1].z },
  }),
  sendKey: (code, holdMs) => {
    const ms = (typeof holdMs === 'number' && holdMs >= 0) ? holdMs : 120;
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
      setTimeout(() => { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, ms);
    } catch (e) { /* ignore */ }
  },
});

// ---------- renderer / scene ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = (parseInt(THREE.REVISION, 10) >= 180) ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdff6ff, 34, 95);
const camera = new THREE.PerspectiveCamera(44, 1280 / 720, 0.1, 220);
const hemi = new THREE.HemisphereLight(0xcfeaff, 0x6a8f5a, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
sun.position.set(10, 18, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -17; sun.shadow.camera.right = 17; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);

function makeCanvasTex(w, h, drawFn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ground (checker tiles of 3m) + road (beat lines every 3m)
const groundTex = makeCanvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
});
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
groundTex.repeat.set(20, 10);
const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, color: 0x7bd66b, roughness: 0.95 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), groundMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

const roadTex = makeCanvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(w / 2, 0, w / 2, h);
  g.fillStyle = 'rgba(255,255,255,0.0)';
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, 6, h); g.fillRect(w / 2, 0, 4, h);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 14, h / 2 - 3, 34, 6);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
});
roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
roadTex.repeat.set(20, 1);
const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, color: 0xf3d9a4, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0 });
const road = new THREE.Mesh(new THREE.PlaneGeometry(120, 6.8), roadMat);
road.rotation.x = -Math.PI / 2; road.position.y = 0.012; road.receiveShadow = true;
scene.add(road);
const curb = new THREE.Mesh(new THREE.BoxGeometry(120, 0.18, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
curb.position.set(0, 0.09, -3.55); curb.receiveShadow = true; scene.add(curb);

let skyTex = null;
function applyTheme(t) {
  if (skyTex) skyTex.dispose();
  skyTex = makeCanvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, t.sky_top); gr.addColorStop(0.75, t.sky_bottom); gr.addColorStop(1, t.sky_bottom);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  scene.background = skyTex;
  scene.fog.color.set(t.fog);
  groundMat.color.set(t.ground_a);
  roadMat.color.set(t.road);
  roadMat.emissive.set(t.accent);
  hemi.color.set(t.sky_bottom);
  hemi.groundColor.set(t.ground_b);
  window.__accent = new THREE.Color(t.accent);
}

// ---------- audio ----------
const A = { ctx: null, master: null, noise: null, ok: false };
function audioInit() {
  if (A.ctx) { if (A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (e) { /* ignore */ } } return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    const comp = A.ctx.createDynamicsCompressor();
    A.master = A.ctx.createGain(); A.master.gain.value = 0.7;
    A.master.connect(comp); comp.connect(A.ctx.destination);
    const len = A.ctx.sampleRate; const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noise = buf; A.ok = true;
  } catch (e) { A.ctx = null; A.ok = false; }
}
function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function tone(t, f, dur, type, vol, f2) {
  if (!A.ok) return;
  try {
    const o = A.ctx.createOscillator(); const g = A.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + dur + 0.03);
  } catch (e) { /* ignore */ }
}
function noiseHit(t, dur, vol, hp) {
  if (!A.ok) return;
  try {
    const s = A.ctx.createBufferSource(); s.buffer = A.noise;
    const f = A.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  } catch (e) { /* ignore */ }
}
function sfx(name) {
  if (!A.ok) return;
  const t = A.ctx.currentTime + 0.002;
  switch (name) {
    case 'jump': tone(t, 300, 0.16, 'triangle', 0.22, 760); break;
    case 'land': noiseHit(t, 0.07, 0.12, 700); break;
    case 'coin': tone(t, 988, 0.07, 'square', 0.12); tone(t + 0.06, 1319, 0.14, 'square', 0.12); break;
    case 'recruit': [0, 4, 7, 12].forEach((n, i) => tone(t + i * 0.055, midi(72 + n), 0.16, 'triangle', 0.2)); break;
    case 'perfect': tone(t, midi(88), 0.25, 'sine', 0.22); tone(t + 0.05, midi(95), 0.3, 'sine', 0.18); noiseHit(t, 0.08, 0.1, 6000); break;
    case 'good': tone(t, midi(84), 0.18, 'sine', 0.2); break;
    case 'miss': tone(t, 260, 0.3, 'sawtooth', 0.14, 90); break;
    case 'drop': tone(t, 520, 0.22, 'square', 0.12, 160); break;
    case 'bump': noiseHit(t, 0.2, 0.3, 120); tone(t, 150, 0.2, 'sine', 0.3, 50); break;
    case 'sync': tone(t, midi(76), 0.12, 'square', 0.12); tone(t + 0.07, midi(83), 0.2, 'square', 0.12); break;
    case 'clear': [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(t + i * 0.09, midi(67 + n), 0.3, 'triangle', 0.22)); break;
    case 'win': [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) => tone(t + i * 0.11, midi(64 + n), 0.4, 'square', 0.14)); noiseHit(t, 0.6, 0.2, 2000); break;
    case 'pop': noiseHit(t, 0.1, 0.18, 1500); tone(t, 600, 0.08, 'sine', 0.12, 1400); break;
    default: break;
  }
}

// groove: tempo-locked procedural parade band scheduled on the sim clock
const LAYERS = { koala: 0, frog: 0, worm: 0 };
const PROG = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];
const ROOTS = [36, 43, 45, 41];
const LEAD = [
  [72, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0],
  [74, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0],
  [72, 0, 76, 0, 81, 0, 79, 0, 76, 0, 72, 0, 69, 0, 0, 0],
  [69, 0, 72, 0, 74, 0, 76, 0, 74, 0, 72, 0, 67, 0, 79, 0],
];
const groove = { next: 0, epoch: -1 };
function kick(t) { tone(t, 150, 0.16, 'sine', 0.55, 42); }
function snare(t, v) { noiseHit(t, 0.13, 0.28 * v, 1400); tone(t, 220, 0.09, 'triangle', 0.16 * v, 120); }
function hat(t, open, v) { noiseHit(t, open ? 0.12 : 0.04, 0.1 * v, 7000); }
function playStep(s, t) {
  const si = G.stageIdx;
  if (s < 0) {
    if (((s % 4) + 4) % 4 === 0) { noiseHit(t, 0.05, 0.28, 3000); tone(t, s === -4 ? 1320 : 880, 0.06, 'square', 0.1); }
    return;
  }
  const bar = Math.floor(s / 16); const st = s % 16; const ci = bar % 4;
  const trans = [0, 0, 2, 2, 4][Math.min(4, si)];
  if (st % 4 === 0) kick(t);
  if (si >= 2 && st === 10) kick(t);
  if (st === 4 || st === 12) snare(t, 1);
  if (si >= 1 && st === 15) snare(t, 0.35);
  if (si >= 2 && st === 14) snare(t, 0.5);
  if (st % 2 === 0) hat(t, st % 4 === 2, 1);
  else if (si >= 3) hat(t, false, 0.45);
  const root = ROOTS[ci] + trans;
  if (st === 0 || st === 6 || st === 8 || st === 11) tone(t, midi(root + (st === 8 ? 7 : (st === 6 ? 12 : 0))), 0.22, 'triangle', 0.3);
  const lead = LEAD[ci][st];
  if (lead > 0) tone(t, midi(lead + trans), 0.22, 'square', 0.07 + 0.02 * Math.min(si, 3));
  if (LAYERS.koala > 0 && st === 0) PROG[ci].forEach((n) => tone(t, midi(60 + trans + n), 1.2, 'sine', 0.05 * Math.min(1, LAYERS.koala)));
  if (LAYERS.frog > 0 && st % 2 === 0) tone(t, midi(72 + trans + PROG[ci][(st / 2) % 3] + (st >= 8 ? 12 : 0)), 0.09, 'square', 0.05 * Math.min(1, LAYERS.frog));
  if (LAYERS.worm > 0 && (st === 3 || st === 7 || st === 10 || st === 15)) tone(t, midi(84 + trans + PROG[ci][st % 3]), 0.18, 'sine', 0.1 * Math.min(1, LAYERS.worm));
}
function grooveTick() {
  if (!A.ok) return;
  const stepLen = G.beatLen / 4;
  if (groove.epoch !== G.epoch) { groove.epoch = G.epoch; groove.next = Math.ceil((G.songT - G.origin) / stepLen - 0.02); }
  const horizon = (G.songT + 0.14 - G.origin) / stepLen;
  const now = A.ctx.currentTime;
  while (groove.next < horizon) {
    const ta = now + (G.origin + groove.next * stepLen - G.songT);
    if (ta >= now - 0.01) playStep(groove.next, Math.max(ta, now + 0.003));
    groove.next++;
  }
}

// voice barks (real kokoro clip ids only)
const barkAt = {}; let lastBark = -99;
function bark(clip) {
  const now = performance.now() / 1000;
  if (now - lastBark < 2.6 || now - (barkAt[clip] || -99) < 8) return;
  lastBark = now; barkAt[clip] = now;
  try {
    const a = new Audio('./voices/opus/' + clip + '.ogg');
    a.volume = 0.9; a.onerror = () => {};
    const p = a.play(); if (p && p.catch) p.catch(() => {});
  } catch (e) { /* ignore */ }
}

// ---------- particles & popups ----------
const NP = 520;
const pPos = new Float32Array(NP * 3); const pCol = new Float32Array(NP * 3);
const pVel = new Float32Array(NP * 3); const pLife = new Float32Array(NP);
for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -100;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.26, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
pPts.frustumCulled = false;
scene.add(pPts);
let pIdx = 0;
function spawnP(x, y, z, vx, vy, vz, life, r, g, b) {
  const i = pIdx; pIdx = (pIdx + 1) % NP; const k = i * 3;
  pPos[k] = x; pPos[k + 1] = y; pPos[k + 2] = z; pVel[k] = vx; pVel[k + 1] = vy; pVel[k + 2] = vz;
  pCol[k] = r; pCol[k + 1] = g; pCol[k + 2] = b; pLife[i] = life;
}
const tmpC = new THREE.Color();
function burst(x, y, z, n, speed, hex, up) {
  tmpC.set(hex);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU; const s = speed * (0.35 + Math.random() * 0.65);
    spawnP(x, y, z, Math.cos(a) * s, (up || 2) + Math.random() * speed * 0.6, Math.sin(a) * s * 0.7, 0.6 + Math.random() * 0.6, tmpC.r, tmpC.g, tmpC.b);
  }
}
const CONFETTI = ['#ff4d6d', '#ffd23f', '#4dd0e1', '#7cff6b', '#c77dff', '#ffffff'];
function confetti(x, y, z, n, dirx) {
  for (let i = 0; i < n; i++) {
    tmpC.set(CONFETTI[i % CONFETTI.length]);
    const a = Math.random() * TAU; const s = 2 + Math.random() * 5;
    spawnP(x, y, z, Math.cos(a) * s * 0.7 + (dirx || 0), 5 + Math.random() * 6, Math.sin(a) * s * 0.7, 1.4 + Math.random() * 1.2, tmpC.r, tmpC.g, tmpC.b);
  }
}
function updateParticles(dt) {
  for (let i = 0; i < NP; i++) {
    if (pLife[i] <= 0) continue;
    pLife[i] -= dt; const k = i * 3;
    if (pLife[i] <= 0) { pPos[k + 1] = -100; continue; }
    pVel[k + 1] -= 14 * dt;
    pPos[k] += pVel[k] * dt; pPos[k + 1] += pVel[k + 1] * dt; pPos[k + 2] += pVel[k + 2] * dt;
    if (pPos[k + 1] < 0.02) { pPos[k + 1] = 0.02; pVel[k + 1] *= -0.3; pVel[k] *= 0.8; pVel[k + 2] *= 0.8; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

const pops = [];
for (let i = 0; i < 12; i++) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 96;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  sp.scale.set(3.4, 1.02, 1); sp.visible = false; sp.renderOrder = 20; scene.add(sp);
  pops.push({ sp: sp, c: c, tex: tex, t: 99, live: false, size: 1, y0: 0 });
}
let popIdx = 0;
function popup(text, x, y, z, color, size) {
  const p = pops[popIdx]; popIdx = (popIdx + 1) % pops.length;
  const g = p.c.getContext('2d'); g.clearRect(0, 0, 320, 96);
  let fs = 54; g.font = 'bold 54px system-ui, Arial, sans-serif';
  const tw = g.measureText(text).width; if (tw > 296) { fs = Math.max(20, Math.floor(54 * 296 / tw)); g.font = 'bold ' + fs + 'px system-ui, Arial, sans-serif'; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 9; g.strokeStyle = 'rgba(20,10,40,0.9)'; g.strokeText(text, 160, 50);
  g.fillStyle = color || '#ffffff'; g.fillText(text, 160, 50);
  let stack = 0; for (let i = 0; i < pops.length; i++) { const q = pops[i]; if (q !== p && q.live && q.t < 0.7 && Math.abs(q.sp.position.x - x) < 5) stack++; }
  y += stack * 0.75;
  p.tex.needsUpdate = true; p.t = 0; p.live = true; p.size = size || 1; p.y0 = y;
  p.sp.position.set(x, y, z); p.sp.visible = true; p.sp.material.opacity = 1;
}
function updatePops(dt) {
  for (let i = 0; i < pops.length; i++) {
    const p = pops[i]; if (!p.live) continue;
    p.t += dt;
    if (p.t > 1.5) { p.live = false; p.sp.visible = false; continue; }
    const s = p.size * (1 + 0.35 * Math.exp(-p.t * 9) * Math.cos(p.t * 22));
    p.sp.scale.set(3.4 * s, 1.02 * s, 1);
    p.sp.position.y = p.y0 + p.t * 1.1;
    p.sp.material.opacity = p.t > 1.0 ? 1 - (p.t - 1.0) / 0.5 : 1;
  }
}
const zzzTex = makeCanvasTex(128, 64, (g, w, h) => {
  g.font = 'bold 40px system-ui, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(30,20,80,0.85)'; g.strokeText('z Z', w / 2, h / 2);
  g.fillStyle = '#ffffff'; g.fillText('z Z', w / 2, h / 2);
});
const zzzMat = new THREE.SpriteMaterial({ map: zzzTex, transparent: true, depthWrite: false });

// ---------- GLB templates ----------
const GLB_IDS = {
  panda: 'anim_red_panda', penguin: 'anim_penguin_waddle', koala: 'anim_koala_cute', frog: 'anim_rain_frog', worm: 'anim_earthworm_buddy',
};
const PROP_IDS = { arch: 'party_balloon_arch', podium: 'party_podium_winners', coin: 'plat_star_coin', trophy: 'party_trophy_cup', cannon: 'party_cannon_confetti' };
const KIND = {
  panda: { h: 1.35, col: 0xe2692a, yaw: 0 },
  penguin: { h: 1.4, col: 0x26324a, yaw: 0 },
  koala: { h: 1.15, col: 0x9aa4b2, yaw: 0 },
  frog: { h: 0.8, col: 0x4ade80, yaw: 0 },
  worm: { h: 0.9, col: 0xf9a8d4, yaw: 0 },
};
const tpl = {};
const actorsAll = [];
const propTpl = {};
let propsVersion = 0;
const gltfLoader = new GLTFLoader();
function loadTemplates() {
  Object.keys(GLB_IDS).forEach((kind) => {
    gltfLoader.loadAsync('./assets/' + GLB_IDS[kind] + '.glb').then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3(); box.getSize(size);
      tpl[kind] = { scene: gltf.scene, clips: gltf.animations || [], size: size, minY: box.min.y };
      actorsAll.forEach((a) => { if (a.kind === kind) a.attachGlb(); });
    }).catch(() => {});
  });
  Object.keys(PROP_IDS).forEach((key) => {
    gltfLoader.loadAsync('./assets/' + PROP_IDS[key] + '.glb').then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3(); box.getSize(size);
      propTpl[key] = { scene: gltf.scene, size: size, minY: box.min.y, cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2 };
      propsVersion++;
    }).catch(() => {});
  });
}

// ---------- actors (critters / leaders) ----------
const matCache = {};
function mat(hex) { if (!matCache[hex]) matCache[hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75 }); return matCache[hex]; }
const sphereG = new THREE.SphereGeometry(0.5, 18, 14);
const eyeG = new THREE.SphereGeometry(0.075, 8, 8);
const coneG = new THREE.ConeGeometry(0.1, 0.22, 8);
function makeFallback(kind) {
  const c = KIND[kind]; const g = new THREE.Group(); const h = c.h;
  const body = new THREE.Mesh(sphereG, mat(c.col));
  body.scale.set(h * 0.85, h * (kind === 'worm' ? 0.95 : 0.8), h * 0.8); body.position.y = h * 0.42; body.castShadow = true; g.add(body);
  const e1 = new THREE.Mesh(eyeG, mat(0x111111)); e1.position.set(-0.17 * h, h * 0.58, h * 0.36); g.add(e1);
  const e2 = new THREE.Mesh(eyeG, mat(0x111111)); e2.position.set(0.17 * h, h * 0.58, h * 0.36); g.add(e2);
  if (kind === 'penguin') { const b = new THREE.Mesh(coneG, mat(0xffa726)); b.rotation.x = Math.PI / 2; b.position.set(0, h * 0.5, h * 0.42); g.add(b); }
  else if (kind === 'panda') { const t = new THREE.Mesh(sphereG, mat(0xfff1e0)); t.scale.set(0.5 * h, 0.5 * h, 0.5 * h); t.position.set(0, h * 0.45, -h * 0.5); g.add(t); }
  else if (kind === 'koala') { const t = new THREE.Mesh(sphereG, mat(0x6b7280)); t.scale.set(0.5 * h, 0.5 * h, 0.2 * h); t.position.set(0, h * 0.8, 0); g.add(t); }
  else if (kind === 'frog') { const t = new THREE.Mesh(sphereG, mat(0xfff59d)); t.scale.set(0.5 * h, 0.3 * h, 0.4 * h); t.position.set(0, h * 0.3, h * 0.25); g.add(t); }
  else { const t = new THREE.Mesh(sphereG, mat(0xf472b6)); t.scale.set(0.7 * h, 0.7 * h, 0.7 * h); t.position.set(0, h * 0.3, -h * 0.55); g.add(t); }
  return g;
}
class Actor {
  constructor(kind) {
    this.kind = kind; this.root = new THREE.Group(); this.sq = new THREE.Group(); this.vis = new THREE.Group();
    this.root.add(this.sq); this.sq.add(this.vis);
    this.fallback = makeFallback(kind); this.vis.add(this.fallback);
    this.glb = null; this.mixer = null; this.acts = {}; this.cur = ''; this.timeScale = 1;
    this.x = 0; this.z = 0; this.y = 0; this.face = Math.PI / 2; this.px = 0; this.pz = 0;
    this.state = 'idle'; this.waveT = 0; this.joinT = 0; this.sleepy = false; this.zzz = null;
    this.sy = 1; this.sx = 1; this.vx = 0; this.vy = 0; this.vz = 0; this.life = 0; this.hopT = 0; this.blink = false;
    this.root.visible = false; scene.add(this.root); actorsAll.push(this);
    if (tpl[kind]) this.attachGlb();
  }
  attachGlb() {
    const t = tpl[this.kind]; if (!t || this.glb) return;
    try {
      const clone = SkeletonUtils.clone(t.scene);
      const s = KIND[this.kind].h / Math.max(0.01, t.size.y);
      const wrap = new THREE.Group(); clone.scale.setScalar(s); clone.position.y = -t.minY * s; wrap.add(clone);
      wrap.rotation.y = KIND[this.kind].yaw;
      clone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      this.vis.add(wrap); this.glb = wrap; this.fallback.visible = false;
      this.mixer = new THREE.AnimationMixer(clone);
      t.clips.forEach((clip) => {
        const n = clip.name.toLowerCase(); const act = this.mixer.clipAction(clip);
        if (n.indexOf('jump') >= 0) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; this.acts.jump = act; }
        else if (n.indexOf('walk') >= 0 || n.indexOf('run') >= 0) { this.acts.walk = this.acts.walk || act; }
        else if (n.indexOf('wave') >= 0 || n.indexOf('activate') >= 0) { this.acts.wave = this.acts.wave || act; }
        else if (n.indexOf('idle') >= 0) { this.acts.idle = act; }
      });
      const want = this.cur; this.cur = ''; this.play(want || 'idle', 0);
    } catch (e) { /* keep fallback */ }
  }
  play(name, fade) {
    if (this.cur === name) return;
    const next = this.acts[name] || this.acts.idle; const prev = this.acts[this.cur] || null;
    this.cur = name;
    if (!next) return;
    if (next !== prev) {
      next.reset(); next.setEffectiveTimeScale(1); next.setEffectiveWeight(1); next.play();
      if (prev && fade > 0) prev.crossFadeTo(next, fade, false); else if (prev) prev.stop();
    }
  }
  setScale(sx, sy) { this.sq.scale.set(sx, sy, sx); }
  tick(dt) {
    if (this.mixer) {
      const w = this.acts.walk;
      if (w && this.cur === 'walk') w.timeScale = this.timeScale;
      this.mixer.update(dt);
    }
  }
}
const pool = { koala: [], frog: [], worm: [] };
function acquire(kind) { const a = pool[kind].pop() || new Actor(kind); a.root.visible = true; a.state = 'idle'; a.sleepy = false; a.sx = 1; a.sy = 1; a.waveT = 0; a.joinT = 0; a.setScale(1, 1); a.root.rotation.set(0, 0, 0); a.vis.visible = true; return a; }
function release(a) {
  a.root.visible = false; a.state = 'idle'; a.cur = '';
  if (a.zzz) { scene.remove(a.zzz); a.zzz = null; }
  pool[a.kind].push(a);
}

// leaders
const L = [];
const lineActors = [];
const line = [];
const scatter = [];
function mkLeader(i) {
  return { i: i, x: 0, y: 0, z: i ? 1.0 : -1.0, vy: 0, ground: true, stun: 0, inv: 0, ax: 0, az: 0, lastJump: -9, actor: null, targetRing: null, appRing: null, bank: 0 };
}
L.push(mkLeader(0)); L.push(mkLeader(1));

function ringMesh(hex, inner, outer) {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 48), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 3; scene.add(m); return m;
}

// ---------- decor (instanced) ----------
const dummy = new THREE.Object3D();
let decor = null;
function buildDecor(len, theme) {
  if (decor) { decor.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); scene.remove(decor.group); }
  const g = new THREE.Group(); scene.add(g);
  const d = { group: g, flags: null, crowd: null, balloons: null, flagData: [], crowdData: [], balloonData: [], clouds: null, cloudData: [] };
  const pal = ['#ff4d6d', '#ffd23f', '#4dd0e1', '#7cff6b', '#c77dff', '#ffffff', '#ff9f43'];
  // bunting poles + flags
  const poleSpacing = 9; const poleN = Math.ceil((len + 60) / poleSpacing);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), mat(0xffffff), poleN + 1);
  for (let i = 0; i <= poleN; i++) { dummy.position.set(-25 + i * poleSpacing, 1.8, -4.1); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); poles.setMatrixAt(i, dummy.matrix); }
  poles.castShadow = true; g.add(poles);
  const flagN = poleN * 9;
  d.flags = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.45, 3), new THREE.MeshStandardMaterial({ roughness: 0.7 }), flagN);
  let fi = 0;
  for (let i = 0; i < poleN; i++) for (let j = 0; j < 9; j++) {
    const u = (j + 0.5) / 9; const x = -25 + i * poleSpacing + u * poleSpacing;
    d.flagData.push({ x: x, y: 3.35 - 0.55 * Math.sin(Math.PI * u), ph: fi * 0.7 });
    tmpC.set(pal[fi % pal.length]); d.flags.setColorAt(fi, tmpC); fi++;
  }
  g.add(d.flags);
  // crowd of cheering blobs
  const crowdN = Math.ceil((len + 60) / 1.7) + Math.ceil((len + 60) / 2.3);
  d.crowd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.8 }), crowdN);
  let ci = 0;
  for (let row = 0; row < 2; row++) {
    const sp = row ? 2.3 : 1.7; const n = Math.ceil((len + 60) / sp);
    for (let i = 0; i < n; i++) {
      d.crowdData.push({ x: -25 + i * sp + hash01(ci) * 0.6, z: -5.2 - row * 1.3 - hash01(ci + 5) * 0.3, s: 0.8 + hash01(ci + 9) * 0.5, ph: hash01(ci + 3) * 6 });
      tmpC.set(pal[(ci * 3 + row) % pal.length]); d.crowd.setColorAt(ci, tmpC); ci++;
    }
  }
  d.crowd.castShadow = true; g.add(d.crowd);
  // balloons
  const balN = Math.ceil((len + 60) / 5);
  d.balloons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 14, 12), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }), balN);
  for (let i = 0; i < balN; i++) {
    d.balloonData.push({ x: -25 + i * 5 + hash01(i) * 3, y: 4.5 + hash01(i + 2) * 4, z: -6.5 - hash01(i + 4) * 4, ph: hash01(i + 7) * 6 });
    tmpC.set(pal[(i * 5) % pal.length]); d.balloons.setColorAt(i, tmpC);
  }
  g.add(d.balloons);
  // buildings
  const bTex = makeCanvasTex(64, 128, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9d6ee';
    for (let y = 8; y < h - 8; y += 20) for (let x = 8; x < w - 8; x += 18) c.fillRect(x, y, 10, 12);
  });
  const bN = Math.ceil((len + 60) / 11);
  const bld = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.9 }), bN);
  for (let i = 0; i < bN; i++) {
    const h = 6 + hash01(i + 11) * 9; const w = 5 + hash01(i + 13) * 4;
    dummy.position.set(-25 + i * 11 + hash01(i) * 2, h / 2, -15 - hash01(i + 17) * 6); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, h, 5); dummy.updateMatrix();
    bld.setMatrixAt(i, dummy.matrix);
    tmpC.set(pal[(i * 2 + 1) % pal.length]).lerp(new THREE.Color(theme.sky_bottom), 0.55); bld.setColorAt(i, tmpC);
  }
  g.add(bld);
  // clouds
  const cN = Math.ceil((len + 60) / 22);
  d.clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), cN);
  for (let i = 0; i < cN; i++) { d.cloudData.push({ x: -25 + i * 22 + hash01(i + 21) * 10, y: 16 + hash01(i + 23) * 8, z: -42 - hash01(i + 25) * 12, s: 4 + hash01(i + 27) * 4 }); }
  g.add(d.clouds);
  decor = d;
}
function updateDecor(t, beatPos, pulse) {
  if (!decor) return;
  const d = decor;
  for (let i = 0; i < d.flagData.length; i++) {
    const f = d.flagData[i];
    dummy.position.set(f.x, f.y + 0.02 * Math.sin(t * 3 + f.ph), -4.1); dummy.rotation.set(Math.PI, 0, 0.25 * Math.sin(t * 4 + f.ph)); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); d.flags.setMatrixAt(i, dummy.matrix);
  }
  d.flags.instanceMatrix.needsUpdate = true;
  const hopK = Math.abs(Math.sin(Math.PI * beatPos));
  for (let i = 0; i < d.crowdData.length; i++) {
    const c = d.crowdData[i]; const hop = Math.abs(Math.sin(Math.PI * beatPos + c.ph * 0.4)) * 0.45 + 0.4 * c.s * 0;
    dummy.position.set(c.x, 0.35 + hop * 0.6, c.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(c.s, c.s * (0.9 + 0.2 * hopK), c.s); dummy.updateMatrix(); d.crowd.setMatrixAt(i, dummy.matrix);
  }
  d.crowd.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < d.balloonData.length; i++) {
    const b = d.balloonData[i];
    dummy.position.set(b.x + 0.4 * Math.sin(t * 0.8 + b.ph), b.y + 0.5 * Math.sin(t * 1.1 + b.ph) + pulse * 0.3, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1.2, 1); dummy.updateMatrix(); d.balloons.setMatrixAt(i, dummy.matrix);
  }
  d.balloons.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < d.cloudData.length; i++) {
    const c = d.cloudData[i];
    dummy.position.set(c.x + t * 0.35, c.y, c.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(c.s * 1.8, c.s * 0.7, c.s); dummy.updateMatrix(); d.clouds.setMatrixAt(i, dummy.matrix);
  }
  d.clouds.instanceMatrix.needsUpdate = true;
}

// ---------- stage objects ----------
let SG = null; // current stage objects
const stripeTex = makeCanvasTex(128, 32, (c, w, h) => {
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff3b5c'; c.fillRect(i * 16, 0, 16, h); }
});
const drumTex = makeCanvasTex(64, 64, (c, w, h) => {
  c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.fillStyle = '#e63946'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12);
  c.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { c.fillRect(i * 11, 20, 4, 24); }
});
const barGeo = new THREE.BoxGeometry(0.5, 0.8, 6.4);
const barMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 });
const postGeo = new THREE.BoxGeometry(0.34, 1.15, 0.34);
const drumGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.9, 20);
const drumMat = new THREE.MeshStandardMaterial({ map: drumTex, roughness: 0.55 });
const zoneGeo = new THREE.PlaneGeometry(1, 6.6);
const gateBoardGeo = new THREE.PlaneGeometry(4.2, 2.6);
const gateBoardTex = makeCanvasTex(256, 160, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#d9e6ff'; c.fillRect(8, 8, w - 16, h - 16);
  c.strokeStyle = '#2a1a66'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
  c.strokeStyle = '#2a1a66'; c.lineWidth = 7;
  for (let r = 18; r <= 54; r += 18) { c.beginPath(); c.arc(w / 2, 62, r, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = '#2a1a66'; c.beginPath(); c.arc(w / 2, 62, 8, 0, Math.PI * 2); c.fill();
  c.font = 'bold 30px system-ui, Arial'; c.textAlign = 'center'; c.fillText('BEAT GATE', w / 2, 140);
});
const gatePoleGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8);
const coinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20);
const COIN_MAX = 90;
const tmpM = new THREE.Matrix4();

function disposeStage() {
  if (!SG) return;
  scene.remove(SG.group);
  SG.disposables.forEach((o) => { if (o.dispose) o.dispose(); });
  SG.sleepers.forEach((s) => { release(s.actor); });
  SG = null;
}
function placeProp(key, h, x, y, z, rotY, parent) {
  const t = propTpl[key]; if (!t) return null;
  const o = t.scene.clone(true); const s = h / Math.max(0.01, t.size.y);
  const w = new THREE.Group(); o.scale.setScalar(s); o.position.set(-t.cx * s, -t.minY * s, -t.cz * s); w.add(o);
  w.position.set(x, y, z); w.rotation.y = rotY;
  o.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
  parent.add(w); return w;
}
function placeArch(x, z) {
  const t = propTpl.arch; if (!t) return null;
  const o = t.scene.clone(true); const s = 5.3 / Math.max(0.01, Math.max(t.size.x, t.size.y));
  const w = new THREE.Group(); o.scale.setScalar(s);
  o.position.set(-t.cx * s, -(t.minY + t.size.y / 2) * s, -t.cz * s); w.add(o);
  w.rotation.z = Math.PI / 2; w.position.set(x, t.size.x * s / 2, z);
  o.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  SG.group.add(w); return w;
}
function buildCoins() {
  if (!SG) return;
  if (SG.coinMesh) { SG.group.remove(SG.coinMesh); SG.coinMesh.dispose(); }
  let geo = coinGeo; let material = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xaa7700, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.3 });
  let pre = new THREE.Matrix4(); pre.makeRotationX(Math.PI / 2);
  const t = propTpl.coin;
  if (t) {
    let found = null;
    t.scene.traverse((o) => { if (!found && o.isMesh) found = o; });
    if (found) {
      const s = 0.8 / Math.max(0.01, t.size.y);
      geo = found.geometry; material = found.material;
      pre = new THREE.Matrix4().makeScale(s, s, s).multiply(found.matrixWorld);
      pre.premultiply(new THREE.Matrix4().makeTranslation(-t.cx * s, -((t.minY + t.size.y / 2)) * s, -t.cz * s));
    }
  }
  SG.coinPre = pre;
  SG.coinMesh = new THREE.InstancedMesh(geo, material, COIN_MAX);
  SG.coinMesh.frustumCulled = false; SG.coinMesh.castShadow = false;
  SG.group.add(SG.coinMesh); SG.coinsVer = propsVersion;
}
function loadStageObjects(idx) {
  disposeStage();
  const cfg = STAGES[idx];
  const g = new THREE.Group(); scene.add(g);
  SG = { group: g, cfg: cfg, gates: [], hurdles: [], sleepers: [], coins: [], disposables: [], coinMesh: null, coinsVer: -1, arch: null, extras: [], cannons: [] };
  const accent = new THREE.Color(cfg.theme.accent);
  cfg.gates.forEach((gx, gi) => {
    const grp = new THREE.Group(); grp.position.set(gx, 0, 0);
    const tm = new THREE.MeshBasicMaterial({ map: gateBoardTex, color: 0x38e8ff });
    SG.disposables.push(tm);
    const tor = new THREE.Mesh(gateBoardGeo, tm); tor.position.set(0, 3.0, -3.9); grp.add(tor);
    const p1 = new THREE.Mesh(gatePoleGeo, mat(0xffffff)); p1.position.set(-1.9, 1.6, -3.9); grp.add(p1);
    const p2 = new THREE.Mesh(gatePoleGeo, mat(0xffffff)); p2.position.set(1.9, 1.6, -3.9); grp.add(p2);
    const zm = new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.25, depthWrite: false });
    SG.disposables.push(zm);
    const zone = new THREE.Mesh(zoneGeo, zm); zone.rotation.x = -Math.PI / 2; zone.scale.x = P.gate_zone * 2; zone.position.y = 0.03; zone.renderOrder = 2; grp.add(zone);
    g.add(grp);
    SG.gates.push({ x: gx, grp: grp, mat: tm, zmat: zm, tor: tor, res: [-1, -1], done: false, ok: false, idx: gi });
  });
  cfg.hurdles.forEach((h) => {
    const grp = new THREE.Group(); grp.position.set(h.x, 0, h.z);
    if (h.kind === 'bar') {
      const bar = new THREE.Mesh(barGeo, barMat); bar.position.y = 0.4; bar.castShadow = true; bar.receiveShadow = true; grp.add(bar);
      const a = new THREE.Mesh(postGeo, mat(0xffffff)); a.position.set(0, 0.58, -3.2); a.castShadow = true; grp.add(a);
      const b = new THREE.Mesh(postGeo, mat(0xffffff)); b.position.set(0, 0.58, 3.2); b.castShadow = true; grp.add(b);
    } else {
      const dm = new THREE.Mesh(drumGeo, drumMat); dm.position.y = 0.45; dm.castShadow = true; grp.add(dm);
    }
    g.add(grp);
    SG.hurdles.push({ x: h.x, z: h.z, hw: h.hw, h: P.hurdle_h, kind: h.kind, grp: grp, broken: false, cleared: [-9, -9], awarded: false, vx: 0, vy: 0, vz: 0, life: 0 });
  });
  cfg.sleepers.forEach((s) => {
    const a = acquire(CRITTERS[s[2] % 3]);
    a.x = s[0]; a.z = s[1]; a.y = 0; a.sleepy = true; a.state = 'sleep'; a.face = 0.6; a.play('idle', 0);
    a.zzz = new THREE.Sprite(zzzMat); a.zzz.scale.set(1.4, 0.7, 1); scene.add(a.zzz);
    SG.sleepers.push({ x: s[0], z: s[1], actor: a, ph: hash01(s[0]) * 6 });
  });
  cfg.coins.forEach((c, ci) => { SG.coins.push({ x: c[0], y: c[1], z: c[2], got: false, ph: ci * 0.5 }); });
  SG.finishX = cfg.length;
  // finish: balloon arch + ribbon
  const fx = cfg.length;
  const rib = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6.6), new THREE.MeshBasicMaterial({ map: stripeTex, transparent: true, opacity: 0.9 }));
  rib.rotation.x = -Math.PI / 2; rib.position.set(fx, 0.03, 0); g.add(rib); SG.disposables.push(rib.material);
  SG.archFallback = new THREE.Group();
  const fm = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.4 }); SG.disposables.push(fm);
  const ft = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.4, 10, 40, Math.PI), fm); ft.position.set(fx, 0.5, -4.9); SG.archFallback.add(ft);
  const fa = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), fm); fa.position.set(fx - 3.2, 0.8, -4.9); SG.archFallback.add(fa);
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), fm); fb.position.set(fx + 3.2, 0.8, -4.9); SG.archFallback.add(fb);
  g.add(SG.archFallback);
  SG.propsVer = -1;
  buildCoins();
  decorFor(idx);
}
function decorFor(idx) { buildDecor(STAGES[idx].length + 20, STAGES[idx].theme); }
function refreshProps() {
  if (!SG) return;
  if (SG.propsVer === propsVersion) return;
  SG.propsVer = propsVersion;
  const cfg = SG.cfg; const fx = cfg.length; const final = G.stageIdx === STAGES.length - 1;
  SG.extras.forEach((o) => { SG.group.remove(o); }); SG.extras = []; SG.cannons = [];
  const arch = placeArch(fx, -4.9);
  if (arch) { SG.archFallback.visible = false; SG.extras.push(arch); } else SG.archFallback.visible = true;
  if (final) {
    const pod = placeProp('podium', 2.4, fx + 11, 0, -0.2, -Math.PI / 2, SG.group); if (pod) SG.extras.push(pod);
    const tro = placeProp('trophy', 1.6, fx + 11, 2.3, -0.2, 0, SG.group); if (tro) { SG.extras.push(tro); SG.trophy = tro; }
    [-4.4, 4.4].forEach((cz) => { const c = placeProp('cannon', 1.7, fx + 1.5, 0, cz, -Math.PI / 2, SG.group); if (c) { SG.extras.push(c); SG.cannons.push(c); } });
  }
  if (SG.coinsVer !== propsVersion) buildCoins();
}

// ---------- game logic ----------
const spawnPoints = [];
function mult() { return Math.min(5, 1 + Math.floor(G.combo / 3)); }
function addScore(n) { G.score += Math.round(n * mult()); }
function setCombo(v) { G.combo = v; if (v > G.bestCombo) G.bestCombo = v; }
function morale(d) { G.morale = clamp(G.morale + d, 0, 100); }
function shake(a) { G.shake = Math.min(1, Math.max(G.shake, a)); }

function trailInit() {
  trail.xs.length = 0; trail.zs.length = 0; trail.ss.length = 0;
  const cx = (L[0].x + L[1].x) / 2; const cz = (L[0].z + L[1].z) / 2;
  const back = (P.max_line + 3) * P.slot_gap + 2;
  for (let s = back; s >= 0; s -= 0.25) { trail.xs.push(cx - s); trail.zs.push(cz); trail.ss.push(back - s); }
  trail.head = back; trail.cx = cx; trail.cz = cz;
}
const trail = { xs: [], zs: [], ss: [], head: 0, cx: 0, cz: 0 };
function trailPush() {
  const cx = (L[0].x + L[1].x) / 2; const cz = (L[0].z + L[1].z) / 2;
  const n = trail.xs.length; const dx = cx - trail.xs[n - 1]; const dz = cz - trail.zs[n - 1];
  const d = Math.sqrt(dx * dx + dz * dz);
  trail.cx = cx; trail.cz = cz; trail.head = trail.ss[n - 1] + d;
  if (d >= 0.12) { trail.xs.push(cx); trail.zs.push(cz); trail.ss.push(trail.head); }
  if (trail.xs.length > 900) { trail.xs.splice(0, 300); trail.zs.splice(0, 300); trail.ss.splice(0, 300); }
}
const tOut = { x: 0, z: 0 };
function trailAt(back) {
  const target = trail.head - back;
  const n = trail.xs.length;
  if (target <= trail.ss[0]) { tOut.x = trail.xs[0]; tOut.z = trail.zs[0]; return tOut; }
  if (target >= trail.ss[n - 1]) {
    const span = trail.head - trail.ss[n - 1];
    const u = span > 0.0001 ? (target - trail.ss[n - 1]) / span : 0;
    tOut.x = lerp(trail.xs[n - 1], trail.cx, clamp(u, 0, 1)); tOut.z = lerp(trail.zs[n - 1], trail.cz, clamp(u, 0, 1)); return tOut;
  }
  let i = n - 1; while (i > 0 && trail.ss[i - 1] > target) i--;
  const s0 = trail.ss[i - 1]; const s1 = trail.ss[i]; const u = (target - s0) / Math.max(0.0001, s1 - s0);
  tOut.x = lerp(trail.xs[i - 1], trail.xs[i], u); tOut.z = lerp(trail.zs[i - 1], trail.zs[i], u); return tOut;
}

function stageStart(idx, restart) {
  G.stageIdx = idx; G.epoch++;
  const cfg = STAGES[idx];
  G.beatLen = 60 / cfg.bpm; G.speedBase = P.dist_per_beat * cfg.bpm / 60;
  G.origin = G.songT + P.countin_beats * G.beatLen; G.lastBeat = -P.countin_beats - 1;
  G.phase = 'countin'; G.phaseT = 0; G.finishX = cfg.length; G.morale = P.morale_start; setCombo(0);
  applyTheme(cfg.theme);
  if (restart) {
    while (line.length) { release(line.pop()); }
    G.snap.kinds.forEach((k) => { const a = acquire(k); a.state = 'line'; line.push(a); });
    G.score = G.snap.score;
  } else {
    G.snap = { kinds: line.map((a) => a.kind), score: G.score };
  }
  L.forEach((p, i) => { p.x = 0; p.y = 0; p.vy = 0; p.z = i ? 1.0 : -1.0; p.ground = true; p.stun = 0; p.inv = 0; p.bank = 0; });
  loadStageObjects(idx); SG.propsVer = -1; refreshProps();
  trailInit(); layoutLine();
  scatter.forEach((a) => release(a)); scatter.length = 0;
  popup('STAGE ' + (idx + 1) + ': ' + cfg.name, 4, 3.4, 0, '#ffffff', 1.5);
  if (idx === STAGES.length - 1) bark('race_final_lap');
  camSnap = true;
}
function layoutLine() {
  for (let k = 0; k < line.length; k++) {
    const a = line[k]; const p = trailAt((k + 1) * P.slot_gap + 0.9);
    a.x = p.x; a.z = p.z; a.y = 0; a.px = a.x; a.pz = a.z; a.face = Math.PI / 2; a.state = 'line'; a.joinT = 5;
  }
}
function recountLayers() {
  LAYERS.koala = 0; LAYERS.frog = 0; LAYERS.worm = 0;
  line.forEach((a) => { LAYERS[a.kind] += 0.5; });
}
function recruit(s) {
  const a = s.actor;
  if (a.zzz) { scene.remove(a.zzz); a.zzz = null; }
  SG.sleepers.splice(SG.sleepers.indexOf(s), 1);
  G.recruited++;
  if (line.length >= P.max_line) {
    addScore(150); popup('+150 FAN!', a.x, 2.2, a.z, '#ffd23f', 1); burst(a.x, 0.8, a.z, 18, 4, '#ffd23f', 3); sfx('recruit');
    a.state = 'fan'; a.life = 1; a.vy = 6; a.vx = 2; a.vz = 0; scatter.push(a); return;
  }
  a.state = 'line'; a.joinT = 0; a.waveT = 0.9; a.sleepy = false; a.play('wave', 0.1);
  line.push(a);
  addScore(75); setCombo(G.combo + 1); morale(P.morale_recruit);
  popup('RECRUITED! +' + 75 * mult(), a.x, 2.4, a.z, '#7cff6b', 1.1);
  burst(a.x, 0.9, a.z, 22, 4.5, '#7cff6b', 3); sfx('recruit'); recountLayers();
  if (G.recruited === 1) bark('builder_critters'); else if (line.length % 4 === 0) bark('guide_follow');
}
function dropTail(n, reason) {
  for (let i = 0; i < n && line.length > 0; i++) {
    const a = line.pop(); a.state = 'scatter'; a.life = 1.4; a.vx = 1.5 + Math.random() * 2; a.vy = 6 + Math.random() * 3; a.vz = (Math.random() - 0.5) * 7;
    a.play('jump', 0.05); scatter.push(a); burst(a.x, 0.8, a.z, 10, 3, '#ffffff', 2);
  }
  if (n > 0) { sfx('drop'); recountLayers(); }
}

function stepLeaderInput(p, inp) { p.ax = inp.ax; p.az = inp.az; }
function doJump(p) {
  p.vy = P.jump_v; p.ground = false; p.lastJump = G.time; sfx('jump');
  p.actor.sy = 1.35; p.actor.sx = 0.8;
  burst(p.x, 0.1, p.z, 6, 2, '#ffffff', 1);
  p.actor.play('jump', 0.08);
  // cosmetic sync hop
  const o = L[1 - p.i];
  if (Math.abs(G.time - o.lastJump) <= P.sync_window && o.lastJump !== p.lastJump) {
    G.rippleT0 = G.songT; sfx('sync');
    popup('SYNC HOP!', (L[0].x + L[1].x) / 2, 2.8, (L[0].z + L[1].z) / 2, '#4dd0e1', 1);
  }
  return true;
}
function nearestBeatDist() {
  const bp = (G.songT - G.origin) / G.beatLen;
  return Math.abs(bp - Math.round(bp)) * G.beatLen;
}
function judgeGate(p) {
  if (G.phase !== 'march') return;
  for (let i = 0; i < SG.gates.length; i++) {
    const gt = SG.gates[i];
    if (gt.res[p.i] !== -1 || gt.done) continue;
    if (Math.abs(p.x - gt.x) > P.gate_zone) continue;
    const d = nearestBeatDist();
    let r = 0;
    if (d <= P.beat_perfect) r = 2; else if (d <= P.beat_good) r = 1;
    gt.res[p.i] = r;
    if (r === 2) {
      G.perfects++; setCombo(G.combo + 1); addScore(100); morale(P.morale_perfect);
      popup('PERFECT!', p.x, 2.7, p.z, '#ffe14d', 1.1); burst(p.x, 1.2, p.z, 26, 5, '#ffe14d', 3); sfx('perfect');
      if (G.perfects % 4 === 0) bark('race_boost');
    } else if (r === 1) {
      addScore(50); morale(P.morale_good); popup('GOOD', p.x, 2.7, p.z, '#4dd0e1', 1); burst(p.x, 1.2, p.z, 12, 3.5, '#4dd0e1', 2); sfx('good');
    } else {
      setCombo(0); morale(-P.morale_sloppy); popup('OFF BEAT', p.x, 2.7, p.z, '#ff8fa3', 0.9); sfx('miss');
    }
    return;
  }
}
function updateGates() {
  for (let i = 0; i < SG.gates.length; i++) {
    const gt = SG.gates[i]; if (gt.done) continue;
    for (let k = 0; k < 2; k++) {
      if (gt.res[k] === -1 && L[k].x > gt.x + P.gate_zone) {
        gt.res[k] = -2; setCombo(0); morale(-P.morale_miss); dropTail(P.drop_on_miss); shake(0.25);
        popup('LOST THE BEAT', L[k].x, 2.7, L[k].z, '#ff5d73', 1); sfx('miss');
      }
    }
    if (gt.res[0] !== -1 && gt.res[1] !== -1) {
      gt.done = true;
      const ok = gt.res[0] >= 1 && gt.res[1] >= 1; gt.ok = ok;
      if (ok) {
        G.gatesHit++;
        if (gt.res[0] === 2 && gt.res[1] === 2) {
          setCombo(G.combo + 1); addScore(150); popup('PERFECT PAIR!', (L[0].x + L[1].x) / 2, 3.4, 0, '#ffe14d', 1.3);
          confetti(gt.x, 2, 0, 40, 3); sfx('pop'); bark('guide_celebrate');
        }
      }
      gt.mat.color.set(ok ? 0x7cff6b : 0xff5d73); gt.zmat.color.set(ok ? 0x7cff6b : 0xff5d73);
    }
  }
}
function crash(p, h) {
  p.stun = P.crash_stun; p.inv = P.crash_invuln; p.vy = 5; p.ground = false; h.broken = true;
  h.vx = 4; h.vy = 7; h.vz = (Math.random() - 0.5) * 6; h.life = 1.2;
  setCombo(0); morale(-P.morale_crash); dropTail(P.drop_on_crash); shake(0.7); sfx('bump');
  popup('BUMP!', p.x, 2.4, p.z, '#ff5d73', 1.2); burst(h.x, 0.6, p.z, 24, 5, '#ffffff', 3);
  p.actor.sy = 0.6; p.actor.sx = 1.3; bark('race_bump');
}
function updateHurdles(dt) {
  for (let i = 0; i < SG.hurdles.length; i++) {
    const h = SG.hurdles[i];
    if (h.broken) {
      if (h.life > 0) { h.life -= dt; h.vy -= 22 * dt; h.grp.position.x += h.vx * dt; h.grp.position.y = Math.max(0, h.grp.position.y + h.vy * dt); h.grp.position.z += h.vz * dt; h.grp.rotation.z += 6 * dt; h.grp.rotation.x += 4 * dt; if (h.life <= 0) h.grp.visible = false; }
      continue;
    }
    for (let k = 0; k < 2; k++) {
      const p = L[k]; const dx = Math.abs(p.x - h.x);
      if (dx < 0.6 && Math.abs(p.z - h.z) < h.hw + 0.35) {
        if (p.y >= h.h - 0.05) { if (h.cleared[k] < -5) h.cleared[k] = G.time; }
        else if (p.inv <= 0) { crash(p, h); break; }
      }
    }
    if (!h.broken && !h.awarded && h.cleared[0] > -5 && h.cleared[1] > -5) {
      h.awarded = true;
      if (Math.abs(h.cleared[0] - h.cleared[1]) <= 0.35) {
        G.syncHops++; setCombo(G.combo + 1); addScore(100);
        popup('TOGETHER! +' + 100 * mult(), (L[0].x + L[1].x) / 2, 3.0, 0, '#4dd0e1', 1.2);
        G.rippleT0 = G.songT; confetti(h.x, 1.4, 0, 22, 2); sfx('pop');
        if (G.syncHops % 3 === 0) bark('guide_celebrate');
      } else { addScore(40); popup('HOP!', h.x, 2.6, 0, '#ffffff', 0.9); }
    }
  }
}
function updateCoins() {
  for (let i = 0; i < SG.coins.length; i++) {
    const c = SG.coins[i]; if (c.got) continue;
    for (let k = 0; k < 2; k++) {
      const p = L[k];
      if (Math.abs(p.x - c.x) < 0.9 && Math.abs(p.z - c.z) < 1.0 && Math.abs((p.y + 0.6) - c.y) < 1.0) {
        c.got = true; G.coinsGot++; G.score += 10; sfx('coin'); burst(c.x, c.y, c.z, 6, 2.5, '#ffd23f', 2); break;
      }
    }
  }
}
function updateRecruit() {
  for (let i = SG.sleepers.length - 1; i >= 0; i--) {
    const s = SG.sleepers[i];
    for (let k = 0; k < 2; k++) {
      const dx = L[k].x - s.x; const dz = L[k].z - s.z;
      if (dx * dx + dz * dz < 2.0) { recruit(s); break; }
    }
  }
}

// ---------- input ----------
const P1K = { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', j: 'Space' };
const P2K = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', j: 'Enter' };
const jumpEdge = [false, false];
const NOPREVENT = {};
const PREVENT = { Space: 1, ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Enter: 1, Tab: 1 };
function onAnyInput(code) {
  audioInit();
  if (!G.startBarked) { G.startBarked = true; bark('guide_party_start'); }
  if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Enter' || code === 'NumpadEnter') {
    if (!G.p2Human) { G.p2Human = true; G.ai = false; popup('PLAYER 2 JOINED!', L[1].x, 3, L[1].z, '#4dd0e1', 1); bark('guide_coop_join'); }
    else if (G.p2Human && !G.ai) { /* human stays in control */ }
  }
}
window.addEventListener('keydown', (e) => {
  if (!keys[e.code]) {
    if (e.code === P1K.j) jumpEdge[0] = true;
    if (e.code === P2K.j || e.code === 'NumpadEnter') jumpEdge[1] = true;
    if (e.code === 'KeyR') restartAll();
    if (e.code === 'KeyH') { G.ai = !G.ai; popup(G.ai ? 'AI PARTNER ON' : 'AI PARTNER OFF', L[1].x, 3, L[1].z, '#ffffff', 0.9); if (!G.ai) G.p2Human = true; }
  }
  keys[e.code] = true; onAnyInput(e.code);
  if (PREVENT[e.code]) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });
window.addEventListener('pointerdown', () => { audioInit(); });
const inp = [{ ax: 0, az: 0 }, { ax: 0, az: 0 }];
function pollInput() {
  const a1 = (keys[P1K.r] ? 1 : 0) - (keys[P1K.l] ? 1 : 0); const z1 = (keys[P1K.d] ? 1 : 0) - (keys[P1K.u] ? 1 : 0);
  const a2 = (keys[P2K.r] ? 1 : 0) - (keys[P2K.l] ? 1 : 0); const z2 = (keys[P2K.d] ? 1 : 0) - (keys[P2K.u] ? 1 : 0);
  inp[0].ax = a1; inp[0].az = z1; inp[1].ax = a2; inp[1].az = z2;
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 2; i++) {
      const gp = pads && pads[i]; if (!gp) continue;
      const ax = gp.axes[0] || 0; const az = gp.axes[1] || 0;
      if (Math.abs(ax) > 0.3) inp[i].ax = ax > 0 ? 1 : -1;
      if (Math.abs(az) > 0.3) inp[i].az = az > 0 ? 1 : -1;
      const j = !!(gp.buttons[0] && gp.buttons[0].pressed);
      if (j && !pad.prev[i]) { jumpEdge[i] = true; if (i === 1) onAnyInput('ArrowRight'); else onAnyInput('KeyD'); }
      pad.prev[i] = j;
      if (i === 1 && (Math.abs(ax) > 0.3 || Math.abs(az) > 0.3)) onAnyInput('ArrowLeft');
    }
  } catch (e) { /* ignore */ }
}

// ---------- AI partner ----------
const ai = { nextJumpOk: 0 };
function aiInput(me, other, out) {
  out.ax = clamp((other.x - me.x) * 0.9, -1, 1);
  out.az = 0; out.jump = false;
  let tz = me.i ? 1.0 : -1.0; let best = 99;
  for (let i = 0; i < SG.sleepers.length; i++) {
    const s = SG.sleepers[i]; const dx = s.x - me.x;
    if (dx > -0.5 && dx < 11 && dx < best && Math.abs(s.z - me.z) <= Math.abs(s.z - other.z) + 0.01) { best = dx; tz = s.z; }
  }
  const dz = tz - me.z; out.az = Math.abs(dz) < 0.15 ? 0 : clamp(dz * 2.5, -1, 1);
  if (!me.ground || me.stun > 0 || G.phase !== 'march') return;
  const spd = G.speedBase;
  for (let i = 0; i < SG.hurdles.length; i++) {
    const h = SG.hurdles[i]; if (h.broken) continue;
    const d = h.x - me.x;
    if (d > 0 && d < spd * 0.3 && (h.hw >= 99 || Math.abs(me.z - h.z) < h.hw + 0.6)) { out.jump = true; return; }
  }
  for (let i = 0; i < SG.gates.length; i++) {
    const gt = SG.gates[i];
    if (gt.res[me.i] === -1 && Math.abs(me.x - gt.x) <= P.gate_zone - 0.2) {
      const thr = 0.012 + hash01(gt.idx * 3 + G.stageIdx) * 0.075;
      if (nearestBeatDist() <= thr) { out.jump = true; return; }
    }
  }
  if (other.lastJump > G.time - 0.16 && other.lastJump > me.lastJump + 0.3) {
    for (let i = 0; i < SG.hurdles.length; i++) { const h = SG.hurdles[i]; if (!h.broken && h.x - me.x > -0.3 && h.x - me.x < 4.5) { out.jump = true; return; } }
  }
}
const aiOut = { ax: 0, az: 0, jump: false };

// ---------- simulation step ----------
function step(dt) {
  G.time += dt; G.songT += dt; G.phaseT += dt;
  const bp = (G.songT - G.origin) / G.beatLen;
  const bi = Math.floor(bp);
  if (bi !== G.lastBeat) {
    G.lastBeat = bi; G.beatPulse = 1;
    if (G.phase === 'countin' && bi < 0) { popup(String(-bi), (L[0].x + L[1].x) / 2 + 1, 3.2, 0, '#ffffff', 1.6); }
    if (bi >= 0 && bi % 4 === 0 && G.phase === 'march' && line.length > 0) { addScore(line.length * 8); }
  }
  G.beatPulse = Math.max(0, G.beatPulse - dt * 4);
  if (G.phase === 'countin' && bp >= 0) { G.phase = 'march'; G.phaseT = 0; popup('MARCH!', 4, 3.2, 0, '#ffe14d', 1.8); sfx('pop'); }

  // inputs
  for (let k = 0; k < 2; k++) {
    const p = L[k]; let ax = inp[k].ax; let az = inp[k].az; let jump = jumpEdge[k]; jumpEdge[k] = false;
    if (k === 1 && G.ai) {
      aiInput(p, L[0], aiOut); ax = aiOut.ax; az = aiOut.az; jump = aiOut.jump;
    }
    p.ax = ax; p.az = az;
    if (jump && p.ground && p.stun <= 0 && (G.phase === 'march' || G.phase === 'countin' || G.phase === 'clear' || G.phase === 'won')) { doJump(p); judgeGate(p); }
  }

  // movement
  const moving = G.phase === 'march';
  const clearMarch = (G.phase === 'clear' || G.phase === 'won');
  for (let k = 0; k < 2; k++) {
    const p = L[k];
    if (moving) {
      const f = (1 + P.speed_input * p.ax) * (p.stun > 0 ? 0.35 : 1);
      p.x += G.speedBase * f * dt;
    } else if (clearMarch && p.x < G.finishX + 7.2 + (k ? 0.8 : -0.8)) {
      p.x += G.speedBase * 0.7 * dt;
    }
    p.z = clamp(p.z + p.az * 4.2 * dt, -P.lane_half, P.lane_half);
    p.vy -= P.gravity * dt; p.y += p.vy * dt;
    if (p.y <= 0) { if (!p.ground && p.vy < -2) { p.actor.sy = 0.72; p.actor.sx = 1.25; burst(p.x, 0.1, p.z, 8, 2.5, '#ffffff', 1); sfx('land'); } p.y = 0; p.vy = 0; p.ground = true; }
    if (p.stun > 0) p.stun -= dt; if (p.inv > 0) p.inv -= dt;
  }
  if (moving) {
    if (L[0].x - L[1].x > P.leash) L[0].x = L[1].x + P.leash;
    if (L[1].x - L[0].x > P.leash) L[1].x = L[0].x + P.leash;
  }
  if (G.phase === 'march' || G.phase === 'clear' || G.phase === 'won') trailPush();

  if (G.phase === 'march') {
    updateGates(); updateHurdles(dt); updateCoins(); updateRecruit();
    if (G.morale <= 0) { failStage(); }
    else if (Math.min(L[0].x, L[1].x) >= G.finishX) { stageClear(); }
  } else if (G.phase === 'clear') {
    updateHurdles(dt);
    if (G.phaseT > 3.6) { if (G.stageIdx + 1 < STAGES.length) stageStart(G.stageIdx + 1, false); }
  } else if (G.phase === 'fail') {
    if (G.phaseT > 2.6) stageStart(G.stageIdx, true);
  }
  if (G.phase === 'won' || G.phase === 'clear') {
    if (Math.floor(G.phaseT * 6) !== Math.floor((G.phaseT - dt) * 6) && G.phaseT < 6) {
      const fx = G.finishX; confetti(fx + 0.5, 3.5 + Math.random(), (Math.random() - 0.5) * 6, 5, 1);
      if (SG && SG.cannons.length && G.phase === 'won') SG.cannons.forEach((c) => { confetti(c.position.x, 2.2, c.position.z, 4, 2); });
    }
    if (G.phase === 'won' && G.phaseT < 14 && Math.floor(G.phaseT * 3) !== Math.floor((G.phaseT - dt) * 3)) confetti(G.finishX + 8, 5, (Math.random() - 0.5) * 8, 6, 0);
  }
}
function stageClear() {
  const last = G.stageIdx === STAGES.length - 1;
  G.phase = last ? 'won' : 'clear'; G.phaseT = 0;
  const bonus = 500 + line.length * 100 + Math.round(G.morale) * 5;
  G.score += bonus;
  popup(last ? 'PARADE COMPLETE!' : 'STAGE CLEAR!', G.finishX - 3, 3.6, 0, '#ffe14d', 1.8);
  popup('+' + bonus, G.finishX - 3, 2.4, 0, '#ffffff', 1.2);
  confetti(G.finishX, 3, 0, 70, 2); sfx(last ? 'win' : 'clear');
  line.forEach((a) => { a.waveT = 2.5; });
  L.forEach((p) => { p.actor.play('wave', 0.2); });
  if (last) { G.won = true; bark('guide_party_win'); } else bark('guide_celebrate');
}
function failStage() {
  G.phase = 'fail'; G.phaseT = 0; G.fails++; setCombo(0);
  popup('THE BAND LOST THE GROOVE!', (L[0].x + L[1].x) / 2, 3.2, 0, '#ff5d73', 1.4); sfx('miss'); shake(0.5);
  dropTail(line.length);
}
function restartAll() {
  G.score = 0; G.fails = 0; G.won = false; G.recruited = 0; G.perfects = 0; G.syncHops = 0; G.gatesHit = 0; G.coinsGot = 0; G.bestCombo = 0;
  while (line.length) release(line.pop());
  scatter.forEach((a) => release(a)); scatter.length = 0;
  G.snap = { kinds: [], score: 0 };
  recountLayers();
  stageStart(0, false);
}

// ---------- visuals ----------
let camSnap = true; let camX = 0; let camShakeT = 0;
const camLook = new THREE.Vector3();
function updateVisuals(dt) {
  const bp = (G.songT - G.origin) / G.beatLen; const frac = bp - Math.floor(bp);
  const hopBase = Math.abs(Math.sin(Math.PI * bp));
  // leaders
  for (let k = 0; k < 2; k++) {
    const p = L[k]; const a = p.actor;
    a.sx = damp(a.sx, 1, 14, dt); a.sy = damp(a.sy, 1, 14, dt);
    const bob = p.ground ? hopBase * 0.1 : 0;
    a.root.position.set(p.x, p.y + bob, p.z);
    const tf = G.phase === 'won' || (G.phase === 'clear' && p.x >= G.finishX + 6.5) ? 0 : Math.PI / 2;
    a.face += angDiff(a.face, tf) * Math.min(1, 10 * dt);
    a.root.rotation.y = a.face;
    const squash = 1 - 0.1 * (1 - hopBase) * (p.ground ? 1 : 0);
    a.setScale(a.sx * (1 + (1 - squash) * 0.5), a.sy * squash);
    a.root.visible = !(p.inv > 0 && Math.floor(G.time * 14) % 2 === 0);
    let want = 'walk';
    if (!p.ground) want = 'jump'; else if (G.phase === 'countin') want = 'idle'; else if (G.phase === 'clear' || G.phase === 'won') want = (p.x >= G.finishX + 6.5 ? 'wave' : 'walk'); else if (G.phase === 'fail') want = 'idle';
    a.timeScale = STAGES[G.stageIdx].bpm / 100; a.play(want, 0.12); a.tick(dt);
    // rings
    const near = SG && SG.gates.some((gt) => !gt.done && gt.res[k] === -1 && Math.abs(p.x - gt.x) <= P.gate_zone);
    p.targetRing.position.set(p.x, 0.04, p.z); p.appRing.position.set(p.x, 0.045, p.z);
    p.targetRing.material.opacity = near ? 0.95 : 0.35; p.targetRing.scale.setScalar(1 + (near ? G.beatPulse * 0.15 : 0));
    const sc = 1 + 1.6 * (1 - frac); p.appRing.scale.setScalar(sc); p.appRing.material.opacity = (near ? 0.95 : 0.3) * (0.25 + 0.75 * frac);
  }
  // line followers
  const cx = (L[0].x + L[1].x) / 2;
  const waveW = TAU / (G.beatLen * P.wiggle_beats);
  const ripple = G.songT - G.rippleT0;
  for (let k = 0; k < line.length; k++) {
    const a = line[k]; const slot = trailAt((k + 1) * P.slot_gap + 0.9);
    const ramp = Math.min(1, (k + 1) / 3);
    const tz = slot.z + P.wiggle_amp * ramp * Math.sin(G.songT * waveW - k * 0.85);
    const tx = slot.x;
    a.joinT += dt; const kf = a.joinT < 0.7 ? 5 : 14;
    a.px = a.x; a.pz = a.z;
    a.x = damp(a.x, tx, kf, dt); a.z = damp(a.z, tz, kf, dt);
    const vx = (a.x - a.px) / Math.max(dt, 0.0001); const vz = (a.z - a.pz) / Math.max(dt, 0.0001);
    const tf = Math.atan2(vx + 2, vz * 1.2);
    a.face += angDiff(a.face, Math.abs(vx) + Math.abs(vz) > 0.3 ? tf : a.face) * Math.min(1, 9 * dt);
    const hb = Math.abs(Math.sin(Math.PI * (bp + k * 0.07)));
    let y = hb * P.hop_height * (a.waveT > 0 ? 2.2 : 1);
    if (G.phase === 'countin' && a.joinT > 0.7) y = hb * P.hop_height;
    const tk = ripple - k * 0.055;
    if (tk > 0 && tk < 0.55) y += 1.3 * Math.sin(Math.PI * tk / 0.55);
    if (SG) { for (let i = 0; i < SG.hurdles.length; i++) { const h = SG.hurdles[i]; if (h.broken) continue; const dx = Math.abs(a.x - h.x); if (dx < 1.2 && (h.hw >= 99 || Math.abs(a.z - h.z) < h.hw + 0.6)) y = Math.max(y, (h.h + 0.45) * (1 - (dx / 1.2) * (dx / 1.2))); } }
    a.y = y;
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.y = a.face; a.root.rotation.z = 0.12 * Math.sin(G.songT * waveW - k * 0.85);
    a.sx = damp(a.sx, 1, 12, dt); a.sy = damp(a.sy, 1, 12, dt);
    const sq = 1 - 0.12 * (1 - hb);
    a.setScale(a.sx * (1 + (1 - sq) * 0.5), a.sy * sq);
    if (a.waveT > 0) { a.waveT -= dt; a.play('wave', 0.1); } else a.play(G.phase === 'march' || G.phase === 'clear' ? 'walk' : 'idle', 0.15);
    a.timeScale = STAGES[G.stageIdx].bpm / 100; a.tick(dt);
  }
  // scatter / fans
  for (let i = scatter.length - 1; i >= 0; i--) {
    const a = scatter[i]; a.life -= dt; a.vy -= 20 * dt;
    a.x += a.vx * dt; a.z += a.vz * dt; a.y = Math.max(0, a.y + a.vy * dt); if (a.y <= 0 && a.vy < 0) a.vy = a.state === 'fan' ? 5 : 2.5;
    a.root.position.set(a.x, a.y, a.z); a.root.rotation.y += 9 * dt;
    const s = clamp(a.life * 1.5, 0, 1); a.setScale(s, s); a.tick(dt);
    if (a.life <= 0) { release(a); scatter.splice(i, 1); }
  }
  // sleepers
  if (SG) {
    for (let i = 0; i < SG.sleepers.length; i++) {
      const s = SG.sleepers[i]; const a = s.actor;
      const br = 1 + 0.05 * Math.sin(G.time * 2 + s.ph);
      a.root.position.set(a.x, 0, a.z); a.root.rotation.set(0, a.face, 0.35); a.setScale(1, br);
      if (a.zzz) a.zzz.position.set(a.x + 0.3, 1.5 + 0.2 * Math.sin(G.time * 1.5 + s.ph), a.z);
      a.tick(dt);
    }
    // coins
    if (SG.coinMesh) {
      refreshProps();
      for (let i = 0; i < COIN_MAX; i++) {
        const c = SG.coins[i];
        if (!c || c.got) { dummy.position.set(0, -50, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.001, 0.001, 0.001); }
        else { dummy.position.set(c.x, c.y + 0.1 * Math.sin(G.time * 3 + c.ph), c.z); dummy.rotation.set(0, G.time * 3 + c.ph, 0); dummy.scale.set(1, 1, 1); }
        dummy.updateMatrix();
        if (c && !c.got) SG.coinMesh.setMatrixAt(i, tmpM.copy(dummy.matrix).multiply(SG.coinPre)); else SG.coinMesh.setMatrixAt(i, dummy.matrix);
      }
      SG.coinMesh.instanceMatrix.needsUpdate = true;
    }
    // gates pulse
    for (let i = 0; i < SG.gates.length; i++) {
      const gt = SG.gates[i]; const near = Math.abs(cx - gt.x) < 14;
      const s = 1 + (gt.done ? 0.02 : G.beatPulse * (near ? 0.07 : 0.03));
      gt.tor.scale.set(s, s, 1); gt.zmat.opacity = gt.done ? 0.12 : 0.18 + G.beatPulse * 0.22;
    }
    if (SG.trophy) SG.trophy.rotation.y += dt * 1.5;
  }
  // road pulse + decor
  roadMat.emissiveIntensity = G.beatPulse * 0.22;
  ground.position.x = Math.floor(camX / 6) * 6; road.position.x = ground.position.x;
  curb.position.x = ground.position.x;
  updateDecor(G.time, bp, G.beatPulse);
  // camera
  const mid = cx; const lineN = Math.min(line.length, P.max_line);
  const tgtX = mid - 0.5 - lineN * 0.28;
  if (camSnap) { camX = tgtX; camSnap = false; } else camX = damp(camX, tgtX, 4, dt);
  const dist = 12.2 + lineN * 0.3;
  G.shake = Math.max(0, G.shake - dt * 2.2); camShakeT += dt;
  const sh = G.shake * G.shake;
  camera.position.set(camX + 2.2 + Math.sin(camShakeT * 53) * sh * 0.5, 8.6 + Math.sin(camShakeT * 61) * sh * 0.4 + G.beatPulse * 0.05, dist);
  camLook.set(camX + 3.2, 0.5, 0); camera.lookAt(camLook);
  camera.fov = 44 + G.beatPulse * 0.5 + (G.phase === 'won' ? 2 : 0); camera.updateProjectionMatrix();
  sun.position.set(camX + 10, 18, 12); sun.target.position.set(camX + 2, 0, 0); sun.target.updateMatrixWorld();
  // hurdles of line critters etc done. particles & pops
  updateParticles(dt); updatePops(dt);
}

// ---------- HUD ----------
const el = {
  stage: document.getElementById('hud-stage'), score: document.getElementById('score-box'), sub: document.getElementById('sub-box'), hint: document.getElementById('hint-box'),
};
const hudLast = { stage: '', score: '', sub: '', hint: '' };
function setText(k, node, txt) { if (node && hudLast[k] !== txt) { hudLast[k] = txt; node.innerHTML = txt; } }
function updateHud() {
  const cfg = STAGES[G.stageIdx];
  setText('stage', el.stage, 'Stage ' + (G.stageIdx + 1) + '/' + STAGES.length + ' - ' + cfg.name);
  setText('score', el.score, '<span class="big">Score ' + G.score + '</span><span class="sm">Combo x' + G.combo + (mult() > 1 ? '  (bonus x' + mult() + ')' : '') + '</span>');
  const bp = (G.songT - G.origin) / G.beatLen; const bi = ((Math.floor(bp) % 4) + 4) % 4;
  let dots = '';
  for (let i = 0; i < 4; i++) dots += (i === bi ? '<b>[' + (i + 1) + ']</b> ' : (i + 1) + ' ');
  const status = G.phase === 'countin' ? 'Get ready...' : (G.phase === 'clear' ? 'Stage clear!' : (G.phase === 'won' ? 'You win! Press R to march again' : (G.phase === 'fail' ? 'Regrouping...' : 'Jump on the beat!')));
  setText('sub', el.sub, '<span class="big">Band ' + line.length + '/' + P.max_line + '  Groove ' + Math.round(G.morale) + '%</span><span class="sm">' + status + '   Beat ' + dots + '</span>');
  setText('hint', el.hint, 'P1: A/D W/S + Space &nbsp; P2: Arrows + Enter &nbsp; Jump together over hurdles, on the beat at gates &nbsp; H: AI partner ' + (G.ai ? 'ON' : 'OFF') + ' &nbsp; R: restart');
}

// ---------- boot ----------
function boot() {
  L[0].actor = new Actor('panda'); L[1].actor = new Actor('penguin');
  L.forEach((p, i) => { p.actor.root.visible = true; p.targetRing = ringMesh(i ? 0x4dd0e1 : 0xff9f43, 0.78, 0.92); p.appRing = ringMesh(i ? 0x4dd0e1 : 0xff9f43, 0.84, 0.94); });
  G.snap = { kinds: [], score: 0 };
  loadTemplates();
  stageStart(0, false);
  G.ready = true;
}
boot();

let last = performance.now(); let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = 1 / 60; dt = Math.min(dt, 1 / 20);
  pollInput();
  acc += dt; let n = 0;
  while (acc >= FIXED && n < 8) { step(FIXED); acc -= FIXED; n++; }
  grooveTick();
  updateVisuals(dt);
  updateHud();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
`;

const GODOT_GD = String.raw`extends Node3D
# MIT License - Wishsmith
# Parade Groove March - Godot 4.4 target (generated by critter_band_parade.mjs)
# Twin leaders march to a tempo-locked groove, recruit sleepy critters into a sine-wiggling conga line,
# hit beat gates (jump on the beat) and hop parade obstacles together.

const PARAMS_TEXT := """__PARAMS_JSON__"""
const THEME_TEXT := """__THEME_JSON__"""
const TITLE_TEXT := "__TITLE__"

const GLB_IDS := {
    "panda": "anim_red_panda", "penguin": "anim_penguin_waddle", "koala": "anim_koala_cute",
    "frog": "anim_rain_frog", "worm": "anim_earthworm_buddy",
}
const PROP_IDS := {
    "arch": "party_balloon_arch", "podium": "party_podium_winners", "coin": "plat_star_coin",
    "trophy": "party_trophy_cup", "cannon": "party_cannon_confetti",
}
const KIND_H := {"panda": 1.35, "penguin": 1.4, "koala": 1.15, "frog": 0.8, "worm": 0.9}
const KIND_COL := {
    "panda": "#e2692a", "penguin": "#26324a", "koala": "#9aa4b2", "frog": "#4ade80", "worm": "#f9a8d4",
}
const CRITTERS := ["koala", "frog", "worm"]
const CONFETTI_COLS := ["#ff4d6d", "#ffd23f", "#4dd0e1", "#7cff6b", "#c77dff", "#ffffff"]
const FLAG_COLS := ["#ff4d6d", "#ffd23f", "#4dd0e1", "#7cff6b", "#c77dff", "#ffffff", "#ff9f43"]
const NP := 320
const COIN_MAX := 90
const PROG := [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]
const ROOTS := [36, 43, 45, 41]
const LEAD := [
    [72, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0],
    [74, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0],
    [72, 0, 76, 0, 81, 0, 79, 0, 76, 0, 72, 0, 69, 0, 0, 0],
    [69, 0, 72, 0, 74, 0, 76, 0, 74, 0, 72, 0, 67, 0, 79, 0],
]

class Actor extends RefCounted:
    var kind: String = ""
    var root: Node3D
    var sq: Node3D
    var vis: Node3D
    var fb: Node3D
    var glb: Node3D = null
    var ap: AnimationPlayer = null
    var cur: String = ""
    var x: float = 0.0
    var y: float = 0.0
    var z: float = 0.0
    var px: float = 0.0
    var pz: float = 0.0
    var face: float = 1.5708
    var sx: float = 1.0
    var sy: float = 1.0
    var wave_t: float = 0.0
    var join_t: float = 0.0
    var vx: float = 0.0
    var vy: float = 0.0
    var vz: float = 0.0
    var life: float = 0.0
    var state: String = "idle"
    var zzz: Label3D = null
    var ph: float = 0.0

class Leader extends RefCounted:
    var i: int = 0
    var body: CharacterBody3D
    var actor: Actor
    var x: float = 0.0
    var y: float = 0.0
    var z: float = 0.0
    var ground: bool = true
    var was_air: bool = false
    var stun: float = 0.0
    var inv: float = 0.0
    var ax: float = 0.0
    var az: float = 0.0
    var last_jump: float = -9.0
    var ring_t: MeshInstance3D
    var ring_a: MeshInstance3D

class Gate extends RefCounted:
    var x: float = 0.0
    var idx: int = 0
    var res: Array = [-1, -1]
    var done: bool = false
    var ok: bool = false
    var node: Node3D
    var board_mat: StandardMaterial3D
    var zone_mat: StandardMaterial3D
    var board: Node3D

class Hurdle extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var hw: float = 99.0
    var h: float = 0.8
    var kind: String = "bar"
    var node: Node3D
    var broken: bool = false
    var cleared0: float = -9.0
    var cleared1: float = -9.0
    var awarded: bool = false
    var vx: float = 0.0
    var vy: float = 0.0
    var vz: float = 0.0
    var life: float = 0.0

class Sleeper extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var actor: Actor
    var ph: float = 0.0

class Coin extends RefCounted:
    var x: float = 0.0
    var y: float = 0.0
    var z: float = 0.0
    var got: bool = false
    var ph: float = 0.0
    var node: Node3D

# ---------------- state ----------------
var sfx = null
var P: Dictionary = {}
var theme: Dictionary = {}
var stages: Array = []
var gravity: float = 34.0
var jump_v: float = 9.8
var dist_per_beat: float = 3.0
var speed_input: float = 0.35
var lane_half: float = 2.7
var leash: float = 4.5
var slot_gap: float = 1.1
var max_line: int = 12
var wiggle_amp: float = 0.8
var wiggle_beats: float = 4.0
var hop_height: float = 0.22
var beat_perfect: float = 0.07
var beat_good: float = 0.14
var gate_zone: float = 1.7
var sync_window: float = 0.25
var hurdle_h: float = 0.8
var crash_stun: float = 0.7
var crash_invuln: float = 1.4
var drop_on_crash: int = 2
var drop_on_miss: int = 1
var morale_start: float = 100.0
var morale_crash: float = 22.0
var morale_miss: float = 12.0
var morale_sloppy: float = 4.0
var morale_perfect: float = 5.0
var morale_good: float = 2.0
var morale_recruit: float = 6.0
var countin_beats: int = 4

var score: int = 0
var combo: int = 0
var best_combo: int = 0
var sync_hops: int = 0
var perfects: int = 0
var gates_hit: int = 0
var coins_got: int = 0
var recruited: int = 0
var stage_idx: int = 0
var phase: String = "countin"
var phase_t: float = 0.0
var morale: float = 100.0
var game_time: float = 0.0
var song_t: float = 0.0
var origin: float = 0.0
var beat_len: float = 0.6
var epoch: int = 0
var ai_on: bool = true
var p2_human: bool = false
var fails: int = 0
var won: bool = false
var ripple_t0: float = -99.0
var shake_amt: float = 0.0
var last_beat: int = -99
var beat_pulse: float = 0.0
var speed_base: float = 5.0
var finish_x: float = 100.0
var start_barked: bool = false
var snap_kinds: Array = []
var snap_score: int = 0

var leaders: Array[Leader] = []
var line: Array[Actor] = []
var scatter: Array[Actor] = []
var pool: Dictionary = {"koala": [], "frog": [], "worm": []}
var all_actors: Array[Actor] = []
var gates: Array[Gate] = []
var hurdles: Array[Hurdle] = []
var sleepers: Array[Sleeper] = []
var coins: Array[Coin] = []
var stage_root: Node3D = null
var trophy_node: Node3D = null
var cannon_nodes: Array[Node3D] = []

var trail_x: PackedFloat32Array = PackedFloat32Array()
var trail_z: PackedFloat32Array = PackedFloat32Array()
var trail_s: PackedFloat32Array = PackedFloat32Array()
var trail_head: float = 0.0
var trail_cx: float = 0.0
var trail_cz: float = 0.0

var glb_cache: Dictionary = {}
var mat_cache: Dictionary = {}
var jump_edge: Array = [false, false]
var key_prev: Dictionary = {}
var pad_prev: Array = [false, false]
var bark_at: Dictionary = {}
var last_bark: float = -99.0
var bark_player: AudioStreamPlayer = null

# scene nodes
var cam: Camera3D
var sun: DirectionalLight3D
var world_env: WorldEnvironment
var env: Environment
var sky_mat: ProceduralSkyMaterial
var ground_mi: MeshInstance3D
var road_mi: MeshInstance3D
var road_mat: StandardMaterial3D
var ground_mat: StandardMaterial3D
var curb_mi: MeshInstance3D
var cam_x: float = 0.0
var cam_snap: bool = true
var cam_t: float = 0.0
var accent: Color = Color("#ffd23f")

var decor_root: Node3D = null
var mm_flags: MultiMeshInstance3D = null
var mm_crowd: MultiMeshInstance3D = null
var mm_balloons: MultiMeshInstance3D = null
var flag_data: Array = []
var crowd_data: Array = []
var balloon_data: Array = []

var pp_mm: MultiMesh = null
var pp_pos: PackedVector3Array = PackedVector3Array()
var pp_vel: PackedVector3Array = PackedVector3Array()
var pp_life: PackedFloat32Array = PackedFloat32Array()
var pp_idx: int = 0

var pops: Array = []
var pop_idx: int = 0

var hud_title: Label
var hud_stage: Label
var hud_sub: Label
var hud_sub2: Label
var hud_score: Label
var hud_score2: Label
var hud_hint: Label

# music
var mus_player: AudioStreamPlayer = null
var mus_pb: AudioStreamGeneratorPlayback = null
var mus_rate: float = 16000.0
var mus_beatpos: float = -4.0
var mus_step: int = -17
const VMAX := 24
var v_wave: PackedInt32Array = PackedInt32Array()
var v_age: PackedFloat32Array = PackedFloat32Array()
var v_dur: PackedFloat32Array = PackedFloat32Array()
var v_freq: PackedFloat32Array = PackedFloat32Array()
var v_slide: PackedFloat32Array = PackedFloat32Array()
var v_vol: PackedFloat32Array = PackedFloat32Array()
var v_ph: PackedFloat32Array = PackedFloat32Array()
var v_n: int = 0
var mus_noise_prev: float = 0.0
var layer_koala: float = 0.0
var layer_frog: float = 0.0
var layer_worm: float = 0.0

# ---------------- helpers ----------------
func _pf(key: String, def: float) -> float:
    return float(P.get(key, def))

func _hash01(n: float) -> float:
    var s: float = sin(n * 127.1 + 311.7) * 43758.5453
    return s - floorf(s)

func _damp(a: float, b: float, k: float, dt: float) -> float:
    return a + (b - a) * (1.0 - exp(-k * dt))

func _mult() -> int:
    return mini(5, 1 + floori(float(combo) / 3.0))

func _mat(hex: String) -> StandardMaterial3D:
    if not mat_cache.has(hex):
        var m := StandardMaterial3D.new()
        m.albedo_color = Color(hex)
        m.roughness = 0.75
        mat_cache[hex] = m
    return mat_cache[hex] as StandardMaterial3D

func _unshaded(c: Color, alpha: float = 1.0) -> StandardMaterial3D:
    var m := StandardMaterial3D.new()
    m.albedo_color = Color(c.r, c.g, c.b, alpha)
    m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    m.cull_mode = BaseMaterial3D.CULL_DISABLED
    if alpha < 1.0:
        m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    return m

func _add_shape(body: CollisionObject3D, shape: Shape3D, offset: Vector3 = Vector3.ZERO) -> void:
    var cs := CollisionShape3D.new()
    cs.shape = shape
    cs.position = offset
    body.add_child(cs)

func _mesh_node(mesh: Mesh, mat: Material, pos: Vector3 = Vector3.ZERO) -> MeshInstance3D:
    var mi := MeshInstance3D.new()
    mi.mesh = mesh
    mi.material_override = mat
    mi.position = pos
    mi.set_meta("allow_float", true)
    mi.set_meta("allow_buried", true)
    return mi

func _mark_visuals_grounding(n: Node) -> void:
    if n is MeshInstance3D:
        n.set_meta("allow_float", true)
        n.set_meta("allow_buried", true)
    for ch in n.get_children():
        if ch is CharacterBody3D:
            continue
        _mark_visuals_grounding(ch)

# ---------------- GLB helpers ----------------
func _load_glb(id: String) -> Node3D:
    if glb_cache.has(id):
        var cached: Variant = glb_cache[id]
        if cached == null:
            return null
        return (cached as Node3D).duplicate() as Node3D
    var path: String = "res://assets/%s.glb" % id
    if not FileAccess.file_exists(path):
        glb_cache[id] = null
        return null
    var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
    if bytes.size() == 0:
        glb_cache[id] = null
        return null
    var doc := GLTFDocument.new()
    var state := GLTFState.new()
    var err: int = doc.append_from_buffer(_strip_physics(bytes), "", state)
    if err != OK:
        doc = GLTFDocument.new()
        state = GLTFState.new()
        err = doc.append_from_buffer(bytes, "", state)
        if err != OK:
            glb_cache[id] = null
            return null
    var scn: Node = doc.generate_scene(state)
    if scn == null or not (scn is Node3D):
        glb_cache[id] = null
        return null
    _neutralize_physics(scn)
    glb_cache[id] = scn
    return (scn as Node3D).duplicate() as Node3D

# Pantry GLBs ship physics-body extensions on the same nodes that hold the mesh; the importer then
# turns those nodes into bodies and drops the visible mesh. Remove those extensions from the JSON
# chunk first so every mesh stays a plain visual.
func _strip_physics(bytes: PackedByteArray) -> PackedByteArray:
    if bytes.size() < 28 or bytes.decode_u32(0) != 0x46546C67 or bytes.decode_u32(16) != 0x4E4F534A:
        return bytes
    var jlen: int = bytes.decode_u32(12)
    var parsed: Variant = JSON.parse_string(bytes.slice(20, 20 + jlen).get_string_from_utf8())
    if not (parsed is Dictionary):
        return bytes
    var d: Dictionary = parsed
    var bad: Array = ["KHR_physics_rigid_bodies", "OMI_physics_shape", "OMI_physics_body", "OMI_physics_joint", "KHR_implicit_shapes"]
    var nodes: Variant = d.get("nodes", [])
    if nodes is Array:
        for nd in nodes:
            if nd is Dictionary and (nd as Dictionary).has("extensions"):
                var ex: Dictionary = (nd as Dictionary)["extensions"]
                for b in bad:
                    ex.erase(b)
                if ex.is_empty():
                    (nd as Dictionary).erase("extensions")
    if d.has("extensions"):
        var top: Dictionary = d["extensions"]
        for b in bad:
            top.erase(b)
        if top.is_empty():
            d.erase("extensions")
    if d.has("extensionsUsed"):
        var kept: Array = []
        for e in d["extensionsUsed"]:
            if not bad.has(String(e)):
                kept.append(e)
        d["extensionsUsed"] = kept
    var jb: PackedByteArray = JSON.stringify(d).to_utf8_buffer()
    while jb.size() % 4 != 0:
        jb.append(32)
    var rest: PackedByteArray = bytes.slice(20 + jlen)
    var out: PackedByteArray = PackedByteArray()
    out.resize(20)
    out.encode_u32(0, 0x46546C67)
    out.encode_u32(4, bytes.decode_u32(4))
    out.encode_u32(8, 20 + jb.size() + rest.size())
    out.encode_u32(12, jb.size())
    out.encode_u32(16, 0x4E4F534A)
    out.append_array(jb)
    out.append_array(rest)
    return out

# GLBs may carry physics bodies from the exporter; they are visual-only here, so switch every
# collision object off (layers 0, shapes disabled) so they never shove the leaders around.
func _neutralize_physics(node: Node) -> void:
    if node is CollisionObject3D:
        var co: CollisionObject3D = node as CollisionObject3D
        co.collision_layer = 0
        co.collision_mask = 0
    if node is CollisionShape3D:
        (node as CollisionShape3D).disabled = true
    for c in node.get_children():
        _neutralize_physics(c)

func _find_meshes(node: Node, out: Array) -> void:
    if node is MeshInstance3D:
        out.append(node)
    for c in node.get_children():
        _find_meshes(c, out)

func _find_anim_player(node: Node) -> AnimationPlayer:
    if node is AnimationPlayer:
        return node as AnimationPlayer
    for c in node.get_children():
        var r: AnimationPlayer = _find_anim_player(c)
        if r != null:
            return r
    return null

func _rel_xform(n: Node3D, root: Node3D) -> Transform3D:
    var t: Transform3D = Transform3D.IDENTITY
    var cur: Node = n
    while cur != null and cur != root:
        if cur is Node3D:
            t = (cur as Node3D).transform * t
        cur = cur.get_parent()
    return t

func _merged_aabb(root: Node3D) -> AABB:
    var meshes: Array = []
    _find_meshes(root, meshes)
    var have: bool = false
    var box: AABB = AABB()
    for m in meshes:
        var mi: MeshInstance3D = m as MeshInstance3D
        if mi.mesh == null:
            continue
        var a: AABB = _rel_xform(mi, root) * mi.mesh.get_aabb()
        if not have:
            box = a
            have = true
        else:
            box = box.merge(a)
    if not have:
        box = AABB(Vector3(-0.5, 0.0, -0.5), Vector3(1.0, 1.0, 1.0))
    return box

func _pick_anim(ap: AnimationPlayer, key: String) -> String:
    if ap == null:
        return ""
    for n in ap.get_animation_list():
        if String(n).to_lower().find(key) >= 0:
            return String(n)
    return ""

# place a prop clone fitted to a height, centered in x/z, grounded in y
func _place_prop(key: String, height: float, pos: Vector3, rot_y: float, parent: Node3D) -> Node3D:
    var n: Node3D = _load_glb(String(PROP_IDS[key]))
    if n == null:
        return null
    var box: AABB = _merged_aabb(n)
    var s: float = height / maxf(0.01, box.size.y)
    var wrap := Node3D.new()
    wrap.add_child(n)
    n.scale = Vector3(s, s, s)
    var c: Vector3 = box.get_center()
    n.position = Vector3(-c.x * s, -box.position.y * s, -c.z * s)
    wrap.position = pos
    wrap.rotation.y = rot_y
    parent.add_child(wrap)
    return wrap

# ---------------- actors ----------------
func _make_fallback(kind: String) -> Node3D:
    var h: float = float(KIND_H[kind])
    var g := Node3D.new()
    var sm := SphereMesh.new()
    sm.radius = 0.5
    sm.height = 1.0
    var body := _mesh_node(sm, _mat(String(KIND_COL[kind])), Vector3(0.0, h * 0.42, 0.0))
    body.scale = Vector3(h * 0.85, h * (0.95 if kind == "worm" else 0.8), h * 0.8)
    g.add_child(body)
    var em := SphereMesh.new()
    em.radius = 0.075
    em.height = 0.15
    g.add_child(_mesh_node(em, _mat("#111111"), Vector3(-0.17 * h, h * 0.58, h * 0.36)))
    g.add_child(_mesh_node(em, _mat("#111111"), Vector3(0.17 * h, h * 0.58, h * 0.36)))
    var acc: MeshInstance3D
    if kind == "penguin":
        var cm := CylinderMesh.new()
        cm.top_radius = 0.0
        cm.bottom_radius = 0.1
        cm.height = 0.22
        acc = _mesh_node(cm, _mat("#ffa726"), Vector3(0.0, h * 0.5, h * 0.42))
        acc.rotation.x = PI / 2.0
    elif kind == "koala":
        acc = _mesh_node(sm, _mat("#6b7280"), Vector3(0.0, h * 0.8, 0.0))
        acc.scale = Vector3(0.5 * h, 0.5 * h, 0.2 * h)
    elif kind == "frog":
        acc = _mesh_node(sm, _mat("#fff59d"), Vector3(0.0, h * 0.3, h * 0.25))
        acc.scale = Vector3(0.5 * h, 0.3 * h, 0.4 * h)
    elif kind == "worm":
        acc = _mesh_node(sm, _mat("#f472b6"), Vector3(0.0, h * 0.3, -h * 0.55))
        acc.scale = Vector3(0.7 * h, 0.7 * h, 0.7 * h)
    else:
        acc = _mesh_node(sm, _mat("#fff1e0"), Vector3(0.0, h * 0.45, -h * 0.5))
        acc.scale = Vector3(0.5 * h, 0.5 * h, 0.5 * h)
    g.add_child(acc)
    return g

func _new_actor(kind: String) -> Actor:
    var a := Actor.new()
    a.kind = kind
    a.root = Node3D.new()
    a.sq = Node3D.new()
    a.vis = Node3D.new()
    a.root.add_child(a.sq)
    a.sq.add_child(a.vis)
    a.fb = _make_fallback(kind)
    a.vis.add_child(a.fb)
    a.root.visible = false
    add_child(a.root)
    all_actors.append(a)
    _attach_glb(a)
    return a

func _attach_glb(a: Actor) -> void:
    if not GLB_IDS.has(a.kind):
        return
    var n: Node3D = _load_glb(String(GLB_IDS[a.kind]))
    if n == null:
        return
    var box: AABB = _merged_aabb(n)
    var s: float = float(KIND_H[a.kind]) / maxf(0.01, box.size.y)
    var wrap := Node3D.new()
    wrap.add_child(n)
    n.scale = Vector3(s, s, s)
    n.position = Vector3(0.0, -box.position.y * s, 0.0)
    _mark_visuals_grounding(wrap)
    wrap.set_meta("allow_float", true)
    wrap.set_meta("allow_buried", true)
    wrap.set_meta("wishsmith_entity", true)
    a.vis.add_child(wrap)
    a.glb = wrap
    a.fb.visible = false
    a.ap = _find_anim_player(n)
    if a.ap != null:
        for key in ["idle", "walk", "wave"]:
            var nm: String = _pick_anim(a.ap, key)
            if nm != "":
                a.ap.get_animation(nm).loop_mode = Animation.LOOP_LINEAR
        var jn: String = _pick_anim(a.ap, "jump")
        if jn != "":
            a.ap.get_animation(jn).loop_mode = Animation.LOOP_NONE
    _play(a, "idle", 0.0)

func _play(a: Actor, key: String, blend: float) -> void:
    if a.cur == key:
        return
    a.cur = key
    if a.ap == null:
        return
    var nm: String = _pick_anim(a.ap, key)
    if nm == "":
        nm = _pick_anim(a.ap, "idle")
    if nm == "":
        return
    a.ap.play(nm, blend)

func _acquire(kind: String) -> Actor:
    var arr: Array = pool[kind]
    var a: Actor
    if arr.size() > 0:
        a = arr.pop_back() as Actor
    else:
        a = _new_actor(kind)
    a.root.visible = true
    a.state = "idle"
    a.sx = 1.0
    a.sy = 1.0
    a.wave_t = 0.0
    a.join_t = 0.0
    a.root.rotation = Vector3.ZERO
    a.sq.scale = Vector3.ONE
    return a

func _release(a: Actor) -> void:
    a.root.visible = false
    a.state = "idle"
    a.cur = ""
    if a.zzz != null:
        a.zzz.queue_free()
        a.zzz = null
    var arr: Array = pool[a.kind]
    arr.append(a)

# ---------------- audio ----------------
func _midi(n: float) -> float:
    return 440.0 * pow(2.0, (n - 69.0) / 12.0)

func _sfx(sfx_name: String) -> void:
    if sfx:
        sfx.play_sfx(sfx_name)

func _bark(clip: String) -> void:
    var now: float = Time.get_ticks_msec() / 1000.0
    if now - last_bark < 2.6:
        return
    if now - float(bark_at.get(clip, -99.0)) < 8.0:
        return
    var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
    if not FileAccess.file_exists(path):
        return
    var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
    if stream == null:
        return
    if bark_player == null:
        bark_player = AudioStreamPlayer.new()
        add_child(bark_player)
    last_bark = now
    bark_at[clip] = now
    bark_player.stream = stream
    bark_player.volume_db = -2.0
    bark_player.play()

func _voice(wave: int, dur: float, freq: float, slide: float, vol: float) -> void:
    if v_wave.size() == 0:
        v_wave.resize(VMAX)
        v_age.resize(VMAX)
        v_dur.resize(VMAX)
        v_freq.resize(VMAX)
        v_slide.resize(VMAX)
        v_vol.resize(VMAX)
        v_ph.resize(VMAX)
    var i: int = v_n
    if i >= VMAX:
        i = 0
    else:
        v_n += 1
    v_wave[i] = wave
    v_age[i] = 0.0
    v_dur[i] = dur
    v_freq[i] = freq
    v_slide[i] = slide
    v_vol[i] = vol
    v_ph[i] = 0.0

func _chime(kind: String) -> void:
    match kind:
        "recruit":
            for i in range(4):
                _voice(2, 0.16, _midi(72.0 + [0, 4, 7, 12][i]), 0.0, 0.2)
        "perfect":
            _voice(0, 0.28, _midi(88.0), 0.0, 0.22)
            _voice(0, 0.3, _midi(95.0), 0.0, 0.18)
        "sync":
            _voice(1, 0.12, _midi(76.0), 0.0, 0.12)
            _voice(1, 0.2, _midi(83.0), 0.0, 0.12)
        "clear":
            for i in range(5):
                _voice(2, 0.3, _midi(67.0 + [0, 4, 7, 12, 16][i]), 0.0, 0.2)
        _:
            pass

func _setup_music() -> void:
    mus_player = AudioStreamPlayer.new()
    var gen := AudioStreamGenerator.new()
    gen.mix_rate = mus_rate
    gen.buffer_length = 0.12
    mus_player.stream = gen
    mus_player.volume_db = -6.0
    add_child(mus_player)
    mus_player.play()
    var pb: AudioStreamPlayback = mus_player.get_stream_playback()
    if pb is AudioStreamGeneratorPlayback:
        mus_pb = pb as AudioStreamGeneratorPlayback

func _music_reset() -> void:
    mus_beatpos = -float(countin_beats) - 0.001
    mus_step = int(floorf(mus_beatpos * 4.0)) - 1
    v_n = 0

func _music_step(s: int) -> void:
    var si: int = stage_idx
    if s < 0:
        if posmod(s, 4) == 0:
            _voice(3, 0.05, 3000.0, 0.0, 0.25)
            _voice(1, 0.06, 1320.0 if s == -4 else 880.0, 0.0, 0.09)
        return
    var bar: int = floori(float(s) / 16.0)
    var st: int = s % 16
    var ci: int = bar % 4
    var trans: int = [0, 0, 2, 2, 4][mini(4, si)]
    if st % 4 == 0:
        _voice(0, 0.16, 150.0, -900.0, 0.5)
    if si >= 2 and st == 10:
        _voice(0, 0.16, 150.0, -900.0, 0.5)
    if st == 4 or st == 12:
        _voice(3, 0.12, 0.0, 0.0, 0.3)
        _voice(2, 0.09, 220.0, -500.0, 0.14)
    if si >= 1 and st == 15:
        _voice(3, 0.1, 0.0, 0.0, 0.1)
    if si >= 2 and st == 14:
        _voice(3, 0.1, 0.0, 0.0, 0.14)
    if st % 2 == 0:
        _voice(3, 0.12 if st % 4 == 2 else 0.04, 0.0, 0.0, 0.09)
    elif si >= 3:
        _voice(3, 0.04, 0.0, 0.0, 0.04)
    var root_n: int = int(ROOTS[ci]) + trans
    if st == 0 or st == 6 or st == 8 or st == 11:
        var off: int = 7 if st == 8 else (12 if st == 6 else 0)
        _voice(2, 0.22, _midi(float(root_n + off)), 0.0, 0.3)
    var lead_n: int = int(LEAD[ci][st])
    if lead_n > 0:
        _voice(1, 0.22, _midi(float(lead_n + trans)), 0.0, 0.06 + 0.02 * float(mini(si, 3)))
    var chord: Array = PROG[ci]
    if layer_koala > 0.0 and st == 0:
        for n in chord:
            _voice(0, 1.0, _midi(float(60 + trans + int(n))), 0.0, 0.05 * minf(1.0, layer_koala))
    if layer_frog > 0.0 and st % 2 == 0:
        _voice(1, 0.09, _midi(float(72 + trans + int(chord[floori(float(st) / 2.0) % 3]) + (12 if st >= 8 else 0))), 0.0, 0.05 * minf(1.0, layer_frog))
    if layer_worm > 0.0 and (st == 3 or st == 7 or st == 10 or st == 15):
        _voice(0, 0.18, _midi(float(84 + trans + int(chord[st % 3]))), 0.0, 0.1 * minf(1.0, layer_worm))

func _fill_music() -> void:
    if mus_pb == null:
        return
    var n: int = mus_pb.get_frames_available()
    if n <= 0:
        return
    var bpm: float = float(stages[stage_idx].get("bpm", 100.0))
    var bps: float = bpm / 60.0 / mus_rate
    var dt: float = 1.0 / mus_rate
    # keep audio beat clock near the sim clock (generator runs slightly ahead)
    var sim_bp: float = (song_t - origin) / beat_len
    if absf(mus_beatpos - sim_bp) > 0.6:
        mus_beatpos = sim_bp
        mus_step = int(floorf(mus_beatpos * 4.0)) - 1
    for _i in range(n):
        mus_beatpos += bps
        var stp: int = int(floorf(mus_beatpos * 4.0))
        if stp != mus_step:
            mus_step = stp
            _music_step(stp)
        var out: float = 0.0
        var vi: int = v_n - 1
        while vi >= 0:
            var age: float = v_age[vi]
            var dur: float = v_dur[vi]
            if age >= dur:
                v_n -= 1
                if vi != v_n:
                    v_wave[vi] = v_wave[v_n]
                    v_age[vi] = v_age[v_n]
                    v_dur[vi] = v_dur[v_n]
                    v_freq[vi] = v_freq[v_n]
                    v_slide[vi] = v_slide[v_n]
                    v_vol[vi] = v_vol[v_n]
                    v_ph[vi] = v_ph[v_n]
                vi -= 1
                continue
            var wave: int = v_wave[vi]
            var left: float = 1.0 - age / dur
            var env_v: float = left * left * minf(1.0, age * 200.0)
            var smp: float = 0.0
            if wave == 3:
                var nz: float = randf_range(-1.0, 1.0)
                smp = nz - mus_noise_prev * 0.6
                mus_noise_prev = nz
            else:
                var ph: float = v_ph[vi]
                if wave == 0:
                    smp = sin(ph * TAU)
                elif wave == 1:
                    smp = 1.0 if ph < 0.5 else -1.0
                else:
                    smp = 4.0 * absf(ph - 0.5) - 1.0
                var frq: float = maxf(30.0, v_freq[vi] + v_slide[vi] * age)
                v_ph[vi] = fposmod(ph + frq * dt, 1.0)
            out += smp * env_v * v_vol[vi]
            v_age[vi] = age + dt
            vi -= 1
        out = clampf(out, -0.95, 0.95)
        mus_pb.push_frame(Vector2(out, out))

# ---------------- particles / popups ----------------
func _setup_particles() -> void:
    pp_mm = MultiMesh.new()
    pp_mm.transform_format = MultiMesh.TRANSFORM_3D
    pp_mm.use_colors = true
    var bm := BoxMesh.new()
    bm.size = Vector3(0.14, 0.14, 0.14)
    pp_mm.mesh = bm
    pp_mm.instance_count = NP
    var mat := StandardMaterial3D.new()
    mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    mat.vertex_color_use_as_albedo = true
    var mmi := MultiMeshInstance3D.new()
    mmi.multimesh = pp_mm
    mmi.material_override = mat
    mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(mmi)
    pp_pos.resize(NP)
    pp_vel.resize(NP)
    pp_life.resize(NP)
    for i in range(NP):
        pp_life[i] = 0.0
        pp_pos[i] = Vector3(0.0, -100.0, 0.0)
        pp_mm.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(0.001, 0.001, 0.001)), pp_pos[i]))
        pp_mm.set_instance_color(i, Color.WHITE)

func _spawn_p(pos: Vector3, vel: Vector3, life: float, col: Color) -> void:
    var i: int = pp_idx
    pp_idx = (pp_idx + 1) % NP
    pp_pos[i] = pos
    pp_vel[i] = vel
    pp_life[i] = life
    pp_mm.set_instance_color(i, col)

func _burst(pos: Vector3, n: int, speed: float, col: Color, up: float = 2.0) -> void:
    for _i in range(n):
        var a: float = randf() * TAU
        var s: float = speed * (0.35 + randf() * 0.65)
        _spawn_p(pos, Vector3(cos(a) * s, up + randf() * speed * 0.6, sin(a) * s * 0.7), 0.6 + randf() * 0.6, col)

func _confetti(pos: Vector3, n: int, dirx: float = 0.0) -> void:
    for i in range(n):
        var col: Color = Color(String(CONFETTI_COLS[i % CONFETTI_COLS.size()]))
        var a: float = randf() * TAU
        var s: float = 2.0 + randf() * 5.0
        _spawn_p(pos, Vector3(cos(a) * s * 0.7 + dirx, 5.0 + randf() * 6.0, sin(a) * s * 0.7), 1.4 + randf() * 1.2, col)

func _update_particles(dt: float) -> void:
    for i in range(NP):
        if pp_life[i] <= 0.0:
            continue
        pp_life[i] -= dt
        if pp_life[i] <= 0.0:
            pp_pos[i] = Vector3(0.0, -100.0, 0.0)
            pp_mm.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(0.001, 0.001, 0.001)), pp_pos[i]))
            continue
        var v: Vector3 = pp_vel[i]
        v.y -= 14.0 * dt
        var p: Vector3 = pp_pos[i] + v * dt
        if p.y < 0.05:
            p.y = 0.05
            v.y *= -0.3
            v.x *= 0.8
            v.z *= 0.8
        pp_vel[i] = v
        pp_pos[i] = p
        pp_mm.set_instance_transform(i, Transform3D(Basis.IDENTITY.rotated(Vector3.UP, pp_life[i] * 6.0), p))

func _setup_popups() -> void:
    for _i in range(12):
        var l := Label3D.new()
        l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
        l.no_depth_test = true
        l.fixed_size = false
        l.pixel_size = 0.011
        l.font_size = 64
        l.outline_size = 16
        l.outline_modulate = Color(0.08, 0.04, 0.16, 0.95)
        l.render_priority = 10
        l.visible = false
        add_child(l)
        pops.append({"node": l, "t": 99.0, "live": false, "size": 1.0, "y0": 0.0})

func _popup(text: String, pos: Vector3, col: String, size: float = 1.0) -> void:
    var d: Dictionary = pops[pop_idx]
    pop_idx = (pop_idx + 1) % pops.size()
    var stack: int = 0
    for q in pops:
        var qd: Dictionary = q
        if qd["node"] != d["node"] and bool(qd["live"]) and float(qd["t"]) < 0.7 and absf((qd["node"] as Label3D).position.x - pos.x) < 5.0:
            stack += 1
    var l: Label3D = d["node"] as Label3D
    l.text = text
    l.modulate = Color(col)
    d["t"] = 0.0
    d["live"] = true
    d["size"] = size
    d["y0"] = pos.y + float(stack) * 0.75
    l.position = Vector3(pos.x, float(d["y0"]), pos.z)
    l.visible = true

func _update_popups(dt: float) -> void:
    for q in pops:
        var d: Dictionary = q
        if not bool(d["live"]):
            continue
        var t: float = float(d["t"]) + dt
        d["t"] = t
        var l: Label3D = d["node"] as Label3D
        if t > 1.5:
            d["live"] = false
            l.visible = false
            continue
        var sc: float = float(d["size"]) * (1.0 + 0.35 * exp(-t * 9.0) * cos(t * 22.0))
        l.scale = Vector3(sc, sc, sc)
        l.position.y = float(d["y0"]) + t * 1.1
        var al: float = 1.0 if t < 1.0 else 1.0 - (t - 1.0) / 0.5
        l.modulate.a = al
        l.outline_modulate.a = al * 0.95

# ---------------- build world ----------------
func _ready() -> void:
    var parsed: Variant = JSON.parse_string(PARAMS_TEXT)
    if parsed is Dictionary:
        P = parsed
    var th: Variant = JSON.parse_string(THEME_TEXT)
    if th is Dictionary:
        theme = th
    stages = P.get("stages", [])
    if stages.is_empty():
        stages = [{"name": "Parade", "bpm": 100, "length": 100, "theme": {}, "sleepers": [], "gates": [], "hurdles": [], "coins": []}]
    gravity = _pf("gravity", 34.0)
    jump_v = _pf("jump_v", 9.8)
    dist_per_beat = _pf("dist_per_beat", 3.0)
    speed_input = _pf("speed_input", 0.35)
    lane_half = _pf("lane_half", 2.7)
    leash = _pf("leash", 4.5)
    slot_gap = _pf("slot_gap", 1.1)
    max_line = int(_pf("max_line", 12.0))
    wiggle_amp = _pf("wiggle_amp", 0.8)
    wiggle_beats = _pf("wiggle_beats", 4.0)
    hop_height = _pf("hop_height", 0.22)
    beat_perfect = _pf("beat_perfect", 0.07)
    beat_good = _pf("beat_good", 0.14)
    gate_zone = _pf("gate_zone", 1.7)
    sync_window = _pf("sync_window", 0.25)
    hurdle_h = _pf("hurdle_h", 0.8)
    crash_stun = _pf("crash_stun", 0.7)
    crash_invuln = _pf("crash_invuln", 1.4)
    drop_on_crash = int(_pf("drop_on_crash", 2.0))
    drop_on_miss = int(_pf("drop_on_miss", 1.0))
    morale_start = _pf("morale_start", 100.0)
    morale_crash = _pf("morale_crash", 22.0)
    morale_miss = _pf("morale_miss", 12.0)
    morale_sloppy = _pf("morale_sloppy", 4.0)
    morale_perfect = _pf("morale_perfect", 5.0)
    morale_good = _pf("morale_good", 2.0)
    morale_recruit = _pf("morale_recruit", 6.0)
    countin_beats = int(_pf("countin_beats", 4.0))
    morale = morale_start

    var sfx_script = load("res://scripts/sfxr.gd")
    if sfx_script:
        sfx = sfx_script.new()
        add_child(sfx)

    _build_env()
    _build_ground()
    _setup_particles()
    _setup_popups()
    _build_hud()
    _setup_music()
    for i in range(2):
        var p := Leader.new()
        p.i = i
        p.body = CharacterBody3D.new()
        _add_shape(p.body, _capsule(0.4, 1.1), Vector3(0.0, 0.55, 0.0))
        p.body.position = Vector3(0.0, 0.0, -1.0 if i == 0 else 1.0)
        add_child(p.body)
        p.actor = _new_actor("panda" if i == 0 else "penguin")
        p.actor.root.visible = true
        var col: Color = Color("#ff9f43") if i == 0 else Color("#4dd0e1")
        p.ring_t = _ring(col, 0.78, 0.92)
        p.ring_a = _ring(col, 0.84, 0.94)
        leaders.append(p)
    _stage_start(0, false)
    _mark_visuals_grounding(self)

func _exit_tree() -> void:
    mus_pb = null
    for k in glb_cache.keys():
        var v: Variant = glb_cache[k]
        if v != null and is_instance_valid(v):
            (v as Node).free()
    glb_cache.clear()

func _capsule(radius: float, height: float) -> CapsuleShape3D:
    var c := CapsuleShape3D.new()
    c.radius = radius
    c.height = height
    return c

func _ring(col: Color, inner: float, outer: float) -> MeshInstance3D:
    var tm := TorusMesh.new()
    tm.inner_radius = inner
    tm.outer_radius = outer
    tm.rings = 40
    tm.ring_segments = 6
    var mi := _mesh_node(tm, _unshaded(col, 0.8), Vector3(0.0, 0.04, 0.0))
    mi.scale = Vector3(1.0, 0.05, 1.0)
    mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(mi)
    return mi

func _build_env() -> void:
    sky_mat = ProceduralSkyMaterial.new()
    var sky := Sky.new()
    sky.sky_material = sky_mat
    env = Environment.new()
    env.background_mode = Environment.BG_SKY
    env.sky = sky
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color(0.85, 0.92, 1.0)
    env.ambient_light_energy = 0.42
    env.tonemap_mode = Environment.TONE_MAPPER_ACES
    env.glow_enabled = false
    env.tonemap_exposure = 0.9
    env.fog_enabled = true
    env.fog_density = 0.004
    world_env = WorldEnvironment.new()
    world_env.environment = env
    add_child(world_env)
    sun = DirectionalLight3D.new()
    sun.shadow_enabled = true
    sun.light_energy = 0.2
    sun.rotation_degrees = Vector3(-52.0, 25.0, 0.0)
    add_child(sun)
    cam = Camera3D.new()
    cam.fov = 44.0
    cam.far = 260.0
    add_child(cam)
    cam.current = true
    cam.look_at_from_position(Vector3(2.2, 8.6, 12.2), Vector3(3.2, 0.5, 0.0), Vector3.UP)

func _checker_tex() -> ImageTexture:
    var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
    for yy in range(64):
        for xx in range(64):
            var dark: bool = (xx < 32) == (yy < 32)
            img.set_pixel(xx, yy, Color(0.9, 0.9, 0.9, 1.0) if dark else Color(1.0, 1.0, 1.0, 1.0))
    return ImageTexture.create_from_image(img)

func _road_tex() -> ImageTexture:
    var img := Image.create(128, 64, false, Image.FORMAT_RGBA8)
    for yy in range(64):
        for xx in range(128):
            var c: Color = Color(1.0, 1.0, 1.0, 1.0)
            if xx >= 64:
                c = Color(0.93, 0.93, 0.93, 1.0)
            if xx < 3 or (xx >= 64 and xx < 66):
                c = Color(0.72, 0.72, 0.72, 1.0)
            if yy >= 30 and yy < 34 and (xx % 32) >= 8 and (xx % 32) < 24:
                c = Color(1.0, 1.0, 1.0, 1.0)
            if yy < 2 or yy > 61:
                c = Color(0.8, 0.8, 0.8, 1.0)
            img.set_pixel(xx, yy, c)
    return ImageTexture.create_from_image(img)

func _build_ground() -> void:
    var floor_body := StaticBody3D.new()
    var bs := BoxShape3D.new()
    bs.size = Vector3(420.0, 1.0, 80.0)
    _add_shape(floor_body, bs)
    floor_body.position = Vector3(120.0, -0.5, 0.0)
    add_child(floor_body)
    var pm := PlaneMesh.new()
    pm.size = Vector2(140.0, 60.0)
    ground_mat = StandardMaterial3D.new()
    ground_mat.albedo_texture = _checker_tex()
    ground_mat.uv1_scale = Vector3(140.0 / 6.0, 60.0 / 6.0, 1.0)
    ground_mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
    ground_mat.roughness = 0.95
    ground_mi = MeshInstance3D.new()
    ground_mi.mesh = pm
    ground_mi.material_override = ground_mat
    add_child(ground_mi)
    var rm := PlaneMesh.new()
    rm.size = Vector2(140.0, 6.8)
    road_mat = StandardMaterial3D.new()
    road_mat.albedo_texture = _road_tex()
    road_mat.uv1_scale = Vector3(140.0 / 6.0, 1.0, 1.0)
    road_mat.roughness = 0.85
    road_mat.emission_enabled = true
    road_mat.emission = Color("#ffd23f")
    road_mat.emission_energy_multiplier = 0.0
    road_mi = MeshInstance3D.new()
    road_mi.mesh = rm
    road_mi.material_override = road_mat
    road_mi.position.y = 0.012
    add_child(road_mi)
    var cm := BoxMesh.new()
    cm.size = Vector3(140.0, 0.18, 0.3)
    curb_mi = _mesh_node(cm, _mat("#ffffff"), Vector3(0.0, 0.09, -3.55))
    add_child(curb_mi)

func _apply_theme(t: Dictionary) -> void:
    var top: Color = Color(String(t.get("sky_top", "#4fb8ff")))
    var bottom: Color = Color(String(t.get("sky_bottom", "#dff6ff")))
    sky_mat.sky_top_color = top
    sky_mat.sky_horizon_color = bottom
    sky_mat.ground_horizon_color = bottom
    sky_mat.ground_bottom_color = Color(String(t.get("ground_b", "#6cc95d")))
    env.fog_light_color = Color(String(t.get("fog", "#dff6ff")))
    ground_mat.albedo_color = Color(String(t.get("ground_a", "#7bd66b")))
    road_mat.albedo_color = Color(String(t.get("road", "#f3d9a4")))
    accent = Color(String(t.get("accent", "#ffd23f")))
    road_mat.emission = accent

func _build_hud() -> void:
    var cl := CanvasLayer.new()
    add_child(cl)
    hud_title = _hud_label(cl, Vector2(16.0, 14.0), Vector2(380.0, 62.0), 20, Color("#fff3b0"), Color("#ffd23f"))
    hud_stage = _hud_sub(hud_title, Color("#d7e8ff"), HORIZONTAL_ALIGNMENT_LEFT)
    hud_sub = _hud_label(cl, Vector2(410.0, 14.0), Vector2(540.0, 62.0), 20, Color("#fff3b0"), Color("#4dd0e1"))
    hud_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    hud_sub2 = _hud_sub(hud_sub, Color("#d7e8ff"), HORIZONTAL_ALIGNMENT_CENTER)
    hud_score = _hud_label(cl, Vector2(964.0, 14.0), Vector2(300.0, 62.0), 20, Color("#fff3b0"), Color("#ff5fa8"))
    hud_score.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
    hud_score2 = _hud_sub(hud_score, Color("#d7e8ff"), HORIZONTAL_ALIGNMENT_RIGHT)
    hud_hint = _hud_label(cl, Vector2(16.0, 670.0), Vector2(1248.0, 36.0), 14, Color.WHITE, Color("#8f8fb0"))
    hud_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    hud_hint.vertical_alignment = VERTICAL_ALIGNMENT_CENTER

func _hud_label(parent: Node, pos: Vector2, sz: Vector2, fsize: int, col: Color, border: Color) -> Label:
    var pn := Panel.new()
    pn.position = pos
    pn.size = sz
    var sb := StyleBoxFlat.new()
    sb.bg_color = Color(0.09, 0.055, 0.23, 0.85)
    sb.border_color = Color(border.r, border.g, border.b, 0.85)
    sb.set_border_width_all(2)
    sb.set_corner_radius_all(10)
    pn.add_theme_stylebox_override("panel", sb)
    parent.add_child(pn)
    var l := Label.new()
    l.position = pos + Vector2(12.0, 4.0)
    l.size = sz - Vector2(24.0, 8.0)
    l.add_theme_font_size_override("font_size", fsize)
    l.add_theme_color_override("font_color", col)
    l.add_theme_constant_override("outline_size", 4)
    l.add_theme_color_override("font_outline_color", Color(0.05, 0.02, 0.12, 0.9))
    l.clip_text = true
    parent.add_child(l)
    return l

func _hud_sub(owner_label: Label, col: Color, align: HorizontalAlignment) -> Label:
    var l := Label.new()
    l.position = Vector2(0.0, 26.0)
    l.size = owner_label.size - Vector2(0.0, 26.0)
    l.horizontal_alignment = align
    l.add_theme_font_size_override("font_size", 13)
    l.add_theme_color_override("font_color", col)
    l.clip_text = true
    owner_label.add_child(l)
    return l

# ---------------- decor ----------------
func _make_mm(mesh: Mesh, count: int) -> MultiMeshInstance3D:
    var mm := MultiMesh.new()
    mm.transform_format = MultiMesh.TRANSFORM_3D
    mm.use_colors = true
    mm.mesh = mesh
    mm.instance_count = count
    var mat := StandardMaterial3D.new()
    mat.vertex_color_use_as_albedo = true
    mat.roughness = 0.8
    var mmi := MultiMeshInstance3D.new()
    mmi.multimesh = mm
    mmi.material_override = mat
    return mmi

func _build_decor(length: float, th: Dictionary) -> void:
    if decor_root != null:
        decor_root.queue_free()
    decor_root = Node3D.new()
    add_child(decor_root)
    flag_data.clear()
    crowd_data.clear()
    balloon_data.clear()
    var span: float = length + 60.0
    var pole_sp: float = 9.0
    var pole_n: int = int(ceil(span / pole_sp))
    var pcm := CylinderMesh.new()
    pcm.top_radius = 0.1
    pcm.bottom_radius = 0.12
    pcm.height = 3.6
    var poles: MultiMeshInstance3D = _make_mm(pcm, pole_n + 1)
    for i in range(pole_n + 1):
        poles.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(-25.0 + float(i) * pole_sp, 1.8, -4.1)))
        poles.multimesh.set_instance_color(i, Color.WHITE)
    decor_root.add_child(poles)
    var fm := CylinderMesh.new()
    fm.top_radius = 0.0
    fm.bottom_radius = 0.2
    fm.height = 0.45
    fm.radial_segments = 3
    mm_flags = _make_mm(fm, pole_n * 9)
    var fi: int = 0
    for i in range(pole_n):
        for j in range(9):
            var u: float = (float(j) + 0.5) / 9.0
            var fx: float = -25.0 + float(i) * pole_sp + u * pole_sp
            flag_data.append([fx, 3.35 - 0.55 * sin(PI * u), float(fi) * 0.7])
            mm_flags.multimesh.set_instance_color(fi, Color(String(FLAG_COLS[fi % FLAG_COLS.size()])))
            fi += 1
    decor_root.add_child(mm_flags)
    var cs := SphereMesh.new()
    cs.radius = 0.42
    cs.height = 0.84
    var n1: int = int(ceil(span / 1.7))
    var n2: int = int(ceil(span / 2.3))
    mm_crowd = _make_mm(cs, n1 + n2)
    var ci: int = 0
    for row in range(2):
        var sp: float = 2.3 if row == 1 else 1.7
        var nn: int = n2 if row == 1 else n1
        for i in range(nn):
            crowd_data.append([-25.0 + float(i) * sp + _hash01(float(ci)) * 0.6, -5.2 - float(row) * 1.3 - _hash01(float(ci + 5)) * 0.3, 0.8 + _hash01(float(ci + 9)) * 0.5, _hash01(float(ci + 3)) * 6.0])
            mm_crowd.multimesh.set_instance_color(ci, Color(String(FLAG_COLS[(ci * 3 + row) % FLAG_COLS.size()])))
            ci += 1
    decor_root.add_child(mm_crowd)
    var bs := SphereMesh.new()
    bs.radius = 0.55
    bs.height = 1.1
    var bn: int = int(ceil(span / 5.0))
    mm_balloons = _make_mm(bs, bn)
    for i in range(bn):
        balloon_data.append([-25.0 + float(i) * 5.0 + _hash01(float(i)) * 3.0, 4.5 + _hash01(float(i + 2)) * 4.0, -6.5 - _hash01(float(i + 4)) * 4.0, _hash01(float(i + 7)) * 6.0])
        mm_balloons.multimesh.set_instance_color(i, Color(String(FLAG_COLS[(i * 5) % FLAG_COLS.size()])))
    decor_root.add_child(mm_balloons)
    var bm := BoxMesh.new()
    bm.size = Vector3(1.0, 1.0, 1.0)
    var bdn: int = int(ceil(span / 11.0))
    var blds: MultiMeshInstance3D = _make_mm(bm, bdn)
    var sky_b: Color = Color(String(th.get("sky_bottom", "#dff6ff")))
    for i in range(bdn):
        var bh: float = 6.0 + _hash01(float(i + 11)) * 9.0
        var bw: float = 5.0 + _hash01(float(i + 13)) * 4.0
        var pos := Vector3(-25.0 + float(i) * 11.0 + _hash01(float(i)) * 2.0, bh / 2.0, -15.0 - _hash01(float(i + 17)) * 6.0)
        blds.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(bw, bh, 5.0)), pos))
        var bc: Color = Color(String(FLAG_COLS[(i * 2 + 1) % FLAG_COLS.size()])).lerp(sky_b, 0.55)
        blds.multimesh.set_instance_color(i, bc)
    decor_root.add_child(blds)

func _update_decor(t: float, bp: float) -> void:
    if decor_root == null:
        return
    var hop_k: float = absf(sin(PI * bp))
    for i in range(flag_data.size()):
        var f: Array = flag_data[i]
        var b := Basis.IDENTITY.rotated(Vector3.RIGHT, PI).rotated(Vector3.BACK, 0.25 * sin(t * 4.0 + float(f[2])))
        mm_flags.multimesh.set_instance_transform(i, Transform3D(b, Vector3(float(f[0]), float(f[1]) + 0.02 * sin(t * 3.0 + float(f[2])), -4.1)))
    for i in range(crowd_data.size()):
        var c: Array = crowd_data[i]
        var hop: float = absf(sin(PI * bp + float(c[3]) * 0.4)) * 0.45
        var sc: float = float(c[2])
        var b2: Basis = Basis.IDENTITY.scaled(Vector3(sc, sc * (0.9 + 0.2 * hop_k), sc))
        mm_crowd.multimesh.set_instance_transform(i, Transform3D(b2, Vector3(float(c[0]), 0.35 + hop * 0.6, float(c[1]))))
    for i in range(balloon_data.size()):
        var d: Array = balloon_data[i]
        var ph: float = float(d[3])
        var pos := Vector3(float(d[0]) + 0.4 * sin(t * 0.8 + ph), float(d[1]) + 0.5 * sin(t * 1.1 + ph) + beat_pulse * 0.3, float(d[2]))
        mm_balloons.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(Vector3(1.0, 1.2, 1.0)), pos))

# ---------------- stage objects ----------------
func _clear_stage() -> void:
    if stage_root != null:
        stage_root.queue_free()
        stage_root = null
    for s in sleepers:
        _release(s.actor)
    sleepers.clear()
    gates.clear()
    hurdles.clear()
    coins.clear()
    cannon_nodes.clear()
    trophy_node = null

func _load_stage_objects(idx: int) -> void:
    _clear_stage()
    var cfg: Dictionary = stages[idx]
    stage_root = Node3D.new()
    add_child(stage_root)
    var cyan: Color = Color("#38e8ff")
    var gi: int = 0
    for gxv in cfg.get("gates", []):
        var g := Gate.new()
        g.x = float(gxv)
        g.idx = gi
        gi += 1
        g.node = Node3D.new()
        g.node.position = Vector3(g.x, 0.0, 0.0)
        g.board_mat = _unshaded(cyan, 1.0)
        var board := Node3D.new()
        board.position = Vector3(0.0, 3.0, -3.9)
        var qm := QuadMesh.new()
        qm.size = Vector2(4.2, 2.6)
        board.add_child(_mesh_node(qm, g.board_mat))
        var lb := Label3D.new()
        lb.text = "(( o ))\nBEAT GATE"
        lb.font_size = 64
        lb.pixel_size = 0.010
        lb.modulate = Color("#2a1a66")
        lb.outline_size = 0
        lb.position = Vector3(0.0, 0.0, 0.03)
        board.add_child(lb)
        g.node.add_child(board)
        g.board = board
        for sx in [-1.9, 1.9]:
            var cm := CylinderMesh.new()
            cm.top_radius = 0.1
            cm.bottom_radius = 0.1
            cm.height = 3.2
            g.node.add_child(_mesh_node(cm, _mat("#ffffff"), Vector3(float(sx), 1.6, -3.9)))
        g.zone_mat = _unshaded(cyan, 0.25)
        var zm := PlaneMesh.new()
        zm.size = Vector2(gate_zone * 2.0, 6.6)
        var zmi := _mesh_node(zm, g.zone_mat, Vector3(0.0, 0.03, 0.0))
        zmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        g.node.add_child(zmi)
        stage_root.add_child(g.node)
        gates.append(g)
    for hd in cfg.get("hurdles", []):
        var hdd: Dictionary = hd
        var h := Hurdle.new()
        h.x = float(hdd.get("x", 0.0))
        h.z = float(hdd.get("z", 0.0))
        h.hw = float(hdd.get("hw", 99.0))
        h.kind = String(hdd.get("kind", "bar"))
        h.h = hurdle_h
        h.node = Node3D.new()
        h.node.position = Vector3(h.x, 0.0, h.z)
        if h.kind == "bar":
            for k in range(4):
                var bm := BoxMesh.new()
                bm.size = Vector3(0.5, 0.8, 1.6)
                h.node.add_child(_mesh_node(bm, _mat("#ff3b5c" if k % 2 == 0 else "#ffffff"), Vector3(0.0, 0.4, -2.4 + float(k) * 1.6)))
            for pz in [-3.2, 3.2]:
                var pm := BoxMesh.new()
                pm.size = Vector3(0.34, 1.15, 0.34)
                h.node.add_child(_mesh_node(pm, _mat("#ffffff"), Vector3(0.0, 0.58, float(pz))))
        else:
            var dm := CylinderMesh.new()
            dm.top_radius = 0.55
            dm.bottom_radius = 0.55
            dm.height = 0.9
            h.node.add_child(_mesh_node(dm, _mat("#ffd23f"), Vector3(0.0, 0.45, 0.0)))
            var bandm := CylinderMesh.new()
            bandm.top_radius = 0.57
            bandm.bottom_radius = 0.57
            bandm.height = 0.14
            h.node.add_child(_mesh_node(bandm, _mat("#e63946"), Vector3(0.0, 0.8, 0.0)))
            h.node.add_child(_mesh_node(bandm, _mat("#e63946"), Vector3(0.0, 0.1, 0.0)))
        stage_root.add_child(h.node)
        hurdles.append(h)
    for sv in cfg.get("sleepers", []):
        var sa: Array = sv
        var s := Sleeper.new()
        s.x = float(sa[0])
        s.z = float(sa[1])
        s.ph = _hash01(s.x) * 6.0
        var a: Actor = _acquire(String(CRITTERS[int(sa[2]) % 3]))
        a.x = s.x
        a.z = s.z
        a.y = 0.0
        a.state = "sleep"
        a.face = 0.6
        _play(a, "idle", 0.0)
        var zl := Label3D.new()
        zl.text = "z Z"
        zl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
        zl.no_depth_test = true
        zl.font_size = 48
        zl.pixel_size = 0.012
        zl.outline_size = 10
        add_child(zl)
        a.zzz = zl
        s.actor = a
        sleepers.append(s)
    var ci: int = 0
    var coin_src: Node3D = _load_glb(String(PROP_IDS["coin"]))
    for cv in cfg.get("coins", []):
        if coins.size() >= COIN_MAX:
            break
        var ca: Array = cv
        var c := Coin.new()
        c.x = float(ca[0])
        c.y = float(ca[1])
        c.z = float(ca[2])
        c.ph = float(ci) * 0.5
        ci += 1
        c.node = Node3D.new()
        c.node.position = Vector3(c.x, c.y, c.z)
        var made: bool = false
        if coin_src != null:
            var cn: Node3D = coin_src.duplicate() as Node3D
            var box: AABB = _merged_aabb(cn)
            var sc: float = 0.8 / maxf(0.01, box.size.y)
            var ctr: Vector3 = box.get_center()
            cn.scale = Vector3(sc, sc, sc)
            cn.position = -ctr * sc
            c.node.add_child(cn)
            made = true
        if not made:
            var cm := CylinderMesh.new()
            cm.top_radius = 0.34
            cm.bottom_radius = 0.34
            cm.height = 0.08
            var cmi := _mesh_node(cm, _mat("#ffd23f"))
            cmi.rotation.x = PI / 2.0
            c.node.add_child(cmi)
        stage_root.add_child(c.node)
        coins.append(c)
    if coin_src != null:
        coin_src.free()
    _build_finish(float(cfg.get("length", 100.0)), idx == stages.size() - 1)
    _build_decor(float(cfg.get("length", 100.0)) + 20.0, cfg.get("theme", {}))

func _build_finish(fx: float, final: bool) -> void:
    var rib_m := BoxMesh.new()
    rib_m.size = Vector3(1.2, 0.03, 6.6)
    var rb: MeshInstance3D = _mesh_node(rib_m, _unshaded(Color("#ff3b5c")), Vector3(fx, 0.03, 0.0))
    stage_root.add_child(rb)
    var arch: Node3D = null
    var src: Node3D = _load_glb(String(PROP_IDS["arch"]))
    if src != null:
        var box: AABB = _merged_aabb(src)
        var s: float = 5.3 / maxf(0.01, maxf(box.size.x, box.size.y))
        var wrap := Node3D.new()
        wrap.add_child(src)
        src.scale = Vector3(s, s, s)
        var c: Vector3 = box.get_center()
        src.position = Vector3(-c.x * s, -c.y * s, -c.z * s)
        wrap.rotation.z = PI / 2.0
        wrap.position = Vector3(fx, box.size.x * s / 2.0, -4.9)
        stage_root.add_child(wrap)
        arch = wrap
    if arch == null:
        var tm := TorusMesh.new()
        tm.inner_radius = 2.8
        tm.outer_radius = 3.6
        var tmi: MeshInstance3D = _mesh_node(tm, _unshaded(accent), Vector3(fx, 3.0, -4.9))
        tmi.rotation.x = PI / 2.0
        stage_root.add_child(tmi)
    if final:
        var pod: Node3D = _place_prop("podium", 2.4, Vector3(fx + 11.0, 0.0, -0.2), -PI / 2.0, stage_root)
        var tro: Node3D = _place_prop("trophy", 1.6, Vector3(fx + 11.0, 2.3, -0.2), 0.0, stage_root)
        if tro != null:
            trophy_node = tro
        if pod == null:
            var pcm := CylinderMesh.new()
            pcm.top_radius = 1.0
            pcm.bottom_radius = 1.2
            pcm.height = 2.2
            stage_root.add_child(_mesh_node(pcm, _mat("#ffe14d"), Vector3(fx + 11.0, 1.1, -0.2)))
        for cz in [-4.4, 4.4]:
            var cn: Node3D = _place_prop("cannon", 1.7, Vector3(fx + 1.5, 0.0, float(cz)), -PI / 2.0, stage_root)
            if cn != null:
                cannon_nodes.append(cn)

# ---------------- game logic ----------------
func _add_score(n: int) -> void:
    score += n * _mult()

func _set_combo(v: int) -> void:
    combo = v
    if v > best_combo:
        best_combo = v

func _morale_add(d: float) -> void:
    morale = clampf(morale + d, 0.0, 100.0)

func _shake(a: float) -> void:
    shake_amt = minf(1.0, maxf(shake_amt, a))

func _trail_init() -> void:
    trail_x = PackedFloat32Array()
    trail_z = PackedFloat32Array()
    trail_s = PackedFloat32Array()
    var cx: float = (leaders[0].x + leaders[1].x) / 2.0
    var cz: float = (leaders[0].z + leaders[1].z) / 2.0
    var back: float = float(max_line + 3) * slot_gap + 2.0
    var s: float = back
    while s >= 0.0:
        trail_x.append(cx - s)
        trail_z.append(cz)
        trail_s.append(back - s)
        s -= 0.25
    trail_head = back
    trail_cx = cx
    trail_cz = cz

func _trail_push() -> void:
    var cx: float = (leaders[0].x + leaders[1].x) / 2.0
    var cz: float = (leaders[0].z + leaders[1].z) / 2.0
    var n: int = trail_x.size()
    var dx: float = cx - trail_x[n - 1]
    var dz: float = cz - trail_z[n - 1]
    var d: float = sqrt(dx * dx + dz * dz)
    trail_cx = cx
    trail_cz = cz
    trail_head = trail_s[n - 1] + d
    if d >= 0.12:
        trail_x.append(cx)
        trail_z.append(cz)
        trail_s.append(trail_head)
    if trail_x.size() > 900:
        trail_x = trail_x.slice(300)
        trail_z = trail_z.slice(300)
        trail_s = trail_s.slice(300)

func _trail_at(back: float) -> Vector2:
    var target: float = trail_head - back
    var n: int = trail_x.size()
    if target <= trail_s[0]:
        return Vector2(trail_x[0], trail_z[0])
    if target >= trail_s[n - 1]:
        var span: float = trail_head - trail_s[n - 1]
        var u: float = clampf((target - trail_s[n - 1]) / span, 0.0, 1.0) if span > 0.0001 else 0.0
        return Vector2(lerpf(trail_x[n - 1], trail_cx, u), lerpf(trail_z[n - 1], trail_cz, u))
    var i: int = n - 1
    while i > 0 and trail_s[i - 1] > target:
        i -= 1
    var s0: float = trail_s[i - 1]
    var s1: float = trail_s[i]
    var uu: float = (target - s0) / maxf(0.0001, s1 - s0)
    return Vector2(lerpf(trail_x[i - 1], trail_x[i], uu), lerpf(trail_z[i - 1], trail_z[i], uu))

func _stage_start(idx: int, restart: bool) -> void:
    stage_idx = idx
    epoch += 1
    var cfg: Dictionary = stages[idx]
    var bpm: float = float(cfg.get("bpm", 100.0))
    beat_len = 60.0 / bpm
    speed_base = dist_per_beat * bpm / 60.0
    origin = song_t + float(countin_beats) * beat_len
    last_beat = -countin_beats - 1
    phase = "countin"
    phase_t = 0.0
    finish_x = float(cfg.get("length", 100.0))
    morale = morale_start
    _set_combo(0)
    _apply_theme(cfg.get("theme", theme))
    if restart:
        while line.size() > 0:
            _release(line.pop_back())
        for k in snap_kinds:
            var a: Actor = _acquire(String(k))
            a.state = "line"
            line.append(a)
        score = snap_score
    else:
        snap_kinds = []
        for a2 in line:
            snap_kinds.append(a2.kind)
        snap_score = score
    for p in leaders:
        p.x = 0.0
        p.y = 0.0
        p.z = -1.0 if p.i == 0 else 1.0
        p.ground = true
        p.stun = 0.0
        p.inv = 0.0
        p.body.velocity = Vector3.ZERO
        p.body.position = Vector3(p.x, 0.0, p.z)
    _load_stage_objects(idx)
    _trail_init()
    _layout_line()
    for sa in scatter:
        _release(sa)
    scatter.clear()
    _recount_layers()
    _music_reset()
    _popup("STAGE %d: %s" % [idx + 1, String(cfg.get("name", ""))], Vector3(4.0, 3.4, 0.0), "#ffffff", 1.5)
    if idx == stages.size() - 1:
        _bark("race_final_lap")
    cam_snap = true

func _layout_line() -> void:
    for k in range(line.size()):
        var a: Actor = line[k]
        var p: Vector2 = _trail_at(float(k + 1) * slot_gap + 0.9)
        a.x = p.x
        a.z = p.y
        a.y = 0.0
        a.px = a.x
        a.pz = a.z
        a.face = PI / 2.0
        a.state = "line"
        a.join_t = 5.0

func _recount_layers() -> void:
    layer_koala = 0.0
    layer_frog = 0.0
    layer_worm = 0.0
    for a in line:
        if a.kind == "koala":
            layer_koala += 0.5
        elif a.kind == "frog":
            layer_frog += 0.5
        else:
            layer_worm += 0.5

func _recruit(s: Sleeper) -> void:
    var a: Actor = s.actor
    if a.zzz != null:
        a.zzz.queue_free()
        a.zzz = null
    sleepers.erase(s)
    recruited += 1
    if line.size() >= max_line:
        _add_score(150)
        _popup("+150 FAN!", Vector3(a.x, 2.2, a.z), "#ffd23f", 1.0)
        _burst(Vector3(a.x, 0.8, a.z), 18, 4.0, Color("#ffd23f"), 3.0)
        _sfx("coin")
        a.state = "fan"
        a.life = 1.0
        a.vy = 6.0
        a.vx = 2.0
        a.vz = 0.0
        scatter.append(a)
        return
    a.state = "line"
    a.join_t = 0.0
    a.wave_t = 0.9
    _play(a, "wave", 0.1)
    line.append(a)
    _add_score(75)
    _set_combo(combo + 1)
    _morale_add(morale_recruit)
    _popup("RECRUITED! +%d" % (75 * _mult()), Vector3(a.x, 2.4, a.z), "#7cff6b", 1.1)
    _burst(Vector3(a.x, 0.9, a.z), 22, 4.5, Color("#7cff6b"), 3.0)
    _sfx("coin")
    _chime("recruit")
    _recount_layers()
    if recruited == 1:
        _bark("builder_critters")
    elif line.size() % 4 == 0:
        _bark("guide_follow")

func _drop_tail(n: int) -> void:
    var i: int = 0
    while i < n and line.size() > 0:
        var a: Actor = line.pop_back()
        a.state = "scatter"
        a.life = 1.4
        a.vx = 1.5 + randf() * 2.0
        a.vy = 6.0 + randf() * 3.0
        a.vz = (randf() - 0.5) * 7.0
        _play(a, "jump", 0.05)
        scatter.append(a)
        _burst(Vector3(a.x, 0.8, a.z), 10, 3.0, Color.WHITE, 2.0)
        i += 1
    if n > 0:
        _sfx("stomp")
        _recount_layers()

func _beat_pos() -> float:
    return (song_t - origin) / beat_len

func _nearest_beat_dist() -> float:
    var bp: float = _beat_pos()
    return absf(bp - roundf(bp)) * beat_len

func _do_jump(p: Leader) -> void:
    p.body.velocity.y = jump_v
    p.ground = false
    p.last_jump = game_time
    _sfx("jump")
    p.actor.sy = 1.35
    p.actor.sx = 0.8
    _burst(Vector3(p.x, 0.1, p.z), 6, 2.0, Color.WHITE, 1.0)
    _play(p.actor, "jump", 0.08)
    var o: Leader = leaders[1 - p.i]
    if absf(game_time - o.last_jump) <= sync_window and o.last_jump != p.last_jump:
        ripple_t0 = song_t
        _chime("sync")
        _popup("SYNC HOP!", Vector3((leaders[0].x + leaders[1].x) / 2.0, 2.8, (leaders[0].z + leaders[1].z) / 2.0), "#4dd0e1", 1.0)

func _judge_gate(p: Leader) -> void:
    if phase != "march":
        return
    for g in gates:
        if int(g.res[p.i]) != -1 or g.done:
            continue
        if absf(p.x - g.x) > gate_zone:
            continue
        var d: float = _nearest_beat_dist()
        var r: int = 0
        if d <= beat_perfect:
            r = 2
        elif d <= beat_good:
            r = 1
        g.res[p.i] = r
        if r == 2:
            perfects += 1
            _set_combo(combo + 1)
            _add_score(100)
            _morale_add(morale_perfect)
            _popup("PERFECT!", Vector3(p.x, 2.7, p.z), "#ffe14d", 1.1)
            _burst(Vector3(p.x, 1.2, p.z), 26, 5.0, Color("#ffe14d"), 3.0)
            _sfx("putt")
            _chime("perfect")
            if perfects % 4 == 0:
                _bark("race_boost")
        elif r == 1:
            _add_score(50)
            _morale_add(morale_good)
            _popup("GOOD", Vector3(p.x, 2.7, p.z), "#4dd0e1", 1.0)
            _burst(Vector3(p.x, 1.2, p.z), 12, 3.5, Color("#4dd0e1"), 2.0)
            _sfx("putt")
        else:
            _set_combo(0)
            _morale_add(-morale_sloppy)
            _popup("OFF BEAT", Vector3(p.x, 2.7, p.z), "#ff8fa3", 0.9)
            _sfx("bump")
        return

func _update_gates() -> void:
    for g in gates:
        if g.done:
            continue
        for k in range(2):
            var pk: Leader = leaders[k]
            if int(g.res[k]) == -1 and pk.x > g.x + gate_zone:
                g.res[k] = -2
                _set_combo(0)
                _morale_add(-morale_miss)
                _drop_tail(drop_on_miss)
                _shake(0.25)
                _popup("LOST THE BEAT", Vector3(pk.x, 2.7, pk.z), "#ff5d73", 1.0)
                _sfx("bump")
        if int(g.res[0]) != -1 and int(g.res[1]) != -1:
            g.done = true
            var ok: bool = int(g.res[0]) >= 1 and int(g.res[1]) >= 1
            g.ok = ok
            if ok:
                gates_hit += 1
                if int(g.res[0]) == 2 and int(g.res[1]) == 2:
                    _set_combo(combo + 1)
                    _add_score(150)
                    _popup("PERFECT PAIR!", Vector3((leaders[0].x + leaders[1].x) / 2.0, 3.4, 0.0), "#ffe14d", 1.3)
                    _confetti(Vector3(g.x, 2.0, 0.0), 40, 3.0)
                    _sfx("coin")
                    _bark("guide_celebrate")
            var c: Color = Color("#7cff6b") if ok else Color("#ff5d73")
            g.board_mat.albedo_color = c
            g.zone_mat.albedo_color = Color(c.r, c.g, c.b, 0.25)

func _crash(p: Leader, h: Hurdle) -> void:
    p.stun = crash_stun
    p.inv = crash_invuln
    p.body.velocity.y = 5.0
    p.ground = false
    h.broken = true
    h.vx = 4.0
    h.vy = 7.0
    h.vz = (randf() - 0.5) * 6.0
    h.life = 1.2
    _set_combo(0)
    _morale_add(-morale_crash)
    _drop_tail(drop_on_crash)
    _shake(0.7)
    _sfx("bump")
    _popup("BUMP!", Vector3(p.x, 2.4, p.z), "#ff5d73", 1.2)
    _burst(Vector3(h.x, 0.6, p.z), 24, 5.0, Color.WHITE, 3.0)
    p.actor.sy = 0.6
    p.actor.sx = 1.3
    _bark("race_bump")

func _update_hurdles(dt: float) -> void:
    for h in hurdles:
        if h.broken:
            if h.life > 0.0:
                h.life -= dt
                h.vy -= 22.0 * dt
                h.node.position.x += h.vx * dt
                h.node.position.y = maxf(0.0, h.node.position.y + h.vy * dt)
                h.node.position.z += h.vz * dt
                h.node.rotation.z += 6.0 * dt
                h.node.rotation.x += 4.0 * dt
                if h.life <= 0.0:
                    h.node.visible = false
            continue
        for k in range(2):
            var p: Leader = leaders[k]
            var dx: float = absf(p.x - h.x)
            if dx < 0.6 and absf(p.z - h.z) < h.hw + 0.35:
                if p.y >= h.h - 0.05:
                    if k == 0 and h.cleared0 < -5.0:
                        h.cleared0 = game_time
                    elif k == 1 and h.cleared1 < -5.0:
                        h.cleared1 = game_time
                elif p.inv <= 0.0:
                    _crash(p, h)
                    break
        if not h.broken and not h.awarded and h.cleared0 > -5.0 and h.cleared1 > -5.0:
            h.awarded = true
            if absf(h.cleared0 - h.cleared1) <= 0.35:
                sync_hops += 1
                _set_combo(combo + 1)
                _add_score(100)
                _popup("TOGETHER! +%d" % (100 * _mult()), Vector3((leaders[0].x + leaders[1].x) / 2.0, 3.0, 0.0), "#4dd0e1", 1.2)
                ripple_t0 = song_t
                _confetti(Vector3(h.x, 1.4, 0.0), 22, 2.0)
                _sfx("coin")
                if sync_hops % 3 == 0:
                    _bark("guide_celebrate")
            else:
                _add_score(40)
                _popup("HOP!", Vector3(h.x, 2.6, 0.0), "#ffffff", 0.9)

func _update_coins() -> void:
    for c in coins:
        if c.got:
            continue
        for k in range(2):
            var p: Leader = leaders[k]
            if absf(p.x - c.x) < 0.9 and absf(p.z - c.z) < 1.0 and absf((p.y + 0.6) - c.y) < 1.0:
                c.got = true
                c.node.visible = false
                coins_got += 1
                score += 10
                _sfx("coin")
                _burst(Vector3(c.x, c.y, c.z), 6, 2.5, Color("#ffd23f"), 2.0)
                break

func _update_recruit() -> void:
    var i: int = sleepers.size() - 1
    while i >= 0:
        var s: Sleeper = sleepers[i]
        for k in range(2):
            var dx: float = leaders[k].x - s.x
            var dz: float = leaders[k].z - s.z
            if dx * dx + dz * dz < 2.0:
                _recruit(s)
                break
        i -= 1

# ---------------- input ----------------
func _key(code: Key) -> bool:
    return Input.is_physical_key_pressed(code)

func _key_edge(code: Key) -> bool:
    var now: bool = Input.is_physical_key_pressed(code)
    var was: bool = bool(key_prev.get(code, false))
    key_prev[code] = now
    return now and not was

func _p2_seen() -> void:
    if not p2_human:
        p2_human = true
        ai_on = false
        _popup("PLAYER 2 JOINED!", Vector3(leaders[1].x, 3.0, leaders[1].z), "#4dd0e1", 1.0)
        _bark("guide_coop_join")

func _poll_input() -> Array:
    var res: Array = [Vector2.ZERO, Vector2.ZERO]
    var a1: float = (1.0 if _key(KEY_D) else 0.0) - (1.0 if _key(KEY_A) else 0.0)
    var z1: float = (1.0 if _key(KEY_S) else 0.0) - (1.0 if _key(KEY_W) else 0.0)
    var a2: float = (1.0 if _key(KEY_RIGHT) else 0.0) - (1.0 if _key(KEY_LEFT) else 0.0)
    var z2: float = (1.0 if _key(KEY_DOWN) else 0.0) - (1.0 if _key(KEY_UP) else 0.0)
    if InputMap.has_action("move_left") and InputMap.has_action("move_right"):
        var ia: float = Input.get_axis("move_left", "move_right")
        if absf(ia) > 0.1 and absf(a1) < 0.1:
            a1 = signf(ia)
    if InputMap.has_action("move_forward") and InputMap.has_action("move_back"):
        var iz: float = Input.get_axis("move_forward", "move_back")
        if absf(iz) > 0.1 and absf(z1) < 0.1:
            z1 = signf(iz)
    if _key_edge(KEY_SPACE):
        jump_edge[0] = true
    if InputMap.has_action("jump") and Input.is_action_just_pressed("jump"):
        jump_edge[0] = true
    if _key_edge(KEY_ENTER) or _key_edge(KEY_KP_ENTER):
        jump_edge[1] = true
        _p2_seen()
    if _key_edge(KEY_H):
        ai_on = not ai_on
        if not ai_on:
            p2_human = true
        _popup("AI PARTNER ON" if ai_on else "AI PARTNER OFF", Vector3(leaders[1].x, 3.0, leaders[1].z), "#ffffff", 0.9)
    if _key_edge(KEY_R):
        _restart_all()
    if absf(a2) > 0.1 or absf(z2) > 0.1:
        _p2_seen()
    var pads: Array = Input.get_connected_joypads()
    for pidx in range(mini(2, pads.size())):
        var did: int = int(pads[pidx])
        var ax: float = Input.get_joy_axis(did, JOY_AXIS_LEFT_X)
        var az: float = Input.get_joy_axis(did, JOY_AXIS_LEFT_Y)
        var jb: bool = Input.is_joy_button_pressed(did, JOY_BUTTON_A)
        if pidx == 0:
            if absf(ax) > 0.3:
                a1 = signf(ax)
            if absf(az) > 0.3:
                z1 = signf(az)
        else:
            if absf(ax) > 0.3:
                a2 = signf(ax)
            if absf(az) > 0.3:
                z2 = signf(az)
            if jb or absf(ax) > 0.3 or absf(az) > 0.3:
                _p2_seen()
        if jb and not bool(pad_prev[pidx]):
            jump_edge[pidx] = true
        pad_prev[pidx] = jb
    res[0] = Vector2(a1, z1)
    res[1] = Vector2(a2, z2)
    return res

# ---------------- AI partner ----------------
func _ai_input(me: Leader, other: Leader) -> Dictionary:
    var out: Dictionary = {"ax": 0.0, "az": 0.0, "jump": false}
    out["ax"] = clampf((other.x - me.x) * 0.9, -1.0, 1.0)
    var tz: float = 1.0 if me.i == 1 else -1.0
    var best: float = 99.0
    for s in sleepers:
        var dx: float = s.x - me.x
        if dx > -0.5 and dx < 11.0 and dx < best and absf(s.z - me.z) <= absf(s.z - other.z) + 0.01:
            best = dx
            tz = s.z
    var dz: float = tz - me.z
    out["az"] = 0.0 if absf(dz) < 0.15 else clampf(dz * 2.5, -1.0, 1.0)
    if not me.ground or me.stun > 0.0 or phase != "march":
        return out
    for h in hurdles:
        if h.broken:
            continue
        var d: float = h.x - me.x
        if d > 0.0 and d < speed_base * 0.3 and (h.hw >= 99.0 or absf(me.z - h.z) < h.hw + 0.6):
            out["jump"] = true
            return out
    for g in gates:
        if int(g.res[me.i]) == -1 and absf(me.x - g.x) <= gate_zone - 0.2:
            var thr: float = 0.012 + _hash01(float(g.idx * 3 + stage_idx)) * 0.075
            if _nearest_beat_dist() <= thr:
                out["jump"] = true
                return out
    if other.last_jump > game_time - 0.16 and other.last_jump > me.last_jump + 0.3:
        for h2 in hurdles:
            if not h2.broken and h2.x - me.x > -0.3 and h2.x - me.x < 4.5:
                out["jump"] = true
                return out
    return out

# ---------------- simulation ----------------
func _physics_process(delta: float) -> void:
    if leaders.size() < 2:
        return
    var dt: float = minf(delta, 1.0 / 20.0)
    var inputs: Array = _poll_input()
    _sim(dt, inputs)
    _visuals(dt)
    _update_hud()

func _sim(dt: float, inputs: Array) -> void:
    game_time += dt
    song_t += dt
    phase_t += dt
    var bp: float = _beat_pos()
    var bi: int = int(floorf(bp))
    if bi != last_beat:
        last_beat = bi
        beat_pulse = 1.0
        if phase == "countin" and bi < 0:
            _popup(str(-bi), Vector3((leaders[0].x + leaders[1].x) / 2.0 + 1.0, 3.2, 0.0), "#ffffff", 1.6)
        if bi >= 0 and bi % 4 == 0 and phase == "march" and line.size() > 0:
            score += line.size() * 8
    beat_pulse = maxf(0.0, beat_pulse - dt * 4.0)
    if phase == "countin" and bp >= 0.0:
        phase = "march"
        phase_t = 0.0
        _popup("MARCH!", Vector3(4.0, 3.2, 0.0), "#ffe14d", 1.8)
        _sfx("coin")

    var moving: bool = phase == "march"
    var clear_march: bool = phase == "clear" or phase == "won"
    for k in range(2):
        var p: Leader = leaders[k]
        var iv: Vector2 = inputs[k]
        var ax: float = iv.x
        var az: float = iv.y
        var jump: bool = bool(jump_edge[k])
        jump_edge[k] = false
        if k == 1 and ai_on:
            var ai: Dictionary = _ai_input(p, leaders[0])
            ax = float(ai["ax"])
            az = float(ai["az"])
            jump = bool(ai["jump"])
        p.ax = ax
        p.az = az
        if jump and p.ground and p.stun <= 0.0 and phase != "fail":
            _do_jump(p)
            _judge_gate(p)
        var vx: float = 0.0
        if moving:
            var f: float = (1.0 + speed_input * ax) * (0.35 if p.stun > 0.0 else 1.0)
            vx = speed_base * f
        elif clear_march and p.x < finish_x + 7.2 + (0.8 if k == 1 else -0.8):
            vx = speed_base * 0.7
        var nz: float = clampf(p.z + az * 4.2 * dt, -lane_half, lane_half)
        var vz: float = (nz - p.z) / dt
        p.body.velocity.x = vx
        p.body.velocity.z = vz
        p.body.velocity.y -= gravity * dt
        p.body.move_and_slide()
        p.x = p.body.position.x
        p.y = maxf(0.0, p.body.position.y)
        p.z = p.body.position.z
        p.ground = p.body.is_on_floor() or p.y <= 0.001
        if p.ground and p.body.velocity.y < 0.0:
            if p.was_air and p.body.velocity.y < -2.0:
                p.actor.sy = 0.72
                p.actor.sx = 1.25
                _burst(Vector3(p.x, 0.1, p.z), 8, 2.5, Color.WHITE, 1.0)
                _sfx("stomp")
            p.body.velocity.y = 0.0
        p.was_air = not p.ground
        if p.stun > 0.0:
            p.stun -= dt
        if p.inv > 0.0:
            p.inv -= dt
    if moving:
        if leaders[0].x - leaders[1].x > leash:
            leaders[0].body.position.x = leaders[1].x + leash
            leaders[0].x = leaders[0].body.position.x
        if leaders[1].x - leaders[0].x > leash:
            leaders[1].body.position.x = leaders[0].x + leash
            leaders[1].x = leaders[1].body.position.x
    if phase == "march" or phase == "clear" or phase == "won":
        _trail_push()

    if phase == "march":
        _update_gates()
        _update_hurdles(dt)
        _update_coins()
        _update_recruit()
        if morale <= 0.0:
            _fail_stage()
        elif minf(leaders[0].x, leaders[1].x) >= finish_x:
            _stage_clear()
    elif phase == "clear":
        _update_hurdles(dt)
        if phase_t > 3.6:
            if stage_idx + 1 < stages.size():
                _stage_start(stage_idx + 1, false)
    elif phase == "fail":
        if phase_t > 2.6:
            _stage_start(stage_idx, true)
    if phase == "won" or phase == "clear":
        if int(floorf(phase_t * 6.0)) != int(floorf((phase_t - dt) * 6.0)) and phase_t < 6.0:
            _confetti(Vector3(finish_x + 0.5, 3.5 + randf(), (randf() - 0.5) * 6.0), 5, 1.0)
            if phase == "won":
                for c in cannon_nodes:
                    _confetti(Vector3(c.position.x, 2.2, c.position.z), 4, 2.0)
        if phase == "won" and phase_t < 14.0 and int(floorf(phase_t * 3.0)) != int(floorf((phase_t - dt) * 3.0)):
            _confetti(Vector3(finish_x + 8.0, 5.0, (randf() - 0.5) * 8.0), 6, 0.0)

func _stage_clear() -> void:
    var last: bool = stage_idx == stages.size() - 1
    phase = "won" if last else "clear"
    phase_t = 0.0
    var bonus: int = 500 + line.size() * 100 + int(round(morale)) * 5
    score += bonus
    _popup("PARADE COMPLETE!" if last else "STAGE CLEAR!", Vector3(finish_x - 3.0, 3.6, 0.0), "#ffe14d", 1.8)
    _popup("+%d" % bonus, Vector3(finish_x - 3.0, 2.4, 0.0), "#ffffff", 1.2)
    _confetti(Vector3(finish_x, 3.0, 0.0), 70, 2.0)
    _sfx("victory")
    if not last:
        _chime("clear")
    for a in line:
        a.wave_t = 2.5
    for p in leaders:
        _play(p.actor, "wave", 0.2)
    if last:
        won = true
        _bark("guide_party_win")
    else:
        _bark("guide_celebrate")

func _fail_stage() -> void:
    phase = "fail"
    phase_t = 0.0
    fails += 1
    _set_combo(0)
    _popup("THE BAND LOST THE GROOVE!", Vector3((leaders[0].x + leaders[1].x) / 2.0, 3.2, 0.0), "#ff5d73", 1.4)
    _sfx("bump")
    _shake(0.5)
    _drop_tail(line.size())

func _restart_all() -> void:
    score = 0
    fails = 0
    won = false
    recruited = 0
    perfects = 0
    sync_hops = 0
    gates_hit = 0
    coins_got = 0
    best_combo = 0
    while line.size() > 0:
        _release(line.pop_back())
    for a in scatter:
        _release(a)
    scatter.clear()
    snap_kinds = []
    snap_score = 0
    _stage_start(0, false)
    _mark_visuals_grounding(self)

# ---------------- visuals ----------------
func _set_actor_scale(a: Actor, sx: float, sy: float) -> void:
    a.sq.scale = Vector3(maxf(sx, 0.02), maxf(sy, 0.02), maxf(sx, 0.02))

func _anim_speed(a: Actor) -> void:
    if a.ap != null:
        a.ap.speed_scale = float(stages[stage_idx].get("bpm", 100.0)) / 100.0

func _visuals(dt: float) -> void:
    var bp: float = _beat_pos()
    var frac: float = bp - floorf(bp)
    var hop_base: float = absf(sin(PI * bp))
    for k in range(2):
        var p: Leader = leaders[k]
        var a: Actor = p.actor
        a.sx = _damp(a.sx, 1.0, 14.0, dt)
        a.sy = _damp(a.sy, 1.0, 14.0, dt)
        var bob: float = hop_base * 0.1 if p.ground else 0.0
        a.root.position = Vector3(p.x, p.y + bob, p.z)
        var tf: float = PI / 2.0
        if phase == "won" or (phase == "clear" and p.x >= finish_x + 6.5):
            tf = 0.0
        a.face += angle_difference(a.face, tf) * minf(1.0, 10.0 * dt)
        a.root.rotation.y = a.face
        var squash: float = 1.0 - 0.1 * (1.0 - hop_base) * (1.0 if p.ground else 0.0)
        _set_actor_scale(a, a.sx * (1.0 + (1.0 - squash) * 0.5), a.sy * squash)
        a.root.visible = not (p.inv > 0.0 and int(floorf(game_time * 14.0)) % 2 == 0)
        var want: String = "walk"
        if not p.ground:
            want = "jump"
        elif phase == "countin" or phase == "fail":
            want = "idle"
        elif phase == "clear" or phase == "won":
            want = "wave" if p.x >= finish_x + 6.5 else "walk"
        _play(a, want, 0.12)
        _anim_speed(a)
        var near: bool = false
        for g in gates:
            if not g.done and int(g.res[k]) == -1 and absf(p.x - g.x) <= gate_zone:
                near = true
        p.ring_t.position = Vector3(p.x, 0.04, p.z)
        p.ring_a.position = Vector3(p.x, 0.045, p.z)
        var ts: float = 1.0 + (beat_pulse * 0.15 if near else 0.0)
        p.ring_t.scale = Vector3(ts, 0.05, ts)
        var sc: float = 1.0 + 1.6 * (1.0 - frac)
        p.ring_a.scale = Vector3(sc, 0.05, sc)
        var rm: StandardMaterial3D = p.ring_t.material_override as StandardMaterial3D
        rm.albedo_color.a = 0.95 if near else 0.35
        var am: StandardMaterial3D = p.ring_a.material_override as StandardMaterial3D
        am.albedo_color.a = (0.95 if near else 0.3) * (0.25 + 0.75 * frac)

    var cx: float = (leaders[0].x + leaders[1].x) / 2.0
    var wave_w: float = TAU / (beat_len * wiggle_beats)
    var ripple: float = song_t - ripple_t0
    for k in range(line.size()):
        var a2: Actor = line[k]
        var slot: Vector2 = _trail_at(float(k + 1) * slot_gap + 0.9)
        var ramp: float = minf(1.0, float(k + 1) / 3.0)
        var tz: float = slot.y + wiggle_amp * ramp * sin(song_t * wave_w - float(k) * 0.85)
        a2.join_t += dt
        var kf: float = 5.0 if a2.join_t < 0.7 else 14.0
        a2.px = a2.x
        a2.pz = a2.z
        a2.x = _damp(a2.x, slot.x, kf, dt)
        a2.z = _damp(a2.z, tz, kf, dt)
        var vx: float = (a2.x - a2.px) / maxf(dt, 0.0001)
        var vz: float = (a2.z - a2.pz) / maxf(dt, 0.0001)
        if absf(vx) + absf(vz) > 0.3:
            a2.face += angle_difference(a2.face, atan2(vx + 2.0, vz * 1.2)) * minf(1.0, 9.0 * dt)
        var hb: float = absf(sin(PI * (bp + float(k) * 0.07)))
        var y: float = hb * hop_height * (2.2 if a2.wave_t > 0.0 else 1.0)
        var tk: float = ripple - float(k) * 0.055
        if tk > 0.0 and tk < 0.55:
            y += 1.3 * sin(PI * tk / 0.55)
        for h in hurdles:
            if h.broken:
                continue
            var dx: float = absf(a2.x - h.x)
            if dx < 1.2 and (h.hw >= 99.0 or absf(a2.z - h.z) < h.hw + 0.6):
                y = maxf(y, (h.h + 0.45) * (1.0 - (dx / 1.2) * (dx / 1.2)))
        a2.y = y
        a2.root.position = Vector3(a2.x, a2.y, a2.z)
        a2.root.rotation = Vector3(0.0, a2.face, 0.12 * sin(song_t * wave_w - float(k) * 0.85))
        a2.sx = _damp(a2.sx, 1.0, 12.0, dt)
        a2.sy = _damp(a2.sy, 1.0, 12.0, dt)
        var sq: float = 1.0 - 0.12 * (1.0 - hb)
        _set_actor_scale(a2, a2.sx * (1.0 + (1.0 - sq) * 0.5), a2.sy * sq)
        if a2.wave_t > 0.0:
            a2.wave_t -= dt
            _play(a2, "wave", 0.1)
        else:
            _play(a2, "walk" if (phase == "march" or phase == "clear") else "idle", 0.15)
        _anim_speed(a2)
    var i: int = scatter.size() - 1
    while i >= 0:
        var sa: Actor = scatter[i]
        sa.life -= dt
        sa.vy -= 20.0 * dt
        sa.x += sa.vx * dt
        sa.z += sa.vz * dt
        sa.y = maxf(0.0, sa.y + sa.vy * dt)
        if sa.y <= 0.0 and sa.vy < 0.0:
            sa.vy = 5.0 if sa.state == "fan" else 2.5
        sa.root.position = Vector3(sa.x, sa.y, sa.z)
        sa.root.rotation.y += 9.0 * dt
        var s2: float = clampf(sa.life * 1.5, 0.02, 1.0)
        _set_actor_scale(sa, s2, s2)
        if sa.life <= 0.0:
            _release(sa)
            scatter.remove_at(i)
        i -= 1
    for s in sleepers:
        var sl: Actor = s.actor
        var br: float = 1.0 + 0.05 * sin(game_time * 2.0 + s.ph)
        sl.root.position = Vector3(sl.x, 0.0, sl.z)
        sl.root.rotation = Vector3(0.0, sl.face, 0.35)
        _set_actor_scale(sl, 1.0, br)
        if sl.zzz != null:
            sl.zzz.position = Vector3(sl.x + 0.3, 1.5 + 0.2 * sin(game_time * 1.5 + s.ph), sl.z)
    for c in coins:
        if not c.got:
            c.node.position = Vector3(c.x, c.y + 0.1 * sin(game_time * 3.0 + c.ph), c.z)
            c.node.rotation.y = game_time * 3.0 + c.ph
    for g in gates:
        var gn: bool = absf(cx - g.x) < 14.0
        var gs: float = 1.0 + (0.02 if g.done else beat_pulse * (0.07 if gn else 0.03))
        g.board.scale = Vector3(gs, gs, 1.0)
        var za: float = 0.12 if g.done else 0.18 + beat_pulse * 0.22
        g.zone_mat.albedo_color.a = za
    if trophy_node != null:
        trophy_node.rotation.y += dt * 1.5
    road_mat.emission_energy_multiplier = beat_pulse * 0.25
    ground_mi.position.x = floorf(cam_x / 6.0) * 6.0
    road_mi.position.x = ground_mi.position.x
    curb_mi.position.x = ground_mi.position.x
    _update_decor(game_time, bp)
    # camera
    var line_n: int = mini(line.size(), max_line)
    var tgt_x: float = cx - 0.5 - float(line_n) * 0.28
    if cam_snap:
        cam_x = tgt_x
        cam_snap = false
    else:
        cam_x = _damp(cam_x, tgt_x, 4.0, dt)
    var dist: float = 12.2 + float(line_n) * 0.3
    shake_amt = maxf(0.0, shake_amt - dt * 2.2)
    cam_t += dt
    var sh: float = shake_amt * shake_amt
    var cpos := Vector3(cam_x + 2.2 + sin(cam_t * 53.0) * sh * 0.5, 8.6 + sin(cam_t * 61.0) * sh * 0.4 + beat_pulse * 0.05, dist)
    cam.look_at_from_position(cpos, Vector3(cam_x + 3.2, 0.5, 0.0), Vector3.UP)
    cam.fov = 44.0 + beat_pulse * 0.5 + (2.0 if phase == "won" else 0.0)
    sun.position = Vector3(cam_x + 10.0, 18.0, 12.0)
    _update_particles(dt)
    _update_popups(dt)

func _process(_delta: float) -> void:
    _fill_music()

# ---------------- HUD ----------------
func _set_text(l: Label, t: String) -> void:
    if l.text != t:
        l.text = t

func _update_hud() -> void:
    var cfg: Dictionary = stages[stage_idx]
    _set_text(hud_title, TITLE_TEXT)
    _set_text(hud_stage, "Stage %d/%d - %s" % [stage_idx + 1, stages.size(), String(cfg.get("name", ""))])
    _set_text(hud_score, "Score %d" % score)
    var bonus_txt: String = ""
    if _mult() > 1:
        bonus_txt = "  (bonus x%d)" % _mult()
    _set_text(hud_score2, "Combo x%d%s" % [combo, bonus_txt])
    var bp: float = _beat_pos()
    var bi: int = posmod(int(floorf(bp)), 4)
    var dots: String = ""
    for i in range(4):
        if i == bi:
            dots += "[%d] " % (i + 1)
        else:
            dots += "%d " % (i + 1)
    var status: String = "Jump on the beat!"
    if phase == "countin":
        status = "Get ready..."
    elif phase == "clear":
        status = "Stage clear!"
    elif phase == "won":
        status = "You win! Press R to march again"
    elif phase == "fail":
        status = "Regrouping..."
    _set_text(hud_sub, "Band %d/%d  Groove %d%%" % [line.size(), max_line, int(round(morale))])
    _set_text(hud_sub2, "%s   Beat %s" % [status, dots])
    _set_text(hud_hint, "P1: A/D W/S + Space   P2: Arrows + Enter   Jump together over hurdles, on the beat at gates   H: AI partner %s   R: restart" % ("ON" if ai_on else "OFF"))
`;

function buildHtml(core) {
  const title = String(core.title).replace(/[<>&"]/g, '');
  const idJson = safeJson({ id: core.id, genre: core.genre });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="wishsmith-kid-safe" content="true" />
<link rel="icon" href="data:," />
<title>${title}</title>
<style>
html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#0b0820; font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif; color:#ffffff; }
#stage { position:absolute; left:50%; top:50%; width:1280px; height:720px; margin:-360px 0 0 -640px; transform-origin:center center; overflow:hidden; background:#0b0820; }
#game-canvas { display:block; width:1280px; height:720px; }
[data-hud] { position:absolute; box-sizing:border-box; background:rgba(22,14,58,0.82); border:2px solid rgba(255,210,63,0.85); border-radius:12px; padding:6px 14px; overflow:hidden; white-space:nowrap; pointer-events:none; text-shadow:0 1px 2px rgba(0,0,0,0.6); }
#hud-tl { left:16px; top:14px; width:380px; height:62px; }
#score-box { right:16px; top:14px; width:300px; height:62px; text-align:right; border-color:rgba(255,95,168,0.9); }
#sub-box { left:410px; top:14px; width:540px; height:62px; text-align:center; border-color:rgba(77,208,225,0.9); }
#hint-box { left:180px; bottom:14px; width:900px; height:36px; padding:7px 14px; font-size:13px; line-height:18px; text-align:center; border-color:rgba(255,255,255,0.35); }
.big { display:block; font-size:20px; font-weight:800; line-height:24px; color:#fff3b0; }
.sm { display:block; font-size:13px; line-height:18px; color:#d7e8ff; }
</style>
<script>
(function () {
  var w = window;
  var meta = ${idJson};
  w.__WISHSMITH_PASSPORT__ = {
    schema: 'wishsmith.passport_runtime/1',
    game_id: meta.id,
    genre: meta.genre,
    getState: function () { return { score: 0, loading: true }; },
    sendKey: function (code, holdMs) {
      var ms = (typeof holdMs === 'number' && holdMs >= 0) ? holdMs : 120;
      try {
        w.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
        setTimeout(function () { w.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, ms);
      } catch (e) {}
    }
  };
  function fit() {
    var s = Math.min(w.innerWidth / 1280, w.innerHeight / 720, 1);
    var st = document.getElementById('stage');
    if (st) st.style.transform = 'scale(' + s + ')';
  }
  w.addEventListener('resize', fit);
  w.addEventListener('DOMContentLoaded', fit);
})();
</script>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="hud-tl" data-hud="true"><span class="big">${title}</span><span class="sm" id="hud-stage">Stage 1/5</span></div>
<div id="sub-box" data-hud="true"><span class="big">Band 0/12</span><span class="sm">Get ready...</span></div>
<div id="score-box" data-hud="true"><span class="big">Score 0</span><span class="sm">Combo x0</span></div>
<div id="hint-box" data-hud="true">P1: A/D W/S + Space &nbsp; P2: Arrows + Enter &nbsp; H: AI partner ON &nbsp; R: restart</div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
}

export function buildWeb(recipe) {
  const core = recipeCore(recipe);
  const js = WEB_JS.replace('__RECIPE_JSON__', () => safeJson(core));
  return { html: buildHtml(core), js: js };
}

export function buildGodot(recipe) {
  const core = recipeCore(recipe);
  const params = JSON.stringify(core.params).replace(/\\/g, '\\\\');
  const theme = JSON.stringify(core.theme).replace(/\\/g, '\\\\');
  const title = String(core.title).replace(/["\\]/g, '');
  let gd = GODOT_GD.replace('__PARAMS_JSON__', () => params).replace('__THEME_JSON__', () => theme).replace('__TITLE__', () => title);
  gd = tabify(gd);
  return { mainGd: gd };
}
