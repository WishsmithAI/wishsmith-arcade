#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — Range-206 Pantry Streaming & Wave 9 VFX Verification Suite (MIT License)
 * Zero npm dependencies.
 * Usage:
 *   node tools/toybox_juice/tests/test_range_206_stream.mjs
 *   node tools/toybox_juice/tests/test_range_206_stream.mjs --manifest-only
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOYBOX_DIR = resolve(__dirname, '..');
const WEB_DIR = join(TOYBOX_DIR, 'web');
const REPO_ROOT = resolve(TOYBOX_DIR, '..', '..');
const PANTRY_PACKS_DIR = resolve(REPO_ROOT, '..', 'wishsmith-pantry', 'packs');
const PACK_MANIFEST_PATH = join(PANTRY_PACKS_DIR, 'pack_manifest.json');
const ARCADE_PACK_INDEX_PATH = join(REPO_ROOT, 'assets', 'pantry_pack_index.json');

const GLB_MAGIC_LE = 0x46546c67; // 'glTF'

const FEATURED_CANDIDATES = [
  'anim_koala_idle',
  'anim_koala_cute',
  'anim_dino_tackle',
  'anim_baby_trex',
  'anim_hero_gardener',
  'anim_hero_adventurer',
  'anim_hero_racer',
  'anim_earthworm_buddy',
  'anim_cozy_lantern_sway',
  'anim_party_treasure_chest',
  'animal_cow',
  'animal_frog',
  'anim_rain_frog',
  'plat_spring_mushroom',
  'plat_bouncy_mushroom',
  'anim_plat_spring_bounce',
  'plat_star_coin',
];

function runSyntaxChecks() {
  const files = [
    join(WEB_DIR, 'pantry_range_stream.js'),
    join(WEB_DIR, 'wave9_polish.js'),
    join(__dirname, 'test_range_206_stream.mjs'),
  ];
  for (const filePath of files) {
    assert.ok(existsSync(filePath), `Missing required file: ${filePath}`);
    execFileSync(process.execPath, ['--check', filePath], {
      encoding: 'utf8',
      stdio: 'pipe',
    });
  }
  console.log(`[1/4] node --check passed for ${files.length} files.`);
}

function validateCompiledIndexIfPresent() {
  if (!existsSync(ARCADE_PACK_INDEX_PATH)) {
    console.log('[2/4] assets/pantry_pack_index.json not present yet (skipping optional pre-compiled index check).');
    return null;
  }
  const idx = JSON.parse(readFileSync(ARCADE_PACK_INDEX_PATH, 'utf8'));
  assert.ok(idx && typeof idx === 'object', 'pantry_pack_index.json must be an object');
  assert.ok(idx.assets && typeof idx.assets === 'object', 'pantry_pack_index.json must contain assets map');
  const count = Object.keys(idx.assets).length;
  assert.ok(count > 0, 'pantry_pack_index.json assets map must not be empty');
  console.log(`[2/4] Verified assets/pantry_pack_index.json (${count} entries).`);
  return idx;
}

async function runWave9SmokeCheck() {
  const threeMod = await import(pathToFileURL(join(WEB_DIR, 'vendor', 'three.module.js')).href);
  const wave9Mod = await import(pathToFileURL(join(WEB_DIR, 'wave9_polish.js')).href);
  assert.equal(typeof wave9Mod.attachWave9Juice, 'function', 'attachWave9Juice must be exported');

  const THREE = threeMod;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1280 / 720, 0.1, 200);
  const mockRenderer = {
    toneMapping: 0,
    toneMappingExposure: 1.0,
  };

  const juice = wave9Mod.attachWave9Juice(THREE, scene, mockRenderer, camera, {
    poolSize: 8,
    moteCount: 16,
  });

  assert.equal(
    mockRenderer.toneMapping,
    THREE.ACESFilmicToneMapping,
    'attachWave9Juice must upgrade renderer.toneMapping to ACESFilmicToneMapping'
  );
  assert.ok(
    Math.abs(mockRenderer.toneMappingExposure - 1.06) < 1e-6,
    `Expected default toneMappingExposure 1.06, got ${mockRenderer.toneMappingExposure}`
  );

  const rimLight = scene.children.find((c) => c.isDirectionalLight);
  assert.ok(rimLight, 'Expected warm back/rim DirectionalLight added to scene');
  assert.ok(
    Math.abs(rimLight.intensity - 0.55) < 1e-6,
    `Expected rim DirectionalLight intensity 0.55, got ${rimLight.intensity}`
  );

  const initialChildren = scene.children.length;

  juice.burstRing([0, 0.5, 0], '#38d6ff', 1.2);
  juice.burstStar([1, 1.5, -1], 0xff9e1f, 1.0);
  juice.burstCoin([0, 1, 0]);
  for (let i = 0; i < 20; i++) {
    // Exceed poolSize=8 to confirm recycling never grows scene.children
    juice.burstRing([i * 0.1, 0.2, 0], 0x38d6ff, 0.9);
  }
  assert.equal(
    scene.children.length,
    initialChildren,
    'Pooled bursts must not add unbounded children to scene'
  );

  for (let i = 0; i < 40; i++) {
    juice.update(0.016, i * 0.016);
  }

  juice.dispose();
  assert.equal(scene.children.length, 0, 'dispose() must remove rim light, burst pool, and motes from scene');
  console.log('[3/4] Wave 9 attachWave9Juice smoke test passed (ACES, rim light, pooled GLSL bursts, motes, dispose).');
}

