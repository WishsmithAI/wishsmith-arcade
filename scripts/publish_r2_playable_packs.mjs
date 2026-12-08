#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Zero-egress R2 playable pack stager, WSH1 (Ed25519 + ML-DSA-65) signer, self-tester, and Wrangler OAuth uploader.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PLAYABLE_WORLDS_META } from './portal_templates/play_template.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SITE_CONFIG_PATH = path.join(REPO_ROOT, 'public_portal', 'site_config.json');
const STAGE_DIR = path.join(os.tmpdir(), 'wishsmith_r2_playable_packs');

const R2_BUCKET = 'wishsmith-public-packs';
const WSH1_HEADER_HEX = '5753483101010100';
const WSH1_DOMAIN = 'wishsmith.provenance/wishsmith-public-packs';

// Verified thumbnail sources for each of the 8 flagship playable worlds.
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

// Curated 16 transparent Pantry PNG sprites verified on disk under builds/web/*/sprites/.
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

function assertValidPng(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required PNG asset: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
    throw new Error(`Invalid PNG header in asset: ${filePath}`);
  }
  return buf;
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
    ['Wishsmith AI ', 'LLC']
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
    copyright_holder: `Nathan Chandler (${cfg.entityName})`,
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

function stageAllPacks(cfg) {
  fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'thumbs'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'sprites'), { recursive: true });
  fs.mkdirSync(path.join(STAGE_DIR, 'games'), { recursive: true });

  const objects = [];
  const fileSha256 = {};

  // 1. Stage 16 curated Pantry PNG sprites.
  const spriteInfo = {};
  for (const [assetId, relSrc] of Object.entries(SPRITE_SOURCES)) {
    const absSrc = path.join(REPO_ROOT, relSrc);
    const buf = assertValidPng(absSrc);
    const r2Key = `sprites/${assetId}.png`;
    const dstPath = path.join(STAGE_DIR, r2Key);
    fs.writeFileSync(dstPath, buf);
    const digest = sha256Buffer(buf);
    fileSha256[r2Key] = digest;
    spriteInfo[assetId] = { key: r2Key, bytes: buf.length, sha256: digest };
    objects.push({ key: r2Key, filePath: dstPath, contentType: 'image/png', bytes: buf.length });
  }

  // 2. Stage 8 flagship thumbnails & 8 games/<slug>/pack.json manifests.
  const catalogPacks = [];
  for (const world of PLAYABLE_WORLDS_META) {
    const slug = world.slug;
    const thumbRel = THUMB_SOURCES[slug];
    if (!thumbRel) {
      throw new Error(`Missing THUMB_SOURCES mapping for slug: ${slug}`);
    }
    const thumbBuf = assertValidPng(path.join(REPO_ROOT, thumbRel));
    const thumbKey = `thumbs/${slug}.png`;
    const thumbDst = path.join(STAGE_DIR, thumbKey);
    fs.writeFileSync(thumbDst, thumbBuf);
    const thumbSha = sha256Buffer(thumbBuf);
    fileSha256[thumbKey] = thumbSha;
    objects.push({ key: thumbKey, filePath: thumbDst, contentType: 'image/png', bytes: thumbBuf.length });

    const spriteRefs = (world.sprites || []).map((id) => {
      if (!spriteInfo[id]) {
        throw new Error(`World ${slug} references unstaged sprite: ${id}`);
      }
      return {
        id,
        path: `/${spriteInfo[id].key}`,
        url: `${cfg.packsCdnOrigin}/${spriteInfo[id].key}`,
        sha256: spriteInfo[id].sha256,
        bytes: spriteInfo[id].bytes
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
      copyright: `Copyright (c) 2026 Nathan Chandler (${cfg.entityName})`,
      summary: world.summary,
      controls: world.controlsHint,
      level_config: LEVEL_CONFIGS[slug] || {},
      thumbnail: {
        path: `/${thumbKey}`,
        url: `${cfg.packsCdnOrigin}/${thumbKey}`,
        sha256: thumbSha,
        bytes: thumbBuf.length
      },
      sprites: spriteRefs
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
      pack_url: `${cfg.packsCdnOrigin}/${packKey}`,
      pack_sha256: packFileSha,
      thumb_url: `${cfg.packsCdnOrigin}/${thumbKey}`,
      thumb_sha256: thumbSha,
      sprite_count: spriteRefs.length
    });
  }

  // 3. Sign packs_catalog.json with WSH1 (Ed25519 + ML-DSA-65).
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
    licensing: 'MIT OR CC0-1.0 (Creator Packs & Pantry Sprites) · MIT OR Apache-2.0 (Catalog Runtime)',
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

  return { objects, signedCatalog };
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
          timeout: 120_000
        })
      : spawnSync('npx', ['wrangler', ...args], {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          env: childEnv,
          timeout: 120_000
        });

  return {
    status: res.status ?? 1,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    combined: `${res.stdout || ''}\n${res.stderr || ''}`.trim()
  };
}

function main() {
  const args = process.argv.slice(2);
  const isSelfTest = args.includes('--self-test');
  const isUpload = args.includes('--upload');

  if (!isSelfTest && !isUpload) {
    console.error('Usage: node scripts/publish_r2_playable_packs.mjs --self-test | --upload');
    process.exit(2);
  }

  const cfg = readSiteConfig();
  try {
    const { objects, signedCatalog } = stageAllPacks(cfg);
    const totalBytes = objects.reduce((acc, o) => acc + o.bytes, 0);

    if (isSelfTest) {
      const summary = {
        mode: 'self-test',
        status: 'PASS',
        entityName: cfg.entityName,
        packCount: PLAYABLE_WORLDS_META.length,
        thumbCount: Object.keys(THUMB_SOURCES).length,
        spriteCount: Object.keys(SPRITE_SOURCES).length,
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
      const results = [];
      for (const obj of objects) {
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
        results.push({ key: obj.key, bytes: obj.bytes, contentType: obj.contentType, status: 'uploaded' });
      }
      console.log(
        JSON.stringify(
          {
            mode: 'upload',
            status: 'UPLOADED',
            bucket: R2_BUCKET,
            uploadedCount: results.length,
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
  try {
    main();
  } catch (err) {
    console.error(err && err.stack ? err.stack : String(err));
    process.exit(1);
  }
}
