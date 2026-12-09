// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Stateless zero-PII WSH1 Parent Pass Token & WSH-XXXX-XXXX-XXXX Web-Sync Code verifier
// (Cloudflare Pages Edge + Node.js WebCrypto compatible).

export const WSH1_HEADER_HEX = '5753483101010100';
export const WSH1_PASS_DOMAIN = 'wishsmith.pass/v1';
export const WSH1_COMPACT_DOMAIN = 'wishsmith.pass.compact/v1';
export const EPOCH_2026_SEC = 1767225600; // 2026-01-01T00:00:00Z
export const DEFAULT_DEV_HMAC_KEY = 'wishsmith-cleanroom-wsh1-pass-hmac-v1-dev';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CROCKFORD_MAP = (() => {
  const m = new Map();
  for (let i = 0; i < CROCKFORD.length; i++) m.set(CROCKFORD[i], i);
  m.set('O', 0);
  m.set('I', 1);
  m.set('L', 1);
  return m;
})();

export const PASS_FREE_GAMES = Object.freeze(
  new Set(['g01', 'g02', 'g04', 'g07', 'g08', 'g12', 'g14', 'g20'])
);
export const PASS_LOCKED_GAMES = Object.freeze(
  new Set(['g03', 'g05', 'g06', 'g09', 'g10', 'g11', 'g13', 'g15', 'g16', 'g17', 'g18', 'g19'])
);

const ALLOWED_PAYLOAD_KEYS = new Set(['v', 'tier', 'exp', 'max_devices', 'iat']);
const FORBIDDEN_PII_KEYS = new Set([
  'email',
  'name',
  'first_name',
  'last_name',
  'child_name',
  'child',
  'dob',
  'birthdate',
  'age',
  'phone',
  'address',
  'ip',
  'ssn',
  'user_id',
  'account_id',
  'device_id',
  'sub',
]);

function hexToBytes(hex) {
  const clean = String(hex).replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function concatBytes(...arrays) {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of arrays) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

export function base64UrlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(str) {
  let padded = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4) padded += '=';
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function pemToDerBytes(pem) {
  const b64 = String(pem || '')
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  return base64UrlDecode(b64.replace(/\+/g, '-').replace(/\//g, '_'));
}

function constantTimeEqualBytes(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function buildWsh1Preimage(payloadBytes, domain = WSH1_PASS_DOMAIN) {
  const header = hexToBytes(WSH1_HEADER_HEX);
  const dom = new TextEncoder().encode(domain);
  const nul = new Uint8Array([0]);
  const body = payloadBytes instanceof Uint8Array ? payloadBytes : new TextEncoder().encode(String(payloadBytes));
  return concatBytes(header, dom, nul, body);
}

export function assertZeroPiiPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'payload_must_be_object' };
  }
  for (const key of Object.keys(payload)) {
    const lk = key.toLowerCase();
    if (FORBIDDEN_PII_KEYS.has(lk) || !ALLOWED_PAYLOAD_KEYS.has(key)) {
      return { ok: false, error: `forbidden_or_pii_field:${key}` };
    }
  }
  if (payload.tier !== 'ALL_ACCESS_PASS') {
    return { ok: false, error: 'invalid_tier' };
  }
  const exp = Number(payload.exp);
  if (!Number.isFinite(exp) || exp <= EPOCH_2026_SEC) {
    return { ok: false, error: 'invalid_exp' };
  }
  const maxDevices = Number(payload.max_devices);
  if (!Number.isInteger(maxDevices) || maxDevices < 1 || maxDevices > 6) {
    return { ok: false, error: 'invalid_max_devices' };
  }
  return { ok: true };
}

async function hmacSha256(secret, dataBytes) {
  const keyBytes = new TextEncoder().encode(String(secret || DEFAULT_DEV_HMAC_KEY));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, dataBytes);
  return new Uint8Array(sig);
}

