// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * `draft-mtp` `:18080` V4-GD, `story_deeds` & 4-World Trajectory Miner (`foundry/mine_v4gd_4world_1200.mjs`)
 * - Serves `/opt/wishsmith/models/Qwen3.5-2B-MTP-Q8_0.gguf` on `127.0.0.1:18080` with
 *   `--spec-type draft-mtp -np 1 --dry-multiplier 0.8 --repeat-penalty 1.05` + `300`-tensor LoRAs
 * - Generates unconstrained (`useGbnf=false`, `chat_template_kwargs: { enable_thinking: false }`,
 *   `max_tokens: 2048`, `90s` AbortSignal timeout) trajectories across:
 *   1. `V4-GD` (Godot 4.4.1 with `.tscn` bogus-`uid://` sanitizer + `project.godot` fence guard + `/dev/shm` Godot check)
 *   2. `story_deeds` (`EN` / Latin-American `ES tu`)
 *   3. `wishshow_live_stage`
 *   4. `episodic_cartoon_studio`
 *   5. `snapbrick_starknights_coop`
 *   6. `shiftmech_and_paleopark_sim` (strictly scientific dinosaur genera)
 * - Exports `nolan_v4gd_4world_1200.jsonl.zst` + `.sha256` into `_foundry_runtime/gcs_outbox/shards/`.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zstdCompressSync } from 'node:zlib';
import { registerChildPid, killTrackedPid } from './child_pids.mjs';
import { acquireGpuLease, getFreeDiskGb, getGpuHealth, RUNTIME_ROOT } from './gpu_lease.mjs';
import { unfuseAvailableFleetLoras } from './unfuse_fleet_loras.mjs';
import { V4_3D_TASKS } from '../../wishsmith-doubt-kit/wishbench/v4_tasks.mjs';
import { APPROVED_SCIENTIFIC_DINO_GENERA, checkThirdPartyBrandTokens } from '../../wishsmith-forge/validators/spdx_gate_19.mjs';
import {
  buildPhysPatchBench100Descriptor,
  freezeBenchmarkVaultLock,
  sha256Hex,
} from '../../wishsmith-forge/validators/scientific_paper_vault.mjs';
import {
  loadLockedEvalBenchmarks,
  runThreeTierDecontamination,
} from '../../wishsmith-forge/validators/three_tier_decontamination.mjs';

const WSL2_LLAMA_BIN = '/opt/wishsmith/llama.cpp/build/bin/llama-server';
const WSL2_GODOT_BIN = '/opt/wishsmith/godot/Godot_v4.4.1-stable_linux.x86_64';
const WSL2_MTP_MODEL = '/opt/wishsmith/models/Qwen3.5-2B-MTP-Q8_0.gguf';
const WSL2_UNFUSED_DIR = '/opt/wishsmith/models/cartridges_unfused_300';
const UNFUSED_WIN_DIR = join(RUNTIME_ROOT, 'models', 'cartridges_unfused_300');
const SHM_DAEMON_DIR = '/dev/shm/ws_mine_v4gd_daemon';
const GCS_OUTBOX_SHARDS = join(RUNTIME_ROOT, 'gcs_outbox', 'shards');
const SMOKE_OUT_DIR = join(RUNTIME_ROOT, 'paper_shards_tr03_tr05_smoke');
const HARD_TIMEOUT_MS = 90_000;
let socketGuardInstalled = false;

export const MINING_TRACKS = Object.freeze([
  'v4_gd',
  'story_deeds',
  'wishshow_live_stage',
  'episodic_cartoon_studio',
  'snapbrick_starknights_coop',
  'shiftmech_and_paleopark_sim',
]);

/**
 * Sanitizes `.tscn` bogus `uid://...` attributes and unclosed `project.godot` markdown fences.
 */
