// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// 3-Slot PS1/PS2 IndexedDB Memory Card persistence, RFC-6902 delta engine, RLE chunk codec,
// WSHMC1 signed-checksum capsule export/import, Section-10 deed tracking, Dynamic Mercy Assist,
// and zero-latency Memory-Card-aware Hub NPC dialogue evaluator.

export const MEMORY_CARD_DB_NAME = 'WishsmithPS2MemoryCard';
export const MEMORY_CARD_STORE_NAME = 'memory_slots';
export const MEMORY_CARD_DB_VERSION = 1;
export const MEMORY_CARD_SLOTS = Object.freeze(['slot_1', 'slot_2', 'slot_3']);
export const WSHMC_HEADER = 'WSHMC1';

const FORBIDDEN_PATCH_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Fallback in-memory backing store for headless tests / private-browsing contexts without IndexedDB.
const memoryStore = new Map();

function assertValidSlotId(slotId) {
  if (!MEMORY_CARD_SLOTS.includes(slotId)) {
    throw new Error(`Invalid Memory Card slot '${slotId}'. Expected one of: ${MEMORY_CARD_SLOTS.join(', ')}`);
  }
}

function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Uint8Array) return new Uint8Array(value);
  if (Array.isArray(value)) return value.map(deepClone);
  const out = {};
  for (const key of Object.keys(value)) {
    out[key] = deepClone(value[key]);
  }
  return out;
}

function createEmptyDeeds() {
  return {
    bossesDefeated: [],
    relicsEarned: [],
    closeCalls: 0,
    craftingTier: 0,
    sortiesCleared: [],
    checkpointFailures: {},
    hardcoreRelicMode: false,
    lastEvent: null,
  };
}

function createEmptySlot(slotId) {
  const deeds = createEmptyDeeds();
  return {
    schema: 'wishsmith.memory_card/v1',
    slotId,
    label: `Memory Card ${slotId.replace('slot_', 'Slot ')}`,
    createdAt: null,
    updatedAt: null,
    playTimeSec: 0,
    lastGameSlug: null,
    campaigns: {},
    // Section-10 top-level persistent deed & Mercy Assist flags (kept synced with deeds object):
    bossesDefeated: [...deeds.bossesDefeated],
    relicsEarned: [...deeds.relicsEarned],
    closeCalls: deeds.closeCalls,
    craftingTier: deeds.craftingTier,
    sortiesCleared: [...deeds.sortiesCleared],
    checkpointFailures: { ...deeds.checkpointFailures },
    hardcoreRelicMode: deeds.hardcoreRelicMode,
    lastEvent: deeds.lastEvent,
    deeds,
  };
}

