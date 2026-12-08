// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const MANIFEST_PATH = join(ROOT, 'foundry', 'QUARANTINE_MANIFEST.json');
const TEXT_EXT_RE = /\.(mjs|js|cjs|gd|gdshader|tscn|lark|gbnf|json|md|txt|html|yml|yaml|ps1|sh)$/i;
const SKIP_DIRS = new Set(['.git', 'node_modules', '.godot', '.wishsmith-cache', '.cdp_shots_tmp', 'builds', '_foundry_runtime']);

export function sha256Text(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function loadQuarantineManifest() {
  if (!existsSync(MANIFEST_PATH)) {
    return {
      schema: 'wishsmith.quarantine_manifest/1',
      'x-wishsmith-corpus': 'quarantine-no-train',
      updated_ts: new Date().toISOString(),
      entries: {},
    };
  }
  return JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
}

function walkRepoFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = join(dir, ent.name);
    if (ent.isDirectory()) walkRepoFiles(full, out);
    else if (TEXT_EXT_RE.test(ent.name)) out.push(full);
  }
  return out;
}

export function stampQuarantine({ dirs = ['foundry', 'kits', 'shaders', 'packs', 'site/studio_v4'], origin = 'antigravity_or_claude_swarm' } = {}) {
  mkdirSync(dirname(MANIFEST_PATH), { recursive: true });
  const manifest = loadQuarantineManifest();
  let added = 0;
  let updated = 0;
  for (const relDir of dirs) {
    const absDir = resolve(ROOT, relDir);
    for (const file of walkRepoFiles(absDir)) {
      const rel = relative(ROOT, file).replace(/\\/g, '/');
      if (rel === 'foundry/QUARANTINE_MANIFEST.json') continue;
      if (rel.startsWith('foundry/benchmarks/') || rel.startsWith('foundry/rsi/')) continue;
      const content = readFileSync(file);
      const sha256 = sha256Text(content);
      const textHead = content.slice(0, 512).toString('utf8');
      const spdxMatch = textHead.match(/SPDX-License-Identifier:\s*([A-Za-z0-9.-]+)/i);
      const prev = manifest.entries[rel];
      if (!prev) added++;
      else if (prev.sha256 !== sha256) updated++;
      manifest.entries[rel] = {
        sha256,
        bytes: content.length,
        spdx: spdxMatch ? spdxMatch[1] : 'MIT',
        origin,
        'x-wishsmith-corpus': 'quarantine-no-train',
        stamped_ts: new Date().toISOString(),
      };
    }
  }
  manifest.updated_ts = new Date().toISOString();
  manifest.total_entries = Object.keys(manifest.entries).length;
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return { total: manifest.total_entries, added, updated, path: MANIFEST_PATH };
}

if (process.argv[1]?.endsWith('quarantine_stamp.mjs')) {
  const res = stampQuarantine();
  console.log('QUARANTINE_STAMP_OK', JSON.stringify(res));
}
