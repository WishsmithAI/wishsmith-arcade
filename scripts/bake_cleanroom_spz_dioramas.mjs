#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Clean-Room Procedural .spz Gaussian-Splat Diorama Baker for Era IV (G18 Clocktower Mystery).
// 100% deterministic mathematical synthesis (zero closed APIs, zero third-party scans, zero CDN deps).
// Outputs gzipped compact SoA .spz binary + manifest.json (< 180 KB total).

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(REPO_ROOT, 'public_portal', 'assets', 'play', 'splats');

export const WSPZ_MAGIC = 0x5a505357; // 'WSPZ' little-endian
export const WSPZ_VERSION = 1;
export const WSPZ_HEADER_BYTES = 24;
export const MAX_TOTAL_BYTES = 180 * 1024; // 180 KB strict budget

function createMulberry32(seed) {
  let a = (seed >>> 0) || 0x20260418;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Generates clean-room painterly Gaussian splats for the G18 Clocktower Manor Courtyard.
 * Arranged strictly around the outer scenic ring and lofty clocktower silhouette so the
 * playable courtyard center stays crisp and unobstructed for stealth navigation & Rapier3D props.
 */
export function synthesizeG18ClocktowerSplats(seed = 20260418) {
  const rng = createMulberry32(seed);
  const boundsMin = -28.0;
  const boundsMax = 28.0;

  const xs = [];
  const ys = [];
  const zs = [];
  const rs = [];
  const gs = [];
  const bs = [];
  const as = [];
  const ss = [];

  function pushSplat(x, y, z, r, g, b, alpha, scale) {
    xs.push(clamp(x, boundsMin, boundsMax));
    ys.push(clamp(y, boundsMin, boundsMax));
    zs.push(clamp(z, boundsMin, boundsMax));
    rs.push(clamp(Math.round(r), 0, 255));
    gs.push(clamp(Math.round(g), 0, 255));
    bs.push(clamp(Math.round(b), 0, 255));
    as.push(clamp(Math.round(alpha * 255), 12, 255));
    ss.push(clamp(Math.round(((clamp(scale, 0.12, 3.0) - 0.12) / (3.0 - 0.12)) * 255), 0, 255));
  }

  // 1. Towering North Clocktower Facade & Spire (z ~ -17.5..-22, y ~ 0..23)
  for (let i = 0; i < 1600; i++) {
    const face = i % 4;
    const h = rng() * 16.5;
    const w = (rng() - 0.5) * 7.2;
    const d = (rng() - 0.5) * 6.4;
    let x = w;
    let z = -19.2 + d;
    if (face === 0) z = -16.0 + (rng() - 0.5) * 0.45;
    else if (face === 1) z = -22.4 + (rng() - 0.5) * 0.45;
    else if (face === 2) x = -3.6 + (rng() - 0.5) * 0.45;
    else x = 3.6 + (rng() - 0.5) * 0.45;

    const stoneTone = 62 + (rng() - 0.5) * 26 + (h / 16.5) * 24;
    const warmEdge = Math.abs(x) > 3.1 ? 14 : 0;
    pushSplat(x, h, z, stoneTone + warmEdge * 0.7, stoneTone + 6 + warmEdge * 0.4, stoneTone + 22, 0.72 + rng() * 0.22, 0.48 + rng() * 0.55);
  }

  // Spire pyramid roof (y ~ 16.5..24.5)
  for (let i = 0; i < 520; i++) {
    const u = rng();
    const y = 16.5 + u * 8.0;
    const half = (1 - u) * 3.9;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * half * (0.88 + rng() * 0.18);
    const z = -19.2 + Math.sin(ang) * half * (0.88 + rng() * 0.18);
    pushSplat(x, y, z, 38 + u * 45, 58 + u * 55, 108 + u * 78, 0.78, 0.42 + (1 - u) * 0.45);
  }

  // 2. Illuminated Brass & Amber Clock Face + Hands (z ~ -15.65, y ~ 11.4)
  const cfY = 11.4;
  const cfZ = -15.65;
  for (let i = 0; i < 420; i++) {
    const ang = (i / 420) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    const isRim = i % 3 === 0;
    const rad = isRim ? (2.55 + (rng() - 0.5) * 0.22) : Math.sqrt(rng()) * 2.42;
    const x = Math.cos(ang) * rad;
    const y = cfY + Math.sin(ang) * rad;
    if (isRim) {
      pushSplat(x, y, cfZ, 245, 192, 66, 0.92, 0.36 + rng() * 0.2);
    } else {
      const glow = 1.0 - (rad / 2.55) * 0.25;
      pushSplat(x, y, cfZ - 0.06, 255 * glow, 236 * glow, 178 * glow, 0.84, 0.42 + rng() * 0.25);
    }
  }
  // Hour & Minute Clock Hands (painterly indigo silhouettes)
  for (let k = 0; k < 48; k++) {
    const t = k / 47;
    pushSplat(t * 1.45, cfY + t * 0.75, cfZ + 0.12, 24, 32, 68, 0.95, 0.22);
    pushSplat(-t * 0.45, cfY + t * 1.85, cfZ + 0.14, 24, 32, 68, 0.95, 0.20);
  }

  // 3. Cloister Arches & Perimeter Garden Hedgerows (radius 18..24 around courtyard)
  for (let arch = 0; arch < 12; arch++) {
    const baseAng = (arch / 12) * Math.PI * 2;
    // Skip direct north clocktower footprint
    if (Math.sin(baseAng) < -0.78 && Math.abs(Math.cos(baseAng)) < 0.42) continue;
    const rad = 19.6;
    const cx = Math.cos(baseAng) * rad;
    const cz = Math.sin(baseAng) * rad;
    const tx = -Math.sin(baseAng);
    const tz = Math.cos(baseAng);

    for (let j = 0; j < 180; j++) {
      const part = j % 3;
      let px = cx;
      let py = 0;
      let pz = cz;
      if (part === 0) {
        // Twin stone piers
        const side = j % 2 === 0 ? -2.2 : 2.2;
        py = rng() * 5.2;
        px = cx + tx * side + (rng() - 0.5) * 0.65;
        pz = cz + tz * side + (rng() - 0.5) * 0.65;
        const c = 68 + rng() * 34;
        pushSplat(px, py, pz, c, c + 10, c + 28, 0.74, 0.48 + rng() * 0.4);
      } else if (part === 1) {
        // Vaulted arch curve
        const theta = rng() * Math.PI;
        const along = Math.cos(theta) * 2.2;
        py = 5.0 + Math.sin(theta) * 2.1 + (rng() - 0.5) * 0.35;
        px = cx + tx * along + (rng() - 0.5) * 0.5;
        pz = cz + tz * along + (rng() - 0.5) * 0.5;
        pushSplat(px, py, pz, 84 + rng() * 30, 96 + rng() * 28, 134 + rng() * 35, 0.76, 0.46 + rng() * 0.35);
      } else {
        // Moonlit emerald-teal ivy tufts draping over cloister
        const along = (rng() - 0.5) * 5.2;
        py = 0.8 + rng() * 6.2;
        px = cx + tx * along + (rng() - 0.5) * 1.1;
        pz = cz + tz * along + (rng() - 0.5) * 1.1;
        pushSplat(px, py, pz, 34 + rng() * 28, 126 + rng() * 54, 114 + rng() * 48, 0.68, 0.55 + rng() * 0.55);
      }
    }
  }

  // 4. Warm Amber & Cyan Hanging Lantern Halos around perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.22;
    const lx = Math.cos(a) * 15.8;
    const lz = Math.sin(a) * 15.8;
    const ly = 4.6 + (i % 2) * 0.7;
    const isCyan = i % 2 === 1;
    for (let k = 0; k < 56; k++) {
      const r = Math.pow(rng(), 1.6) * 2.1;
      const th = rng() * Math.PI * 2;
      const ph = (rng() - 0.5) * Math.PI;
      const ox = Math.cos(th) * Math.cos(ph) * r;
      const oy = Math.sin(ph) * r;
      const oz = Math.sin(th) * Math.cos(ph) * r;
      const falloff = clamp(1 - r / 2.2, 0.2, 1);
      if (isCyan) {
        pushSplat(lx + ox, ly + oy, lz + oz, 96 * falloff, 218 * falloff, 255 * falloff, 0.35 + falloff * 0.52, 0.32 + (1 - falloff) * 0.72);
      } else {
        pushSplat(lx + ox, ly + oy, lz + oz, 255 * falloff, 204 * falloff, 96 * falloff, 0.35 + falloff * 0.52, 0.32 + (1 - falloff) * 0.72);
      }
    }
  }

  // 5. Painterly Moonlight Mist Ribbon & Starlit Canopy Wisps (high overhead + outer moat)
  for (let i = 0; i < 1200; i++) {
    const isSky = i < 650;
    if (isSky) {
      const ang = rng() * Math.PI * 2;
      const rad = 12.0 + rng() * 14.5;
      const y = 12.5 + rng() * 11.0;
      const shimmer = rng();
      pushSplat(
        Math.cos(ang) * rad,
        y,
        Math.sin(ang) * rad,
        shimmer > 0.8 ? 236 : 92 + rng() * 58,
        shimmer > 0.8 ? 242 : 138 + rng() * 64,
        210 + rng() * 45,
        shimmer > 0.8 ? 0.72 : 0.28 + rng() * 0.24,
        shimmer > 0.8 ? 0.28 + rng() * 0.22 : 1.05 + rng() * 1.45
      );
    } else {
      const ang = rng() * Math.PI * 2;
      const rad = 16.5 + rng() * 9.5;
      const y = 0.25 + rng() * 2.2;
      pushSplat(
        Math.cos(ang) * rad,
        y,
        Math.sin(ang) * rad,
        68 + rng() * 44,
        104 + rng() * 54,
        164 + rng() * 58,
        0.22 + rng() * 0.22,
        1.15 + rng() * 1.35
      );
    }
  }

  const numPoints = xs.length;
  // Quantize to compact SoA TypedArrays
  const posX = new Int16Array(numPoints);
  const posY = new Int16Array(numPoints);
  const posZ = new Int16Array(numPoints);
  const colR = new Uint8Array(numPoints);
  const colG = new Uint8Array(numPoints);
  const colB = new Uint8Array(numPoints);
  const alpha = new Uint8Array(numPoints);
  const scale = new Uint8Array(numPoints);

  const invRange = 2.0 / (boundsMax - boundsMin);
  for (let i = 0; i < numPoints; i++) {
    const nx = (xs[i] - boundsMin) * invRange - 1.0;
    const ny = (ys[i] - boundsMin) * invRange - 1.0;
    const nz = (zs[i] - boundsMin) * invRange - 1.0;
    posX[i] = clamp(Math.round(nx * 32767), -32767, 32767);
    posY[i] = clamp(Math.round(ny * 32767), -32767, 32767);
    posZ[i] = clamp(Math.round(nz * 32767), -32767, 32767);
    colR[i] = rs[i];
    colG[i] = gs[i];
    colB[i] = bs[i];
    alpha[i] = as[i];
    scale[i] = ss[i];
  }

  return {
    numPoints,
    boundsMin,
    boundsMax,
    seed,
    posX, posY, posZ,
    colR, colG, colB,
    alpha, scale
  };
}

