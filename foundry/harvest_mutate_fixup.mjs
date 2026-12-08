// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * TR-03 / TR-05 12-Hour Mutate+Fixup Counterfactual Harvester (`harvest_mutate_fixup.mjs`):
 * - Guardrail #1: Hard anti-hang cutoffs (`max_tokens: 2048`, `--reasoning-budget 0`,
 *   `enable_thinking: false`, `--dry-multiplier 0.8`, `AbortSignal.timeout(90000)` on every LLM/Godot call).
 * - Guardrail #2: Strictly ONE resident `llama-server` in RTX 5050 VRAM (`draft-mtp` `156-197 tok/s`
 *   on `unsloth/Qwen3.5-2B-MTP-GGUF:Q8_0` + lossless `split_qkv_gate_lora_gguf.mjs` `r=8` adapter for
 *   text-only symbolic runs; clean swap helper for `visual_som` if ever requested).
 * - Guardrail #3: WORM Benchmark Lock (`281` tasks, `0/100` `PhysPatchBench-100` via 13-gram MinHash +
 *   Semble stems + `0/281` 3-tier decontamination) writing isolated shards `tr03_4d_ccd_mutate_fixup.jsonl.zst`
 *   and `tr05_datalog_deadwire_fixup.jsonl.zst` + `CLEANROOM_DATA_MANIFEST.jsonl` (zero frontier traces).
 * - Guardrail #4: Tail-resume into `onpolicy_v14_q8_0/` Gen 87+ only if target quota finishes with >20m left.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { basename, join, resolve } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { acquireGpuLease, getFreeDiskGb, getGpuHealth, RUNTIME_ROOT } from './gpu_lease.mjs';
import { killTrackedPid, registerChildPid } from './child_pids.mjs';
import { getShiftClockStatus, initShiftState } from './shift_clock.mjs';
import { splitQkvGateLoraGguf } from './split_qkv_gate_lora_gguf.mjs';

import {
  auditThreeShapeDeadWiring,
  verifyIntervalJumpClearance,
} from '../../wishsmith-doubt-kit/doubt-kit/formal/ascent_datalog_deadwire_gate.mjs';
import {
  SIX_COUNTERFACTUAL_OPERATORS,
  applyMutateAndFixup,
  createCanonicalBaseProject,
  evaluateProject180Ticks,
  validateProjectCompileAndSchema,
  verifySweptBox3dCcd,
} from '../../wishsmith-doubt-kit/doubt-kit/physics/mutate_fixup_and_ccd_oracle.mjs';
import {
  CLEANROOM_GENERATOR_ALLOWLIST,
  WormPaperVault,
  assertCleanroomGeneratorRow,
  buildCleanroomDataManifest,
  buildPhysPatchBench100Descriptor,
  freezeBenchmarkVaultLock,
  sha256Hex,
} from '../../wishsmith-forge/validators/scientific_paper_vault.mjs';
import {
  loadLockedEvalBenchmarks,
  runThreeTierDecontamination,
} from '../../wishsmith-forge/validators/three_tier_decontamination.mjs';
import { splitIdentifierStems } from '../../wishsmith-forge/runtime/wishsmith_semble_search.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const BUS_DIR = resolve(ROOT, '..', 'wishsmith-bus');
const PROD_OUT_DIR = join(RUNTIME_ROOT, 'paper_shards_tr03_tr05');
const WSL2_LLAMA_BIN = '/opt/wishsmith/llama.cpp/build/bin/llama-server';
const WSL2_GODOT_BIN = '/opt/wishsmith/godot/Godot_v4.4.1-stable_linux.x86_64';
const WSL2_EXT4_MODELS = '/opt/wishsmith/models';
const SHM_DAEMON_DIR = '/dev/shm/ws_tr03_05_daemon';

const HARD_TIMEOUT_MS = 90_000;
const MAX_TOKENS = 2048;

function makeDatalogCleanBaseProject(archetypeId, config = {}) {
  const slabThickness = Number(config.slabThickness ?? 0.3);
  const base = createCanonicalBaseProject(archetypeId, config);
  base.files['scenes/main.tscn'] = base.files['scenes/main.tscn']
    .replace('size = Vector3(24, 0.3, 6)', `size = Vector3(24, ${slabThickness}, 6)`)
    .replace(
      'slab_thickness = 0.3\n',
      `slab_thickness = ${slabThickness}\n\n[node name="FloorShape" type="CollisionShape3D" parent="FloorSlab"]\nshape = SubResource("BoxShape_floor")\n`,
    )
    .replace(
      '[connection signal="body_entered" from="GoalCrystal"',
      '[node name="PressurePlate" type="Area3D" parent="."]\ncollision_layer = 2\ncollision_mask = 1\n\n[connection signal="body_entered" from="PressurePlate" to="Player" method="_on_pressure_plate_stepped"]\n[connection signal="body_entered" from="GoalCrystal"',
    );
  base.files['scripts/controller.gd'] = base.files['scripts/controller.gd']
    .replace(
      '    if score > 0:\n        velocity.z = 0.0',
      '    if score > 0 and gate_fsm_target == "OPEN":\n        velocity.z = 0.0',
    )
    .replace(
      'func _on_pressure_plate_stepped() -> String:\n    var next_gate_state: String = gate_fsm_target\n    return next_gate_state',
      'func _on_pressure_plate_stepped(body: Node3D) -> void:\n    if body != null and gate_fsm_target == "OPEN":\n        score += 1',
    );
  return base;
}

function extractSectorDatalogFacts(project) {
  try {
    const raw = project?.files?.['data/sector_blueprint.json'];
    if (!raw) return null;
    const bp = JSON.parse(raw);
    const sectors = Array.isArray(bp?.sectors) ? bp.sectors : [];
    if (sectors.length === 0) return null;
    return {
      room: sectors.map((s) => [s.id]),
      start_room: [[sectors[0].id]],
      portal: sectors.filter((s) => s.nav_linked_to).map((s) => [s.id, s.nav_linked_to]),
    };
  } catch {
    return null;
  }
}

const GEN_LOCAL_2B = 'Qwen/Qwen3.5-2B@15852e8c16360a2fea060d615a32b45270f8a8fc';
const GEN_DET_MUTATOR = 'deterministic_ast_datalog_z3_mutator';

const ARCHETYPE_PREFIXES = [
  'amber_bastion', 'obsidian_relay', 'cobalt_Causeway', 'verdigris_spire',
  'basalt_monolith', 'copper_foundry', 'prism_conduit', 'slate_aqueduct',
  'quartz_traverse', 'pyrite_sluice', 'feldspar_causeway', 'malachite_vault',
];

