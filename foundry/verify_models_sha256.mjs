// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { RUNTIME_ROOT } from './gpu_lease.mjs';

const MODELS_DIR = join(RUNTIME_ROOT, 'models');

function sha256File(fp) {
  return createHash('sha256').update(readFileSync(fp)).digest('hex');
}

function checkSumsFile(sumFile) {
  const results = [];
  if (!existsSync(sumFile)) return results;
  const lines = readFileSync(sumFile, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (!m) continue;
    const expected = m[1].toLowerCase();
    const fname = basename(m[2].trim());
    const candidates = [
      join(MODELS_DIR, fname),
      join(MODELS_DIR, 'cartridges', fname),
      join(MODELS_DIR, 'cartridges', 'cartridges_gguf', fname),
    ];
    const found = candidates.find((c) => existsSync(c));
    if (!found) continue;
    const actual = sha256File(found).toLowerCase();
    results.push({ file: fname, ok: actual === expected, expected, actual });
  }
  return results;
}

const checks = [
  ...checkSumsFile(join(MODELS_DIR, 'SHA256SUMS_v13.txt')),
  ...checkSumsFile(join(MODELS_DIR, 'SHA256SUMS.txt')),
];
const failed = checks.filter((c) => !c.ok);
console.log('SHA256_VERIFY', JSON.stringify({ checked: checks.length, failed: failed.length, checks }));
if (checks.length === 0 || failed.length > 0) process.exit(1);
