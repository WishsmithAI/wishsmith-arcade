// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade v2.3.0 — Hero Demo Capture Pipeline
 * Zero-npm-dependency ESM script that captures the 3s animated title card
 * plus 2s x 6 flagship WebGL2 3D games (15.0s total @ 15fps -> 30fps MP4 + <6MB GIF + 4x2 Contact Sheet).
 */

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HERO_DIR = __dirname;
const ARCADE_ROOT = path.resolve(HERO_DIR, '..', '..');
const BUILDS_WEB_DIR = path.join(ARCADE_ROOT, 'builds', 'web');
const OUT_DIR = path.join(HERO_DIR, 'out');
const FRAMES_DIR = path.join(OUT_DIR, '_frames');

const DEFAULT_CHROME_PATH = path.join(
  process.env.PROGRAMFILES || 'C:\\Program Files',
  'Google',
  'Chrome',
  'Application',
  'chrome.exe',
);
const CHROME_PATH = process.env.CHROME_PATH || DEFAULT_CHROME_PATH;

const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 720;
const SOURCE_FPS = 15;
const FRAME_INTERVAL_MS = 1000 / SOURCE_FPS;
const CDP_TIMEOUT_MS = 15000;
const GIF_MAX_BYTES = 6 * 1024 * 1024; // 6291456 bytes

const FLAGSHIP_SLUGS = [
  'chained_players',
  'shared_body',
  'one_input_many_players',
  'physics_ball_sport',
  'seek_and_scan',
  'familiar_p2',
];

const WAVE8_SLUGS = [
  'gravity_flip_relay',
  'stack_and_balance',
  'rhythm_cooking_chaos',
  'magnet_heist_duo',
  'critter_band_parade',
  'domino_rube_sandbox',
];

const WAVE10_SLUGS = [
  'cloud_glider_coop',
  'potion_alchemy_relay',
  'laser_mirror_vault',
  'train_track_blitz',
  'submarine_sonar_duo',
  'fossil_dig_expedition',
];

