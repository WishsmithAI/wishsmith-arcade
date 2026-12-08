// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Clean-Room AST-Aliased Submodular Coreset Curator (`foundry/curate_tr03_tr05_coreset.mjs`)
 * - Applies `CLEANROOM_ALIAS_VOCABULARIES` across all TR-03 / TR-05 counterfactual rows
 * - Implements `jmschrei/apricot@962f597a57fcb880a3b19befa7a3eebccc6b5228` (`MIT`)
 *   CELF accelerated lazy-greedy submodular optimization (`FacilityLocation` + `FeatureBased` sqrt gain)
 *   to select `300` high-entropy rows per track (`600` total)
 * - Re-verifies 100% of selected `mutated_files` and `chosen_files` in `/dev/shm` headless Godot 4.4.1
 *   (`--fixed-fps 60`, `orphan_delta === 0`) + Stage 0.5 Datalog + `0/281` decontamination against
 *   `SHA256SUMS_BENCH_LOCK.txt` (`441f2c4eb10290b7f05f12265401d63de8cc4a06d6515ee06f0adfb385589628`)
 * - Exports `tr03_tr05_coreset300_aliased.jsonl.zst` + `.sha256` to `_foundry_runtime/gcs_outbox/shards/`.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdCompressSync } from 'node:zlib';
import { registerChildPid, killTrackedPid } from './child_pids.mjs';
import { getFreeDiskGb, RUNTIME_ROOT } from './gpu_lease.mjs';
import { CLEANROOM_ALIAS_VOCABULARIES, aliasCounterfactualRow } from './diversify_tr03_tr05_ast_aliases.mjs';
import { auditThreeShapeDeadWiring } from '../../wishsmith-doubt-kit/doubt-kit/formal/ascent_datalog_deadwire_gate.mjs';
import { checkThirdPartyBrandTokens } from '../../wishsmith-forge/validators/spdx_gate_19.mjs';
import {
  V14_GOLD_CANONICAL_HASHES,
  assertCleanroomGeneratorRow,
  buildPhysPatchBench100Descriptor,
  freezeBenchmarkVaultLock,
  sha256Hex,
} from '../../wishsmith-forge/validators/scientific_paper_vault.mjs';
import {
  loadLockedEvalBenchmarks,
  runThreeTierDecontamination,
} from '../../wishsmith-forge/validators/three_tier_decontamination.mjs';

const SHARDS_IN_DIR = join(RUNTIME_ROOT, 'paper_shards_tr03_tr05');
const GCS_OUTBOX_SHARDS = join(RUNTIME_ROOT, 'gcs_outbox', 'shards');
const WSL2_GODOT_BIN = '/opt/wishsmith/godot/Godot_v4.4.1-stable_linux.x86_64';
const SHM_DAEMON_DIR = '/dev/shm/ws_coreset_godot_daemon';
const BENCH_LOCK_CANONICAL_SHA = '441f2c4eb10290b7f05f12265401d63de8cc4a06d6515ee06f0adfb385589628';

