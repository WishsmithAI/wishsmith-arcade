#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// 20-Gate Live Verification Suite for wishsmith.ai & packs.wishsmith.ai
// (12 Infrastructure Gates + 7 Premium 3D Showcase & Brand KG Gates + Gate 20 True Stealth Foundry Lock).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import dns from 'node:dns/promises';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { runPublicBundleAudit } from './audit_public_pages_bundle.mjs';
import { resolveCloudflareAuth, fetchAllDnsRecords, normalizeEmailDnsRecords } from './cloudflare_deploy_and_bind.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(REPO_ROOT, 'logs');
const PRE_SNAPSHOT_PATH = path.join(LOGS_DIR, 'cloudflare_email_dns_pre_snapshot.json');
const POST_SNAPSHOT_PATH = path.join(LOGS_DIR, 'cloudflare_email_dns_post_snapshot.json');

const APEX_ORIGIN = 'https://wishsmith.ai';
const PACKS_ORIGIN = 'https://packs.wishsmith.ai';
const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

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

const FLAGSHIP_SLUGS = [
  'voxel_frontier_ps2',
  'bramble_warp_hub_ps1',
  'skybridge_ace_wing_ps2',
  'calm_aac_discovery_island'
];

const FLAGSHIP_SWITCH_SLUGS = [
  'bramble_warp_hub_ps1',
  'skybridge_ace_wing_ps2',
  'voxel_frontier_ps2'
];

const DEFAULT_FOUNDRY_SECRET_PATH = path.resolve(REPO_ROOT, '..', '..', 'secrets', 'foundry_lab_passcode.json');

function loadFoundrySecretObj() {
  if (!fs.existsSync(DEFAULT_FOUNDRY_SECRET_PATH)) {
    throw new Error(`Missing Foundry Lab passcode file: ${DEFAULT_FOUNDRY_SECRET_PATH}`);
  }
  const parsed = JSON.parse(fs.readFileSync(DEFAULT_FOUNDRY_SECRET_PATH, 'utf8'));
  if (!parsed?.passcode || !parsed?.sha256Hex) {
    throw new Error(`Missing passcode/sha256Hex field in ${DEFAULT_FOUNDRY_SECRET_PATH}`);
  }
  return parsed;
}

function loadFoundryPasscode() {
  if (process.env.WISHSMITH_FOUNDRY_PASSCODE) {
    return String(process.env.WISHSMITH_FOUNDRY_PASSCODE).trim();
  }
  return String(loadFoundrySecretObj().passcode).trim();
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const dnsCache = new Map();

async function resolveWithDoHFallback(hostname) {
  if (dnsCache.has(hostname)) return dnsCache.get(hostname);
  try {
    const addrs = await dns.resolve4(hostname);
    if (addrs && addrs.length > 0) {
      const res = { ip: addrs[0], resolver: 'system_dns' };
      dnsCache.set(hostname, res);
      return res;
    }
  } catch {
    // Fall back to Cloudflare 1.1.1.1 DoH if local resolver lags.
  }
  try {
    const dohResp = await fetch(`https://1.1.1.1/dns-query?name=${encodeURIComponent(hostname)}&type=A`, {
      headers: { Accept: 'application/dns-json' }
    });
    if (dohResp.ok) {
      const data = await dohResp.json();
      const aRec = (data.Answer || []).find((a) => a.type === 1 && a.data);
      if (aRec) {
        const res = { ip: aRec.data, resolver: 'cloudflare_1.1.1.1_doh' };
        dnsCache.set(hostname, res);
        return res;
      }
    }
  } catch {
    // ignore DoH fallback error
  }
  return { ip: null, resolver: 'unresolved' };
}

async function httpsRequestBuffer(urlStr, reqHeaders = {}) {
  const u = new URL(urlStr);
  const resolved = await resolveWithDoHFallback(u.hostname);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: resolved.ip || u.hostname,
        port: u.port || 443,
        servername: u.hostname,
        path: `${u.pathname}${u.search}`,
        method: 'GET',
        headers: {
          Host: u.hostname,
          'User-Agent': 'Wishsmith-18Gate-Verifier/1.0',
          ...reqHeaders
        },
        timeout: 20_000
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            buf,
            body: buf.toString('utf8'),
            bytes: buf.length,
            resolver: resolved.resolver,
            resolvedIp: resolved.ip
          });
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error(`HTTPS timeout for ${urlStr}`)));
    req.on('error', reject);
    req.end();
  });
}

function httpGetLocal(urlStr) {
  return new Promise((resolve) => {
    const req = http.get(urlStr, { timeout: 4000 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ ok: res.statusCode === 200, status: res.statusCode, body: body.slice(0, 120) }));
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, error: 'timeout' });
    });
    req.on('error', (err) => resolve({ ok: false, status: 0, error: err.message }));
  });
}

function findForemanDaemons() {
  if (process.platform !== 'win32') return [];
  try {
    const out = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'foreman_24h_bg_daemon' } | Select-Object ProcessId,Name | ConvertTo-Json -Compress"
      ],
      { encoding: 'utf8', timeout: 8000 }
    ).trim();
    if (!out) return [];
    const parsed = JSON.parse(out);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Pure-Node PNG RGBA decoder supporting filter types 0..4,
 * colorType=6 (8/16-bit RGBA), colorType=3 (1/2/4/8-bit indexed + PLTE + tRNS),
 * colorType=2 (RGB + optional tRNS), colorType=4 (Grayscale+Alpha), and colorType=0 (Grayscale).
 */