function getCaptureConfig(argv) {
  const isWave10 = argv.includes('--wave10');
  if (isWave10) {
    return {
      mode: 'wave10',
      introFile: 'wish_wave10_intro.html',
      slugs: WAVE10_SLUGS,
      mp4Name: 'wishsmith_wave10_sizzle_15s.mp4',
      gifName: 'wishsmith_wave10_sizzle_15s.gif',
      contactName: 'wave10_contact_sheet.png',
      actionSnapPrefix: 'flagship_wave10_',
      contactGameFrameIdx: 18,
    };
  }
  const isWave8 = argv.includes('--wave8');
  if (isWave8) {
    return {
      mode: 'wave8',
      introFile: 'wish_wave8_intro.html',
      slugs: WAVE8_SLUGS,
      mp4Name: 'wishsmith_wave8_sizzle_15s.mp4',
      gifName: 'wishsmith_wave8_sizzle_15s.gif',
      contactName: 'wave8_contact_sheet.png',
      actionSnapPrefix: 'flagship_wave8_',
      contactGameFrameIdx: 18,
    };
  }
  return {
    mode: 'default',
    introFile: 'wish_intro.html',
    slugs: FLAGSHIP_SLUGS,
    mp4Name: 'wishsmith_hero_demo_15s.mp4',
    gifName: 'wishsmith_hero_demo_15s.gif',
    contactName: 'hero_contact_sheet.png',
    actionSnapPrefix: null,
    contactGameFrameIdx: 15,
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};

const KEY_DEFS = {
  KeyD: { code: 'KeyD', key: 'd', keyCode: 68 },
  KeyW: { code: 'KeyW', key: 'w', keyCode: 87 },
  KeyA: { code: 'KeyA', key: 'a', keyCode: 65 },
  Space: { code: 'Space', key: ' ', keyCode: 32 },
  ArrowRight: { code: 'ArrowRight', key: 'ArrowRight', keyCode: 39 },
  ArrowUp: { code: 'ArrowUp', key: 'ArrowUp', keyCode: 38 },
  ArrowLeft: { code: 'ArrowLeft', key: 'ArrowLeft', keyCode: 37 },
  Enter: { code: 'Enter', key: 'Enter', keyCode: 13 },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isSafeChild(parentDir, targetPath) {
  const rel = path.relative(parentDir, targetPath);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function startStaticServer(introFile = 'wish_intro.html') {
  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);

      let filePath = null;
      if (pathname === '/') {
        filePath = path.join(HERO_DIR, introFile);
      } else if (
        pathname === '/wish_intro.html' ||
        pathname === '/wish_wave8_intro.html' ||
        pathname === '/wish_wave10_intro.html'
      ) {
        filePath = path.join(HERO_DIR, pathname.slice(1));
      } else if (pathname.startsWith('/builds/web/')) {
        const sub = pathname.slice('/builds/web/'.length);
        const candidate = path.resolve(BUILDS_WEB_DIR, sub);
        if (isSafeChild(BUILDS_WEB_DIR, candidate)) {
          filePath = candidate;
        }
      } else {
        const sub = pathname.replace(/^\/+/, '');
        const candidate = path.resolve(BUILDS_WEB_DIR, sub);
        if (isSafeChild(BUILDS_WEB_DIR, candidate)) {
          filePath = candidate;
        }
      }

      if (!filePath) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }

      let stat = await fsp.stat(filePath).catch(() => null);
      if (stat && stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        stat = await fsp.stat(filePath).catch(() => null);
      }

      if (!stat || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Not found: ${pathname}`);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const data = await fsp.readFile(filePath);
      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': data.length,
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(err && err.message ? err.message : err));
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

class HardenedCdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.closed = false;
  }

  connect() {
    if (typeof globalThis.WebSocket !== 'function') {
      throw new Error('Global WebSocket API is required (Node >=21 or --experimental-websocket)');
    }
    return new Promise((resolve, reject) => {
      const ws = new globalThis.WebSocket(this.wsUrl);
      this.ws = ws;
      let opened = false;

      const openTimer = setTimeout(() => {
        if (!opened) {
          this.rejectAll(new Error(`CDP WebSocket open timed out after ${CDP_TIMEOUT_MS}ms`));
          try { ws.close(); } catch {}
          reject(new Error(`CDP WebSocket open timed out after ${CDP_TIMEOUT_MS}ms`));
        }
      }, CDP_TIMEOUT_MS);

      ws.addEventListener('open', () => {
        opened = true;
        clearTimeout(openTimer);
        resolve();
      });

      ws.addEventListener('message', (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.id && this.pending.has(msg.id)) {
            const entry = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            clearTimeout(entry.timer);
            if (msg.error) {
              entry.reject(new Error(`CDP ${entry.method} failed: ${msg.error.message} (${msg.error.code})`));
            } else {
              entry.resolve(msg.result || {});
            }
          }
        } catch {
          // Ignore malformed event packets
        }
      });

      ws.addEventListener('error', () => {
        clearTimeout(openTimer);
        const err = new Error('CDP WebSocket error');
        this.rejectAll(err);
        if (!opened) reject(err);
      });

      ws.addEventListener('close', () => {
        clearTimeout(openTimer);
        this.closed = true;
        const err = new Error('CDP WebSocket closed unexpectedly');
        this.rejectAll(err);
        if (!opened) reject(err);
      });
    });
  }

  rejectAll(err) {
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  send(method, params = {}) {
    if (this.closed || !this.ws || this.ws.readyState !== 1) {
      return Promise.reject(new Error(`Cannot send CDP command "${method}": socket not open`));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP command "${method}" timed out after ${CDP_TIMEOUT_MS}ms`));
        }
      }, CDP_TIMEOUT_MS);

      this.pending.set(id, { resolve, reject, timer, method });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  close() {
    this.closed = true;
    this.rejectAll(new Error('CDP client closed'));
    if (this.ws) {
      try { this.ws.close(); } catch {}
    }
  }
}

