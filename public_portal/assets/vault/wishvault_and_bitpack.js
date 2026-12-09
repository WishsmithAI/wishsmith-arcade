/* SPDX-License-Identifier: MIT OR Apache-2.0 | Copyright (c) 2026 Wishsmith AI
 * WishVault (Opt-In Zero-Knowledge), Schema Bit-Packer, GF(256) Reed-Solomon
 * Paper Safe, LWW-CRDT .wshmc Merge & Supertalk MessageChannel RPC Client.
 */
(function (root) {
  'use strict';
  const te = new TextEncoder(), td = new TextDecoder();
  const SCHEMA = [
    ['gameIndex', 5, 0, 19], ['eraIndex', 2, 0, 3], ['seed', 16, 0, 65535],
    ['stage', 5, 1, 25], ['gravityQ', 5, 0, 31], ['scaleQ', 5, 0, 31],
    ['speedQ', 5, 0, 31], ['paletteIdx', 3, 0, 7], ['calmFlag', 1, 0, 1]
  ];

  function crc16ccitt(bytes) {
    let c = 0xffff;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i] << 8;
      for (let b = 0; b < 8; b++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
    }
    return c;
  }

  function toB64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromB64Url(str) {
    const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
    const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
    if (typeof atob === 'function') {
      const bin = atob(s + pad), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(s + pad, 'base64'));
  }

  function packBitpack(inp) {
    let acc = 0n;
    for (let i = 0; i < SCHEMA.length; i++) {
      const [k, bits, min, max] = SCHEMA[i];
      const v = Number(inp[k] ?? min);
      if (!Number.isInteger(v) || v < min || v > max) throw new RangeError(`${k} out of range`);
      acc = (acc << BigInt(bits)) | BigInt(v - min);
    }
    const pay = new Uint8Array(6);
    for (let i = 5; i >= 0; i--) { pay[i] = Number(acc & 0xffn); acc >>= 8n; }
    const crc = crc16ccitt(pay), full = new Uint8Array(8);
    full.set(pay, 0); full[6] = (crc >> 8) & 0xff; full[7] = crc & 0xff;
    return toB64Url(full);
  }

  function extractTokenFromUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const m = s.match(/\/(?:s|og)\/([A-Za-z0-9_-]{8,24})(?:[/?#.]|$)/)
      || s.match(/[?&]r=([A-Za-z0-9_-]{8,24})(?:[&#]|$)/)
      || s.match(/#(?:[^&]*&)?r=([A-Za-z0-9_-]{8,24})(?:&|$)/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{8,24}$/.test(s) ? s : '');
  }

  function unpackBitpack(tokenOrUrl) {
    const tok = extractTokenFromUrl(tokenOrUrl);
    if (!tok) throw new Error('Invalid bitpack token');
    const full = fromB64Url(tok);
    if (full.length !== 8) throw new Error('Invalid bitpack length');
    const pay = full.subarray(0, 6);
    if (crc16ccitt(pay) !== ((full[6] << 8) | full[7])) throw new Error('Bitpack CRC mismatch');
    let acc = 0n;
    for (let i = 0; i < 6; i++) acc = (acc << 8n) | BigInt(pay[i]);
    const out = {};
    for (let i = SCHEMA.length - 1; i >= 0; i--) {
      const [k, bits, min, max] = SCHEMA[i];
      const v = Number(acc & ((1n << BigInt(bits)) - 1n)) + min;
      acc >>= BigInt(bits);
      if (v < min || v > max) throw new RangeError(`${k} out of range`);
      out[k] = v;
    }
    return out;
  }

  // Crockford Base32 & GF(256) Reed-Solomon (poly 0x11d, 8 parity symbols)
  const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const B32M = new Int8Array(128).fill(-1);
  for (let i = 0; i < 32; i++) {
    B32M[B32.charCodeAt(i)] = i;
    B32M[B32.toLowerCase().charCodeAt(i)] = i;
  }
  B32M[73] = B32M[105] = B32M[76] = B32M[108] = 1;
  B32M[79] = B32M[111] = 0;

  function crockfordEncode(bytes) {
    let out = '', bits = 0, val = 0;
    for (let i = 0; i < bytes.length; i++) {
      val = (val << 8) | bytes[i]; bits += 8;
      while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
    }
    if (bits > 0) out += B32[(val << (5 - bits)) & 31];
    return out;
  }

  function crockfordDecode(str, expLen) {
    const clean = String(str).replace(/[\s-]+/g, ''), out = [];
    let bits = 0, val = 0;
    for (let i = 0; i < clean.length; i++) {
      const c = clean.charCodeAt(i), idx = c < 128 ? B32M[c] : -1;
      if (idx < 0) throw new Error('Invalid Crockford Base32 char');
      val = (val << 5) | idx; bits += 5;
      if (bits >= 8) { out.push((val >>> (bits - 8)) & 0xff); bits -= 8; }
    }
    const arr = new Uint8Array(out);
    return expLen != null ? arr.subarray(0, expLen) : arr;
  }

  const GFE = new Uint8Array(512), GFL = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    GFE[i] = x; GFL[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GFE[i] = GFE[i - 255];

  const gMul = (a, b) => (a && b ? GFE[GFL[a] + GFL[b]] : 0);
  const gDiv = (a, b) => { if (!b) throw new Error('GF div 0'); return a ? GFE[(GFL[a] + 255 - GFL[b]) % 255] : 0; };
  const gPow = (a, n) => GFE[(GFL[a] * n) % 255];

  function pMul(p, q) {
    const r = new Uint8Array(p.length + q.length - 1);
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) r[i + j] ^= gMul(p[i], q[j]);
    return r;
  }
  function pEval(p, x) {
    let y = p[0];
    for (let i = 1; i < p.length; i++) y = gMul(y, x) ^ p[i];
    return y;
  }
  function rsGen(ns) {
    let g = new Uint8Array([1]);
    for (let i = 0; i < ns; i++) g = pMul(g, new Uint8Array([1, gPow(2, i)]));
    return g;
  }

  function rsEncode(data, ns = 8) {
    const gen = rsGen(ns), out = new Uint8Array(data.length + ns);
    out.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const c = out[i];
      if (c) for (let j = 1; j < gen.length; j++) out[i + j] ^= gMul(gen[j], c);
    }
    out.set(data, 0);
    return out;
  }

  function rsDecode(cw, ns = 8) {
    const msg = new Uint8Array(cw), syn = new Uint8Array(ns);
    let bad = false;
    for (let i = 0; i < ns; i++) { syn[i] = pEval(msg, gPow(2, i)); if (syn[i]) bad = true; }
    if (!bad) return msg.subarray(0, msg.length - ns);

    let loc = new Uint8Array([1]), old = new Uint8Array([1]);
    for (let i = 0; i < ns; i++) {
      let d = syn[i];
      for (let j = 1; j < loc.length; j++) d ^= gMul(loc[loc.length - 1 - j], syn[i - j]);
      const nxt = new Uint8Array(old.length + 1); nxt.set(old, 0); old = nxt;
      if (d) {
        if (old.length > loc.length) {
          const nl = new Uint8Array(old.length), inv = gDiv(1, d);
          for (let j = 0; j < old.length; j++) nl[j] = gMul(old[j], d);
          old = new Uint8Array(loc.length);
          for (let j = 0; j < loc.length; j++) old[j] = gMul(loc[j], inv);
          loc = nl;
        }
        const sc = new Uint8Array(loc.length), df = loc.length - old.length;
        for (let j = 0; j < loc.length; j++) sc[j] = loc[j] ^ (j >= df ? gMul(old[j - df], d) : 0);
        loc = sc;
      }
    }
    const errs = loc.length - 1;
    if (errs * 2 > ns) throw new Error('RS uncorrectable errors');
    const pos = [];
    for (let i = 0; i < msg.length; i++) if (pEval(loc, gPow(2, (255 - i) % 255)) === 0) pos.push(msg.length - 1 - i);
    if (pos.length !== errs) throw new Error('RS root mismatch');

    const sRev = new Uint8Array(ns);
    for (let i = 0; i < ns; i++) sRev[i] = syn[ns - 1 - i];
    const prod = pMul(sRev, loc), omega = prod.subarray(prod.length - ns);
    const X = pos.map((p) => gPow(2, msg.length - 1 - p));
    for (let i = 0; i < X.length; i++) {
      const Xi = X[i], XiInv = gDiv(1, Xi);
      let den = 1;
      for (let j = 0; j < X.length; j++) if (j !== i) den = gMul(den, 1 ^ gMul(XiInv, X[j]));
      msg[pos[i]] ^= gDiv(pEval(omega, XiInv), den);
    }
    for (let i = 0; i < ns; i++) if (pEval(msg, gPow(2, i))) throw new Error('RS verify failed');
    return msg.subarray(0, msg.length - ns);
  }

  function encodePaperSafeKey(key32) {
    if (!(key32 instanceof Uint8Array) || key32.length !== 32) throw new Error('Key must be 32 bytes');
    const b32 = crockfordEncode(key32), syms = new Uint8Array(52);
    for (let i = 0; i < 52; i++) syms[i] = B32M[b32.charCodeAt(i)];
    const cw = rsEncode(syms, 8);
    let par = '';
    for (let i = 52; i < 60; i++) par += B32[(cw[i] >>> 5) & 7] + B32[cw[i] & 31];
    return (b32 + par).match(/.{1,4}/g).join('-');
  }

  function decodePaperSafeKey(cert) {
    const clean = String(cert).replace(/[\s-]+/g, '').toUpperCase();
    if (clean.length !== 68) throw new Error('Paper Safe key must be 68 chars');
    const cw = new Uint8Array(60);
    for (let i = 0; i < 52; i++) {
      const c = clean.charCodeAt(i), v = c < 128 ? B32M[c] : -1;
      cw[i] = v < 0 ? 0xff : v;
    }
    for (let i = 0; i < 8; i++) {
      const c0 = clean.charCodeAt(52 + i * 2), c1 = clean.charCodeAt(53 + i * 2);
      const v0 = c0 < 128 ? B32M[c0] : -1, v1 = c1 < 128 ? B32M[c1] : -1;
      cw[52 + i] = (v0 < 0 || v1 < 0) ? 0xff : (((v0 & 7) << 5) | (v1 & 31));
    }
    const rec = rsDecode(cw, 8);
    let b32 = '';
    for (let i = 0; i < 52; i++) {
      if (rec[i] > 31) throw new Error('Invalid recovered symbol');
      b32 += B32[rec[i]];
    }
    return crockfordDecode(b32, 32);
  }

  // Opt-In Zero-Knowledge WishVault (WebAuthn L3 PRF -> HKDF-SHA-256 -> AES-256-GCM)
  const subtle = () => ((typeof globalThis !== 'undefined' && globalThis.crypto) || root.crypto);

  async function hkdfSha256(ikm, salt, info, len) {
    const c = subtle();
    const k = await c.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    return new Uint8Array(await c.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
  }

  async function aes256GcmEncrypt(keyBytes, iv, pt, aad) {
    const c = subtle();
    const k = await c.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt']);
    const p = aad ? { name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 } : { name: 'AES-GCM', iv, tagLength: 128 };
    const ct = new Uint8Array(await c.subtle.encrypt(p, k, pt));
    return { ciphertext: ct.subarray(0, ct.length - 16), tag: ct.subarray(ct.length - 16), combined: ct };
  }

  async function aes256GcmDecrypt(keyBytes, iv, combined, aad) {
    const c = subtle();
    const k = await c.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['decrypt']);
    const p = aad ? { name: 'AES-GCM', iv, additionalData: aad, tagLength: 128 } : { name: 'AES-GCM', iv, tagLength: 128 };
    return new Uint8Array(await c.subtle.decrypt(p, k, combined));
  }

  async function encryptVaultEnvelope(prfSecret, obj, opts = {}) {
    const c = subtle();
    const salt = opts.salt || c.getRandomValues(new Uint8Array(16));
    const iv = opts.iv || c.getRandomValues(new Uint8Array(12));
    const key = await hkdfSha256(prfSecret, salt, te.encode(opts.info || 'wishsmith.wishvault.v1.aes256gcm'), 32);
    const enc = await aes256GcmEncrypt(key, iv, te.encode(JSON.stringify(obj)), te.encode('wishsmith.vault.v1'));
    return { schema: 'wishsmith.vault_envelope/1', kdf: 'WebAuthn-L3-PRF+HKDF-SHA-256', cipher: 'AES-256-GCM', salt: toB64Url(salt), iv: toB64Url(iv), ct: toB64Url(enc.combined) };
  }

  async function decryptVaultEnvelope(prfSecret, env, opts = {}) {
    const key = await hkdfSha256(prfSecret, fromB64Url(env.salt), te.encode(opts.info || 'wishsmith.wishvault.v1.aes256gcm'), 32);
    const pt = await aes256GcmDecrypt(key, fromB64Url(env.iv), fromB64Url(env.ct), te.encode('wishsmith.vault.v1'));
    return JSON.parse(td.decode(pt));
  }

  // Deterministic LWW-CRDT (.wshmc) Merge & R2 If-Match ETag Helper
  function mergeCrdtSaveSlots(localDoc, remoteDoc) {
    const a = localDoc || { schema: 'wishsmith.wshmc/1', slots: {} };
    const b = remoteDoc || { schema: 'wishsmith.wshmc/1', slots: {} };
    const keys = new Set([...Object.keys(a.slots || {}), ...Object.keys(b.slots || {})]);
    const slots = {};
    for (const k of Array.from(keys).sort()) {
      const la = a.slots && a.slots[k], lb = b.slots && b.slots[k];
      slots[k] = !la ? { ...lb } : !lb ? { ...la } : (lb.ts > la.ts || (lb.ts === la.ts && String(lb.actor || '') > String(la.actor || ''))) ? { ...lb } : { ...la };
    }
    return { schema: 'wishsmith.wshmc/1', clock: Math.max(Number(a.clock || 0), Number(b.clock || 0)), slots };
  }

  const buildR2IfMatchHeaders = (etag) => etag
    ? { 'If-Match': etag, 'Content-Type': 'application/octet-stream' }
    : { 'If-None-Match': '*', 'Content-Type': 'application/octet-stream' };

  // Compact Supertalk Typed MessageChannel RPC Client + 2,000ms Watchdog
  function createSupertalkClient(port, opts = {}) {
    const timeoutMs = Number(opts.timeoutMs || 2000);
    const onHang = typeof opts.onHang === 'function' ? opts.onHang : () => {};
    let nextId = 1;
    const pending = new Map(), handlers = new Map();
    const onMsg = async (ev) => {
      const m = ev && ev.data;
      if (!m || typeof m !== 'object') return;
      if (m.t === 'res' && pending.has(m.id)) {
        const e = pending.get(m.id); pending.delete(m.id); clearTimeout(e.timer);
        m.err ? e.reject(new Error(m.err)) : e.resolve(m.res);
      } else if (m.t === 'req') {
        const fn = handlers.get(m.m);
        if (!fn) return port.postMessage({ t: 'res', id: m.id, err: `Unknown RPC: ${m.m}` });
        try { port.postMessage({ t: 'res', id: m.id, res: await fn(m.p) }); }
        catch (err) { port.postMessage({ t: 'res', id: m.id, err: String(err && err.message || err) }); }
      }
    };
    if (typeof port.addEventListener === 'function') { port.addEventListener('message', onMsg); if (typeof port.start === 'function') port.start(); }
    else port.onmessage = onMsg;
    return {
      timeoutMs,
      expose: (m, fn) => handlers.set(m, fn),
      call(m, p, ms = timeoutMs) {
        const id = nextId++;
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            pending.delete(id);
            const err = new Error(`Supertalk watchdog exceeded ${ms}ms on ${m}`);
            onHang(err); reject(err);
          }, ms);
          pending.set(id, { resolve, reject, timer });
          port.postMessage({ t: 'req', id, m, p });
        });
      },
      destroy() {
        for (const e of pending.values()) { clearTimeout(e.timer); e.reject(new Error('Destroyed')); }
        pending.clear();
        if (typeof port.close === 'function') port.close();
      }
    };
  }

  const API = {
    version: '5.1.0', defaultVaultOptIn: false,
    SANDBOX_CSP: "default-src 'none'; script-src 'unsafe-inline' blob:; connect-src 'none'; img-src data: blob:; style-src 'unsafe-inline'",
    SANDBOX_ATTR: 'allow-scripts',
    packBitpack, unpackBitpack, extractTokenFromUrl,
    crockfordEncode, crockfordDecode, rsEncode, rsDecode, encodePaperSafeKey, decodePaperSafeKey,
    hkdfSha256, aes256GcmEncrypt, aes256GcmDecrypt, encryptVaultEnvelope, decryptVaultEnvelope,
    mergeCrdtSaveSlots, buildR2IfMatchHeaders, createSupertalkClient
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root) root.WishsmithVaultAndBitpack = API;
})(typeof window !== 'undefined' ? window : globalThis);
