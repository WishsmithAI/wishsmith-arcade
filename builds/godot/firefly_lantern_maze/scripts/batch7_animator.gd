# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## Wishsmith Arcade — Smart GLB Loader, Animation & Ogg Vorbis Voice Player
## MIT License — Clean-room implementation for Godot 4.4.1 / 4.7.2.

const VOICE_COOLDOWN_MS := 1200

var _last_voice_ms: int = -VOICE_COOLDOWN_MS
var _voice_player: AudioStreamPlayer = null


func load_smart_glb(parent: Node3D, res_path: String, pos: Vector3, scale_factor: float = 1.0) -> Node3D:
	var entity: Node3D = null
	var safe_scale: float = maxf(scale_factor, 0.01)

	if res_path != "" and FileAccess.file_exists(res_path):
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		var abs_path: String = ProjectSettings.globalize_path(res_path)
		if doc.append_from_file(abs_path, state) == OK:
			var generated: Node = doc.generate_scene(state)
			if generated is Node3D:
				entity = generated as Node3D

	if entity == null:
		entity = _build_proxy_entity(res_path, safe_scale)
		if is_instance_valid(parent):
			parent.add_child(entity)
		entity.position = pos
		entity.set_meta("wishsmith_entity", true)
		return entity

	entity.scale = entity.scale * safe_scale
	entity.position = pos
	if is_instance_valid(parent):
		parent.add_child(entity)

	var anim_player: AnimationPlayer = _find_animation_player(entity)
	if anim_player != null:
		entity.set_meta("anim_player", anim_player)
		if anim_player.has_animation("idle"):
			anim_player.play("idle")
			anim_player.advance(0.0)

	var skel: Skeleton3D = _find_skeleton(entity)
	if skel != null:
		var wiggle := _attach_wiggle_bridge(entity)
		if wiggle != null:
			entity.set_meta("wiggle", wiggle)

	var inside_body: bool = _has_body_ancestor(parent)
	if inside_body:
		_disable_inner_static_bodies(entity)

	var min_y: float = _compute_local_min_y(entity)
	if min_y < 1e8:
		entity.position = Vector3(pos.x, pos.y - min_y, pos.z)

	if not inside_body:
		entity.set_meta("wishsmith_entity", true)
	return entity


func play_clip(entity: Node3D, clip_name: String, blend: float = 0.15) -> bool:
	if not is_instance_valid(entity):
		return false

	var ap: AnimationPlayer = null
	if entity.has_meta("anim_player"):
		var cached = entity.get_meta("anim_player")
		if is_instance_valid(cached) and cached is AnimationPlayer:
			ap = cached as AnimationPlayer

	if ap == null:
		ap = _find_animation_player(entity)
		if ap != null:
			entity.set_meta("anim_player", ap)

	if ap == null:
		return false

	var target_clip: String = ""
	if clip_name != "" and ap.has_animation(clip_name):
		target_clip = clip_name
	elif ap.has_animation("idle"):
		target_clip = "idle"
	else:
		return false

	if ap.is_playing() and ap.current_animation == target_clip:
		return true

	ap.play(target_clip, maxf(blend, 0.0))
	return true


func play_voice(clip_filename: String) -> bool:
	var now_ms: int = Time.get_ticks_msec()
	if _last_voice_ms >= 0 and (now_ms - _last_voice_ms) < VOICE_COOLDOWN_MS:
		return false

	var clean_name: String = clip_filename.strip_edges()
	if clean_name == "":
		return false
	if clean_name.begins_with("res://voices/godot_vorbis/"):
		clean_name = clean_name.trim_prefix("res://voices/godot_vorbis/")
	elif clean_name.begins_with("res://assets/voices/godot_vorbis/"):
		clean_name = clean_name.trim_prefix("res://assets/voices/godot_vorbis/")
	elif clean_name.begins_with("godot_vorbis/"):
		clean_name = clean_name.trim_prefix("godot_vorbis/")

	var resolved_path: String = "res://voices/godot_vorbis/" + clean_name
	if not FileAccess.file_exists(resolved_path):
		var fallback_path: String = "res://assets/voices/godot_vorbis/" + clean_name
		if FileAccess.file_exists(fallback_path):
			resolved_path = fallback_path
		else:
			return false

	var abs_path: String = ProjectSettings.globalize_path(resolved_path)
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(abs_path)
	if stream == null:
		return false

	if not is_instance_valid(_voice_player):
		_voice_player = AudioStreamPlayer.new()
		_voice_player.name = "Batch7VoicePlayer"
		add_child(_voice_player)

	_voice_player.stream = stream
	if _voice_player.is_inside_tree():
		_voice_player.play()
	_last_voice_ms = now_ms
	return true


