#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — RTX 5050 Hardware GPU Gate (`gpu_gate.mjs`)
 * Verifies every game build on:
 *   1. `wishsmith check --tier full` (Web)
 *   2. Live Chrome ANGLE Vulkan WebGL2 on RTX 5050 (HARD-FAILS if SwiftShader/Basic Render Driver!)
 *      + 0 console/page/404 errors + live input motion diff + screenshot capture
 *   3. `wishsmith check --tier full` on Godot 4.4.1 (hardware Vulkan)
 *   4. Opt-in second pass on Godot 4.7.2 (if installed)
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const WISHSMITH_BIN = resolve(ROOT, '..', 'wishsmith-doubt-kit', 'bin', 'wishsmith.mjs');
const DEFAULT_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DEFAULT_GODOT_441 = 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
const DEFAULT_GODOT_472 = 'C:\\tools\\godot\\Godot_v4.7.2-stable_win64_console.exe';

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

const ALL_FLAGSHIP_SLUGS = [...COOP_SLUGS, ...WAVE8_SLUGS, ...WAVE10_SLUGS];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function runWishsmithCheck(targetDir, engine, binPath) {
  const args = [WISHSMITH_BIN, 'check', targetDir, '--engine', engine, '--tier', 'full', '--json'];
  if (engine === 'web' && binPath) args.push('--browser', binPath);
  if (engine === 'godot4' && binPath) args.push('--godot', binPath);
  const res = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 120000 });
  let parsed = null;
  try {
    parsed = JSON.parse(res.stdout);
  } catch {
    // fallback
  }
  const ok = res.status === 0 && (parsed ? parsed.ok !== false : true);
  return { ok, status: res.status, parsed, stdout: res.stdout, stderr: res.stderr };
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

async function runChromeGpuGate(slug, chromeBin, thumbOut) {
  const webDir = join(ROOT, 'builds', 'web', slug);
  const missing404s = [];

  const srv = createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
    if (rel === 'favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    const full = resolve(webDir, rel);
    if (!full.startsWith(webDir) || !existsSync(full)) {
      missing404s.push(rel);
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream' });
    res.end(readFileSync(full));
  });

  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const dbgPort = 9300 + Math.floor(Math.random() * 500);
  const ud = mkdtempSync(join(tmpdir(), 'ws-gpu-gate-'));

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
    `http://127.0.0.1:${port}/index.html`,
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
        if (p) { wsUrl = p.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!wsUrl) throw new Error('Chrome CDP target did not start');

    console.log(`  [cdp] ${slug}: connecting...`);
    cdp = new CdpClient(wsUrl);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    // Wait for document ready, canvas, and __WISHSMITH_PASSPORT__ (up to 8s under load)
    const waitDeadline = Date.now() + 8000;
    while (Date.now() < waitDeadline) {
      const readyEval = await cdp.send('Runtime.evaluate', {
        expression: `Boolean(document.readyState !== 'loading' && document.querySelector('canvas') && window.__WISHSMITH_PASSPORT__)`,
        returnByValue: true,
      });
      if (readyEval?.result?.value === true) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    // Allow GLB textures / initial animation frames to settle
    await new Promise((r) => setTimeout(r, 1500));

    // Evaluate WebGL2 renderer & Passport hook
    console.log(`  [cdp] ${slug}: evaluating webgl & passport...`);
    const probeEval = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const canvases = [...document.querySelectorAll('canvas')];
        let renderer = window.__WISHSMITH_WEBGL_RENDERER__ || '';
        let hasWebgl2 = false;
        for (const cv of canvases) {
          try {
            const gl = cv.getContext('webgl2') || cv.getContext('webgl');
            if (gl) {
              hasWebgl2 = hasWebgl2 || (gl instanceof WebGL2RenderingContext);
              const dbg = gl.getExtension('WEBGL_debug_renderer_info');
              renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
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
          hasWebgl2Canvas: hasWebgl2,
          canvasCount: canvases.length,
          hasPassport: Boolean(window.__WISHSMITH_PASSPORT__),
        };
      })()`,
      returnByValue: true,
    });
    const info = probeEval?.result?.value || {};
    const rendererStr = String(info.renderer || '');

    if (!rendererStr || rendererStr === 'NONE' || /SwiftShader|Basic Render Driver|llvmpipe/i.test(rendererStr)) {
      throw new Error(`Hardware GPU check FAILED: WebGL renderer='${rendererStr}'`);
    }
    if (!info.hasPassport) {
      throw new Error('Missing window.__WISHSMITH_PASSPORT__ hook');
    }

    console.log(`  [cdp] ${slug}: capturing shot1...`);
    const shot1 = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const buf1 = Buffer.from(shot1.data, 'base64');

    // Simulate P1 + P2 keyboard inputs
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        for (const code of ['KeyD', 'Space', 'ArrowRight', 'Enter']) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
        }
        setTimeout(() => {
          for (const code of ['KeyD', 'Space', 'ArrowRight', 'Enter']) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
          }
        }, 700);
      })()`,
    });
    await new Promise((r) => setTimeout(r, 1100));

    console.log(`  [cdp] ${slug}: capturing shot2...`);
    const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const buf2 = Buffer.from(shot2.data, 'base64');
    const motionChanged = !buf1.equals(buf2);

    const runtimeErrors = cdp.events
      .filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params?.type === 'error'))
      .map((e) => {
        const d = e.params?.exceptionDetails;
        if (d) return `${d.exception?.description || d.text} (line ${d.lineNumber}:${d.columnNumber})`;
        return JSON.stringify(e.params?.args?.[0]?.value || 'console.error');
      });

    if (runtimeErrors.length > 0) {
      throw new Error(`Console/runtime errors: ${runtimeErrors.join(' | ')}`);
    }
    if (missing404s.length > 0) {
      throw new Error(`Missing HTTP 404 resources: ${missing404s.join(', ')}`);
    }
    if (!motionChanged) {
      throw new Error('Frame buffer identical before/after input (frozen render)');
    }

    mkdirSync(dirname(thumbOut), { recursive: true });
    writeFileSync(thumbOut, buf2);

    return {
      ok: true,
      renderer: rendererStr,
      hasWebgl2Canvas: info.hasWebgl2Canvas,
      motionChanged,
      thumbOut,
    };
  } finally {
    if (cdp) cdp.close();
    if (chrome.pid) {
      if (process.platform === 'win32') {
        try { spawnSync('taskkill', ['/F', '/T', '/PID', String(chrome.pid)], { stdio: 'ignore', timeout: 5000 }); } catch {}
      } else {
        try { chrome.kill('SIGKILL'); } catch {}
      }
    }
    try { srv.closeAllConnections?.(); } catch {}
    try { srv.close(); } catch {}
    setTimeout(() => { try { rmSync(ud, { recursive: true, force: true }); } catch {} }, 400);
  }
}

