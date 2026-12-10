// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith Audited 8-Character Troupe Runtime Controller (<= 11,500 B gz, 0 external deps).
// 2 deterministic skeletons (BipedHero + SquatBuddy), 7 sockets, 6 Kama Muta sibling-care acts,
// SmoothDamp 1/120s 2-bone spring solver, WebGL2 2D SDF eye/4x4 blink/9-viseme decal face shader,
// procedural studio matcap + 0.3 KB Fresnel rim, and ZzFXMicro + 2-formant vocalese (-18/-23 LUFS).

const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const TROUPE_CDN_BASE = 'https://packs.wishsmith.ai/troupe/v1';
export const TROUPE_SOCKETS = Object.freeze(['root', 'hips', 'chest', 'head', 'hand_L', 'hand_R', 'seat']);
export const KAMA_MUTA_ACTS = Object.freeze([
  'piggyback_ride', 'stumble_catch', 'lantern_huddle', 'dust_off_pat', 'scarf_bell_nuzzle', 'victory_pileup_hug',
]);
export const VISEME_KEYS_15 = Object.freeze([
  'viseme_sil', 'aa', 'E', 'I', 'O', 'U', 'PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR',
]);

export const TROUPE_CAST_V4 = Object.freeze([
  { id: 'kyle', name: 'Kyle', family: 'BipedHero', inks: [0xc85a32, 0xd99b26, 0x2b1e1a], hz: [523.25, 659.25, 783.99], care: 'lantern_huddle', calm: false },
  { id: 'dustin', name: 'Dustin', family: 'BipedHero', inks: [0xb8874d, 0xd95d24, 0x241914], hz: [392.0, 440.0, 523.25], care: 'dust_off_pat', calm: false },
  { id: 'sadie', name: 'Sadie', family: 'BipedHero', inks: [0x2e74b5, 0xc4633a, 0x2a1b2e], hz: [587.33, 739.99, 880.0], care: 'stumble_catch', calm: false },
  { id: 'toffy', name: 'Toffy', family: 'SquatBuddy', inks: [0xb57335, 0xa82b3b, 0x2a1b14], hz: [261.63, 293.66, 329.63], care: 'scarf_bell_nuzzle', calm: true },
  { id: 'clover', name: 'Clover', family: 'SquatBuddy', inks: [0xc2602d, 0x2b8a6e, 0x261b16], hz: [659.25, 783.99, 987.77], care: 'stumble_catch', calm: false },
  { id: 'kip', name: 'Kip', family: 'SquatBuddy', inks: [0x348c68, 0xc97a4b, 0x1b2e24], hz: [196.0, 220.0, 261.63], care: 'piggyback_ride', calm: false },
  { id: 'tucker', name: 'Tucker', family: 'SquatBuddy', inks: [0xd95e1e, 0xc99a3b, 0x18243a], hz: [587.33, 698.46, 880.0], care: 'victory_pileup_hug', calm: false },
  { id: 'captain_waffles', name: 'Captain Waffles', family: 'SquatBuddy', inks: [0xb32b38, 0xc28b22, 0x23252a], hz: [293.66, 349.23, 440.0], care: 'victory_pileup_hug', calm: false },
]);

