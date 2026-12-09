#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Zero-egress R2 playable pack stager (clean-alpha sprites, Smart-GLBs, Godot 4.4.1 WASM/PCK),
// WSH1 (Ed25519 + ML-DSA-65) signer, self-tester, and Wrangler OAuth uploader.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PLAYABLE_WORLDS_META } from './portal_templates/play_template.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PANTRY_ASSETS_DIR = path.resolve(REPO_ROOT, '..', 'wishsmith-pantry', 'assets');
const SITE_CONFIG_PATH = path.join(REPO_ROOT, 'public_portal', 'site_config.json');
const STAGE_DIR = path.join(os.tmpdir(), 'wishsmith_r2_playable_packs');
const GODOT_OUT_DIR = path.join(os.tmpdir(), 'wishsmith_godot4_harbor_out');
const DEFAULT_THUMBS_DIR = path.join(os.tmpdir(), 'wishsmith_3d_thumbs');
const DEFAULT_SOCIAL_DIR = path.join(os.tmpdir(), 'wishsmith_social_assets');
const SPRITE_PROCESSOR_PY = path.join(__dirname, 'fix_r2_sprites_alpha.py');
const GODOT_EXPORTER_MJS = path.join(__dirname, 'export_godot4_bramble_slice.mjs');
const SOCIAL_RENDERER_MJS = path.join(__dirname, 'render_social_and_brand_assets.mjs');
const DEFAULT_PYTHON_EXE = 'C:\\chatterbox-env\\Scripts\\python.exe';

const R2_BUCKET = 'wishsmith-public-packs';
const WSH1_HEADER_HEX = '5753483101010100';
const WSH1_DOMAIN = 'wishsmith.provenance/wishsmith-public-packs';
const MAX_SPRITE_BYTES = 80_000;
const MAX_OG_IMAGE_BYTES = 280_000;

// Verified fallback thumbnail sources for each of the 8 flagship playable worlds.
const THUMB_SOURCES = {
  skybridge_ik_mech_3d: 'site/frontier_showcase/screenshots/skybridge_ik_mech_arena.png',
  castle_fortress_voxel: 'site/thumbs/castle_fortress_voxel.png',
  canyon_drift_kart: 'site/thumbs/canyon_drift_kart.png',
  starlight_coop_joust: 'site/frontier_showcase/screenshots/couch_coop_starlight_joust.png',
  clockwork_domino_foundry: 'site/frontier_showcase/screenshots/contraption_clockwork_foundry.png',
  math_quarry_fractions: 'site/thumbs/math_quarry_fractions_portal.png',
  biology_food_web_lab: 'site/thumbs/biology_food_web_portal.png',
  lantern_fox_reading_town: 'site/thumbs/reading_town_portal.png'
};

// Curated 16 Pantry PNG sprites processed into clean-alpha 256x256 RGBA via fix_r2_sprites_alpha.py.
const SPRITE_SOURCES = {
  vehicle_airship_cozy: 'builds/web/airship_sky_glider/sprites/vehicle_airship_cozy.png',
  prop_flag_beacon: 'builds/web/ember_ruins_dash/sprites/prop_flag_beacon.png',
  voxel_brick: 'builds/web/castle_fortress_voxel/sprites/voxel_brick.png',
  medieval_castle_blue: 'builds/web/castle_gate_breakout/sprites/medieval_castle_blue.png',
  vehicle_kart_racer: 'builds/web/corgi_cloud_kart/sprites/vehicle_kart_racer.png',
  vehicle_kart_green: 'builds/web/meadow_gp_kart/sprites/vehicle_kart_green.png',
  vehicle_kart_purple: 'builds/web/canyon_drift_kart/sprites/vehicle_kart_purple.png',
  race_boost_pad: 'builds/web/corgi_cloud_kart/sprites/race_boost_pad.png',
  char_knight: 'builds/web/asteroid_belt_shooter/sprites/char_knight.png',
  char_mage: 'builds/web/amber_temple_maze/sprites/char_mage.png',
  plat_star_coin: 'builds/web/astronaut_orbit_hop/sprites/plat_star_coin.png',
  plat_spring_bumper: 'builds/web/astronaut_orbit_hop/sprites/plat_spring_bumper.png',
  platform_stone: 'builds/web/ember_ruins_dash/sprites/platform_stone.png',
  animal_clownfish: 'builds/web/coral_garden_ecosystem/sprites/animal_clownfish.png',
  animal_turtle: 'builds/web/axolotl_lagoon_sanctuary/sprites/animal_turtle.png',
  animal_fox: 'builds/web/firefly_lantern_maze/sprites/animal_fox.png'
};