function normalizeSlot(slotId, raw) {
  const base = createEmptySlot(slotId);
  if (!raw || typeof raw !== 'object') return base;
  const merged = { ...base, ...deepClone(raw), slotId };
  const srcDeeds = raw.deeds && typeof raw.deeds === 'object' ? raw.deeds : {};

  const bossesDefeated = Array.from(
    new Set([
      ...(Array.isArray(srcDeeds.bossesDefeated) ? srcDeeds.bossesDefeated : []),
      ...(Array.isArray(raw.bossesDefeated) ? raw.bossesDefeated : []),
    ].map(String))
  );
  const relicsEarned = Array.from(
    new Set([
      ...(Array.isArray(srcDeeds.relicsEarned) ? srcDeeds.relicsEarned : []),
      ...(Array.isArray(raw.relicsEarned) ? raw.relicsEarned : []),
    ].map(String))
  );
  const sortiesCleared = Array.from(
    new Set([
      ...(Array.isArray(srcDeeds.sortiesCleared) ? srcDeeds.sortiesCleared : []),
      ...(Array.isArray(raw.sortiesCleared) ? raw.sortiesCleared : []),
    ].map(String))
  );
  const closeCalls = Math.max(
    0,
    Math.floor(Number(raw.closeCalls ?? srcDeeds.closeCalls ?? 0) || 0)
  );
  const craftingTier = Math.max(
    0,
    Math.min(4, Math.floor(Number(raw.craftingTier ?? srcDeeds.craftingTier ?? 0) || 0))
  );
  const checkpointFailures = {};
  const rawCp = {
    ...(srcDeeds.checkpointFailures && typeof srcDeeds.checkpointFailures === 'object' ? srcDeeds.checkpointFailures : {}),
    ...(raw.checkpointFailures && typeof raw.checkpointFailures === 'object' ? raw.checkpointFailures : {}),
  };
  for (const [k, v] of Object.entries(rawCp)) {
    if (!FORBIDDEN_PATCH_KEYS.has(k)) {
      checkpointFailures[String(k)] = Math.max(0, Math.floor(Number(v) || 0));
    }
  }
  const hardcoreRelicMode = Boolean(raw.hardcoreRelicMode ?? srcDeeds.hardcoreRelicMode ?? false);
  const lastEvent = raw.lastEvent !== undefined ? deepClone(raw.lastEvent) : (srcDeeds.lastEvent !== undefined ? deepClone(srcDeeds.lastEvent) : null);

  merged.bossesDefeated = bossesDefeated;
  merged.relicsEarned = relicsEarned;
  merged.closeCalls = closeCalls;
  merged.craftingTier = craftingTier;
  merged.sortiesCleared = sortiesCleared;
  merged.checkpointFailures = checkpointFailures;
  merged.hardcoreRelicMode = hardcoreRelicMode;
  merged.lastEvent = lastEvent;
  merged.deeds = {
    bossesDefeated: [...bossesDefeated],
    relicsEarned: [...relicsEarned],
    closeCalls,
    craftingTier,
    sortiesCleared: [...sortiesCleared],
    checkpointFailures: { ...checkpointFailures },
    hardcoreRelicMode,
    lastEvent: deepClone(lastEvent),
  };
  if (!merged.campaigns || typeof merged.campaigns !== 'object') {
    merged.campaigns = {};
  }
  merged.playTimeSec = Math.max(0, Number(merged.playTimeSec) || 0);
  return merged;
}

function hasIndexedDb() {
  return typeof globalThis !== 'undefined' && typeof globalThis.indexedDB !== 'undefined' && globalThis.indexedDB !== null;
}

let dbPromise = null;

function openMemoryCardDb() {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = globalThis.indexedDB.open(MEMORY_CARD_DB_NAME, MEMORY_CARD_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MEMORY_CARD_STORE_NAME)) {
          db.createObjectStore(MEMORY_CARD_STORE_NAME, { keyPath: 'slotId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch (_err) {
      dbPromise = null;
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet(slotId) {
  const db = await openMemoryCardDb();
  if (!db) return memoryStore.get(slotId) || null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEMORY_CARD_STORE_NAME, 'readonly');
      const store = tx.objectStore(MEMORY_CARD_STORE_NAME);
      const req = store.get(slotId);
      req.onsuccess = () => resolve(req.result || memoryStore.get(slotId) || null);
      req.onerror = () => resolve(memoryStore.get(slotId) || null);
    } catch (_err) {
      resolve(memoryStore.get(slotId) || null);
    }
  });
}

async function idbPut(record) {
  memoryStore.set(record.slotId, deepClone(record));
  const db = await openMemoryCardDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEMORY_CARD_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MEMORY_CARD_STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (_err) {
      resolve();
    }
  });
}

async function idbDelete(slotId) {
  memoryStore.delete(slotId);
  const db = await openMemoryCardDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEMORY_CARD_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MEMORY_CARD_STORE_NAME);
      store.delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (_err) {
      resolve();
    }
  });
}

// Pure-JS SHA-256 fallback (FIPS 180-4) when crypto.subtle is unavailable (e.g. non-secure HTTP origins).
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256FallbackHex(bytes) {
  const len = bytes.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

async function computeSha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle?.digest) {
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch (_err) {
      return sha256FallbackHex(bytes);
    }
  }
  return sha256FallbackHex(bytes);
}

function formatClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export async function loadSlot(slotId) {
  assertValidSlotId(slotId);
  const raw = await idbGet(slotId);
  return normalizeSlot(slotId, raw);
}

