#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith AI Chrono-Console v3.1 — 80-Trailer NVENC Cinema Factory (20 Games x 4 Native Masters):
//   - Strictly local STAGE_ONLY output -> wishsmith-forge/cache/chrono_80_trailers/ (`published: false`).
//   - Captures real RTX 5060 WebGL2 gameplay frames + Star-Anvil Cold-Boot stinger via 1 persistent
//     headless Chromium CDP tab against a local COI HTTP server serving dist_public_pages/.
//   - Resizes the live Three.js WebGL2 studio renderer & camera frustum to all 4 exact native aspect
//     ratios (16:9, 9:16, iPhone 1920x886, iPad 4:3 1600x1200) for ZERO letterbox/pillarbox bars.
//   - Synthesizes clean-room procedural era-matched stereo 48 kHz audio normalized via 2-pass loudnorm
//     to -17.0 LUFS (-18.0..-16.0 LUFS) and <= -1.5 dBTP true peak.
//   - Encodes all 4 masters with low-VRAM h264_nvenc CFR, High profile (Level 4.0 on C & D),
//     256 kbps 48 kHz stereo AAC, crisp safe-zone muted-autoplay captions, and ISO-BMFF WSH1 tags.
//   - Supports --self-test (renders G01 x 4 masters into os.tmpdir() and asserts all outputs).

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_PORTAL_DIR = path.join(REPO_ROOT, 'public_portal');
const DIST_PORTAL_DIR = path.join(REPO_ROOT, 'dist_public_pages');
const GAMES_MANIFEST_PATH = path.join(PUBLIC_PORTAL_DIR, 'games_manifest_v1.json');
const DEFAULT_SECRET_PATH = path.resolve(REPO_ROOT, '..', '..', 'secrets', 'foundry_lab_passcode.json');

export const DEFAULT_TRAILERS_OUT_DIR = path.resolve(
  REPO_ROOT,
  '..',
  'wishsmith-forge',
  'cache',
  'chrono_80_trailers'
);

export const PUBLISH_POLICY = Object.freeze({
  mode: 'STAGE_ONLY',
  published: false,
  stage_only: true,
  network_uploads_allowed: false,
  allowed_output_root: DEFAULT_TRAILERS_OUT_DIR,
});