// Curated 12 CC0-1.0 Smart-GLB 3D models verified on disk under ../wishsmith-pantry/assets/.
const MODEL_SOURCES = {
  animal_pug: { rel: 'animals/animal_pug.glb', category: 'animals', license: 'CC0-1.0' },
  animal_sheep: { rel: 'animals/animal_sheep.glb', category: 'animals', license: 'CC0-1.0' },
  arch_cottage_a: { rel: 'architecture/arch_cottage_a.glb', category: 'architecture', license: 'CC0-1.0' },
  medieval_castle_blue: { rel: 'architecture/medieval_castle_blue.glb', category: 'architecture', license: 'CC0-1.0' },
  vehicle_kart_purple: { rel: 'vehicles/vehicle_kart_purple.glb', category: 'vehicles', license: 'CC0-1.0' },
  vehicle_kart_green: { rel: 'vehicles/vehicle_kart_green.glb', category: 'vehicles', license: 'CC0-1.0' },
  space_spaceship_bee: { rel: 'vehicles/space_spaceship_barbarathebee.glb', category: 'vehicles', license: 'CC0-1.0' },
  prop_coin_gold: { rel: 'props/prop_coin_gold.glb', category: 'props', license: 'CC0-1.0' },
  prop_flag_beacon: { rel: 'props/prop_flag_beacon.glb', category: 'props', license: 'CC0-1.0' },
  env_tree_grove: { rel: 'nature/env_tree_grove.glb', category: 'nature', license: 'CC0-1.0' },
  voxel_coin_block: { rel: 'platformer/voxel_coin_block.glb', category: 'platformer', license: 'CC0-1.0' },
  platform_grass_round: { rel: 'platformer/platform_grass_round.glb', category: 'platformer', license: 'CC0-1.0' }
};

// Per-world Smart-GLB model attachments for games/<slug>/pack.json.
const WORLD_MODELS = {
  skybridge_ik_mech_3d: ['space_spaceship_bee', 'prop_flag_beacon', 'env_tree_grove'],
  castle_fortress_voxel: ['medieval_castle_blue', 'arch_cottage_a', 'voxel_coin_block'],
  canyon_drift_kart: ['vehicle_kart_purple', 'vehicle_kart_green'],
  starlight_coop_joust: ['prop_coin_gold', 'medieval_castle_blue'],
  clockwork_domino_foundry: ['prop_flag_beacon', 'voxel_coin_block'],
  math_quarry_fractions: ['platform_grass_round', 'voxel_coin_block'],
  biology_food_web_lab: ['animal_sheep', 'env_tree_grove'],
  lantern_fox_reading_town: ['animal_pug', 'arch_cottage_a', 'env_tree_grove']
};

// Clean-room per-world gameplay parameters stored in games/<slug>/pack.json.
const LEVEL_CONFIGS = {
  skybridge_ik_mech_3d: {
    shader_version: '300 es',
    target_beacons: 10,
    boost_multiplier: 2.3,
    themes: ['Coral Dusk', 'Indigo Horizon', 'Amber Ridge', 'Aurora Rift']
  },
  castle_fortress_voxel: {
    grid_cols: 12,
    grid_rows: 8,
    max_height: 4,
    undo_depth: 30,
    blueprint_goal_blocks: 16,
    materials: ['Timber', 'Stone', 'Emerald', 'Lantern Gold']
  },
  canyon_drift_kart: {
    laps: 3,
    ai_rivals: 2,
    boost_pads: 4,
    drift_charge_sec: 0.45
  },
  starlight_coop_joust: {
    modes: ['1P+BuddyAI', '2P-Local'],
    tether_max_px: 290,
    foe_palette_hex: '#5B357E',
    simultaneous_crystals: 6
  },
  clockwork_domino_foundry: {
    max_pieces: 36,
    piece_types: ['domino', 'spring'],
    goal: 'golden_bell'
  },
  math_quarry_fractions: {
    grades: '2-6',
    slab_denominators: [2, 3, 4, 6, 8, 12],
    challenges: ['3/4', '5/6', '7/8', '2/3', '5/8', '11/12', '7/12', '1/2']
  },
  biology_food_web_lab: {
    grades: '3-8',
    equilibrium_goal_sec: 30,
    biomes: ['reef', 'meadow'],
    trophic_levels: ['producers', 'herbivores', 'predators']
  },
  lantern_fox_reading_town: {
    grades: 'K-3',
    languages: ['en', 'es-tu'],
    palette_standard: 'OKLCH-CVD-Safe',
    dolch_rounds: 5
  }
};

