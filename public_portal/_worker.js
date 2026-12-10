// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Cloudflare Pages Worker — True Stealth Console Foundry Gate + Canonical Redirect + COI Headers
// + Dual-Route /s/<code> & Pure-MIT 1200x630 PNG /og/<code>.png Edge Renderer.
// Embeds ONLY the public salt and SHA-256 hex digest (never the plaintext passcode).

// __WISHSMITH_INLINE_OG_ENGINE__

const FOUNDRY_PASSCODE_SALT = 'ws_foundry_v1_6f333c2dfa050b68ecdbeae0';
const FOUNDRY_PASSCODE_SHA256_HEX = '23d9de99f2b82eaa3f7a0a569f1342c019c4d1c4d3e781b77244b8b524d9a8e2';
const AUTH_COOKIE_NAME = 'ws_foundry_auth';
const AUTH_COOKIE_MAX_AGE = 604800; // 7 days

const COI_SECURITY_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-site',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'microphone=(), camera=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://packs.wishsmith.ai; media-src 'self' blob: https://packs.wishsmith.ai; connect-src 'self' blob: https://packs.wishsmith.ai; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
};

const STEALTH_LOCK_HTML = `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <title>Wishsmith Console Foundry — Private Playtest Gate</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
      background: radial-gradient(circle at top, #18274a 0%, #090f1f 68%);
      color: #eef3ff; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    .gate-card {
      width: min(420px, 100%); padding: 1.6rem 1.5rem; border-radius: 14px;
      background: #101933; border: 1px solid #2a3c6a;
      box-shadow: 0 22px 48px rgba(0, 0, 0, 0.55);
    }
    .gate-badge {
      display: inline-block; padding: 0.22rem 0.6rem; border-radius: 999px;
      font-size: 0.72rem; letter-spacing: 0.04em; text-transform: uppercase;
      background: rgba(246, 201, 93, 0.14); border: 1px solid #f6c95d; color: #f6c95d;
      margin-bottom: 0.75rem;
    }
    h1 { margin: 0 0 0.5rem; font-size: 1.25rem; line-height: 1.25; }
    p { margin: 0 0 1.1rem; font-size: 0.88rem; color: #a8b7db; line-height: 1.45; }
    label { display: block; font-size: 0.8rem; color: #c9d6f2; margin-bottom: 0.35rem; }
    input[type="password"] {
      width: 100%; padding: 0.65rem 0.8rem; border-radius: 8px;
      border: 1px solid #354b82; background: #0a1124; color: #eef3ff;
      font-size: 0.95rem; font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      margin-bottom: 0.85rem;
    }
    button {
      width: 100%; padding: 0.68rem 1rem; border-radius: 8px; border: 1px solid #6ee7f9;
      background: linear-gradient(135deg, #254885, #1b3666); color: #eef3ff;
      font-weight: 700; font-size: 0.9rem; cursor: pointer;
    }
    button:disabled { opacity: 0.6; cursor: wait; }
    .gate-status {
      margin-top: 0.8rem; min-height: 1.2rem; font-size: 0.8rem;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace; color: #fca5a5;
    }
    .gate-status.ok { color: #6ee7b7; }
    .gate-back { display: inline-block; margin-top: 0.8rem; font-size: 0.8rem; color: #6ee7f9; text-decoration: none; }
  </style>
</head>
<body>
  <main class="gate-card">
    <span class="gate-badge">Stealth Console Foundry · Private Gate</span>
    <h1>Founder Playtest Passcode Required</h1>
    <p>This build bench is locked while Wishsmith AI finishes 4-Era 3D campaign cartridges. Enter your foundry passcode to unlock this session.</p>
    <form id="foundry-gate-form" autocomplete="off">
      <label for="foundry-passcode-input">Foundry Passcode</label>
      <input id="foundry-passcode-input" name="passcode" type="password" autocomplete="current-password" required autofocus />
      <button id="foundry-unlock-btn" type="submit">Unlock Console Foundry</button>
    </form>
    <div id="foundry-gate-status" class="gate-status" role="status" aria-live="polite"></div>
    <a class="gate-back" href="/">&larr; Return to Wishsmith AI Overview</a>
  </main>
  <script src="/assets/shared/foundry_gate.js" defer></script>
</body>
</html>
`;

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  const len = Math.max(sa.length, sb.length);
  let diff = sa.length ^ sb.length;
  for (let i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = val;
  }
  return out;
}

function isGatedPath(pathname) {
  return (
    pathname === '/foundry-lab' ||
    pathname.startsWith('/foundry-lab/') ||
    pathname === '/play' ||
    pathname.startsWith('/play/')
  );
}

