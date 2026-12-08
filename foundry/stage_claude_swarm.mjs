// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Stages turn-key 20-subagent Claude Code Swarm drop folders in `../_claude_swarm_drops/`.
 * Strictly enforces clean-room rules, 1-subagent-per-folder shard isolation (`shards/01..20`),
 * and includes AVAILABLE_ASSETS_CHEATSHEET.json + verify_all_shards.mjs + COPY_PASTE_PROMPT_FOR_CLAUDE.txt.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const WISHSMITH_ROOT = resolve(ROOT, '..');
const SWARM_DROPS_ROOT = join(WISHSMITH_ROOT, '_claude_swarm_drops');
const PANTRY_CATALOG = join(WISHSMITH_ROOT, 'wishsmith-pantry', 'catalog.json');

function buildAssetCheatsheet() {
  let pantrySummary = [];
  if (existsSync(PANTRY_CATALOG)) {
    const cat = JSON.parse(readFileSync(PANTRY_CATALOG, 'utf8'));
    pantrySummary = (cat.assets || []).map((a) => ({
      id: a.id,
      pack: a.pack_id || a.pack || 'pack_01',
      aabb_m: a.aabb_m || a.size_m || null,
      rigged: Boolean(a.rigged),
      embedded_animations: Array.isArray(a.embedded_animations) ? a.embedded_animations : [],
      sockets: a.sockets ? Object.keys(a.sockets) : [],
    }));
  }
  const voicesManifestPath = join(ROOT, 'assets', 'voices', 'voice_manifest.json');
  let voiceIds = [];
  if (existsSync(voicesManifestPath)) {
    const vm = JSON.parse(readFileSync(voicesManifestPath, 'utf8'));
    voiceIds = Object.keys(vm.voices || vm || {}).slice(0, 48);
  }
  return {
    schema: 'wishsmith.swarm_assets_cheatsheet/1',
    pantry_version: '2.3.0',
    pantry_count: pantrySummary.length,
    rigged_or_animated: pantrySummary.filter((x) => x.rigged || x.embedded_animations.length > 0),
    sample_static_ids: pantrySummary.filter((x) => !x.rigged && x.embedded_animations.length === 0).slice(0, 120).map((x) => x.id),
    kokoro_voice_ids: voiceIds,
    godot_common_classes: [
      'Node3D', 'CharacterBody3D', 'StaticBody3D', 'RigidBody3D', 'Area3D',
      'CollisionShape3D', 'BoxShape3D', 'SphereShape3D', 'CapsuleShape3D',
      'MeshInstance3D', 'BoxMesh', 'SphereMesh', 'DirectionalLight3D',
      'WorldEnvironment', 'Camera3D', 'NavigationRegion3D', 'CanvasLayer',
      'AudioStreamPlayer', 'AnimationPlayer', 'GPUParticles3D',
    ],
  };
}

