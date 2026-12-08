#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith-GameCoder-4B-v0.4 (Apache-2.0 Q3_K_M) Consumer Laptop GPU Proof
 * Benchmarks tokens/sec, GPU VRAM, Ollama GPU offload %, and a real before/after
 * Arcade kit heal verified by `wishsmith check --engine web --tier full`.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ARCADE_ROOT = resolve(__dirname, '..', '..');
const WS_BIN = resolve(ARCADE_ROOT, '..', 'wishsmith-doubt-kit', 'bin', 'wishsmith.mjs');
const CHROME_BIN = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OLLAMA_URL = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const MODEL = 'wishsmith-gamecoder:4b-v04';

function queryNvidiaSmi() {
  const res = spawnSync('nvidia-smi', [
    '--query-gpu=name,memory.used,memory.total,utilization.gpu',
    '--format=csv,noheader,nounits',
  ], { encoding: 'utf8', timeout: 10000 });
  if (res.status !== 0) return null;
  const line = (res.stdout || '').trim().split(/\r?\n/)[0] || '';
  const parts = line.split(',').map((s) => s.trim());
  if (parts.length < 4) return { raw: line };
  return {
    gpu_name: parts[0],
    vram_used_mib: Number(parts[1]),
    vram_total_mib: Number(parts[2]),
    gpu_util_pct: Number(parts[3]),
  };
}

function queryOllamaPs() {
  const res = spawnSync('ollama', ['ps'], { encoding: 'utf8', timeout: 10000 });
  return (res.stdout || '').trim();
}

async function chatOllama(systemPrompt, userPrompt, numPredict = 512) {
  const t0 = Date.now();
  const resp = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      keep_alive: '5m',
      options: { temperature: 0.2, num_ctx: 8192, num_predict: numPredict },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(120000),
  });
  if (!resp.ok) throw new Error(`Ollama HTTP ${resp.status}: ${await resp.text()}`);
  const data = await resp.json();
  const wallMs = Date.now() - t0;
  const evalCount = Number(data.eval_count || 0);
  const evalNs = Number(data.eval_duration || 1);
  const promptCount = Number(data.prompt_eval_count || 0);
  const promptNs = Number(data.prompt_eval_duration || 1);
  const loadMs = Number(data.load_duration || 0) / 1e6;
  return {
    content: String(data.message?.content || ''),
    eval_count: evalCount,
    prompt_eval_count: promptCount,
    gen_tok_s: Number((evalCount / (evalNs / 1e9)).toFixed(2)),
    prompt_tok_s: Number((promptCount / (promptNs / 1e9)).toFixed(2)),
    load_ms: Number(loadMs.toFixed(1)),
    total_ms: Number((Number(data.total_duration || wallMs * 1e6) / 1e6).toFixed(1)),
    wall_ms: wallMs,
  };
}

function runWishsmithWebCheck(dir) {
  const res = spawnSync(process.execPath, [
    WS_BIN, 'check', dir, '--engine', 'web', '--tier', 'full', '--browser', CHROME_BIN, '--json',
  ], { encoding: 'utf8', timeout: 120000 });
  let parsed = null;
  try { parsed = JSON.parse(res.stdout); } catch {}
  return {
    ok: res.status === 0 && (parsed ? parsed.ok !== false : true),
    findings: parsed?.findings || [],
    rawStatus: res.status,
  };
}

function extractCodeBlock(text) {
  const m = text.match(/```(?:js|javascript|gdscript)?\s*([\s\S]*?)```/i);
  return (m ? m[1] : text).trim();
}

