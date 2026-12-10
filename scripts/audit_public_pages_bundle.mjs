#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Mandatory Pre-Upload Firewall Gate for Wishsmith AI Cloudflare Pages bundle.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(REPO_ROOT, 'public_portal');
const DIST_DIR = path.join(REPO_ROOT, 'dist_public_pages');
const CONFIG_PATH = path.join(SRC_DIR, 'site_config.json');

const MAX_DIST_BYTES = 4_920_000;
const MAX_INDEX_HTML_BYTES = 45_000;

const REQUIRED_DIST_FILES = [
  'index.html',
  'foundry-lab/index.html',
  'play/index.html',
  'curriculum/index.html',
  'compliance/index.html',
  'disclosures/index.html',
  'disclosures/PROVENANCE.json',
  '.well-known/security.txt',
  '_headers',
  '_redirects',
  '_worker.js',
  'robots.txt',
  'sitemap.xml',
  'assets/shared/edge_guard.js',
  'assets/shared/foundry_gate.js',
  'assets/home/styles.css',
  'assets/home/hero_webgl2.js',
  'assets/home/portal.js',
  'assets/play/console.js',
  'assets/play/console_memory_card.js',
  'assets/play/ps2_retro_pipeline.js',
  'assets/vendor/three.core.js',
  'assets/vendor/three.module.js',
  'assets/vendor/GLTFLoader.js',
  'assets/play/showcase_3d_engine.js',
  'assets/play/worlds_pack_a.js',
  'assets/play/worlds_pack_b.js',
  'assets/play/arcade_worlds.js',
  'assets/play/kernels/campaign_cartridge_abi_v1.js',
  'assets/play/kernels/rapier3d_runtime.js',
  'assets/play/kernels/console_juice_bus.js',
  'assets/play/kernels/spatial_audio_bus.js',
  'assets/play/kernels/ps2_asset_loader.js',
  'assets/play/kernels/shared_16genre_3d_rigs.js',
  'assets/play/kernels/genres_g02_g18_registry.js',
  'assets/play/kernels/g20_aac_lexicon_1200.js',
  'assets/play/kernels/g20_voice_bank_lufs18.js',
  'assets/play/kernels/voxel_survival_kernel.js',
  'assets/play/kernels/corridor_platformer_kernel.js',
  'assets/play/kernels/aero_flight_kernel.js',
  'assets/play/kernels/g20_calm_aac_hooks.js'
];

const FORBIDDEN_EXTENSIONS = [
  '.jsonl',
  '.jsonl.zst',
  '.zst',
  '.gguf',
  '.safetensors',
  '.onnx',
  '.pt',
  '.bin',
  '.env',
  '.pem',
  '.key',
  '.sqlite',
  '.sqlite3',
  '.db',
  '.tar',
  '.zip',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.wasm',
  '.glb',
  '.mp4',
  '.mp3'
];

const PRIVATE_PATTERNS = [
  { name: 'windows_user_path', rx: /C:\\Users\\/i },
  { name: 'macos_user_path', rx: /\/Users\/[a-z0-9_.-]+\//i },
  { name: 'internal_host_nolan', rx: /\bnolan\b/i },
  { name: 'internal_host_elliot', rx: /\belliot\b/i },
  { name: 'private_repo_forge', rx: /wishsmith-forge/i },
  { name: 'private_repo_bus', rx: /wishsmith-bus/i },
  { name: 'lan_ip_192', rx: /\b192\.168\.\d+\.\d+/ },
  { name: 'lan_ip_10', rx: /\b10\.\d+\.\d+\.\d+/ },
  { name: 'internal_port_18080', rx: /:18080\b/ },
  { name: 'internal_port_8090', rx: /:8090\b/ },
  { name: 'internal_port_8787', rx: /:8787\b/ },
  { name: 'private_key_block', rx: /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/i },
  {
    name: 'personal_founder_name',
    rx: new RegExp('\\b' + ['Nat', 'han'].join('') + '\\b|\\b' + ['Chan', 'dler'].join('') + '\\b', 'i')
  }
];

const FORBIDDEN_DIST_TOKENS = [
  '.jsonl',
  '.gguf',
  '.safetensors',
  '.onnx',
  '.sqlite'
];

const EXTERNAL_CDN_PATTERNS = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'unpkg.com',
  'jsdelivr.net',
  'cdnjs.cloudflare.com',
  'googletagmanager.com',
  'google-analytics.com',
  'connect.facebook.net',
  'doubleclick.net'
];