function makeVerifyScript() {
  return `// SPDX-License-Identifier: Apache-2.0
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';

const DROP_DIR = import.meta.dirname;
const SHARDS_DIR = join(DROP_DIR, 'shards');
const BANNED = [
  new RegExp(['bri','aai','/','RM','BG-2.0'].join(''), 'i'),
  new RegExp(['es','peak','-ng'].join(''), 'i'),
  new RegExp('\\\\b' + ['pi','per'].join('') + '\\\\b', 'i'),
  new RegExp(['Qw','en2.5','-Co','der-3B'].join(''), 'i'),
  new RegExp(['glTF','_Phy','sics_','Blen','der_','Expo','rter'].join(''), 'i'),
  new RegExp(['merge','kit'].join(''), 'i'),
  new RegExp(['[A-Za-z]:\\\\\\\\' + ['Us', 'ers'].join('') + '\\\\\\\\'].join(''), 'i'),
  new RegExp(['GP', 'L-3\\.0'].join('') + '|' + ['LGP', 'L-3\\.0'].join('') + '|' + ['CC-BY', '-NC'].join(''), 'i'),
  new RegExp(['<script[^>]+src=["\\\']ht','tps?:'].join(''), 'i'),
];

function checkFileText(file, text) {
  const errs = [];
  if (file.endsWith('.jsonl')) errs.push('Forbidden .jsonl file');
  for (const re of BANNED) {
    if (re.test(text)) errs.push('Clean-room regex violation: ' + re.source);
  }
  if (/\\.(mjs|js)$/.test(file)) {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (e) {
      errs.push('Syntax check failed: ' + (e.stderr?.toString() || e.message));
    }
  }
  if (/^test_.*\\.mjs$/i.test(file.split(/[\\\\/]/).pop() || '')) {
    try {
      execFileSync(process.execPath, [file], { cwd: dirname(file), stdio: 'pipe', timeout: 15000 });
    } catch (e) {
      errs.push('Unit test execution failed: ' + (e.stderr?.toString() || e.message));
    }
  }
  return errs;
}

const selfCheck = process.argv.includes('--self-check');
const dirs = readdirSync(SHARDS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
if (selfCheck) {
  console.log('SWARM_SELFTEST_OK', DROP_DIR, 'shards=' + dirs.length);
  process.exit(0);
}

let ready = 0;
let pending = 0;
let failed = 0;
const report = [];
for (const d of dirs) {
  const sd = join(SHARDS_DIR, d.name);
  const files = readdirSync(sd, { withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'TASK.json' && f.name !== 'SHARD_OK.json');
  if (files.length === 0) {
    pending++;
    report.push({ shard: d.name, status: 'pending' });
    continue;
  }
  const errs = [];
  for (const f of files) {
    const p = join(sd, f.name);
    errs.push(...checkFileText(p, readFileSync(p, 'utf8')).map((m) => f.name + ': ' + m));
  }
  if (!existsSync(join(sd, 'SHARD_OK.json'))) errs.push('Missing SHARD_OK.json');
  if (errs.length) {
    failed++;
    report.push({ shard: d.name, status: 'invalid', errors: errs });
  } else {
    ready++;
    report.push({ shard: d.name, status: 'ready', files: files.map((f) => f.name) });
  }
}
console.log(JSON.stringify({ drop: DROP_DIR, total: dirs.length, ready, pending, failed, report }, null, 2));
if (failed > 0) process.exit(1);
`;
}

