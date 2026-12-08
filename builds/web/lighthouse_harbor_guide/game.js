// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Storm Harbor Pilots: asymmetric 2P harbor rescue (P1 sails the boat, P2 steers the lighthouse beam).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';
const RECIPE = {"id":"lighthouse_harbor_guide","title":"Storm Harbor Pilots","genre":"lighthouse_harbor_guide","theme":{"sky":"#5d6f86","ground":"#1f8a8f","accent":"#f6c453"},"params":{"world_x":30,"world_z":17,"boat_radius":1,"boat_speed":6.4,"boat_accel":3.6,"boost_mult":1.55,"boost_max":100,"boost_drain":38,"boost_regen":20,"fog_slow":0.62,"pick_radius":1.7,"hull_max":5,"bump_cooldown":1.4,"bump_bounce":4.5,"headland_radius":3.2,"aim_start_deg":35,"aim_turn_rate":1.35,"focus_rate":0.9,"focus_start":0.45,"beam_wide_deg":36,"beam_narrow_deg":9,"beam_range_wide":27,"beam_range_narrow":52,"beam_rays":28,"pulse_mult":2.6,"pulse_seconds":1,"pulse_cooldown":3.5,"pulse_range_bonus":1.18,"fog_burn_rate":0.28,"beacon_rate":0.3,"beacon_decay":0.25,"calm_rate":0.22,"dock_radius":3.4,"combo_window":6,"combo_max":5,"crate_points":100,"pengu_points":250,"coin_points":50,"beacon_points":150,"fog_points":120,"wave_points":80,"clear_points":500,"time_bonus_per_sec":5,"hull_bonus":100,"level_clear_pause":2.6,"ai_human_grace":4,"ai_think":0.35,"rain_drops":700,"lighthouse":[-23,-11.5],"wave_push":[3.4,4.3,5.2],"dock":[25,11.5],"start":[-21,10],"level_names":["Misty Cove","Rocky Shoals","Thunder Channel"],"level_time":[130,125,120],"storm_dark":[0,0.35,0.7],"crate_quota":[7,9,10],"levels":[{"rocks":[[-10,-3,2],[4,5,2.2],[14,-7,2],[-16,4,1.6]],"ships":[],"fogs":[[2,-10,5.5],[16,5,5]],"waves":[[-3,12,5,1,-0.4]],"beacons":[[-8,-12],[21,-2]],"crates":[[-14,-7],[-1,1],[9,-1],[10,12],[-6,13],[1,-11],[17,6]],"pengus":[[20,-13]],"coins":[[-12,12],[-5,6],[6,12],[18,1],[23,6],[-2,-5]]},{"rocks":[[-5.5,-1,2],[-7,9,2],[9,8.5,2.2],[18.5,-5,2],[24,3.5,1.8],[-24,-3,1.6]],"ships":[[2.5,4,2.4]],"fogs":[[-5,-9,5],[12,0,5.2],[20,8,4.6]],"waves":[[-4,7,5,1,0.3],[16,-6,5.2,-1,0.6]],"beacons":[[-14,-2],[8,13],[23,-9]],"crates":[[-16,-4],[-2,4],[6,-1],[-10,12],[12,14],[-5,-10],[11,0],[21,8]],"pengus":[[27,-3],[-18,13]],"coins":[[-9,5],[1,13],[7,3],[16,12],[25,-8],[-8,-6]]},{"rocks":[[-15,14,2],[-23,2.5,1.9],[5,13,2.2],[15.5,10,2],[22,-10.5,2.2],[13,-2.5,2],[-14,-14,1.8]],"ships":[[-5.5,8.5,2.5]],"fogs":[[-14,9,4.8],[8,0,5.4],[20,9,4.8]],"waves":[[-6,3,5,1,0.5],[10,13,5,-1,-0.5],[17,-10,5.4,-1,0.7]],"beacons":[[-18,-4],[12,4],[24,-4]],"crates":[[-18,2],[-8,4],[6,-6],[-1,8],[14,14],[-14,10],[8,-1],[20,9],[24,7]],"pengus":[[27,-14],[0,14.5]],"coins":[[-10,-4],[-1,5],[7,6],[17,4],[25,0],[4,-12]]}]}};
const P = RECIPE.params;
const TH = RECIPE.theme;
let QUIET = false;
const keys = {};
const seen = { p1: false, p2: false };
const lastHuman = { p1: -99, p2: -99 };
const LX = P.lighthouse[0], LZ = P.lighthouse[1];
const WX = P.world_x, WZ = P.world_z, BR = P.boat_radius;
const S = {
  phase: 'play', clock: 0, t: 0, tleft: 100, level: 0, score: 0, combo: 0, comboT: 0, hull: 5, boost: 100, bumpCd: 0,
  boat: { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, boosting: false, inFog: false, inWave: false },
  aim: 0, focus: 0.5, pulseT: 0, pulseCd: 0, pulseLatch: false, gateOpen: false, ai: true, aiRole: 'BOTH', aiManual: false,
  hint: '', hintT: 0, shake: 0, endT: 0, flash: 0, got: 0, lit: 0, fogsCleared: 0, wavesCalmed: 0, coinsGot: 0, pengus: 0,
  fogs: [], waves: [], beacons: [], crates: [], coins: [], blk: [], best: 0, aiThink: 0, aiBeamT: null, aiStuck: 0, aiLast: [0, 0], aiWander: null, aiBeam: { turn: 0, foc: 0, pulse: false }, aiPilot: { mx: 0, mz: 0, boost: false }
};
function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down;
  const who = PK(code);
  if (down && who) { seen[who] = true; lastHuman[who] = S.clock; if (human !== false) audio(); }
  if (down && code === 'Enter') S.pulseLatch = true;
}
function beamNow() {
  const f = S.focus, pb = S.pulseT > 0 ? P.pulse_range_bonus : 1;
  return { half: (P.beam_wide_deg + (P.beam_narrow_deg - P.beam_wide_deg) * f) * Math.PI / 180, range: (P.beam_range_wide + (P.beam_range_narrow - P.beam_range_wide) * f) * pb };
}
function snapshot() {
  try {
    const bm = beamNow();
    return {
      phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, level: S.level + 1, stage: S.level + 1, combo: S.combo, hull: S.hull,
      crates: S.got, crate_quota: P.crate_quota[S.level], beacons_lit: S.lit, beacons_total: S.beacons.length, gate_open: S.gateOpen,
      fogs_cleared: S.fogsCleared, waves_calmed: S.wavesCalmed, time_left: Math.round(S.tleft * 10) / 10,
      p1: { x: S.boat.x, z: S.boat.z, boost: S.boost }, p2: { aim_deg: Math.round(S.aim * 57.2958), focus: S.focus, range: bm.range, pulse_ready: S.pulseCd <= 0 },
      p1_pos: [S.boat.x, S.boat.z], p2_aim: S.aim, ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2]
    };
  } catch (e) { return { phase: 'boot' }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre,
  getState: () => snapshot(),
  sendKey: (code, holdMs) => { const h = Number(holdMs); setKey(code, true, true); setTimeout(() => setKey(code, false), (isFinite(h) && h >= 0) ? h : 120); },
  tick: (n, dt) => { const c = Math.max(1, Math.min(20000, Number(n) || 1)), d = Math.max(0.001, Math.min(0.05, Number(dt) || 0.033)); QUIET = true; for (let i = 0; i < c; i++) update(d); QUIET = false; return snapshot(); }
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
  if (k === 'crate') { tone(660, 0.1, 'triangle', 0.12); tone(990, 0.16, 'triangle', 0.1, null, 0.07); }
  else if (k === 'coin') { tone(1320, 0.08, 'square', 0.05); tone(1760, 0.12, 'square', 0.05, null, 0.05); }
  else if (k === 'beacon') { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.1, null, i * 0.07)); }
  else if (k === 'fog') { tone(500, 0.35, 'sine', 0.08, 1100); }
  else if (k === 'calm') { tone(300, 0.5, 'sine', 0.09, 600); tone(450, 0.5, 'sine', 0.06, 800, 0.1); }
  else if (k === 'pulse') { tone(1500, 0.3, 'sawtooth', 0.05, 400); }
  else if (k === 'bump') { tone(120, 0.2, 'square', 0.14, 55); }
  else if (k === 'gate') { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.25, 'square', 0.07, null, i * 0.1)); }
  else if (k === 'clear' || k === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.1)); }
  else if (k === 'lose') { tone(300, 0.8, 'sawtooth', 0.1, 70); }
  else if (k === 'thunder') { tone(70, 0.9, 'sawtooth', 0.07, 35); }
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
const SKY = [new THREE.Color(TH.sky), new THREE.Color('#3f4d63'), new THREE.Color('#262f40')];
scene.background = SKY[0].clone();
scene.fog = new THREE.Fog(SKY[0].clone(), 70, 140);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.5, 220);
camera.position.set(0, 36, 27);
camera.lookAt(0, 0, 1.5);
const hemi = new THREE.HemisphereLight(0xa9bdd6, 0x1c4a52, 1.0);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6bf, 1.5);
key.position.set(-14, 32, 16); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -38, right: 38, top: 26, bottom: -26, near: 1, far: 90 });
scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffb85c, 0.9);
rim.position.set(18, 10, -22); scene.add(rim);
const LAMP_Y = 8.4;
const lampLight = new THREE.PointLight(0xffd27a, 70, 38, 2);
lampLight.position.set(LX, LAMP_Y, LZ); scene.add(lampLight);
const rngState = { s: 7654321 };
function rnd() { rngState.s = (rngState.s * 48271) % 2147483647; return rngState.s / 2147483647; }
function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
const disposables = [];
function track(o) { disposables.push(o); return o; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 38 : 60, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.restore(); } }
  return track(new THREE.CanvasTexture(c));
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);
// sea: a displaced plane
const SEA_W = 76, SEA_D = 46, SEG_X = 56, SEG_Z = 34;
const seaGeo = track(new THREE.PlaneGeometry(SEA_W, SEA_D, SEG_X, SEG_Z));
seaGeo.rotateX(-Math.PI / 2);
const seaMat = track(mat(TH.ground, { roughness: 0.38, metalness: 0.1 }));
const sea = mesh(seaGeo, seaMat, 0, 0, 0); sea.receiveShadow = true; scene.add(sea);
const seaBase = new Float32Array(seaGeo.attributes.position.array);
const deep = mesh(new THREE.PlaneGeometry(260, 160), track(new THREE.MeshBasicMaterial({ color: 0x12525a })), 0, -0.6, 0);
deep.rotation.x = -Math.PI / 2; scene.add(deep);
function updSea(t) {
  const pa = seaGeo.attributes.position, amp = 0.12 + 0.2 * Math.min(1, S.level / 2 + 0.2);
  for (let i = 0; i < pa.count; i++) {
    const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
    pa.array[i * 3 + 1] = Math.sin(x * 0.35 + t * 1.6) * amp + Math.sin(z * 0.5 - t * 1.3 + x * 0.1) * amp * 0.7;
  }
  pa.needsUpdate = true;
  if ((Math.floor(t * 30) & 1) === 0) seaGeo.computeVertexNormals();
}
// ---------- models ----------
const ASSETS = {
  light: { id: 'prop_lighthouse_coastal', size: 10, rz: Math.PI / 2 },
  boat: { id: 'vehicle_sailboat_island', size: 4.2, rz: Math.PI / 2, ry: 0.653, loop: ['sail', 'idle'] },
  ship: { id: 'prop_pirate_ship', size: 5.6, rz: Math.PI / 2, ry: 0.53 },
  fisher: { id: 'human_fisherman_harbor', size: 2.4, rz: Math.PI / 2, ry: 1.2, loop: ['idle'] },
  pengu: { id: 'anim_penguin_waddle', size: 1.7, loop: ['walk', 'idle'] },
  lantern: { id: 'anim_cozy_lantern_sway', size: 2.8, loop: ['idle'] },
  flag: { id: 'plat_goal_flagpole', size: 5.2, rz: Math.PI / 2 },
  coin: { id: 'plat_star_coin', size: 1.3 }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function sph(r, c, sx, sy, sz, x, y, z) { const m = mesh(new THREE.SphereGeometry(r, 12, 8), mat(c), x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function fallback(kind) {
  const g = new THREE.Group(), add = (m) => { g.add(m); return m; };
  if (kind === 'light') {
    add(mesh(new THREE.CylinderGeometry(1.0, 1.6, 6, 12), mat(0xf4f1ea), 0, 3, 0));
    add(mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.8, 12), mat(0xd9534f), 0, 3.0, 0));
    add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 10), mat(0xffd27a, { emissive: new THREE.Color(0xffb347), emissiveIntensity: 0.9 }), 0, 6.8, 0));
    add(mesh(new THREE.ConeGeometry(1.1, 0.9, 12), mat(0xd9534f), 0, 7.8, 0));
  } else if (kind === 'boat') {
    add(mesh(new THREE.BoxGeometry(2.6, 0.5, 1.1), mat(0xfff3d6), 0, 0.3, 0));
    add(mesh(new THREE.ConeGeometry(0.62, 1.0, 4), mat(0xfff3d6), 1.7, 0.3, 0)).rotation.z = -Math.PI / 2;
    add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), mat(0x8a5a2b), 0.1, 1.7, 0));
    add(mesh(new THREE.BoxGeometry(1.4, 1.9, 0.05), mat(0xffffff), -0.3, 1.8, 0));
  } else if (kind === 'ship') {
    add(mesh(new THREE.BoxGeometry(4.4, 0.9, 1.7), mat(0x6b4426), 0, 0.5, 0));
    add(mesh(new THREE.BoxGeometry(1.6, 1.8, 0.06), mat(0x2b2b33), 0.3, 2.6, 0));
  } else if (kind === 'fisher') {
    add(mesh(new THREE.CapsuleGeometry(0.34, 0.8, 4, 8), mat(0xf6c453), 0, 0.9, 0));
    add(sph(0.3, 0xf2c6a0, 1, 1, 1, 0, 1.75, 0));
  } else if (kind === 'pengu') {
    add(sph(0.5, 0x1f2937, 1, 1.3, 0.9, 0, 0.7, 0)); add(sph(0.36, 0xffffff, 0.9, 1.1, 0.5, 0, 0.62, 0.3));
  } else if (kind === 'lantern') {
    add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 8), mat(0x374151), 0, 0.15, 0));
    add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 8), mat(0xffe3a3, { emissive: new THREE.Color(0xffb347), emissiveIntensity: 0.15 }), 0, 0.9, 0));
    add(mesh(new THREE.ConeGeometry(0.6, 0.45, 8), mat(0x374151), 0, 1.7, 0));
  } else if (kind === 'flag') {
    add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 5, 8), mat(0xe5e7eb), 0, 2.5, 0));
    add(mesh(new THREE.BoxGeometry(1.8, 1.0, 0.05), mat(0xf6c453), 0.95, 4.4, 0));
  } else if (kind === 'coin') {
    add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 5), mat(0xffd34d, { emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.6 }), 0, 0.6, 0)).rotation.x = Math.PI / 2;
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
function collectMats(o) { const out = []; o.traverse((m) => { if (m.isMesh) { (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => { if (out.indexOf(q) < 0) out.push(q); }); } }); return out; }
function newEnt(kind, parent, size) {
  const holder = new THREE.Group(), fb = fallback(kind);
  holder.add(fb); (parent || scene).add(holder);
  const e = { kind, holder, fb, size: size || ASSETS[kind].size, mats: [], mixer: null, acts: {}, wrap: null, yaw: 0, dressed: false };
  users[kind].push(e);
  if (tpl[kind]) dress(e);
  return e;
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
    inner.position.set(-c.x, -box.min.y, -c.z);
    const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
    if (e.fb.parent) e.fb.parent.remove(e.fb);
    e.holder.add(wrap); e.wrap = wrap; e.mats = collectMats(wrap);
    const clips = g.animations || [];
    if (clips.length) {
      e.mixer = new THREE.AnimationMixer(clone); mixers.push(e.mixer);
      const idle = pickClip(clips, A.loop || ['idle']), act = pickClip(clips, ['activate', 'wave', 'cast']);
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
function dropEnt(e) {
  if (e.holder.parent) e.holder.parent.remove(e.holder);
  if (e.mixer) { const i = mixers.indexOf(e.mixer); if (i >= 0) mixers.splice(i, 1); }
  const u = users[e.kind], j = u.indexOf(e); if (j >= 0) u.splice(j, 1);
}
function setEmissive(e, color, inten) { e.mats.concat(collectMats(e.fb)).forEach((m) => { if (m.emissive) { m.emissive.set(color); m.emissiveIntensity = inten; } }); }
// ---------- vfx ----------
const fx = { star: [], ring: [], head: 0 };
for (let i = 0; i < 24; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_STAR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.visible = false; scene.add(sp);
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); rg.rotation.x = -Math.PI / 2; rg.visible = false; scene.add(rg);
  fx.star.push({ o: sp, t: 9, life: 1, sc: 1 }); fx.ring.push({ o: rg, t: 9, life: 1, sc: 1 });
}
function burst(x, y, z, color, sc) {
  const i = fx.head = (fx.head + 1) % fx.star.length, a = fx.star[i], b = fx.ring[i], c = new THREE.Color(color);
  a.t = 0; a.life = 0.7; a.sc = sc; a.o.material.color.copy(c); a.o.position.set(x, y + 1.2, z); a.o.visible = true;
  b.t = 0; b.life = 0.9; b.sc = sc; b.o.material.color.copy(c); b.o.position.set(x, y + 0.3, z); b.o.visible = true;
}
function updFx(dt) {
  fx.star.forEach((a, i) => {
    const b = fx.ring[i];
    if (a.t < a.life) { a.t += dt; const k = Math.min(1, a.t / a.life); a.o.scale.setScalar(a.sc * (0.8 + 2.4 * k)); a.o.material.opacity = 1 - k; a.o.material.rotation = k * 1.5; if (k >= 1) a.o.visible = false; }
    if (b.t < b.life) { b.t += dt; const k = Math.min(1, b.t / b.life); b.o.scale.setScalar(b.sc * (0.6 + 3.2 * k)); b.o.material.opacity = (1 - k) * 0.9; if (k >= 1) b.o.visible = false; }
  });
}
// rain and lightning
const NR = P.rain_drops, rainPos = new Float32Array(NR * 6), rainGeo = track(new THREE.BufferGeometry());
for (let i = 0; i < NR; i++) { const x = (rnd() - 0.5) * 90, y = rnd() * 30, z = (rnd() - 0.5) * 60; rainPos.set([x, y, z, x - 0.25, y - 1.1, z], i * 6); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = track(new THREE.LineBasicMaterial({ color: 0xcfe3f2, transparent: true, opacity: 0.3, fog: false }));
const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
function updRain(dt) {
  const sp = 28 + 12 * S.level;
  for (let i = 0; i < NR; i++) {
    const o = i * 6; let y = rainPos[o + 1] - sp * dt;
    if (y < 0) y += 30;
    rainPos[o + 1] = y; rainPos[o + 4] = y - 1.1;
  }
  rainGeo.attributes.position.needsUpdate = true; rainMat.opacity = 0.18 + 0.12 * S.level;
}
// ---------- persistent set pieces ----------
const rockMat = mat(0x6b7480, { roughness: 0.95 }), rockMat2 = mat(0x4b5461, { roughness: 1 }), foamMat = new THREE.MeshBasicMaterial({ color: 0xeef7f7, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, fog: false });
function rockPile(r, seed) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const m = mesh(new THREE.DodecahedronGeometry(r * (i === 0 ? 0.95 : 0.5 + 0.12 * ((seed + i) % 3)), 0), i % 2 ? rockMat2 : rockMat, i === 0 ? 0 : Math.cos(seed + i * 2.1) * r * 0.75, r * 0.35, i === 0 ? 0 : Math.sin(seed + i * 2.1) * r * 0.75);
    m.scale.y = 0.75; m.rotation.set(seed + i, i, seed); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  const f = mesh(new THREE.RingGeometry(r * 1.05, r * 1.5, 24), foamMat, 0, 0.12, 0); f.rotation.x = -Math.PI / 2; g.add(f); g.userData.foam = f;
  return g;
}
const headland = rockPile(P.headland_radius * 1.05, 3); headland.scale.set(1.15, 0.7, 1.15); headland.position.set(LX, 0, LZ); scene.add(headland);
const lightE = newEnt('light', scene); lightE.holder.position.set(LX, 0.8, LZ);
const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
lampGlow.position.set(LX, LAMP_Y, LZ); lampGlow.scale.setScalar(7); scene.add(lampGlow);
const lampHead = new THREE.Group(); lampHead.position.set(LX, LAMP_Y, LZ); scene.add(lampHead);
lampHead.add(mesh(new THREE.ConeGeometry(0.45, 1.6, 10), mat(0xffd27a, { emissive: new THREE.Color(0xffb347), emissiveIntensity: 1.2 }), 0.9, 0, 0)).rotation.z = -Math.PI / 2;
// dock + goal flag
const DX = P.dock[0], DZ = P.dock[1];
const dock = new THREE.Group(); dock.position.set(DX, 0, DZ); scene.add(dock);
const planks = mesh(new THREE.BoxGeometry(7.5, 0.5, 4.4), mat(0x8a5a2b, { roughness: 0.9 }), 1.4, 0.15, 0.6); planks.receiveShadow = true; planks.castShadow = true; dock.add(planks);
for (let i = 0; i < 4; i++) dock.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.6, 8), mat(0x5b3a1c), -1.9 + i * 1.5, 0.3, -1.7));
const dockRing = mesh(new THREE.RingGeometry(P.dock_radius - 0.35, P.dock_radius, 48), track(new THREE.MeshBasicMaterial({ color: 0xf6c453, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 0, 0.3, 0);
dockRing.rotation.x = -Math.PI / 2; dock.add(dockRing);
const flagE = newEnt('flag', dock); flagE.holder.position.set(3.2, 0.4, -0.2);
const fisherE = newEnt('fisher', dock); fisherE.holder.position.set(0.6, 0.4, 1.1); fisherE.holder.rotation.y = -0.7;
// boat
const boatE = newEnt('boat', scene);
const boatGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffd27a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); boatGlow.scale.setScalar(5); scene.add(boatGlow);
// beam fan
const NRAY = P.beam_rays, beamPos = new Float32Array((NRAY + 2) * 3), beamCol = new Float32Array((NRAY + 2) * 3), beamIdx = [];
for (let i = 0; i <= NRAY; i++) { if (i < NRAY) beamIdx.push(0, i + 1, i + 2); }
const beamGeo = track(new THREE.BufferGeometry());
beamGeo.setAttribute('position', new THREE.BufferAttribute(beamPos, 3)); beamGeo.setAttribute('color', new THREE.BufferAttribute(beamCol, 3)); beamGeo.setIndex(beamIdx);
const beamMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, fog: false }));
const beam = new THREE.Mesh(beamGeo, beamMat); beam.frustumCulled = false; scene.add(beam);
function rayLen(a, maxLen) {
  const dx = Math.cos(a), dz = Math.sin(a); let best = maxLen;
  for (const b of S.blk) {
    const ox = b.x - LX, oz = b.z - LZ, pr = ox * dx + oz * dz; if (pr <= 0) continue;
    const d2 = ox * ox + oz * oz - pr * pr; if (d2 >= b.r * b.r) continue;
    const t = pr - Math.sqrt(b.r * b.r - d2); if (t > 0 && t < best) best = t;
  }
  return best;
}
function updBeam() {
  const bm = beamNow(), pulse = S.pulseT > 0 ? 1 : 0;
  beamPos[0] = LX; beamPos[1] = 0.5; beamPos[2] = LZ; beamCol[0] = 1; beamCol[1] = 0.86; beamCol[2] = 0.46;
  for (let i = 0; i <= NRAY; i++) {
    const a = S.aim - bm.half + 2 * bm.half * i / NRAY, l = rayLen(a, bm.range), o = (i + 1) * 3;
    beamPos[o] = LX + Math.cos(a) * l; beamPos[o + 1] = 0.5; beamPos[o + 2] = LZ + Math.sin(a) * l;
    const f = 0.8 + 0.2 * pulse; beamCol[o] = f; beamCol[o + 1] = f * 0.78; beamCol[o + 2] = f * 0.25;
  }
  beamGeo.attributes.position.needsUpdate = true; beamGeo.attributes.color.needsUpdate = true;
  beamMat.opacity = 0.38 + 0.3 * pulse + 0.03 * Math.sin(S.clock * 9);
  lampHead.rotation.y = -S.aim; lampGlow.material.opacity = 0.6 + 0.4 * pulse; lampGlow.scale.setScalar(6 + 5 * pulse);
}
// ---------- level objects ----------
const lvGroup = new THREE.Group(); scene.add(lvGroup);
let lvEnts = [], lvDisp = [];
function lvMat(o) { const m = new THREE.MeshBasicMaterial(o); lvDisp.push(m); return m; }
function crateMesh() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), mat(0xb0763a), 0, 0.5, 0)); g.add(mesh(new THREE.BoxGeometry(1.26, 0.18, 1.26), mat(0xf6c453), 0, 0.5, 0));
  g.add(mesh(new THREE.BoxGeometry(0.18, 1.06, 1.26), mat(0xf6c453), 0, 0.5, 0)); g.children.forEach((c) => { c.castShadow = true; });
  return g;
}
function clearLevelObjects() {
  lvEnts.forEach(dropEnt); lvEnts = [];
  while (lvGroup.children.length) lvGroup.remove(lvGroup.children[0]);
  lvDisp.forEach((d) => { try { d.dispose(); } catch (e) { /* ignore */ } }); lvDisp = [];
}
function buildLevel(li) {
  clearLevelObjects();
  const lv = P.levels[li];
  S.blk = []; S.fogs = []; S.waves = []; S.beacons = []; S.crates = []; S.coins = [];
  lv.rocks.forEach((a, i) => { const g = rockPile(a[2], i + li * 5); g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.blk.push({ x: a[0], z: a[1], r: a[2], kind: 'rock' }); });
  lv.ships.forEach((a) => { const e = newEnt('ship', lvGroup); e.holder.position.set(a[0], 0.1, a[1]); e.holder.rotation.y = 0.5; lvEnts.push(e); S.blk.push({ x: a[0], z: a[1], r: a[2], kind: 'ship' }); const f = mesh(new THREE.RingGeometry(a[2] * 1.0, a[2] * 1.4, 24), foamMat, a[0], 0.12, a[1]); f.rotation.x = -Math.PI / 2; lvGroup.add(f); });
  lv.fogs.forEach((a) => {
    const g = new THREE.Group(), sps = [];
    for (let i = 0; i < 13; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xd5dde8, transparent: true, depthWrite: false, opacity: 0.8, fog: false })); lvDisp.push(s.material); const an = rnd() * 6.28, rr = Math.sqrt(rnd()) * a[2] * 0.62; s.position.set(Math.cos(an) * rr, 1.6 + rnd(), Math.sin(an) * rr); const sc = a[2] * (1.2 + rnd() * 0.8); s.scale.set(sc, sc * 0.8, 1); s.userData = { ph: rnd() * 6, sc, bx: s.position.x, bz: s.position.z }; g.add(s); sps.push(s); }
    g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.fogs.push({ x: a[0], z: a[1], r: a[2], hp: 1, g, sps, burn: 0 });
  });
  lv.waves.forEach((a) => {
    const g = new THREE.Group(), n = Math.hypot(a[3], a[4]) || 1, dx = a[3] / n, dz = a[4] / n;
    const disc = mesh(new THREE.CircleGeometry(a[2], 32), lvMat({ color: 0x0b2f3a, transparent: true, opacity: 0.4, depthWrite: false, fog: false }), 0, 0.14, 0); disc.rotation.x = -Math.PI / 2; g.add(disc);
    const arcs = [];
    for (let i = 0; i < 6; i++) { const r0 = a[2] * (0.35 + 0.1 * i), arc = mesh(new THREE.RingGeometry(r0, r0 + 0.22, 20, 1, 0, 1.6), lvMat({ color: 0xf2fbfb, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false }), 0, 0.2 + 0.01 * i, 0); arc.rotation.x = -Math.PI / 2; arc.userData = { sp: (i % 2 ? 1 : -1) * (0.9 + 0.2 * i), a0: i }; g.add(arc); arcs.push(arc); }
    const arrow = mesh(new THREE.ConeGeometry(0.7, 1.6, 4), lvMat({ color: 0xffd27a, transparent: true, opacity: 0.8, fog: false }), 0, 0.5, 0); arrow.rotation.set(Math.PI / 2, 0, 0); arrow.rotation.order = 'YXZ'; arrow.rotation.y = Math.atan2(dx, dz); g.add(arrow);
    g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.waves.push({ x: a[0], z: a[1], r: a[2], dx, dz, calm: 0, done: false, g, disc, arcs, arrow });
  });
  lv.beacons.forEach((a) => {
    const e = newEnt('lantern', lvGroup); e.holder.position.set(a[0], 0.1, a[1]); lvEnts.push(e);
    const base = mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 14), mat(0x3b4a5a), a[0], 0.0, a[1]); lvGroup.add(base);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffc04d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); lvDisp.push(glow.material); glow.position.set(a[0], 1.9, a[1]); lvGroup.add(glow);
    S.beacons.push({ x: a[0], z: a[1], prog: 0, lit: false, e, glow });
  });
  lv.crates.forEach((a, i) => { const g = crateMesh(); g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.crates.push({ x: a[0], z: a[1], got: false, hidden: false, pengu: false, g, e: null, ph: i }); });
  lv.pengus.forEach((a, i) => {
    const g = new THREE.Group(); const floe = mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 12), mat(0xe8f4f8, { roughness: 0.5 }), 0, 0.05, 0); g.add(floe);
    const e = newEnt('pengu', g); e.holder.position.y = 0.2; lvEnts.push(e); g.position.set(a[0], 0, a[1]); lvGroup.add(g);
    S.crates.push({ x: a[0], z: a[1], got: false, hidden: false, pengu: true, g, e, ph: i + 3 });
  });
  lv.coins.forEach((a, i) => { const e = newEnt('coin', lvGroup); e.holder.position.set(a[0], 0.9, a[1]); lvEnts.push(e); S.coins.push({ x: a[0], z: a[1], got: false, hidden: false, e, ph: i }); });
}
// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const popBox = $('pops'), pops = [];
function pop(txt, x, z, color) { if (QUIET) return; const d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.color = color || '#fff'; popBox.appendChild(d); pops.push({ d, x, z, t: 0 }); }
function updPops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt;
    const v = new THREE.Vector3(p.x, 2 + p.t * 1.8, p.z).project(camera);
    p.d.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; p.d.style.top = ((-v.y * 0.5 + 0.5) * 720) + 'px'; p.d.style.opacity = String(Math.max(0, 1.2 - p.t));
    if (p.t > 1.2) { p.d.remove(); pops.splice(i, 1); }
  }
}
function setHint(t, secs) { S.hint = t; S.hintT = secs || 3; }
// ---------- gameplay ----------
function comboMult() { return Math.min(P.combo_max, 1 + Math.floor(S.combo / 2)); }
function award(base, x, z, color) {
  const m = comboMult(); S.score += base * m; S.combo++; S.comboT = P.combo_window;
  pop('+' + (base * m) + (m > 1 ? ' x' + m : ''), x, z, color);
  const m2 = comboMult();
  if (m2 > m) { burst(S.boat.x, 0, S.boat.z, 0xf6c453, 2.2); voice('guide_celebrate'); pop('COMBO x' + m2 + '!', S.boat.x, S.boat.z - 1.5, '#f6c453'); }
}
function segHit(ax, az, bx, bz, cx, cz, rad) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1; let t = ((cx - ax) * dx + (cz - az) * dz) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + dx * t - cx, az + dz * t - cz) < rad;
}
function clearLine(tx, tz) { for (const b of S.blk) { if (Math.hypot(tx - b.x, tz - b.z) < b.r + 0.05) continue; if (segHit(LX, LZ, tx, tz, b.x, b.z, b.r)) return false; } return true; }
function lit(tx, tz, tr) {
  const bm = beamNow(), dx = tx - LX, dz = tz - LZ, d = Math.hypot(dx, dz);
  if (d > bm.range + tr) return false;
  let da = Math.atan2(dz, dx) - S.aim; da = Math.atan2(Math.sin(da), Math.cos(da));
  if (Math.abs(da) > bm.half + Math.asin(Math.min(1, tr / Math.max(d, 0.01)))) return false;
  return clearLine(tx, tz);
}
function fogAt(x, z, pad) { for (const f of S.fogs) if (f.hp > 0 && Math.hypot(x - f.x, z - f.z) < f.r - (pad || 0)) return f; return null; }
function refreshGate() {
  const open = S.got >= P.crate_quota[S.level] && S.lit >= S.beacons.length;
  if (open && !S.gateOpen) { S.gateOpen = true; sfx('gate'); voice('guide_party_start'); setHint('The harbor is ready! Sail P1 to the golden flagpole dock!', 6); }
  S.gateOpen = open;
}
function resetLevelState() {
  const lv = S.level;
  S.t = 0; S.tleft = P.level_time[lv]; S.got = 0; S.lit = 0; S.fogsCleared = 0; S.wavesCalmed = 0; S.gateOpen = false; S.bumpCd = 0; S.pulseT = 0; S.pulseCd = 0; S.boost = P.boost_max;
  S.aim = P.aim_start_deg * Math.PI / 180; S.focus = P.focus_start;
  Object.assign(S.boat, { x: P.start[0], z: P.start[1], vx: 0, vz: 0, yaw: 0, boosting: false, inFog: false, inWave: false });
  S.aiBeamT = null; S.aiWander = null; S.aiThink = 0; S.aiLast = [S.boat.x, S.boat.z]; S.aiStuck = 0;
  buildLevel(lv);
  setHint('Level ' + (lv + 1) + ': ' + P.level_names[lv] + '. P1 sail to crates, P2 aim the beam to clear fog!', 5);
}
function resetGame() {
  S.phase = 'play'; S.level = 0; S.score = 0; S.combo = 0; S.comboT = 0; S.hull = P.hull_max; S.endT = 0; S.flash = 0;
  resetLevelState(); $('end-box').style.display = 'none';
}
function endLevel() {
  const bonus = P.clear_points + Math.floor(S.tleft * P.time_bonus_per_sec) + S.hull * P.hull_bonus;
  S.score += bonus; S.best = Math.max(S.best, S.score); S.endT = 0; burst(DX, 0, DZ, 0xf6c453, 4); pop('LEVEL CLEAR +' + bonus, DX, DZ - 2, '#f6c453');
  if (S.level >= 2) { S.phase = 'win'; sfx('win'); voice('guide_party_win'); } else { S.phase = 'levelclear'; sfx('clear'); voice('guide_celebrate'); }
  if (fisherE.acts.act) { fisherE.acts.act.reset().play(); }
}
function loseGame(why) { S.phase = 'lose'; S.endT = 0; S.best = Math.max(S.best, S.score); S.loseWhy = why; sfx('lose'); setHint(why, 6); }
function bump(b, nx, nz) {
  const bt = S.boat; bt.vx = nx * P.bump_bounce; bt.vz = nz * P.bump_bounce;
  if (S.bumpCd <= 0) { S.bumpCd = P.bump_cooldown; S.hull--; S.combo = 0; S.shake = 0.35; sfx('bump'); voice('race_bump'); burst(bt.x, 0, bt.z, 0xffffff, 1.4); pop('Bump! hull ' + S.hull, bt.x, bt.z, '#ff9a8a'); if (S.hull <= 0) loseGame('The boat is wrecked - try again!'); }
}
function inputs() {
  const p1 = { mx: 0, mz: 0, boost: false }, p2 = { turn: 0, foc: 0, pulse: false };
  if (keys.KeyA) p1.mx -= 1; if (keys.KeyD) p1.mx += 1; if (keys.KeyW) p1.mz -= 1; if (keys.KeyS) p1.mz += 1; if (keys.Space) p1.boost = true;
  if (keys.ArrowLeft) p2.turn -= 1; if (keys.ArrowRight) p2.turn += 1; if (keys.ArrowUp) p2.foc += 1; if (keys.ArrowDown) p2.foc -= 1;
  if (S.pulseLatch) { p2.pulse = true; S.pulseLatch = false; }
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      const g = pads[i]; if (!g || !g.axes) continue;
      let ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.abs(ax) < 0.2) ax = 0; if (Math.abs(ay) < 0.2) ay = 0;
      const a = !!(g.buttons && g.buttons[0] && g.buttons[0].pressed);
      if (i % 2 === 0) { p1.mx += ax; p1.mz += ay; if (a) p1.boost = true; if (ax || ay || a) { seen.p1 = true; lastHuman.p1 = S.clock; } }
      else { p2.turn += ax; p2.foc -= ay; if (a) p2.pulse = true; if (ax || ay || a) { seen.p2 = true; lastHuman.p2 = S.clock; } }
    }
  } catch (e) { /* gamepads are optional */ }
  p1.mx = Math.max(-1, Math.min(1, p1.mx)); p1.mz = Math.max(-1, Math.min(1, p1.mz)); p2.turn = Math.max(-1, Math.min(1, p2.turn)); p2.foc = Math.max(-1, Math.min(1, p2.foc));
  return { p1, p2 };
}
function aiRoleNow() {
  const g = P.ai_human_grace, h1 = S.clock - lastHuman.p1 < g, h2 = S.clock - lastHuman.p2 < g;
  if (h1 && h2) return 'NONE'; if (h1) return 'P2'; if (h2) return 'P1'; return 'BOTH';
}
function angDiff(a, b) { let d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); }
function aiPilot(dt) {
  const b = S.boat; let tx = null, tz = null, best = 1e9;
  const consider = (x, z, w) => { const d = Math.hypot(x - b.x, z - b.z) * w; if (d < best) { best = d; tx = x; tz = z; } };
  S.crates.forEach((c) => { if (!c.got && !c.hidden) consider(c.x, c.z, c.pengu ? 0.8 : 1); });
  S.coins.forEach((c) => { if (!c.got && !c.hidden) consider(c.x, c.z, 2.4); });
  if (S.gateOpen) { tx = DX; tz = DZ; } else if (tx === null || (S.got >= P.crate_quota[S.level] && best > 1e8)) {
    let bf = null, bd = 1e9;
    S.fogs.forEach((f) => { if (f.hp > 0) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (d < bd) { bd = d; bf = f; } } });
    if (bf) { const d = Math.hypot(b.x - bf.x, b.z - bf.z) || 1; tx = bf.x + (b.x - bf.x) / d * (bf.r + 1.2); tz = bf.z + (b.z - bf.z) / d * (bf.r + 1.2); } else { tx = 0; tz = 9; }
  }
  S.aiStuck += dt;
  if (S.aiStuck > 1.4) { if (Math.hypot(b.x - S.aiLast[0], b.z - S.aiLast[1]) < 0.7 && Math.hypot(tx - b.x, tz - b.z) > 2.5) S.aiWander = { x: Math.max(-WX + 3, Math.min(WX - 3, b.x + (rnd() - 0.5) * 16)), z: Math.max(-WZ + 3, Math.min(WZ - 3, b.z + (rnd() - 0.5) * 12)), t: 1.6 }; S.aiLast = [b.x, b.z]; S.aiStuck = 0; }
  if (S.aiWander) { S.aiWander.t -= dt; tx = S.aiWander.x; tz = S.aiWander.z; if (S.aiWander.t <= 0) S.aiWander = null; }
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz) || 1; let sx = dx / d, sz = dz / d, near = 0;
  const obs = S.blk.concat([{ x: LX, z: LZ, r: P.headland_radius + 1.2 }]);
  for (const o of obs) {
    const rd = Math.hypot(b.x - o.x, b.z - o.z) || 0.01, lim = o.r + BR + 3.0;
    if (rd < lim) {
      const k = (lim - rd) / 3.0, nx = (b.x - o.x) / rd, nz = (b.z - o.z) / rd; near = Math.max(near, k);
      let tx2 = -nz, tz2 = nx; if (tx2 * dx + tz2 * dz < 0) { tx2 = -tx2; tz2 = -tz2; }
      sx += nx * k * 1.8 + tx2 * k * 1.9; sz += nz * k * 1.8 + tz2 * k * 1.9;
    }
  }
  if (b.x < -WX + 3) sx += 1; if (b.x > WX - 3) sx -= 1; if (b.z < -WZ + 3) sz += 1; if (b.z > WZ - 3) sz -= 1;
  const sl = Math.hypot(sx, sz) || 1;
  return { mx: sx / sl, mz: sz / sl, boost: d > 9 && near < 0.05 && S.boost > 35 };
}
function aiBeam(dt) {
  S.aiThink -= dt;
  const b = S.boat;
  if (S.aiThink <= 0 || !S.aiBeamT) {
    S.aiThink = P.ai_think; let best = -1e9, pick = null;
    const cand = (x, z, r, w, k, pen) => { if (!clearLine(x, z)) return; const sc = w * 10 - Math.hypot(x - b.x, z - b.z) * (pen || 0.35); if (sc > best) { best = sc; pick = { x, z, r, k }; } };
    S.beacons.forEach((o) => { if (!o.lit) cand(o.x, o.z, 1.0, 3.2, 'b', 0.2); });
    S.fogs.forEach((f) => { if (f.hp > 0) { let items = 0; S.crates.concat(S.coins).forEach((c) => { if (!c.got && c.hidden && Math.hypot(c.x - f.x, c.z - f.z) < f.r) items++; }); cand(f.x, f.z, f.r * 0.5, items > 0 ? 4 + items * 0.3 : 1.2, 'f', 0.3); } });
    S.waves.forEach((w) => { if (!w.done) { const dd = Math.hypot(b.x - w.x, b.z - w.z); cand(w.x, w.z, w.r * 0.5, dd < w.r + 6 ? 5 : 1.5, 'w', 0.3); } });
    S.aiBeamT = pick;
  }
  const t = S.aiBeamT; if (!t) return { turn: 0, foc: 0, pulse: false };
  const dist = Math.hypot(t.x - LX, t.z - LZ), want = Math.atan2(t.z - LZ, t.x - LX), diff = angDiff(want, S.aim);
  const fNeed = Math.max(0, Math.min(1, (dist + 1.5 - P.beam_range_wide) / (P.beam_range_narrow - P.beam_range_wide)));
  const fWant = Math.max(fNeed, t.k === 'b' ? 0.55 : 0.2);
  const bm = beamNow();
  return { turn: Math.max(-1, Math.min(1, diff * 5)), foc: Math.max(-1, Math.min(1, (fWant - S.focus) * 4)), pulse: Math.abs(diff) < bm.half * 0.55 && S.pulseCd <= 0 && lit(t.x, t.z, t.r) };
}
function update(dt) {
  S.clock += dt;
  if (S.phase !== 'play') {
    S.endT += dt;
    if (S.phase === 'levelclear' && S.endT > P.level_clear_pause) { S.level++; S.phase = 'play'; resetLevelState(); }
    S.comboT = 0; return;
  }
  S.t += dt; S.tleft -= dt; S.bumpCd = Math.max(0, S.bumpCd - dt); S.pulseCd = Math.max(0, S.pulseCd - dt); S.pulseT = Math.max(0, S.pulseT - dt);
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  const inp = inputs(); let p1 = inp.p1, p2 = inp.p2;
  S.aiRole = aiRoleNow();
  if (S.ai) {
    if (S.aiRole === 'P1' || S.aiRole === 'BOTH') p1 = aiPilot(dt);
    if (S.aiRole === 'P2' || S.aiRole === 'BOTH') p2 = aiBeam(dt);
  }
  // --- lighthouse beam (P2)
  S.aim += p2.turn * P.aim_turn_rate * dt; S.aim = Math.atan2(Math.sin(S.aim), Math.cos(S.aim));
  S.focus = Math.max(0, Math.min(1, S.focus + p2.foc * P.focus_rate * dt));
  if (p2.pulse && S.pulseCd <= 0) { S.pulseT = P.pulse_seconds; S.pulseCd = P.pulse_cooldown; sfx('pulse'); S.flash = 0.4; burst(LX, 6, LZ, 0xffd27a, 2.4); }
  const mult = S.pulseT > 0 ? P.pulse_mult : 1;
  S.fogs.forEach((f) => {
    if (f.hp <= 0) return;
    f.burn = lit(f.x, f.z, f.r * 0.5) ? 1 : 0;
    if (f.burn) { f.hp -= P.fog_burn_rate * mult * dt; if (f.hp <= 0) { f.hp = 0; S.fogsCleared++; award(P.fog_points, f.x, f.z, '#e9f1ff'); sfx('fog'); burst(f.x, 1, f.z, 0xdfeaff, 3); setHint('Fog burned away! Hidden crates are free to grab!', 3); } }
  });
  S.waves.forEach((w) => {
    if (w.done) return;
    if (lit(w.x, w.z, w.r * 0.5)) { w.calm += P.calm_rate * mult * dt; if (w.calm >= 1) { w.calm = 1; w.done = true; S.wavesCalmed++; award(P.wave_points, w.x, w.z, '#9ff0ff'); sfx('calm'); burst(w.x, 0, w.z, 0x9ff0ff, 3); setHint('Storm waves calmed - smooth sailing!', 3); } } else w.calm = Math.max(0, w.calm - 0.06 * dt);
  });
  S.beacons.forEach((o) => {
    if (o.lit) return;
    if (lit(o.x, o.z, 1.0)) { o.prog += P.beacon_rate * mult * dt; if (o.prog >= 1) { o.prog = 1; o.lit = true; S.lit++; award(P.beacon_points, o.x, o.z, '#ffd27a'); sfx('beacon'); voice('guide_follow'); burst(o.x, 1, o.z, 0xffc04d, 3.2); setEmissive(o.e, 0xffb347, 1.3); if (o.e.acts.act) { if (o.e.acts.idle) o.e.acts.idle.fadeOut(0.2); o.e.acts.act.reset().play(); } refreshGate(); setHint('Beacon lit! ' + S.lit + ' of ' + S.beacons.length + ' glowing.', 3); } }
    else o.prog = Math.max(0, o.prog - P.beacon_decay * dt);
  });
  // --- boat (P1)
  const bt = S.boat; bt.inFog = false; bt.inWave = false;
  S.fogs.forEach((f) => { if (f.hp > 0 && Math.hypot(bt.x - f.x, bt.z - f.z) < f.r) bt.inFog = true; });
  bt.boosting = p1.boost && S.boost > 0 && (p1.mx !== 0 || p1.mz !== 0);
  S.boost = Math.max(0, Math.min(P.boost_max, S.boost + (bt.boosting ? -P.boost_drain : P.boost_regen) * dt));
  const spd = P.boat_speed * (bt.boosting ? P.boost_mult : 1) * (bt.inFog ? P.fog_slow : 1), ml = Math.hypot(p1.mx, p1.mz) || 1, k = Math.min(1, P.boat_accel * dt);
  const tvx = p1.mx / Math.max(1, ml) * spd, tvz = p1.mz / Math.max(1, ml) * spd;
  bt.vx += (tvx - bt.vx) * k; bt.vz += (tvz - bt.vz) * k;
  let px = 0, pz = 0;
  S.waves.forEach((w) => { if (Math.hypot(bt.x - w.x, bt.z - w.z) < w.r) { bt.inWave = true; const s = P.wave_push[S.level] * (1 - w.calm); px += w.dx * s; pz += w.dz * s; } });
  bt.x += (bt.vx + px) * dt; bt.z += (bt.vz + pz) * dt;
  bt.x = Math.max(-WX + 1.2, Math.min(WX - 1.2, bt.x)); bt.z = Math.max(-WZ + 1.2, Math.min(WZ - 1.2, bt.z));
  for (const o of S.blk.concat([{ x: LX, z: LZ, r: P.headland_radius + 0.4 }])) {
    const dx = bt.x - o.x, dz = bt.z - o.z, d = Math.hypot(dx, dz) || 0.001, lim = o.r + BR;
    if (d < lim) { const nx = dx / d, nz = dz / d; bt.x = o.x + nx * lim; bt.z = o.z + nz * lim; bump(o, nx, nz); }
  }
  if (S.phase !== 'play') return;
  if (Math.hypot(bt.vx, bt.vz) > 0.4) { const want = Math.atan2(bt.vz, bt.vx); bt.yaw += angDiff(want, bt.yaw) * Math.min(1, dt * 7); }
  // --- pickups
  S.crates.forEach((c) => {
    if (c.got) return;
    c.hidden = !!fogAt(c.x, c.z, 0.3);
    if (!c.hidden && Math.hypot(bt.x - c.x, bt.z - c.z) < P.pick_radius) {
      c.got = true; S.got++; award(c.pengu ? P.pengu_points : P.crate_points, c.x, c.z, c.pengu ? '#ffffff' : '#ffd27a'); sfx('crate'); burst(c.x, 0.5, c.z, c.pengu ? 0xdff6ff : 0xffd27a, 2.2);
      if (c.pengu) { voice('guide_coop_join'); if (c.e && c.e.acts.act) { if (c.e.acts.idle) c.e.acts.idle.fadeOut(0.2); c.e.acts.act.reset().play(); } }
      refreshGate();
    }
  });
  S.coins.forEach((c) => { if (c.got) return; c.hidden = !!fogAt(c.x, c.z, 0.3); if (!c.hidden && Math.hypot(bt.x - c.x, bt.z - c.z) < P.pick_radius) { c.got = true; S.coinsGot++; award(P.coin_points, c.x, c.z, '#ffe27a'); sfx('coin'); burst(c.x, 0.8, c.z, 0xffe27a, 1.4); } });
  if (S.gateOpen && Math.hypot(bt.x - DX, bt.z - DZ) < P.dock_radius) { endLevel(); return; }
  if (S.tleft <= 0) { S.tleft = 0; loseGame('The storm won this round - try again!'); }
}
// ---------- visuals ----------
function updVisuals(dt) {
  const t = S.clock, bt = S.boat;
  mixers.forEach((m) => m.update(dt));
  updSea(t);
  const dk = P.storm_dark[Math.min(2, S.level)], sk = SKY[0].clone().lerp(SKY[2], dk);
  S.flash = Math.max(0, S.flash - dt); let lightning = 0;
  if (S.level > 0 && Math.sin(t * 0.7 + Math.sin(t * 1.9) * 3) > 0.995 - 0.004 * S.level) { lightning = 1; if (S.lastThunder === undefined || t - S.lastThunder > 4) { S.lastThunder = t; sfx('thunder'); } }
  scene.background.copy(sk).lerp(new THREE.Color(0xdfeaff), lightning * 0.35); scene.fog.color.copy(scene.background);
  hemi.intensity = 1.0 - 0.3 * dk + lightning * 1.6; rainMat.color.set(lightning ? 0xffffff : 0xcfe3f2);
  seaMat.color.set(TH.ground).multiplyScalar(1 - 0.35 * dk);
  key.intensity = 1.5 - 0.5 * dk + S.flash * 2;
  // boat
  const wob = bt.inWave ? 0.12 : 0.04;
  boatE.holder.position.set(bt.x, 0.15 + Math.sin(t * 2.4) * 0.08 + (bt.inWave ? Math.sin(t * 5) * 0.08 : 0), bt.z);
  boatE.holder.rotation.order = 'YXZ'; boatE.holder.rotation.set(Math.sin(t * 2.1) * wob, -bt.yaw, Math.sin(t * 1.7) * wob + (S.bumpCd > 0.9 ? Math.sin(t * 40) * 0.1 : 0));
  boatGlow.position.set(bt.x, 1.4, bt.z); boatGlow.material.opacity = (bt.boosting ? 0.5 : 0) + (S.bumpCd > 0 ? 0.0 : 0);
  // set pieces
  lightE.holder.rotation.y = 0;
  fisherE.holder.position.y = 0.4 + (S.phase === 'levelclear' || S.phase === 'win' ? Math.abs(Math.sin(t * 6)) * 0.4 : 0);
  flagE.holder.rotation.y = Math.sin(t * 2) * 0.1;
  dockRing.material.opacity = S.gateOpen ? 0.55 + 0.35 * Math.sin(t * 5) : 0.15; dockRing.scale.setScalar(S.gateOpen ? 1 + 0.05 * Math.sin(t * 5) : 1);
  setEmissive(flagE, 0xf6c453, S.gateOpen ? 0.5 + 0.3 * Math.sin(t * 5) : 0);
  updBeam();
  // level objects
  S.fogs.forEach((f, fi) => {
    f.g.visible = f.hp > 0;
    f.sps.forEach((s) => { const u = s.userData; s.position.x = u.bx + Math.sin(t * 0.4 + u.ph) * 0.8; s.position.z = u.bz + Math.cos(t * 0.35 + u.ph) * 0.8; s.material.opacity = (0.2 + 0.8 * f.hp) * (f.burn ? 0.7 + 0.3 * Math.sin(t * 12 + u.ph) : 1); s.material.color.setHex(f.burn ? 0xffe9bd : 0xd5dde8); s.scale.set(u.sc * (0.5 + 0.5 * f.hp), u.sc * 0.8 * (0.5 + 0.5 * f.hp), 1); });
  });
  S.waves.forEach((w) => {
    w.disc.material.opacity = 0.42 * (1 - w.calm) + 0.05; w.arrow.material.opacity = 0.85 * (1 - w.calm);
    w.arcs.forEach((a) => { a.rotation.z += a.userData.sp * dt * (1 - 0.8 * w.calm); a.material.opacity = 0.85 * (1 - w.calm) + (w.done ? 0.1 : 0); a.material.color.set(w.done ? 0xffe8a6 : 0xf2fbfb); });
    w.arrow.position.y = 0.5 + 0.12 * Math.sin(t * 4);
  });
  S.beacons.forEach((o) => {
    o.glow.material.opacity = o.lit ? 0.7 + 0.2 * Math.sin(t * 4 + o.x) : o.prog * 0.9; o.glow.scale.setScalar(o.lit ? 5.5 : 2 + o.prog * 3);
    if (!o.lit) setEmissive(o.e, 0xffb347, 0.1 + o.prog * 1.0);
    o.e.holder.rotation.z = Math.sin(t * 1.6 + o.x) * 0.06; o.e.holder.position.y = 0.15 + Math.sin(t * 2 + o.z) * 0.08;
  });
  S.crates.forEach((c) => {
    c.g.visible = !c.got && !c.hidden;
    if (c.pengu) { c.g.position.y = Math.sin(t * 1.8 + c.ph) * 0.08; } else { c.g.position.y = 0.1 + Math.sin(t * 2.2 + c.ph) * 0.12; c.g.rotation.y = t * 0.5 + c.ph; }
  });
  S.coins.forEach((c) => { c.e.holder.visible = !c.got && !c.hidden; c.e.holder.rotation.y = t * 2.4 + c.ph; c.e.holder.position.y = 0.9 + Math.sin(t * 2 + c.ph) * 0.15; });
  // camera
  S.shake = Math.max(0, S.shake - dt);
  camera.position.set((S.shake > 0 ? (Math.random() - 0.5) * 0.5 : 0), 36 + (S.shake > 0 ? (Math.random() - 0.5) * 0.4 : 0), 27);
  camera.lookAt(0, 0, 1.5);
  updRain(dt); updFx(dt); updPops(dt);
}
let hudT = 0;
const TIPS = ['STEM tip: light travels in straight lines - a rock in the way makes a shadow the beam cannot cross!', 'STEM tip: a narrow beam shines farther, a wide beam lights a bigger area.', 'STEM tip: the lamp spins but each ray of light still goes straight. Turn the beam to aim it!', 'P2: ArrowUp / ArrowDown focus the beam, Enter fires a bright pulse.'];
function updHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const lv = S.level, bm = beamNow();
  $('hud-tl').innerHTML = '<b>STORM HARBOR</b><br>Level ' + (lv + 1) + ': ' + P.level_names[lv] + '<br>Crates ' + S.got + ' / ' + P.crate_quota[lv] + '<br>Beacons ' + S.lit + ' / ' + S.beacons.length + '<br>Time ' + Math.ceil(S.tleft);
  $('score-box').innerHTML = '<b>SCORE ' + S.score + '</b><br>Combo x' + comboMult() + (S.combo > 0 ? ' (' + S.combo + ')' : '') + '<br>Hull ' + S.hull + ' / ' + P.hull_max + '<br>Boost ' + Math.round(S.boost) + '%';
  $('sub-box').innerHTML = '<b>P1</b> WASD sail, Space boost &nbsp;|&nbsp; <b>P2</b> Arrows turn/focus beam (range ' + Math.round(bm.range) + '), Enter pulse ' + (S.pulseCd <= 0 ? 'READY' : S.pulseCd.toFixed(1) + 's') + '<br>AI buddy: ' + (S.ai ? 'ON (plays ' + S.aiRole + ')' : 'off') + ' [Tab] &nbsp;|&nbsp; R reset';
  let h = S.hint;
  if (S.hintT <= 0 || !h) {
    if (S.hull <= 2) h = 'Careful! Rocks hurt the hull - steer around them.';
    else if (S.gateOpen) h = 'Everything is ready! Sail to the golden flagpole dock!';
    else if (S.boat.inFog) h = 'Lost in fog! P2: sweep the beam over the fog bank to burn it off.';
    else h = TIPS[Math.floor(S.clock / 7) % TIPS.length];
  }
  const eb = $('end-box');
  if (S.phase === 'win') { h = 'The whole harbor is lit and safe - great teamwork!'; eb.style.display = 'block'; eb.innerHTML = '<h2>HARBOR SAVED!</h2><p>Score ' + S.score + '</p><p class="sm">Press R, Enter or Space to play again</p>'; }
  else if (S.phase === 'lose') { h = S.loseWhy || 'Try again!'; eb.style.display = 'block'; eb.innerHTML = '<h2>STORM WON</h2><p>Score ' + S.score + '</p><p class="sm">Press R, Enter or Space to try again</p>'; }
  else if (S.phase === 'levelclear') { h = 'Level clear! The next storm is getting bigger...'; eb.style.display = 'block'; eb.innerHTML = '<h2>LEVEL CLEAR</h2><p>Score ' + S.score + '</p><p class="sm">Next: ' + P.level_names[Math.min(2, lv + 1)] + '</p>'; }
  else eb.style.display = 'none';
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
  if (e.code === 'Tab') { if (!e.repeat) { S.ai = !S.ai; S.aiManual = true; setHint('AI buddy ' + (S.ai ? 'ON' : 'off'), 2.5); } return; }
  if (e.code === 'KeyR') { resetGame(); return; }
  if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (e.code === 'Enter' || e.code === 'Space')) { resetGame(); return; }
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });
window.addEventListener('beforeunload', () => { disposables.forEach((d) => { try { d.dispose(); } catch (e) { /* ignore */ } }); renderer.dispose(); });
resetGame();
loadAll();
requestAnimationFrame(frame);
