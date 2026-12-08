# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const GlickoDirectorScript = preload("res://scripts/glicko2_wave_director.gd")

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var p1_plate_lit: bool = false
var p2_plate_lit: bool = false
var resonance_gate_open: bool = false
var orb_p1_cleared: bool = false
var orb_p2_cleared: bool = false
var crest_cleared: bool = false
var p1_start_pos: Vector3 = Vector3.ZERO
var p2_start_pos: Vector3 = Vector3.ZERO
var director: RefCounted = null

@onready var p1: CharacterBody3D = $Player1Knight
@onready var p2: CharacterBody3D = $Player2Knight
@onready var gate_bar: MeshInstance3D = $ResonanceGateBar
@onready var orb_p1: Area3D = $JoustOrbP1
@onready var orb_p2: Area3D = $JoustOrbP2
@onready var crest: Area3D = $GrandStarCrest
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	director = GlickoDirectorScript.new()
	p1.set("player_slot", 1)
	p2.set("player_slot", 2)
	p1_start_pos = p1.global_position
	p2_start_pos = p2.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var cmd1: Vector2 = Vector2.ZERO
	var cmd2: Vector2 = Vector2.ZERO

	if autonomous_mode:
		cmd1 = Vector2(1.0, 0.0)
		cmd2 = Vector2(1.0, 0.0)
	else:
		cmd1 = Vector2(
			Input.get_action_strength("p1_right") - Input.get_action_strength("p1_left"),
			Input.get_action_strength("p1_down") - Input.get_action_strength("p1_up")
		)
		cmd2 = Vector2(
			Input.get_action_strength("p2_right") - Input.get_action_strength("p2_left"),
			Input.get_action_strength("p2_down") - Input.get_action_strength("p2_up")
		)
		if cmd2.length_squared() < 0.01 and cmd1.length_squared() > 0.01:
			cmd2 = Vector2(cmd1.x, 0.0)

	var tether_dist: float = p1.global_position.distance_to(p2.global_position)
	var tether_boost: bool = resonance_gate_open and (tether_dist <= 6.5)

	p1.call("step_knight", cmd1, tether_boost, not resonance_gate_open, delta)
	p2.call("step_knight", cmd2, tether_boost, not resonance_gate_open, delta)

	var gate_goal_y: float = -1.5 if resonance_gate_open else 1.125
	gate_bar.position.y = lerpf(gate_bar.position.y, gate_goal_y, 1.0 - exp(-12.0 * delta))

	_check_vec(p1.global_position)
	_check_vec(p2.global_position)

	var mid_x: float = 0.5 * (p1.global_position.x + p2.global_position.x)
	camera.global_position.x += ((mid_x + 2.0) - camera.global_position.x) * (1.0 - exp(-5.0 * delta))

func _try_unlock_gate() -> void:
	if p1_plate_lit and p2_plate_lit and not resonance_gate_open:
		resonance_gate_open = true
		_refresh_hud()

func _on_resonance_plate_p1_body_entered(body: Node3D) -> void:
	if body == p1 and not p1_plate_lit:
		p1_plate_lit = true
		signals_fired += 1
		score += 20
		_try_unlock_gate()
		_refresh_hud()

func _on_resonance_plate_p2_body_entered(body: Node3D) -> void:
	if body == p2 and not p2_plate_lit:
		p2_plate_lit = true
		signals_fired += 1
		score += 20
		_try_unlock_gate()
		_refresh_hud()

func _on_joust_orb_p1_body_entered(body: Node3D) -> void:
	if body == p1 and resonance_gate_open and not orb_p1_cleared:
		orb_p1_cleared = true
		orb_p1.visible = false
		signals_fired += 1
		score += 45
		_refresh_hud()

func _on_joust_orb_p2_body_entered(body: Node3D) -> void:
	if body == p2 and resonance_gate_open and not orb_p2_cleared:
		orb_p2_cleared = true
		orb_p2.visible = false
		signals_fired += 1
		score += 45
		_refresh_hud()

func _on_grand_star_crest_body_entered(body: Node3D) -> void:
	if (body == p1 or body == p2) and orb_p1_cleared and orb_p2_cleared and not crest_cleared:
		crest_cleared = true
		crest.visible = false
		signals_fired += 1
		score += 60
		director.call("record_wave_outcome", 1.0, 1510.0)
		_refresh_hud()

func _check_vec(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _refresh_hud() -> void:
	if hud_label != null and director != null:
		var r: int = int(round(float(director.get("rating"))))
		var w: int = int(director.get("wave"))
		hud_label.text = "COUCH CO-OP STARLIGHT JOUST | Gate: %s | Wave: %d | Glicko-2: %d | Score: %d" % [
			"OPEN" if resonance_gate_open else "LOCKED",
			w,
			r,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var pos1: Vector3 = p1.global_position
	var pos2: Vector3 = p2.global_position
	var disp1: float = pos1.distance_to(p1_start_pos)
	var disp2: float = pos2.distance_to(p2_start_pos)
	var min1: float = float(p1.get("min_y_seen"))
	var min2: float = float(p2.get("min_y_seen"))
	var rating_val: float = float(director.get("rating"))
	var wave_val: int = int(director.get("wave"))
	var flow_p: float = float(director.get("flow_prob"))
	if is_nan(rating_val) or is_inf(rating_val):
		nan_count += 1
	var swept_ok: bool = (min1 >= 0.65) and (min2 >= 0.65)
	var domain_ok: bool = resonance_gate_open and crest_cleared and (disp2 >= 4.0) and (wave_val == 2) and (rating_val > 1500.0)
	return {
		"final_pos": [pos1.x, pos1.y, pos1.z],
		"secondary_pos": [pos2.x, pos2.y, pos2.z],
		"displacement_m": minf(disp1, disp2),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"p1_displacement_m": snappedf(disp1, 0.001),
			"p2_displacement_m": snappedf(disp2, 0.001),
			"resonance_gate_open": resonance_gate_open,
			"glicko2_rating": snappedf(rating_val, 0.01),
			"glicko2_flow_prob": snappedf(flow_p, 0.0001),
			"wave_reached": wave_val
		}
	}