const DAEMON_GD_SCRIPT = `extends SceneTree

const SHM_ROOT := "${SHM_DAEMON_DIR}"
const PORT := 18162

var _server: TCPServer = TCPServer.new()
var _peers: Array[StreamPeerTCP] = []
var _buffers: Array[String] = []
var _run_idx: int = 0

func _init() -> void:
\tvar err := _server.listen(PORT, "*")
\tif err != OK:
\t\tpush_error("TCPServer listen failed: " + str(err))
\t\tquit(2)
\t\treturn
\tprint("GODOT_CORESET_READY_18162")

func _process(_delta: float) -> bool:
\twhile _server.is_connection_available():
\t\tvar p := _server.take_connection()
\t\tif p != null:
\t\t\t_peers.append(p)
\t\t\t_buffers.append("")

\tvar i := _peers.size() - 1
\twhile i >= 0:
\t\tvar p := _peers[i]
\t\tp.poll()
\t\tvar st := p.get_status()
\t\tif st == StreamPeerTCP.STATUS_ERROR or st == StreamPeerTCP.STATUS_NONE:
\t\t\t_peers.remove_at(i)
\t\t\t_buffers.remove_at(i)
\t\t\ti -= 1
\t\t\tcontinue
\t\tvar avail := p.get_available_bytes()
\t\tif avail > 0:
\t\t\tvar chunk := p.get_utf8_string(avail)
\t\t\t_buffers[i] += chunk
\t\t\tvar nl := _buffers[i].find("\\n")
\t\t\twhile nl != -1:
\t\t\t\tvar line := _buffers[i].substr(0, nl).strip_edges()
\t\t\t\t_buffers[i] = _buffers[i].substr(nl + 1)
\t\t\t\tif line != "":
\t\t\t\t\tvar resp := _handle_request(line)
\t\t\t\t\tp.put_data((JSON.stringify(resp) + "\\n").to_utf8_buffer())
\t\t\t\tnl = _buffers[i].find("\\n")
\t\ti -= 1
\treturn false

func _handle_request(line: String) -> Dictionary:
\tvar parsed = JSON.parse_string(line)
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn {"ok": false, "boot_ok": false, "err": "bad_json", "orphan_node_count": -1}
\tif str(parsed.get("cmd", "")) == "quit":
\t\tquit(0)
\t\treturn {"ok": true}

\t_run_idx += 1
\tvar run_dir := "res://runs/r_" + str(_run_idx)
\tvar files: Dictionary = parsed.get("files", {})
\tvar abs_run := SHM_ROOT + "/runs/r_" + str(_run_idx)
\tDirAccess.make_dir_recursive_absolute(abs_run + "/scripts")
\tDirAccess.make_dir_recursive_absolute(abs_run + "/scenes")
\tDirAccess.make_dir_recursive_absolute(abs_run + "/data")

\tvar gd_paths: Array[String] = []
\tvar tscn_paths: Array[String] = []
\tfor rel_path in files.keys():
\t\tvar rel := str(rel_path)
\t\tvar body := str(files[rel_path])
\t\tif rel.ends_with(".tscn"):
\t\t\tbody = body.replace("res://scripts/", run_dir + "/scripts/")
\t\t\tbody = body.replace("res://data/", run_dir + "/data/")
\t\t\ttscn_paths.append(run_dir + "/" + rel)
\t\telif rel.ends_with(".gd"):
\t\t\tgd_paths.append(run_dir + "/" + rel)
\t\tvar out_f := FileAccess.open(abs_run + "/" + rel, FileAccess.WRITE)
\t\tif out_f != null:
\t\t\tout_f.store_string(body)
\t\t\tout_f.close()

\tvar o_before := int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
\tvar boot_ok := true
\tvar err_msg := ""
\tfor gp in gd_paths:
\t\tvar src := FileAccess.get_file_as_string(gp)
\t\tvar scr := GDScript.new()
\t\tscr.source_code = src
\t\tvar e := scr.reload(false)
\t\tif e != OK:
\t\t\tboot_ok = false
\t\t\terr_msg = "gd_reload:" + str(e)
\t\t\tbreak

\tif boot_ok:
\t\tfor tp in tscn_paths:
\t\t\tvar packed = ResourceLoader.load(tp, "PackedScene", ResourceLoader.CACHE_MODE_IGNORE)
\t\t\tif packed == null or not (packed is PackedScene):
\t\t\t\tboot_ok = false
\t\t\t\terr_msg = "tscn_load_fail"
\t\t\t\tbreak
\t\t\tvar inst = packed.instantiate()
\t\t\tif inst == null:
\t\t\t\tboot_ok = false
\t\t\t\terr_msg = "tscn_instantiate_fail"
\t\t\t\tbreak
\t\t\tif inst is Node:
\t\t\t\tget_root().add_child(inst)
\t\t\t\tget_root().remove_child(inst)
\t\t\t\tinst.free()

\tfor rel_path in files.keys():
\t\tDirAccess.remove_absolute(abs_run + "/" + str(rel_path))
\tDirAccess.remove_absolute(abs_run + "/scripts")
\tDirAccess.remove_absolute(abs_run + "/scenes")
\tDirAccess.remove_absolute(abs_run + "/data")
\tDirAccess.remove_absolute(abs_run)

\tvar o_after := int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
\tvar orphan_delta := o_after - o_before
\tif orphan_delta != 0:
\t\tboot_ok = false
\t\terr_msg = "orphans=" + str(orphan_delta)

\treturn {"ok": boot_ok, "boot_ok": boot_ok, "orphan_node_count": orphan_delta, "err": err_msg}
`;

