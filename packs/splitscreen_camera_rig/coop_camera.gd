# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
## coop_camera.gd - dynamic two-player camera rig for Godot 4.4 (3D).
##
## * One shared Camera3D tracks the midpoint of two Node3D targets and zooms
##   (perspective distance or orthographic size) so both stay in frame with padding.
## * When the targets are farther apart than split_distance a vertical split screen
##   fades in: a CanvasLayer holds two SubViewportContainers, each with a SubViewport
##   that SHARES the main World3D and owns a Camera3D that follows one player.
##   When they come closer than merge_distance (hysteresis) the split fades out.
## * Everything is created in code. Add this script to a plain Node, then either set
##   target_a_path / target_b_path in the inspector or call set_targets(a, b).
##
## Usage:
##   var rig := preload("res://scripts/coop_camera.gd").new()
##   add_child(rig)
##   rig.set_targets(player_one, player_two)
##   rig.split_changed.connect(func(is_split: bool) -> void: print("split: ", is_split))
extends Node

## Emitted when the rig decides to split (true) or merge (false).
signal split_changed(is_split: bool)

enum ProjectionKind { PERSPECTIVE, ORTHOGRAPHIC }
enum SplitMode { AUTO, ALWAYS_MERGED, ALWAYS_SPLIT }

@export_group("Targets")
@export var target_a_path: NodePath = NodePath("")
@export var target_b_path: NodePath = NodePath("")
## When true the rig updates itself every frame. Set false and call update_rig(delta) manually.
@export var auto_update: bool = true

@export_group("Camera")
@export var projection_kind: ProjectionKind = ProjectionKind.PERSPECTIVE
@export_range(5.0, 89.0, 0.5) var pitch_degrees: float = 55.0
@export_range(-180.0, 180.0, 0.5) var yaw_degrees: float = 0.0
@export_range(20.0, 110.0, 0.5) var fov_degrees: float = 50.0
@export var near_clip: float = 0.1
@export var far_clip: float = 400.0
## Distance from the camera to the focus point in the orthographic projection (does not affect framing).
@export var ortho_camera_distance: float = 60.0
## Create and own the shared main camera. Turn off and call set_main_camera() to adopt your own.
@export var create_main_camera: bool = true

@export_group("Zoom")
## Perspective: camera distance limits.
@export var min_distance: float = 9.0
@export var max_distance: float = 32.0
## Perspective: camera distance used by each half while split.
@export var single_distance: float = 14.0
## Orthographic: Camera3D.size (vertical extent) limits.
@export var min_ortho_size: float = 10.0
@export var max_ortho_size: float = 40.0
## Orthographic: size used by each half while split.
@export var single_ortho_size: float = 16.0
## World units kept around both players.
@export var padding: float = 3.0
@export var follow_smoothing: float = 6.0
@export var zoom_in_smoothing: float = 2.5
@export var zoom_out_smoothing: float = 6.0

@export_group("Split screen")
@export var enable_split: bool = true
@export var split_mode: SplitMode = SplitMode.AUTO
@export var split_distance: float = 22.0
## Must be smaller than split_distance (clamped to 95% of it).
@export var merge_distance: float = 16.0
## Also split when framing both players would need more than the maximum zoom.
@export var split_on_overflow: bool = true
@export var split_fade_time: float = 0.45
## Seconds a split / merge condition must hold before it fires (debounce).
@export var hold_time: float = 0.15
## Axes used to measure player separation: true = XZ plane (3D games), false = XY plane (side scrollers).
@export var separation_on_xz: bool = true
@export var divider_width: float = 4.0
@export var divider_color: Color = Color(0.05, 0.07, 0.09, 1.0)
@export var canvas_layer_index: int = 5

@export_group("Bounds")
@export var bounds_enabled: bool = false
## Focus point is clamped to this rectangle on the XZ plane (x = world X, y = world Z).
@export var bounds_rect: Rect2 = Rect2(-50.0, -50.0, 100.0, 100.0)

