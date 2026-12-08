// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — HTTP Range-206 Pantry GLB Streaming Helper (MIT License)
 * Zero-dependency ESM. Preserves 100% offline local boot by default, while supporting
 * HTTP 206 byte-range streaming from compiled pantry binary packs when ?stream=206 or
 * ?pantryPackBase=... is enabled (or when explicitly invoked as a fallback).
 */

const GLB_MAGIC_LE = 0x46546c67; // 'glTF' in little-endian
const DEFAULT_INDEX_URL = './assets/pantry_pack_index.json';
const indexPromiseCache = new Map();

function getTelemetryHost() {
  if (typeof window !== 'undefined') return window;
  return globalThis;
}

function updateRangeTelemetry(patch) {
  const host = getTelemetryHost();
  const prev = host.__WISHSMITH_RANGE_STREAM__ || {
    ready: false,
    mode: 'local',
    assetsStreamed: 0,
    bytesStreamed: 0,
    lastStatus: 0,
    lastAsset: null,
  };
  const next = { ...prev, ...patch };
  host.__WISHSMITH_RANGE_STREAM__ = next;
  if (typeof globalThis !== 'undefined' && globalThis !== host) {
    globalThis.__WISHSMITH_RANGE_STREAM__ = next;
  }
  return next;
}

function joinPackUrl(baseUrl, packName) {
  const cleanBase = String(baseUrl || './assets/packs').replace(/\/+$/, '');
  const cleanPack = String(packName || '').replace(/^\/+/, '');
  return cleanBase ? `${cleanBase}/${cleanPack}` : cleanPack;
}

function readSearchParams(searchOverride = null) {
  let raw = '';
  if (typeof searchOverride === 'string') {
    raw = searchOverride;
  } else if (typeof window !== 'undefined' && window.location && typeof window.location.search === 'string') {
    raw = window.location.search;
  } else if (typeof globalThis !== 'undefined' && globalThis.location && typeof globalThis.location.search === 'string') {
    raw = globalThis.location.search;
  }
  try {
    return new URLSearchParams(raw);
  } catch {
    return new URLSearchParams('');
  }
}

/**
 * Loads and caches a pantry pack index JSON file.
 * Returns the parsed JSON object, or null cleanly if offline/missing without throwing.
 */
