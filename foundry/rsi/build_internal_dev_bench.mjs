// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Builds `foundry/rsi/internal_dev_bench.json` — strictly disjoint from all 166+ held-out tasks
 * in `foundry/held_out_hashes.json` — used by immutable_ratchet.mjs Stage C Pareto Gate.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { loadHeldOutHashes, normalizePromptKey, sha256Str } from '../verify_rlvr_cleanroom.mjs';

const OUT_PATH = resolve(import.meta.dirname, 'internal_dev_bench.json');

export function buildInternalDevBench() {
  const heldOut = loadHeldOutHashes();
  const tasks = [
    {
      id: 'DEV-AST-01',
      kind: 'gd_repair',
      prompt: 'Convert a legacy Godot 3 KinematicBody3D character controller calling move_and_slide(vel, Vector3.UP) and child.instance() into valid Godot 4.4 GDScript.',
      broken_code: 'extends KinematicBody3D\nvar velocity = Vector3.ZERO\nfunc _physics_process(d):\n\tvar c = scene.instance()\n\tvelocity = move_and_slide(velocity, Vector3.UP)\n',
      must_pass_classdb: true,
    },
    {
      id: 'DEV-AST-02',
      kind: 'tscn_repair',
      prompt: 'Fix a legacy Godot 3 Spatial root scene to valid Godot 4 Node3D scene syntax.',
      broken_code: '[gd_scene format=3]\n[node name="Arena" type="Spatial"]\n',
      must_pass_classdb: true,
    },
    {
      id: 'DEV-AST-03',
      kind: 'gd_repair',
      prompt: 'Fix Godot 3 onready/export keywords and duplicate velocity var inside CharacterBody3D script.',
      broken_code: 'extends CharacterBody3D\nvar velocity = Vector3.ZERO\nonready var cam = $Camera3D\nexport var speed = 5.0\nfunc _physics_process(_d):\n\tmove_and_slide()\n',
      must_pass_classdb: true,
    },
    {
      id: 'DEV-WG-01',
      kind: 'wishgraph_compile',
      prompt: 'Compile a WishGraph v2 platformer arena with bouncing spring pad and 2 collectible orbs.',
      blueprint: {
        schema: 'wishsmith.wishgraph/2',
        id: 'dev_bench_wg_01',
        title: 'Sunlit Spring Hop',
        genre: 'platformer_3d',
        entities: [
          { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0] },
          { id: 'Player', kind: 'player_hopper', pos: [0, 0.8, 4] },
          { id: 'Orb_1', kind: 'collectible_orb', pos: [0, 0.6, 0] },
          { id: 'Spring_1', kind: 'bounce_pad', pos: [2, 0.2, 1] },
          { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -6] },
        ],
        objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
      },
    },
    {
      id: 'DEV-WG-02',
      kind: 'wishgraph_compile',
      prompt: 'Compile a WishGraph v2 kart circuit with orbiting hazard and portal gate.',
      blueprint: {
        schema: 'wishsmith.wishgraph/2',
        id: 'dev_bench_wg_02',
        title: 'Starlight Orbit Drift',
        genre: 'kart_racer',
        entities: [
          { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0] },
          { id: 'Player', kind: 'player_kart', pos: [-2, 0.8, 4] },
          { id: 'Orb_1', kind: 'collectible_orb', pos: [0, 0.6, 0] },
          { id: 'Hazard_1', kind: 'moving_hazard', pos: [3, 0.7, 0] },
          { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -7] },
        ],
        relations: [
          { type: 'orbiting', subject: 'Hazard_1', target: 'Floor', radius: 4, angle_rad: 0.5, speed: 1.3 },
        ],
        objectives: ['collect_all_orbs'],
      },
    },
    {
      id: 'DEV-WG-03',
      kind: 'wishgraph_compile',
      prompt: 'Compile a WishGraph v2 cozy sanctuary with companion mascot and crate landmark.',
      blueprint: {
        schema: 'wishsmith.wishgraph/2',
        id: 'dev_bench_wg_03',
        title: 'Koala Meadow Beacon',
        genre: 'cozy_collect',
        entities: [
          { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0] },
          { id: 'Player', kind: 'player_walker', pos: [0, 0.8, 3] },
          { id: 'Companion', kind: 'companion_npc', pos: [-2, 0.5, 2] },
          { id: 'Crate_1', kind: 'prop_crate', pos: [3, 0.8, -2] },
          { id: 'Orb_1', kind: 'collectible_orb', pos: [1, 0.6, -2] },
        ],
        objectives: ['collect_all_orbs'],
      },
    },
  ];

  // Assert zero held-out leaks
  for (const t of tasks) {
    if (heldOut.ids.has(t.id)) throw new Error(`Dev bench ID overlaps held-out task: ${t.id}`);
    const ph = sha256Str(normalizePromptKey(t.prompt));
    if (heldOut.exact.has(ph)) throw new Error(`Dev bench prompt overlaps held-out prompt: ${t.id}`);
  }

  const out = {
    schema: 'wishsmith.internal_dev_bench/1',
    created_ts: new Date().toISOString(),
    task_count: tasks.length,
    held_out_overlap: 0,
    tasks,
  };
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
  return out;
}

if (process.argv[1]?.endsWith('build_internal_dev_bench.mjs')) {
  const res = buildInternalDevBench();
  console.log('INTERNAL_DEV_BENCH_OK', JSON.stringify({ task_count: res.task_count, held_out_overlap: 0 }));
}