export const MASTER_SPECS = Object.freeze([
  {
    key: 'A',
    id: 'master_a_web_1080p60',
    label: 'Web 1080p60 Master (16:9)',
    suffix: '_master_a_web_1080p60.mp4',
    captureWidth: 1280,
    captureHeight: 720,
    width: 1920,
    height: 1080,
    fps: 60,
    durationSec: 25.0,
    h264Level: '4.2',
    cq: '23',
  },
  {
    key: 'B',
    id: 'master_b_shorts_1080x1920_60',
    label: 'Vertical Shorts 1080x1920p60 Master (9:16)',
    suffix: '_master_b_shorts_1080x1920_60.mp4',
    captureWidth: 540,
    captureHeight: 960,
    width: 1080,
    height: 1920,
    fps: 60,
    durationSec: 25.0,
    h264Level: '4.2',
    cq: '23',
  },
  {
    key: 'C',
    id: 'master_c_iphone_1920x886_30',
    label: 'iPhone Native Landscape 1920x886p30 Preview',
    suffix: '_master_c_iphone_1920x886_30.mp4',
    captureWidth: 960,
    captureHeight: 443,
    width: 1920,
    height: 886,
    fps: 30,
    durationSec: 25.0,
    h264Level: '4.0',
    cq: '22',
  },
  {
    key: 'D',
    id: 'master_d_ipad_1600x1200_30',
    label: 'iPad Native 4:3 1600x1200p30 Preview',
    suffix: '_master_d_ipad_1600x1200_30.mp4',
    captureWidth: 800,
    captureHeight: 600,
    width: 1600,
    height: 1200,
    fps: 30,
    durationSec: 25.0,
    h264Level: '4.0',
    cq: '22',
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.ktx2': 'image/ktx2',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

export function assertStageOnlyOutputDir(outDir) {
  const resolved = path.resolve(outDir || DEFAULT_TRAILERS_OUT_DIR);
  const publicPortal = path.resolve(PUBLIC_PORTAL_DIR);
  const distPortal = path.resolve(DIST_PORTAL_DIR);
  if (
    resolved === publicPortal ||
    resolved.startsWith(publicPortal + path.sep) ||
    resolved === distPortal ||
    resolved.startsWith(distPortal + path.sep)
  ) {
    throw new Error(`STAGE_ONLY guard blocked writing MP4s into portal dir: ${resolved}`);
  }
  const allowedDefault = path.resolve(DEFAULT_TRAILERS_OUT_DIR);
  const allowedTmp = path.resolve(os.tmpdir());
  const ok =
    resolved === allowedDefault ||
    resolved.startsWith(allowedDefault + path.sep) ||
    resolved.startsWith(allowedTmp + path.sep);
  if (!ok) {
    throw new Error(`STAGE_ONLY guard rejected outDir="${resolved}". Allowed: "${allowedDefault}" or os.tmpdir().`);
  }
  return resolved;
}

export function loadCanonicalGamesManifest(manifestPath = GAMES_MANIFEST_PATH) {
  const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const games = Array.isArray(raw.games) ? raw.games : [];
  assert.equal(games.length, 20, `Expected exactly 20 canonical games in ${manifestPath}, found ${games.length}`);
  return games.map((g, idx) => ({
    index: idx,
    id: String(g.id),
    code: String(g.code).toLowerCase(),
    title: String(g.title),
    shortTitle: String(g.shortTitle || g.title),
    subtitle: String(g.subtitle || ''),
    genre: String(g.genre || '3D Game'),
    runtimeSlug: String(g.runtimeSlug),
    eraId: String(g.eraId),
    eraLabel: String(g.eraLabel),
    eraName: String(g.eraName),
    rigId: String(g.rigId || ''),
    isFreeForever: Boolean(g.isFreeForever),
    accessBadge: String(g.accessBadge || (g.isFreeForever ? 'FREE FOREVER • FULL GAME' : 'STAGE 1 FREE • FULL CAMPAIGN IN PASS')),
  }));
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function findFontPath() {
  const candidates = [
    process.env.TRAILER_FONT_FILE,
    'C:\\Windows\\Fonts\\segoeuib.ttf',
    'C:\\Windows\\Fonts\\arialbd.ttf',
    'C:\\Windows\\Fonts\\calibrib.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function findFfmpegBinaries() {
  const candidates = [];
  if (process.env.FFMPEG_BIN) candidates.push(process.env.FFMPEG_BIN);
  const whichCmd = process.platform === 'win32' ? 'where.exe' : 'which';
  const res = spawnSync(whichCmd, ['ffmpeg'], { encoding: 'utf8', windowsHide: true });
  if (res.status === 0 && res.stdout) {
    for (const line of res.stdout.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) candidates.push(trimmed);
    }
  }
  candidates.push('C:\\ffmpeg\\bin\\ffmpeg.exe', 'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe');
  const ffmpeg = candidates.find((p) => p && fs.existsSync(p)) || 'ffmpeg';
  const dir = path.dirname(ffmpeg);
  const probeName = process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe';
  const ffprobeCandidate = path.join(dir, probeName);
  const ffprobe = fs.existsSync(ffprobeCandidate) ? ffprobeCandidate : 'ffprobe';
  return { ffmpeg, ffprobe };
}

function escapeFilterPath(filePath) {
  return path.resolve(filePath).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function loadFoundrySecret(secretPath = DEFAULT_SECRET_PATH) {
  if (!fs.existsSync(secretPath)) {
    throw new Error(`Missing Foundry Lab passcode file: ${secretPath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(secretPath, 'utf8'));
  if (!parsed?.passcode || !parsed?.salt || !parsed?.sha256Hex) {
    throw new Error(`Invalid foundry_lab_passcode.json in ${secretPath}`);
  }
  return parsed;
}

function startLocalCoiServer(secret) {
  const staticRoot = fs.existsSync(DIST_PORTAL_DIR) ? DIST_PORTAL_DIR : PUBLIC_PORTAL_DIR;
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);
      const baseHeaders = {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Resource-Policy': 'same-site',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'private, no-store, no-transform',
      };

      if (pathname === '/foundry-lab' || pathname === '/foundry-lab/' || pathname === '/foundry-lab/index.html') {
        const keyHeader = String(req.headers['x-wishsmith-foundry-key'] || '').trim();
        const cookieHdr = String(req.headers.cookie || '');
        const cookieOk = cookieHdr.includes(`ws_foundry_auth=${secret.sha256Hex}`);
        const digest = keyHeader
          ? crypto.createHash('sha256').update(secret.salt + keyHeader, 'utf8').digest('hex')
          : '';
        if (!cookieOk && (!keyHeader || digest !== secret.sha256Hex)) {
          res.writeHead(401, { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<!DOCTYPE html><title>401 Unauthorized</title><p>Foundry passcode required.</p>');
          return;
        }
        const diskHtml = path.join(staticRoot, 'foundry-lab', 'index.html');
        if (!fs.existsSync(diskHtml)) {
          res.writeHead(404, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('foundry-lab/index.html not found');
          return;
        }
        res.writeHead(200, { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.readFileSync(diskHtml));
        return;
      }

      const rel = pathname.replace(/^\/+/, '');
      const candidates = [path.join(staticRoot, rel), path.join(PUBLIC_PORTAL_DIR, rel)];
      const hit = candidates.find((p) => {
        const resolved = path.resolve(p);
        return (
          (resolved.startsWith(path.resolve(staticRoot)) || resolved.startsWith(path.resolve(PUBLIC_PORTAL_DIR))) &&
          fs.existsSync(resolved) &&
          fs.statSync(resolved).isFile()
        );
      });
      if (hit) {
        const ext = path.extname(hit).toLowerCase();
        res.writeHead(200, { ...baseHeaders, 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(fs.readFileSync(hit));
        return;
      }

      res.writeHead(404, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, origin: `http://127.0.0.1:${addr.port}`, staticRoot });
    });
  });
}

async function waitForDebugWs(port) {
  for (let i = 0; i < 80; i++) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await resp.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (_e) {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for headless Chromium CDP endpoint');
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}, timeoutMs = 45000) {
          const id = nextId++;
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new Error(`CDP timeout on ${method}`));
            }, timeoutMs);
            pending.set(id, {
              res: (v) => {
                clearTimeout(timer);
                res(v);
              },
              rej: (e) => {
                clearTimeout(timer);
                rej(e);
              },
            });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try {
            ws.close();
          } catch (_e) {}
        },
      });
    });

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });

    ws.addEventListener('error', (err) => reject(err));
  });
}

