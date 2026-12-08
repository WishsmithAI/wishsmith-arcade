# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const VoxelKernelScript = preload("res://scripts/zero_float_voxel_kernel.gd")
const VoxelBlockScene = preload("res://scenes/sky_voxel_block.tscn")

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var bridge_checkpoint_hit: bool = false
var summit_reached: bool = false
var start_pos: Vector3 = Vector3.ZERO
var voxel_kernel: RefCounted = null
var spawned_blocks: Dictionary = {}
var auto_next_bridge_ix: int = 4
var auto_tested_undo: bool = false
var auto_undid_probe: bool = false

@onready var bridge_root: Node3D = $VoxelBridgeRoot
@onready var architect: CharacterBody3D = $SkyArchitect
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	voxel_kernel = VoxelKernelScript.new()
	start_pos = architect.global_position
	_refresh_hud()

func _place_cell(cell: Vector3i) -> void:
	var res: Dictionary = voxel_kernel.call("place_voxel_cell", cell)
	if bool(res.get("placed", false)):
		var key: String = str(res["key"])
		var mm: Vector3i = res["center_mm"]
		var world_pos: Vector3 = voxel_kernel.call("mm_to_world_meters", mm)
		var blk: StaticBody3D = VoxelBlockScene.instantiate()
		blk.position = world_pos
		bridge_root.add_child(blk)
		spawned_blocks[key] = blk
		_refresh_hud()

func _undo_cell() -> void:
	var res: Dictionary = voxel_kernel.call("undo_last_op")
	if bool(res.get("undone", false)):
		var key: String = str(res["key"])
		if spawned_blocks.has(key):
			var blk: Node3D = spawned_blocks[key]
			spawned_blocks.erase(key)
			blk.queue_free()
		_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		if not auto_tested_undo and elapsed_sim_sec >= 0.03:
			auto_tested_undo = true
			_place_cell(Vector3i(2, 1, 2))
		if auto_tested_undo and not auto_undid_probe and elapsed_sim_sec >= 0.06:
			auto_undid_probe = true
			_undo_cell()
		while auto_next_bridge_ix <= 11 and elapsed_sim_sec >= 0.08 + float(auto_next_bridge_ix - 4) * 0.03:
			_place_cell(Vector3i(auto_next_bridge_ix, -1, 0))
			auto_next_bridge_ix += 1
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")
		if Input.is_action_just_pressed("action_primary"):
			var front_ix: int = int(floor((architect.global_position.x + 0.9) / 0.75))
			_place_cell(Vector3i(front_ix, -1, 0))
		if Input.is_action_just_pressed("action_undo"):
			_undo_cell()

	architect.call("step_architect", move_cmd, want_jump, delta)
	var p: Vector3 = architect.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z):
		nan_count += 1

	camera.global_position.x += ((p.x + 2.0) - camera.global_position.x) * (1.0 - exp(-5.0 * delta))

func _on_bridge_checkpoint_body_entered(body: Node3D) -> void:
	if body == architect and not bridge_checkpoint_hit:
		bridge_checkpoint_hit = true
		signals_fired += 1
		score += 20
		_refresh_hud()

func _on_summit_beacon_body_entered(body: Node3D) -> void:
	if body == architect and not summit_reached:
		summit_reached = true
		signals_fired += 1
		score += 100
		_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and voxel_kernel != null:
		var count: int = spawned_blocks.size()
		var clock_val: int = int(voxel_kernel.get("lamport_clock"))
		hud_label.text = "LORO ZERO-FLOAT SKY ARCHITECT | 750mm Blocks: %d | Lamport: %d | Score: %d" % [count, clock_val, score]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = architect.global_position
	var min_y: float = float(architect.get("min_y_seen"))
	var aligned_ok: bool = bool(voxel_kernel.call("verify_all_cells_750mm_aligned"))
	var clock_val: int = int(voxel_kernel.get("lamport_clock"))
	var undos: int = int(voxel_kernel.get("undo_count"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65)
	var domain_ok: bool = aligned_ok and (spawned_blocks.size() == 8) and (undos >= 1) and bridge_checkpoint_hit and summit_reached
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"zero_float_750mm_aligned": aligned_ok,
			"bridge_blocks_active": spawned_blocks.size(),
			"crdt_lamport_clock": clock_val,
			"crdt_undo_count": undos,
			"summit_reached": summit_reached
		}
	}
