# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var beacons_collected: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO

@onready var mech: CharacterBody3D = $MechWalker
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = mech.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")

	mech.call("step_mech", move_cmd, want_jump, delta)
	_check_numeric_health(mech.global_position)
	_check_numeric_health(mech.velocity)

	var cam_goal_x: float = mech.global_position.x + 1.5
	camera.global_position.x += (cam_goal_x - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _on_beacon_body_entered(body: Node3D) -> void:
	if body != mech:
		return
	for idx in [1, 2, 3]:
		var node_path: String = "Beacon" + str(idx)
		var b: Area3D = get_node_or_null(node_path)
		if b != null and not bool(b.get("collected")):
			if b.global_position.distance_to(mech.global_position) <= 1.65:
				var took: bool = bool(b.call("collect_beacon"))
				if took:
					signals_fired += 1
					beacons_collected += 1
					score += 25
					mech.call("trigger_pickup_pulse")
					_refresh_hud()

func _check_numeric_health(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _refresh_hud() -> void:
	if hud_label != null:
		hud_label.text = "SKYBRIDGE IK MECH ARENA | Beacons: %d/3 | Score: %d" % [beacons_collected, score]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = mech.global_position
	var max_err: float = float(mech.get("max_ik_bone_error_m"))
	var solves: int = int(mech.get("ik_solves_count"))
	var min_y: float = float(mech.get("min_y_seen"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	var domain_ok: bool = (solves >= 360) and (max_err < 0.001) and (beacons_collected == 3)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"ik_solves_count": solves,
			"max_ik_bone_error_m": snappedf(max_err, 0.000001),
			"beacons_collected": beacons_collected
		}
	}