export function decodePngRgba(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33 || !buf.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let interlace = 0;
  let plte = null;
  let trns = null;
  const idats = [];

  while (offset + 12 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) throw new Error(`Truncated PNG chunk ${type}`);
    const data = buf.subarray(dataStart, dataEnd);
    offset = dataEnd + 4;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
      if (interlace !== 0) {
        throw new Error(`Interlaced PNG (interlace=${interlace}) not supported`);
      }
    } else if (type === 'PLTE') {
      plte = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idats.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (!width || !height || idats.length === 0) {
    throw new Error('Missing IHDR or IDAT chunks');
  }

  const samplesPerPixelMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const samplesPerPixel = samplesPerPixelMap[colorType];
  if (!samplesPerPixel) {
    throw new Error(`Unsupported PNG colorType=${colorType}`);
  }

  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const rowBytes = Math.ceil((width * samplesPerPixel * bitDepth) / 8);
  const bpp = Math.max(1, Math.ceil((samplesPerPixel * bitDepth) / 8));
  const stride = rowBytes + 1;
  if (inflated.length < stride * height) {
    throw new Error(`Inflated PNG buffer too short (${inflated.length} < ${stride * height})`);
  }

  const rawRows = new Uint8Array(width > 0 ? rowBytes * height : 0);
  for (let y = 0; y < height; y++) {
    const filterType = inflated[y * stride];
    const srcOff = y * stride + 1;
    const dstOff = y * rowBytes;
    const prevOff = (y - 1) * rowBytes;

    for (let x = 0; x < rowBytes; x++) {
      const raw = inflated[srcOff + x];
      const left = x >= bpp ? rawRows[dstOff + x - bpp] : 0;
      const up = y > 0 ? rawRows[prevOff + x] : 0;
      const upLeft = y > 0 && x >= bpp ? rawRows[prevOff + x - bpp] : 0;
      let val = raw;
      if (filterType === 0) {
        val = raw;
      } else if (filterType === 1) {
        val = (raw + left) & 0xff;
      } else if (filterType === 2) {
        val = (raw + up) & 0xff;
      } else if (filterType === 3) {
        val = (raw + ((left + up) >> 1)) & 0xff;
      } else if (filterType === 4) {
        val = (raw + paethPredictor(left, up, upLeft)) & 0xff;
      } else {
        throw new Error(`Unsupported PNG scanline filter type=${filterType}`);
      }
      rawRows[dstOff + x] = val;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const rOff = y * rowBytes;
    for (let x = 0; x < width; x++) {
      const pOff = (y * width + x) * 4;
      if (colorType === 6) {
        const s = bitDepth === 16 ? rOff + x * 8 : rOff + x * 4;
        const step = bitDepth === 16 ? 2 : 1;
        rgba[pOff] = rawRows[s];
        rgba[pOff + 1] = rawRows[s + step];
        rgba[pOff + 2] = rawRows[s + step * 2];
        rgba[pOff + 3] = rawRows[s + step * 3];
      } else if (colorType === 3) {
        let idx = 0;
        if (bitDepth === 8) {
          idx = rawRows[rOff + x];
        } else {
          const perByte = 8 / bitDepth;
          const byteVal = rawRows[rOff + Math.floor(x / perByte)];
          const shift = 8 - bitDepth * ((x % perByte) + 1);
          idx = (byteVal >> shift) & ((1 << bitDepth) - 1);
        }
        rgba[pOff] = plte && idx * 3 + 2 < plte.length ? plte[idx * 3] : 0;
        rgba[pOff + 1] = plte && idx * 3 + 2 < plte.length ? plte[idx * 3 + 1] : 0;
        rgba[pOff + 2] = plte && idx * 3 + 2 < plte.length ? plte[idx * 3 + 2] : 0;
        rgba[pOff + 3] = trns && idx < trns.length ? trns[idx] : 255;
      } else if (colorType === 2) {
        const step = bitDepth === 16 ? 2 : 1;
        const s = rOff + x * 3 * step;
        const r = rawRows[s];
        const g = rawRows[s + step];
        const b = rawRows[s + step * 2];
        let a = 255;
        if (trns && trns.length >= 6) {
          const tr = trns.readUInt16BE(0);
          const tg = trns.readUInt16BE(2);
          const tb = trns.readUInt16BE(4);
          if (bitDepth === 8 && r === (tr & 0xff) && g === (tg & 0xff) && b === (tb & 0xff)) a = 0;
        }
        rgba[pOff] = r;
        rgba[pOff + 1] = g;
        rgba[pOff + 2] = b;
        rgba[pOff + 3] = a;
      } else if (colorType === 4) {
        const step = bitDepth === 16 ? 2 : 1;
        const s = rOff + x * 2 * step;
        const g = rawRows[s];
        rgba[pOff] = g;
        rgba[pOff + 1] = g;
        rgba[pOff + 2] = g;
        rgba[pOff + 3] = rawRows[s + step];
      } else if (colorType === 0) {
        const step = bitDepth === 16 ? 2 : 1;
        const g = bitDepth >= 8 ? rawRows[rOff + x * step] : rawRows[rOff];
        let a = 255;
        if (trns && trns.length >= 2 && bitDepth === 8 && g === (trns.readUInt16BE(0) & 0xff)) a = 0;
        rgba[pOff] = g;
        rgba[pOff + 1] = g;
        rgba[pOff + 2] = g;
        rgba[pOff + 3] = a;
      }
    }
  }

  return { width, height, bitDepth, colorType, rgba };
}

function getCornerAlphas(decoded) {
  const { width: w, height: h, rgba } = decoded;
  const alphaAt = (x, y) => rgba[(y * w + x) * 4 + 3];
  return {
    tl: alphaAt(0, 0),
    tr: alphaAt(w - 1, 0),
    bl: alphaAt(0, h - 1),
    br: alphaAt(w - 1, h - 1)
  };
}

function collectUrlsByExtension(obj, ext, out = new Set(), keyHint = '') {
  if (!obj) return out;
  if (typeof obj === 'string') {
    const clean = obj.split('?')[0].toLowerCase();
    if (clean.endsWith(ext)) {
      if (
        ext === '.png' &&
        (/(^|\/)(?:thumbs|social|brand)\//i.test(clean) || /thumb|social|brand|logo|og_image/i.test(keyHint))
      ) {
        return out;
      }
      out.add(obj);
    }
    return out;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectUrlsByExtension(item, ext, out, keyHint);
    return out;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      collectUrlsByExtension(v, ext, out, k);
    }
  }
  return out;
}

function resolvePackAssetUrl(rawUrl, baseDirUrl) {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith('/')) return `${PACKS_ORIGIN}${rawUrl}`;
  if (/^(?:sprites|games|models|glb|godot4|thumbs)\//i.test(rawUrl)) {
    return `${PACKS_ORIGIN}/${rawUrl}`;
  }
  return new URL(rawUrl, baseDirUrl).href;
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

async function launchCdpSession(hostResolverRules = []) {
  const chromeExe = findChromeExecutable();
  if (!chromeExe) throw new Error('Headless Chrome/Edge executable not found');

  const cdpPort = 19600 + Math.floor(Math.random() * 350);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsmith_18gate_chrome_'));
  const args = [
    '--headless=new',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--window-size=1280,800',
    `--user-data-dir=${tmpProfile}`,
    `--remote-debugging-port=${cdpPort}`
  ];
  if (hostResolverRules.length > 0) {
    args.push(`--host-resolver-rules=${hostResolverRules.join(', ')}`);
  }
  args.push('about:blank');

  const child = spawn(chromeExe, args, { stdio: 'ignore' });
  let ws = null;
  let wsUrl = null;

  try {
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      try {
        const resp = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
        if (resp.ok) {
          const pages = await resp.json();
          const page = pages.find((p) => p.type === 'page' && p.webSocketDebuggerUrl);
          if (page) {
            wsUrl = page.webSocketDebuggerUrl;
            break;
          }
        }
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!wsUrl) throw new Error(`CDP WebSocket unavailable on port ${cdpPort}`);

    ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let msgId = 1;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) entry.rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else entry.res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) {
          try {
            fn(msg.params);
          } catch {
            // ignore listener error
          }
        }
      }
    });

    const session = {
      browser: path.basename(chromeExe),
      send(method, params = {}, timeoutMs = 15_000) {
        return new Promise((res, rej) => {
          const id = msgId++;
          const timer = setTimeout(() => {
            pending.delete(id);
            rej(new Error(`CDP timeout on ${method}`));
          }, timeoutMs);
          pending.set(id, {
            res: (v) => {
              clearTimeout(timer);
              res(v);
            },
            rej: (e) => {
              clearTimeout(timer);
              rej(e);
            }
          });
          ws.send(JSON.stringify({ id, method, params }));
        });
      },
      on(method, fn) {
        if (!listeners.has(method)) listeners.set(method, new Set());
        listeners.get(method).add(fn);
      },
      async evalVal(expression, awaitPromise = false) {
        const res = await this.send('Runtime.evaluate', {
          expression,
          returnByValue: true,
          awaitPromise
        });
        if (res?.exceptionDetails) {
          throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
        }
        return res?.result?.value;
      },
      async close() {
        try {
          ws.close();
        } catch {
          // ignore
        }
        try {
          child.kill();
        } catch {
          // ignore
        }
        await new Promise((r) => setTimeout(r, 250));
        try {
          fs.rmSync(tmpProfile, { recursive: true, force: true });
        } catch {
          // ignore
        }
      }
    };

    await session.send('Page.enable');
    await session.send('Runtime.enable');
    await session.send('Log.enable');
    return session;
  } catch (err) {
    try {
      if (ws) ws.close();
    } catch {
      // ignore
    }
    try {
      child.kill();
    } catch {
      // ignore
    }
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {
      // ignore
    }
    throw err;
  }
}