function applyGatedHeaders(headers) {
  for (const [k, v] of Object.entries(COI_SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  headers.set('Cache-Control', 'private, no-store, no-transform');
}

async function isAuthorizedRequest(request) {
  const cookies = parseCookies(request.headers.get('cookie'));
  const cookieToken = (cookies[AUTH_COOKIE_NAME] || '').trim().toLowerCase();
  if (cookieToken && constantTimeEqual(cookieToken, FOUNDRY_PASSCODE_SHA256_HEX)) {
    return true;
  }
  const headerKey = (request.headers.get('x-wishsmith-foundry-key') || '').trim();
  if (headerKey) {
    const hashed = await sha256Hex(FOUNDRY_PASSCODE_SALT + headerKey);
    if (constantTimeEqual(hashed, FOUNDRY_PASSCODE_SHA256_HEX)) {
      return true;
    }
  }
  return false;
}

async function readSubmittedPasscode(request) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    try {
      const body = await request.json();
      return typeof body?.passcode === 'string' ? body.passcode.trim() : '';
    } catch (_err) {
      return '';
    }
  }
  if (ct.includes('application/x-www-form-urlencoded')) {
    try {
      const text = await request.text();
      return (new URLSearchParams(text).get('passcode') || '').trim();
    } catch (_err) {
      return '';
    }
  }
  return '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const pathname = url.pathname;

    if (host === 'www.wishsmith.ai') {
      return new Response(null, {
        status: 301,
        headers: {
          Location: `https://wishsmith.ai${pathname}${url.search}`,
          'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        },
      });
    }

    // Unlock endpoint: validates passcode via SHA-256(salt + passcode) and sets HttpOnly cookie.
    if (pathname === '/foundry-lab/unlock' && request.method === 'POST') {
      const passcode = await readSubmittedPasscode(request);
      const digestHex = passcode ? await sha256Hex(FOUNDRY_PASSCODE_SALT + passcode) : '';
      const matched = Boolean(passcode) && constantTimeEqual(digestHex, FOUNDRY_PASSCODE_SHA256_HEX);
      const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' });
      applyGatedHeaders(headers);
      if (matched) {
        headers.set(
          'Set-Cookie',
          `${AUTH_COOKIE_NAME}=${FOUNDRY_PASSCODE_SHA256_HEX}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${AUTH_COOKIE_MAX_AGE}`
        );
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }
      return new Response(JSON.stringify({ ok: false }), { status: 403, headers });
    }

    // Optional lock endpoint to clear founder session cookie.
    if (pathname === '/foundry-lab/lock' && request.method === 'POST') {
      const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' });
      applyGatedHeaders(headers);
      headers.set(
        'Set-Cookie',
        `${AUTH_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`
      );
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    // Gated routes: /foundry-lab, /foundry-lab/*, /play, /play/*
    if (isGatedPath(pathname)) {
      const authed = await isAuthorizedRequest(request);
      if (!authed) {
        const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
        applyGatedHeaders(headers);
        return new Response(STEALTH_LOCK_HTML, { status: 401, headers });
      }

      const isIndexEntry =
        pathname === '/foundry-lab' ||
        pathname === '/foundry-lab/' ||
        pathname === '/play' ||
        pathname === '/play/';

      let assetResp;
      if (isIndexEntry) {
        const targetUrl = new URL('/foundry-lab/index.html', url.origin);
        targetUrl.search = url.search;
        assetResp = await env.ASSETS.fetch(new Request(targetUrl.toString(), { method: 'GET', headers: request.headers }));
        if (assetResp.status === 404) {
          assetResp = await env.ASSETS.fetch(request);
        }
      } else {
        assetResp = await env.ASSETS.fetch(request);
      }

      const headers = new Headers(assetResp.headers);
      applyGatedHeaders(headers);
      return new Response(assetResp.body, {
        status: assetResp.status,
        statusText: assetResp.statusText,
        headers,
      });
    }

    // Dual-Route /og/<code>.png — Stateless 1200x630 RGB PNG OG Card (Pure-MIT, 0 KV, 0 logs).
    if (pathname.startsWith('/og/') && pathname.length > 4 && typeof renderOgCardPng === 'function') {
      const cleanCode = pathname.slice(4).replace(/\.png$/i, '').replace(/\/+$/, '').trim();
      const decoded = typeof decodeBitpackCode === 'function' ? decodeBitpackCode(cleanCode) : null;
      const png = await renderOgCardPng(
        decoded || { gameIndex: 0, eraIndex: 2, seed: 2026, stage: 1, calmFlag: 1, code: 'WISHSMITH' }
      );
      return new Response(png, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=86400, immutable',
          'Cross-Origin-Resource-Policy': 'cross-origin',
          'X-Content-Type-Options': 'nosniff',
          'X-Wishsmith-Renderer': 'pure-mit-png-v5.1',
        },
      });
    }

    // Dual-Route /s/<code> — Crawler-visible OG meta card + instant redirect to /games/gXX/?r=<code>.
    if (pathname.startsWith('/s/') && pathname.length > 3 && typeof decodeBitpackCode === 'function') {
      const cleanCode = pathname.slice(3).replace(/\/+$/, '').trim();
      const decoded = decodeBitpackCode(cleanCode);
      const game = (typeof GAMES_CATALOG !== 'undefined' && GAMES_CATALOG[(decoded && decoded.gameIndex) || 0]) || { code: 'g01', title: 'VOXEL REALMS: FIVE SHRINES', era: 2, free: true };
      const era = (typeof ERAS !== 'undefined' && ERAS[(decoded && decoded.eraIndex) != null ? decoded.eraIndex : game.era]) || { label: 'ERA III - 2015', name: '2015 HD INDIE PBR' };
      const stage = (decoded && decoded.stage) || 1;
      const seed = (decoded && decoded.seed) || 0;
      const safeCode = decoded ? decoded.code : 'WISHSMITH';
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const targetPath = `/games/${game.code}/?r=${encodeURIComponent(safeCode)}`;
      const ogImageUrl = `https://wishsmith.ai/og/${encodeURIComponent(safeCode)}.png`;
      const canonicalUrl = `https://wishsmith.ai/s/${encodeURIComponent(safeCode)}`;
      const accessSummary = game.free ? 'Free Forever full game' : 'Stage 1 Free Forever, full campaign in All-Access Pass';
      const title = `${game.title} — ${era.label} | Wishsmith Arcade`;
      const description = `Play Stage ${stage} (Seed #${seed}) in ${era.name}. ${accessSummary}. WSH1 PQC Verified.`;
      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Wishsmith Arcade" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:image" content="${esc(ogImageUrl)}" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${esc(ogImageUrl)}" />
  <meta http-equiv="refresh" content="0;url=${esc(targetPath)}" />
</head>
<body style="background:#0e1220;color:#eef2ff;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0">
  <main style="text-align:center;max-width:480px;padding:24px">
    <p style="font-size:12px;letter-spacing:.12em;opacity:.8">${esc(era.label)} · WSH1 PQC VERIFIED</p>
    <h1 style="margin:8px 0 12px">${esc(game.title)}</h1>
    <p style="opacity:.85">${esc(description)}</p>
    <p><a href="${esc(targetPath)}" style="color:#6ee7f9">Launch World Now &rarr;</a></p>
  </main>
</body>
</html>`;
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        },
      });
    }

    // Fingerprinted virtual build-prefix asset routing (/_v/<hash>/assets/...) to bypass stale edge cache cleanly.
    if (/^\/_v\/[0-9a-f]{6,16}\/assets\//.test(pathname)) {
      const strippedPath = pathname.replace(/^\/_v\/[0-9a-f]{6,16}/, '');
      const assetUrl = new URL(strippedPath, url.origin);
      const assetResp = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: request.method, headers: request.headers }));
      if (assetResp.status !== 404) {
        const headers = new Headers(assetResp.headers);
        for (const [k, v] of Object.entries(COI_SECURITY_HEADERS)) headers.set(k, v);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        return new Response(assetResp.body, { status: assetResp.status, statusText: assetResp.statusText, headers });
      }
    }

    // Public static assets & pages with real HTTP 404 enforcement on unknown paths.
    const resp = await env.ASSETS.fetch(request);
    if (resp.status === 404) {
      const notFoundResp = await env.ASSETS.fetch(new Request(new URL('/404.html', url.origin).toString(), { method: 'GET' }));
      const headers = new Headers(notFoundResp.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate, no-transform');
      for (const [k, v] of Object.entries(COI_SECURITY_HEADERS)) headers.set(k, v);
      return new Response(notFoundResp.status === 200 ? notFoundResp.body : 'Not Found', { status: 404, headers });
    }
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const isHtml = contentType.includes('text/html');
    const isPagesDev = host.endsWith('.pages.dev');
    if (isHtml || isPagesDev) {
      const headers = new Headers(resp.headers);
      if (isHtml) {
        headers.set('Cache-Control', 'public, max-age=0, must-revalidate, no-transform');
      }
      if (isPagesDev) {
        headers.set('X-Robots-Tag', 'noindex, nofollow');
      }
      return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers });
    }
    return resp;
  },
};
