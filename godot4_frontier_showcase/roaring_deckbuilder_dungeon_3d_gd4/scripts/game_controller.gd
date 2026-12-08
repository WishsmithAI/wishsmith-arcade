# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const Roaring16Script = preload("res://scripts/roaring_bitmap_16.gd")
const TaffyHudSolver = preload("res://scripts/taffy_hud_solver.gd")
const Glicko2DirectorScript = preload("res://scripts/glicko2_encounter_director.gd")

const RUNE_CARD_PACKS: Array = [
	[0x00000003, 0x0001000B],
	[0x00000009, 0x00020004],
	[0x00010012, 0x00020011]
]

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var runes_collected: int = 0
var synergy_and_hits: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO
var deck_bmp: RefCounted = null
var guardian_vuln_bmp: RefCounted = null
var director: RefCounted = null
var hud_layout: Dictionary = {}

@onready var mage: CharacterBody3D = $DungeonBattlemage
@onready var guardian: MeshInstance3D = $ConstructGuardian
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = mage.global_position
	deck_bmp = Roaring16Script.new()
	guardian_vuln_bmp = Roaring16Script.new()
	director = Glicko2DirectorScript.new()

	# Populate guardian weakness bitmap across 3 distinct 16-bit chunks + promote chunk 0 to dense BitmapContainer
	for tag in [0x00000003, 0x00000009, 0x0001000B, 0x00010012, 0x00020004, 0x00020011]:
		guardian_vuln_bmp.call("add_value", tag)
	for filler in range(100, 120):
		guardian_vuln_bmp.call("add_value", filler)

	hud_layout = TaffyHudSolver.solve_safe_zone_hud(1280.0, 720.0, 4)
	if hud_label != null and hud_layout.has("top_rect"):
		var tr: Rect2 = hud_layout["top_rect"]
		hud_label.offset_left = tr.position.x
		hud_label.offset_top = tr.position.y
		hud_label.offset_right = tr.position.x + tr.size.x
		hud_label.offset_bottom = tr.position.y + tr.size.y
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

	mage.call("step_mage", move_cmd, want_jump, delta)
	if guardian != null:
		guardian.rotate_y(1.4 * delta)

	var p: Vector3 = mage.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z):
		nan_count += 1

	camera.global_position.x += ((p.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _on_rune_sigil_body_entered(body: Node3D) -> void:
	if body != mage:
		return
	for idx in [1, 2, 3]:
		var sig: Area3D = get_node_or_null("RuneSigil" + str(idx))
		if sig != null and not bool(sig.get("collected")):
			if sig.global_position.distance_to(mage.global_position) <= 1.75:
				if bool(sig.call("collect_rune")):
					signals_fired += 1
					runes_collected += 1
					var pack: Array = RUNE_CARD_PACKS[(idx - 1) % RUNE_CARD_PACKS.size()]
					for tag in pack:
						deck_bmp.call("add_value", int(tag))
					synergy_and_hits = int(deck_bmp.call("bitwise_and_cardinality", guardian_vuln_bmp))
					score += 25 + synergy_and_hits * 10
					director.call("record_encounter", 1.0, 1490.0 + float(idx) * 20.0)
					_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and director != null:
		var r_int: int = int(round(float(director.get("rating"))))
		hud_label.text = "ROARING DECKBUILDER DUNGEON 3D | Roaring16 AND: %d | Glicko-2: %d | Score: %d" % [
			synergy_and_hits,
			r_int,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = mage.global_position
	var min_y: float = float(mage.get("min_y_seen"))
	var chunks_n: int = int(deck_bmp.call("chunk_count"))
	var rating_val: float = float(director.get("rating"))
	var flow_p: float = float(director.get("flow_prob"))
	var safe_hud_ok: bool = bool(hud_layout.get("safe_zone_ok", false))
	var overlap_val: float = float(hud_layout.get("overlap_area", 999.0))
	if is_nan(rating_val) or is_inf(rating_val):
		nan_count += 1
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	var flow_band_ok: bool = (flow_p >= 0.62) and (flow_p <= 0.78)
	var domain_ok: bool = (runes_collected == 3) and (chunks_n == 3) and (synergy_and_hits == 6) and safe_hud_ok and flow_band_ok and (rating_val > 1500.0)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"roaring_16bit_chunks": chunks_n,
			"roaring_and_synergy_hits": synergy_and_hits,
			"taffy_hud_overlap_area": overlap_val,
			"taffy_safe_zone_ok": safe_hud_ok,
			"glicko2_rating": snappedf(rating_val, 0.01),
			"glicko2_flow_prob": snappedf(flow_p, 0.0001)
		}
	}
