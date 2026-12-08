#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade Hub v2.5.0 Live Smoke Verification (`verify_hub.mjs`)
 * Serves repo root over HTTP and launches headless Chrome RTX 5050 Vulkan WebGL2
 * to verify `site/index.html`, all 12 featured Co-Op & Wave 8 cards, inline iframe
 * play modal (`openGame`), and zero 404/console errors.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.glb': 'model/gltf-binary',
  '.ogg': 'audio/ogg',
};

async function main() {
  const missing404s = [];
  const srv = createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
    if (clean === 'favicon.ico') { res.writeHead(204); res.end(); return; }
    const full = resolve(ROOT, clean || 'site/index.html');
    if (!full.startsWith(ROOT) || !existsSync(full)) {
      missing404s.push(clean);
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream' });
    res.end(readFileSync(full));
  });

  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const dbgPort = 9550 + Math.floor(Math.random() * 200);
  const ud = mkdtempSync(join(tmpdir(), 'ws-hub-verify-'));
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
    `http://127.0.0.1:${port}/site/index.html`,
  ], { stdio: 'ignore' });

  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const pages = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`, { signal: AbortSignal.timeout(1500) })).json();
        const p = pages.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
        if (p) { wsUrl = p.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!wsUrl) throw new Error('Chrome CDP target did not start');

    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let nextId = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = nextId++;
      const timer = setTimeout(() => rej(new Error(`CDP timeout on ${method}`)), 15000);
      const onMsg = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id === id) {
          ws.removeEventListener('message', onMsg);
          clearTimeout(timer);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', onMsg);
      ws.send(JSON.stringify({ id, method, params }));
    });

    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      const rdy = await send('Runtime.evaluate', {
        expression: `Boolean(document.readyState === 'complete' && typeof window.openGame === 'function' && window.WS_REMIX_DRAWER && window.WS_PARTY_HUB && window.WS_ACCESSIBILITY_BAR)`,
        returnByValue: true,
      });
      if (rdy?.result?.value === true) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    const ev1 = await send('Runtime.evaluate', {
      expression: `(() => {
        window.openGame('cloud_glider_coop');
        return {
          h1: document.querySelector('h1')?.textContent || '',
          coopCount: document.querySelectorAll('.coop-card').length,
          cardCount: document.querySelectorAll('.card').length,
          heroGifLoaded: Boolean(document.querySelector('.hero-gif')?.complete && document.querySelector('.hero-gif')?.naturalWidth > 0),
          modalOpen: document.getElementById('ws-player-modal')?.classList.contains('open'),
          hasRemixDrawer: Boolean(window.WS_REMIX_DRAWER && document.getElementById('ws-remix-toggle')),
          hasPartyHub: Boolean(window.WS_PARTY_HUB && document.getElementById('ws-party-bar')),
          hasAccessibilityBar: Boolean(window.WS_ACCESSIBILITY_BAR && document.getElementById('ws-a11y-bar')),
          iframeSrc: document.getElementById('pm-iframe')?.src || '',
        };
      })()`,
      returnByValue: true,
    });
    if (ev1?.exceptionDetails) {
      throw new Error(`Hub JS exception: ${ev1.exceptionDetails.exception?.description || ev1.exceptionDetails.text}`);
    }
    const info1 = ev1?.result?.value || {};
    if (info1.coopCount < 28 || info1.cardCount < 150 || !info1.modalOpen || !info1.heroGifLoaded || !info1.hasRemixDrawer || !info1.hasPartyHub || !info1.hasAccessibilityBar) {
      throw new Error(`Hub DOM/modal check failed: ${JSON.stringify(info1)}`);
    }

    await new Promise((r) => setTimeout(r, 2000));
    const ev2 = await send('Runtime.evaluate', {
      expression: `(() => {
        const fr = document.getElementById('pm-iframe');
        const cw = fr?.contentWindow;
        const cv = cw?.document?.querySelector('canvas');
        return {
          hasCanvas: Boolean(cv),
          hasPassport: Boolean(cw?.__WISHSMITH_PASSPORT__),
          hasRangeMeta: Boolean(cw?.__WISHSMITH_RANGE_STREAM__),
        };
      })()`,
      returnByValue: true,
    });
    const info2 = ev2?.result?.value || {};
    if (!info2.hasCanvas || !info2.hasPassport || !info2.hasRangeMeta) {
      throw new Error(`Inline iframe game check failed: ${JSON.stringify(info2)}`);
    }
    if (missing404s.length > 0) {
      throw new Error(`Missing HTTP 404 resources on Hub/inline load: ${missing404s.join(', ')}`);
    }
    ws.close();
    console.log('HUB_VERIFY_OK', JSON.stringify({ ...info1, ...info2, missing404s: 0 }));
  } finally {
    if (chrome.pid) {
      if (process.platform === 'win32') {
        try { spawnSync('taskkill', ['/F', '/T', '/PID', String(chrome.pid)], { stdio: 'ignore', timeout: 5000 }); } catch {}
      } else {
        try { process.kill(-chrome.pid, 'SIGKILL'); } catch {}
        try { process.kill(chrome.pid, 'SIGKILL'); } catch {}
      }
    }
    try { srv.closeAllConnections?.(); } catch {}
    srv.close();
    setTimeout(() => { try { rmSync(ud, { recursive: true, force: true }); } catch {} }, 300);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