export function encodeSpzPayload(splats) {
  const n = splats.numPoints;
  const totalRaw = WSPZ_HEADER_BYTES + n * (2 * 3 + 5);
  const buf = new ArrayBuffer(totalRaw);
  const dv = new DataView(buf);
  dv.setUint32(0, WSPZ_MAGIC, true);
  dv.setUint32(4, WSPZ_VERSION, true);
  dv.setUint32(8, n, true);
  dv.setUint32(12, 0x03, true); // bit0=int16 pos, bit1=rgba8+scale8
  dv.setFloat32(16, splats.boundsMin, true);
  dv.setFloat32(20, splats.boundsMax, true);

  let offset = WSPZ_HEADER_BYTES;
  const copyTyped = (typedArr) => {
    const bytes = new Uint8Array(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
    new Uint8Array(buf, offset, bytes.byteLength).set(bytes);
    offset += bytes.byteLength;
  };
  copyTyped(splats.posX);
  copyTyped(splats.posY);
  copyTyped(splats.posZ);
  copyTyped(splats.colR);
  copyTyped(splats.colG);
  copyTyped(splats.colB);
  copyTyped(splats.alpha);
  copyTyped(splats.scale);

  const rawBuf = Buffer.from(buf);
  const gzipBuf = zlib.gzipSync(rawBuf, { level: 9 });
  return { rawBuf, gzipBuf };
}

export function decodeSpzPayload(gzipBuf) {
  const raw = zlib.gunzipSync(gzipBuf);
  if (raw.byteLength < WSPZ_HEADER_BYTES) throw new Error('SPZ payload too small');
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const magic = dv.getUint32(0, true);
  const version = dv.getUint32(4, true);
  const numPoints = dv.getUint32(8, true);
  const flags = dv.getUint32(12, true);
  const boundsMin = dv.getFloat32(16, true);
  const boundsMax = dv.getFloat32(20, true);
  if (magic !== WSPZ_MAGIC) throw new Error(`Invalid SPZ magic: 0x${magic.toString(16)}`);
  if (version !== WSPZ_VERSION) throw new Error(`Unsupported SPZ version: ${version}`);
  const expected = WSPZ_HEADER_BYTES + numPoints * 11;
  if (raw.byteLength !== expected) throw new Error(`SPZ length mismatch: got ${raw.byteLength}, expected ${expected}`);

  let offset = WSPZ_HEADER_BYTES;
  const readI16 = () => {
    const out = new Int16Array(numPoints);
    for (let i = 0; i < numPoints; i++) out[i] = dv.getInt16(offset + i * 2, true);
    offset += numPoints * 2;
    return out;
  };
  const readU8 = () => {
    const out = new Uint8Array(raw.buffer, raw.byteOffset + offset, numPoints);
    offset += numPoints;
    return out;
  };
  const posX = readI16();
  const posY = readI16();
  const posZ = readI16();
  const colR = readU8();
  const colG = readU8();
  const colB = readU8();
  const alpha = readU8();
  const scale = readU8();
  return { magic, version, numPoints, flags, boundsMin, boundsMax, posX, posY, posZ, colR, colG, colB, alpha, scale };
}

export function bakeAllCleanroomSpzDioramas({ outDir = OUT_DIR, writeDisk = true } = {}) {
  const g18Splats = synthesizeG18ClocktowerSplats(20260418);
  const { rawBuf, gzipBuf } = encodeSpzPayload(g18Splats);
  const sha256 = crypto.createHash('sha256').update(gzipBuf).digest('hex');

  const manifest = {
    schema: 'wishsmith.cleanroom.spz.v1',
    license: 'MIT OR Apache-2.0',
    provenance: '100% clean-room procedural mathematical synthesis (zero closed APIs, zero third-party scans)',
    generatedBy: 'scripts/bake_cleanroom_spz_dioramas.mjs',
    budgetBytesMax: MAX_TOTAL_BYTES,
    assets: {
      G18: {
        genreId: 'G18',
        slug: 'clocktower_stealth_mystery_3d',
        eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT',
        file: 'g18_clocktower_diorama.spz',
        url: '/assets/play/splats/g18_clocktower_diorama.spz',
        numPoints: g18Splats.numPoints,
        bytesRaw: rawBuf.byteLength,
        bytesGzip: gzipBuf.byteLength,
        bounds: [g18Splats.boundsMin, g18Splats.boundsMax],
        seed: g18Splats.seed,
        sha256
      }
    }
  };
  const manifestJson = JSON.stringify(manifest, null, 2) + '\n';
  const totalBytes = gzipBuf.byteLength + Buffer.byteLength(manifestJson, 'utf8');
  if (totalBytes >= MAX_TOTAL_BYTES) {
    throw new Error(`SPZ diorama bundle exceeded 180 KB budget: ${totalBytes} bytes`);
  }

  if (writeDisk) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'g18_clocktower_diorama.spz'), gzipBuf);
    fs.writeFileSync(path.join(outDir, 'manifest.json'), manifestJson, 'utf8');
  }

  return { manifest, gzipBuf, rawBuf, totalBytes };
}

