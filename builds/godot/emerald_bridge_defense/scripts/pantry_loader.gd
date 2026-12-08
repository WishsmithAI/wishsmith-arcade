# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Zero-Draco Pantry .glb 3D Runtime Loader (Godot 4.4.1)
## Loads bundled res://assets/*.glb props/animals from pantry_bindings.json,
## places each on a grounded StaticBody3D plinth, and auto-grounds its posed world AABB to y=0.0.

var _loaded_scenes: Array = []
var _ground_ticks: int = 0

func _collect_min_y(node: Node, acc: Array) -> void:
	if node is MeshInstance3D and node.mesh != null and node.is_visible_in_tree():
		var aabb: AABB = node.get_aabb()
		var xf: Transform3D = node.global_transform
		for dx in [0.0, 1.0]:
			for dy in [0.0, 1.0]:
				for dz in [0.0, 1.0]:
					var corner := xf * (aabb.position + Vector3(aabb.size.x * dx, aabb.size.y * dy, aabb.size.z * dz))
					if corner.y < acc[0]:
						acc[0] = corner.y
	for c in node.get_children():
		_collect_min_y(c, acc)

func _ground_all() -> void:
	for s in _loaded_scenes:
		if is_instance_valid(s):
			var acc := [1e9]
			_collect_min_y(s, acc)
			if acc[0] < 1e8 and abs(acc[0]) > 0.002:
				s.position.y -= acc[0]

func _add_plinth(pos: Vector3) -> void:
	var sb := StaticBody3D.new()
	sb.name = "PantryPlinth"
	sb.position = Vector3(pos.x, -0.05, pos.z)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(3.6, 0.1, 3.6)
	cs.shape = sh
	sb.add_child(cs)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(3.6, 0.1, 3.6)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.18, 0.22, 0.28)
	mat.roughness = 0.85
	bm.material = mat
	mi.mesh = bm
	sb.add_child(mi)
	add_child(sb)

func _ready() -> void:
	if not FileAccess.file_exists("res://pantry_bindings.json"):
		return
	var txt := FileAccess.get_file_as_string("res://pantry_bindings.json")
	var parsed = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY or not parsed.has("assets"):
		return
	var list: Array = parsed["assets"]
	var positions := [Vector3(-6.2, 0.0, -3.2), Vector3(6.2, 0.0, -3.2)]
	for i in range(min(list.size(), positions.size())):
		var item: Dictionary = list[i]
		var glb_path := String(item.get("file", ""))
		if glb_path == "" or not FileAccess.file_exists(glb_path):
			continue
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		var abs_path := ProjectSettings.globalize_path(glb_path)
		if doc.append_from_file(abs_path, state) == OK:
			var scene := doc.generate_scene(state)
			if scene is Node3D:
				_add_plinth(positions[i])
				scene.position = positions[i]
				scene.set_meta("wishsmith_entity", true)
				add_child(scene)
				_loaded_scenes.append(scene)
	_ground_all()

func _physics_process(_delta: float) -> void:
	if _ground_ticks < 4:
		_ground_ticks += 1
		_ground_all()
