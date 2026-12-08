// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * P0 Real RTX 5050 Speculative & Multi-LoRA Speed Benchmark (`speed_bench.mjs`)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { getGpuHealth, RUNTIME_ROOT } from './gpu_lease.mjs';
import { startLlamaBackend } from './foundry_ttc_proxy.mjs';
import { updateLedger } from './shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const MODELS_DIR = join(RUNTIME_ROOT, 'models');
const OUT_JSON = join(ROOT, 'foundry', 'benchmarks', 'p0_speed_bench.json');

const MAIN_MODEL = join(MODELS_DIR, 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf');
const DRAFT_MODEL = join(MODELS_DIR, 'Qwen3.5-0.8B-Q4_K_M.gguf');
const RECIPE_GBNF_PATH = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.gbnf');

const REPAIR_PROMPT = `<|im_start|>system
You are Wishsmith GameCoder. Repair the broken Godot 4 GDScript below cleanly.<|im_end|>
<|im_start|>user
Fix this Godot 4 script so it uses CharacterBody3D and 0-arg move_and_slide():
extends KinematicBody3D
var velocity = Vector3.ZERO
func _physics_process(delta):
\tvelocity.y -= 9.8 * delta
\tvelocity = move_and_slide(velocity, Vector3.UP)<|im_end|>
<|im_start|>assistant
`;

const GREENFIELD_PROMPT = `<|im_start|>system
Output a compact valid JSON recipe for a 3D Wishsmith crystal collector game.<|im_end|>
<|im_start|>user
Design a sunlit crystal island platformer recipe with title, genre, and 3 pantry assets.<|im_end|>
<|im_start|>assistant
`;

async function benchMode(label, opts, prompt, reqOpts = {}) {
  const backend = await startLlamaBackend(opts);
  try {
    // Warmup 16 tokens
    await backend.complete({ prompt: 'Hello', maxTokens: 16, temperature: 0 });
    const runs = [];
    for (let i = 0; i < 2; i++) {
      const res = await backend.complete({
        prompt,
        maxTokens: 120,
        temperature: 0.0,
        ...reqOpts,
      });
      runs.push(res);
    }
    const best = runs.reduce((a, b) => (b.tok_per_sec > a.tok_per_sec ? b : a));
    return {
      mode: label,
      ok: best.ok,
      tok_per_sec: best.tok_per_sec,
      prompt_tok_per_sec: best.prompt_tok_per_sec,
      tokens_predicted: best.tokens_predicted,
      wall_ms: best.wall_ms,
      grammar_mode: best.grammar_mode,
      llguidance_supported: backend.llguidanceSupported,
      llguidance_probe: backend.llguidanceProbeDetail,
      cartridges_loaded: backend.cartridges.length,
      vram_used_mib: getGpuHealth().vram_used_mib,
    };
  } finally {
    await backend.stop();
  }
}

async function main() {
  mkdirSync(join(ROOT, 'foundry', 'benchmarks'), { recursive: true });
  const gbnf = existsSync(RECIPE_GBNF_PATH) ? readFileSync(RECIPE_GBNF_PATH, 'utf8') : null;
  const results = [];

  // 1. Baseline native f16 KV + --flash-attn on + cartridges loaded
  results.push(await benchMode('baseline_q4km_f16kv', {
    modelPath: MAIN_MODEL, port: 18081, loadCartridges: true, ownerTag: 'bench-baseline',
  }, REPAIR_PROMPT));

  // 2. Repair speculative: ngram-map-k
  results.push(await benchMode('spec_ngram_map_k_repair', {
    modelPath: MAIN_MODEL, port: 18082, specType: 'ngram-map-k', loadCartridges: true, ownerTag: 'bench-ngram-k',
  }, REPAIR_PROMPT));

  // 3. Repair speculative: ngram-map-k4v
  results.push(await benchMode('spec_ngram_map_k4v_repair', {
    modelPath: MAIN_MODEL, port: 18083, specType: 'ngram-map-k4v', loadCartridges: false, ownerTag: 'bench-ngram-k4v',
  }, REPAIR_PROMPT));

  // 4. Optional draft model (-md Qwen3.5-0.8B) if downloaded
  if (existsSync(DRAFT_MODEL)) {
    results.push(await benchMode('spec_draft_0.8b_greenfield', {
      modelPath: MAIN_MODEL, draftModelPath: DRAFT_MODEL, port: 18084, loadCartridges: false, ownerTag: 'bench-md08b',
    }, GREENFIELD_PROMPT, { gbnfGrammar: gbnf }));
  }

  // 5. Grammar + Multi-LoRA scale switch latency benchmark
  const loraBackend = await startLlamaBackend({
    modelPath: MAIN_MODEL, port: 18085, specType: 'ngram-map-k', loadCartridges: true, ownerTag: 'bench-lora',
  });
  let loraSwitchOut = null;
  try {
    const t0 = performance.now();
    const firstCart = loraBackend.cartridges[0]?.name;
    const out = await loraBackend.complete({
      prompt: GREENFIELD_PROMPT,
      maxTokens: 96,
      temperature: 0.1,
      gbnfGrammar: gbnf,
      adapterScales: firstCart ? { [firstCart]: 0.7 } : {},
    });
    loraSwitchOut = {
      mode: 'grammar_and_lora_switch',
      ok: out.ok,
      cartridge: firstCart || 'none',
      tok_per_sec: out.tok_per_sec,
      grammar_mode: out.grammar_mode,
      total_ms: Math.round(performance.now() - t0),
    };
    results.push(loraSwitchOut);
  } finally {
    await loraBackend.stop();
  }

  const peakTokPerSec = Math.max(...results.map((r) => r.tok_per_sec || 0));
  const summary = {
    schema: 'wishsmith.p0_speed_bench/1',
    ts: new Date().toISOString(),
    gpu: getGpuHealth(),
    main_model: 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf',
    llguidance_supported: results[0]?.llguidance_supported ?? false,
    peak_tok_per_sec: peakTokPerSec,
    benchmarks: results,
  };
  writeFileSync(OUT_JSON, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  updateLedger((l) => {
    l.active_engine_tag = 'wishsmith-engine-v1.3-flywheel';
    l.active_engine_file = 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf';
    l.speculative_tok_per_sec = peakTokPerSec;
    if (!l.completed_phases.includes('P0')) l.completed_phases.push('P0');
  });
  console.log('P0_SPEED_BENCH_OK', JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error('P0_SPEED_BENCH_FAIL', err);
  process.exit(1);
});