class CoresetGodotClient {
  constructor({ recycleEvery = 200, port = 18162 } = {}) {
    this.recycleEvery = recycleEvery;
    this.port = port;
    this.proc = null;
    this.runCount = 0;
    this.recycles = 0;
  }

  async ensureStarted() {
    if (this.proc && this.proc.exitCode === null && this.runCount < this.recycleEvery) return;
    if (this.proc || this.runCount >= this.recycleEvery) {
      await this.recycle();
      return;
    }
    await this._spawnFresh();
  }

  async _spawnFresh() {
    const setupB64 = Buffer.from([
      `rm -rf '${SHM_DAEMON_DIR}/runs' && mkdir -p '${SHM_DAEMON_DIR}/runs'`,
      `cat > '${SHM_DAEMON_DIR}/project.godot' << 'EOF'`,
      'config_version=5',
      '',
      '[application]',
      'config/name="WsCoresetVerify"',
      'EOF',
      `cat > '${SHM_DAEMON_DIR}/daemon_coreset.gd' << 'EOF'`,
      DAEMON_GD_SCRIPT,
      'EOF',
    ].join('\n'), 'utf8').toString('base64');

    const wslScript = [
      `pkill -9 -f '[d]aemon_coreset.gd' || true`,
      `echo '${setupB64}' | base64 -d | bash -s`,
      `exec '${WSL2_GODOT_BIN}' --headless --audio-driver Dummy --fixed-fps 60 --path '${SHM_DAEMON_DIR}' --script res://daemon_coreset.gd </dev/null`,
    ].join('\n') + '\n';

    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        let logs = '';
        let ready = false;
        this.proc = spawn('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-s'], { stdio: ['pipe', 'pipe', 'pipe'] });
        this.proc.stdin.end(wslScript);
        registerChildPid(this.proc.pid, 'wsl-coreset-godot', 600_000);
        this.proc.stdout?.on('data', (d) => {
          const s = d.toString();
          logs = (logs + s).slice(-4000);
          if (s.includes('GODOT_CORESET_READY_18162')) ready = true;
        });
        this.proc.stderr?.on('data', (d) => { logs = (logs + d.toString()).slice(-4000); });

        const deadline = Date.now() + 45_000;
        while (!ready && Date.now() < deadline) {
          if (this.proc.exitCode !== null) throw new Error(`Godot exited ${this.proc.exitCode}: ${logs}`);
          await new Promise((r) => setTimeout(r, 150));
        }
        if (!ready) throw new Error(`Godot start timeout: ${logs}`);
        this.runCount = 0;
        return;
      } catch (err) {
        await this.stop();
        if (attempt === 4) throw err;
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
  }

  _send(obj, timeoutMs = 45_000) {
    return new Promise((resolvePromise, rejectPromise) => {
      const sock = net.createConnection({ host: '127.0.0.1', port: this.port });
      let acc = '';
      let done = false;
      const t = setTimeout(() => {
        if (!done) { done = true; sock.destroy(); rejectPromise(new Error('GODOT_CORESET_TIMEOUT')); }
      }, timeoutMs);
      sock.on('connect', () => sock.write(JSON.stringify(obj) + '\n'));
      sock.on('data', (c) => {
        acc += c.toString('utf8');
        const nl = acc.indexOf('\n');
        if (nl !== -1 && !done) {
          done = true; clearTimeout(t); sock.destroy();
          resolvePromise(JSON.parse(acc.slice(0, nl)));
        }
      });
      sock.on('error', (e) => { if (!done) { done = true; clearTimeout(t); rejectPromise(e); } });
    });
  }

  async verifyProject(files) {
    await this.ensureStarted();
    this.runCount++;
    let resp = null;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        resp = await this._send({ id: this.runCount, files });
        break;
      } catch (err) {
        if (attempt === 5) { await this.recycle(); throw err; }
        await new Promise((r) => setTimeout(r, 200 * attempt));
      }
    }
    if (this.runCount >= this.recycleEvery) await this.recycle();
    return resp;
  }

  async recycle() {
    this.recycles++;
    await this.stop();
    await this._spawnFresh();
  }

  async stop() {
    if (this.proc && this.proc.exitCode === null) {
      try { await this._send({ cmd: 'quit' }, 2500); } catch {}
      const until = Date.now() + 2000;
      while (this.proc.exitCode === null && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
    }
    const alive = Boolean(this.proc && this.proc.exitCode === null);
    if (this.proc?.pid && alive) { try { await killTrackedPid(this.proc.pid); } catch {} }
    this.proc = null;
    if (alive) {
      try { spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `pkill -9 -f '[d]aemon_coreset.gd' || true`], { timeout: 10_000 }); } catch {}
    }
  }
}

