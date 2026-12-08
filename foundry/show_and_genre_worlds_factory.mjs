#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Gate #15 Flagship Show & Genre Worlds Factory
 *
 * Deterministically compiles 4 dual-target 3D worlds:
 *   - Self-contained WebGL2 / perspective-3D HTML5 (< 56 KB, 0 external URLs)
 *     into `site/frontier_showcase/<slug>.html`
 *   - Native Godot 4.4.1-stable 3D projects into
 *     `godot4_frontier_showcase/<slug>_gd4/`
 *   - Compact binary + CRC8 Loro `#room=` QR buzzer codec (<= 61 UTF-8 bytes)
 *     with commutative, associative, idempotent CRDT Lamport-register merge.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ARCADE_ROOT = resolve(__dirname, '..');
export const DEFAULT_WEB_OUT_DIR = join(ARCADE_ROOT, 'site', 'frontier_showcase');
export const DEFAULT_GODOT_OUT_DIR = join(ARCADE_ROOT, 'godot4_frontier_showcase');
export const MAX_WORLD_HTML_BYTES = 56 * 1024; // 57,344 bytes
export const MAX_LORO_ROOM_HASH_BYTES = 61;

export const WISHSHOW_ROUND_FORMATS = Object.freeze([
  'trivia_grid',
  'prize_wheel_ratchet',
  'lightning_buzzer_lockout',
  'family_consensus_survey',
  'price_estimate_slider',
  'charade_sketch_clue',
  'grand_finale_wager',
]);

export const OCULUS_15_VISEMES = Object.freeze([
  'sil', 'PP', 'FF', 'TH', 'DD',
  'kk', 'CH', 'SS', 'nn', 'RR',
  'aa', 'E', 'ih', 'oh', 'ou',
]);

export const PALEOPARK_DINOSAUR_GENERA = Object.freeze([
  'Tyrannosaurus',
  'Triceratops',
  'Velociraptor',
  'Brachiosaurus',
  'Stegosaurus',
  'Ankylosaurus',
  'Pteranodon',
]);

export const SHOW_AND_GENRE_WORLDS_MANIFEST = Object.freeze([
  Object.freeze({
    slug: 'wishshow_live_stage',
    godotSlug: 'wishshow_live_stage_gd4',
    webFile: 'wishshow_live_stage.html',
    title: 'WishShow Live Stage',
    subtitle: '3D TV Game Show & Living-Room Party Stage with 7 Round Formats, 24-Peg Ratchet Wheel & Zero-Server #room= QR Buzzer',
    accent: '#fbbf24',
    badge: '7 ROUNDS + #ROOM= QR',
    controls: '1-7: Switch Round | Space: Spin 24-Peg Wheel / Buzz | Q/W/E/R: Seat Buzzers | A/D: Adjust Slider/Wager',
    roundFormats: WISHSHOW_ROUND_FORMATS,
    wheelPegCount: 24,
    zeroServerSpec: Object.freeze({ centralBackendServers: 0, childSeatOpenSockets: 0, maxHashBytes: MAX_LORO_ROOM_HASH_BYTES }),
  }),
  Object.freeze({
    slug: 'episodic_cartoon_studio',
    godotSlug: 'episodic_cartoon_studio_gd4',
    webFile: 'episodic_cartoon_studio.html',
    title: 'Episodic Cartoon Studio',
    subtitle: 'Prompt-to-3D-Episode Studio with Branching inkjs Dialogue, 90s 15-Viseme Formant Voice, Metastream Cuts & Replay Export',
    accent: '#f472b6',
    badge: '90S 15-VISEME STUDIO',
    controls: '1-3: Branch Choice / Story Beat | Space: Play/Pause 90s Episode | C: Metastream Shot Cut | E: Export Replay JSON',
    episodeDurationSec: 90,
    visemes: OCULUS_15_VISEMES,
  }),
  Object.freeze({
    slug: 'snapbrick_starknights_coop',
    godotSlug: 'snapbrick_starknights_coop_gd4',
    webFile: 'snapbrick_starknights_coop.html',
    title: 'SnapBrick StarKnights Co-Op',
    subtitle: '2P Local Co-Op Snap-Block Action-Adventure with Rounded Peg-Pals, 3-Hit Energy-Foil Parries, Stud-Bridge Assembly & 12-FPS Brickfilm Mode',
    accent: '#38bdf8',
    badge: '2P CO-OP + 12-FPS MODE',
    controls: 'P1: WASD + Space (3-Hit Energy-Foil) + E (Stud-Bridge) | P2: Arrows + Enter | B: Toggle 12-FPS Brickfilm | X: Stud-Scatter Respawn',
    brickfilmFps: 12,
    brickfilmToggleKey: 'B',
  }),
  Object.freeze({
    slug: 'shiftmech_and_paleopark_sim',
    godotSlug: 'shiftmech_and_paleopark_sim_gd4',
    webFile: 'shiftmech_and_paleopark_sim.html',
    title: 'Shift-Mech & PaleoPark Sim',
    subtitle: 'Articulated Multi-Link URDF 24-Tick Shift-Mech (FABRIK Stride) + 7-Genus Scientific Dinosaur Sanctuary & Modular Paddock Sim',
    accent: '#34d399',
    badge: '24-TICK URDF + 7 GENERA',
    controls: 'WASD / Arrows: Drive/Stride Shift-Mech | T / Space: 24-Tick Vehicle<->Biped Fold | 1-7: Focus Genus | F: Botanical Feed | E: Place Paddock Beacon',
    foldTicks: 24,
    genera: PALEOPARK_DINOSAUR_GENERA,
  }),
]);

// ============================================================================
// Loro `#room=` Compact Binary + CRC8 QR Buzzer State Codec & CRDT Merge
// Layout (22 bytes binary -> 30 chars base64url -> 36 UTF-8 bytes "#room=..." <= 61 B):
//   [0..3]   uint32 BE roomId
//   [4]      uint8     roundIndex (0..6)
//   [5..8]   uint32 BE lamportClock
//   [9]      uint8     buzzerMask (8 seats)
//   [10]     uint8     winnerSeat (0..7 or 255)
//   [11..18] 4x uint16 BE scores[0..3]
//   [19..20] uint16 BE wager
//   [21]     uint8     crc8 (poly 0x07 over bytes 0..20)
// ============================================================================
const LORO_BINARY_LEN = 22;

export function computeCrc8(bytes, length = bytes.length) {
  let crc = 0x00;
  for (let i = 0; i < length; i++) {
    crc ^= bytes[i] & 0xff;
    for (let b = 0; b < 8; b++) {
      crc = (crc & 0x80) ? (((crc << 1) ^ 0x07) & 0xff) : ((crc << 1) & 0xff);
    }
  }
  return crc & 0xff;
}

function clampUint16(v) {
  const n = Math.floor(Number(v) || 0);
  if (n < 0) return 0;
  if (n > 0xffff) return 0xffff;
  return n;
}

function normalizeLoroRoomBuzzerState(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new TypeError('Loro room buzzer state must be an object');
  }
  const roomId = (Number(raw.roomId) >>> 0);
  const roundIndexRaw = Math.floor(Number(raw.roundIndex) || 0);
  const roundIndex = Math.max(0, Math.min(6, roundIndexRaw));
  const lamportClock = (Number(raw.lamportClock) >>> 0);
  const buzzerMask = (Number(raw.buzzerMask) & 0xff);
  const wsRaw = raw.winnerSeat === undefined || raw.winnerSeat === null ? 255 : Math.floor(Number(raw.winnerSeat));
  const winnerSeat = (wsRaw >= 0 && wsRaw <= 7) ? wsRaw : 255;
  const rawScores = Array.isArray(raw.scores) ? raw.scores : [0, 0, 0, 0];
  const scores = [
    clampUint16(rawScores[0]),
    clampUint16(rawScores[1]),
    clampUint16(rawScores[2]),
    clampUint16(rawScores[3]),
  ];
  const wager = clampUint16(raw.wager);
  return { roomId, roundIndex, lamportClock, buzzerMask, winnerSeat, scores, wager };
}

function serializeLoroRoomBuzzerBytes(norm) {
  const buf = new Uint8Array(LORO_BINARY_LEN);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, norm.roomId, false);
  dv.setUint8(4, norm.roundIndex);
  dv.setUint32(5, norm.lamportClock, false);
  dv.setUint8(9, norm.buzzerMask);
  dv.setUint8(10, norm.winnerSeat);
  for (let i = 0; i < 4; i++) {
    dv.setUint16(11 + i * 2, norm.scores[i], false);
  }
  dv.setUint16(19, norm.wager, false);
  buf[21] = computeCrc8(buf, 21);
  return buf;
}

export function encodeLoroRoomBuzzerHash(state) {
  const norm = normalizeLoroRoomBuzzerState(state);
  const bytes = serializeLoroRoomBuzzerBytes(norm);
  const b64url = Buffer.from(bytes).toString('base64url');
  const hash = `#room=${b64url}`;
  if (Buffer.byteLength(hash, 'utf8') > MAX_LORO_ROOM_HASH_BYTES) {
    throw new Error(`Encoded Loro room hash exceeded ${MAX_LORO_ROOM_HASH_BYTES} bytes`);
  }
  return hash;
}

