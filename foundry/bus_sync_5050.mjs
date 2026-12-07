// SPDX-License-Identifier: Apache-2.0
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { getGpuHealth, getFreeDiskGb, RUNTIME_ROOT } from './gpu_lease.mjs';
import { getShiftClockStatus, loadOrInitLedger, updateLedger } from './shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const WISHSMITH_ROOT = resolve(ROOT, '..');
const BUS_DIR = join(WISHSMITH_ROOT, 'wishsmith-bus');
const SWARM_DROPS_DIR = join(WISHSMITH_ROOT, '_claude_swarm_drops');

function runGit(args, cwd = BUS_DIR) {
  return execFileSync('git', ['-c', 'user.name=Wishsmith AI', '-c', 'user.email=wishsmithAI@gmail.com', ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 30000,
  }).trim();
}

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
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

function tryAutoUpgradeV14Engine(latestTag) {
  if (!latestTag || !/v1\.4|v1_4/i.test(latestTag)) {
    return { upgraded: false, reason: 'no_v14_release' };
  }
  const ledger = loadOrInitLedger();
  if (ledger.active_engine_tag === latestTag && /Q8_0/i.test(ledger.active_engine_file || '') && ledger.on_policy_v14) {
    return { upgraded: false, reason: 'already_active' };
  }
  const modelsDir = join(RUNTIME_ROOT, 'models');
  const cartDir = join(modelsDir, 'cartridges_v14');
  mkdirSync(modelsDir, { recursive: true });
  mkdirSync(cartDir, { recursive: true });
  try {
    execFileSync('gh', ['release', 'download', latestTag, '-R', 'WishsmithAI/wishsmith-bus', '-p', '*Q8_0*.gguf', '-D', modelsDir, '--clobber'], {
      encoding: 'utf8',
      timeout: 600000,
    });
    const q8File = readdirSync(modelsDir).find((f) => (/v1\.4/i.test(f) && /Q8_0.*\.gguf$/i.test(f)) || /Q8_0.*\.gguf$/i.test(f));
    if (!q8File) return { upgraded: false, reason: 'q8_asset_missing_in_release' };
    try {
      execFileSync('gh', ['release', 'download', latestTag, '-R', 'WishsmithAI/wishsmith-bus', '-p', '*v1.4*lora*.tar.gz', '-D', cartDir, '--clobber'], {
        encoding: 'utf8',
        timeout: 180000,
      });
      for (const tgz of readdirSync(cartDir).filter((f) => f.endsWith('.tar.gz'))) {
        execFileSync('tar', ['-xzf', join(cartDir, tgz), '-C', cartDir], { timeout: 60000 });
      }
    } catch {}
    // Mirror active Q8_0 model + v1.4 rsLoRA cartridges onto native WSL2 ext4 to avoid /mnt/c 9P latency
    try {
      const mntModels = '/mnt/' + modelsDir[0].toLowerCase() + modelsDir.slice(2).replace(/\\/g, '/');
      execFileSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `mkdir -p /opt/wishsmith/models/cartridges_v14 && cp -f '${mntModels}/${q8File}' /opt/wishsmith/models/ && find '${mntModels}/cartridges_v14' -name '*.gguf' -exec cp -f {} /opt/wishsmith/models/cartridges_v14/ \\;`], { timeout: 120000 });
    } catch {}
    const fullPath = join(modelsDir, q8File);
    const sha = sha256File(fullPath);
    updateLedger((l) => {
      l.active_engine_tag = latestTag;
      l.active_engine_file = q8File;
      l.active_engine_sha256 = sha;
      l.active_adapter_lineage = 'v1.4-rslora';
      l.on_policy_v14 = true;
    });
    return { upgraded: true, tag: latestTag, file: q8File, sha256: sha, wsl2_ext4: true };
  } catch (err) {
    return { upgraded: false, reason: err.message };
  }
}

export function runCrossSiliconV14Gate() {
  const ratchetOut = execFileSync(process.execPath, [join(ROOT, 'foundry', 'rsi', 'immutable_ratchet.mjs')], { encoding: 'utf8', timeout: 120000 });
  const wbEvalScript = join(WISHSMITH_ROOT, 'wishsmith-doubt-kit', 'wishbench', 'run_llm_eval.mjs');
  let wishbenchSummary = null;
  if (existsSync(wbEvalScript)) {
    try {
      wishbenchSummary = execFileSync(process.execPath, [wbEvalScript, '--version', 'v2', '--limit', '21'], { encoding: 'utf8', timeout: 300000 }).slice(-400);
    } catch (e) {
      wishbenchSummary = `warn: ${e.message}`;
    }
  }
  return { ok: ratchetOut.includes('JUDGE_LOCK_OK'), ratchet: ratchetOut.trim().split(/\r?\n/).slice(-2), wishbenchSummary };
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
  const mIdx = process.argv.indexOf('--msg');
  const msg = mIdx !== -1 ? process.argv[mIdx + 1] : null;
  const res = syncBus5050({ message: msg });
  console.log('BUS_SYNC_5050_OK', JSON.stringify(res));
}
