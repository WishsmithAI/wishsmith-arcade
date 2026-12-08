# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const GLIDE_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.4

var chime_pulse_pos: float = 0.0
var chime_pulse_vel: float = 0.0
var min_y_seen: float = 0.75

@onready var keeper_visual: MeshInstance3D = $KeeperVisual

func trigger_chime_resonance() -> void:
	chime_pulse_vel += 2.6

func step_keeper(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * GLIDE_SPEED_MPS
	velocity.z = move_dir.y * GLIDE_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y

	var w: float = (2.0 * log(2.0)) / 0.11
	var decay: float = exp(-w * delta)
	var j0: float = chime_pulse_pos
	var j1: float = chime_pulse_vel + j0 * w
	chime_pulse_pos = (j0 + j1 * delta) * decay
	chime_pulse_vel = (chime_pulse_vel - j1 * w * delta) * decay
	if keeper_visual != null:
		keeper_visual.position.y = chime_pulse_pos