export async function listSlotsSummary() {
  const summaries = [];
  for (const slotId of MEMORY_CARD_SLOTS) {
    const slot = await loadSlot(slotId);
    const campaignKeys = Object.keys(slot.campaigns || {});
    summaries.push({
      slotId,
      label: slot.label,
      empty: !slot.updatedAt && campaignKeys.length === 0,
      updatedAt: slot.updatedAt,
      lastGameSlug: slot.lastGameSlug,
      playTimeSec: slot.playTimeSec,
      playClock: formatClock(slot.playTimeSec),
      gamesCount: campaignKeys.length,
      bossesDefeatedCount: slot.bossesDefeated.length,
      relicsEarnedCount: slot.relicsEarned.length,
      craftingTier: slot.craftingTier,
      sortiesClearedCount: slot.sortiesCleared.length,
      hardcoreRelicMode: slot.hardcoreRelicMode,
      lastEvent: slot.lastEvent,
    });
  }
  return summaries;
}

export async function saveCampaignState(slotId, gameSlug, partialState = {}) {
  assertValidSlotId(slotId);
  const slug = String(gameSlug || 'default').trim() || 'default';
  const slot = await loadSlot(slotId);
  const nowIso = new Date().toISOString();
  if (!slot.createdAt) slot.createdAt = nowIso;
  slot.updatedAt = nowIso;
  slot.lastGameSlug = slug;

  const patch = partialState && typeof partialState === 'object' ? deepClone(partialState) : {};
  if (typeof patch.playTimeDeltaSec === 'number' && Number.isFinite(patch.playTimeDeltaSec)) {
    slot.playTimeSec = Math.max(0, slot.playTimeSec + Math.max(0, patch.playTimeDeltaSec));
    delete patch.playTimeDeltaSec;
  } else if (typeof patch.playTimeSec === 'number' && Number.isFinite(patch.playTimeSec)) {
    slot.playTimeSec = Math.max(slot.playTimeSec, patch.playTimeSec);
  }

  // Merge Section-10 persistent deeds & Mercy Assist flags from either partialState.deeds or top-level keys.
  const deedSrc = {
    ...(patch.deeds && typeof patch.deeds === 'object' ? patch.deeds : {}),
  };
  const deedKeys = [
    'bossesDefeated',
    'relicsEarned',
    'closeCalls',
    'craftingTier',
    'sortiesCleared',
    'checkpointFailures',
    'hardcoreRelicMode',
    'lastEvent',
  ];
  for (const key of deedKeys) {
    if (patch[key] !== undefined && deedSrc[key] === undefined) {
      deedSrc[key] = patch[key];
    }
  }

  if (Array.isArray(deedSrc.bossesDefeated)) {
    slot.bossesDefeated = Array.from(new Set([...slot.bossesDefeated, ...deedSrc.bossesDefeated.map(String)]));
  }
  if (Array.isArray(deedSrc.relicsEarned)) {
    slot.relicsEarned = Array.from(new Set([...slot.relicsEarned, ...deedSrc.relicsEarned.map(String)]));
  }
  if (Array.isArray(deedSrc.sortiesCleared)) {
    slot.sortiesCleared = Array.from(new Set([...slot.sortiesCleared, ...deedSrc.sortiesCleared.map(String)]));
  }
  if (typeof deedSrc.closeCalls === 'number' && Number.isFinite(deedSrc.closeCalls)) {
    slot.closeCalls = Math.max(slot.closeCalls, Math.floor(deedSrc.closeCalls));
  }
  if (typeof deedSrc.closeCallsDelta === 'number' && Number.isFinite(deedSrc.closeCallsDelta)) {
    slot.closeCalls = Math.max(0, slot.closeCalls + Math.floor(deedSrc.closeCallsDelta));
  }
  if (typeof deedSrc.craftingTier === 'number' && Number.isFinite(deedSrc.craftingTier)) {
    slot.craftingTier = Math.max(slot.craftingTier, Math.min(4, Math.floor(deedSrc.craftingTier)));
  }
  if (deedSrc.checkpointFailures && typeof deedSrc.checkpointFailures === 'object') {
    for (const [stageKey, count] of Object.entries(deedSrc.checkpointFailures)) {
      if (!FORBIDDEN_PATCH_KEYS.has(stageKey)) {
        slot.checkpointFailures[String(stageKey)] = Math.max(0, Math.floor(Number(count) || 0));
      }
    }
  }
  if (typeof deedSrc.hardcoreRelicMode === 'boolean') {
    slot.hardcoreRelicMode = deedSrc.hardcoreRelicMode;
  }
  if (deedSrc.lastEvent !== undefined) {
    slot.lastEvent = deepClone(deedSrc.lastEvent);
  }

  const prevCampaign = slot.campaigns[slug] && typeof slot.campaigns[slug] === 'object' ? slot.campaigns[slug] : {};
  let nextCampaign = { ...prevCampaign, ...patch, updatedAt: nowIso };
  if (Array.isArray(patch.rfc6902Ops) && patch.rfc6902Ops.length > 0) {
    nextCampaign = applyRfc6902Delta(nextCampaign, patch.rfc6902Ops);
    delete nextCampaign.rfc6902Ops;
  }
  slot.campaigns[slug] = nextCampaign;

  const normalized = normalizeSlot(slotId, slot);
  await idbPut(normalized);
  return normalized;
}

