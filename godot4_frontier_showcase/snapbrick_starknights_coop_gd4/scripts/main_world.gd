# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const BRICKFILM_FPS: float = 12.0
const GRAVITY: float = 18.0

@onready var peg_pal_p1: CharacterBody3D = $PegPalP1
@onready var peg_pal_p2: CharacterBody3D = $PegPalP2
@onready var energy_foil: MeshInstance3D = $PegPalP1/EnergyFoilBlade
@onready var stud_bridge: Node3D = $StudBridgeSpan

var sim_time: float = 0.0
var brickfilm_mode: bool = true
var bridge_progress: float = 0.0
var combo_hits: int = 0

func _physics_process(delta: float) -> void:
	sim_time += delta
	var eval_t: float = floor(sim_time * BRICKFILM_FPS) / BRICKFILM_FPS if brickfilm_mode else sim_time
	bridge_progress = minf(1.0, bridge_progress + 0.38 * delta)
	combo_hits = int(floor(sim_time * 2.0)) % 3 + 1

	if stud_bridge != null:
		stud_bridge.position.y = (1.0 - bridge_progress) * 2.25
	if energy_foil != null:
		energy_foil.rotation.z = sin(eval_t * 8.0) * 0.9

	if peg_pal_p1 != null:
		peg_pal_p1.velocity.x = 2.6
		peg_pal_p1.velocity.z = sin(eval_t * 2.0) * 0.8
		if not peg_pal_p1.is_on_floor():
			peg_pal_p1.velocity.y -= GRAVITY * delta
		else:
			peg_pal_p1.velocity.y = 0.0
		peg_pal_p1.move_and_slide()

	if peg_pal_p2 != null:
		peg_pal_p2.velocity.x = 2.4
		peg_pal_p2.velocity.z = cos(eval_t * 2.0) * 0.8
		if not peg_pal_p2.is_on_floor():
			peg_pal_p2.velocity.y -= GRAVITY * delta
		else:
			peg_pal_p2.velocity.y = 0.0
		peg_pal_p2.move_and_slide()

func get_sim_metrics() -> Dictionary:
	return {
		"ok": sim_time > 2.5 and bridge_progress >= 0.95 and combo_hits >= 1,
		"sim_time": sim_time,
		"bridge_progress": bridge_progress,
		"brickfilm_fps": BRICKFILM_FPS
	}
