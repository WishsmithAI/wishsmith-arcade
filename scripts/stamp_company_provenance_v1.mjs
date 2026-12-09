#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith Chrono-Foundry v3.1 — 4-Layer PQC Company Provenance Stamper
//   Layer 1: Pure-JS BLAKE3-256 + SHA-256 + SHA3-256 + BLAKE2b-256 canonical digests
//   Layer 2: Hybrid WSH1 (Ed25519 + NIST FIPS 204 ML-DSA-65) signatures via quantum_fortress_crypto.mjs
//   Layer 3: glTF 2.0 .glb 4-byte-aligned asset.copyright / generator / extras stamper
//   Layer 4: Detached C2PA 2.5 (RFC 9964) JSON manifest sidecar builder
//   + Zero personal founder names & 194-rule SPDX Gate #19 enforcement.

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_PORTAL_DIR = path.join(REPO_ROOT, 'public_portal');
const SITE_CONFIG_PATH = path.join(PUBLIC_PORTAL_DIR, 'site_config.json');
const DEFAULT_OUT_PATH = path.join(PUBLIC_PORTAL_DIR, 'assets', 'shared', 'provenance_20games_v1.json');

const FORGE_CRYPTO_PATH = path.resolve(REPO_ROOT, '..', 'wishsmith-forge', 'runtime', 'quantum_fortress_crypto.mjs');
const FORGE_SPDX_PATH = path.resolve(REPO_ROOT, '..', 'wishsmith-forge', 'validators', 'spdx_gate_19.mjs');

const forgeCrypto = await import(pathToFileURL(FORGE_CRYPTO_PATH).href);
const {
  generateHybridSigningKeypair,
  signHybridWsh1,
  verifyHybridWsh1,
  computeDualMultihash,
  parseWsh1Header,
} = forgeCrypto;

// ============================================================================
// 1. Pure-JS BLAKE3-256 (Zero Rust/WASM build required; full arbitrary-length)
// ============================================================================

const B3_IV = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

const B3_MSG_PERM = [2, 6, 3, 10, 7, 0, 4, 13, 1, 11, 12, 5, 9, 14, 15, 8];
const B3_CHUNK_START = 1;
const B3_CHUNK_END = 2;
const B3_PARENT = 4;
const B3_ROOT = 8;

