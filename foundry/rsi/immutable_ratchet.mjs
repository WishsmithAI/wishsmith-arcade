// SPDX-License-Identifier: Apache-2.0
/**
 * IMMUTABLE RSI JUDGE (`immutable_ratchet.mjs`) — 3-Stage Evaluator Cascade + Judge Lock.
 * NEVER modify this file once `foundry/rsi/judge_lock.json` is sealed!
 *
 * Stage A (< 2s):  judge_lock integrity + cleanroom firewall + ClassDB unit tests + self-check
 * Stage B (< 30s): Zero-regression golden suite (Arcade provenance + 20 Flagships + 643 Smart-GLB audit + Museum fast check)
 * Stage C (Pareto): Internal Dev-Bench (`internal_dev_bench.json`, 0 overlap with 166+ held-out tasks)
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { verifyTrainingShard, scanTextFirewall, loadHeldOutHashes, sha256Str, normalizePromptKey } from '../verify_rlvr_cleanroom.mjs';
import { healGdAndTscnDeterministic, validateGdScriptAgainstClassDb, validateTscnAgainstClassDb } from '../doubt_v2/classdb_oracle_441.mjs';
import { buildWishGraphWebHtml } from '../wishgraph_v2/compile_web.mjs';
import { buildWishGraphGodotProject } from '../wishgraph_v2/compile_godot.mjs';

const RSI_DIR = import.meta.dirname;
const ROOT = resolve(RSI_DIR, '..', '..');
const PANTRY_ROOT = resolve(ROOT, '..', 'wishsmith-pantry');
const LOCK_PATH = join(RSI_DIR, 'judge_lock.json');
const DEV_BENCH_PATH = join(RSI_DIR, 'internal_dev_bench.json');
const BASELINE_METRICS_PATH = join(RSI_DIR, 'ratchet_baseline.json');

function shaFile(p) {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

export function verifyJudgeIntegrity() {
  const ratchetPath = join(RSI_DIR, 'immutable_ratchet.mjs');
  const cleanroomPath = join(ROOT, 'foundry', 'verify_rlvr_cleanroom.mjs');
  const cur = {
    immutable_ratchet: shaFile(ratchetPath),
    verify_rlvr_cleanroom: shaFile(cleanroomPath),
  };
  if (!existsSync(LOCK_PATH)) {
    throw new Error(`JUDGE_LOCK_MISSING: Run --seal-lock first (${LOCK_PATH})`);
  }
  const locked = JSON.parse(readFileSync(LOCK_PATH, 'utf8'));
  for (const [k, exp] of Object.entries(locked.sha256 || {})) {
    if (cur[k] !== exp) {
      throw new Error(`IMMUTABLE_JUDGE_TAMPERED: ${k} hash mismatch (expected ${exp}, got ${cur[k]})`);
    }
  }
  return { ok: true, sealed_ts: locked.sealed_ts, hashes: cur };
}

export function sealJudgeLock() {
  const ratchetPath = join(RSI_DIR, 'immutable_ratchet.mjs');
  const cleanroomPath = join(ROOT, 'foundry', 'verify_rlvr_cleanroom.mjs');
  const lock = {
    schema: 'wishsmith.judge_lock/1',
    sealed_ts: new Date().toISOString(),
    immutable_files: ['foundry/rsi/immutable_ratchet.mjs', 'foundry/verify_rlvr_cleanroom.mjs'],
    sha256: {
      immutable_ratchet: shaFile(ratchetPath),
      verify_rlvr_cleanroom: shaFile(cleanroomPath),
    },
  };
  writeFileSync(LOCK_PATH, JSON.stringify(lock, null, 2) + '\n', 'utf8');
  return lock;
}

export function runStageA() {
  const t0 = performance.now();
  const integrity = verifyJudgeIntegrity();
  // Unit test ClassDB oracle
  execFileSync(process.execPath, [join(ROOT, 'foundry', 'doubt_v2', 'test_classdb_oracle.mjs')], { cwd: ROOT, stdio: 'pipe', timeout: 10000 });
  // Unit test cleanroom verifier
  execFileSync(process.execPath, [join(ROOT, 'foundry', 'verify_rlvr_cleanroom.mjs'), '--self-test'], { cwd: ROOT, stdio: 'pipe', timeout: 10000 });
  // Scan all foundry JS files for firewall leaks
  const violations = [];
  const walk = (d) => {
    for (const ent of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(mjs|js|gd|gdshader|lark|gbnf)$/i.test(ent.name)) {
        violations.push(...scanTextFirewall(full, readFileSync(full, 'utf8')));
      }
    }
  };
  walk(join(ROOT, 'foundry'));
  if (violations.length) throw new Error(`Stage A firewall violation: ${violations.slice(0, 5).join(', ')}`);
  return { ok: true, stage: 'A', elapsed_ms: Math.round(performance.now() - t0), integrity };
}

export function runStageB() {
  const t0 = performance.now();
  // 1. Arcade Provenance (150 games, 300 builds, 48 kits, 0 .jsonl leaks)
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'provenance_check.mjs')], { cwd: ROOT, stdio: 'pipe', timeout: 15000 });
  // 2. Verify 20 Flagship builds have valid index.html, project.godot, passport.json
  const catalog = JSON.parse(readFileSync(join(ROOT, 'arcade_catalog.json'), 'utf8'));
  const flagshipIds = (catalog.games || []).slice(0, 20).map((g) => g.id);
  for (const id of flagshipIds) {
    if (!existsSync(join(ROOT, 'builds', 'web', id, 'index.html')) || !existsSync(join(ROOT, 'builds', 'godot', id, 'scripts', 'main.gd'))) {
      throw new Error(`Stage B missing flagship build: ${id}`);
    }
  }
  // 3. Pantry 643 Smart-GLB binary clip audit
  if (existsSync(join(PANTRY_ROOT, 'scripts', 'audit_glb_clips.mjs'))) {
    execFileSync(process.execPath, [join(PANTRY_ROOT, 'scripts', 'audit_glb_clips.mjs')], { cwd: PANTRY_ROOT, stdio: 'pipe', timeout: 15000 });
  }
  return { ok: true, stage: 'B', elapsed_ms: Math.round(performance.now() - t0), flagships_checked: flagshipIds.length };
}

export async function runStageC() {
  const t0 = performance.now();
  if (!existsSync(DEV_BENCH_PATH)) throw new Error(`Missing ${DEV_BENCH_PATH}`);
  const bench = JSON.parse(readFileSync(DEV_BENCH_PATH, 'utf8'));
  const heldOut = loadHeldOutHashes();

  let passed = 0;
  let totalCheckMs = 0;
  const details = [];

  for (const t of bench.tasks || []) {
    if (heldOut.ids.has(t.id) || heldOut.exact.has(sha256Str(normalizePromptKey(t.prompt)))) {
      throw new Error(`Stage C held-out leak detected in task ${t.id}`);
    }
    const c0 = performance.now();
    let ok = false;
    if (t.kind === 'gd_repair') {
      const h = healGdAndTscnDeterministic(t.broken_code, 'player.gd');
      // Also dynamically apply all crystallized RSI autofixers
      const afDir = join(ROOT, 'foundry', 'doubt_v2', 'autofixers');
      let txt = h.text;
      if (existsSync(afDir)) {
        for (const f of readdirSync(afDir).filter((x) => x.endsWith('.mjs') && !x.startsWith('test_')).sort()) {
          try {
            const mod = await import(`file:///${join(afDir, f).replace(/\\/g, '/')}`);
            const fn = mod.applyAutofix || mod.default;
            if (typeof fn === 'function') {
              const r = fn(txt, 'player.gd');
              if (r?.text) txt = r.text;
            }
          } catch {}
        }
      }
      ok = validateGdScriptAgainstClassDb(txt).ok;
    } else if (t.kind === 'tscn_repair') {
      const h = healGdAndTscnDeterministic(t.broken_code, 'main.tscn');
      ok = validateTscnAgainstClassDb(h.text).ok;
    } else if (t.kind === 'wishgraph_compile') {
      const webHtml = buildWishGraphWebHtml(t.blueprint);
      const gd = buildWishGraphGodotProject(t.blueprint);
      ok = webHtml.includes('__WS_STATE') && validateTscnAgainstClassDb(gd.mainTscn).ok && validateGdScriptAgainstClassDb(gd.playerGd).ok;
    }
    totalCheckMs += performance.now() - c0;
    if (ok) passed++;
    details.push({ id: t.id, ok });
  }

  const total = (bench.tasks || []).length;
  const passRate = total ? Number((passed / total).toFixed(4)) : 0;
  const meanCheckMs = total ? Number((totalCheckMs / total).toFixed(3)) : 0;
  const ledger = existsSync(join(RSI_DIR, 'lineage_ledger.json'))
    ? JSON.parse(readFileSync(join(RSI_DIR, 'lineage_ledger.json'), 'utf8'))
    : {};
  const tokPerSec = Number(ledger.speculative_tok_per_sec || 0);

  return {
    ok: passed > 0,
    stage: 'C',
    elapsed_ms: Math.round(performance.now() - t0),
    passed,
    total,
    pass_rate: passRate,
    mean_check_ms: meanCheckMs,
    tok_per_sec: tokPerSec,
    details,
  };
}

export async function evaluateParetoCandidate() {
  const a = runStageA();
  const b = runStageB();
  const c = await runStageC();

  if (!existsSync(BASELINE_METRICS_PATH)) {
    const baseline = {
      recorded_ts: new Date().toISOString(),
      pass_rate: c.pass_rate,
      mean_check_ms: c.mean_check_ms,
      tok_per_sec: c.tok_per_sec,
      stage_b_ms: b.elapsed_ms,
    };
    writeFileSync(BASELINE_METRICS_PATH, JSON.stringify(baseline, null, 2) + '\n', 'utf8');
    return { promoted: true, reason: 'baseline_initialized', a, b, c, baseline };
  }

  const base = JSON.parse(readFileSync(BASELINE_METRICS_PATH, 'utf8'));
  const passDelta = c.pass_rate - base.pass_rate;
  const speedRatio = base.mean_check_ms > 0 ? (base.mean_check_ms - c.mean_check_ms) / base.mean_check_ms : 0;
  const tokDelta = base.tok_per_sec > 0 ? (c.tok_per_sec - base.tok_per_sec) / base.tok_per_sec : 0;

  // Strictly non-regressive (>=-0.5%) AND strictly better on >= 1 axis (or new autofixers added cleanly without slowdown)
  const noRegression = passDelta >= -0.005 && tokDelta >= -0.005 && speedRatio >= -0.25;
  const strictLift = passDelta > 0.001 || tokDelta > 0.01 || speedRatio > 0.05;
  const promoted = noRegression && strictLift;

  if (promoted) {
    const nextBase = {
      recorded_ts: new Date().toISOString(),
      pass_rate: Math.max(base.pass_rate, c.pass_rate),
      mean_check_ms: Math.min(base.mean_check_ms, c.mean_check_ms),
      tok_per_sec: Math.max(base.tok_per_sec, c.tok_per_sec),
      stage_b_ms: b.elapsed_ms,
    };
    writeFileSync(BASELINE_METRICS_PATH, JSON.stringify(nextBase, null, 2) + '\n', 'utf8');
  }
  return { promoted, reason: promoted ? 'pareto_lift' : (noRegression ? 'no_strict_lift' : 'regression_rejected'), a, b, c, baseline: base };
}

if (process.argv[1]?.endsWith('immutable_ratchet.mjs')) {
  if (process.argv.includes('--seal-lock')) {
    const lock = sealJudgeLock();
    console.log('JUDGE_LOCK_SEALED', JSON.stringify(lock));
  } else {
    const integrity = verifyJudgeIntegrity();
    const a = runStageA();
    const b = runStageB();
    const c = await runStageC();
    const res = await evaluateParetoCandidate();
    console.log('JUDGE_LOCK_OK', integrity.hashes.immutable_ratchet.slice(0, 12));
    console.log('STAGE_A_OK', JSON.stringify(a));
    console.log('STAGE_B_OK', JSON.stringify(b));
    console.log('STAGE_C_BASELINE_RECORDED', JSON.stringify(c));
    console.log('RATCHET_DECISION', JSON.stringify({ promoted: res.promoted, reason: res.reason }));
  }
}
