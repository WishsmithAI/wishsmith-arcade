#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// STAGE_ONLY 60 FPS 16:9 (1920x1080) & 9:16 (1080x1920) Hardware WebGL2 Sizzle Reel Capturer:
//   - Strictly local STAGE_ONLY capture -> wishsmith-forge/cache/herald_stage_only_renders/
//   - Zero network uploads, zero social endpoints, zero publishing capability.
//   - Drives deterministic hardware RTX 5060 Chromium WebGL2 gameplay choreography via CDP
//     and pipes frames into ffmpeg (av1_nvenc -> h264_nvenc -> libx264 clean fallback).
//   - Supports --self-test: verifies STAGE_ONLY zero-publish guard, ffmpeg/NVENC encoder readiness,
//     and captures a deterministic 2-second 60 FPS test clip (16:9 + 9:16) of 1 flagship world.

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderFoundryLabHtml } from './portal_templates/foundry_lab_template.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_PORTAL_DIR = path.join(REPO_ROOT, 'public_portal');
const DIST_PORTAL_DIR = path.join(REPO_ROOT, 'dist_public_pages');
const DEFAULT_SECRET_PATH = path.resolve(REPO_ROOT, '..', '..', 'secrets', 'foundry_lab_passcode.json');
export const DEFAULT_STAGE_ONLY_OUT_DIR = path.resolve(
  REPO_ROOT,
  '..',
  'wishsmith-forge',
  'cache',
  'herald_stage_only_renders'
);

export const PUBLISH_POLICY = Object.freeze({
  mode: 'STAGE_ONLY',
  networkUploadsAllowed: false,
  socialEndpointsBlocked: true,
  allowedOutputRoot: DEFAULT_STAGE_ONLY_OUT_DIR,
});

export const FLAGSHIP_SLUGS = Object.freeze([
  'voxel_frontier_ps2',
  'bramble_warp_hub_ps1',
  'skybridge_ace_wing_ps2',
  'calm_aac_discovery_island',
]);

export const ASPECT_PROFILES = Object.freeze({
  '16:9': { id: '16x9', width: 1920, height: 1080 },
  '9:16': { id: '9x16', width: 1080, height: 1920 },
});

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
};

