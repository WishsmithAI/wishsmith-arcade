#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// 0 MiB Physical VRAM Headless Renderer for Flagship 3D Social Card (1200x630 PNG < 280 KB)
// and Transparent-Corner Brand Mark (512x512 RGBA PNG) for packs.wishsmith.ai.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_PYTHON_EXE = 'C:\\chatterbox-env\\Scripts\\python.exe';
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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

function parseArgs(argv) {
  let outDir = path.join(os.tmpdir(), 'wishsmith_social_assets');
  let distDir = path.join(REPO_ROOT, 'dist_public_pages');
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out-dir' && argv[i + 1]) outDir = path.resolve(argv[++i]);
    else if (a.startsWith('--out-dir=')) outDir = path.resolve(a.slice('--out-dir='.length));
    else if (a === '--dist-dir' && argv[i + 1]) distDir = path.resolve(argv[++i]);
    else if (a.startsWith('--dist-dir=')) distDir = path.resolve(a.slice('--dist-dir='.length));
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
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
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
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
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
      // initializing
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
  const res = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (res?.exceptionDetails) {
    throw new Error(`Page eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
  }
  return res?.result?.value;
}

function readPngDims(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error(`Invalid PNG signature: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length
  };
}

function optimizeOgAndRenderBrandMark(rawOgPath, finalOgPath, brandMarkPath) {
  const pyExe = process.env.WISHSMITH_PYTHON_EXE || DEFAULT_PYTHON_EXE;
  if (!fs.existsSync(pyExe)) {
    throw new Error(`Python executable not found at: ${pyExe}`);
  }
  const pyScript = `
import math, sys
from PIL import Image, ImageDraw, ImageFilter

raw_og, final_og, brand_out = sys.argv[1], sys.argv[2], sys.argv[3]

# 1. Optimize 1200x630 Social Preview PNG to stay strictly < 280,000 bytes
im = Image.open(raw_og).convert("RGB")
if im.size != (1200, 630):
    im = im.resize((1200, 630), Image.Resampling.LANCZOS)

im.save(final_og, format="PNG", optimize=True, compress_level=9)
import os
if os.path.getsize(final_og) >= 260000:
    q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(final_og, format="PNG", optimize=True, compress_level=9)
if os.path.getsize(final_og) >= 275000:
    q = im.quantize(colors=160, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(final_og, format="PNG", optimize=True, compress_level=9)

# 2. Render crisp 512x512 RGBA Brand Mark with transparent corners [0,0,0,0]
W = 512
mark = Image.new("RGBA", (W, W), (0, 0, 0, 0))
bg = Image.new("RGBA", (W, W), (0, 0, 0, 0))
d_bg = ImageDraw.Draw(bg)

# Vertical obsidian-to-indigo gradient inside rounded squircle
grad = Image.new("RGBA", (W, W), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
for y in range(W):
    t = y / (W - 1)
    r = int(11 + t * (23 - 11))
    g = int(18 + t * (45 - 18))
    b = int(38 + t * (94 - 38))
    gd.line([(0, y), (W, y)], fill=(r, g, b, 255))

mask = Image.new("L", (W, W), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle([24, 24, W - 24, W - 24], radius=108, fill=255)
mark.paste(grad, (0, 0), mask)

# Warm gold border ring
d = ImageDraw.Draw(mark)
d.rounded_rectangle([28, 28, W - 28, W - 28], radius=104, outline=(251, 191, 36, 235), width=10)
d.rounded_rectangle([46, 46, W - 46, W - 46], radius=88, outline=(56, 189, 248, 120), width=4)

# Soft lantern aura glow behind emblem
glow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
gdraw = ImageDraw.Draw(glow)
gdraw.ellipse([116, 108, 396, 388], fill=(251, 191, 36, 82))
glow = glow.filter(ImageFilter.GaussianBlur(radius=34))
mark = Image.alpha_composite(mark, glow)

d = ImageDraw.Draw(mark)
# Golden 4-point starlight lantern crest
cx, cy = 256, 224
star_pts = []
for i in range(8):
    ang = (i * math.pi / 4.0) - (math.pi / 2.0)
    rad = 112 if i % 2 == 0 else 40
    star_pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
d.polygon(star_pts, fill=(251, 191, 36, 255), outline=(254, 243, 199, 255))
d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], fill=(255, 251, 235, 255))

# Stylized geometric W / Forge cradle below star
w_pts = [
    (112, 296), (148, 296), (186, 376), (232, 310),
    (256, 344), (280, 310), (326, 376), (364, 296),
    (400, 296), (344, 412), (310, 412), (256, 346),
    (202, 412), (168, 412)
]
d.polygon(w_pts, fill=(56, 189, 248, 255), outline=(224, 242, 254, 255))

# Enforce strict 0 alpha on corners
px = mark.load()
for (x, y) in [(0, 0), (W - 1, 0), (0, W - 1), (W - 1, W - 1)]:
    px[x, y] = (0, 0, 0, 0)

mark.save(brand_out, format="PNG", optimize=True, compress_level=9)
print("OK", os.path.getsize(final_og), os.path.getsize(brand_out))
`;
  const res = spawnSync(pyExe, ['-c', pyScript, rawOgPath, finalOgPath, brandMarkPath], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: 60_000
  });
  if (res.status !== 0) {
    throw new Error(`PIL social/brand asset step failed (exit ${res.status}):\n${res.stdout}\n${res.stderr}`);
  }
}