export function stageSwarmFolder({ slug, title, goal, specs }) {
  if (!Array.isArray(specs) || specs.length !== 20) {
    throw new Error(`stageSwarmFolder(${slug}) requires exactly 20 shard specs, got ${specs?.length}`);
  }
  const dropDir = join(SWARM_DROPS_ROOT, slug);
  const shardsDir = join(dropDir, 'shards');
  mkdirSync(shardsDir, { recursive: true });

  const cheatsheet = buildAssetCheatsheet();
  writeFileSync(join(dropDir, 'AVAILABLE_ASSETS_CHEATSHEET.json'), JSON.stringify(cheatsheet, null, 2) + '\n', 'utf8');
  writeFileSync(join(dropDir, 'verify_all_shards.mjs'), makeVerifyScript(), 'utf8');

  const shardManifest = {
    schema: 'wishsmith.swarm_drop/1',
    slug,
    title,
    goal,
    staged_ts: new Date().toISOString(),
    shards: [],
  };

  for (let i = 0; i < specs.length; i++) {
    const num = String(i + 1).padStart(2, '0');
    const s = specs[i];
    const folderName = `${num}_${s.id}`;
    const sd = join(shardsDir, folderName);
    mkdirSync(sd, { recursive: true });
    writeFileSync(join(sd, 'TASK.json'), JSON.stringify({
      shard_id: folderName,
      target_repo_dir: s.target_repo_dir,
      deliverables: s.deliverables,
      description: s.description,
      spdx: 'Apache-2.0',
    }, null, 2) + '\n', 'utf8');
    shardManifest.shards.push({ shard_id: folderName, target_repo_dir: s.target_repo_dir, deliverables: s.deliverables });
  }

  writeFileSync(join(dropDir, 'SHARD_MANIFEST.json'), JSON.stringify(shardManifest, null, 2) + '\n', 'utf8');

  const claudeMd = `# Claude Code 20-Subagent Swarm Contract — ${title}

## Non-Negotiable Rules
1. **Strict 1-Subagent-Per-Folder Isolation:** Subagent \`k\` (\`01\`..\`20\`) writes ONLY inside \`shards/<kk>_*/\`! Never edit shared files or other shards.
2. **Quarantine & Clean-Room License Firewall:**
   - Prefix EVERY \`.mjs\`, \`.js\`, \`.gd\`, \`.gdshader\`, \`.lark\`, \`.gbnf\` file with \`// SPDX-License-Identifier: Apache-2.0\` (or \`# SPDX-License-Identifier: Apache-2.0\`).
   - ZERO \`.jsonl\` training data files, ZERO copyleft or non-commercial dependencies, ZERO external \`https://\` \`<script src>\` CDNs, ZERO literal user home paths.
3. **Completion Marker Per Shard:** Each subagent writes \`shards/<kk>_*/SHARD_OK.json\` (\`{ "shard_id": "...", "ok": true, "files": [...] }\`) once its \`TASK.json\` deliverables pass \`node --check\` / local smoke tests.
4. **Final Drop Signoff:** After spawning all 20 parallel Task subagents, run \`node verify_all_shards.mjs\`. If \`failed === 0\`, write \`DROP_READY.json\` (\`{ "slug": "${slug}", "ready": 20, "ts": "..." }\`).

## Goal
${goal}
`;
  writeFileSync(join(dropDir, 'CLAUDE.md'), claudeMd, 'utf8');

  const promptTxt = `You are directing a 20-subagent Claude Code Swarm inside this folder (${slug}).
1. Read \`CLAUDE.md\`, \`SHARD_MANIFEST.json\`, and \`AVAILABLE_ASSETS_CHEATSHEET.json\`.
2. Immediately spawn **20 parallel Task subagents** — one per folder \`shards/01_*\` through \`shards/20_*\`.
3. Each subagent MUST read its own \`TASK.json\`, write clean zero-dep Apache-2.0/MIT deliverables ONLY inside its assigned shard folder, verify syntax (\`node --check\`), and write \`SHARD_OK.json\`.
4. Once all 20 finish, run \`node verify_all_shards.mjs\` and write \`DROP_READY.json\` so the Wishsmith RTX 5050 Foundry auto-ingests and benchmarks all 20 shards into production!
`;
  writeFileSync(join(dropDir, 'COPY_PASTE_PROMPT_FOR_CLAUDE.txt'), promptTxt, 'utf8');

  return dropDir;
}