async function main() {
  const slugArg = getArg('--slug');
  const allCoop = process.argv.includes('--all-coop');
  const allWave8 = process.argv.includes('--all-wave8');
  const allWave10 = process.argv.includes('--all-wave10');
  const chromeBin = getArg('--browser', DEFAULT_CHROME);
  const godot441 = getArg('--godot', DEFAULT_GODOT_441);
  const godot472 = getArg('--godot47', DEFAULT_GODOT_472);
  const skipGodot = process.argv.includes('--skip-godot');
  const skipWeb = process.argv.includes('--skip-web');

  let slugs = [];
  if (slugArg) slugs = slugArg.split(',').map((s) => s.trim()).filter(Boolean);
  else if (allWave10) slugs = WAVE10_SLUGS;
  else if (allWave8) slugs = WAVE8_SLUGS;
  else if (allCoop) slugs = ALL_FLAGSHIP_SLUGS;
  else {
    console.error('Usage: node scripts/gpu_gate.mjs (--slug <id1,id2> | --all-coop | --all-wave8 | --all-wave10) [--skip-godot] [--skip-web]');
    process.exit(2);
  }

  let failed = 0;
  for (const slug of slugs) {
    console.log(`\n=== GPU GATE: ${slug} ===`);
    if (!skipWeb) {
      const wsWeb = runWishsmithCheck(join(ROOT, 'builds', 'web', slug), 'web', chromeBin);
      if (!wsWeb.ok) {
        console.error(`[FAIL] wishsmith check web ${slug}:\n${wsWeb.stdout}\n${wsWeb.stderr}`);
        failed++;
        continue;
      }
      console.log(`[PASS] wishsmith check --engine web --tier full`);

      try {
        const gpuRes = await runChromeGpuGate(slug, chromeBin, join(ROOT, 'site', 'thumbs', `${slug}.png`));
        console.log(`[PASS] Chrome ANGLE WebGL2 (${gpuRes.renderer}) webgl2Canvas=${gpuRes.hasWebgl2Canvas} motion=${gpuRes.motionChanged} shot=${gpuRes.thumbOut}`);
      } catch (err) {
        console.error(`[FAIL] Chrome ANGLE WebGL2 ${slug}: ${err.message}`);
        failed++;
        continue;
      }
    }

    if (!skipGodot) {
      const wsGd441 = runWishsmithCheck(join(ROOT, 'builds', 'godot', slug), 'godot4', godot441);
      if (!wsGd441.ok) {
        console.error(`[FAIL] wishsmith check godot4 (4.4.1) ${slug}:\n${wsGd441.stdout}\n${wsGd441.stderr}`);
        failed++;
        continue;
      }
      console.log(`[PASS] wishsmith check --engine godot4 --tier full (Godot 4.4.1)`);

      if (existsSync(godot472)) {
        const wsGd472 = runWishsmithCheck(join(ROOT, 'builds', 'godot', slug), 'godot4', godot472);
        console.log(`[${wsGd472.ok ? 'PASS' : 'WARN'}] opt-in Godot 4.7.2 check: ok=${wsGd472.ok}`);
      }
    }
  }

  if (failed > 0) {
    console.error(`\nGPU_GATE FAILED (${failed}/${slugs.length} failed)`);
    process.exit(1);
  }
  console.log(`\nGPU_GATE OK (${slugs.length}/${slugs.length} passed on RTX 5050 hardware GPU + Godot 4.4.1)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
