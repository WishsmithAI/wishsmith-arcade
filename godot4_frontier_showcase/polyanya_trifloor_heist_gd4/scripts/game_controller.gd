# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var relic_secured: bool = false
var extraction_complete: bool = false
var laser_bridge_open: bool = false
var bridge_toggled_auto: bool = false
var start_pos: Vector3 = Vector3.ZERO

@onready var runner: CharacterBody3D = $HeistRunner
@onready var vault_relic: Area3D = $VaultRelic
@onready var drone1: Node3D = $DroneFloor1
@onready var drone2: Node3D = $DroneFloor2
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = runner.global_position
	drone1.call("configure_drone", 1, false)
	drone2.call("configure_drone", 2, false)
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
		if not bridge_toggled_auto and elapsed_sim_sec >= 1.25:
			bridge_toggled_auto = true
			_toggle_laser_bridge()
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")
		if Input.is_action_just_pressed("action_primary"):
			_toggle_laser_bridge()

	runner.call("step_runner", move_cmd, want_jump, delta)
	drone1.call("step_drone", delta)
	drone2.call("step_drone", delta)

	if vault_relic.visible:
		vault_relic.rotate_y(2.2 * delta)

	_check_vec(runner.global_position)
	_check_vec(drone1.global_position)
	_check_vec(drone2.global_position)

	var cam_target: Vector3 = Vector3(runner.global_position.x + 1.5, runner.global_position.y + 5.5, 13.5)
	camera.global_position = camera.global_position.lerp(cam_target, 1.0 - exp(-5.0 * delta))

func _toggle_laser_bridge() -> void:
	laser_bridge_open = not laser_bridge_open
	drone1.call("replan_portal_route", laser_bridge_open)
	drone2.call("replan_portal_route", laser_bridge_open)
	_refresh_hud()

func _on_vault_relic_body_entered(body: Node3D) -> void:
	if body == runner and not relic_secured:
		relic_secured = true
		signals_fired += 1
		score += 50
		vault_relic.visible = false
		vault_relic.set_deferred("monitoring", false)
		_refresh_hud()

func _on_extraction_pad_body_entered(body: Node3D) -> void:
	if body == runner and relic_secured and not extraction_complete:
		extraction_complete = true
		signals_fired += 1
		score += 100
		_refresh_hud()

func _check_vec(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _current_floor_index() -> int:
	var y: float = runner.global_position.y
	if y >= 5.5:
		return 2
	if y >= 2.5:
		return 1
	return 0

func _refresh_hud() -> void:
	if hud_label != null:
		hud_label.text = "POLYANYA TRI-FLOOR HEIST | Floor: %d | Relic: %s | Extracted: %s | Score: %d" % [
			_current_floor_index(),
			"YES" if relic_secured else "NO",
			"YES" if extraction_complete else "NO",
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = runner.global_position
	var min_y: float = float(runner.get("min_y_seen"))
	var max_y: float = float(runner.get("max_y_seen"))
	var mask: int = int(runner.get("floors_visited_mask"))
	var replans: int = int(drone1.get("replans_count")) + int(drone2.get("replans_count"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 6.5)
	var domain_ok: bool = (mask == 7) and relic_secured and extraction_complete and (replans >= 4)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"floors_visited_mask": mask,
			"max_y_reached_m": snappedf(max_y, 0.001),
			"relic_secured": relic_secured,
			"extraction_complete": extraction_complete,
			"drone_portal_replans": replans
		}
	}