export function extractAliasedDatalogFacts(files) {
  try {
    const bp = JSON.parse(files['data/sector_blueprint.json']);
    const sectors = Array.isArray(bp?.sectors) ? bp.sectors : [];
    if (!sectors.length) return null;
    return {
      room: sectors.map((s) => [s.id]),
      start_room: [[sectors[0].id]],
      portal: sectors.filter((s) => s.nav_linked_to).map((s) => [s.id, s.nav_linked_to]),
    };
  } catch {
    return null;
  }
}

function shannonTokenEntropy(text) {
  const toks = String(text || '').toLowerCase().match(/[a-z0-9_]{2,}/g) || [];
  if (toks.length === 0) return 0;
  const counts = new Map();
  for (const t of toks) counts.set(t, (counts.get(t) || 0) + 1);
  let h = 0;
  for (const c of counts.values()) {
    const p = c / toks.length;
    h -= p * Math.log2(p);
  }
  return h;
}

function featurizeRow(row, dim = 192) {
  const vec = new Float64Array(dim);
  const tokens = [
    row.mutation_operator,
    row.alias_domain_id,
    row.heal_source,
    ...(row.stage2_receipt?.deadwire_violations || []),
    ...(String(row.chosen_files?.['scenes/main.tscn'] || '').match(/[a-zA-Z0-9_]{3,}/g) || []),
    ...(String(row.chosen_files?.['scripts/controller.gd'] || '').match(/[a-zA-Z0-9_]{3,}/g) || []),
    ...(String(row.kinematic_4d_trace || '').match(/[a-zA-Z0-9_.=-]{2,}/g) || []),
  ];
  for (const tok of tokens) {
    let h = 2166136261;
    const s = String(tok);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    vec[h % dim] += 1;
  }
  const ent = shannonTokenEntropy(JSON.stringify(row.chosen_files));
  vec[0] += ent * 3.0;
  let normSq = 0;
  for (let i = 0; i < dim; i++) normSq += vec[i] * vec[i];
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < dim; i++) vec[i] /= norm;
  return { vec, ent };
}

/**
 * Clean-room `jmschrei/apricot` (`MIT`) CELF accelerated lazy-greedy FeatureBased submodular selector
 * (`F(S) = sum_d sqrt(sum_{s in S} feat_d(s)) + lambda * vocab_op_coverage + beta * entropy`).
 */
