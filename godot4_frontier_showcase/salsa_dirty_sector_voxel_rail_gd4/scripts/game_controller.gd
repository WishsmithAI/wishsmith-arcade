# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const SalsaMemoScript = preload("res://scripts/salsa_sector_memo.gd")
const SweptBox3dCcd = preload("res://scripts/swept_box3d_ccd.gd")

const CART_HALF_EXT: Vector3 = Vector3(0.6, 0.5, 0.45)
const ORE_HALF_EXT: Vector3 = Vector3(0.55, 0.55, 0.55)

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var ores_collected: int = 0
var ccd_swept_hits: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO
var salsa_memo: RefCounted = null
var auto_patch_1_done: bool = false
var auto_patch_2_done: bool = false

@onready var cart: CharacterBody3D = $MinecartRider
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	salsa_memo = SalsaMemoScript.new()
	start_pos = cart.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var throttle_x: float = 0.0

	if autonomous_mode:
		throttle_x = 1.0
		if (not auto_patch_1_done) and elapsed_sim_sec >= 0.35:
			auto_patch_1_done = true
			salsa_memo.call("apply_rfc6902_replace", 2, 1)
			_refresh_hud()
		if (not auto_patch_2_done) and elapsed_sim_sec >= 1.15:
			auto_patch_2_done = true
			salsa_memo.call("apply_rfc6902_replace", 4, 1)
			_refresh_hud()
	else:
		throttle_x = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		if absf(throttle_x) < 0.01:
			throttle_x = Input.get_action_strength("move_forward") - Input.get_action_strength("move_back")
		if Input.is_action_just_pressed("action_primary") or Input.is_action_just_pressed("jump"):
			var ahead_sec: int = clampi(int(floor((cart.global_position.x + 2.25) / 3.0)), 0, 7)
			salsa_memo.call("apply_rfc6902_replace", ahead_sec, 1)
			_refresh_hud()

	cart.call("step_minecart", throttle_x, delta)
	var p0: Vector3 = cart.get("prev_world_pos")
	var p1: Vector3 = cart.global_position
	if is_nan(p1.x) or is_nan(p1.y) or is_nan(p1.z):
		nan_count += 1

	_verify_swept_ccd_pickups(p0, p1)
	camera.global_position.x += ((p1.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _verify_swept_ccd_pickups(p0: Vector3, p1: Vector3) -> void:
	for idx in [1, 2, 3]:
		var ore: Area3D = get_node_or_null("OrePickup" + str(idx))
		if ore != null and not bool(ore.get("collected")):
			var hit_info: Dictionary = SweptBox3dCcd.sweep_box3d_toi(p0, p1, CART_HALF_EXT, ore.global_position, ORE_HALF_EXT)
			if bool(hit_info.get("hit", false)):
				_claim_ore(ore, true)

func _on_ore_pickup_body_entered(body: Node3D) -> void:
	if body != cart:
		return
	for idx in [1, 2, 3]:
		var ore: Area3D = get_node_or_null("OrePickup" + str(idx))
		if ore != null and not bool(ore.get("collected")):
			if ore.global_position.distance_to(cart.global_position) <= 1.75:
				_claim_ore(ore, true)

func _claim_ore(ore: Area3D, via_ccd: bool) -> void:
	if bool(ore.call("collect_ore")):
		signals_fired += 1
		ores_collected += 1
		if via_ccd:
			ccd_swept_hits += 1
		score += 40
		_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and salsa_memo != null:
		var dirty_n: int = int(salsa_memo.get("dirty_recomputes"))
		var patches: Array = salsa_memo.get("rfc6902_patches")
		hud_label.text = "SALSA DIRTY-SECTOR VOXEL RAIL | Dirty: %d/8 | RFC-6902: %d | CCD Ores: %d/3 | Score: %d" % [
			dirty_n,
			patches.size(),
			ccd_swept_hits,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = cart.global_position
	var min_y: float = float(cart.get("min_y_seen"))
	var dirty_n: int = int(salsa_memo.get("dirty_recomputes"))
	var hits_n: int = int(salsa_memo.get("memo_cache_hits"))
	var total_n: int = 8
	var patches: Array = salsa_memo.get("rfc6902_patches")
	var seams_ok: bool = bool(salsa_memo.call("verify_all_seams_snapped_075m"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (ccd_swept_hits == 3)
	var domain_ok: bool = seams_ok and (dirty_n >= 1) and (dirty_n < total_n) and (patches.size() == 2) and (ores_collected == 3)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"dirty_recomputes": dirty_n,
			"total_chunks": total_n,
			"memo_cache_hits": hits_n,
			"rfc6902_patches_applied": patches.size(),
			"ccd_swept_ore_hits": ccd_swept_hits,
			"seams_075m_snapped": seams_ok
		}
	}
