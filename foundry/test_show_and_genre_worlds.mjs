#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Gate #15 Show & Genre Worlds End-to-End Verifier
 *
 * Verifies:
 *   1. Deterministic compilation of all 4 dual-target WebGL2 + Godot 4.4.1 worlds.
 *   2. 200-state seeded fuzzer for Loro `#room=` binary+CRC8 codec (<= 61 B) and
 *      commutative, associative, idempotent CRDT Lamport-register merge.
 *   3. HTML5 size ceiling (< 57,344 B), zero external URLs, zero blacklisted brand
 *      tokens, clean-room firewall, inline JS syntax (`node:vm`), `data-hud="true"`, `<canvas>`.
 *   4. Real headless Godot 4.4.1 verification with isolated temp APPDATA on all 4
 *      Godot worlds at BOTH `--physics-ticks-per-second 60` (180 ticks) and
 *      `--physics-ticks-per-second 240` (720 ticks), asserting `orphan_delta=0`.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

import {
  ARCADE_ROOT,
  buildShowAndGenreWorlds,
  decodeLoroRoomBuzzerHash,
  encodeLoroRoomBuzzerHash,
  MAX_LORO_ROOM_HASH_BYTES,
  MAX_WORLD_HTML_BYTES,
  mergeLoroRoomBuzzerStates,
  SHOW_AND_GENRE_WORLDS_MANIFEST,
} from './show_and_genre_worlds_factory.mjs';
import { scanTextFirewall } from './verify_rlvr_cleanroom.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_GODOT_BIN = 'C:/tools/godot/Godot_v4.4.1-stable_win64.exe';

// Assemble brand/clean-room firewall terms from fragments so zero banned literals appear in source.
function buildBrandAndUrlRules() {
  const j = (...parts) => parts.join('');
  const bannedBrands = [
    j('le', 'go'),
    j('st', 'ar ', 'wa', 'rs'),
    j('li', 'ght', 'sa', 'ber'),
    j('je', 'di'),
    j('dr', 'oi', 'd'),
    j('si', 'th'),
    j('fo', 'rc', 'e'),
    j('tr', 'ans', 'for', 'me', 'rs'),
    j('au', 'to', 'bo', 't'),
    j('de', 'ce', 'pt', 'ic', 'on'),
    j('cy', 'be', 'rt', 'ro', 'n'),
    j('ju', 'ra', 'ss', 'ic ', 'pa', 'rk'),
    j('ju', 'ra', 'ss', 'ic ', 'wo', 'rl', 'd'),
    j('in', 'ge', 'n'),
    j('je', 'op', 'ar', 'dy'),
    j('wh', 'ee', 'l ', 'of ', 'fo', 'rt', 'un', 'e'),
    j('ja', 'ck', 'bo', 'x'),
    j('ld', 'ra', 'w'),
  ];
  const urlPatterns = [
    j('ht', 'tp', '://'),
    j('ht', 'tp', 's://'),
  ];
  const piiPatterns = [
    j('C:', '\\', 'Us', 'ers', '\\'),
    j('@', 'gm', 'ail', '.c', 'om'),
  ];
  return { bannedBrands, urlPatterns, piiPatterns };
}

function scanCleanRoomAndBrands(label, text, { checkUrls = true } = {}) {
  const { bannedBrands, urlPatterns, piiPatterns } = buildBrandAndUrlRules();
  const lower = String(text || '').toLowerCase();
  const hits = [];

  for (const term of bannedBrands) {
    if (lower.includes(term)) {
      hits.push(`${label}: banned_brand_token(${term})`);
    }
  }
  if (checkUrls) {
    for (const u of urlPatterns) {
      if (lower.includes(u)) {
        hits.push(`${label}: external_url(${u})`);
      }
    }
  }
  for (const p of piiPatterns) {
    if (lower.includes(p.toLowerCase())) {
      hits.push(`${label}: pii_or_local_path(${p})`);
    }
  }
  const rlvrHits = scanTextFirewall(label, text);
  hits.push(...rlvrHits);
  return hits;
}

function makePrng(seed) {
  let s = seed >>> 0;
  return () => {
    s ^= (s << 13) >>> 0;
    s ^= s >>> 17;
    s ^= (s << 5) >>> 0;
    return s >>> 0;
  };
}

