// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// ghost_replay.mjs - zero-dependency 30 Hz ghost recorder, replay cursor and
// compact URL-hash codec. MIT licensed, original code.
//
// Pure ES module: nothing touches the DOM, window, Buffer or any global at
// import time, so it loads in browsers, workers and Node alike.
//
// Frame shape: { x, y, z, ry, s? }
//   x, y, z : position in world units
//   ry      : yaw in radians (rotation about +Y), stored in (-PI, PI]
//   s       : optional per-frame scalar (speed, score, ...)

export const GHOST_HZ = 30;
export const GHOST_STEP = 1 / GHOST_HZ;
export const GHOST_HASH_PREFIX = '#ghost=';

// Quantization steps of the hash codec (see README for the tolerance contract).
export const POS_STEPS_PER_UNIT = 100; // position resolution 0.01 units
export const YAW_STEPS_PER_TURN = 1024; // yaw resolution ~0.35 degrees
export const SCALAR_STEPS_PER_UNIT = 100; // scalar resolution 0.01
export const POS_TOLERANCE = 0.5 / POS_STEPS_PER_UNIT; // max abs error per axis
export const YAW_TOLERANCE = Math.PI / YAW_STEPS_PER_TURN; // max abs angular error
export const SCALAR_TOLERANCE = 0.5 / SCALAR_STEPS_PER_UNIT;

const TAU = Math.PI * 2;
const FORMAT_VERSION = 1;
const FLAG_SCALAR = 1;
const MAX_ABS_Q = 1 << 22; // quantized absolute magnitude limit (+-41943 units)
const MAX_STRIDE = 8;
const DEFAULT_ENCODE_MAX_CHARS = 8000;
const DEFAULT_DECODE_MAX_CHARS = 65536;
const DEFAULT_DECODE_MAX_FRAMES = 5400; // 180 s at 30 Hz

// ---------------------------------------------------------------- helpers

function finiteOr(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function wrapAngle(a) {
  // Result in (-PI, PI].
  let r = a % TAU;
  if (r > Math.PI) r -= TAU;
  else if (r <= -Math.PI) r += TAU;
  return r;
}

function lerpAngle(a, b, t) {
  return wrapAngle(a + wrapAngle(b - a) * t);
}

function yawFromQuaternion(q) {
  const x = finiteOr(q.x, 0);
  const y = finiteOr(q.y, 0);
  const z = finiteOr(q.z, 0);
  const w = finiteOr(q.w, 1);
  return Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x));
}

function readPos(pos, fallback) {
  if (Array.isArray(pos) || ArrayBuffer.isView(pos)) {
    return {
      x: finiteOr(pos[0], fallback.x),
      y: finiteOr(pos[1], fallback.y),
      z: finiteOr(pos[2], fallback.z),
    };
  }
  if (pos && typeof pos === 'object') {
    return {
      x: finiteOr(pos.x, fallback.x),
      y: finiteOr(pos.y, fallback.y),
      z: finiteOr(pos.z, fallback.z),
    };
  }
  return { x: fallback.x, y: fallback.y, z: fallback.z };
}

function readYaw(rot, fallback) {
  if (typeof rot === 'number') return Number.isFinite(rot) ? wrapAngle(rot) : fallback;
  if (rot && typeof rot === 'object') {
    if ('w' in rot) return wrapAngle(yawFromQuaternion(rot));
    if ('y' in rot && Number.isFinite(rot.y)) return wrapAngle(rot.y); // Euler-like {x,y,z}
  }
  return fallback;
}

// ----------------------------------------------------------------- sampling

/**
 * Interpolated sample of a frame list at time t (seconds, 30 Hz timeline).
 * Time is clamped to [0, duration]. Returns {x,y,z,ry} (+ s when present),
 * or null for an empty list. Pass `out` to reuse an object.
 */
export function sampleGhostFrames(frames, t, out) {
  if (!frames || !frames.length) return null;
  const n = frames.length;
  const tt = Math.max(0, finiteOr(t, 0));
  const f = Math.min(tt * GHOST_HZ, n - 1);
  const i = Math.floor(f);
  const j = Math.min(i + 1, n - 1);
  const k = f - i;
  const a = frames[i];
  const b = frames[j];
  const o = out || {};
  o.x = a.x + (b.x - a.x) * k;
  o.y = a.y + (b.y - a.y) * k;
  o.z = a.z + (b.z - a.z) * k;
  o.ry = lerpAngle(a.ry, b.ry, k);
  if (typeof a.s === 'number' && typeof b.s === 'number') o.s = a.s + (b.s - a.s) * k;
  else if (typeof a.s === 'number') o.s = a.s;
  else if ('s' in o) delete o.s;
  return o;
}