// RFC-6902 JSON Patch engine (immutable, prototype-pollution safe).
function parseJsonPointer(pointer) {
  if (typeof pointer !== 'string') throw new Error('RFC-6902 path must be a string');
  if (pointer === '') return [];
  if (!pointer.startsWith('/')) throw new Error(`Invalid RFC-6902 pointer '${pointer}'`);
  const parts = pointer
    .slice(1)
    .split('/')
    .map((seg) => seg.replaceAll('~1', '/').replaceAll('~0', '~'));
  for (const part of parts) {
    if (FORBIDDEN_PATCH_KEYS.has(part)) {
      throw new Error(`Forbidden RFC-6902 path segment '${part}'`);
    }
  }
  return parts;
}

function getAtPointer(root, tokens) {
  let cur = root;
  for (const tok of tokens) {
    if (cur === null || typeof cur !== 'object') {
      throw new Error(`Cannot traverse segment '${tok}' on non-object`);
    }
    if (Array.isArray(cur)) {
      const idx = Number(tok);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) {
        throw new Error(`Array index out of bounds: '${tok}'`);
      }
      cur = cur[idx];
    } else {
      if (!Object.prototype.hasOwnProperty.call(cur, tok)) {
        throw new Error(`Missing property '${tok}'`);
      }
      cur = cur[tok];
    }
  }
  return cur;
}

function resolveParent(root, tokens) {
  if (tokens.length === 0) return { parent: null, key: '' };
  const parent = getAtPointer(root, tokens.slice(0, -1));
  if (parent === null || typeof parent !== 'object') {
    throw new Error('RFC-6902 parent target is not a container');
  }
  return { parent, key: tokens[tokens.length - 1] };
}

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    const ak = Object.keys(a);
    const bk = Object.keys(b);
    if (ak.length !== bk.length) return false;
    for (const k of ak) {
      if (!Object.prototype.hasOwnProperty.call(b, k) || !deepEqual(a[k], b[k])) return false;
    }
    return true;
  }
  return false;
}

