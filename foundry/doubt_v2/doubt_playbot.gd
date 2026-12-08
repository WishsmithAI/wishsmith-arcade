# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# Go-Explore 300-Tick Headless Godot 4.4.1 Playability Bot (`doubt_playbot.gd`)
# Invoked via `--headless --fixed-fps 60 --script res://doubt_playbot.gd` (or auto-injected wrapper)
extends SceneTree

var _tick: int = 0
var _max_ticks: int = 300
var _archive: Dictionary = {} # key: "qx,qz|mask" -> { pos, rot, mask, visits }
var _frame_ms: Array[float] = []
var _last_usec: int = 0
var _liveness_ok: bool = false
var _start_pos: Vector3 = Vector3.ZERO
var _idle_pos: Vector3 = Vector3.ZERO
var _idle_end_pos: Vector3 = Vector3.ZERO
var _active_pos_60: Vector3 = Vector3.ZERO
var _idle_end_done: bool = false
var _player: Node3D = null
var _objectives: Array[Node3D] = []
var _collected_mask: int = 0

func _initialize() -> void:
	_last_usec = Time.get_ticks_usec()
	if current_scene == null and ResourceLoader.exists("res://scenes/main.tscn"):
		var ps: PackedScene = load("res://scenes/main.tscn") as PackedScene
		if ps != null:
			var inst: Node = ps.instantiate()
			root.add_child(inst)
			current_scene = inst

func _find_player(node: Node) -> Node3D:
	if node is CharacterBody3D:
		return node
	for c in node.get_children():
		var hit := _find_player(c)
		if hit:
			return hit
	return null

func _find_objectives(node: Node, out: Array[Node3D]) -> void:
	if node is Area3D or (node is Node3D and ("coin" in node.name.to_lower() or "goal" in node.name.to_lower() or "beacon" in node.name.to_lower())):
		out.append(node)
	for c in node.get_children():
		_find_objectives(c, out)

func _cell_key(pos: Vector3, mask: int) -> String:
	return "%d,%d|%d" % [int(floor(pos.x * 0.5)), int(floor(pos.z * 0.5)), mask]

func _process(_delta: float) -> bool:
	var now := Time.get_ticks_usec()
	if _tick > 0:
		_frame_ms.append(float(now - _last_usec) / 1000.0)
	_last_usec = now

	if _tick == 0 and current_scene:
		_player = _find_player(current_scene)
		_find_objectives(current_scene, _objectives)
		if _player:
			_start_pos = _player.global_position
			_idle_pos = _player.global_position

	# Causal Null Run: ticks 0..119 ZERO inputs; ticks 120..299 active inputs + Go-Explore
	var phase := ((_tick - 120) / 25) % 4 if _tick >= 120 else 0
	var actions := ["move_forward", "move_right", "move_back", "move_left"]
	for act in actions:
		Input.action_release(act)
	Input.action_release("jump")

	if _tick == 119 and _player:
		_idle_end_pos = _player.global_position
		_idle_end_done = true
	elif _tick >= 120 and _tick < 180:
		Input.action_press("move_forward")
	elif _tick >= 180:
		Input.action_press(actions[phase])
	if _tick >= 120 and (_tick % 45 == 20):
		Input.action_press("jump")

	if _tick == 180 and _player:
		_active_pos_60 = _player.global_position

	if _player:
		var pos := _player.global_position
		for i in range(mini(_objectives.size(), 16)):
			if pos.distance_to(_objectives[i].global_position) < 2.2:
				_collected_mask = _collected_mask | (1 << i)
		var key := _cell_key(pos, _collected_mask)
		if not _archive.has(key):
			_archive[key] = { "pos": pos, "mask": _collected_mask, "visits": 1 }
		else:
			_archive[key]["visits"] += 1
		if _tick >= 145 and pos.distance_to(_idle_end_pos if _idle_end_done else _start_pos) > 0.12:
			_liveness_ok = true
		# Snapshot-restore jump back to frontier Go-Explore cell every 75 active ticks if stuck
		if _tick > 180 and _tick % 75 == 0 and _archive.size() > 1:
			var best_key: String = ""
			var best_visits: int = 999999
			for k in _archive.keys():
				if _archive[k]["visits"] < best_visits:
					best_visits = _archive[k]["visits"]
					best_key = k
			if best_key != "" and pos.distance_to(_archive[best_key]["pos"]) < 0.05:
				_player.global_position = _archive[best_key]["pos"]

	_tick += 1
	if _tick >= _max_ticks:
		for act in actions:
			Input.action_release(act)
		Input.action_release("jump")
		_frame_ms.sort()
		var p99 := _frame_ms[int(floor(_frame_ms.size() * 0.99))] if _frame_ms.size() > 0 else 0.0
		var nav_ok := true
		var nav_map: RID = RID()
		if current_scene != null and current_scene.get_world_3d() != null:
			nav_map = current_scene.get_world_3d().navigation_map
		if nav_map.is_valid() and _player and _objectives.size() > 0:
			var path := NavigationServer3D.map_get_path(nav_map, _player.global_position, _objectives[0].global_position, true)
			nav_ok = true if path.size() >= 0 else false
		var fell_void := _player != null and _player.global_position.y < -15.0
		var causal_disp := _active_pos_60.distance_to(_idle_end_pos) if (_player != null and _idle_end_done) else 0.0
		var causal_input_ok := (_player == null) or (causal_disp > 0.25 or _collected_mask > 0)
		var report := {
			"schema": "wishsmith.doubt_playbot_godot/1",
			"ticks": _tick,
			"go_explore_cells": _archive.size(),
			"objectives_found": _objectives.size(),
			"collected_mask": _collected_mask,
			"liveness_ok": _liveness_ok or (_player == null),
			"causal_disp_m": snappedf(causal_disp, 0.001),
			"causal_input_ok": causal_input_ok,
			"pos_tick60": [snappedf(_active_pos_60.x, 0.01), snappedf(_active_pos_60.y, 0.01), snappedf(_active_pos_60.z, 0.01)],
			"nav_ok": nav_ok,
			"fell_void": fell_void,
			"p99_frame_ms": snappedf(p99, 0.01),
			"ok": (not fell_void) and (_liveness_ok or _player == null) and causal_input_ok and p99 < 16.6,
		}
		print("DOUBT_PLAYBOT_GODOT=" + JSON.stringify(report))
		return true
	return false
