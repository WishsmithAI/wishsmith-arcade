#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Pillar 3: All 6 Flagship Vertical Productions Verifier
 * (`foundry/test_flagships_v3_six_verticals.mjs`)
 *
 * Pure Node.js built-ins (zero external npm dependencies):
 *   - Builds all 6 Flagship Vertical HTML5/WebGL2 productions + `index.html` + 3 episodes.
 *   - Verifies `< 98,304 B` (`< 96 KB`) per HTML, `0` external URLs, `0` blacklisted brand
 *     tokens, `0` PII/local-path leaks, valid inline `<script>` JS via `node:vm`, and
 *     strict 0-socket COPPA airgap.
 *   - Verifies domain invariants across all 6 verticals:
 *     1) 24 bilingual pages + 15 visemes in Flagship 1
 *     2) 120 family prompts across 7 rounds + <=61B Loro `#room=` CRDT in Flagship 2
 *     3) 3 `< 40 KB` `.metastream.json` + 3 matching `.vtt` tracks in Flagship 3
 *     4) 3 sectors + `Math.floor(... * 12) / 12` 12-FPS brickfilm toggle in Flagship 4
 *     5) All 7 scientific dinosaur genera + 24-tick URDF + 2-bone FABRIK IK in Flagship 5
 *     6) 5 STEM labs + Glicko-2 (`0.75` target win prob) + 0-socket airgap in Flagship 6
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

import {
  ARCADE_ROOT,
  FLAGSHIPS_V3_MANIFEST,
  HOMESCHOOL_5_LABS,
  MAX_FLAGSHIP_HTML_BYTES,
  MAX_METASTREAM_BYTES,
  PALEOPARK_7_GENERA,
  buildAllSixVerticalFlagships,
} from './flagships_v3_six_verticals_factory.mjs';
import {
  MAX_LORO_ROOM_HASH_BYTES,
  decodeLoroRoomBuzzerHash,
} from './show_and_genre_worlds_factory.mjs';
import { scanTextFirewall } from './verify_rlvr_cleanroom.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

function buildCleanRoomRules() {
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
  const urlTokens = [
    j('ht', 'tp', '://'),
    j('ht', 'tp', 's://'),
  ];
  const piiTokens = [
    j('C:', '\\', 'Us', 'ers', '\\'),
    j('@', 'gm', 'ail', '.c', 'om'),
  ];
  return { bannedBrands, urlTokens, piiTokens };
}

function scanCleanRoom(label, text) {
  const { bannedBrands, urlTokens, piiTokens } = buildCleanRoomRules();
  const lower = String(text || '').toLowerCase();
  const hits = [];

  for (const term of bannedBrands) {
    if (lower.includes(term)) hits.push(`${label}:banned_brand(${term})`);
  }
  for (const u of urlTokens) {
    if (lower.includes(u)) hits.push(`${label}:external_url(${u})`);
  }
  for (const p of piiTokens) {
    if (lower.includes(p.toLowerCase())) hits.push(`${label}:pii_or_path(${p})`);
  }
  hits.push(...scanTextFirewall(label, text));
  return hits;
}

function verifyZeroSockets(label, html) {
  const forbiddenNetRx = /\b(?:fetch\s*\(|new\s+WebSocket\b|XMLHttpRequest\b|navigator\.sendBeacon\b|RTCPeerConnection\b)/;
  assert.equal(forbiddenNetRx.test(html), false, `${label}: COPPA 0-socket airgap violated`);
}

function verifyInlineScripts(label, html) {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1, `${label}: expected at least 1 inline <script>`);
  for (let i = 0; i < scripts.length; i++) {
    const code = scripts[i][1];
    assert.ok(code.trim().length > 20, `${label}: script #${i} unexpectedly empty`);
    // Throws SyntaxError if invalid JavaScript
    new Script(code, { filename: `${label}#script${i}.js` });
  }
  return scripts.length;
}