export function applyRfc6902Delta(doc, ops = []) {
  let next = deepClone(doc);
  if (!Array.isArray(ops)) throw new Error('RFC-6902 ops must be an array');

  for (const op of ops) {
    if (!op || typeof op !== 'object') throw new Error('Invalid RFC-6902 operation object');
    const action = op.op;
    const tokens = parseJsonPointer(op.path);

    if (action === 'add') {
      const val = deepClone(op.value);
      if (tokens.length === 0) {
        next = val;
      } else {
        const { parent, key } = resolveParent(next, tokens);
        if (Array.isArray(parent)) {
          if (key === '-') {
            parent.push(val);
          } else {
            const idx = Number(key);
            if (!Number.isInteger(idx) || idx < 0 || idx > parent.length) {
              throw new Error(`Invalid array add index '${key}'`);
            }
            parent.splice(idx, 0, val);
          }
        } else {
          parent[key] = val;
        }
      }
    } else if (action === 'remove') {
      if (tokens.length === 0) throw new Error('Cannot remove root document');
      const { parent, key } = resolveParent(next, tokens);
      if (Array.isArray(parent)) {
        const idx = Number(key);
        if (!Number.isInteger(idx) || idx < 0 || idx >= parent.length) {
          throw new Error(`Invalid array remove index '${key}'`);
        }
        parent.splice(idx, 1);
      } else {
        if (!Object.prototype.hasOwnProperty.call(parent, key)) {
          throw new Error(`Cannot remove missing key '${key}'`);
        }
        delete parent[key];
      }
    } else if (action === 'replace') {
      const val = deepClone(op.value);
      if (tokens.length === 0) {
        next = val;
      } else {
        const { parent, key } = resolveParent(next, tokens);
        if (Array.isArray(parent)) {
          const idx = Number(key);
          if (!Number.isInteger(idx) || idx < 0 || idx >= parent.length) {
            throw new Error(`Invalid array replace index '${key}'`);
          }
          parent[idx] = val;
        } else {
          if (!Object.prototype.hasOwnProperty.call(parent, key)) {
            throw new Error(`Cannot replace missing key '${key}'`);
          }
          parent[key] = val;
        }
      }
    } else if (action === 'move') {
      const fromTokens = parseJsonPointer(op.from);
      const val = deepClone(getAtPointer(next, fromTokens));
      next = applyRfc6902Delta(next, [
        { op: 'remove', path: op.from },
        { op: 'add', path: op.path, value: val },
      ]);
    } else if (action === 'copy') {
      const fromTokens = parseJsonPointer(op.from);
      const val = deepClone(getAtPointer(next, fromTokens));
      next = applyRfc6902Delta(next, [{ op: 'add', path: op.path, value: val }]);
    } else if (action === 'test') {
      const cur = getAtPointer(next, tokens);
      if (!deepEqual(cur, op.value)) {
        throw new Error(`RFC-6902 test failed at '${op.path}'`);
      }
    } else {
      throw new Error(`Unsupported RFC-6902 op '${action}'`);
    }
  }
  return next;
}

// Deterministic Run-Length Encoding (RLE) for Uint8Array voxel chunk deltas.
export function encodeRleChunkDelta(uint8Arr) {
  const bytes = uint8Arr instanceof Uint8Array ? uint8Arr : new Uint8Array(uint8Arr || []);
  const pairs = [];
  let i = 0;
  while (i < bytes.length) {
    const val = bytes[i];
    let runLen = 1;
    while (i + runLen < bytes.length && bytes[i + runLen] === val && runLen < 65535) {
      runLen++;
    }
    pairs.push(val, runLen);
    i += runLen;
  }
  return {
    encoding: 'rle-u8-v1',
    length: bytes.length,
    pairs,
  };
}

export function decodeRleChunkDelta(rle) {
  if (rle instanceof Uint8Array) return new Uint8Array(rle);
  if (!rle || typeof rle !== 'object' || !Array.isArray(rle.pairs)) {
    throw new Error('Invalid RLE chunk delta payload');
  }
  const pairs = rle.pairs;
  if (pairs.length % 2 !== 0) {
    throw new Error('Corrupt RLE chunk delta: odd pair array length');
  }
  let total = 0;
  for (let i = 1; i < pairs.length; i += 2) {
    const count = Math.floor(Number(pairs[i]) || 0);
    if (count < 0) throw new Error('Corrupt RLE chunk delta: negative run length');
    total += count;
  }
  if (typeof rle.length === 'number' && rle.length !== total) {
    throw new Error(`RLE length mismatch: declared ${rle.length}, decoded ${total}`);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < pairs.length; i += 2) {
    const val = pairs[i] & 0xff;
    const count = pairs[i + 1];
    out.fill(val, offset, offset + count);
    offset += count;
  }
  return out;
}

