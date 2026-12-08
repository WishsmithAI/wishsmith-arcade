# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends SceneTree

const GAME_SLUG: String = "roaring_deckbuilder_dungeon_3d_gd4"
const TICKS_60HZ: int = 180
const TICKS_240HZ: int = 720
const MAX_POS_DRIFT_M: float = 0.25
const MIN_CAUSAL_DISPLACEMENT_M: float = 4.0

var packed_main: PackedScene = null
var scene_inst: Node3D = null
var phase: int = 0
var completed_ticks: int = 0
var telemetry_60: Dictionary = {}
var telemetry_240: Dictionary = {}

func _initialize() -> void:
	packed_main = load("res://scenes/main.tscn")
	if packed_main == null:
		push_error("GODOT4_FRONTIER_180TICK_FAIL cannot load res://scenes/main.tscn for " + GAME_SLUG)
		quit(2)
		return
	Engine.physics_ticks_per_second = 60
	Engine.max_physics_steps_per_frame = 16

func _spawn_autonomous_scene() -> void:
	scene_inst = packed_main.instantiate()
	scene_inst.set("autonomous_mode", true)
	root.add_child(scene_inst)

func _teardown_scene() -> void:
	if scene_inst != null:
		root.remove_child(scene_inst)
		scene_inst.free()
		scene_inst = null

func _vec_from_arr(arr: Array) -> Vector3:
	if arr.size() < 3:
		return Vector3.ZERO
	return Vector3(float(arr[0]), float(arr[1]), float(arr[2]))

func _physics_process(delta: float) -> bool:
	if phase == 0:
		if absf(delta - (1.0 / 60.0)) < 0.0001:
			_spawn_autonomous_scene()
			completed_ticks = 1
			phase = 1
	elif phase == 1:
		if completed_ticks >= TICKS_60HZ:
			telemetry_60 = scene_inst.call("get_verification_telemetry")
			_teardown_scene()
			Engine.physics_ticks_per_second = 240
			phase = 2
		else:
			completed_ticks += 1
	elif phase == 2:
		if absf(delta - (1.0 / 240.0)) < 0.0001:
			_spawn_autonomous_scene()
			completed_ticks = 1
			phase = 3
	elif phase == 3:
		if completed_ticks >= TICKS_240HZ:
			telemetry_240 = scene_inst.call("get_verification_telemetry")
			_teardown_scene()
			_evaluate_and_exit()
			return true
		else:
			completed_ticks += 1
	return false

func _evaluate_and_exit() -> void:
	var pos60: Vector3 = _vec_from_arr(telemetry_60.get("final_pos", [0.0, 0.0, 0.0]))
	var pos240: Vector3 = _vec_from_arr(telemetry_240.get("final_pos", [0.0, 0.0, 0.0]))
	var disp60: float = float(telemetry_60.get("displacement_m", 0.0))
	var disp240: float = float(telemetry_240.get("displacement_m", 0.0))
	var score60: int = int(telemetry_60.get("score", 0))
	var score240: int = int(telemetry_240.get("score", 0))
	var sig60: int = int(telemetry_60.get("signals_fired", 0))
	var sig240: int = int(telemetry_240.get("signals_fired", 0))
	var nan60: int = int(telemetry_60.get("nan_count", 0))
	var nan240: int = int(telemetry_240.get("nan_count", 0))
	var swept60: bool = bool(telemetry_60.get("swept_collision_ok", false))
	var swept240: bool = bool(telemetry_240.get("swept_collision_ok", false))
	var dom60: bool = bool(telemetry_60.get("domain_invariant_ok", false))
	var dom240: bool = bool(telemetry_240.get("domain_invariant_ok", false))
	var drift_m: float = pos60.distance_to(pos240)

	var sec_drift_m: float = 0.0
	if telemetry_60.has("secondary_pos") and telemetry_240.has("secondary_pos"):
		var s60: Vector3 = _vec_from_arr(telemetry_60.get("secondary_pos", [0.0, 0.0, 0.0]))
		var s240: Vector3 = _vec_from_arr(telemetry_240.get("secondary_pos", [0.0, 0.0, 0.0]))
		sec_drift_m = s60.distance_to(s240)

	var failures: Array[String] = []
	if disp60 < MIN_CAUSAL_DISPLACEMENT_M:
		failures.append("disp60_below_4m:" + str(disp60))
	if disp240 < MIN_CAUSAL_DISPLACEMENT_M:
		failures.append("disp240_below_4m:" + str(disp240))
	if drift_m > MAX_POS_DRIFT_M:
		failures.append("pos_drift_exceeded:" + str(drift_m))
	if sec_drift_m > MAX_POS_DRIFT_M:
		failures.append("secondary_pos_drift_exceeded:" + str(sec_drift_m))
	if score60 <= 0 or score240 <= 0:
		failures.append("score_not_positive:" + str(score60) + "/" + str(score240))
	if score60 != score240:
		failures.append("score_rate_mismatch:" + str(score60) + "!=" + str(score240))
	if sig60 <= 0 or sig240 <= 0:
		failures.append("signals_not_fired:" + str(sig60) + "/" + str(sig240))
	if sig60 != sig240:
		failures.append("signals_rate_mismatch:" + str(sig60) + "!=" + str(sig240))
	if nan60 != 0 or nan240 != 0:
		failures.append("nan_detected:" + str(nan60) + "/" + str(nan240))
	if not swept60 or not swept240:
		failures.append("swept_collision_failed")
	if not dom60 or not dom240:
		failures.append("domain_invariant_failed")

	var summary: Dictionary = {
		"slug": GAME_SLUG,
		"ok": failures.is_empty(),
		"ticks_60hz": TICKS_60HZ,
		"ticks_240hz": TICKS_240HZ,
		"displacement_60_m": snappedf(disp60, 0.0001),
		"displacement_240_m": snappedf(disp240, 0.0001),
		"pos_drift_60_vs_240_m": snappedf(drift_m, 0.0001),
		"secondary_drift_60_vs_240_m": snappedf(sec_drift_m, 0.0001),
		"final_pos_60": [snappedf(pos60.x, 0.0001), snappedf(pos60.y, 0.0001), snappedf(pos60.z, 0.0001)],
		"final_pos_240": [snappedf(pos240.x, 0.0001), snappedf(pos240.y, 0.0001), snappedf(pos240.z, 0.0001)],
		"score_60": score60,
		"score_240": score240,
		"signals_fired_60": sig60,
		"signals_fired_240": sig240,
		"nan_count": nan60 + nan240,
		"swept_collision_ok": swept60 and swept240,
		"domain_invariant_ok": dom60 and dom240,
		"domain_details": telemetry_60.get("domain_details", {}),
		"failures": failures
	}

	if not failures.is_empty():
		push_error("GODOT4_FRONTIER_180TICK_FAIL " + JSON.stringify(summary))
		quit(1)
		return

	print("GODOT4_FRONTIER_180TICK_PASS " + JSON.stringify(summary))
	quit(0)