export function runSixVerticalFlagshipsV3Verification() {
  const built = buildAllSixVerticalFlagships();
  assert.equal(built.ok, true);
  assert.equal(built.htmlOutputs.length, 7, 'Expected 6 flagships + index.html');
  assert.equal(built.episodeOutputs.length, 3, 'Expected 3 standalone episodes');

  const htmlByFile = new Map();
  const byteReport = {};

  for (const h of built.htmlOutputs) {
    assert.equal(existsSync(h.path), true, `Missing generated HTML: ${h.file}`);
    const html = readFileSync(h.path, 'utf8');
    const bytes = Buffer.byteLength(html, 'utf8');
    assert.ok(bytes < MAX_FLAGSHIP_HTML_BYTES, `${h.file}: ${bytes} B >= ${MAX_FLAGSHIP_HTML_BYTES} B`);
    assert.ok(html.includes('<canvas'), `${h.file}: missing <canvas>`);
    assert.ok(html.includes('data-hud="true"'), `${h.file}: missing data-hud="true"`);

    const fwHits = scanCleanRoom(h.file, html);
    assert.deepEqual(fwHits, [], `${h.file}: firewall violations: ${fwHits.join('; ')}`);
    verifyZeroSockets(h.file, html);
    verifyInlineScripts(h.file, html);

    htmlByFile.set(h.file, html);
    byteReport[h.file] = bytes;
  }

  // Flagship 1: 24 bilingual pages
  const f1 = htmlByFile.get('01_book1_lantern_fox_bilingual.html');
  const bookMatch = /const BOOK = (\{[\s\S]*?\});\nconst PALETTES/.exec(f1);
  assert.ok(bookMatch, 'Flagship 1: missing embedded BOOK payload');
  const bookObj = JSON.parse(bookMatch[1]);
  assert.equal(bookObj.pages.length, 24, 'Flagship 1: expected 24 pages');
  assert.equal(bookObj.visemes.length, 15, 'Flagship 1: expected 15 visemes');
  assert.equal(bookObj.foeHex, '#5B357E', 'Flagship 1: foe-only hex mismatch');
  assert.ok(bookObj.pages.every((p) => p.l.length === 3 && p.ke.length > 0 && p.ks.length > 0), 'Flagship 1: missing L1-L3 or EN/ES karaoke');

  // Flagship 2: 120 clean-room family prompts + 7 rounds + <=61B #room= Loro CRDT
  const f2 = htmlByFile.get('02_wishshow_party_120_edition.html');
  const showMatch = /const SHOW = (\{[\s\S]*?\});\nconst WHEEL_SLOTS/.exec(f2);
  assert.ok(showMatch, 'Flagship 2: missing embedded SHOW payload');
  const showObj = JSON.parse(showMatch[1]);
  assert.equal(showObj.rounds.length, 7, 'Flagship 2: expected 7 rounds');
  assert.equal(showObj.prompts.length, 120, 'Flagship 2: expected 120 family prompts');
  const hashBytes = Buffer.byteLength(showObj.initialHash, 'utf8');
  assert.ok(hashBytes <= MAX_LORO_ROOM_HASH_BYTES, `Flagship 2: #room= hash ${hashBytes} > ${MAX_LORO_ROOM_HASH_BYTES}`);
  const decodedRoom = decodeLoroRoomBuzzerHash(showObj.initialHash);
  assert.equal(decodedRoom.roomId, 0x57534831);

  // Flagship 3: 3 < 40 KB .metastream.json + 3 .vtt subtitle tracks
  const f3 = htmlByFile.get('03_cartoon_miniseries_3ep_player.html');
  assert.ok(f3.includes('Ep 1: The Clockwork Acorn') && f3.includes('Ep 2: Mystery at Coral Reef') && f3.includes('Ep 3: The Starlight Talent Show'));
  const expectedMetaFiles = [
    'ep01_clockwork_acorn.metastream.json',
    'ep02_coral_reef_mystery.metastream.json',
    'ep03_starlight_talent_show.metastream.json',
  ];
  const expectedVttFiles = ['ep01_en_es.vtt', 'ep02_en_es.vtt', 'ep03_en_es.vtt'];
  const episodeBytes = {};
  built.episodeOutputs.forEach((ep, idx) => {
    assert.equal(ep.metastreamFile, expectedMetaFiles[idx]);
    assert.equal(ep.vttFile, expectedVttFiles[idx]);
    assert.equal(existsSync(ep.metastreamPath), true);
    assert.equal(existsSync(ep.vttPath), true);

    const metaRaw = readFileSync(ep.metastreamPath, 'utf8');
    const vttRaw = readFileSync(ep.vttPath, 'utf8');
    const metaBytes = Buffer.byteLength(metaRaw, 'utf8');
    const vttBytes = Buffer.byteLength(vttRaw, 'utf8');
    assert.ok(metaBytes < MAX_METASTREAM_BYTES, `${ep.metastreamFile}: ${metaBytes} B >= ${MAX_METASTREAM_BYTES} B`);
    assert.ok(vttRaw.startsWith('WEBVTT'), `${ep.vttFile}: missing WEBVTT header`);

    const parsed = JSON.parse(metaRaw);
    assert.equal(parsed.oculus_15_visemes.length, 15);
    assert.ok(parsed.beats.length >= 6);
    assert.deepEqual(scanCleanRoom(ep.metastreamFile, metaRaw), []);
    assert.deepEqual(scanCleanRoom(ep.vttFile, vttRaw), []);

    episodeBytes[ep.metastreamFile] = metaBytes;
    episodeBytes[ep.vttFile] = vttBytes;
  });

  // Flagship 4: 3 sectors + Math.floor(t * 12) / 12 brickfilm mode + Peg-Pals + 2P gamepad
  const f4 = htmlByFile.get('04_snapbrick_3sector_campaign.html');
  assert.ok(f4.includes('Sector 1: Orbital Stud Dock'), 'Flagship 4: missing Sector 1');
  assert.ok(f4.includes('Sector 2: Telekinetic Chasm'), 'Flagship 4: missing Sector 2');
  assert.ok(f4.includes('Sector 3: Clockwork Core Boss'), 'Flagship 4: missing Sector 3');
  assert.ok(/Math\.floor\([^)]*\*\s*12\)\s*\/\s*12/.test(f4), 'Flagship 4: missing floor(t * 12) / 12 brickfilm quantizer');
  assert.ok(f4.includes('Peg-Pal'), 'Flagship 4: missing rounded-capsule Peg-Pals');
  assert.ok(f4.includes('getGamepads'), 'Flagship 4: missing Gamepad API support');

  // Flagship 5: All 7 scientific dinosaur genera + 24-tick URDF + 2-bone FABRIK IK
  const f5 = htmlByFile.get('05_shiftmech_paleopark_full_sim.html');
  for (const genus of PALEOPARK_7_GENERA) {
    assert.ok(f5.includes(genus), `Flagship 5: missing scientific genus ${genus}`);
  }
  assert.ok(f5.includes('solve2BoneFabrik'), 'Flagship 5: missing 2-bone FABRIK IK solver');
  assert.ok(f5.includes('morphTicks: 24'), 'Flagship 5: missing 24-tick URDF morph');

  // Flagship 6: 5 STEM labs + Glicko-2 (0.75 win prob) + 0-socket COPPA airgap
  const f6 = htmlByFile.get('06_homeschool_5lab_stem_suite.html');
  const labsMatch = /const LABS = (\[[\s\S]*?\]);\nconst cv/.exec(f6);
  assert.ok(labsMatch, 'Flagship 6: missing embedded LABS payload');
  const labsObj = JSON.parse(labsMatch[1]);
  assert.equal(labsObj.length, 5, 'Flagship 6: expected 5 STEM labs');
  for (let i = 0; i < HOMESCHOOL_5_LABS.length; i++) {
    assert.equal(labsObj[i].name, HOMESCHOOL_5_LABS[i].name, `Flagship 6: lab #${i + 1} mismatch`);
  }
  assert.ok(f6.includes('TARGET_WIN_PROB = 0.75'), 'Flagship 6: missing Glicko-2 0.75 win prob target');
  assert.ok(f6.includes('updateGlicko2'), 'Flagship 6: missing Glicko-2 rating update');
  assert.ok(f6.includes('COPPA AIRGAP: 0 SOCKETS'), 'Flagship 6: missing COPPA airgap indicator');

  // Index launcher links all 6 flagships
  const idxHtml = htmlByFile.get('index.html');
  for (const item of FLAGSHIPS_V3_MANIFEST) {
    assert.ok(idxHtml.includes(`href="${item.file}"`), `index.html: missing link to ${item.file}`);
  }

  // Also clean-room scan the new factory & book1 source files themselves
  const sourceChecks = [
    join(ARCADE_ROOT, 'foundry', 'flagships_v3_six_verticals_factory.mjs'),
    join(ARCADE_ROOT, 'foundry', 'test_flagships_v3_six_verticals.mjs'),
    resolve(ARCADE_ROOT, '..', 'wishsmith-forge', 'packages', 'storybook-companion', 'flagship_book1_lantern_fox.mjs'),
  ];
  for (const sp of sourceChecks) {
    const srcText = readFileSync(sp, 'utf8');
    const srcHits = scanCleanRoom(sp.split(/[\\/]/).pop(), srcText);
    assert.deepEqual(srcHits, [], `Source clean-room firewall violation in ${sp}: ${srcHits.join('; ')}`);
  }

  const summary = {
    ok: true,
    flagships_verified: 6,
    html_limit_bytes: MAX_FLAGSHIP_HTML_BYTES,
    metastream_limit_bytes: MAX_METASTREAM_BYTES,
    book1_pages: bookObj.pages.length,
    wishshow_prompts: showObj.prompts.length,
    wishshow_room_hash_bytes: hashBytes,
    episodes_verified: built.episodeOutputs.length,
    snapbrick_sectors: 3,
    paleopark_genera: PALEOPARK_7_GENERA.length,
    stem_labs: HOMESCHOOL_5_LABS.length,
    glicko2_target_win_prob: 0.75,
    external_urls: 0,
    banned_brand_tokens: 0,
    coppa_sockets: 0,
    html_bytes: byteReport,
    episode_bytes: episodeBytes,
  };
  console.log('SIX_VERTICAL_FLAGSHIPS_V3_VERIFIED_OK', JSON.stringify(summary));
  return summary;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  runSixVerticalFlagshipsV3Verification();
}
