# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Area3D

var depressed: bool = false
var target_y: float = -0.55

@onready var cap_mesh: MeshInstance3D = $PlateCap

func depress_plate() -> void:
	depressed = true
	target_y = -0.68

func _physics_process(delta: float) -> void:
	if cap_mesh != null:
		cap_mesh.position.y = lerpf(cap_mesh.position.y, target_y, 1.0 - exp(-14.0 * delta))
