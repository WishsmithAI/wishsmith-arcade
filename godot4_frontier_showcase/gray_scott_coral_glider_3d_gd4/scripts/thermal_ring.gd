# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Area3D

var activated: bool = false
var pulse_phase: float = 0.0

@onready var ring_mesh: MeshInstance3D = $RingMesh

func _physics_process(delta: float) -> void:
	if not activated and ring_mesh != null:
		pulse_phase += delta * 3.0
		var s: float = 1.0 + sin(pulse_phase) * 0.06
		ring_mesh.scale = Vector3(s, s, s)

func consume_ring() -> bool:
	if activated:
		return false
	activated = true
	visible = false
	set_deferred("monitoring", false)
	return true
