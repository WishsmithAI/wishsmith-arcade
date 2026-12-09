/* SPDX-License-Identifier: MIT OR Apache-2.0
 * Copyright (c) 2026 Wishsmith AI
 * Cloudflare Pages Function: /s/[[code]] -> crawler-visible OG meta card + instant redirect
 * to /games/gXX/?r=<code>. Zero personal names, zero trademarks, zero PII logging.
 */
import { ERAS, GAMES_CATALOG, decodeBitpackCode } from '../../workers/og_card_resvg.mjs';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildShareHtml(rawCode) {
  const cleanCode = String(rawCode || '').trim();
  const decoded = decodeBitpackCode(cleanCode);
  const game = GAMES_CATALOG[(decoded && decoded.gameIndex) || 0] || GAMES_CATALOG[0];
  const era = ERAS[(decoded && decoded.eraIndex) != null ? decoded.eraIndex : game.era] || ERAS[0];
  const stage = (decoded && decoded.stage) || 1;
  const seed = (decoded && decoded.seed) || 0;
  const safeCode = decoded ? decoded.code : 'WISHSMITH';

  const targetPath = `/games/${game.code}/?r=${encodeURIComponent(safeCode)}`;
  const ogImageUrl = `https://wishsmith.ai/og/${encodeURIComponent(safeCode)}.png`;
  const canonicalUrl = `https://wishsmith.ai/s/${encodeURIComponent(safeCode)}`;
  const accessSummary = game.free
    ? 'Free Forever full game'
    : 'Stage 1 Free Forever, full campaign in All-Access Pass';
  const title = `${game.title} — ${era.label} | Wishsmith Arcade`;
  const description = `Play Stage ${stage} (Seed #${seed}) in ${era.name}. ${accessSummary}. WSH1 PQC Verified.`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Wishsmith Arcade">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">
  <meta http-equiv="refresh" content="0;url=${escapeHtml(targetPath)}">
  <script>window.location.replace(${JSON.stringify(targetPath)});</script>
</head>
<body style="background:#0e1220;color:#eef2ff;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0">
  <main style="text-align:center;max-width:480px;padding:24px">
    <h1 style="font-size:1.25rem;margin:0 0 8px">${escapeHtml(game.title)}</h1>
    <p style="opacity:.85;margin:0 0 16px">${escapeHtml(description)}</p>
    <a href="${escapeHtml(targetPath)}" style="color:#6ee7f9">Launch Cartridge &rarr;</a>
  </main>
</body>
</html>`;
}

export async function onRequestGet(context) {
  const rawParam = Array.isArray(context.params.code)
    ? context.params.code.join('/')
    : String(context.params.code || '');
  const html = buildShareHtml(rawParam);
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
