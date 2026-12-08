// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Zero-touch auto-ingestor for Claude Code Swarm drops in `../_claude_swarm_drops/*`.
 * Scans DROP_READY.json or partial shards (SHARD_OK.json), enforces clean-room firewall,
 * validates syntax/tests, stamps SHA-256 into QUARANTINE_MANIFEST.json, and installs verified modules.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scanTextFirewall } from './verify_rlvr_cleanroom.mjs';
import { stampQuarantine } from './quarantine_stamp.mjs';
import { validateGdScriptAgainstClassDb } from './doubt_v2/classdb_oracle_441.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const WISHSMITH_ROOT = resolve(ROOT, '..');
const SWARM_DROPS_ROOT = join(WISHSMITH_ROOT, '_claude_swarm_drops');
const INGEST_STATE_PATH = join(ROOT, 'foundry', 'rsi', 'claude_ingest_state.json');
const GODOT_441 = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';

function loadIngestState() {
  if (!existsSync(INGEST_STATE_PATH)) return { schema: 'wishsmith.claude_ingest/1', ingested: {} };
  return JSON.parse(readFileSync(INGEST_STATE_PATH, 'utf8'));
}

function hasValidSpdxHeader(txt) {
  const head = txt.split(/\r?\n/).slice(0, 5).join('\n');
  return /SPDX-License-Identifier:\s*(Apache-2\.0|MIT)/i.test(head);
}