var _target_a: Node3D = null
var _target_b: Node3D = null
var _main_camera: Camera3D = null
var _cam_a: Camera3D = null
var _cam_b: Camera3D = null
var _layer: CanvasLayer = null
var _root_ctl: Control = null
var _container_a: SubViewportContainer = null
var _container_b: SubViewportContainer = null
var _viewport_a: SubViewport = null
var _viewport_b: SubViewport = null
var _divider: ColorRect = null

var _pos_a: Vector3 = Vector3.ZERO
var _pos_b: Vector3 = Vector3.ZERO
var _have_a: bool = false
var _have_b: bool = false
var _focus_m: Vector3 = Vector3.ZERO
var _focus_a: Vector3 = Vector3.ZERO
var _focus_b: Vector3 = Vector3.ZERO
var _zoom_m: float = 14.0
var _started: bool = false
var _split_target: bool = false
var _split_amount: float = 0.0
var _hold: float = 0.0
var _separation: float = 0.0
var _required: float = 0.0
var _exited: bool = false

var _dir: Vector3 = Vector3(0.0, 0.5, 0.8)
var _fwd: Vector3 = Vector3(0.0, -0.5, -0.8)
var _right: Vector3 = Vector3.RIGHT
var _up: Vector3 = Vector3.UP


func _ready() -> void:
	process_priority = 100
	_build()
	_resolve_targets()
	_compute_axes()


func _enter_tree() -> void:
	# Re-entering the tree after _exit_tree() rebuilds the nodes that were released.
	if _exited:
		_exited = false
		_build()
		_started = false


func _exit_tree() -> void:
	_exited = true
	_target_a = null
	_target_b = null
	_have_a = false
	_have_b = false
	_started = false
	if is_instance_valid(_viewport_a):
		_viewport_a.render_target_update_mode = SubViewport.UPDATE_DISABLED
		_viewport_a.world_3d = null
	if is_instance_valid(_viewport_b):
		_viewport_b.render_target_update_mode = SubViewport.UPDATE_DISABLED
		_viewport_b.world_3d = null
	if is_instance_valid(_layer):
		_layer.queue_free()
	if create_main_camera and is_instance_valid(_main_camera):
		_main_camera.queue_free()
	_layer = null
	_root_ctl = null
	_container_a = null
	_container_b = null
	_viewport_a = null
	_viewport_b = null
	_cam_a = null
	_cam_b = null
	_divider = null
	_main_camera = null


func _process(delta: float) -> void:
	if auto_update:
		update_rig(delta)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

## Set the two Node3D targets to frame (P1, P2). Either may be null (single-player framing).
func set_targets(a: Node3D, b: Node3D) -> void:
	_target_a = a
	_target_b = b
	_have_a = false
	_have_b = false
	_started = false


## Adopt an existing Camera3D as the shared camera (call with create_main_camera = false).
func set_main_camera(cam: Camera3D) -> void:
	if create_main_camera and is_instance_valid(_main_camera) and _main_camera != cam:
		_main_camera.queue_free()
	_main_camera = cam
	if is_instance_valid(_main_camera):
		_main_camera.current = true


func get_main_camera() -> Camera3D:
	return _main_camera


func get_camera_a() -> Camera3D:
	return _cam_a


func get_camera_b() -> Camera3D:
	return _cam_b


## True while the rig is split, or animating towards the split screen.
func is_split() -> bool:
	return _split_target


## 0 = single full-screen view, 1 = fully split (animated).
func get_split_amount() -> float:
	return _split_amount


func get_player_distance() -> float:
	return _separation


func set_split_mode(mode: SplitMode) -> void:
	split_mode = mode


## Jump the camera to the ideal framing instantly (no smoothing), e.g. after a teleport.
func snap() -> void:
	_compute_axes()
	if not _read_targets():
		return
	var mid: Vector3 = (_pos_a + _pos_b) * 0.5
	_focus_m = _clamp_focus(mid)
	_focus_a = _clamp_focus(_pos_a)
	_focus_b = _clamp_focus(_pos_b)
	_zoom_m = _clamp_zoom(_need_both(_focus_m, _aspect_full()))
	_started = true
	_place(_main_camera, _focus_m, _zoom_m)