async function launchChrome(userDataDir) {
  if (!fs.existsSync(CHROME_PATH)) {
    throw new Error(`Chrome executable not found at: ${CHROME_PATH}`);
  }

  const args = [
    '--headless=new',
    '--use-gl=angle',
    '--use-angle=vulkan',
    '--enable-features=Vulkan',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${VIEWPORT_WIDTH},${VIEWPORT_HEIGHT}`,
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];

  const proc = spawn(CHROME_PATH, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const devToolsUrl = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(() => {
      reject(new Error(`Chrome failed to report DevTools port within ${CDP_TIMEOUT_MS}ms. stderr:\n${stderrBuf}`));
    }, CDP_TIMEOUT_MS);

    const onChunk = (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s\r\n]+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ browserWsUrl: match[1], debugPort: Number(match[2]) });
      }
    };

    proc.stderr.on('data', onChunk);
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely with code ${code}. stderr:\n${stderrBuf}`));
    });
    proc.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });

  // Obtain page target WebSocket URL
  let pageWsUrl = null;
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(`http://127.0.0.1:${devToolsUrl.debugPort}/json/list`);
      if (resp.ok) {
        const targets = await resp.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          pageWsUrl = page.webSocketDebuggerUrl;
          break;
        }
      }
    } catch {
      // retry
    }
    await sleep(100);
  }

  if (!pageWsUrl) {
    throw new Error('Failed to discover Chrome page WebSocket debugger URL');
  }

  return { proc, pageWsUrl };
}

function killChromeTree(pid) {
  if (!pid) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/F', '/T', '/PID', String(pid)], { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGKILL');
    }
  } catch {
    // Process already exited
  }
}

async function evaluateJson(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Runtime error';
    throw new Error(`Page evaluation failed: ${desc}`);
  }
  return res.result ? res.result.value : undefined;
}

async function navigateAndWaitReady(cdp, url) {
  await cdp.send('Page.navigate', { url });
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const state = await evaluateJson(cdp, 'document.readyState');
    if (state === 'complete') return;
    await sleep(60);
  }
  throw new Error(`Timed out waiting for document.readyState === complete at ${url}`);
}

async function waitForCanvasAndVerifyWebGL2(cdp, slug) {
  const deadline = Date.now() + 10000;
  let hasCanvas = false;
  while (Date.now() < deadline) {
    hasCanvas = await evaluateJson(cdp, "Boolean(document.getElementById('game-canvas'))");
    if (hasCanvas) break;
    await sleep(80);
  }
  if (!hasCanvas) {
    throw new Error(`[${slug}] Missing <canvas id="game-canvas">`);
  }

  // Wait ~1800ms after load for GLBs/textures to stream & first frames to settle
  await sleep(1800);

  const info = await evaluateJson(
    cdp,
    `(() => {
      const canvas = document.getElementById('game-canvas');
      if (!canvas) return { error: 'Missing #game-canvas' };
      const gl = canvas.getContext('webgl2');
      if (!gl) return { error: 'WebGL2 context unavailable on #game-canvas' };
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      return {
        renderer: String(renderer || ''),
        vendor: String(vendor || ''),
        width: canvas.width,
        height: canvas.height,
      };
    })()`,
  );

  if (!info || info.error) {
    throw new Error(`[${slug}] WebGL2 verification failed: ${info ? info.error : 'no result'}`);
  }

  const badRendererRe = /swiftshader|basic render driver|llvmpipe|software/i;
  if (!info.renderer || badRendererRe.test(info.renderer)) {
    throw new Error(`[${slug}] HARD FAIL: Software WebGL2 renderer detected: "${info.renderer}"`);
  }

  return info;
}

async function dispatchKey(cdp, type, keyName) {
  const def = KEY_DEFS[keyName];
  if (!def) throw new Error(`Unknown key name: ${keyName}`);
  await cdp.send('Input.dispatchKeyEvent', {
    type,
    key: def.key,
    code: def.code,
    windowsVirtualKeyCode: def.keyCode,
    nativeVirtualKeyCode: def.keyCode,
  });
}