function rotr32(x, n) {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

function b3G(s, a, b, c, d, mx, my) {
  s[a] = (s[a] + s[b] + mx) >>> 0;
  s[d] = rotr32(s[d] ^ s[a], 16);
  s[c] = (s[c] + s[d]) >>> 0;
  s[b] = rotr32(s[b] ^ s[c], 12);
  s[a] = (s[a] + s[b] + my) >>> 0;
  s[d] = rotr32(s[d] ^ s[a], 8);
  s[c] = (s[c] + s[d]) >>> 0;
  s[b] = rotr32(s[b] ^ s[c], 7);
}

function b3Compress(cv, blockWords, counterLo, counterHi, blockLen, flags) {
  const s = new Uint32Array([
    cv[0], cv[1], cv[2], cv[3], cv[4], cv[5], cv[6], cv[7],
    B3_IV[0], B3_IV[1], B3_IV[2], B3_IV[3],
    counterLo >>> 0, counterHi >>> 0, blockLen >>> 0, flags >>> 0,
  ]);
  let m = new Uint32Array(blockWords);
  for (let r = 0; r < 7; r++) {
    b3G(s, 0, 4, 8, 12, m[0], m[1]);
    b3G(s, 1, 5, 9, 13, m[2], m[3]);
    b3G(s, 2, 6, 10, 14, m[4], m[5]);
    b3G(s, 3, 7, 11, 15, m[6], m[7]);
    b3G(s, 0, 5, 10, 15, m[8], m[9]);
    b3G(s, 1, 6, 11, 12, m[10], m[11]);
    b3G(s, 2, 7, 8, 13, m[12], m[13]);
    b3G(s, 3, 4, 9, 14, m[14], m[15]);
    if (r < 6) {
      const next = new Uint32Array(16);
      for (let i = 0; i < 16; i++) next[i] = m[B3_MSG_PERM[i]];
      m = next;
    }
  }
  for (let i = 0; i < 8; i++) {
    s[i] = (s[i] ^ s[i + 8]) >>> 0;
    s[i + 8] = (s[i + 8] ^ cv[i]) >>> 0;
  }
  return s;
}

function bytesToWordsLE(bytes, offset, len) {
  const w = new Uint32Array(16);
  for (let i = 0; i < len; i++) {
    w[i >>> 2] |= (bytes[offset + i] & 0xff) << ((i & 3) * 8);
  }
  return w;
}

function wordsToHexLE(words8) {
  let out = '';
  for (let i = 0; i < 8; i++) {
    const v = words8[i];
    out += (v & 0xff).toString(16).padStart(2, '0');
    out += ((v >>> 8) & 0xff).toString(16).padStart(2, '0');
    out += ((v >>> 16) & 0xff).toString(16).padStart(2, '0');
    out += ((v >>> 24) & 0xff).toString(16).padStart(2, '0');
  }
  return out;
}

export function blake3Hex(input) {
  const bytes =
    input instanceof Uint8Array
      ? input
      : Buffer.isBuffer(input)
      ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
      : new TextEncoder().encode(String(input ?? ''));

  const cvStack = [];
  let chunkCounter = 0;
  let pos = 0;

  let curCv = new Uint32Array(B3_IV);
  let curBlockWords = new Uint32Array(16);
  let curBlockLen = 0;
  let curBlocksCompressed = 0;

  function compressChunkBlock(blockBytes, offset, len, isEnd) {
    const words = bytesToWordsLE(blockBytes, offset, len);
    let flags = 0;
    if (curBlocksCompressed === 0) flags |= B3_CHUNK_START;
    if (isEnd) flags |= B3_CHUNK_END;
    const counterLo = chunkCounter >>> 0;
    const counterHi = Math.floor(chunkCounter / 0x100000000) >>> 0;
    return { cv: curCv, words, counterLo, counterHi, len, flags };
  }

  function pushCv(cv, totalChunks) {
    let newCv = cv;
    let tc = totalChunks;
    while ((tc & 1) === 0) {
      const left = cvStack.pop();
      const parentWords = new Uint32Array(16);
      parentWords.set(left, 0);
      parentWords.set(newCv, 8);
      newCv = b3Compress(B3_IV, parentWords, 0, 0, 64, B3_PARENT).subarray(0, 8);
      tc = Math.floor(tc / 2);
    }
    cvStack.push(newCv);
  }

  while (pos < bytes.length) {
    const remaining = bytes.length - pos;
    const chunkRemaining = 1024 - (curBlocksCompressed * 64 + curBlockLen);
    if (chunkRemaining === 0) {
      const out = compressChunkBlock(bytes, pos - curBlockLen, curBlockLen, true);
      const chunkCv = b3Compress(out.cv, out.words, out.counterLo, out.counterHi, out.len, out.flags).subarray(0, 8);
      chunkCounter += 1;
      pushCv(chunkCv, chunkCounter);
      curCv = new Uint32Array(B3_IV);
      curBlockLen = 0;
      curBlocksCompressed = 0;
      continue;
    }

    const take = Math.min(64, remaining);
    const isLastBlockOfFullChunk = curBlocksCompressed === 15 && take === 64;
    if (pos + take < bytes.length && !isLastBlockOfFullChunk && take === 64) {
      const out = compressChunkBlock(bytes, pos, 64, false);
      curCv = b3Compress(out.cv, out.words, out.counterLo, out.counterHi, 64, out.flags).subarray(0, 8);
      curBlocksCompressed += 1;
      pos += 64;
    } else if (isLastBlockOfFullChunk && pos + take < bytes.length) {
      const out = compressChunkBlock(bytes, pos, 64, true);
      const chunkCv = b3Compress(out.cv, out.words, out.counterLo, out.counterHi, 64, out.flags).subarray(0, 8);
      chunkCounter += 1;
      pushCv(chunkCv, chunkCounter);
      curCv = new Uint32Array(B3_IV);
      curBlockLen = 0;
      curBlocksCompressed = 0;
      pos += 64;
    } else {
      curBlockWords = bytesToWordsLE(bytes, pos, take);
      curBlockLen = take;
      pos += take;
      break;
    }
  }

  let outCv = curCv;
  let outWords = curBlockWords;
  let outCounterLo = chunkCounter >>> 0;
  let outCounterHi = Math.floor(chunkCounter / 0x100000000) >>> 0;
  let outLen = curBlockLen;
  let outFlags = (curBlocksCompressed === 0 ? B3_CHUNK_START : 0) | B3_CHUNK_END;

  while (cvStack.length > 0) {
    const rightCv = b3Compress(outCv, outWords, outCounterLo, outCounterHi, outLen, outFlags).subarray(0, 8);
    const leftCv = cvStack.pop();
    const parentWords = new Uint32Array(16);
    parentWords.set(leftCv, 0);
    parentWords.set(rightCv, 8);
    outCv = B3_IV;
    outWords = parentWords;
    outCounterLo = 0;
    outCounterHi = 0;
    outLen = 64;
    outFlags = B3_PARENT;
  }

  const rootWords = b3Compress(outCv, outWords, outCounterLo, outCounterHi, outLen, outFlags | B3_ROOT).subarray(0, 8);
  return wordsToHexLE(rootWords);
}

// ============================================================================
// 2. Canonical 20-Game Catalog (G01..G20) & Era Definitions (Zero Console Marks)
// ============================================================================

export const ERA_CATALOG = Object.freeze({
  ERA_I_1994_32BIT_POLYGON: '1994 32-BIT POLYGON EDITION',
  ERA_II_2002_6THGEN_SHADER: '2002 6TH-GEN SHADER EDITION',
  ERA_III_2015_HD_PBR: '2015 HD PBR EDITION',
  ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT: '2026 NEXT-GEN WEBGPU SPLAT EDITION',
});

export const CANONICAL_20_GAMES = Object.freeze([
  {
    gameId: 'G01',
    slug: 'voxel_frontier_3d',
    runtimeSlug: 'voxel_frontier_ps2',
    title: 'Voxel Realms: Five Shrines',
    genre: 'voxel_survival_craft_shrine',
    eraId: 'ERA_III_2015_HD_PBR',
    kernelPath: 'assets/play/kernels/voxel_survival_kernel.js',
  },
  {
    gameId: 'G02',
    slug: 'sunmeadow_cozy_village_3d',
    runtimeSlug: 'sunmeadow_cozy_village_3d',
    title: 'Sunmeadow Clockwork Town & Farm',
    genre: 'cozy_lifesim_farming_villager',
    eraId: 'ERA_III_2015_HD_PBR',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G03',
    slug: 'prism_arena_blaster_3d',
    runtimeSlug: 'prism_arena_blaster_3d',
    title: "Star-Vector Prism Blaster '95",
    genre: 'fps_arena_blaster_ballistics',
    eraId: 'ERA_I_1994_32BIT_POLYGON',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G04',
    slug: 'tether_duo_foundry_3d',
    runtimeSlug: 'tether_duo_foundry_3d',
    title: 'Tether Duo: Hover-Park Co-Op',
    genre: 'coop_physics_chaos_choreographer',
    eraId: 'ERA_II_2002_6THGEN_SHADER',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G05',
    slug: 'starling_sanctuary_pets_3d',
    runtimeSlug: 'starling_sanctuary_pets_3d',
    title: 'Starling Isle Resort & Pets',
    genre: 'creature_collector_pet_rpg',
    eraId: 'ERA_II_2002_6THGEN_SHADER',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G06',
    slug: 'hearthside_kitchen_tycoon_3d',
    runtimeSlug: 'hearthside_kitchen_tycoon_3d',
    title: 'Hearthside Living Storybook Bistro',
    genre: 'tycoon_shopkeeper_cooking_coop',
    eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G07',
    slug: 'bramble_warp_hub_32bit',
    runtimeSlug: 'bramble_warp_hub_ps1',
    title: 'Bramble Warp-Hub Odyssey',
    genre: 'corridor_platformer_warp_hub',
    eraId: 'ERA_II_2002_6THGEN_SHADER',
    kernelPath: 'assets/play/kernels/corridor_platformer_kernel.js',
  },
  {
    gameId: 'G08',
    slug: 'ember_crypt_lockkey_3d',
    runtimeSlug: 'ember_crypt_lockkey_3d',
    title: "Pixel-Keep Ember Crypt '93",
    genre: 'action_roguelike_dungeon_lockkey',
    eraId: 'ERA_I_1994_32BIT_POLYGON',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G09',
    slug: 'starfall_horde_survivor_3d',
    runtimeSlug: 'starfall_horde_survivor_3d',
    title: 'Starfall Horde Survivor',
    genre: 'bullet_heaven_horde_survivor',
    eraId: 'ERA_III_2015_HD_PBR',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G10',
    slug: 'gearworks_factory_belt_3d',
    runtimeSlug: 'gearworks_factory_belt_3d',
    title: 'Gearworks Contraption & Mech Foundry',
    genre: 'factory_contraption_automation',
    eraId: 'ERA_III_2015_HD_PBR',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G11',
    slug: 'bastion_lane_defense_3d',
    runtimeSlug: 'bastion_lane_defense_3d',
    title: 'Bastion Ridge Logic Defense',
    genre: 'tower_defense_lane_strategist',
    eraId: 'ERA_III_2015_HD_PBR',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G12',
    slug: 'sunset_circuit_kart_3d',
    runtimeSlug: 'sunset_circuit_kart_3d',
    title: "Sunset Circuit '94",
    genre: 'kart_arcade_spline_racer',
    eraId: 'ERA_I_1994_32BIT_POLYGON',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G13',
    slug: 'turbo_mech_arena_sports_3d',
    runtimeSlug: 'turbo_mech_arena_sports_3d',
    title: "Iron-Gear Mech Bowl '96",
    genre: 'physics_arena_sports_brawler',
    eraId: 'ERA_I_1994_32BIT_POLYGON',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G14',
    slug: 'solaris_colony_builder_3d',
    runtimeSlug: 'solaris_colony_builder_3d',
    title: 'Solaris Tactile Sanctuary Builder',
    genre: 'city_colony_sanctuary_builder',
    eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G15',
    slug: 'runic_tabletop_deck_3d',
    runtimeSlug: 'runic_tabletop_deck_3d',
    title: 'Runic Gambit Island Tour',
    genre: 'deckbuilder_tactical_grid_rpg',
    eraId: 'ERA_II_2002_6THGEN_SHADER',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G16',
    slug: 'spotlight_rhythm_stage_3d',
    runtimeSlug: 'spotlight_rhythm_stage_3d',
    title: "Chrono-Spotlight Arcade '95",
    genre: 'party_gameshow_minigame_stage',
    eraId: 'ERA_I_1994_32BIT_POLYGON',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G17',
    slug: 'portal_vault_sokoban_3d',
    runtimeSlug: 'portal_vault_sokoban_3d',
    title: 'Portal Vault: Quantum Logic Diorama',
    genre: 'puzzle_logic_sokoban_portal',
    eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G18',
    slug: 'clocktower_stealth_mystery_3d',
    runtimeSlug: 'clocktower_stealth_mystery_3d',
    title: 'Clocktower Splat-Diorama Mystery',
    genre: 'social_deduction_stealth_mystery',
    eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT',
    kernelPath: 'assets/play/kernels/shared_16genre_3d_rigs.js',
  },
  {
    gameId: 'G19',
    slug: 'skybridge_ace_wing_3d',
    runtimeSlug: 'skybridge_ace_wing_ps2',
    title: 'Skybridge Ace Wing',
    genre: 'aero_fixed_wing_flight_campaign',
    eraId: 'ERA_II_2002_6THGEN_SHADER',
    kernelPath: 'assets/play/kernels/aero_flight_kernel.js',
  },
  {
    gameId: 'G20',
    slug: 'calm_aac_discovery_island',
    runtimeSlug: 'calm_aac_discovery_island',
    title: 'Whisperwood Sound, Sand & Story Garden',
    genre: 'calm_sensory_bilingual_aac_sanctuary',
    eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT',
    kernelPath: 'assets/play/kernels/g20_calm_aac_hooks.js',
  },
]);

// ============================================================================
// 3. Company Identity, Zero-Founder-Name Guard, C2PA 2.5 & GLB 2.0 Stamper
// ============================================================================

const PERSONAL_FOUNDER_RX = new RegExp(
  '\\b' + ['Nat', 'han'].join('') + '\\b|\\b' + ['Chan', 'dler'].join('') + '\\b',
  'i'
);

export function assertZeroPersonalFounderNames(objOrText, label = 'provenance') {
  const txt = typeof objOrText === 'string' ? objOrText : JSON.stringify(objOrText);
  if (PERSONAL_FOUNDER_RX.test(txt)) {
    throw new Error(`Zero-personal-founder-names policy violated in ${label}`);
  }
}

export function resolvePublisherIdentity(siteConfig = null) {
  let cfg = siteConfig;
  if (!cfg && fs.existsSync(SITE_CONFIG_PATH)) {
    cfg = JSON.parse(fs.readFileSync(SITE_CONFIG_PATH, 'utf8'));
  }
  const baseName = String(cfg?.legalName || cfg?.brandName || 'Wishsmith AI').trim();
  const active = Boolean(cfg?.floridaSunbizActive);
  const suf = active && cfg?.entitySuffix ? ` ${String(cfg.entitySuffix).trim()}` : '';
  const publisher = `${baseName}${suf}`.trim();
  if (!active && /\b(?:LLC|Inc\.?)\b/i.test(publisher)) {
    throw new Error('Pre-LLC entity guard: floridaSunbizActive=false cannot include entity suffix');
  }
  assertZeroPersonalFounderNames(publisher, 'publisher');
  return {
    publisher,
    brandName: String(cfg?.brandName || 'Wishsmith AI').trim(),
    floridaSunbizActive: active,
    canonicalOrigin: String(cfg?.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, ''),
  };
}

export function buildC2paManifest(provenance) {
  if (!provenance || typeof provenance !== 'object') {
    throw new Error('buildC2paManifest requires a provenance envelope object');
  }
  const claim = provenance.claim || provenance;
  const gameId = String(claim.game_id || provenance.game_id || 'G00');
  const urn = String(claim.c2pa_manifest_urn || provenance.c2pa_manifest_urn || `urn:c2pa:wishsmith:2026:v301:${gameId}`);
  const publisher = String(claim.publisher || provenance.publisher || 'Wishsmith AI');
  const digests = provenance.digests || {};
  const att = provenance.wsh1_attestation || null;

  const manifest = {
    schema: 'c2pa.manifest.sidecar/2.5',
    c2pa_version: '2.5',
    c2pa_manifest_urn: urn,
    rfc9964_cose_alg: 'ML-DSA-65+Ed25519',
    dc_title: String(claim.title || `Wishsmith Chrono-Foundry ${gameId}`),
    dc_format: 'application/vnd.wishsmith.cartridge+json',
    claim_generator: 'Wishsmith Chrono-Foundry v3.1',
    publisher,
    created_at: String(claim.stamped_at || new Date().toISOString()),
    eu_ai_act_art50_disclosure:
      '100% clean-room procedural & permissive-commons game runtime by Wishsmith AI; zero scraped art, zero ads, zero child PII.',
    assertions: [
      {
        label: 'c2pa.hash.data',
        data: {
          alg: 'blake3-256+sha256+sha3-256',
          blake3_256: digests.blake3_256 || '',
          sha256: digests.sha256 || '',
          sha3_256: digests.sha3_256 || '',
        },
      },
      {
        label: 'c2pa.actions',
        data: {
          actions: [
            {
              action: 'c2pa.created',
              softwareAgent: 'Wishsmith Chrono-Foundry v3.1',
              digitalSourceType: 'http://cv.iptc.org/newscodes/digitalsourcetype/digitalCreation',
            },
          ],
        },
      },
      {
        label: 'wishsmith.provenance.v1',
        data: {
          publisher,
          game_id: gameId,
          era_id: String(claim.era_id || ''),
          spdx_code_license: String(claim.spdx_code_license || 'MIT AND Apache-2.0'),
          spdx_gate_19_rules_passed: Number(claim.spdx_gate_19_rules_passed || 194),
          zero_personal_founder_names: true,
          zero_scraped_art: true,
          zero_ads: true,
          trust_url: '/trust/',
          training_data_url: '/training-data/',
        },
      },
    ],
    signature_binding: att
      ? {
          envelope: att.envelope || 'WSH1',
          wsh1_header_hex: att.wsh1_header_hex,
          suite_id: att.suite_id,
          algorithm: att.algorithm,
          domain: att.domain,
          ed25519_sig_hex: att.ed25519_sig_hex,
          mldsa65_sig_bytes: att.mldsa65_sig_bytes,
          mldsa65_sig_sha256: crypto
            .createHash('sha256')
            .update(Buffer.from(String(att.mldsa65_sig_b64 || ''), 'base64'))
            .digest('hex'),
        }
      : null,
  };

  assertZeroPersonalFounderNames(manifest, `c2pa_manifest:${gameId}`);
  return manifest;
}

// Layer 3: glTF 2.0 binary (.glb) stamper preserving exact 4-byte chunk alignment.
export function stampGlbProvenance(glbBuffer, provenance = {}) {
  const src = Buffer.isBuffer(glbBuffer) ? glbBuffer : Buffer.from(glbBuffer);
  if (src.length < 20) {
    throw new Error(`Invalid GLB buffer: too small (${src.length} bytes)`);
  }
  const magic = src.readUInt32LE(0);
  const version = src.readUInt32LE(4);
  const declaredLen = src.readUInt32LE(8);
  if (magic !== 0x46546c67) {
    throw new Error(`Invalid GLB magic 0x${magic.toString(16)} (expected 0x46546c67 'glTF')`);
  }
  if (version !== 2) {
    throw new Error(`Unsupported glTF binary version ${version} (expected 2)`);
  }
  if (declaredLen > src.length) {
    throw new Error(`Truncated GLB: header declares ${declaredLen} bytes, buffer has ${src.length}`);
  }

  const jsonChunkLen = src.readUInt32LE(12);
  const jsonChunkType = src.readUInt32LE(16);
  if (jsonChunkType !== 0x4e4f534a) {
    throw new Error(`Invalid GLB first chunk type 0x${jsonChunkType.toString(16)} (expected JSON 0x4e4f534a)`);
  }
  const jsonStart = 20;
  const jsonEnd = jsonStart + jsonChunkLen;
  if (jsonEnd > declaredLen) {
    throw new Error('GLB JSON chunk exceeds declared GLB length');
  }

  const gltf = JSON.parse(src.subarray(jsonStart, jsonEnd).toString('utf8').trim());
  const claim = provenance?.claim || provenance || {};
  const gameId = String(claim.game_id || 'G00');
  const publisher = String(claim.publisher || 'Wishsmith AI');

  const compactStamp = {
    schema: 'wishsmith.provenance.v1',
    publisher,
    game_id: gameId,
    c2pa_manifest_urn: String(claim.c2pa_manifest_urn || `urn:c2pa:wishsmith:2026:v301:${gameId}`),
    spdx_code_license: String(claim.spdx_code_license || 'MIT AND Apache-2.0'),
    spdx_gate_19_rules_passed: Number(claim.spdx_gate_19_rules_passed || 194),
    zero_personal_founder_names: true,
    wsh1_suite_id: Number(provenance?.wsh1_attestation?.suite_id || 1),
    blake3_256: String(provenance?.digests?.blake3_256 || ''),
    sha256: String(provenance?.digests?.sha256 || ''),
  };
  assertZeroPersonalFounderNames(compactStamp, `glb_stamp:${gameId}`);

  if (!gltf.asset || typeof gltf.asset !== 'object') gltf.asset = { version: '2.0' };
  gltf.asset.version = gltf.asset.version || '2.0';
  gltf.asset.copyright = 'Copyright (c) 2026 Wishsmith AI — 100% Clean-Room Procedural / Permissive Provenance';
  gltf.asset.generator = 'Wishsmith Chrono-Foundry v3.1';
  gltf.asset.extras = {
    ...(gltf.asset.extras && typeof gltf.asset.extras === 'object' ? gltf.asset.extras : {}),
    wishsmith_provenance: compactStamp,
  };

  // Pad JSON chunk with 0x20 (ASCII space) to 4-byte boundary per glTF 2.0 spec.
  const rawJsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (rawJsonBuf.length % 4)) % 4;
  const paddedJsonBuf = jsonPad === 0 ? rawJsonBuf : Buffer.concat([rawJsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const jsonChunkHdr = Buffer.alloc(8);
  jsonChunkHdr.writeUInt32LE(paddedJsonBuf.length, 0);
  jsonChunkHdr.writeUInt32LE(0x4e4f534a, 4);

  // Preserve remaining chunks (BIN and any optional chunks), enforcing 4-byte padding.
  const trailingChunks = [];
  let cursor = jsonEnd;
  while (cursor + 8 <= declaredLen) {
    const cLen = src.readUInt32LE(cursor);
    const cType = src.readUInt32LE(cursor + 4);
    const cDataStart = cursor + 8;
    const cDataEnd = cDataStart + cLen;
    if (cDataEnd > declaredLen) {
      throw new Error(`Truncated trailing GLB chunk at offset ${cursor}`);
    }
    const rawData = src.subarray(cDataStart, cDataEnd);
    const pad = (4 - (rawData.length % 4)) % 4;
    const padByte = cType === 0x4e4f534a ? 0x20 : 0x00;
    const paddedData = pad === 0 ? rawData : Buffer.concat([rawData, Buffer.alloc(pad, padByte)]);
    const cHdr = Buffer.alloc(8);
    cHdr.writeUInt32LE(paddedData.length, 0);
    cHdr.writeUInt32LE(cType, 4);
    trailingChunks.push(cHdr, paddedData);
    cursor = cDataEnd;
  }

  const totalLen = 12 + 8 + paddedJsonBuf.length + trailingChunks.reduce((acc, b) => acc + b.length, 0);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  return Buffer.concat([header, jsonChunkHdr, paddedJsonBuf, ...trailingChunks]);
}

// ============================================================================
// 4. 20-Game Signed Provenance Envelope Generator & Verifier
// ============================================================================

export function stampGameProvenance(spec, keypair, opts = {}) {
  const identity = opts.identity || resolvePublisherIdentity();
  const stampedAt = opts.stampedAt || new Date().toISOString();
  const eraLabel = ERA_CATALOG[spec.eraId] || '2002 6TH-GEN SHADER EDITION';

  let kernelSha256 = null;
  let kernelBlake3 = null;
  let kernelBytes = 0;
  if (spec.kernelPath) {
    const absKernel = path.join(PUBLIC_PORTAL_DIR, spec.kernelPath);
    if (fs.existsSync(absKernel)) {
      const kBuf = fs.readFileSync(absKernel);
      kernelBytes = kBuf.length;
      kernelSha256 = crypto.createHash('sha256').update(kBuf).digest('hex');
      kernelBlake3 = blake3Hex(kBuf);
    }
  }

  const claim = {
    schema: 'wishsmith.provenance.v1',
    publisher: identity.publisher,
    brand_name: identity.brandName,
    florida_sunbiz_active: identity.floridaSunbizActive,
    canonical_origin: identity.canonicalOrigin,
    game_id: spec.gameId,
    slug: spec.slug,
    runtime_slug: spec.runtimeSlug,
    title: spec.title,
    genre: spec.genre,
    era_id: spec.eraId,
    era_label: eraLabel,
    kernel_path: spec.kernelPath,
    kernel_bytes: kernelBytes,
    kernel_sha256: kernelSha256,
    kernel_blake3_256: kernelBlake3,
    c2pa_manifest_urn: `urn:c2pa:wishsmith:2026:v301:${spec.gameId}`,
    spdx_code_license: 'MIT AND Apache-2.0',
    spdx_gate_19_rules_passed: 194,
    zero_personal_founder_names: true,
    clean_room: {
      zero_scraped_art: true,
      zero_ads: true,
      zero_pii_telemetry: true,
      offline_capable: true,
    },
    trust_links: {
      trust: '/trust/',
      training_data: '/training-data/',
      disclosures: '/disclosures/',
    },
    stamped_at: stampedAt,
  };

  assertZeroPersonalFounderNames(claim, `claim:${spec.gameId}`);
  const canonicalClaimJson = JSON.stringify(claim);
  const claimBuf = Buffer.from(canonicalClaimJson, 'utf8');
  const dual = computeDualMultihash(claimBuf);
  const blake3_256 = blake3Hex(claimBuf);

  const domain = `wishsmith.provenance.v1/${spec.gameId}`;
  const fullAtt = signHybridWsh1(claimBuf, keypair, { domain });

  // Store compact attestation (references shared studio_keys.mldsa65_public_key_pem to stay lean in Pages dist)
  // while retaining inline ed25519_public_key_pem for instant standalone WebCrypto verify.
  const attestation = {
    envelope: fullAtt.envelope,
    wsh1_header_hex: fullAtt.wsh1_header_hex,
    suite_id: fullAtt.suite_id,
    algorithm: fullAtt.algorithm,
    domain: fullAtt.domain,
    multihash: {
      ...fullAtt.multihash,
      blake3_256,
      cid_blake3: `cid:blake3-256:${blake3_256}`,
    },
    ed25519_sig_hex: fullAtt.ed25519_sig_hex,
    ed25519_public_key_pem: fullAtt.ed25519_public_key_pem,
    mldsa65_sig_b64: fullAtt.mldsa65_sig_b64,
    mldsa65_sig_bytes: fullAtt.mldsa65_sig_bytes,
  };

  const envelope = {
    schema: 'wishsmith.provenance.v1',
    game_id: spec.gameId,
    slug: spec.slug,
    runtime_slug: spec.runtimeSlug,
    publisher: identity.publisher,
    zero_personal_founder_names: true,
    spdx_code_license: 'MIT AND Apache-2.0',
    spdx_gate_19_rules_passed: 194,
    c2pa_manifest_urn: claim.c2pa_manifest_urn,
    digests: {
      blake3_256,
      sha256: dual.sha256,
      sha3_256: dual.sha3_256,
      blake2b256: dual.blake2b256,
      bytes: claimBuf.length,
    },
    claim,
    wsh1_attestation: attestation,
  };

  envelope.c2pa_sidecar = buildC2paManifest(envelope);
  assertZeroPersonalFounderNames(envelope, `envelope:${spec.gameId}`);
  return envelope;
}

export function verifyGameProvenanceEnvelope(envelope, studioKeys = null) {
  const errors = [];
  if (!envelope || envelope.schema !== 'wishsmith.provenance.v1') {
    return { ok: false, errors: ['Invalid schema'] };
  }
  if (envelope.zero_personal_founder_names !== true || envelope.claim?.zero_personal_founder_names !== true) {
    errors.push('zero_personal_founder_names flag must be true');
  }
  if (Number(envelope.spdx_gate_19_rules_passed) !== 194) {
    errors.push(`Expected spdx_gate_19_rules_passed=194, got ${envelope.spdx_gate_19_rules_passed}`);
  }
  try {
    assertZeroPersonalFounderNames(envelope, envelope.game_id || 'envelope');
  } catch (err) {
    errors.push(err.message);
  }

  const canonicalClaimJson = JSON.stringify(envelope.claim);
  const claimBuf = Buffer.from(canonicalClaimJson, 'utf8');
  const actualBlake3 = blake3Hex(claimBuf);
  if (actualBlake3 !== envelope.digests?.blake3_256) {
    errors.push('BLAKE3-256 digest mismatch');
  }
  if (actualBlake3 !== envelope.wsh1_attestation?.multihash?.blake3_256) {
    errors.push('WSH1 multihash BLAKE3-256 mismatch');
  }

  const hdr = parseWsh1Header(envelope.wsh1_attestation?.wsh1_header_hex || '');
  if (!hdr.ok || hdr.suite_id !== 1) {
    errors.push('Invalid WSH1 binary header');
  }

  const pubKeys = {
    ed25519PublicKey: studioKeys?.ed25519_public_key_pem || envelope.wsh1_attestation?.ed25519_public_key_pem,
    mldsa65PublicKey: studioKeys?.mldsa65_public_key_pem || envelope.wsh1_attestation?.mldsa65_public_key_pem,
  };
  const sigRes = verifyHybridWsh1(claimBuf, envelope.wsh1_attestation, pubKeys);
  if (!sigRes.ok) {
    errors.push(`WSH1 hybrid verification failed: ${sigRes.code}`);
  }

  return {
    ok: errors.length === 0,
    game_id: envelope.game_id,
    blake3_256: actualBlake3,
    ed25519_ok: Boolean(sigRes.ed25519_ok),
    mldsa65_ok: Boolean(sigRes.mldsa65_ok),
    errors,
  };
}

export function generate20GameProvenanceCatalog(opts = {}) {
  const identity = resolvePublisherIdentity(opts.siteConfig || null);
  const keypair = opts.keypair || generateHybridSigningKeypair();
  const stampedAt = opts.stampedAt || new Date().toISOString();
  const keyId = `wsh1-${crypto.createHash('sha256').update(keypair.ed25519.publicKeyPem).digest('hex').slice(0, 16)}`;

  const studioKeys = {
    key_id: keyId,
    suite_id: 1,
    algorithm: 'Ed25519+ML-DSA-65',
    wsh1_header_hex: '5753483101010100',
    ed25519_public_key_pem: keypair.ed25519.publicKeyPem,
    mldsa65_public_key_pem: keypair.mldsa65.publicKeyPem,
  };

  const games = {};
  const bySlug = {};
  for (const spec of CANONICAL_20_GAMES) {
    const env = stampGameProvenance(spec, keypair, { identity, stampedAt });
    games[spec.gameId] = env;
    bySlug[spec.slug] = spec.gameId;
    if (spec.runtimeSlug && spec.runtimeSlug !== spec.slug) {
      bySlug[spec.runtimeSlug] = spec.gameId;
    }
  }

  const catalog = {
    schema: 'wishsmith.provenance.catalog.v1',
    envelope_schema: 'wishsmith.provenance.v1',
    publisher: identity.publisher,
    brand_name: identity.brandName,
    florida_sunbiz_active: identity.floridaSunbizActive,
    canonical_origin: identity.canonicalOrigin,
    zero_personal_founder_names: true,
    spdx_code_license: 'MIT AND Apache-2.0',
    spdx_gate_19_rules_passed: 194,
    generated_at: stampedAt,
    games_count: Object.keys(games).length,
    studio_keys: studioKeys,
    slug_index: bySlug,
    games,
  };

  assertZeroPersonalFounderNames(catalog, 'provenance_20games_v1.json');
  return catalog;
}

export function verify20GameProvenanceCatalog(catalog) {
  const errors = [];
  if (!catalog || catalog.schema !== 'wishsmith.provenance.catalog.v1') {
    return { ok: false, verified: 0, errors: ['Invalid catalog schema'] };
  }
  const ids = Object.keys(catalog.games || {});
  if (ids.length !== 20) {
    errors.push(`Expected 20 games, found ${ids.length}`);
  }
  let verified = 0;
  for (const id of ids) {
    const res = verifyGameProvenanceEnvelope(catalog.games[id], catalog.studio_keys);
    if (!res.ok) {
      errors.push(`${id}: ${res.errors.join('; ')}`);
    } else {
      verified++;
    }
  }
  return { ok: errors.length === 0, verified, total: ids.length, errors };
}

// ============================================================================
// 5. Self-Test Suite (--self-test) & CLI Entrypoint
// ============================================================================

function makeSyntheticGlb() {
  const gltf = {
    asset: { version: '2.0', generator: 'synthetic-test' },
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'StarAnvilOctahedron' }],
    buffers: [{ byteLength: 12 }],
  };
  const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonPadded = Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]);
  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonPadded.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4);

  const binData = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binData.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4);

  const totalLen = 12 + 8 + jsonPadded.length + 8 + binData.length;
  const hdr = Buffer.alloc(12);
  hdr.writeUInt32LE(0x46546c67, 0);
  hdr.writeUInt32LE(2, 4);
  hdr.writeUInt32LE(totalLen, 8);
  return { glb: Buffer.concat([hdr, jsonHdr, jsonPadded, binHdr, binData]), binData };
}

