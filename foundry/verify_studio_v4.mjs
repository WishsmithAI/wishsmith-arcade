// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * RTX 5050 Chrome CDP verifier for `@wllama/wllama` V4 WebGPU Live Studio (`site/studio_v4/`).
 * Verifies:
 *   - COOP/COEP `crossOriginIsolated === true` (via coi-serviceworker reload)
 *   - Hardware WebGPU adapter / WebGL2 renderer (`!= SwiftShader`)
 *   - OPFS cache probe & WishGraph v2 split-pane live preview canvas
 *   - 0 console errors, 0 404s, < 2.0 GB RAM
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { acquireGpuLease, assertHardwareRtx5050Renderer, RUNTIME_ROOT } from './gpu_lease.mjs';
import { killTrackedPid, registerChildPid } from './child_pids.mjs';
import { updateLedger } from './shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
};

export async function verifyStudioV4() {
  const lease = await acquireGpuLease('ModeC_VulkanWebGL', 'verify-studio-v4');
  const ud = mkdtempSync(join(tmpdir(), 'ws-studio-v4-'));
  const missing404s = [];
  const consoleErrors = [];
  const ggufPath = join(RUNTIME_ROOT, 'models', 'Qwen3.5-0.8B-Q4_K_M.gguf');
  const hasLocalGguf = existsSync(ggufPath);

  const srv = createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
    if (clean === 'favicon.ico') { res.writeHead(204); res.end(); return; }
    if (clean === 'local-models/Qwen3.5-0.8B-Q4_K_M.gguf') {
      if (!hasLocalGguf) { res.writeHead(404); res.end('No GGUF'); return; }
      const size = statSync(ggufPath).size;
      const range = req.headers.range;
      const baseHeaders = {
        'Content-Type': 'application/octet-stream',
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      };
      if (req.method === 'HEAD') {
        res.writeHead(200, { ...baseHeaders, 'Content-Length': size });
        res.end();
        return;
      }
      if (range) {
        const m = /^bytes=(\d+)-(\d*)$/.exec(range);
        const start = m ? Number(m[1]) : 0;
        const end = m && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
        const len = end - start + 1;
        res.writeHead(206, { ...baseHeaders, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': len });
        createReadStream(ggufPath, { start, end }).pipe(res);
        return;
      }
      res.writeHead(200, { ...baseHeaders, 'Content-Length': size });
      createReadStream(ggufPath).pipe(res);
      return;
    }
    const full = resolve(ROOT, clean || 'site/studio_v4/index.html');
    if (!full.startsWith(ROOT) || !existsSync(full)) {
      missing404s.push(clean);
      res.writeHead(404); res.end('Not found'); return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[extname(full)] || 'application/octet-stream',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    });
    res.end(readFileSync(full));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const dbgPort = 9850 + Math.floor(Math.random() * 120);

  const chrome = spawn(CHROME, [
    '--headless=new', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan',
    '--enable-webgl', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist',
    '--no-first-run', '--no-default-browser-check', '--window-size=1280,820',
    `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${ud}`,
    `http://127.0.0.1:${port}/site/studio_v4/index.html`,
  ], { stdio: 'ignore' });
  registerChildPid(chrome.pid, 'verify-studio-v4');

  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json();
        const p = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (p) { wsUrl = p.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let nid = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = nid++;
      const to = setTimeout(() => rej(new Error(`CDP timeout ${method}`)), 120000);
      const fn = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id === id) { ws.removeEventListener('message', fn); clearTimeout(to); if (m.error) rej(new Error(m.error.message)); else res(m.result); }
      };
      ws.addEventListener('message', fn);
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Runtime.enable');
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(m.params?.exceptionDetails?.exception?.description || 'RuntimeException');
      }
    });

    for (let i = 0; i < 40; i++) {
      try {
        const rdy = await send('Runtime.evaluate', { expression: `Boolean(document.readyState === 'complete' && window.__STUDIO_V4_STATUS__ && document.getElementById('bp-json')?.value)`, returnByValue: true });
        if (rdy?.result?.value === true) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    await new Promise((r) => setTimeout(r, 1200));

    let v = {};
    for (let attempt = 0; attempt < 4; attempt++) {
      const checkRes = await send('Runtime.evaluate', {
        expression: `(() => {
          let renderer = '';
          try {
            const glCv = document.createElement('canvas');
            const gl = glCv.getContext('webgl2') || glCv.getContext('webgl');
            const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
            renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : (gl ? String(gl.getParameter(gl.RENDERER) || '') : '');
          } catch {}
          const st = window.__STUDIO_V4_STATUS__ || null;
          const gpuStr = renderer || st?.gpu?.description || st?.gpu?.device || st?.gpu?.vendor || '';
          const fr = document.getElementById('preview-frame');
          return {
            crossOriginIsolated: Boolean(window.crossOriginIsolated),
            status: st,
            webglRenderer: gpuStr,
            hasBlueprintJson: (document.getElementById('bp-json')?.value || '').includes('wishsmith.wishgraph/2'),
            previewHasSrcdoc: Boolean(fr && fr.srcdoc && fr.srcdoc.includes('webgl2')),
            heapMb: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : 0,
          };
        })()`,
        returnByValue: true,
      });
      if (checkRes?.exceptionDetails) console.error('EVAL_ERR', JSON.stringify(checkRes.exceptionDetails));
      v = checkRes?.result?.value || {};
      if (v.webglRenderer) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    console.log('STUDIO_V4_PROBE', JSON.stringify(v));
    assertHardwareRtx5050Renderer(v.webglRenderer);
    if (!v.crossOriginIsolated) throw new Error('crossOriginIsolated is false');
    if (!v.hasBlueprintJson || !v.previewHasSrcdoc) {
      throw new Error(`Studio V4 split-pane preview check failed: ${JSON.stringify(v)}`);
    }
    if (missing404s.length > 0 || consoleErrors.length > 0) {
      throw new Error(`Studio V4 errors: 404=${missing404s.join(',')} console=${consoleErrors.join(',')}`);
    }

    // 1. Live in-page COEP credentialless HF Range-206 header test
    const hfRangeRes = await send('Runtime.evaluate', {
      expression: `(async () => {
        try {
          const r = await fetch('https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF/resolve/main/Qwen3.5-0.8B-Q4_K_M.gguf', {
            headers: { Range: 'bytes=0-15' },
          });
          const buf = new Uint8Array(await r.arrayBuffer());
          return { ok: r.status === 206 || r.status === 200, status: r.status, magic: String.fromCharCode(...buf.slice(0, 4)) };
        } catch (e) {
          return { ok: false, error: String(e.message) };
        }
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    const hfRange = hfRangeRes?.result?.value || {};
    if (!hfRange.ok || hfRange.magic !== 'GGUF') {
      throw new Error(`HF COEP credentialless Range fetch failed: ${JSON.stringify(hfRange)}`);
    }

    // 2. Real @wllama/wllama OPFS cache + GGUF load + in-browser token decode E2E proof
    if (!hasLocalGguf) throw new Error(`Local test GGUF missing at ${ggufPath}`);
    const e2eRes = await send('Runtime.evaluate', {
      expression: `window.__STUDIO_V4_RUN_E2E__('http://127.0.0.1:${port}/local-models/Qwen3.5-0.8B-Q4_K_M.gguf', 8)`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (e2eRes?.exceptionDetails) {
      throw new Error(`Wllama E2E exception: ${JSON.stringify(e2eRes.exceptionDetails)}`);
    }
    const wllamaE2E = e2eRes?.result?.value || {};
    console.log('STUDIO_V4_WLLAMA_E2E', JSON.stringify(wllamaE2E));
    if (!wllamaE2E.ok || !(wllamaE2E.decode?.tokens >= 1)) {
      throw new Error(`Wllama real decode failed: ${JSON.stringify(wllamaE2E)}`);
    }

    // 3. Verify preview iframe runs >= 60 canvas ticks & total errors still 0
    let tv = { iframeTick: 0, heapMb: 0 };
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const tickCheck = await send('Runtime.evaluate', {
        expression: `(() => ({
          iframeTick: Number(window.__STUDIO_V4_IFRAME_TICK__ || 0),
          heapMb: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : 0,
        }))()`,
        returnByValue: true,
      });
      tv = tickCheck?.result?.value || tv;
      if ((tv.iframeTick || 0) >= 60) break;
    }
    if ((tv.iframeTick || 0) < 60) {
      throw new Error(`Studio V4 preview iframe tick too low: ${tv.iframeTick}`);
    }
    if ((tv.heapMb || 0) > 1950) {
      throw new Error(`Studio V4 heap exceeded 1.95GB: ${tv.heapMb} MB`);
    }
    if (missing404s.length > 0 || consoleErrors.length > 0) {
      throw new Error(`Studio V4 post-E2E errors: 404=${missing404s.join(',')} console=${consoleErrors.join(',')}`);
    }

    ws.close();
    const out = { ok: true, ...v, hfRange, wllamaE2E, iframeTick: tv.iframeTick, postHeapMb: tv.heapMb, missing404s: 0, consoleErrors: 0 };
    mkdirSync('foundry/benchmarks', { recursive: true });
    writeFileSync('foundry/benchmarks/studio_v4_e2e.json', JSON.stringify(out, null, 2) + '\n', 'utf8');
    updateLedger((l) => {
      if (!l.completed_phases.includes('P4')) l.completed_phases.push('P4');
      l.studio_v4_e2e_tok_per_sec = wllamaE2E.decode.tok_per_sec;
    });
    return out;
  } finally {
    killTrackedPid(chrome.pid);
    srv.close();
    try { rmSync(ud, { recursive: true, force: true }); } catch {}
    lease.release();
  }
}

if (process.argv[1]?.endsWith('verify_studio_v4.mjs')) {
  const res = await verifyStudioV4();
  console.log('STUDIO_V4_VERIFY_OK', JSON.stringify(res));
}
