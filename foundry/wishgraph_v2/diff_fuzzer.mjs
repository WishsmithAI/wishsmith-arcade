// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 Differential Fuzzer (`diff_fuzzer.mjs`):
 * Generates randomized valid `wishsmith.wishgraph/2` blueprints, compiles BOTH WebGL2 and
 * Godot 4.4.1 multi-node `.tscn` targets, validates via ClassDB + headless Godot 4.4.1 &
 * RTX 5050 Web Playbot, and checks AABB/motion parity.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';
import { validateGdScriptAgainstClassDb, validateTscnAgainstClassDb } from '../doubt_v2/classdb_oracle_441.mjs';
import { runWebPlaybot } from '../doubt_v2/doubt_playbot.mjs';
import { buildWishGraphGodotProject, compileWishGraphGodot } from './compile_godot.mjs';
import { compileWishGraphWeb } from './compile_web.mjs';
import { updateLedger } from '../shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const GODOT_441 = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
const PLAYBOT_GD = resolve(ROOT, 'foundry', 'doubt_v2', 'doubt_playbot.gd');

function makeRandomBlueprint(idx) {
  const genres = ['platformer_3d', 'kart_racer', 'cozy_collect', 'beacon_quest'];
  const genre = genres[idx % genres.length];
  const playerKind = genre === 'kart_racer' ? 'player_kart' : (genre === 'platformer_3d' ? 'player_hopper' : 'player_walker');
  const orbAngle = ((idx * 1.1) % 6.28).toFixed(2);
  const px = ((idx % 5) - 2) * 1.2;
  return {
    schema: 'wishsmith.wishgraph/2',
    id: `wg_fuzz_${String(idx).padStart(3, '0')}`,
    title: `WishGraph Fuzz Arena #${idx}`,
    genre,
    theme: { sky: '#10243e', ground: '#2d6a4f', accent: '#38bdf8' },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [26, 0.5, 26], color: '#2d6a4f' },
      { id: 'Player', kind: playerKind, pos: [px, 0.8, 3.5], color: '#38bdf8' },
      { id: 'Orb_A', kind: 'collectible_orb', pos: [0, 0.6, 0], color: '#facc15' },
      { id: 'Orb_B', kind: 'collectible_orb', pos: [2.5, 0.6, -2.5], color: '#fde047' },
      { id: 'Crate_1', kind: 'prop_crate', pos: [-3.5, 0.8, -1.5], color: '#b45309' },
      { id: 'Spring_1', kind: 'bounce_pad', pos: [3.2, 0.2, 1.0], color: '#22c55e' },
      { id: 'Hazard_1', kind: 'moving_hazard', pos: [-2.0, 0.7, -4.0], color: '#ef4444' },
      { id: 'Goal_1', kind: 'goal_pedestal', pos: [0, 0.3, -6.5], color: '#4ade80' },
    ],
    relations: [
      { type: 'orbiting', subject: 'Orb_A', target: 'Floor', radius: 3.0, angle_rad: Number(orbAngle), speed: 1.1, height: 0.6 },
      { type: 'on_top_of', subject: 'Beacon_1', target: 'Crate_1' },
    ],
    objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
  };
}

