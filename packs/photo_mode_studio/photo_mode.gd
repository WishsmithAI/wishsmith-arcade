# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## photo_mode.gd - Godot 4.4.1+ Photo Mode companion (MIT, original code).
##
## Add as a child of your main scene (or via `load("res://photo_mode.gd").new()`):
##   - press P to freeze the game and orbit a Camera3D around `focus_point`
##   - drag mouse (left = orbit, right/middle/shift = pan), wheel = zoom,
##     arrow keys = orbit, shift+arrows = pan, +/- = zoom
##   - Enter or C saves a PNG into user://photos, Esc or P leaves photo mode
## This node keeps running while the tree is paused (process_mode = ALWAYS).

signal photo_mode_toggled(active: bool)
signal snapshot_saved(path: String)
signal snapshot_failed(reason: String)

@export var focus_point: Vector3 = Vector3(0.0, 1.0, 0.0)
@export var camera_path: NodePath = NodePath("")
@export var toggle_key: Key = KEY_P
@export var pause_tree: bool = true
@export var restore_camera: bool = true
@export var save_dir: String = "user://photos"
@export var show_hint: bool = true
@export var min_distance: float = 1.5
@export var max_distance: float = 80.0

const MIN_PITCH: float = -1.2
const MAX_PITCH: float = 1.45
const KEY_ORBIT_SPEED: float = 1.6
const KEY_ZOOM_SPEED: float = 1.2

var _active: bool = false
var _cam: Camera3D = null
var _saved_xform: Transform3D = Transform3D.IDENTITY
var _had_saved: bool = false
var _was_paused: bool = false
var _yaw: float = 0.0
var _pitch: float = 0.3
var _dist: float = 8.0
var _focus: Vector3 = Vector3.ZERO
var _hint_layer: CanvasLayer = null
var _hint_label: Label = null
var _last_path: String = ""


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	set_process(true)


func is_active() -> bool:
	return _active


func get_last_path() -> String:
	return _last_path


func set_focus(point: Vector3) -> void:
	focus_point = point
	if _active:
		_focus = point
		_apply_camera()


func toggle() -> bool:
	set_active(not _active)
	return _active


func set_active(on: bool) -> void:
	if on == _active:
		return
	if on:
		_enter()
	else:
		_leave()
	photo_mode_toggled.emit(_active)


func _find_camera() -> Camera3D:
	if camera_path != NodePath("") and has_node(camera_path):
		var n: Node = get_node(camera_path)
		if n is Camera3D:
			return n as Camera3D
	if not is_inside_tree():
		return null
	var vp: Viewport = get_viewport()
	if vp == null:
		return null
	return vp.get_camera_3d()


func _enter() -> void:
	_cam = _find_camera()
	_focus = focus_point
	if _cam != null and is_instance_valid(_cam) and _cam.is_inside_tree():
		_saved_xform = _cam.global_transform
		_had_saved = true
		var off: Vector3 = _cam.global_position - _focus
		_dist = clampf(off.length(), min_distance, max_distance)
		if off.length() > 0.0001:
			_pitch = clampf(asin(clampf(off.y / off.length(), -1.0, 1.0)), MIN_PITCH, MAX_PITCH)
			_yaw = atan2(off.x, off.z)
	_active = true
	if pause_tree and is_inside_tree():
		var tree: SceneTree = get_tree()
		_was_paused = tree.paused
		tree.paused = true
	_show_hint(true)


func _leave() -> void:
	_active = false
	if restore_camera and _had_saved and _cam != null and is_instance_valid(_cam) and _cam.is_inside_tree():
		_cam.global_transform = _saved_xform
	_had_saved = false
	if pause_tree and is_inside_tree():
		get_tree().paused = _was_paused
	_show_hint(false)


func _show_hint(on: bool) -> void:
	if not show_hint:
		return
	if on and _hint_layer == null:
		_hint_layer = CanvasLayer.new()
		_hint_layer.layer = 60
		_hint_label = Label.new()
		_hint_label.text = "PHOTO MODE   drag: orbit   wheel: zoom   Enter: save   P: close"
		# Top-left anchor keeps the bottom-right corner free for host buttons.
		_hint_label.position = Vector2(180.0, 56.0)
		_hint_layer.add_child(_hint_label)
		add_child(_hint_layer)
	if _hint_label != null:
		_hint_label.visible = on and _hint_label.text != ""
	if _hint_layer != null:
		_hint_layer.visible = on


func _apply_camera() -> void:
	if _cam == null or not is_instance_valid(_cam) or not _cam.is_inside_tree():
		return
	_pitch = clampf(_pitch, MIN_PITCH, MAX_PITCH)
	_dist = clampf(_dist, min_distance, max_distance)
	var cp: float = cos(_pitch)
	var pos: Vector3 = _focus + Vector3(sin(_yaw) * cp, sin(_pitch), cos(_yaw) * cp) * _dist
	_cam.global_position = pos
	_cam.look_at(_focus, Vector3.UP)


func orbit_by(d_yaw: float, d_pitch: float) -> void:
	if not _active:
		return
	_yaw += d_yaw
	_pitch = clampf(_pitch + d_pitch, MIN_PITCH, MAX_PITCH)
	_apply_camera()


func zoom_by(factor: float) -> void:
	if not _active:
		return
	_dist = clampf(_dist * clampf(factor, 0.05, 20.0), min_distance, max_distance)
	_apply_camera()


