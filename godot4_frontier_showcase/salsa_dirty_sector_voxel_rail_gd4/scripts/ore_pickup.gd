# SPDX-License-Identifier: MIT
extends Area3D

var collected: bool = false

@onready var ore_mesh: MeshInstance3D = $OreMesh

func _physics_process(delta: float) -> void:
	if not collected and ore_mesh != null:
		ore_mesh.rotate_y(2.6 * delta)

func collect_ore() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
