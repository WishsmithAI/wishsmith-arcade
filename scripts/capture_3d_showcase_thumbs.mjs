#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// 0 MiB Physical VRAM Headless 3D Thumbnail Capturer (SwiftShader WebGL2 -> 640x360 PNGs).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const SHOWCASE_SLUGS = [
  'lantern_fox_reading_town',
  'skybridge_ik_mech_3d',
  'canyon_drift_kart',
  'castle_fortress_voxel',
  'clockwork_domino_foundry',
  'starlight_coop_joust',
  'math_quarry_fractions',
  'biology_food_web_lab'
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.wasm': 'application/wasm'
};

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MIN_THUMB_BYTES = 4096;

function parseArgs(argv) {
  let outDir = path.join(os.tmpdir(), 'wishsmith_3d_thumbs');
  let distDir = path.join(REPO_ROOT, 'dist_public_pages');
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out-dir' && argv[i + 1]) {
      outDir = path.resolve(argv[++i]);
    } else if (a.startsWith('--out-dir=')) {
      outDir = path.resolve(a.slice('--out-dir='.length));
    } else if (a === '--dist-dir' && argv[i + 1]) {
      distDir = path.resolve(argv[++i]);
    } else if (a.startsWith('--dist-dir=')) {
      distDir = path.resolve(a.slice('--dist-dir='.length));
    }
  }
  return { outDir, distDir };
}

function findChromeExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function startStaticCoiServer(distDir) {
  return new Promise((resolve, reject) => {
    const resolvedRoot = path.resolve(distDir);
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath.endsWith('/')) relPath += 'index.html';
        const target = path.resolve(resolvedRoot, '.' + relPath);
        if (!target.startsWith(resolvedRoot)) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }
        let filePath = target;
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, 'index.html');
        }
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cross-Origin-Opener-Policy': 'same-origin',
          'Cross-Origin-Embedder-Policy': 'require-corp',
          'Cross-Origin-Resource-Policy': 'same-site',
          'Cache-Control': 'no-store'
        });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(String(err?.message || err));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function waitForCdpWebSocket(cdpPort, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
      if (resp.ok) {
        const targets = await resp.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // CDP still initializing
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Chrome DevTools Protocol on port ${cdpPort}`);
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let msgId = 1;
    const pending = new Map();

    const client = {
      send(method, params = {}, timeoutMs = 15_000) {
        return new Promise((res, rej) => {
          const id = msgId++;
          const timer = setTimeout(() => {
            pending.delete(id);
            rej(new Error(`CDP timeout on ${method}`));
          }, timeoutMs);
          pending.set(id, {
            res: (val) => {
              clearTimeout(timer);
              res(val);
            },
            rej: (err) => {
              clearTimeout(timer);
              rej(err);
            }
          });
          ws.send(JSON.stringify({ id, method, params }));
        });
      },
      close() {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) entry.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else entry.res(msg.result);
      }
    });

    ws.addEventListener('open', () => resolve(client));
    ws.addEventListener('error', (err) => reject(err));
  });
}

async function evalJson(cdp, expression, awaitPromise = false) {
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise
  });
  if (res?.exceptionDetails) {
    throw new Error(`Page eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
  }
  return res?.result?.value;
}