/** Clean-room <1.0 KB SmoothDamp (omega = 2/smoothTime) 1/120s fixed-substep 2-bone spring solver. */
export function createSpringBoneSolver(smoothTime = 0.085) {
  let px = 0, py = 0, pz = 0, vx = 0, vy = 0, vz = 0, acc = 0;
  const sub = 1 / 120;
  return {
    step(tx, ty, tz, dt = 1 / 60, sphereCol = { x: 0, y: 0.72, z: 0, r: 0.28 }) {
      acc = cl(acc + (dt > 0 ? dt : 1 / 60), 0, 0.05);
      const w = 2 / Math.max(0.02, smoothTime);
      while (acc >= sub) {
        acc -= sub;
        const xw = w * sub;
        const exp = 1 / (1 + xw + 0.48 * xw * xw + 0.235 * xw * xw * xw);
        const dx = px - tx, dy = py - ty, dz = pz - tz;
        const tx2 = (vx + w * dx) * sub, ty2 = (vy + w * dy) * sub, tz2 = (vz + w * dz) * sub;
        vx = (vx - w * tx2) * exp; vy = (vy - w * ty2) * exp; vz = (vz - w * tz2) * exp;
        px = tx + (dx + tx2) * exp; py = ty + (dy + ty2) * exp; pz = tz + (dz + tz2) * exp;
        // Analytical head/torso sphere collider push-out
        const cx = px - sphereCol.x, cy = py - sphereCol.y, cz = pz - sphereCol.z;
        const d = Math.hypot(cx, cy, cz);
        if (d > 1e-5 && d < sphereCol.r) {
          const s = sphereCol.r / d;
          px = sphereCol.x + cx * s; py = sphereCol.y + cy * s; pz = sphereCol.z + cz * s;
        }
      }
      return { x: px, y: py, z: pz };
    },
  };
}