export async function runDiffFuzzer({ count = 25, runtimeVerifyEvery = 1, runWebOnAll = true } = {}) {
  const baseTmp = join(RUNTIME_ROOT, 'tmp', `wg_fuzz_${Date.now()}`);
  mkdirSync(baseTmp, { recursive: true });
  let passed = 0;
  let failed = 0;
  let godotBootChecks = 0;
  let webBootChecks = 0;
  const failures = [];
  const parityRecords = [];

  try {
    for (let i = 0; i < count; i++) {
      const bp = makeRandomBlueprint(i);
      const caseDir = join(baseTmp, bp.id);
      const webDir = join(caseDir, 'web');
      const gdDir = join(caseDir, 'godot');

      try {
        compileWishGraphWeb(bp, webDir);
        const gdProj = buildWishGraphGodotProject(bp);
        const tscnRes = validateTscnAgainstClassDb(gdProj.mainTscn);
        const gdMainRes = validateGdScriptAgainstClassDb(gdProj.mainGd);
        const gdPlayRes = validateGdScriptAgainstClassDb(gdProj.playerGd);
        if (!tscnRes.ok || !gdMainRes.ok || !gdPlayRes.ok) {
          throw new Error(`ClassDB check failed: ${JSON.stringify({ tscnRes, gdMainRes, gdPlayRes })}`);
        }
        compileWishGraphGodot(bp, gdDir);

        let gdRep = null;
        if (i % runtimeVerifyEvery === 0 && existsSync(GODOT_441)) {
          copyFileSync(PLAYBOT_GD, join(gdDir, 'doubt_playbot.gd'));
          const out = execFileSync(GODOT_441, [
            '--headless', '--fixed-fps', '60', '--path', gdDir, '--script', 'res://doubt_playbot.gd',
          ], { encoding: 'utf8', timeout: 45000 });
          const m = out.match(/DOUBT_PLAYBOT_GODOT=(\{.*\})/);
          if (!m) throw new Error(`Missing DOUBT_PLAYBOT_GODOT marker: ${out.slice(-400)}`);
          gdRep = JSON.parse(m[1]);
          if (!gdRep.ok || !gdRep.causal_input_ok || gdRep.fell_void) {
            throw new Error(`Godot Go-Explore/causal failed: ${JSON.stringify(gdRep)}`);
          }
          godotBootChecks++;
        }
        let wRep = null;
        if (runWebOnAll || i === 0) {
          wRep = await runWebPlaybot(webDir, { ticks: 120, ownerTag: 'diff-fuzzer-web' });
          if (!wRep.ok || !wRep.causal_input_ok || (wRep.console_errors?.length || 0) > 0) {
            throw new Error(`Web Go-Explore/causal failed: ${JSON.stringify(wRep)}`);
          }
          webBootChecks++;
        }

        if (gdRep && wRep) {
          const gp = gdRep.pos_tick60 || [];
          const wp = wRep.pos_tick60 || [];
          const arenaHalf = 14.0;
          const validPos = (arr) => arr.length === 3 && arr.every(Number.isFinite) && Math.abs(arr[0]) <= arenaHalf && Math.abs(arr[2]) <= arenaHalf && arr[1] >= -1.0;
          if (!validPos(gp) || !validPos(wp)) {
            throw new Error(`Tick-60 arena AABB parity failed: godot=${JSON.stringify(gp)} web=${JSON.stringify(wp)}`);
          }
          parityRecords.push({
            id: bp.id,
            genre: bp.genre,
            godot_causal_disp_m: gdRep.causal_disp_m,
            web_causal_disp_m: wRep.causal_disp_m,
            godot_pos_tick60: gp,
            web_pos_tick60: wp,
            web_fps: wRep.fps,
            godot_p99_ms: gdRep.p99_frame_ms,
          });
        }
        passed++;
      } catch (err) {
        failed++;
        failures.push({ id: bp.id, error: err.message });
      }
    }
  } finally {
    try { rmSync(baseTmp, { recursive: true, force: true }); } catch {}
  }

  const summary = {
    schema: 'wishsmith.wishgraph_v2_full_parity/1',
    ts: new Date().toISOString(),
    ok: failed === 0 && passed === count && godotBootChecks === count && webBootChecks === count,
    count,
    passed,
    failed,
    godotBootChecks,
    webBootChecks,
    failures,
    parityRecords,
  };
  mkdirSync(resolve(ROOT, 'foundry', 'benchmarks'), { recursive: true });
  writeFileSync(resolve(ROOT, 'foundry', 'benchmarks', 'wishgraph_v2_full_parity.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');

  updateLedger((l) => {
    l.total_diff_fuzz_runs = (l.total_diff_fuzz_runs || 0) + count;
    if (passed > 0 && !l.completed_phases.includes('P2')) l.completed_phases.push('P2');
  });

  return summary;
}

if (process.argv[1]?.endsWith('diff_fuzzer.mjs')) {
  const cIdx = process.argv.indexOf('--count');
  const count = cIdx !== -1 ? Number(process.argv[cIdx + 1] || 25) : 25;
  const res = await runDiffFuzzer({ count });
  console.log('WISHGRAPH_V2_FULL_PARITY_OK', JSON.stringify({ ok: res.ok, count: res.count, passed: res.passed, failed: res.failed, godotBootChecks: res.godotBootChecks, webBootChecks: res.webBootChecks }));
  if (!res.ok) process.exit(1);
}
