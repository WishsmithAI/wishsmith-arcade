# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const NagaVerifier = preload("res://scripts/naga_interval_verifier.gd")
const MODAL_TRIAD_HZ: Array[float] = [523.25, 659.25, 783.99]

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var crystals_collected: int = 0
var modal_chimes_synthesized: int = 0
var nan_count: int = 0
var wave_samples_verified: int = 0
var start_pos: Vector3 = Vector3.ZERO
var naga_audit: Dictionary = {}

@onready var keeper: CharacterBody3D = $SanctuaryKeeper
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = keeper.global_position
	naga_audit = NagaVerifier.audit_sanctuary_shader_bounds()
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

	keeper.call("step_keeper", move_cmd, want_jump, delta)
	var p: Vector3 = keeper.global_position
	var w_sample: float = NagaVerifier.sample_clamped_wave(p.x, p.z, elapsed_sim_sec)
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z) or is_nan(w_sample) or is_inf(w_sample) or absf(w_sample) > 0.3201:
		nan_count += 1
	else:
		wave_samples_verified += 1

	camera.global_position.x += ((p.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _synthesize_modal_chime(crystal_idx: int) -> float:
	var base_hz: float = MODAL_TRIAD_HZ[(crystal_idx - 1) % MODAL_TRIAD_HZ.size()]
	var energy: float = clampf(sin(base_hz * 0.0024) * 0.5 + 0.5, 0.05, 1.0)
	modal_chimes_synthesized += 1
	return energy

func _on_resonance_crystal_body_entered(body: Node3D) -> void:
	if body != keeper:
		return
	for idx in [1, 2, 3]:
		var node_name: String = "ResonanceCrystal" + str(idx)
		var crys: Area3D = get_node_or_null(node_name)
		if crys != null and not bool(crys.get("collected")):
			if crys.global_position.distance_to(keeper.global_position) <= 1.75:
				if bool(crys.call("collect_crystal")):
					signals_fired += 1
					crystals_collected += 1
					score += 30
					var chime_e: float = _synthesize_modal_chime(idx)
					if is_nan(chime_e) or is_inf(chime_e):
						nan_count += 1
					keeper.call("trigger_chime_resonance")
					_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null:
		hud_label.text = "NAGA INTERVAL SHADER SANCTUARY | Crystals: %d/3 | Wave: [%.2f,%.2f]m | NaN/Inf: %d | Score: %d" % [
			crystals_collected,
			float(naga_audit.get("wave_lo", -0.26)),
			float(naga_audit.get("wave_hi", 0.26)),
			nan_count,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = keeper.global_position
	var min_y: float = float(keeper.get("min_y_seen"))
	var audit_clean: bool = (not bool(naga_audit.get("nan_possible", true))) and (not bool(naga_audit.get("inf_possible", true)))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	var domain_ok: bool = audit_clean and (crystals_collected == 3) and (modal_chimes_synthesized == 3) and (wave_samples_verified >= 180)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"naga_interval_nan_free": audit_clean,
			"wave_bounds_m": [naga_audit.get("wave_lo", -0.26), naga_audit.get("wave_hi", 0.26)],
			"crystals_collected": crystals_collected,
			"modal_chimes_synthesized": modal_chimes_synthesized
		}
	}