function runBaseline12Gates() {
  const child = spawnSync(process.execPath, [path.join(__dirname, 'verify_public_pages_live.mjs')], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: 120_000
  });
  const raw = (child.stdout || '').trim();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.gates) && parsed.gates.length === 12) {
        return parsed.gates;
      }
    } catch {
      // fall through
    }
  }
  const fallback = [];
  for (let i = 1; i <= 12; i++) {
    fallback.push({
      gate: i,
      name: `Baseline Gate ${i}`,
      pass: false,
      details: { error: child.stderr || child.stdout || `exit=${child.status}` }
    });
  }
  return fallback;
}

async function main() {
  const gates = [...runBaseline12Gates()];

  // Resolve origins for DoH-safe Chromium host mapping when needed.
  const apexDns = await resolveWithDoHFallback('wishsmith.ai');
  const packsDns = await resolveWithDoHFallback('packs.wishsmith.ai');
  const resolverRules = [];
  if (apexDns.resolver !== 'system_dns' && apexDns.ip) {
    resolverRules.push(`MAP wishsmith.ai ${apexDns.ip}`);
  }
  if (packsDns.resolver !== 'system_dns' && packsDns.ip) {
    resolverRules.push(`MAP packs.wishsmith.ai ${packsDns.ip}`);
  }

  // =========================================================================
  // Gate 13: Zero White-Box Sprite Gate
  // =========================================================================
  let catalogObj = null;
  const discoveredGlbUrls = new Set();
  const spriteUrls = new Set();
  const packLoadErrors = [];

  try {
    const catRes = await httpsRequestBuffer(`${PACKS_ORIGIN}/packs_catalog.json`);
    if (catRes.status !== 200) {
      packLoadErrors.push(`packs_catalog.json returned HTTP ${catRes.status}`);
    } else {
      catalogObj = JSON.parse(catRes.body);
      for (const s of collectUrlsByExtension(catalogObj, '.png')) {
        spriteUrls.add(resolvePackAssetUrl(s, `${PACKS_ORIGIN}/`));
      }
      for (const [relKey, shaVal] of Object.entries(catalogObj?.catalog_claim?.file_sha256 || {})) {
        if (/^sprites\/.+\.png$/i.test(relKey)) {
          const ver = typeof shaVal === 'string' && shaVal.length >= 8 ? `?v=${shaVal.slice(0, 8)}` : '';
          spriteUrls.add(`${PACKS_ORIGIN}/${relKey}${ver}`);
        }
      }
      for (const g of collectUrlsByExtension(catalogObj, '.glb')) {
        discoveredGlbUrls.add(resolvePackAssetUrl(g, `${PACKS_ORIGIN}/`));
      }
    }
  } catch (err) {
    packLoadErrors.push(`packs_catalog.json error: ${err?.message || err}`);
  }

  for (const slug of SHOWCASE_SLUGS) {
    const packUrl = `${PACKS_ORIGIN}/games/${encodeURIComponent(slug)}/pack.json`;
    try {
      const pRes = await httpsRequestBuffer(packUrl);
      if (pRes.status !== 200) {
        packLoadErrors.push(`${packUrl} returned HTTP ${pRes.status}`);
        continue;
      }
      const pObj = JSON.parse(pRes.body);
      const baseDir = `${PACKS_ORIGIN}/games/${encodeURIComponent(slug)}/`;
      for (const s of collectUrlsByExtension(pObj, '.png')) {
        spriteUrls.add(resolvePackAssetUrl(s, baseDir));
      }
      for (const g of collectUrlsByExtension(pObj, '.glb')) {
        discoveredGlbUrls.add(resolvePackAssetUrl(g, baseDir));
      }
    } catch (err) {
      packLoadErrors.push(`${packUrl} error: ${err?.message || err}`);
    }
  }

  const spriteFailures = [];
  const spriteResults = [];
  for (const url of [...spriteUrls].sort()) {
    try {
      const res = await httpsRequestBuffer(url);
      if (res.status !== 200) {
        spriteFailures.push({ url, reason: `HTTP ${res.status}` });
        continue;
      }
      const decoded = decodePngRgba(res.buf);
      const corners = getCornerAlphas(decoded);
      const cornersTransparent =
        corners.tl === 0 && corners.tr === 0 && corners.bl === 0 && corners.br === 0;
      const sizeOk = res.bytes <= 120_000;
      spriteResults.push({
        url,
        bytes: res.bytes,
        width: decoded.width,
        height: decoded.height,
        colorType: decoded.colorType,
        corners,
        pass: cornersTransparent && sizeOk
      });
      if (!cornersTransparent) {
        spriteFailures.push({ url, reason: `Non-transparent corners ${JSON.stringify(corners)}` });
      }
      if (!sizeOk) {
        spriteFailures.push({ url, reason: `Sprite size ${res.bytes} > 120000 bytes` });
      }
    } catch (err) {
      spriteFailures.push({ url, reason: String(err?.message || err) });
    }
  }

  gates.push({
    gate: 13,
    name: 'Zero White-Box Sprite Gate',
    pass: packLoadErrors.length === 0 && spriteResults.length > 0 && spriteFailures.length === 0,
    details: {
      spritesChecked: spriteResults.length,
      failures: spriteFailures,
      packLoadErrors
    }
  });

  // =========================================================================
  // Gate 14 (HTTP part): Zero Cloudflare Beacon / Third-Party Script Check
  // =========================================================================
  const chromeHeaders = {
    'User-Agent': CHROME_UA,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  };
  let homeHtmlRes = { status: 0, headers: {}, body: '' };
  let playHtmlRes = { status: 0, headers: {}, body: '' };
  try {
    homeHtmlRes = await httpsRequestBuffer(`${APEX_ORIGIN}/`, chromeHeaders);
  } catch (err) {
    homeHtmlRes.error = String(err?.message || err);
  }
  try {
    playHtmlRes = await httpsRequestBuffer(`${APEX_ORIGIN}/play/`, chromeHeaders);
  } catch (err) {
    playHtmlRes.error = String(err?.message || err);
  }

  const checkHtmlClean = (res) => {
    const body = res.body || '';
    const beaconMatches = body.match(/cloudflareinsights\.com|beacon\.min\.js/gi) || [];
    const extScripts =
      body.match(/<script\b[^>]*\bsrc=["']https?:\/\/(?!wishsmith\.ai|packs\.wishsmith\.ai)[^"']+["']/gi) || [];
    const cc = String(res.headers?.['cache-control'] || '');
    return {
      status: res.status,
      hasNoTransform: /no-transform/i.test(cc),
      cacheControl: cc,
      beaconHits: beaconMatches.length,
      thirdPartyScripts: extScripts
    };
  };
  const homeHtmlCheck = checkHtmlClean(homeHtmlRes);
  const playHtmlCheck = checkHtmlClean(playHtmlRes);

  // =========================================================================
  // Shared Headless Chromium Session for Gate 14 (CSP), Gate 15 & Gate 16
  // =========================================================================
  const cspErrors = [];
  let pageExceptions = [];
  let cdpSession = null;
  let browserLaunchError = null;

  try {
    cdpSession = await launchCdpSession(resolverRules);
    cdpSession.on('Log.entryAdded', (params) => {
      const entry = params?.entry || {};
      const text = String(entry.text || '');
      if (
        entry.source === 'security' ||
        /content security policy|refused to load|refused to execute|cloudflareinsights/i.test(text)
      ) {
        cspErrors.push({ source: entry.source, level: entry.level, text });
      }
    });
    cdpSession.on('Runtime.consoleAPICalled', (params) => {
      if (params?.type === 'error') {
        const txt = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
        if (/content security policy|refused to load|refused to execute|cloudflareinsights/i.test(txt)) {
          cspErrors.push({ source: 'console.error', text: txt });
        }
      }
    });
    cdpSession.on('Runtime.exceptionThrown', (params) => {
      const desc =
        params?.exceptionDetails?.exception?.description ||
        params?.exceptionDetails?.text ||
        'uncaught_exception';
      pageExceptions.push(String(desc));
    });
  } catch (err) {
    browserLaunchError = String(err?.message || err);
  }

  // Gate 16a + Gate 14 CSP check on Stealth homepage, then authenticated /foundry-lab/ checks
  let stealthHomeRes = { ok: false, error: browserLaunchError || 'not_run' };
  let overflowRes = { ok: false, error: browserLaunchError || 'not_run', violations: [] };
  let memoryCardRes = { ok: false, error: browserLaunchError || 'not_run' };
  const worldChecks = [];
  const switchChecks = [];

  let foundryPasscode = null;
  let foundrySecretError = null;
  try {
    foundryPasscode = loadFoundryPasscode();
  } catch (err) {
    foundrySecretError = String(err?.message || err);
  }

  if (cdpSession) {
    try {
      // 16a: Stealth Homepage Integrity + COI + CSP check (UNAUTHENTICATED)
      await cdpSession.send('Page.navigate', { url: `${APEX_ORIGIN}/` });
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 150));
        const ready = await cdpSession.evalVal(
          'document.readyState === "complete" && Boolean(document.getElementById("flagship-kernels"))'
        );
        if (ready) break;
      }
      stealthHomeRes = await cdpSession.evalVal(`(() => {
        const html = document.documentElement ? document.documentElement.outerHTML : '';
        const cards = Array.from(document.querySelectorAll('#flagship-kernels article.card'));
        const ids = cards.map((c) => c.id);
        const playLinks = Array.from(document.querySelectorAll('a[href*="/play"]')).length;
        const foundryMentions = /foundry-lab/i.test(html);
        const coi = Boolean(window.crossOriginIsolated);
        return {
          ok: cards.length >= 3 && playLinks === 0 && !foundryMentions && coi,
          flagshipCardCount: cards.length,
          flagshipIds: ids,
          playLinks,
          foundryMentions,
          crossOriginIsolated: coi
        };
      })()`);

      // Authenticate CDP session for private /foundry-lab/ bench via origin-scoped HttpOnly cookie
      // (avoids leaking X-Wishsmith-Foundry-Key onto cross-origin packs.wishsmith.ai GLB fetches!)
      if (foundryPasscode) {
        await cdpSession.send('Network.enable');
        const secretObj = loadFoundrySecretObj();
        await cdpSession.send('Network.setCookie', {
          name: 'ws_foundry_auth',
          value: secretObj.sha256Hex,
          url: APEX_ORIGIN,
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'Strict'
        });
      }

      // Gate 15: Visit all 4 Flagship PS1/PS2 worlds on authenticated /foundry-lab/
      const waitWorldReady = async (expectedSlug, timeoutMs = 10000) => {
        const deadline = Date.now() + timeoutMs;
        let lastInfo = null;
        while (Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 150));
          try {
            const info = await cdpSession.evalVal(
              '(() => { try { return window.WishsmithPlayableDeck?.getActiveRendererInfo?.() || null; } catch { return null; } })()'
            );
            if (info) {
              lastInfo = info;
              const slugMatch = !expectedSlug || !info.slug || info.slug === expectedSlug;
              if (slugMatch && info.webgl2 === true && info.meshCount > 0 && info.framesRendered >= 3) {
                return info;
              }
            }
          } catch {
            // navigating
          }
        }
        return lastInfo;
      };

      if (foundryPasscode) {
        for (const slug of FLAGSHIP_SLUGS) {
          pageExceptions = [];
          await cdpSession.send('Page.navigate', { url: `${APEX_ORIGIN}/foundry-lab/?game=${encodeURIComponent(slug)}` });
          const info = await waitWorldReady(slug, 15000);
          const exceptions = [...pageExceptions];
          worldChecks.push({
            slug,
            webgl2: Boolean(info?.webgl2),
            meshCount: Number(info?.meshCount || 0),
            framesRendered: Number(info?.framesRendered || 0),
            exceptions,
            pass:
              info?.webgl2 === true &&
              Number(info?.meshCount || 0) > 0 &&
              Number(info?.framesRendered || 0) >= 3 &&
              exceptions.length === 0
          });
        }

        // Gate 15 (part 2): Virgin Canvas Sequential Switching across 3 Flagships on same page
        for (const slug of FLAGSHIP_SWITCH_SLUGS) {
          pageExceptions = [];
          const loadRes = await cdpSession.evalVal(
            `(async () => {
              if (!window.WishsmithPlayableDeck || typeof window.WishsmithPlayableDeck.loadWorld !== 'function') {
                return { ok: false, error: 'missing_loadWorld' };
              }
              await window.WishsmithPlayableDeck.loadWorld(${JSON.stringify(slug)});
              return { ok: true };
            })()`,
            true
          );
          const info = await waitWorldReady(slug, 8000);
          const exceptions = [...pageExceptions];
          switchChecks.push({
            slug,
            invoked: Boolean(loadRes?.ok),
            webgl2: Boolean(info?.webgl2),
            meshCount: Number(info?.meshCount || 0),
            framesRendered: Number(info?.framesRendered || 0),
            exceptions,
            pass:
              Boolean(loadRes?.ok) &&
              info?.webgl2 === true &&
              Number(info?.meshCount || 0) > 0 &&
              Number(info?.framesRendered || 0) >= 3 &&
              exceptions.length === 0
          });
        }

        // Gate 16b: Zero Button Overflow on authenticated voxel_frontier_ps2
        overflowRes = await cdpSession.evalVal(`(() => {
          const root = document.getElementById('playable-deck') || document.body;
          const buttons = Array.from(root.querySelectorAll('button'));
          const checked = [];
          const violations = [];
          for (const btn of buttons) {
            const rect = btn.getBoundingClientRect();
            const style = window.getComputedStyle(btn);
            if (style.display === 'none' || style.visibility === 'hidden' || rect.width <= 0 || rect.height <= 0) {
              continue;
            }
            const sw = Math.ceil(btn.scrollWidth);
            const cw = Math.ceil(btn.clientWidth);
            const rec = {
              id: btn.id || null,
              className: btn.className || null,
              text: (btn.textContent || '').trim().slice(0, 48),
              scrollWidth: sw,
              clientWidth: cw
            };
            checked.push(rec);
            if (sw > cw + 1) {
              violations.push(rec);
            }
          }
          return { ok: checked.length > 0 && violations.length === 0, checkedCount: checked.length, violations };
        })()`);

        // Gate 16c: PS2 Memory Card IndexedDB Save + .wsh Export/Import Roundtrip
        memoryCardRes = await cdpSession.evalVal(
          `(async () => {
            const mc = window.WishsmithPlayableDeck?.memoryCard;
            if (!mc) return { ok: false, error: 'missing_memoryCard' };
            await mc.saveCampaignState('slot_3', 'voxel_frontier_ps2', {
              stage: 2,
              bossesDefeated: 1,
              relicsEarned: 2,
              verifiedByGate16: true
            });
            const loaded = await mc.loadSlot('slot_3');
            const exp = await mc.exportWshMemoryCard('slot_3');
            const imp = await mc.importWshMemoryCard(exp.text);
            const npc = typeof mc.evaluateHubNpcDialogue === 'function'
              ? mc.evaluateHubNpcDialogue(loaded, 'warp_keeper', 'en')
              : null;
            await mc.clearSlot('slot_3');
            return {
              ok:
                Boolean(loaded?.campaigns?.voxel_frontier_ps2?.verifiedByGate16) &&
                Boolean(exp?.text && exp.text.length > 40) &&
                Boolean(exp?.sha256 && exp.sha256.length === 64) &&
                Boolean(imp) &&
                Boolean(npc?.line),
              sha256Prefix: String(exp?.sha256 || '').slice(0, 12),
              exportBytes: exp?.text ? exp.text.length : 0,
              npcLinePreview: npc?.line ? String(npc.line).slice(0, 64) : null
            };
          })()`,
          true
        );
      } else {
        overflowRes = { ok: false, error: foundrySecretError || 'missing_passcode', violations: [] };
        memoryCardRes = { ok: false, error: foundrySecretError || 'missing_passcode' };
      }
    } finally {
      await cdpSession.close();
    }
  }

  // Push Gate 14
  const gate14Pass =
    homeHtmlCheck.status === 200 &&
    playHtmlCheck.status === 401 &&
    homeHtmlCheck.hasNoTransform &&
    playHtmlCheck.hasNoTransform &&
    homeHtmlCheck.beaconHits === 0 &&
    playHtmlCheck.beaconHits === 0 &&
    homeHtmlCheck.thirdPartyScripts.length === 0 &&
    playHtmlCheck.thirdPartyScripts.length === 0 &&
    !browserLaunchError &&
    cspErrors.length === 0;
  gates.push({
    gate: 14,
    name: 'Zero Cloudflare Beacon / Zero CSP Error Gate',
    pass: gate14Pass,
    details: {
      home: homeHtmlCheck,
      play: playHtmlCheck,
      browserLaunchError,
      cspErrors
    }
  });

  // Push Gate 15
  const gate15Pass =
    !browserLaunchError &&
    !foundrySecretError &&
    worldChecks.length === FLAGSHIP_SLUGS.length &&
    worldChecks.every((w) => w.pass) &&
    switchChecks.length === FLAGSHIP_SWITCH_SLUGS.length &&
    switchChecks.every((s) => s.pass);
  gates.push({
    gate: 15,
    name: 'True 3D WebGL2 Active & Virgin Canvas Switch Gate (4 Flagship Kernels)',
    pass: gate15Pass,
    details: {
      browserLaunchError,
      foundrySecretError,
      worldsPassed: worldChecks.filter((w) => w.pass).length,
      worldsTotal: FLAGSHIP_SLUGS.length,
      worldChecks,
      switchChecks
    }
  });

  // Push Gate 16
  const gate16Pass = Boolean(stealthHomeRes?.ok) && Boolean(overflowRes?.ok) && Boolean(memoryCardRes?.ok);
  gates.push({
    gate: 16,
    name: 'Stealth Home Integrity, Zero Button Overflow & PS2 Memory Card Gate',
    pass: gate16Pass,
    details: {
      stealthHome: stealthHomeRes,
      buttonOverflow: overflowRes,
      memoryCard: memoryCardRes
    }
  });

  // =========================================================================
  // Gate 17: Bundle, 126-Rule SPDX & HTTP-206 3D Asset + Rapier3D WASM Streaming Gate
  // =========================================================================
  const audit = await runPublicBundleAudit();
  const auditPass =
    audit.ok &&
    audit.totalBytes < 5_000_000 &&
    audit.spdx?.ok === true &&
    Number(audit.spdx?.rulesEnforced || 0) >= 126 &&
    (audit.violations || []).length === 0;

  const probeRange206 = async (url) => {
    try {
      const res = await httpsRequestBuffer(url, {
        Origin: APEX_ORIGIN,
        Range: 'bytes=0-63'
      });
      const acao = String(res.headers?.['access-control-allow-origin'] || '');
      const cr = String(res.headers?.['content-range'] || '');
      return {
        url,
        status: res.status,
        acao,
        contentRange: cr,
        bytes: res.bytes,
        pass: res.status === 206 && acao === APEX_ORIGIN && /^bytes 0-63\/\d+$/i.test(cr)
      };
    } catch (err) {
      return { url, status: 0, pass: false, error: String(err?.message || err) };
    }
  };

  const firstGlbUrl = [...discoveredGlbUrls].sort()[0] || null;
  const glbProbe = firstGlbUrl
    ? await probeRange206(firstGlbUrl)
    : { url: null, pass: false, error: 'No .glb URL found in packs_catalog.json or games/*/pack.json' };
  const pckProbe = await probeRange206(`${PACKS_ORIGIN}/godot4/bramble_isles_harbor.pck`);
  const rapierWasmProbe = await probeRange206(`${PACKS_ORIGIN}/vendor/rapier3d_bg.wasm`);

  gates.push({
    gate: 17,
    name: 'Bundle, 126-Rule SPDX & HTTP-206 3D Asset + Rapier3D WASM Streaming Gate',
    pass: auditPass && glbProbe.pass && pckProbe.pass && rapierWasmProbe.pass,
    details: {
      bundleOk: auditPass,
      totalBytes: audit.totalBytes,
      indexHtmlBytes: audit.indexHtmlBytes,
      spdxRules: audit.spdx?.rulesEnforced,
      spdxOk: audit.spdx?.ok,
      violations: audit.violations,
      glbRange206: glbProbe,
      godotPckRange206: pckProbe,
      rapierWasmRange206: rapierWasmProbe
    }
  });

  // =========================================================================
  // Gate 18: Daemon & Email DNS Continuity Gate
  // =========================================================================
  const foremanProcs = findForemanDaemons();
  const h18080 = await httpGetLocal('http://127.0.0.1:18080/health');
  const h8090 = await httpGetLocal('http://127.0.0.1:8090/health');
  let dnsOk = false;
  let dnsDetails = {};
  if (fs.existsSync(PRE_SNAPSHOT_PATH)) {
    const pre = JSON.parse(fs.readFileSync(PRE_SNAPSHOT_PATH, 'utf8'));
    let postRecords = null;
    let liveQueried = false;
    const auth = resolveCloudflareAuth();
    if (auth && pre.zoneId) {
      try {
        const liveAll = await fetchAllDnsRecords(auth.token, pre.zoneId);
        postRecords = normalizeEmailDnsRecords(liveAll);
        liveQueried = true;
      } catch (err) {
        dnsDetails.liveError = String(err?.message || err);
      }
    }
    if (!postRecords && fs.existsSync(POST_SNAPSHOT_PATH)) {
      postRecords = JSON.parse(fs.readFileSync(POST_SNAPSHOT_PATH, 'utf8')).records;
    }
    const byteIdentical = postRecords !== null && JSON.stringify(pre.records) === JSON.stringify(postRecords);
    const hasFive = pre.records.length === 5 && postRecords?.length === 5;
    dnsOk = byteIdentical && hasFive;
    dnsDetails = {
      ...dnsDetails,
      liveQueried,
      byteIdentical,
      preCount: pre.records.length,
      postCount: postRecords ? postRecords.length : 0
    };
  } else {
    dnsDetails = { error: 'Missing logs/cloudflare_email_dns_pre_snapshot.json' };
  }

  gates.push({
    gate: 18,
    name: 'Daemon & Email DNS Continuity Gate',
    pass: foremanProcs.length > 0 && h18080.ok && h8090.ok && dnsOk,
    details: {
      foremanPids: foremanProcs.map((p) => p.ProcessId),
      llama18080: h18080.status,
      router8090: h8090.status,
      emailDns: dnsDetails
    }
  });

  // =========================================================================
  // Gate 19 (Showcase Gate 7): Brand Knowledge Graph JSON-LD, Social Card & Personal-Name Scrub Gate
  // =========================================================================
  const siteCfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public_portal', 'site_config.json'), 'utf8'));
  const expectedEntityName = `${siteCfg.legalName}${siteCfg.floridaSunbizActive && siteCfg.entitySuffix ? ' ' + siteCfg.entitySuffix.trim() : ''}`.trim();
  const expectedCopyright = `Copyright (c) 2026 ${expectedEntityName}`;
  const personalNameRx = new RegExp('\\b' + ['Nat', 'han'].join('') + '\\b|\\b' + ['Chan', 'dler'].join('') + '\\b', 'i');

  const extractMeta = (html, attr, key) => {
    const rx = new RegExp(`<meta\\b[^>]*\\b${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*\\bcontent=["']([^"']*)["'][^>]*>`, 'i');
    const rxRev = new RegExp(`<meta\\b[^>]*\\bcontent=["']([^"']*)["'][^>]*\\b${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i');
    const m = html.match(rx) || html.match(rxRev);
    return m ? m[1] : null;
  };

  const inspectJsonLdAndSocial = (label, html, expectedUrl) => {
    const errors = [];
    const blocks = [...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    if (blocks.length === 0) errors.push(`${label}: missing <script type="application/ld+json">`);
    let org = null;
    let website = null;
    let videoGames = [];
    for (const b of blocks) {
      try {
        const parsed = JSON.parse(b[1]);
        if (parsed['@context'] !== 'https://schema.org') {
          errors.push(`${label}: unexpected @context ${parsed['@context']}`);
        }
        const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
        for (const node of graph) {
          if (node['@type'] === 'Organization') org = node;
          if (node['@type'] === 'WebSite') website = node;
          if (node['@type'] === 'ItemList' && Array.isArray(node.itemListElement)) {
            for (const li of node.itemListElement) {
              if (li?.item?.['@type'] === 'VideoGame') videoGames.push(li.item);
            }
          }
          if (node['@type'] === 'VideoGame') videoGames.push(node);
        }
      } catch (err) {
        errors.push(`${label}: invalid JSON-LD (${err?.message || err})`);
      }
    }
    if (!org) errors.push(`${label}: missing Organization JSON-LD node`);
    else {
      if (org.name !== (siteCfg.brandName || expectedEntityName)) errors.push(`${label}: Organization.name mismatch`);
      if (org.legalName !== expectedEntityName) errors.push(`${label}: Organization.legalName mismatch`);
      if (org.email !== siteCfg.contacts?.support) errors.push(`${label}: Organization.email mismatch`);
      if (!org.logo || !org.logo.startsWith(`${PACKS_ORIGIN}/brand/`)) errors.push(`${label}: Organization.logo invalid (${org.logo})`);
      if ('founder' in org || 'address' in org) errors.push(`${label}: Organization must not contain founder or address`);
    }
    if (!website) errors.push(`${label}: missing WebSite JSON-LD node`);
    if (videoGames.length < 3) errors.push(`${label}: expected >= 3 VideoGame JSON-LD entries, found ${videoGames.length}`);
    for (const vg of videoGames) {
      if (vg.isAccessibleForFree !== true || String(vg.offers?.price) !== '0' || vg.offers?.priceCurrency !== 'USD') {
        errors.push(`${label}: VideoGame ${vg.name} missing free USD Offer`);
      }
    }

    const ogType = extractMeta(html, 'property', 'og:type');
    const ogSiteName = extractMeta(html, 'property', 'og:site_name');
    const ogTitle = extractMeta(html, 'property', 'og:title');
    const ogDesc = extractMeta(html, 'property', 'og:description');
    const ogUrl = extractMeta(html, 'property', 'og:url');
    const ogImage = extractMeta(html, 'property', 'og:image');
    const ogImgW = extractMeta(html, 'property', 'og:image:width');
    const ogImgH = extractMeta(html, 'property', 'og:image:height');
    const twitterCard = extractMeta(html, 'name', 'twitter:card');

    if (ogType !== 'website') errors.push(`${label}: og:type !== website (${ogType})`);
    if (!ogSiteName) errors.push(`${label}: missing og:site_name`);
    if (!ogTitle) errors.push(`${label}: missing og:title`);
    if (!ogDesc) errors.push(`${label}: missing og:description`);
    if (ogUrl !== expectedUrl) errors.push(`${label}: og:url mismatch (${ogUrl} !== ${expectedUrl})`);
    if (ogImage !== `${PACKS_ORIGIN}/social/og_showcase_1200x630.png`) errors.push(`${label}: og:image mismatch (${ogImage})`);
    if (ogImgW !== '1200' || ogImgH !== '630') errors.push(`${label}: og:image dimensions meta mismatch (${ogImgW}x${ogImgH})`);
    if (twitterCard !== 'summary_large_image') errors.push(`${label}: twitter:card !== summary_large_image (${twitterCard})`);

    return {
      ok: errors.length === 0,
      orgLogo: org?.logo || null,
      ogImage,
      videoGameCount: videoGames.length,
      errors
    };
  };

  const homeKgCheck = inspectJsonLdAndSocial('home', homeHtmlRes.body || '', `${APEX_ORIGIN}/`);

  // Verify live 1200x630 og:image (< 280 KB) and 512x512 Organization logo on R2.
  let ogImageCheck = { ok: false, url: homeKgCheck.ogImage };
  if (homeKgCheck.ogImage) {
    try {
      const r = await httpsRequestBuffer(homeKgCheck.ogImage);
      const ct = String(r.headers?.['content-type'] || '');
      const dec = r.status === 200 ? decodePngRgba(r.buf) : null;
      ogImageCheck = {
        url: homeKgCheck.ogImage,
        status: r.status,
        contentType: ct,
        bytes: r.bytes,
        width: dec?.width || 0,
        height: dec?.height || 0,
        ok:
          r.status === 200 &&
          /image\/png/i.test(ct) &&
          dec?.width === 1200 &&
          dec?.height === 630 &&
          r.bytes > 8_000 &&
          r.bytes < 280_000
      };
    } catch (err) {
      ogImageCheck = { ok: false, url: homeKgCheck.ogImage, error: String(err?.message || err) };
    }
  }

  let brandLogoCheck = { ok: false, url: homeKgCheck.orgLogo };
  if (homeKgCheck.orgLogo) {
    try {
      const r = await httpsRequestBuffer(homeKgCheck.orgLogo);
      const ct = String(r.headers?.['content-type'] || '');
      const dec = r.status === 200 ? decodePngRgba(r.buf) : null;
      brandLogoCheck = {
        url: homeKgCheck.orgLogo,
        status: r.status,
        contentType: ct,
        bytes: r.bytes,
        width: dec?.width || 0,
        height: dec?.height || 0,
        ok: r.status === 200 && /image\/png/i.test(ct) && dec?.width === 512 && dec?.height === 512
      };
    } catch (err) {
      brandLogoCheck = { ok: false, url: homeKgCheck.orgLogo, error: String(err?.message || err) };
    }
  }

  // Personal-name scrub check across live HTML, referenced client JS/CSS, PROVENANCE.json, and live R2 packs.
  const personalNameLeaks = [];
  const copyrightMismatches = [];
  const scanLiveText = (label, text) => {
    if (personalNameRx.test(text || '')) {
      personalNameLeaks.push(label);
    }
  };
  scanLiveText(`${APEX_ORIGIN}/`, homeHtmlRes.body || '');
  scanLiveText(`${APEX_ORIGIN}/play/`, playHtmlRes.body || '');

  const extraPublicPaths = ['/curriculum/', '/compliance/', '/disclosures/', '/disclosures/PROVENANCE.json'];
  const assetPaths = new Set();
  for (const htmlBody of [homeHtmlRes.body || '', playHtmlRes.body || '']) {
    for (const m of htmlBody.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/gi)) {
      assetPaths.add(m[1]);
    }
  }
  // Include relative play ES modules imported by arcade_worlds.js
  for (const relPlay of [
    '/assets/play/showcase_3d_engine.js',
    '/assets/play/worlds_pack_a.js',
    '/assets/play/worlds_pack_b.js'
  ]) {
    assetPaths.add(relPlay);
  }

  let scannedResources = 2;
  for (const p of [...extraPublicPaths, ...assetPaths]) {
    const fullUrl = `${APEX_ORIGIN}${p}`;
    try {
      const r = await httpsRequestBuffer(fullUrl);
      scannedResources += 1;
      if (r.status === 200) scanLiveText(fullUrl, r.body);
    } catch (err) {
      personalNameLeaks.push(`fetch_error:${fullUrl}:${err?.message || err}`);
    }
  }

  for (const r2JsonUrl of [
    `${PACKS_ORIGIN}/packs_catalog.json`,
    `${PACKS_ORIGIN}/packs_health.json`,
    ...SHOWCASE_SLUGS.map((s) => `${PACKS_ORIGIN}/games/${encodeURIComponent(s)}/pack.json`)
  ]) {
    try {
      const r = await httpsRequestBuffer(r2JsonUrl);
      scannedResources += 1;
      if (r.status !== 200) {
        personalNameLeaks.push(`http_${r.status}:${r2JsonUrl}`);
        continue;
      }
      scanLiveText(r2JsonUrl, r.body);
      if (/\/pack\.json$/i.test(r2JsonUrl)) {
        const parsed = JSON.parse(r.body);
        if (parsed.copyright !== expectedCopyright) {
          copyrightMismatches.push({ url: r2JsonUrl, actual: parsed.copyright, expected: expectedCopyright });
        }
      }
    } catch (err) {
      personalNameLeaks.push(`fetch_error:${r2JsonUrl}:${err?.message || err}`);
    }
  }

  const gate19Pass =
    homeKgCheck.ok &&
    ogImageCheck.ok &&
    brandLogoCheck.ok &&
    personalNameLeaks.length === 0 &&
    copyrightMismatches.length === 0;

  gates.push({
    gate: 19,
    name: 'Showcase Gate 7: Brand Knowledge Graph JSON-LD, Social Card & Personal-Name Scrub Gate',
    pass: gate19Pass,
    details: {
      home: homeKgCheck,
      ogImage: ogImageCheck,
      brandLogo: brandLogoCheck,
      scannedResources,
      personalNameLeaks,
      copyrightMismatches
    }
  });

  // =========================================================================
  // Gate 20: True Stealth Passcode Gate & Zero-Leak Foundry Lock Gate
  // =========================================================================
  let foundryUnauthRes = { status: 0, headers: {}, body: '' };
  let foundryAuthRes = { status: 0, headers: {}, body: '' };
  let sitemapRes = { status: 0, headers: {}, body: '' };
  try {
    foundryUnauthRes = await httpsRequestBuffer(`${APEX_ORIGIN}/foundry-lab/`, chromeHeaders);
  } catch (err) {
    foundryUnauthRes.error = String(err?.message || err);
  }
  try {
    sitemapRes = await httpsRequestBuffer(`${APEX_ORIGIN}/sitemap.xml`, chromeHeaders);
  } catch (err) {
    sitemapRes.error = String(err?.message || err);
  }
  if (foundryPasscode) {
    try {
      foundryAuthRes = await httpsRequestBuffer(`${APEX_ORIGIN}/foundry-lab/`, {
        ...chromeHeaders,
        'X-Wishsmith-Foundry-Key': foundryPasscode
      });
    } catch (err) {
      foundryAuthRes.error = String(err?.message || err);
    }
  }

  const leakedJsRx = /arcade_worlds\.js|voxel_survival_kernel\.js|corridor_platformer_kernel\.js|aero_flight_kernel\.js|\/assets\/play\/console\.js/i;
  const checkRobots = (hdrs) => {
    const v = String(hdrs?.['x-robots-tag'] || '').toLowerCase();
    return v.includes('noindex') && v.includes('nofollow') && v.includes('noarchive');
  };
  const foundryUnauthOk =
    foundryUnauthRes.status === 401 &&
    checkRobots(foundryUnauthRes.headers) &&
    /no-store/i.test(String(foundryUnauthRes.headers?.['cache-control'] || '')) &&
    /no-transform/i.test(String(foundryUnauthRes.headers?.['cache-control'] || '')) &&
    !leakedJsRx.test(foundryUnauthRes.body || '');
  const playUnauthOk =
    playHtmlRes.status === 401 &&
    checkRobots(playHtmlRes.headers) &&
    !leakedJsRx.test(playHtmlRes.body || '');
  const homeZeroLeaks =
    !/foundry-lab/i.test(homeHtmlRes.body || '') &&
    !/\/play\/\?game=/i.test(homeHtmlRes.body || '');
  const sitemapZeroLeaks =
    sitemapRes.status === 200 &&
    !/foundry-lab/i.test(sitemapRes.body || '') &&
    !/\/play\//i.test(sitemapRes.body || '');
  const foundryAuthOk =
    Boolean(foundryPasscode) &&
    foundryAuthRes.status === 200 &&
    checkRobots(foundryAuthRes.headers) &&
    /playable-deck/i.test(foundryAuthRes.body || '') &&
    /arcade_worlds\.js/i.test(foundryAuthRes.body || '');

  gates.push({
    gate: 20,
    name: 'True Stealth Passcode Gate & Zero-Leak Foundry Lock Gate',
    pass: foundryUnauthOk && playUnauthOk && homeZeroLeaks && sitemapZeroLeaks && foundryAuthOk,
    details: {
      foundryUnauthStatus: foundryUnauthRes.status,
      foundryUnauthOk,
      playUnauthStatus: playHtmlRes.status,
      playUnauthOk,
      homeZeroLeaks,
      sitemapStatus: sitemapRes.status,
      sitemapZeroLeaks,
      foundryAuthStatus: foundryAuthRes.status,
      foundryAuthOk
    }
  });

  const passedCount = gates.filter((g) => g.pass).length;
  const summary = {
    verifiedAt: new Date().toISOString(),
    passed: passedCount,
    total: gates.length,
    allPassed: passedCount === gates.length && gates.length === 20,
    gates
  };

  console.log(JSON.stringify(summary, null, 2));
  if (!summary.allPassed) {
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main().catch((err) => {
    console.error(err && err.stack ? err.stack : String(err));
    process.exit(1);
  });
}
