// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Closed-Loop 5-Gear RSI Generation Orchestrator (`run_rsi_generation.mjs`):
 * Gear 1 (Wake MAP-Elites + Qwen3.5-2B) -> Gear 2 (Sleep-Crystallize AST fixers & primitives)
 * -> Gear 3 (OpenEvolve/DGM Pareto Ratchet) -> Gear 4 (AZR Frontier DPO/SFT Mine + Bus Upload)
 * -> Gear 5 (Claude Swarm Auto-Ingest + Stage Next Targeted 20-Shard Drop + Bus Sync).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runWakeGear } from './gear1_wake.mjs';
import { runCrystallizeGear } from './gear2_crystallize.mjs';
import { runEvolveGear } from './gear3_evolve.mjs';
import { runAzrMineGear } from './gear4_azr_mine.mjs';
import { exportVerifierPack } from './export_verifier_pack.mjs';
import { runAntiGoodhartGate } from './anti_goodhart_gate.mjs';
import { integrateClaudeSwarms } from '../integrate_claude_swarms.mjs';
import { stageSwarmFolder } from '../stage_claude_swarm.mjs';
import { syncBus5050 } from '../bus_sync_5050.mjs';
import { getFreeDiskGb } from '../gpu_lease.mjs';
import { getShiftClockStatus, loadOrInitLedger, updateLedger } from '../shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const SWARM_DROPS_ROOT = resolve(ROOT, '..', '_claude_swarm_drops');

function stageTargetedRsiSwarm(gen, worstCell) {
  const genre = worstCell?.genre || 'platformer_3d';
  const slug = `rsi_gen_${String(gen).padStart(3, '0')}_${genre}`;
  if (existsSync(join(SWARM_DROPS_ROOT, slug))) return slug;
  const specs = Array.from({ length: 20 }, (_, i) => ({
    id: `${genre}_kit_mod_${String(i + 1).padStart(2, '0')}`,
    target_repo_dir: `foundry/wishgraph_v2/stdlib_addons`,
    deliverables: [`${slug}_m${i + 1}.mjs`, `test_${slug}_m${i + 1}.mjs`],
    description: `RSI Generation ${gen} bottleneck target (${genre} / ${worstCell?.topology || 'walker_flat'}): modular WishGraph v2 mechanic/shader/healer shard #${i + 1} with unit test.`,
  }));
  stageSwarmFolder({
    slug,
    title: `RSI Gen ${gen} Targeted 20-Shard Burst — ${genre}`,
    goal: `Attack lowest-pass MAP-Elites niche (${worstCell?.key || genre}) identified in Foundry RSI Generation ${gen}.`,
    specs,
  });
  return slug;
}

export async function runOneRsiGeneration({ uploadBus = true } = {}) {
  const ledger = loadOrInitLedger();
  const nextGen = (ledger.generation || 0) + 1;

  const g1 = await runWakeGear({ cellsPerWake: 5, generation: nextGen });
  const g2 = runCrystallizeGear({ generation: nextGen });
  const g3 = await runEvolveGear({ generation: nextGen });
  const g4 = await runAzrMineGear({ generation: nextGen, rolloutK: 6, uploadBus });
  const goodhart = runAntiGoodhartGate();
  if (!goodhart.ok) {
    throw new Error(`Anti-Goodhart gate failed: ${JSON.stringify(goodhart.prompt_cap?.violations)}`);
  }

  // Gear 5: Ingest any ready Claude Swarm shards + stage next targeted 20-shard drop
  const g5Ingest = await integrateClaudeSwarms({ allowPartial: true });
  const grid = JSON.parse(readFileSync(join(import.meta.dirname, 'map_elites_grid.json'), 'utf8'));
  const worstCell = Object.values(grid.cells || {})
    .sort((a, b) => (a.pass_rate || 0) - (b.pass_rate || 0))[0];
  const stagedSlug = stageTargetedRsiSwarm(nextGen, worstCell);
  const vp = exportVerifierPack();

  updateLedger((l) => {
    l.generation = nextGen;
    if (!l.completed_phases.includes('P6')) l.completed_phases.push('P6');
  });

  const bus = syncBus5050({
    message: `RSI Gen ${nextGen} COMPLETE: Wake ${g1.passed}/${g1.cells_probed} (cov ${g1.coverage_pct}%), Crystallized +${g2.new_fixers.length} fixer/+${g2.new_primitives.length} prim, Ratchet=${g3.reason} (pass_rate=${g3.pass_rate}, uP@1=${goodhart.map_elites_and_rlvr_audit.unconstrained_pass_at_1}, cP@1=${goodhart.map_elites_and_rlvr_audit.constrained_pass_at_1}), AZR +${g4.new_dpo_pairs} DPO/+${g4.new_sft_rows} SFT/+${g4.new_heal_trajectories || 0} +Heal, Staged ${stagedSlug}.`,
  });

  const clock = getShiftClockStatus();
  return { generation: nextGen, remaining_min: clock.remaining_min, g1, g2, g3, g4, goodhart, g5Ingest, stagedSlug, vpBytes: vp.bytes, busSynced: bus.ok };
}

if (process.argv[1]?.endsWith('run_rsi_generation.mjs')) {
  const loopsIdx = process.argv.indexOf('--loops');
  const maxLoops = loopsIdx !== -1 ? Number(process.argv[loopsIdx + 1] || 1) : 1;
  const results = [];
  for (let i = 0; i < maxLoops; i++) {
    const clock = getShiftClockStatus();
    if (clock.should_wrapup) {
      console.log('RSI_STOP_WRAPUP_DUE', JSON.stringify(clock));
      break;
    }
    const freeGb = getFreeDiskGb();
    if (freeGb > 0 && freeGb <= 14.0) {
      console.log('RSI_STOP_DISK_FLOOR', JSON.stringify({ free_gb: freeGb }));
      break;
    }
    try {
      spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', "pkill -9 -f '[l]lama-server' || true"], { timeout: 10000 });
    } catch {}
    try {
      const r = await runOneRsiGeneration({ uploadBus: true });
      results.push(r);
      console.log(`RSI_GEN_${r.generation}_OK`, JSON.stringify(r));
    } catch (err) {
      console.warn('[rsi] generation transient error:', err?.message);
      await new Promise((r) => setTimeout(r, 15_000));
    }
  }
}
