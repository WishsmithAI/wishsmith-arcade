// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 -> Full Multi-Node Declarative Godot 4.4.1 `.tscn` + Typed `.gd` Compiler (`compile_godot.mjs`).
 * Replaces 1-node stubs with true declarative scene graphs (`Main` Node3D, `WorldEnvironment`,
 * `DirectionalLight3D`, `Camera3D`, `NavigationRegion3D`, `StaticBody3D`/`CharacterBody3D`/`Area3D` with shapes,
 * `CanvasLayer` HUD, and clean ClassDB-verified GDScript).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveEntitySpatial, validateWishGraphV2 } from './schema.mjs';
import { WISHGRAPH_PRIMITIVES } from './stdlib.mjs';

function hexToGdColor(hex = '#38bdf8') {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 'Color(0.22, 0.74, 0.97, 1)';
  const n = parseInt(m[1], 16);
  return `Color(${(((n >> 16) & 255) / 255).toFixed(3)}, ${(((n >> 8) & 255) / 255).toFixed(3)}, ${((n & 255) / 255).toFixed(3)}, 1)`;
}

function safeNodeName(id, fallback = 'Entity') {
  const s = String(id || fallback).replace(/[^A-Za-z0-9_]/g, '_');
  return /^[0-9]/.test(s) ? `N_${s}` : s;
}

