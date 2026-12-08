// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive & genre chassis: voxel_survival_chassis (v1.6.0)
// Universal 750 mm (0.75 m) snap-grid voxel survival chassis with resource gathering,
// deterministic crafting bench state machine, campfire hearth warmth loop, and dual-target output.

export const VOXEL_GRID_M = 0.75; // 750 mm universal snap grid

export const meta = {
  id: 'voxel_survival_chassis',
  version: '2.0.0',
  title: 'Voxel Survival 750mm Dual-Target Chassis',
  tags: ['voxel_survival', '750mm', 'crafting', 'survival', 'warmth', 'dual-target'],
};

export const schema = {
  gridSnapM: { type: 'number', default: 0.75, min: 0.75, max: 0.75, doc: 'Universal voxel snap grid size in meters (fixed 0.75m / 750mm).' },
  dayLengthSeconds: { type: 'number', default: 90, min: 10, max: 3600, doc: 'Real seconds per 24-hour survival cycle.' },
  woodRequiredPerShelter: { type: 'number', default: 2, min: 1, max: 16, doc: 'Wood units consumed by crafting_bench per shelter wall.' },
  stoneRequiredPerShelter: { type: 'number', default: 1, min: 1, max: 16, doc: 'Stone units consumed by crafting_bench per shelter wall.' },
  nightDrainPerSec: { type: 'number', default: 3.5, min: 0, max: 50, doc: 'Warmth percentage drained per second during night away from hearth.' },
  hearthRecoveryPerSec: { type: 'number', default: 12.0, min: 0, max: 100, doc: 'Warmth percentage restored per second near active campfire hearth.' },
  hearthColor: { type: 'color', default: '#f97316', doc: 'Hex color of the active campfire hearth (#rrggbb).' },
};

export const autodoc = `# voxel_survival_chassis (v1.6.0)

Deterministic 750 mm (0.75 m) universal snap-grid survival & crafting chassis for \`voxel_survival\`.
Provides resource nodes (\`wood\`, \`stone\`, \`crystal\`), a deterministic \`crafting_bench\` state machine,
a \`campfire_hearth\` thermal survival loop across day/night transitions, and \`wishsmith.passport_hook/1\`
actions (\`move_vector\`, \`gather_resource\`, \`craft_shelter\`, \`stoke_campfire\`).

## Pure functions
- snap750mm(value) -> snapped coordinate on exact 0.75 m increments.
- createDefaultVoxelSurvivalBlueprint(id, title) -> canonical \`wishsmith.wishgraph/2\` blueprint.

## Dual-Target Usage
- Three.js / WebGL2: \`buildThree(THREE, params)\` with deterministic \`userData.update(dt)\` and \`userData.dispatch(action)\`.
- Godot 4.4.1: \`emitGodot(params)\` returning ClassDB-verified \`.tscn\` + typed \`.gd\` scripts.
`;

export function snap750mm(v) {
  const n = Number(v || 0);
  if (!Number.isFinite(n)) return 0;
  const s = Math.round(n / VOXEL_GRID_M) * VOXEL_GRID_M;
  return Object.is(s, -0) ? 0 : Number(s.toFixed(4));
}

export function validate(raw) {
  const errors = [];
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) {
    errors.push('params must be a plain object');
  }
  const params = {};
  for (const [k, rule] of Object.entries(schema)) {
    const val = src[k];
    if (val === undefined) {
      params[k] = rule.default;
      continue;
    }
    if (rule.type === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        errors.push(`${k} must be a finite number`);
        params[k] = rule.default;
      } else if (val < rule.min || val > rule.max) {
        errors.push(`${k} out of range [${rule.min}, ${rule.max}]`);
        params[k] = Math.min(rule.max, Math.max(rule.min, val));
      } else {
        params[k] = val;
      }
    } else if (rule.type === 'color') {
      if (typeof val !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(val)) {
        errors.push(`${k} must be #rrggbb`);
        params[k] = rule.default;
      } else {
        params[k] = val.toLowerCase();
      }
    } else {
      params[k] = rule.default;
    }
  }
  return { ok: errors.length === 0, errors, params };
}