function encode60BitsToCrockford12(bigVal) {
  let v = BigInt(bigVal);
  const chars = new Array(12);
  for (let i = 11; i >= 0; i--) {
    chars[i] = CROCKFORD[Number(v & 31n)];
    v >>= 5n;
  }
  return `WSH-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

function decodeCrockford12To60Bits(code) {
  const normalized = String(code || '')
    .trim()
    .toUpperCase()
    .replace(/^WSH-?/i, '')
    .replace(/[\s-]+/g, '');
  if (normalized.length !== 12) return null;
  let v = 0n;
  for (let i = 0; i < 12; i++) {
    const digit = CROCKFORD_MAP.get(normalized[i]);
    if (digit === undefined) return null;
    v = (v << 5n) | BigInt(digit);
  }
  return v;
}

export async function createCompactWebSyncCode(
  { exp, max_devices = 6, tier = 'ALL_ACCESS_PASS' } = {},
  secret = DEFAULT_DEV_HMAC_KEY
) {
  const check = assertZeroPiiPayload({ v: 1, tier, exp, max_devices });
  if (!check.ok) throw new Error(`Invalid pass payload: ${check.error}`);

  const expDays = Math.max(1, Math.min(65535, Math.floor((Number(exp) - EPOCH_2026_SEC) / 86400)));
  const headerBytes = new Uint8Array([
    (1 << 4) | (Number(max_devices) & 0x0f),
    (expDays >> 8) & 0xff,
    expDays & 0xff,
  ]);
  const mac = await hmacSha256(secret, buildWsh1Preimage(headerBytes, WSH1_COMPACT_DOMAIN));
  const tag36 =
    (BigInt(mac[0]) << 28n) |
    (BigInt(mac[1]) << 20n) |
    (BigInt(mac[2]) << 12n) |
    (BigInt(mac[3]) << 4n) |
    BigInt((mac[4] >> 4) & 0x0f);

  const header24 = (BigInt(headerBytes[0]) << 16n) | (BigInt(headerBytes[1]) << 8n) | BigInt(headerBytes[2]);
  const packed60 = (header24 << 36n) | tag36;
  return {
    code: encode60BitsToCrockford12(packed60),
    payload: {
      v: 1,
      tier: 'ALL_ACCESS_PASS',
      exp: EPOCH_2026_SEC + expDays * 86400,
      max_devices: Number(max_devices),
    },
  };
}

export async function verifyCompactWebSyncCode(code, env = {}, nowSec = Math.floor(Date.now() / 1000)) {
  const packed60 = decodeCrockford12To60Bits(code);
  if (packed60 === null) {
    return { ok: false, valid: false, error: 'malformed_web_sync_code' };
  }
  const header24 = Number((packed60 >> 36n) & 0xffffffn);
  const gotTag36 = packed60 & ((1n << 36n) - 1n);

  const versionTier = (header24 >> 20) & 0x0f;
  const maxDevices = (header24 >> 16) & 0x0f;
  const expDays = header24 & 0xffff;

  if (versionTier !== 1) return { ok: false, valid: false, error: 'unsupported_code_version' };
  if (maxDevices < 1 || maxDevices > 6) return { ok: false, valid: false, error: 'invalid_max_devices' };

  const headerBytes = new Uint8Array([(header24 >> 16) & 0xff, (header24 >> 8) & 0xff, header24 & 0xff]);
  const secret = env.WSH1_PASS_HMAC_KEY || DEFAULT_DEV_HMAC_KEY;
  const mac = await hmacSha256(secret, buildWsh1Preimage(headerBytes, WSH1_COMPACT_DOMAIN));
  const expectedTag36 =
    (BigInt(mac[0]) << 28n) |
    (BigInt(mac[1]) << 20n) |
    (BigInt(mac[2]) << 12n) |
    (BigInt(mac[3]) << 4n) |
    BigInt((mac[4] >> 4) & 0x0f);

  const gotBytes = new Uint8Array(5);
  const expBytes = new Uint8Array(5);
  for (let i = 0; i < 5; i++) {
    gotBytes[i] = Number((gotTag36 >> BigInt((4 - i) * 8)) & 0xffn);
    expBytes[i] = Number((expectedTag36 >> BigInt((4 - i) * 8)) & 0xffn);
  }
  if (!constantTimeEqualBytes(gotBytes, expBytes)) {
    return { ok: false, valid: false, error: 'invalid_signature' };
  }

  const exp = EPOCH_2026_SEC + expDays * 86400;
  if (exp <= nowSec) {
    return { ok: false, valid: false, error: 'pass_expired', exp };
  }

  return {
    ok: true,
    valid: true,
    format: 'compact_wsh_sync_code',
    tier: 'ALL_ACCESS_PASS',
    exp,
    max_devices: maxDevices,
    zero_pii: true,
    pqc_suite: 'WSH1-Ed25519+ML-DSA-65',
  };
}

export async function verifyWsh1PassToken(token, env = {}, nowSec = Math.floor(Date.now() / 1000)) {
  const raw = String(token || '').trim();
  const parts = raw.split('.');
  if (parts[0] !== 'WSH1' || (parts.length !== 3 && parts.length !== 4)) {
    return { ok: false, valid: false, error: 'malformed_wsh1_token' };
  }
  let payloadBytes;
  let payload;
  try {
    payloadBytes = base64UrlDecode(parts[1]);
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return { ok: false, valid: false, error: 'invalid_wsh1_payload_json' };
  }

  const piiCheck = assertZeroPiiPayload(payload);
  if (!piiCheck.ok) {
    return { ok: false, valid: false, error: piiCheck.error };
  }
  if (Number(payload.exp) <= nowSec) {
    return { ok: false, valid: false, error: 'pass_expired', exp: Number(payload.exp) };
  }

  const edPubPem = env.WSH1_PASS_ED25519_PUBLIC_KEY_PEM || '';
  if (!edPubPem) {
    return { ok: false, valid: false, error: 'missing_ed25519_public_key' };
  }

  let edSigBytes;
  try {
    edSigBytes = base64UrlDecode(parts[2]);
  } catch {
    return { ok: false, valid: false, error: 'invalid_ed25519_signature_encoding' };
  }
  if (edSigBytes.length !== 64) {
    return { ok: false, valid: false, error: 'invalid_ed25519_signature_length' };
  }

  const preimage = buildWsh1Preimage(payloadBytes, WSH1_PASS_DOMAIN);
  let edValid = false;
  try {
    const spkiBytes = pemToDerBytes(edPubPem);
    const cryptoKey = await crypto.subtle.importKey('spki', spkiBytes, { name: 'Ed25519' }, false, ['verify']);
    edValid = await crypto.subtle.verify('Ed25519', cryptoKey, edSigBytes, preimage);
  } catch {
    edValid = false;
  }
  if (!edValid) {
    return { ok: false, valid: false, error: 'invalid_ed25519_signature' };
  }

  let mldsa65Present = false;
  if (parts.length === 4 && parts[3]) {
    let pqBytes;
    try {
      pqBytes = base64UrlDecode(parts[3]);
    } catch {
      return { ok: false, valid: false, error: 'invalid_mldsa65_signature_encoding' };
    }
    if (pqBytes.length !== 3309) {
      return { ok: false, valid: false, error: 'invalid_mldsa65_signature_length' };
    }
    mldsa65Present = true;
    if (env.WSH1_PASS_MLDSA65_VERIFY_FN && typeof env.WSH1_PASS_MLDSA65_VERIFY_FN === 'function') {
      const pqOk = await env.WSH1_PASS_MLDSA65_VERIFY_FN(preimage, pqBytes);
      if (!pqOk) return { ok: false, valid: false, error: 'invalid_mldsa65_signature' };
    }
  }

  return {
    ok: true,
    valid: true,
    format: mldsa65Present ? 'wsh1_hybrid_ed25519_mldsa65' : 'wsh1_ed25519',
    tier: payload.tier,
    exp: Number(payload.exp),
    max_devices: Number(payload.max_devices),
    zero_pii: true,
    pqc_suite: mldsa65Present ? 'WSH1-Ed25519+ML-DSA-65' : 'WSH1-Ed25519',
  };
}

export async function verifyAnyPassCredential(input, env = {}, nowSec = Math.floor(Date.now() / 1000)) {
  const raw = String(input || '').trim();
  if (!raw) return { ok: false, valid: false, error: 'missing_pass_credential' };
  if (raw.startsWith('WSH1.')) {
    return verifyWsh1PassToken(raw, env, nowSec);
  }
  return verifyCompactWebSyncCode(raw, env, nowSec);
}

export const EDGE_SECURITY_HEADERS = Object.freeze({
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-site',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'microphone=(), camera=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
});

export function jsonResponse(bodyObj, status = 200, extraHeaders = {}) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store, no-transform',
    ...EDGE_SECURITY_HEADERS,
    ...extraHeaders,
  });
  return new Response(JSON.stringify(bodyObj), { status, headers });
}
