# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const STRIDE_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.2

var min_y_seen: float = 0.75

func step_mage(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * STRIDE_SPEED_MPS
	velocity.z = move_dir.y * STRIDE_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
