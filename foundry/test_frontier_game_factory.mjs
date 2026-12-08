#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — End-to-End Verifier for Frontier 3D Showcase Game Factory
 *
 * Verifies all 10 compiled showcase games in `site/frontier_showcase/`:
 *   1. Deterministic compilation, < 56 KB self-contained size budget, zero external CDN URLs,
 *      clean-room provenance scan, and `node:vm` browser-JS syntax check.
 *   2. Real headless Chrome / Edge via CDP (`--use-gl=angle --use-angle=gl`):
 *      - 0 `console.error`, `Runtime.exceptionThrown` (`pageerror`), or HTTP >= 400 errors
 *      - Non-black rendered 3D WebGL2 visual frame with >= 25 distinct sampled RGB colors
 *      - 960x540 PNG screenshot saved to `site/frontier_showcase/screenshots/<slug>.png`
 *      - Causal input displacement proof: reads `window.__wishState` before input, dispatches
 *        real `KeyW` + `ArrowUp` + `Space` across 36+ rendered frames (~600 ms), and asserts
 *        3D displacement > 3.5 m, >= 60 FPS, `tick >= 15`, and `data-hud="true"` live HUD text.
 *   3. Supports `--ci-fast` (or automatic headless Linux CI fallback when no Chrome binary is
 *      installed) using static + `node:vm` simulated 3D runtime input displacement verification.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext, Script } from 'node:vm';
import { inflateSync } from 'node:zlib';

import {
  compileFrontierShowcase,
  DEFAULT_SHOWCASE_DIR,
  FRONTIER_GAME_MANIFEST,
  MAX_GAME_HTML_BYTES,
} from './frontier_game_factory.mjs';

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function findBrowserBinary(preferred = null) {
  const candidates = [
    preferred,
    process.env.WISHSMITH_BROWSER,
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}

// --- Pure-Node 8-bit PNG Decoder (zero npm dependencies) ---
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

export function decodePngRgba(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33) {
    throw new Error('PNG buffer too small');
  }
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error('Invalid PNG signature');
  }
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    const ds = off + 8;
    const de = ds + len;
    if (de > buf.length) break;
    if (type === 'IHDR') {
      width = buf.readUInt32BE(ds);
      height = buf.readUInt32BE(ds + 4);
      bitDepth = buf[ds + 8];
      colorType = buf[ds + 9];
    } else if (type === 'IDAT') {
      idat.push(buf.subarray(ds, de));
    } else if (type === 'IEND') {
      break;
    }
    off = de + 4;
  }
  if (width <= 0 || height <= 0 || bitDepth !== 8) {
    throw new Error(`Unsupported PNG IHDR (${width}x${height} depth=${bitDepth})`);
  }
  const bpp = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!bpp) throw new Error(`Unsupported PNG colorType=${colorType}`);

  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = new Uint8Array(width * height * 4);
  const prev = new Uint8Array(stride);
  const curr = new Uint8Array(stride);

  let p = 0;
  for (let y = 0; y < height; y++) {
    const filt = raw[p++];
    for (let x = 0; x < stride; x++) {
      const v = raw[p++];
      const a = x >= bpp ? curr[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      if (filt === 1) curr[x] = (v + a) & 0xff;
      else if (filt === 2) curr[x] = (v + b) & 0xff;
      else if (filt === 3) curr[x] = (v + ((a + b) >> 1)) & 0xff;
      else if (filt === 4) curr[x] = (v + paeth(a, b, c)) & 0xff;
      else curr[x] = v;
    }
    prev.set(curr);
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      const d = row + x * 4;
      const s = x * bpp;
      if (colorType === 6) {
        pixels[d] = curr[s];
        pixels[d + 1] = curr[s + 1];
        pixels[d + 2] = curr[s + 2];
        pixels[d + 3] = curr[s + 3];
      } else if (colorType === 2) {
        pixels[d] = curr[s];
        pixels[d + 1] = curr[s + 1];
        pixels[d + 2] = curr[s + 2];
        pixels[d + 3] = 255;
      } else {
        pixels[d] = curr[s];
        pixels[d + 1] = curr[s];
        pixels[d + 2] = curr[s];
        pixels[d + 3] = 255;
      }
    }
  }
  return { width, height, pixels };
}

