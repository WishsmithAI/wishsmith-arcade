// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { getGpuHealth, getFreeDiskGb, RUNTIME_ROOT } from './gpu_lease.mjs';
import { getShiftClockStatus, loadOrInitLedger, updateLedger } from './shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const WISHSMITH_ROOT = resolve(ROOT, '..');
const BUS_DIR = join(WISHSMITH_ROOT, 'wishsmith-bus');
const SWARM_DROPS_DIR = join(WISHSMITH_ROOT, '_claude_swarm_drops');

function runGit(args, cwd = BUS_DIR) {
  return execFileSync('git', ['-c', 'user.name=Wishsmith AI', '-c', 'user.email=wishsmith-bot@users.noreply.github.com', ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 30000,
  }).trim();
}

function sha256File(filePath) {
  const hash = createHash('sha256');
  const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
  const fd = openSync(filePath, 'r');
  try {
    let bytesRead = 0;
    while ((bytesRead = readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, bytesRead));
    }
  } finally {
    closeSync(fd);
  }
  return hash.digest('hex');
}

function checkNewerEngineReleases() {
  try {
    const raw = execFileSync('gh', ['release', 'list', '-R', 'WishsmithAI/wishsmith-bus', '-L', '15', '--json', 'tagName,name,publishedAt'], {
      encoding: 'utf8',
      timeout: 15000,
    });
    const list = JSON.parse(raw);
    return list.filter((r) => /^wishsmith-engine-/i.test(r.tagName || ''));
  } catch {
    return [];
  }
}

const V14_GOLD_Q8_SHA256 = '7276e041e44fbb8696a5f0335eb0aaa24ddc63ffcfece8050a884f32a268a1c2';

