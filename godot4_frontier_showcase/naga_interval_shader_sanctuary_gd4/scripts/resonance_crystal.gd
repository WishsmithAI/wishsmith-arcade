# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Area3D

var collected: bool = false
var spin_rad_per_sec: float = 2.2

@onready var crystal_mesh: MeshInstance3D = $CrystalMesh

func _physics_process(delta: float) -> void:
	if not collected and crystal_mesh != null:
		crystal_mesh.rotate_y(spin_rad_per_sec * delta)

func collect_crystal() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