function randomRoomState(nextU32, sharedClock = null) {
  const hasWinner = (nextU32() & 3) !== 0;
  return {
    roomId: sharedClock ? sharedClock.roomId : nextU32(),
    roundIndex: sharedClock ? sharedClock.roundIndex : (nextU32() % 7),
    lamportClock: sharedClock ? sharedClock.lamportClock : nextU32(),
    buzzerMask: nextU32() & 0xff,
    winnerSeat: hasWinner ? (nextU32() % 8) : 255,
    scores: [
      nextU32() & 0xffff,
      nextU32() & 0xffff,
      nextU32() & 0xffff,
      nextU32() & 0xffff,
    ],
    wager: nextU32() & 0xffff,
  };
}

function assertStatesEqual(actual, expected, context) {
  assert.equal(actual.roomId, expected.roomId, `${context}: roomId`);
  assert.equal(actual.roundIndex, expected.roundIndex, `${context}: roundIndex`);
  assert.equal(actual.lamportClock, expected.lamportClock, `${context}: lamportClock`);
  assert.equal(actual.buzzerMask, expected.buzzerMask, `${context}: buzzerMask`);
  assert.equal(actual.winnerSeat, expected.winnerSeat, `${context}: winnerSeat`);
  assert.deepEqual(actual.scores, expected.scores, `${context}: scores`);
  assert.equal(actual.wager, expected.wager, `${context}: wager`);
  if (actual.crc8 !== undefined && expected.crc8 !== undefined) {
    assert.equal(actual.crc8, expected.crc8, `${context}: crc8`);
  }
}

function fuzzLoroRoomBuzzerCodec(iterations = 200) {
  const rng = makePrng(0x20261501);
  let maxHashBytes = 0;

  for (let i = 0; i < iterations; i++) {
    const tieKeys = (i % 4 === 0)
      ? { roomId: rng(), roundIndex: rng() % 7, lamportClock: rng() }
      : null;

    const a = randomRoomState(rng, tieKeys);
    const b = randomRoomState(rng, tieKeys);
    const c = randomRoomState(rng, tieKeys);

    // 1. Encode <= 61 UTF-8 bytes & exact round-trip decode
    const hashA = encodeLoroRoomBuzzerHash(a);
    const byteLen = Buffer.byteLength(hashA, 'utf8');
    assert.ok(byteLen <= MAX_LORO_ROOM_HASH_BYTES, `iter ${i}: hash length ${byteLen} > ${MAX_LORO_ROOM_HASH_BYTES}`);
    if (byteLen > maxHashBytes) maxHashBytes = byteLen;

    const decA = decodeLoroRoomBuzzerHash(hashA);
    assertStatesEqual(decA, a, `iter ${i} roundtrip`);
    assert.equal(encodeLoroRoomBuzzerHash(decA), hashA, `iter ${i} re-encode exact`);

    // 2. CRDT Idempotence: merge(a, a) == a
    const aa = mergeLoroRoomBuzzerStates(a, a);
    assertStatesEqual(aa, decA, `iter ${i} idempotence`);

    // 3. CRDT Commutativity: merge(a, b) == merge(b, a)
    const ab = mergeLoroRoomBuzzerStates(a, b);
    const ba = mergeLoroRoomBuzzerStates(b, a);
    assertStatesEqual(ab, ba, `iter ${i} commutativity`);
    assert.equal(encodeLoroRoomBuzzerHash(ab), encodeLoroRoomBuzzerHash(ba), `iter ${i} commutativity hash`);

    // 4. CRDT Associativity: merge(merge(a, b), c) == merge(a, merge(b, c))
    const ab_c = mergeLoroRoomBuzzerStates(ab, c);
    const a_bc = mergeLoroRoomBuzzerStates(a, mergeLoroRoomBuzzerStates(b, c));
    assertStatesEqual(ab_c, a_bc, `iter ${i} associativity`);

    // 5. CRC8 tamper rejection (first 25 iterations)
    if (i < 25) {
      const idx = hashA.length - 2;
      const ch = hashA[idx];
      const flipped = ch === 'A' ? 'B' : 'A';
      const tampered = hashA.slice(0, idx) + flipped + hashA.slice(idx + 1);
      assert.throws(() => decodeLoroRoomBuzzerHash(tampered), /CRC8 mismatch/i, `iter ${i} should reject tampered CRC8`);
    }
  }

  return { iterations, maxHashBytes, limitBytes: MAX_LORO_ROOM_HASH_BYTES };
}

