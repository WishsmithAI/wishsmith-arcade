// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Speculative Decoding (`none` vs `ngram-map-k` vs `draft-mtp`) + `r=8` rsLoRA Benchmark (`bench_draft_mtp.mjs`).
 * Enforces text-only worker profile (`-np 1`, no `--mmproj`, native WSL2 ext4 GGUFs) and verifies C: free > 14.0 GB.
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { acquireGpuLease, getFreeDiskGb, getGpuHealth, RUNTIME_ROOT } from './gpu_lease.mjs';
import { killTrackedPid, registerChildPid } from './child_pids.mjs';
import { splitQkvGateLoraGguf } from './split_qkv_gate_lora_gguf.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const WSL2_LLAMA_BIN = '/opt/wishsmith/llama.cpp/build/bin/llama-server';
const WSL2_EXT4_MODELS = '/opt/wishsmith/models';
const DEFAULT_BENCH_OUT = join(ROOT, 'foundry', 'benchmarks', 'p2_1_draft_mtp_rslora_bench.json');

const BENCH_PROMPTS = [
  {
    id: 'gd4_kinematic_repair',
    prompt: '<|im_start|>system\nEmit only a minimal FILE + SEARCH/REPLACE patch fixing the Godot 4.4.1 error.<|im_end|>\n<|im_start|>user\nFile player.gd:\nextends KinematicBody3D\n@export var speed: float = 6.5\nfunc _physics_process(delta: float) -> void:\n\tmove_and_slide(velocity, Vector3.UP)\nTask: Upgrade to CharacterBody3D and 0-arg move_and_slide().<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n',
  },
  {
    id: 'gd4_material_deg2rad',
    prompt: '<|im_start|>system\nEmit only a minimal FILE + SEARCH/REPLACE patch fixing the Godot 4.4.1 error.<|im_end|>\n<|im_start|>user\nFile turret.gd:\nextends MeshInstance3D\nfunc _ready() -> void:\n\tvar m := SpatialMaterial.new()\n\tm.albedo_color = Color(0.2, 0.9, 1.0)\n\tmaterial_override = m\n\trotation.y = deg2rad(45.0)\nTask: Replace SpatialMaterial and deg2rad with Godot 4.4.1 equivalents.<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n',
  },
  {
    id: 'gd4_spawner_instantiate',
    prompt: '<|im_start|>system\nEmit only a minimal FILE + SEARCH/REPLACE patch fixing the Godot 4.4.1 error.<|im_end|>\n<|im_start|>user\nFile spawner.gd:\nextends Node3D\nexport var item_scene: PackedScene\nvar cache := PoolVector3Array()\nfunc spawn_one() -> void:\n\tvar obj := item_scene.instance()\n\tadd_child(obj)\nTask: Update export annotation, PoolVector3Array, and instance() to Godot 4.4.1.<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n',
  },
];

function parseCliFlag(argv, name, fallback = null) {
  const idx = argv.indexOf(name);
  return idx !== -1 && idx + 1 < argv.length ? argv[idx + 1] : fallback;
}

function resolveWsl2LoraPath(loraName, { splitForMtp = false } = {}) {
  const normalized = String(loraName || 'debugger_search_replace_r8')
    .replace(/_r8$/i, '')
    .replace(/-f16$/i, '');
  const origLocalPath = join(RUNTIME_ROOT, 'models', 'cartridges_v14', `${normalized}.gguf`);
  if (!existsSync(origLocalPath)) {
    throw new Error(`v1.4 cartridge not found: ${origLocalPath}`);
  }
  if (!splitForMtp) {
    const ext4Path = `${WSL2_EXT4_MODELS}/cartridges_v14/${normalized}.gguf`;
    const mntSrc = '/mnt/' + origLocalPath[0].toLowerCase() + origLocalPath.slice(2).replace(/\\/g, '/');
    execFileSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `mkdir -p '${WSL2_EXT4_MODELS}/cartridges_v14' && if [ ! -f '${ext4Path}' ] || [ $(stat -c%s '${ext4Path}') -ne $(stat -c%s '${mntSrc}') ]; then cp -f '${mntSrc}' '${ext4Path}'; fi`], { timeout: 30000 });
    return { localPath: origLocalPath, ext4Path, name: normalized, splitMeta: null };
  }
  const tmpDir = join(RUNTIME_ROOT, 'tmp');
  mkdirSync(tmpDir, { recursive: true });
  const splitLocalPath = join(tmpDir, `${normalized}_unsloth_split.gguf`);
  const splitMeta = splitQkvGateLoraGguf(origLocalPath, splitLocalPath);
  const ext4Path = `${WSL2_EXT4_MODELS}/tmp/${normalized}_unsloth_split.gguf`;
  const mntSrc = '/mnt/' + splitLocalPath[0].toLowerCase() + splitLocalPath.slice(2).replace(/\\/g, '/');
  execFileSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `mkdir -p '${WSL2_EXT4_MODELS}/tmp' && cp -f '${mntSrc}' '${ext4Path}'`], { timeout: 30000 });
  return { localPath: splitLocalPath, ext4Path, name: `${normalized}_unsloth_split`, splitMeta };
}

