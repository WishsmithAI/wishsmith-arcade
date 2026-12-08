#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Zero-Dependency Headless Chrome CDP Gameplay Screenshotter for Wishsmith Arcade.
 * Captures real 1280x720 live rendered gameplay screenshots for all 100 games into site/thumbs/<id>.png.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const WEB_DIR = join(ROOT, 'builds', 'web');
const THUMBS_DIR = join(ROOT, 'site', 'thumbs');
mkdirSync(THUMBS_DIR, { recursive: true });

const CHROME = [
  process.env.CHROME_BIN,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => p && existsSync(p));

if (!CHROME) throw new Error('Chrome/Edge not found');

const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };

function startServer() {
  return new Promise((res) => {
    const srv = createServer((req, resp) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = join(WEB_DIR, urlPath);
      if (existsSync(filePath)) {
        resp.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        resp.end(readFileSync(filePath));
      } else {
        resp.writeHead(404);
        resp.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }));
  });
}

async function waitForDebugWs(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome CDP');
}

async function main() {
  const { srv, port } = await startServer();
  const cdpPort = 9333 + Math.floor(Math.random() * 400);
  const userDataDir = join(ROOT, '.cdp_shots_tmp');
  mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    '--window-size=1280,720',
    '--disable-gpu-sandbox',
    '--no-first-run',
    'about:blank',
  ], { stdio: 'ignore' });

  try {
    const wsUrl = await waitForDebugWs(cdpPort);
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));

    let msgId = 1;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    });
    const send = (method, params = {}) => new Promise((res) => {
      const id = msgId++;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 0.5, mobile: false });

    const games = readdirSync(WEB_DIR).filter((d) => existsSync(join(WEB_DIR, d, 'index.html'))).sort();
    let captured = 0;
    for (const g of games) {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/${g}/index.html` });
      await new Promise((r) => setTimeout(r, 380));
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      if (shot.result?.data) {
        writeFileSync(join(THUMBS_DIR, `${g}.png`), Buffer.from(shot.result.data, 'base64'));
        captured++;
      }
    }
    ws.close();
    console.log(`CAPTURED ${captured}/${games.length} real gameplay screenshots into site/thumbs/!`);
  } finally {
    chrome.kill();
    srv.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
