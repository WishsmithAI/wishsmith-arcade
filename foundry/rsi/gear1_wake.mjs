// SPDX-License-Identifier: Apache-2.0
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
import { buildWishGraphWebHtml } from '../wishgraph_v2/compile_web.mjs';
import { buildWishGraphGodotProject } from '../wishgraph_v2/compile_godot.mjs';
import { validateWishGraphV2 } from '../wishgraph_v2/schema.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const WAKE_TRACES = join(RUNTIME_ROOT, 'rsi', 'wake_traces.jsonl');
const MAIN_MODEL = join(RUNTIME_ROOT, 'models', 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf');
const WG_GBNF = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.gbnf');

export function extractJsonObject(text) {
  const s = String(text || '');
  const i = s.indexOf('{');
  const j = s.lastIndexOf('}');
  if (i === -1 || j <= i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch { return null; }
}

export async function runWakeGear({ cellsPerWake = 6, generation = 1 } = {}) {
  mkdirSync(join(RUNTIME_ROOT, 'rsi'), { recursive: true });
  const grid = initOrLoadMapElites();
  const cellList = Object.values(grid.cells);
  // Pick uncovered or frontier cells round-robin by generation
  const candidates = cellList
    .filter((c) => c.attempts === 0 || (c.pass_rate > 0.1 && c.pass_rate < 0.85))
    .slice(0, cellsPerWake);
  const picked = candidates.length ? candidates : cellList.slice((generation * cellsPerWake) % cellList.length, ((generation * cellsPerWake) % cellList.length) + cellsPerWake);

  const gbnf = existsSync(WG_GBNF) ? readFileSync(WG_GBNF, 'utf8') : null;
  const backend = await startLlamaBackend({ modelPath: MAIN_MODEL, port: 18086, specType: 'ngram-map-k', loadCartridges: true, ownerTag: `rsi-gen${generation}-wake` });
  const traces = [];

  try {
    for (const cell of picked) {
      const playerKind = cell.topology === 'kart_drift' ? 'player_kart' : (cell.topology === 'hopper_bounce' ? 'player_hopper' : 'player_walker');
      const prompt = `<|im_start|>system\nEmit a valid JSON object matching wishsmith.wishgraph/2 for genre=${cell.genre}, topology=${cell.topology}, tier=${cell.tier}. Use Player kind ${playerKind}, arena_floor, and collectible_orb.<|im_end|>\n<|im_start|>user\nDesign game id "rsi_${cell.genre}_${generation}" with 4 entities and 1 objective.<|im_end|>\n<|im_start|>assistant\n`;

      const res = await backend.complete({
        prompt,
        maxTokens: 260,
        temperature: 0.35,
        gbnfGrammar: gbnf,
        adapterScales: { 'web_unity-f16': 0.55, 'godot4_pro-f16': 0.45 },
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

  const savedGrid = saveMapElites(grid);
  return {
    generation,
    cells_probed: picked.length,
    passed: traces.filter((t) => t.compiled_ok).length,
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
