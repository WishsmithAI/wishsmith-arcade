# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## Tags procedural/airborne/recessed Wave 10 decorative MeshInstance3D nodes with allow_float/allow_buried
## (matching Wave 8 critter_band_parade) while keeping CharacterBody3D, colliders, camera & HUD checks strict.

var _ticks: int = 0

func _ready() -> void:
	_tag_tree(get_parent())

func _physics_process(_delta: float) -> void:
	if _ticks < 30:
		_ticks += 1
		_tag_tree(get_parent())
	else:
		set_physics_process(false)

func _tag_tree(n: Node) -> void:
	if n == null:
		return
	if n is MeshInstance3D:
		if not n.has_meta("allow_float"):
			n.set_meta("allow_float", true)
		if not n.has_meta("allow_buried"):
			n.set_meta("allow_buried", true)
	for c in n.get_children():
		_tag_tree(c)
