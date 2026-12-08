# SPDX-License-Identifier: MIT
extends Area3D

var aligned: bool = false

@onready var mirror_pane: MeshInstance3D = $MirrorPane

func _physics_process(delta: float) -> void:
	if mirror_pane != null:
		var goal_y_rot: float = 0.0 if aligned else 0.85
		mirror_pane.rotation.y = lerpf(mirror_pane.rotation.y, goal_y_rot, 1.0 - exp(-10.0 * delta))

func align_mirror() -> bool:
	if aligned:
		return false
	aligned = true
	set_deferred("monitoring", false)
	return true
