# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## ghost_replay.gd - lightweight 30 Hz ghost recorder / replayer. MIT, original code.
##
## Frames live in two parallel packed arrays:
##   _pos : PackedVector3Array   world position per frame
##   _yaw : PackedFloat32Array   yaw (rotation about +Y, radians) per frame
## Optional third array _extra (PackedFloat32Array) holds a per-frame scalar.
##
## Typical use:
##   var ghost := preload("res://ghost_replay.gd").new()
##   add_child(ghost)
##   ghost.start_recording(player)      # player is a Node3D
##   ...
##   ghost.stop()
##   ghost.start_replay(ghost_mesh)     # ghost_mesh is a Node3D
##
## The node is idle (no processing) unless it is recording or replaying.

signal recording_stopped(frame_count: int)
signal replay_finished

const HZ: int = 30
const STEP: float = 1.0 / 30.0
const FILE_MAGIC: int = 0x47485354 # "GHST"
const FILE_VERSION: int = 1
const MAX_DT: float = 0.25

## Recording stops by itself after this many seconds.
var max_seconds: float = 120.0
## Replay restarts from the beginning when it reaches the end.
var loop_replay: bool = false
## Set when a save/load call fails.
var last_error: String = ""

var _pos: PackedVector3Array = PackedVector3Array()
var _yaw: PackedFloat32Array = PackedFloat32Array()
var _extra: PackedFloat32Array = PackedFloat32Array()

var _recording: bool = false
var _replaying: bool = false
var _target: Node3D = null
var _ghost: Node3D = null

# recording state
var _elapsed: float = 0.0
var _next_index: int = 1
var _has_prev: bool = false
var _prev_t: float = 0.0
var _prev_pos: Vector3 = Vector3.ZERO
var _prev_yaw: float = 0.0
var _prev_extra: float = 0.0

# replay state
var _time: float = 0.0
var _extra_source: Callable = Callable()


func _init() -> void:
	set_process(false)


## Begin recording `target`. Previous frames are discarded.
## `extra_source` may be a Callable returning a float stored per frame (speed, score...).
func start_recording(target: Node3D, extra_source: Callable = Callable()) -> bool:
	if target == null or not is_instance_valid(target):
		last_error = "invalid target"
		return false
	_stop_replay_internal()
	reset()
	_target = target
	_extra_source = extra_source
	_recording = true
	set_process(true)
	return true


## Stop recording or replaying. Safe to call at any time.
func stop() -> void:
	if _recording:
		_recording = false
		_target = null
		_extra_source = Callable()
		set_process(false)
		recording_stopped.emit(_pos.size())
	if _replaying:
		_stop_replay_internal()


## Discard all frames and stop everything.
func reset() -> void:
	_recording = false
	_replaying = false
	_target = null
	_ghost = null
	_extra_source = Callable()
	_pos = PackedVector3Array()
	_yaw = PackedFloat32Array()
	_extra = PackedFloat32Array()
	_elapsed = 0.0
	_next_index = 1
	_has_prev = false
	_time = 0.0
	set_process(false)


## Drive `ghost_node` along the recorded frames. Returns false if nothing to play.
func start_replay(ghost_node: Node3D, loop: bool = false) -> bool:
	if ghost_node == null or not is_instance_valid(ghost_node):
		last_error = "invalid ghost node"
		return false
	if _pos.size() == 0:
		last_error = "no frames"
		return false
	if _recording:
		stop()
	_ghost = ghost_node
	loop_replay = loop
	_time = 0.0
	_replaying = true
	_apply_sample(0.0)
	set_process(true)
	return true


func is_recording() -> bool:
	return _recording


func is_replaying() -> bool:
	return _replaying


func frame_count() -> int:
	return _pos.size()


func duration() -> float:
	return float(_pos.size() - 1) * STEP if _pos.size() > 1 else 0.0


func get_positions() -> PackedVector3Array:
	return _pos


func get_yaws() -> PackedFloat32Array:
	return _yaw


## Replace the stored frames (e.g. from another source). Sizes must match.
func set_frames(positions: PackedVector3Array, yaws: PackedFloat32Array, extras: PackedFloat32Array = PackedFloat32Array()) -> bool:
	if positions.size() != yaws.size():
		last_error = "size mismatch"
		return false
	if extras.size() != 0 and extras.size() != positions.size():
		last_error = "extra size mismatch"
		return false
	reset()
	_pos = positions.duplicate()
	_yaw = yaws.duplicate()
	_extra = extras.duplicate()
	return true


## Interpolated sample at time t: Vector4(x, y, z, yaw). Vector4.ZERO if empty.
func sample_at(t: float) -> Vector4:
	var n: int = _pos.size()
	if n == 0:
		return Vector4.ZERO
	var f: float = clampf(t, 0.0, float(n - 1) * STEP) / STEP
	var i: int = mini(int(floor(f)), n - 1)
	var j: int = mini(i + 1, n - 1)
	var k: float = f - float(i)
	var p: Vector3 = _pos[i].lerp(_pos[j], k)
	var y: float = lerp_angle(_yaw[i], _yaw[j], k)
	return Vector4(p.x, p.y, p.z, y)


## Interpolated scalar at time t (0.0 when no scalar was recorded).
func sample_extra_at(t: float) -> float:
	var n: int = _extra.size()
	if n == 0:
		return 0.0
	var f: float = clampf(t, 0.0, float(n - 1) * STEP) / STEP
	var i: int = mini(int(floor(f)), n - 1)
	var j: int = mini(i + 1, n - 1)
	return lerpf(_extra[i], _extra[j], f - float(i))


func _process(delta: float) -> void:
	if _recording:
		_record_step(minf(maxf(delta, 0.0), MAX_DT))
	elif _replaying:
		_replay_step(maxf(delta, 0.0))


