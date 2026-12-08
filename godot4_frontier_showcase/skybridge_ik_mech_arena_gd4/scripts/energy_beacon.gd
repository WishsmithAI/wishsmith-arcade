# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Area3D

var collected: bool = false
var spin_speed_rad: float = 2.4

@onready var core_mesh: MeshInstance3D = $CoreMesh

func _physics_process(delta: float) -> void:
	if not collected and core_mesh != null:
		core_mesh.rotate_y(spin_speed_rad * delta)

func collect_beacon() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