function mirrorModelToWsl2(fileName) {
  const localPath = join(RUNTIME_ROOT, 'models', fileName);
  if (!existsSync(localPath)) return null;
  const ext4Path = `${WSL2_EXT4_MODELS}/${basename(localPath)}`;
  const mntSrc = '/mnt/' + localPath[0].toLowerCase() + localPath.slice(2).replace(/\\/g, '/');
  execFileSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `mkdir -p '${WSL2_EXT4_MODELS}' && if [ ! -f '${ext4Path}' ] || [ $(stat -c%s '${ext4Path}') -ne $(stat -c%s '${mntSrc}') ]; then cp -f '${mntSrc}' '${ext4Path}'; fi`], { timeout: 180000 });
  return { localPath, ext4Path };
}

function mirrorMtpModelToWsl2(hfRepo) {
  for (const name of ['Qwen3.5-2B-MTP-Q8_0.gguf', 'Qwen3.5-2B-Q8_0.gguf']) {
    const res = mirrorModelToWsl2(name);
    if (res) return res;
  }
  throw new Error(`MTP model GGUF missing for ${hfRepo}. Expected Qwen3.5-2B-MTP-Q8_0.gguf under ${join(RUNTIME_ROOT, 'models')}`);
}

function parseDraftStatsFromLogs(logText) {
  let drafted = 0;
  let accepted = 0;
  let lenSum = 0;
  let lenCnt = 0;
  for (const m of String(logText || '').matchAll(/draft acceptance\s*=\s*([0-9.]+)\s*\(\s*(\d+)\s+accepted\s*\/\s*(\d+)\s+generated\)(?:,\s*mean len\s*=\s*([0-9.]+))?/gi)) {
    accepted += Number(m[2]) || 0;
    drafted += Number(m[3]) || 0;
    if (m[4]) { lenSum += Number(m[4]); lenCnt++; }
  }
  if (drafted === 0) {
    for (const m of String(logText || '').matchAll(/drafted\s*[=:]\s*(\d+)[^\n]*?accepted\s*[=:]\s*(\d+)/gi)) {
      drafted += Number(m[1]) || 0;
      accepted += Number(m[2]) || 0;
    }
  }
  if (drafted === 0) {
    for (const m of String(logText || '').matchAll(/n_drafted\s*[=:]\s*(\d+)[^\n]*?n_accept(?:ed)?\s*[=:]\s*(\d+)/gi)) {
      drafted += Number(m[1]) || 0;
      accepted += Number(m[2]) || 0;
    }
  }
  return drafted > 0
    ? { drafted, accepted, rate: Number((accepted / drafted).toFixed(4)), mean_draft_len: lenCnt ? Number((lenSum / lenCnt).toFixed(2)) : null }
    : null;
}

async function stopWslLlama(proc, port) {
  if (proc?.pid) {
    try { await killTrackedPid(proc.pid); } catch {}
  }
  try {
    spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `pkill -f 'llama-server.*--port ${port}' || true`], { timeout: 5000 });
  } catch {}
}

