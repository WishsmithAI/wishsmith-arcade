// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Cloudflare Pages Function: GET /api/packs/[[path]]
// Serves Free-Forever game packs & Stage-1 packs publicly, and requires a valid stateless
// WSH1 Parent Pass Token (or WSH-XXXX-XXXX-XXXX Web-Sync Code) for Stages 2..20 of the 12 Pass games.

import {
  PASS_FREE_GAMES,
  PASS_LOCKED_GAMES,
  verifyAnyPassCredential,
  jsonResponse,
  EDGE_SECURITY_HEADERS,
} from '../../_shared/wsh1_pass_verifier.js';

const SAFE_SEGMENT_RX = /^[a-z0-9._-]+$/i;

function isStage1OrPublicAsset(segments) {
  if (!Array.isArray(segments) || segments.length === 0) return false;
  const leaf = String(segments[segments.length - 1] || '').toLowerCase();
  if (leaf === 'manifest.json' || leaf === 'pack.json' || leaf === 'thumb.png') return true;
  if (/^stage[_-]?0?1(?:\.[a-z0-9]+)?$/i.test(leaf)) return true;
  if (/^intro(?:\.[a-z0-9]+)?$/i.test(leaf)) return true;
  return false;
}

export function evaluatePackAccess(rawPathSegments) {
  const segments = (Array.isArray(rawPathSegments) ? rawPathSegments : String(rawPathSegments || '').split('/'))
    .map((s) => String(s || '').trim())
    .filter(Boolean);

  if (segments.length < 2) {
    return { validPath: false, error: 'invalid_pack_path' };
  }
  for (const seg of segments) {
    if (seg === '.' || seg === '..' || !SAFE_SEGMENT_RX.test(seg)) {
      return { validPath: false, error: 'unsafe_pack_path_segment' };
    }
  }

  const gameCode = segments[0].toLowerCase();
  const isKnownFree = PASS_FREE_GAMES.has(gameCode);
  const isKnownPass = PASS_LOCKED_GAMES.has(gameCode);
  if (!isKnownFree && !isKnownPass) {
    return { validPath: false, error: 'unknown_game_code' };
  }

  const isPublicStage = isKnownFree || isStage1OrPublicAsset(segments.slice(1));
  return {
    validPath: true,
    gameCode,
    objectKey: `packs/${segments.join('/')}`,
    requiresPass: !isPublicStage,
  };
}

function extractPassCredential(request) {
  const authHeader = (request.headers.get('authorization') || '').trim();
  if (/^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }
  const passHeader = (request.headers.get('x-wishsmith-pass') || '').trim();
  if (passHeader) return passHeader;
  return '';
}

export async function onRequestGet(context) {
  const { request, env = {}, params = {} } = context;
  const rawSegments = Array.isArray(params.path)
    ? params.path
    : typeof params.path === 'string'
      ? params.path.split('/')
      : new URL(request.url).pathname.replace(/^\/api\/packs\/?/, '').split('/');

  const access = evaluatePackAccess(rawSegments);
  if (!access.validPath) {
    return jsonResponse({ ok: false, error: access.error }, 400);
  }

  if (access.requiresPass) {
    const credential = extractPassCredential(request);
    if (!credential) {
      return jsonResponse(
        {
          ok: false,
          error: 'all_access_pass_required',
          game: access.gameCode.toUpperCase(),
          stage1_free: true,
        },
        401
      );
    }
    const verified = await verifyAnyPassCredential(credential, env);
    if (!verified.ok) {
      return jsonResponse(
        {
          ok: false,
          error: verified.error || 'invalid_pass_token',
          game: access.gameCode.toUpperCase(),
          stage1_free: true,
        },
        401
      );
    }
  }

  // Prefer direct R2 binding when configured in Cloudflare Pages.
  if (env.PACKS_BUCKET && typeof env.PACKS_BUCKET.get === 'function') {
    const obj = await env.PACKS_BUCKET.get(access.objectKey);
    if (!obj) {
      return jsonResponse({ ok: false, error: 'pack_not_found', key: access.objectKey }, 404);
    }
    const headers = new Headers({
      'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'Cache-Control': access.requiresPass ? 'private, max-age=300, no-transform' : 'public, max-age=3600, no-transform',
      ...EDGE_SECURITY_HEADERS,
    });
    return new Response(obj.body, { status: 200, headers });
  }

  // Fallback proxy to zero-egress R2 CDN with HTTP 206 Range forwarding.
  const packsOrigin = String(env.PACKS_CDN_ORIGIN || 'https://packs.wishsmith.ai').replace(/\/+$/, '');
  const upstreamUrl = `${packsOrigin}/${access.objectKey}`;
  const fwdHeaders = new Headers();
  const rangeHdr = request.headers.get('range');
  if (rangeHdr) fwdHeaders.set('Range', rangeHdr);

  const fetchFn = env.FETCH_IMPL || fetch;
  const upstream = await fetchFn(upstreamUrl, { method: 'GET', headers: fwdHeaders });
  if (!upstream.ok && upstream.status !== 206) {
    return jsonResponse(
      { ok: false, error: 'upstream_pack_unavailable', status: upstream.status, key: access.objectKey },
      upstream.status === 404 ? 404 : 502
    );
  }

  const outHeaders = new Headers(upstream.headers);
  for (const [k, v] of Object.entries(EDGE_SECURITY_HEADERS)) {
    outHeaders.set(k, v);
  }
  outHeaders.set(
    'Cache-Control',
    access.requiresPass ? 'private, max-age=300, no-transform' : 'public, max-age=3600, no-transform'
  );
  return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
}

export async function onRequest(context) {
  const method = String(context.request.method || 'GET').toUpperCase();
  if (method === 'GET') return onRequestGet(context);
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'GET' });
}