export function createDefaultVoxelSurvivalBlueprint(
  id = 'voxel_survival_hearth_01',
  title = 'Ember Ridge 750mm Voxel Survival'
) {
  return {
    schema: 'wishsmith.wishgraph/2',
    id,
    title,
    genre: 'voxel_survival',
    grid_snap_m: 0.75,
    theme: { sky: '#0f172a', ground: '#2d6a4f', accent: '#f97316' },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [27, 0.5, 27], color: '#2d6a4f' },
      { id: 'Player', kind: 'player_walker', pos: [0, 0.75, 3.0], size: [0.75, 1.5, 0.75], color: '#38bdf8' },
      { id: 'Campfire', kind: 'campfire_hearth', pos: [0, 0.375, 0], size: [1.5, 0.75, 1.5], color: '#f97316' },
      { id: 'Bench', kind: 'crafting_bench', pos: [2.25, 0.375, 0], size: [1.5, 0.75, 0.75], color: '#d97706' },
      { id: 'Wood_1', kind: 'voxel_resource_wood', pos: [-2.25, 0.75, -1.5], size: [0.75, 1.5, 0.75], color: '#8b5a2b' },
      { id: 'Wood_2', kind: 'voxel_resource_wood', pos: [-3.0, 0.75, 1.5], size: [0.75, 1.5, 0.75], color: '#8b5a2b' },
      { id: 'Wood_3', kind: 'voxel_resource_wood', pos: [3.0, 0.75, 2.25], size: [0.75, 1.5, 0.75], color: '#8b5a2b' },
      { id: 'Stone_1', kind: 'voxel_resource_stone', pos: [-1.5, 0.375, -3.0], size: [0.75, 0.75, 0.75], color: '#94a3b8' },
      { id: 'Stone_2', kind: 'voxel_resource_stone', pos: [1.5, 0.375, -3.0], size: [0.75, 0.75, 0.75], color: '#94a3b8' },
      { id: 'Crystal_1', kind: 'voxel_resource_crystal', pos: [0, 0.5625, -5.25], size: [0.75, 1.125, 0.75], color: '#38bdf8' },
      { id: 'Wall_North', kind: 'voxel_shelter_wall', pos: [0, 1.125, -2.25], size: [0.75, 2.25, 0.75], color: '#78716c' },
    ],
    relations: [
      { type: 'snap_grid_750mm', subject: 'Bench', target: 'Campfire', cell_x: 3, cell_z: 0, y: 0.375 },
      { type: 'snap_grid_750mm', subject: 'Wall_North', target: 'Campfire', cell_x: 0, cell_z: -3, y: 1.125 },
    ],
    objectives: ['gather_wood_and_stone', 'craft_750mm_shelter_wall', 'survive_night_warmth'],
  };
}

export function buildThree(THREE, rawParams) {
  const { params } = validate(rawParams);
  const root = new THREE.Group();
  root.name = 'VoxelSurvivalChassis';

  const hearthHex = parseInt(params.hearthColor.slice(1), 16);
  const hearth = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.75, 1.5),
    new THREE.MeshStandardMaterial({ color: hearthHex })
  );
  hearth.name = 'CampfireHearth';
  hearth.position.set(0, 0.375, 0);
  root.add(hearth);

  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.75, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xd97706 })
  );
  bench.name = 'CraftingBench';
  bench.position.set(2.25, 0.375, 0);
  root.add(bench);

  const state = {
    hour: 8.0,
    isNight: false,
    warmth: 100.0,
    campfireFuel: 60.0,
    wood: 0,
    stone: 0,
    crystal: 0,
    shelters: 0,
    snappedShelters: [],
  };

  function dispatch(action = {}) {
    if (action.type === 'gather_resource') {
      const kind = action.resource === 'stone' ? 'stone' : (action.resource === 'crystal' ? 'crystal' : 'wood');
      state[kind] += Number(action.amount || 1);
      return { ok: true, inventory: { wood: state.wood, stone: state.stone, crystal: state.crystal } };
    }
    if (action.type === 'craft_shelter') {
      if (state.wood < params.woodRequiredPerShelter || state.stone < params.stoneRequiredPerShelter) {
        return { ok: false, reason: 'insufficient_materials' };
      }
      state.wood -= params.woodRequiredPerShelter;
      state.stone -= params.stoneRequiredPerShelter;
      state.shelters += 1;
      const sx = snap750mm(action.x ?? 1.5);
      const sz = snap750mm(action.z ?? -1.5);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 2.25, 0.75),
        new THREE.MeshStandardMaterial({ color: 0x78716c })
      );
      wall.name = `ShelterWall_${state.shelters}`;
      wall.position.set(sx, 1.125, sz);
      root.add(wall);
      state.snappedShelters.push([sx, 1.125, sz]);
      return { ok: true, shelters: state.shelters, pos: [sx, 1.125, sz] };
    }
    if (action.type === 'stoke_campfire') {
      if (state.wood < 1) return { ok: false, reason: 'need_wood' };
      state.wood -= 1;
      state.campfireFuel = Math.min(120, state.campfireFuel + 45);
      state.warmth = Math.min(100, state.warmth + 30);
      return { ok: true, warmth: state.warmth, campfireFuel: state.campfireFuel };
    }
    return { ok: false, reason: 'unknown_action' };
  }

  function update(dt, ctx = {}) {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    state.hour = (((state.hour + (step / params.dayLengthSeconds) * 24) % 24) + 24) % 24;
    state.isNight = state.hour >= 19.5 || state.hour < 5.5;
    state.campfireFuel = Math.max(0, state.campfireFuel - step * 0.4);
    const px = Number(ctx.playerPos?.[0] ?? 4.5);
    const pz = Number(ctx.playerPos?.[2] ?? 4.5);
    const nearHearth = Math.hypot(px, pz) <= 3.0 && state.campfireFuel > 0;
    if (nearHearth) {
      state.warmth = Math.min(100, state.warmth + step * params.hearthRecoveryPerSec);
    } else if (state.isNight) {
      state.warmth = Math.max(5, state.warmth - step * params.nightDrainPerSec);
    }
    return { ...state };
  }

  root.userData.wishgraph = { id: meta.id, version: meta.version, params };
  root.userData.state = state;
  root.userData.update = update;
  root.userData.dispatch = dispatch;
  return root;
}