function startRangeServer(manifest) {
  return new Promise((resolvePromise, rejectPromise) => {
    const server = createServer((req, res) => {
      try {
        const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = urlObj.pathname;

        if (pathname === '/pantry_pack_index.json') {
          const addr = server.address();
          const port = typeof addr === 'object' && addr ? addr.port : 0;
          const payload = JSON.stringify({
            schema: manifest.schema || 'wishsmith.pantry_packs/1',
            version: manifest.version || '2.1.1',
            default_pack_base: `http://127.0.0.1:${port}/packs`,
            assets: manifest.assets,
          });
          res.writeHead(200, {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          });
          res.end(payload);
          return;
        }

        const isFull200Route = pathname.startsWith('/packs200/');
        const isRangeRoute = pathname.startsWith('/packs/');
        if (!isRangeRoute && !isFull200Route) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }

        const packName = pathname.slice(isFull200Route ? '/packs200/'.length : '/packs/'.length);
        if (!packName || packName.includes('..') || packName.includes('/') || packName.includes('\\')) {
          res.writeHead(400);
          res.end('Bad Pack Name');
          return;
        }

        const packPath = join(PANTRY_PACKS_DIR, packName);
        if (!existsSync(packPath)) {
          res.writeHead(404);
          res.end('Pack Not Found');
          return;
        }

        const totalSize = statSync(packPath).size;
        const rangeHeader = req.headers.range;

        if (!isFull200Route && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
          const [startStr, endStr] = rangeHeader.slice(6).split('-');
          const start = Number.parseInt(startStr, 10);
          const end = endStr ? Number.parseInt(endStr, 10) : totalSize - 1;
          if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end >= totalSize) {
            res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
            res.end();
            return;
          }
          const len = end - start + 1;
          const buf = Buffer.allocUnsafe(len);
          const fd = openSync(packPath, 'r');
          try {
            let readTotal = 0;
            while (readTotal < len) {
              const n = readSync(fd, buf, readTotal, len - readTotal, start + readTotal);
              if (n <= 0) break;
              readTotal += n;
            }
          } finally {
            closeSync(fd);
          }

          res.writeHead(206, {
            'Content-Type': 'application/octet-stream',
            'Accept-Ranges': 'bytes',
            'Content-Range': `bytes ${start}-${end}/${totalSize}`,
            'Content-Length': len,
          });
          res.end(buf);
          return;
        }

        const fullBuf = readFileSync(packPath);
        res.writeHead(200, {
          'Content-Type': 'application/octet-stream',
          'Content-Length': fullBuf.byteLength,
        });
        res.end(fullBuf);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });

    server.on('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolvePromise({ server, port: addr.port });
    });
  });
}