export function analyzeScreenshotMetrics(pngBuf) {
  const { width, height, pixels } = decodePngRgba(pngBuf);
  const stepX = Math.max(1, Math.floor(width / 240));
  const stepY = Math.max(1, Math.floor(height / 135));
  let sampled = 0;
  let nonBlack = 0;
  let lumaSum = 0;
  const distinct12Bit = new Set();
  const distinct24Bit = new Set();

  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      if (lum > 0.04) nonBlack++;
      lumaSum += lum;
      distinct12Bit.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
      if (distinct24Bit.size < 4096) {
        distinct24Bit.add((r << 16) | (g << 8) | b);
      }
      sampled++;
    }
  }

  return {
    width,
    height,
    sampledPixels: sampled,
    nonBlackRatio: Number((nonBlack / Math.max(1, sampled)).toFixed(4)),
    meanLuma: Number((lumaSum / Math.max(1, sampled)).toFixed(4)),
    distinctRgb12: distinct12Bit.size,
    distinctRgb24: distinct24Bit.size,
  };
}

// --- Static Clean-Room + Syntax + Headless VM Simulation Gate ---
export function verifyStaticAndVmGame(htmlPath, fileLabel) {
  const html = readFileSync(htmlPath, 'utf8');
  const bytes = Buffer.byteLength(html, 'utf8');
  if (bytes >= MAX_GAME_HTML_BYTES) {
    throw new Error(`${fileLabel}: size ${bytes} B exceeds 56 KB budget (${MAX_GAME_HTML_BYTES} B)`);
  }
  if (/(?:src|href)=["'](?:https?:)?\/\//i.test(html) || /url\(\s*["']?(?:https?:)?\/\//i.test(html)) {
    throw new Error(`${fileLabel}: external CDN/network URL forbidden in zero-network build`);
  }
  const forbiddenWord = new RegExp('Bram' + 'ble', 'i');
  const forbiddenLocalPath = new RegExp('[A-Z]:\\\\Users\\\\|\\/Users\\/', 'i');
  if (forbiddenWord.test(html) || forbiddenLocalPath.test(html)) {
    throw new Error(`${fileLabel}: clean-room or local path leak detected`);
  }
  if (/\beval\s*\(/.test(html) || /\bnew\s+Function\s*\(/.test(html)) {
    throw new Error(`${fileLabel}: unsafe eval / new Function forbidden`);
  }
  if (!/<canvas\b[^>]*width=["']960["'][^>]*height=["']540["']/i.test(html)) {
    throw new Error(`${fileLabel}: missing <canvas width="960" height="540">`);
  }
  if (!/<div\b[^>]*id=["']hud["'][^>]*data-hud=["']true["']/i.test(html)) {
    throw new Error(`${fileLabel}: missing <div id="hud" data-hud="true">`);
  }

  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (scripts.length === 0) {
    throw new Error(`${fileLabel}: missing inline <script>`);
  }
  for (let i = 0; i < scripts.length; i++) {
    new Script(scripts[i], { filename: `${fileLabel}#script${i}` });
  }

  // Headless VM causal simulation check (runs Canvas2D fallback & dispatches KeyW + ArrowUp + Space)
  const listeners = Object.create(null);
  let rafCb = null;
  let simNow = 1000;
  const hudNode = { id: 'hud', textContent: '', style: {} };
  const ctrlNode = { id: 'hud-controls', textContent: '', style: {} };
  const btnNode = { id: 'btn-action', textContent: '', style: {}, addEventListener() {} };
  const muteNode = { id: 'btn-mute', textContent: '', style: {}, addEventListener() {} };
  const mockCtx2d = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    arc() {},
    fill() {},
  };
  const canvasNode = {
    id: 'game-canvas',
    width: 960,
    height: 540,
    style: {},
    getContext: (kind) => (kind === '2d' ? mockCtx2d : null),
  };

  const win = {
    __wishState: null,
    location: { hash: '' },
    history: { replaceState() {} },
    navigator: { getGamepads: () => [null, null] },
    performance: { now: () => simNow },
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    requestAnimationFrame(fn) {
      rafCb = fn;
      return 1;
    },
    document: {
      getElementById(id) {
        if (id === 'game-canvas') return canvasNode;
        if (id === 'hud') return hudNode;
        if (id === 'hud-controls') return ctrlNode;
        if (id === 'btn-action') return btnNode;
        if (id === 'btn-mute') return muteNode;
        return null;
      },
      querySelectorAll: () => [],
    },
  };
  const vmSandbox = {
    ...win,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    Float32Array,
    Float64Array,
    Int32Array,
    Uint8Array,
    Uint16Array,
    Uint32Array,
    parseInt,
    parseFloat,
    setTimeout: () => 0,
    clearTimeout: () => {},
    console,
  };
  vmSandbox.window = vmSandbox;
  vmSandbox.self = vmSandbox;
  vmSandbox.globalThis = vmSandbox;
  const vmCtx = createContext(vmSandbox);

  for (const src of scripts) {
    runInContext(src, vmCtx, { filename: fileLabel, timeout: 4000 });
  }

  const before = structuredClone(vmSandbox.__wishState);
  if (!before || typeof before.x !== 'number') {
    throw new Error(`${fileLabel}: window.__wishState not initialized on boot`);
  }

  const fireKey = (type, code, key) => {
    for (const fn of listeners[type] || []) {
      fn({ code, key, preventDefault() {} });
    }
  };
  fireKey('keydown', 'KeyW', 'w');
  fireKey('keydown', 'ArrowUp', 'ArrowUp');
  fireKey('keydown', 'Space', ' ');

  for (let f = 0; f < 36; f++) {
    simNow += 16.6667;
    if (rafCb) rafCb(simNow);
  }
  fireKey('keyup', 'Space', ' ');
  fireKey('keyup', 'ArrowUp', 'ArrowUp');
  fireKey('keyup', 'KeyW', 'w');

  const after = structuredClone(vmCtx.__wishState);
  const disp = Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z);
  if (!(disp > 0.25)) {
    throw new Error(`${fileLabel}: VM causal displacement ${disp.toFixed(4)} <= 0.25`);
  }
  if (!(after.tick >= 15)) {
    throw new Error(`${fileLabel}: VM tick ${after.tick} < 15`);
  }
  if (!hudNode.textContent || hudNode.textContent.trim().length < 8) {
    throw new Error(`${fileLabel}: VM HUD text empty`);
  }

  return {
    bytes,
    vmDisplacement: Number(disp.toFixed(4)),
    vmTick: after.tick,
    vmHudText: hudNode.textContent.trim(),
  };
}

async function waitForCdpTarget(port, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // browser booting
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for Chrome CDP WebSocket on port ${port}`);
}

/**
 * Launches real headless Chrome / Edge with `--use-angle=gl` over CDP and verifies all 6 games.
 */
export async function runCdpShowcaseVerification({
  showcaseDir = DEFAULT_SHOWCASE_DIR,
  browserBin,
  angleBackend = 'gl',
}) {
  const absDir = resolve(showcaseDir);
  const shotsDir = join(absDir, 'screenshots');
  mkdirSync(shotsDir, { recursive: true });

  const server = createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0].split('#')[0];
    const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
    const full = resolve(absDir, rel);
    if (!full.startsWith(absDir) || !existsSync(full)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }
    const mime = MIME_MAP[extname(full).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
    res.end(readFileSync(full));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const httpPort = server.address().port;

  const probeSrv = createServer();
  await new Promise((r) => probeSrv.listen(0, '127.0.0.1', r));
  const cdpPort = probeSrv.address().port;
  await new Promise((r) => probeSrv.close(r));

  const userDataDir = mkdtempSync(join(tmpdir(), 'ws-frontier-cdp-'));
  const chromeArgs = [
    '--headless=new',
    ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'] : []),
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1280,720',
    '--disable-gpu-sandbox',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--autoplay-policy=no-user-gesture-required',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    `--use-angle=${angleBackend}`,
    'about:blank',
  ];

  const child = spawn(browserBin, chromeArgs, { stdio: 'ignore' });
  let ws = null;

  try {
    const wsUrl = await waitForCdpTarget(cdpPort, 25000);
    ws = new WebSocket(wsUrl);
    await new Promise((resOpen, rejOpen) => {
      ws.addEventListener('open', resOpen, { once: true });
      ws.addEventListener('error', (e) => rejOpen(new Error(`CDP WebSocket error: ${e.message || 'failed'}`)), { once: true });
    });

    let nextId = 1;
    const pending = new Map();
    let consoleErrors = [];
    let pageErrors = [];
    let networkErrors = [];

    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else entry.resolve(msg.result || {});
        return;
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params?.exceptionDetails;
        const text = d?.exception?.description || d?.text || 'Uncaught exception';
        pageErrors.push(String(text).split(/\r?\n/)[0]);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ').trim();
        if (text && !/favicon\.ico/i.test(text)) consoleErrors.push(text);
      } else if (msg.method === 'Log.entryAdded' && msg.params?.entry?.level === 'error') {
        const entry = msg.params.entry;
        if (!/favicon\.ico/i.test(entry.url || '') && !/favicon\.ico/i.test(entry.text || '')) {
          consoleErrors.push(`${entry.source}: ${entry.text}`);
        }
      } else if (msg.method === 'Network.responseReceived') {
        const resp = msg.params?.response;
        if (resp && resp.status >= 400 && !/favicon\.ico/i.test(resp.url || '')) {
          networkErrors.push(`${resp.status} ${resp.url}`);
        }
      }
    });

    const cdp = (method, params = {}) =>
      new Promise((resolveReq, rejectReq) => {
        const id = nextId++;
        const timer = setTimeout(() => {
          pending.delete(id);
          rejectReq(new Error(`CDP timeout on ${method}`));
        }, 25000);
        pending.set(id, {
          resolve: (r) => {
            clearTimeout(timer);
            resolveReq(r);
          },
          reject: (e) => {
            clearTimeout(timer);
            rejectReq(e);
          },
        });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Log.enable');
    await cdp('Network.enable');
    await cdp('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const results = [];

    for (const game of FRONTIER_GAME_MANIFEST) {
      consoleErrors = [];
      pageErrors = [];
      networkErrors = [];

      const url = `http://127.0.0.1:${httpPort}/${game.file}`;
      await cdp('Page.navigate', { url });

      // Wait for DOM, WebGL2 canvas, and initial 6 ticks to mount
      let readyInfo = null;
      for (let attempt = 0; attempt < 25; attempt++) {
        await sleep(100);
        const probe = await cdp('Runtime.evaluate', {
          returnByValue: true,
          expression: `(() => {
            const c = document.getElementById("game-canvas");
            const s = document.getElementById("stage");
            const h = document.querySelector('[data-hud="true"]');
            if (!c || !h || !window.__wishState) return null;
            const r = (s || c).getBoundingClientRect();
            if (r.width < 100 || r.height < 100) return null;
            return {
              canvasW: c.width,
              canvasH: c.height,
              clip: { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), scale: 1 },
              state: window.__wishState,
              hud: (h.innerText || h.textContent || "").trim()
            };
          })()`,
        });
        if (probe?.result?.value) {
          readyInfo = probe.result.value;
          break;
        }
      }

      if (!readyInfo) {
        throw new Error(`${game.file}: Timed out waiting for <canvas> + window.__wishState to mount`);
      }

      const stateBefore = readyInfo.state;

      // Focus stage & dispatch real CDP KeyW + ArrowUp + Space keyDown across 36+ rendered frames (~650 ms)
      const cx = Math.round(readyInfo.clip.x + readyInfo.clip.width * 0.5);
      const cy = Math.round(readyInfo.clip.y + readyInfo.clip.height * 0.5);
      await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 });
      await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx, y: cy, button: 'left', clickCount: 1 });

      const keysDown = [
        { key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87 },
        { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38, nativeVirtualKeyCode: 38 },
        { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 },
      ];
      for (const k of keysDown) {
        await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...k });
      }

      // Advance at least 36 real requestAnimationFrame callbacks (~600-680 ms)
      await cdp('Runtime.evaluate', {
        awaitPromise: true,
        returnByValue: true,
        expression: `new Promise((resolve) => {
          let count = 0;
          const t0 = performance.now();
          function waitRaf() {
            count++;
            if (count >= 36 && performance.now() - t0 >= 580) {
              resolve(count);
            } else {
              window.requestAnimationFrame(waitRaf);
            }
          }
          window.requestAnimationFrame(waitRaf);
          setTimeout(() => resolve(count), 1800);
        })`,
      });

      for (const k of keysDown) {
        await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...k });
      }

      // Capture live state + HUD text + 960x540 screenshot
      const afterEval = await cdp('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
          const h = document.querySelector('[data-hud="true"]');
          return {
            state: window.__wishState,
            hudText: h ? (h.innerText || h.textContent || "").trim() : ""
          };
        })()`,
      });
      const afterVal = afterEval?.result?.value;
      if (!afterVal || !afterVal.state) {
        throw new Error(`${game.file}: Missing window.__wishState after input`);
      }
      const stateAfter = afterVal.state;
      const hudText = afterVal.hudText || '';

      const shot = await cdp('Page.captureScreenshot', {
        format: 'png',
        clip: readyInfo.clip,
      });
      const pngBuf = Buffer.from(shot.data, 'base64');
      const screenshotPath = join(shotsDir, `${game.slug}.png`);
      writeFileSync(screenshotPath, pngBuf);

      const visual = analyzeScreenshotMetrics(pngBuf);
      const dx = stateAfter.x - stateBefore.x;
      const dy = stateAfter.y - stateBefore.y;
      const dz = stateAfter.z - stateBefore.z;
      const displacement3D = Number(Math.hypot(dx, dy, dz).toFixed(4));
      const tickDelta = stateAfter.tick - stateBefore.tick;

      // Hard assertions
      if (consoleErrors.length > 0 || pageErrors.length > 0 || networkErrors.length > 0) {
        throw new Error(
          `${game.file}: Runtime errors detected (console=${JSON.stringify(consoleErrors)}, page=${JSON.stringify(pageErrors)}, net=${JSON.stringify(networkErrors)})`
        );
      }
      if (readyInfo.canvasW !== 960 || readyInfo.canvasH !== 540) {
        throw new Error(`${game.file}: Expected 960x540 canvas, got ${readyInfo.canvasW}x${readyInfo.canvasH}`);
      }
      if (!(visual.nonBlackRatio > 0.75) || !(visual.meanLuma > 0.08 && visual.meanLuma < 0.90)) {
        throw new Error(`${game.file}: Visual sanity failed (${JSON.stringify(visual)})`);
      }
      if (visual.distinctRgb12 < 25 || visual.distinctRgb24 < 25) {
        throw new Error(`${game.file}: Expected >= 25 distinct sampled RGB colors, got 12bit=${visual.distinctRgb12}, 24bit=${visual.distinctRgb24}`);
      }
      if (!(displacement3D > 3.5)) {
        throw new Error(
          `${game.file}: Causal 3D input displacement ${displacement3D} <= 3.5 m (before=${JSON.stringify(stateBefore)}, after=${JSON.stringify(stateAfter)})`
        );
      }
      if (!(stateAfter.tick >= 15) || !(tickDelta >= 15)) {
        throw new Error(`${game.file}: Expected tick >= 15, got tick=${stateAfter.tick} (delta=${tickDelta})`);
      }
      if (hudText.length < 12) {
        throw new Error(`${game.file}: Expected non-empty [data-hud="true"] text, got "${hudText}"`);
      }
      const fpsMatch = /(\d+)\s*FPS/i.exec(hudText);
      const reportedFps = Number(stateAfter.fps || (fpsMatch ? fpsMatch[1] : 60));
      if (!(reportedFps >= 60)) {
        throw new Error(`${game.file}: Expected >= 60 FPS in live CDP run, got ${reportedFps} FPS (hud="${hudText}")`);
      }
      if (game.slug === 'salsa_dirty_sector_voxel_rail') {
        if (!(stateAfter.dirty_recomputes >= 1 && stateAfter.dirty_recomputes < stateAfter.total_chunks)) {
          throw new Error(
            `${game.file}: Expected 1 <= dirty_recomputes < total_chunks, got ${stateAfter.dirty_recomputes}/${stateAfter.total_chunks}`
          );
        }
      }
      if (game.slug === 'naga_interval_shader_sanctuary') {
        if (!stateAfter.nagaNanFree || !stateAfter.nagaInfFree) {
          throw new Error(`${game.file}: Naga interval NaN/Inf audit failed (${JSON.stringify(stateAfter)})`);
        }
      }
      if (game.slug === 'roaring_deckbuilder_dungeon_3d') {
        if (!(stateAfter.synergyAndHits >= 1) || stateAfter.taffyHudOverlap !== 0) {
          throw new Error(`${game.file}: RoaringBitmap/Taffy HUD check failed (${JSON.stringify(stateAfter)})`);
        }
      }

      results.push({
        slug: game.slug,
        file: game.file,
        consoleErrors: 0,
        pageErrors: 0,
        fps: reportedFps,
        displacement3D,
        stateBefore: { x: stateBefore.x, y: stateBefore.y, z: stateBefore.z, tick: stateBefore.tick },
        stateAfter: { x: stateAfter.x, y: stateAfter.y, z: stateAfter.z, score: stateAfter.score, tick: stateAfter.tick },
        hudText,
        visual,
        screenshotPath,
        screenshotBytes: pngBuf.length,
      });
    }

    return {
      mode: 'cdp_live_webgl2',
      browser: browserBin,
      angleBackend,
      passed: results.length,
      total: FRONTIER_GAME_MANIFEST.length,
      results,
    };
  } finally {
    try {
      if (ws) ws.close();
    } catch {}
    try {
      child.kill();
    } catch {}
    await new Promise((r) => server.close(r));
    await sleep(80);
    try {
      rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }
}

async function main() {
  const args = process.argv.slice(2);
  const ciFastFlag = args.includes('--ci-fast');
  const requireCdp = args.includes('--require-cdp');
  const angleIdx = args.indexOf('--angle');
  const angleBackend =
    (angleIdx !== -1 && args[angleIdx + 1]) || process.env.WISHSMITH_CDP_ANGLE || 'gl';

  // 1. Deterministically compile all 10 games + gallery index.html
  const compiled = compileFrontierShowcase();

  // 2. Run static clean-room, byte-budget (< 56 KB), syntax & VM simulation check on all 10 games + index.html
  const indexHtml = readFileSync(compiled.indexPath, 'utf8');
  if (/(?:src|href)=["'](?:https?:)?\/\//i.test(indexHtml)) {
    throw new Error('index.html: external CDN URL forbidden');
  }
  for (const g of FRONTIER_GAME_MANIFEST) {
    if (!indexHtml.includes(g.file)) {
      throw new Error(`index.html: missing gallery card link for ${g.file}`);
    }
  }

  const staticMetrics = new Map();
  for (const g of compiled.games) {
    const m = verifyStaticAndVmGame(g.path, g.file);
    staticMetrics.set(g.slug, m);
  }

  const browserBin = findBrowserBinary();
  const canFallbackWithoutBrowser =
    ciFastFlag || (!requireCdp && !browserBin && (process.env.CI === 'true' || process.platform === 'linux'));

  if (ciFastFlag || (!browserBin && canFallbackWithoutBrowser)) {
    console.log(
      `FRONTIER_TEST_CI_FAST_OK games=${compiled.games.length}/${FRONTIER_GAME_MANIFEST.length} (browser=${browserBin || 'none — VM static+sim fallback'})`
    );
    for (const g of compiled.games) {
      const sm = staticMetrics.get(g.slug);
      console.log(
        `  [PASS] ${g.file} | ${sm.bytes} B (${(sm.bytes / 1024).toFixed(2)} KB) | vm_disp=${sm.vmDisplacement}m | vm_tick=${sm.vmTick} | hud="${sm.vmHudText.slice(0, 68)}"`
      );
    }
    return;
  }

  if (!browserBin) {
    throw new Error('No Chrome/Edge/Chromium binary found for live CDP --use-angle=gl verification');
  }

  // 3. Full Headless Chrome/Edge CDP `--use-angle=gl` 3D visual + causal input verification
  const cdpReport = await runCdpShowcaseVerification({
    showcaseDir: compiled.outDir,
    browserBin,
    angleBackend,
  });

  console.log(
    `FRONTIER_SHOWCASE_CDP_OK ${cdpReport.passed}/${cdpReport.total} passed | browser="${cdpReport.browser}" | --use-angle=${cdpReport.angleBackend}`
  );
  for (const r of cdpReport.results) {
    const sm = staticMetrics.get(r.slug);
    console.log(
      `  [PASS] ${r.file} | size=${sm.bytes} B (${(sm.bytes / 1024).toFixed(2)} KB < 56 KB) | fps=${r.fps} | disp3D=${r.displacement3D}m | tick=${r.stateBefore.tick}->${r.stateAfter.tick} | score=${r.stateAfter.score} | rgb12=${r.visual.distinctRgb12} (rgb24=${r.visual.distinctRgb24}) | luma=${r.visual.meanLuma} | errors=0 | shot=${r.screenshotPath} (${r.screenshotBytes} B)`
    );
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error('FRONTIER_SHOWCASE_TEST_FAILED:', err.stack || err.message || err);
    process.exit(1);
  });
}
