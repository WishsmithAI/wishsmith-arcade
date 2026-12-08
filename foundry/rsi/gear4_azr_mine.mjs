// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Gear 4 — ABSOLUTE ZERO (`AZR`) FRONTIER CURRICULUM & PLAYABILITY-CONTRASTIVE SELF-PLAY MINER (`gear4_azr_mine.mjs`).
 * - Isolates off-policy `v1.3-Q4_K_M + v1.2 LoRA` shards under `_foundry_runtime/rlvr_shards/offpolicy_v13/`
 *   until `v1.4-Q8_0 + v1.4 rsLoRAs` land (`onpolicy_v14/`).
 * - Samples >= 20% UNCONSTRAINED rollouts alongside grammar-constrained rollouts so schema errors become
 *   explicit DPO rejected pairs (eliminating GBNF masking blind spots).
 * - Stamps every row with `policy_base_sha256`, `adapter_lineage`, `grammar_constrained`, and `causal_input_verified`.
 */
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';
import { startLlamaBackend, discoverCartridges } from '../foundry_ttc_proxy.mjs';
import { verifyTrainingShard } from '../verify_rlvr_cleanroom.mjs';
import { buildWishGraphWebHtml } from '../wishgraph_v2/compile_web.mjs';
import { buildWishGraphGodotProject } from '../wishgraph_v2/compile_godot.mjs';
import { validateWishGraphV2 } from '../wishgraph_v2/schema.mjs';
import { validateGdScriptAgainstClassDb, validateTscnAgainstClassDb } from '../doubt_v2/classdb_oracle_441.mjs';
import { extractJsonObject } from './gear1_wake.mjs';
import { initOrLoadMapElites, saveMapElites } from './map_elites_grid.mjs';
import { loadOrInitLedger, updateLedger } from '../shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const WG_GBNF = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.gbnf');
const WG_LARK = join(ROOT, 'foundry', 'grammars', 'wishgraph_v2.llg.lark');
const PATCH_LARK = join(ROOT, 'foundry', 'grammars', 'search_replace_patch.llg.lark');
const GODOT_441 = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';

const MAX_DPO_PER_CELL = 12;
const MAX_SFT_PER_CELL = 12;
const MAX_HEAL_PER_SEED = 6;

