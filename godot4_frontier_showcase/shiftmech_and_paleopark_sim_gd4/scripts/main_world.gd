# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const DINOSAUR_GENERA: Array[String] = [
	"Tyrannosaurus",
	"Triceratops",
	"Velociraptor",
	"Brachiosaurus",
	"Stegosaurus",
	"Ankylosaurus",
	"Pteranodon"
]
const FOLD_DURATION_SEC: float = 0.4
const FOLD_TICKS: int = 24
const GRAVITY: float = 18.0

@onready var shift_mech: CharacterBody3D = $ShiftMechURDF
@onready var torso_link: MeshInstance3D = $ShiftMechURDF/TorsoLink
@onready var left_knee: MeshInstance3D = $ShiftMechURDF/LeftKneeLink
@onready var right_knee: MeshInstance3D = $ShiftMechURDF/RightKneeLink
@onready var sanctuary: Node3D = $PaleoSanctuary

var sim_time: float = 0.0
var fold_u: float = 0.0

func _solve_fabrik_knee_y(hip_y: float, foot_x: float, foot_y: float, l1: float, l2: float) -> float:
	var j1: Vector2 = Vector2(0.2, hip_y - l1)
	var j0: Vector2 = Vector2(0.0, hip_y)
	var tgt: Vector2 = Vector2(foot_x, foot_y)
	for _i in range(3):
		var d1: Vector2 = j1 - tgt
		j1 = tgt + d1.normalized() * l2 if d1.length() > 0.001 else tgt + Vector2(0.0, l2)
		var d0: Vector2 = j1 - j0
		j1 = j0 + d0.normalized() * l1 if d0.length() > 0.001 else j0 - Vector2(0.0, l1)
	return j1.y

func _physics_process(delta: float) -> void:
	sim_time += delta
	fold_u = minf(1.0, sim_time / FOLD_DURATION_SEC)

	if torso_link != null:
		torso_link.position.y = 0.25 + fold_u * 0.55
		torso_link.rotation.x = (1.0 - fold_u) * 1.05
	if left_knee != null and right_knee != null:
		var ly: float = _solve_fabrik_knee_y(1.2, sin(sim_time * 5.0) * 0.45, maxf(0.1, cos(sim_time * 5.0) * 0.25), 0.75, 0.75)
		var ry: float = _solve_fabrik_knee_y(1.2, sin(sim_time * 5.0 + PI) * 0.45, maxf(0.1, cos(sim_time * 5.0 + PI) * 0.25), 0.75, 0.75)
		left_knee.position.y = ly - 1.1
		right_knee.position.y = ry - 1.1

	if shift_mech != null:
		var spd: float = lerpf(6.0, 3.2, fold_u)
		shift_mech.velocity.x = cos(sim_time * 0.9) * spd
		shift_mech.velocity.z = sin(sim_time * 0.9) * spd
		if not shift_mech.is_on_floor():
			shift_mech.velocity.y -= GRAVITY * delta
		else:
			shift_mech.velocity.y = 0.0
		shift_mech.move_and_slide()

	if sanctuary != null:
		var idx: int = 0
		for child in sanctuary.get_children():
			if child is Node3D:
				var c3: Node3D = child as Node3D
				var ang: float = (float(idx) / float(DINOSAUR_GENERA.size())) * TAU + sim_time * (0.22 + float(idx % 3) * 0.1)
				var rad: float = 6.0 + float(idx % 4) * 0.75
				c3.position.x = cos(ang) * rad
				c3.position.z = sin(ang) * rad
			idx += 1

func get_sim_metrics() -> Dictionary:
	return {
		"ok": sim_time > 2.5 and fold_u >= 0.99 and DINOSAUR_GENERA.size() == 7,
		"sim_time": sim_time,
		"fold_ticks": int(round(fold_u * float(FOLD_TICKS))),
		"genera_count": DINOSAUR_GENERA.size()
	}