func get_state() -> Dictionary:
	return {
		"split": _split_target,
		"split_amount": _split_amount,
		"separation": _separation,
		"required_zoom": _required,
		"zoom": _zoom_m,
		"focus": _focus_m,
		"focus_a": _focus_a,
		"focus_b": _focus_b,
		"pos_a": _pos_a,
		"pos_b": _pos_b,
		"orthographic": projection_kind == ProjectionKind.ORTHOGRAPHIC,
		"has_targets": _have_a or _have_b,
	}


## Advance the rig by delta seconds. Called automatically when auto_update is true.
func update_rig(delta: float) -> void:
	var dt: float = clampf(delta, 0.0, 0.25)
	_compute_axes()
	var have: bool = _read_targets()
	var aspect: float = _aspect_full()
	if have:
		if not _started:
			snap()
		_separation = _measure_separation()
		var mid: Vector3 = (_pos_a + _pos_b) * 0.5
		_required = _need_both(mid, aspect)

		var merge_d: float = minf(merge_distance, split_distance * 0.95)
		var max_zoom: float = _max_zoom()
		var want: bool = _split_target
		if not enable_split or split_mode == SplitMode.ALWAYS_MERGED:
			want = false
		elif split_mode == SplitMode.ALWAYS_SPLIT:
			want = true
		elif not _split_target:
			if _separation > split_distance or (split_on_overflow and _required > max_zoom):
				want = true
		elif _separation < merge_d and ((not split_on_overflow) or _required <= max_zoom * 0.92):
			want = false
		if want != _split_target:
			_hold += dt
			if _hold >= hold_time or split_mode != SplitMode.AUTO or not enable_split:
				_set_split_target(want)
		else:
			_hold = 0.0

		var kf: float = 1.0 - exp(-maxf(follow_smoothing, 0.0) * dt)
		_focus_m = _focus_m.lerp(_clamp_focus(mid), kf)
		_focus_a = _focus_a.lerp(_clamp_focus(_pos_a), kf)
		_focus_b = _focus_b.lerp(_clamp_focus(_pos_b), kf)

		var goal: float = _clamp_zoom(_need_both(_focus_m, aspect))
		var rate: float = zoom_out_smoothing if goal > _zoom_m else zoom_in_smoothing
		_zoom_m = lerpf(_zoom_m, goal, 1.0 - exp(-maxf(rate, 0.0) * dt))

	var goal_s: float = 1.0 if (_split_target and enable_split) else 0.0
	var step: float = dt / maxf(split_fade_time, 0.001)
	_split_amount = move_toward(_split_amount, goal_s, step)

	_apply_cameras()
	_apply_split_ui()


# ---------------------------------------------------------------------------
# Internals
# ---------------------------------------------------------------------------

func _build() -> void:
	if create_main_camera and not is_instance_valid(_main_camera):
		_main_camera = Camera3D.new()
		_main_camera.name = "CoopMainCamera"
		add_child(_main_camera)
		_main_camera.current = true
	if enable_split and not is_instance_valid(_layer):
		_build_split_ui()