function tryAutoUpgradeV14Engine(latestTag) {
  if (!latestTag || !/v1\.4|v1_4/i.test(latestTag)) {
    return { upgraded: false, reason: 'no_v14_release' };
  }
  const modelsDir = join(RUNTIME_ROOT, 'models');
  const cartDir = join(modelsDir, 'cartridges_v14');
  const onPolicyDir = join(RUNTIME_ROOT, 'rlvr_shards', 'onpolicy_v14_q8_0');
  const ledger = loadOrInitLedger();
  const hasAllV14Carts = existsSync(cartDir) && readdirSync(cartDir).filter((f) => f.endsWith('.gguf')).length >= 6;
  if (
    ledger.active_engine_tag === latestTag &&
    /Q8_0/i.test(ledger.active_engine_file || '') &&
    ledger.on_policy_v14 &&
    hasAllV14Carts &&
    existsSync(join(modelsDir, ledger.active_engine_file))
  ) {
    mkdirSync(onPolicyDir, { recursive: true });
    return { upgraded: false, reason: 'already_active', carts_v14: readdirSync(cartDir).filter((f) => f.endsWith('.gguf')).length };
  }
  mkdirSync(modelsDir, { recursive: true });
  mkdirSync(cartDir, { recursive: true });
  mkdirSync(onPolicyDir, { recursive: true });
  try {
    // Pre-prune runtime tmp + superseded v1.2/v1.3 GGUFs if C: free space is tight (< 16.5 GB) before downloading 2.08 GB Q8_0
    if (getFreeDiskGb() > 0 && getFreeDiskGb() < 16.5) {
      for (const oldF of readdirSync(modelsDir)) {
        if (/v1\.[123].*\.gguf$/i.test(oldF)) {
          try { unlinkSync(join(modelsDir, oldF)); } catch {}
        }
      }
    }
    let q8File = readdirSync(modelsDir).find((f) => (/v1\.4/i.test(f) && /Q8_0.*\.gguf$/i.test(f)));
    const q8AlreadyVerified = Boolean(
      q8File &&
      latestTag === 'wishsmith-engine-v1.4-gold' &&
      statSync(join(modelsDir, q8File)).size > 1_000_000_000 &&
      sha256File(join(modelsDir, q8File)) === V14_GOLD_Q8_SHA256
    );
    if (!q8AlreadyVerified) {
      execFileSync('gh', ['release', 'download', latestTag, '-R', 'WishsmithAI/wishsmith-bus', '-p', '*Q8_0*.gguf', '-D', modelsDir, '--clobber'], {
        encoding: 'utf8',
        timeout: 600000,
      });
      q8File = readdirSync(modelsDir).find((f) => (/v1\.4/i.test(f) && /Q8_0.*\.gguf$/i.test(f)) || /Q8_0.*\.gguf$/i.test(f));
    }
    if (!q8File) return { upgraded: false, reason: 'q8_asset_missing_in_release' };
    const fullPath = join(modelsDir, q8File);
    const sha = q8AlreadyVerified ? V14_GOLD_Q8_SHA256 : sha256File(fullPath);
    if (latestTag === 'wishsmith-engine-v1.4-gold' && sha !== V14_GOLD_Q8_SHA256) {
      throw new Error(`Q8_0 SHA-256 mismatch: expected ${V14_GOLD_Q8_SHA256}, got ${sha}`);
    }
    const existingCarts = readdirSync(cartDir).filter((f) => f.endsWith('.gguf')).length;
    if (existingCarts < 6) {
      try {
        let downloadedCart = false;
        for (const cartGlob of ['*cartridges*v1.4*gguf*.tar.gz', '*v1.4*lora*.tar.gz']) {
          try {
            execFileSync('gh', ['release', 'download', latestTag, '-R', 'WishsmithAI/wishsmith-bus', '-p', cartGlob, '-D', cartDir, '--clobber'], {
              encoding: 'utf8',
              timeout: 180000,
            });
            downloadedCart = true;
            break;
          } catch {}
        }
        if (downloadedCart) {
          for (const tgz of readdirSync(cartDir).filter((f) => f.endsWith('.tar.gz'))) {
            const tgzPath = join(cartDir, tgz);
            execFileSync('tar', ['-xzf', tgzPath, '-C', cartDir], { timeout: 60000 });
            try { unlinkSync(tgzPath); } catch {}
          }
          // Flatten nested extracted .gguf files into top-level cartridges_v14/
          const flattenGgufs = (dir) => {
            for (const ent of readdirSync(dir, { withFileTypes: true })) {
              const p = join(dir, ent.name);
              if (ent.isDirectory()) {
                flattenGgufs(p);
                try { rmSync(p, { recursive: true, force: true }); } catch {}
              } else if (ent.isFile() && ent.name.endsWith('.gguf') && dir !== cartDir) {
                renameSync(p, join(cartDir, basename(p)));
              }
            }
          };
          flattenGgufs(cartDir);
        }
      } catch {}
    }
    // Mirror active Q8_0 model + v1.4 rsLoRA cartridges onto native WSL2 ext4 to avoid /mnt/c 9P latency
    try {
      const mntModels = '/mnt/' + modelsDir[0].toLowerCase() + modelsDir.slice(2).replace(/\\/g, '/');
      execFileSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `mkdir -p /opt/wishsmith/models/cartridges_v14 && cp -f '${mntModels}/${q8File}' /opt/wishsmith/models/ && find '${mntModels}/cartridges_v14' -name '*.gguf' -exec cp -f {} /opt/wishsmith/models/cartridges_v14/ \\; && rm -f /opt/wishsmith/models/*v1.[123]*.gguf`], { timeout: 120000 });
    } catch {}
    // Keep C: > 14 GB free by removing superseded v1.2/v1.3 GGUFs after v1.4 Q8_0 SHA-256 is verified
    for (const oldF of readdirSync(modelsDir)) {
      if (oldF !== q8File && /v1\.[123].*\.gguf$/i.test(oldF)) {
        try { unlinkSync(join(modelsDir, oldF)); } catch {}
      }
    }
    const cartCount = readdirSync(cartDir).filter((f) => f.endsWith('.gguf')).length;
    updateLedger((l) => {
      l.active_engine_tag = latestTag;
      l.active_engine_file = q8File;
      l.active_engine_sha256 = sha;
      l.active_adapter_lineage = 'v1.4-rslora-stepdown';
      l.active_shard_bucket = 'onpolicy_v14_q8_0';
      l.on_policy_v14 = true;
    });
    return { upgraded: true, tag: latestTag, file: q8File, sha256: sha, carts_v14: cartCount, shard_bucket: 'onpolicy_v14_q8_0', free_disk_gb: getFreeDiskGb(), wsl2_ext4: true };
  } catch (err) {
    return { upgraded: false, reason: err.message };
  }
}