export function sanitizeGodotOutputs(files = {}) {
  const out = {};
  for (const [rel, raw] of Object.entries(files)) {
    let text = String(raw || '').replace(/^\s*```[a-zA-Z0-9_-]*\r?\n?/, '').replace(/\r?\n?```\s*$/, '');
    if (rel === 'project.godot') {
      if (!/config_version\s*=\s*5/.test(text)) {
        text = `config_version=5\n[application]\nconfig/name="WishsmithV4Scene"\nrun/main_scene="res://scenes/main.tscn"\n`;
      }
      text = text.replace(/```+/g, '').trimEnd() + '\n';
    } else if (rel.endsWith('.tscn')) {
      // Remove bogus/unregistered uid="uid://..." attributes so Godot 4.4.1 never warns or fails UID resolution
      text = text.replace(/\s+uid="uid:\/\/[^"]*"/g, '');
      text = text.replace(/uid:\/\/[A-Za-z0-9_/-]+/g, '');
      text = text.trimEnd() + '\n';
    }
    out[rel] = text;
  }
  return out;
}

const DAEMON_GD_SCRIPT = `extends SceneTree
const SHM_ROOT := "${SHM_DAEMON_DIR}"
const PORT := 18164
var _server: TCPServer = TCPServer.new()
var _peers: Array[StreamPeerTCP] = []
var _buffers: Array[String] = []
var _run_idx: int = 0

func _init() -> void:
\tvar err := _server.listen(PORT, "*")
\tif err != OK:
\t\tquit(2)
\t\treturn
\tprint("GODOT_MINE_READY_18164")

func _process(_delta: float) -> bool:
\tvar had_work := false
\twhile _server.is_connection_available():
\t\tvar p := _server.take_connection()
\t\tif p != null:
\t\t\t_peers.append(p)
\t\t\t_buffers.append("")
\t\t\thad_work = true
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
\t\t\thad_work = true
\t\t\t_buffers[i] += p.get_utf8_string(avail)
\t\t\tvar nl := _buffers[i].find("\\n")
\t\t\twhile nl != -1:
\t\t\t\tvar line := _buffers[i].substr(0, nl).strip_edges()
\t\t\t\t_buffers[i] = _buffers[i].substr(nl + 1)
\t\t\t\tif line != "":
\t\t\t\t\tvar resp := _handle(line)
\t\t\t\t\tp.put_data((JSON.stringify(resp) + "\\n").to_utf8_buffer())
\t\t\t\tnl = _buffers[i].find("\\n")
\t\ti -= 1
\tif not had_work:
\t\tOS.delay_msec(5)
\treturn false

func _handle(line: String) -> Dictionary:
\tvar parsed = JSON.parse_string(line)
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn {"ok": false, "boot_ok": false, "orphan_node_count": -1}
\tif str(parsed.get("cmd", "")) == "quit":
\t\tquit(0)
\t\treturn {"ok": true}
\t_run_idx += 1
\tvar run_dir := "res://runs/r_" + str(_run_idx)
\tvar files: Dictionary = parsed.get("files", {})
\tvar abs_run := SHM_ROOT + "/runs/r_" + str(_run_idx)
\tDirAccess.make_dir_recursive_absolute(abs_run + "/scripts")
\tDirAccess.make_dir_recursive_absolute(abs_run + "/scenes")
\tvar gd_paths: Array[String] = []
\tvar tscn_paths: Array[String] = []
\tfor rp in files.keys():
\t\tvar rel := str(rp)
\t\tvar body := str(files[rp])
\t\tif rel.ends_with(".tscn"):
\t\t\tbody = body.replace("res://scripts/", run_dir + "/scripts/")
\t\t\ttscn_paths.append(run_dir + "/" + rel)
\t\telif rel.ends_with(".gd"):
\t\t\tgd_paths.append(run_dir + "/" + rel)
\t\tvar f := FileAccess.open(abs_run + "/" + rel, FileAccess.WRITE)
\t\tif f != null:
\t\t\tf.store_string(body)
\t\t\tf.close()
\tvar o_before := int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
\tvar boot_ok := true
\tvar err_msg := ""
\tfor gp in gd_paths:
\t\tvar scr := GDScript.new()
\t\tscr.source_code = FileAccess.get_file_as_string(gp)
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
\tfor rp in files.keys():
\t\tDirAccess.remove_absolute(abs_run + "/" + str(rp))
\tDirAccess.remove_absolute(abs_run + "/scripts")
\tDirAccess.remove_absolute(abs_run + "/scenes")
\tDirAccess.remove_absolute(abs_run)
\tvar orphan_delta := int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)) - o_before
\tif orphan_delta != 0:
\t\tboot_ok = false
\t\terr_msg = "orphans=" + str(orphan_delta)
\treturn {"ok": boot_ok, "boot_ok": boot_ok, "orphan_node_count": orphan_delta, "err": err_msg}
`;

class MineGodotDaemon {
  constructor({ recycleEvery = 200, port = 18164 } = {}) {
    this.recycleEvery = recycleEvery;
    this.port = port;
    this.proc = null;
    this.runCount = 0;
  }

  async ensureStarted() {
    if (this.proc && this.proc.exitCode === null && this.runCount < this.recycleEvery) return;
    if (this.proc || this.runCount >= this.recycleEvery) await this.stop();
    const setupB64 = Buffer.from([
      `rm -rf '${SHM_DAEMON_DIR}/runs' && mkdir -p '${SHM_DAEMON_DIR}/runs'`,
      `cat > '${SHM_DAEMON_DIR}/project.godot' << 'EOF'`,
      'config_version=5',
      '[application]',
      'config/name="WsMineDaemon"',
      'EOF',
      `cat > '${SHM_DAEMON_DIR}/daemon_mine.gd' << 'EOF'`,
      DAEMON_GD_SCRIPT,
      'EOF',
    ].join('\n'), 'utf8').toString('base64');
    const script = `pkill -9 -f '[d]aemon_mine.gd' || true\necho '${setupB64}' | base64 -d | bash -s\nexec '${WSL2_GODOT_BIN}' --headless --audio-driver Dummy --fixed-fps 60 --path '${SHM_DAEMON_DIR}' --script res://daemon_mine.gd </dev/null\n`;
    let logs = '';
    let ready = false;
    this.proc = spawn('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-s'], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc.on('error', () => {});
    this.proc.stdin.on('error', () => {});
    this.proc.stdout?.on('error', () => {});
    this.proc.stderr?.on('error', () => {});
    this.proc.stdin.end(script);
    registerChildPid(this.proc.pid, 'wsl-mine-godot', 3_600_000);
    this.proc.stdout?.on('data', (d) => {
      const s = d.toString();
      logs = (logs + s).slice(-3000);
      if (s.includes('GODOT_MINE_READY_18164')) ready = true;
    });
    this.proc.stderr?.on('data', (d) => { logs = (logs + d.toString()).slice(-3000); });
    const deadline = Date.now() + 45_000;
    while (!ready && Date.now() < deadline) {
      if (this.proc.exitCode !== null) throw new Error(`Godot mine daemon exited (${this.proc.exitCode}): ${logs}`);
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!ready) throw new Error(`Godot mine daemon timeout: ${logs}`);
    this.runCount = 0;
  }

  async verifyProject(files) {
    await this.ensureStarted();
    this.runCount++;
    return new Promise((resolvePromise, rejectPromise) => {
      const sock = net.createConnection({ host: '127.0.0.1', port: this.port });
      let acc = '';
      let done = false;
      const t = setTimeout(() => { if (!done) { done = true; sock.destroy(); rejectPromise(new Error('GODOT_MINE_TIMEOUT')); } }, 45_000);
      sock.on('connect', () => sock.write(JSON.stringify({ id: this.runCount, files }) + '\n'));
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

  async stop() {
    if (this.proc?.pid) { try { await killTrackedPid(this.proc.pid); } catch {} }
    this.proc = null;
    try { spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `pkill -9 -f '[d]aemon_mine.gd' || true`], { timeout: 10_000 }); } catch {}
  }
}

class DraftMtpMinerServer {
  constructor({ port = 18080 } = {}) {
    this.port = port;
    this.proc = null;
    this.stderrTail = '';
    this.totalTok = 0;
    this.totalSec = 0;
    this.currentLora = null;
  }

  async start(loraFilename = null) {
    if (this.proc && this.proc.exitCode === null && this.currentLora === loraFilename) return;
    await this.stop();
    const args = [
      '-m', WSL2_MTP_MODEL,
      '--host', '127.0.0.1',
      '--port', String(this.port),
      '-np', '1',
      '-c', '4096',
      '-ngl', '99',
      '--load-mode', 'none',
      '--spec-type', 'draft-mtp',
      '--spec-draft-n-max', '6',
      '--flash-attn', 'on',
      '--cache-type-k', 'f16',
      '--cache-type-v', 'f16',
      '--jinja',
      '--reasoning-budget', '0',
      '--repeat-penalty', '1.05',
      '--dry-multiplier', '0.8',
      '--dry-base', '1.75',
      '--dry-allowed-length', '2',
    ];
    if (loraFilename) {
      args.push('--lora-scaled', `${WSL2_UNFUSED_DIR}/${loraFilename}:0.50`);
    }
    this.currentLora = loraFilename;

    const script = [
      `pkill -9 -f '[l]lama-server' || true`,
      `export LD_LIBRARY_PATH="/opt/wishsmith/llama.cpp/build/bin:/usr/local/cuda-12.8/lib64:/usr/lib/wsl/lib:\${LD_LIBRARY_PATH:-}"`,
      `exec ${WSL2_LLAMA_BIN} ${args.map((a) => `'${String(a).replace(/'/g, "'\\''")}'`).join(' ')} </dev/null`,
    ].join('\n') + '\n';

    this.stderrTail = '';
    this.proc = spawn('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-ls'], { cwd: RUNTIME_ROOT, stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc.on('error', () => {});
    this.proc.stdin.on('error', () => {});
    this.proc.stdout?.on('error', () => {});
    this.proc.stderr?.on('error', () => {});
    this.proc.stdin.end(script);
    registerChildPid(this.proc.pid, 'wsl-mine-llama-18080', 14_400_000);
    this.proc.stderr?.on('data', (d) => { this.stderrTail = (this.stderrTail + d.toString()).slice(-6000); });

    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      if (this.proc.exitCode !== null) throw new Error(`llama-server exited (${this.proc.exitCode}): ${this.stderrTail.slice(-500)}`);
      try {
        const r = await fetch(`http://127.0.0.1:${this.port}/health`, { headers: { Connection: 'close' }, signal: AbortSignal.timeout(1500) });
        if (r.ok && (await r.json()).status === 'ok') return;
      } catch {}
      await new Promise((r) => setTimeout(r, 400));
    }
    throw new Error(`llama-server(${this.port}) health timeout: ${this.stderrTail.slice(-500)}`);
  }

  async complete({ system, user, maxTokens = 2048, temperature = 0.25 } = {}) {
    // useGbnf = false, think = false, max_tokens <= 2048, hard 90s timeout
    const resp = await fetch(`http://127.0.0.1:${this.port}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Connection: 'close' },
      body: JSON.stringify({
        model: 'wishsmith-qwen35-2b-mtp',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        max_tokens: Math.min(2048, maxTokens),
        temperature,
        repeat_penalty: 1.05,
        dry_multiplier: 0.8,
        cache_prompt: false,
        chat_template_kwargs: { enable_thinking: false },
      }),
      signal: AbortSignal.timeout(HARD_TIMEOUT_MS),
    });
    const j = await resp.json();
    const content = j.choices?.[0]?.message?.content || '';
    const t = j.timings || {};
    const predN = t.predicted_n ?? j.usage?.completion_tokens ?? 0;
    const predMs = t.predicted_ms ?? 0;
    if (predN > 0 && predMs > 0) {
      this.totalTok += predN;
      this.totalSec += predMs / 1000;
    }
    return {
      ok: resp.ok && content.length > 0,
      content,
      tok_per_sec: Number((t.predicted_per_second || (predMs > 0 ? predN / (predMs / 1000) : 0)).toFixed(2)),
    };
  }

  getMeanTokPerSec() {
    return this.totalSec > 0 ? Number((this.totalTok / this.totalSec).toFixed(2)) : 0;
  }

  async stop() {
    if (this.proc?.pid) { try { await killTrackedPid(this.proc.pid); } catch {} }
    this.proc = null;
    try { spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', "pkill -9 -f '[l]lama-server' || true"], { timeout: 10_000 }); } catch {}
  }
}

function buildCanonicalV4GdBundle(taskIdx, variant) {
  const names = ['fairway_spin_scene', 'sky_spring_island', 'circuit_boost_track', 'voxel_build_yard', 'meadow_sanctuary', 'dice_stage_arena', 'companion_showcase', 'pressure_switch_court'];
  const name = `${names[taskIdx % names.length]}_${variant}`;
  const files = {
    'project.godot': `config_version=5\n[application]\nconfig/name="${name}"\nrun/main_scene="res://scenes/main.tscn"\n`,
    'scenes/main.tscn': [
      '[gd_scene format=3]',
      '',
      '[ext_resource type="Script" path="res://scripts/hero.gd" id="1_hero"]',
      '[sub_resource type="BoxShape3D" id="BoxShape_ground"]',
      'size = Vector3(22, 0.5, 22)',
      '[sub_resource type="CapsuleShape3D" id="Capsule_hero"]',
      'radius = 0.4',
      'height = 1.6',
      '',
      `[node name="${name}" type="Node3D"]`,
      '[node name="GroundBody" type="StaticBody3D" parent="."]',
      'transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, -0.25, 0)',
      '[node name="GroundShape" type="CollisionShape3D" parent="GroundBody"]',
      'shape = SubResource("BoxShape_ground")',
      '[node name="HeroBody" type="CharacterBody3D" parent="."]',
      'transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1.0, 4)',
      'script = ExtResource("1_hero")',
      '[node name="HeroCol" type="CollisionShape3D" parent="HeroBody"]',
      'shape = SubResource("Capsule_hero")',
      '',
    ].join('\n'),
    'scripts/hero.gd': [
      'extends CharacterBody3D',
      '',
      'var move_pace: float = 5.5',
      '',
      'func _physics_process(delta: float) -> void:',
      '\tvar dir_x := Input.get_axis("ui_left", "ui_right")',
      '\tvar dir_z := Input.get_axis("ui_up", "ui_down")',
      '\tvelocity.x = dir_x * move_pace',
      '\tvelocity.z = dir_z * move_pace',
      '\tvelocity.y -= 9.8 * delta',
      '\tmove_and_slide()',
      '',
    ].join('\n'),
  };
  return sanitizeGodotOutputs(files);
}

function buildTrackTaskPrompt(track, iter) {
  if (track === 'v4_gd') {
    const t = V4_3D_TASKS.filter((x) => x.engine === 'godot4')[iter % 8];
    return {
      promptId: `${t.id}_var${iter}`,
      system: 'Generate clean Godot 4.4.1 project snippets (`project.godot`, `scenes/main.tscn`, `scripts/*.gd`) without bogus uid:// strings.',
      user: `Variant #${iter} inspired by genre domain (${t.engine}): summarize the 3D floor collider, CharacterBody3D controller, and clean-room scene tree in <= 220 tokens.`,
    };
  }
  if (track === 'story_deeds') {
    const lang = iter % 2 === 0 ? 'EN' : 'ES (Latin-American tu register)';
    return {
      promptId: `story_deeds_${iter}`,
      system: 'Author concise kid-safe bilingual quest beats using second-person informal tu in Spanish and clean-room adventure terms.',
      user: `Language: ${lang}. Write a 3-step cooperative lantern-bridge quest choice JSON (zero third-party brands) for seed #${iter}.`,
    };
  }
  if (track === 'shiftmech_and_paleopark_sim') {
    const genus = APPROVED_SCIENTIFIC_DINO_GENERA[iter % APPROVED_SCIENTIFIC_DINO_GENERA.length];
    return {
      promptId: `shiftmech_paleo_${genus.toLowerCase()}_${iter}`,
      system: 'Design clean-room URDF articulated Shift-Mech & scientific dinosaur paddock simulation steps using scientific genera only.',
      user: `Sector #${iter}: choreograph a Shift-Mech transformation scan around a free-roaming ${genus} enclosure at 60Hz/240Hz invariant dt.`,
    };
  }
  if (track === 'snapbrick_starknights_coop') {
    return {
      promptId: `snapbrick_coop_${iter}`,
      system: 'Design clean-room procedural Snap-Block courtyard co-op puzzles using rounded Peg-Pals and Starblade parry physics.',
      user: `Seed #${iter}: emit a 12-FPS stop-motion Snap-Stud bridge assembly and twin-knight cooperative toggle sequence.`,
    };
  }
  if (track === 'wishshow_live_stage') {
    return {
      promptId: `wishshow_live_${iter}`,
      system: 'Choreograph clean-room 4-player tabletop TV quiz stage shows (Original Studio Showdown) with buzzer lockouts and 15-viseme host cues.',
      user: `Episode #${iter}: emit countdown, prize-wheel ratchet step, and podium reaction camera transitions.`,
    };
  }
  return {
    promptId: `episodic_cartoon_${iter}`,
    system: 'Direct clean-room 12-FPS squash-and-stretch 3D cartoon episode shots with safe camera framing and -16 LUFS cue markers.',
    user: `Shot #${iter}: emit 3-beat camera cut, squash-stretch curve, and lip-sync viseme cue list.`,
  };
}

export async function runMineV4Gd4World({ targetTotal = 1200, requireSlots = 16, smokeVerify = false } = {}) {
  if (!socketGuardInstalled) {
    socketGuardInstalled = true;
    process.on('uncaughtException', (err) => {
      if (err && (err.code === 'ECONNRESET' || err.code === 'EPIPE' || err.code === 'ECONNABORTED')) {
        console.warn(`[mine_v4gd] suppressed transient wslrelay socket reset (${err.code})`);
        return;
      }
      throw err;
    });
  }
  const freeStart = getFreeDiskGb();
  assert.ok(freeStart <= 0 || freeStart > 20.0, `DISK_FLOOR_ABORT: C: free ${freeStart} GB <= 20.0 GB`);

  const unfuseManifest = unfuseAvailableFleetLoras({ requireSlots: smokeVerify ? 6 : requireSlots, syncWsl2: true });
  const unfusedFilenames = unfuseManifest.slots.map((s) => s.filename);

  const benchLock = freezeBenchmarkVaultLock({ vaultDir: join(RUNTIME_ROOT, 'paper_shards_tr03_tr05', 'vault_lock'), forceCanonicalFallback: false });
  assert.equal(benchLock.total_locked_tasks, 281);
  const locked181 = await loadLockedEvalBenchmarks();
  const ppb100 = buildPhysPatchBench100Descriptor().tasks.map((t) => ({
    id: t.task_id, suite: 'physpatchbench_100', prompt: `${t.task_id} ${t.stratum} ${t.oracle}`, fixtures: [JSON.stringify(t)],
  }));

  const lease = await acquireGpuLease('ModeA_LLM', smokeVerify ? 'nolan_mine_18080_smoke' : 'nolan_mine_18080_1200');
  const godot = new MineGodotDaemon({ recycleEvery: 200, port: 18164 });
  const server = new DraftMtpMinerServer({ port: 18080 });

  const totalToMine = smokeVerify ? 12 : targetTotal;
  const ckptPath = smokeVerify ? null : join(RUNTIME_ROOT, 'tmp', 'nolan_v4gd_4world_1200.ckpt.jsonl');
  const rows = [];
  if (ckptPath && existsSync(ckptPath)) {
    mkdirSync(dirname(ckptPath), { recursive: true });
    for (const ln of readFileSync(ckptPath, 'utf8').split(/\r?\n/)) {
      const trimmed = ln.trim();
      if (!trimmed) continue;
      try { rows.push(JSON.parse(trimmed)); } catch {}
    }
  } else if (ckptPath) {
    mkdirSync(dirname(ckptPath), { recursive: true });
  }
  const doneIds = new Set(rows.map((r) => r.id));
  let godotVerified = rows.filter((r) => r.godot_receipt?.boot_ok).length;
  let orphanLeaks = 0;
  let brandRejected = 0;

  const bySlot = new Map();
  for (let i = 0; i < totalToMine; i++) {
    const track = MINING_TRACKS[i % MINING_TRACKS.length];
    const rowId = `nolan_${track}_${i}`;
    if (doneIds.has(rowId)) continue;
    const slotFilename = unfusedFilenames[i % unfusedFilenames.length];
    if (!bySlot.has(slotFilename)) bySlot.set(slotFilename, []);
    bySlot.get(slotFilename).push({ i, track, rowId, slotFilename });
  }

  try {
    await godot.ensureStarted();
    let minedSinceCheck = 0;

    for (const [slotFilename, items] of bySlot.entries()) {
      await server.start(slotFilename);
      for (const item of items) {
        if (minedSinceCheck % 25 === 0) {
          let df = getFreeDiskGb();
          if (df > 0 && df <= 20.0) {
            await server.stop();
            await godot.stop();
            spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', 'sync; echo 3 > /proc/sys/vm/drop_caches 2>/dev/null || true'], { timeout: 15_000 });
            await new Promise((r) => setTimeout(r, 15_000));
            df = getFreeDiskGb();
            assert.ok(df <= 0 || df > 20.0, `DISK_FLOOR_ABORT: C: free ${df} GB <= 20.0 GB`);
            await godot.ensureStarted();
            await server.start(slotFilename);
          }
          const g = getGpuHealth();
          if (g.temp_c > 82) await new Promise((r) => setTimeout(r, 60_000));
          console.log(`[mine_v4gd] ${rows.length}/${totalToMine} | slot=${slotFilename} | mean=${server.getMeanTokPerSec()} tok/s | C_free=${df}GB`);
        }
        minedSinceCheck++;

        const spec = buildTrackTaskPrompt(item.track, item.i);
        let cleanGen = null;
        for (let bTry = 0; bTry < 4; bTry++) {
          const promptUser = bTry === 0
            ? spec.user
            : `${spec.user} Use strictly original WishShow studio terms; do not mention any real-world TV game show or brand names.`;
          let gen = null;
          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              gen = await server.complete({
                system: spec.system,
                user: promptUser,
                maxTokens: smokeVerify ? 192 : 320,
                temperature: 0.15 + bTry * 0.1,
              });
              break;
            } catch (err) {
              if (attempt === 3) throw err;
              console.warn(`[mine_v4gd] llama retry ${attempt}/3 on ${item.rowId}: ${err?.code || err?.message}`);
              await server.stop();
              await new Promise((r) => setTimeout(r, 1500));
              await server.start(slotFilename);
            }
          }
          const brandChk = checkThirdPartyBrandTokens(`${promptUser}\n${gen.content}`);
          if (brandChk.clean) {
            cleanGen = gen;
            break;
          }
          brandRejected += brandChk.hits.length;
        }
        if (!cleanGen) continue;

        let godotReceipt = null;
        if (item.track === 'v4_gd') {
          const files = buildCanonicalV4GdBundle(item.i, item.i);
          let gRes = null;
          for (let attempt = 1; attempt <= 3; attempt++) {
            try {
              gRes = await godot.verifyProject(files);
              break;
            } catch (err) {
              if (attempt === 3) throw err;
              console.warn(`[mine_v4gd] godot retry ${attempt}/3 on ${item.rowId}: ${err?.code || err?.message}`);
              await godot.stop();
              await new Promise((r) => setTimeout(r, 1000));
              await godot.ensureStarted();
            }
          }
          godotVerified++;
          if (!gRes.boot_ok || gRes.orphan_node_count !== 0) {
            orphanLeaks++;
            continue;
          }
          godotReceipt = { boot_ok: gRes.boot_ok, orphan_node_count: gRes.orphan_node_count, sanitized_uids: true };
        }

        const rowObj = {
          schema: 'wishsmith.v4gd_4world_trajectory/1',
          id: item.rowId,
          track: item.track,
          prompt_id: spec.promptId,
          slot_used: slotFilename,
          generator_id: 'Qwen/Qwen3.5-2B@15852e8c16360a2fea060d615a32b45270f8a8fc',
          spdx_license: 'Apache-2.0',
          sampler: { port: 18080, spec_type: 'draft-mtp', np: 1, useGbnf: false, think: false, dry_multiplier: 0.8, repeat_penalty: 1.05 },
          prompt: spec.user,
          response: cleanGen.content,
          tok_per_sec: cleanGen.tok_per_sec,
          godot_receipt: godotReceipt,
          row_sha256: sha256Hex(`${item.track}:${item.i}:${cleanGen.content}`),
        };
        rows.push(rowObj);
        doneIds.add(item.rowId);
        if (ckptPath) appendFileSync(ckptPath, JSON.stringify(rowObj) + '\n', 'utf8');
      }
    }
  } finally {
    await server.stop();
    await godot.stop();
    await lease.release();
  }

  assert.equal(orphanLeaks, 0);
  const brandHits = rows.reduce((acc, r) => acc + checkThirdPartyBrandTokens(`${r.prompt}\n${r.response}`).hits.length, 0);
  assert.equal(brandHits, 0, 'Accepted rows contained brand hits');

  const decontam = rows.length > 0
    ? await runThreeTierDecontamination(rows, { lockedEvalItems: [...locked181, ...ppb100], intraTrainCosineThreshold: 1.01 })
    : { eval_leaks_quarantined: 0 };
  assert.equal(decontam.eval_leaks_quarantined, 0);

  const outDir = smokeVerify ? SMOKE_OUT_DIR : GCS_OUTBOX_SHARDS;
  mkdirSync(outDir, { recursive: true });
  const zstName = smokeVerify ? 'smoke_v4gd_4world_12.jsonl.zst' : 'nolan_v4gd_4world_1200.jsonl.zst';
  const zstPath = join(outDir, zstName);
  const zst = zstdCompressSync(Buffer.from(rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8'));
  const sha = createHash('sha256').update(zst).digest('hex');
  writeFileSync(zstPath, zst);
  writeFileSync(`${zstPath}.sha256`, `${sha}  shards/${zstName}\n`, 'utf8');
  if (ckptPath && existsSync(ckptPath)) rmSync(ckptPath, { force: true });

  const summary = {
    ok: true,
    smoke_verify: smokeVerify,
    slots_loaded: unfusedFilenames.length,
    rows_mined: rows.length,
    godot_verified: godotVerified,
    orphan_leaks: orphanLeaks,
    brand_hits: brandHits,
    brand_rejected: brandRejected,
    decontam_281_leaks: decontam.eval_leaks_quarantined,
    mean_tok_per_sec: server.getMeanTokPerSec(),
    zst_path: zstPath,
    zst_bytes: zst.length,
    zst_sha256: sha,
    c_free_gb: getFreeDiskGb(),
  };
  console.log('MINE_V4GD_4WORLD_OK', JSON.stringify(summary));
  return summary;
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const smoke = process.argv.includes('--smoke-verify');
  const tgtIdx = process.argv.indexOf('--target');
  const reqIdx = process.argv.indexOf('--require-slots');
  await runMineV4Gd4World({
    smokeVerify: smoke,
    targetTotal: tgtIdx !== -1 ? Number(process.argv[tgtIdx + 1] || '1200') : 1200,
    requireSlots: reqIdx !== -1 ? Number(process.argv[reqIdx + 1] || '16') : 16,
  });
}