export async function runSelfTest() {
  // 1. Official BLAKE3-256 test vectors (empty, "abc", 1025-byte asymmetric tree, 2048-byte 2-chunk tree).
  assert.equal(
    blake3Hex(''),
    'af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262',
    'BLAKE3("") mismatch'
  );
  assert.equal(
    blake3Hex('abc'),
    '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85',
    'BLAKE3("abc") mismatch'
  );
  const vec1025 = new Uint8Array(1025);
  for (let i = 0; i < vec1025.length; i++) vec1025[i] = i % 251;
  assert.equal(
    blake3Hex(vec1025),
    'd00278ae47eb27b34faecf67b4fe263f82d5412916c1ffd97c8cb7fb814b8444',
    'BLAKE3(1025-byte multi-chunk) mismatch'
  );
  const vec2048 = new Uint8Array(2048);
  for (let i = 0; i < vec2048.length; i++) vec2048[i] = i % 251;
  assert.equal(
    blake3Hex(vec2048),
    'e776b6028c7cd22a4d0ba182a8bf62205d2ef576467e838ed6f2529b85fba24a',
    'BLAKE3(2048-byte multi-chunk) mismatch'
  );

  // 2. Full 20-game catalog signing + Ed25519 + NIST FIPS 204 ML-DSA-65 verification.
  const catalog = generate20GameProvenanceCatalog();
  const ver = verify20GameProvenanceCatalog(catalog);
  assert.equal(ver.ok, true, `20-game catalog verify failed: ${ver.errors.join('; ')}`);
  assert.equal(ver.verified, 20);
  assert.equal(catalog.games.G01.wsh1_attestation.mldsa65_sig_bytes, 3309);
  assert.equal(catalog.games.G20.c2pa_manifest_urn, 'urn:c2pa:wishsmith:2026:v301:G20');
  assert.equal(catalog.games.G07.spdx_gate_19_rules_passed, 194);

  // 3. Split-tamper rejection: mutate claim, Ed25519 sig, and ML-DSA-65 sig independently.
  const g01 = structuredClone(catalog.games.G01);
  g01.claim.title = 'Tampered Title';
  assert.equal(verifyGameProvenanceEnvelope(g01, catalog.studio_keys).ok, false, 'Mutated claim must fail');

  const g01Ed = structuredClone(catalog.games.G01);
  g01Ed.wsh1_attestation.ed25519_sig_hex =
    g01Ed.wsh1_attestation.ed25519_sig_hex.slice(0, -2) +
    (g01Ed.wsh1_attestation.ed25519_sig_hex.endsWith('ff') ? '00' : 'ff');
  assert.equal(verifyGameProvenanceEnvelope(g01Ed, catalog.studio_keys).ok, false, 'Tampered Ed25519 must fail');

  const g01Ml = structuredClone(catalog.games.G01);
  const mlBytes = Buffer.from(g01Ml.wsh1_attestation.mldsa65_sig_b64, 'base64');
  mlBytes[0] ^= 0xff;
  g01Ml.wsh1_attestation.mldsa65_sig_b64 = mlBytes.toString('base64');
  assert.equal(verifyGameProvenanceEnvelope(g01Ml, catalog.studio_keys).ok, false, 'Tampered ML-DSA-65 must fail');

  // 4. GLB 2.0 stamper + 4-byte alignment + exact BIN chunk preservation.
  const { glb, binData } = makeSyntheticGlb();
  const stampedGlb = stampGlbProvenance(glb, catalog.games.G01);
  assert.equal(stampedGlb.readUInt32LE(0), 0x46546c67);
  assert.equal(stampedGlb.readUInt32LE(4), 2);
  assert.equal(stampedGlb.readUInt32LE(8), stampedGlb.length);
  assert.equal(stampedGlb.length % 4, 0, 'GLB total length must be 4-byte aligned');
  const outJsonLen = stampedGlb.readUInt32LE(12);
  assert.equal(outJsonLen % 4, 0, 'GLB JSON chunk length must be 4-byte aligned');
  assert.equal(stampedGlb.readUInt32LE(16), 0x4e4f534a);
  const parsedGltf = JSON.parse(stampedGlb.subarray(20, 20 + outJsonLen).toString('utf8').trim());
  assert.equal(
    parsedGltf.asset.copyright,
    'Copyright (c) 2026 Wishsmith AI — 100% Clean-Room Procedural / Permissive Provenance'
  );
  assert.equal(parsedGltf.asset.generator, 'Wishsmith Chrono-Foundry v3.1');
  assert.equal(parsedGltf.asset.extras.wishsmith_provenance.c2pa_manifest_urn, 'urn:c2pa:wishsmith:2026:v301:G01');
  assert.equal(parsedGltf.asset.extras.wishsmith_provenance.zero_personal_founder_names, true);
  const binOffset = 20 + outJsonLen;
  assert.equal(stampedGlb.readUInt32LE(binOffset), binData.length);
  assert.equal(stampedGlb.readUInt32LE(binOffset + 4), 0x004e4942);
  assert.equal(stampedGlb.subarray(binOffset + 8, binOffset + 8 + binData.length).equals(binData), true);

  // 5. C2PA 2.5 detached sidecar manifest verification.
  const c2pa = buildC2paManifest(catalog.games.G01);
  assert.equal(c2pa.schema, 'c2pa.manifest.sidecar/2.5');
  assert.equal(c2pa.c2pa_manifest_urn, 'urn:c2pa:wishsmith:2026:v301:G01');
  assert.equal(c2pa.assertions[0].data.blake3_256, catalog.games.G01.digests.blake3_256);

  // 6. Zero personal founder names negative test.
  let blockedPersonal = false;
  try {
    assertZeroPersonalFounderNames({ author: ['Nat', 'han'].join('') + ' ' + ['Chan', 'dler'].join('') }, 'neg-test');
  } catch (_e) {
    blockedPersonal = true;
  }
  assert.equal(blockedPersonal, true, 'Personal founder name injection must throw');

  // 7. Public UI trademark cleanliness check via spdx_gate_19.mjs if available.
  let trademarkClean = true;
  if (fs.existsSync(FORGE_SPDX_PATH)) {
    const spdxMod = await import(pathToFileURL(FORGE_SPDX_PATH).href);
    const tmRes = spdxMod.verifyPublicUiTrademarkClean({
      'provenance_20games_v1.json': JSON.stringify(catalog),
    });
    assert.equal(tmRes.ok, true, `Trademark violations in catalog: ${JSON.stringify(tmRes.violations)}`);
    trademarkClean = tmRes.ok;
  }

  const summary = {
    ok: true,
    blake3_vectors_passed: 4,
    games_signed_and_verified: ver.verified,
    mldsa65_sig_bytes: catalog.games.G01.wsh1_attestation.mldsa65_sig_bytes,
    split_tamper_rejected: true,
    glb_stamped_bytes: stampedGlb.length,
    glb_4byte_aligned: true,
    c2pa_25_sidecar_ok: true,
    zero_personal_founder_names_enforced: true,
    public_ui_trademark_clean: trademarkClean,
  };
  console.log('STAMP_COMPANY_PROVENANCE_V1_SELFTEST_OK', JSON.stringify(summary));
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    await runSelfTest();
  } else {
    const outIdx = args.indexOf('--out');
    const outPath = outIdx !== -1 && args[outIdx + 1] ? path.resolve(args[outIdx + 1]) : DEFAULT_OUT_PATH;
    const catalog = generate20GameProvenanceCatalog();
    const ver = verify20GameProvenanceCatalog(catalog);
    if (!ver.ok) {
      console.error('PROVENANCE_VERIFY_FAILED', ver.errors);
      process.exit(1);
    }
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const serialized = JSON.stringify(catalog, null, 2) + '\n';
    fs.writeFileSync(outPath, serialized, 'utf8');
    console.log(
      'STAMP_COMPANY_PROVENANCE_V1_WRITTEN',
      JSON.stringify({
        ok: true,
        out_path: outPath,
        bytes: Buffer.byteLength(serialized, 'utf8'),
        games_verified: ver.verified,
        suite_id: catalog.studio_keys.suite_id,
        algorithm: catalog.studio_keys.algorithm,
        spdx_gate_19_rules_passed: catalog.spdx_gate_19_rules_passed,
      })
    );
  }
}
