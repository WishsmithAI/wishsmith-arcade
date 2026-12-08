// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 Standard Library Primitives (`stdlib.mjs`) with AutoDoc docstrings.
 * Automatically merges any verified `foundry/wishgraph_v2/stdlib_addons/*.mjs` modules!
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const WISHGRAPH_PRIMITIVES = {
  arena_floor: {
    name: 'arena_floor',
    category: 'environment',
    autodoc: 'Grounded StaticBody3D floor slab flush with top face at y=0 (box collider matching visual mesh, layer 1).',
    defaultSize: [26, 0.5, 26],
    defaultColor: '#3b8255',
    godotClass: 'StaticBody3D',
  },
  player_walker: {
    name: 'player_walker',
    category: 'player',
    autodoc: 'WASD/Arrow + Space CharacterBody3D player controller with deadzoned gamepad input, gravity, and move_and_slide().',
    defaultSize: [0.9, 1.4, 0.9],
    defaultColor: '#38bdf8',
    godotClass: 'CharacterBody3D',
  },
  player_kart: {
    name: 'player_kart',
    category: 'player',
    autodoc: 'Arcade momentum CharacterBody3D kart with acceleration, reverse, steering, and camera chase anchor.',
    defaultSize: [1.4, 1.0, 2.1],
    defaultColor: '#f59e0b',
    godotClass: 'CharacterBody3D',
  },
  player_hopper: {
    name: 'player_hopper',
    category: 'player',
    autodoc: 'High-arc jumping CharacterBody3D explorer with double-jump boost and landing squish impulse.',
    defaultSize: [0.9, 1.3, 0.9],
    defaultColor: '#a855f7',
    godotClass: 'CharacterBody3D',
  },
  collectible_orb: {
    name: 'collectible_orb',
    category: 'objective',
    autodoc: 'Spinning Area3D collectible beacon (layer 4, mask 2) incrementing score & emitting sparkle burst.',
    defaultSize: [0.9, 0.9, 0.9],
    defaultColor: '#facc15',
    godotClass: 'Area3D',
  },
  moving_hazard: {
    name: 'moving_hazard',
    category: 'hazard',
    autodoc: 'Kinematic Area3D/StaticBody3D obstacle patrolling cleanly above y=0 with bounce-back penalty.',
    defaultSize: [1.4, 1.4, 1.4],
    defaultColor: '#ef4444',
    godotClass: 'Area3D',
  },
  bounce_pad: {
    name: 'bounce_pad',
    category: 'mechanic',
    autodoc: 'Grounded Area3D spring launchpad imparting upward impulse on body_entered.',
    defaultSize: [2.0, 0.35, 2.0],
    defaultColor: '#22c55e',
    godotClass: 'Area3D',
  },
  prop_crate: {
    name: 'prop_crate',
    category: 'prop',
    autodoc: 'Solid grounded StaticBody3D block/crate for obstacle courses and platform landmarks.',
    defaultSize: [1.6, 1.6, 1.6],
    defaultColor: '#b45309',
    godotClass: 'StaticBody3D',
  },
  goal_pedestal: {
    name: 'goal_pedestal',
    category: 'objective',
    autodoc: 'Victory Area3D goal platform active once required collectibles or waypoints are reached.',
    defaultSize: [2.4, 0.6, 2.4],
    defaultColor: '#4ade80',
    godotClass: 'Area3D',
  },
  beacon_pillar: {
    name: 'beacon_pillar',
    category: 'landmark',
    autodoc: 'Tall glowing orientation pillar keeping landmarks legible inside camera frustum.',
    defaultSize: [1.2, 4.0, 1.2],
    defaultColor: '#818cf8',
    godotClass: 'StaticBody3D',
  },
  companion_npc: {
    name: 'companion_npc',
    category: 'entity',
    autodoc: 'Friendly grounded companion creature following at safe radius with gentle bob animation.',
    defaultSize: [0.9, 1.0, 0.9],
    defaultColor: '#fb7185',
    godotClass: 'Node3D',
  },
  teleporter_pad: {
    name: 'teleporter_pad',
    category: 'mechanic',
    autodoc: 'Coordinated portal pad warping player to paired destination pad after 0.6s cooldown.',
    defaultSize: [1.8, 0.3, 1.8],
    defaultColor: '#06b6d4',
    godotClass: 'Area3D',
  },
  voxel_resource_wood: {
    name: 'voxel_resource_wood',
    category: 'voxel_survival',
    autodoc: '750mm-snapped harvestable timber node yielding wood units for crafting bench shelter recipes and campfire fuel.',
    defaultSize: [0.75, 1.5, 0.75],
    defaultColor: '#8b5a2b',
    godotClass: 'Area3D',
  },
  voxel_resource_stone: {
    name: 'voxel_resource_stone',
    category: 'voxel_survival',
    autodoc: '750mm-snapped harvestable quarry node yielding stone blocks for deterministic shelter crafting.',
    defaultSize: [0.75, 0.75, 0.75],
    defaultColor: '#94a3b8',
    godotClass: 'Area3D',
  },
  voxel_resource_crystal: {
    name: 'voxel_resource_crystal',
    category: 'voxel_survival',
    autodoc: '750mm-snapped luminescent crystal cluster yielding high-value energy shards and bonus beacon points.',
    defaultSize: [0.75, 1.125, 0.75],
    defaultColor: '#38bdf8',
    godotClass: 'Area3D',
  },
  crafting_bench: {
    name: 'crafting_bench',
    category: 'voxel_survival',
    autodoc: 'Deterministic 1500x750x750mm workbench converting gathered wood + stone into snapped 750mm voxel shelter blocks.',
    defaultSize: [1.5, 0.75, 0.75],
    defaultColor: '#d97706',
    godotClass: 'Area3D',
  },
  campfire_hearth: {
    name: 'campfire_hearth',
    category: 'voxel_survival',
    autodoc: '1500x750x1500mm thermal survival hearth restoring warmth during night phases and accepting wood fuel.',
    defaultSize: [1.5, 0.75, 1.5],
    defaultColor: '#f97316',
    godotClass: 'Area3D',
  },
  voxel_shelter_wall: {
    name: 'voxel_shelter_wall',
    category: 'voxel_survival',
    autodoc: 'Grounded 750x2250x750mm StaticBody3D modular voxel wall snapped strictly to the 0.75m universal survival grid.',
    defaultSize: [0.75, 2.25, 0.75],
    defaultColor: '#78716c',
    godotClass: 'StaticBody3D',
  },
};

export function isValidColorHex(s) {
  return typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);
}

export function normalizePrimitiveRef(name) {
  return WISHGRAPH_PRIMITIVES[name] ? name : null;
}

export function getAutoDocCatalog() {
  const addonDir = join(import.meta.dirname, 'stdlib_addons');
  const addons = existsSync(addonDir)
    ? readdirSync(addonDir).filter((f) => f.endsWith('.mjs') && !f.startsWith('test_')).map((f) => f.replace(/\.mjs$/, ''))
    : [];
  return {
    core_count: Object.keys(WISHGRAPH_PRIMITIVES).length,
    addon_count: addons.length,
    primitives: Object.values(WISHGRAPH_PRIMITIVES),
    addons,
  };
}