async function captureFrames(cdp, count, startFrameIndex, perFrameCallback) {
  const startMs = performance.now();
  let frameIndex = startFrameIndex;
  const savedPaths = [];

  for (let i = 0; i < count; i++) {
    if (perFrameCallback) {
      await perFrameCallback(i);
    }

    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const filename = `frame_${String(frameIndex).padStart(4, '0')}.png`;
    const outPath = path.join(FRAMES_DIR, filename);
    await fsp.writeFile(outPath, Buffer.from(shot.data, 'base64'));
    savedPaths.push(outPath);
    frameIndex++;

    const nextTargetMs = startMs + (i + 1) * FRAME_INTERVAL_MS;
    const waitMs = nextTargetMs - performance.now();
    if (waitMs > 2) {
      await sleep(waitMs);
    }
  }

  return { nextFrameIndex: frameIndex, savedPaths };
}

function buildInputSchedule(isWave8 = false) {
  // 30 frames (2.0s @ 15fps) lively P1 + P2 co-op choreography
  const schedule = new Map();
  const add = (frame, action, keys) => {
    if (!schedule.has(frame)) schedule.set(frame, []);
    schedule.get(frame).push({ action, keys });
  };

  add(0, 'rawKeyDown', ['KeyD', 'ArrowRight', 'Space', 'Enter']);
  add(4, 'keyUp', ['Space', 'Enter']);
  add(7, 'rawKeyDown', ['KeyW', 'ArrowUp']);
  add(10, 'rawKeyDown', ['Space', 'Enter']);
  add(14, 'keyUp', ['KeyD', 'ArrowRight', 'Space', 'Enter']);
  add(16, 'rawKeyDown', ['KeyA', 'ArrowLeft']);
  if (isWave8) {
    add(17, 'rawKeyDown', ['Space', 'Enter']);
    add(20, 'keyUp', ['Space', 'Enter']);
    add(22, 'rawKeyDown', ['Space', 'Enter']);
  } else {
    add(19, 'rawKeyDown', ['Space', 'Enter']);
  }
  add(23, 'keyUp', ['Space', 'Enter', 'KeyW', 'ArrowUp']);
  add(26, 'rawKeyDown', ['KeyD', 'ArrowRight', 'Space', 'Enter']);
  add(29, 'keyUp', ['KeyD', 'KeyA', 'KeyW', 'Space', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'Enter']);
  return schedule;
}

function runCommandChecked(cmd, args, label) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    const stderr = err.stderr ? String(err.stderr) : '';
    throw new Error(`${label} failed: ${err.message}\n${stderr}`);
  }
}