// ----------------------------------------------------------------- recorder

/**
 * createGhostRecorder(opts)
 *   opts.maxSeconds  recording cap in seconds (default 120)
 *   opts.maxFrames   explicit frame cap (overrides maxSeconds)
 *   opts.maxDt       largest dt accepted per tick (default 0.25 s)
 *   opts.onLimit     called once when the cap stops a recording
 *
 * tick(dt, pos, rot, scalar)
 *   pos    {x,y,z} or [x,y,z]
 *   rot    yaw radians, or a quaternion {x,y,z,w}, or {y} Euler-like, or omitted
 *   scalar optional finite number stored as frame.s
 * Returns true while the recorder is active.
 */
export function createGhostRecorder(opts = {}) {
  const maxSeconds = finiteOr(opts.maxSeconds, 120);
  const maxFrames = Math.max(
    2,
    Math.floor(finiteOr(opts.maxFrames, Math.floor(maxSeconds * GHOST_HZ) + 1)),
  );
  const maxDt = finiteOr(opts.maxDt, 0.25);
  const onLimit = typeof opts.onLimit === 'function' ? opts.onLimit : null;

  let frames = [];
  let recording = false;
  let full = false;
  let elapsed = 0;
  let nextIndex = 1;
  let prev = null; // {t,x,y,z,ry,s?}
  const scratch = {};

  function pushFrame(x, y, z, ry, s) {
    const fr = { x, y, z, ry: wrapAngle(ry) };
    if (typeof s === 'number') fr.s = s;
    frames.push(fr);
  }

  function finishFull() {
    full = true;
    recording = false;
    if (onLimit) {
      try {
        onLimit(frames.length);
      } catch (_e) {
        /* user callback errors must not break recording state */
      }
    }
  }

  const api = {
    start() {
      frames = [];
      recording = true;
      full = false;
      elapsed = 0;
      nextIndex = 1;
      prev = null;
      return api;
    },
    stop() {
      recording = false;
      return api;
    },
    reset() {
      frames = [];
      recording = false;
      full = false;
      elapsed = 0;
      nextIndex = 1;
      prev = null;
      return api;
    },
    isRecording() {
      return recording;
    },
    isFull() {
      return full;
    },
    tick(dt, pos, rot, scalar) {
      if (!recording) return false;
      const step = Math.min(Math.max(finiteOr(dt, 0), 0), maxDt);
      const fb = prev || { x: 0, y: 0, z: 0, ry: 0 };
      const p = readPos(pos, fb);
      const ry = readYaw(rot, fb.ry);
      const s = Number.isFinite(scalar) ? scalar : undefined;

      if (!prev) {
        pushFrame(p.x, p.y, p.z, ry, s);
        prev = { t: 0, x: p.x, y: p.y, z: p.z, ry, s };
        return true;
      }

      const t0 = prev.t;
      const t1 = elapsed + step;
      while (nextIndex * GHOST_STEP <= t1 + 1e-9) {
        const ts = nextIndex * GHOST_STEP;
        const span = t1 - t0;
        const k = span > 1e-12 ? Math.min(Math.max((ts - t0) / span, 0), 1) : 1;
        const sv =
          typeof prev.s === 'number' && typeof s === 'number'
            ? prev.s + (s - prev.s) * k
            : s;
        pushFrame(
          prev.x + (p.x - prev.x) * k,
          prev.y + (p.y - prev.y) * k,
          prev.z + (p.z - prev.z) * k,
          lerpAngle(prev.ry, ry, k),
          sv,
        );
        nextIndex++;
        if (frames.length >= maxFrames) {
          elapsed = t1;
          prev = { t: t1, x: p.x, y: p.y, z: p.z, ry, s };
          finishFull();
          return false;
        }
      }
      elapsed = t1;
      prev = { t: t1, x: p.x, y: p.y, z: p.z, ry, s };
      return true;
    },
    getFrames() {
      return frames.slice();
    },
    /** Replace the stored frames (for example with decoded ones) for replay. */
    loadFrames(list) {
      recording = false;
      full = false;
      frames = [];
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length && i < maxFrames; i++) {
          const f = list[i];
          if (!f) continue;
          pushFrame(finiteOr(f.x, 0), finiteOr(f.y, 0), finiteOr(f.z, 0), finiteOr(f.ry, 0),
            Number.isFinite(f.s) ? f.s : undefined);
        }
      }
      return api;
    },
    frameCount() {
      return frames.length;
    },
    duration() {
      return frames.length > 1 ? (frames.length - 1) * GHOST_STEP : 0;
    },
    /** Interpolated {x,y,z,ry[,s]} at time t for driving a ghost mesh; null if empty. */
    sampleAt(t, out) {
      return sampleGhostFrames(frames, t, out || scratch);
    },
    encode(encodeOpts) {
      return encodeGhostHash(frames, encodeOpts);
    },
  };
  return api;
}

