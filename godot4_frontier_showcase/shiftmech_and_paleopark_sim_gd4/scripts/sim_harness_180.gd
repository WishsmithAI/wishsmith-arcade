# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends SceneTree

const WORLD_SLUG: String = "shiftmech_and_paleopark_sim_gd4"

var packed_main: PackedScene = null
var scene_inst: Node3D = null
var baseline_orphans: int = 0
var requested_hz: int = 60
var target_ticks: int = 180
var ticked: int = 0
var nan_count: int = 0

func _parse_requested_hz() -> int:
	var all_args: PackedStringArray = OS.get_cmdline_args()
	for a in OS.get_cmdline_user_args():
		all_args.append(a)
	for i in range(all_args.size()):
		var arg: String = all_args[i]
		if arg == "--physics-ticks-per-second" and i + 1 < all_args.size():
			var parsed: int = int(all_args[i + 1])
			if parsed >= 30 and parsed <= 480:
				return parsed
		elif arg.begins_with("--physics-ticks-per-second="):
			var parsed_eq: int = int(arg.substr("--physics-ticks-per-second=".length()))
			if parsed_eq >= 30 and parsed_eq <= 480:
				return parsed_eq
	return Engine.physics_ticks_per_second

func _check_node_transforms(node: Node) -> void:
	if node is Node3D:
		var n3: Node3D = node as Node3D
		var xf: Transform3D = n3.global_transform
		if not xf.origin.is_finite() or not xf.basis.x.is_finite() or not xf.basis.y.is_finite() or not xf.basis.z.is_finite():
			nan_count += 1
	for child in node.get_children():
		_check_node_transforms(child)

func _initialize() -> void:
	requested_hz = _parse_requested_hz()
	Engine.physics_ticks_per_second = requested_hz
	Engine.max_physics_steps_per_frame = 32
	target_ticks = 720 if requested_hz >= 240 else 180

	packed_main = load("res://scenes/main.tscn")
	if packed_main == null:
		push_error("SIM_HARNESS_180_FAIL missing res://scenes/main.tscn for " + WORLD_SLUG)
		quit(2)
		return

func _physics_process(_delta: float) -> bool:
	if scene_inst == null:
		baseline_orphans = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
		scene_inst = packed_main.instantiate() as Node3D
		if scene_inst == null:
			push_error("SIM_HARNESS_180_FAIL root is not Node3D for " + WORLD_SLUG)
			quit(2)
			return true
		root.add_child(scene_inst)
		return false
	ticked += 1
	_check_node_transforms(scene_inst)
	if ticked >= target_ticks:
		var metrics_ok: bool = true
		if scene_inst.has_method("get_sim_metrics"):
			var metrics: Dictionary = scene_inst.call("get_sim_metrics")
			if not bool(metrics.get("ok", false)):
				metrics_ok = false
		root.remove_child(scene_inst)
		scene_inst.free()
		scene_inst = null
		var after_orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
		var orphan_delta: int = after_orphans - baseline_orphans
		if nan_count != 0 or orphan_delta != 0 or not metrics_ok:
			push_error("SIM_HARNESS_180_FAIL " + WORLD_SLUG + " ticks=" + str(ticked) + " nan=" + str(nan_count) + " orphan_delta=" + str(orphan_delta))
			quit(1)
			return true
		print("SIM_HARNESS_180_PASS " + WORLD_SLUG + " " + str(ticked) + " orphan_delta=" + str(orphan_delta))
		quit(0)
		return true
	return false