function readSiteConfig() {
  const cfg = JSON.parse(fs.readFileSync(SITE_CONFIG_PATH, 'utf8'));
  const suffix = cfg.floridaSunbizActive && cfg.entitySuffix ? ` ${cfg.entitySuffix.trim()}` : '';
  const entityName = `${cfg.legalName}${suffix}`.trim();
  return { ...cfg, entityName };
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function versionedUrl(origin, r2Key, sha256) {
  return `${origin}/${r2Key}?v=${sha256.slice(0, 8)}`;
}

function assertValidPng(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required PNG asset: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  if (
    buf.length < 24 ||
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47 ||
    buf[4] !== 0x0d ||
    buf[5] !== 0x0a ||
    buf[6] !== 0x1a ||
    buf[7] !== 0x0a
  ) {
    throw new Error(`Invalid PNG header in asset: ${filePath}`);
  }
  return buf;
}

function assertMagicHeader(filePath, expectedHex, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required ${label} asset: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  const actualHex = buf.subarray(0, expectedHex.length / 2).toString('hex');
  if (actualHex !== expectedHex) {
    throw new Error(`Invalid ${label} magic bytes in ${filePath}: expected ${expectedHex}, got ${actualHex}`);
  }
  return buf;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

// Pure-Node PNG IHDR/IDAT/tRNS decoder verifying 256x256 dimensions and alpha===0 at all 4 corners.
function verifyCleanAlphaSpritePng(assetId, filePath) {
  const buf = assertValidPng(filePath);
  if (buf.length > MAX_SPRITE_BYTES) {
    throw new Error(`Sprite ${assetId} exceeds ${MAX_SPRITE_BYTES} bytes: ${buf.length} B`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let interlace = 0;
  let trnsChunk = null;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`Truncated PNG chunk ${type} in ${assetId}`);
    }
    const chunkData = buf.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      interlace = chunkData[12];
    } else if (type === 'tRNS') {
      trnsChunk = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (width !== 256 || height !== 256) {
    throw new Error(`Sprite ${assetId} expected 256x256, got ${width}x${height}`);
  }
  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`Sprite ${assetId} unsupported PNG depth/interlace (${bitDepth}/${interlace})`);
  }

  let bpp = 0;
  if (colorType === 6) bpp = 4; // RGBA
  else if (colorType === 3) bpp = 1; // Indexed palette (+ tRNS)
  else if (colorType === 4) bpp = 2; // Grayscale + Alpha
  else {
    throw new Error(`Sprite ${assetId} PNG colorType=${colorType} has no alpha channel`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const rowBytes = width * bpp;
  const stride = rowBytes + 1;
  if (raw.length < stride * height) {
    throw new Error(`Sprite ${assetId} inflated IDAT shorter than expected (${raw.length} < ${stride * height})`);
  }

  let prevRow = Buffer.alloc(rowBytes);
  let firstRow = null;
  let lastRow = null;

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    const filter = raw[rowStart];
    const recon = Buffer.alloc(rowBytes);
    for (let x = 0; x < rowBytes; x += 1) {
      const val = raw[rowStart + 1 + x];
      const a = x >= bpp ? recon[x - bpp] : 0;
      const b = prevRow[x];
      const c = x >= bpp ? prevRow[x - bpp] : 0;
      if (filter === 0) recon[x] = val;
      else if (filter === 1) recon[x] = (val + a) & 0xff;
      else if (filter === 2) recon[x] = (val + b) & 0xff;
      else if (filter === 3) recon[x] = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon[x] = (val + paethPredictor(a, b, c)) & 0xff;
      else throw new Error(`Sprite ${assetId} unknown PNG scanline filter ${filter}`);
    }
    if (y === 0) firstRow = recon;
    if (y === height - 1) lastRow = recon;
    prevRow = recon;
  }

  const readAlpha = (row, px) => {
    if (colorType === 6) return row[px * 4 + 3];
    if (colorType === 4) return row[px * 2 + 1];
    const paletteIdx = row[px];
    if (!trnsChunk || paletteIdx >= trnsChunk.length) return 255;
    return trnsChunk[paletteIdx];
  };

  const corners = [
    readAlpha(firstRow, 0),
    readAlpha(firstRow, width - 1),
    readAlpha(lastRow, 0),
    readAlpha(lastRow, width - 1)
  ];
  if (corners.some((a) => a !== 0)) {
    throw new Error(`Sprite ${assetId} failed Node IHDR/IDAT alpha===0 corner check: [${corners.join(', ')}]`);
  }

  return { buf, width, height, colorType, corners };
}

function buildForbiddenTokenPatterns() {
  const specs = [
    ['wishsmith', '-forge'],
    ['wishsmith', '-bus'],
    ['nol', 'an'],
    ['ell', 'iot'],
    [':18', '080'],
    [':80', '90'],
    [':87', '87'],
    ['.js', 'onl'],
    ['.gg', 'uf'],
    ['.safe', 'tensors'],
    ['.on', 'nx'],
    ['.sql', 'ite'],
    ['C:\\', 'Users\\'],
    ['Wishsmith AI ', 'LLC'],
    ['Nat', 'han'],
    ['Chan', 'dler']
  ];
  return specs.map((parts) => parts.join(''));
}

function assertZeroForbiddenTokens(label, text) {
  const lower = text.toLowerCase();
  for (const token of buildForbiddenTokenPatterns()) {
    if (lower.includes(token.toLowerCase())) {
      throw new Error(`Forbidden private token detected in ${label}: matched guarded pattern.`);
    }
  }
}

function signWsh1Catalog(cfg, catalogClaim) {
  const canonicalStr = JSON.stringify(catalogClaim);
  const claimBuf = Buffer.from(canonicalStr, 'utf8');
  const sha256 = crypto.createHash('sha256').update(claimBuf).digest('hex');
  const sha3_256 = crypto.createHash('sha3-256').update(claimBuf).digest('hex');
  const blake2b256 = crypto.createHash('blake2b512').update(claimBuf).digest().subarray(0, 32).toString('hex');

  const wsh1Header = Buffer.from(WSH1_HEADER_HEX, 'hex');
  const wsh1Preimage = Buffer.concat([wsh1Header, Buffer.from(WSH1_DOMAIN, 'utf8'), Buffer.from([0]), claimBuf]);

  const edKeys = crypto.generateKeyPairSync('ed25519');
  const mldsaKeys = crypto.generateKeyPairSync('ml-dsa-65');

  const edClaimSig = crypto.sign(null, claimBuf, edKeys.privateKey);
  const edWsh1Sig = crypto.sign(null, wsh1Preimage, edKeys.privateKey);
  const mldsaWsh1Sig = crypto.sign(null, wsh1Preimage, mldsaKeys.privateKey);

  const edPubPem = edKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim();
  const mldsaPubPem = mldsaKeys.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim();

  if (!crypto.verify(null, claimBuf, edPubPem, edClaimSig)) {
    throw new Error('Catalog Ed25519 self-verification failed.');
  }
  if (!crypto.verify(null, wsh1Preimage, edPubPem, edWsh1Sig)) {
    throw new Error('Catalog WSH1 Ed25519 self-verification failed.');
  }
  if (!crypto.verify(null, wsh1Preimage, mldsaPubPem, mldsaWsh1Sig)) {
    throw new Error('Catalog WSH1 ML-DSA-65 post-quantum self-verification failed.');
  }

  return {
    schema: 'wishsmith.r2-packs-catalog/1-pqc-wsh1',
    spdx_license: 'MIT OR Apache-2.0',
    copyright_holder: cfg.entityName,
    catalog_claim: catalogClaim,
    ed25519_attestation: {
      algorithm: 'Ed25519',
      claim_sha256: sha256,
      claim_sha3_256: sha3_256,
      public_key_spki_pem: edPubPem,
      signature_hex: edClaimSig.toString('hex')
    },
    pqc_hybrid_wsh1_attestation: {
      envelope: 'WSH1',
      wsh1_header_hex: WSH1_HEADER_HEX,
      suite_id: 1,
      algorithm: 'Ed25519+ML-DSA-65',
      domain: WSH1_DOMAIN,
      multihash: {
        sha256,
        sha3_256,
        blake2b256,
        cid_sha3: `cid:sha3-256:${sha3_256}`,
        cid_blake2b: `cid:blake2b-256:${blake2b256}`,
        bytes: claimBuf.length
      },
      mldsa65_sig_bytes: mldsaWsh1Sig.length,
      mldsa65_sig_b64: mldsaWsh1Sig.toString('base64'),
      mldsa65_public_key_pem: mldsaPubPem,
      ed25519_sig_hex: edWsh1Sig.toString('hex'),
      ed25519_public_key_pem: edPubPem
    }
  };
}

function verifySignedCatalogObject(catalogObj) {
  const claimBuf = Buffer.from(JSON.stringify(catalogObj.catalog_claim), 'utf8');
  const att = catalogObj.pqc_hybrid_wsh1_attestation;
  if (!att || att.envelope !== 'WSH1' || att.wsh1_header_hex !== WSH1_HEADER_HEX) {
    throw new Error('Invalid WSH1 envelope header in packs_catalog.json.');
  }
  const wsh1Preimage = Buffer.concat([
    Buffer.from(att.wsh1_header_hex, 'hex'),
    Buffer.from(att.domain, 'utf8'),
    Buffer.from([0]),
    claimBuf
  ]);
  const edOk = crypto.verify(null, wsh1Preimage, att.ed25519_public_key_pem, Buffer.from(att.ed25519_sig_hex, 'hex'));
  const mldsaOk = crypto.verify(null, wsh1Preimage, att.mldsa65_public_key_pem, Buffer.from(att.mldsa65_sig_b64, 'base64'));
  if (!edOk || !mldsaOk) {
    throw new Error(`WSH1 signature verification failed (ed25519=${edOk}, mldsa65=${mldsaOk}).`);
  }
  return { edOk, mldsaOk };
}

function runSpriteAlphaProcessor(spritesOutDir) {
  const pyExe = process.env.WISHSMITH_PYTHON_EXE || DEFAULT_PYTHON_EXE;
  if (!fs.existsSync(pyExe)) {
    throw new Error(`Python executable not found at: ${pyExe}`);
  }
  const mappingPath = path.join(STAGE_DIR, '_sprite_sources_map.json');
  const mapping = {};
  for (const [assetId, relSrc] of Object.entries(SPRITE_SOURCES)) {
    const absSrc = path.join(REPO_ROOT, relSrc);
    if (!fs.existsSync(absSrc)) {
      throw new Error(`Missing source sprite for ${assetId}: ${absSrc}`);
    }
    mapping[assetId] = absSrc;
  }
  fs.writeFileSync(mappingPath, JSON.stringify(mapping, null, 2), 'utf8');
  try {
    const res = spawnSync(pyExe, [SPRITE_PROCESSOR_PY, '--in-json', mappingPath, '--out-dir', spritesOutDir], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 180_000
    });
    if (res.status !== 0) {
      throw new Error(`fix_r2_sprites_alpha.py failed (exit ${res.status}):\n${res.stdout || ''}\n${res.stderr || ''}`);
    }
  } finally {
    fs.rmSync(mappingPath, { force: true });
  }
}