export function loadPantryPackIndex(indexUrl = DEFAULT_INDEX_URL) {
  const key = String(indexUrl || DEFAULT_INDEX_URL);
  if (indexPromiseCache.has(key)) {
    return indexPromiseCache.get(key);
  }
  if (typeof fetch !== 'function') {
    return Promise.resolve(null);
  }

  const promise = (async () => {
    try {
      const resp = await fetch(key, { method: 'GET' });
      if (!resp || !resp.ok) return null;
      const parsed = await resp.json();
      if (!parsed || typeof parsed !== 'object' || !parsed.assets || typeof parsed.assets !== 'object') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  })();

  indexPromiseCache.set(key, promise);
  return promise;
}

/**
 * Fetches a single GLB asset slice from a compiled pantry pack using HTTP Range-206.
 * Falls back cleanly to slicing if an origin responds with HTTP 200.
 * Validates the 4-byte GLB magic header (0x46546C67 LE) and updates telemetry.
 */
export async function fetchPantryGlbRange(
  assetId,
  { indexUrl = DEFAULT_INDEX_URL, index = null, packBaseUrl = null } = {}
) {
  if (!assetId || typeof assetId !== 'string') {
    throw new Error('fetchPantryGlbRange requires a valid string assetId');
  }
  if (typeof fetch !== 'function') {
    throw new Error('fetch API is unavailable in this environment');
  }

  const resolvedIndex = index || (await loadPantryPackIndex(indexUrl));
  if (!resolvedIndex || !resolvedIndex.assets || typeof resolvedIndex.assets !== 'object') {
    throw new Error(`Pantry pack index unavailable at ${indexUrl}`);
  }

  const entry = resolvedIndex.assets[assetId];
  if (!entry || typeof entry !== 'object') {
    throw new Error(`Pantry asset not found in index: ${assetId}`);
  }

  const pack = entry.pack;
  const offset = Number(entry.byte_offset);
  const length = Number(entry.byte_length);

  if (typeof pack !== 'string' || !pack) {
    throw new Error(`Invalid pack filename for asset: ${assetId}`);
  }
  if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(length) || length < 12) {
    throw new Error(`Invalid byte range (${offset}, ${length}) for asset: ${assetId}`);
  }

  const base = packBaseUrl || resolvedIndex.default_pack_base || './assets/packs';
  const packUrl = joinPackUrl(base, pack);
  const rangeEnd = offset + length - 1;

  const resp = await fetch(packUrl, {
    method: 'GET',
    headers: {
      Range: `bytes=${offset}-${rangeEnd}`,
    },
  });

  if (!resp || (resp.status !== 206 && resp.status !== 200)) {
    const status = resp ? resp.status : 0;
    throw new Error(`Unexpected HTTP status ${status} fetching Range ${offset}-${rangeEnd} for ${assetId}`);
  }

  let buffer = await resp.arrayBuffer();
  if (resp.status === 200) {
    if (buffer.byteLength < offset + length) {
      throw new Error(
        `HTTP 200 pack response too short (${buffer.byteLength} < ${offset + length}) for ${assetId}`
      );
    }
    buffer = buffer.slice(offset, offset + length);
  } else if (buffer.byteLength !== length) {
    throw new Error(
      `HTTP 206 response byteLength mismatch for ${assetId}: expected ${length}, got ${buffer.byteLength}`
    );
  }

  if (buffer.byteLength < 12) {
    throw new Error(`GLB buffer too small (${buffer.byteLength} bytes) for ${assetId}`);
  }

  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  if (magic !== GLB_MAGIC_LE) {
    throw new Error(
      `Invalid GLB magic for ${assetId}: expected 0x${GLB_MAGIC_LE.toString(16)}, got 0x${magic.toString(16)}`
    );
  }

  const prev = getTelemetryHost().__WISHSMITH_RANGE_STREAM__ || {};
  updateRangeTelemetry({
    ready: true,
    mode: resp.status === 206 ? 'range-206' : 'range-200-fallback',
    assetsStreamed: (prev.assetsStreamed || 0) + 1,
    bytesStreamed: (prev.bytesStreamed || 0) + buffer.byteLength,
    lastStatus: resp.status,
    lastAsset: assetId,
  });

  return buffer;
}

/**
 * Resolves how a GLB should be loaded.
 * - Default local boot (neither ?stream=206 nor ?pantryPackBase= set, and forceRange=false):
 *   returns { mode: 'local', url: localUrl, buffer: null } with zero unsolicited requests.
 * - When ?stream=206 / ?pantryPackBase= is active (or forceRange=true, or verifyLocal fails):
 *   streams via fetchPantryGlbRange and returns { mode: 'range-206', url: localUrl, buffer }.
 */
export async function resolvePantryGlb(
  assetId,
  {
    localUrl = `./assets/${assetId}.glb`,
    indexUrl = DEFAULT_INDEX_URL,
    index = null,
    packBaseUrl = null,
    forceRange = false,
    verifyLocal = false,
    search = null,
  } = {}
) {
  const params = readSearchParams(search);
  const streamFlag = params.get('stream');
  const paramPackBase = params.get('pantryPackBase');
  const effectivePackBase = packBaseUrl || paramPackBase || null;
  const wantsStream = Boolean(
    forceRange ||
      streamFlag === '206' ||
      streamFlag === '1' ||
      streamFlag === 'true' ||
      paramPackBase
  );

  if (!wantsStream && !verifyLocal) {
    return { mode: 'local', url: localUrl, buffer: null };
  }

  if (!wantsStream && verifyLocal && typeof fetch === 'function') {
    try {
      const localResp = await fetch(localUrl, { method: 'GET' });
      if (localResp && localResp.ok) {
        const localBuf = await localResp.arrayBuffer();
        if (localBuf.byteLength >= 12 && new DataView(localBuf).getUint32(0, true) === GLB_MAGIC_LE) {
          return { mode: 'local', url: localUrl, buffer: localBuf };
        }
      }
    } catch {
      // Local asset unavailable; fall through to Range-206 streaming
    }
  }

  try {
    const buffer = await fetchPantryGlbRange(assetId, {
      indexUrl,
      index,
      packBaseUrl: effectivePackBase,
    });
    return { mode: 'range-206', url: localUrl, buffer };
  } catch {
    return { mode: 'local', url: localUrl, buffer: null };
  }
}