export function assertStageOnlyGuard(outDir) {
  assert.equal(PUBLISH_POLICY.mode, 'STAGE_ONLY', 'PUBLISH_POLICY.mode must remain STAGE_ONLY');
  assert.equal(PUBLISH_POLICY.networkUploadsAllowed, false, 'Network uploads must remain disabled');
  assert.equal(PUBLISH_POLICY.socialEndpointsBlocked, true, 'Social endpoints must remain blocked');
  const resolvedOut = path.resolve(outDir || DEFAULT_STAGE_ONLY_OUT_DIR);
  const allowedStage = path.resolve(DEFAULT_STAGE_ONLY_OUT_DIR);
  const allowedTmp = path.resolve(os.tmpdir());
  const inAllowed =
    resolvedOut === allowedStage ||
    resolvedOut.startsWith(allowedStage + path.sep) ||
    resolvedOut.startsWith(allowedTmp + path.sep);
  if (!inAllowed) {
    throw new Error(
      `STAGE_ONLY output guard rejected outDir="${resolvedOut}". Allowed root: "${allowedStage}" (or os.tmpdir for tests).`
    );
  }
  return resolvedOut;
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

export function findFfmpegBinary() {
  const candidates = [];
  if (process.env.FFMPEG_BIN) candidates.push(process.env.FFMPEG_BIN);

  const whichCmd = process.platform === 'win32' ? 'where.exe' : 'which';
  const whichRes = spawnSync(whichCmd, ['ffmpeg'], { encoding: 'utf8', windowsHide: true });
  if (whichRes.status === 0 && whichRes.stdout) {
    for (const line of whichRes.stdout.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) candidates.push(trimmed);
    }
  }

  candidates.push(
    'C:\\ffmpeg\\bin\\ffmpeg.exe',
    'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe',
    'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe'
  );

  const localAppData = process.env.LOCALAPPDATA || '';
  if (localAppData) {
    candidates.push(path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'));
    const wingetPkgs = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
    if (fs.existsSync(wingetPkgs)) {
      try {
        for (const entry of fs.readdirSync(wingetPkgs)) {
          if (!/ffmpeg/i.test(entry)) continue;
          const pkgDir = path.join(wingetPkgs, entry);
          for (const sub of fs.readdirSync(pkgDir)) {
            candidates.push(path.join(pkgDir, sub, 'bin', 'ffmpeg.exe'));
          }
          candidates.push(path.join(pkgDir, 'bin', 'ffmpeg.exe'));
        }
      } catch (_e) {}
    }
  }

  if (process.env.USERPROFILE) {
    candidates.push(path.join(process.env.USERPROFILE, 'scoop', 'shims', 'ffmpeg.exe'));
  }

  const found = candidates.find((p) => p && fs.existsSync(p)) || null;
  if (!found) return { ffmpeg: null, ffprobe: null };
  const dir = path.dirname(found);
  const probeName = process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe';
  const probePath = path.join(dir, probeName);
  return { ffmpeg: found, ffprobe: fs.existsSync(probePath) ? probePath : null };
}

export function probeFfmpegEncoders(ffmpegBin) {
  if (!ffmpegBin) {
    return {
      available: false,
      ffmpegBin: null,
      listed: { av1_nvenc: false, h264_nvenc: false, libx264: false },
      verified: { av1_nvenc: false, h264_nvenc: false, libx264: false },
      selectedEncoder: null,
    };
  }
  const encRes = spawnSync(ffmpegBin, ['-hide_banner', '-encoders'], { encoding: 'utf8', windowsHide: true });
  const text = `${encRes.stdout || ''}\n${encRes.stderr || ''}`;
  const listed = {
    av1_nvenc: /\bav1_nvenc\b/.test(text),
    h264_nvenc: /\bh264_nvenc\b/.test(text),
    libx264: /\blibx264\b/.test(text),
  };

  // Actually smoke-test hardware NVENC runtime usability with a 2-frame synthetic probe (no disk output).
  const verified = { av1_nvenc: false, h264_nvenc: false, libx264: false };
  for (const enc of ['av1_nvenc', 'h264_nvenc', 'libx264']) {
    if (!listed[enc]) continue;
    const args = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      'color=c=0x132042:s=320x180:r=60:d=0.05',
      '-frames:v',
      '2',
      '-c:v',
      enc,
      '-pix_fmt',
      'yuv420p',
      '-f',
      'null',
      '-',
    ];
    const test = spawnSync(ffmpegBin, args, { encoding: 'utf8', windowsHide: true, timeout: 10000 });
    verified[enc] = test.status === 0;
  }

  const selectedEncoder = verified.av1_nvenc
    ? 'av1_nvenc'
    : verified.h264_nvenc
      ? 'h264_nvenc'
      : verified.libx264
        ? 'libx264'
        : null;

  return {
    available: Boolean(selectedEncoder),
    ffmpegBin,
    listed,
    verified,
    selectedEncoder,
  };
}