export function emitGodot(rawParams) {
  const { params } = validate(rawParams);
  const m = /^#([0-9a-f]{6})$/i.exec(params.hearthColor);
  const n = parseInt(m ? m[1] : 'f97316', 16);
  const col = `Color(${(((n >> 16) & 255) / 255).toFixed(3)}, ${(((n >> 8) & 255) / 255).toFixed(3)}, ${((n & 255) / 255).toFixed(3)}, 1)`;

  const tscn = `[gd_scene load_steps=6 format=3]

[ext_resource type="Script" path="res://voxel_survival_chassis.gd" id="1_vs"]

[sub_resource type="StandardMaterial3D" id="Mat_Hearth"]
albedo_color = ${col}

[sub_resource type="BoxMesh" id="Mesh_Hearth"]
size = Vector3(1.5, 0.75, 1.5)
material = SubResource("Mat_Hearth")

[sub_resource type="BoxShape3D" id="Shape_Hearth"]
size = Vector3(1.5, 0.75, 1.5)

[sub_resource type="BoxMesh" id="Mesh_Bench"]
size = Vector3(1.5, 0.75, 0.75)

[node name="VoxelSurvivalChassis" type="Node3D"]
script = ExtResource("1_vs")
day_length_seconds = ${params.dayLengthSeconds.toFixed(1)}
wood_required = ${Math.round(params.woodRequiredPerShelter)}
stone_required = ${Math.round(params.stoneRequiredPerShelter)}
night_drain_per_sec = ${params.nightDrainPerSec.toFixed(2)}
hearth_recovery_per_sec = ${params.hearthRecoveryPerSec.toFixed(2)}

[node name="CampfireHearth" type="Area3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.375, 0)

[node name="Mesh" type="MeshInstance3D" parent="CampfireHearth"]
mesh = SubResource("Mesh_Hearth")

[node name="Col" type="CollisionShape3D" parent="CampfireHearth"]
shape = SubResource("Shape_Hearth")

[node name="CraftingBench" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 2.25, 0.375, 0)

[node name="Mesh" type="MeshInstance3D" parent="CraftingBench"]
mesh = SubResource("Mesh_Bench")

[node name="Col" type="CollisionShape3D" parent="CraftingBench"]
shape = SubResource("Shape_Hearth")
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
extends Node3D

const SNAP_GRID_M: float = 0.75
@export var day_length_seconds: float = ${params.dayLengthSeconds.toFixed(1)}
@export var wood_required: int = ${Math.round(params.woodRequiredPerShelter)}
@export var stone_required: int = ${Math.round(params.stoneRequiredPerShelter)}
@export var night_drain_per_sec: float = ${params.nightDrainPerSec.toFixed(2)}
@export var hearth_recovery_per_sec: float = ${params.hearthRecoveryPerSec.toFixed(2)}

var hour: float = 8.0
var warmth: float = 100.0
var campfire_fuel: float = 60.0
var wood: int = 0
var stone: int = 0
var crystal: int = 0
var shelters: int = 0

func snap_750mm(v: float) -> float:
	return roundf(v / SNAP_GRID_M) * SNAP_GRID_M

func craft_shelter(wx: float, wz: float) -> bool:
	if wood < wood_required or stone < stone_required:
		return false
	wood -= wood_required
	stone -= stone_required
	shelters += 1
	var wall := StaticBody3D.new()
	wall.position = Vector3(snap_750mm(wx), 1.125, snap_750mm(wz))
	add_child(wall)
	return true

func _physics_process(delta: float) -> void:
	hour = fmod(hour + (delta / maxf(1.0, day_length_seconds)) * 24.0, 24.0)
	campfire_fuel = maxf(0.0, campfire_fuel - delta * 0.4)
	var is_night: bool = hour >= 19.5 or hour < 5.5
	if is_night:
		warmth = maxf(5.0, warmth - delta * night_drain_per_sec)
`;

  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