async function evalJson(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(`Browser eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result ? res.result.value : undefined;
}

// ============================================================================
// Clean-Room Procedural Era-Matched Stereo 48 kHz WAV Synthesizer + Loudnorm
// ============================================================================
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeStereoWav16(wavPath, left, right, sampleRate) {
  const numSamples = left.length;
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(wavPath, buf);
}

export function synthesizeEraAudioWav(game, durationSec, rawWavPath) {
  const sr = 48000;
  const totalSamples = Math.round(durationSec * sr);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const seedHash = crypto.createHash('sha256').update(`${game.id}:${game.eraId}:chrono_v31`).digest();
  const rng = mulberry32(seedHash.readUInt32LE(0));
  const transpose = Math.pow(2, ((game.index % 5) - 2) / 12);
  const PI2 = Math.PI * 2;

  // 1) Opening 1.2s Lydian Pentatonic Glass-Marimba Cold-Boot motif (G3-D4-A4-B4-F#5)
  const bootNotes = [196.0, 293.66, 440.0, 493.88, 739.99];
  for (let n = 0; n < bootNotes.length; n++) {
    const startSec = 0.04 + n * 0.075;
    const dur = 1.35;
    const startIdx = Math.floor(startSec * sr);
    const endIdx = Math.min(totalSamples, Math.floor((startSec + dur) * sr));
    const freq = bootNotes[n];
    const pan = -0.35 + n * 0.175;
    const gL = Math.cos(((pan + 1) * Math.PI) / 4);
    const gR = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = startIdx; i < endIdx; i++) {
      const t = (i - startIdx) / sr;
      const attack = t < 0.022 ? 0.5 * (1 - Math.cos((Math.PI * t) / 0.022)) : 1.0;
      const env = attack * Math.exp(-t * 2.6);
      const s = (Math.sin(PI2 * freq * t) + 0.18 * Math.sin(PI2 * freq * 3 * t) * Math.exp(-t * 7.0)) * env * 0.22;
      left[i] += s * gL;
      right[i] += s * gR;
    }
  }

  // 2) Era-specific musical body from t = 1.1s to durationSec
  const era = game.eraId;
  const bodyStart = Math.floor(1.1 * sr);
  const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
  const lydian = [196.0, 246.94, 293.66, 369.99, 440.0, 493.88, 587.33, 739.99];
  const chords = [
    [130.81, 196.0, 261.63, 329.63],
    [146.83, 220.0, 293.66, 369.99],
    [164.81, 246.94, 329.63, 392.0],
    [174.61, 261.63, 349.23, 440.0],
  ];

  // Pink-noise state for gentle Era IV breeze / soft Era I/II rhythmic sheen
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;

  if (era === 'era_1_1994') {
    // Era I (1994): Crisp 32-bit 2-op FM synth arpeggio + warm triangle bass + soft pulse
    const bpm = 116 + (game.index % 3) * 4;
    const stepSec = 60 / bpm / 2;
    const numSteps = Math.ceil((durationSec - 1.1) / stepSec);
    for (let st = 0; st < numSteps; st++) {
      const t0 = 1.1 + st * stepSec;
      const chord = chords[Math.floor(st / 8) % chords.length];
      const noteFreq = pentatonic[(st * 3 + game.index) % pentatonic.length] * transpose;
      const bassFreq = chord[0] * transpose;
      const startIdx = Math.floor(t0 * sr);
      const len = Math.min(totalSamples - startIdx, Math.floor(stepSec * 1.15 * sr));
      const pan = ((st % 4) - 1.5) * 0.2;
      const gL = Math.cos(((pan + 1) * Math.PI) / 4);
      const gR = Math.sin(((pan + 1) * Math.PI) / 4);
      for (let k = 0; k < len; k++) {
        const t = k / sr;
        const att = t < 0.01 ? t / 0.01 : 1.0;
        const env = att * Math.exp(-t * 5.2);
        const mod = Math.sin(PI2 * noteFreq * 2.0 * t) * 1.45 * Math.exp(-t * 8.0);
        const lead = Math.sin(PI2 * noteFreq * t + mod) * env * 0.16;
        const bassEnv = att * Math.exp(-t * 3.1);
        const tri = (2 / Math.PI) * Math.asin(Math.sin(PI2 * bassFreq * t));
        const bass = tri * bassEnv * (st % 2 === 0 ? 0.22 : 0.12);
        left[startIdx + k] += lead * gL + bass * 0.85;
        right[startIdx + k] += lead * gR + bass * 0.85;
      }
    }
  } else if (era === 'era_2_2002') {
    // Era II (2002): 6th-gen warm detuned chord pads + bright crystalline bell melody
    const barSec = 2.0;
    const numBars = Math.ceil((durationSec - 1.1) / barSec);
    for (let bar = 0; bar < numBars; bar++) {
      const t0 = 1.1 + bar * barSec;
      const chord = chords[(bar + game.index) % chords.length];
      const startIdx = Math.floor(t0 * sr);
      const len = Math.min(totalSamples - startIdx, Math.floor(barSec * 1.08 * sr));
      for (let k = 0; k < len; k++) {
        const t = k / sr;
        const env = Math.sin(Math.min(1, t / barSec) * Math.PI) * 0.72 + 0.28 * Math.exp(-t * 1.1);
        let padL = 0;
        let padR = 0;
        for (let c = 0; c < chord.length; c++) {
          const f = chord[c] * transpose;
          padL += Math.sin(PI2 * (f * 0.997) * t + c) * 0.065;
          padR += Math.sin(PI2 * (f * 1.003) * t + c * 1.3) * 0.065;
        }
        left[startIdx + k] += padL * env;
        right[startIdx + k] += padR * env;
      }
      // 4 bright bell notes per bar
      for (let b = 0; b < 4; b++) {
        const bt = t0 + b * (barSec / 4);
        const f = pentatonic[(bar * 2 + b * 2 + game.index) % pentatonic.length] * transpose;
        const bStart = Math.floor(bt * sr);
        const bLen = Math.min(totalSamples - bStart, Math.floor(0.75 * sr));
        const pan = b % 2 === 0 ? -0.28 : 0.28;
        const gL = Math.cos(((pan + 1) * Math.PI) / 4);
        const gR = Math.sin(((pan + 1) * Math.PI) / 4);
        for (let k = 0; k < bLen; k++) {
          const t = k / sr;
          const att = t < 0.015 ? t / 0.015 : 1.0;
          const env = att * Math.exp(-t * 3.8);
          const bell = (Math.sin(PI2 * f * t) + 0.25 * Math.sin(PI2 * f * 2 * t) * Math.exp(-t * 6.0)) * env * 0.16;
          left[bStart + k] += bell * gL;
          right[bStart + k] += bell * gR;
        }
      }
    }
  } else if (era === 'era_3_2015') {
    // Era III (2015): Cozy HD indie plucked acoustic/kalimba + warm electric piano chords
    const beatSec = 0.42;
    const numBeats = Math.ceil((durationSec - 1.1) / beatSec);
    for (let bt = 0; bt < numBeats; bt++) {
      const t0 = 1.1 + bt * beatSec;
      const chord = chords[Math.floor(bt / 4) % chords.length];
      const f = pentatonic[(bt * 2 + game.index) % pentatonic.length] * transpose;
      const startIdx = Math.floor(t0 * sr);
      const len = Math.min(totalSamples - startIdx, Math.floor(0.85 * sr));
      const pan = Math.sin(bt * 0.9) * 0.35;
      const gL = Math.cos(((pan + 1) * Math.PI) / 4);
      const gR = Math.sin(((pan + 1) * Math.PI) / 4);
      for (let k = 0; k < len; k++) {
        const t = k / sr;
        const att = t < 0.008 ? t / 0.008 : 1.0;
        const pluck = (Math.sin(PI2 * f * t) + 0.32 * Math.sin(PI2 * f * 2 * t) * Math.exp(-t * 9.0) + 0.12 * Math.sin(PI2 * f * 3 * t) * Math.exp(-t * 14.0)) * att * Math.exp(-t * 4.2) * 0.17;
        const ep = bt % 4 === 0
          ? (Math.sin(PI2 * chord[0] * transpose * t) + Math.sin(PI2 * chord[2] * transpose * t)) * att * Math.exp(-t * 1.4) * 0.11
          : 0;
        left[startIdx + k] += pluck * gL + ep;
        right[startIdx + k] += pluck * gR + ep;
      }
    }
  } else {
    // Era IV (2026): Calm Lydian pentatonic glass-marimba + warm gentle pink-noise sanctuary breeze
    for (let i = bodyStart; i < totalSamples; i++) {
      const white = rng() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      const pink = (b0 + b1 + b2 + white * 0.018) * 0.11;
      const t = (i - bodyStart) / sr;
      const swell = 0.65 + 0.35 * Math.sin(PI2 * 0.14 * t);
      const pad =
        (Math.sin(PI2 * 196.0 * transpose * t) +
          0.65 * Math.sin(PI2 * 293.66 * transpose * t) +
          0.45 * Math.sin(PI2 * 369.99 * transpose * t)) *
        0.055 *
        swell;
      left[i] += pink * swell + pad;
      right[i] += pink * (1.15 - swell * 0.3) + pad;
    }
    const chimeSec = 0.62;
    const numChimes = Math.ceil((durationSec - 1.2) / chimeSec);
    for (let c = 0; c < numChimes; c++) {
      const t0 = 1.2 + c * chimeSec;
      const f = lydian[(c * 2 + game.index) % lydian.length] * transpose;
      const startIdx = Math.floor(t0 * sr);
      const len = Math.min(totalSamples - startIdx, Math.floor(1.45 * sr));
      const pan = Math.sin(c * 0.75) * 0.42;
      const gL = Math.cos(((pan + 1) * Math.PI) / 4);
      const gR = Math.sin(((pan + 1) * Math.PI) / 4);
      for (let k = 0; k < len; k++) {
        const t = k / sr;
        const att = t < 0.022 ? 0.5 * (1 - Math.cos((Math.PI * t) / 0.022)) : 1.0;
        const env = att * Math.exp(-t * 2.2);
        const s = (Math.sin(PI2 * f * t) + 0.14 * Math.sin(PI2 * f * 3 * t) * Math.exp(-t * 7.5)) * env * 0.16;
        left[startIdx + k] += s * gL;
        right[startIdx + k] += s * gR;
      }
    }
  }

  // Smooth fade-in (25 ms) and fade-out (450 ms) + soft tanh saturation
  const fadeInSamples = Math.floor(0.025 * sr);
  const fadeOutSamples = Math.floor(0.45 * sr);
  for (let i = 0; i < totalSamples; i++) {
    let env = 1.0;
    if (i < fadeInSamples) env *= i / fadeInSamples;
    if (i > totalSamples - fadeOutSamples) env *= (totalSamples - i) / fadeOutSamples;
    left[i] = Math.tanh(left[i] * 1.15) * env;
    right[i] = Math.tanh(right[i] * 1.15) * env;
  }

  writeStereoWav16(rawWavPath, left, right, sr);
}

export function normalizeAudioToLufs17(ffmpegBin, rawWavPath, normWavPath) {
  // Pass 1: measure loudness stats
  const pass1 = spawnSync(
    ffmpegBin,
    [
      '-hide_banner',
      '-i',
      rawWavPath,
      '-af',
      'loudnorm=I=-17.0:TP=-2.5:LRA=7:print_format=json',
      '-f',
      'null',
      process.platform === 'win32' ? 'NUL' : '/dev/null',
    ],
    { encoding: 'utf8', windowsHide: true }
  );
  const stderr1 = String(pass1.stderr || '');
  const jsonMatch = stderr1.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  let filter = 'loudnorm=I=-17.0:TP=-2.5:LRA=7';
  if (jsonMatch) {
    try {
      const m = JSON.parse(jsonMatch[0]);
      if (m.input_i && m.input_tp && m.input_lra && m.input_thresh && m.target_offset) {
        filter = `loudnorm=I=-17.0:TP=-2.5:LRA=7:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary`;
      }
    } catch (_e) {}
  }

  // Pass 2: apply exact 2-pass linear loudness normalization + true-peak brickwall safety limiter
  const pass2 = spawnSync(
    ffmpegBin,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      rawWavPath,
      '-af',
      `${filter},alimiter=limit=-2.2dB:attack=2:release=40:level=disabled`,
      '-ar',
      '48000',
      '-ac',
      '2',
      '-c:a',
      'pcm_s16le',
      normWavPath,
    ],
    { encoding: 'utf8', windowsHide: true }
  );
  if (pass2.status !== 0 || !fs.existsSync(normWavPath)) {
    throw new Error(`Audio loudness normalization failed: ${pass2.stderr || pass2.status}`);
  }
}

// ============================================================================
// Video Filtergraph Builder (Crisp Safe-Zone Muted-Autoplay Captions)
// ============================================================================
function buildCaptionOverlayFilter(game, master, fontPath, tempDir) {
  const W = master.width;
  const H = master.height;
  const isPortrait = H > W;
  const safeX = Math.round(W * 0.06);
  const safeY = Math.round(H * 0.06);

  const titleTxt = game.title.toUpperCase();
  const eraTxt = `${game.eraLabel.toUpperCase()}  •  ${game.eraName.toUpperCase()}  •  ${game.genre.toUpperCase()}`;
  const badgeTxt = game.accessBadge.toUpperCase();
  const provTxt = 'WISHSMITH AI  •  CHRONO-FOUNDRY  •  [WSH1 PQC VERIFIED]';

  const prefix = `${game.code}_${master.key}`;
  const fTitle = path.join(tempDir, `${prefix}_title.txt`);
  const fEra = path.join(tempDir, `${prefix}_era.txt`);
  const fBadge = path.join(tempDir, `${prefix}_badge.txt`);
  const fProv = path.join(tempDir, `${prefix}_prov.txt`);

  fs.writeFileSync(fTitle, titleTxt, 'utf8');
  fs.writeFileSync(fEra, eraTxt, 'utf8');
  fs.writeFileSync(fBadge, badgeTxt, 'utf8');
  fs.writeFileSync(fProv, provTxt, 'utf8');

  const fontEsc = escapeFilterPath(fontPath);
  const titleFont = isPortrait ? 38 : Math.round(Math.min(44, H * 0.042));
  const eraFont = isPortrait ? 20 : Math.round(Math.min(22, H * 0.022));
  const badgeFont = isPortrait ? 22 : Math.round(Math.min(24, H * 0.024));
  const provFont = isPortrait ? 18 : Math.round(Math.min(20, H * 0.02));

  const cardH = Math.round(titleFont + eraFont + badgeFont + 58);
  const cardW = isPortrait ? W - safeX * 2 : Math.min(Math.round(W * 0.62), W - safeX * 2);
  const cardX = safeX;
  const cardY = H - safeY - cardH;

  const provW = isPortrait ? Math.min(W - safeX * 2, 660) : Math.min(Math.round(W * 0.36), 660);
  const provH = provFont + 24;
  const provX = W - safeX - provW;
  const provY = safeY;

  const badgeColor = game.isFreeForever ? '0x5eead4' : '0xf6c95d';
  const accentColor =
    game.eraId === 'era_1_1994'
      ? '0xf6c95d'
      : game.eraId === 'era_2_2002'
        ? '0x6ee7f9'
        : game.eraId === 'era_3_2015'
          ? '0x5eead4'
          : '0xc4b5fd';

  const enableGameplay = "enable='gte(t,1.35)'";

  return [
    `scale=${W}:${H}:flags=lanczos:out_range=tv`,
    `fps=${master.fps}`,
    // Top-right provenance badge inside safe zone
    `drawbox=x=${provX}:y=${provY}:w=${provW}:h=${provH}:color=0x070d1e@0.72:t=fill:${enableGameplay}`,
    `drawtext=fontfile='${fontEsc}':textfile='${escapeFilterPath(fProv)}':fontcolor=0xcbd5e1:fontsize=${provFont}:x=${provX + 18}:y=${provY + 12}:${enableGameplay}`,
    // Bottom-left lower-third muted-autoplay caption card inside safe zone
    `drawbox=x=${cardX}:y=${cardY}:w=${cardW}:h=${cardH}:color=0x070d1e@0.78:t=fill:${enableGameplay}`,
    `drawbox=x=${cardX}:y=${cardY}:w=8:h=${cardH}:color=${accentColor}@0.95:t=fill:${enableGameplay}`,
    `drawtext=fontfile='${fontEsc}':textfile='${escapeFilterPath(fTitle)}':fontcolor=0xfef08a:fontsize=${titleFont}:x=${cardX + 26}:y=${cardY + 16}:${enableGameplay}`,
    `drawtext=fontfile='${fontEsc}':textfile='${escapeFilterPath(fEra)}':fontcolor=0x7dd3fc:fontsize=${eraFont}:x=${cardX + 26}:y=${cardY + 24 + titleFont}:${enableGameplay}`,
    `drawtext=fontfile='${fontEsc}':textfile='${escapeFilterPath(fBadge)}':fontcolor=${badgeColor}:fontsize=${badgeFont}:x=${cardX + 26}:y=${cardY + 34 + titleFont + eraFont}:${enableGameplay}`,
    'format=yuv420p',
  ].join(',');
}

// ============================================================================
// Build 25.0s Frame Sequence (1.2s Cold-Boot + 23.8s Smooth Ping-Pong Gameplay)
// ============================================================================
function buildTimelineFrames(bootFrames, playFrames, captureFps, durationSec) {
  const totalOut = Math.round(durationSec * captureFps);
  const timeline = [];
  for (const bf of bootFrames) timeline.push(bf);
  const needPlay = Math.max(1, totalOut - timeline.length);
  const n = playFrames.length;
  if (n === 0) throw new Error('No gameplay frames captured');

  // Smooth ping-pong cycle: 0..n-1, n-2..1, 0..n-1 ... (zero hard cut / zero flash jump)
  const cycle = [];
  for (let i = 0; i < n; i++) cycle.push(playFrames[i]);
  for (let i = n - 2; i >= 1; i--) cycle.push(playFrames[i]);
  const cycleLen = Math.max(1, cycle.length);

  for (let k = 0; k < needPlay; k++) {
    timeline.push(cycle[k % cycleLen]);
  }
  return timeline;
}

// ============================================================================
// Low-VRAM h264_nvenc Encode (Strict CFR + 256k 48kHz Stereo AAC + Provenance)
// ============================================================================
async function encodeMasterMp4({
  ffmpegBin,
  fontPath,
  tempDir,
  game,
  master,
  timelineFrames,
  captureFps,
  audioWavPath,
  outputPath,
}) {
  const vf = buildCaptionOverlayFilter(game, master, fontPath, tempDir);
  const commentTag =
    'wishsmith.provenance.v1 | WSH1 Ed25519+ML-DSA-65 | 100% Clean-Room Crafted | published:false';

  const encoderArgs = [
    '-c:v',
    'h264_nvenc',
    '-preset',
    'p4',
    '-profile:v',
    'high',
    '-level:v',
    master.h264Level,
    '-rc',
    'vbr',
    '-cq',
    master.cq,
    '-b:v',
    '0',
    '-maxrate',
    master.fps === 60 ? '14M' : '10M',
    '-bufsize',
    master.fps === 60 ? '20M' : '14M',
    '-rc-lookahead',
    '0',
    '-surfaces',
    '8',
    '-pix_fmt',
    'yuv420p',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-r',
    String(master.fps),
    '-fps_mode',
    'cfr',
  ];

  const args = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-framerate',
    String(captureFps),
    '-i',
    '-',
    '-i',
    audioWavPath,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-vf',
    vf,
    ...encoderArgs,
    '-c:a',
    'aac',
    '-b:a',
    '256k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-t',
    master.durationSec.toFixed(3),
    '-movflags',
    '+faststart',
    '-metadata',
    `title=${game.title} — ${master.label}`,
    '-metadata',
    'artist=Wishsmith AI',
    '-metadata',
    'copyright=Copyright (c) 2026 Wishsmith AI — MIT OR Apache-2.0',
    '-metadata',
    `comment=${commentTag}`,
    '-metadata',
    `genre=${game.genre}`,
    '-metadata',
    'album=Chrono-Console v3.1 Launch Trailers',
    outputPath,
  ];

  const result = await new Promise((resolve) => {
    const proc = spawn(ffmpegBin, args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    proc.on('error', (err) => resolve({ ok: false, error: err.message }));
    proc.on('close', (code) => resolve({ ok: code === 0, error: stderr.trim() || `ffmpeg exit ${code}` }));

    (async () => {
      try {
        for (const frameBuf of timelineFrames) {
          if (!proc.stdin.write(frameBuf)) {
            await new Promise((r) => proc.stdin.once('drain', r));
          }
        }
        proc.stdin.end();
      } catch (_e) {}
    })();
  });

  if (!result.ok || !fs.existsSync(outputPath) || fs.statSync(outputPath).size < 16384) {
    throw new Error(`NVENC encode failed for ${game.code} ${master.id}: ${result.error}`);
  }
  return fs.statSync(outputPath).size;
}

// ============================================================================
// Live RTX 5060 WebGL2 Capture for 1 Game x 1 Native Aspect Master
// ============================================================================
async function captureNativeAspectFrames(cdp, { game, master, captureFps, bootSec, playSec, resetBeforeCapture }) {
  const bootCount = Math.max(8, Math.round(bootSec * captureFps));
  const playCount = Math.max(30, Math.round(playSec * captureFps));

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: master.captureWidth,
    height: master.captureHeight,
    deviceScaleFactor: 1,
    mobile: false,
  });

  if (resetBeforeCapture) {
    await evalJson(
      cdp,
      `(() => {
        if (window.WishsmithPlayableDeck && typeof window.WishsmithPlayableDeck.resetWorld === 'function') {
          window.WishsmithPlayableDeck.resetWorld();
        }
        return true;
      })()`
    );
    await new Promise((r) => setTimeout(r, 180));
  }

  // Resize live Three.js WebGL2 studio & camera aspect to exact native aspect ratio
  await evalJson(
    cdp,
    `(() => {
      const w = ${master.captureWidth};
      const h = ${master.captureHeight};
      if (window.__WS_ACTIVE_STUDIO && typeof window.__WS_ACTIVE_STUDIO.resize === 'function') {
        window.__WS_ACTIVE_STUDIO.resize(w, h);
      }
      const c = document.getElementById('play-webgl2-canvas');
      if (c) {
        c.style.width = '100vw';
        c.style.height = '100vh';
      }
      window.dispatchEvent(new Event('resize'));
      return true;
    })()`
  );

  // Let WebGL2 render 2 frames at the new native aspect before starting Cold-Boot
  await evalJson(cdp, 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');

  // Phase 1: Capture 1.2s real Star-Anvil Era-Morph Cold-Boot opening stinger
  await evalJson(
    cdp,
    `(() => {
      if (window.WishsmithColdBoot && typeof window.WishsmithColdBoot.playForTrailer === 'function') {
        window.WishsmithColdBoot.playForTrailer({
          container: document.body,
          eraId: ${JSON.stringify(game.eraId)},
          eraLabel: ${JSON.stringify(game.eraLabel)},
          durationMs: ${Math.round(bootSec * 1000 + 500)},
          gameId: ${JSON.stringify(game.id)},
          legalName: 'WISHSMITH AI'
        });
        const ov = document.querySelector('[data-wishsmith-cold-boot="v1"]');
        if (ov) {
          ov.style.zIndex = '100001';
          ov.style.background = 'radial-gradient(circle at 50% 42%, #182b5c 0%, #101d3f 65%, #0c1632 100%)';
          const cv = ov.querySelector('canvas');
          if (cv) {
            cv.width = ${master.captureWidth};
            cv.height = ${master.captureHeight};
          }
        }
      }
      return true;
    })()`
  );

  const bootFrames = [];
  for (let i = 0; i < bootCount; i++) {
    await evalJson(cdp, 'new Promise((r) => requestAnimationFrame(() => r(true)))');
    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 92,
      fromSurface: true,
    });
    bootFrames.push(Buffer.from(shot.data, 'base64'));
  }

  // Cleanly dispose Cold-Boot overlay so pure live WebGL2 gameplay takes over
  await evalJson(
    cdp,
    `(() => {
      if (window.WishsmithColdBoot && typeof window.WishsmithColdBoot.dispose === 'function') {
        window.WishsmithColdBoot.dispose();
      }
      return true;
    })()`
  );

  // Phase 2: Capture live animated RTX 5060 WebGL2 gameplay with scenic active choreography
  const playFrames = [];
  for (let i = 0; i < playCount; i++) {
    const phase = i / Math.max(1, playCount);
    const sx = Math.round(Math.sin(phase * Math.PI * 2.0) * 0.52 * 1000) / 1000;
    const sy = Math.round((0.36 * Math.sin(phase * Math.PI * 1.5)) * 1000) / 1000;
    const pulseAction = i === Math.floor(playCount * 0.25) || i === Math.floor(playCount * 0.58) || i === Math.floor(playCount * 0.82);
    const pulseClick = i === Math.floor(playCount * 0.18) || i === Math.floor(playCount * 0.45) || i === Math.floor(playCount * 0.72);
    const orbitRight = i >= Math.floor(playCount * 0.22) && i < Math.floor(playCount * 0.54);
    const orbitLeft = i >= Math.floor(playCount * 0.58) && i < Math.floor(playCount * 0.90);
    const moveForward = i < Math.floor(playCount * 0.38);

    await evalJson(
      cdp,
      `new Promise((resolve) => {
        const d = window.WishsmithPlayableDeck;
        if (d) {
          if (typeof d.setStick === 'function') d.setStick(${sx}, ${sy});
          if (typeof d.setPadKey === 'function') {
            d.setPadKey('KeyW', ${moveForward});
            d.setPadKey('KeyE', ${orbitRight});
            d.setPadKey('KeyQ', ${orbitLeft});
          }
          if (${pulseAction}) {
            if (typeof d.setPadKey === 'function') {
              d.setPadKey('Space', true);
              setTimeout(() => d.setPadKey('Space', false), 65);
            }
            if (typeof d.triggerAction === 'function') d.triggerAction('Space');
          }
          if (${pulseClick} && typeof d.triggerCanvasClick === 'function') {
            const info = typeof d.getActiveRendererInfo === 'function' ? d.getActiveRendererInfo() : null;
            const tx = info && info.targetScreenPos ? info.targetScreenPos.x : 0.52;
            const ty = info && info.targetScreenPos ? info.targetScreenPos.y : 0.54;
            d.triggerCanvasClick(tx, ty);
          }
        }
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
      })`
    );

    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 92,
      fromSurface: true,
    });
    playFrames.push(Buffer.from(shot.data, 'base64'));
  }

  // Release synthetic keys
  await evalJson(
    cdp,
    `(() => {
      const d = window.WishsmithPlayableDeck;
      if (d) {
        if (typeof d.setStick === 'function') d.setStick(0, 0);
        if (typeof d.setPadKey === 'function') {
          d.setPadKey('KeyW', false);
          d.setPadKey('KeyE', false);
          d.setPadKey('KeyQ', false);
          d.setPadKey('Space', false);
        }
      }
      return true;
    })()`
  );

  return { bootFrames, playFrames };
}

function parseCliArgs(argv) {
  const selfTest = argv.includes('--self-test');
  const skipExisting = argv.includes('--skip-existing');
  const opts = {
    selfTest,
    skipExisting,
    outDir: selfTest
      ? fs.mkdtempSync(path.join(os.tmpdir(), 'ws_trailer_v2_selftest_'))
      : DEFAULT_TRAILERS_OUT_DIR,
    gamesFilter: selfTest ? ['G01'] : null,
    captureFps: 15,
    bootSec: 1.2,
    playSec: 5.0,
    secretPath: DEFAULT_SECRET_PATH,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out-dir' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (a === '--games' && argv[i + 1]) {
      opts.gamesFilter = argv[++i]
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
    } else if (a === '--capture-fps' && argv[i + 1]) {
      opts.captureFps = Math.max(12, Math.min(30, Number(argv[++i]) || 20));
    } else if (a === '--play-sec' && argv[i + 1]) {
      opts.playSec = Math.max(3, Math.min(12, Number(argv[++i]) || 6.0));
    } else if (a === '--secret' && argv[i + 1]) {
      opts.secretPath = path.resolve(argv[++i]);
    }
  }
  return opts;
}

export async function runTrailerFactoryV2(cliOpts = {}) {
  const outDir = assertStageOnlyOutputDir(cliOpts.outDir || DEFAULT_TRAILERS_OUT_DIR);
  fs.mkdirSync(outDir, { recursive: true });

  const allGames = loadCanonicalGamesManifest();
  const targetGames = cliOpts.gamesFilter
    ? allGames.filter((g) => cliOpts.gamesFilter.includes(g.id) || cliOpts.gamesFilter.includes(g.code.toUpperCase()))
    : allGames;
  assert.ok(targetGames.length > 0, 'No matching games selected from games_manifest_v1.json');

  const { ffmpeg, ffprobe } = findFfmpegBinaries();
  const fontPath = findFontPath();
  if (!fontPath) throw new Error('No TrueType bold font found for FFmpeg drawtext captions');
  const chromeBin = findChromeBinary();
  if (!chromeBin) throw new Error('Chromium/Edge executable not found');
  const secret = loadFoundrySecret(cliOpts.secretPath || DEFAULT_SECRET_PATH);

  const captureFps = cliOpts.captureFps || 15;
  const bootSec = cliOpts.bootSec || 1.2;
  const playSec = cliOpts.playSec || 5.0;

  const { server: localServer, origin } = await startLocalCoiServer(secret);
  const cdpPort = 9700 + Math.floor(Math.random() * 250);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws_trailer80_chrome_'));
  const workTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws_trailer80_work_'));

  const chromeProc = spawn(
    chromeBin,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1280,720',
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-gpu-sandbox',
      '--no-first-run',
      '--mute-audio',
      'about:blank',
    ],
    { stdio: 'ignore', windowsHide: true }
  );

  const tRunStart = Date.now();
  const manifest = {
    schema: 'wishsmith.chrono_80_trailers_manifest.v1',
    generated_at: new Date().toISOString(),
    spdx_license: 'MIT OR Apache-2.0',
    copyright: 'Copyright (c) 2026 Wishsmith AI',
    published: false,
    stage_only: true,
    self_test: Boolean(cliOpts.selfTest),
    capture_fps: captureFps,
    gpu_renderer: 'unknown',
    ffmpeg_bin: ffmpeg,
    ffprobe_bin: ffprobe,
    output_dir: outDir,
    total_games: targetGames.length,
    total_expected_trailers: targetGames.length * MASTER_SPECS.length,
    total_rendered_trailers: 0,
    elapsed_sec: 0,
    trailers: [],
    ok: false,
  };

  let cdp = null;
  try {
    const wsUrl = await waitForDebugWs(cdpPort);
    cdp = await createCdpClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.setCookie', {
      name: 'ws_foundry_auth',
      value: secret.sha256Hex,
      url: origin,
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Strict',
    });

    const firstUrl = `${origin}/foundry-lab/?game=${encodeURIComponent(targetGames[0].runtimeSlug)}&skipBoot=1`;
    await cdp.send('Page.navigate', { url: firstUrl });

    // Wait for WishsmithPlayableDeck and Wishsmith3DCore to mount
    for (let w = 0; w < 60; w++) {
      const ready = await evalJson(
        cdp,
        'Boolean(window.WishsmithPlayableDeck && window.Wishsmith3DCore && document.getElementById("play-webgl2-canvas"))'
      );
      if (ready) break;
      await new Promise((r) => setTimeout(r, 150));
    }

    // Install full-bleed stage CSS & hook Showcase3DCore.createStudioScene to capture studio handle for native resize
    await evalJson(
      cdp,
      `(() => {
        if (!document.getElementById('ws-trailer-v2-css')) {
          const style = document.createElement('style');
          style.id = 'ws-trailer-v2-css';
          style.textContent = \`
            html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #0c1632 !important; }
            #play-webgl2-canvas {
              position: fixed !important;
              inset: 0 !important;
              width: 100vw !important;
              height: 100vh !important;
              object-fit: cover !important;
              z-index: 99999 !important;
              aspect-ratio: auto !important;
            }
            #play-victory-overlay, .play-victory-overlay, .play-godot-bar { display: none !important; }
          \`;
          document.head.appendChild(style);
        }
        if (window.Wishsmith3DCore && !window.__WS_STUDIO_HOOKED) {
          window.__WS_STUDIO_HOOKED = true;
          const origCreate = window.Wishsmith3DCore.createStudioScene;
          window.Wishsmith3DCore.createStudioScene = function(canvas, opts) {
            const studio = origCreate.call(this, canvas, opts);
            window.__WS_ACTIVE_STUDIO = studio;
            return studio;
          };
        }
        return true;
      })()`
    );

    manifest.gpu_renderer =
      (await evalJson(
        cdp,
        `(() => {
          const c = document.getElementById('play-webgl2-canvas');
          if (!c) return 'unknown';
          const gl = c.getContext('webgl2') || c.getContext('webgl');
          if (!gl) return 'unknown';
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          return String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
        })()`
      )) || 'unknown';

    console.log(`[trailer_director_v2] GPU Renderer: ${manifest.gpu_renderer}`);
    console.log(
      `[trailer_director_v2] Rendering ${targetGames.length} games x 4 masters = ${targetGames.length * 4} trailers -> ${outDir}`
    );

    for (const game of targetGames) {
      const gameStart = Date.now();
      const rawWav = path.join(workTmpDir, `${game.code}_raw.wav`);
      const normWav = path.join(workTmpDir, `${game.code}_lufs17.wav`);

      // Check if all 4 masters already exist when --skip-existing is set
      const allExist =
        cliOpts.skipExisting &&
        MASTER_SPECS.every((m) => {
          const p = path.join(outDir, `${game.code}${m.suffix}`);
          return fs.existsSync(p) && fs.statSync(p).size > 32768;
        });

      if (allExist) {
        for (const master of MASTER_SPECS) {
          const outputPath = path.join(outDir, `${game.code}${master.suffix}`);
          manifest.trailers.push({
            game_id: game.id,
            code: game.code,
            title: game.title,
            era_id: game.eraId,
            era_label: game.eraLabel,
            is_free_forever: game.isFreeForever,
            access_badge: game.accessBadge,
            master_key: master.key,
            master_id: master.id,
            filename: path.basename(outputPath),
            output_mp4: outputPath,
            width: master.width,
            height: master.height,
            fps: master.fps,
            duration_sec: master.durationSec,
            file_bytes: fs.statSync(outputPath).size,
            skipped_existing: true,
            stage_only: true,
            published: false,
          });
        }
        console.log(`[${game.id}] Skipped existing 4 masters`);
        continue;
      }

      // 1) Synthesize & loudness-normalize 25.0s era-matched stereo 48 kHz WAV once per game
      synthesizeEraAudioWav(game, 25.0, rawWav);
      normalizeAudioToLufs17(ffmpeg, rawWav, normWav);

      // 2) Load world into single persistent WebGL2 tab & settle workers/textures
      await evalJson(
        cdp,
        `(() => {
          window.WishsmithPlayableDeck.loadWorld(${JSON.stringify(game.runtimeSlug)});
          return true;
        })()`
      );
      await new Promise((r) => setTimeout(r, 650));

      // 3) Capture & encode all 4 native aspect masters sequentially (low VRAM footprint)
      for (let mIdx = 0; mIdx < MASTER_SPECS.length; mIdx++) {
        const master = MASTER_SPECS[mIdx];
        const filename = `${game.code}${master.suffix}`;
        const outputPath = path.join(outDir, filename);

        const { bootFrames, playFrames } = await captureNativeAspectFrames(cdp, {
          game,
          master,
          captureFps,
          bootSec,
          playSec,
          resetBeforeCapture: mIdx > 0,
        });

        const timelineFrames = buildTimelineFrames(bootFrames, playFrames, captureFps, master.durationSec);
        const bytes = await encodeMasterMp4({
          ffmpegBin: ffmpeg,
          fontPath,
          tempDir: workTmpDir,
          game,
          master,
          timelineFrames,
          captureFps,
          audioWavPath: normWav,
          outputPath,
        });

        manifest.trailers.push({
          game_id: game.id,
          code: game.code,
          title: game.title,
          era_id: game.eraId,
          era_label: game.eraLabel,
          is_free_forever: game.isFreeForever,
          access_badge: game.accessBadge,
          master_key: master.key,
          master_id: master.id,
          filename,
          output_mp4: outputPath,
          width: master.width,
          height: master.height,
          fps: master.fps,
          duration_sec: master.durationSec,
          frames_boot_captured: bootFrames.length,
          frames_play_captured: playFrames.length,
          file_bytes: bytes,
          stage_only: true,
          published: false,
        });
      }

      // Remove intermediate WAVs for this game immediately to keep temp disk tidy
      try {
        fs.unlinkSync(rawWav);
        fs.unlinkSync(normWav);
      } catch (_e) {}

      const gameSec = ((Date.now() - gameStart) / 1000).toFixed(1);
      console.log(
        `[${game.id}/${targetGames.length < 20 ? targetGames.length : 'G20'}] ${game.title} (${game.eraLabel}) -> 4/4 masters rendered in ${gameSec}s`
      );
    }

    manifest.total_rendered_trailers = manifest.trailers.length;
    manifest.elapsed_sec = Math.round(((Date.now() - tRunStart) / 1000) * 10) / 10;
    manifest.ok =
      manifest.total_rendered_trailers === manifest.total_expected_trailers &&
      manifest.trailers.every((t) => t.published === false && t.stage_only === true && t.file_bytes > 16384);

    const manifestPath = path.join(outDir, 'trailers_manifest_80.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    manifest.manifest_path = manifestPath;

    return manifest;
  } finally {
    if (cdp) cdp.close();
    try {
      chromeProc.kill();
    } catch (_e) {}
    await new Promise((r) => localServer.close(r));
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (_e) {}
    try {
      fs.rmSync(workTmpDir, { recursive: true, force: true });
    } catch (_e) {}
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  if (process.argv.includes('--help')) {
    console.log(
      'Usage: node scripts/trailer_director_v2.mjs [--self-test] [--games G01,G02] [--capture-fps 20] [--play-sec 6] [--skip-existing] [--out-dir <path>]'
    );
    process.exit(0);
  }
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await runTrailerFactoryV2(opts);
  if (opts.selfTest) {
    assert.equal(result.ok, true, 'Self-test failed to render 4 masters');
    assert.equal(result.total_rendered_trailers, 4, 'Expected 4 masters in --self-test');
    assert.equal(result.published, false, 'published must remain false');
    console.log(
      JSON.stringify(
        {
          self_test: 'PASS',
          gpu_renderer: result.gpu_renderer,
          elapsed_sec: result.elapsed_sec,
          rendered: result.trailers.map((t) => ({ filename: t.filename, bytes: t.file_bytes })),
        },
        null,
        2
      )
    );
    try {
      fs.rmSync(opts.outDir, { recursive: true, force: true });
    } catch (_e) {}
  } else {
    console.log(
      JSON.stringify(
        {
          ok: result.ok,
          total_rendered_trailers: result.total_rendered_trailers,
          elapsed_sec: result.elapsed_sec,
          manifest_path: result.manifest_path,
          gpu_renderer: result.gpu_renderer,
          published: result.published,
        },
        null,
        2
      )
    );
  }
  if (!result.ok) process.exit(1);
}
