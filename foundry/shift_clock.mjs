// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
export const SHIFT_STATE_PATH = join(ROOT, 'foundry_shift_state.json');
export const LEDGER_PATH = join(ROOT, 'foundry', 'rsi', 'lineage_ledger.json');

export function loadOrInitLedger() {
  mkdirSync(dirname(LEDGER_PATH), { recursive: true });
  if (existsSync(LEDGER_PATH)) {
    return JSON.parse(readFileSync(LEDGER_PATH, 'utf8'));
  }
  const ledger = {
    schema: 'wishsmith.lineage_ledger/1',
    created_ts: new Date().toISOString(),
    updated_ts: new Date().toISOString(),
    generation: 0,
    active_engine_tag: 'none',
    active_engine_file: null,
    completed_phases: [],
    pareto_promotions: [],
    crystallized_autofixers: [],
    crystallized_primitives: [],
    map_elites_coverage_pct: 0,
    total_dpo_pairs_mined: 0,
    total_diff_fuzz_runs: 0,
    total_visual_counterfactuals: 0,
    speculative_tok_per_sec: 0,
    avg_game_fps: 0,
    last_bus_sync_ts: null,
  };
  writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2) + '\n', 'utf8');
  return ledger;
}

export function updateLedger(patchFn) {
  const cur = loadOrInitLedger();
  const next = typeof patchFn === 'function' ? (patchFn(cur) || cur) : { ...cur, ...patchFn };
  next.updated_ts = new Date().toISOString();
  writeFileSync(LEDGER_PATH, JSON.stringify(next, null, 2) + '\n', 'utf8');
  return next;
}

export function initShiftState(hours = 8) {
  const clamped = Math.max(1, Math.min(24, Number(hours) || 8));
  const now = Date.now();
  const deadline = now + clamped * 3600_000;
  const wrapup = deadline - 600_000;
  const state = {
    schema: 'wishsmith.foundry_shift_state/1',
    shift_hours: clamped,
    start_epoch_ms: now,
    start_ts: new Date(now).toISOString(),
    deadline_epoch_ms: deadline,
    deadline_ts: new Date(deadline).toISOString(),
    wrapup_epoch_ms: wrapup,
    wrapup_ts: new Date(wrapup).toISOString(),
    status: 'running',
    pid: process.pid,
  };
  writeFileSync(SHIFT_STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
  loadOrInitLedger();
  return state;
}

export function getShiftClockStatus() {
  if (!existsSync(SHIFT_STATE_PATH)) return { initialized: false, remaining_min: 0 };
  const s = JSON.parse(readFileSync(SHIFT_STATE_PATH, 'utf8'));
  const remainingMin = Number(((s.wrapup_epoch_ms - Date.now()) / 60000).toFixed(2));
  return { ...s, initialized: true, remaining_min: remainingMin, should_wrapup: Date.now() >= s.wrapup_epoch_ms };
}

if (process.argv[1]?.endsWith('shift_clock.mjs')) {
  const initIdx = process.argv.indexOf('--init');
  if (initIdx !== -1) {
    const hours = Number(process.argv[initIdx + 1] || 8);
    console.log('SHIFT_INIT_OK', JSON.stringify(initShiftState(hours)));
  } else {
    console.log(JSON.stringify(getShiftClockStatus()));
  }
}