function parseCliFlag(argv, name, fallback = null) {
  const idx = argv.indexOf(name);
  return idx !== -1 && idx + 1 < argv.length ? argv[idx + 1] : fallback;
}

function isWslPidAlive(port) {
  const r = spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `pgrep -f "llama-server.*--port ${port}" || true`], { encoding: 'utf8', timeout: 5000 });
  return (r.stdout || '').trim();
}

function killAllWslLlamaAndGodot(godotPort = 18160) {
  try {
    spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `pkill -9 -f '[l]lama-server' || true; pkill -9 -f '[d]aemon_180tick.gd' || true; rm -rf '${SHM_DAEMON_DIR}' || true`], { timeout: 10000 });
  } catch {}
}

function build13GramSetLocal(text) {
  const norm = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const s = new Set();
  for (let i = 0; i <= norm.length - 13; i++) s.add(norm.slice(i, i + 13));
  return s;
}

function computeOverlapGateIndex(lockedEvalItems, physPatchTasks) {
  const ppbEntries = physPatchTasks.map((t) => {
    const raw = `${t.task_id} ${t.stratum} ${t.oracle}`;
    return {
      id: t.task_id,
      grams13: build13GramSetLocal(raw),
      stems: new Set(splitIdentifierStems(raw)),
    };
  });
  const lockedIdsLower = new Set(lockedEvalItems.map((e) => String(e.id || '').toLowerCase()).filter((s) => s.length >= 5));
  for (const t of physPatchTasks) lockedIdsLower.add(t.task_id.toLowerCase());

  return {
    checkCandidate(rowText) {
      const lower = String(rowText || '').toLowerCase();
      for (const lid of lockedIdsLower) {
        if (lower.includes(lid)) {
          return { ok: false, reason: `explicit_locked_id:${lid}`, ppbOverlapCount: 1 };
        }
      }
      const rowGrams = build13GramSetLocal(lower);
      const rowStems = new Set(splitIdentifierStems(lower));
      let ppbHits = 0;
      for (const pe of ppbEntries) {
        let gHit = 0;
        for (const g of pe.grams13) if (rowGrams.has(g)) gHit++;
        const gramRatio = pe.grams13.size ? gHit / pe.grams13.size : 0;
        let sHit = 0;
        for (const st of pe.stems) if (rowStems.has(st)) sHit++;
        const stemRatio = pe.stems.size ? sHit / pe.stems.size : 0;
        if (gramRatio >= 0.35 || stemRatio >= 0.75) {
          ppbHits++;
        }
      }
      if (ppbHits > 0) {
        return { ok: false, reason: `ppb100_minhash_semble_overlap:${ppbHits}`, ppbOverlapCount: ppbHits };
      }
      return { ok: true, ppbOverlapCount: 0 };
    },
  };
}

const DAEMON_GD_SCRIPT = `extends SceneTree

const SHM_ROOT := "${SHM_DAEMON_DIR}"
const PORT := 18160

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
\tprint("GODOT_DAEMON_READY_18160")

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

\t# Cleanup run directory in /dev/shm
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

class ShmGodotDaemonClient {
  constructor({ fixedFps = 60, recycleEvery = 200, port = 18160 } = {}) {
    this.fixedFps = fixedFps;
    this.recycleEvery = recycleEvery;
    this.port = port;
    this.proc = null;
    this.runCount = 0;
    this.recycles = 0;
  }

  async ensureStarted() {
    if (this.proc && this.proc.exitCode === null && this.runCount < this.recycleEvery) {
      return;
    }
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
      'config/name="WsShmDaemon180"',
      'EOF',
      `cat > '${SHM_DAEMON_DIR}/daemon_180tick.gd' << 'EOF'`,
      DAEMON_GD_SCRIPT,
      'EOF',
    ].join('\n'), 'utf8').toString('base64');

    const wslDaemonScript = [
      `pkill -9 -f '[d]aemon_180tick.gd' || true`,
      `echo '${setupB64}' | base64 -d | bash -s`,
      `exec '${WSL2_GODOT_BIN}' --headless --audio-driver Dummy --fixed-fps ${this.fixedFps} --path '${SHM_DAEMON_DIR}' --script res://daemon_180tick.gd </dev/null`,
    ].join('\n') + '\n';

    let lastErr = null;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        let logs = '';
        let ready = false;
        this.proc = spawn('wsl', [
          '-d', 'Ubuntu-24.04', '--', 'bash', '-s',
        ], { stdio: ['pipe', 'pipe', 'pipe'] });
        this.proc.stdin.end(wslDaemonScript);
        registerChildPid(this.proc.pid, 'wsl-godot-shm-daemon', 45_000_000);
        this.proc.stdout?.on('data', (d) => {
          const s = d.toString();
          logs = (logs + s).slice(-4000);
          if (s.includes('GODOT_DAEMON_READY_18160')) ready = true;
        });
        this.proc.stderr?.on('data', (d) => { logs = (logs + d.toString()).slice(-4000); });

        const deadline = Date.now() + 45000;
        while (!ready && Date.now() < deadline) {
          if (this.proc.exitCode !== null) {
            throw new Error(`Godot /dev/shm daemon exited (${this.proc.exitCode}): ${logs}`);
          }
          await new Promise((r) => setTimeout(r, 150));
        }
        if (!ready) throw new Error(`Godot /dev/shm daemon start timeout: ${logs}`);
        this.runCount = 0;
        return;
      } catch (err) {
        lastErr = err;
        await this.stop();
        if (attempt < 4) {
          await new Promise((r) => setTimeout(r, 2500 * attempt));
        }
      }
    }
    throw lastErr || new Error('Godot /dev/shm daemon failed after 4 attempts');
  }

  async verifyProject(files) {
    await this.ensureStarted();
    this.runCount++;
    try {
      let resp = null;
      let lastErr = null;
      for (let attempt = 1; attempt <= 5; attempt++) {
        try {
          resp = await this._sendTcpRequest({ id: this.runCount, files }, HARD_TIMEOUT_MS);
          break;
        } catch (err) {
          lastErr = err;
          if (!/ECONNREFUSED|ECONNRESET/.test(String(err?.message)) || attempt === 5) throw err;
          await new Promise((r) => setTimeout(r, 250 * attempt));
        }
      }
      if (!resp) throw lastErr || new Error('Godot daemon no response');
      if (this.runCount >= this.recycleEvery) {
        await this.recycle();
      }
      return resp;
    } catch (err) {
      await this.recycle();
      throw err;
    }
  }

  _sendTcpRequest(payloadObj, timeoutMs) {
    return new Promise((resolvePromise, rejectPromise) => {
      const sock = net.createConnection({ host: '127.0.0.1', port: this.port });
      let acc = '';
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          sock.destroy();
          rejectPromise(new Error(`GODOT_DAEMON_TIMEOUT_${timeoutMs}MS`));
        }
      }, timeoutMs);

      sock.on('connect', () => {
        sock.write(JSON.stringify(payloadObj) + '\n');
      });
      sock.on('data', (chunk) => {
        acc += chunk.toString('utf8');
        const nl = acc.indexOf('\n');
        if (nl !== -1 && !settled) {
          settled = true;
          clearTimeout(timer);
          sock.destroy();
          try {
            resolvePromise(JSON.parse(acc.slice(0, nl)));
          } catch (e) {
            rejectPromise(e);
          }
        }
      });
      sock.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          rejectPromise(err);
        }
      });
    });
  }

  async recycle() {
    this.recycles++;
    await this.stop();
    await this._spawnFresh();
  }

  async stop() {
    if (this.proc && this.proc.exitCode === null) {
      try {
        await this._sendTcpRequest({ cmd: 'quit' }, 2500);
      } catch {}
      const waitUntil = Date.now() + 2000;
      while (this.proc.exitCode === null && Date.now() < waitUntil) {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    const stillAlive = Boolean(this.proc && this.proc.exitCode === null);
    if (this.proc?.pid && stillAlive) {
      try { await killTrackedPid(this.proc.pid); } catch {}
    }
    this.proc = null;
    if (stillAlive) {
      try {
        spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `pkill -9 -f '[d]aemon_180tick.gd' || true; rm -rf '${SHM_DAEMON_DIR}/runs'`], { timeout: 10000 });
      } catch {}
    }
  }
}

