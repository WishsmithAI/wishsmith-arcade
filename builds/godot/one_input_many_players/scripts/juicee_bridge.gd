# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## Wishsmith Arcade — Juicee Camera, Hitstop, Squash/Stretch, Popups & Flash Bridge
## MIT License — Clean-room implementation for Godot 4.4.1 / 4.7.2.

const MAX_HITSTOP_S := 0.08
const HITSTOP_TIME_SCALE := 0.12
const TRAUMA_DECAY_RATE := 1.65
const MAX_SHAKE_OFFSET := 0.24
const MAX_SHAKE_ROLL := 0.035

var _cam: Camera3D = null
var _cam_base_offset: Vector3 = Vector3.ZERO
var _trauma: float = 0.0
var _hitstop_until_ms: int = 0
var _shake_phase: float = 0.0
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	_rng.randomize()


func _process(delta: float) -> void:
	if _hitstop_until_ms > 0 and Time.get_ticks_msec() >= _hitstop_until_ms:
		_hitstop_until_ms = 0
		Engine.time_scale = 1.0

	var unscaled_dt: float = delta / maxf(Engine.time_scale, 0.01)
	if _trauma > 0.0:
		_trauma = maxf(_trauma - TRAUMA_DECAY_RATE * unscaled_dt, 0.0)
		_shake_phase += unscaled_dt * 42.0
		_apply_camera_shake()
	elif is_instance_valid(_cam):
		_reset_camera_offset()


func _exit_tree() -> void:
	_hitstop_until_ms = 0
	Engine.time_scale = 1.0
	if is_instance_valid(_cam):
		_reset_camera_offset()


func attach_camera(cam: Camera3D) -> void:
	if not is_instance_valid(cam):
		_cam = null
		_cam_base_offset = Vector3.ZERO
		return
	_cam = cam
	_cam_base_offset = Vector3(cam.h_offset, cam.v_offset, cam.rotation.z)


func add_trauma(amount: float) -> void:
	_trauma = clampf(_trauma + maxf(amount, 0.0), 0.0, 1.0)


func hitstop(duration_s: float = 0.045) -> void:
	var clamped_s: float = clampf(duration_s, 0.0, MAX_HITSTOP_S)
	if clamped_s <= 0.0:
		return
	Engine.time_scale = HITSTOP_TIME_SCALE
	var end_ms: int = Time.get_ticks_msec() + int(round(clamped_s * 1000.0))
	_hitstop_until_ms = maxi(_hitstop_until_ms, end_ms)


func squash_stretch(node: Node3D, scale_vec: Vector3, duration_s: float = 0.18) -> void:
	if not is_instance_valid(node):
		return
	if not node.is_inside_tree() and not is_inside_tree():
		return

	var rest_scale: Vector3 = node.scale
	if node.has_meta("_juicee_rest_scale"):
		var stored = node.get_meta("_juicee_rest_scale")
		if stored is Vector3:
			rest_scale = stored
	else:
		node.set_meta("_juicee_rest_scale", rest_scale)

	if node.has_meta("_juicee_squash_tween"):
		var prev_tw = node.get_meta("_juicee_squash_tween")
		if prev_tw is Tween and prev_tw.is_valid():
			prev_tw.kill()

	var dur: float = clampf(duration_s, 0.03, 2.0)
	var half_dur: float = dur * 0.4
	var return_dur: float = dur * 0.6
	var target_scale := Vector3(
		rest_scale.x * scale_vec.x,
		rest_scale.y * scale_vec.y,
		rest_scale.z * scale_vec.z
	)

	var host: Node = node if node.is_inside_tree() else self
	var tw: Tween = host.create_tween()
	tw.bind_node(node)
	tw.tween_property(node, "scale", target_scale, half_dur).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(node, "scale", rest_scale, return_dur).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	node.set_meta("_juicee_squash_tween", tw)