/**
 * createGhostPlayer(frames, opts) - time cursor over a frame list.
 *   opts.loop (default false)
 * update(dt) advances and returns the sample; done() is true at the end (non-loop).
 */
export function createGhostPlayer(frames, opts = {}) {
  let list = Array.isArray(frames) ? frames : [];
  const loop = !!opts.loop;
  let time = 0;
  const out = {};
  const dur = () => (list.length > 1 ? (list.length - 1) * GHOST_STEP : 0);
  return {
    setFrames(f) {
      list = Array.isArray(f) ? f : [];
      time = 0;
    },
    update(dt) {
      time += Math.max(0, finiteOr(dt, 0));
      const d = dur();
      if (loop && d > 0) time %= d;
      else if (time > d) time = d;
      return sampleGhostFrames(list, time, out);
    },
    seek(t) {
      time = Math.min(Math.max(0, finiteOr(t, 0)), dur());
      return sampleGhostFrames(list, time, out);
    },
    time() {
      return time;
    },
    duration: dur,
    done() {
      return !loop && time >= dur();
    },
  };
}

// ------------------------------------------------------------------ base64url

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_REV = (() => {
  const t = new Int16Array(128).fill(-1);
  for (let i = 0; i < 64; i++) t[B64.charCodeAt(i)] = i;
  return t;
})();

export function bytesToBase64Url(bytes) {
  let out = '';
  const n = bytes.length;
  let i = 0;
  for (; i + 2 < n; i += 3) {
    const v = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64[(v >> 18) & 63] + B64[(v >> 12) & 63] + B64[(v >> 6) & 63] + B64[v & 63];
  }
  if (n - i === 1) {
    const v = bytes[i] << 16;
    out += B64[(v >> 18) & 63] + B64[(v >> 12) & 63];
  } else if (n - i === 2) {
    const v = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += B64[(v >> 18) & 63] + B64[(v >> 12) & 63] + B64[(v >> 6) & 63];
  }
  return out;
}

/** Returns a Uint8Array, or null when the text is not valid base64url. */
export function base64UrlToBytes(text) {
  let s = text;
  if (typeof s !== 'string') return null;
  s = s.replace(/=+$/, '');
  const n = s.length;
  if (n === 0 || n % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((n * 3) / 4));
  let o = 0;
  let acc = 0;
  let bits = 0;
  for (let i = 0; i < n; i++) {
    let c = s.charCodeAt(i);
    if (c === 43) c = 45; // '+' -> '-'
    else if (c === 47) c = 95; // '/' -> '_'
    const v = c < 128 ? B64_REV[c] : -1;
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = (acc >> bits) & 255;
      acc &= (1 << bits) - 1;
    }
  }
  return out.subarray(0, o);
}

// ------------------------------------------------------------------- varints

function writeVarint(arr, value) {
  // value: unsigned integer < 2^31
  let v = value >>> 0;
  while (v >= 128) {
    arr.push((v & 127) | 128);
    v >>>= 7;
  }
  arr.push(v);
}

function zigzag(n) {
  return ((n << 1) ^ (n >> 31)) >>> 0;
}

function unzigzag(v) {
  return (v >>> 1) ^ -(v & 1);
}

function fletcher16(bytes, len) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < len; i++) {
    a = (a + bytes[i]) % 255;
    b = (b + a) % 255;
  }
  return (b << 8) | a;
}