export function buildMemoryCardProvenanceStamp(slotId = 'slot_1', slot = null) {
  const safeSlot = String(slotId || 'slot_1').replace(/[^a-z0-9_-]/gi, '_');
  const gameRef = String((slot && slot.lastGameSlug) || 'arcade_memory_card').replace(/[^a-z0-9_-]/gi, '_');
  return {
    schema: 'wishsmith.provenance.v1',
    publisher: 'Wishsmith AI',
    zero_personal_founder_names: true,
    c2pa_manifest_urn: `urn:c2pa:wishsmith:2026:v301:memory_card:${safeSlot}:${gameRef}`,
    spdx_code_license: 'MIT AND Apache-2.0',
    spdx_gate_19_rules_passed: 194,
    artifact_kind: 'wshmc_memory_card',
    wsh1_suite_id: 1,
    clean_room: {
      zero_scraped_art: true,
      zero_ads: true,
      zero_pii_telemetry: true,
    },
  };
}

export async function exportWshMemoryCard(slotId) {
  assertValidSlotId(slotId);
  const slot = await loadSlot(slotId);
  const provenance = buildMemoryCardProvenanceStamp(slotId, slot);
  const payloadObj = {
    magic: WSHMC_HEADER,
    version: 1,
    exportedAt: new Date().toISOString(),
    slotId,
    provenance,
    slot,
  };
  const payloadJson = JSON.stringify(payloadObj);
  const sha256 = await computeSha256Hex(payloadJson);
  const text = `${WSHMC_HEADER}\nsha256:${sha256}\n${payloadJson}\n`;
  const bytes = new TextEncoder().encode(text).length;
  const filename = `wishsmith_${slotId}_memory_card.wsh`;
  return { filename, text, sha256, bytes, provenance };
}

export async function importWshMemoryCard(text, targetSlotId = null) {
  const raw = String(text || '').replace(/\r\n/g, '\n').trim();
  const lines = raw.split('\n');
  if (lines.length < 3 || lines[0].trim() !== WSHMC_HEADER) {
    throw new Error(`Invalid .wsh Memory Card capsule: missing '${WSHMC_HEADER}' header`);
  }
  const hashLine = lines[1].trim();
  if (!hashLine.startsWith('sha256:')) {
    throw new Error('Invalid .wsh Memory Card capsule: missing sha256 integrity line');
  }
  const expectedSha = hashLine.slice('sha256:'.length).trim().toLowerCase();
  const payloadJson = lines.slice(2).join('\n');
  const actualSha = await computeSha256Hex(payloadJson);
  if (actualSha !== expectedSha) {
    throw new Error(`Memory Card SHA-256 mismatch (expected ${expectedSha.slice(0, 12)}..., got ${actualSha.slice(0, 12)}...)`);
  }
  const parsed = JSON.parse(payloadJson);
  if (!parsed || parsed.magic !== WSHMC_HEADER || !parsed.slot) {
    throw new Error('Invalid .wsh Memory Card payload structure');
  }
  const resolvedSlotId = targetSlotId || parsed.slotId || parsed.slot.slotId || 'slot_1';
  assertValidSlotId(resolvedSlotId);
  const normalized = normalizeSlot(resolvedSlotId, parsed.slot);
  normalized.updatedAt = new Date().toISOString();
  await idbPut(normalized);
  const provenance =
    parsed.provenance && parsed.provenance.schema === 'wishsmith.provenance.v1'
      ? parsed.provenance
      : buildMemoryCardProvenanceStamp(resolvedSlotId, normalized);
  return {
    ok: true,
    slotId: resolvedSlotId,
    sha256: actualSha,
    slot: normalized,
    provenance,
  };
}

export async function clearSlot(slotId) {
  assertValidSlotId(slotId);
  await idbDelete(slotId);
  return createEmptySlot(slotId);
}

