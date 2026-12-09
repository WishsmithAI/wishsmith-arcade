#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Headless Chromium WebGL2 `renderer.info` Profiler Gate for Wishsmith Console Foundry:
//   - Authenticates to /foundry-lab/ using local secrets/foundry_lab_passcode.json (`X-Wishsmith-Foundry-Key`)
//     against either a remote --url origin or a local COI preview HTTP server.
//   - Exercises all 3 Flagship PS1/PS2 Kernels:
//       voxel_frontier_ps2, bramble_warp_hub_ps1, skybridge_ace_wing_ps2
//   - Asserts:
//       * renderer.info.render.calls <= 150
//       * renderer.info.render.triangles <= 250000
//       * >= 58 FPS p95 frame pacing when hardware WebGL2 is active (clean note on software SwiftShader)
//       * geometries_delta === 0 && textures_delta === 0 across 20 consecutive level load/unload transitions

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderFoundryLabHtml } from './portal_templates/foundry_lab_template.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_PORTAL_DIR = path.join(REPO_ROOT, 'public_portal');
const DIST_PORTAL_DIR = path.join(REPO_ROOT, 'dist_public_pages');
const DEFAULT_SECRET_PATH = path.resolve(REPO_ROOT, '..', '..', 'secrets', 'foundry_lab_passcode.json');

export const FLAGSHIP_SLUGS = Object.freeze([
  'voxel_frontier_ps2',
  'bramble_warp_hub_ps1',
  'skybridge_ace_wing_ps2',
]);

export const PERF_BUDGET = Object.freeze({
  maxDrawCalls: 150,
  maxTriangles: 250000,
  minHardwareP95Fps: 58,
  requiredTransitions: 20,
});

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
};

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
      const pathname = reqUrl.pathname;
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
      const candidates = [
        path.join(staticRoot, rel),
        path.join(PUBLIC_PORTAL_DIR, rel),
      ];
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