function clampQ(v) {
  return Math.max(-MAX_ABS_Q, Math.min(MAX_ABS_Q, v));
}

// -------------------------------------------------------------------- encode

function encodeBytes(frames, stride, count, hasScalar) {
  const bytes = [FORMAT_VERSION, hasScalar ? FLAG_SCALAR : 0, stride];
  writeVarint(bytes, count);
  let px = 0;
  let py = 0;
  let pz = 0;
  let pyaw = 0;
  let ps = 0;
  for (let n = 0; n < count; n++) {
    const f = frames[n * stride];
    const qx = clampQ(Math.round(finiteOr(f.x, 0) * POS_STEPS_PER_UNIT));
    const qy = clampQ(Math.round(finiteOr(f.y, 0) * POS_STEPS_PER_UNIT));
    const qz = clampQ(Math.round(finiteOr(f.z, 0) * POS_STEPS_PER_UNIT));
    let qyaw = Math.round((wrapAngle(finiteOr(f.ry, 0)) / TAU) * YAW_STEPS_PER_TURN) % YAW_STEPS_PER_TURN;
    if (qyaw < 0) qyaw += YAW_STEPS_PER_TURN;
    let dyaw = qyaw - pyaw;
    if (dyaw >= YAW_STEPS_PER_TURN / 2) dyaw -= YAW_STEPS_PER_TURN;
    else if (dyaw < -YAW_STEPS_PER_TURN / 2) dyaw += YAW_STEPS_PER_TURN;
    writeVarint(bytes, zigzag(qx - px));
    writeVarint(bytes, zigzag(qy - py));
    writeVarint(bytes, zigzag(qz - pz));
    writeVarint(bytes, zigzag(dyaw));
    if (hasScalar) {
      const qs = clampQ(Math.round(finiteOr(f.s, 0) * SCALAR_STEPS_PER_UNIT));
      writeVarint(bytes, zigzag(qs - ps));
      ps = qs;
    }
    px = qx;
    py = qy;
    pz = qz;
    pyaw = qyaw;
  }
  const sum = fletcher16(bytes, bytes.length);
  bytes.push(sum & 255, sum >> 8);
  return bytes;
}

/**
 * encodeGhostHash(frames, opts) -> base64url string (no '#ghost=' prefix unless
 * opts.prefix is true). Returns '' for empty or invalid input.
 *   opts.maxChars  output size cap (default 8000). When the full-rate stream is
 *                  too big the encoder first thins the frames (stride 2, 3, 4,
 *                  decoded back to 30 Hz by interpolation) and then truncates
 *                  the tail. Returns '' only if even 2 frames cannot fit.
 */
export function encodeGhostHash(frames, opts = {}) {
  if (!Array.isArray(frames) || frames.length === 0) return '';
  const maxChars = Math.max(8, Math.floor(finiteOr(opts.maxChars, DEFAULT_ENCODE_MAX_CHARS)));
  const prefix = opts.prefix ? GHOST_HASH_PREFIX : '';
  for (const f of frames) if (!f || typeof f !== 'object') return '';
  const hasScalar = frames.every((f) => Number.isFinite(f.s));

  const attempt = (len, stride) => {
    const count = Math.ceil(len / stride);
    const bytes = encodeBytes(frames, stride, count, hasScalar);
    return Math.ceil((bytes.length * 4) / 3) <= maxChars ? bytes : null;
  };

  let bytes = null;
  for (let stride = 1; stride <= 4 && !bytes; stride++) bytes = attempt(frames.length, stride);
  if (!bytes) {
    let len = frames.length;
    while (!bytes && len > 2) {
      len = Math.floor(len * 0.85);
      bytes = attempt(len, 4);
    }
  }
  if (!bytes) return '';
  return prefix + bytesToBase64Url(bytes);
}

// -------------------------------------------------------------------- decode

function extractPayload(hash) {
  let s = typeof hash === 'string' ? hash.trim() : '';
  if (!s) return '';
  const idx = s.indexOf('ghost=');
  if (idx >= 0) {
    s = s.slice(idx + 6);
    const amp = s.indexOf('&');
    if (amp >= 0) s = s.slice(0, amp);
  } else if (s[0] === '#' || s[0] === '?') {
    s = s.slice(1);
  }
  return s;
}