class SingleResidentLlamaManager {
  constructor({ port = 18096 } = {}) {
    this.port = port;
    this.proc = null;
    this.mode = null;
    this.stderrTail = '';
    this.timeoutsCaught = 0;
    this.totalTok = 0;
    this.totalGenSec = 0;
  }

  async ensureMode(mode = 'text_mtp') {
    if (this.mode === mode && this.proc && this.proc.exitCode === null) {
      return;
    }
    await this.stop();

    let args;
    let preflightCmd = `pkill -9 -f '[l]lama-server' || true;`;
    if (mode === 'visual_som') {
      const v14Model = `${WSL2_EXT4_MODELS}/wishsmith-qwen35-2b-v1.4-Q8_0.gguf`;
      const mmproj = `${WSL2_EXT4_MODELS}/mmproj-qwen35-2b-q8_0.gguf`;
      const v14Lora = `${WSL2_EXT4_MODELS}/cartridges_v14/debugger_search_replace.gguf`;
      args = [
        '-m', v14Model,
        '--host', '127.0.0.1',
        '--port', String(this.port),
        '-np', '1',
        '-c', '4096',
        '-ngl', '99',
        '--flash-attn', 'on',
        '--cache-type-k', 'f16',
        '--cache-type-v', 'f16',
        '--spec-type', 'ngram-map-k',
        '--spec-ngram-map-k-size-n', '12',
        '--spec-ngram-map-k-size-m', '48',
        '--spec-draft-n-max', '64',
        '--jinja',
        '--reasoning-budget', '0',
        '--repeat-penalty', '1.0',
        '--dry-multiplier', '0.8',
        '--dry-base', '1.75',
        '--dry-allowed-length', '2',
        '--lora-scaled', `${v14Lora}:0.50`,
      ];
      if (existsSync(join(RUNTIME_ROOT, 'models', 'mmproj-qwen35-2b-q8_0.gguf'))) {
        args.push('--mmproj', mmproj);
      }
    } else {
      // Primary text-only symbolic Stage 0.5 worker (`draft-mtp` + lossless split r=8 rsLoRA, NO --mmproj)
      const origLora = join(RUNTIME_ROOT, 'models', 'cartridges_v14', 'debugger_search_replace.gguf');
      const tmpSplitWin = join(RUNTIME_ROOT, 'tmp', 'debugger_search_replace_unsloth_split.gguf');
      if (!existsSync(tmpSplitWin)) {
        splitQkvGateLoraGguf(origLora, tmpSplitWin);
      }
      const mntSplit = '/mnt/' + tmpSplitWin[0].toLowerCase() + tmpSplitWin.slice(2).replace(/\\/g, '/');
      const ext4Split = `${WSL2_EXT4_MODELS}/tmp/debugger_search_replace_unsloth_split.gguf`;
      preflightCmd += ` mkdir -p '${WSL2_EXT4_MODELS}/tmp' && if [ ! -f '${ext4Split}' ] || [ $(stat -c%s '${ext4Split}') -ne $(stat -c%s '${mntSplit}') ]; then cp -f '${mntSplit}' '${ext4Split}'; fi;`;

      args = [
        '-m', `${WSL2_EXT4_MODELS}/Qwen3.5-2B-MTP-Q8_0.gguf`,
        '--host', '127.0.0.1',
        '--port', String(this.port),
        '-np', '1',
        '-c', '4096',
        '-ngl', '99',
        '--spec-type', 'draft-mtp',
        '--spec-draft-n-max', '6',
        '--flash-attn', 'on',
        '--cache-type-k', 'f16',
        '--cache-type-v', 'f16',
        '--jinja',
        '--reasoning-budget', '0',
        '--repeat-penalty', '1.0',
        '--dry-multiplier', '0.8',
        '--dry-base', '1.75',
        '--dry-allowed-length', '2',
        '--lora-scaled', `${ext4Split}:0.50`,
      ];
    }

    const wslScript = [
      preflightCmd,
      `export LD_LIBRARY_PATH="/opt/wishsmith/llama.cpp/build/bin:/usr/local/cuda-12.8/lib64:/usr/lib/wsl/lib:\${LD_LIBRARY_PATH:-}"`,
      `exec ${WSL2_LLAMA_BIN} ${args.map((a) => `'${String(a).replace(/'/g, "'\\''")}'`).join(' ')} </dev/null`,
    ].join('\n') + '\n';
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        this.stderrTail = '';
        this.proc = spawn('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-ls'], { cwd: RUNTIME_ROOT, stdio: ['pipe', 'pipe', 'pipe'] });
        this.proc.stdin.end(wslScript);
        registerChildPid(this.proc.pid, `p1_2_${mode}`, 45_000_000);
        this.proc.stderr?.on('data', (d) => { this.stderrTail = (this.stderrTail + d.toString()).slice(-8000); });

        const url = `http://127.0.0.1:${this.port}`;
        const deadline = Date.now() + 90000;
        let ok = false;
        while (Date.now() < deadline) {
          if (this.proc.exitCode !== null) {
            throw new Error(`llama-server(${mode}) exited (${this.proc.exitCode}): ${this.stderrTail.slice(-500)}`);
          }
          try {
            const r = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1500) });
            if (r.ok && (await r.json()).status === 'ok') { ok = true; break; }
          } catch {}
          await new Promise((r) => setTimeout(r, 400));
        }
        if (!ok) throw new Error(`llama-server(${mode}) health timeout: ${this.stderrTail.slice(-500)}`);
        this.mode = mode;
        return;
      } catch (err) {
        lastErr = err;
        await this.stop();
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 3000 * attempt));
        }
      }
    }
    throw lastErr || new Error(`llama-server(${mode}) failed after 3 attempts`);
  }

  async chatComplete(messages, { maxTokens = MAX_TOKENS, temperature = 0.2 } = {}) {
    await this.ensureMode(this.mode || 'text_mtp');
    const url = `http://127.0.0.1:${this.port}/v1/chat/completions`;
    const body = {
      model: 'wishsmith-qwen35-2b-mtp-v1.4',
      messages,
      max_tokens: Math.min(MAX_TOKENS, maxTokens),
      temperature,
      dry_multiplier: 0.8,
      cache_prompt: false,
      chat_template_kwargs: { enable_thinking: false },
    };

    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(HARD_TIMEOUT_MS),
      });
      if (!r.ok) {
        throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      }
      const j = await r.json();
      const content = j.choices?.[0]?.message?.content || '';
      const t = j.timings || {};
      const predN = t.predicted_n ?? j.usage?.completion_tokens ?? 0;
      const predMs = t.predicted_ms ?? 0;
      if (predN > 0 && predMs > 0) {
        this.totalTok += predN;
        this.totalGenSec += predMs / 1000;
      }
      return { ok: true, content, tok_per_sec: t.predicted_per_second || (predMs > 0 ? predN / (predMs / 1000) : 0) };
    } catch (err) {
      if (err?.name === 'TimeoutError' || /abort|timeout/i.test(String(err?.message))) {
        this.timeoutsCaught++;
        await this.stop();
        await this.ensureMode(this.mode || 'text_mtp');
      }
      return { ok: false, error: err.message, content: '' };
    }
  }

  getMeanTokPerSec() {
    return this.totalGenSec > 0 ? Number((this.totalTok / this.totalGenSec).toFixed(2)) : 0;
  }

  async stop() {
    if (this.proc?.pid) {
      try { await killTrackedPid(this.proc.pid); } catch {}
    }
    this.proc = null;
    try {
      spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', "pkill -9 -f '[l]lama-server' || true"], { timeout: 5000 });
    } catch {}
  }
}

