# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const GRAVITY_MPS2: float = 18.0
const STAGE1_CONVEYOR_MPS: float = 4.8
const STAGE2_OVERDRIVE_MPS: float = 6.4
const FURNACE_CRADLE_X: float = 10.8

var min_y_seen: float = 0.375

func step_ingot(fsm_state: int, delta: float) -> void:
	if is_on_floor():
		velocity.y = -0.4
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	if fsm_state == 0:
		velocity.x = 0.0
	elif fsm_state == 1:
		velocity.x = STAGE1_CONVEYOR_MPS
	elif fsm_state == 2:
		velocity.x = STAGE2_OVERDRIVE_MPS
	else:
		var rem: float = FURNACE_CRADLE_X - global_position.x
		velocity.x = clampf(rem * 6.0, 0.0, 3.0)

	velocity.z = 0.0
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