// Injected before page scripts run: tracks WebGL2 draw calls, triangles, GPU renderer string,
// and live buffer/texture allocations as fallback when renderer.info isn't directly exposed.
const WEBGL_INSTRUMENTATION_SCRIPT = `
(() => {
  const stats = {
    frameCalls: 0,
    frameTriangles: 0,
    lastFrameCalls: 0,
    lastFrameTriangles: 0,
    liveBuffers: 0,
    liveTextures: 0,
    rendererString: 'unknown',
    isSoftware: false,
    frameDeltas: [],
    lastRafTs: 0,
  };
  window.__WISHSMITH_PERF_PROBE__ = stats;

  function patchProto(proto) {
    if (!proto || proto.__wsPatched) return;
    proto.__wsPatched = true;

    const origDrawElements = proto.drawElements;
    if (origDrawElements) {
      proto.drawElements = function (mode, count, type, offset) {
        stats.frameCalls += 1;
        if (mode === 4) stats.frameTriangles += Math.floor((count || 0) / 3);
        else if (mode === 5 || mode === 6) stats.frameTriangles += Math.max(0, (count || 0) - 2);
        return origDrawElements.apply(this, arguments);
      };
    }

    const origDrawArrays = proto.drawArrays;
    if (origDrawArrays) {
      proto.drawArrays = function (mode, first, count) {
        stats.frameCalls += 1;
        if (mode === 4) stats.frameTriangles += Math.floor((count || 0) / 3);
        else if (mode === 5 || mode === 6) stats.frameTriangles += Math.max(0, (count || 0) - 2);
        return origDrawArrays.apply(this, arguments);
      };
    }

    const origDrawElementsInst = proto.drawElementsInstanced;
    if (origDrawElementsInst) {
      proto.drawElementsInstanced = function (mode, count, type, offset, instanceCount) {
        stats.frameCalls += 1;
        const mult = Math.max(1, instanceCount || 1);
        if (mode === 4) stats.frameTriangles += Math.floor((count || 0) / 3) * mult;
        return origDrawElementsInst.apply(this, arguments);
      };
    }

    const origCreateBuf = proto.createBuffer;
    const origDeleteBuf = proto.deleteBuffer;
    if (origCreateBuf && origDeleteBuf) {
      proto.createBuffer = function () { stats.liveBuffers += 1; return origCreateBuf.apply(this, arguments); };
      proto.deleteBuffer = function (b) { if (b) stats.liveBuffers = Math.max(0, stats.liveBuffers - 1); return origDeleteBuf.apply(this, arguments); };
    }

    const origCreateTex = proto.createTexture;
    const origDeleteTex = proto.deleteTexture;
    if (origCreateTex && origDeleteTex) {
      proto.createTexture = function () { stats.liveTextures += 1; return origCreateTex.apply(this, arguments); };
      proto.deleteTexture = function (t) { if (t) stats.liveTextures = Math.max(0, stats.liveTextures - 1); return origDeleteTex.apply(this, arguments); };
    }
  }

  if (typeof WebGL2RenderingContext !== 'undefined') patchProto(WebGL2RenderingContext.prototype);
  if (typeof WebGLRenderingContext !== 'undefined') patchProto(WebGLRenderingContext.prototype);

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type) {
    const ctx = origGetContext.apply(this, arguments);
    if (ctx && (type === 'webgl2' || type === 'webgl')) {
      try {
        const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
        const raw = dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER);
        if (raw) {
          stats.rendererString = String(raw);
          stats.isSoftware = /swiftshader|llvmpipe|software|basic render|mesa offscreen/i.test(stats.rendererString);
        }
      } catch (_e) {}
    }
    return ctx;
  };

  function tick(ts) {
    if (stats.lastRafTs > 0) {
      const dt = ts - stats.lastRafTs;
      if (dt > 0 && dt < 250) {
        stats.frameDeltas.push(dt);
        if (stats.frameDeltas.length > 180) stats.frameDeltas.shift();
      }
    }
    stats.lastRafTs = ts;
    if (stats.frameCalls > 0) {
      stats.lastFrameCalls = stats.frameCalls;
      stats.lastFrameTriangles = stats.frameTriangles;
      stats.frameCalls = 0;
      stats.frameTriangles = 0;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
`;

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
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try { ws.close(); } catch (_e) {}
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

function parseCliArgs(argv) {
  const opts = {
    url: null,
    secretPath: DEFAULT_SECRET_PATH,
    transitions: PERF_BUDGET.requiredTransitions,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) opts.url = argv[++i].replace(/\/+$/, '');
    else if (arg === '--secret' && argv[i + 1]) opts.secretPath = argv[++i];
    else if (arg === '--transitions' && argv[i + 1]) opts.transitions = Math.max(1, Number(argv[++i]) || 20);
  }
  return opts;
}