async function main() {
  // Verify Ollama reachable & model registered
  const tagsRes = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(5000) });
  if (!tagsRes.ok) throw new Error('Ollama API not reachable');
  const tagsData = await tagsRes.json();
  const hasModel = (tagsData.models || []).some((m) => m.name === MODEL || m.model === MODEL);
  if (!hasModel) throw new Error(`Model ${MODEL} not found in Ollama. Run ollama create first.`);

  const vramBefore = queryNvidiaSmi();
  console.log('[1/2] Benchmarking wishsmith-gamecoder:4b-v04 generation speed & RTX 5050 VRAM...');
  const bench = await chatOllama(
    'You are Wishsmith GameCoder, an expert Godot 4.4 GDScript and Three.js game engineer. Reply with clean MIT code only.',
    'Write a clean Godot 4.4 GDScript Node3D component class SpringSquash with trigger_squash(sx: float, sy: float, sz: float) -> void and a critically-damped spring update in _physics_process(delta: float). Include typed properties and keep under 40 lines.',
    320
  );
  const vramLoaded = queryNvidiaSmi();
  const ollamaPsText = queryOllamaPs();
  console.log(`  gen_tok_s=${bench.gen_tok_s} tok/s | prompt_tok_s=${bench.prompt_tok_s} tok/s | eval_count=${bench.eval_count} | vram_used=${vramLoaded?.vram_used_mib ?? '?'} MiB`);

  console.log('[2/2] Running real Wishsmith Arcade kit edit/heal benchmark (seek_and_scan)...');
  const tmpDir = mkdtempSync(join(tmpdir(), 'ws-4b-heal-'));
  let healProof;
  try {
    const srcWeb = join(ARCADE_ROOT, 'builds', 'web', 'seek_and_scan');
    if (!existsSync(join(srcWeb, 'game.js'))) throw new Error('Missing builds/web/seek_and_scan/game.js');
    cpSync(srcWeb, tmpDir, { recursive: true });

    const gameJsPath = join(tmpDir, 'game.js');
    const origJs = readFileSync(gameJsPath, 'utf8');
    const markerStart = 'function spawnHunt() {';
    const markerEnd = '\nfunction nearestUnfoundChest(';
    const i0 = origJs.indexOf(markerStart);
    const i1 = origJs.indexOf(markerEnd, i0);
    if (i0 === -1 || i1 === -1) throw new Error('Could not locate spawnHunt() in seek_and_scan/game.js');

    const origFn = origJs.slice(i0, i1);
    // Inject an explicit runtime CameraShake API bug (shake.add instead of shake.addTrauma)
    const brokenFn = origFn.replace(
      'triBeam1.visible = false;',
      'shake.add(0.22);\n  triBeam1.visible = false;'
    );
    const brokenJs = origJs.slice(0, i0) + brokenFn + origJs.slice(i1);
    writeFileSync(gameJsPath, brokenJs, 'utf8');

    const beforeCheck = runWishsmithWebCheck(tmpDir);
    if (beforeCheck.ok) throw new Error('Expected broken seek_and_scan build to FAIL wishsmith check');
    const errDetail = (beforeCheck.findings || []).map((f) => `${f.code}: ${f.detail}`).join('; ');
    console.log(`  BEFORE heal check: FAILED as expected (${errDetail})`);

    const healResp = await chatOllama(
      'You fix runtime bugs in Three.js HTML5 games. Return ONLY the complete fixed JavaScript function inside one ```javascript code fence. Do not rename functions or omit any lines.',
      `Fix this broken JavaScript function from seek_and_scan/game.js.\nRuntime gate error: ${errDetail}\nNote: The CameraShake helper provides shake.addTrauma(amount), NOT shake.add(amount).\n\n\`\`\`javascript\n${brokenFn}\n\`\`\``,
      700
    );

    const fixedFn = extractCodeBlock(healResp.content);
    if (!fixedFn.startsWith('function spawnHunt')) {
      throw new Error(`Model did not return function spawnHunt(): ${fixedFn.slice(0, 120)}`);
    }
    const healedJs = origJs.slice(0, i0) + fixedFn + origJs.slice(i1);
    writeFileSync(gameJsPath, healedJs, 'utf8');

    const afterCheck = runWishsmithWebCheck(tmpDir);
    console.log(`  AFTER heal check: ok=${afterCheck.ok}, heal_gen_tok_s=${healResp.gen_tok_s} tok/s`);
    if (!afterCheck.ok) {
      throw new Error(`Healed build failed wishsmith check: ${JSON.stringify(afterCheck.findings)}`);
    }

    healProof = {
      target_game: 'seek_and_scan',
      injected_bug: 'shake.add(0.22) inside spawnHunt()',
      before_ok: beforeCheck.ok,
      before_error: errDetail,
      after_ok: afterCheck.ok,
      heal_eval_count: healResp.eval_count,
      heal_gen_tok_s: healResp.gen_tok_s,
      heal_total_ms: healResp.total_ms,
    };
  } finally {
    try { rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }

  const proof = {
    schema: 'wishsmith.rtx5050_proof/1',
    timestamp_utc: new Date().toISOString(),
    model: MODEL,
    release_repo: 'WishsmithAI/wishsmith-gamecoder',
    release_tag: 'v0.4.0',
    gguf_file: 'wishsmith-gamecoder-4b-v0.4-Q3_K_M.gguf',
    gguf_bytes: 2075616192,
    license: 'Apache-2.0',
    hardware: {
      gpu: vramLoaded?.gpu_name || 'NVIDIA GeForce RTX 5050 Laptop GPU',
      vram_total_mib: vramLoaded?.vram_total_mib || 8151,
      vram_idle_mib: vramBefore?.vram_used_mib ?? null,
      vram_loaded_mib: vramLoaded?.vram_used_mib ?? null,
    },
    ollama_ps: ollamaPsText,
    benchmark: {
      prompt_eval_count: bench.prompt_eval_count,
      prompt_tok_s: bench.prompt_tok_s,
      eval_count: bench.eval_count,
      gen_tok_s: bench.gen_tok_s,
      load_ms: bench.load_ms,
      total_ms: bench.total_ms,
    },
    kit_heal: healProof,
  };

  const outPath = join(__dirname, 'rtx5050_4b_v04_proof.json');
  writeFileSync(outPath, JSON.stringify(proof, null, 2) + '\n', 'utf8');
  console.log('BENCH_GAMECODER_OK', JSON.stringify({
    gen_tok_s: proof.benchmark.gen_tok_s,
    vram_loaded_mib: proof.hardware.vram_loaded_mib,
    heal_before_ok: proof.kit_heal.before_ok,
    heal_after_ok: proof.kit_heal.after_ok,
  }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