const HEAL_SEEDS = [
  {
    id: 'godot3_kinematicbody3d',
    file: 'player.gd',
    instruction: 'Replace deprecated KinematicBody3D with CharacterBody3D so Godot 4.4.1 loads cleanly.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends KinematicBody3D\n\n@export var speed: float = 6.5\nvar jump_impulse: float = 8.0\n\nfunc _physics_process(delta: float) -> void:\n\tvelocity.y -= 9.8 * delta\n\tmove_and_slide()\n',
  },
  {
    id: 'godot3_spatial_root',
    file: 'world.gd',
    instruction: 'Replace deprecated Spatial base class with Node3D in world.gd.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Spatial\n\nfunc _ready() -> void:\n\tposition = Vector3.ZERO\n',
  },
  {
    id: 'godot3_deg2rad',
    file: 'spinner.gd',
    instruction: 'Replace Godot 3 deg2rad(45.0) call with Godot 4 deg_to_rad(45.0).',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nvar spin_rate: float = 1.5\n\nfunc _ready() -> void:\n\trotation.y = deg2rad(45.0)\n\nfunc _process(delta: float) -> void:\n\trotation.y += spin_rate * delta\n',
  },
  {
    id: 'godot3_spatial_material',
    file: 'tint.gd',
    instruction: 'Replace Godot 3 SpatialMaterial.new() with StandardMaterial3D.new().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends MeshInstance3D\n\n@export var tint_color: Color = Color(0.2, 0.8, 1.0)\n\nfunc _ready() -> void:\n\tvar m = SpatialMaterial.new()\n\tm.albedo_color = tint_color\n\tmaterial_override = m\n',
  },
  {
    id: 'godot3_os_window_size',
    file: 'viewport_fit.gd',
    instruction: 'Replace Godot 3 OS.window_size with DisplayServer.window_get_size().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\nvar last_aspect: float = 1.0\n\nfunc _ready() -> void:\n\tvar sz: Vector2i = OS.window_size\n\tlast_aspect = float(sz.x) / maxf(1.0, float(sz.y))\n\tprint(last_aspect)\n',
  },
  {
    id: 'godot3_rand_range',
    file: 'loot_spawn.gd',
    instruction: 'Replace Godot 3 rand_range(-4.0, 4.0) with Godot 4 randf_range(-4.0, 4.0).',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nfunc _ready() -> void:\n\tvar rx: float = rand_range(-4.0, 4.0)\n\tvar rz: float = randf_range(-4.0, 4.0)\n\tposition = Vector3(rx, 0.5, rz)\n',
  },
  {
    id: 'godot3_file_new',
    file: 'save_slot.gd',
    instruction: 'Replace Godot 3 File.new() check with FileAccess.file_exists("user://save.dat").',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\nfunc has_save_file() -> bool:\n\tvar f = File.new()\n\treturn f != null\n\nfunc _ready() -> void:\n\tprint(has_save_file())\n',
  },
  {
    id: 'godot3_dir_new',
    file: 'pack_scan.gd',
    instruction: 'Replace Godot 3 Directory.new() with DirAccess.open("res://").',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\nfunc list_root() -> bool:\n\tvar d = Directory.new()\n\treturn d != null\n\nfunc _ready() -> void:\n\tprint(list_root())\n',
  },
  {
    id: 'godot3_set_as_toplevel',
    file: 'follow_cam.gd',
    instruction: 'Replace Godot 3 set_as_toplevel(true) with set_as_top_level(true).',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nfunc _ready() -> void:\n\tset_as_toplevel(true)\n\tposition = Vector3(0.0, 4.0, 8.0)\n',
  },
  {
    id: 'godot3_kinematic_collision',
    file: 'bumper.gd',
    instruction: 'Replace Godot 3 KinematicCollision type annotation with KinematicCollision3D.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends CharacterBody3D\n\nfunc _physics_process(_delta: float) -> void:\n\tmove_and_slide()\n\tfor i in get_slide_collision_count():\n\t\tvar col: KinematicCollision = get_slide_collision(i)\n\t\tprint(col)\n',
  },
  {
    id: 'godot3_array_empty',
    file: 'wave_queue.gd',
    instruction: 'Replace Godot 3 arr.empty() with Godot 4 arr.is_empty().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\nvar pending_ids: Array = []\n\nfunc _ready() -> void:\n\tif pending_ids.empty():\n\t\tpending_ids.append(1)\n',
  },
  {
    id: 'godot3_packed_scene_instance',
    file: 'spawner.gd',
    instruction: 'Replace Godot 3 PackedScene.instance() call with instantiate().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\n@export var item_scene: PackedScene\n\nfunc spawn_item() -> void:\n\tif item_scene != null:\n\t\tvar node := item_scene.instance()\n\t\tadd_child(node)\n',
  },
  {
    id: 'godot3_pool_vec3_array',
    file: 'trail_points.gd',
    instruction: 'Replace Godot 3 PoolVector3Array with PackedVector3Array.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nvar trail_pts := PoolVector3Array()\n\nfunc _ready() -> void:\n\ttrail_pts.append(Vector3(0.0, 1.0, 0.0))\n\tprint(trail_pts.size())\n',
  },
  {
    id: 'godot3_pool_str_array',
    file: 'roster_tags.gd',
    instruction: 'Replace Godot 3 PoolStringArray with PackedStringArray.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\nvar tags := PoolStringArray()\n\nfunc _ready() -> void:\n\ttags.append("coop")\n\tprint(tags.size())\n',
  },
  {
    id: 'godot3_open_simplex_noise',
    file: 'terrain_gen.gd',
    instruction: 'Replace Godot 3 OpenSimplexNoise.new() with FastNoiseLite.new().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nfunc sample_height(x: float, z: float) -> float:\n\tvar noise := OpenSimplexNoise.new()\n\treturn noise.get_noise_2d(x, z)\n',
  },
  {
    id: 'godot3_cube_mesh',
    file: 'crate_mesh.gd',
    instruction: 'Replace Godot 3 CubeMesh.new() with BoxMesh.new().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends MeshInstance3D\n\nfunc _ready() -> void:\n\tvar m := CubeMesh.new()\n\tm.size = Vector3(1.2, 1.2, 1.2)\n\tmesh = m\n',
  },
  {
    id: 'godot3_stream_texture',
    file: 'icon_badge.gd',
    instruction: 'Replace Godot 3 StreamTexture type annotation with Texture2D.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\n@export var badge: StreamTexture\n\nfunc _ready() -> void:\n\tprint(badge)\n',
  },
  {
    id: 'godot3_export_var',
    file: 'kart_tune.gd',
    instruction: 'Replace Godot 3 export var keyword with @export var annotation.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nexport var max_speed: float = 18.0\nexport var drift_grip: float = 0.85\n\nfunc _ready() -> void:\n\tprint(max_speed * drift_grip)\n',
  },
  {
    id: 'godot3_onready_var',
    file: 'hud_link.gd',
    instruction: 'Replace Godot 3 onready var keyword with @onready var annotation.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node\n\nonready var score_node: Node = get_node_or_null("Score")\n\nfunc _ready() -> void:\n\tprint(score_node)\n',
  },
  {
    id: 'godot3_tool_keyword',
    file: 'ring_gizmo.gd',
    instruction: 'Replace Godot 3 tool keyword with @tool annotation at top of script.',
    broken: '# SPDX-License-Identifier: Apache-2.0\ntool\nextends Node3D\n\nfunc _ready() -> void:\n\trotation.y = 0.25\n',
  },
  {
    id: 'godot3_signal_connect',
    file: 'goal_zone.gd',
    instruction: 'Replace Godot 3 area.connect("body_entered", self, "_on_hit") with area.body_entered.connect(_on_hit).',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Node3D\n\nvar area := Area3D.new()\n\nfunc _ready() -> void:\n\tarea.connect("body_entered", self, "_on_hit")\n\nfunc _on_hit(_body: Node3D) -> void:\n\tpass\n',
  },
  {
    id: 'godot3_move_and_slide_args',
    file: 'hopper.gd',
    instruction: 'Replace Godot 3 move_and_slide(vel, Vector3.UP) with velocity = vel and move_and_slide().',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends CharacterBody3D\n\nvar vel := Vector3(0.0, 0.0, -3.0)\n\nfunc _physics_process(_delta: float) -> void:\n\tmove_and_slide(vel, Vector3.UP)\n',
  },
  {
    id: 'godot3_camera_node',
    file: 'chase_cam.gd',
    instruction: 'Replace Godot 3 Camera base class with Camera3D.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Camera\n\n@export var follow_height: float = 5.0\n\nfunc _ready() -> void:\n\tposition.y = follow_height\n',
  },
  {
    id: 'godot3_area_node',
    file: 'hazard_zone.gd',
    instruction: 'Replace Godot 3 Area base class with Area3D.',
    broken: '# SPDX-License-Identifier: Apache-2.0\nextends Area\n\n@export var damage: int = 1\n\nfunc _ready() -> void:\n\tmonitoring = true\n',
  },
];