function ensureGodotExportArtifacts() {
  const wasmSrc = path.join(GODOT_OUT_DIR, 'bramble_isles_harbor.wasm');
  const pckSrc = path.join(GODOT_OUT_DIR, 'bramble_isles_harbor.pck');
  if (!fs.existsSync(wasmSrc) || !fs.existsSync(pckSrc)) {
    const res = spawnSync(process.execPath, [GODOT_EXPORTER_MJS, '--out-dir', GODOT_OUT_DIR], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 180_000
    });
    if (res.status !== 0) {
      throw new Error(`export_godot4_bramble_slice.mjs failed (exit ${res.status}):\n${res.stdout || ''}\n${res.stderr || ''}`);
    }
  }
  return { wasmSrc, pckSrc };
}

function ensureSocialAndBrandAssets(socialDir) {
  const dir = socialDir || DEFAULT_SOCIAL_DIR;
  const ogPath = path.join(dir, 'social', 'og_showcase_1200x630.png');
  const markPath = path.join(dir, 'brand', 'wishsmith_mark_512.png');
  if (!fs.existsSync(ogPath) || !fs.existsSync(markPath)) {
    const res = spawnSync(process.execPath, [SOCIAL_RENDERER_MJS, '--out-dir', dir], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 180_000
    });
    if (res.status !== 0) {
      throw new Error(`render_social_and_brand_assets.mjs failed (exit ${res.status}):\n${res.stdout || ''}\n${res.stderr || ''}`);
    }
  }
  return { ogPath, markPath };
}

