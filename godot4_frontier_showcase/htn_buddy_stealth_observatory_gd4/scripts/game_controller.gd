# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var mirrors_aligned: int = 0
var dome_unlocked: bool = false
var acoustic_alert: float = 0.0
var ping_x: float = 1.5
var auto_ping_emitted: bool = false
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO

@onready var agent: CharacterBody3D = $ObservatoryAgent
@onready var sentinel_a: Node3D = $SentinelAlpha
@onready var sentinel_b: Node3D = $SentinelBeta
@onready var dome_mesh: MeshInstance3D = $ObservatoryDome
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = agent.global_position
	sentinel_a.set("drone_slot", 0)
	sentinel_b.set("drone_slot", 1)
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	acoustic_alert = maxf(0.0, acoustic_alert - 0.35 * delta)
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
		if (not auto_ping_emitted) and elapsed_sim_sec >= 0.22:
			auto_ping_emitted = true
			acoustic_alert = 0.85
			ping_x = agent.global_position.x
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")
		if Input.is_action_just_pressed("action_primary") or want_jump:
			acoustic_alert = 0.85
			ping_x = agent.global_position.x

	agent.call("step_agent", move_cmd, want_jump, delta)

	var guard_x: float = 12.75
	for idx in [1, 2, 3]:
		var m: Area3D = get_node_or_null("TelescopeMirror" + str(idx))
		if m != null and not bool(m.get("aligned")):
			guard_x = m.global_position.x
			break

	var world_state: Dictionary = {
		"mirrors_aligned": mirrors_aligned,
		"acoustic_alert": acoustic_alert,
		"guard_mirror_x": guard_x,
		"ping_x": ping_x
	}
	sentinel_a.call("step_sentinel", world_state, delta)
	sentinel_b.call("step_sentinel", world_state, delta)

	if dome_mesh != null:
		var goal_dome_y: float = 3.25 if dome_unlocked else 1.5
		dome_mesh.position.y = lerpf(dome_mesh.position.y, goal_dome_y, 1.0 - exp(-8.0 * delta))

	var p: Vector3 = agent.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z):
		nan_count += 1

	camera.global_position.x += ((p.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))
	_refresh_hud()

func _on_telescope_mirror_body_entered(body: Node3D) -> void:
	if body != agent:
		return
	for idx in [1, 2, 3]:
		var mir: Area3D = get_node_or_null("TelescopeMirror" + str(idx))
		if mir != null and not bool(mir.get("aligned")):
			if mir.global_position.distance_to(agent.global_position) <= 1.75:
				if bool(mir.call("align_mirror")):
					signals_fired += 1
					mirrors_aligned += 1
					score += 40
					if mirrors_aligned == 3 and not dome_unlocked:
						dome_unlocked = true
						score += 80
					_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and sentinel_a != null:
		var macro_name: String = str(sentinel_a.get("active_macro"))
		hud_label.text = "HTN BUDDY STEALTH OBSERVATORY | Mirrors: %d/3 | Dome: %s | HTN: %s | Score: %d" % [
			mirrors_aligned,
			"UNLOCKED" if dome_unlocked else "SEALED",
			macro_name,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = agent.global_position
	var min_y: float = float(agent.get("min_y_seen"))
	var mask_a: int = int(sentinel_a.get("visited_macro_mask"))
	var mask_b: int = int(sentinel_b.get("visited_macro_mask"))
	var combined_mask: int = mask_a & mask_b
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	# Bitmask 7 == 1 (PATROL) | 2 (INVESTIGATE) | 4 (GUARD_MIRROR)
	var domain_ok: bool = (combined_mask == 7) and (mirrors_aligned == 3) and dome_unlocked
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"htn_macro_states_mask": combined_mask,
			"final_htn_macro": str(sentinel_a.get("active_macro")),
			"mirrors_aligned": mirrors_aligned,
			"dome_unlocked": dome_unlocked
		}
	}