async function runRange206Tests(manifestOnly) {
  const streamMod = await import(pathToFileURL(join(WEB_DIR, 'pantry_range_stream.js')).href);
  const { loadPantryPackIndex, fetchPantryGlbRange, resolvePantryGlb } = streamMod;

  assert.equal(typeof loadPantryPackIndex, 'function', 'loadPantryPackIndex must be exported');
  assert.equal(typeof fetchPantryGlbRange, 'function', 'fetchPantryGlbRange must be exported');
  assert.equal(typeof resolvePantryGlb, 'function', 'resolvePantryGlb must be exported');

  // Offline/missing index returns null cleanly without throwing
  const missingIdx = await loadPantryPackIndex('http://127.0.0.1:1/nonexistent_index.json');
  assert.equal(missingIdx, null, 'Missing/offline loadPantryPackIndex should resolve to null');

  // Default resolvePantryGlb must return local mode with zero network requests
  const defaultRes = await resolvePantryGlb('anim_koala_cute', { search: '' });
  assert.equal(defaultRes.mode, 'local', 'Default resolvePantryGlb mode must be local');
  assert.equal(defaultRes.url, './assets/anim_koala_cute.glb');
  assert.equal(defaultRes.buffer, null);

  if (manifestOnly) {
    console.log('[4/4] --manifest-only mode complete (skipped live HTTP 206 pack streaming).');
    return;
  }

  if (!existsSync(PACK_MANIFEST_PATH)) {
    console.log(`[4/4] Pantry packs manifest not found at ${PACK_MANIFEST_PATH}; skipping live HTTP 206 streaming.`);
    return;
  }

  const manifest = JSON.parse(readFileSync(PACK_MANIFEST_PATH, 'utf8'));
  const featuredAssets = FEATURED_CANDIDATES.filter((id) => Boolean(manifest.assets && manifest.assets[id]));
  assert.ok(
    featuredAssets.length >= 12,
    `Expected at least 12 featured assets in pack_manifest.json, found ${featuredAssets.length}`
  );

  const { server, port } = await startRangeServer(manifest);
  try {
    const indexUrl = `http://127.0.0.1:${port}/pantry_pack_index.json`;
    const loadedIndex = await loadPantryPackIndex(indexUrl);
    assert.ok(loadedIndex && loadedIndex.assets, 'Loaded index from local Range server');

    // Verify all >= 12 featured assets over HTTP 206 Partial Content
    for (const assetId of featuredAssets) {
      const entry = manifest.assets[assetId];
      const buf = await fetchPantryGlbRange(assetId, { indexUrl });
      const tel = globalThis.__WISHSMITH_RANGE_STREAM__;

      assert.ok(buf instanceof ArrayBuffer, `${assetId}: expected ArrayBuffer`);
      assert.equal(tel?.lastStatus, 206, `${assetId}: expected HTTP 206 status, got ${tel?.lastStatus}`);
      assert.equal(tel?.lastAsset, assetId, `${assetId}: telemetry lastAsset mismatch`);
      assert.equal(
        buf.byteLength,
        entry.byte_length,
        `${assetId}: byteLength ${buf.byteLength} !== ${entry.byte_length}`
      );

      const magic = new DataView(buf).getUint32(0, true);
      assert.equal(magic, GLB_MAGIC_LE, `${assetId}: invalid GLB magic 0x${magic.toString(16)}`);

      const sha256 = createHash('sha256').update(Buffer.from(buf)).digest('hex');
      assert.equal(sha256, entry.sha256, `${assetId}: SHA-256 mismatch`);
    }

    // Verify resolvePantryGlb with ?stream=206
    const streamedRes = await resolvePantryGlb(featuredAssets[0], {
      indexUrl,
      search: '?stream=206',
    });
    assert.equal(streamedRes.mode, 'range-206', 'resolvePantryGlb(?stream=206) must return mode range-206');
    assert.ok(streamedRes.buffer instanceof ArrayBuffer, 'resolvePantryGlb(?stream=206) must return ArrayBuffer');
    assert.equal(streamedRes.buffer.byteLength, manifest.assets[featuredAssets[0]].byte_length);

    // Verify HTTP 200 fallback slice path
    const fallbackAsset = 'plat_star_coin';
    const fallbackEntry = manifest.assets[fallbackAsset];
    const fallbackBuf = await fetchPantryGlbRange(fallbackAsset, {
      index: loadedIndex,
      packBaseUrl: `http://127.0.0.1:${port}/packs200`,
    });
    assert.equal(globalThis.__WISHSMITH_RANGE_STREAM__?.lastStatus, 200);
    assert.equal(fallbackBuf.byteLength, fallbackEntry.byte_length);
    const fallbackSha = createHash('sha256').update(Buffer.from(fallbackBuf)).digest('hex');
    assert.equal(fallbackSha, fallbackEntry.sha256, 'HTTP 200 fallback slice SHA-256 mismatch');

    console.log(
      `[4/4] Streamed ${featuredAssets.length} featured GLBs via HTTP 206 Partial Content (magic + byteLength + SHA-256 verified) + ?stream=206 + HTTP 200 fallback.`
    );
  } finally {
    await new Promise((res) => server.close(res));
  }
}

async function main() {
  const manifestOnly = process.argv.includes('--manifest-only');
  runSyntaxChecks();
  validateCompiledIndexIfPresent();
  await runWave9SmokeCheck();
  await runRange206Tests(manifestOnly);
  console.log('RANGE_206_STREAM_OK');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