async function captureSlugThumb(cdp, baseUrl, slug, outDir) {
  const targetUrl = `${baseUrl}/play/?game=${encodeURIComponent(slug)}`;
  await cdp.send('Page.navigate', { url: targetUrl });

  const waitDeadline = Date.now() + 4500;
  let rendererInfo = null;
  while (Date.now() < waitDeadline) {
    await new Promise((r) => setTimeout(r, 120));
    try {
      const info = await evalJson(
        cdp,
        '(() => { try { return window.WishsmithPlayableDeck?.getActiveRendererInfo?.() || null; } catch { return null; } })()'
      );
      if (info && typeof info.framesRendered === 'number') {
        rendererInfo = info;
        if (info.framesRendered >= 6) break;
      }
    } catch {
      // page still navigating
    }
  }

  // Primary capture: in-page 2D downscale of #play-webgl2-canvas to 640x360 PNG inside rAF.
  let captureRes = await evalJson(
    cdp,
    `(async () => {
      const src = document.getElementById('play-webgl2-canvas');
      if (!src) return { ok: false, reason: 'missing_canvas' };
      src.scrollIntoView({ block: 'center', inline: 'center' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const dst = document.createElement('canvas');
      dst.width = 640;
      dst.height = 360;
      const ctx = dst.getContext('2d');
      ctx.drawImage(src, 0, 0, 640, 360);
      const imgData = ctx.getImageData(0, 0, 640, 360).data;
      let nonZero = 0;
      let minLuma = 255;
      let maxLuma = 0;
      for (let i = 0; i < imgData.length; i += 64) {
        const a = imgData[i + 3];
        if (a > 0) {
          const luma = Math.round(0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2]);
          if (luma > 4) nonZero++;
          if (luma < minLuma) minLuma = luma;
          if (luma > maxLuma) maxLuma = luma;
        }
      }
      const rect = src.getBoundingClientRect();
      return {
        ok: nonZero > 20 && (maxLuma - minLuma) >= 6,
        nonZero,
        lumaRange: maxLuma - minLuma,
        rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
        dataUrl: dst.toDataURL('image/png')
      };
    })()`,
    true
  );

  let pngBuf = null;
  let method = 'canvas_2d_downscale';

  if (captureRes?.ok && typeof captureRes.dataUrl === 'string' && captureRes.dataUrl.startsWith('data:image/png;base64,')) {
    pngBuf = Buffer.from(captureRes.dataUrl.slice('data:image/png;base64,'.length), 'base64');
  }

  // Fallback if preserveDrawingBuffer=false cleared WebGL buffer before drawImage: use CDP clip screenshot + 640x360 resize.
  if (!pngBuf || pngBuf.length <= MIN_THUMB_BYTES) {
    const rect = captureRes?.rect || { x: 0, y: 0, width: 960, height: 540 };
    if (rect.width > 32 && rect.height > 32) {
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        clip: {
          x: Math.max(0, rect.x),
          y: Math.max(0, rect.y),
          width: rect.width,
          height: rect.height,
          scale: 1
        }
      });
      if (shot?.data) {
        const resizedDataUrl = await evalJson(
          cdp,
          `(async () => {
            const img = new Image();
            await new Promise((res, rej) => {
              img.onload = res;
              img.onerror = rej;
              img.src = 'data:image/png;base64,${shot.data}';
            });
            const c = document.createElement('canvas');
            c.width = 640;
            c.height = 360;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, 640, 360);
            return c.toDataURL('image/png');
          })()`,
          true
        );
        if (typeof resizedDataUrl === 'string' && resizedDataUrl.startsWith('data:image/png;base64,')) {
          pngBuf = Buffer.from(resizedDataUrl.slice('data:image/png;base64,'.length), 'base64');
          method = 'cdp_clip_downscale';
        }
      }
    }
  }

  if (!pngBuf || pngBuf.length <= MIN_THUMB_BYTES) {
    throw new Error(`Captured PNG for ${slug} is blank or too small (${pngBuf ? pngBuf.length : 0} bytes <= ${MIN_THUMB_BYTES})`);
  }
  if (!pngBuf.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error(`Captured output for ${slug} failed PNG magic header check`);
  }

  const outPath = path.join(outDir, `${slug}.png`);
  fs.writeFileSync(outPath, pngBuf);

  return {
    slug,
    outPath,
    bytes: pngBuf.length,
    method,
    framesRendered: rendererInfo?.framesRendered ?? 0,
    webgl2: Boolean(rendererInfo?.webgl2),
    meshCount: rendererInfo?.meshCount ?? 0
  };
}

async function main() {
  const { outDir, distDir } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(distDir)) {
    throw new Error(`dist directory does not exist: ${distDir}. Build public pages first.`);
  }
  const chromeExe = findChromeExecutable();
  if (!chromeExe) {
    throw new Error('Headless Chrome/Edge executable not found.');
  }
  fs.mkdirSync(outDir, { recursive: true });

  const { server, port: httpPort } = await startStaticCoiServer(distDir);
  const cdpPort = 19500 + Math.floor(Math.random() * 400);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsmith_thumb_chrome_'));

  const child = spawn(
    chromeExe,
    [
      '--headless=new',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
      '--window-size=1280,800',
      `--user-data-dir=${tmpProfile}`,
      `--remote-debugging-port=${cdpPort}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  let cdp = null;
  const thumbs = [];
  const errors = [];

  try {
    const wsUrl = await waitForCdpWebSocket(cdpPort, 15_000);
    cdp = await createCdpClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const baseUrl = `http://127.0.0.1:${httpPort}`;
    for (const slug of SHOWCASE_SLUGS) {
      try {
        const result = await captureSlugThumb(cdp, baseUrl, slug, outDir);
        thumbs.push(result);
      } catch (err) {
        errors.push({ slug, error: String(err?.message || err) });
      }
    }
  } finally {
    if (cdp) cdp.close();
    try {
      child.kill();
    } catch {
      // ignore
    }
    await new Promise((r) => server.close(() => r()));
    await new Promise((r) => setTimeout(r, 250));
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {
      // ignore locked chrome temp files on Windows
    }
  }

  const summary = {
    ok: errors.length === 0 && thumbs.length === SHOWCASE_SLUGS.length,
    outDir,
    distDir,
    browser: path.basename(chromeExe),
    capturedCount: thumbs.length,
    totalSlugs: SHOWCASE_SLUGS.length,
    thumbs,
    errors
  };

  console.log(JSON.stringify(summary, null, 2));
  if (!summary.ok) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