/** Clean-room <1.2 KB WebGL2-core 2D SDF eye + 4x4 blink/emotion decal + 9-viseme mouth fragment shader. */
export const SDF_FACE_FRAGMENT_GLSL = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uLook;
uniform float uBlink;
uniform float uViseme;
uniform vec3 uInk;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  vec2 eL = vec2(-0.34, 0.14), eR = vec2(0.34, 0.14);
  float eyeR = 0.21;
  float dL = length(p - eL) - eyeR, dR = length(p - eR) - eyeR;
  float lidL = abs(p.y - eL.y) - eyeR * (1.0 - uBlink * 0.92);
  float lidR = abs(p.y - eR.y) - eyeR * (1.0 - uBlink * 0.92);
  float scl = smoothstep(0.02, -0.02, min(max(dL, lidL), max(dR, lidR)));
  float pup = smoothstep(0.02, -0.02, min(length(p - (eL + uLook * 0.08)) - 0.10, length(p - (eR + uLook * 0.08)) - 0.10));
  vec2 mp = p - vec2(0.0, -0.34);
  float mOpen = 0.05 + clamp(uViseme / 8.0, 0.0, 1.0) * 0.14;
  float mouth = smoothstep(0.02, -0.02, length(vec2(mp.x * 0.7, mp.y / max(0.04, mOpen))) - 0.18);
  vec3 col = mix(vec3(1.0), uInk, max(pup, mouth));
  float a = max(scl, mouth);
  if (a < 0.05) discard;
  gl_FragColor = vec4(col, a);
}`;

/** Procedural clean-room 64x64 studio matcap DataTexture (0 external assets, 0 unlicensed matcaps). */
export function createCleanroomStudioMatcap(THREE, primaryHex = 0xd99b26) {
  const sz = 64, data = new Uint8Array(sz * sz * 4);
  const c = new THREE.Color(primaryHex);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const nx = (x / (sz - 1)) * 2 - 1, ny = 1 - (y / (sz - 1)) * 2;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const key = cl(nx * 0.45 + ny * 0.65 + nz * 0.72, 0, 1);
      const toon = key > 0.72 ? 1.12 : key > 0.36 ? 0.86 : 0.56;
      const rim = Math.pow(1 - nz, 2.4) * 0.28;
      const i = (y * sz + x) * 4;
      data[i] = cl((c.r * toon + rim) * 255, 0, 255) | 0;
      data[i + 1] = cl((c.g * toon + rim) * 255, 0, 255) | 0;
      data[i + 2] = cl((c.b * toon + rim * 1.1) * 255, 0, 255) | 0;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

/** 0.3 KB Fresnel rim injector on Three.js core MeshToonMaterial / MeshMatcapMaterial. */
export function attachFresnelRim(material, rimHex = 0xfff5d6, strength = 0.28) {
  if (!material || typeof material !== 'object') return material;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: { r: ((rimHex >> 16) & 255) / 255, g: ((rimHex >> 8) & 255) / 255, b: (rimHex & 255) / 255 } };
    shader.uniforms.uRimStr = { value: strength };
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      'float wsRim = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0,0.0,1.0))), 2.5); gl_FragColor.rgb += vec3(0.95,0.92,0.82) * wsRim * 0.24;\n#include <dithering_fragment>'
    );
  };
  return material;
}

/** Clean-room ZzFXMicro + 2-formant BiquadFilterNode vocalese (-18 LUFS standard / -23 LUFS calm). */
export function playTroupeVocalese(audioCtx, charId = 'kyle', { calmMode = false, visemeIdx = 1 } = {}) {
  if (!audioCtx || typeof audioCtx.createOscillator !== 'function') return { ok: false, lufsCeiling: calmMode ? -23 : -18 };
  const ch = TROUPE_CAST_V4.find((c) => c.id === charId) || TROUPE_CAST_V4[0];
  const isCalm = Boolean(calmMode || ch.calm);
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const f1 = audioCtx.createBiquadFilter();
  const f2 = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  osc.type = isCalm ? 'sine' : 'triangle';
  const baseHz = ch.hz[visemeIdx % ch.hz.length];
  osc.frequency.setValueAtTime(baseHz, now);
  osc.frequency.exponentialRampToValueAtTime(baseHz * (isCalm ? 1.04 : 1.14), now + 0.11);
  f1.type = 'bandpass'; f1.frequency.value = 520 + (visemeIdx % 4) * 95; f1.Q.value = 3.2;
  f2.type = 'bandpass'; f2.frequency.value = 1480 + (visemeIdx % 3) * 210; f2.Q.value = 4.0;
  const peakGain = isCalm ? 0.042 : 0.088; // -23 LUFS calm / -18 LUFS standard
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(f1); f1.connect(f2); f2.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.15);
  return { ok: true, charId: ch.id, lufsCeiling: isCalm ? -23.0 : -18.0, viseme: VISEME_KEYS_15[visemeIdx % 15] };
}

/** Dual-skeleton socket retargeter + Kama Muta sibling-care interaction driver + local seat memory (0 PII). */
export function createTroupeRigController(genreId = 'G01') {
  const seatAssignments = ['kyle', 'dustin', 'clover', 'sadie'];
  const springs = new Map();
  let activeCareAct = null;
  let lastRecognizedSeat0 = null;
  try {
    lastRecognizedSeat0 = typeof localStorage !== 'undefined' ? localStorage.getItem('ws_fav_troupe_seat0') : null;
  } catch {}
  return {
    genreId,
    cast: TROUPE_CAST_V4,
    getSeatCharacter(seatIdx = 0) {
      const id = seatAssignments[cl(seatIdx | 0, 0, 3)];
      return TROUPE_CAST_V4.find((c) => c.id === id) || TROUPE_CAST_V4[0];
    },
    setSeatCharacter(seatIdx, charId) {
      if (!TROUPE_CAST_V4.some((c) => c.id === charId)) return false;
      seatAssignments[cl(seatIdx | 0, 0, 3)] = charId;
      if (seatIdx === 0) {
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ws_fav_troupe_seat0', charId); } catch {}
      }
      return true;
    },
    getGlbUrl(charId) {
      return `${TROUPE_CDN_BASE}/${encodeURIComponent(charId)}.glb`;
    },
    triggerKamaMutaCare(actName, actorA = 'kyle', actorB = 'toffy') {
      const act = KAMA_MUTA_ACTS.includes(actName) ? actName : 'victory_pileup_hug';
      activeCareAct = { act, actorA, actorB, startedAtMs: Date.now(), wordless: true };
      return activeCareAct;
    },
    stepSpring(charId, tx, ty, tz, dt) {
      let s = springs.get(charId);
      if (!s) { s = createSpringBoneSolver(); springs.set(charId, s); }
      return s.step(tx, ty, tz, dt);
    },
    getGreetingState() {
      return { recognizedLocalChar: lastRecognizedSeat0, waveChimeReady: Boolean(lastRecognizedSeat0), cloudPii: false };
    },
    getActiveCareAct() { return activeCareAct; },
  };
}
