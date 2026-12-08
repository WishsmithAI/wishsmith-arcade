#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — RTX 5050 Performance & Telemetry Audit Suite (`arcade_perf_audit.mjs`)
 * Serves `wishsmith-arcade` over an ephemeral loopback HTTP server and audits all
 * 12 Featured Co-Op & Wave 8 flagships in headless Chrome ANGLE Vulkan WebGL2.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');
const REPORT_PATH = resolve(__dirname, 'rtx5050_telemetry_report.json');
const DEFAULT_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const COOP_SLUGS = [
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
  'bungee_rescue_crew',
  'submarine_sonar_duo',
  'music_loop_factory',
  'fossil_dig_expedition',
];

const ALL_FLAGSHIP_SLUGS = [
  ...COOP_SLUGS.map((slug) => ({ slug, group: 'coop' })),
  ...WAVE8_SLUGS.map((slug) => ({ slug, group: 'wave8' })),
  ...WAVE10_SLUGS.map((slug) => ({ slug, group: 'wave10' })),
];

const MIME = {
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
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
};

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.closed = false;
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', (err) => rej(new Error(`CDP WebSocket error: ${err?.message || 'open failed'}`)), { once: true });
      this.ws.addEventListener('close', () => {
        if (!this.closed) rej(new Error('CDP WebSocket closed before ready'));
      }, { once: true });
    });
    const rejectAll = (reason) => {
      this.closed = true;
      for (const [, entry] of this.pending) {
        clearTimeout(entry.timer);
        entry.rej(new Error(reason));
      }
      this.pending.clear();
    };
    this.ws.addEventListener('close', () => rejectAll('CDP WebSocket closed'));
    this.ws.addEventListener('error', (err) => rejectAll(`CDP WebSocket error: ${err?.message || 'unknown'}`));
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id);
        clearTimeout(entry.timer);
        this.pending.delete(msg.id);
        if (msg.error) entry.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else entry.res(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }

  async send(method, params = {}, timeoutMs = 15000) {
    if (this.closed) throw new Error(`CDP closed before ${method}`);
    let readyTimer = null;
    await Promise.race([
      this.ready,
      new Promise((_, rej) => {
        readyTimer = setTimeout(() => rej(new Error(`CDP ready timeout after ${timeoutMs}ms on ${method}`)), timeoutMs);
      }),
    ]).finally(() => {
      if (readyTimer) clearTimeout(readyTimer);
    });
    const id = this.nextId++;
    return new Promise((res, rej) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          rej(new Error(`CDP timeout after ${timeoutMs}ms on ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, { res, rej, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        rej(err);
      }
    });
  }

  close() {
    this.closed = true;
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.rej(new Error('CDP client closed'));
    }
    this.pending.clear();
    try { this.ws.close(); } catch {}
  }
}

function createStaticArcadeServer(getActiveStats) {
  const srv = createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
    if (rel === 'favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    const full = resolve(ROOT, rel);
    const stats = getActiveStats();
    if (!full.startsWith(ROOT) || !existsSync(full) || statSync(full).isDirectory()) {
      if (stats) stats.missing404s.push(rel);
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const data = readFileSync(full);
    const ext = extname(full).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const rangeHeader = req.headers?.range;

    let statusCode = 200;
    let payload = data;
    const headers = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    };

    if (rangeHeader && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const [startStr, endStr] = rangeHeader.slice(6).split('-');
      const start = startStr ? parseInt(startStr, 10) : 0;
      const end = endStr ? Math.min(parseInt(endStr, 10), data.length - 1) : data.length - 1;
      if (!Number.isNaN(start) && !Number.isNaN(end) && start >= 0 && start <= end && end < data.length) {
        statusCode = 206;
        payload = data.subarray(start, end + 1);
        headers['Content-Range'] = `bytes ${start}-${end}/${data.length}`;
      }
    }

    headers['Content-Length'] = String(payload.length);
    if (stats) {
      stats.httpRequests += 1;
      stats.bundleBytes += payload.length;
      if (ext === '.glb') {
        stats.glbRequests += 1;
        stats.glbBytes += payload.length;
      }
    }

    res.writeHead(statusCode, headers);
    res.end(payload);
  });

  return srv;
}

async function auditFlagship({ slug, group }, port, chromeBin, setActiveStats) {
  const stats = {
    httpRequests: 0,
    glbRequests: 0,
    glbBytes: 0,
    bundleBytes: 0,
    missing404s: [],
  };
  setActiveStats(stats);

  const dbgPort = 9300 + Math.floor(Math.random() * 500);
  const ud = mkdtempSync(join(tmpdir(), 'ws-perf-audit-'));

  const chrome = spawn(chromeBin, [
    '--headless=new',
    '--use-gl=angle',
    '--use-angle=vulkan',
    '--enable-features=Vulkan',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,720',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${ud}`,
    'about:blank',
  ], { stdio: 'ignore' });

  let cdp = null;
  try {
    let wsUrl = null;
    for (let i = 0; i < 45; i++) {
      if (chrome.exitCode !== null) {
        throw new Error(`Chrome exited early with code ${chrome.exitCode}`);
      }
      try {
        const r = await fetch(`http://127.0.0.1:${dbgPort}/json/list`, { signal: AbortSignal.timeout(1500) });
        const pages = await r.json();
        const p = pages.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
        if (p) {
          wsUrl = p.webSocketDebuggerUrl;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!wsUrl) throw new Error('Chrome CDP target did not start');

    cdp = new CdpClient(wsUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const targetUrl = `http://127.0.0.1:${port}/builds/web/${slug}/index.html`;
    const bootStart = performance.now();
    await cdp.send('Page.navigate', { url: targetUrl });

    // Poll up to 8s for document ready, canvas, and __WISHSMITH_PASSPORT__
    const waitDeadline = Date.now() + 8000;
    let bootReady = false;
    while (Date.now() < waitDeadline) {
      const readyEval = await cdp.send('Runtime.evaluate', {
        expression: `Boolean(document.readyState !== 'loading' && document.querySelector('canvas') && window.__WISHSMITH_PASSPORT__)`,
        returnByValue: true,
      });
      if (readyEval?.result?.value === true) {
        bootReady = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    const bootMs = Math.round(performance.now() - bootStart);

    if (!bootReady) {
      throw new Error(`Boot timeout (>8000ms) waiting for canvas & __WISHSMITH_PASSPORT__`);
    }

    // Allow GLB meshes/textures and initial frames to settle
    await new Promise((r) => setTimeout(r, 1000));

    // Verify WebGL2 renderer, canvas dimensions, and Passport hook
    const probeEval = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const canvases = [...document.querySelectorAll('canvas')];
        let renderer = window.__WISHSMITH_WEBGL_RENDERER__ || '';
        let hasWebgl2 = false;
        let canvasW = 0;
        let canvasH = 0;
        for (const cv of canvases) {
          if (!canvasW && (cv.width || cv.clientWidth)) {
            canvasW = cv.width || cv.clientWidth || 0;
            canvasH = cv.height || cv.clientHeight || 0;
          }
          try {
            const gl = cv.getContext('webgl2') || cv.getContext('webgl');
            if (gl) {
              hasWebgl2 = hasWebgl2 || (gl instanceof WebGL2RenderingContext);
              const dbg = gl.getExtension('WEBGL_debug_renderer_info');
              renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
              canvasW = cv.width || gl.drawingBufferWidth || canvasW;
              canvasH = cv.height || gl.drawingBufferHeight || canvasH;
              break;
            }
          } catch {}
        }
        if (!renderer) {
          const pc = document.createElement('canvas');
          const pgl = pc.getContext('webgl2');
          if (pgl) {
            const dbg = pgl.getExtension('WEBGL_debug_renderer_info');
            renderer = dbg ? pgl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : pgl.getParameter(pgl.RENDERER);
          }
        }
        return {
          renderer: renderer || 'NONE',
          hasWebgl2,
          canvasCount: canvases.length,
          canvasW,
          canvasH,
          hasPassport: Boolean(window.__WISHSMITH_PASSPORT__),
        };
      })()`,
      returnByValue: true,
    });
    const info = probeEval?.result?.value || {};
    const rendererStr = String(info.renderer || '');
    const hardwareGpu = Boolean(
      rendererStr
      && rendererStr !== 'NONE'
      && !/SwiftShader|Basic Render Driver|llvmpipe/i.test(rendererStr),
    );

    if (!hardwareGpu) {
      throw new Error(`Hardware GPU check FAILED: WebGL renderer='${rendererStr}'`);
    }
    if (!info.hasPassport) {
      throw new Error('Missing window.__WISHSMITH_PASSPORT__ hook');
    }

    // 1.2s requestAnimationFrame FPS measurement loop with live movement input
    const fpsEval = await cdp.send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const keys = ['KeyD', 'KeyW', 'Space', 'ArrowRight', 'Enter'];
        for (const code of keys) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
        }
        const releaseTimer = setTimeout(() => {
          for (const code of keys) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
          }
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft', bubbles: true }));
        }, 600);

        const deltas = [];
        let start = null;
        let last = null;
        let frames = 0;

        function step(now) {
          if (start === null) {
            start = now;
            last = now;
            requestAnimationFrame(step);
            return;
          }
          deltas.push(now - last);
          last = now;
          frames += 1;
          const elapsed = now - start;
          if (elapsed >= 1200) {
            clearTimeout(releaseTimer);
            for (const code of [...keys, 'KeyA', 'ArrowLeft']) {
              window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
            }
            const sorted = [...deltas].sort((a, b) => a - b);
            const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
            resolve({
              frames,
              elapsedMs: Math.round(elapsed),
              fps: Number(((frames * 1000) / elapsed).toFixed(1)),
              avgFrameMs: Number((elapsed / frames).toFixed(2)),
              p95FrameMs: Number((sorted[p95Idx] || 0).toFixed(2)),
            });
            return;
          }
          requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      })`,
      awaitPromise: true,
      returnByValue: true,
    }, 10000);

    const fpsMetrics = fpsEval?.result?.value || {};
    await new Promise((r) => setTimeout(r, 100));

    const runtimeErrors = cdp.events
      .filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error'))
      .map((e) => {
        const d = e.params?.exceptionDetails;
        if (d) return `${d.exception?.description || d.text} (line ${d.lineNumber}:${d.columnNumber})`;
        return JSON.stringify(e.params?.args?.[0]?.value || 'console.error');
      });

    const ok = hardwareGpu
      && Boolean(info.hasPassport)
      && runtimeErrors.length === 0
      && stats.missing404s.length === 0
      && (fpsMetrics.fps || 0) > 0;

    return {
      slug,
      group,
      ok,
      hardware_gpu: hardwareGpu,
      renderer: rendererStr,
      has_webgl2: Boolean(info.hasWebgl2),
      has_passport: Boolean(info.hasPassport),
      boot_ms: bootMs,
      fps: fpsMetrics.fps || 0,
      frames: fpsMetrics.frames || 0,
      elapsed_ms: fpsMetrics.elapsedMs || 0,
      avg_frame_ms: fpsMetrics.avgFrameMs || 0,
      p95_frame_ms: fpsMetrics.p95FrameMs || 0,
      canvas_w: info.canvasW || 0,
      canvas_h: info.canvasH || 0,
      canvas_size: `${info.canvasW || 0}x${info.canvasH || 0}`,
      glb_requests: stats.glbRequests,
      glb_bytes: stats.glbBytes,
      bundle_bytes: stats.bundleBytes,
      http_requests: stats.httpRequests,
      console_errors: runtimeErrors.length,
      missing_404s: stats.missing404s.length,
      error_details: runtimeErrors.slice(0, 5),
      missing_404_paths: stats.missing404s.slice(0, 5),
    };
  } finally {
    setActiveStats(null);
    if (cdp) cdp.close();
    if (chrome.pid) {
      if (process.platform === 'win32') {
        try { spawnSync('taskkill', ['/F', '/T', '/PID', String(chrome.pid)], { stdio: 'ignore', timeout: 5000 }); } catch {}
      } else {
        try { chrome.kill('SIGKILL'); } catch {}
      }
    }
    setTimeout(() => { try { rmSync(ud, { recursive: true, force: true }); } catch {} }, 400);
  }
}

function printSummaryTable(games, summary) {
  console.log('\n=== Wishsmith Arcade RTX 5050 Performance & Telemetry Audit ===');
  const header = [
    'Slug'.padEnd(24),
    'Group'.padEnd(6),
    'FPS'.padStart(6),
    'Boot(ms)'.padStart(9),
    'Canvas'.padStart(10),
    'GLBs'.padStart(5),
    'Bundle(KB)'.padStart(11),
    'Err'.padStart(4),
    'Status'.padStart(7),
  ].join(' | ');
  console.log(header);
  console.log('-'.repeat(header.length));
  for (const g of games) {
    const bundleKb = (g.bundle_bytes / 1024).toFixed(1);
    console.log([
      g.slug.padEnd(24),
      g.group.padEnd(6),
      String(g.fps).padStart(6),
      String(g.boot_ms).padStart(9),
      g.canvas_size.padStart(10),
      String(g.glb_requests).padStart(5),
      bundleKb.padStart(11),
      String(g.console_errors).padStart(4),
      (g.ok ? 'PASS' : 'FAIL').padStart(7),
    ].join(' | '));
  }
  console.log('-'.repeat(header.length));
  console.log(
    `Totals: passed=${summary.passed_games}/${summary.total_games} | `
    + `avg_fps=${summary.avg_fps} | avg_boot_ms=${summary.avg_boot_ms} | `
    + `all_hardware_gpu=${summary.all_hardware_gpu} | all_zero_errors=${summary.all_zero_errors}`,
  );
}

async function main() {
  const chromeBin = getArg('--browser', process.env.CHROME_BIN || DEFAULT_CHROME);
  if (!existsSync(chromeBin)) {
    throw new Error(`Chrome executable not found at configured path`);
  }

  let activeStats = null;
  const srv = createStaticArcadeServer(() => activeStats);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;

  const games = [];
  try {
    for (const target of ALL_FLAGSHIP_SLUGS) {
      process.stdout.write(`Auditing ${target.slug} (${target.group})... `);
      try {
        const res = await auditFlagship(target, port, chromeBin, (s) => { activeStats = s; });
        games.push(res);
        console.log(`${res.ok ? 'PASS' : 'FAIL'} (${res.fps} FPS, boot=${res.boot_ms}ms, glbs=${res.glb_requests}, errs=${res.console_errors})`);
      } catch (err) {
        games.push({
          slug: target.slug,
          group: target.group,
          ok: false,
          hardware_gpu: false,
          renderer: 'ERROR',
          has_webgl2: false,
          has_passport: false,
          boot_ms: 0,
          fps: 0,
          frames: 0,
          elapsed_ms: 0,
          avg_frame_ms: 0,
          p95_frame_ms: 0,
          canvas_w: 0,
          canvas_h: 0,
          canvas_size: '0x0',
          glb_requests: 0,
          glb_bytes: 0,
          bundle_bytes: 0,
          http_requests: 0,
          console_errors: 1,
          missing_404s: 0,
          error_details: [String(err?.message || err)],
          missing_404_paths: [],
        });
        console.log(`FAIL (${err?.message || err})`);
      }
    }
  } finally {
    try { srv.closeAllConnections?.(); } catch {}
    try { srv.close(); } catch {}
  }

  const passedGames = games.filter((g) => g.ok).length;
  const avgFps = games.length > 0
    ? Number((games.reduce((acc, g) => acc + g.fps, 0) / games.length).toFixed(1))
    : 0;
  const avgBootMs = games.length > 0
    ? Math.round(games.reduce((acc, g) => acc + g.boot_ms, 0) / games.length)
    : 0;

  const summary = {
    total_games: games.length,
    passed_games: passedGames,
    avg_fps: avgFps,
    min_fps: games.length > 0 ? Math.min(...games.map((g) => g.fps)) : 0,
    max_fps: games.length > 0 ? Math.max(...games.map((g) => g.fps)) : 0,
    avg_boot_ms: avgBootMs,
    all_hardware_gpu: games.length > 0 && games.every((g) => g.hardware_gpu),
    all_zero_errors: games.length > 0 && games.every((g) => g.console_errors === 0 && g.missing_404s === 0),
    total_glb_requests: games.reduce((acc, g) => acc + g.glb_requests, 0),
    total_glb_bytes: games.reduce((acc, g) => acc + g.glb_bytes, 0),
    total_bundle_bytes: games.reduce((acc, g) => acc + g.bundle_bytes, 0),
  };

  const report = {
    schema: 'wishsmith.rtx5050_telemetry_report/1',
    generated_at: new Date().toISOString(),
    backend: 'chrome-headless-angle-vulkan-webgl2',
    renderer_sample: games.find((g) => g.hardware_gpu)?.renderer || 'NONE',
    summary,
    games,
  };

  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  printSummaryTable(games, summary);

  if (passedGames !== ALL_FLAGSHIP_SLUGS.length || !summary.all_hardware_gpu || !summary.all_zero_errors) {
    console.error(`PERF_AUDIT_FAILED ${passedGames}/${ALL_FLAGSHIP_SLUGS.length}`);
    process.exit(1);
  }

  console.log(`PERF_AUDIT_OK ${passedGames}/${ALL_FLAGSHIP_SLUGS.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
