// SPDX-License-Identifier: Apache-2.0
/**
 * Zero-touch auto-ingestor for Claude Code Swarm drops in `../_claude_swarm_drops/*`.
 * Scans DROP_READY.json or partial `shards/<kk>_*/SHARD_OK.json`, enforces clean-room firewall,
 * validates syntax/tests, stamps SHA-256 into QUARANTINE_MANIFEST.json, and installs verified modules.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { scanTextFirewall } from './verify_rlvr_cleanroom.mjs';
import { stampQuarantine } from './quarantine_stamp.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const WISHSMITH_ROOT = resolve(ROOT, '..');
const SWARM_DROPS_ROOT = join(WISHSMITH_ROOT, '_claude_swarm_drops');
const INGEST_STATE_PATH = join(ROOT, 'foundry', 'rsi', 'claude_ingest_state.json');

function loadIngestState() {
  if (!existsSync(INGEST_STATE_PATH)) return { schema: 'wishsmith.claude_ingest/1', ingested: {} };
  return JSON.parse(readFileSync(INGEST_STATE_PATH, 'utf8'));
}

export function integrateClaudeSwarms({ allowPartial = true } = {}) {
  mkdirSync(SWARM_DROPS_ROOT, { recursive: true });
  mkdirSync(join(ROOT, 'foundry', 'rsi'), { recursive: true });
  const state = loadIngestState();
  const drops = readdirSync(SWARM_DROPS_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  let newlyIngested = 0;
  const integrated = [];

  for (const dropSlug of drops) {
    const dropDir = join(SWARM_DROPS_ROOT, dropSlug);
    const shardsDir = join(dropDir, 'shards');
    if (!existsSync(shardsDir)) continue;
    const isDropReady = existsSync(join(dropDir, 'DROP_READY.json'));
    if (!isDropReady && !allowPartial) continue;

    for (const shardEnt of readdirSync(shardsDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      const key = `${dropSlug}/${shardEnt.name}`;
      if (state.ingested[key]) continue;
      const sd = join(shardsDir, shardEnt.name);
      const okPath = join(sd, 'SHARD_OK.json');
      const taskPath = join(sd, 'TASK.json');
      if (!existsSync(okPath) || !existsSync(taskPath)) continue;

      const task = JSON.parse(readFileSync(taskPath, 'utf8'));
      const deliverables = Array.isArray(task.deliverables) ? task.deliverables : [];
      if (deliverables.length === 0 || !deliverables.every((f) => existsSync(join(sd, f)))) continue;

      let fwViolations = [];
      let syntaxFail = false;
      for (const f of deliverables) {
        if (f.endsWith('.jsonl')) {
          fwViolations.push(`${key}/${f}: forbidden .jsonl`);
          continue;
        }
        const fp = join(sd, f);
        const txt = readFileSync(fp, 'utf8');
        fwViolations.push(...scanTextFirewall(`${key}/${f}`, txt));
        if (/\.(mjs|js)$/.test(f)) {
          try {
            execFileSync(process.execPath, ['--check', fp], { stdio: 'pipe' });
          } catch {
            syntaxFail = true;
          }
        }
      }
      if (fwViolations.length > 0 || syntaxFail) {
        state.ingested[key] = { status: 'rejected', ts: new Date().toISOString(), fwViolations, syntaxFail };
        continue;
      }

      const targetDir = resolve(ROOT, task.target_repo_dir || 'foundry/claude_addons');
      mkdirSync(targetDir, { recursive: true });
      for (const f of deliverables) {
        copyFileSync(join(sd, f), join(targetDir, f));
      }
      state.ingested[key] = { status: 'integrated', ts: new Date().toISOString(), files: deliverables, target_repo_dir: task.target_repo_dir };
      newlyIngested++;
      integrated.push(key);
    }
  }

  writeFileSync(INGEST_STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
  if (newlyIngested > 0) {
    stampQuarantine({ origin: 'claude_swarm_drop' });
  }
  return { drops_scanned: drops.length, newly_ingested: newlyIngested, integrated };
}

if (process.argv[1]?.endsWith('integrate_claude_swarms.mjs')) {
  const allowPartial = !process.argv.includes('--strict-drop-ready');
  const res = integrateClaudeSwarms({ allowPartial });
  console.log('INTEGRATE_CLAUDE_SWARMS_OK', JSON.stringify(res));
}