function listFilesRecursive(dirPath) {
  const out = [];
  if (!fs.existsSync(dirPath)) return out;
  function walk(cur) {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        out.push({
          abs: full,
          rel: path.relative(dirPath, full).replaceAll('\\', '/')
        });
      }
    }
  }
  walk(dirPath);
  out.sort((a, b) => a.rel.localeCompare(b.rel));
  return out;
}

function copyDirSync(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

export function verifyWsh1Provenance(provObj, distDir) {
  const errors = [];
  if (!provObj || provObj.schema !== 'wishsmith.provenance/3-pqc-wsh1') {
    errors.push('Invalid provenance schema');
    return { ok: false, errors };
  }
  const claim = provObj.prior_art_cmi_claim;
  const edAtt = provObj.ed25519_attestation;
  const pqcAtt = provObj.pqc_hybrid_wsh1_attestation;
  if (!claim || !edAtt || !pqcAtt) {
    errors.push('Missing claim, ed25519_attestation, or pqc_hybrid_wsh1_attestation');
    return { ok: false, errors };
  }

  const claimBuf = Buffer.from(JSON.stringify(claim), 'utf8');
  const sha256 = crypto.createHash('sha256').update(claimBuf).digest('hex');
  const sha3_256 = crypto.createHash('sha3-256').update(claimBuf).digest('hex');
  const blake2b256 = crypto.createHash('blake2b512').update(claimBuf).digest().subarray(0, 32).toString('hex');

  if (edAtt.claim_sha256 !== sha256) errors.push('ed25519 claim_sha256 mismatch');
  if (pqcAtt.multihash?.sha256 !== sha256) errors.push('pqc multihash.sha256 mismatch');
  if (pqcAtt.multihash?.sha3_256 !== sha3_256) errors.push('pqc multihash.sha3_256 mismatch');
  if (pqcAtt.multihash?.blake2b256 !== blake2b256) errors.push('pqc multihash.blake2b256 mismatch');
  if (pqcAtt.wsh1_header_hex !== '5753483101010100') errors.push('Unexpected wsh1_header_hex');

  const edClaimOk = crypto.verify(
    null,
    claimBuf,
    edAtt.public_key_spki_pem,
    Buffer.from(edAtt.signature_hex, 'hex')
  );
  if (!edClaimOk) errors.push('Ed25519 claim signature failed verification');

  const wsh1Preimage = Buffer.concat([
    Buffer.from(pqcAtt.wsh1_header_hex, 'hex'),
    Buffer.from(pqcAtt.domain, 'utf8'),
    Buffer.from([0]),
    claimBuf
  ]);
  const edWsh1Ok = crypto.verify(
    null,
    wsh1Preimage,
    pqcAtt.ed25519_public_key_pem,
    Buffer.from(pqcAtt.ed25519_sig_hex, 'hex')
  );
  if (!edWsh1Ok) errors.push('WSH1 Ed25519 envelope signature failed verification');

  const mldsaOk = crypto.verify(
    null,
    wsh1Preimage,
    pqcAtt.mldsa65_public_key_pem,
    Buffer.from(pqcAtt.mldsa65_sig_b64, 'base64')
  );
  if (!mldsaOk) errors.push('WSH1 ML-DSA-65 post-quantum signature failed verification');

  if (distDir && claim.manifest_file_sha256) {
    for (const [rel, expectedHash] of Object.entries(claim.manifest_file_sha256)) {
      const full = path.join(distDir, rel);
      if (!fs.existsSync(full)) {
        errors.push(`Provenance manifest missing file on disk: ${rel}`);
      } else {
        const actual = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
        if (actual !== expectedHash) {
          errors.push(`Provenance SHA-256 mismatch for ${rel}`);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    algorithm: pqcAtt.algorithm,
    claimSha256: sha256,
    mldsaSigBytes: Buffer.from(pqcAtt.mldsa65_sig_b64, 'base64').length,
    errors
  };
}

async function runSpdxGateOnPublicBundle() {
  const forgeSpdxPath = path.resolve(REPO_ROOT, '..', 'wishsmith-forge', 'validators', 'spdx_gate_19.mjs');
  const violations = [];
  let rulesEnforced = 0;
  let checkedItems = 0;
  let source = 'standalone_fallback';

  if (fs.existsSync(forgeSpdxPath)) {
    source = 'spdx_gate_19.mjs';
    const mod = await import(pathToFileURL(forgeSpdxPath).href);
    const tmpSandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsmith_pages_spdx_'));
    try {
      fs.writeFileSync(path.join(tmpSandbox, 'package.json'), JSON.stringify({ name: 'wishsmith-public-portal-audit', license: 'MIT OR Apache-2.0' }));
      fs.writeFileSync(path.join(tmpSandbox, 'licenses.yaml'), 'spdx: "MIT OR Apache-2.0"\n');
      copyDirSync(SRC_DIR, path.join(tmpSandbox, 'public_portal'));
      copyDirSync(DIST_DIR, path.join(tmpSandbox, 'dist_public_pages'));

      const gateRes = mod.runSpdxGate19(tmpSandbox);
      rulesEnforced = gateRes.rules_enforced || 0;
      checkedItems = gateRes.checked_items || 0;
      for (const v of gateRes.violations || []) {
        violations.push(`spdx_gate_19:${v.file}: ${v.reason}`);
      }

      // Also scan .html/.md/.json/.css/.js with BANNED_ARTIFACTS + brand + Gutenberg checks.
      const scanDirs = [
        { label: 'public_portal', dir: SRC_DIR },
        { label: 'dist_public_pages', dir: DIST_DIR }
      ];
      for (const sd of scanDirs) {
        for (const f of listFilesRecursive(sd.dir)) {
          if (!/\.(html|md|json|js|mjs|css|txt|xml)$/i.test(f.rel)) continue;
          const txt = fs.readFileSync(f.abs, 'utf8');
          const lower = txt.toLowerCase();
          for (const bad of mod.BANNED_ARTIFACTS || []) {
            if (lower.includes(bad.toLowerCase())) {
              violations.push(`spdx_banned_artifact:${sd.label}/${f.rel}: ${bad}`);
            }
          }
          if (typeof mod.checkThirdPartyBrandTokens === 'function') {
            const brandRes = mod.checkThirdPartyBrandTokens(txt);
            if (!brandRes.clean) {
              violations.push(`brand_token:${sd.label}/${f.rel}: ${brandRes.hits.join(',')}`);
            }
          }
          if (typeof mod.checkGutenbergTrademarkStripped === 'function') {
            const gutRes = mod.checkGutenbergTrademarkStripped(txt);
            if (!gutRes.clean) {
              violations.push(`gutenberg_marker:${sd.label}/${f.rel}: ${gutRes.unstripped_markers.join(',')}`);
            }
          }
        }
      }
    } finally {
      fs.rmSync(tmpSandbox, { recursive: true, force: true });
    }
  }

  return { ok: violations.length === 0, source, rulesEnforced, checkedItems, violations };
}

export async function runPublicBundleAudit() {
  const violations = [];
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

  if (!fs.existsSync(DIST_DIR)) {
    violations.push('dist_public_pages/ does not exist. Run npm run build:pages first.');
    return { ok: false, violations };
  }

  // 1. Required files check.
  for (const reqRel of REQUIRED_DIST_FILES) {
    if (!fs.existsSync(path.join(DIST_DIR, reqRel))) {
      violations.push(`Missing required dist file: ${reqRel}`);
    }
  }

  // 2. Size caps & forbidden extension/token/CSP/Pre-LLC checks across dist_public_pages/.
  const distFiles = listFilesRecursive(DIST_DIR);
  let totalBytes = 0;
  let indexHtmlBytes = 0;

  for (const f of distFiles) {
    const stat = fs.statSync(f.abs);
    totalBytes += stat.size;
    if (f.rel === 'index.html') indexHtmlBytes = stat.size;

    const lowerRel = f.rel.toLowerCase();
    let hasForbiddenExt = false;
    for (const ext of FORBIDDEN_EXTENSIONS) {
      if (lowerRel.endsWith(ext)) {
        violations.push(`Forbidden file extension in dist_public_pages/${f.rel} (${ext})`);
        hasForbiddenExt = true;
      }
    }
    if (hasForbiddenExt) {
      continue;
    }

    const txt = fs.readFileSync(f.abs, 'utf8');
    const lowerTxt = txt.toLowerCase();

    for (const pat of PRIVATE_PATTERNS) {
      if (pat.rx.test(txt)) {
        violations.push(`Private/internal token (${pat.name}) in dist_public_pages/${f.rel}`);
      }
    }
    for (const tok of FORBIDDEN_DIST_TOKENS) {
      if (lowerTxt.includes(tok)) {
        violations.push(`Forbidden artifact token (${tok}) in dist_public_pages/${f.rel}`);
      }
    }
    for (const cdn of EXTERNAL_CDN_PATTERNS) {
      if (lowerTxt.includes(cdn)) {
        violations.push(`External third-party CDN/tracker (${cdn}) in dist_public_pages/${f.rel}`);
      }
    }
    if (f.rel.endsWith('.html')) {
      if (/<script(?![^>]*\bsrc=)(?![^>]*\btype=["']application\/ld\+json["'])[^>]*>/i.test(txt)) {
        violations.push(`Inline executable <script> forbidden by strict CSP in dist_public_pages/${f.rel}`);
      }
      const jsonLdBlocks = [...txt.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
      for (let bi = 0; bi < jsonLdBlocks.length; bi++) {
        try {
          JSON.parse(jsonLdBlocks[bi][1]);
        } catch (err) {
          violations.push(`Invalid JSON-LD block #${bi + 1} in dist_public_pages/${f.rel}: ${err?.message || err}`);
        }
      }
      if (/<(?:link|script|img)\b[^>]*(?:href|src)=["']https?:\/\/(?!wishsmith\.ai|packs\.wishsmith\.ai)/i.test(txt)) {
        violations.push(`External subresource URL forbidden by COEP/COPPA in dist_public_pages/${f.rel}`);
      }
    }
    if (!cfg.floridaSunbizActive) {
      if (/Wishsmith\s+AI\s*,?\s*(?:LLC|Inc\.?)/i.test(txt)) {
        violations.push(`Premature LLC/Inc entity suffix while floridaSunbizActive=false in dist_public_pages/${f.rel}`);
      }
    }
  }

  if (totalBytes >= MAX_DIST_BYTES) {
    violations.push(`dist_public_pages/ size ${totalBytes} bytes exceeds 4,920,000-byte Bucket-1 firewall cap`);
  }
  if (indexHtmlBytes >= MAX_INDEX_HTML_BYTES) {
    violations.push(`dist_public_pages/index.html size ${indexHtmlBytes} bytes exceeds 45,000-byte launch cap`);
  }

  // 2b. True Stealth Console Foundry Gate: zero /foundry-lab or legacy demo links in public index.html or sitemap.xml
  const homeDistPath = path.join(DIST_DIR, 'index.html');
  const sitemapDistPath = path.join(DIST_DIR, 'sitemap.xml');
  if (fs.existsSync(homeDistPath)) {
    const homeTxt = fs.readFileSync(homeDistPath, 'utf8');
    if (/\/foundry-lab\b/i.test(homeTxt)) {
      violations.push('Stealth leak: public index.html references /foundry-lab');
    }
    if (/\/play\/(?:\?game=)?/i.test(homeTxt)) {
      violations.push('Stealth leak: public index.html references /play/');
    }
  }
  if (fs.existsSync(sitemapDistPath)) {
    const smTxt = fs.readFileSync(sitemapDistPath, 'utf8');
    if (/\/(?:foundry-lab|play)\b/i.test(smTxt)) {
      violations.push('Stealth leak: sitemap.xml exposes /play/ or /foundry-lab/');
    }
  }

  // 3. Check public_portal/ source for private hostnames/ports too.
  for (const f of listFilesRecursive(SRC_DIR)) {
    if (f.rel === 'HOMEPAGE_DROPIN_CONTRACT.md') continue;
    const txt = fs.readFileSync(f.abs, 'utf8');
    for (const pat of PRIVATE_PATTERNS) {
      if (pat.rx.test(txt)) {
        violations.push(`Private/internal token (${pat.name}) in public_portal/${f.rel}`);
      }
    }
  }

  // 4. Verify WSH1 Ed25519 + ML-DSA-65 provenance live.
  const provPath = path.join(DIST_DIR, 'disclosures', 'PROVENANCE.json');
  let wsh1 = { ok: false, errors: ['Missing PROVENANCE.json'] };
  if (fs.existsSync(provPath)) {
    wsh1 = verifyWsh1Provenance(JSON.parse(fs.readFileSync(provPath, 'utf8')), DIST_DIR);
    for (const err of wsh1.errors) violations.push(`wsh1_provenance: ${err}`);
  }

  // 5. Run SPDX Gate #19 across public_portal/ + dist_public_pages/.
  const spdx = await runSpdxGateOnPublicBundle();
  violations.push(...spdx.violations);

  return {
    ok: violations.length === 0,
    totalBytes,
    maxBytes: MAX_DIST_BYTES,
    indexHtmlBytes,
    fileCount: distFiles.length,
    floridaSunbizActive: cfg.floridaSunbizActive,
    wsh1,
    spdx: {
      ok: spdx.ok,
      source: spdx.source,
      rulesEnforced: spdx.rulesEnforced,
      checkedItems: spdx.checkedItems
    },
    violations
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const report = await runPublicBundleAudit();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    process.exit(1);
  }
}
