# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Area3D

var collected: bool = false

@onready var rune_tablet: MeshInstance3D = $RuneTablet

func _physics_process(delta: float) -> void:
	if not collected and rune_tablet != null:
		rune_tablet.rotate_y(2.4 * delta)

func collect_rune() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