/**
 * decodeGhostHash(hash, opts) -> frames [{x,y,z,ry[,s]}] at 30 Hz.
 * Accepts '#ghost=<payload>', 'ghost=<payload>' or the bare payload. Never
 * throws; returns [] for anything malformed, checksum-failing or over a cap.
 *   opts.maxChars   payload length cap (default 65536)
 *   opts.maxFrames  decoded frame cap (default 5400 = 180 s)
 */
export function decodeGhostHash(hash, opts = {}) {
  try {
    const maxChars = finiteOr(opts.maxChars, DEFAULT_DECODE_MAX_CHARS);
    const maxFrames = finiteOr(opts.maxFrames, DEFAULT_DECODE_MAX_FRAMES);
    const payload = extractPayload(hash);
    if (!payload || payload.length > maxChars) return [];
    const bytes = base64UrlToBytes(payload);
    if (!bytes || bytes.length < 7) return [];

    const body = bytes.length - 2;
    const want = bytes[body] | (bytes[body + 1] << 8);
    if (fletcher16(bytes, body) !== want) return [];
    if (bytes[0] !== FORMAT_VERSION) return [];
    const flags = bytes[1];
    if ((flags & ~FLAG_SCALAR) !== 0) return [];
    const hasScalar = (flags & FLAG_SCALAR) !== 0;
    const stride = bytes[2];
    if (stride < 1 || stride > MAX_STRIDE) return [];

    let pos = 3;
    const readVar = () => {
      let result = 0;
      let shift = 0;
      for (let i = 0; i < 5; i++) {
        if (pos >= body) return -1;
        const b = bytes[pos++];
        result += (b & 127) * 2 ** shift;
        if ((b & 128) === 0) return result <= 0xffffffff ? result : -1;
        shift += 7;
      }
      return -1;
    };

    const count = readVar();
    if (count < 1) return [];
    const minPerFrame = hasScalar ? 5 : 4;
    if (count * minPerFrame > body - pos) return [];
    const total = (count - 1) * stride + 1;
    if (total > maxFrames) return [];

    const stored = new Array(count);
    let qx = 0;
    let qy = 0;
    let qz = 0;
    let qyaw = 0;
    let qs = 0;
    for (let n = 0; n < count; n++) {
      const a = readVar();
      const b = readVar();
      const c = readVar();
      const d = readVar();
      if (a < 0 || b < 0 || c < 0 || d < 0) return [];
      qx += unzigzag(a);
      qy += unzigzag(b);
      qz += unzigzag(c);
      qyaw = (((qyaw + unzigzag(d)) % YAW_STEPS_PER_TURN) + YAW_STEPS_PER_TURN) % YAW_STEPS_PER_TURN;
      if (Math.abs(qx) > MAX_ABS_Q || Math.abs(qy) > MAX_ABS_Q || Math.abs(qz) > MAX_ABS_Q) return [];
      const yawQ = qyaw >= YAW_STEPS_PER_TURN / 2 ? qyaw - YAW_STEPS_PER_TURN : qyaw;
      const fr = {
        x: qx / POS_STEPS_PER_UNIT,
        y: qy / POS_STEPS_PER_UNIT,
        z: qz / POS_STEPS_PER_UNIT,
        ry: (yawQ / YAW_STEPS_PER_TURN) * TAU,
      };
      if (hasScalar) {
        const e = readVar();
        if (e < 0) return [];
        qs += unzigzag(e);
        if (Math.abs(qs) > MAX_ABS_Q) return [];
        fr.s = qs / SCALAR_STEPS_PER_UNIT;
      }
      stored[n] = fr;
    }
    if (pos !== body) return [];

    if (stride === 1) return stored;
    const out = [];
    for (let n = 0; n < count; n++) {
      const a = stored[n];
      if (n === count - 1) {
        out.push(a);
        break;
      }
      const b = stored[n + 1];
      for (let j = 0; j < stride; j++) {
        const k = j / stride;
        const fr = {
          x: a.x + (b.x - a.x) * k,
          y: a.y + (b.y - a.y) * k,
          z: a.z + (b.z - a.z) * k,
          ry: lerpAngle(a.ry, b.ry, k),
        };
        if (hasScalar) fr.s = a.s + (b.s - a.s) * k;
        out.push(fr);
      }
    }
    return out;
  } catch (_e) {
    return [];
  }
}