async function encodeDeliverables(contactFramePaths, config) {
  const mp4Path = path.join(OUT_DIR, config.mp4Name);
  const gifPath = path.join(OUT_DIR, config.gifName);
  const palettePath = path.join(OUT_DIR, '_palette_tmp.png');
  const contactPath = path.join(OUT_DIR, config.contactName);
  const framePattern = path.join(FRAMES_DIR, 'frame_%04d.png');

  // 1. Encode 1280x720 30fps H.264 MP4 (~15.0s)
  console.log('[ffmpeg] Encoding 1280x720 30fps MP4...');
  runCommandChecked(
    'ffmpeg',
    [
      '-y',
      '-framerate', String(SOURCE_FPS),
      '-i', framePattern,
      '-vf', 'scale=1280:720:flags=lanczos,fps=30,format=yuv420p',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '19',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      mp4Path,
    ],
    'MP4 encode',
  );

  // 2. Encode 2-pass GIF strictly under 6 MB
  const gifLadder = [
    { fps: 12, width: 640, maxColors: 256 },
    { fps: 12, width: 640, maxColors: 128 },
    { fps: 10, width: 560, maxColors: 96 },
    { fps: 10, width: 480, maxColors: 64 },
    { fps: 8, width: 440, maxColors: 48 },
    { fps: 8, width: 384, maxColors: 32 },
  ];

  let gifEncoded = false;
  for (const preset of gifLadder) {
    console.log(`[ffmpeg] Trying 2-pass GIF: fps=${preset.fps}, width=${preset.width}, colors=${preset.maxColors}...`);
    const scaleFilter = `fps=${preset.fps},scale=${preset.width}:-1:flags=lanczos`;
    runCommandChecked(
      'ffmpeg',
      [
        '-y',
        '-framerate', String(SOURCE_FPS),
        '-i', framePattern,
        '-vf', `${scaleFilter},palettegen=max_colors=${preset.maxColors}:stats_mode=diff`,
        palettePath,
      ],
      'GIF palettegen',
    );
    runCommandChecked(
      'ffmpeg',
      [
        '-y',
        '-framerate', String(SOURCE_FPS),
        '-i', framePattern,
        '-i', palettePath,
        '-lavfi', `${scaleFilter} [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=3`,
        gifPath,
      ],
      'GIF paletteuse',
    );

    const gifStat = fs.statSync(gifPath);
    console.log(`[ffmpeg] GIF size: ${gifStat.size} bytes (limit ${GIF_MAX_BYTES})`);
    if (gifStat.size < GIF_MAX_BYTES) {
      gifEncoded = true;
      break;
    }
  }
  await fsp.rm(palettePath, { force: true });

  if (!gifEncoded) {
    throw new Error(`Could not encode GIF strictly under ${GIF_MAX_BYTES} bytes`);
  }

  // 3. Build 4x2 Contact Sheet PNG (7 captured frames + 1 dark slate tile)
  if (contactFramePaths.length !== 7) {
    throw new Error(`Expected 7 contact sheet frames, got ${contactFramePaths.length}`);
  }
  console.log('[ffmpeg] Building 4x2 contact sheet PNG...');
  const ffmpegContactArgs = ['-y'];
  for (const p of contactFramePaths) {
    ffmpegContactArgs.push('-i', p);
  }
  ffmpegContactArgs.push(
    '-f', 'lavfi', '-i', 'color=c=#0f172a:s=640x360:d=0.1',
    '-filter_complex',
    '[0:v]scale=640:360:flags=lanczos[v0];' +
      '[1:v]scale=640:360:flags=lanczos[v1];' +
      '[2:v]scale=640:360:flags=lanczos[v2];' +
      '[3:v]scale=640:360:flags=lanczos[v3];' +
      '[4:v]scale=640:360:flags=lanczos[v4];' +
      '[5:v]scale=640:360:flags=lanczos[v5];' +
      '[6:v]scale=640:360:flags=lanczos[v6];' +
      '[7:v]trim=end_frame=1[v7];' +
      '[v0][v1][v2][v3][v4][v5][v6][v7]concat=n=8:v=1:a=0,tile=4x2:padding=12:margin=12:color=#070b18[out]',
    '-map', '[out]',
    '-frames:v', '1',
    contactPath,
  );
  runCommandChecked('ffmpeg', ffmpegContactArgs, 'Contact sheet encode');

  // 4. Probe MP4 & verify deliverables
  const probeRaw = runCommandChecked(
    'ffprobe',
    [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,r_frame_rate',
      '-show_entries', 'format=duration',
      '-of', 'json',
      mp4Path,
    ],
    'ffprobe verification',
  );
  const probe = JSON.parse(probeRaw);
  const stream = probe.streams?.[0];
  const durationSec = Number(probe.format?.duration || 0);
  if (!stream || stream.width !== 1280 || stream.height !== 720) {
    throw new Error(`Unexpected MP4 dimensions: ${JSON.stringify(stream)}`);
  }
  if (durationSec < 14.5 || durationSec > 15.5) {
    throw new Error(`MP4 duration out of expected 14.5s-15.5s range: ${durationSec}s`);
  }

  return {
    mp4Path,
    mp4Bytes: fs.statSync(mp4Path).size,
    mp4Width: stream.width,
    mp4Height: stream.height,
    mp4Fps: stream.r_frame_rate,
    mp4Duration: durationSec,
    gifPath,
    gifBytes: fs.statSync(gifPath).size,
    contactPath,
    contactBytes: fs.statSync(contactPath).size,
  };
}

