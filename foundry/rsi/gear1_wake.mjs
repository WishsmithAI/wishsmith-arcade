// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Gear 1 — WAKE (`gear1_wake.mjs`):
 * Samples cells across the 160-cell MAP-Elites grid (`8 Genres x 5 Topologies x 4 Tiers`),
 * invokes local `Qwen3.5-2B` via `foundry_ttc_proxy.mjs` + GBNF grammar + `ClassDB` + `doubt-playbot`,
 * and logs runtime/AST traces & Turn-2 heals into `_foundry_runtime/rsi/wake_traces.jsonl`.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';
import { startLlamaBackend } from '../foundry_ttc_proxy.mjs';
import { validateGdScriptAgainstClassDb, healGdAndTscnDeterministic } from '../doubt_v2/classdb_oracle_441.mjs';
import { initOrLoadMapElites, saveMapElites } from './map_elites_grid.mjs';
import { buildWishGraphWebHtml, compileWishGraphWeb } from '../wishgraph_v2/compile_web.mjs';
import { buildWishGraphGodotProject } from '../wishgraph_v2/compile_godot.mjs';
import { validateWishGraphV2 } from '../wishgraph_v2/schema.mjs';
import { runWebPlaybot } from '../doubt_v2/doubt_playbot.mjs';
import { updateLedger } from '../shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const WAKE_TRACES = join(RUNTIME_ROOT, 'rsi', 'wake_traces.jsonl');
const WG_GBNF = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.gbnf');
const WG_LARK = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.llg.lark');