function loadFoundrySecret(secretPath = DEFAULT_SECRET_PATH) {
  if (!fs.existsSync(secretPath)) {
    throw new Error(`Missing Foundry Lab passcode file: ${secretPath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(secretPath, 'utf8'));
  if (!parsed?.passcode || !parsed?.salt || !parsed?.sha256Hex) {
    throw new Error(`Invalid foundry_lab_passcode.json schema in ${secretPath}`);
  }
  const verifyHex = crypto.createHash('sha256').update(parsed.salt + parsed.passcode, 'utf8').digest('hex');
  if (verifyHex !== parsed.sha256Hex) {
    throw new Error('foundry_lab_passcode.json SHA-256 self-check mismatch');
  }
  return parsed;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildFallbackFoundryHtml() {
  const cfgPath = path.join(PUBLIC_PORTAL_DIR, 'site_config.json');
  const cfg = fs.existsSync(cfgPath)
    ? JSON.parse(fs.readFileSync(cfgPath, 'utf8'))
    : {
        entityName: 'Wishsmith AI',
        legalName: 'Wishsmith AI',
        canonicalOrigin: 'https://wishsmith.ai',
        packsCdnOrigin: 'https://packs.wishsmith.ai',
        contacts: { support: 'support@wishsmith.ai', legal: 'legal@wishsmith.ai', dmca: 'dmca@wishsmith.ai' },
      };
  cfg.entityName = cfg.entityName || cfg.legalName || 'Wishsmith AI';
  return renderFoundryLabHtml(cfg, {
    escapeHtml,
    renderBrandIcons: () => '',
    renderFooter: () => '<footer><small>Wishsmith AI Foundry Preview</small></footer>',
  });
}

function startLocalPreviewServer(secret) {
  const staticRoot = fs.existsSync(DIST_PORTAL_DIR) ? DIST_PORTAL_DIR : PUBLIC_PORTAL_DIR;
  const fallbackHtml = buildFallbackFoundryHtml();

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
        const digest = keyHeader ? crypto.createHash('sha256').update(secret.salt + keyHeader, 'utf8').digest('hex') : '';
        if (!cookieOk && (!keyHeader || digest !== secret.sha256Hex)) {
          res.writeHead(401, { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<!DOCTYPE html><title>401 Unauthorized</title><p>Foundry passcode required.</p>');
          return;
        }
        const diskHtml = path.join(staticRoot, 'foundry-lab', 'index.html');
        const html = fs.existsSync(diskHtml) ? fs.readFileSync(diskHtml, 'utf8') : fallbackHtml;
        res.writeHead(200, { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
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
      resolve({ server, origin: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function waitForDebugWs(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await resp.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (_err) {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for headless Chromium CDP target');
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}, timeoutMs = 30000) {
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

function buildEncoderArgs(encoder, fps) {
  if (encoder === 'av1_nvenc') {
    return ['-c:v', 'av1_nvenc', '-preset', 'p5', '-cq', '24', '-b:v', '0', '-r', String(fps), '-pix_fmt', 'yuv420p'];
  }
  if (encoder === 'h264_nvenc') {
    return ['-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '20', '-b:v', '0', '-r', String(fps), '-pix_fmt', 'yuv420p'];
  }
  return ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', String(fps), '-pix_fmt', 'yuv420p'];
}

function inspectVideoWithFfprobe(ffprobeBin, mp4Path) {
  if (!ffprobeBin || !fs.existsSync(mp4Path)) return null;
  const res = spawnSync(
    ffprobeBin,
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration', '-of', 'json', mp4Path],
    { encoding: 'utf8', windowsHide: true }
  );
  if (res.status !== 0 || !res.stdout) return null;
  try {
    const parsed = JSON.parse(res.stdout);
    return parsed?.streams?.[0] || null;
  } catch (_e) {
    return null;
  }
}

async function encodeFramesWithFallback({ ffmpegBin, preferredEncoders, frames, fps, width, height, outputPath }) {
  let lastError = null;
  for (const encoder of preferredEncoders) {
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
      String(fps),
      '-i',
      '-',
      '-vf',
      `scale=${width}:${height}:flags=lanczos`,
      ...buildEncoderArgs(encoder, fps),
      '-movflags',
      '+faststart',
      outputPath,
    ];

    const attempt = await new Promise((resolve) => {
      const proc = spawn(ffmpegBin, args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
      let stderr = '';
      proc.stderr.on('data', (chunk) => {
        stderr += String(chunk);
      });
      proc.on('error', (err) => resolve({ ok: false, error: err.message }));
      proc.on('close', (code) => resolve({ ok: code === 0, error: stderr.trim() || `ffmpeg exited ${code}` }));

      (async () => {
        try {
          for (const buf of frames) {
            if (!proc.stdin.write(buf)) {
              await new Promise((r) => proc.stdin.once('drain', r));
            }
          }
          proc.stdin.end();
        } catch (_e) {}
      })();
    });

    if (attempt.ok && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 1024) {
      return { encoder, bytes: fs.statSync(outputPath).size };
    }
    lastError = `${encoder}: ${attempt.error}`;
  }
  throw new Error(`All ffmpeg encoders failed (${lastError})`);
}

async function captureClipForAspect(cdp, { slug, aspectKey, fps, seconds, ffmpegBin, ffprobeBin, encoderOrder, outDir }) {
  const profile = ASPECT_PROFILES[aspectKey];
  if (!profile) throw new Error(`Unsupported aspect ratio "${aspectKey}" (use 16:9 or 9:16)`);
  const totalFrames = Math.max(12, Math.round(fps * seconds));

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: profile.width,
    height: profile.height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Switch world & apply stage-only full-viewport CSS solely inside headless Chromium
  await evalJson(
    cdp,
    `(() => {
      let style = document.getElementById('ws-stage-only-reel-css');
      if (!style) {
        style = document.createElement('style');
        style.id = 'ws-stage-only-reel-css';
        style.textContent = \`
          html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #070c18 !important; }
          #play-webgl2-canvas {
            position: fixed !important;
            inset: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            object-fit: cover !important;
            z-index: 99999 !important;
            aspect-ratio: auto !important;
          }
        \`;
        document.head.appendChild(style);
      }
      const btn = document.querySelector('button[data-game-slug="${slug}"]');
      if (btn) btn.click();
      else if (window.WishsmithPlayableDeck && typeof window.WishsmithPlayableDeck.loadWorld === 'function') {
        window.WishsmithPlayableDeck.loadWorld('${slug}');
      }
      window.dispatchEvent(new Event('resize'));
    })()`
  );

  // Settle world geometry & workers
  await new Promise((r) => setTimeout(r, 900));

  const frames = [];
  const tStart = Date.now();
  for (let i = 0; i < totalFrames; i++) {
    const phase = i / Math.max(1, totalFrames);
    const sx = Math.round(Math.sin(phase * Math.PI * 2) * 0.45 * 1000) / 1000;
    const sy = Math.round((-0.55 - 0.15 * Math.cos(phase * Math.PI * 2)) * 1000) / 1000;
    const pulseJump = i === Math.floor(totalFrames * 0.35) || i === Math.floor(totalFrames * 0.72);

    await evalJson(
      cdp,
      `new Promise((resolve) => {
        const d = window.WishsmithPlayableDeck;
        if (d) {
          if (typeof d.setStick === 'function') d.setStick(${sx}, ${sy});
          if (${pulseJump} && typeof d.setPadKey === 'function') {
            d.setPadKey('Space', true);
            setTimeout(() => d.setPadKey('Space', false), 60);
          }
        }
        requestAnimationFrame(() => resolve(true));
      })`
    );

    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 95,
      fromSurface: true,
    });
    frames.push(Buffer.from(shot.data, 'base64'));
  }

  // Release synthetic input
  await evalJson(
    cdp,
    `(() => {
      const d = window.WishsmithPlayableDeck;
      if (d && typeof d.setStick === 'function') d.setStick(0, 0);
      if (d && typeof d.setPadKey === 'function') d.setPadKey('Space', false);
    })()`
  );

  const captureElapsedMs = Date.now() - tStart;
  const filename = `${slug}_${profile.id}_${fps}fps_stage_only.mp4`;
  const outputPath = path.join(outDir, filename);

  const encoded = await encodeFramesWithFallback({
    ffmpegBin,
    preferredEncoders: encoderOrder,
    frames,
    fps,
    width: profile.width,
    height: profile.height,
    outputPath,
  });

  const ffprobeStream = inspectVideoWithFfprobe(ffprobeBin, outputPath);

  return {
    slug,
    aspect: aspectKey,
    resolution: `${profile.width}x${profile.height}`,
    fps,
    seconds,
    frames_captured: frames.length,
    capture_elapsed_ms: captureElapsedMs,
    encoder_used: encoded.encoder,
    output_mp4: outputPath,
    file_bytes: encoded.bytes,
    ffprobe: ffprobeStream,
    stage_only: true,
    published: false,
  };
}

function parseCliArgs(argv) {
  const selfTest = argv.includes('--self-test');
  const opts = {
    selfTest,
    url: null,
    secretPath: DEFAULT_SECRET_PATH,
    outDir: DEFAULT_STAGE_ONLY_OUT_DIR,
    slugs: selfTest ? [FLAGSHIP_SLUGS[0]] : [...FLAGSHIP_SLUGS],
    aspects: ['16:9', '9:16'],
    fps: 60,
    seconds: selfTest ? 2 : 4,
    codec: 'auto',
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) opts.url = argv[++i].replace(/\/+$/, '');
    else if (arg === '--secret' && argv[i + 1]) opts.secretPath = path.resolve(argv[++i]);
    else if (arg === '--out-dir' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (arg === '--slugs' && argv[i + 1]) {
      opts.slugs = argv[++i]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === '--aspects' && argv[i + 1]) {
      opts.aspects = argv[++i]
        .split(',')
        .map((s) => s.trim())
        .filter((a) => Boolean(ASPECT_PROFILES[a]));
    } else if (arg === '--fps' && argv[i + 1]) opts.fps = Math.max(24, Math.min(120, Number(argv[++i]) || 60));
    else if (arg === '--seconds' && argv[i + 1]) opts.seconds = Math.max(1, Math.min(20, Number(argv[++i]) || 2));
    else if (arg === '--codec' && argv[i + 1]) opts.codec = argv[++i];
  }
  return opts;
}

export async function runHeraldStageOnlyCapture(cliOpts = {}) {
  const outDir = assertStageOnlyGuard(cliOpts.outDir || DEFAULT_STAGE_ONLY_OUT_DIR);
  fs.mkdirSync(outDir, { recursive: true });

  const { ffmpeg, ffprobe } = findFfmpegBinary();
  const encoderProbe = probeFfmpegEncoders(ffmpeg);
  if (!encoderProbe.available) {
    throw new Error('ffmpeg with av1_nvenc, h264_nvenc, or libx264 not found. Install ffmpeg or set FFMPEG_BIN.');
  }

  const encoderOrder =
    cliOpts.codec && cliOpts.codec !== 'auto'
      ? [cliOpts.codec, 'h264_nvenc', 'libx264'].filter((v, i, arr) => arr.indexOf(v) === i && encoderProbe.verified[v])
      : ['av1_nvenc', 'h264_nvenc', 'libx264'].filter((enc) => encoderProbe.verified[enc]);

  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    throw new Error('Chromium/Edge binary not found. Set CHROME_BIN to capture hardware WebGL2 reels.');
  }

  const secret = loadFoundrySecret(cliOpts.secretPath || DEFAULT_SECRET_PATH);
  let localServer = null;
  let targetOrigin = cliOpts.url;
  if (!targetOrigin) {
    const started = await startLocalPreviewServer(secret);
    localServer = started.server;
    targetOrigin = started.origin;
  }

  const cdpPort = 9600 + Math.floor(Math.random() * 350);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws_herald_reels_'));
  const chromeProc = spawn(
    chromeBin,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-gpu-sandbox',
      '--no-first-run',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const manifest = {
    schema: 'wishsmith.herald_stage_only_reels.v1',
    generated_at: new Date().toISOString(),
    publish_policy: PUBLISH_POLICY,
    self_test: Boolean(cliOpts.selfTest),
    origin: targetOrigin,
    gpu_renderer: 'unknown',
    ffmpeg_bin: ffmpeg,
    ffprobe_bin: ffprobe,
    encoders: encoderProbe,
    encoder_priority: encoderOrder,
    clips: [],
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
      url: targetOrigin,
      path: '/',
      httpOnly: true,
      secure: targetOrigin.startsWith('https:'),
      sameSite: 'Strict',
    });

    const foundryUrl = `${targetOrigin}/foundry-lab/`;
    await cdp.send('Page.navigate', { url: foundryUrl });
    await new Promise((r) => setTimeout(r, 1500));

    const pageTitle = await evalJson(cdp, 'document.title');
    if (/Passcode Required|401 Unauthorized/i.test(String(pageTitle || ''))) {
      throw new Error(`Authentication failed at ${foundryUrl} (title="${pageTitle}")`);
    }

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

    const slugs = cliOpts.slugs && cliOpts.slugs.length > 0 ? cliOpts.slugs : [FLAGSHIP_SLUGS[0]];
    const aspects = cliOpts.aspects && cliOpts.aspects.length > 0 ? cliOpts.aspects : ['16:9', '9:16'];

    for (const slug of slugs) {
      for (const aspectKey of aspects) {
        const clip = await captureClipForAspect(cdp, {
          slug,
          aspectKey,
          fps: cliOpts.fps || 60,
          seconds: cliOpts.seconds || 2,
          ffmpegBin: ffmpeg,
          ffprobeBin: ffprobe,
          encoderOrder,
          outDir,
        });
        manifest.clips.push(clip);
      }
    }

    manifest.ok =
      manifest.clips.length > 0 &&
      manifest.clips.every((c) => c.stage_only === true && c.published === false && c.file_bytes > 1024);

    const manifestPath = path.join(outDir, 'herald_stage_only_manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    manifest.manifest_path = manifestPath;
    return manifest;
  } finally {
    if (cdp) cdp.close();
    try {
      chromeProc.kill();
    } catch (_e) {}
    if (localServer) {
      await new Promise((r) => localServer.close(r));
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (_e) {}
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  if (process.argv.includes('--help')) {
    console.log(
      'Usage: node scripts/capture_herald_stage_only_reels.mjs [--self-test] [--slugs a,b] [--aspects 16:9,9:16] [--fps 60] [--seconds 4] [--codec auto|av1_nvenc|h264_nvenc|libx264]'
    );
    process.exit(0);
  }
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await runHeraldStageOnlyCapture(opts);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}
