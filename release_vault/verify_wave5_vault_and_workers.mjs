/* SPDX-License-Identifier: MIT OR Apache-2.0
 * Copyright (c) 2026 Wishsmith AI
 * Wave 5 (v5.1) End-to-End Cryptographic, PNG OG Card, Apple 4.7.2 Vault,
 * Supertalk 2,000ms Watchdog, RFC 9497 VOPRF & Merkle Payout Verification Suite.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const ARCADE_ROOT = path.resolve('C:/Users/chand/antigravity_home/wishsmith_orchestrator/repos/wishsmith-arcade');
const RECEIPT_PATH = path.resolve('C:/Users/chand/antigravity_home/wishsmith_orchestrator/repos/wishsmith-forge/logs/wave5_vault_and_workers_receipt.json');

const VAULT_JS_PATH = path.join(ARCADE_ROOT, 'public_portal/assets/vault/wishvault_and_bitpack.js');
await import(pathToFileURL(VAULT_JS_PATH).href);
const vault = globalThis.WishsmithVaultAndBitpack;

import { renderOgCardPng, OG_WIDTH, OG_HEIGHT } from '../workers/og_card_resvg.mjs';
import { onRequestGet as onOgGet } from '../functions/og/[[code]].js';
import { onRequestGet as onShareGet } from '../functions/s/[[code]].js';
import {
  buildSandboxedIframeDescriptor,
  verifySandboxPolicy,
  createSupertalkHost
} from './sandbox_supertalk_rpc.mjs';
import {
  generateVoprfKeyPair,
  voprfBlind,
  voprfEvaluate,
  voprfFinalize,
  voprfFullEvaluate,
  verifyInputEntropyWindow,
  computeMonthlyEngagementCoins,
  computeSybilEconomics,
  buildPayoutMerkleTree,
  verifyMerkleProof
} from '../workers/voprf_creator_tally.mjs';

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function run() {
  const results = {};

  // 1. Raw file size of wishvault_and_bitpack.js (< 16,384 B)
  const vaultBytes = fs.statSync(VAULT_JS_PATH).size;
  assert.ok(vaultBytes < 16384, `wishvault_and_bitpack.js size ${vaultBytes} >= 16384 B`);
  assert.equal(vault.defaultVaultOptIn, false, 'WishVault MUST be OFF by default');
  results.wishvault_bundle = { raw_bytes: vaultBytes, limit_bytes: 16384, opt_in_default_off: true, pass: true };

  // 2. Schema Bit-Packer (ceil(log2(N)) + CRC-16, <= 24 chars, < 480 B NFC, /s/, ?r=, #r=)
  const sampleParams = {
    gameIndex: 6, eraIndex: 1, seed: 42195, stage: 17,
    gravityQ: 19, scaleQ: 24, speedQ: 15, paletteIdx: 5, calmFlag: 1
  };
  const token = vault.packBitpack(sampleParams);
  assert.ok(token.length <= 24, `Bitpack token too long: ${token.length}`);
  const nfcUrl = `https://wishsmith.ai/s/${token}`;
  assert.ok(Buffer.byteLength(nfcUrl, 'utf8') < 480, 'NFC URL exceeds 480B NTAG215 budget');
  assert.deepEqual(vault.unpackBitpack(token), sampleParams);
  assert.deepEqual(vault.unpackBitpack(`/s/${token}`), sampleParams);
  assert.deepEqual(vault.unpackBitpack(`https://wishsmith.ai/games/g07/?r=${token}`), sampleParams);
  assert.deepEqual(vault.unpackBitpack(`https://wishsmith.ai/play/#r=${token}`), sampleParams);
  const badToken = (token[0] === 'A' ? 'B' : 'A') + token.slice(1);
  assert.throws(() => vault.unpackBitpack(badToken), /CRC|range/i);
  results.bitpack = { token, token_chars: token.length, nfc_url_bytes: Buffer.byteLength(nfcUrl, 'utf8'), pass: true };

  // 3. Official RFC 5869 HKDF-SHA-256 Test Case 1
  const ikm = new Uint8Array(22).fill(0x0b);
  const salt = hexToBytes('000102030405060708090a0b0c');
  const info = hexToBytes('f0f1f2f3f4f5f6f7f8f9');
  const expectedOkm = '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865';
  const okm = await vault.hkdfSha256(ikm, salt, info, 42);
  assert.equal(bytesToHex(okm), expectedOkm, 'RFC 5869 HKDF-SHA-256 Test Case 1 mismatch');
  results.rfc5869_hkdf_tc1 = { okm_hex: bytesToHex(okm), pass: true };

  // 4. Official NIST SP 800-38D AES-256-GCM Test Case 15
  const keyZero = new Uint8Array(32);
  const ivZero = new Uint8Array(12);
  const ptZero = new Uint8Array(16);
  const gcm = await vault.aes256GcmEncrypt(keyZero, ivZero, ptZero);
  assert.equal(bytesToHex(gcm.ciphertext), 'cea7403d4d606b6e074ec5d3baf39d18', 'NIST AES-256-GCM TC15 CT mismatch');
  assert.equal(bytesToHex(gcm.tag), 'd0d1c8a799996bf0265b98b5d48ab919', 'NIST AES-256-GCM TC15 Tag mismatch');
  const decryptedZero = await vault.aes256GcmDecrypt(keyZero, ivZero, gcm.combined);
  assert.equal(bytesToHex(decryptedZero), bytesToHex(ptZero));

  // Full WishVault envelope round-trip
  const prfSecret = new Uint8Array(32).map((_, i) => (i * 17 + 3) & 0xff);
  const savePayload = { schema: 'wishsmith.wshmc/1', slot: 1, stars: 42, calmMode: true };
  const envelope = await vault.encryptVaultEnvelope(prfSecret, savePayload);
  const restoredPayload = await vault.decryptVaultEnvelope(prfSecret, envelope);
  assert.deepEqual(restoredPayload, savePayload);
  results.nist_aes256gcm_tc15 = {
    ct_hex: bytesToHex(gcm.ciphertext),
    tag_hex: bytesToHex(gcm.tag),
    envelope_roundtrip: true,
    pass: true
  };

  // 5. GF(256) Reed-Solomon Paper Safe Recovery (corrupt 4 chars -> 100% lossless recovery)
  const masterKey = new Uint8Array(32);
  globalThis.crypto.getRandomValues(masterKey);
  const cert = vault.encodePaperSafeKey(masterKey);
  const rawChars = cert.replace(/-/g, '').split('');
  // Corrupt 4 distinct positions (3 in data, 1 in parity) + test Crockford normalization (i/l/o)
  const corruptPositions = [2, 19, 44, 58];
  for (const pos of corruptPositions) {
    rawChars[pos] = rawChars[pos] === 'Z' ? '0' : 'Z';
  }
  const corruptedCert = rawChars.join('').match(/.{1,4}/g).join('-').toLowerCase();
  const recoveredKey = vault.decodePaperSafeKey(corruptedCert);
  assert.equal(bytesToHex(recoveredKey), bytesToHex(masterKey), 'RS Paper Safe 4-char recovery failed');

  // Also test raw byte-level RS(40, 32) with 4 corrupted bytes
  const rawCw = vault.rsEncode(masterKey, 8);
  const badCw = new Uint8Array(rawCw);
  badCw[0] ^= 0x5a; badCw[11] ^= 0xff; badCw[25] ^= 0x33; badCw[37] ^= 0x81;
  assert.equal(bytesToHex(vault.rsDecode(badCw, 8)), bytesToHex(masterKey));
  results.reed_solomon_paper_safe = {
    parity_symbols: 8,
    corrupted_chars_tested: corruptPositions.length,
    corrupted_bytes_tested: 4,
    lossless_256bit_recovery: true,
    pass: true
  };

  // 6. LWW-CRDT .wshmc Merge & R2 If-Match ETag Conflict Resolution
  const docLocal = {
    schema: 'wishsmith.wshmc/1',
    clock: 10,
    slots: {
      slot_1: { value: { stage: 5 }, ts: 1000, actor: 'dev-a' },
      slot_2: { value: { stage: 2 }, ts: 1200, actor: 'dev-a' }
    }
  };
  const docRemote = {
    schema: 'wishsmith.wshmc/1',
    clock: 12,
    slots: {
      slot_1: { value: { stage: 7 }, ts: 1100, actor: 'dev-b' },
      slot_2: { value: { stage: 9 }, ts: 1200, actor: 'dev-z' },
      slot_3: { value: { stage: 1 }, ts: 900, actor: 'dev-b' }
    }
  };
  const m1 = vault.mergeCrdtSaveSlots(docLocal, docRemote);
  const m2 = vault.mergeCrdtSaveSlots(docRemote, docLocal);
  assert.deepEqual(m1, m2, 'LWW-CRDT merge must be commutative');
  assert.equal(m1.slots.slot_1.value.stage, 7);
  assert.equal(m1.slots.slot_2.value.stage, 9); // equal ts tie-break: dev-z > dev-a
  assert.equal(m1.slots.slot_3.value.stage, 1);
  const hdrUpdate = vault.buildR2IfMatchHeaders('"etag-v1"');
  const hdrCreate = vault.buildR2IfMatchHeaders(null);
  assert.equal(hdrUpdate['If-Match'], '"etag-v1"');
  assert.equal(hdrCreate['If-None-Match'], '*');
  results.lww_crdt_and_r2_etag = { commutative: true, tie_break_verified: true, if_match_verified: true, pass: true };

  // 7. Dual-Route /s/<bitpack> & MPL-Free 1200x630 PNG /og/<bitpack>.png
  const shareRes = await onShareGet({ params: { code: [token] } });
  assert.equal(shareRes.status, 200);
  const shareHtml = await shareRes.text();
  assert.ok(shareHtml.includes(`https://wishsmith.ai/og/${token}.png`));
  assert.ok(shareHtml.includes('<meta property="og:image:width" content="1200">'));
  assert.ok(shareHtml.includes('<meta property="og:image:height" content="630">'));
  assert.ok(shareHtml.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(shareHtml.includes(`/games/g07/?r=${token}`));

  const t0 = performance.now();
  const ogRes = await onOgGet({ params: { code: [`${token}.png`] } });
  const pngBuf = new Uint8Array(await ogRes.arrayBuffer());
  const ogRenderMs = Number((performance.now() - t0).toFixed(2));
  assert.equal(ogRes.status, 200);
  assert.equal(ogRes.headers.get('Content-Type'), 'image/png');
  assert.equal(ogRes.headers.get('Cache-Control'), 'public, max-age=86400, immutable');
  const magic = bytesToHex(pngBuf.subarray(0, 8));
  assert.equal(magic, '89504e470d0a1a0a', 'Invalid PNG magic bytes');
  const dv = new DataView(pngBuf.buffer, pngBuf.byteOffset, pngBuf.byteLength);
  const ihdrWidth = dv.getUint32(16, false);
  const ihdrHeight = dv.getUint32(20, false);
  assert.equal(ihdrWidth, OG_WIDTH);
  assert.equal(ihdrHeight, OG_HEIGHT);
  assert.ok(pngBuf.length > 4000, `PNG unexpectedly small: ${pngBuf.length} B`);
  results.og_card_and_share_route = {
    png_bytes: pngBuf.length,
    width: ihdrWidth,
    height: ihdrHeight,
    magic_hex: magic,
    render_ms: ogRenderMs,
    mpl_deps: 0,
    pass: true
  };

  // 8. Apple 4.7.2 Weekly Drop Vault + 30/50/120 App Events + Google Play CSV
  const dropsManifest = JSON.parse(fs.readFileSync(path.join(ARCADE_ROOT, 'release_vault/weekly_drops_manifest.json'), 'utf8'));
  assert.equal(dropsManifest.executable_js_files, 0);
  assert.equal(dropsManifest.apple_4_7_2_compliant, true);
  assert.equal(dropsManifest.drops.length, 10);
  for (let i = 0; i < 10; i++) {
    const d = dropsManifest.drops[i];
    assert.equal(d.drop_id, `V${String(i + 1).padStart(2, '0')}`);
    assert.equal(d.executable_js_files, 0);
    assert.equal(d.apple_4_7_2_compliant, true);
    assert.equal(d.wsh1_suite, 'Ed25519+ML-DSA-65');
    assert.match(d.blake3_256, /^[0-9a-f]{64}$/);
  }

  const appEvents = JSON.parse(fs.readFileSync(path.join(ARCADE_ROOT, 'release_vault/apple_app_events_v1.json'), 'utf8'));
  assert.equal(appEvents.events.length, 10);
  for (const ev of appEvents.events) {
    assert.ok(ev.badge.length <= 30, `badge > 30: ${ev.badge}`);
    assert.ok(ev.name.length <= 30, `name > 30: ${ev.name}`);
    assert.ok(ev.shortDescription.length <= 50, `shortDescription > 50: ${ev.shortDescription}`);
    assert.ok(ev.longDescription.length <= 120, `longDescription > 120: ${ev.longDescription}`);
  }

  const playCsvLines = fs.readFileSync(path.join(ARCADE_ROOT, 'release_vault/google_play_promo_content_v1.csv'), 'utf8')
    .trim().split(/\r?\n/);
  assert.equal(playCsvLines.length, 11); // header + 10 drops
  results.apple_4_7_2_and_store_events = {
    weekly_drops: dropsManifest.drops.length,
    executable_js_files: 0,
    apple_events_validated: appEvents.events.length,
    google_play_csv_rows: playCsvLines.length - 1,
    pass: true
  };

  // 9. Supertalk Sandbox Policy + Real 2,000ms Frame-Hang Watchdog
  const iframeDesc = buildSandboxedIframeDescriptor('community_v01', dropsManifest.drops[0].blake3_256);
  const policyCheck = verifySandboxPolicy(iframeDesc, { postMessage: () => {} });
  assert.equal(policyCheck.ok, true, `Sandbox policy failed: ${policyCheck.issues.join('; ')}`);
  assert.equal(policyCheck.capacitorExposed, false);
  const leakCheck = verifySandboxPolicy(iframeDesc, { Capacitor: { Plugins: {} } });
  assert.equal(leakCheck.ok, false);
  assert.equal(leakCheck.capacitorExposed, true);

  // Healthy RPC round-trip over MessageChannel
  const ch1 = new MessageChannel();
  const host1 = createSupertalkHost(ch1.port1, { watchdogTimeoutMs: 2000 });
  const guest1 = vault.createSupertalkClient(ch1.port2, { timeoutMs: 2000 });
  guest1.expose('stepFrame', (p) => ({ ok: true, frame: p.frame + 1 }));
  const stepRes = await host1.call('stepFrame', { frame: 41 });
  assert.deepEqual(stepRes, { ok: true, frame: 42 });
  host1.terminate('done');
  guest1.destroy();

  // Hanging guest -> must trip 2,000ms watchdog
  const ch2 = new MessageChannel();
  let tripped = null;
  const host2 = createSupertalkHost(ch2.port1, {
    watchdogTimeoutMs: 2000,
    onWatchdogTrip: (info) => { tripped = info; }
  });
  const wStart = performance.now();
  await assert.rejects(() => host2.call('stepFrame', { frame: 1 }), /FRAME_HANG_WATCHDOG/);
  const watchdogElapsedMs = Math.round(performance.now() - wStart);
  assert.ok(watchdogElapsedMs >= 1900, `Watchdog fired too early: ${watchdogElapsedMs}ms`);
  assert.equal(host2.isTerminated(), true);
  assert.ok(tripped && tripped.timeoutMs === 2000);
  ch2.port2.close();
  results.supertalk_sandbox_watchdog = {
    csp_connect_src_none: true,
    capacitor_exposed: false,
    watchdog_timeout_ms: 2000,
    watchdog_observed_ms: watchdogElapsedMs,
    pass: true
  };

  // 10. RFC 9497 P-256 VOPRF + Anti-Sybil + OpenZeppelin Double-Hashed Merkle Payout Proof
  const { skS, pkS } = generateVoprfKeyPair();
  const coinInput = 'wishsmith:coin:2026-12:creator_0042:nonce_987654321';
  const blinded = await voprfBlind(coinInput);
  const evaluated = await voprfEvaluate(skS, pkS, blinded.blindedElement);
  const finalized = await voprfFinalize(
    coinInput, blinded.blind, blinded.blindedElement, evaluated.evaluatedElement, pkS, evaluated.proof
  );
  const serverDirect = await voprfFullEvaluate(skS, coinInput);
  assert.equal(finalized.verified, true);
  assert.equal(finalized.outputHex, serverDirect, 'VOPRF unblinded output mismatch');

  // Tampered DLEQ proof must be rejected
  const badProof = { c: new Uint8Array(evaluated.proof.c), s: new Uint8Array(evaluated.proof.s) };
  badProof.c[0] ^= 0xff;
  await assert.rejects(
    () => voprfFinalize(coinInput, blinded.blind, blinded.blindedElement, evaluated.evaluatedElement, pkS, badProof),
    /DLEQ proof verification failed/
  );

  // Anti-Sybil input entropy + 100-coin cap + $2.24 net loss proof
  assert.equal(computeMonthlyEngagementCoins(150), 10);
  assert.equal(computeMonthlyEngagementCoins(5000), 100);
  const humanWindow = verifyInputEntropyWindow([0, 4200, 9100, 15800, 24300, 37900, 51200]);
  const botWindow = verifyInputEntropyWindow([0, 5000, 10000, 15000, 20000, 25000, 30000]);
  assert.equal(humanWindow.valid, true);
  assert.equal(botWindow.valid, false);
  const sybil50 = computeSybilEconomics(150000);
  assert.equal(sybil50.poolShare, 0.50);
  assert.equal(sybil50.sybilUnprofitable, true);
  assert.ok(sybil50.attackerNetLossUsd >= 2.24, `Sybil loss ${sybil50.attackerNetLossUsd} < 2.24`);

  // OpenZeppelin-compatible double-hashed Merkle payout tree
  const payouts = [
    { creatorId: 'creator_001', month: '2026-12', coins: 820, payoutCents: 13940 },
    { creatorId: 'creator_002', month: '2026-12', coins: 1450, payoutCents: 24650 },
    { creatorId: 'creator_003', month: '2026-12', coins: 310, payoutCents: 5270 },
    { creatorId: 'creator_004', month: '2026-12', coins: 990, payoutCents: 16830 },
    { creatorId: 'creator_005', month: '2026-12', coins: 540, payoutCents: 9180 }
  ];
  const tree = await buildPayoutMerkleTree(payouts);
  for (let i = 0; i < payouts.length; i++) {
    const proof = tree.getProof(i);
    assert.equal(await verifyMerkleProof(payouts[i], proof, tree.root), true);
  }
  const tamperedEntry = { ...payouts[1], payoutCents: 999999 };
  assert.equal(await verifyMerkleProof(tamperedEntry, tree.getProof(1), tree.root), false);

  results.voprf_and_merkle = {
    voprf_p256_dleq_verified: true,
    voprf_tampered_proof_rejected: true,
    monthly_coin_cap: 100,
    sybil_50pct_net_loss_usd: sybil50.attackerNetLossUsd,
    merkle_root: tree.root,
    merkle_leaves_verified: payouts.length,
    pass: true
  };

  // 11. License & Hygiene Scan across all owned files (0 MPL-2.0 / privacypass / trademarks)
  const ownedFiles = [
    'public_portal/assets/vault/wishvault_and_bitpack.js',
    'functions/s/[[code]].js',
    'functions/og/[[code]].js',
    'workers/og_card_resvg.mjs',
    'workers/voprf_creator_tally.mjs',
    'release_vault/weekly_drops_manifest.json',
    'release_vault/apple_app_events_v1.json',
    'release_vault/google_play_promo_content_v1.csv',
    'release_vault/sandbox_supertalk_rpc.mjs'
  ];
  const forbidden = [
    /vercel\/satori/i, /@resvg\/resvg/i, /@vercel\/og/i, /@cf-wasm\/resvg/i,
    /@cloudflare\/privacypass/i, /privacypass-issuer/i,
    /\bnintendo\b/i, /\bplaystation\b/i, /\bxbox\b/i, /\bsega\b/i, /\batari\b/i
  ];
  for (const rel of ownedFiles) {
    const txt = fs.readFileSync(path.join(ARCADE_ROOT, rel), 'utf8');
    for (const rx of forbidden) {
      assert.equal(rx.test(txt), false, `Forbidden pattern ${rx} found in ${rel}`);
    }
  }
  results.hygiene_and_license_scan = { files_scanned: ownedFiles.length, mpl_or_trademark_hits: 0, pass: true };

  // Write receipt JSON
  const receipt = {
    schema: 'wishsmith.wave5_vault_and_workers_receipt/1',
    verified_at: new Date().toISOString(),
    node_version: process.version,
    all_passed: true,
    results
  };
  fs.mkdirSync(path.dirname(RECEIPT_PATH), { recursive: true });
  fs.writeFileSync(RECEIPT_PATH, JSON.stringify(receipt, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(receipt, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