async function runSingleServerMatrix({ ext4ModelPath, ext4LoraPath, specType, scales, np, draftNMax, port }) {
  const args = [
    '-m', ext4ModelPath,
    '--host', '127.0.0.1',
    '--port', String(port),
    '-np', String(np),
    '-c', '4096',
    '-ngl', '99',
    '--flash-attn', 'on',
    '--cache-type-k', 'f16',
    '--cache-type-v', 'f16',
    '--jinja',
    '--reasoning-budget', '0',
    '--repeat-penalty', '1.0',
    '--dry-multiplier', '0.8',
    '--dry-base', '1.75',
    '--dry-allowed-length', '2',
    '--lora-scaled', `${ext4LoraPath}:0.0`,
  ];
  // Strictly NO --mmproj (text-only worker profile)
  if (specType === 'ngram-map-k') {
    args.push('--spec-type', 'ngram-map-k', '--spec-ngram-map-k-size-n', '12', '--spec-ngram-map-k-size-m', '48', '--spec-draft-n-max', '64');
  } else if (specType === 'draft-mtp') {
    args.push('--spec-type', 'draft-mtp', '--spec-draft-n-max', String(draftNMax));
  } else if (specType !== 'none') {
    args.push('--spec-type', specType);
  }

  const wslCmd = `export LD_LIBRARY_PATH="/opt/wishsmith/llama.cpp/build/bin:/usr/local/cuda-12.8/lib64:/usr/lib/wsl/lib:\${LD_LIBRARY_PATH:-}"; exec ${WSL2_LLAMA_BIN} ${args.map((a) => `'${String(a).replace(/'/g, "'\\''")}'`).join(' ')}`;
  let fullLog = '';
  let activeLog = '';
  const proc = spawn('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-lc', wslCmd], { cwd: RUNTIME_ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  registerChildPid(proc.pid, `bench-${specType}`, 600000);
  proc.stdout?.on('data', (d) => { const s = d.toString(); fullLog = (fullLog + s).slice(-32000); activeLog += s; });
  proc.stderr?.on('data', (d) => { const s = d.toString(); fullLog = (fullLog + s).slice(-32000); activeLog += s; });

  const serverUrl = `http://127.0.0.1:${port}`;
  const scaleResults = [];

  try {
    const deadline = Date.now() + 90000;
    let ready = false;
    while (Date.now() < deadline) {
      if (proc.exitCode !== null) {
        throw new Error(`llama-server exited (${proc.exitCode}) for spec-type=${specType}: ${fullLog.slice(-600)}`);
      }
      try {
        const r = await fetch(`${serverUrl}/health`, { signal: AbortSignal.timeout(1500) });
        if (r.ok && (await r.json()).status === 'ok') { ready = true; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 400));
    }
    if (!ready) throw new Error(`Health timeout for spec-type=${specType}`);

    for (const scale of scales) {
      const lr = await fetch(`${serverUrl}/lora-adapters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([{ id: 0, scale }]),
        signal: AbortSignal.timeout(5000),
      });
      if (!lr.ok) {
        scaleResults.push({ spec_type: specType, lora_scale: scale, ok: false, error: `POST /lora-adapters HTTP ${lr.status}: ${await lr.text()}` });
        continue;
      }

      // Warmup before resetting activeLog so warmup draft stats are excluded
      await fetch(`${serverUrl}/completion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: BENCH_PROMPTS[0].prompt, n_predict: 32, temperature: 0.0, cache_prompt: false }),
        signal: AbortSignal.timeout(30000),
      });
      await new Promise((r) => setTimeout(r, 100));
      activeLog = '';

      const runs = [];
      let sumTokS = 0;
      let sumPromptTokS = 0;
      let sumDraftN = 0;
      let sumAcceptN = 0;

      for (const item of BENCH_PROMPTS) {
        const t0 = performance.now();
        const cr = await fetch(`${serverUrl}/completion`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: item.prompt,
            n_predict: 192,
            temperature: 0.0,
            cache_prompt: false,
            stop: ['<|im_end|>'],
          }),
          signal: AbortSignal.timeout(60000),
        });
        if (!cr.ok) {
          throw new Error(`/completion HTTP ${cr.status}: ${await cr.text()}`);
        }
        const j = await cr.json();
        const dtMs = performance.now() - t0;
        const t = j.timings || {};
        const predN = t.predicted_n ?? j.tokens_predicted ?? 0;
        const predS = t.predicted_per_second ?? (t.predicted_ms > 0 ? (predN / (t.predicted_ms / 1000)) : 0);
        const promptS = t.prompt_per_second ?? 0;
        const draftN = t.draft_n ?? 0;
        const acceptN = t.draft_n_accepted ?? 0;
        sumTokS += predS;
        sumPromptTokS += promptS;
        sumDraftN += draftN;
        sumAcceptN += acceptN;
        runs.push({
          id: item.id,
          predicted_n: predN,
          tok_per_sec: Number(predS.toFixed(2)),
          prompt_tok_per_sec: Number(promptS.toFixed(2)),
          draft_n: draftN,
          draft_n_accepted: acceptN,
          elapsed_ms: Number(dtMs.toFixed(1)),
        });
      }

      await new Promise((r) => setTimeout(r, 150));
      const logDraftStats = parseDraftStatsFromLogs(activeLog);
      const totalDraftN = sumDraftN > 0 ? sumDraftN : (logDraftStats?.drafted || 0);
      const totalAcceptN = sumDraftN > 0 ? sumAcceptN : (logDraftStats?.accepted || 0);
      const acceptanceRate = totalDraftN > 0 ? Number((totalAcceptN / totalDraftN).toFixed(4)) : null;
      const gpu = getGpuHealth();
      const freeDiskGb = getFreeDiskGb();

      scaleResults.push({
        spec_type: specType,
        lora_scale: scale,
        ok: true,
        mean_tok_per_sec: Number((sumTokS / BENCH_PROMPTS.length).toFixed(2)),
        mean_prompt_tok_per_sec: Number((sumPromptTokS / BENCH_PROMPTS.length).toFixed(2)),
        draft_n: totalDraftN,
        draft_n_accepted: totalAcceptN,
        acceptance_rate: acceptanceRate,
        mean_draft_len: logDraftStats?.mean_draft_len ?? null,
        vram_used_mib: gpu.vram_used_mib,
        gpu_temp_c: gpu.temp_c,
        free_disk_gb: freeDiskGb,
        runs,
      });
    }
  } catch (err) {
    scaleResults.push({ spec_type: specType, ok: false, error: err.message });
  } finally {
    await stopWslLlama(proc, port);
  }
  return { args_text_only_enforced: !args.includes('--mmproj'), results: scaleResults };
}