func pan_by(dx: float, dy: float) -> void:
	if not _active:
		return
	var right: Vector3 = Vector3(cos(_yaw), 0.0, -sin(_yaw))
	var up: Vector3 = Vector3(-sin(_yaw) * sin(_pitch), cos(_pitch), -cos(_yaw) * sin(_pitch))
	_focus += right * dx + up * dy
	_apply_camera()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var k: InputEventKey = event as InputEventKey
		if k.pressed and not k.echo:
			if k.keycode == toggle_key:
				toggle()
				_mark_handled()
				return
			if _active:
				if k.keycode == KEY_ESCAPE:
					set_active(false)
					_mark_handled()
				elif k.keycode == KEY_ENTER or k.keycode == KEY_KP_ENTER or k.keycode == KEY_C:
					save_snapshot()
					_mark_handled()
		return
	if not _active:
		return
	if event is InputEventMouseMotion:
		var mm: InputEventMouseMotion = event as InputEventMouseMotion
		var panning: bool = (mm.button_mask & (MOUSE_BUTTON_MASK_RIGHT | MOUSE_BUTTON_MASK_MIDDLE)) != 0 or (mm.button_mask != 0 and mm.shift_pressed)
		if panning:
			var k2: float = _dist * 0.0015
			pan_by(-mm.relative.x * k2, mm.relative.y * k2)
		elif (mm.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:
			orbit_by(-mm.relative.x * 0.006, mm.relative.y * 0.006)
	elif event is InputEventMouseButton:
		var mb: InputEventMouseButton = event as InputEventMouseButton
		if mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom_by(0.9)
		elif mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom_by(1.1)


func _mark_handled() -> void:
	if is_inside_tree():
		var vp: Viewport = get_viewport()
		if vp != null:
			vp.set_input_as_handled()


func _process(delta: float) -> void:
	if not _active:
		return
	var yaw_in: float = 0.0
	var pitch_in: float = 0.0
	var zoom_in: float = 0.0
	if Input.is_key_pressed(KEY_LEFT):
		yaw_in -= 1.0
	if Input.is_key_pressed(KEY_RIGHT):
		yaw_in += 1.0
	if Input.is_key_pressed(KEY_UP):
		pitch_in += 1.0
	if Input.is_key_pressed(KEY_DOWN):
		pitch_in -= 1.0
	if Input.is_key_pressed(KEY_EQUAL) or Input.is_key_pressed(KEY_KP_ADD):
		zoom_in -= 1.0
	if Input.is_key_pressed(KEY_MINUS) or Input.is_key_pressed(KEY_KP_SUBTRACT):
		zoom_in += 1.0
	if yaw_in != 0.0 or pitch_in != 0.0:
		if Input.is_key_pressed(KEY_SHIFT):
			pan_by(yaw_in * _dist * delta * 0.8, pitch_in * _dist * delta * 0.8)
		else:
			orbit_by(yaw_in * KEY_ORBIT_SPEED * delta, pitch_in * KEY_ORBIT_SPEED * delta)
	if zoom_in != 0.0:
		zoom_by(1.0 + zoom_in * KEY_ZOOM_SPEED * delta)


## Capture the current viewport into save_dir as a PNG. Returns the saved path, or ""
## when nothing could be captured (headless / dummy renderer has no viewport texture).
func save_snapshot(file_stem: String = "") -> String:
	if not is_inside_tree():
		snapshot_failed.emit("not in tree")
		return ""
	if DisplayServer.get_name() == "headless":
		snapshot_failed.emit("headless: no viewport texture")
		return ""
	var vp: Viewport = get_viewport()
	if vp == null:
		snapshot_failed.emit("no viewport")
		return ""
	var tex: ViewportTexture = vp.get_texture()
	if tex == null:
		snapshot_failed.emit("no viewport texture")
		return ""
	var img: Image = tex.get_image()
	if img == null or img.is_empty():
		snapshot_failed.emit("empty image")
		return ""
	return write_png(img, file_stem)


## Write any Image into save_dir as a PNG. Returns the path, or "" on failure.
func write_png(img: Image, file_stem: String = "") -> String:
	if img == null or img.is_empty():
		snapshot_failed.emit("empty image")
		return ""
	var derr: Error = DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(save_dir))
	if derr != OK and derr != ERR_ALREADY_EXISTS:
		snapshot_failed.emit("cannot create " + save_dir)
		return ""
	var stem: String = file_stem
	if stem == "":
		var stamp: String = Time.get_datetime_string_from_system(false)
		stamp = stamp.replace(":", "").replace("-", "").replace("T", "_")
		stem = "photo_%s_%d" % [stamp, Time.get_ticks_msec()]
	var path: String = "%s/%s.png" % [save_dir, stem.validate_filename()]
	var err: Error = img.save_png(path)
	if err != OK:
		snapshot_failed.emit("save_png error %d" % err)
		return ""
	_last_path = path
	snapshot_saved.emit(path)
	return path


func _exit_tree() -> void:
	if _active:
		_active = false
		if restore_camera and _had_saved and _cam != null and is_instance_valid(_cam) and _cam.is_inside_tree():
			_cam.global_transform = _saved_xform
		if pause_tree and is_inside_tree():
			get_tree().paused = _was_paused
	_had_saved = false
	_cam = null
	if _hint_layer != null and is_instance_valid(_hint_layer):
		if _hint_layer.get_parent() == self:
			remove_child(_hint_layer)
		_hint_layer.free()
	_hint_layer = null
	_hint_label = null
