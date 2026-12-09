// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishLAN 60 Hz Co-Op RTC + Vault Snapshot Interpolation + 3-Tier Zero-Telemetry Pairing (<10 KB)
((root, fn) => {
  const api = fn(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.WishsmithWishLAN = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, (root) => {
  'use strict';
  const COOP_GAME_IDS = Object.freeze(['G12', 'G08', 'G04', 'G13', 'G15']);
  const ICONS = ['STAR','MOON','SUN','TREE','FISH','BIRD','FROG','BEAR','KITE','BOAT','CAKE','BELL','GEM','LEAF','WAVE','FIRE'];
  const HEX = '0123456789ABCDEF';
  const ROOM_ICONS = Object.freeze(ICONS.map((id, i) => ({ hex: HEX[i], id })));

  function generateRoomCode() {
    const b = new Uint8Array(4);
    if (root && root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(b);
    else for (let j = 0; j < 4; j++) b[j] = (Math.random() * 256) | 0;
    let code = '';
    const icons = [];
    for (let i = 0; i < 4; i++) { const k = b[i] & 15; code += HEX[k]; icons.push(ICONS[k]); }
    return { code, icons };
  }

  function encodeRoomCode(icons) {
    if (!Array.isArray(icons) || icons.length !== 4) throw new Error('Expected 4 room icons');
    return icons.map((ic) => {
      const idx = ICONS.indexOf(String(ic || '').toUpperCase());
      if (idx < 0) throw new Error('Unknown room icon');
      return HEX[idx];
    }).join('');
  }

  function decodeRoomCode(code) {
    const c = String(code || '').trim().toUpperCase();
    if (!/^[0-9A-F]{4}$/.test(c)) throw new Error('Invalid 4-icon room code');
    return { code: c, icons: [...c].map((h) => ICONS[parseInt(h, 16)]) };
  }

  function openUnreliableDataChannel(pc, label = 'wishlan-60hz') {
    try {
      return { channel: pc.createDataChannel(label, { ordered: false, maxRetransmits: 0 }), mode: 'unordered_zero_retransmit' };
    } catch (_e) {
      return { channel: pc.createDataChannel(label, { ordered: false }), mode: 'safari_fallback_unordered' };
    }
  }

  function buildIceServers(o = {}) {
    const out = Array.isArray(o.stunUrls) ? o.stunUrls.map((urls) => ({ urls })) : [];
    if (o.turnRelay && o.turnRelay.urls) {
      const t = { urls: o.turnRelay.urls };
      if (o.turnRelay.username) t.username = o.turnRelay.username;
      if (o.turnRelay.credential) t.credential = o.turnRelay.credential;
      out.push(t);
    }
    return out;
  }

  function stripMinimalSdp(sdp) {
    let u = '', p = '', f = '', s = 'a';
    const c = [];
    for (const l of String(sdp || '').split(/\r?\n/)) {
      if (l.startsWith('a=ice-ufrag:')) u = l.slice(12).trim();
      else if (l.startsWith('a=ice-pwd:')) p = l.slice(10).trim();
      else if (l.startsWith('a=fingerprint:sha-256 ')) f = l.slice(22).trim().replace(/:/g, '').toLowerCase();
      else if (l.startsWith('a=setup:')) s = l[8] === 'p' ? 'p' : l.slice(8, 12) === 'actp' ? 'x' : 'a';
      else if (l.startsWith('a=candidate:') && c.length < 2) {
        const q = l.slice(12).trim().split(/\s+/);
        if (q.length >= 8 && q[2].toLowerCase() === 'udp') c.push(`${q[4]}:${q[5]}:${q[7]}`);
      }
    }
    return `W1|${u}|${p}|${f}|${s}|${c.join(',')}`;
  }

  function restoreMinimalSdp(min, type = 'offer') {
    const d = String(min || '').split('|');
    if (d[0] !== 'W1' || d.length < 6) throw new Error('Invalid minimal SDP');
    const fp = d[3].replace(/(..)(?=.)/g, '$1:').toUpperCase();
    const setup = d[4] === 'p' ? 'passive' : d[4] === 'x' ? 'actpass' : 'active';
    const out = [
      'v=0','o=- 0 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
      `a=ice-ufrag:${d[1]}`,`a=ice-pwd:${d[2]}`,`a=fingerprint:sha-256 ${fp}`,
      `a=setup:${setup}`,'a=mid:0','a=sctp-port:5000','a=max-message-size:65536'
    ];
    if (d[5]) d[5].split(',').forEach((item, idx) => {
      const g = item.split(':');
      if (g.length >= 3) out.push(`a=candidate:${idx + 1} 1 udp 2122260223 ${g[0]} ${g[1]} typ ${g[2]}`);
    });
    return { type, sdp: out.join('\r\n') + '\r\n' };
  }

  function b64uEnc(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return (typeof btoa === 'function' ? btoa(s) : Buffer.from(bytes).toString('base64')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  }

  function b64uDec(str) {
    let p = str.replace(/-/g,'+').replace(/_/g,'/');
    while (p.length % 4) p += '=';
    if (typeof atob === 'function') {
      const bin = atob(p), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(p, 'base64'));
  }

  async function deflateRaw(bytes, Ctor) {
    const st = new Ctor('deflate-raw'), w = st.writable.getWriter();
    w.write(bytes); w.close();
    const r = st.readable.getReader(), chunks = [];
    let n = 0;
    for (;;) { const x = await r.read(); if (x.done) break; chunks.push(x.value); n += x.value.length; }
    const out = new Uint8Array(n);
    let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }

  async function compressSdpPayload(min) {
    const raw = new TextEncoder().encode(String(min || ''));
    return typeof CompressionStream === 'function' ? 'Z:' + b64uEnc(await deflateRaw(raw, CompressionStream)) : 'R:' + b64uEnc(raw);
  }

  async function decompressSdpPayload(enc) {
    const s = String(enc || '');
    let b = b64uDec(s.slice(2));
    if (s.startsWith('Z:') && typeof DecompressionStream === 'function') b = await deflateRaw(b, DecompressionStream);
    return new TextDecoder().decode(b);
  }

  function lerpAngle(a, b, t) {
    const d = (b - a + Math.PI) % (Math.PI * 2);
    return a + ((d < 0 ? d + Math.PI * 2 : d) - Math.PI) * t;
  }

  function slerpQuat(a, b, t) {
    const ax = a.qx||0, ay = a.qy||0, az = a.qz||0, aw = a.qw ?? 1;
    let bx = b.qx||0, by = b.qy||0, bz = b.qz||0, bw = b.qw ?? 1;
    let dot = ax*bx + ay*by + az*bz + aw*bw;
    if (dot < 0) { dot = -dot; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let s0 = 1 - t, s1 = t;
    if (dot <= 0.9995) { const th = Math.acos(Math.min(1, dot)), sn = Math.sin(th); s0 = Math.sin((1 - t) * th) / sn; s1 = Math.sin(t * th) / sn; }
    const rx = s0*ax + s1*bx, ry = s0*ay + s1*by, rz = s0*az + s1*bz, rw = s0*aw + s1*bw, len = Math.hypot(rx, ry, rz, rw) || 1;
    return { qx: rx/len, qy: ry/len, qz: rz/len, qw: rw/len };
  }

  function createSnapshotVault(cfg = {}) {
    const vaultSize = cfg.vaultSize || 120, delayMs = cfg.interpolationDelayMs ?? 50, buf = [];
    const add = (snap) => {
      const time = typeof snap.time === 'number' ? snap.time : Date.now();
      const entry = { id: snap.id || String(time), time, state: snap.state || [] };
      buf.push(entry);
      buf.sort((a, b) => a.time - b.time);
      if (buf.length > vaultSize) buf.splice(0, buf.length - vaultSize);
      return entry;
    };
    const calcInterpolation = (props, nowMs) => {
      if (!buf.length) return null;
      const target = (typeof nowMs === 'number' ? nowMs : Date.now()) - delayMs;
      let older = buf[0], newer = buf[buf.length - 1];
      for (let i = 0; i < buf.length - 1; i++) if (buf[i].time <= target && buf[i+1].time >= target) { older = buf[i]; newer = buf[i+1]; break; }
      if (target <= buf[0].time) older = newer = buf[0];
      else if (target >= buf[buf.length - 1].time) older = newer = buf[buf.length - 1];
      const span = newer.time - older.time, pct = span > 0 ? Math.max(0, Math.min(1, (target - older.time) / span)) : 0;
      const keys = typeof props === 'string' ? props.trim().split(/\s+/) : Array.isArray(props) ? props : ['x','y','z'];
      const mapNew = Object.create(null), state = [];
      for (const e of newer.state) mapNew[e.id] = e;
      for (const a of older.state) {
        const b = mapNew[a.id]; if (!b) continue;
        const item = { id: a.id }; let didQ = false;
        for (const k of keys) {
          if (k === 'quat' || k === 'q') { Object.assign(item, slerpQuat(a, b, pct)); didQ = true; }
          else if (k === 'rot' || k === 'yaw') item[k] = lerpAngle(Number(a[k]||0), Number(b[k]||0), pct);
          else if (typeof a[k] === 'number' && typeof b[k] === 'number') item[k] = a[k] + (b[k] - a[k]) * pct;
        }
        if (!didQ && a.qw != null && b.qw != null) Object.assign(item, slerpQuat(a, b, pct));
        state.push(item);
      }
      return { time: target, percentage: pct, state };
    };
    return { vaultSize, interpolationDelayMs: delayMs, add, size: () => buf.length, clear: () => { buf.length = 0; }, calcInterpolation };
  }

  function createRendezvousClient(baseUrl) {
    const base = String(baseUrl || '').replace(/\/+$/, '');
    const post = async (k, c, sdp) => {
      const r = await fetch(`${base}/${k}/${encodeURIComponent(c)}`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sdp }) });
      if (!r.ok) throw new Error('Rendezvous POST ' + r.status);
      return r.json();
    };
    const poll = async (k, c) => {
      const r = await fetch(`${base}/${k}/${encodeURIComponent(c)}`, { method: 'GET', credentials: 'omit', cache: 'no-store' });
      return r.status === 404 ? null : r.ok ? r.json() : Promise.reject(new Error('Rendezvous GET ' + r.status));
    };
    return { postOffer: (c, s) => post('offer', c, s), pollOffer: (c) => poll('offer', c), postAnswer: (c, s) => post('answer', c, s), pollAnswer: (c) => poll('answer', c) };
  }

  return Object.freeze({
    VERSION: '5.1.0', COOP_GAME_IDS, ROOM_ICONS, generateRoomCode, encodeRoomCode, decodeRoomCode,
    openUnreliableDataChannel, buildIceServers, stripMinimalSdp, restoreMinimalSdp,
    compressSdpPayload, decompressSdpPayload, createSnapshotVault, createRendezvousClient
  });
});
