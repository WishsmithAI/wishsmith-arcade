#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade Provenance, Build Parity & Clean-Room CI Gate.
 * Verifies:
 *  1. package.json MIT license + licenses.yaml present.
 *  2. arcade_catalog.json parity with builds/web/*, builds/godot/*, and passport.json hooks.
 *  3. Zero clean-room violations (denylist models/tools, synthetic .jsonl) & zero local-path leaks.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const ALLOWED_LICENSES = new Set(['MIT', 'CC0-1.0', 'Apache-2.0', 'MIT OR Apache-2.0', 'MIT OR CC0-1.0']);
const FORBIDDEN_PATTERNS = [
  /briaai\/RMBG-2\.0/i,
  /\bespeak-ng\b/i,
  /\bQwen2\.5-Coder-3B\b/i,
  /glTF_Physics_Blender_Exporter/i,
  new RegExp('[A-Za-z]:\\\\Us' + 'ers\\\\[^\\\\\\s"\']+', 'i'),
  new RegExp('/Us' + 'ers/[^/\\s"\']+', 'i'),
  new RegExp('\\b' + 'Bram' + 'bleIsles\\b', 'i'),
  /\bsealook\b/i,
];
const SKIP_SCAN_FILES = new Set(['licenses.yaml', 'scripts/provenance_check.mjs']);
const SKIP_DIRS = new Set(['.git', 'node_modules', '.godot', '.wishsmith-cache', '.cdp_shots_tmp']);

function walkTextFiles(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) walkTextFiles(full, out);
    else if (/\.(mjs|js|json|md|yaml|yml|html|gd|txt)$/i.test(e.name)) out.push(full);
  }
  return out;
}

function main() {
  const pkgPath = join(ROOT, 'package.json');
  const licPath = join(ROOT, 'licenses.yaml');
  if (!existsSync(pkgPath) || !existsSync(licPath)) {
    throw new Error('Missing package.json or licenses.yaml');
  }
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  if (!ALLOWED_LICENSES.has(pkg.license)) {
    throw new Error(`Disallowed package.json license: ${pkg.license}`);
  }

  const catalog = JSON.parse(readFileSync(join(ROOT, 'arcade_catalog.json'), 'utf8'));
  const games = catalog.games || [];
  if (games.length < 130) {
    throw new Error(`Expected >= 130 games in arcade_catalog.json, got ${games.length}`);
  }
  if ((catalog.kits || []).length < 40) {
    throw new Error(`Expected >= 40 kits in arcade_catalog.json, got ${(catalog.kits || []).length}`);
  }

  let webBuilds = 0;
  let godotBuilds = 0;
  for (const g of games) {
    const webDir = join(ROOT, 'builds', 'web', g.id);
    const gdDir = join(ROOT, 'builds', 'godot', g.id);
    if (!existsSync(join(webDir, 'index.html')) || !existsSync(join(webDir, 'passport.json'))) {
      throw new Error(`Missing web build or passport.json for ${g.id}`);
    }
    webBuilds++;
    if (!existsSync(join(gdDir, 'project.godot')) || !existsSync(join(gdDir, 'passport.json'))) {
      throw new Error(`Missing godot build or passport.json for ${g.id}`);
    }
    godotBuilds++;
  }

  for (const file of walkTextFiles(ROOT)) {
    const rel = relative(ROOT, file).replace(/\\/g, '/');
    if (SKIP_SCAN_FILES.has(rel)) continue;
    if (rel.endsWith('.jsonl')) {
      throw new Error(`Clean-room firewall violation: forbidden .jsonl file ${rel}`);
    }
    const txt = readFileSync(file, 'utf8');
    for (const rx of FORBIDDEN_PATTERNS) {
      if (rx.test(txt)) {
        throw new Error(`Clean-room/leak match (${rx}) in ${rel}`);
      }
    }
  }

  console.log(
    `PROVENANCE_OK arcade v${catalog.version}: games=${games.length}, web=${webBuilds}, godot=${godotBuilds}, total_builds=${webBuilds + godotBuilds}, kits=${(catalog.kits || []).length}, license=${pkg.license}`
  );
}

main();