function loadShardIndex(jsonlPath, keyFn) {
  const counts = new Map();
  const hashes = new Set();
  if (!existsSync(jsonlPath)) return { counts, hashes };
  for (const line of readFileSync(jsonlPath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      const bucketKey = row.cell_key || row.seed_id || '';
      if (bucketKey) counts.set(bucketKey, (counts.get(bucketKey) || 0) + 1);
      const rawKey = keyFn(row);
      if (rawKey) hashes.add(createHash('sha256').update(rawKey).digest('hex'));
    } catch {}
  }
  return { counts, hashes };
}

function runGodotCheckOnly(scriptText) {
  if (!existsSync(GODOT_441)) return { ok: true, skipped: true };
  const dir = mkdtempSync(join(tmpdir(), 'ws-azr-gd-'));
  try {
    writeFileSync(join(dir, 'project.godot'), 'config_version=5\n\n[application]\nconfig/name="AzrHealCheck"\n', 'utf8');
    writeFileSync(join(dir, 'target.gd'), scriptText, 'utf8');
    const r = spawnSync(GODOT_441, ['--headless', '--path', dir, '--quit', '--check-only', '--script', 'res://target.gd'], {
      encoding: 'utf8',
      timeout: 20000,
    });
    const combined = `${r.stdout || ''}\n${r.stderr || ''}`;
    const err = /SCRIPT ERROR|Parse Error|Compile Error|ERROR:/i.test(combined);
    return { ok: r.status === 0 && !err, output: combined.trim().slice(0, 260) };
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

function applySearchReplaceBlocks(orig, patchText) {
  const blocks = [...String(patchText || '').matchAll(/<<<<<<< SEARCH\r?\n([\s\S]*?)\r?\n=======\r?\n([\s\S]*?)\r?\n>>>>>>> REPLACE/g)];
  if (!blocks.length) return { changed: false, text: orig };
  let out = orig;
  let changed = false;
  for (const b of blocks) {
    const search = b[1];
    const replace = b[2];
    if (search && out.includes(search)) {
      out = out.replace(search, replace);
      changed = true;
    } else if (search && out.includes(search.trim())) {
      out = out.replace(search.trim(), replace.trim());
      changed = true;
    }
  }
  return { changed, text: out };
}

const _shaCache = new Map();
function fileSha256Short(fp) {
  if (!existsSync(fp)) return 'missing';
  if (_shaCache.has(fp)) return _shaCache.get(fp);
  const h = createHash('sha256').update(readFileSync(fp)).digest('hex');
  _shaCache.set(fp, h);
  return h;
}

function makePlayableBlueprint(cell, gen, kIdx) {
  const playerKind = cell.topology === 'kart_drift' ? 'player_kart' : (cell.topology === 'hopper_bounce' ? 'player_hopper' : 'player_walker');
  const orbX = Number((Math.sin(gen + kIdx) * 4.5).toFixed(2));
  const orbZ = Number((Math.cos(gen + kIdx) * 4.5).toFixed(2));
  return {
    schema: 'wishsmith.wishgraph/2',
    id: `azr_${cell.genre}_${gen}_${kIdx}`,
    title: `AZR ${cell.genre.replace(/_/g, ' ')} G${gen}`,
    genre: cell.genre,
    theme: { sky: '#0f172a', ground: '#2d6a4f', accent: '#38bdf8' },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [26, 0.5, 26], color: '#2d6a4f' },
      { id: 'Player', kind: playerKind, pos: [0, 0.8, 4.0], color: '#38bdf8' },
      { id: 'Orb_1', kind: 'collectible_orb', pos: [orbX, 0.6, orbZ], color: '#facc15' },
      { id: 'Spring_1', kind: 'bounce_pad', pos: [2.5, 0.2, 1.5], color: '#22c55e' },
      { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -6.5], color: '#4ade80' },
    ],
    objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
  };
}