function runSelfTest() {
  const a = bakeAllCleanroomSpzDioramas({ writeDisk: false });
  const b = bakeAllCleanroomSpzDioramas({ writeDisk: false });
  if (a.manifest.assets.G18.sha256 !== b.manifest.assets.G18.sha256) {
    throw new Error('Determinism check failed: SHA-256 mismatch across two bakes');
  }
  const decoded = decodeSpzPayload(a.gzipBuf);
  if (decoded.numPoints !== a.manifest.assets.G18.numPoints || decoded.numPoints < 4000) {
    throw new Error(`Unexpected decoded splat count: ${decoded.numPoints}`);
  }
  let nonZeroColors = 0;
  for (let i = 0; i < decoded.numPoints; i++) {
    if (decoded.colR[i] + decoded.colG[i] + decoded.colB[i] > 0) nonZeroColors++;
  }
  if (nonZeroColors !== decoded.numPoints) {
    throw new Error(`Found ${decoded.numPoints - nonZeroColors} zero-color splats`);
  }
  console.log(JSON.stringify({
    ok: true,
    selfTest: true,
    numPoints: decoded.numPoints,
    bytesRaw: a.rawBuf.byteLength,
    bytesGzip: a.gzipBuf.byteLength,
    totalBytes: a.totalBytes,
    budgetBytesMax: MAX_TOTAL_BYTES,
    sha256: a.manifest.assets.G18.sha256
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const isSelfTest = process.argv.includes('--self-test');
  if (isSelfTest) {
    runSelfTest();
  } else {
    const res = bakeAllCleanroomSpzDioramas({ writeDisk: true });
    console.log(JSON.stringify({
      ok: true,
      baked: true,
      outDir: OUT_DIR,
      numPoints: res.manifest.assets.G18.numPoints,
      bytesRaw: res.rawBuf.byteLength,
      bytesGzip: res.gzipBuf.byteLength,
      totalBytes: res.totalBytes,
      budgetBytesMax: MAX_TOTAL_BYTES,
      sha256: res.manifest.assets.G18.sha256
    }, null, 2));
  }
}
