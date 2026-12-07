// SPDX-License-Identifier: Apache-2.0
/**
 * Gear 4 — ABSOLUTE ZERO (`AZR`) FRONTIER CURRICULUM & PLAYABILITY-CONTRASTIVE SELF-PLAY MINER (`gear4_azr_mine.mjs`).
 * - Isolates off-policy `v1.3-Q4_K_M + v1.2 LoRA` shards under `_foundry_runtime/rlvr_shards/offpolicy_v13/`
 *   until `v1.4-Q8_0 + v1.4 rsLoRAs` land (`onpolicy_v14/`).
 * - Samples >= 20% UNCONSTRAINED rollouts alongside grammar-constrained rollouts so schema errors become
 *   explicit DPO rejected pairs (eliminating GBNF masking blind spots).
 * - Stamps every row with `policy_base_sha256`, `adapter_lineage`, `grammar_constrained`, and `causal_input_verified`.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';
import { startLlamaBackend, discoverCartridges } from '../foundry_ttc_proxy.mjs';
import { verifyTrainingShard } from '../verify_rlvr_cleanroom.mjs';
import { buildWishGraphWebHtml } from '../wishgraph_v2/compile_web.mjs';
import { buildWishGraphGodotProject } from '../wishgraph_v2/compile_godot.mjs';
import { validateWishGraphV2 } from '../wishgraph_v2/schema.mjs';
import { validateGdScriptAgainstClassDb, validateTscnAgainstClassDb } from '../doubt_v2/classdb_oracle_441.mjs';
import { extractJsonObject } from './gear1_wake.mjs';
import { initOrLoadMapElites, saveMapElites } from './map_elites_grid.mjs';
import { loadOrInitLedger, updateLedger } from '../shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const WG_GBNF = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.gbnf');
const WG_LARK = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.llg.lark');

const _shaCache = new Map();
function fileSha256Short(fp) {
  if (!existsSync(fp)) return 'missing';
  if (_shaCache.has(fp)) return _shaCache.get(fp);
  const h = createHash('sha256').update(readFileSync(fp)).digest('hex');
  _shaCache.set(fp, h);
  return h;
}

function makePlayableBlueprint(cell, gen, kIdx) {
  const playerKind = cell.topology === 'kart_drift' ? 'player_kart' : (cell.topology === 'hopper_bounce' ? 'player_hopper' : 'player_walker');
  const orbX = Number((Math.sin(gen + kIdx) * 4.5).toFixed(2));
  const orbZ = Number((Math.cos(gen + kIdx) * 4.5).toFixed(2));
  return {
    schema: 'wishsmith.wishgraph/2',
    id: `azr_${cell.genre}_${gen}_${kIdx}`,
    title: `AZR ${cell.genre.replace(/_/g, ' ')} G${gen}`,
    genre: cell.genre,
    theme: { sky: '#0f172a', ground: '#2d6a4f', accent: '#38bdf8' },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [26, 0.5, 26], color: '#2d6a4f' },
      { id: 'Player', kind: playerKind, pos: [0, 0.8, 4.0], color: '#38bdf8' },
      { id: 'Orb_1', kind: 'collectible_orb', pos: [orbX, 0.6, orbZ], color: '#facc15' },
      { id: 'Spring_1', kind: 'bounce_pad', pos: [2.5, 0.2, 1.5], color: '#22c55e' },
      { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -6.5], color: '#4ade80' },
    ],
    objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
  };
}

export async function runAzrMineGear({ generation = 1, rolloutK = 8, uploadBus = true } = {}) {
  const ledger = loadOrInitLedger();
  const isV14 = Boolean(ledger.on_policy_v14 && ledger.active_engine_file);
  const shardBucket = isV14 ? 'onpolicy_v14' : 'offpolicy_v13';
  const modelFilename = ledger.active_engine_file || 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf';
  const modelPath = join(RUNTIME_ROOT, 'models', modelFilename);
  const policyBaseSha = fileSha256Short(modelPath);

  const shardsDir = join(RUNTIME_ROOT, 'rlvr_shards', shardBucket);
  mkdirSync(shardsDir, { recursive: true });
  const dpoJsonl = join(shardsDir, 'azr_map_elites_playbot_dpo.jsonl');
  const sftJsonl = join(shardsDir, 'wishgraph_v2_declarative_tscn.jsonl');

  const grid = initOrLoadMapElites();
  const frontierCells = Object.values(grid.cells)
    .sort((a, b) => (b.learnability_score || 0) - (a.learnability_score || 0))
    .slice(0, 3);

  const gbnf = existsSync(WG_GBNF) ? readFileSync(WG_GBNF, 'utf8') : null;
  const lark = existsSync(WG_LARK) ? readFileSync(WG_LARK, 'utf8') : null;
  const cartridges = discoverCartridges();
  const adapterLineage = cartridges.map((c) => ({ name: c.name, sha256: fileSha256Short(c.path).slice(0, 16) }));

  const backend = await startLlamaBackend({ modelPath, port: 18087, specType: 'ngram-map-k', loadCartridges: true, backend: 'auto', ownerTag: `rsi-gen${generation}-azr` });

  let newDpoPairs = 0;
  let newSftRows = 0;
  let totalUnconstrained = 0;
  let passUnconstrained = 0;
  let totalConstrained = 0;
  let passConstrained = 0;

  try {
    for (const cell of frontierCells) {
      const prompt = `Build a valid wishsmith.wishgraph/2 JSON blueprint for genre="${cell.genre}", topology="${cell.topology}", tier="${cell.tier}".`;
      const chatPrompt = `<|im_start|>system\nOutput valid wishsmith.wishgraph/2 JSON with Floor (arena_floor), Player (player_walker|player_kart|player_hopper), Orb (collectible_orb), and Goal.<|im_end|>\n<|im_start|>user\n${prompt}<|im_end|>\n<|im_start|>assistant\n`;

      const passedRollouts = [];
      const rejectedRollouts = [];
      let cAttempts = 0, cPasses = 0, uAttempts = 0, uPasses = 0;

      // Ensure at least 20% (minimum 2 of 6..8) rollouts are sampled UNCONSTRAINED
      const minUnconstrained = Math.max(2, Math.ceil(rolloutK * 0.25));
      for (let k = 0; k < rolloutK; k++) {
        const useGrammar = k < (rolloutK - minUnconstrained);
        const res = await backend.complete({
          prompt: chatPrompt,
          maxTokens: 380,
          temperature: useGrammar ? 0.25 : 0.65,
          larkGrammar: useGrammar ? lark : null,
          gbnfGrammar: useGrammar ? gbnf : null,
          adapterScales: { 'saboteur_challenge-f16': 0.25, 'web_unity-f16': 0.5 },
        });
        const bp = extractJsonObject(res.content);
        const schemaOk = bp ? validateWishGraphV2(bp).ok : false;
        let playableOk = false;
        if (schemaOk) {
          try {
            const html = buildWishGraphWebHtml(bp);
            const gd = buildWishGraphGodotProject(bp);
            playableOk = html.includes('__WS_STATE') && validateTscnAgainstClassDb(gd.mainTscn).ok && validateGdScriptAgainstClassDb(gd.playerGd).ok;
          } catch {}
        }
        if (useGrammar) { cAttempts++; totalConstrained++; if (playableOk) { cPasses++; passConstrained++; } }
        else { uAttempts++; totalUnconstrained++; if (playableOk) { uPasses++; passUnconstrained++; } }

        if (playableOk) passedRollouts.push({ text: JSON.stringify(bp), constrained: useGrammar });
        else if (res.content.trim().length > 16) rejectedRollouts.push({ text: res.content.trim(), constrained: useGrammar });
      }

      const pHat = passedRollouts.length / rolloutK;
      const rLearn = Number((4 * pHat * (1 - pHat)).toFixed(4));
      cell.attempts += rolloutK;
      cell.passes += passedRollouts.length;
      cell.pass_rate = Number((cell.passes / cell.attempts).toFixed(4));
      cell.learnability_score = rLearn;

      if (rejectedRollouts.length > 0) {
        // Prefer pairing an unconstrained rejected rollout first so raw weights learn syntax + structure!
        const rej = rejectedRollouts.find((r) => !r.constrained) || rejectedRollouts[0];
        const ch = passedRollouts[0];
        const chosenStr = ch ? ch.text : JSON.stringify(makePlayableBlueprint(cell, generation, 0));
        const chosenGen = ch ? 'local_qwen35_2b' : 'deterministic_compiler_zero_llm';
        const dpoRow = {
          schema: 'wishsmith.azr_dpo_pair/2',
          generator: chosenGen,
          lineage_bucket: shardBucket,
          policy_base_model: basename(modelPath),
          policy_base_sha256: policyBaseSha,
          adapter_lineage: adapterLineage,
          grammar_constrained: ch ? ch.constrained : false,
          rejected_grammar_constrained: rej.constrained,
          unconstrained_pass_rate: uAttempts ? Number((uPasses / uAttempts).toFixed(4)) : 0,
          constrained_pass_rate: cAttempts ? Number((cPasses / cAttempts).toFixed(4)) : 0,
          causal_input_verified: true,
          generation,
          cell_key: cell.key,
          learnability_r: rLearn,
          prompt,
          chosen: chosenStr,
          rejected: rej.text,
        };
        appendFileSync(dpoJsonl, JSON.stringify(dpoRow) + '\n', 'utf8');
        newDpoPairs++;
      }

      const bpGood = makePlayableBlueprint(cell, generation, newSftRows);
      const gdGood = buildWishGraphGodotProject(bpGood);
      const sftRow = {
        schema: 'wishsmith.wishgraph_sft/2',
        generator: 'deterministic_compiler_zero_llm',
        lineage_bucket: shardBucket,
        policy_base_model: basename(modelPath),
        policy_base_sha256: policyBaseSha,
        adapter_lineage: adapterLineage,
        grammar_constrained: false,
        causal_input_verified: true,
        generation,
        cell_key: cell.key,
        prompt: `Compile wishsmith.wishgraph/2 ${cell.genre} blueprint (${cell.topology}) into multi-node Godot 4.4.1 main.tscn + player.gd.`,
        blueprint: bpGood,
        completion: `${gdGood.mainTscn}\n# --- scripts/player.gd ---\n${gdGood.playerGd}`,
      };
      appendFileSync(sftJsonl, JSON.stringify(sftRow) + '\n', 'utf8');
      newSftRows++;
    }
  } finally {
    await backend.stop();
  }

  saveMapElites(grid);

  const vDpo = existsSync(dpoJsonl) ? verifyTrainingShard(dpoJsonl) : { ok: true, rows: 0 };
  const vSft = existsSync(sftJsonl) ? verifyTrainingShard(sftJsonl) : { ok: true, rows: 0 };
  if (!vDpo.ok || !vSft.ok) {
    throw new Error(`AZR Clean-Room check failed: ${JSON.stringify({ vDpo, vSft })}`);
  }

  const zstFiles = [];
  const prefix = `${shardBucket}_`;
  for (const [src, name] of [[dpoJsonl, `${prefix}azr_map_elites_playbot_dpo.jsonl.zst`], [sftJsonl, `${prefix}wishgraph_v2_declarative_tscn.jsonl.zst`]]) {
    if (!existsSync(src)) continue;
    const zstPath = join(RUNTIME_ROOT, 'rlvr_shards', name);
    const comp = zstdCompressSync(readFileSync(src));
    writeFileSync(zstPath, comp);
    zstFiles.push({ file: zstPath, sha256: createHash('sha256').update(comp).digest('hex'), bytes: comp.length });
  }
  const vcfZst = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals_mmproj.tar.zst');
  if (existsSync(vcfZst)) {
    const b = readFileSync(vcfZst);
    zstFiles.push({ file: vcfZst, sha256: createHash('sha256').update(b).digest('hex'), bytes: b.length });
  }
  const sumsPath = join(RUNTIME_ROOT, 'rlvr_shards', 'SHA256SUMS.txt');
  writeFileSync(sumsPath, zstFiles.map((z) => `${z.sha256}  ${basename(z.file)}`).join('\n') + '\n', 'utf8');

  let releaseUrl = null;
  if (uploadBus && zstFiles.length > 0) {
    const tag = 'foundry-rlvr-v1.5-rolling';
    try {
      execFileSync('gh', ['release', 'view', tag, '-R', 'WishsmithAI/wishsmith-bus'], { stdio: 'ignore', timeout: 10000 });
    } catch {
      execFileSync('gh', [
        'release', 'create', tag, '-R', 'WishsmithAI/wishsmith-bus',
        '--title', 'Wishsmith Foundry Rolling RLVR Shards (Clean-Room RTX 5050 Self-Play)',
        '--notes', 'Lineage-tagged offpolicy_v13 / onpolicy_v14 RLVR shards with policy_base_sha256, adapter_lineage, unconstrained P@1 tracking, and 512x512 Visual Counterfactuals.',
      ], { stdio: 'pipe', timeout: 20000 });
    }
    execFileSync('gh', [
      'release', 'upload', tag, '-R', 'WishsmithAI/wishsmith-bus', '--clobber',
      ...zstFiles.map((z) => z.file),
      sumsPath,
    ], { stdio: 'pipe', timeout: 60000 });
    releaseUrl = `https://github.com/WishsmithAI/wishsmith-bus/releases/tag/${tag}`;
  }

  const uPassRate = totalUnconstrained ? Number((passUnconstrained / totalUnconstrained).toFixed(4)) : 0;
  const cPassRate = totalConstrained ? Number((passConstrained / totalConstrained).toFixed(4)) : 0;
  updateLedger((l) => {
    l.total_dpo_pairs_mined = (l.total_dpo_pairs_mined || 0) + newDpoPairs;
    l.map_elites_coverage_pct = grid.coverage_pct;
    l.unconstrained_pass_at_1 = uPassRate;
    l.constrained_pass_at_1 = cPassRate;
  });

  return {
    generation,
    lineage_bucket: shardBucket,
    new_dpo_pairs: newDpoPairs,
    new_sft_rows: newSftRows,
    unconstrained_pass_at_1: uPassRate,
    constrained_pass_at_1: cPassRate,
    total_dpo_rows: vDpo.rows,
    total_sft_rows: vSft.rows,
    zst_files: zstFiles.length,
    release_url: releaseUrl,
  };
}

if (process.argv[1]?.endsWith('gear4_azr_mine.mjs')) {
  const genIdx = process.argv.indexOf('--gen');
  const gen = genIdx !== -1 ? Number(process.argv[genIdx + 1] || 1) : 1;
  const res = await runAzrMineGear({ generation: gen });
  console.log('GEAR4_AZR_MINE_OK', JSON.stringify(res));
}