async function main() {
  const { outDir, distDir } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(distDir, 'play', 'index.html'))) {
    throw new Error(`dist_public_pages not found at ${distDir}. Run node scripts/build_public_pages.mjs first.`);
  }
  const chromeExe = findChromeExecutable();
  if (!chromeExe) {
    throw new Error('No Chrome/Edge executable found for headless 3D social card capture.');
  }

  const socialDir = path.join(outDir, 'social');
  const brandDir = path.join(outDir, 'brand');
  fs.mkdirSync(socialDir, { recursive: true });
  fs.mkdirSync(brandDir, { recursive: true });

  const rawOgPath = path.join(socialDir, '_og_raw.png');
  const finalOgPath = path.join(socialDir, 'og_showcase_1200x630.png');
  const brandMarkPath = path.join(brandDir, 'wishsmith_mark_512.png');

  const { server, port } = await startStaticCoiServer(distDir);
  const cdpPort = 19380 + Math.floor(Math.random() * 400);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsmith_social_cdp_'));

  const browserArgs = [
    '--headless=new',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--window-size=1440,900',
    `--user-data-dir=${tmpProfile}`,
    `--remote-debugging-port=${cdpPort}`,
    'about:blank'
  ];

  const child = spawn(chromeExe, browserArgs, { stdio: 'ignore' });
  let cdp = null;

  try {
    const wsUrl = await waitForCdpWebSocket(cdpPort, 15_000);
    cdp = await createCdpClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const targetUrl = `http://127.0.0.1:${port}/play/?game=lantern_fox_reading_town`;
    await cdp.send('Page.navigate', { url: targetUrl });

    const deadline = Date.now() + 8000;
    let info = null;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        const cur = await evalJson(
          cdp,
          '(() => { try { return window.WishsmithPlayableDeck?.getActiveRendererInfo?.() || null; } catch { return null; } })()'
        );
        if (cur && typeof cur.framesRendered === 'number') {
          info = cur;
          if (cur.framesRendered >= 8) break;
        }
      } catch {
        // navigating
      }
    }

    const cap = await evalJson(
      cdp,
      `(async () => {
        const src = document.getElementById('play-webgl2-canvas');
        if (!src) return { ok: false, reason: 'missing_canvas' };
        src.scrollIntoView({ block: 'center', inline: 'center' });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const dst = document.createElement('canvas');
        dst.width = 1200;
        dst.height = 630;
        const g = dst.getContext('2d');
        // Draw flagship 3D diorama full-bleed (cover crop preserving aspect ratio)
        const sw = src.width || 960;
        const sh = src.height || 540;
        const scale = Math.max(1200 / sw, 630 / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        g.drawImage(src, (1200 - dw) / 2, (630 - dh) / 2, dw, dh);

        // Subtle cinematic vignette at bottom for brand legibility
        const grad = g.createLinearGradient(0, 390, 0, 630);
        grad.addColorStop(0, 'rgba(8, 15, 32, 0.0)');
        grad.addColorStop(0.55, 'rgba(8, 15, 32, 0.68)');
        grad.addColorStop(1, 'rgba(8, 15, 32, 0.90)');
        g.fillStyle = grad;
        g.fillRect(0, 390, 1200, 240);

        // Top-left crisp pill badge
        g.fillStyle = 'rgba(11, 20, 40, 0.84)';
        g.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(42, 34, 332, 46, 23);
        g.fill();
        g.stroke();
        g.fillStyle = '#fde68a';
        g.font = '700 20px system-ui, -apple-system, Segoe UI, sans-serif';
        g.fillText('★  WISHSMITH AI  ·  3D WEBGL2', 66, 64);

        // Bottom headline & sub-bar
        g.fillStyle = '#f8fafc';
        g.font = '800 46px system-ui, -apple-system, Segoe UI, sans-serif';
        g.fillText('Build, Play & Print Magical 3D Worlds', 44, 536);
        g.fillStyle = '#bae6fd';
        g.font = '600 24px system-ui, -apple-system, Segoe UI, sans-serif';
        g.fillText('8 Instant 3D Co-Op & STEM Worlds · Zero Ads · Zero Child Data · Free Forever', 44, 578);

        const dataUrl = dst.toDataURL('image/png');
        return { ok: true, dataUrl };
      })()`,
      true
    );

    if (!cap || !cap.ok || typeof cap.dataUrl !== 'string') {
      throw new Error(`Failed to capture 1200x630 social card: ${JSON.stringify(cap)}`);
    }

    const rawBuf = Buffer.from(cap.dataUrl.slice('data:image/png;base64,'.length), 'base64');
    fs.writeFileSync(rawOgPath, rawBuf);
    optimizeOgAndRenderBrandMark(rawOgPath, finalOgPath, brandMarkPath);
    fs.rmSync(rawOgPath, { force: true });

    const ogInfo = readPngDims(finalOgPath);
    const markInfo = readPngDims(brandMarkPath);

    if (ogInfo.width !== 1200 || ogInfo.height !== 630 || ogInfo.bytes >= 280_000 || ogInfo.bytes < 8_000) {
      throw new Error(`og_showcase_1200x630.png constraint failed: ${JSON.stringify(ogInfo)}`);
    }
    if (markInfo.width !== 512 || markInfo.height !== 512 || markInfo.bytes >= 80_000) {
      throw new Error(`wishsmith_mark_512.png constraint failed: ${JSON.stringify(markInfo)}`);
    }

    console.log(
      JSON.stringify(
        {
          status: 'RENDERED',
          framesRendered: info?.framesRendered ?? null,
          meshCount: info?.meshCount ?? null,
          ogShowcase: { path: finalOgPath, ...ogInfo },
          brandMark: { path: brandMarkPath, ...markInfo }
        },
        null,
        2
      )
    );
  } finally {
    if (cdp) cdp.close();
    try {
      child.kill();
    } catch {
      // ignore
    }
    await new Promise((r) => server.close(r));
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