func _build_split_ui() -> void:
	var world: World3D = get_viewport().world_3d if get_viewport() != null else null
	_layer = CanvasLayer.new()
	_layer.name = "CoopSplitLayer"
	_layer.layer = canvas_layer_index
	_layer.visible = false
	add_child(_layer)

	_root_ctl = Control.new()
	_root_ctl.name = "CoopSplitRoot"
	_root_ctl.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root_ctl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_layer.add_child(_root_ctl)

	_container_a = _make_half("CoopHalfA", 0.0, 0.5)
	_container_b = _make_half("CoopHalfB", 0.5, 1.0)
	_viewport_a = _make_viewport(_container_a, world)
	_viewport_b = _make_viewport(_container_b, world)
	_cam_a = _make_half_camera(_viewport_a, "CoopCameraA")
	_cam_b = _make_half_camera(_viewport_b, "CoopCameraB")

	_divider = ColorRect.new()
	_divider.name = "CoopDivider"
	_divider.color = divider_color
	_divider.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_divider.anchor_left = 0.5
	_divider.anchor_right = 0.5
	_divider.anchor_top = 0.0
	_divider.anchor_bottom = 1.0
	_divider.offset_left = 0.0
	_divider.offset_right = 0.0
	_divider.offset_top = 0.0
	_divider.offset_bottom = 0.0
	_root_ctl.add_child(_divider)


func _make_half(node_name: String, left: float, right: float) -> SubViewportContainer:
	var c: SubViewportContainer = SubViewportContainer.new()
	c.name = node_name
	c.stretch = true
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.anchor_left = left
	c.anchor_right = right
	c.anchor_top = 0.0
	c.anchor_bottom = 1.0
	c.offset_left = 0.0
	c.offset_right = 0.0
	c.offset_top = 0.0
	c.offset_bottom = 0.0
	c.modulate = Color(1.0, 1.0, 1.0, 0.0)
	_root_ctl.add_child(c)
	return c


func _make_viewport(parent_ctl: SubViewportContainer, world: World3D) -> SubViewport:
	var sv: SubViewport = SubViewport.new()
	sv.name = "SubViewport"
	sv.size = Vector2i(640, 720)
	sv.handle_input_locally = false
	sv.gui_disable_input = true
	sv.audio_listener_enable_3d = false
	sv.render_target_update_mode = SubViewport.UPDATE_DISABLED
	if world != null:
		sv.world_3d = world
	parent_ctl.add_child(sv)
	return sv


func _make_half_camera(parent_vp: SubViewport, node_name: String) -> Camera3D:
	var cam: Camera3D = Camera3D.new()
	cam.name = node_name
	parent_vp.add_child(cam)
	cam.current = true
	return cam


func _resolve_targets() -> void:
	if _target_a == null and not target_a_path.is_empty():
		_target_a = get_node_or_null(target_a_path) as Node3D
	if _target_b == null and not target_b_path.is_empty():
		_target_b = get_node_or_null(target_b_path) as Node3D


func _compute_axes() -> void:
	var p: float = deg_to_rad(clampf(pitch_degrees, 5.0, 89.0))
	var y: float = deg_to_rad(yaw_degrees)
	_dir = Vector3(sin(y) * cos(p), sin(p), cos(y) * cos(p))
	_fwd = -_dir
	_right = Vector3(cos(y), 0.0, -sin(y))
	_up = _right.cross(_fwd)


func _node_pos(n: Node3D) -> Variant:
	if n != null and is_instance_valid(n) and n.is_inside_tree():
		return n.global_position
	return null


func _read_targets() -> bool:
	_resolve_targets()
	var a: Variant = _node_pos(_target_a)
	var b: Variant = _node_pos(_target_b)
	if a != null:
		_pos_a = a as Vector3
		_have_a = true
	if b != null:
		_pos_b = b as Vector3
		_have_b = true
	if _have_a and not _have_b:
		_pos_b = _pos_a
	elif _have_b and not _have_a:
		_pos_a = _pos_b
	return _have_a or _have_b


func _aspect_full() -> float:
	var vp: Viewport = get_viewport()
	if vp == null:
		return 16.0 / 9.0
	var s: Vector2 = vp.get_visible_rect().size
	if s.y <= 0.0:
		return 16.0 / 9.0
	return s.x / s.y


func _aspect_half() -> float:
	return _aspect_full() * 0.5


func _is_ortho() -> bool:
	return projection_kind == ProjectionKind.ORTHOGRAPHIC


func _min_zoom() -> float:
	return min_ortho_size if _is_ortho() else min_distance


func _max_zoom() -> float:
	return max_ortho_size if _is_ortho() else max_distance