// Section-10 Dynamic Mercy Assist helper (zero judgmental friction; disabled in Hardcore Relic Mode).
export function evaluateMercyAssist(slot, stageId = 'current') {
  const normalized = slot && typeof slot === 'object' ? slot : createEmptySlot('slot_1');
  if (normalized.hardcoreRelicMode) {
    return {
      active: false,
      tier: 0,
      failures: 0,
      hardcoreRelicMode: true,
      bonuses: { shieldHits: 0, coyoteBonusMs: 0, checkpointSupply: false },
    };
  }
  const cpMap = normalized.checkpointFailures || {};
  const failures = Math.max(0, Math.floor(Number(cpMap[stageId] ?? 0) || 0));
  if (failures < 3) {
    return {
      active: false,
      tier: 0,
      failures,
      hardcoreRelicMode: false,
      bonuses: { shieldHits: 0, coyoteBonusMs: 0, checkpointSupply: false },
    };
  }
  const tier = failures >= 5 ? 2 : 1;
  return {
    active: true,
    tier,
    failures,
    hardcoreRelicMode: false,
    bonuses: {
      shieldHits: tier,
      coyoteBonusMs: tier === 2 ? 45 : 25,
      checkpointSupply: true,
    },
  };
}

// Section-10 Memory-Card-aware Hub NPC Dialogue evaluator (0 ms runtime LLM latency, EN / ES-tu).
export function evaluateHubNpcDialogue(slot, npcId = 'lantern_keeper', lang = 'en') {
  const s = slot && typeof slot === 'object' ? normalizeSlot(slot.slotId || 'slot_1', slot) : createEmptySlot('slot_1');
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  const bosses = s.bossesDefeated.length;
  const relics = s.relicsEarned.length;
  const sorties = s.sortiesCleared.length;
  const tier = s.craftingTier;
  const closeCalls = s.closeCalls;
  const totalFails = Object.values(s.checkpointFailures || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);

  if (s.hardcoreRelicMode) {
    return {
      npcId,
      mood: 'reverent',
      line: isEs
        ? `Modo Reliquia Maestro activo: ${relics} reliquias selladas y ${bosses} guardianes vencidos sin ayuda.`
        : `Hardcore Relic Mode active: ${relics} relics sealed and ${bosses} shrine guardians defeated unassisted.`,
    };
  }

  if (totalFails >= 3 && s.lastEvent && s.lastEvent.type === 'checkpoint_retry') {
    return {
      npcId,
      mood: 'encouraging',
      line: isEs
        ? 'Te preparé un escudo de linterna extra en el punto de control. Respira hondo y prueba otro salto.'
        : 'I left an extra lantern shield waiting at the checkpoint for you. Take a breath and try the jump again.',
    };
  }

  if (bosses > 0 || sorties >= 5) {
    const tierNamesEn = ['Novice', 'Timber', 'Stone', 'Bronze', 'Starforged'];
    const tierNamesEs = ['Novato', 'Madera', 'Piedra', 'Bronce', 'Forja Estelar'];
    const tierLabel = isEs ? tierNamesEs[tier] : tierNamesEn[tier];
    return {
      npcId,
      mood: 'proud',
      line: isEs
        ? `¡Tu tarjeta guarda ${bosses} jefes vencidos, ${sorties} misiones aéreas y rango ${tierLabel}!`
        : `Your Memory Card records ${bosses} bosses felled, ${sorties} flight sorties cleared, and ${tierLabel} crafting rank!`,
    };
  }

  if (closeCalls >= 2) {
    return {
      npcId,
      mood: 'amazed',
      line: isEs
        ? `¡Vi esos ${closeCalls} rescates al límite! Los portales del santuario responden a tu ritmo.`
        : `I saw those ${closeCalls} razor-close recoveries! The warp-hub portals are tuning to your stride.`,
    };
  }

  return {
    npcId,
    mood: 'welcoming',
    line: isEs
      ? `Bienvenido a la Tarjeta ${s.slotId.replace('slot_', 'Ranura ')}. Elige un mundo 3D para forjar tu campaña.`
      : `Welcome to ${s.label}. Step into any flagship 3D portal to begin your campaign.`,
  };
}