function stageAllPacks(cfg, options = {}) {
  const { thumbsDir = null, socialDir = null } = options;
  const resolvedThumbsDir = thumbsDir || (fs.existsSync(DEFAULT_THUMBS_DIR) ? DEFAULT_THUMBS_DIR : null);

  fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'thumbs'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'sprites'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'models'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'godot4'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'games'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'social'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'brand'), { recursive: true });

  const objects = [];
  const fileSha256 = {};

  // 1. Stage & verify 16 clean-alpha 256x256 RGBA sprites via fix_r2_sprites_alpha.py.
  const spritesOutDir = path.join(STAGE_DIR, 'sprites');
  runSpriteAlphaProcessor(spritesOutDir);

  const spriteInfo = {};
  for (const assetId of Object.keys(SPRITE_SOURCES)) {
    const r2Key = `sprites/${assetId}.png`;
    const dstPath = path.join(STAGE_DIR, r2Key);
    const verified = verifyCleanAlphaSpritePng(assetId, dstPath);
    const digest = sha256Buffer(verified.buf);
    fileSha256[r2Key] = digest;
    spriteInfo[assetId] = {
      key: r2Key,
      url: versionedUrl(cfg.packsCdnOrigin, r2Key, digest),
      bytes: verified.buf.length,
      sha256: digest,
      width: verified.width,
      height: verified.height
    };
    objects.push({ key: r2Key, filePath: dstPath, contentType: 'image/png', bytes: verified.buf.length });
  }

  // 2. Stage & verify 12 curated CC0-1.0 Smart-GLB 3D models from ../wishsmith-pantry/assets/.
  const modelInfo = {};
  const catalogModels = [];
  for (const [modelId, meta] of Object.entries(MODEL_SOURCES)) {
    const absSrc = path.join(PANTRY_ASSETS_DIR, meta.rel);
    const glbBuf = assertMagicHeader(absSrc, '676c5446', `Smart-GLB (${modelId})`);
    const r2Key = `models/${modelId}.glb`;
    const dstPath = path.join(STAGE_DIR, r2Key);
    fs.writeFileSync(dstPath, glbBuf);
    const digest = sha256Buffer(glbBuf);
    const url = versionedUrl(cfg.packsCdnOrigin, r2Key, digest);
    fileSha256[r2Key] = digest;
    modelInfo[modelId] = {
      id: modelId,
      key: r2Key,
      path: `/${r2Key}`,
      url,
      category: meta.category,
      license: meta.license,
      bytes: glbBuf.length,
      sha256: digest
    };
    catalogModels.push({
      id: modelId,
      category: meta.category,
      license: meta.license,
      url,
      sha256: digest,
      bytes: glbBuf.length
    });
    objects.push({ key: r2Key, filePath: dstPath, contentType: 'model/gltf-binary', bytes: glbBuf.length });
  }

  // 3. Stage & verify Godot 4.4.1 WASM + PCK flagship slice.
  const { wasmSrc, pckSrc } = ensureGodotExportArtifacts();
  const wasmBuf = assertMagicHeader(wasmSrc, '0061736d', 'Godot 4.4.1 WASM');
  const pckBuf = assertMagicHeader(pckSrc, '47445043', 'Godot 4.4.1 PCK');

  const wasmKey = 'godot4/bramble_isles_harbor.wasm';
  const pckKey = 'godot4/bramble_isles_harbor.pck';
  const wasmDst = path.join(STAGE_DIR, wasmKey);
  const pckDst = path.join(STAGE_DIR, pckKey);
  fs.writeFileSync(wasmDst, wasmBuf);
  fs.writeFileSync(pckDst, pckBuf);

  const wasmSha = sha256Buffer(wasmBuf);
  const pckSha = sha256Buffer(pckBuf);
  fileSha256[wasmKey] = wasmSha;
  fileSha256[pckKey] = pckSha;

  objects.push({ key: wasmKey, filePath: wasmDst, contentType: 'application/wasm', bytes: wasmBuf.length });
  objects.push({ key: pckKey, filePath: pckDst, contentType: 'application/octet-stream', bytes: pckBuf.length });

  const godot4Slice = {
    id: 'bramble_isles_harbor',
    title: 'Bramble Isles: Lantern Harbor 3D',
    engine: 'Godot 4.4.1-stable (HTML5 WASM no-threads)',
    license: 'MIT OR Apache-2.0',
    loader_path: '/assets/vendor/godot4_harbor.js',
    wasm_url: versionedUrl(cfg.packsCdnOrigin, wasmKey, wasmSha),
    wasm_sha256: wasmSha,
    wasm_bytes: wasmBuf.length,
    pck_url: versionedUrl(cfg.packsCdnOrigin, pckKey, pckSha),
    pck_sha256: pckSha,
    pck_bytes: pckBuf.length
  };

  // 4. Stage 8 flagship thumbnails (supporting optional --thumbs-dir) & 8 games/<slug>/pack.json manifests.
  const catalogPacks = [];
  for (const world of PLAYABLE_WORLDS_META) {
    const slug = world.slug;
    let thumbSrcAbs = null;
    if (resolvedThumbsDir) {
      const candidate = path.join(resolvedThumbsDir, `${slug}.png`);
      if (fs.existsSync(candidate)) {
        thumbSrcAbs = candidate;
      }
    }
    if (!thumbSrcAbs) {
      const thumbRel = THUMB_SOURCES[slug];
      if (!thumbRel) {
        throw new Error(`Missing THUMB_SOURCES mapping for slug: ${slug}`);
      }
      thumbSrcAbs = path.join(REPO_ROOT, thumbRel);
    }

    const thumbBuf = assertValidPng(thumbSrcAbs);
    const thumbKey = `thumbs/${slug}.png`;
    const thumbDst = path.join(STAGE_DIR, thumbKey);
    fs.writeFileSync(thumbDst, thumbBuf);
    const thumbSha = sha256Buffer(thumbBuf);
    const thumbUrl = versionedUrl(cfg.packsCdnOrigin, thumbKey, thumbSha);
    fileSha256[thumbKey] = thumbSha;
    objects.push({ key: thumbKey, filePath: thumbDst, contentType: 'image/png', bytes: thumbBuf.length });

    const spriteRefs = (world.sprites || []).map((id) => {
      if (!spriteInfo[id]) {
        throw new Error(`World ${slug} references unstaged sprite: ${id}`);
      }
      return {
        id,
        path: `/${spriteInfo[id].key}`,
        url: spriteInfo[id].url,
        sha256: spriteInfo[id].sha256,
        bytes: spriteInfo[id].bytes
      };
    });

    const modelRefs = (WORLD_MODELS[slug] || []).map((id) => {
      if (!modelInfo[id]) {
        throw new Error(`World ${slug} references unstaged model: ${id}`);
      }
      return {
        id,
        path: modelInfo[id].path,
        url: modelInfo[id].url,
        category: modelInfo[id].category,
        license: modelInfo[id].license,
        sha256: modelInfo[id].sha256,
        bytes: modelInfo[id].bytes
      };
    });

    const packCore = {
      schema: 'wishsmith.playable-pack/1',
      slug,
      title: world.title,
      short_title: world.shortTitle,
      category: world.category,
      engine: world.engine,
      players: world.players,
      license: 'MIT OR CC0-1.0',
      copyright: `Copyright (c) 2026 ${cfg.entityName}`,
      summary: world.summary,
      controls: world.controlsHint,
      level_config: LEVEL_CONFIGS[slug] || {},
      thumbnail: {
        path: `/${thumbKey}`,
        url: thumbUrl,
        sha256: thumbSha,
        bytes: thumbBuf.length
      },
      sprites: spriteRefs,
      models: modelRefs
    };

    const packSha = sha256Buffer(Buffer.from(JSON.stringify(packCore), 'utf8'));
    const packObj = { ...packCore, pack_sha256: packSha };
    const packJson = JSON.stringify(packObj, null, 2) + '\n';
    assertZeroForbiddenTokens(`games/${slug}/pack.json`, packJson);

    const packKey = `games/${slug}/pack.json`;
    const packDst = path.join(STAGE_DIR, packKey);
    fs.mkdirSync(path.dirname(packDst), { recursive: true });
    fs.writeFileSync(packDst, packJson, 'utf8');
    const packFileSha = sha256Buffer(Buffer.from(packJson, 'utf8'));
    fileSha256[packKey] = packFileSha;
    objects.push({ key: packKey, filePath: packDst, contentType: 'application/json', bytes: Buffer.byteLength(packJson, 'utf8') });

    catalogPacks.push({
      slug,
      title: world.title,
      category: world.category,
      engine: world.engine,
      license: 'MIT OR CC0-1.0',
      pack_url: versionedUrl(cfg.packsCdnOrigin, packKey, packFileSha),
      pack_sha256: packFileSha,
      thumb_url: thumbUrl,
      thumb_sha256: thumbSha,
      sprite_count: spriteRefs.length,
      model_count: modelRefs.length
    });
  }

  // 4b. Stage & verify 1200x630 Social Preview Card (< 280 KB) and 512x512 Brand Mark PNG.
  const { ogPath, markPath } = ensureSocialAndBrandAssets(socialDir);
  const ogBuf = assertValidPng(ogPath);
  const ogW = ogBuf.readUInt32BE(16);
  const ogH = ogBuf.readUInt32BE(20);
  if (ogW !== 1200 || ogH !== 630 || ogBuf.length >= MAX_OG_IMAGE_BYTES) {
    throw new Error(`social/og_showcase_1200x630.png failed check (${ogW}x${ogH}, ${ogBuf.length} B)`);
  }
  const ogKey = 'social/og_showcase_1200x630.png';
  const ogDst = path.join(STAGE_DIR, ogKey);
  fs.writeFileSync(ogDst, ogBuf);
  const ogSha = sha256Buffer(ogBuf);
  fileSha256[ogKey] = ogSha;
  objects.push({ key: ogKey, filePath: ogDst, contentType: 'image/png', bytes: ogBuf.length });

  const markBuf = assertValidPng(markPath);
  const markW = markBuf.readUInt32BE(16);
  const markH = markBuf.readUInt32BE(20);
  if (markW !== 512 || markH !== 512) {
    throw new Error(`brand/wishsmith_mark_512.png failed check (${markW}x${markH})`);
  }
  const markKey = 'brand/wishsmith_mark_512.png';
  const markDst = path.join(STAGE_DIR, markKey);
  fs.writeFileSync(markDst, markBuf);
  const markSha = sha256Buffer(markBuf);
  fileSha256[markKey] = markSha;
  objects.push({ key: markKey, filePath: markDst, contentType: 'image/png', bytes: markBuf.length });

  // 5. Sign packs_catalog.json with WSH1 (Ed25519 + ML-DSA-65).
  const sortedFileSha = {};
  for (const k of Object.keys(fileSha256).sort()) {
    sortedFileSha[k] = fileSha256[k];
  }

  const catalogClaim = {
    entity_name: cfg.entityName,
    canonical_origin: cfg.canonicalOrigin,
    packs_cdn_origin: cfg.packsCdnOrigin,
    r2_bucket: R2_BUCKET,
    pack_count: catalogPacks.length,
    thumb_count: PLAYABLE_WORLDS_META.length,
    sprite_count: Object.keys(SPRITE_SOURCES).length,
    model_count: Object.keys(MODEL_SOURCES).length,
    godot4_asset_count: 2,
    brand_assets: {
      logo_url: `${cfg.packsCdnOrigin}/${markKey}`,
      logo_sha256: markSha,
      logo_bytes: markBuf.length,
      og_image_url: `${cfg.packsCdnOrigin}/${ogKey}`,
      og_image_sha256: ogSha,
      og_image_bytes: ogBuf.length
    },
    licensing: 'MIT OR CC0-1.0 (Creator Packs, Pantry Sprites & Smart-GLBs) · MIT OR Apache-2.0 (Catalog & Godot Slice)',
    godot4_slice: godot4Slice,
    models: catalogModels,
    packs: catalogPacks,
    file_sha256: sortedFileSha
  };

  const signedCatalog = signWsh1Catalog(cfg, catalogClaim);
  const catalogJson = JSON.stringify(signedCatalog, null, 2) + '\n';
  assertZeroForbiddenTokens('packs_catalog.json', catalogJson);

  const catalogKey = 'packs_catalog.json';
  const catalogDst = path.join(STAGE_DIR, catalogKey);
  fs.writeFileSync(catalogDst, catalogJson, 'utf8');
  verifySignedCatalogObject(JSON.parse(fs.readFileSync(catalogDst, 'utf8')));

  objects.push({
    key: catalogKey,
    filePath: catalogDst,
    contentType: 'application/json',
    bytes: Buffer.byteLength(catalogJson, 'utf8')
  });

  return { objects, signedCatalog, godot4Slice, fileSha256: sortedFileSha };
}