func _single_zoom() -> float:
	var z: float = single_ortho_size if _is_ortho() else single_distance
	return clampf(z, _min_zoom(), _max_zoom())


func _clamp_zoom(z: float) -> float:
	return clampf(z, _min_zoom(), _max_zoom())


func _clamp_focus(p: Vector3) -> Vector3:
	if not bounds_enabled:
		return p
	var r: Rect2 = bounds_rect
	return Vector3(clampf(p.x, r.position.x, r.end.x), p.y, clampf(p.z, r.position.y, r.end.y))


## Zoom (distance or ortho size) needed so that point p fits, looking at focus f.
func _need_point(f: Vector3, p: Vector3, aspect: float) -> float:
	var v: Vector3 = p - f
	var xr: float = absf(v.dot(_right)) + padding
	var yu: float = absf(v.dot(_up)) + padding
	var asp: float = maxf(aspect, 0.1)
	if _is_ortho():
		return 2.0 * maxf(yu, xr / asp)
	var tv: float = tan(deg_to_rad(fov_degrees) * 0.5)
	var th: float = tv * asp
	return maxf(xr / th, yu / tv) - v.dot(_fwd)


func _need_both(f: Vector3, aspect: float) -> float:
	return maxf(_need_point(f, _pos_a, aspect), _need_point(f, _pos_b, aspect))


func _measure_separation() -> float:
	var d: Vector3 = _pos_a - _pos_b
	if separation_on_xz:
		return Vector2(d.x, d.z).length()
	return Vector2(d.x, d.y).length()


func _set_split_target(v: bool) -> void:
	if v == _split_target:
		return
	_split_target = v
	_hold = 0.0
	split_changed.emit(v)


func _place(cam: Camera3D, focus: Vector3, zoom: float) -> void:
	if not is_instance_valid(cam):
		return
	var dist: float = ortho_camera_distance if _is_ortho() else zoom
	var pos: Vector3 = focus + _dir * dist
	cam.transform = Transform3D(Basis.looking_at(_fwd, Vector3.UP), pos)
	cam.near = near_clip
	cam.far = far_clip
	if _is_ortho():
		cam.projection = Camera3D.PROJECTION_ORTHOGONAL
		cam.size = zoom
	else:
		cam.projection = Camera3D.PROJECTION_PERSPECTIVE
		cam.fov = fov_degrees


func _apply_cameras() -> void:
	_place(_main_camera, _focus_m, _zoom_m)
	if _split_amount > 0.0005 and is_instance_valid(_cam_a) and is_instance_valid(_cam_b):
		var e: float = smoothstep(0.0, 1.0, _split_amount)
		var sz: float = _single_zoom()
		_place(_cam_a, _focus_m.lerp(_focus_a, e), lerpf(_zoom_m, sz, e))
		_place(_cam_b, _focus_m.lerp(_focus_b, e), lerpf(_zoom_m, sz, e))


func _apply_split_ui() -> void:
	if not is_instance_valid(_layer):
		return
	var active: bool = _split_amount > 0.0005
	_layer.visible = active
	var mode: int = SubViewport.UPDATE_ALWAYS if active else SubViewport.UPDATE_DISABLED
	if is_instance_valid(_viewport_a):
		_viewport_a.render_target_update_mode = mode as SubViewport.UpdateMode
	if is_instance_valid(_viewport_b):
		_viewport_b.render_target_update_mode = mode as SubViewport.UpdateMode
	var e: float = smoothstep(0.0, 1.0, _split_amount)
	var fade: Color = Color(1.0, 1.0, 1.0, e)
	if is_instance_valid(_container_a):
		_container_a.modulate = fade
	if is_instance_valid(_container_b):
		_container_b.modulate = fade
	if is_instance_valid(_divider):
		var w: float = divider_width * e
		_divider.color = divider_color
		_divider.offset_left = -w * 0.5
		_divider.offset_right = w * 0.5
		_divider.visible = w >= 0.5