export async function runPerfBudgetGate(cliOpts = {}) {
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    throw new Error('Headless Chromium/Edge binary not found. Set CHROME_BIN to verify WebGL2 budget.');
  }
  const secret = loadFoundrySecret(cliOpts.secretPath || DEFAULT_SECRET_PATH);
  let localServer = null;
  let targetOrigin = cliOpts.url;

  if (!targetOrigin) {
    const started = await startLocalPreviewServer(secret);
    localServer = started.server;
    targetOrigin = started.origin;
  }

  const cdpPort = 9400 + Math.floor(Math.random() * 450);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws_perf_budget_'));
  const chromeProc = spawn(
    chromeBin,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1280,720',
      '--use-gl=angle',
      '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox',
      '--no-first-run',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const report = {
    ok: false,
    origin: targetOrigin,
    budget: PERF_BUDGET,
    renderer: 'unknown',
    isSoftwareFallback: false,
    kernels: {},
    leakCheck: {
      transitions: cliOpts.transitions || PERF_BUDGET.requiredTransitions,
      baseline: null,
      final: null,
      geometries_delta: null,
      textures_delta: null,
      passed: false,
    },
    violations: [],
    notes: [],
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
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: WEBGL_INSTRUMENTATION_SCRIPT });

    const foundryUrl = `${targetOrigin}/foundry-lab/`;
    await cdp.send('Page.navigate', { url: foundryUrl });
    await new Promise((r) => setTimeout(r, 1400));

    // Confirm authenticated page loaded (not 401 lock screen).
    const pageTitle = await evalJson(cdp, 'document.title');
    if (/Passcode Required|401 Unauthorized/i.test(String(pageTitle || ''))) {
      report.violations.push(`Authentication failed at ${foundryUrl} (title="${pageTitle}")`);
      return report;
    }

    const sampleCurrentKernel = async (slug) => {
      await evalJson(
        cdp,
        `(() => {
          const btn = document.querySelector('button[data-game-slug="${slug}"]');
          if (btn) btn.click();
          if (window.__WISHSMITH_PERF_PROBE__) {
            window.__WISHSMITH_PERF_PROBE__.frameDeltas = [];
          }
        })()`
      );
      await new Promise((r) => setTimeout(r, 400));
      await evalJson(
        cdp,
        `(() => {
          if (window.__WISHSMITH_PERF_PROBE__) {
            window.__WISHSMITH_PERF_PROBE__.frameDeltas = [];
          }
        })()`
      );
      await new Promise((r) => setTimeout(r, 950));

      return evalJson(
        cdp,
        `(() => {
          const p = window.__WISHSMITH_PERF_PROBE__ || {};
          const directInfo =
            (window.WishsmithPlayableDeck && typeof window.WishsmithPlayableDeck.getActiveRendererInfo === 'function' && window.WishsmithPlayableDeck.getActiveRendererInfo()) ||
            (window.__WISHSMITH_DECK__ && typeof window.__WISHSMITH_DECK__.getRendererInfo === 'function' && window.__WISHSMITH_DECK__.getRendererInfo()) ||
            (window.__WISHSMITH_RENDERER__ && window.__WISHSMITH_RENDERER__.info) ||
            null;
          const calls = (directInfo && directInfo.render && directInfo.render.calls > 0) ? directInfo.render.calls : (p.lastFrameCalls ?? 0);
          const triangles = (directInfo && directInfo.render && directInfo.render.triangles > 0) ? directInfo.render.triangles : (p.lastFrameTriangles ?? 0);
          const geometries = (directInfo && directInfo.memory && typeof directInfo.memory.geometries === 'number') ? directInfo.memory.geometries : (p.liveBuffers ?? 0);
          const textures = (directInfo && directInfo.memory && typeof directInfo.memory.textures === 'number') ? directInfo.memory.textures : (p.liveTextures ?? 0);
          const deltas = Array.isArray(p.frameDeltas) ? [...p.frameDeltas].sort((a, b) => a - b) : [];
          const p95Ms = deltas.length > 0 ? deltas[Math.min(deltas.length - 1, Math.floor(deltas.length * 0.95))] : 16.67;
          const p95Fps = p95Ms > 0 ? Math.round((1000 / p95Ms) * 10) / 10 : 0;
          return {
            calls,
            triangles,
            geometries,
            textures,
            p95Ms: Math.round(p95Ms * 100) / 100,
            p95Fps,
            samples: deltas.length,
            source: (directInfo && directInfo.memory) ? 'renderer.info' : 'webgl2_hook',
            rendererString: p.rendererString || 'unknown',
            isSoftware: Boolean(p.isSoftware),
          };
        })()`
      );
    };

    for (const slug of FLAGSHIP_SLUGS) {
      const m = await sampleCurrentKernel(slug);
      report.kernels[slug] = m;
      if (m.rendererString && m.rendererString !== 'unknown') {
        report.renderer = m.rendererString;
        report.isSoftwareFallback = m.isSoftware;
      }
      if (m.calls > PERF_BUDGET.maxDrawCalls) {
        report.violations.push(`${slug}: draw calls ${m.calls} > ${PERF_BUDGET.maxDrawCalls}`);
      }
      if (m.triangles > PERF_BUDGET.maxTriangles) {
        report.violations.push(`${slug}: triangles ${m.triangles} > ${PERF_BUDGET.maxTriangles}`);
      }
      if (!m.isSoftware && m.samples >= 10 && m.p95Fps < PERF_BUDGET.minHardwareP95Fps) {
        report.violations.push(`${slug}: hardware p95 FPS ${m.p95Fps} < ${PERF_BUDGET.minHardwareP95Fps}`);
      }
    }

    if (report.isSoftwareFallback) {
      report.notes.push(
        `Headless software WebGL2 fallback detected (${report.renderer}); hardware >= 58 FPS p95 check logged as informational while draw-call, triangle, and memory-leak assertions remain strictly enforced.`
      );
    }

    // 20 consecutive level load/unload transitions leak check (warm up on slug 0, record baseline, cycle 20x, return to slug 0).
    const readMem = async () =>
      evalJson(
        cdp,
        `(() => {
          const p = window.__WISHSMITH_PERF_PROBE__ || {};
          const directInfo =
            (window.WishsmithPlayableDeck && typeof window.WishsmithPlayableDeck.getActiveRendererInfo === 'function' && window.WishsmithPlayableDeck.getActiveRendererInfo()) ||
            (window.__WISHSMITH_DECK__ && typeof window.__WISHSMITH_DECK__.getRendererInfo === 'function' && window.__WISHSMITH_DECK__.getRendererInfo()) ||
            (window.__WISHSMITH_RENDERER__ && window.__WISHSMITH_RENDERER__.info) ||
            null;
          return {
            geometries: (directInfo && directInfo.memory && typeof directInfo.memory.geometries === 'number') ? directInfo.memory.geometries : (p.liveBuffers ?? 0),
            textures: (directInfo && directInfo.memory && typeof directInfo.memory.textures === 'number') ? directInfo.memory.textures : (p.liveTextures ?? 0),
          };
        })()`
      );

    await sampleCurrentKernel(FLAGSHIP_SLUGS[0]);
    const baseline = await readMem();
    report.leakCheck.baseline = baseline;

    const totalTransitions = cliOpts.transitions || PERF_BUDGET.requiredTransitions;
    for (let i = 1; i <= totalTransitions; i++) {
      const nextSlug = FLAGSHIP_SLUGS[i % FLAGSHIP_SLUGS.length];
      await evalJson(
        cdp,
        `(() => {
          const btn = document.querySelector('button[data-game-slug="${nextSlug}"]');
          if (btn) btn.click();
        })()`
      );
      await new Promise((r) => setTimeout(r, 120));
    }
    // Return to baseline kernel for apples-to-apples steady-state comparison (matching baseline settle time).
    await evalJson(
      cdp,
      `(() => {
        const btn = document.querySelector('button[data-game-slug="${FLAGSHIP_SLUGS[0]}"]');
        if (btn) btn.click();
      })()`
    );
    await new Promise((r) => setTimeout(r, 1350));

    const finalMem = await readMem();
    report.leakCheck.final = finalMem;
    report.leakCheck.geometries_delta = finalMem.geometries - baseline.geometries;
    report.leakCheck.textures_delta = finalMem.textures - baseline.textures;
    report.leakCheck.passed =
      report.leakCheck.geometries_delta === 0 && report.leakCheck.textures_delta === 0;

    if (!report.leakCheck.passed) {
      report.violations.push(
        `WebGL2 memory leak across ${totalTransitions} transitions: geometries_delta=${report.leakCheck.geometries_delta}, textures_delta=${report.leakCheck.textures_delta}`
      );
    }

    report.ok = report.violations.length === 0;
    return report;
  } finally {
    if (cdp) cdp.close();
    try { chromeProc.kill(); } catch (_e) {}
    if (localServer) {
      await new Promise((r) => localServer.close(r));
    }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_e) {}
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  if (process.argv.includes('--help')) {
    console.log('Usage: node scripts/verify_3d_perf_budget.mjs [--url https://wishsmith.ai] [--transitions 20]');
    process.exit(0);
  }
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await runPerfBudgetGate(opts);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}