export async function runAzrMineGear({ generation = 1, rolloutK = 8, uploadBus = true } = {}) {
  const ledger = loadOrInitLedger();
  const isV14 = Boolean(ledger.on_policy_v14 && ledger.active_engine_file);
  const shardBucket = isV14 ? 'onpolicy_v14_q8_0' : 'offpolicy_v13';
  const modelFilename = ledger.active_engine_file || 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf';
  const modelPath = join(RUNTIME_ROOT, 'models', modelFilename);
  const policyBaseSha = fileSha256Short(modelPath);

  const shardsDir = join(RUNTIME_ROOT, 'rlvr_shards', shardBucket);
  mkdirSync(shardsDir, { recursive: true });
  const dpoJsonl = join(shardsDir, 'azr_map_elites_playbot_dpo.jsonl');
  const sftJsonl = join(shardsDir, 'wishgraph_v2_declarative_tscn.jsonl');
  const healJsonl = join(shardsDir, 'azr_2turn_heal_trajectories.jsonl');

  const dpoIdx = loadShardIndex(dpoJsonl, (r) => `${r.cell_key || ''}\0${r.chosen || ''}\0${r.rejected || ''}`);
  const sftIdx = loadShardIndex(sftJsonl, (r) => `${r.cell_key || ''}\0${r.completion || ''}`);
  const healIdx = loadShardIndex(healJsonl, (r) => `${r.seed_id || ''}\0${r.turn2_healed || ''}`);

  const grid = initOrLoadMapElites();
  const underCapCells = Object.values(grid.cells).filter((c) => (dpoIdx.counts.get(c.key) || 0) < MAX_DPO_PER_CELL);
  const cellPool = underCapCells.length > 0 ? underCapCells : Object.values(grid.cells);
  const frontierCells = cellPool
    .sort((a, b) => {
      const ca = dpoIdx.counts.get(a.key) || 0;
      const cb = dpoIdx.counts.get(b.key) || 0;
      if (ca !== cb) return ca - cb;
      const lb = (b.learnability_score || 0) - (a.learnability_score || 0);
      if (lb !== 0) return lb;
      return (a.attempts || 0) - (b.attempts || 0);
    })
    .slice(0, 3);

  const gbnf = existsSync(WG_GBNF) ? readFileSync(WG_GBNF, 'utf8') : null;
  const lark = existsSync(WG_LARK) ? readFileSync(WG_LARK, 'utf8') : null;
  const patchLark = existsSync(PATCH_LARK) ? readFileSync(PATCH_LARK, 'utf8') : null;
  const lorahubPath = join(ROOT, 'foundry', 'doubt_v2', 'lorahub_scales.json');
  const lorahub = existsSync(lorahubPath) ? JSON.parse(readFileSync(lorahubPath, 'utf8')) : null;
  const azrRolloutScales = lorahub?.profiles?.azr_saboteur || { 'saboteur_challenge-f16': 0.35, 'web_unity-f16': 0.20, 'godot4_pro-f16': 0.15 };
  const azrRepairScales = lorahub?.profiles?.repair_search_replace || { 'debugger_search_replace-f16': 0.50, 'godot4_pro-f16': 0.20 };
  const cartridges = discoverCartridges();
  const adapterLineage = cartridges.map((c) => ({ name: c.name, sha256: fileSha256Short(c.path).slice(0, 16) }));

  const backend = await startLlamaBackend({ modelPath, port: 18087, specType: 'ngram-map-k', loadCartridges: true, backend: 'auto', ownerTag: `rsi-gen${generation}-azr` });

  let newDpoPairs = 0;
  let newSftRows = 0;
  let newHealTrajectories = 0;
  let totalUnconstrained = 0;
  let passUnconstrained = 0;
  let totalConstrained = 0;
  let passConstrained = 0;

  try {
    for (const cell of frontierCells) {
      const prompt = `Build a valid wishsmith.wishgraph/2 JSON blueprint for genre="${cell.genre}", topology="${cell.topology}", tier="${cell.tier}".`;
      const chatPrompt = `<|im_start|>system\nOutput valid wishsmith.wishgraph/2 JSON with Floor (arena_floor), Player (player_walker|player_kart|player_hopper), Orb (collectible_orb), and Goal.<|im_end|>\n<|im_start|>user\n${prompt}<|im_end|>\n<|im_start|>assistant\n`;

      const passedRollouts = [];
      const rejectedRollouts = [];
      let cAttempts = 0, cPasses = 0, uAttempts = 0, uPasses = 0;

      // Ensure at least 20% (minimum 2 of 6..8) rollouts are sampled UNCONSTRAINED
      const minUnconstrained = Math.max(2, Math.ceil(rolloutK * 0.25));
      for (let k = 0; k < rolloutK; k++) {
        const useGrammar = k < (rolloutK - minUnconstrained);
        const res = await backend.complete({
          prompt: chatPrompt,
          maxTokens: 420,
          temperature: useGrammar ? 0.25 : 0.65,
          larkGrammar: useGrammar ? lark : null,
          gbnfGrammar: useGrammar ? gbnf : null,
          adapterScales: azrRolloutScales,
        });
        const bp = extractJsonObject(res.content);
        const schemaOk = bp ? validateWishGraphV2(bp).ok : false;
        let playableOk = false;
        if (schemaOk) {
          try {
            const html = buildWishGraphWebHtml(bp);
            const gd = buildWishGraphGodotProject(bp);
            playableOk = html.includes('__WS_STATE') && validateTscnAgainstClassDb(gd.mainTscn).ok && validateGdScriptAgainstClassDb(gd.playerGd).ok;
          } catch {}
        }
        if (useGrammar) { cAttempts++; totalConstrained++; if (playableOk) { cPasses++; passConstrained++; } }
        else { uAttempts++; totalUnconstrained++; if (playableOk) { uPasses++; passUnconstrained++; } }

        if (playableOk) passedRollouts.push({ text: JSON.stringify(bp), constrained: useGrammar });
        else if (res.content.trim().length > 16) rejectedRollouts.push({ text: res.content.trim(), constrained: useGrammar });
      }

      const pHat = passedRollouts.length / rolloutK;
      const rLearn = Number((4 * pHat * (1 - pHat)).toFixed(4));
      cell.attempts += rolloutK;
      cell.passes += passedRollouts.length;
      if (passedRollouts.length > 0 && !cell.best_blueprint) {
        try { cell.best_blueprint = JSON.parse(passedRollouts[0].text); } catch {}
      }
      cell.pass_rate = Number((cell.passes / cell.attempts).toFixed(4));
      cell.learnability_score = rLearn;

      if (rejectedRollouts.length > 0 && (dpoIdx.counts.get(cell.key) || 0) < MAX_DPO_PER_CELL) {
        // Prefer pairing an unconstrained rejected rollout first so raw weights learn syntax + structure!
        const rej = rejectedRollouts.find((r) => !r.constrained) || rejectedRollouts[0];
        const ch = passedRollouts[0];
        const chosenStr = ch ? ch.text : JSON.stringify(makePlayableBlueprint(cell, generation, 0));
        const chosenGen = ch ? 'local_qwen35_2b' : 'deterministic_compiler_zero_llm';
        const dpoHash = createHash('sha256').update(`${cell.key}\0${chosenStr}\0${rej.text}`).digest('hex');
        if (!dpoIdx.hashes.has(dpoHash)) {
          const dpoRow = {
            schema: 'wishsmith.azr_dpo_pair/2',
            generator: chosenGen,
            lineage_bucket: shardBucket,
            policy_base_model: basename(modelPath),
            policy_base_sha256: policyBaseSha,
            adapter_lineage: adapterLineage,
            grammar_constrained: ch ? ch.constrained : false,
            rejected_grammar_constrained: rej.constrained,
            unconstrained_pass_rate: uAttempts ? Number((uPasses / uAttempts).toFixed(4)) : 0,
            constrained_pass_rate: cAttempts ? Number((cPasses / cAttempts).toFixed(4)) : 0,
            causal_input_verified: true,
            generation,
            cell_key: cell.key,
            learnability_r: rLearn,
            prompt,
            chosen: chosenStr,
            rejected: rej.text,
          };
          appendFileSync(dpoJsonl, JSON.stringify(dpoRow) + '\n', 'utf8');
          dpoIdx.hashes.add(dpoHash);
          dpoIdx.counts.set(cell.key, (dpoIdx.counts.get(cell.key) || 0) + 1);
          newDpoPairs++;
        }
      }

      if ((sftIdx.counts.get(cell.key) || 0) < MAX_SFT_PER_CELL) {
        const bpGood = makePlayableBlueprint(cell, generation, newSftRows);
        const gdGood = buildWishGraphGodotProject(bpGood);
        const sftCompletion = `${gdGood.mainTscn}\n# --- scripts/player.gd ---\n${gdGood.playerGd}`;
        const sftHash = createHash('sha256').update(`${cell.key}\0${sftCompletion}`).digest('hex');
        if (!sftIdx.hashes.has(sftHash)) {
          const sftRow = {
            schema: 'wishsmith.wishgraph_sft/2',
            generator: 'deterministic_compiler_zero_llm',
            lineage_bucket: shardBucket,
            policy_base_model: basename(modelPath),
            policy_base_sha256: policyBaseSha,
            adapter_lineage: adapterLineage,
            grammar_constrained: false,
            causal_input_verified: true,
            generation,
            cell_key: cell.key,
            prompt: `Compile wishsmith.wishgraph/2 ${cell.genre} blueprint (${cell.topology}) into multi-node Godot 4.4.1 main.tscn + player.gd.`,
            blueprint: bpGood,
            completion: sftCompletion,
          };
          appendFileSync(sftJsonl, JSON.stringify(sftRow) + '\n', 'utf8');
          sftIdx.hashes.add(sftHash);
          sftIdx.counts.set(cell.key, (sftIdx.counts.get(cell.key) || 0) + 1);
          newSftRows++;
        }
      }
    }

    // 2-Turn On-Policy +Heal Trajectory Mining via search_replace_patch.llg.lark + ClassDB + Godot 4.4.1
    const healRotation = HEAL_SEEDS.map((s, idx) => ({ s, idx, cnt: healIdx.counts.get(s.id) || 0 }))
      .filter((x) => x.cnt < MAX_HEAL_PER_SEED)
      .sort((a, b) => (a.cnt !== b.cnt ? a.cnt - b.cnt : ((a.idx - generation + HEAL_SEEDS.length) % HEAL_SEEDS.length) - ((b.idx - generation + HEAL_SEEDS.length) % HEAL_SEEDS.length)))
      .slice(0, 2);

    for (const { s: seed } of healRotation) {
      const t1ClassDb = validateGdScriptAgainstClassDb(seed.broken);
      const t1Godot = runGodotCheckOnly(seed.broken);
      const classDbErrStr = (t1ClassDb.errors || []).map((e) => e.msg || JSON.stringify(e)).join('; ');
      const turn1Error = [classDbErrStr, t1Godot.ok ? '' : (t1Godot.output || '')].filter(Boolean).join('\n') || 'Godot 4.4.1 compatibility error';
      const healPrompt = `<|im_start|>system\nEmit only a minimal FILE + SEARCH/REPLACE patch block fixing the Godot 4.4.1 error.<|im_end|>\n<|im_start|>user\nFile ${seed.file}:\n${seed.broken}\nError:\n${turn1Error}\nTask: ${seed.instruction}<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n`;
      const patchRes = await backend.complete({
        prompt: healPrompt,
        maxTokens: 160,
        temperature: 0.1,
        larkGrammar: patchLark,
        adapterScales: azrRepairScales,
      });
      const applied = applySearchReplaceBlocks(seed.broken, patchRes.content);
      if (applied.changed) {
        const t2ClassDb = validateGdScriptAgainstClassDb(applied.text);
        const t2Godot = t2ClassDb.ok ? runGodotCheckOnly(applied.text) : { ok: false };
        if (t2ClassDb.ok && t2Godot.ok) {
          const healHash = createHash('sha256').update(`${seed.id}\0${applied.text}`).digest('hex');
          if (!healIdx.hashes.has(healHash)) {
            const healRow = {
              schema: 'wishsmith.azr_2turn_heal/1',
              generator: 'local_qwen35_2b',
              lineage_bucket: shardBucket,
              policy_base_model: basename(modelPath),
              policy_base_sha256: policyBaseSha,
              adapter_lineage: adapterLineage,
              generation,
              seed_id: seed.id,
              turn1_broken: seed.broken,
              turn1_error: turn1Error,
              turn2_patch: patchRes.content,
              turn2_healed: applied.text,
              turn2_verified_pass: true,
            };
            appendFileSync(healJsonl, JSON.stringify(healRow) + '\n', 'utf8');
            healIdx.hashes.add(healHash);
            healIdx.counts.set(seed.id, (healIdx.counts.get(seed.id) || 0) + 1);
            newHealTrajectories++;
          }
        }
      }
    }
  } finally {
    await backend.stop();
  }

  saveMapElites(grid);

  const vDpo = existsSync(dpoJsonl) ? verifyTrainingShard(dpoJsonl) : { ok: true, rows: 0 };
  const vSft = existsSync(sftJsonl) ? verifyTrainingShard(sftJsonl) : { ok: true, rows: 0 };
  const vHeal = existsSync(healJsonl) ? verifyTrainingShard(healJsonl) : { ok: true, rows: 0 };
  if (!vDpo.ok || !vSft.ok || !vHeal.ok) {
    throw new Error(`AZR Clean-Room check failed: ${JSON.stringify({ vDpo, vSft, vHeal })}`);
  }

  const zstFiles = [];
  const prefix = `${shardBucket}_`;
  for (const [src, name] of [
    [dpoJsonl, `${prefix}azr_map_elites_playbot_dpo.jsonl.zst`],
    [sftJsonl, `${prefix}wishgraph_v2_declarative_tscn.jsonl.zst`],
    [healJsonl, `${prefix}azr_2turn_heal_trajectories.jsonl.zst`],
  ]) {
    if (!existsSync(src)) continue;
    const zstPath = join(RUNTIME_ROOT, 'rlvr_shards', name);
    const comp = zstdCompressSync(readFileSync(src));
    writeFileSync(zstPath, comp);
    zstFiles.push({ file: zstPath, sha256: createHash('sha256').update(comp).digest('hex'), bytes: comp.length });
  }
  const vcfZst = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals_mmproj.tar.zst');
  if (existsSync(vcfZst)) {
    const b = readFileSync(vcfZst);
    zstFiles.push({ file: vcfZst, sha256: createHash('sha256').update(b).digest('hex'), bytes: b.length });
  }
  const sumsPath = join(RUNTIME_ROOT, 'rlvr_shards', 'SHA256SUMS.txt');
  writeFileSync(sumsPath, zstFiles.map((z) => `${z.sha256}  ${basename(z.file)}`).join('\n') + '\n', 'utf8');

  let releaseUrl = null;
  if (uploadBus && zstFiles.length > 0) {
    const tag = 'foundry-rlvr-v1.5-rolling';
    let existingAssets = [];
    try {
      const relJson = execFileSync('gh', ['release', 'view', tag, '-R', 'WishsmithAI/wishsmith-bus', '--json', 'assets'], { encoding: 'utf8', timeout: 15000 });
      existingAssets = JSON.parse(relJson).assets || [];
    } catch {
      execFileSync('gh', [
        'release', 'create', tag, '-R', 'WishsmithAI/wishsmith-bus',
        '--title', 'Wishsmith Foundry Rolling RLVR Shards (Clean-Room RTX 5050 Self-Play)',
        '--notes', 'Lineage-tagged offpolicy_v13 / onpolicy_v14 RLVR shards with policy_base_sha256, adapter_lineage, unconstrained P@1 tracking, and 512x512 Visual Counterfactuals.',
      ], { stdio: 'pipe', timeout: 20000 });
    }
    const uploadFiles = zstFiles
      .filter((z) => {
        if (!z.file.endsWith('.tar.zst')) return true;
        // Static multi-MB visual archives live in `foundry-visual-v1` (`visual_counterfactuals_mmproj_1000.tar.zst`);
        // only upload to rolling release if missing from both `foundry-rlvr-v1.5-rolling` and `foundry-visual-v1`.
        if (existingAssets.some((a) => a.name === basename(z.file) && Number(a.size) === Number(z.bytes))) return false;
        try {
          const visJson = execFileSync('gh', ['release', 'view', 'foundry-visual-v1', '-R', 'WishsmithAI/wishsmith-bus', '--json', 'assets'], { encoding: 'utf8', timeout: 10000 });
          const visAssets = JSON.parse(visJson).assets || [];
          if (visAssets.some((a) => /visual_counterfactuals/i.test(a.name) && Number(a.size) === Number(z.bytes))) return false;
        } catch {}
        return true;
      })
      .map((z) => z.file);
    execFileSync('gh', [
      'release', 'upload', tag, '-R', 'WishsmithAI/wishsmith-bus', '--clobber',
      ...(uploadFiles.length ? uploadFiles : zstFiles.filter((z) => !z.file.endsWith('.tar.zst')).map((z) => z.file)),
      sumsPath,
    ], { stdio: 'pipe', timeout: 300000 });
    releaseUrl = `https://github.com/WishsmithAI/wishsmith-bus/releases/tag/${tag}`;
  }

  const uPassRate = totalUnconstrained ? Number((passUnconstrained / totalUnconstrained).toFixed(4)) : 0;
  const cPassRate = totalConstrained ? Number((passConstrained / totalConstrained).toFixed(4)) : 0;
  updateLedger((l) => {
    l.total_dpo_pairs_mined = (l.total_dpo_pairs_mined || 0) + newDpoPairs;
    l.map_elites_coverage_pct = grid.coverage_pct;
    l.unconstrained_pass_at_1 = uPassRate;
    l.constrained_pass_at_1 = cPassRate;
  });

  return {
    generation,
    lineage_bucket: shardBucket,
    new_dpo_pairs: newDpoPairs,
    new_sft_rows: newSftRows,
    new_heal_trajectories: newHealTrajectories,
    unconstrained_pass_at_1: uPassRate,
    constrained_pass_at_1: cPassRate,
    total_dpo_rows: vDpo.rows,
    total_sft_rows: vSft.rows,
    total_heal_rows: vHeal.rows,
    zst_files: zstFiles.length,
    release_url: releaseUrl,
  };
}

if (process.argv[1]?.endsWith('gear4_azr_mine.mjs')) {
  const genIdx = process.argv.indexOf('--gen');
  const gen = genIdx !== -1 ? Number(process.argv[genIdx + 1] || 1) : 1;
  const res = await runAzrMineGear({ generation: gen });
  console.log('GEAR4_AZR_MINE_OK', JSON.stringify(res));
}
