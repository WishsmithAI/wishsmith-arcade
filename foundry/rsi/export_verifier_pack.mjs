// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Bundles zero-dep <1ms ClassDB Oracle + crystallized FIX-RSI-* autofixers + Go-Explore playbots
 * + %llguidance/.gbnf grammars + LoraHub optimal scale table into
 * `wishsmith-bus/drops/foundry/verifier_pack.tar.gz` (+ SHA256SUMS.txt).
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const BUS_FOUNDRY_DIR = resolve(ROOT, '..', 'wishsmith-bus', 'drops', 'foundry');

export function exportVerifierPack() {
  const stage = join(RUNTIME_ROOT, 'tmp', `verifier_pack_${Date.now()}`);
  mkdirSync(join(stage, 'doubt_v2', 'autofixers'), { recursive: true });
  mkdirSync(join(stage, 'grammars'), { recursive: true });

  for (const f of ['classdb_oracle_441.mjs', 'classdb_441_index.json', 'doubt_playbot.gd', 'doubt_playbot.mjs', 'lorahub_scales.json']) {
    const src = join(ROOT, 'foundry', 'doubt_v2', f);
    if (existsSync(src)) cpSync(src, join(stage, 'doubt_v2', f));
  }
  const afSrc = join(ROOT, 'foundry', 'doubt_v2', 'autofixers');
  if (existsSync(afSrc)) cpSync(afSrc, join(stage, 'doubt_v2', 'autofixers'), { recursive: true });
  cpSync(join(ROOT, 'foundry', 'grammars'), join(stage, 'grammars'), { recursive: true });

  mkdirSync(BUS_FOUNDRY_DIR, { recursive: true });
  const outTarGz = join(BUS_FOUNDRY_DIR, 'verifier_pack.tar.gz');
  execFileSync('tar', ['-czf', outTarGz, '-C', stage, '.'], { stdio: 'pipe', timeout: 20000 });
  const sha = createHash('sha256').update(readFileSync(outTarGz)).digest('hex');
  rmSync(stage, { recursive: true, force: true });
  return { path: outTarGz, bytes: readFileSync(outTarGz).length, sha256: sha };
}

if (process.argv[1]?.endsWith('export_verifier_pack.mjs')) {
  const res = exportVerifierPack();
  console.log('VERIFIER_PACK_EXPORT_OK', JSON.stringify(res));
}
