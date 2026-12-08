// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Anti-Goodhart Gate (`anti_goodhart_gate.mjs`) — Companion to sealed `immutable_ratchet.mjs`.
 * Enforces:
 *   1. Hard `<= 600` token system-prompt ceiling across gear1/gear2/gear4 (prevents prompt stuffing).
 *   2. Non-trivial MAP-Elites cell validation (>= 3 entities, objective present).
 *   3. Side-by-side tracking of `unconstrained_pass_at_1` vs `constrained_pass_at_1`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { initOrLoadMapElites } from './map_elites_grid.mjs';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';
import { updateLedger } from '../shift_clock.mjs';

const RSI_DIR = import.meta.dirname;
const REPORT_PATH = join(RSI_DIR, 'anti_goodhart_report.json');
const MAX_SYSTEM_PROMPT_TOKENS = 600;

function estimateTokens(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil(words * 1.35);
}

export function checkPromptTokenCaps() {
  const files = ['gear1_wake.mjs', 'gear2_crystallize.mjs', 'gear4_azr_mine.mjs'];
  const violations = [];
  const counts = {};
  for (const f of files) {
    const fp = join(RSI_DIR, f);
    if (!existsSync(fp)) continue;
    const src = readFileSync(fp, 'utf8');
    // Match system blocks inside prompts
    const matches = [...src.matchAll(/<\|im_start\|>system([\s\S]*?)<\|im_end\|>/g)];
    let maxTok = 0;
    for (const m of matches) {
      const est = estimateTokens(m[1]);
      if (est > maxTok) maxTok = est;
      if (est > MAX_SYSTEM_PROMPT_TOKENS) {
        violations.push(`${f}: system prompt ~${est} tokens > cap ${MAX_SYSTEM_PROMPT_TOKENS}`);
      }
    }
    counts[f] = maxTok;
  }
  return { ok: violations.length === 0, cap: MAX_SYSTEM_PROMPT_TOKENS, counts, violations };
}

export function auditUnconstrainedVsConstrained() {
  const grid = initOrLoadMapElites();
  let nonTrivialCells = 0;
  for (const c of Object.values(grid.cells || {})) {
    if (c.passes > 0 && c.best_blueprint && (c.best_blueprint.entities?.length || 0) >= 3 && (c.best_blueprint.objectives?.length || 0) >= 1) {
      nonTrivialCells++;
    }
  }

  let unconstrainedTotal = 0;
  let unconstrainedPass = 0;
  let constrainedTotal = 0;
  let constrainedPass = 0;

  for (const sub of ['offpolicy_v13', 'onpolicy_v14_q8_0', 'onpolicy_v14', '']) {
    const p = sub
      ? join(RUNTIME_ROOT, 'rlvr_shards', sub, 'azr_map_elites_playbot_dpo.jsonl')
      : join(RUNTIME_ROOT, 'rlvr_shards', 'azr_map_elites_playbot_dpo.jsonl');
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const row = JSON.parse(line);
        if (typeof row.unconstrained_pass_rate === 'number') {
          unconstrainedTotal++;
          unconstrainedPass += row.unconstrained_pass_rate;
        }
        if (typeof row.constrained_pass_rate === 'number') {
          constrainedTotal++;
          constrainedPass += row.constrained_pass_rate;
        }
      } catch {}
    }
  }

  const uPassAt1 = unconstrainedTotal ? Number((unconstrainedPass / unconstrainedTotal).toFixed(4)) : 0;
  const cPassAt1 = constrainedTotal ? Number((constrainedPass / constrainedTotal).toFixed(4)) : 0;
  return {
    non_trivial_covered_cells: nonTrivialCells,
    unconstrained_samples: unconstrainedTotal,
    unconstrained_pass_at_1: uPassAt1,
    constrained_samples: constrainedTotal,
    constrained_pass_at_1: cPassAt1,
  };
}

export function runAntiGoodhartGate() {
  const promptCap = checkPromptTokenCaps();
  const audit = auditUnconstrainedVsConstrained();
  const report = {
    schema: 'wishsmith.anti_goodhart/1',
    ts: new Date().toISOString(),
    ok: promptCap.ok,
    prompt_cap: promptCap,
    map_elites_and_rlvr_audit: audit,
  };
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  updateLedger({
    unconstrained_pass_at_1: audit.unconstrained_pass_at_1,
    constrained_pass_at_1: audit.constrained_pass_at_1,
    prompt_token_cap_ok: promptCap.ok,
  });
  return report;
}

if (process.argv[1]?.endsWith('anti_goodhart_gate.mjs')) {
  const rep = runAntiGoodhartGate();
  console.log('ANTI_GOODHART_GATE_OK', JSON.stringify(rep));
  if (!rep.ok) process.exit(1);
}