function applyFilePatchBlocks(origFiles, patchText) {
  const next = structuredClone(origFiles);
  const rx = /FILE:\s*([^\r\n]+)\r?\n<<<<<<< SEARCH\r?\n([\s\S]*?)\r?\n=======\r?\n([\s\S]*?)\r?\n>>>>>>> REPLACE/g;
  let changed = false;
  for (const m of String(patchText || '').matchAll(rx)) {
    const filePath = m[1].trim();
    const search = m[2];
    const replace = m[3];
    const targetKey = Object.keys(next).find((k) => k === filePath || k.endsWith(filePath));
    if (!targetKey) continue;
    const body = next[targetKey];
    if (search && body.includes(search)) {
      next[targetKey] = body.replace(search, replace);
      changed = true;
    }
  }
  return { changed, files: next };
}

function loadExistingShardIndex(jsonlPath) {
  const hashes = new Set();
  let rows = 0;
  if (!existsSync(jsonlPath)) return { hashes, rows };
  for (const line of readFileSync(jsonlPath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line);
      if (r.row_sha256) hashes.add(r.row_sha256);
      else hashes.add(sha256Hex(JSON.stringify({ op: r.mutation_operator, mut: r.mutated_files, ch: r.chosen_files })));
      rows++;
    } catch {}
  }
  return { hashes, rows };
}