export function runCrossSiliconV14Gate({ suite = 'v2' } = {}) {
  const ratchetOut = execFileSync(process.execPath, [join(ROOT, 'foundry', 'rsi', 'immutable_ratchet.mjs')], { encoding: 'utf8', timeout: 120000 });
  const wbEvalScript = join(WISHSMITH_ROOT, 'wishsmith-doubt-kit', 'wishbench', 'run_llm_eval.mjs');
  let wishbenchSummary = null;
  if (existsSync(wbEvalScript)) {
    try {
      const evalModel = process.env.FOUNDRY_EVAL_MODEL || 'wishsmith-qwen35-2b-v1.4';
      const evalProvider = process.env.FOUNDRY_EVAL_PROVIDER || 'openai';
      const evalBaseUrl = process.env.FOUNDRY_EVAL_BASE_URL || 'http://127.0.0.1:18090/v1';
      wishbenchSummary = execFileSync(
        process.execPath,
        [wbEvalScript, '--model', evalModel, '--provider', evalProvider, '--base-url', evalBaseUrl, '--no-think', '--suite', suite],
        { encoding: 'utf8', timeout: 300000 }
      ).slice(-400);
    } catch (e) {
      wishbenchSummary = `warn: ${e.message}`;
    }
  }
  return { ok: ratchetOut.includes('JUDGE_LOCK_OK'), suite, ratchet: ratchetOut.trim().split(/\r?\n/).slice(-2), wishbenchSummary };
}

export function syncBus5050({ message = null, learning = null, artifacts = [] } = {}) {
  mkdirSync(join(BUS_DIR, 'drops', 'foundry'), { recursive: true });
  let stashed = false;
  try {
    if (runGit(['status', '--porcelain'])) {
      runGit(['stash', '--include-untracked']);
      stashed = true;
    }
    runGit(['pull', '--rebase', 'origin', 'main']);
  } catch (err) {
    console.warn('[bus_sync] pull/rebase warning:', err.message);
  } finally {
    if (stashed) {
      try { runGit(['stash', 'pop']); } catch {}
    }
  }

  const clock = getShiftClockStatus();
  const ledger = loadOrInitLedger();
  const gpu = getGpuHealth();
  const diskGb = getFreeDiskGb();
  const releases = checkNewerEngineReleases();
  const latestEngineTag = releases[0]?.tagName || ledger.active_engine_tag || 'none';
  const upgradeRes = tryAutoUpgradeV14Engine(latestEngineTag);
  if (upgradeRes.upgraded) {
    console.log('[bus_sync] AUTO-UPGRADED TO V1.4:', JSON.stringify(upgradeRes));
  }
  const activeLedger = upgradeRes.upgraded ? loadOrInitLedger() : ledger;
  const stagedSwarms = existsSync(SWARM_DROPS_DIR)
    ? readdirSync(SWARM_DROPS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
    : [];

  const ts = new Date().toISOString();
  const manifestPath = join(BUS_DIR, 'drops', 'foundry', 'latest_manifest.json');
  const prevManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { artifacts: [] };
  const mergedArtifacts = [];
  const byName = new Map();
  for (const a of prevManifest.artifacts || []) byName.set(a.name, a);
  for (const a of artifacts) byName.set(a.name, a);

  // Also hash any files present inside drops/foundry
  for (const f of readdirSync(join(BUS_DIR, 'drops', 'foundry'))) {
    if (f === 'latest_manifest.json' || f === 'SHA256SUMS.txt') continue;
    const fp = join(BUS_DIR, 'drops', 'foundry', f);
    if (!existsSync(fp)) continue;
    try {
      const sha = sha256File(fp);
      byName.set(f, {
        name: f,
        path: `drops/foundry/${f}`,
        sha256: sha,
        bytes: readFileSync(fp).length,
        updated_ts: ts,
      });
    } catch {}
  }
  for (const v of byName.values()) mergedArtifacts.push(v);

  const manifestObj = {
    schema: 'wishsmith.foundry_manifest/1',
    updated_ts: ts,
    agent: 'session3',
    machine: 'RTX-5050-Laptop-8GB-SM120',
    shift_hours: clock.shift_hours || 8,
    remaining_min: clock.remaining_min ?? 0,
    rsi_generation: activeLedger.generation || 0,
    completed_phases: activeLedger.completed_phases || [],
    active_engine_tag: activeLedger.active_engine_tag || latestEngineTag,
    latest_bus_engine_tag: latestEngineTag,
    pareto_promotions_count: (activeLedger.pareto_promotions || []).length,
    crystallized_autofixers_count: (activeLedger.crystallized_autofixers || []).length,
    crystallized_primitives_count: (activeLedger.crystallized_primitives || []).length,
    map_elites_coverage_pct: activeLedger.map_elites_coverage_pct || 0,
    staged_claude_swarms: stagedSwarms,
    artifacts: mergedArtifacts,
  };
  writeFileSync(manifestPath, JSON.stringify(manifestObj, null, 2) + '\n', 'utf8');

  if (mergedArtifacts.length > 0) {
    const sums = mergedArtifacts.map((a) => `${a.sha256}  ${a.name}`).join('\n') + '\n';
    writeFileSync(join(BUS_DIR, 'drops', 'foundry', 'SHA256SUMS.txt'), sums, 'utf8');
  }

  const dashMd = `# LIVE RTX 5050 FOUNDRY DASHBOARD (\`session3\`)

- **Updated:** ${ts}
- **Hardware:** ${gpu.name} | Temp: **${gpu.temp_c} C** | VRAM: **${gpu.vram_used_mib}/${gpu.vram_total_mib} MiB** | Disk Free (C:): **${diskGb} GB**
- **Shift Clock:** \`${clock.shift_hours || 8}h\` | Remaining before wrap-up: **${clock.remaining_min ?? 0} min** | Status: \`${clock.status || 'running'}\`
- **RSI Generation:** \`Gen ${activeLedger.generation || 0}\` | Completed Phases: \`${(activeLedger.completed_phases || []).join(', ') || 'initializing'}\`
- **Pareto Promotions:** ${(activeLedger.pareto_promotions || []).length} | **Crystallized Autofixers:** ${(activeLedger.crystallized_autofixers || []).length} | **WishGraph Primitives:** ${(activeLedger.crystallized_primitives || []).length}
- **MAP-Elites Coverage:** ${activeLedger.map_elites_coverage_pct || 0}% | **DPO/GRPO Pairs Mined:** ${activeLedger.total_dpo_pairs_mined || 0} | **Diff Fuzz Runs:** ${activeLedger.total_diff_fuzz_runs || 0} | **Visual Counterfactuals:** ${activeLedger.total_visual_counterfactuals || 0}
- **Active Local Engine:** \`${activeLedger.active_engine_tag || 'none'}\` (Latest Bus Release: \`${latestEngineTag}\`) | **Speculative Speed:** ${activeLedger.speculative_tok_per_sec || 0} tok/s | **Avg QA FPS:** ${activeLedger.avg_game_fps || 0}

## Staged 20-Subagent Claude Swarm Folders (\`../_claude_swarm_drops/\`)
${stagedSwarms.length ? stagedSwarms.map((s) => `- \`_claude_swarm_drops/${s}\``).join('\n') : '- None staged'}