function runGodotCheckOnly(scriptText) {
  if (!existsSync(GODOT_441)) return { ok: true, skipped: true, reason: 'Godot binary missing' };
  const dir = mkdtempSync(join(tmpdir(), 'ws-gd-gate-'));
  try {
    writeFileSync(join(dir, 'project.godot'), 'config_version=5\n\n[application]\nconfig/name="SwarmGateCheck"\n', 'utf8');
    writeFileSync(join(dir, 'check_target.gd'), scriptText, 'utf8');
    const r = spawnSync(GODOT_441, ['--headless', '--path', dir, '--quit', '--check-only', '--script', 'res://check_target.gd'], {
      encoding: 'utf8',
      timeout: 20000,
    });
    const combined = `${r.stdout || ''}\n${r.stderr || ''}`;
    const hasScriptErr = /SCRIPT ERROR|Parse Error|Compile Error|ERROR:/i.test(combined);
    return { ok: r.status === 0 && !hasScriptErr, status: r.status, output: combined.slice(0, 400) };
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

export async function verifyAutofixerShard(sd, deliverables) {
  const fixerFile = deliverables.find((f) => f.endsWith('.mjs') && !f.startsWith('test_'));
  const brokenPath = join(sd, 'broken.gd');
  const healedPath = join(sd, 'healed.gd');
  if (!existsSync(brokenPath)) {
    return { ok: false, reason: 'Autofixer shard missing broken.gd Godot fixture' };
  }
  const brokenText = readFileSync(brokenPath, 'utf8');
  let healedText = existsSync(healedPath) ? readFileSync(healedPath, 'utf8') : null;

  if (fixerFile) {
    const mod = await import(pathToFileURL(join(sd, fixerFile)).href + `?t=${Date.now()}`);
    const fixerFn = Object.values(mod).find((v) => typeof v === 'function');
    if (!fixerFn) return { ok: false, reason: `Autofixer ${fixerFile} exports no fixer function` };
    const fxRes = fixerFn(brokenText);
    const fxOut = typeof fxRes === 'string' ? fxRes : (fxRes?.text ?? fxRes?.fixedText ?? null);
    if (!fxOut || !fxRes?.changed || fxOut === brokenText) {
      return { ok: false, reason: `Autofixer ${fixerFile} failed to heal broken.gd (changed=${Boolean(fxRes?.changed)})` };
    }
    if (!healedText) healedText = fxOut;
  }
  if (!healedText || healedText === brokenText) {
    return { ok: false, reason: 'Autofixer healed.gd empty or unchanged from broken.gd' };
  }

  const brokenClassDb = validateGdScriptAgainstClassDb(brokenText);
  const healedClassDb = validateGdScriptAgainstClassDb(healedText);
  if (!healedClassDb.ok) {
    return { ok: false, reason: `ClassDB oracle rejected healed.gd: ${JSON.stringify(healedClassDb)}` };
  }
  const brokenGd = runGodotCheckOnly(brokenText);
  const healedGd = runGodotCheckOnly(healedText);
  if (!healedGd.ok) {
    return { ok: false, reason: `Godot 4.4.1 --check-only rejected healed.gd: ${healedGd.output}` };
  }
  if (brokenClassDb.ok && brokenGd.ok) {
    return { ok: false, reason: 'broken.gd passed both ClassDB and Godot check-only without needing repair' };
  }
  return { ok: true, brokenCaughtBy: !brokenClassDb.ok ? 'classdb_oracle' : 'godot_check_only', healedGd };
}

export async function verifyAndIntegrateShard({ dropSlug, shardDir, key, allowMissingUnitTest = false }) {
  const okPath = join(shardDir, 'SHARD_OK.json');
  const taskPath = join(shardDir, 'TASK.json');
  if (!existsSync(okPath) || !existsSync(taskPath)) return { action: 'skip' };

  const task = JSON.parse(readFileSync(taskPath, 'utf8'));
  const deliverables = Array.isArray(task.deliverables) ? task.deliverables : [];
  if (deliverables.length === 0 || !deliverables.every((f) => existsSync(join(shardDir, f)))) {
    return { action: 'skip' };
  }

  const fwViolations = [];
  const execErrors = [];
  const testFiles = [];

  for (const f of deliverables) {
    if (f.endsWith('.jsonl')) {
      fwViolations.push(key + '/' + f + ': forbidden .jsonl');
      continue;
    }
    const fp = join(shardDir, f);
    const txt = readFileSync(fp, 'utf8');
    if (/\.(mjs|js|gd|gdshader)$/i.test(f) && !hasValidSpdxHeader(txt)) {
      fwViolations.push(key + '/' + f + ': missing SPDX Apache-2.0/MIT header');
    }
    fwViolations.push(...scanTextFirewall(key + '/' + f, txt));
    if (/\.(mjs|js)$/.test(f)) {
      try {
        execFileSync(process.execPath, ['--check', fp], { stdio: 'pipe' });
      } catch (e) {
        execErrors.push(`${f} syntax failed: ${e.message}`);
      }
      if (/^test_.*\.mjs$/i.test(f)) testFiles.push(f);
    }
  }

  if (!allowMissingUnitTest && testFiles.length === 0) {
    execErrors.push('Missing executable test_*.mjs deliverable');
  }
  for (const tf of testFiles) {
    try {
      execFileSync(process.execPath, [join(shardDir, tf)], { cwd: shardDir, stdio: 'pipe', timeout: 15000 });
    } catch (e) {
      execErrors.push(`${tf} execution failed: ${(e.stderr?.toString() || e.message).slice(0, 300)}`);
    }
  }

  const isAutofixer = String(task.target_repo_dir || '').includes('autofixers') || Boolean(task.require_godot_fixture);
  let autofixerAudit = null;
  if (isAutofixer && fwViolations.length === 0 && execErrors.length === 0) {
    autofixerAudit = await verifyAutofixerShard(shardDir, deliverables);
    if (!autofixerAudit.ok) {
      execErrors.push(`Autofixer Godot/ClassDB gate failed: ${autofixerAudit.reason}`);
    }
  }

  if (fwViolations.length > 0 || execErrors.length > 0) {
    return { action: 'rejected', fwViolations, execErrors };
  }

  const targetDir = resolve(ROOT, task.target_repo_dir || 'foundry/claude_addons');
  mkdirSync(targetDir, { recursive: true });
  for (const f of deliverables) {
    copyFileSync(join(shardDir, f), join(targetDir, f));
  }
  return {
    action: 'integrated',
    record: {
      status: 'integrated',
      ts: new Date().toISOString(),
      files: deliverables,
      tests_executed: testFiles,
      autofixer_godot_gate: autofixerAudit,
      target_repo_dir: task.target_repo_dir,
    },
  };
}

export async function integrateClaudeSwarms({ allowPartial = true } = {}) {
  mkdirSync(SWARM_DROPS_ROOT, { recursive: true });
  mkdirSync(join(ROOT, 'foundry', 'rsi'), { recursive: true });
  const state = loadIngestState();
  const drops = readdirSync(SWARM_DROPS_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  let newlyIngested = 0;
  let rejected = 0;
  const integrated = [];

  for (const dropSlug of drops) {
    const dropDir = join(SWARM_DROPS_ROOT, dropSlug);
    const shardsDir = join(dropDir, 'shards');
    if (!existsSync(shardsDir)) continue;
    const isDropReady = existsSync(join(dropDir, 'DROP_READY.json'));
    if (!isDropReady && !allowPartial) continue;

    for (const shardEnt of readdirSync(shardsDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      const key = dropSlug + '/' + shardEnt.name;
      if (state.ingested[key]) continue;
      const sd = join(shardsDir, shardEnt.name);
      const outcome = await verifyAndIntegrateShard({ dropSlug, shardDir: sd, key });
      if (outcome.action === 'skip') continue;
      if (outcome.action === 'rejected') {
        state.ingested[key] = { status: 'rejected', ts: new Date().toISOString(), fwViolations: outcome.fwViolations, execErrors: outcome.execErrors };
        rejected++;
        continue;
      }
      state.ingested[key] = outcome.record;
      newlyIngested++;
      integrated.push(key);
    }
  }

  writeFileSync(INGEST_STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
  if (newlyIngested > 0) {
    stampQuarantine({ origin: 'claude_swarm_drop' });
  }
  return { drops_scanned: drops.length, newly_ingested: newlyIngested, rejected, integrated };
}

export async function runSwarmGateSelfTest() {
  const tmpBase = mkdtempSync(join(tmpdir(), 'ws-swarm-selftest-'));
  try {
    const badShard = join(tmpBase, '01_bad_fixer');
    mkdirSync(badShard, { recursive: true });
    writeFileSync(join(badShard, 'TASK.json'), JSON.stringify({
      shard_id: '01_bad_fixer',
      target_repo_dir: 'foundry/doubt_v2/autofixers',
      deliverables: ['fix_fake.mjs', 'test_fix_fake.mjs'],
      require_godot_fixture: true,
    }), 'utf8');
    writeFileSync(join(badShard, 'SHARD_OK.json'), '{"ok":true}\n', 'utf8');
    writeFileSync(join(badShard, 'fix_fake.mjs'), '// SPDX-License-Identifier: Apache-2.0\nexport function fixFake(t){ return { changed: false, text: t }; }\n', 'utf8');
    writeFileSync(join(badShard, 'test_fix_fake.mjs'), '// SPDX-License-Identifier: Apache-2.0\nconsole.log("fake ok");\n', 'utf8');
    writeFileSync(join(badShard, 'broken.gd'), 'extends Spatial\nfunc _ready():\n\tpass\n', 'utf8');

    const badRes = await verifyAndIntegrateShard({ dropSlug: 'selftest', shardDir: badShard, key: 'selftest/01_bad_fixer' });
    if (badRes.action !== 'rejected') {
      throw new Error(`Expected unverified fixer rejection, got: ${JSON.stringify(badRes)}`);
    }

    const goodShard = join(tmpBase, '02_good_fixer');
    const outTmpTarget = join(tmpBase, 'target_out');
    mkdirSync(goodShard, { recursive: true });
    writeFileSync(join(goodShard, 'TASK.json'), JSON.stringify({
      shard_id: '02_good_fixer',
      target_repo_dir: outTmpTarget,
      deliverables: ['fix_spatial_selftest.mjs', 'test_fix_spatial_selftest.mjs'],
      require_godot_fixture: true,
    }), 'utf8');
    writeFileSync(join(goodShard, 'SHARD_OK.json'), '{"ok":true}\n', 'utf8');
    writeFileSync(join(goodShard, 'fix_spatial_selftest.mjs'), '// SPDX-License-Identifier: Apache-2.0\nexport function fixSpatial(t){ const n=t.replace(/^extends\\s+Spatial\\b/m,"extends Node3D"); return { changed: n!==t, text: n }; }\n', 'utf8');
    writeFileSync(join(goodShard, 'test_fix_spatial_selftest.mjs'), '// SPDX-License-Identifier: Apache-2.0\nimport { fixSpatial } from "./fix_spatial_selftest.mjs"; const r=fixSpatial("extends Spatial\\n"); if(!r.changed || !r.text.includes("Node3D")) process.exit(1);\n', 'utf8');
    writeFileSync(join(goodShard, 'broken.gd'), '# SPDX-License-Identifier: Apache-2.0\nextends Spatial\nfunc _ready() -> void:\n\tpass\n', 'utf8');
    writeFileSync(join(goodShard, 'healed.gd'), '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\nfunc _ready() -> void:\n\tpass\n', 'utf8');

    const goodRes = await verifyAndIntegrateShard({ dropSlug: 'selftest', shardDir: goodShard, key: 'selftest/02_good_fixer' });
    if (goodRes.action !== 'integrated' || !goodRes.record?.autofixer_godot_gate?.ok) {
      throw new Error(`Expected verified fixer acceptance, got: ${JSON.stringify(goodRes)}`);
    }
    return {
      ok: true,
      rejectedBadFixer: badRes.execErrors,
      acceptedGoodFixer: goodRes.record.autofixer_godot_gate,
    };
  } finally {
    try { rmSync(tmpBase, { recursive: true, force: true }); } catch {}
  }
}

if (process.argv[1]?.endsWith('integrate_claude_swarms.mjs')) {
  if (process.argv.includes('--self-test')) {
    const st = await runSwarmGateSelfTest();
    console.log('SWARM_GATE_SELFTEST_OK', JSON.stringify(st));
    process.exit(0);
  }
  const allowPartial = !process.argv.includes('--strict-drop-ready');
  const res = await integrateClaudeSwarms({ allowPartial });
  console.log('INTEGRATE_CLAUDE_SWARMS_OK', JSON.stringify(res));
}