export function buildWishGraphGodotProject(bp) {
  const valid = validateWishGraphV2(bp);
  if (!valid.ok) throw new Error(`Invalid WishGraph v2 blueprint: ${valid.errors.join('; ')}`);
  const entities = resolveEntitySpatial(bp);
  const playerEnt = entities.find((e) => e.kind.startsWith('player_')) || { id: 'Player', kind: 'player_walker', pos: [0, 0.8, 4], size: [0.9, 1.4, 0.9], color: '#38bdf8' };
  const playerName = safeNodeName(playerEnt.id, 'Player');

  const projectGodot = `; Engine configuration file.
config_version=5

[application]

config/name="${String(bp.title).replace(/"/g, "'")}"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[display]

window/size/viewport_width=1280
window/size/viewport_height=720

[input]

move_left={"deadzone":0.2,"events":[Object(InputEventKey,"physical_keycode":65),Object(InputEventKey,"physical_keycode":4194319)]}
move_right={"deadzone":0.2,"events":[Object(InputEventKey,"physical_keycode":68),Object(InputEventKey,"physical_keycode":4194321)]}
move_forward={"deadzone":0.2,"events":[Object(InputEventKey,"physical_keycode":87),Object(InputEventKey,"physical_keycode":4194320)]}
move_back={"deadzone":0.2,"events":[Object(InputEventKey,"physical_keycode":83),Object(InputEventKey,"physical_keycode":4194322)]}
jump={"deadzone":0.5,"events":[Object(InputEventKey,"physical_keycode":32)]}

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
`;

  const subResources = [];
  const nodeBlocks = [];
  let subId = 1;
  const nextSub = (prefix) => `${prefix}_${subId++}`;

  const envId = nextSub('Environment');
  subResources.push(`[sub_resource type="Environment" id="${envId}"]
background_mode = 1
background_color = ${hexToGdColor(bp.theme?.sky || '#0f172a')}`);

  const navMeshId = nextSub('NavigationMesh');
  subResources.push(`[sub_resource type="NavigationMesh" id="${navMeshId}"]
vertices = PackedVector3Array(-12, 0, -12, 12, 0, -12, 12, 0, 12, -12, 0, 12)
polygons = [PackedInt32Array(0, 1, 2, 3)]`);

  nodeBlocks.push(`[node name="Main" type="Node3D"]
script = ExtResource("1_main")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("${envId}")

[node name="SunLight" type="DirectionalLight3D" parent="."]
transform = Transform3D(0.866, -0.354, 0.354, 0, 0.707, 0.707, -0.5, -0.612, 0.612, 0, 12, 6)

[node name="MainCamera" type="Camera3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 0.866, 0.5, 0, -0.5, 0.866, 0, 9.5, 13.5)
current = true

[node name="NavigationRegion3D" type="NavigationRegion3D" parent="."]
navigation_mesh = SubResource("${navMeshId}")

[node name="HUD" type="CanvasLayer" parent="."]

[node name="ScoreLabel" type="Label" parent="HUD"]
offset_left = 14.0
offset_top = 12.0
offset_right = 460.0
offset_bottom = 64.0
text = "${String(bp.title).replace(/"/g, "'")} | Score: 0"`);

  for (const e of entities) {
    const prim = WISHGRAPH_PRIMITIVES[e.kind] || WISHGRAPH_PRIMITIVES.prop_crate;
    const nName = e.id === playerEnt.id ? playerName : safeNodeName(e.id);
    const sz = e.size || prim.defaultSize;
    const p = e.pos || [0, 0, 0];
    const col = e.color || prim.defaultColor;

    const meshId = nextSub('BoxMesh');
    const matId = nextSub('StandardMaterial3D');
    const shapeId = nextSub('BoxShape3D');
    subResources.push(`[sub_resource type="StandardMaterial3D" id="${matId}"]
albedo_color = ${hexToGdColor(col)}

[sub_resource type="BoxMesh" id="${meshId}"]
size = Vector3(${sz[0]}, ${sz[1]}, ${sz[2]})
material = SubResource("${matId}")

[sub_resource type="BoxShape3D" id="${shapeId}"]
size = Vector3(${sz[0]}, ${sz[1]}, ${sz[2]})`);

    if (e.kind === 'arena_floor') {
      nodeBlocks.push(`[node name="${nName}" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p[0]}, ${p[1]}, ${p[2]})
collision_layer = 1
metadata/ground_surface = true

[node name="Mesh" type="MeshInstance3D" parent="${nName}"]
mesh = SubResource("${meshId}")

[node name="Col" type="CollisionShape3D" parent="${nName}"]
shape = SubResource("${shapeId}")`);
    } else if (e.kind.startsWith('player_')) {
      const py = Math.max(0.75, Number(p[1] || 0.75));
      nodeBlocks.push(`[node name="${playerName}" type="CharacterBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p[0]}, ${py}, ${p[2]})
collision_layer = 2
collision_mask = 1
script = ExtResource("2_player")

[node name="Mesh" type="MeshInstance3D" parent="${playerName}"]
mesh = SubResource("${meshId}")

[node name="Col" type="CollisionShape3D" parent="${playerName}"]
shape = SubResource("${shapeId}")`);
    } else if (prim.godotClass === 'Area3D') {
      const oy = Math.max(0.5, Number(p[1] || 0.5));
      nodeBlocks.push(`[node name="${nName}" type="Area3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p[0]}, ${oy}, ${p[2]})
collision_layer = 4
collision_mask = 2
metadata/wish_kind = "${e.kind}"

[node name="Mesh" type="MeshInstance3D" parent="${nName}"]
mesh = SubResource("${meshId}")

[node name="Col" type="CollisionShape3D" parent="${nName}"]
shape = SubResource("${shapeId}")`);
    } else {
      const py = Math.max((sz[1] || 1) * 0.5, Number(p[1] || 0.5));
      nodeBlocks.push(`[node name="${nName}" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p[0]}, ${py}, ${p[2]})
collision_layer = 1

[node name="Mesh" type="MeshInstance3D" parent="${nName}"]
mesh = SubResource("${meshId}")

[node name="Col" type="CollisionShape3D" parent="${nName}"]
shape = SubResource("${shapeId}")`);
    }
  }

  const mainTscn = `[gd_scene load_steps=${subId + 2} format=3]

[ext_resource type="Script" path="res://scripts/main.gd" id="1_main"]
[ext_resource type="Script" path="res://scripts/player.gd" id="2_player"]

${subResources.join('\n\n')}

${nodeBlocks.join('\n\n')}
`;

  const mainGd = `# SPDX-License-Identifier: Apache-2.0
extends Node3D

const SNAP_GRID_M: float = 0.75
var score: int = 0
var tick: int = 0
var wood: int = 0
var stone: int = 0
var crystal: int = 0
var shelters_crafted: int = 0
var warmth: float = 100.0
var hour_of_day: float = 8.0
@onready var _hud_label: Label = $HUD/ScoreLabel

func snap_750mm(v: float) -> float:
	return roundf(v / SNAP_GRID_M) * SNAP_GRID_M

func _ready() -> void:
	for c in get_children():
		if c is Area3D:
			var kind: String = String(c.get_meta("wish_kind", ""))
			if kind == "collectible_orb":
				c.body_entered.connect(_on_orb_entered.bind(c))
			elif kind.begins_with("voxel_resource_"):
				c.body_entered.connect(_on_resource_entered.bind(c, kind))
			elif kind == "crafting_bench":
				c.body_entered.connect(_on_bench_entered.bind(c))
			elif kind == "campfire_hearth":
				c.body_entered.connect(_on_campfire_entered.bind(c))

func _update_hud() -> void:
	if _hud_label:
		if "${String(bp.genre)}" == "voxel_survival":
			_hud_label.text = "${String(bp.title).replace(/"/g, "'")} | Score: " + str(score) + " | W:" + str(wood) + " S:" + str(stone) + " C:" + str(crystal) + " | Shelters:" + str(shelters_crafted) + " | Warmth:" + str(int(roundf(warmth))) + "%"
		else:
			_hud_label.text = "${String(bp.title).replace(/"/g, "'")} | Score: " + str(score)

func _on_orb_entered(body: Node3D, orb: Area3D) -> void:
	if body is CharacterBody3D and orb.visible:
		orb.visible = false
		orb.set_deferred("monitoring", false)
		score += 100
		_update_hud()

func _on_resource_entered(body: Node3D, node_area: Area3D, kind: String) -> void:
	if body is CharacterBody3D and node_area.visible:
		node_area.visible = false
		node_area.set_deferred("monitoring", false)
		if kind == "voxel_resource_wood":
			wood += 1
			score += 75
		elif kind == "voxel_resource_stone":
			stone += 1
			score += 75
		elif kind == "voxel_resource_crystal":
			crystal += 1
			score += 150
		_update_hud()

func _spawn_shelter_wall(wx: float, wz: float) -> Vector3:
	var sx: float = snap_750mm(wx)
	var sz: float = snap_750mm(wz)
	var wall := StaticBody3D.new()
	wall.position = Vector3(sx, 1.125, sz)
	var mesh_inst := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.75, 2.25, 0.75)
	mesh_inst.mesh = box
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(0.75, 2.25, 0.75)
	col.shape = shape
	wall.add_child(mesh_inst)
	wall.add_child(col)
	add_child(wall)
	return wall.position

func _on_bench_entered(body: Node3D, bench: Area3D) -> void:
	if body is CharacterBody3D and wood >= 2 and stone >= 1:
		wood -= 2
		stone -= 1
		shelters_crafted += 1
		score += 250
		_spawn_shelter_wall(bench.position.x + 1.5, bench.position.z)
		_update_hud()

func _on_campfire_entered(body: Node3D, _fire: Area3D) -> void:
	if body is CharacterBody3D:
		if wood >= 1 and warmth < 95.0:
			wood -= 1
			score += 60
		warmth = minf(100.0, warmth + 30.0)
		_update_hud()

func apply_passport_action(act: Dictionary) -> Dictionary:
	var atype: String = String(act.get("type", ""))
	if atype == "gather_resource":
		wood += 1
		stone += 1
		score += 150
		_update_hud()
		return {"ok": true, "wood": wood, "stone": stone}
	elif atype == "craft_shelter":
		if wood >= 2 and stone >= 1:
			wood -= 2
			stone -= 1
			shelters_crafted += 1
			score += 250
			var p: Vector3 = _spawn_shelter_wall(float(act.get("x", 1.5)), float(act.get("z", 0.0)))
			_update_hud()
			return {"ok": true, "shelters": shelters_crafted, "snapped_x": p.x, "snapped_z": p.z}
		return {"ok": false}
	elif atype == "stoke_campfire":
		if wood >= 1:
			wood -= 1
			warmth = minf(100.0, warmth + 30.0)
			score += 60
			_update_hud()
			return {"ok": true, "warmth": warmth}
		return {"ok": false}
	return {"ok": false}

func _physics_process(delta: float) -> void:
	tick += 1
	if "${String(bp.genre)}" == "voxel_survival":
		hour_of_day = fmod(8.0 + (float(tick) * delta / 90.0) * 24.0, 24.0)
		var is_night: bool = hour_of_day >= 19.5 or hour_of_day < 5.5
		if is_night:
			warmth = maxf(5.0, warmth - delta * 3.5)
`;

  const speedVal = playerEnt.kind === 'player_kart' ? '8.5' : '6.0';
  const playerGd = `# SPDX-License-Identifier: Apache-2.0
extends CharacterBody3D

const SPEED: float = ${speedVal}
const JUMP_VEL: float = 6.8
const GRAVITY: float = 18.0

func _physics_process(delta: float) -> void:
	var ix: float = Input.get_axis("move_left", "move_right")
	var iz: float = Input.get_axis("move_forward", "move_back")
	if not is_on_floor():
		velocity.y -= GRAVITY * delta
	elif Input.is_action_just_pressed("jump"):
		velocity.y = JUMP_VEL
	else:
		velocity.y = 0.0
	var dir: Vector3 = Vector3(ix, 0.0, iz)
	if dir.length() > 1.0:
		dir = dir.normalized()
	velocity.x = dir.x * SPEED
	velocity.z = dir.z * SPEED
	move_and_slide()
	position.x = clampf(position.x, -12.0, 12.0)
	position.z = clampf(position.z, -12.0, 12.0)
`;

  return { projectGodot, mainTscn, mainGd, playerGd };
}

export function compileWishGraphGodot(bp, outDir) {
  mkdirSync(join(outDir, 'scenes'), { recursive: true });
  mkdirSync(join(outDir, 'scripts'), { recursive: true });
  const out = buildWishGraphGodotProject(bp);
  writeFileSync(join(outDir, 'project.godot'), out.projectGodot, 'utf8');
  writeFileSync(join(outDir, 'scenes', 'main.tscn'), out.mainTscn, 'utf8');
  writeFileSync(join(outDir, 'scripts', 'main.gd'), out.mainGd, 'utf8');
  writeFileSync(join(outDir, 'scripts', 'player.gd'), out.playerGd, 'utf8');
  writeFileSync(join(outDir, 'passport.json'), JSON.stringify({
    schema: 'wishsmith.passport_hook/1',
    id: bp.id,
    title: bp.title,
    genre: bp.genre,
    grid_snap_m: bp.genre === 'voxel_survival' ? 0.75 : undefined,
    actions: bp.genre === 'voxel_survival'
      ? ['move_vector', 'gather_resource', 'craft_shelter', 'stoke_campfire']
      : ['move_vector'],
    mode: 'dual_loop_realtime',
    wishgraph_v2: true,
  }, null, 2), 'utf8');
  return { outDir };
}
