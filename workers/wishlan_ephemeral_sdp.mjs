// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
//
// WishLAN Ephemeral <10s RAM-Only Zero-Log SDP Rendezvous Worker
// Privacy Charter:
//   - RAM-only Map (ZERO KV, ZERO D1, ZERO R2, ZERO disk logs, ZERO IP logging, ZERO PII).
//   - Hard TTL = 10,000 ms (auto-swept on every request + deleted on first read).
//   - Accepts only 4-hex-digit (16^4 4-icon) room codes and SDP strings <= 4096 B.

export const ROOM_TTL_MS = 10_000;
export const MAX_ACTIVE_ROOMS = 2048;
export const MAX_SDP_BYTES = 4096;
const ROOM_CODE_RE = /^[0-9A-F]{4}$/;

export function createEphemeralSdpStore(nowFn = () => Date.now()) {
  const rooms = new Map();

  function sweep() {
    const now = nowFn();
    for (const [key, entry] of rooms.entries()) {
      if (now >= entry.expiresAt) {
        rooms.delete(key);
      }
    }
  }

  function put(kind, code, sdp) {
    sweep();
    if (rooms.size >= MAX_ACTIVE_ROOMS) {
      const oldestKey = rooms.keys().next().value;
      if (oldestKey !== undefined) rooms.delete(oldestKey);
    }
    const now = nowFn();
    const key = `${kind}:${code}`;
    rooms.set(key, {
      sdp,
      expiresAt: now + ROOM_TTL_MS,
    });
    return { ok: true, ttl_ms: ROOM_TTL_MS };
  }

  function take(kind, code) {
    sweep();
    const key = `${kind}:${code}`;
    const entry = rooms.get(key);
    if (!entry) return null;
    rooms.delete(key);
    return { ok: true, sdp: entry.sdp };
  }

  function size() {
    sweep();
    return rooms.size;
  }

  return { put, take, sweep, size };
}

const defaultStore = createEphemeralSdpStore();

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'X-Wishsmith-Privacy': 'ram-only-zero-log-10s-ttl',
    },
  });
}

export async function handleWishlanRequest(request, store = defaultStore) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'no-store',
      },
    });
  }

  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/+|\/+$/g, '').split('/');

  if (parts.length === 1 && parts[0] === 'health' && request.method === 'GET') {
    return jsonResponse({
      ok: true,
      service: 'wishlan-ephemeral-sdp',
      ttl_ms: ROOM_TTL_MS,
      storage: 'ram_only_zero_log',
      active_entries: store.size(),
    });
  }

  if (parts.length !== 2) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }

  const [kind, rawCode] = parts;
  if (kind !== 'offer' && kind !== 'answer') {
    return jsonResponse({ ok: false, error: 'invalid_channel' }, 404);
  }

  const code = String(rawCode || '').toUpperCase();
  if (!ROOM_CODE_RE.test(code)) {
    return jsonResponse({ ok: false, error: 'invalid_room_code' }, 400);
  }

  if (request.method === 'POST') {
    let payload;
    try {
      payload = await request.json();
    } catch (_e) {
      return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
    }
    const sdp = payload && typeof payload.sdp === 'string' ? payload.sdp : '';
    if (!sdp || sdp.length > MAX_SDP_BYTES) {
      return jsonResponse({ ok: false, error: 'invalid_sdp_size' }, 400);
    }
    const res = store.put(kind, code, sdp);
    return jsonResponse(res, 200);
  }

  if (request.method === 'GET') {
    const found = store.take(kind, code);
    if (!found) {
      return jsonResponse({ ok: false, error: 'not_ready' }, 404);
    }
    return jsonResponse(found, 200);
  }

  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}

export default {
  async fetch(request) {
    return handleWishlanRequest(request, defaultStore);
  },
};