export async function runDraftMtpBenchmark(argv = process.argv) {
  const hfRepo = parseCliFlag(argv, '--hf-repo', 'unsloth/Qwen3.5-2B-MTP-GGUF:Q8_0');
  const np = Number(parseCliFlag(argv, '--np', '1'));
  const noMmproj = argv.includes('--no-mmproj') || true;
  const specTypes = parseCliFlag(argv, '--spec-types', 'none,ngram-map-k,draft-mtp').split(',').map((s) => s.trim()).filter(Boolean);
  const loraName = parseCliFlag(argv, '--lora', 'debugger_search_replace_r8');
  const scales = parseCliFlag(argv, '--scales', '0.0,0.50').split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
  const draftNMax = Number(parseCliFlag(argv, '--spec-draft-n-max', '6'));

  const diskBefore = getFreeDiskGb();
  if (diskBefore > 0 && diskBefore <= 14.0) {
    throw new Error(`Insufficient C: free disk before benchmark: ${diskBefore} GB <= 14.0 GB`);
  }

  const lease = await acquireGpuLease('ModeA_LLM', 'p2_1_bench_draft_mtp');
  try {
    const { localPath, ext4Path } = mirrorMtpModelToWsl2(hfRepo);
    const loraMtpInfo = resolveWsl2LoraPath(loraName, { splitForMtp: true });

    const matrix = [];
    let port = 18094;
    for (const specType of specTypes) {
      const res = await runSingleServerMatrix({
        ext4ModelPath: ext4Path,
        ext4LoraPath: loraMtpInfo.ext4Path,
        specType,
        scales,
        np,
        draftNMax,
        port: port++,
      });
      matrix.push(...res.results);
    }

    // Also benchmark shipped wishsmith-qwen35-2b-v1.4-Q8_0.gguf with original fused LoRA for apples-to-apples baseline
    const v14Ref = [];
    const v14Model = mirrorModelToWsl2('wishsmith-qwen35-2b-v1.4-Q8_0.gguf');
    if (v14Model) {
      const loraV14Info = resolveWsl2LoraPath(loraName, { splitForMtp: false });
      for (const specType of ['none', 'ngram-map-k']) {
        const res = await runSingleServerMatrix({
          ext4ModelPath: v14Model.ext4Path,
          ext4LoraPath: loraV14Info.ext4Path,
          specType,
          scales,
          np,
          draftNMax,
          port: port++,
        });
        v14Ref.push(...res.results);
      }
    }

    const diskAfter = getFreeDiskGb();
    const report = {
      schema: 'wishsmith.p2_1_draft_mtp_rslora_bench/1',
      ts: new Date().toISOString(),
      hf_repo: hfRepo,
      local_model_file: basename(localPath),
      wsl2_ext4_model: ext4Path,
      lora_adapter: loraMtpInfo.ext4Path,
      lora_layout_note: `v1.4 cartridges fuse blk.<L>.attn_qkv_gate (299-tensor Qwen3.5 export), while unsloth/Qwen3.5-2B-MTP-GGUF (335 tensors) keeps blk.<L>.attn_qkv + blk.<L>.attn_gate split. Split lossless via split_qkv_gate_lora_gguf.mjs (${loraMtpInfo.splitMeta.in_tensors}->${loraMtpInfo.splitMeta.out_tensors} tensors, max_offdiag_err=${loraMtpInfo.splitMeta.max_offdiag_err}).`,
      worker_profile: { np, no_mmproj: noMmproj, kv_cache: 'f16', reasoning_budget: 0, spec_draft_n_max: draftNMax },
      c_free_gb_before: diskBefore,
      c_free_gb_after: diskAfter,
      c_free_gt_14gb: diskAfter > 14.0,
      results: matrix,
      v14_gold_reference: v14Ref,
    };
    mkdirSync(resolve(ROOT, 'foundry', 'benchmarks'), { recursive: true });
    writeFileSync(DEFAULT_BENCH_OUT, JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log('BENCH_DRAFT_MTP_OK', JSON.stringify(report));
    return report;
  } finally {
    await lease.release();
  }
}

if (process.argv[1]?.endsWith('bench_draft_mtp.mjs')) {
  await runDraftMtpBenchmark(process.argv);
}