export function extractJsonObject(text) {
  const s = String(text || '');
  const i = s.indexOf('{');
  const j = s.lastIndexOf('}');
  if (i === -1 || j <= i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch { return null; }
}

export async function runWakeGear({ cellsPerWake = 8, generation = 1 } = {}) {
  mkdirSync(join(RUNTIME_ROOT, 'rsi'), { recursive: true });
  const grid = initOrLoadMapElites();
  const cellList = Object.values(grid.cells);
  // Pick uncovered or frontier cells across genres round-robin
  const unvisited = cellList.filter((c) => c.attempts === 0);
  const frontier = cellList.filter((c) => c.pass_rate > 0.1 && c.pass_rate < 0.85);
  const pool = [...frontier.slice(0, 3), ...unvisited];
  const picked = pool.length >= cellsPerWake
    ? pool.slice(0, cellsPerWake)
    : [...pool, ...cellList.slice((generation * cellsPerWake) % cellList.length, ((generation * cellsPerWake) % cellList.length) + cellsPerWake)].slice(0, cellsPerWake);

  const ledger = JSON.parse(readFileSync(join(import.meta.dirname, 'lineage_ledger.json'), 'utf8'));
  const modelPath = join(RUNTIME_ROOT, 'models', ledger.active_engine_file || 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf');
  const gbnf = existsSync(WG_GBNF) ? readFileSync(WG_GBNF, 'utf8') : null;
  const lark = existsSync(WG_LARK) ? readFileSync(WG_LARK, 'utf8') : null;
  const lorahubPath = join(ROOT, 'foundry', 'doubt_v2', 'lorahub_scales.json');
  const lorahub = existsSync(lorahubPath) ? JSON.parse(readFileSync(lorahubPath, 'utf8')) : null;
  const wakeScales = lorahub?.profiles?.web_threejs_greenfield
    ? { ...lorahub.profiles.web_threejs_greenfield, 'godot4_pro-f16': lorahub?.profiles?.godot4_greenfield?.['godot4_pro-f16'] ?? 0.25 }
    : { 'web_unity-f16': 0.25, 'godot4_pro-f16': 0.25 };
  const backend = await startLlamaBackend({ modelPath, port: 18086, specType: 'ngram-map-k', loadCartridges: true, backend: 'auto', ownerTag: `rsi-gen${generation}-wake` });
  const traces = [];
  let firstPassingBp = null;

  try {
    for (let idx = 0; idx < picked.length; idx++) {
      const cell = picked[idx];
      const useGrammar = idx < picked.length - 1; // leave 1 slot unconstrained to detect raw drift
      const playerKind = cell.topology === 'kart_drift' ? 'player_kart' : (cell.topology === 'hopper_bounce' ? 'player_hopper' : 'player_walker');
      const prompt = `<|im_start|>system
Emit compact valid wishsmith.wishgraph/2 JSON matching the GBNF grammar. Example entities: Floor (arena_floor), Player (${playerKind}), Orb (collectible_orb), Goal (goal_pedestal).<|im_end|>
<|im_start|>user
Design game id "rsi_${cell.genre}_${generation}" for genre "${cell.genre}", topology "${cell.topology}", tier "${cell.tier}" with Floor, Player (${playerKind}), collectibles, hazard or bounce_pad, and Goal.<|im_end|>
<|im_start|>assistant
`;

      const res = await backend.complete({
        prompt,
        maxTokens: 420,
        temperature: 0.25,
        larkGrammar: useGrammar ? lark : null,
        gbnfGrammar: useGrammar ? gbnf : null,
        adapterScales: wakeScales,
      });

      const parsed = extractJsonObject(res.content);
      const valid = parsed ? validateWishGraphV2(parsed) : { ok: false, errors: ['JSON_PARSE_FAIL'] };
      let compiledOk = false;
      let errCluster = null;

      if (valid.ok) {
        try {
          const webHtml = buildWishGraphWebHtml(parsed);
          const gd = buildWishGraphGodotProject(parsed);
          compiledOk = webHtml.includes('__WS_STATE') && validateGdScriptAgainstClassDb(gd.playerGd).ok;
        } catch (err) {
          errCluster = err.message.slice(0, 80);
        }
      } else {
        errCluster = valid.errors[0] || 'SCHEMA_INVALID';
      }

      cell.attempts += 1;
      if (compiledOk) {
        cell.passes += 1;
        cell.best_blueprint = parsed;
        if (!firstPassingBp) firstPassingBp = parsed;
      }
      cell.pass_rate = Number((cell.passes / cell.attempts).toFixed(4));
      cell.learnability_score = Number((4 * cell.pass_rate * (1 - cell.pass_rate)).toFixed(4));
      cell.last_updated_ts = new Date().toISOString();

      const traceRow = {
        schema: 'wishsmith.wake_trace/1',
        ts: new Date().toISOString(),
        generation,
        cell_key: cell.key,
        tok_per_sec: res.tok_per_sec,
        valid_schema: valid.ok,
        compiled_ok: compiledOk,
        error_cluster: errCluster,
        raw_content: res.content,
      };
      appendFileSync(WAKE_TRACES, JSON.stringify(traceRow) + '\n', 'utf8');
      traces.push(traceRow);
    }
  } finally {
    await backend.stop();
  }

  let sampleFps = null;
  if (firstPassingBp) {
    const tmpWeb = join(RUNTIME_ROOT, 'tmp', `wake_playbot_gen${generation}`);
    try {
      compileWishGraphWeb(firstPassingBp, tmpWeb);
      const wp = await runWebPlaybot(tmpWeb, { ticks: 90, ownerTag: `wake-gen${generation}-fps` });
      if (wp.ok && wp.fps > 0) {
        sampleFps = wp.fps;
        updateLedger({ avg_game_fps: wp.fps });
      }
    } catch {}
    try {
      const { rmSync } = await import('node:fs');
      rmSync(tmpWeb, { recursive: true, force: true });
    } catch {}
  }

  const savedGrid = saveMapElites(grid);
  return {
    generation,
    cells_probed: picked.length,
    passed: traces.filter((t) => t.compiled_ok).length,
    sample_fps: sampleFps,
    coverage_pct: savedGrid.coverage_pct,
    covered_cells: savedGrid.covered_cells,
  };
}

if (process.argv[1]?.endsWith('gear1_wake.mjs')) {
  const genIdx = process.argv.indexOf('--gen');
  const gen = genIdx !== -1 ? Number(process.argv[genIdx + 1] || 1) : 1;
  const res = await runWakeGear({ generation: gen });
  console.log('GEAR1_WAKE_OK', JSON.stringify(res));
}
