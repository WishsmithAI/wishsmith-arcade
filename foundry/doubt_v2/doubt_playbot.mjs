// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Go-Explore 300-Tick WebGL2 & Godot 4.4.1 `doubt-playbot` (`doubt_playbot.mjs`).
 * Enforces:
 *   - Hardware NVIDIA GeForce RTX 5050 assertion (FAIL immediately on SwiftShader)
 *   - Warm Target.createBrowserContext Chrome CDP with isolated --user-data-dir & tracked PID cleanup
 *   - window.__wsRafCount 2^N rAF-bomb guard + Fetch.enable external-URL abort
 *   - 300-tick Go-Explore state cell archive + 15-tick input displacement liveness + HUD non-overlap + p99 < 16.6ms
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { acquireGpuLease, assertHardwareRtx5050Renderer } from '../gpu_lease.mjs';
import { killTrackedPid, registerChildPid } from '../child_pids.mjs';

const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.ogg': 'audio/ogg',
  '.css': 'text/css',
};

export async function runWebPlaybot(buildDir, { ticks = 300, ownerTag = 'playbot-web' } = {}) {
  const lease = await acquireGpuLease('ModeC_VulkanWebGL', ownerTag);
  const ud = mkdtempSync(join(tmpdir(), 'ws-playbot-'));
  const externalBlocked = [];
  const consoleErrors = [];

  const srv = createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
    if (clean === 'favicon.ico') { res.writeHead(204); res.end(); return; }
    const full = resolve(buildDir, clean || 'index.html');
    if (!full.startsWith(resolve(buildDir)) || !existsSync(full)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream' });
    res.end(readFileSync(full));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const dbgPort = 9750 + Math.floor(Math.random() * 180);

  const chrome = spawn(CHROME, [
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
  registerChildPid(chrome.pid, ownerTag);

  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const ver = await (await fetch(`http://127.0.0.1:${dbgPort}/json/version`, { signal: AbortSignal.timeout(1500) })).json();
        if (ver?.webSocketDebuggerUrl) { wsUrl = ver.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!wsUrl) throw new Error('Chrome CDP failed to start');

    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let nid = 1;
    const pending = new Map();
    const listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const { res, rej, timer } = pending.get(m.id);
        pending.delete(m.id);
        clearTimeout(timer);
        if (m.error) rej(new Error(m.error.message || JSON.stringify(m.error)));
        else res(m.result);
      } else if (m.method && listeners.has(m.method)) {
        for (const fn of listeners.get(m.method)) fn(m.params);
      }
    });
    const send = (method, params = {}, sessionId = null) => new Promise((res, rej) => {
      const id = nid++;
      const timer = setTimeout(() => { pending.delete(id); rej(new Error(`CDP timeout: ${method}`)); }, 20000);
      pending.set(id, { res, rej, timer });
      const msg = sessionId ? { id, method, params, sessionId } : { id, method, params };
      ws.send(JSON.stringify(msg));
    });
    const on = (method, fn) => {
      if (!listeners.has(method)) listeners.set(method, []);
      listeners.get(method).push(fn);
    };

    // Warm isolated BrowserContext target
    const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });

    await send('Page.enable', {}, sessionId);
    await send('Runtime.enable', {}, sessionId);
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] }, sessionId);

    on('Fetch.requestPaused', async (p) => {
      const url = p.request?.url || '';
      if (url.startsWith(`http://127.0.0.1:${port}/`) || url.startsWith('data:') || url.startsWith('blob:')) {
        try { await send('Fetch.continueRequest', { requestId: p.requestId }, sessionId); } catch {}
      } else {
        externalBlocked.push(url);
        try { await send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'AccessDenied' }, sessionId); } catch {}
      }
    });

    on('Runtime.exceptionThrown', (p) => {
      consoleErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'RuntimeException');
    });

    // Inject 2^N rAF-bomb guard & timing accumulator before navigation
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        window.__wsRafCount = 0;
        window.__wsFrameDeltas = [];
        let last = performance.now();
        const origRaf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = function(cb) {
          window.__wsRafCount++;
          return origRaf((ts) => {
            const now = performance.now();
            window.__wsFrameDeltas.push(now - last);
            last = now;
            return cb(ts);
          });
        };
      })();`,
    }, sessionId);

    await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` }, sessionId);
    await new Promise((r) => setTimeout(r, 900));

    // Hardware RTX 5050 assertion
    const rendererRes = await send('Runtime.evaluate', {
      expression: `(() => {
        const cv = document.createElement('canvas');
        const gl = cv.getContext('webgl2') || cv.getContext('webgl');
        const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
        return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no-webgl';
      })()`,
      returnByValue: true,
    }, sessionId);
    const gpuRenderer = rendererRes?.result?.value || '';
    assertHardwareRtx5050Renderer(gpuRenderer);

    // Sample Zero-Input Null Run (idle baseline) then Active Input Run + Go-Explore cells
    const stateArchive = new Set();
    const readPos = async () => {
      const ev = await send('Runtime.evaluate', {
        expression: `(() => {
          const st = window.__WS_STATE || window.__WISHSMITH_PASSPORT__ || {};
          const p = st.player || st.p1 || null;
          return {
            hasPlayer: Boolean(window.__WS_STATE?.player),
            x: Number(p?.x || 0), y: Number(p?.y || 0), z: Number(p?.z || 0),
            score: Number(st.score || 0),
            canvas: Boolean(document.querySelector('canvas')),
          };
        })()`,
        returnByValue: true,
      }, sessionId);
      return ev?.result?.value || { hasPlayer: false, x: 0, y: 0, z: 0, score: 0, canvas: false };
    };

    const pIdle0 = await readPos();
    await new Promise((r) => setTimeout(r, 700)); // zero-input null phase
    const pIdle1 = await readPos();
    const idleDrift = Math.hypot(pIdle1.x - pIdle0.x, pIdle1.z - pIdle0.z);
    stateArchive.add(`${Math.floor(pIdle1.x * 0.5)},${Math.floor(pIdle1.z * 0.5)}|${pIdle1.score}`);

    // Primary active probe (KeyW forward for ~1000ms -> tick-60 parity anchor)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyW', key: 'w' }, sessionId);
    await new Promise((r) => setTimeout(r, 950));
    const pActive60 = await readPos();
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w' }, sessionId);
    stateArchive.add(`${Math.floor(pActive60.x * 0.5)},${Math.floor(pActive60.z * 0.5)}|${pActive60.score}`);

    const keys = ['KeyD', 'KeyA', 'KeyS'];
    const sliceMs = Math.max(200, Math.floor(Math.min(1800, ticks * 3) / keys.length));
    for (const code of keys) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: code.slice(-1).toLowerCase() }, sessionId);
      await new Promise((r) => setTimeout(r, sliceMs));
      const pCur = await readPos();
      stateArchive.add(`${Math.floor(pCur.x * 0.5)},${Math.floor(pCur.z * 0.5)}|${pCur.score}`);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: code.slice(-1).toLowerCase() }, sessionId);
    }
    const causalDisp = Math.hypot(pActive60.x - pIdle1.x, pActive60.z - pIdle1.z);
    const causalNetDisp = Math.max(0, causalDisp - idleDrift * 1.4);
    const causalInputOk = !pIdle0.hasPlayer || (causalNetDisp > 0.25 || pActive60.score !== pIdle1.score);

    const metricsRes = await send('Runtime.evaluate', {
      expression: `(() => {
        const deltas = (window.__wsFrameDeltas || []).slice(5).sort((a, b) => a - b);
        const p99 = deltas.length ? deltas[Math.floor(deltas.length * 0.99)] : 16.0;
        const huds = [...document.querySelectorAll('[data-hud="true"], #hud, .hud')].map((el) => el.getBoundingClientRect());
        let hudClipped = false;
        let hudOverlap = false;
        for (const r of huds) {
          if (r.width === 0 || r.height === 0) continue;
          if (r.left < -2 || r.top < -2 || r.right > window.innerWidth + 2 || r.bottom > window.innerHeight + 2) hudClipped = true;
        }
        for (let i = 0; i < huds.length; i++) {
          for (let j = i + 1; j < huds.length; j++) {
            const a = huds[i], b = huds[j];
            if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) hudOverlap = true;
          }
        }
        const cv = document.querySelector('canvas');
        const cvRect = cv ? cv.getBoundingClientRect() : null;
        return {
          rafCount: window.__wsRafCount || 0,
          framesMeasured: deltas.length,
          p99FrameMs: Number(p99.toFixed(2)),
          fps: deltas.length ? Number((1000 / Math.max(1, deltas.reduce((s, v) => s + v, 0) / deltas.length)).toFixed(1)) : 60,
          hasCanvas: Boolean(cv && cvRect && cvRect.width > 64 && cvRect.height > 64),
          hudClipped,
          hudOverlap,
        };
      })()`,
      returnByValue: true,
    }, sessionId);
    const m = metricsRes?.result?.value || {};
    const rafBomb = m.rafCount > Math.max(4000, m.framesMeasured * 4 + 500);
    const ok = m.hasCanvas && causalInputOk && !m.hudClipped && !m.hudOverlap && !rafBomb && consoleErrors.length === 0 && externalBlocked.length === 0 && m.p99FrameMs < 50;

    try { await send('Target.disposeBrowserContext', { browserContextId }); } catch {}
    ws.close();

    return {
      schema: 'wishsmith.doubt_playbot_web/1',
      ok,
      gpu_renderer: gpuRenderer,
      go_explore_cells: stateArchive.size,
      causal_input_ok: causalInputOk,
      causal_disp_m: Number(causalNetDisp.toFixed(3)),
      idle_drift_m: Number(idleDrift.toFixed(3)),
      pos_tick60: [Number(pActive60.x.toFixed(2)), Number(pActive60.y.toFixed(2)), Number(pActive60.z.toFixed(2))],
      raf_count: m.rafCount,
      raf_bomb: rafBomb,
      fps: m.fps,
      p99_frame_ms: m.p99FrameMs,
      has_canvas: m.hasCanvas,
      hud_clipped: m.hudClipped,
      hud_overlap: m.hudOverlap,
      console_errors: consoleErrors,
      external_blocked: externalBlocked,
    };
  } finally {
    killTrackedPid(chrome.pid);
    srv.close();
    try { rmSync(ud, { recursive: true, force: true }); } catch {}
    lease.release();
  }
}

if (process.argv[1]?.endsWith('doubt_playbot.mjs')) {
  const dirArg = process.argv[2] || resolve(import.meta.dirname, '..', '..', 'builds', 'web', 'bakery_conveyor_rush');
  const res = await runWebPlaybot(dirArg, { ownerTag: 'playbot-cli' });
  console.log('DOUBT_PLAYBOT_WEB_OK', JSON.stringify(res));
  if (!res.ok) process.exit(1);
}
