# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var rings_cleared: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO

@onready var gs_field: Node3D = $GrayScottField
@onready var glider: CharacterBody3D = $CoralGlider
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = glider.global_position
	_refresh_hud()

func _autonomous_guidance() -> Vector2:
	var gp: Vector3 = glider.global_position
	for idx in [1, 2, 3]:
		var ring: Area3D = get_node_or_null("ThermalRing" + str(idx))
		if ring != null and not bool(ring.get("activated")):
			var rp: Vector3 = ring.global_position
			if rp.x >= gp.x - 0.5:
				var bank: float = clampf((rp.z - gp.z) * 1.4, -1.0, 1.0)
				var pitch: float = clampf((rp.y - gp.y) * 1.4, -1.0, 1.0)
				return Vector2(bank, pitch)
	return Vector2(0.0, clampf((3.75 - gp.y) * 1.0, -0.5, 0.5))

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	gs_field.call("advance_live_field", delta)

	var bank_cmd: float = 0.0
	var pitch_cmd: float = 0.0
	if autonomous_mode:
		var guide: Vector2 = _autonomous_guidance()
		bank_cmd = guide.x
		pitch_cmd = guide.y
	else:
		bank_cmd = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		pitch_cmd = Input.get_action_strength("move_forward") - Input.get_action_strength("move_back")
		if Input.is_action_just_pressed("jump"):
			glider.call("apply_thermal_boost", 1.8)

	var coral_y: float = float(gs_field.call("sample_coral_height", glider.global_position.x, glider.global_position.z))
	glider.call("step_glider", bank_cmd, pitch_cmd, coral_y, delta)

	var p: Vector3 = glider.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z) or bool(gs_field.call("has_any_nan")):
		nan_count += 1

	var cam_goal: Vector3 = Vector3(p.x - 4.5, p.y + 2.25, 7.5)
	camera.global_position = camera.global_position.lerp(cam_goal, 1.0 - exp(-5.0 * delta))
	_refresh_hud()

func _on_thermal_ring_body_entered(body: Node3D) -> void:
	if body != glider:
		return
	for idx in [1, 2, 3]:
		var ring: Area3D = get_node_or_null("ThermalRing" + str(idx))
		if ring != null and not bool(ring.get("activated")):
			if ring.global_position.distance_to(glider.global_position) <= 1.95:
				if bool(ring.call("consume_ring")):
					signals_fired += 1
					rings_cleared += 1
					score += 30
					glider.call("apply_thermal_boost", 2.2)

func _refresh_hud() -> void:
	if hud_label != null:
		var spd: float = float(glider.call("current_forward_speed"))
		hud_label.text = "GRAY-SCOTT CORAL GLIDER 3D | Rings: %d/3 | Speed: %.1f m/s | Score: %d" % [rings_cleared, spd, score]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = glider.global_position
	var variance_v: float = float(gs_field.call("compute_v_variance"))
	var pde_steps: int = int(gs_field.get("pde_steps_completed"))
	var min_alt: float = float(glider.get("min_altitude_m"))
	var swept_ok: bool = (min_alt >= 1.2) and (p.y >= 1.2)
	var domain_ok: bool = (variance_v > 0.0002) and (pde_steps >= 40) and (rings_cleared == 3)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"gray_scott_v_variance": snappedf(variance_v, 0.000001),
			"pde_steps_completed": pde_steps,
			"rings_cleared": rings_cleared
		}
	}
