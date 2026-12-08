# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const ContraptionFsmScript = preload("res://scripts/contraption_fsm.gd")

const ENGINEER_SPEED_MPS: float = 4.5
const GRAVITY_MPS2: float = 18.0

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var fsm: RefCounted = null
var start_pos: Vector3 = Vector3.ZERO
var engineer_min_y: float = 0.75

@onready var engineer: CharacterBody3D = $FoundryEngineer
@onready var ingot: CharacterBody3D = $BrassIngot
@onready var gear_a: Node3D = $DriveGearA
@onready var gear_b: Node3D = $DriveGearB
@onready var starter_plate: Area3D = $StarterPlate
@onready var transfer_plate: Area3D = $TransferPlate
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	fsm = ContraptionFsmScript.new()
	gear_a.set("gear_ratio", 1.0)
	gear_b.set("gear_ratio", -1.25)
	start_pos = engineer.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()

	if engineer.is_on_floor():
		engineer.velocity.y = -0.5
	else:
		engineer.velocity.y -= GRAVITY_MPS2 * delta
	engineer.velocity.x = move_cmd.x * ENGINEER_SPEED_MPS
	engineer.velocity.z = move_cmd.y * ENGINEER_SPEED_MPS
	engineer.move_and_slide()

	if engineer.global_position.y < engineer_min_y:
		engineer_min_y = engineer.global_position.y

	var cur_state: int = int(fsm.get("state"))
	ingot.call("step_ingot", cur_state, delta)

	var gear_omega: float = 0.0
	if cur_state == 1:
		gear_omega = 3.2
	elif cur_state >= 2:
		gear_omega = 5.4
	gear_a.call("step_gear", gear_omega, delta)
	gear_b.call("step_gear", gear_omega, delta)

	_check_vec(engineer.global_position)
	_check_vec(ingot.global_position)

func _on_starter_plate_body_entered(body: Node3D) -> void:
	if body == engineer and int(fsm.get("state")) == 0:
		if bool(fsm.call("transition_to", 1)):
			starter_plate.call("depress_plate")
			signals_fired += 1
			score += 25
			_refresh_hud()

func _on_transfer_plate_body_entered(body: Node3D) -> void:
	if body == ingot and int(fsm.get("state")) == 1:
		if bool(fsm.call("transition_to", 2)):
			transfer_plate.call("depress_plate")
			signals_fired += 1
			score += 35
			_refresh_hud()

func _on_furnace_goal_body_entered(body: Node3D) -> void:
	if body == ingot and int(fsm.get("state")) == 2:
		if bool(fsm.call("transition_to", 3)):
			signals_fired += 1
			score += 100
			_refresh_hud()

func _check_vec(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _refresh_hud() -> void:
	if hud_label != null and fsm != null:
		var sname: String = str(fsm.call("current_state_name"))
		var dl_ok: bool = bool(fsm.get("datalog_softlock_free"))
		hud_label.text = "CONTRAPTION CLOCKWORK FOUNDRY | State: %s | Datalog: %s | Score: %d" % [
			sname,
			"OK" if dl_ok else "ERR",
			score
		]

func get_verification_telemetry() -> Dictionary:
	var ep: Vector3 = engineer.global_position
	var ip: Vector3 = ingot.global_position
	var trace: Array = fsm.get("trace")
	var dl_ok: bool = bool(fsm.get("datalog_softlock_free"))
	var ingot_min_y: float = float(ingot.get("min_y_seen"))
	var swept_ok: bool = (engineer_min_y >= 0.65) and (ingot_min_y >= 0.28)
	var expected_trace: bool = (trace.size() == 4 and str(trace[0]) == "IDLE" and str(trace[1]) == "PRESSING" and str(trace[2]) == "TRANSFERRING" and str(trace[3]) == "SCORED")
	var domain_ok: bool = dl_ok and expected_trace and (ip.x >= 9.5)
	return {
		"final_pos": [ep.x, ep.y, ep.z],
		"secondary_pos": [ip.x, ip.y, ip.z],
		"displacement_m": ep.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"state_trace": trace,
			"datalog_softlock_free": dl_ok,
			"ingot_final_x_m": snappedf(ip.x, 0.001)
		}
	}