function validateCanonicalTscn(tscnText, label) {
  const lines = tscnText.replace(/\r\n/g, '\n').split('\n');
  const first = lines.find((l) => l.trim().length > 0 && !l.trim().startsWith(';'));
  assert.match(first || '', /^\[gd_scene load_steps=\d+ format=3\]$/, `${label}: invalid [gd_scene] header`);

  let stage = 0;
  let nodeIdx = 0;
  let hasCam = false;
  let hasLight = false;
  let hasEnv = false;
  let hasFloor = false;
  let hasCollision = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('[')) continue;
    if (line.startsWith('[gd_scene ')) {
      assert.equal(stage, 0, `${label}:L${i + 1} misplaced [gd_scene]`);
    } else if (line.startsWith('[ext_resource ')) {
      assert.ok(stage <= 1, `${label}:L${i + 1} [ext_resource] out of order`);
      stage = 1;
    } else if (line.startsWith('[sub_resource ')) {
      assert.ok(stage <= 2, `${label}:L${i + 1} [sub_resource] out of order`);
      stage = 2;
    } else if (line.startsWith('[node ')) {
      assert.ok(stage <= 3, `${label}:L${i + 1} [node] out of order`);
      stage = 3;
      if (nodeIdx === 0) {
        assert.ok(!/\bparent=/.test(line), `${label}:L${i + 1} root node must not have parent=`);
      } else {
        assert.match(line, /\bparent="[^"]+"/, `${label}:L${i + 1} child node missing explicit parent=`);
      }
      if (/type="Camera3D"/.test(line)) hasCam = true;
      if (/type="DirectionalLight3D"/.test(line)) hasLight = true;
      if (/type="WorldEnvironment"/.test(line)) hasEnv = true;
      if (/type="StaticBody3D"/.test(line)) hasFloor = true;
      if (/type="CollisionShape3D"/.test(line)) hasCollision = true;
      nodeIdx++;
    } else if (line.startsWith('[connection ')) {
      assert.ok(stage >= 3, `${label}:L${i + 1} [connection] before nodes`);
      stage = 4;
    }
  }
  assert.ok(hasCam && hasLight && hasEnv && hasFloor && hasCollision, `${label}: missing required 3D scene nodes`);
}

function verifyWebHtmlWorld(webOutput) {
  const html = readFileSync(webOutput.path, 'utf8');
  const bytes = Buffer.byteLength(html, 'utf8');
  assert.ok(bytes < MAX_WORLD_HTML_BYTES, `${webOutput.slug}: ${bytes} B >= ${MAX_WORLD_HTML_BYTES} B`);
  assert.ok(html.includes('<canvas'), `${webOutput.slug}: missing <canvas>`);
  assert.ok(html.includes('data-hud="true"'), `${webOutput.slug}: missing data-hud="true"`);

  const hits = scanCleanRoomAndBrands(webOutput.file, html, { checkUrls: true });
  assert.deepEqual(hits, [], `${webOutput.slug}: firewall violations: ${hits.join('; ')}`);

  const scriptMatches = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scriptMatches.length >= 1, `${webOutput.slug}: missing inline <script>`);
  for (let i = 0; i < scriptMatches.length; i++) {
    // Parse JS syntax via node:vm Script without executing browser DOM
    new Script(scriptMatches[i][1], { filename: `${webOutput.slug}#script${i}` });
  }
  return { slug: webOutput.slug, file: relative(ARCADE_ROOT, webOutput.path).replace(/\\/g, '/'), bytes };
}