export function stageInitialThreeSwarms() {
  const drop1Specs = [
    'coin_collector_ring', 'moving_platform_patrol', 'bounce_pad_launcher', 'teleporter_pair_portal',
    'timed_gate_pressure_plate', 'turret_aim_projectile', 'collectible_magnet_aura', 'orbit_hazard_spinner',
    'destructible_crate_burst', 'checkpoint_respawn_beacon', 'pushable_sokoban_block', 'wind_tunnel_updraft',
    'conveyor_belt_carrier', 'countdown_race_ring', 'companion_follow_pet', 'breakable_ice_bridge',
    'laser_beam_reflector', 'water_buoyancy_zone', 'confetti_victory_pedestal', 'day_night_sky_rig',
  ].map((id) => ({
    id,
    target_repo_dir: 'foundry/wishgraph_v2/stdlib_addons',
    deliverables: [`${id}.mjs`, `test_${id}.mjs`],
    description: `WishGraph v2 parameterized primitive '${id}' with schema, AutoDoc docstring, Web Three.js builder, Godot 4.4 node emitter, and unit test.`,
  }));

  const drop2Specs = [
    'fix_godot3_kinematicbody', 'fix_godot3_spatial', 'fix_godot3_move_and_slide_args', 'fix_godot3_instance_call',
    'fix_godot3_yield_await', 'fix_duplicate_velocity_var', 'fix_missing_super_ready', 'fix_gd_export_hint_syntax',
    'fix_collision_mask_zero', 'fix_floating_y_root_ground', 'fix_camera_inside_mesh', 'fix_three_missing_dispose',
    'fix_webgl_resize_aspect', 'fix_raf_reentrant_loop', 'fix_ext_texture_webp_source', 'fix_null_node_get_or_null',
    'fix_audio_exit_tree_leak', 'fix_offscreen_hud_clamp', 'fix_gamepad_deadzone_drift', 'fix_tscn_ext_resource_id',
  ].map((id) => ({
    id,
    target_repo_dir: 'foundry/doubt_v2/autofixers',
    deliverables: [`${id}.mjs`, `test_${id}.mjs`],
    description: `Deterministic <0.5ms Tier-0 AST autofixer '${id}' returning { fixed, changed, text, notes } + positive and negative unit tests + (broken.gd, healed.gd) Godot 4.4.1 fixture pair.`,
  }));

  const drop3Specs = [
    'preset_platformer_pack', 'preset_racing_pack', 'preset_cozy_farm_pack', 'preset_puzzle_pack',
    'preset_coop_party_pack', 'glsl_retro_dither_pass', 'glsl_soft_bloom_pass', 'glsl_toon_rim_pass',
    'wllama_prompt_templates', 'opfs_quota_manager', 'token_stream_sparkline', 'cartridge_mixer_sliders',
    'godot_tscn_exporter_ui', 'three_live_inspector_overlay', 'gamepad_tester_widget', 'voice_preview_kokoro_panel',
    'wave12_kit_aurora_glider', 'wave12_kit_clay_pottery_duo', 'wave12_kit_origami_paper_race', 'wave12_kit_starlight_synth_jam',
  ].map((id) => ({
    id,
    target_repo_dir: 'site/studio_v4/modules',
    deliverables: [`${id}.mjs`, `test_${id}.mjs`],
    description: `Self-contained ES module '${id}' for Wishsmith @wllama V4 WebGPU Studio & Wave 12 expansion with zero external CDNs and Node smoke test.`,
  }));

  return [
    stageSwarmFolder({
      slug: '01_wishgraph_v2_stdlib_20',
      title: 'WishGraph v2 Dual-Target Stdlib (20 Primitives + AutoDoc)',
      goal: 'Create 20 modular parameterized WishGraph v2 primitives supporting both Web Three.js and Godot 4.4.1 declarative .tscn/.gd output.',
      specs: drop1Specs,
    }),
    stageSwarmFolder({
      slug: '02_classdb_ast_healers_20',
      title: 'Doubt Kit v2 Deterministic ClassDB & WebGL2 AST Healers (20)',
      goal: 'Create 20 sub-millisecond deterministic AST autofixers eliminating common Godot 3->4, spatial grounding, rAF, and HUD mistakes at zero token cost.',
      specs: drop2Specs,
    }),
    stageSwarmFolder({
      slug: '03_wllama_v4_webgpu_studio_20',
      title: 'Wllama V4 WebGPU Studio Modules + Shaders + Wave 12 Previews (20)',
      goal: 'Create 20 offline-first WebGPU Studio v4 UI components, OPFS/LoRA mixer utilities, GLSL passes, and Wave 12 mini-kit presets.',
      specs: drop3Specs,
    }),
  ];
}

if (process.argv[1]?.endsWith('stage_claude_swarm.mjs')) {
  const dirs = stageInitialThreeSwarms();
  console.log('STAGED_CLAUDE_SWARMS', JSON.stringify(dirs, null, 2));
}