func _build_proxy_entity(seed_key: String, scale_factor: float) -> Node3D:
	var root := Node3D.new()
	root.name = "WishsmithProxy"

	var hue: float = fposmod(float(abs(seed_key.hash()) % 360) / 360.0, 1.0)
	var body_color := Color.from_hsv(hue, 0.68, 0.92)
	var accent_color := Color.from_hsv(fposmod(hue + 0.14, 1.0), 0.72, 0.98)

	var body_mi := MeshInstance3D.new()
	body_mi.name = "ProxyBody"
	var cap := CapsuleMesh.new()
	cap.radius = 0.34 * scale_factor
	cap.height = 1.28 * scale_factor
	var body_mat := StandardMaterial3D.new()
	body_mat.albedo_color = body_color
	body_mat.roughness = 0.45
	cap.material = body_mat
	body_mi.mesh = cap
	body_mi.position = Vector3(0.0, 0.64 * scale_factor, 0.0)
	root.add_child(body_mi)

	var visor_mi := MeshInstance3D.new()
	visor_mi.name = "ProxyAccent"
	var box := BoxMesh.new()
	box.size = Vector3(0.42, 0.16, 0.24) * scale_factor
	var visor_mat := StandardMaterial3D.new()
	visor_mat.albedo_color = accent_color
	visor_mat.roughness = 0.3
	box.material = visor_mat
	visor_mi.mesh = box
	visor_mi.position = Vector3(0.0, 0.92 * scale_factor, -0.26 * scale_factor)
	root.add_child(visor_mi)

	return root


func _attach_wiggle_bridge(entity: Node3D) -> Node:
	var candidates: Array[String] = []
	var self_script: Script = get_script() as Script
	if self_script != null and self_script.resource_path != "":
		candidates.append(self_script.resource_path.get_base_dir().path_join("wigglebone_bridge.gd"))
	candidates.append("res://scripts/wigglebone_bridge.gd")

	for path in candidates:
		if FileAccess.file_exists(path):
			var script_res = load(path)
			if script_res is Script:
				var wiggle_node = script_res.new()
				if wiggle_node is Node:
					wiggle_node.name = "WiggleBoneBridge"
					entity.add_child(wiggle_node)
					if wiggle_node.has_method("attach_skeleton"):
						wiggle_node.call("attach_skeleton", entity)
					return wiggle_node
	return null


func _find_animation_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node as AnimationPlayer
	for child in node.get_children():
		var found := _find_animation_player(child)
		if found != null:
			return found
	return null


func _find_skeleton(node: Node) -> Skeleton3D:
	if node is Skeleton3D:
		return node as Skeleton3D
	for child in node.get_children():
		var found := _find_skeleton(child)
		if found != null:
			return found
	return null


func _has_body_ancestor(node: Node) -> bool:
	var cur: Node = node
	while cur != null:
		if cur is CharacterBody3D or cur is RigidBody3D:
			return true
		cur = cur.get_parent()
	return false


func _disable_inner_static_bodies(node: Node) -> void:
	if node is StaticBody3D:
		var sb: StaticBody3D = node as StaticBody3D
		sb.collision_layer = 0
		sb.collision_mask = 0
	for child in node.get_children():
		_disable_inner_static_bodies(child)


func _compute_local_min_y(root: Node3D) -> float:
	var acc := [1e9]
	var base_xf := Transform3D(root.transform.basis, Vector3.ZERO)
	if root is MeshInstance3D:
		var root_mi := root as MeshInstance3D
		if root_mi.mesh != null and root_mi.visible:
			_accumulate_mesh_min_y(root_mi, base_xf, acc)
	for child in root.get_children():
		_collect_local_min_y(child, base_xf, root.visible, acc)
	return float(acc[0])


func _collect_local_min_y(node: Node, parent_xf: Transform3D, parent_visible: bool, acc: Array) -> void:
	var cur_xf: Transform3D = parent_xf
	var cur_visible: bool = parent_visible
	if node is Node3D:
		var n3 := node as Node3D
		cur_xf = parent_xf * n3.transform
		cur_visible = parent_visible and n3.visible
	if cur_visible and node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			_accumulate_mesh_min_y(mi, cur_xf, acc)
	for child in node.get_children():
		_collect_local_min_y(child, cur_xf, cur_visible, acc)


func _accumulate_mesh_min_y(mi: MeshInstance3D, xf: Transform3D, acc: Array) -> void:
	var aabb: AABB = mi.get_aabb()
	for dx in [0.0, 1.0]:
		for dy in [0.0, 1.0]:
			for dz in [0.0, 1.0]:
				var corner: Vector3 = xf * (aabb.position + Vector3(aabb.size.x * dx, aabb.size.y * dy, aabb.size.z * dz))
				if corner.y < float(acc[0]):
					acc[0] = corner.y