export function decodeLoroRoomBuzzerHash(hashStr) {
  if (typeof hashStr !== 'string') {
    throw new TypeError('Loro room hash must be a string');
  }
  const trimmed = hashStr.trim();
  if (Buffer.byteLength(trimmed, 'utf8') > MAX_LORO_ROOM_HASH_BYTES) {
    throw new Error(`Loro room hash exceeds ${MAX_LORO_ROOM_HASH_BYTES} UTF-8 bytes`);
  }
  const body = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (!body.startsWith('room=')) {
    throw new Error('Loro room hash must begin with #room=');
  }
  const b64 = body.slice(5);
  if (!/^[A-Za-z0-9_-]+$/.test(b64)) {
    throw new Error('Loro room hash contains non-base64url characters');
  }
  const rawBuf = Buffer.from(b64, 'base64url');
  if (rawBuf.length !== LORO_BINARY_LEN) {
    throw new Error(`Loro room payload must be ${LORO_BINARY_LEN} bytes, got ${rawBuf.length}`);
  }
  const bytes = new Uint8Array(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength);
  const expectedCrc = computeCrc8(bytes, 21);
  const actualCrc = bytes[21];
  if (expectedCrc !== actualCrc) {
    throw new Error(`Loro room hash CRC8 mismatch (expected 0x${expectedCrc.toString(16)}, got 0x${actualCrc.toString(16)})`);
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const roomId = dv.getUint32(0, false);
  const roundIndex = dv.getUint8(4);
  if (roundIndex > 6) {
    throw new Error(`Invalid roundIndex ${roundIndex} (must be 0..6)`);
  }
  const lamportClock = dv.getUint32(5, false);
  const buzzerMask = dv.getUint8(9);
  const winnerSeat = dv.getUint8(10);
  if (winnerSeat > 7 && winnerSeat !== 255) {
    throw new Error(`Invalid winnerSeat ${winnerSeat} (must be 0..7 or 255)`);
  }
  const scores = [
    dv.getUint16(11, false),
    dv.getUint16(13, false),
    dv.getUint16(15, false),
    dv.getUint16(17, false),
  ];
  const wager = dv.getUint16(19, false);
  return {
    roomId,
    roundIndex,
    lamportClock,
    buzzerMask,
    winnerSeat,
    scores,
    wager,
    crc8: actualCrc,
  };
}

function compareLamportKey(a, b) {
  if (a.lamportClock !== b.lamportClock) return a.lamportClock > b.lamportClock ? 1 : -1;
  if (a.roundIndex !== b.roundIndex) return a.roundIndex > b.roundIndex ? 1 : -1;
  if (a.roomId !== b.roomId) return a.roomId > b.roomId ? 1 : -1;
  return 0;
}

/**
 * Join-semilattice CRDT Lamport-register merge:
 * Strictly commutative, associative, and idempotent across all valid states.
 */
export function mergeLoroRoomBuzzerStates(a, b) {
  const na = normalizeLoroRoomBuzzerState(a);
  const nb = normalizeLoroRoomBuzzerState(b);
  const cmp = compareLamportKey(na, nb);
  let merged;
  if (cmp > 0) {
    merged = { ...na, scores: [...na.scores] };
  } else if (cmp < 0) {
    merged = { ...nb, scores: [...nb.scores] };
  } else {
    merged = {
      roomId: na.roomId,
      roundIndex: na.roundIndex,
      lamportClock: na.lamportClock,
      buzzerMask: (na.buzzerMask | nb.buzzerMask) & 0xff,
      winnerSeat: Math.min(na.winnerSeat, nb.winnerSeat),
      scores: [
        Math.max(na.scores[0], nb.scores[0]),
        Math.max(na.scores[1], nb.scores[1]),
        Math.max(na.scores[2], nb.scores[2]),
        Math.max(na.scores[3], nb.scores[3]),
      ],
      wager: Math.max(na.wager, nb.wager),
    };
  }
  const bytes = serializeLoroRoomBuzzerBytes(merged);
  return { ...merged, crc8: bytes[21] };
}

// ============================================================================
// Shared Compact WebGL2 (#version 300 es) + Canvas2D Fallback 3D Engine + Foley
// ============================================================================
function buildSharedWebGl2Shell({ meta, extraCss = '', extraHtml = '', worldScript }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${meta.title} — Wishsmith Arcade</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100%;overflow:hidden;background:#080d1a;color:#f1f5f9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;user-select:none}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block}
#hud{position:fixed;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;pointer-events:none;z-index:10}
.card{background:rgba(10,16,32,.82);border:1px solid rgba(148,163,184,.28);border-radius:10px;padding:10px 14px;backdrop-filter:blur(6px);pointer-events:auto;max-width:480px}
.badge{display:inline-block;font-size:10px;font-weight:700;letter-spacing:.08em;padding:2px 7px;border-radius:999px;background:${meta.accent};color:#07101f;margin-bottom:4px}
h1{font-size:15px;font-weight:700;line-height:1.2}
.sub{font-size:11px;color:#cbd5e1;margin-top:2px;line-height:1.35}
.stats{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:#e2e8f0;margin-top:6px;line-height:1.45;white-space:pre-line}
.btn-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
button{background:rgba(30,41,59,.92);color:#f8fafc;border:1px solid rgba(148,163,184,.4);border-radius:6px;padding:4px 9px;font-size:11px;font-weight:600;cursor:pointer}
button:hover{border-color:${meta.accent};color:${meta.accent}}
button.active{background:${meta.accent};color:#07101f;border-color:${meta.accent}}
#hud-controls{position:fixed;bottom:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;z-index:10}
.ctrl-pill{background:rgba(10,16,32,.82);border:1px solid rgba(148,163,184,.25);border-radius:8px;padding:6px 12px;font-size:11px;color:#cbd5e1;pointer-events:auto}
${extraCss}
</style>
</head>
<body>
<canvas id="stage" width="960" height="540"></canvas>
<div id="hud" data-hud="true">
  <div class="card">
    <div class="badge">${meta.badge}</div>
    <h1>${meta.title}</h1>
    <div class="sub">${meta.subtitle}</div>
    <div id="hud-stats" class="stats">Initializing 3D stage...</div>
    <div id="hud-actions" class="btn-row"></div>
  </div>
  <div id="hud-right" class="card" style="min-width:220px">
    <div id="hud-side" class="stats">Ready</div>
    ${extraHtml}
  </div>
</div>
<div id="hud-controls">
  <div class="ctrl-pill">${meta.controls}</div>
  <div class="ctrl-pill" id="hud-perf">WebGL2 3D | 60 FPS</div>
</div>
<script>
"use strict";
(() => {
  const canvas = document.getElementById("stage");
  const statsEl = document.getElementById("hud-stats");
  const sideEl = document.getElementById("hud-side");
  const actionsEl = document.getElementById("hud-actions");
  const perfEl = document.getElementById("hud-perf");

  // --- Unified Keyboard Input ---
  const Keys = Object.create(null);
  const Just = Object.create(null);
  window.addEventListener("keydown", (e) => {
    if (!Keys[e.code]) Just[e.code] = true;
    Keys[e.code] = true;
    Foley.ensure();
  });
  window.addEventListener("keyup", (e) => { Keys[e.code] = false; });

  // --- Clean-Room Procedural WebAudio Foley & Formant Synth ---
  const Foley = {
    ctx: null,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { try { this.ctx = new AC(); } catch (_) {} }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    },
    tone(freq, dur, type = "triangle", gainVal = 0.12, slideTo = 0) {
      if (!this.ctx || this.ctx.state !== "running") return;
      try {
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(Math.max(45, Math.min(7500, freq)), t);
        if (slideTo > 0) o.frequency.exponentialRampToValueAtTime(Math.max(45, slideTo), t + dur);
        g.gain.setValueAtTime(gainVal, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(t); o.stop(t + dur + 0.015);
      } catch (_) {}
    },
    click(pitch = 920, vol = 0.14) {
      this.tone(pitch, 0.032, "square", vol, pitch * 0.45);
      this.tone(pitch * 1.9, 0.022, "sine", vol * 0.6, pitch * 1.1);
    },
    chime(root = 523.25) {
      this.tone(root, 0.22, "triangle", 0.11);
      this.tone(root * 1.25, 0.24, "sine", 0.09);
      this.tone(root * 1.5, 0.28, "sine", 0.07);
    },
    formant(f0, f1, f2, dur = 0.12, vol = 0.09) {
      if (!this.ctx || this.ctx.state !== "running") return;
      try {
        const t = this.ctx.currentTime;
        const src = this.ctx.createOscillator();
        src.type = "sawtooth";
        src.frequency.setValueAtTime(f0, t);
        const bp1 = this.ctx.createBiquadFilter();
        bp1.type = "bandpass"; bp1.frequency.setValueAtTime(f1, t); bp1.Q.value = 5.5;
        const bp2 = this.ctx.createBiquadFilter();
        bp2.type = "bandpass"; bp2.frequency.setValueAtTime(f2, t); bp2.Q.value = 6.5;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        src.connect(bp1); src.connect(bp2);
        bp1.connect(g); bp2.connect(g);
        g.connect(this.ctx.destination);
        src.start(t); src.stop(t + dur + 0.02);
      } catch (_) {}
    }
  };

  // --- Compact 3D Math ---
  function m4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function m4Persp(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov * 0.5), nf = 1 / (near - far);
    const o = new Float32Array(16);
    o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
    return o;
  }
  function m4LookAt(eye, tgt, up) {
    let zx = eye[0] - tgt[0], zy = eye[1] - tgt[1], zz = eye[2] - tgt[2];
    let rl = 1 / Math.max(1e-6, Math.hypot(zx, zy, zz)); zx *= rl; zy *= rl; zz *= rl;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    rl = 1 / Math.max(1e-6, Math.hypot(xx, xy, xz)); xx *= rl; xy *= rl; xz *= rl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }
  function m4Model(px, py, pz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);
    const m00 = cy * cz, m01 = cy * szr, m02 = -syr;
    const m10 = sxr * syr * cz - cx * szr, m11 = sxr * syr * szr + cx * cz, m12 = sxr * cy;
    const m20 = cx * syr * cz + sxr * szr, m21 = cx * syr * szr - sxr * cz, m22 = cx * cy;
    return new Float32Array([
      m00 * sx, m01 * sx, m02 * sx, 0,
      m10 * sy, m11 * sy, m12 * sy, 0,
      m20 * sz, m21 * sz, m22 * sz, 0,
      px, py, pz, 1
    ]);
  }

  // --- Procedural Unit Geometry Builders (Box, Cylinder, Sphere) ---
  function makeBoxGeo() {
    const p = [], n = [];
    const faces = [
      [[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],
      [[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],
      [[1,0,0],[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]],
      [[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]],
      [[0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],
      [[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]
    ];
    for (const [nr, v] of faces) {
      for (const idx of [0,1,2,0,2,3]) { p.push(...v[idx]); n.push(...nr); }
    }
    return { pos: new Float32Array(p), nor: new Float32Array(n), count: p.length / 3 };
  }
  function makeCylGeo(seg = 14) {
    const p = [], n = [];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const r = 0.5;
      p.push(c0*r,-.5,s0*r, c1*r,-.5,s1*r, c1*r,.5,s1*r, c0*r,-.5,s0*r, c1*r,.5,s1*r, c0*r,.5,s0*r);
      n.push(c0,0,s0, c1,0,s1, c1,0,s1, c0,0,s0, c1,0,s1, c0,0,s0);
      p.push(0,.5,0, c0*r,.5,s0*r, c1*r,.5,s1*r); n.push(0,1,0, 0,1,0, 0,1,0);
      p.push(0,-.5,0, c1*r,-.5,s1*r, c0*r,-.5,s0*r); n.push(0,-1,0, 0,-1,0, 0,-1,0);
    }
    return { pos: new Float32Array(p), nor: new Float32Array(n), count: p.length / 3 };
  }
  function makeSphereGeo(lat = 8, lon = 12) {
    const p = [], n = [];
    for (let y = 0; y < lat; y++) {
      const v0 = (y / lat) * Math.PI, v1 = ((y + 1) / lat) * Math.PI;
      for (let x = 0; x < lon; x++) {
        const u0 = (x / lon) * Math.PI * 2, u1 = ((x + 1) / lon) * Math.PI * 2;
        const pt = (v, u) => [Math.sin(v)*Math.cos(u)*0.5, Math.cos(v)*0.5, Math.sin(v)*Math.sin(u)*0.5];
        const a = pt(v0,u0), b = pt(v1,u0), c = pt(v1,u1), d = pt(v0,u1);
        for (const q of [a,b,c,a,c,d]) { p.push(...q); n.push(q[0]*2, q[1]*2, q[2]*2); }
      }
    }
    return { pos: new Float32Array(p), nor: new Float32Array(n), count: p.length / 3 };
  }

  // --- WebGL2 Renderer with Automatic Canvas2D 3D Fallback ---
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  const ctx2d = gl ? null : canvas.getContext("2d");
  const Gfx = { mode: gl ? "WebGL2" : "Canvas2D-3D", draws: [], cam: { eye: [0, 6, 12], tgt: [0, 1, 0], fov: 0.95 } };
  let prog = null, geos = null, uVP, uM, uCol, uEmit;

  if (gl) {
    const vs = \`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
uniform mat4 uVP;
uniform mat4 uM;
out vec3 vN;
out vec3 vW;
void main(){
  vec4 wp = uM * vec4(aPos, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(uM) * aNor);
  gl_Position = uVP * wp;
}\`;
    const fs = \`#version 300 es
precision highp float;
in vec3 vN;
in vec3 vW;
uniform vec3 uCol;
uniform float uEmit;
out vec4 fragColor;
void main(){
  vec3 N = normalize(vN);
  vec3 L = normalize(vec3(0.55, 0.85, 0.48));
  float ndl = max(dot(N, L), 0.0);
  float hemi = 0.5 + 0.5 * N.y;
  vec3 lit = uCol * (0.28 + 0.34 * hemi + 0.58 * ndl) + uCol * uEmit;
  float fog = clamp((length(vW) - 24.0) / 55.0, 0.0, 0.65);
  vec3 col = mix(lit, vec3(0.04, 0.07, 0.14), fog);
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}\`;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      return sh;
    };
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    uVP = gl.getUniformLocation(prog, "uVP");
    uM = gl.getUniformLocation(prog, "uM");
    uCol = gl.getUniformLocation(prog, "uCol");
    uEmit = gl.getUniformLocation(prog, "uEmit");

    const upload = (g) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const bp = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, g.pos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      const bn = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, g.nor, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      return { vao, count: g.count };
    };
    geos = { box: upload(makeBoxGeo()), cyl: upload(makeCylGeo()), sph: upload(makeSphereGeo()) };
    gl.enable(gl.DEPTH_TEST);
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.floor(window.innerWidth * dpr));
    const h = Math.max(200, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  window.addEventListener("resize", resize);
  resize();

  function clearDraws() { Gfx.draws.length = 0; }
  function drawShape(kind, px, py, pz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, emit = 0) {
    Gfx.draws.push({ kind, px, py, pz, sx, sy, sz, col, rx, ry, rz, emit });
  }
  function renderFrame(bg = [0.04, 0.07, 0.14]) {
    const w = canvas.width, h = canvas.height;
    const aspect = w / Math.max(1, h);
    const vp = m4Mul(m4Persp(Gfx.cam.fov, aspect, 0.15, 140), m4LookAt(Gfx.cam.eye, Gfx.cam.tgt, [0, 1, 0]));
    if (gl && prog) {
      gl.viewport(0, 0, w, h);
      gl.clearColor(bg[0], bg[1], bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(uVP, false, vp);
      for (let i = 0; i < Gfx.draws.length; i++) {
        const d = Gfx.draws[i];
        const g = geos[d.kind] || geos.box;
        gl.bindVertexArray(g.vao);
        gl.uniformMatrix4fv(uM, false, m4Model(d.px, d.py, d.pz, d.rx, d.ry, d.rz, d.sx, d.sy, d.sz));
        gl.uniform3f(uCol, d.col[0], d.col[1], d.col[2]);
        gl.uniform1f(uEmit, d.emit);
        gl.drawArrays(gl.TRIANGLES, 0, g.count);
      }
    } else if (ctx2d) {
      ctx2d.fillStyle = \`rgb(\${(bg[0]*255)|0},\${(bg[1]*255)|0},\${(bg[2]*255)|0})\`;
      ctx2d.fillRect(0, 0, w, h);
      const projected = [];
      for (const d of Gfx.draws) {
        const x = d.px, y = d.py, z = d.pz;
        const cx = vp[0]*x + vp[4]*y + vp[8]*z + vp[12];
        const cy = vp[1]*x + vp[5]*y + vp[9]*z + vp[13];
        const cw = vp[3]*x + vp[7]*y + vp[11]*z + vp[15];
        if (cw <= 0.2) continue;
        projected.push({ sx: (cx / cw * 0.5 + 0.5) * w, sy: (0.5 - cy / cw * 0.5) * h, r: Math.max(4, (Math.max(d.sx, d.sy, d.sz) * h * 0.45) / cw), cw, d });
      }
      projected.sort((a, b) => b.cw - a.cw);
      for (const p of projected) {
        const c = p.d.col;
        ctx2d.fillStyle = \`rgb(\${Math.min(255,(c[0]*255)|0)},\${Math.min(255,(c[1]*255)|0)},\${Math.min(255,(c[2]*255)|0)})\`;
        if (p.d.kind === "sph") {
          ctx2d.beginPath(); ctx2d.arc(p.sx, p.sy, p.r * 0.6, 0, Math.PI * 2); ctx2d.fill();
        } else {
          ctx2d.fillRect(p.sx - p.r * 0.5, p.sy - p.r * 0.5, p.r, p.r * (p.d.sy / Math.max(0.2, p.d.sx)));
        }
      }
    }
  }

  function clearJust() { for (const k in Just) Just[k] = false; }

  // === WORLD-SPECIFIC SIMULATION & RENDER ===
${worldScript}
})();
</script>
</body>
</html>
`;
}

// ============================================================================
// WORLD 1 WEBGL2: wishshow_live_stage
// ============================================================================
function buildWishShowWebHtml(meta) {
  const extraHtml = `<canvas id="qr-canvas" width="126" height="126" style="margin-top:8px;border-radius:6px;background:#fff;display:block"></canvas>`;
  const worldScript = `
  const ROUNDS = ${JSON.stringify(WISHSHOW_ROUND_FORMATS)};
  const PEG_COUNT = 24;
  const WHEEL_PRIZES = [100,250,500,150,750,200,1000,300,400,150,600,250,900,200,350,500,150,800,300,450,200,1200,250,500];
  const qrCanvas = document.getElementById("qr-canvas");
  const qrCtx = qrCanvas ? qrCanvas.getContext("2d") : null;

  // Compact binary + CRC8 Loro #room= hash codec (<= 61 bytes, zero servers, zero child sockets)
  function crc8(bytes, len) {
    let c = 0;
    for (let i = 0; i < len; i++) {
      c ^= bytes[i] & 0xff;
      for (let b = 0; b < 8; b++) c = (c & 0x80) ? (((c << 1) ^ 0x07) & 0xff) : ((c << 1) & 0xff);
    }
    return c & 0xff;
  }
  function encodeRoomHash(st) {
    const b = new Uint8Array(22), dv = new DataView(b.buffer);
    dv.setUint32(0, st.roomId >>> 0, false);
    dv.setUint8(4, Math.max(0, Math.min(6, st.roundIndex | 0)));
    dv.setUint32(5, st.lamportClock >>> 0, false);
    dv.setUint8(9, st.buzzerMask & 0xff);
    dv.setUint8(10, st.winnerSeat <= 7 ? st.winnerSeat : 255);
    for (let i = 0; i < 4; i++) dv.setUint16(11 + i * 2, Math.max(0, Math.min(65535, st.scores[i] | 0)), false);
    dv.setUint16(19, Math.max(0, Math.min(65535, st.wager | 0)), false);
    b[21] = crc8(b, 21);
    let bin = "";
    for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
    return "#room=" + btoa(bin).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
  }
  function drawQrMatrix(hashStr) {
    if (!qrCtx) return;
    const N = 21, cell = 6;
    qrCtx.fillStyle = "#ffffff"; qrCtx.fillRect(0, 0, N * cell, N * cell);
    const finder = (ox, oy) => {
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
        const border = x === 0 || y === 0 || x === 6 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (border || inner) { qrCtx.fillStyle = "#0f172a"; qrCtx.fillRect((ox+x)*cell, (oy+y)*cell, cell, cell); }
      }
    };
    finder(0, 0); finder(14, 0); finder(0, 14);
    let h = 2166136261 >>> 0;
    for (let i = 0; i < hashStr.length; i++) { h ^= hashStr.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    qrCtx.fillStyle = "#0f172a";
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if ((x < 8 && y < 8) || (x >= 13 && y < 8) || (x < 8 && y >= 13)) continue;
      h = (Math.imul(h ^ (x * 31 + y * 17), 16777619) >>> 0);
      if ((h & 1) === 1) qrCtx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  const state = {
    roomId: 0x57534801,
    roundIndex: 1,
    lamportClock: 1,
    buzzerMask: 0,
    winnerSeat: 255,
    scores: [300, 450, 200, 350],
    wager: 250,
    wheelAngle: 0,
    wheelVel: 5.2,
    lastPeg: 0,
    pegClicks: 0,
    sliderPrice: 420,
    surveyRevealed: 2,
    clueStroke: 0,
    time: 0,
    tick: 0,
    roomHash: ""
  };

  function syncRoomHash() {
    state.roomHash = encodeRoomHash(state);
    drawQrMatrix(state.roomHash);
    try { history.replaceState(null, "", state.roomHash); } catch (_) {}
  }
  function triggerBuzz(seat) {
    state.lamportClock++;
    state.buzzerMask |= (1 << seat);
    if (state.winnerSeat === 255) {
      state.winnerSeat = seat;
      state.scores[seat % 4] = Math.min(65535, state.scores[seat % 4] + 150);
      Foley.chime(440 + seat * 65);
    } else {
      Foley.click(620 + seat * 40, 0.08);
    }
    syncRoomHash();
  }
  function spinWheel() {
    state.wheelVel = 9.5 + ((state.lamportClock * 1.37) % 4.5);
    state.lamportClock++;
    state.buzzerMask = 0;
    state.winnerSeat = 255;
    Foley.click(1200, 0.14);
    syncRoomHash();
  }

  // Round switcher buttons
  ROUNDS.forEach((name, idx) => {
    const b = document.createElement("button");
    b.textContent = (idx + 1) + ":" + name.split("_")[0];
    b.onclick = () => { state.roundIndex = idx; state.lamportClock++; state.buzzerMask = 0; state.winnerSeat = 255; Foley.chime(392 + idx * 45); syncRoomHash(); };
    actionsEl.appendChild(b);
  });
  const spinBtn = document.createElement("button");
  spinBtn.textContent = "Spin 24-Peg Wheel";
  spinBtn.onclick = spinWheel;
  actionsEl.appendChild(spinBtn);
  syncRoomHash();

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    state.time += dt;
    state.tick++;

    for (let i = 0; i < 7; i++) {
      if (Just["Digit" + (i + 1)]) { state.roundIndex = i; state.lamportClock++; state.buzzerMask = 0; state.winnerSeat = 255; Foley.chime(392 + i * 45); syncRoomHash(); }
    }
    if (Just["Space"]) {
      if (state.roundIndex === 1) spinWheel();
      else triggerBuzz(state.tick % 4);
    }
    if (Just["KeyQ"]) triggerBuzz(0);
    if (Just["KeyW"]) triggerBuzz(1);
    if (Just["KeyE"]) triggerBuzz(2);
    if (Just["KeyR"]) triggerBuzz(3);
    if (Keys["KeyA"] || Keys["ArrowLeft"]) { state.sliderPrice = Math.max(50, state.sliderPrice - 180 * dt); state.wager = Math.max(50, state.wager - Math.round(140 * dt)); }
    if (Keys["KeyD"] || Keys["ArrowRight"]) { state.sliderPrice = Math.min(999, state.sliderPrice + 180 * dt); state.wager = Math.min(2000, state.wager + Math.round(140 * dt)); }

    // 24-peg ratcheting wheel physics + modal peg click foley
    if (state.wheelVel > 0.02) {
      state.wheelAngle += state.wheelVel * dt;
      state.wheelVel *= Math.exp(-0.52 * dt);
      const peg = Math.floor((state.wheelAngle / (Math.PI * 2)) * PEG_COUNT) % PEG_COUNT;
      if (peg !== state.lastPeg) {
        state.lastPeg = peg;
        state.pegClicks++;
        Foley.click(860 + (peg % 4) * 95, Math.min(0.15, 0.05 + state.wheelVel * 0.01));
      }
      if (state.wheelVel <= 0.06) {
        state.wheelVel = 0;
        const prize = WHEEL_PRIZES[((state.lastPeg % PEG_COUNT) + PEG_COUNT) % PEG_COUNT];
        const seat = state.winnerSeat <= 3 ? state.winnerSeat : (state.lamportClock % 4);
        state.scores[seat] = Math.min(65535, state.scores[seat] + prize);
        state.lamportClock++;
        Foley.chime(659.25);
        syncRoomHash();
      }
    }

    // --- 3D Stage Scene ---
    clearDraws();
    Gfx.cam.eye = [Math.sin(state.time * 0.25) * 2.2, 5.4, 13.8];
    Gfx.cam.tgt = [0, 2.2, 0];

    // 0.75m-snapped studio deck
    drawShape("box", 0, -0.375, 0, 21.0, 0.75, 13.5, [0.11, 0.14, 0.24]);
    drawShape("box", 0, 0.05, 0, 15.0, 0.12, 9.0, [0.18, 0.22, 0.36]);
    // Curved studio backdrop arches
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.28;
      drawShape("box", Math.sin(a) * 8.5, 3.6, -5.2 + (1 - Math.cos(a)) * 3.0, 2.1, 6.8, 0.35, [0.14 + Math.abs(i)*0.03, 0.18, 0.38], 0, -a, 0, 0.12);
    }

    // 24-Peg Ratcheting Prize Wheel (center stage)
    const wx = 0, wy = 3.1, wz = -1.6;
    drawShape("cyl", wx, wy, wz, 4.6, 0.32, 4.6, [0.16, 0.2, 0.32], Math.PI * 0.5, 0, state.wheelAngle);
    for (let p = 0; p < PEG_COUNT; p++) {
      const ang = state.wheelAngle + (p / PEG_COUNT) * Math.PI * 2;
      const sx = wx + Math.cos(ang) * 1.78, sy = wy + Math.sin(ang) * 1.78;
      const hue = p % 4 === 0 ? [0.98, 0.76, 0.18] : p % 4 === 1 ? [0.22, 0.76, 0.96] : p % 4 === 2 ? [0.95, 0.38, 0.58] : [0.24, 0.85, 0.58];
      drawShape("box", sx, sy, wz + 0.18, 0.42, 0.24, 0.14, hue, 0, 0, ang, 0.16);
      drawShape("cyl", wx + Math.cos(ang) * 2.18, wy + Math.sin(ang) * 2.18, wz + 0.24, 0.09, 0.22, 0.09, [0.96, 0.92, 0.72], Math.PI * 0.5, 0, 0, 0.2);
    }
    // Ratchet flapper pin at 12 o'clock
    const flapKick = state.wheelVel > 0.05 ? Math.sin(state.wheelAngle * PEG_COUNT) * 0.35 : 0;
    drawShape("box", wx, wy + 2.48, wz + 0.28, 0.18, 0.55, 0.18, [1.0, 0.28, 0.28], 0, 0, flapKick, 0.3);

    // 4 Contestant Podiums + Buzzer Lamps
    const podiumCols = [[0.22,0.78,0.98],[0.98,0.75,0.2],[0.96,0.4,0.68],[0.26,0.88,0.58]];
    for (let s = 0; s < 4; s++) {
      const px = -4.5 + s * 3.0, pz = 2.8;
      const lit = ((state.buzzerMask >> s) & 1) === 1;
      const win = state.winnerSeat === s;
      drawShape("box", px, 0.9, pz, 1.5, 1.8, 1.05, [0.16, 0.22, 0.35]);
      drawShape("box", px, 1.85, pz, 1.62, 0.16, 1.15, podiumCols[s], 0, 0, 0, win ? 0.55 : lit ? 0.28 : 0.05);
      // Contestant rounded avatar behind podium
      drawShape("sph", px, 2.55 + (win ? Math.abs(Math.sin(state.time * 8)) * 0.35 : 0), pz - 0.55, 0.65, 0.65, 0.65, podiumCols[s], 0, 0, 0, win ? 0.3 : 0.05);
      // Score riser pillar
      const hScore = Math.max(0.25, Math.min(2.6, state.scores[s] / 600));
      drawShape("box", px, hScore * 0.5, pz + 0.75, 0.45, hScore, 0.3, podiumCols[s], 0, 0, 0, 0.2);
    }

    // Round-format stage prop indicator (3x4 Trivia Grid / Survey Bars / Price Pedestal)
    if (state.roundIndex === 0) {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        drawShape("box", -3.9 + c * 2.6, 5.2 - r * 0.85, -3.6, 2.2, 0.68, 0.18, [0.15, 0.45, 0.95], 0, 0, 0, 0.25);
      }
    } else if (state.roundIndex === 3) {
      for (let k = 0; k < 5; k++) {
        drawShape("box", 0, 4.9 - k * 0.55, -3.5, 4.2, 0.42, 0.18, k < state.surveyRevealed ? [0.22, 0.86, 0.56] : [0.22, 0.26, 0.38], 0, 0, 0, 0.2);
      }
    } else if (state.roundIndex === 4) {
      drawShape("cyl", 0, 0.75, 0.4, 2.2, 0.4, 2.2, [0.95, 0.76, 0.2], 0, state.time, 0, 0.22);
      drawShape("box", 0, 1.5, 0.4, 1.1, 1.1, 1.1, [0.3, 0.85, 0.98], 0, state.time * 1.4, 0, 0.18);
    }

    renderFrame([0.04, 0.06, 0.15]);

    const fmt = ROUNDS[state.roundIndex];
    statsEl.textContent =
      "Round [" + (state.roundIndex + 1) + "/7]: " + fmt +
      "\\n24-Peg Wheel: clicks=" + state.pegClicks + " | prize=" + WHEEL_PRIZES[((state.lastPeg % 24) + 24) % 24] +
      "\\nScores P1-P4: " + state.scores.join(" / ") + " | Wager: " + state.wager +
      "\\nBuzzer Mask: 0b" + state.buzzerMask.toString(2).padStart(8, "0") + " | Winner Seat: " + (state.winnerSeat === 255 ? "OPEN" : "Seat " + state.winnerSeat);
    sideEl.textContent =
      "Loro #room= QR Buzzer\\n" +
      state.roomHash + " (" + state.roomHash.length + " B <= 61 B)\\n" +
      "Lamport Clock: " + state.lamportClock + "\\n" +
      "0 central servers | 0 child sockets";
    perfEl.textContent = Gfx.mode + " 3D | Tick " + state.tick + " | Round " + fmt;

    window.__wishState = { slug: "${meta.slug}", tick: state.tick, roundFormat: fmt, pegClicks: state.pegClicks, roomHash: state.roomHash, roomHashBytes: state.roomHash.length, lamportClock: state.lamportClock };
    clearJust();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
`;
  return buildSharedWebGl2Shell({ meta, extraHtml, worldScript });
}

// ============================================================================
// WORLD 2 WEBGL2: episodic_cartoon_studio
// ============================================================================
function buildEpisodicCartoonWebHtml(meta) {
  const worldScript = `
  const VISEMES = ${JSON.stringify(OCULUS_15_VISEMES)};
  const VISEME_FORMANTS = {
    sil:[0,0,0,0.04,0.2], PP:[190,320,1050,0.06,0.1], FF:[210,410,1680,0.14,0.25], TH:[205,430,1850,0.18,0.3],
    DD:[215,380,1750,0.22,0.35], kk:[195,460,1520,0.26,0.4], CH:[230,420,2180,0.2,0.55], SS:[240,390,2450,0.16,0.25],
    nn:[190,350,1450,0.22,0.3], RR:[185,480,1320,0.28,0.6], aa:[180,730,1090,0.78,0.55], E:[205,530,1840,0.58,0.3],
    ih:[220,390,1990,0.42,0.25], oh:[175,570,840,0.64,0.85], ou:[170,300,870,0.48,0.95]
  };
  const SHOTS = ["WIDE_ESTABLISH", "CLOSE_NOVA", "CLOSE_PIP", "OVER_SHOULDER", "TWO_SHOT", "GIZMO_REACTION"];

  // Branching inkjs-style script compiler -> deterministic 90-second episode
  const INK_BRANCHES = [
    {
      id: "starlight_bakery",
      title: "Branch 1: Starlight Bakery Mystery",
      knots: [
        { speaker: 0, shot: 0, text: "Captain Nova checks the floating oven timer!", foley: "chime" },
        { speaker: 1, shot: 2, text: "Professor Pip spots crumbs drifting toward the cupola.", foley: "click" },
        { speaker: 2, shot: 5, text: "Gizmo Bot beeps joyfully with cinnamon radar!", foley: "chime" },
        { speaker: 0, shot: 1, text: "Together we bake a gravity-proof comet pie!", foley: "chime" }
      ]
    },
    {
      id: "cloud_orchestra",
      title: "Branch 2: Cloud-Top Brass Orchestra",
      knots: [
        { speaker: 1, shot: 0, text: "Professor Pip tunes the cumulus marimba.", foley: "chime" },
        { speaker: 0, shot: 1, text: "Captain Nova conducts a rainbow brass fanfare!", foley: "chime" },
        { speaker: 2, shot: 4, text: "Gizmo Bot drums on thunder-cushions in four-four!", foley: "click" },
        { speaker: 1, shot: 3, text: "The whole sky valley applauds in harmony!", foley: "chime" }
      ]
    },
    {
      id: "clockwork_garden",
      title: "Branch 3: Clockwork Botanical Garden",
      knots: [
        { speaker: 2, shot: 0, text: "Gizmo Bot waters singing sunflowers at dawn.", foley: "click" },
        { speaker: 0, shot: 3, text: "Captain Nova opens the glass prism skylight.", foley: "chime" },
        { speaker: 1, shot: 2, text: "Professor Pip records every petal melody!", foley: "chime" },
        { speaker: 0, shot: 4, text: "And that wraps our ninety-second studio episode!", foley: "chime" }
      ]
    }
  ];

  function textToVisemeTrack(text) {
    const out = [];
    const upper = text.toUpperCase();
    for (let i = 0; i < upper.length; i++) {
      const ch = upper[i];
      if (ch === " ") out.push("sil");
      else if ("PBM".includes(ch)) out.push("PP");
      else if ("FV".includes(ch)) out.push("FF");
      else if ("TD".includes(ch)) out.push("DD");
      else if ("KGQ".includes(ch)) out.push("kk");
      else if ("SZ".includes(ch)) out.push("SS");
      else if ("NR".includes(ch)) out.push(ch === "R" ? "RR" : "nn");
      else if (ch === "A") out.push("aa");
      else if (ch === "E") out.push("E");
      else if (ch === "I" || ch === "Y") out.push("ih");
      else if (ch === "O") out.push("oh");
      else if (ch === "U" || ch === "W") out.push("ou");
      else if (ch === "C" || ch === "J") out.push("CH");
      else out.push("TH");
    }
    return out;
  }

  function compileEpisode90s(branchIdx) {
    const br = INK_BRANCHES[branchIdx % INK_BRANCHES.length];
    const clips = [];
    const beatDur = 90.0 / 12; // 12 beats x 7.5s = exact 90.0s episode
    for (let i = 0; i < 12; i++) {
      const k = br.knots[i % br.knots.length];
      const visemes = textToVisemeTrack(k.text);
      clips.push({
        index: i,
        tStart: i * beatDur,
        tEnd: (i + 1) * beatDur,
        speaker: k.speaker,
        shot: SHOTS[(k.shot + i) % SHOTS.length],
        text: k.text,
        foley: k.foley,
        visemes
      });
    }
    return { schema: "wishsmith.episode_replay/1", branchId: br.id, title: br.title, durationSec: 90, clips };
  }

  const st = {
    branchIdx: 0,
    episode: compileEpisode90s(0),
    playing: true,
    epTime: 0,
    manualShotOffset: 0,
    lastVisemeStep: -1,
    lastClipIdx: -1,
    exportCount: 0,
    lastExportHash: "none",
    tick: 0
  };

  function exportReplayJson() {
    const json = JSON.stringify(st.episode);
    let h = 2166136261 >>> 0;
    for (let i = 0; i < json.length; i++) { h ^= json.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    st.exportCount++;
    st.lastExportHash = h.toString(16).padStart(8, "0");
    Foley.chime(784);
  }

  INK_BRANCHES.forEach((br, idx) => {
    const b = document.createElement("button");
    b.textContent = "Branch " + (idx + 1);
    b.onclick = () => { st.branchIdx = idx; st.episode = compileEpisode90s(idx); st.epTime = 0; st.lastClipIdx = -1; Foley.chime(440 + idx * 80); };
    actionsEl.appendChild(b);
  });
  const expBtn = document.createElement("button");
  expBtn.textContent = "Export 90s Replay";
  expBtn.onclick = exportReplayJson;
  actionsEl.appendChild(expBtn);

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    st.tick++;

    for (let i = 0; i < 3; i++) {
      if (Just["Digit" + (i + 1)]) { st.branchIdx = i; st.episode = compileEpisode90s(i); st.epTime = 0; st.lastClipIdx = -1; Foley.chime(440 + i * 80); }
    }
    if (Just["Space"]) st.playing = !st.playing;
    if (Just["KeyC"]) { st.manualShotOffset = (st.manualShotOffset + 1) % SHOTS.length; Foley.click(980, 0.1); }
    if (Just["KeyE"]) exportReplayJson();

    if (st.playing) {
      st.epTime = (st.epTime + dt) % st.episode.durationSec;
    }

    const clipIdx = Math.min(st.episode.clips.length - 1, Math.floor((st.epTime / st.episode.durationSec) * st.episode.clips.length));
    const clip = st.episode.clips[clipIdx];
    const localU = (st.epTime - clip.tStart) / Math.max(0.001, clip.tEnd - clip.tStart);
    const vStep = Math.min(clip.visemes.length - 1, Math.floor(localU * clip.visemes.length));
    const curViseme = clip.visemes[vStep] || "sil";
    const vf = VISEME_FORMANTS[curViseme] || VISEME_FORMANTS.sil;

    if (clipIdx !== st.lastClipIdx) {
      st.lastClipIdx = clipIdx;
      if (clip.foley === "chime") Foley.chime(480 + clip.speaker * 110);
      else Foley.click(940, 0.12);
    }
    const globalVStep = clipIdx * 1000 + vStep;
    if (globalVStep !== st.lastVisemeStep && st.playing) {
      st.lastVisemeStep = globalVStep;
      if (vf[0] > 0 && (vStep % 2 === 0)) {
        const pitch = vf[0] * (clip.speaker === 0 ? 1.05 : clip.speaker === 1 ? 0.86 : 1.32);
        Foley.formant(pitch, vf[1], vf[2], 0.11, 0.065);
      }
    }

    // Metastream Shot-Reverse-Shot Camera Director
    const activeShot = SHOTS[(SHOTS.indexOf(clip.shot) + st.manualShotOffset) % SHOTS.length];
    const actorPos = [[-2.6, 0, 0.2], [2.6, 0, 0.2], [0.0, 0, -1.8]];
    if (activeShot === "WIDE_ESTABLISH") { Gfx.cam.eye = [0, 4.4, 11.2]; Gfx.cam.tgt = [0, 1.7, -0.4]; }
    else if (activeShot === "CLOSE_NOVA") { Gfx.cam.eye = [-0.5, 2.3, 4.1]; Gfx.cam.tgt = [-2.6, 1.9, 0.2]; }
    else if (activeShot === "CLOSE_PIP") { Gfx.cam.eye = [0.5, 2.3, 4.1]; Gfx.cam.tgt = [2.6, 1.9, 0.2]; }
    else if (activeShot === "OVER_SHOULDER") { Gfx.cam.eye = [-4.2, 2.6, 2.5]; Gfx.cam.tgt = [2.2, 1.8, 0.0]; }
    else if (activeShot === "TWO_SHOT") { Gfx.cam.eye = [0, 2.7, 7.4]; Gfx.cam.tgt = [0, 1.7, 0.2]; }
    else { Gfx.cam.eye = [1.8, 2.2, 2.8]; Gfx.cam.tgt = [0, 1.5, -1.8]; }

    // --- 3D Cartoon Soundstage Scene ---
    clearDraws();
    // 0.75m-snapped stage floor & backdrop
    drawShape("box", 0, -0.375, 0, 18.0, 0.75, 13.5, [0.14, 0.12, 0.22]);
    drawShape("box", 0, 3.6, -5.5, 16.5, 7.2, 0.4, [0.18, 0.24, 0.42]);
    // Studio rig truss & key spotlights
    drawShape("box", 0, 6.2, -1.0, 11.0, 0.22, 0.22, [0.32, 0.36, 0.48]);
    for (let l = -1; l <= 1; l++) {
      drawShape("cyl", l * 3.6, 5.75, -1.0, 0.55, 0.65, 0.55, [0.98, 0.88, 0.45], 0.35, 0, 0, 0.55);
    }

    // 3 Expressive Actors with Real-Time 15-Viseme Jaw/Lip Tracking
    const actorCols = [[0.24, 0.78, 0.98], [0.96, 0.44, 0.68], [0.98, 0.82, 0.24]];
    for (let a = 0; a < 3; a++) {
      const p = actorPos[a];
      const speaking = a === clip.speaker;
      const jawOpen = speaking ? vf[3] : 0.04;
      const lipRound = speaking ? vf[4] : 0.2;
      const bob = speaking ? Math.abs(Math.sin(st.epTime * 7.5)) * 0.18 : Math.sin(st.epTime * 2 + a) * 0.04;
      const yaw = a === 0 ? 0.42 : a === 1 ? -0.42 : Math.sin(st.epTime) * 0.25;
      // Torso
      drawShape("cyl", p[0], 0.95 + bob, p[2], 0.95, 1.35, 0.85, actorCols[a], 0, yaw, 0, speaking ? 0.18 : 0.04);
      // Head
      drawShape("sph", p[0], 2.05 + bob, p[2], 0.92, 0.92, 0.92, [0.96, 0.88, 0.78], 0, yaw, 0, 0.06);
      // Visor / Expressive eyes
      drawShape("box", p[0] + Math.sin(yaw)*0.42, 2.18 + bob, p[2] + Math.cos(yaw)*0.42, 0.52, 0.18, 0.14, [0.1, 0.14, 0.26], 0, yaw, 0, 0.12);
      // Viseme articulated mouth/jaw
      const mouthW = 0.36 - lipRound * 0.14;
      const mouthH = 0.07 + jawOpen * 0.28;
      drawShape("box", p[0] + Math.sin(yaw)*0.45, 1.84 + bob - jawOpen * 0.08, p[2] + Math.cos(yaw)*0.45, mouthW, mouthH, 0.12, [0.88, 0.22, 0.34], 0, yaw, 0, speaking ? 0.35 : 0.05);
      // Expressive gesture hands
      drawShape("sph", p[0] - 0.72, 1.15 + bob + (speaking ? Math.sin(st.epTime * 9) * 0.25 : 0), p[2] + 0.25, 0.32, 0.32, 0.32, actorCols[a]);
      drawShape("sph", p[0] + 0.72, 1.15 + bob + (speaking ? Math.cos(st.epTime * 9) * 0.25 : 0), p[2] + 0.25, 0.32, 0.32, 0.32, actorCols[a]);
    }

    renderFrame([0.06, 0.05, 0.13]);

    const speakerName = ["Captain Nova", "Professor Pip", "Gizmo Bot"][clip.speaker];
    statsEl.textContent =
      st.episode.title +
      "\\nTimeline: " + st.epTime.toFixed(1) + "s / 90.0s (Beat " + (clipIdx + 1) + "/12)" +
      "\\nMetastream Camera: " + activeShot + " | Speaker: " + speakerName +
      "\\nOculus Viseme [" + (VISEMES.indexOf(curViseme) + 1) + "/15]: " + curViseme + " (jaw=" + vf[3].toFixed(2) + ", round=" + vf[4].toFixed(2) + ")";
    sideEl.textContent =
      "Dialogue Caption:\\n\\"" + clip.text + "\\"\\n\\n" +
      "Replay Exports: " + st.exportCount + " | Hash: " + st.lastExportHash;
    perfEl.textContent = Gfx.mode + " 3D | " + activeShot + " | Viseme " + curViseme;

    window.__wishState = { slug: "${meta.slug}", tick: st.tick, epTime: Number(st.epTime.toFixed(2)), durationSec: 90, shot: activeShot, viseme: curViseme, visemeCount: VISEMES.length };
    clearJust();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
`;
  return buildSharedWebGl2Shell({ meta, worldScript });
}

// ============================================================================
// WORLD 3 WEBGL2: snapbrick_starknights_coop
// ============================================================================
function buildSnapBrickCoopWebHtml(meta) {
  const worldScript = `
  const st = {
    time: 0,
    tick: 0,
    brickfilm12Fps: false,
    p1: { x: -2.25, y: 0.75, z: 1.5, yaw: 0, combo: 0, swingT: 0, parryCount: 0, studs: 12 },
    p2: { x: -2.25, y: 0.75, z: -1.5, yaw: 0, combo: 0, swingT: 0, parryCount: 0, studs: 12 },
    bridgeProgress: 0.2,
    bridgeBlocks: 8,
    scatterStuds: [],
    respawns: 0,
    probeAngle: 0,
    probeHp: 6
  };

  function spawnStudScatter(ox, oy, oz) {
    st.respawns++;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      st.scatterStuds.push({
        x: ox, y: oy + 0.5, z: oz,
        vx: Math.cos(a) * (3.2 + (i % 3) * 0.9),
        vy: 4.5 + (i % 2) * 1.5,
        vz: Math.sin(a) * (3.2 + (i % 3) * 0.9),
        col: i % 2 === 0 ? [0.98, 0.82, 0.2] : [0.35, 0.84, 0.98]
      });
    }
    Foley.click(620, 0.14);
    Foley.chime(330);
  }

  function swingFoil(p, pitchBase) {
    p.combo = (p.combo % 3) + 1;
    p.swingT = 0.28;
    const probeX = 4.5 + Math.cos(st.probeAngle) * 1.4;
    const probeZ = Math.sin(st.probeAngle) * 1.8;
    if (Math.hypot(p.x - probeX, p.z - probeZ) < 4.5) {
      p.parryCount++;
      p.studs += 3;
      st.probeHp = st.probeHp > 1 ? st.probeHp - 1 : 6;
      Foley.chime(pitchBase + p.combo * 110);
    } else {
      Foley.tone(pitchBase + p.combo * 75, 0.14, "sawtooth", 0.08, pitchBase * 0.65);
    }
  }

  const bfBtn = document.createElement("button");
  bfBtn.textContent = "Toggle 12-FPS Brickfilm (B)";
  bfBtn.onclick = () => { st.brickfilm12Fps = !st.brickfilm12Fps; bfBtn.classList.toggle("active", st.brickfilm12Fps); Foley.click(1050, 0.1); };
  actionsEl.appendChild(bfBtn);
  const brBtn = document.createElement("button");
  brBtn.textContent = "Assemble Stud-Bridge (E)";
  brBtn.onclick = () => { st.bridgeProgress = Math.min(1, st.bridgeProgress + 0.25); Foley.chime(587); };
  actionsEl.appendChild(brBtn);
  const scBtn = document.createElement("button");
  scBtn.textContent = "Stud-Scatter Respawn (X)";
  scBtn.onclick = () => { spawnStudScatter(st.p1.x, st.p1.y, st.p1.z); st.p1.x = -2.25; st.p1.z = 1.5; };
  actionsEl.appendChild(scBtn);

  // Draws an original rounded-capsule Peg-Pal (bean visor head, floating spherical hands, magnetic back-stud, Energy-Foil)
  function drawPegPal(p, col, bladeCol, animT) {
    const stride = Math.sin(animT * 9.0) * 0.16;
    const y = p.y;
    // Rounded-capsule body (stacked smooth cylinders/spheres)
    drawShape("cyl", p.x, y + 0.55, p.z, 0.66, 0.72, 0.56, col, 0, p.yaw, 0, 0.08);
    drawShape("sph", p.x, y + 0.92, p.z, 0.66, 0.34, 0.56, col, 0, p.yaw, 0, 0.08);
    drawShape("sph", p.x, y + 0.2, p.z, 0.66, 0.34, 0.56, col, 0, p.yaw, 0, 0.08);
    // Magnetic back-stud
    drawShape("cyl", p.x - Math.sin(p.yaw) * 0.34, y + 0.62, p.z - Math.cos(p.yaw) * 0.34, 0.24, 0.14, 0.24, [0.92, 0.88, 0.45], Math.PI * 0.5, p.yaw, 0, 0.25);
    // Bean-visor head
    drawShape("sph", p.x, y + 1.38, p.z, 0.62, 0.56, 0.58, [0.96, 0.93, 0.84], 0, p.yaw, 0, 0.08);
    drawShape("box", p.x + Math.sin(p.yaw) * 0.26, y + 1.42, p.z + Math.cos(p.yaw) * 0.26, 0.42, 0.18, 0.14, [0.1, 0.18, 0.34], 0, p.yaw, 0, 0.25);
    // Floating spherical hands
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    drawShape("sph", p.x - rx * 0.56, y + 0.68 + stride, p.z - rz * 0.56, 0.24, 0.24, 0.24, col, 0, 0, 0, 0.15);
    const hx = p.x + rx * 0.58 + fx * 0.24;
    const hz = p.z + rz * 0.58 + fz * 0.24;
    drawShape("sph", hx, y + 0.72 - stride, hz, 0.24, 0.24, 0.24, col, 0, 0, 0, 0.15);
    // Energy-Foil hilt + glowing 3-hit smear arc
    const swingAngle = p.swingT > 0 ? (0.8 - (p.swingT / 0.28) * 1.9) * (p.combo === 2 ? -1 : 1) : 0.25;
    drawShape("cyl", hx + fx * 0.18, y + 0.88, hz + fz * 0.18, 0.09, 0.34, 0.09, [0.75, 0.8, 0.88], 0.4, p.yaw, swingAngle);
    drawShape("cyl", hx + fx * 0.55, y + 1.32, hz + fz * 0.55, 0.11, 1.35, 0.11, bladeCol, 0.55, p.yaw, swingAngle, 0.68);
    if (p.swingT > 0) {
      drawShape("box", hx + fx * 0.72, y + 1.15, hz + fz * 0.72, 1.15, 0.16, 0.45, bladeCol, 0, p.yaw + swingAngle, 0, 0.55);
    }
  }

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    st.time += dt;
    st.tick++;

    if (Just["KeyB"]) { st.brickfilm12Fps = !st.brickfilm12Fps; bfBtn.classList.toggle("active", st.brickfilm12Fps); Foley.click(1050, 0.1); }
    if (Just["Space"]) swingFoil(st.p1, 440);
    if (Just["Enter"]) swingFoil(st.p2, 520);
    if (Just["KeyX"]) { spawnStudScatter(st.p1.x, st.p1.y, st.p1.z); st.p1.x = -2.25; st.p1.z = 1.5; }

    // P1 WASD + P2 Arrows (with friendly co-op wingman autopilot when P2 keys idle)
    const speed = 5.4;
    let p1x = (Keys["KeyD"] ? 1 : 0) - (Keys["KeyA"] ? 1 : 0);
    let p1z = (Keys["KeyS"] ? 1 : 0) - (Keys["KeyW"] ? 1 : 0);
    if (p1x || p1z) {
      const il = 1 / Math.hypot(p1x, p1z);
      st.p1.x = Math.max(-5.5, Math.min(7.5, st.p1.x + p1x * il * speed * dt));
      st.p1.z = Math.max(-4.0, Math.min(4.0, st.p1.z + p1z * il * speed * dt));
      st.p1.yaw = Math.atan2(p1x, p1z);
    }
    let p2x = (Keys["ArrowRight"] ? 1 : 0) - (Keys["ArrowLeft"] ? 1 : 0);
    let p2z = (Keys["ArrowDown"] ? 1 : 0) - (Keys["ArrowUp"] ? 1 : 0);
    if (p2x || p2z) {
      const il = 1 / Math.hypot(p2x, p2z);
      st.p2.x = Math.max(-5.5, Math.min(7.5, st.p2.x + p2x * il * speed * dt));
      st.p2.z = Math.max(-4.0, Math.min(4.0, st.p2.z + p2z * il * speed * dt));
      st.p2.yaw = Math.atan2(p2x, p2z);
    } else {
      const tx = st.p1.x - 0.8, tz = st.p1.z - 2.0;
      const dx = tx - st.p2.x, dz = tz - st.p2.z;
      if (Math.hypot(dx, dz) > 0.35) {
        st.p2.x += dx * 2.2 * dt; st.p2.z += dz * 2.2 * dt;
        st.p2.yaw = Math.atan2(dx, dz);
      }
    }

    if (Keys["KeyE"] || Math.abs(st.p1.x - 0.5) < 1.8) {
      st.bridgeProgress = Math.min(1.0, st.bridgeProgress + 0.45 * dt);
    }
    st.p1.swingT = Math.max(0, st.p1.swingT - dt);
    st.p2.swingT = Math.max(0, st.p2.swingT - dt);
    st.probeAngle += 1.45 * dt;

    // Update stud-scatter physics + friendly pickup
    for (let i = st.scatterStuds.length - 1; i >= 0; i--) {
      const s = st.scatterStuds[i];
      s.vy -= 14.0 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.y < 0.2) { s.y = 0.2; s.vy = Math.abs(s.vy) * 0.45; s.vx *= 0.78; s.vz *= 0.78; }
      if (Math.hypot(s.x - st.p1.x, s.z - st.p1.z) < 0.9 && s.vy < 1.5) {
        st.p1.studs++; st.scatterStuds.splice(i, 1); Foley.click(1280, 0.08);
      }
    }

    // Live 12-FPS Brickfilm stepping: Math.floor(t * 12) / 12
    const animT = st.brickfilm12Fps ? Math.floor(st.time * 12) / 12 : st.time;

    clearDraws();
    Gfx.cam.eye = [1.0 + st.p1.x * 0.28, 7.2, 10.6];
    Gfx.cam.tgt = [1.0 + st.p1.x * 0.28, 1.0, 0];

    // Left & Right 0.75m-snapped Snap-Block Decks with Starlight Chasm between
    drawShape("box", -3.0, -0.375, 0, 6.0, 0.75, 9.0, [0.16, 0.22, 0.34]);
    drawShape("box", 5.25, -0.375, 0, 6.0, 0.75, 9.0, [0.18, 0.24, 0.38]);
    // Snap studs embossed on decks
    for (let sx = -5; sx <= -1; sx += 2) for (let sz = -3; sz <= 3; sz += 2) {
      drawShape("cyl", sx * 0.75, 0.08, sz * 0.75, 0.42, 0.14, 0.42, [0.24, 0.32, 0.48]);
    }

    // Telekinetic self-assembling 0.75m stud-bridge across chasm (x = 0.0 .. 2.25)
    for (let b = 0; b < st.bridgeBlocks; b++) {
      const thresh = b / st.bridgeBlocks;
      const u = Math.max(0, Math.min(1, (st.bridgeProgress - thresh) * 4.5));
      const bx = 0.375 + (b % 3) * 0.75;
      const bz = -1.125 + Math.floor(b / 3) * 0.75;
      const lift = (1 - u) * (2.6 + Math.sin(animT * 4 + b) * 0.4);
      drawShape("box", bx, -0.18 + lift, bz, 0.72, 0.36, 0.72, u > 0.9 ? [0.26, 0.85, 0.98] : [0.78, 0.48, 0.98], (1 - u) * 0.8, (1 - u) * 1.4, 0, 0.25);
    }

    // Hovering Training Probe (parry target)
    const prX = 4.5 + Math.cos(animT * 1.45) * 1.4;
    const prZ = Math.sin(animT * 1.45) * 1.8;
    drawShape("sph", prX, 1.8 + Math.sin(animT * 3.5) * 0.25, prZ, 0.85, 0.85, 0.85, [0.96, 0.36, 0.42], 0, animT * 2, 0, 0.25);

    // P1 & P2 Rounded-Capsule Peg-Pals
    drawPegPal(st.p1, [0.22, 0.76, 0.98], [0.35, 0.96, 0.82], animT);
    drawPegPal(st.p2, [0.98, 0.72, 0.22], [0.98, 0.42, 0.76], animT);

    // Scattered bouncy studs
    for (const s of st.scatterStuds) {
      drawShape("cyl", s.x, s.y, s.z, 0.28, 0.14, 0.28, s.col, 0, animT * 5, 0, 0.35);
    }

    renderFrame([0.04, 0.06, 0.14]);

    statsEl.textContent =
      "P1 Peg-Pal: combo=" + st.p1.combo + "/3 | parries=" + st.p1.parryCount + " | studs=" + st.p1.studs +
      "\\nP2 Peg-Pal: combo=" + st.p2.combo + "/3 | parries=" + st.p2.parryCount + " | studs=" + st.p2.studs +
      "\\nStud-Bridge Assembly: " + Math.round(st.bridgeProgress * 100) + "% | Respawns: " + st.respawns;
    sideEl.textContent =
      "Brickfilm Stepper: " + (st.brickfilm12Fps ? "12-FPS ACTIVE" : "SMOOTH 60-FPS") +
      "\\nEval Time: " + animT.toFixed(3) + "s" +
      "\\nRig: Rounded-Capsule Peg-Pals\\n(Bean Visor + Floating Hands + Back-Stud)";
    perfEl.textContent = Gfx.mode + " 3D | " + (st.brickfilm12Fps ? "12-FPS Brickfilm" : "60-FPS") + " | Bridge " + Math.round(st.bridgeProgress * 100) + "%";

    window.__wishState = { slug: "${meta.slug}", tick: st.tick, brickfilm12Fps: st.brickfilm12Fps, bridgeProgress: Number(st.bridgeProgress.toFixed(2)), p1Pos: [st.p1.x, st.p1.y, st.p1.z], p2Pos: [st.p2.x, st.p2.y, st.p2.z] };
    clearJust();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
`;
  return buildSharedWebGl2Shell({ meta, worldScript });
}

// ============================================================================
// WORLD 4 WEBGL2: shiftmech_and_paleopark_sim
// ============================================================================
function buildShiftMechPaleoWebHtml(meta) {
  const worldScript = `
  const GENERA = ${JSON.stringify(PALEOPARK_DINOSAUR_GENERA)};
  const FOLD_TICKS = 24;

  // 2-Bone FABRIK solver (2 iterations in sagittal plane)
  function solveFabrik2Bone(hipY, footX, footY, l1, l2) {
    let j0x = 0, j0y = hipY, j1x = 0.25, j1y = hipY - l1, j2x = footX, j2y = footY;
    for (let it = 0; it < 3; it++) {
      // Backward reaching from foot target
      j2x = footX; j2y = footY;
      let dx = j1x - j2x, dy = j1y - j2y, d = Math.max(1e-4, Math.hypot(dx, dy));
      j1x = j2x + (dx / d) * l2; j1y = j2y + (dy / d) * l2;
      // Forward reaching from hip anchor
      dx = j1x - j0x; dy = j1y - j0y; d = Math.max(1e-4, Math.hypot(dx, dy));
      j1x = j0x + (dx / d) * l1; j1y = j0y + (dy / d) * l1;
      dx = j2x - j1x; dy = j2y - j1y; d = Math.max(1e-4, Math.hypot(dx, dy));
      j2x = j1x + (dx / d) * l2; j2y = j1y + (dy / d) * l2;
    }
    return { kneeX: j1x, kneeY: j1y, footX: j2x, footY: j2y };
  }

  const dinoSpecs = [
    { genus: "Tyrannosaurus", col: [0.68, 0.34, 0.22], rad: 6.75, ang: 0.2, spd: 0.32, h: 2.3, neck: 0.8, wings: 0, plates: 0, horns: 0, club: 0 },
    { genus: "Triceratops",   col: [0.42, 0.62, 0.34], rad: 7.5,  ang: 1.1, spd: 0.25, h: 1.5, neck: 0.4, wings: 0, plates: 0, horns: 3, club: 0 },
    { genus: "Velociraptor",  col: [0.85, 0.56, 0.24], rad: 5.25, ang: 2.0, spd: 0.58, h: 1.0, neck: 0.5, wings: 0, plates: 0, horns: 0, club: 0 },
    { genus: "Brachiosaurus", col: [0.36, 0.68, 0.62], rad: 9.0,  ang: 2.9, spd: 0.18, h: 3.6, neck: 2.6, wings: 0, plates: 0, horns: 0, club: 0 },
    { genus: "Stegosaurus",   col: [0.76, 0.64, 0.26], rad: 7.5,  ang: 3.9, spd: 0.24, h: 1.6, neck: 0.5, wings: 0, plates: 5, horns: 0, club: 0 },
    { genus: "Ankylosaurus",  col: [0.56, 0.52, 0.46], rad: 6.0,  ang: 4.8, spd: 0.22, h: 1.1, neck: 0.3, wings: 0, plates: 0, horns: 0, club: 1 },
    { genus: "Pteranodon",    col: [0.46, 0.72, 0.94], rad: 8.25, ang: 5.7, spd: 0.62, h: 4.6, neck: 0.5, wings: 1, plates: 0, horns: 0, club: 0 }
  ];

  const st = {
    time: 0,
    tick: 0,
    mech: { x: 0, z: 0, yaw: 0, stridePhase: 0, targetBiped: true, foldTicks: 24 },
    focusGenus: -1,
    feedsDropped: 0,
    beacons: [{ x: -3.75, z: -3.75 }, { x: 3.75, z: -3.75 }, { x: 3.75, z: 3.75 }, { x: -3.75, z: 3.75 }]
  };

  function toggleTransform() {
    st.mech.targetBiped = !st.mech.targetBiped;
    Foley.tone(st.mech.targetBiped ? 220 : 420, 0.24, "sawtooth", 0.09, st.mech.targetBiped ? 540 : 180);
  }
  const tBtn = document.createElement("button");
  tBtn.textContent = "24-Tick Shift-Mech Fold (T)";
  tBtn.onclick = toggleTransform;
  actionsEl.appendChild(tBtn);
  const fBtn = document.createElement("button");
  fBtn.textContent = "Drop Botanical Feed (F)";
  fBtn.onclick = () => { st.feedsDropped++; Foley.chime(523); };
  actionsEl.appendChild(fBtn);
  GENERA.forEach((g, idx) => {
    const b = document.createElement("button");
    b.textContent = (idx + 1) + ":" + g.slice(0, 5);
    b.onclick = () => { st.focusGenus = st.focusGenus === idx ? -1 : idx; Foley.click(820 + idx * 55, 0.09); };
    actionsEl.appendChild(b);
  });

  function drawDinosaur(d, t) {
    const x = Math.cos(d.ang) * d.rad, z = Math.sin(d.ang) * d.rad;
    const yaw = -d.ang;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (d.wings) {
      const y = d.h + Math.sin(t * 3.0) * 0.45;
      drawShape("box", x, y, z, 0.45, 0.25, 1.35, d.col, 0, yaw, 0, 0.14);
      const flap = Math.sin(t * 5.2) * 0.42;
      drawShape("box", x + Math.cos(yaw)*1.1, y, z - Math.sin(yaw)*1.1, 2.0, 0.1, 0.65, d.col, 0, yaw, flap, 0.14);
      drawShape("box", x - Math.cos(yaw)*1.1, y, z + Math.sin(yaw)*1.1, 2.0, 0.1, 0.65, d.col, 0, yaw, -flap, 0.14);
      return { x, y, z };
    }
    const y = d.h * 0.55;
    // Body + Tail + Neck + Head
    drawShape("box", x, y, z, 0.95, 0.72, 1.65, d.col, 0, yaw, 0, 0.08);
    drawShape("box", x - fx * 1.25, y - 0.05, z - fz * 1.25, 0.35, 0.32, 1.45, d.col, 0, yaw, 0, 0.05);
    drawShape("cyl", x + fx * 0.95, y + d.neck * 0.48, z + fz * 0.95, 0.36, d.neck + 0.55, 0.36, d.col, 0.35, yaw, 0, 0.08);
    drawShape("box", x + fx * (1.25 + d.neck * 0.25), y + d.neck * 0.88 + 0.2, z + fz * (1.25 + d.neck * 0.25), 0.48, 0.42, 0.78, d.col, 0, yaw, 0, 0.12);
    if (d.plates) {
      for (let k = -2; k <= 2; k++) {
        drawShape("box", x + fx * k * 0.32, y + 0.58, z + fz * k * 0.32, 0.12, 0.42, 0.28, [0.95, 0.78, 0.24], 0, yaw, 0, 0.18);
      }
    }
    if (d.horns) {
      drawShape("box", x + fx * 1.15, y + 0.58, z + fz * 1.15, 0.85, 0.78, 0.16, [0.34, 0.54, 0.28], 0, yaw, 0, 0.12);
    }
    if (d.club) {
      drawShape("sph", x - fx * 1.95, y - 0.05, z - fz * 1.95, 0.55, 0.48, 0.55, [0.85, 0.78, 0.58], 0, yaw, 0, 0.14);
    }
    return { x, y, z };
  }

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    st.time += dt;
    st.tick++;

    if (Just["KeyT"] || Just["Space"]) toggleTransform();
    if (Just["KeyF"]) { st.feedsDropped++; Foley.chime(523); }
    if (Just["KeyE"]) {
      const sx = Math.round(st.mech.x / 0.75) * 0.75, sz = Math.round(st.mech.z / 0.75) * 0.75;
      st.beacons.push({ x: sx, z: sz });
      Foley.click(980, 0.1);
    }
    for (let i = 0; i < 7; i++) {
      if (Just["Digit" + (i + 1)]) { st.focusGenus = st.focusGenus === i ? -1 : i; Foley.click(820 + i * 55, 0.09); }
    }

    // 24-tick articulated URDF fold progression
    if (st.mech.targetBiped && st.mech.foldTicks < FOLD_TICKS) st.mech.foldTicks++;
    if (!st.mech.targetBiped && st.mech.foldTicks > 0) st.mech.foldTicks--;
    const foldU = st.mech.foldTicks / FOLD_TICKS; // 0 = truck/jet vehicle, 1 = biped ranger

    // Drive / Stride kinematics
    const fwd = (Keys["KeyW"] || Keys["ArrowUp"] ? 1 : 0) - (Keys["KeyS"] || Keys["ArrowDown"] ? 1 : 0);
    const turn = (Keys["KeyA"] || Keys["ArrowLeft"] ? 1 : 0) - (Keys["KeyD"] || Keys["ArrowRight"] ? 1 : 0);
    st.mech.yaw += turn * 2.1 * dt;
    const spd = (1.0 - foldU) * 7.8 + foldU * 4.4;
    if (fwd !== 0) {
      st.mech.x = Math.max(-10.5, Math.min(10.5, st.mech.x + Math.sin(st.mech.yaw) * fwd * spd * dt));
      st.mech.z = Math.max(-10.5, Math.min(10.5, st.mech.z + Math.cos(st.mech.yaw) * fwd * spd * dt));
      st.mech.stridePhase += fwd * 6.4 * dt;
    } else {
      st.mech.stridePhase += 1.4 * dt;
    }

    // Patrol all 7 scientific dinosaur genera
    const dinoCoords = [];
    for (const d of dinoSpecs) {
      d.ang += d.spd * dt;
      dinoCoords.push({ x: Math.cos(d.ang) * d.rad, y: d.h * 0.55, z: Math.sin(d.ang) * d.rad });
    }

    clearDraws();
    if (st.focusGenus >= 0) {
      const dc = dinoCoords[st.focusGenus];
      Gfx.cam.eye = [dc.x * 1.45, Math.max(4.5, dc.y + 3.2), dc.z * 1.45];
      Gfx.cam.tgt = [dc.x, dc.y, dc.z];
    } else {
      Gfx.cam.eye = [st.mech.x - Math.sin(st.mech.yaw) * 8.5 + 3.0, 6.2, st.mech.z - Math.cos(st.mech.yaw) * 8.5 + 7.5];
      Gfx.cam.tgt = [st.mech.x, 1.5, st.mech.z];
    }

    // 0.75m-snapped PaleoPark terrain + modular paddock ring
    drawShape("box", 0, -0.375, 0, 27.0, 0.75, 27.0, [0.14, 0.24, 0.18]);
    drawShape("cyl", 0, 0.02, 0, 9.0, 0.08, 9.0, [0.22, 0.26, 0.32]);
    for (const b of st.beacons) {
      drawShape("cyl", b.x, 0.9, b.z, 0.3, 1.8, 0.3, [0.32, 0.88, 0.62], 0, 0, 0, 0.25);
    }

    // Articulated Multi-Link URDF Shift-Mech (Vehicle <-> Biped + 2-Bone FABRIK Stride)
    const mx = st.mech.x, mz = st.mech.z, myaw = st.mech.yaw;
    const fx = Math.sin(myaw), fz = Math.cos(myaw), rx = Math.cos(myaw), rz = -Math.sin(myaw);
    const hipY = 0.55 + foldU * 1.25;
    // Pelvis + Articulated Torso Cab
    drawShape("box", mx, hipY, mz, 1.1, 0.45, 1.45 - foldU * 0.55, [0.24, 0.34, 0.48], 0, myaw, 0, 0.12);
    drawShape("box", mx + fx * (0.45 * (1 - foldU)), hipY + 0.45 + foldU * 0.62, mz + fz * (0.45 * (1 - foldU)), 1.35, 0.95, 1.05, [0.22, 0.76, 0.96], (1 - foldU) * 1.1, myaw, 0, 0.16);
    // Swept jet wings (fold onto back in biped mode)
    const wingSpan = 2.4 - foldU * 0.95;
    drawShape("box", mx - fx * 0.25, hipY + 0.55 + foldU * 0.55, mz - fz * 0.25, wingSpan, 0.14, 0.72, [0.96, 0.52, 0.22], 0, myaw, foldU * 0.22, 0.2);
    // Head visor (emerges at top of fold)
    if (foldU > 0.25) {
      drawShape("box", mx, hipY + 0.6 + foldU * 1.22, mz, 0.52, 0.45 * foldU, 0.52, [0.98, 0.85, 0.28], 0, myaw, 0, 0.35);
    }
    // 2-Bone FABRIK Articulated Legs (fold into wheel pods in vehicle mode)
    for (const side of [-1, 1]) {
      const ph = st.mech.stridePhase + (side > 0 ? Math.PI : 0);
      const footLocalX = foldU * Math.sin(ph) * 0.65;
      const footLocalY = Math.max(0.15, foldU * Math.max(0, Math.cos(ph)) * 0.38);
      const ik = solveFabrik2Bone(hipY, footLocalX, footLocalY, 0.9, 0.9);
      const ox = mx + rx * side * 0.52, oz = mz + rz * side * 0.52;
      drawShape("cyl", ox + fx * (ik.kneeX * 0.5), (hipY + ik.kneeY) * 0.5, oz + fz * (ik.kneeX * 0.5), 0.26, 0.85, 0.26, [0.85, 0.88, 0.94], 0, myaw, 0, 0.08);
      drawShape("sph", ox + fx * ik.kneeX, ik.kneeY, oz + fz * ik.kneeX, 0.3, 0.3, 0.3, [0.98, 0.74, 0.2], 0, myaw, 0, 0.2);
      drawShape("box", ox + fx * ik.footX, Math.max(0.2, ik.footY), oz + fz * ik.footX, 0.36, 0.26, 0.65, [0.16, 0.2, 0.28], 0, myaw, 0, 0.08);
      // Articulated shoulders/arms
      drawShape("box", mx + rx * side * (0.85 + foldU * 0.15), hipY + 0.45 + foldU * 0.68, mz + rz * side * (0.85 + foldU * 0.15), 0.38, 0.95 * (0.4 + 0.6 * foldU), 0.38, [0.95, 0.46, 0.24], -Math.sin(ph) * 0.4 * foldU, myaw, 0, 0.14);
    }

    // Render all 7 scientific dinosaur genera
    for (const d of dinoSpecs) drawDinosaur(d, st.time);

    renderFrame([0.05, 0.11, 0.14]);

    const formLabel = st.mech.foldTicks === 24 ? "BIPED_RANGER (FABRIK)" : st.mech.foldTicks === 0 ? "VEHICLE_CRUISE" : "FOLDING (" + st.mech.foldTicks + "/24)";
    statsEl.textContent =
      "Shift-Mech URDF Form: " + formLabel +
      "\\nFold Progress: " + st.mech.foldTicks + "/24 ticks | Pos: (" + st.mech.x.toFixed(1) + ", " + st.mech.z.toFixed(1) + ")" +
      "\\nSanctuary Genera (7): " + GENERA.join(", ") +
      "\\nBotanical Feeds: " + st.feedsDropped + " | Paddock Beacons: " + st.beacons.length;
    sideEl.textContent =
      "Camera Focus: " + (st.focusGenus >= 0 ? GENERA[st.focusGenus] : "Shift-Mech Follow") +
      "\\nModular Paddock Grid: 0.75m snapped\\nFABRIK 2-Bone Leg IK: Active";
    perfEl.textContent = Gfx.mode + " 3D | " + formLabel + " | 7 Genera";

    window.__wishState = { slug: "${meta.slug}", tick: st.tick, foldTicks: st.mech.foldTicks, formLabel, generaCount: GENERA.length, mechPos: [st.mech.x, hipY, st.mech.z] };
    clearJust();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
`;
  return buildSharedWebGl2Shell({ meta, worldScript });
}

// ============================================================================
// GODOT 4.4.1-STABLE PROJECT COMPILERS (Canonical .tscn + Refresh-Invariant GDScript)
// ============================================================================
function buildGodotProjectFile(title) {
  return `; Engine configuration file.
; Generated by Wishsmith Arcade Show & Genre Worlds Factory.

config_version=5

[application]

config/name="${title}"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4")

[display]

window/size/viewport_width=1280
window/size/viewport_height=720

[physics]

common/physics_ticks_per_second=60

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
`;
}

function assembleCanonicalTscn({ extResources, subResources, nodes, connections = [] }) {
  const loadSteps = 1 + extResources.length + subResources.length;
  const sections = [`[gd_scene load_steps=${loadSteps} format=3]`];
  if (extResources.length) sections.push(extResources.join('\n'));
  if (subResources.length) sections.push(subResources.join('\n\n'));
  if (nodes.length) sections.push(nodes.join('\n\n'));
  if (connections.length) sections.push(connections.join('\n'));
  return sections.join('\n\n') + '\n';
}

function buildSharedSimHarness180Gd(godotSlug) {
  return `# SPDX-License-Identifier: MIT
extends SceneTree

const WORLD_SLUG: String = "${godotSlug}"

var packed_main: PackedScene = null
var scene_inst: Node3D = null
var baseline_orphans: int = 0
var requested_hz: int = 60
var target_ticks: int = 180
var ticked: int = 0
var nan_count: int = 0

func _parse_requested_hz() -> int:
	var all_args: PackedStringArray = OS.get_cmdline_args()
	for a in OS.get_cmdline_user_args():
		all_args.append(a)
	for i in range(all_args.size()):
		var arg: String = all_args[i]
		if arg == "--physics-ticks-per-second" and i + 1 < all_args.size():
			var parsed: int = int(all_args[i + 1])
			if parsed >= 30 and parsed <= 480:
				return parsed
		elif arg.begins_with("--physics-ticks-per-second="):
			var parsed_eq: int = int(arg.substr("--physics-ticks-per-second=".length()))
			if parsed_eq >= 30 and parsed_eq <= 480:
				return parsed_eq
	return Engine.physics_ticks_per_second

func _check_node_transforms(node: Node) -> void:
	if node is Node3D:
		var n3: Node3D = node as Node3D
		var xf: Transform3D = n3.global_transform
		if not xf.origin.is_finite() or not xf.basis.x.is_finite() or not xf.basis.y.is_finite() or not xf.basis.z.is_finite():
			nan_count += 1
	for child in node.get_children():
		_check_node_transforms(child)

func _initialize() -> void:
	requested_hz = _parse_requested_hz()
	Engine.physics_ticks_per_second = requested_hz
	Engine.max_physics_steps_per_frame = 32
	target_ticks = 720 if requested_hz >= 240 else 180

	packed_main = load("res://scenes/main.tscn")
	if packed_main == null:
		push_error("SIM_HARNESS_180_FAIL missing res://scenes/main.tscn for " + WORLD_SLUG)
		quit(2)
		return

func _physics_process(_delta: float) -> bool:
	if scene_inst == null:
		baseline_orphans = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
		scene_inst = packed_main.instantiate() as Node3D
		if scene_inst == null:
			push_error("SIM_HARNESS_180_FAIL root is not Node3D for " + WORLD_SLUG)
			quit(2)
			return true
		root.add_child(scene_inst)
		return false
	ticked += 1
	_check_node_transforms(scene_inst)
	if ticked >= target_ticks:
		var metrics_ok: bool = true
		if scene_inst.has_method("get_sim_metrics"):
			var metrics: Dictionary = scene_inst.call("get_sim_metrics")
			if not bool(metrics.get("ok", false)):
				metrics_ok = false
		root.remove_child(scene_inst)
		scene_inst.free()
		scene_inst = null
		var after_orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
		var orphan_delta: int = after_orphans - baseline_orphans
		if nan_count != 0 or orphan_delta != 0 or not metrics_ok:
			push_error("SIM_HARNESS_180_FAIL " + WORLD_SLUG + " ticks=" + str(ticked) + " nan=" + str(nan_count) + " orphan_delta=" + str(orphan_delta))
			quit(1)
			return true
		print("SIM_HARNESS_180_PASS " + WORLD_SLUG + " " + str(ticked) + " orphan_delta=" + str(orphan_delta))
		quit(0)
		return true
	return false
`;
}

function buildBaseEnvSubResources(skyTop, skyHorizon, floorCol) {
  return [
    `[sub_resource type="ProceduralSkyMaterial" id="SkyMat_main"]
sky_top_color = Color(${skyTop})
sky_horizon_color = Color(${skyHorizon})`,
    `[sub_resource type="Sky" id="Sky_main"]
sky_material = SubResource("SkyMat_main")`,
    `[sub_resource type="Environment" id="Env_main"]
background_mode = 2
sky = SubResource("Sky_main")
ambient_light_source = 2
ambient_light_color = Color(0.75, 0.84, 0.94, 1)
ambient_light_energy = 0.72`,
    `[sub_resource type="BoxShape3D" id="Shape_floor"]
size = Vector3(24.0, 0.75, 24.0)`,
    `[sub_resource type="StandardMaterial3D" id="Mat_floor"]
albedo_color = Color(${floorCol})
roughness = 0.55`,
    `[sub_resource type="BoxMesh" id="Mesh_floor"]
material = SubResource("Mat_floor")
size = Vector3(24.0, 0.75, 24.0)`,
    `[sub_resource type="CapsuleShape3D" id="Shape_actor"]
radius = 0.375
height = 1.5`,
    `[sub_resource type="StandardMaterial3D" id="Mat_actor"]
albedo_color = Color(0.24, 0.76, 0.96, 1)
roughness = 0.35`,
    `[sub_resource type="CapsuleMesh" id="Mesh_actor"]
material = SubResource("Mat_actor")
radius = 0.375
height = 1.5`,
    `[sub_resource type="StandardMaterial3D" id="Mat_accent"]
albedo_color = Color(0.98, 0.76, 0.22, 1)
emission_enabled = true
emission = Color(0.45, 0.32, 0.08, 1)
roughness = 0.3`,
    `[sub_resource type="BoxMesh" id="Mesh_prop"]
material = SubResource("Mat_accent")
size = Vector3(1.5, 1.5, 0.75)`,
    `[sub_resource type="CylinderMesh" id="Mesh_wheel"]
material = SubResource("Mat_accent")
top_radius = 1.8
bottom_radius = 1.8
height = 0.3`,
  ];
}

function buildBaseEnvNodes(camPos, camRot) {
  return [
    `[node name="Main" type="Node3D"]
script = ExtResource("1_main")`,
    `[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_main")`,
    `[node name="SunLight" type="DirectionalLight3D" parent="."]
position = Vector3(6.0, 12.0, 6.0)
rotation = Vector3(-0.78, 0.45, 0.0)
light_energy = 1.2`,
    `[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(${camPos})
rotation = Vector3(${camRot})`,
    `[node name="FloorDeck" type="StaticBody3D" parent="."]
position = Vector3(0.0, -0.375, 0.0)
collision_layer = 1
collision_mask = 0`,
    `[node name="CollisionShape3D" type="CollisionShape3D" parent="FloorDeck"]
shape = SubResource("Shape_floor")`,
    `[node name="MeshInstance3D" type="MeshInstance3D" parent="FloorDeck"]
mesh = SubResource("Mesh_floor")`,
  ];
}

function buildGodotWorld1WishShow() {
  const extResources = [`[ext_resource type="Script" path="res://scripts/main_world.gd" id="1_main"]`];
  const subResources = buildBaseEnvSubResources('0.06, 0.09, 0.24, 1', '0.18, 0.28, 0.56, 1', '0.14, 0.18, 0.32, 1');
  const nodes = [
    ...buildBaseEnvNodes('0.0, 5.25, 12.0', '-0.32, 0.0, 0.0'),
    `[node name="PrizeWheel24" type="Node3D" parent="."]
position = Vector3(0.0, 3.0, -2.25)`,
    `[node name="WheelDisc" type="MeshInstance3D" parent="PrizeWheel24"]
rotation = Vector3(1.5708, 0.0, 0.0)
mesh = SubResource("Mesh_wheel")`,
    `[node name="HostActor" type="CharacterBody3D" parent="."]
position = Vector3(-3.0, 0.75, 1.5)
collision_layer = 2
collision_mask = 1`,
    `[node name="CollisionShape3D" type="CollisionShape3D" parent="HostActor"]
shape = SubResource("Shape_actor")`,
    `[node name="MeshInstance3D" type="MeshInstance3D" parent="HostActor"]
mesh = SubResource("Mesh_actor")`,
    `[node name="PodiumRow" type="Node3D" parent="."]
position = Vector3(0.0, 0.75, 3.0)`,
    `[node name="Podium1" type="MeshInstance3D" parent="PodiumRow"]
position = Vector3(-2.25, 0.0, 0.0)
mesh = SubResource("Mesh_prop")`,
    `[node name="Podium2" type="MeshInstance3D" parent="PodiumRow"]
position = Vector3(2.25, 0.0, 0.0)
mesh = SubResource("Mesh_prop")`,
  ];
  const mainTscn = assembleCanonicalTscn({ extResources, subResources, nodes });

  const mainGd = `# SPDX-License-Identifier: MIT
extends Node3D

const ROUND_FORMATS: Array[String] = [
	"trivia_grid",
	"prize_wheel_ratchet",
	"lightning_buzzer_lockout",
	"family_consensus_survey",
	"price_estimate_slider",
	"charade_sketch_clue",
	"grand_finale_wager"
]
const PEG_COUNT: int = 24
const GRAVITY: float = 18.0

@onready var prize_wheel: Node3D = $PrizeWheel24
@onready var host_actor: CharacterBody3D = $HostActor

var sim_time: float = 0.0
var wheel_angle: float = 0.0
var wheel_vel: float = 7.2
var last_peg: int = 0
var peg_clicks: int = 0
var round_index: int = 0
var lamport_clock: int = 1
var buzzer_mask: int = 0
var winner_seat: int = 255

func _physics_process(delta: float) -> void:
	sim_time += delta
	wheel_angle += wheel_vel * delta
	wheel_vel *= exp(-0.45 * delta)
	var cur_peg: int = int(floor((wheel_angle / TAU) * float(PEG_COUNT))) % PEG_COUNT
	if cur_peg != last_peg:
		last_peg = cur_peg
		peg_clicks += 1
		lamport_clock += 1
	if prize_wheel != null:
		prize_wheel.rotation.z = wheel_angle

	round_index = int(floor(sim_time * 2.5)) % ROUND_FORMATS.size()
	if peg_clicks >= 3 and winner_seat == 255:
		buzzer_mask |= 1
		winner_seat = 0

	if host_actor != null:
		var vx: float = cos(sim_time * 1.4) * 2.4
		host_actor.velocity.x = vx
		host_actor.velocity.z = 0.0
		if not host_actor.is_on_floor():
			host_actor.velocity.y -= GRAVITY * delta
		else:
			host_actor.velocity.y = 0.0
		host_actor.move_and_slide()

func get_sim_metrics() -> Dictionary:
	return {
		"ok": sim_time > 2.5 and peg_clicks > 0 and ROUND_FORMATS.size() == 7,
		"sim_time": sim_time,
		"peg_clicks": peg_clicks,
		"round_format": ROUND_FORMATS[round_index],
		"lamport_clock": lamport_clock,
		"winner_seat": winner_seat
	}
`;
  return {
    'project.godot': buildGodotProjectFile('WishShow Live Stage (Godot 4.4.1)'),
    'scenes/main.tscn': mainTscn,
    'scripts/main_world.gd': mainGd,
    'scripts/sim_harness_180.gd': buildSharedSimHarness180Gd('wishshow_live_stage_gd4'),
  };
}

function buildGodotWorld2EpisodicCartoon() {
  const extResources = [`[ext_resource type="Script" path="res://scripts/main_world.gd" id="1_main"]`];
  const subResources = buildBaseEnvSubResources('0.12, 0.08, 0.26, 1', '0.32, 0.18, 0.45, 1', '0.16, 0.14, 0.24, 1');
  const nodes = [
    ...buildBaseEnvNodes('0.0, 3.75, 10.5', '-0.22, 0.0, 0.0'),
    `[node name="ActorNova" type="CharacterBody3D" parent="."]
position = Vector3(-2.25, 0.75, 0.0)
collision_layer = 2
collision_mask = 1`,
    `[node name="CollisionShape3D" type="CollisionShape3D" parent="ActorNova"]
shape = SubResource("Shape_actor")`,
    `[node name="BodyMesh" type="MeshInstance3D" parent="ActorNova"]
mesh = SubResource("Mesh_actor")`,
    `[node name="JawMesh" type="MeshInstance3D" parent="ActorNova"]
position = Vector3(0.0, 0.42, 0.35)
scale = Vector3(0.25, 0.12, 0.12)
mesh = SubResource("Mesh_prop")`,
    `[node name="ActorPip" type="Node3D" parent="."]
position = Vector3(2.25, 0.75, 0.0)`,
    `[node name="BodyMesh" type="MeshInstance3D" parent="ActorPip"]
mesh = SubResource("Mesh_actor")`,
    `[node name="JawMesh" type="MeshInstance3D" parent="ActorPip"]
position = Vector3(0.0, 0.42, 0.35)
scale = Vector3(0.25, 0.12, 0.12)
mesh = SubResource("Mesh_prop")`,
  ];
  const mainTscn = assembleCanonicalTscn({ extResources, subResources, nodes });

  const mainGd = `# SPDX-License-Identifier: MIT
extends Node3D

const EPISODE_DURATION_SEC: float = 90.0
const VISEMES: Array[String] = [
	"sil", "PP", "FF", "TH", "DD",
	"kk", "CH", "SS", "nn", "RR",
	"aa", "E", "ih", "oh", "ou"
]
const SHOTS: Array[String] = [
	"WIDE_ESTABLISH", "CLOSE_NOVA", "CLOSE_PIP", "OVER_SHOULDER", "TWO_SHOT"
]
const GRAVITY: float = 18.0

@onready var stage_cam: Camera3D = $Camera3D
@onready var actor_nova: CharacterBody3D = $ActorNova
@onready var nova_jaw: MeshInstance3D = $ActorNova/JawMesh
@onready var pip_jaw: MeshInstance3D = $ActorPip/JawMesh

var episode_time: float = 0.0
var shot_cuts: int = 0
var last_shot_idx: int = -1
var cur_viseme_idx: int = 0

func _physics_process(delta: float) -> void:
	episode_time = fmod(episode_time + delta, EPISODE_DURATION_SEC)
	var shot_idx: int = int(floor(episode_time * 1.2)) % SHOTS.size()
	if shot_idx != last_shot_idx:
		last_shot_idx = shot_idx
		shot_cuts += 1
		if stage_cam != null:
			var cam_x: float = -1.5 if shot_idx == 1 else (1.5 if shot_idx == 2 else 0.0)
			var cam_z: float = 5.25 if (shot_idx == 1 or shot_idx == 2) else 10.5
			stage_cam.position = Vector3(cam_x, 3.75, cam_z)

	cur_viseme_idx = int(floor(episode_time * 10.0)) % VISEMES.size()
	var jaw_open: float = 0.08 + float((cur_viseme_idx * 37) % 100) * 0.004
	if nova_jaw != null:
		nova_jaw.scale.y = jaw_open
	if pip_jaw != null:
		pip_jaw.scale.y = 0.08 + float(((cur_viseme_idx + 5) * 29) % 100) * 0.003

	if actor_nova != null:
		actor_nova.velocity.x = sin(episode_time * 1.5) * 1.2
		actor_nova.velocity.z = 0.0
		if not actor_nova.is_on_floor():
			actor_nova.velocity.y -= GRAVITY * delta
		else:
			actor_nova.velocity.y = 0.0
		actor_nova.move_and_slide()

func get_sim_metrics() -> Dictionary:
	return {
		"ok": episode_time > 2.5 and shot_cuts >= 2 and VISEMES.size() == 15,
		"episode_time": episode_time,
		"shot_cuts": shot_cuts,
		"viseme": VISEMES[cur_viseme_idx]
	}
`;
  return {
    'project.godot': buildGodotProjectFile('Episodic Cartoon Studio (Godot 4.4.1)'),
    'scenes/main.tscn': mainTscn,
    'scripts/main_world.gd': mainGd,
    'scripts/sim_harness_180.gd': buildSharedSimHarness180Gd('episodic_cartoon_studio_gd4'),
  };
}

function buildGodotWorld3SnapBrickCoop() {
  const extResources = [`[ext_resource type="Script" path="res://scripts/main_world.gd" id="1_main"]`];
  const subResources = buildBaseEnvSubResources('0.04, 0.09, 0.22, 1', '0.12, 0.26, 0.48, 1', '0.16, 0.22, 0.34, 1');
  const nodes = [
    ...buildBaseEnvNodes('0.0, 6.75, 11.25', '-0.48, 0.0, 0.0'),
    `[node name="PegPalP1" type="CharacterBody3D" parent="."]
position = Vector3(-3.0, 0.75, 1.5)
collision_layer = 2
collision_mask = 1`,
    `[node name="CollisionShape3D" type="CollisionShape3D" parent="PegPalP1"]
shape = SubResource("Shape_actor")`,
    `[node name="CapsuleBody" type="MeshInstance3D" parent="PegPalP1"]
mesh = SubResource("Mesh_actor")`,
    `[node name="EnergyFoilBlade" type="MeshInstance3D" parent="PegPalP1"]
position = Vector3(0.55, 0.35, 0.35)
scale = Vector3(0.12, 0.85, 0.12)
mesh = SubResource("Mesh_prop")`,
    `[node name="PegPalP2" type="CharacterBody3D" parent="."]
position = Vector3(-3.0, 0.75, -1.5)
collision_layer = 2
collision_mask = 1`,
    `[node name="CollisionShape3D" type="CollisionShape3D" parent="PegPalP2"]
shape = SubResource("Shape_actor")`,
    `[node name="CapsuleBody" type="MeshInstance3D" parent="PegPalP2"]
mesh = SubResource("Mesh_actor")`,
    `[node name="StudBridgeSpan" type="Node3D" parent="."]
position = Vector3(1.5, 0.0, 0.0)`,
    `[node name="BridgeTile" type="MeshInstance3D" parent="StudBridgeSpan"]
scale = Vector3(2.0, 0.25, 2.0)
mesh = SubResource("Mesh_prop")`,
  ];
  const mainTscn = assembleCanonicalTscn({ extResources, subResources, nodes });

  const mainGd = `# SPDX-License-Identifier: MIT
extends Node3D

const BRICKFILM_FPS: float = 12.0
const GRAVITY: float = 18.0

@onready var peg_pal_p1: CharacterBody3D = $PegPalP1
@onready var peg_pal_p2: CharacterBody3D = $PegPalP2
@onready var energy_foil: MeshInstance3D = $PegPalP1/EnergyFoilBlade
@onready var stud_bridge: Node3D = $StudBridgeSpan

var sim_time: float = 0.0
var brickfilm_mode: bool = true
var bridge_progress: float = 0.0
var combo_hits: int = 0

func _physics_process(delta: float) -> void:
	sim_time += delta
	var eval_t: float = floor(sim_time * BRICKFILM_FPS) / BRICKFILM_FPS if brickfilm_mode else sim_time
	bridge_progress = minf(1.0, bridge_progress + 0.38 * delta)
	combo_hits = int(floor(sim_time * 2.0)) % 3 + 1

	if stud_bridge != null:
		stud_bridge.position.y = (1.0 - bridge_progress) * 2.25
	if energy_foil != null:
		energy_foil.rotation.z = sin(eval_t * 8.0) * 0.9

	if peg_pal_p1 != null:
		peg_pal_p1.velocity.x = 2.6
		peg_pal_p1.velocity.z = sin(eval_t * 2.0) * 0.8
		if not peg_pal_p1.is_on_floor():
			peg_pal_p1.velocity.y -= GRAVITY * delta
		else:
			peg_pal_p1.velocity.y = 0.0
		peg_pal_p1.move_and_slide()

	if peg_pal_p2 != null:
		peg_pal_p2.velocity.x = 2.4
		peg_pal_p2.velocity.z = cos(eval_t * 2.0) * 0.8
		if not peg_pal_p2.is_on_floor():
			peg_pal_p2.velocity.y -= GRAVITY * delta
		else:
			peg_pal_p2.velocity.y = 0.0
		peg_pal_p2.move_and_slide()

func get_sim_metrics() -> Dictionary:
	return {
		"ok": sim_time > 2.5 and bridge_progress >= 0.95 and combo_hits >= 1,
		"sim_time": sim_time,
		"bridge_progress": bridge_progress,
		"brickfilm_fps": BRICKFILM_FPS
	}
`;
  return {
    'project.godot': buildGodotProjectFile('SnapBrick StarKnights Co-Op (Godot 4.4.1)'),
    'scenes/main.tscn': mainTscn,
    'scripts/main_world.gd': mainGd,
    'scripts/sim_harness_180.gd': buildSharedSimHarness180Gd('snapbrick_starknights_coop_gd4'),
  };
}

function buildGodotWorld4ShiftMechPaleo() {
  const extResources = [`[ext_resource type="Script" path="res://scripts/main_world.gd" id="1_main"]`];
  const subResources = buildBaseEnvSubResources('0.08, 0.18, 0.24, 1', '0.24, 0.48, 0.42, 1', '0.16, 0.28, 0.20, 1');
  const dinoNodes = PALEOPARK_DINOSAUR_GENERA.map((genus, idx) => {
    const ang = (idx / PALEOPARK_DINOSAUR_GENERA.length) * Math.PI * 2;
    const px = (Math.cos(ang) * 7.5).toFixed(2);
    const pz = (Math.sin(ang) * 7.5).toFixed(2);
    const py = genus === 'Pteranodon' ? '4.5' : '0.75';
    return `[node name="${genus}" type="MeshInstance3D" parent="PaleoSanctuary"]
position = Vector3(${px}, ${py}, ${pz})
mesh = SubResource("Mesh_prop")`;
  });
  const nodes = [
    ...buildBaseEnvNodes('0.0, 7.5, 13.5', '-0.45, 0.0, 0.0'),
    `[node name="ShiftMechURDF" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1`,
    `[node name="CollisionShape3D" type="CollisionShape3D" parent="ShiftMechURDF"]
shape = SubResource("Shape_actor")`,
    `[node name="TorsoLink" type="MeshInstance3D" parent="ShiftMechURDF"]
position = Vector3(0.0, 0.45, 0.0)
mesh = SubResource("Mesh_actor")`,
    `[node name="LeftKneeLink" type="MeshInstance3D" parent="ShiftMechURDF"]
position = Vector3(-0.45, -0.25, 0.0)
scale = Vector3(0.25, 0.45, 0.25)
mesh = SubResource("Mesh_prop")`,
    `[node name="RightKneeLink" type="MeshInstance3D" parent="ShiftMechURDF"]
position = Vector3(0.45, -0.25, 0.0)
scale = Vector3(0.25, 0.45, 0.25)
mesh = SubResource("Mesh_prop")`,
    `[node name="PaleoSanctuary" type="Node3D" parent="."]`,
    ...dinoNodes,
  ];
  const mainTscn = assembleCanonicalTscn({ extResources, subResources, nodes });

  const mainGd = `# SPDX-License-Identifier: MIT
extends Node3D

const DINOSAUR_GENERA: Array[String] = [
	"Tyrannosaurus",
	"Triceratops",
	"Velociraptor",
	"Brachiosaurus",
	"Stegosaurus",
	"Ankylosaurus",
	"Pteranodon"
]
const FOLD_DURATION_SEC: float = 0.4
const FOLD_TICKS: int = 24
const GRAVITY: float = 18.0

@onready var shift_mech: CharacterBody3D = $ShiftMechURDF
@onready var torso_link: MeshInstance3D = $ShiftMechURDF/TorsoLink
@onready var left_knee: MeshInstance3D = $ShiftMechURDF/LeftKneeLink
@onready var right_knee: MeshInstance3D = $ShiftMechURDF/RightKneeLink
@onready var sanctuary: Node3D = $PaleoSanctuary

var sim_time: float = 0.0
var fold_u: float = 0.0

func _solve_fabrik_knee_y(hip_y: float, foot_x: float, foot_y: float, l1: float, l2: float) -> float:
	var j1: Vector2 = Vector2(0.2, hip_y - l1)
	var j0: Vector2 = Vector2(0.0, hip_y)
	var tgt: Vector2 = Vector2(foot_x, foot_y)
	for _i in range(3):
		var d1: Vector2 = j1 - tgt
		j1 = tgt + d1.normalized() * l2 if d1.length() > 0.001 else tgt + Vector2(0.0, l2)
		var d0: Vector2 = j1 - j0
		j1 = j0 + d0.normalized() * l1 if d0.length() > 0.001 else j0 - Vector2(0.0, l1)
	return j1.y

func _physics_process(delta: float) -> void:
	sim_time += delta
	fold_u = minf(1.0, sim_time / FOLD_DURATION_SEC)

	if torso_link != null:
		torso_link.position.y = 0.25 + fold_u * 0.55
		torso_link.rotation.x = (1.0 - fold_u) * 1.05
	if left_knee != null and right_knee != null:
		var ly: float = _solve_fabrik_knee_y(1.2, sin(sim_time * 5.0) * 0.45, maxf(0.1, cos(sim_time * 5.0) * 0.25), 0.75, 0.75)
		var ry: float = _solve_fabrik_knee_y(1.2, sin(sim_time * 5.0 + PI) * 0.45, maxf(0.1, cos(sim_time * 5.0 + PI) * 0.25), 0.75, 0.75)
		left_knee.position.y = ly - 1.1
		right_knee.position.y = ry - 1.1

	if shift_mech != null:
		var spd: float = lerpf(6.0, 3.2, fold_u)
		shift_mech.velocity.x = cos(sim_time * 0.9) * spd
		shift_mech.velocity.z = sin(sim_time * 0.9) * spd
		if not shift_mech.is_on_floor():
			shift_mech.velocity.y -= GRAVITY * delta
		else:
			shift_mech.velocity.y = 0.0
		shift_mech.move_and_slide()

	if sanctuary != null:
		var idx: int = 0
		for child in sanctuary.get_children():
			if child is Node3D:
				var c3: Node3D = child as Node3D
				var ang: float = (float(idx) / float(DINOSAUR_GENERA.size())) * TAU + sim_time * (0.22 + float(idx % 3) * 0.1)
				var rad: float = 6.0 + float(idx % 4) * 0.75
				c3.position.x = cos(ang) * rad
				c3.position.z = sin(ang) * rad
			idx += 1

func get_sim_metrics() -> Dictionary:
	return {
		"ok": sim_time > 2.5 and fold_u >= 0.99 and DINOSAUR_GENERA.size() == 7,
		"sim_time": sim_time,
		"fold_ticks": int(round(fold_u * float(FOLD_TICKS))),
		"genera_count": DINOSAUR_GENERA.size()
	}
`;
  return {
    'project.godot': buildGodotProjectFile('Shift-Mech & PaleoPark Sim (Godot 4.4.1)'),
    'scenes/main.tscn': mainTscn,
    'scripts/main_world.gd': mainGd,
    'scripts/sim_harness_180.gd': buildSharedSimHarness180Gd('shiftmech_and_paleopark_sim_gd4'),
  };
}

const WEB_BUILDERS = {
  wishshow_live_stage: buildWishShowWebHtml,
  episodic_cartoon_studio: buildEpisodicCartoonWebHtml,
  snapbrick_starknights_coop: buildSnapBrickCoopWebHtml,
  shiftmech_and_paleopark_sim: buildShiftMechPaleoWebHtml,
};

const GODOT_BUILDERS = {
  wishshow_live_stage_gd4: buildGodotWorld1WishShow,
  episodic_cartoon_studio_gd4: buildGodotWorld2EpisodicCartoon,
  snapbrick_starknights_coop_gd4: buildGodotWorld3SnapBrickCoop,
  shiftmech_and_paleopark_sim_gd4: buildGodotWorld4ShiftMechPaleo,
};

export function buildShowAndGenreWorlds({
  webOutDir = DEFAULT_WEB_OUT_DIR,
  godotOutDir = DEFAULT_GODOT_OUT_DIR,
} = {}) {
  mkdirSync(webOutDir, { recursive: true });
  mkdirSync(godotOutDir, { recursive: true });

  const webOutputs = [];
  const godotOutputs = [];

  for (const meta of SHOW_AND_GENRE_WORLDS_MANIFEST) {
    // 1. WebGL2 HTML5 counterpart (< 56 KB)
    const html = WEB_BUILDERS[meta.slug](meta);
    const htmlBytes = Buffer.byteLength(html, 'utf8');
    if (htmlBytes >= MAX_WORLD_HTML_BYTES) {
      throw new Error(`${meta.slug}: HTML size ${htmlBytes} B >= ${MAX_WORLD_HTML_BYTES} B limit`);
    }
    const webPath = join(webOutDir, meta.webFile);
    writeFileSync(webPath, html, 'utf8');
    webOutputs.push({
      slug: meta.slug,
      file: meta.webFile,
      path: webPath,
      bytes: htmlBytes,
    });

    // 2. Native Godot 4.4.1-stable 3D project
    const projFiles = GODOT_BUILDERS[meta.godotSlug]();
    const projDir = join(godotOutDir, meta.godotSlug);
    const writtenFiles = [];
    let totalBytes = 0;
    for (const [relPath, content] of Object.entries(projFiles)) {
      const absPath = join(projDir, relPath);
      mkdirSync(dirname(absPath), { recursive: true });
      writeFileSync(absPath, content, 'utf8');
      const b = Buffer.byteLength(content, 'utf8');
      totalBytes += b;
      writtenFiles.push({ relPath, path: absPath, bytes: b });
    }
    godotOutputs.push({
      slug: meta.godotSlug,
      webSlug: meta.slug,
      dir: projDir,
      files: writtenFiles,
      totalBytes,
    });
  }

  return {
    manifestCount: SHOW_AND_GENRE_WORLDS_MANIFEST.length,
    webOutDir,
    godotOutDir,
    webOutputs,
    godotOutputs,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const res = buildShowAndGenreWorlds();
  console.log('SHOW_AND_GENRE_WORLDS_BUILT', JSON.stringify({
    worlds: res.manifestCount,
    web: res.webOutputs.map((w) => ({ slug: w.slug, bytes: w.bytes })),
    godot: res.godotOutputs.map((g) => ({ slug: g.slug, files: g.files.length, totalBytes: g.totalBytes })),
  }));
}