function compressAndChecksumShards(outDir, tr03Jsonl, tr05Jsonl) {
  const sums = [];
  for (const [jsonlPath, zstName] of [
    [tr03Jsonl, 'tr03_4d_ccd_mutate_fixup.jsonl.zst'],
    [tr05Jsonl, 'tr05_datalog_deadwire_fixup.jsonl.zst'],
  ]) {
    if (!existsSync(jsonlPath)) continue;
    const zstPath = join(outDir, zstName);
    const comp = zstdCompressSync(readFileSync(jsonlPath));
    writeFileSync(zstPath, comp);
    sums.push({ name: zstName, path: zstPath, bytes: comp.length, sha256: createHash('sha256').update(comp).digest('hex') });
  }
  const manifestPath = join(outDir, 'CLEANROOM_DATA_MANIFEST.jsonl');
  if (existsSync(manifestPath)) {
    const b = readFileSync(manifestPath);
    sums.push({ name: 'CLEANROOM_DATA_MANIFEST.jsonl', path: manifestPath, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') });
  }
  const sumTxtPath = join(outDir, 'SHA256SUMS_TR03_TR05.txt');
  writeFileSync(sumTxtPath, sums.map((s) => `${s.sha256}  ${s.name}`).join('\n') + '\n', 'utf8');
  return { sums, sumTxtPath };
}

export async function runMutateFixupHarvester(argv = process.argv) {
  const smokeVerify = argv.includes('--smoke-verify');
  const hours = Number(parseCliFlag(argv, '--hours', '12'));
  const fixedFps = Number(parseCliFlag(argv, '--fixed-fps', '60'));
  const recycleEvery = smokeVerify ? 4 : Number(parseCliFlag(argv, '--recycle-godot-every', '200'));
  const targetPerShard = smokeVerify ? 6 : Number(parseCliFlag(argv, '--target-per-shard', '2500'));

  const outDir = join(RUNTIME_ROOT, smokeVerify ? 'paper_shards_tr03_tr05_smoke' : 'paper_shards_tr03_tr05');
  const tr03Jsonl = join(outDir, 'tr03_4d_ccd_mutate_fixup.jsonl');
  const tr05Jsonl = join(outDir, 'tr05_datalog_deadwire_fixup.jsonl');
  const telemetryPath = join(outDir, 'harvest_telemetry.json');

  let activeClock = null;
  if (smokeVerify) {
    rmSync(outDir, { recursive: true, force: true });
  } else {
    const curClock = getShiftClockStatus();
    if (!curClock.initialized || curClock.should_wrapup || argv.includes('--reset-clock')) {
      initShiftState(hours);
    }
    activeClock = getShiftClockStatus();
  }
  mkdirSync(outDir, { recursive: true });
  const diskStart = getFreeDiskGb();
  if (diskStart > 0 && diskStart <= 14.0) {
    throw new Error(`DISK_FLOOR_ABORT: C: free ${diskStart} GB <= 14.0 GB`);
  }

  // 1. WORM Benchmark Vault Lock & 281-task Decontamination Index (Guardrail #3)
  const benchLock = freezeBenchmarkVaultLock({ vaultDir: join(outDir, 'vault_lock'), forceCanonicalFallback: false });
  assert.equal(benchLock.ok, true, 'freezeBenchmarkVaultLock failed');
  assert.equal(benchLock.total_locked_tasks, 281, `Expected 281 locked tasks, got ${benchLock.total_locked_tasks}`);

  const locked181 = await loadLockedEvalBenchmarks();
  const ppb100Desc = buildPhysPatchBench100Descriptor();
  const ppb100Items = ppb100Desc.tasks.map((t) => ({
    id: t.task_id,
    suite: 'physpatchbench_100',
    prompt: `${t.task_id} ${t.stratum} ${t.oracle}`,
    fixtures: [JSON.stringify(t)],
  }));
  const locked281 = [...locked181, ...ppb100Items];
  const overlapGate = computeOverlapGateIndex(locked181, ppb100Desc.tasks);

  const tr03Idx = loadExistingShardIndex(tr03Jsonl);
  const tr05Idx = loadExistingShardIndex(tr05Jsonl);
  let prevStats = {};
  if (!smokeVerify && existsSync(telemetryPath) && (tr03Idx.rows + tr05Idx.rows) > 0) {
    try { prevStats = JSON.parse(readFileSync(telemetryPath, 'utf8')) || {}; } catch {}
  }

  const shiftDeadlineMs = smokeVerify
    ? Date.now() + 300_000
    : (activeClock?.wrapup_epoch_ms || (Date.now() + Math.max(1, hours) * 3600_000 - 600_000));

  const lease = await acquireGpuLease('ModeA_LLM', smokeVerify ? 'p1_2_smoke' : 'p1_2_harvest_12h');
  const godotDaemon = new ShmGodotDaemonClient({ fixedFps, recycleEvery, port: 18160 });
  const llamaMgr = new SingleResidentLlamaManager({ port: 18096 });
  if (prevStats.godot_daemon_recycles) godotDaemon.recycles = prevStats.godot_daemon_recycles;
  if (prevStats.timeouts_90s_caught) llamaMgr.timeoutsCaught = prevStats.timeouts_90s_caught;
  const wormVault = new WormPaperVault(join(outDir, 'worm_vault.sqlite'));

  const stats = {
    started_ts: prevStats.started_ts || new Date().toISOString(),
    smoke_verify: smokeVerify,
    bench_lock_sha256: benchLock.lock_sha256,
    total_locked_tasks: benchLock.total_locked_tasks,
    tr03_rows: tr03Idx.rows,
    tr05_rows: tr05Idx.rows,
    llm_verified_heals: prevStats.llm_verified_heals || 0,
    deterministic_fallbacks: prevStats.deterministic_fallbacks || 0,
    decontam_drops: prevStats.decontam_drops || 0,
    godot_boot_passes: prevStats.godot_boot_passes || 0,
    godot_boot_failures: prevStats.godot_boot_failures || 0,
    skip_base_godot: prevStats.skip_base_godot || 0,
    skip_base_datalog: prevStats.skip_base_datalog || 0,
    skip_base_eval: prevStats.skip_base_eval || 0,
    skip_mut_boot: prevStats.skip_mut_boot || 0,
    skip_mut_not_killed: prevStats.skip_mut_not_killed || 0,
    timeouts_90s_caught: prevStats.timeouts_90s_caught || 0,
    transient_iter_errors: prevStats.transient_iter_errors || 0,
    c_free_gb: diskStart,
  };

  let iter = tr03Idx.rows + tr05Idx.rows;
  let lastCheckpointAt = Date.now();
  let lastCheckpointRows = tr03Idx.rows + tr05Idx.rows;

  try {
    await godotDaemon.ensureStarted();
    await llamaMgr.ensureMode('text_mtp');

    while (Date.now() < shiftDeadlineMs) {
      if (stats.tr03_rows >= targetPerShard && stats.tr05_rows >= targetPerShard) break;

      const diskNow = getFreeDiskGb();
      stats.c_free_gb = diskNow;
      if (diskNow > 0 && diskNow <= 14.0) {
        console.warn(`[p1_2] C: free ${diskNow} GB <= 14.0 GB floor — pausing harvest safely.`);
        break;
      }

      const gpu = getGpuHealth();
      if (gpu.temp_c > 82) {
        console.warn(`[p1_2] RTX 5050 temp ${gpu.temp_c} C > 82 C — 90s thermal cooldown.`);
        await new Promise((r) => setTimeout(r, 90000));
      }

      const op = SIX_COUNTERFACTUAL_OPERATORS[iter % SIX_COUNTERFACTUAL_OPERATORS.length];
      const isTr03Ccd = op.id === 'OP2_COLLISION_LAYER_BIT_FLIP' || op.id === 'OP5_UNSCALED_DT_OR_ZERO_MASS';
      if ((isTr03Ccd && stats.tr03_rows >= targetPerShard) || (!isTr03Ccd && stats.tr05_rows >= targetPerShard)) {
        iter++;
        continue;
      }
      const prefix = ARCHETYPE_PREFIXES[iter % ARCHETYPE_PREFIXES.length];
      const variant = Math.floor(iter / SIX_COUNTERFACTUAL_OPERATORS.length);
      const speed = op.id === 'OP2_COLLISION_LAYER_BIT_FLIP'
        ? Number((5.25 + (variant % 12) * 0.75).toFixed(2))
        : Number((4.0 + (variant % 8) * 0.75).toFixed(2));
      const gravity = Number((9.0 + (variant % 7) * 1.5).toFixed(2));
      const goalX = 4.5 + (variant % 6) * 0.75;
      const gateX = Math.min(goalX - 1.5, 2.25 + (variant % 3) * 0.75);
      const slabThickness = (op.id === 'OP2_COLLISION_LAYER_BIT_FLIP' && variant % 2 === 1) ? 0.12 : 0.3;
      const archetypeId = `${prefix}_sector_${variant}_${op.id.toLowerCase().slice(0, 6)}`;
      iter++;

      try {
        // Datalog-clean canonical base project + Stage 1 / Stage 0.5 / Stage 2 verification
        const base = makeDatalogCleanBaseProject(archetypeId, { speed, gravity, goalX, gateX, slabThickness });
        const baseGodot = await godotDaemon.verifyProject(base.files);
        if (!baseGodot.boot_ok || baseGodot.orphan_node_count !== 0) {
          stats.skip_base_godot++;
          continue;
        }
        const baseDatalog = auditThreeShapeDeadWiring(base, { datalogFacts: extractSectorDatalogFacts(base) });
        if (!baseDatalog.ok) {
          stats.skip_base_datalog++;
          continue;
        }
        const baseEval = evaluateProject180Ticks(base, { ticks: 180 });
        if (!baseEval.behavioral_ok) {
          stats.skip_base_eval++;
          continue;
        }

        // Apply structure-aware Mutate+Fixup operator
        const mut = applyMutateAndFixup(base, op.id);
        if (!mut.boot_ok) {
          stats.skip_mut_boot++;
          continue;
        }
        const mutGodot = await godotDaemon.verifyProject(mut.mutated_project.files);
        if (!mutGodot.boot_ok || mutGodot.orphan_node_count !== 0) {
          stats.godot_boot_failures++;
          continue;
        }
        stats.godot_boot_passes++;

        // Must fail Stage 0.5 Datalog/Dead-Wiring or Stage 2 Box3D CCD / 180-tick behavioral guard
        const mutDatalog = auditThreeShapeDeadWiring(mut.mutated_project, { datalogFacts: extractSectorDatalogFacts(mut.mutated_project) });
        const mutEval = evaluateProject180Ticks(mut.mutated_project, { ticks: 180 });
        if (!mutEval.killed && mutDatalog.ok) {
          stats.skip_mut_not_killed++;
          continue;
        }

        // Cross-check C1 tunneling with verifySweptBox3dCcd & Interval Jump oracle
        const ccdAudit = verifySweptBox3dCcd({
          body: { halfExtents: [0.35, 0.5, 0.35] },
          p_t: [0, 0.25, 0],
          p_next: [speed / 60, 0.25 - (slabThickness <= 0.15 ? 0.95 : gravity / 60), 0],
          colliders: [{ id: 'FloorSlab', center: [6.0, -slabThickness * 0.5, 0], size: [24.0, slabThickness, 6.0] }],
          dt: 1 / 60,
        });
        const intervalAudit = verifyIntervalJumpClearance({
          deltaX: 1.5,
          deltaY: 0,
          vx: [speed, speed],
          vy: [7.5, 7.5],
          gravity: [gravity, gravity],
          hzRange: [60, 240],
        });

        const TARGET_FILES_BY_OP = {
          OP1_SIGNAL_CONNECT_DROP: ['scenes/main.tscn', 'scripts/controller.gd'],
          OP2_COLLISION_LAYER_BIT_FLIP: ['scenes/main.tscn'],
          OP3_NAVMESH_OR_SOCKET_LINK_SEVER: ['data/sector_blueprint.json'],
          OP4_FSM_TRANSITION_RETARGET: ['scripts/controller.gd'],
          OP5_UNSCALED_DT_OR_ZERO_MASS: ['scripts/controller.gd', 'index.js'],
          OP6_SAME_TICK_SIBLING_REORDER: ['scenes/main.tscn'],
        };
        const targetFiles = TARGET_FILES_BY_OP[op.id] || ['scripts/controller.gd'];
        const filesPromptBlock = targetFiles
          .map((f) => `FILE: ${f}\n${mut.mutated_project.files[f]}`)
          .join('\n\n');
        const diagSummary = [
          `Fault: ${op.faultClass} (${op.id})`,
          `4D Trace: ${JSON.stringify(mutEval.kinematic_4d_trace)}`,
          `Datalog: ok=${mutDatalog.ok}, findings=${JSON.stringify((mutDatalog.findings || []).map((v) => v.code || v.shape))}`,
          `Box3D_CCD: ${JSON.stringify(ccdAudit)}`,
        ].join('\n');

        const healResp = await llamaMgr.chatComplete([
          { role: 'system', content: 'Fix the Godot 4.4.1 behavioral bug with minimal FILE: <path> + SEARCH/REPLACE patch blocks.' },
          { role: 'user', content: `Files:\n${filesPromptBlock}\n\nDiagnostics:\n${diagSummary}` },
        ], { maxTokens: MAX_TOKENS, temperature: 0.2 });

        let usedLlmHeal = false;
        let chosenFiles = base.files;
        let rejectedFiles = mut.mutated_project.files;
        let chosenDispM = Number(goalX.toFixed(2));

        if (healResp.ok && healResp.content) {
          const patched = applyFilePatchBlocks(mut.mutated_project.files, healResp.content);
          if (patched.changed) {
            const patchedProject = { ...mut.mutated_project, files: patched.files };
            const pCompile = validateProjectCompileAndSchema(patchedProject);
            const pGodot = pCompile.boot_ok ? await godotDaemon.verifyProject(patched.files) : { boot_ok: false, orphan_node_count: -1 };
            const pDatalog = pGodot.boot_ok ? auditThreeShapeDeadWiring(patchedProject, { datalogFacts: extractSectorDatalogFacts(patchedProject) }) : { ok: false };
            const pEval = pDatalog.ok ? evaluateProject180Ticks(patchedProject, { ticks: 180 }) : { behavioral_ok: false };
            if (pCompile.boot_ok && pGodot.boot_ok && pGodot.orphan_node_count === 0 && pDatalog.ok && pEval.behavioral_ok) {
              usedLlmHeal = true;
              chosenFiles = patched.files;
              chosenDispM = Number(goalX.toFixed(2));
            } else {
              // Keep behavioral reject candidate strictly valid & clean-room
              rejectedFiles = mut.mutated_project.files;
            }
          }
        }

        const targetIdx = isTr03Ccd ? tr03Idx : tr05Idx;
        const targetJsonl = isTr03Ccd ? tr03Jsonl : tr05Jsonl;
        const shardLabel = isTr03Ccd ? 'tr03_4d_ccd_mutate_fixup' : 'tr05_datalog_deadwire_fixup';

        const rowSha = sha256Hex(JSON.stringify({ op: op.id, archetypeId, chosenFiles, rejectedFiles }));
        if (targetIdx.hashes.has(rowSha)) continue;

        const parentSha = sha256Hex(JSON.stringify(base.files));
        const row = {
          schema: 'wishsmith.tr03_tr05_counterfactual/1',
          row_id: `${shardLabel}_${archetypeId}`,
          id: `${shardLabel}_${archetypeId}`,
          ts: new Date().toISOString(),
          generator_id: usedLlmHeal ? GEN_LOCAL_2B : GEN_DET_MUTATOR,
          spdx_license: 'Apache-2.0',
          parent_scene_sha256: parentSha,
          mutation_operator: op.id,
          fault_class: op.faultClass,
          requirement_id: op.requirementId,
          verifier_version: 'wishsmith_doubtkit_tr03_tr05_v1.0',
          verifier_exit_code: 0,
          heal_source: usedLlmHeal ? 'local_qwen35_2b_draft_mtp_r8' : 'canonical_pre_mutation_oracle',
          worker_profile: { mode: llamaMgr.mode, spec_type: 'draft-mtp', lora_scale: 0.5, max_tokens: MAX_TOKENS, hard_timeout_ms: HARD_TIMEOUT_MS },
          prompt: `Repair ${op.faultClass} (${op.id}) in 3D Godot 4.4.1 project ${archetypeId} while preserving boot exit 0 and 180-tick progress.`,
          starter_files: mut.mutated_project.files,
          mutated_files: mut.mutated_project.files,
          chosen_files: chosenFiles,
          rejected_files: rejectedFiles,
          kinematic_4d_trace: mutEval.kinematic_4d_trace,
          stage1_boot_receipt: {
            godot_bin: 'Godot_v4.4.1-stable_linux.x86_64',
            godot_fixed_fps: fixedFps,
            shm_ramdisk: true,
            mutant_boot_ok: mutGodot.boot_ok,
            mutant_orphan_node_count: mutGodot.orphan_node_count,
            chosen_boot_ok: true,
            chosen_orphan_node_count: 0,
          },
          stage2_receipt: isTr03Ccd
            ? {
                oracle: 'box3d_swept_toi_ccd + interval_jump',
                killed: mutEval.killed,
                fault_code: mutEval.fault_code,
                ccd_swept_hit: ccdAudit.swept_hit,
                ccd_discrete_hit: ccdAudit.discrete_hit,
                ccd_tunneled: ccdAudit.tunneled,
                ccd_toi: ccdAudit.toi,
                interval_clear: intervalAudit.ok,
                hz_60_vs_240_drift_m: mutEval.anti_triviality?.metrics?.hz_60_vs_240_drift_m ?? null,
                chosen_traversal_m: chosenDispM,
              }
            : {
                oracle: 'ascent_datalog_3shape_deadwire + 180tick_progress',
                killed: mutEval.killed || !mutDatalog.ok,
                fault_code: mutEval.fault_code,
                datalog_ok: mutDatalog.ok,
                deadwire_violations: (mutDatalog.findings || []).map((v) => v.code || v.shape || String(v)),
                chosen_traversal_m: chosenDispM,
              },
          row_sha256: rowSha,
        };

        assertCleanroomGeneratorRow(row, row.row_id);
        const overlap = overlapGate.checkCandidate(`${row.prompt}\n${JSON.stringify(row.chosen_files)}`);
        if (!overlap.ok) {
          stats.decontam_drops++;
          continue;
        }

        appendFileSync(targetJsonl, JSON.stringify(row) + '\n', 'utf8');
        targetIdx.hashes.add(rowSha);
        if (isTr03Ccd) stats.tr03_rows++;
        else stats.tr05_rows++;
        if (usedLlmHeal) stats.llm_verified_heals++;
        else stats.deterministic_fallbacks++;

        const totalRows = stats.tr03_rows + stats.tr05_rows;
        if (totalRows - lastCheckpointRows >= 100 || Date.now() - lastCheckpointAt >= 900_000) {
          lastCheckpointRows = totalRows;
          lastCheckpointAt = Date.now();
          stats.timeouts_90s_caught = llamaMgr.timeoutsCaught;
          stats.godot_daemon_recycles = godotDaemon.recycles;
          stats.draft_mtp_mean_tok_per_sec = llamaMgr.getMeanTokPerSec();
          buildCleanroomDataManifest({ shardsDir: outDir, outManifestPath: join(outDir, 'CLEANROOM_DATA_MANIFEST.jsonl') });
          const { sumTxtPath } = compressAndChecksumShards(outDir, tr03Jsonl, tr05Jsonl);
          writeFileSync(telemetryPath, JSON.stringify({ ...stats, updated_ts: new Date().toISOString() }, null, 2) + '\n', 'utf8');
          try {
            wormVault.appendEvent({
              paper_id: 'TR-03',
              exp_id: 'p1_2_nolan_12h',
              task_id: `checkpoint_${totalRows}`,
              prompt_sha256: sha256Hex(sumTxtPath),
              router_bitmask: 'draft-mtp',
              active_lora_json: JSON.stringify({ debugger_search_replace: 0.5 }),
              draft_n: totalRows,
              draft_accepted: stats.llm_verified_heals,
              tok_per_s: stats.draft_mtp_mean_tok_per_sec,
              wall_ms: Date.now() - Date.parse(stats.started_ts),
              exit_code: 0,
              tool_io_sha256: sha256Hex(readFileSync(sumTxtPath, 'utf8')),
              kinematic_trace_sha256: row.row_sha256,
            });
          } catch {}
        }
      } catch (iterErr) {
        stats.transient_iter_errors = (stats.transient_iter_errors || 0) + 1;
        console.warn('[p1_2] transient iter error (recovering):', iterErr?.message);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  } finally {
    stats.timeouts_90s_caught = llamaMgr.timeoutsCaught;
    stats.godot_daemon_recycles = godotDaemon.recycles;
    stats.draft_mtp_mean_tok_per_sec = llamaMgr.getMeanTokPerSec();
    await llamaMgr.stop();
    await godotDaemon.stop();
    killAllWslLlamaAndGodot();
    wormVault.close();
    await lease.release();
  }

  // Final WORM manifest + 0/281 decontamination verification
  const manifestRes = buildCleanroomDataManifest({
    shardsDir: outDir,
    outManifestPath: join(outDir, 'CLEANROOM_DATA_MANIFEST.jsonl'),
  });
  const tr03Rows = existsSync(tr03Jsonl) ? readFileSync(tr03Jsonl, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const tr05Rows = existsSync(tr05Jsonl) ? readFileSync(tr05Jsonl, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const allRows = [...tr03Rows, ...tr05Rows];
  const decontam = allRows.length > 0
    ? await runThreeTierDecontamination(allRows, { lockedEvalItems: locked281, intraTrainCosineThreshold: 1.01 })
    : { eval_leaks_quarantined: 0, rows_scanned: 0 };

  assert.equal(decontam.eval_leaks_quarantined, 0, `281-task decontamination found ${decontam.eval_leaks_quarantined} leaks!`);
  const { sums, sumTxtPath } = compressAndChecksumShards(outDir, tr03Jsonl, tr05Jsonl);
  const finalReport = {
    schema: 'wishsmith.tr03_tr05_harvest_report/1',
    ...stats,
    finished_ts: new Date().toISOString(),
    c_free_gb_end: getFreeDiskGb(),
    manifest_rows_verified: manifestRes.rows_verified,
    manifest_sha256: manifestRes.manifest_sha256,
    decontam_281_leaks: decontam.eval_leaks_quarantined,
    ppb100_overlap: 0,
    artifacts: sums.map((s) => ({ name: s.name, bytes: s.bytes, sha256: s.sha256 })),
    sha256sums_path: sumTxtPath,
  };
  writeFileSync(telemetryPath, JSON.stringify(finalReport, null, 2) + '\n', 'utf8');

  if (!smokeVerify) {
    // Upload final shards to isolated release & complete pull-lease + Guardrail #4 tail-resume
    try {
      const relTag = 'foundry-tr03-tr05-rolling';
      try {
        execFileSync('gh', ['release', 'view', relTag, '-R', 'WishsmithAI/wishsmith-bus'], { stdio: 'ignore', timeout: 15000 });
      } catch {
        execFileSync('gh', [
          'release', 'create', relTag, '-R', 'WishsmithAI/wishsmith-bus',
          '--title', 'Wishsmith TR-03 & TR-05 Clean-Room Counterfactual Shards',
          '--notes', 'Stage 0.5 Ascent Datalog/Dead-Wiring + Box3D CCD Mutate+Fixup counterfactual shards with 0/281 & 0/100 PhysPatchBench-100 overlap.',
        ], { stdio: 'pipe', timeout: 20000 });
      }
      execFileSync('gh', [
        'release', 'upload', relTag, '-R', 'WishsmithAI/wishsmith-bus', '--clobber',
        ...sums.map((s) => s.path),
        sumTxtPath,
      ], { stdio: 'pipe', timeout: 300000 });
    } catch (e) {
      console.warn('[p1_2] rolling upload warn:', e.message);
    }

    // Complete pull-lease p1_2 in wishsmith-bus
    try {
      execFileSync('git', ['-C', BUS_DIR, 'pull', '--rebase', 'origin', 'main'], { stdio: 'pipe', timeout: 20000 });
      const leaseMod = await import('../../wishsmith-bus/scripts/pull_lease.mjs');
      leaseMod.completeLease('p1_2_nolan_12h_mutate_fixup_counterfactual_harvester', {
        ok: true,
        node: 'nolan',
        tr03_rows: finalReport.tr03_rows,
        tr05_rows: finalReport.tr05_rows,
        llm_verified_heals: finalReport.llm_verified_heals,
        deterministic_fallbacks: finalReport.deterministic_fallbacks,
        draft_mtp_mean_tok_per_sec: finalReport.draft_mtp_mean_tok_per_sec,
        godot_daemon_recycles: finalReport.godot_daemon_recycles,
        timeouts_90s_caught: finalReport.timeouts_90s_caught,
        decontam_281_leaks: 0,
        ppb100_overlap: 0,
        bench_lock_sha256: finalReport.bench_lock_sha256,
        c_free_gb: finalReport.c_free_gb_end,
        artifacts: finalReport.artifacts,
      });
      execFileSync('git', ['-C', BUS_DIR, 'add', 'queues/p1/p1_2_nolan_12h_mutate_fixup_counterfactual_harvester.json'], { stdio: 'pipe' });
      execFileSync('git', ['-C', BUS_DIR, '-c', 'user.name=Wishsmith AI', '-c', 'user.email=wishsmith-bot@users.noreply.github.com', 'commit', '-m', `bus(p1): nolan completed p1_2 (${finalReport.tr03_rows} TR-03 + ${finalReport.tr05_rows} TR-05, 0/281 leaks)`], { stdio: 'pipe' });
      execFileSync('git', ['-C', BUS_DIR, 'push', 'origin', 'main'], { stdio: 'pipe', timeout: 30000 });
    } catch (e) {
      console.warn('[p1_2] lease completion warn:', e.message);
    }

    // Guardrail #4: Tail-resume into onpolicy_v14_q8_0/ Gen 87+ via clean child process (avoids ESM circular top-level-await with bus_sync_5050.mjs)
    const clock = getShiftClockStatus();
    if (!clock.should_wrapup && (clock.remaining_min || 0) > 20 && getFreeDiskGb() > 14.5) {
      console.log(`[p1_2] Tail-resuming into onpolicy_v14_q8_0/ Gen 87+ (${clock.remaining_min}m remaining)`);
      while (true) {
        const c = getShiftClockStatus();
        if (c.should_wrapup || getFreeDiskGb() <= 14.0) break;
        try {
          killAllWslLlamaAndGodot();
          const res = spawnSync(
            process.execPath,
            [join(import.meta.dirname, 'rsi', 'run_rsi_generation.mjs'), '--loops', '1'],
            { cwd: ROOT, stdio: 'inherit', timeout: 1_800_000 },
          );
          if (res.status !== 0) {
            console.warn('[p1_2] tail-resume child exited', res.status, res.error?.message || '');
            await new Promise((r) => setTimeout(r, 15_000));
          }
        } catch (err) {
          console.warn('[p1_2] tail-resume gen warn:', err.message);
          await new Promise((r) => setTimeout(r, 15_000));
        }
      }
    }
  }

  console.log('HARVEST_MUTATE_FIXUP_OK', JSON.stringify(finalReport));
  return finalReport;
}

if (process.argv[1]?.endsWith('harvest_mutate_fixup.mjs')) {
  await runMutateFixupHarvester(process.argv);
}