func spawn_popup(parent: Node3D, world_pos: Vector3, text: String, color: Color = Color(1, 0.9, 0.2)) -> void:
	if not is_instance_valid(parent):
		return

	var lbl := Label3D.new()
	lbl.text = text
	lbl.modulate = color
	lbl.outline_modulate = Color(0.05, 0.06, 0.1, 0.95)
	lbl.outline_size = 8
	lbl.font_size = 42
	lbl.pixel_size = 0.012
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lbl.no_depth_test = true
	parent.add_child(lbl)

	if parent.is_inside_tree():
		lbl.global_position = world_pos
	else:
		lbl.position = world_pos

	if not lbl.is_inside_tree():
		lbl.queue_free()
		return

	var end_pos: Vector3 = lbl.position + Vector3(0.0, 1.15, 0.0)
	var fade_color := Color(color.r, color.g, color.b, 0.0)
	var fade_outline := Color(0.05, 0.06, 0.1, 0.0)
	var tw: Tween = lbl.create_tween()
	tw.set_parallel(true)
	tw.tween_property(lbl, "position", end_pos, 0.68).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(lbl, "modulate", fade_color, 0.68).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_property(lbl, "outline_modulate", fade_outline, 0.68).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.set_parallel(false)
	tw.tween_callback(lbl.queue_free)


func flash_node(node: Node3D, color: Color = Color(1, 1, 1), duration_s: float = 0.12) -> void:
	if not is_instance_valid(node):
		return

	var meshes: Array[MeshInstance3D] = []
	_collect_meshes(node, meshes)
	var dur: float = clampf(duration_s, 0.03, 1.0)

	if meshes.is_empty():
		squash_stretch(node, Vector3(1.12, 1.12, 1.12), dur)
		return

	var applied_any := false
	for mi in meshes:
		if not is_instance_valid(mi):
			continue
		if mi.material_overlay != null and not mi.material_overlay.has_meta("_juicee_flash"):
			continue

		var flash_mat := StandardMaterial3D.new()
		flash_mat.set_meta("_juicee_flash", true)
		flash_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		flash_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		flash_mat.albedo_color = Color(color.r, color.g, color.b, 0.72)
		flash_mat.emission_enabled = true
		flash_mat.emission = color
		flash_mat.emission_energy_multiplier = 1.6
		mi.material_overlay = flash_mat
		applied_any = true

		if mi.is_inside_tree() or is_inside_tree():
			var host: Node = mi if mi.is_inside_tree() else self
			var tw: Tween = host.create_tween()
			tw.bind_node(mi)
			tw.set_parallel(true)
			tw.tween_property(flash_mat, "albedo_color:a", 0.0, dur)
			tw.tween_property(flash_mat, "emission_energy_multiplier", 0.0, dur)
			tw.set_parallel(false)
			tw.tween_callback(func() -> void:
				if is_instance_valid(mi) and mi.material_overlay == flash_mat:
					mi.material_overlay = null
			)

	if not applied_any:
		squash_stretch(node, Vector3(1.1, 1.1, 1.1), dur)


func _apply_camera_shake() -> void:
	if not is_instance_valid(_cam):
		return
	var shake: float = _trauma * _trauma
	var ox: float = (sin(_shake_phase * 1.13) + _rng.randf_range(-0.35, 0.35)) * MAX_SHAKE_OFFSET * shake
	var oy: float = (cos(_shake_phase * 1.47) + _rng.randf_range(-0.35, 0.35)) * MAX_SHAKE_OFFSET * shake
	var rz: float = sin(_shake_phase * 0.91) * MAX_SHAKE_ROLL * shake
	_cam.h_offset = _cam_base_offset.x + ox
	_cam.v_offset = _cam_base_offset.y + oy
	_cam.rotation.z = _cam_base_offset.z + rz


func _reset_camera_offset() -> void:
	if not is_instance_valid(_cam):
		return
	_cam.h_offset = _cam_base_offset.x
	_cam.v_offset = _cam_base_offset.y
	_cam.rotation.z = _cam_base_offset.z


func _collect_meshes(node: Node, out_meshes: Array[MeshInstance3D]) -> void:
	if node is MeshInstance3D and node.mesh != null:
		out_meshes.append(node as MeshInstance3D)
	for child in node.get_children():
		_collect_meshes(child, out_meshes)
