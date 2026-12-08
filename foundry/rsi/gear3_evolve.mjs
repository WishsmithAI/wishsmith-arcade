// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Gear 3 — HARNESS SELF-EVOLUTION (`gear3_evolve.mjs` — Darwin Gödel Machine + OpenEvolve).
 * Mutates *LoraHub* per-request multi-LoRA scale vectors `[w_0..w_5]` via coordinate search
 * AND evaluates the repository state strictly through `immutable_ratchet.mjs` (never modifying judge files!).
 * Promotes winners to `lineage_ledger.json` + keeps changes; logs losers to `_foundry_runtime/rsi/dead_ends.jsonl`.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';
import { evaluateParetoCandidate } from './immutable_ratchet.mjs';
import { updateLedger } from '../shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const LORAHUB_PATH = join(ROOT, 'foundry', 'doubt_v2', 'lorahub_scales.json');
const DEAD_ENDS_PATH = join(RUNTIME_ROOT, 'rsi', 'dead_ends.jsonl');

export async function runEvolveGear({ generation = 1 } = {}) {
  mkdirSync(join(RUNTIME_ROOT, 'rsi'), { recursive: true });
  const prevRaw = readFileSync(LORAHUB_PATH, 'utf8');
  const prev = JSON.parse(prevRaw);
  const next = structuredClone(prev);

  // Coordinate-search micro-perturbation over LoraHub profiles
  const profiles = Object.keys(next.profiles || {});
  const targetProfile = profiles[generation % profiles.length];
  if (targetProfile) {
    const vec = next.profiles[targetProfile];
    const keys = Object.keys(vec);
    const axis = keys[generation % keys.length];
    const delta = (generation % 2 === 0 ? 0.05 : -0.05);
    vec[axis] = Number(Math.max(0.0, Math.min(1.0, (vec[axis] || 0) + delta)).toFixed(2));
    next.updated_ts = new Date().toISOString();
    writeFileSync(LORAHUB_PATH, JSON.stringify(next, null, 2) + '\n', 'utf8');
  }

  const evalRes = await evaluateParetoCandidate();
  if (!evalRes.promoted && evalRes.reason === 'regression_rejected') {
    // Strictly revert losing mutation and log to dead_ends.jsonl
    writeFileSync(LORAHUB_PATH, prevRaw, 'utf8');
    appendFileSync(DEAD_ENDS_PATH, JSON.stringify({
      ts: new Date().toISOString(),
      generation,
      targetProfile,
      reason: evalRes.reason,
      stage_c: evalRes.c,
    }) + '\n', 'utf8');
  } else if (evalRes.promoted) {
    updateLedger((l) => {
      l.pareto_promotions.push({
        generation,
        ts: new Date().toISOString(),
        reason: evalRes.reason,
        pass_rate: evalRes.c.pass_rate,
        mean_check_ms: evalRes.c.mean_check_ms,
        tok_per_sec: evalRes.c.tok_per_sec,
      });
    });
  }

  return { generation, promoted: evalRes.promoted, reason: evalRes.reason, pass_rate: evalRes.c.pass_rate, mean_check_ms: evalRes.c.mean_check_ms };
}

if (process.argv[1]?.endsWith('gear3_evolve.mjs')) {
  const genIdx = process.argv.indexOf('--gen');
  const gen = genIdx !== -1 ? Number(process.argv[genIdx + 1] || 1) : 1;
  const res = await runEvolveGear({ generation: gen });
  console.log('GEAR3_EVOLVE_OK', JSON.stringify(res));
}