export function selectApricotCoreset(rows, targetK = 300) {
  if (rows.length <= targetK) return rows;
  const dim = 192;
  const feats = rows.map((r) => featurizeRow(r, dim));
  const currentSum = new Float64Array(dim);
  const currentSqrt = new Float64Array(dim);
  const opCounts = new Map();
  const domainCounts = new Map();
  const selected = [];
  const used = new Uint8Array(rows.length);

  const marginalGain = (idx) => {
    const { vec, ent } = feats[idx];
    let gain = 0;
    for (let d = 0; d < dim; d++) {
      const v = vec[d];
      if (v > 0) gain += Math.sqrt(currentSum[d] + v) - currentSqrt[d];
    }
    const r = rows[idx];
    const opBonus = 1.0 / (1 + (opCounts.get(r.mutation_operator) || 0));
    const domBonus = 1.25 / (1 + (domainCounts.get(r.alias_domain_id) || 0));
    const llmBonus = r.heal_source === 'local_qwen35_2b_draft_mtp_r8' ? 2.5 : 0;
    return gain + opBonus * 0.4 + domBonus * 0.5 + ent * 0.05 + llmBonus;
  };

  // Initial pass + CELF lazy priority queue
  const heap = rows.map((_, idx) => ({ idx, gain: marginalGain(idx), round: -1 }));
  heap.sort((a, b) => b.gain - a.gain);

  for (let step = 0; step < targetK; step++) {
    let best = null;
    while (true) {
      heap.sort((a, b) => b.gain - a.gain);
      const top = heap[0];
      if (used[top.idx]) {
        heap.shift();
        continue;
      }
      if (top.round === step) {
        best = heap.shift();
        break;
      }
      top.gain = marginalGain(top.idx);
      top.round = step;
    }

    const idx = best.idx;
    used[idx] = 1;
    selected.push(rows[idx]);
    const vec = feats[idx].vec;
    for (let d = 0; d < dim; d++) {
      if (vec[d] > 0) {
        currentSum[d] += vec[d];
        currentSqrt[d] = Math.sqrt(currentSum[d]);
      }
    }
    opCounts.set(rows[idx].mutation_operator, (opCounts.get(rows[idx].mutation_operator) || 0) + 1);
    domainCounts.set(rows[idx].alias_domain_id, (domainCounts.get(rows[idx].alias_domain_id) || 0) + 1);
  }
  return selected;
}