function runHeadlessGodotAtRate(godotBin, projDir, godotSlug, hz) {
  const tempAppData = mkdtempSync(join(tmpdir(), `wishsmith_gd4_${godotSlug}_${hz}_`));
  const expectedTicks = hz >= 240 ? 720 : 180;
  try {
    const t0 = Date.now();
    const res = spawnSync(
      godotBin,
      [
        '--headless',
        '--audio-driver',
        'Dummy',
        '--fixed-fps',
        String(hz),
        '--path',
        projDir,
        '--script',
        'res://scripts/sim_harness_180.gd',
        '--physics-ticks-per-second',
        String(hz),
      ],
      {
        encoding: 'utf8',
        timeout: 60000,
        env: {
          ...process.env,
          APPDATA: tempAppData,
          LOCALAPPDATA: tempAppData,
          XDG_DATA_HOME: tempAppData,
          XDG_CONFIG_HOME: tempAppData,
        },
      }
    );
    const durationMs = Date.now() - t0;
    const combined = `${res.stdout || ''}\n${res.stderr || ''}`;
    assert.equal(res.status, 0, `${godotSlug} @ ${hz}Hz exited with ${res.status}:\n${combined}`);

    const errRegexes = [/SCRIPT ERROR:/i, /Parse Error:/i, /USER SCRIPT ERROR:/i, /SIM_HARNESS_180_FAIL/i, /^ERROR:/m];
    for (const rx of errRegexes) {
      assert.ok(!rx.test(combined), `${godotSlug} @ ${hz}Hz emitted error matching ${rx}:\n${combined}`);
    }

    const expectedMarker = `SIM_HARNESS_180_PASS ${godotSlug} ${expectedTicks} orphan_delta=0`;
    assert.ok(
      combined.includes(expectedMarker),
      `${godotSlug} @ ${hz}Hz missing '${expectedMarker}' in output:\n${combined}`
    );
    return { hz, ticks: expectedTicks, orphan_delta: 0, duration_ms: durationMs };
  } finally {
    try {
      rmSync(tempAppData, { recursive: true });
    } catch {}
  }
}

export function runShowAndGenreWorldsVerification() {
  const tStart = Date.now();
  const build = buildShowAndGenreWorlds();
  assert.equal(build.manifestCount, 4, 'Expected 4 show & genre worlds');
  assert.equal(SHOW_AND_GENRE_WORLDS_MANIFEST.length, 4, 'Manifest must have 4 worlds');

  // 1. Audit both source .mjs files themselves for brand/clean-room firewall compliance
  for (const srcName of ['show_and_genre_worlds_factory.mjs', 'test_show_and_genre_worlds.mjs']) {
    const srcText = readFileSync(join(__dirname, srcName), 'utf8');
    const srcHits = scanCleanRoomAndBrands(srcName, srcText, { checkUrls: true });
    assert.deepEqual(srcHits, [], `${srcName} clean-room audit failed: ${srcHits.join('; ')}`);
  }

  // 2. Fuzz Loro `#room=` binary+CRC8 codec & CRDT merge across 200 seeded states
  const loroFuzz = fuzzLoroRoomBuzzerCodec(200);

  // 3. Verify all 4 WebGL2 HTML5 worlds
  const webSummary = build.webOutputs.map(verifyWebHtmlWorld);

  // 4. Verify all 4 Godot 4.4.1 worlds (static hygiene + live headless 60 Hz & 240 Hz)
  const godotBin = process.env.GODOT_BIN || DEFAULT_GODOT_BIN;
  assert.ok(existsSync(godotBin), `Godot 4.4.1 binary not found at: ${godotBin}`);

  const godotSummary = [];
  for (const proj of build.godotOutputs) {
    for (const f of proj.files) {
      const txt = readFileSync(f.path, 'utf8');
      const hits = scanCleanRoomAndBrands(`${proj.slug}/${f.relPath}`, txt, { checkUrls: true });
      assert.deepEqual(hits, [], `${proj.slug}/${f.relPath} firewall violations: ${hits.join('; ')}`);
      if (f.relPath.endsWith('.tscn')) {
        validateCanonicalTscn(txt, `${proj.slug}/${f.relPath}`);
      }
      if (f.relPath === 'scripts/main_world.gd') {
        assert.ok(!/\b1(?:\.0)?\s*\/\s*60(?:\.0)?\b/.test(txt), `${proj.slug}: hardcoded 1/60 in main_world.gd`);
      }
    }

    const run60 = runHeadlessGodotAtRate(godotBin, proj.dir, proj.slug, 60);
    const run240 = runHeadlessGodotAtRate(godotBin, proj.dir, proj.slug, 240);

    godotSummary.push({
      slug: proj.slug,
      dir: relative(ARCADE_ROOT, proj.dir).replace(/\\/g, '/'),
      files: proj.files.map((f) => ({ file: f.relPath, bytes: f.bytes })),
      totalBytes: proj.totalBytes,
      headless_60hz: run60,
      headless_240hz: run240,
    });
  }

  return {
    ok: true,
    worlds_verified: 4,
    loro_fuzz: loroFuzz,
    web_worlds: webSummary,
    godot_worlds: godotSummary,
    total_duration_ms: Date.now() - tStart,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const summary = runShowAndGenreWorldsVerification();
  console.log('SHOW_AND_GENRE_4WORLDS_VERIFIED_OK');
  console.log(JSON.stringify(summary, null, 2));
}