async function main() {
  const config = getCaptureConfig(process.argv.slice(2));
  await fsp.rm(FRAMES_DIR, { recursive: true, force: true });
  await fsp.mkdir(FRAMES_DIR, { recursive: true });
  await fsp.mkdir(OUT_DIR, { recursive: true });

  const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'wishsmith-hero-chrome-'));
  const { server, port } = await startStaticServer(config.introFile);
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[server] Mode=${config.mode}, listening at ${baseUrl}`);

  let chromeProc = null;
  let cdp = null;
  const rendererReport = [];
  const actionSnapshots = [];

  try {
    const launched = await launchChrome(userDataDir);
    chromeProc = launched.proc;
    cdp = new HardenedCdpClient(launched.pageWsUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: VIEWPORT_WIDTH,
      height: VIEWPORT_HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    let nextFrameIndex = 1;
    const contactFramePaths = [];

    // Segment 0: 3.0s intro card (45 frames @ 15fps)
    console.log(`[capture] Capturing ${config.introFile} (45 frames / 3.0s)...`);
    await navigateAndWaitReady(cdp, `${baseUrl}/${config.introFile}`);
    await sleep(120);
    const introRes = await captureFrames(cdp, 45, nextFrameIndex);
    nextFrameIndex = introRes.nextFrameIndex;
    contactFramePaths.push(introRes.savedPaths[28]);

    // Segments 1..6: 2.0s each of the 6 featured builds (30 frames @ 15fps each)
    const inputSchedule = buildInputSchedule(config.mode === 'wave8' || config.mode === 'wave10');

    for (const slug of config.slugs) {
      const gameUrl = `${baseUrl}/builds/web/${slug}/index.html`;
      console.log(`[capture] Loading ${slug}...`);
      await navigateAndWaitReady(cdp, gameUrl);

      const glInfo = await waitForCanvasAndVerifyWebGL2(cdp, slug);
      console.log(`[webgl2] ${slug} -> Renderer: "${glInfo.renderer}" (${glInfo.width}x${glInfo.height})`);
      rendererReport.push({ slug, renderer: glInfo.renderer, vendor: glInfo.vendor });

      await evaluateJson(cdp, 'window.focus(); true;');

      const gameRes = await captureFrames(cdp, 30, nextFrameIndex, async (localFrame) => {
        const events = inputSchedule.get(localFrame);
        if (!events) return;
        for (const ev of events) {
          for (const keyName of ev.keys) {
            await dispatchKey(cdp, ev.action, keyName);
          }
        }
      });

      nextFrameIndex = gameRes.nextFrameIndex;
      const pickedFramePath = gameRes.savedPaths[config.contactGameFrameIdx];
      contactFramePaths.push(pickedFramePath);

      if (config.actionSnapPrefix) {
        const snapPath = path.join(OUT_DIR, `${config.actionSnapPrefix}${slug}.png`);
        await fsp.copyFile(pickedFramePath, snapPath);
        actionSnapshots.push(snapPath);
        console.log(`[capture] Saved mid-action PNG: ${snapPath}`);
      }
    }

    const totalFrames = nextFrameIndex - 1;
    console.log(`[capture] Captured ${totalFrames} frames total.`);
    if (totalFrames !== 225) {
      throw new Error(`Expected 225 total frames, captured ${totalFrames}`);
    }

    const result = await encodeDeliverables(contactFramePaths, config);

    // Clean up temporary frame directory after successful encode
    await fsp.rm(FRAMES_DIR, { recursive: true, force: true });

    console.log(`\n=== HERO CAPTURE COMPLETE (${config.mode.toUpperCase()}) ===`);
    console.log(`MP4: ${result.mp4Path} (${result.mp4Bytes} bytes, ${result.mp4Width}x${result.mp4Height}, ${result.mp4Fps} fps, ${result.mp4Duration.toFixed(3)}s)`);
    console.log(`GIF: ${result.gifPath} (${result.gifBytes} bytes)`);
    console.log(`CONTACT SHEET: ${result.contactPath} (${result.contactBytes} bytes)`);
    if (actionSnapshots.length > 0) {
      console.log(`ACTION SNAPSHOTS (${actionSnapshots.length}):`, JSON.stringify(actionSnapshots));
    }
    console.log('VERIFIED RENDERERS:', JSON.stringify(rendererReport));
  } finally {
    if (cdp) {
      cdp.close();
    }
    if (chromeProc && chromeProc.pid) {
      killChromeTree(chromeProc.pid);
    }
    try {
      server.closeAllConnections?.();
      server.close();
    } catch {}
    await fsp.rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('[hero_capture] FATAL:', err && err.stack ? err.stack : err);
  process.exit(1);
});