export async function runCoresetCurator({ targetPerTrack = 300 } = {}) {
  const freeStart = getFreeDiskGb();
  assert.ok(freeStart <= 0 || freeStart > 20.0, `DISK_FLOOR_ABORT: C: free ${freeStart} GB <= 20.0 GB`);
  assert.equal(V14_GOLD_CANONICAL_HASHES['SHA256SUMS_BENCH_LOCK.txt'], BENCH_LOCK_CANONICAL_SHA);

  const tr03Raw = readFileSync(join(SHARDS_IN_DIR, 'tr03_4d_ccd_mutate_fixup.jsonl'), 'utf8')
    .trimEnd().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  const tr05Raw = readFileSync(join(SHARDS_IN_DIR, 'tr05_datalog_deadwire_fixup.jsonl'), 'utf8')
    .trimEnd().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));

  const tr03Aliased = tr03Raw.map((r, i) => aliasCounterfactualRow(r, i % CLEANROOM_ALIAS_VOCABULARIES.length));
  const tr05Aliased = tr05Raw.map((r, i) => aliasCounterfactualRow(r, (i + 7) % CLEANROOM_ALIAS_VOCABULARIES.length));

  const tr03Selected = selectApricotCoreset(tr03Aliased, targetPerTrack);
  const tr05Selected = selectApricotCoreset(tr05Aliased, targetPerTrack);
  const combined = [...tr03Selected, ...tr05Selected];
  assert.equal(combined.length, targetPerTrack * 2);

  // Re-verify 100% in /dev/shm Godot 4.4.1 & Stage 0.5 Datalog & Brand Tokens
  const godot = new CoresetGodotClient({ recycleEvery: 200, port: 18162 });
  let godotChecks = 0;
  let orphanLeaks = 0;
  let brandHits = 0;
  try {
    await godot.ensureStarted();
    for (const row of combined) {
      assertCleanroomGeneratorRow(row, row.row_id);
      const b1 = checkThirdPartyBrandTokens(row.prompt + '\n' + JSON.stringify(row.chosen_files));
      if (!b1.clean) brandHits += b1.hits.length;

      const mutG = await godot.verifyProject(row.mutated_files);
      const chG = await godot.verifyProject(row.chosen_files);
      godotChecks += 2;
      if (!mutG.boot_ok || mutG.orphan_node_count !== 0) orphanLeaks++;
      if (!chG.boot_ok || chG.orphan_node_count !== 0) orphanLeaks++;

      const dl = auditThreeShapeDeadWiring(row.chosen_files, { datalogFacts: extractAliasedDatalogFacts(row.chosen_files) });
      assert.equal(dl.ok, true, `Datalog failed on chosen row ${row.row_id}: ${JSON.stringify(dl.findings)}`);
    }
  } finally {
    await godot.stop();
  }
  assert.equal(orphanLeaks, 0, `Detected ${orphanLeaks} Godot boot/orphan failures in coreset`);
  assert.equal(brandHits, 0, `Detected ${brandHits} brand-token hits in coreset`);

  // Decontaminate against all 281 locked benchmark items (Bench Lock 441f2c4e...)
  const benchLock = freezeBenchmarkVaultLock({ vaultDir: join(SHARDS_IN_DIR, 'vault_lock'), forceCanonicalFallback: false });
  assert.equal(benchLock.ok, true);
  assert.equal(benchLock.total_locked_tasks, 281);
  const locked181 = await loadLockedEvalBenchmarks();
  const ppb100 = buildPhysPatchBench100Descriptor().tasks.map((t) => ({
    id: t.task_id, suite: 'physpatchbench_100', prompt: `${t.task_id} ${t.stratum} ${t.oracle}`, fixtures: [JSON.stringify(t)],
  }));
  const decontam = await runThreeTierDecontamination(combined, {
    lockedEvalItems: [...locked181, ...ppb100],
    intraTrainCosineThreshold: 1.01,
  });
  assert.equal(decontam.eval_leaks_quarantined, 0, `281-task decontamination found ${decontam.eval_leaks_quarantined} leaks`);

  mkdirSync(GCS_OUTBOX_SHARDS, { recursive: true });
  const jsonlBody = combined.map((r) => JSON.stringify(r)).join('\n') + '\n';
  const zst = zstdCompressSync(Buffer.from(jsonlBody, 'utf8'));
  const zstSha = createHash('sha256').update(zst).digest('hex');
  const zstOut = join(GCS_OUTBOX_SHARDS, 'tr03_tr05_coreset300_aliased.jsonl.zst');
  writeFileSync(zstOut, zst);
  writeFileSync(`${zstOut}.sha256`, `${zstSha}  shards/tr03_tr05_coreset300_aliased.jsonl.zst\n`, 'utf8');

  const vocabSet = new Set(combined.map((r) => r.alias_domain_id));
  const opCounts = {};
  for (const r of combined) opCounts[r.mutation_operator] = (opCounts[r.mutation_operator] || 0) + 1;

  const summary = {
    schema: 'wishsmith.coreset300_aliased/1',
    ts: new Date().toISOString(),
    tr03_selected: tr03Selected.length,
    tr05_selected: tr05Selected.length,
    total_rows: combined.length,
    godot_checks: godotChecks,
    godot_daemon_recycles: godot.recycles,
    orphan_leaks: orphanLeaks,
    brand_hits: brandHits,
    vocabularies_represented: vocabSet.size,
    operator_counts: opCounts,
    bench_lock_canonical_sha256: BENCH_LOCK_CANONICAL_SHA,
    decontam_281_leaks: decontam.eval_leaks_quarantined,
    zst_path: zstOut,
    zst_bytes: zst.length,
    zst_sha256: zstSha,
    c_free_gb: getFreeDiskGb(),
  };
  writeFileSync(join(GCS_OUTBOX_SHARDS, 'CORESET300_TELEMETRY.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log('CORESET_TR03_TR05_OK', JSON.stringify(summary));
  return summary;
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const target = process.argv.includes('--target')
    ? Number(process.argv[process.argv.indexOf('--target') + 1] || '300')
    : 300;
  await runCoresetCurator({ targetPerTrack: target });
}