func _read_pos(n: Node3D) -> Vector3:
	return n.global_position if n.is_inside_tree() else n.position


func _read_yaw(n: Node3D) -> float:
	return n.global_rotation.y if n.is_inside_tree() else n.rotation.y


func _read_extra() -> float:
	if _extra_source.is_valid():
		var v: Variant = _extra_source.call()
		if typeof(v) == TYPE_FLOAT or typeof(v) == TYPE_INT:
			return float(v)
	return 0.0


func _push(p: Vector3, y: float, e: float) -> void:
	_pos.append(p)
	_yaw.append(wrapf(y, -PI, PI))
	if _extra_source.is_valid():
		_extra.append(e)


func _record_step(dt: float) -> void:
	if _target == null or not is_instance_valid(_target):
		stop()
		return
	var p: Vector3 = _read_pos(_target)
	var y: float = _read_yaw(_target)
	var e: float = _read_extra()
	if not _has_prev:
		_push(p, y, e)
		_prev_t = 0.0
		_prev_pos = p
		_prev_yaw = y
		_prev_extra = e
		_has_prev = true
		return
	var t1: float = _elapsed + dt
	var max_frames: int = int(max_seconds * float(HZ)) + 1
	while float(_next_index) * STEP <= t1 + 0.000000001:
		var ts: float = float(_next_index) * STEP
		var span: float = t1 - _prev_t
		var k: float = 1.0
		if span > 0.000000000001:
			k = clampf((ts - _prev_t) / span, 0.0, 1.0)
		_push(_prev_pos.lerp(p, k), lerp_angle(_prev_yaw, y, k), lerpf(_prev_extra, e, k))
		_next_index += 1
		if _pos.size() >= max_frames:
			_elapsed = t1
			stop()
			return
	_elapsed = t1
	_prev_t = t1
	_prev_pos = p
	_prev_yaw = y
	_prev_extra = e


func _replay_step(dt: float) -> void:
	if _ghost == null or not is_instance_valid(_ghost):
		_stop_replay_internal()
		return
	_time += dt
	var d: float = duration()
	if _time >= d:
		if loop_replay and d > 0.0:
			_time = fmod(_time, d)
		else:
			_time = d
			_apply_sample(_time)
			_stop_replay_internal()
			replay_finished.emit()
			return
	_apply_sample(_time)


func _apply_sample(t: float) -> void:
	if _ghost == null or not is_instance_valid(_ghost):
		return
	var s: Vector4 = sample_at(t)
	var p: Vector3 = Vector3(s.x, s.y, s.z)
	if _ghost.is_inside_tree():
		_ghost.global_position = p
		_ghost.global_rotation = Vector3(_ghost.global_rotation.x, s.w, _ghost.global_rotation.z)
	else:
		_ghost.position = p
		_ghost.rotation = Vector3(_ghost.rotation.x, s.w, _ghost.rotation.z)


func _stop_replay_internal() -> void:
	_replaying = false
	_ghost = null
	if not _recording:
		set_process(false)


## Save frames to a binary file (default under user://). Returns false on failure.
func save_to_file(path: String = "user://ghost_replay.bin") -> bool:
	if _pos.size() == 0:
		last_error = "no frames"
		return false
	var f: FileAccess = FileAccess.open(path, FileAccess.WRITE)
	if f == null:
		last_error = "open failed: %d" % FileAccess.get_open_error()
		return false
	var has_extra: bool = _extra.size() == _pos.size()
	f.store_32(FILE_MAGIC)
	f.store_32(FILE_VERSION)
	f.store_32(_pos.size())
	f.store_32(1 if has_extra else 0)
	for i in range(_pos.size()):
		f.store_float(_pos[i].x)
		f.store_float(_pos[i].y)
		f.store_float(_pos[i].z)
		f.store_float(_yaw[i])
		if has_extra:
			f.store_float(_extra[i])
	var ok: bool = f.get_error() == OK
	f.close()
	if not ok:
		last_error = "write failed"
	return ok


## Load frames from a file written by save_to_file. Returns false on any problem
## (missing file, wrong magic, truncated data); existing frames are kept on failure.
func load_from_file(path: String = "user://ghost_replay.bin") -> bool:
	if not FileAccess.file_exists(path):
		last_error = "file not found"
		return false
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		last_error = "open failed: %d" % FileAccess.get_open_error()
		return false
	var length: int = f.get_length()
	if length < 16:
		f.close()
		last_error = "file too small"
		return false
	var magic: int = f.get_32()
	var version: int = f.get_32()
	var count: int = f.get_32()
	var flags: int = f.get_32()
	var has_extra: bool = (flags & 1) == 1
	var per_frame: int = 20 if has_extra else 16
	var max_frames: int = int(max_seconds * float(HZ)) + 1
	if magic != FILE_MAGIC or version != FILE_VERSION or count < 1 or count > max_frames or 16 + count * per_frame != length:
		f.close()
		last_error = "bad header"
		return false
	var pos: PackedVector3Array = PackedVector3Array()
	var yaw: PackedFloat32Array = PackedFloat32Array()
	var ex: PackedFloat32Array = PackedFloat32Array()
	pos.resize(count)
	yaw.resize(count)
	if has_extra:
		ex.resize(count)
	for i in range(count):
		pos[i] = Vector3(f.get_float(), f.get_float(), f.get_float())
		yaw[i] = f.get_float()
		if has_extra:
			ex[i] = f.get_float()
	var ok: bool = f.get_error() == OK
	f.close()
	if not ok:
		last_error = "read failed"
		return false
	return set_frames(pos, yaw, ex)


func _exit_tree() -> void:
	_recording = false
	_replaying = false
	_target = null
	_ghost = null
	_extra_source = Callable()
	set_process(false)