function runWranglerOauth(args) {
  const childEnv = { ...process.env };
  // Use Wrangler OAuth token instead of a scoped DNS CLOUDFLARE_API_TOKEN.
  delete childEnv.CLOUDFLARE_API_TOKEN;

  const npxCliJs = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js');
  const res =
    process.platform === 'win32' && fs.existsSync(npxCliJs)
      ? spawnSync(process.execPath, [npxCliJs, 'wrangler', ...args], {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          env: childEnv,
          timeout: 180_000
        })
      : spawnSync('npx', ['wrangler', ...args], {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          env: childEnv,
          timeout: 180_000
        });

  return {
    status: res.status ?? 1,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    combined: `${res.stdout || ''}\n${res.stderr || ''}`.trim()
  };
}

function parseCliArgs(argv) {
  const isSelfTest = argv.includes('--self-test');
  const isUpload = argv.includes('--upload');
  const forceAll = argv.includes('--force-all');
  let thumbsDir = null;
  let socialDir = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--thumbs-dir' && argv[i + 1]) {
      thumbsDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === '--social-dir' && argv[i + 1]) {
      socialDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { isSelfTest, isUpload, forceAll, thumbsDir, socialDir };
}

async function fetchLiveCatalogShaMap(packsOrigin) {
  try {
    const resp = await fetch(`${packsOrigin}/packs_catalog.json`, {
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!resp.ok) return {};
    const parsed = await resp.json();
    return parsed?.catalog_claim?.file_sha256 || {};
  } catch {
    return {};
  }
}

async function main() {
  const { isSelfTest, isUpload, forceAll, thumbsDir, socialDir } = parseCliArgs(process.argv.slice(2));

  if (!isSelfTest && !isUpload) {
    console.error('Usage: node scripts/publish_r2_playable_packs.mjs --self-test | --upload [--thumbs-dir <dir>] [--social-dir <dir>] [--force-all]');
    process.exit(2);
  }

  const cfg = readSiteConfig();
  try {
    const { objects, signedCatalog, godot4Slice, fileSha256 } = stageAllPacks(cfg, { thumbsDir, socialDir });
    const totalBytes = objects.reduce((acc, o) => acc + o.bytes, 0);

    if (isSelfTest) {
      const summary = {
        mode: 'self-test',
        status: 'PASS',
        entityName: cfg.entityName,
        packCount: PLAYABLE_WORLDS_META.length,
        thumbCount: Object.keys(THUMB_SOURCES).length,
        spriteCount: Object.keys(SPRITE_SOURCES).length,
        spriteAlphaCornerGate: '16/16_alpha0_verified_node_ihdr_idat',
        modelCount: Object.keys(MODEL_SOURCES).length,
        modelMagicGate: '12/12_gltf_676c5446_verified',
        brandAssets: signedCatalog.catalog_claim.brand_assets,
        godot4WasmBytes: godot4Slice.wasm_bytes,
        godot4PckBytes: godot4Slice.pck_bytes,
        godot4MagicGate: 'wasm_0061736d_and_pck_47445043_verified',
        totalStagedObjects: objects.length,
        totalStagedBytes: totalBytes,
        wsh1Envelope: signedCatalog.pqc_hybrid_wsh1_attestation.envelope,
        wsh1Algorithm: signedCatalog.pqc_hybrid_wsh1_attestation.algorithm,
        wsh1HeaderHex: signedCatalog.pqc_hybrid_wsh1_attestation.wsh1_header_hex,
        mldsa65SigBytes: signedCatalog.pqc_hybrid_wsh1_attestation.mldsa65_sig_bytes,
        catalogClaimSha256: signedCatalog.ed25519_attestation.claim_sha256,
        forbiddenTokenScan: '0_violations'
      };
      console.log(JSON.stringify(summary, null, 2));
      return;
    }

    if (isUpload) {
      const liveShaMap = forceAll ? {} : await fetchLiveCatalogShaMap(cfg.packsCdnOrigin);
      const results = [];
      let uploadedCount = 0;
      let skippedCount = 0;
      for (const obj of objects) {
        if (
          !forceAll &&
          obj.key !== 'packs_catalog.json' &&
          liveShaMap[obj.key] &&
          fileSha256[obj.key] &&
          liveShaMap[obj.key] === fileSha256[obj.key]
        ) {
          skippedCount += 1;
          results.push({ key: obj.key, bytes: obj.bytes, contentType: obj.contentType, status: 'unchanged_on_r2' });
          continue;
        }
        const putRes = runWranglerOauth([
          'r2',
          'object',
          'put',
          `${R2_BUCKET}/${obj.key}`,
          '--file',
          obj.filePath,
          '--content-type',
          obj.contentType,
          '--cache-control',
          'public, max-age=86400',
          '--remote'
        ]);
        if (putRes.status !== 0) {
          throw new Error(`R2 upload failed for ${obj.key} (exit ${putRes.status}): ${putRes.combined}`);
        }
        uploadedCount += 1;
        results.push({ key: obj.key, bytes: obj.bytes, contentType: obj.contentType, status: 'uploaded' });
      }
      console.log(
        JSON.stringify(
          {
            mode: 'upload',
            status: 'UPLOADED',
            bucket: R2_BUCKET,
            uploadedCount,
            skippedUnchangedCount: skippedCount,
            totalCatalogObjects: results.length,
            totalBytes,
            catalogClaimSha256: signedCatalog.ed25519_attestation.claim_sha256,
            objects: results
          },
          null,
          2
        )
      );
    }
  } finally {
    fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main().catch((err) => {
    console.error(err && err.stack ? err.stack : String(err));
    process.exit(1);
  });
}
