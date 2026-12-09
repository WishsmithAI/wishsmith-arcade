/* SPDX-License-Identifier: MIT OR Apache-2.0
 * Copyright (c) 2026 Wishsmith AI
 * Cloudflare Pages Function: /og/[[code]] -> stateless 1200x630 RGB PNG OG Card.
 * Zero KV, zero logs, zero MPL-2.0 dependencies.
 */
import { decodeBitpackCode, renderOgCardPng } from '../../workers/og_card_resvg.mjs';

export async function onRequestGet(context) {
  const rawParam = Array.isArray(context.params.code)
    ? context.params.code.join('/')
    : String(context.params.code || '');
  const cleanCode = rawParam.replace(/\.png$/i, '').trim();
  const decoded = decodeBitpackCode(cleanCode);
  const png = await renderOgCardPng(
    decoded || { gameIndex: 0, eraIndex: 2, seed: 2026, stage: 1, calmFlag: 1, code: 'WISHSMITH' }
  );

  return new Response(png, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
      'X-Wishsmith-Renderer': 'pure-mit-png-v5.1'
    }
  });
}
