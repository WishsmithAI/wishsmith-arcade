// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Cloudflare Pages Function: POST /api/pass/verify
// Stateless zero-PII verification of WSH-XXXX-XXXX-XXXX Web-Sync Codes and
// WSH1 (Ed25519 + ML-DSA-65) Parent Pass Tokens for desktop browser unlock (Apple 3.1.3(b) outward sync).

import { verifyAnyPassCredential, jsonResponse } from '../../_shared/wsh1_pass_verifier.js';

export async function onRequestPost(context) {
  const { request, env = {} } = context;

  let credential = '';
  const authHeader = (request.headers.get('authorization') || '').trim();
  if (/^Bearer\s+/i.test(authHeader)) {
    credential = authHeader.replace(/^Bearer\s+/i, '').trim();
  }
  if (!credential) {
    const hdrCode = (request.headers.get('x-wishsmith-pass') || '').trim();
    if (hdrCode) credential = hdrCode;
  }

  let nowSec = Math.floor(Date.now() / 1000);
  if (!credential) {
    try {
      const body = await request.json();
      credential = String(body?.token || body?.code || '').trim();
    } catch {
      return jsonResponse({ ok: false, valid: false, error: 'invalid_json_body' }, 400);
    }
  }

  if (!credential) {
    return jsonResponse({ ok: false, valid: false, error: 'missing_pass_credential' }, 400);
  }

  const result = await verifyAnyPassCredential(credential, env, nowSec);
  if (!result.ok) {
    return jsonResponse(result, 401);
  }

  return jsonResponse(
    {
      ok: true,
      valid: true,
      tier: result.tier,
      exp: result.exp,
      max_devices: result.max_devices,
      format: result.format,
      zero_pii: true,
      pqc_suite: result.pqc_suite,
    },
    200
  );
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: 'POST, OPTIONS',
      'Cache-Control': 'private, no-store',
    },
  });
}

export async function onRequest(context) {
  const method = String(context.request.method || 'GET').toUpperCase();
  if (method === 'POST') return onRequestPost(context);
  if (method === 'OPTIONS') return onRequestOptions();
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST, OPTIONS' });
}