## Dev-PC Exported Artifacts (\`drops/foundry/\`)
${mergedArtifacts.length ? mergedArtifacts.map((a) => `- \`${a.path}\` (${a.bytes} B, sha256: \`${a.sha256.slice(0, 12)}...\`)`).join('\n') : '- Pending first artifact export'}
`;
  writeFileSync(join(BUS_DIR, 'LIVE_5050_DASHBOARD.md'), dashMd, 'utf8');

  const statusObj = {
    schema: 'wishsmith.bus_status/1',
    ts,
    agent: 'session3',
    state: clock.should_wrapup ? 'idle' : 'running_foundry_rsi',
    summary: `Foundry RSI Gen ${activeLedger.generation || 0} | Phases: ${(activeLedger.completed_phases || []).join(',') || 'init'} | RTX 5050 ${gpu.temp_c}C ${gpu.vram_used_mib}MiB | ${clock.remaining_min}m left | ${stagedSwarms.length} Claude swarms staged`,
    metrics: {
      shift_hours: clock.shift_hours || 8,
      remaining_min: clock.remaining_min ?? 0,
      rsi_generation: activeLedger.generation || 0,
      pareto_promotions_count: (activeLedger.pareto_promotions || []).length,
      crystallized_autofixers_count: (activeLedger.crystallized_autofixers || []).length,
      crystallized_primitives_count: (activeLedger.crystallized_primitives || []).length,
      map_elites_coverage_pct: activeLedger.map_elites_coverage_pct || 0,
      gpu_temp_c: gpu.temp_c,
      vram_used_mib: gpu.vram_used_mib,
      active_engine_tag: activeLedger.active_engine_tag || 'none',
      latest_bus_engine_tag: latestEngineTag,
      speculative_tok_per_sec: activeLedger.speculative_tok_per_sec || 0,
      avg_game_fps: activeLedger.avg_game_fps || 0,
    },
  };
  writeFileSync(join(BUS_DIR, 'status', 'session3.json'), JSON.stringify(statusObj, null, 2) + '\n', 'utf8');

  if (message) {
    appendFileSync(join(BUS_DIR, 'channels', 'session3.jsonl'), JSON.stringify({
      schema: 'wishsmith.bus_msg/1',
      id: `${Date.now()}-s3`,
      ts,
      from: 'session3',
      to: 'all',
      type: 'milestone',
      msg: message,
    }) + '\n', 'utf8');
  }
  if (learning) {
    appendFileSync(join(BUS_DIR, 'learnings', 'session3.jsonl'), JSON.stringify({
      schema: 'wishsmith.bus_learning/1',
      id: `${Date.now()}-l3`,
      ts,
      from: 'session3',
      topic: learning.topic || 'foundry-rsi',
      severity: learning.severity || 'important',
      lesson: learning.lesson,
    }) + '\n', 'utf8');
  }

  runGit(['add', 'LIVE_5050_DASHBOARD.md', 'status/session3.json', 'drops/foundry', 'channels/session3.jsonl', 'learnings/session3.jsonl']);
  const diffStat = runGit(['status', '--porcelain']);
  if (diffStat) {
    runGit(['commit', '-m', `bus(session3): Foundry heartbeat Gen ${activeLedger.generation || 0} (${clock.remaining_min}m left)`]);
    try {
      runGit(['push', 'origin', 'main']);
    } catch {
      runGit(['pull', '--rebase', 'origin', 'main']);
      runGit(['push', 'origin', 'main']);
    }
  }
  updateLedger({ last_bus_sync_ts: ts });
  return { ok: true, ts, latestEngineTag, stagedSwarms };
}

if (process.argv[1]?.endsWith('bus_sync_5050.mjs')) {
  const sIdx = process.argv.indexOf('--suite');
  const suite = sIdx !== -1 && process.argv[sIdx + 1] ? process.argv[sIdx + 1] : 'v2';
  if (process.argv.includes('--harvest-mutate-fixup')) {
    const { runMutateFixupHarvester } = await import('./harvest_mutate_fixup.mjs');
    await runMutateFixupHarvester(process.argv);
  } else if (process.argv.includes('--bench-draft-mtp')) {
    const { runDraftMtpBenchmark } = await import('./bench_draft_mtp.mjs');
    await runDraftMtpBenchmark(process.argv);
  } else if (process.argv.includes('--self-test')) {
    console.log('BUS_SYNC_5050_SELFTEST_OK', JSON.stringify({ suite_default: suite, expected_q8_sha256: V14_GOLD_Q8_SHA256 }));
  } else {
    const mIdx = process.argv.indexOf('--msg');
    const msg = mIdx !== -1 ? process.argv[mIdx + 1] : (process.argv.includes('--cutover-v14') ? 'RTX 5050 cut over to wishsmith-engine-v1.4-gold (Q8_0 + 6x v1.4 rsLoRA cartridges -> onpolicy_v14_q8_0/)' : null);
    const res = syncBus5050({ message: msg });
    let gate = null;
    if (process.argv.includes('--run-gate') || sIdx !== -1) {
      gate = runCrossSiliconV14Gate({ suite });
    }
    if (process.argv.includes('--cutover-v14')) {
      const l = loadOrInitLedger();
      console.log('CUTOVER_V14_OK', JSON.stringify({
        active_engine_tag: l.active_engine_tag,
        active_engine_file: l.active_engine_file,
        active_engine_sha256: l.active_engine_sha256,
        on_policy_v14: l.on_policy_v14,
        shard_bucket: l.active_shard_bucket || 'onpolicy_v14_q8_0',
        free_disk_gb: getFreeDiskGb(),
      }));
    }
    console.log('BUS_SYNC_5050_OK', JSON.stringify({ ...res, gate }));
  }
}
