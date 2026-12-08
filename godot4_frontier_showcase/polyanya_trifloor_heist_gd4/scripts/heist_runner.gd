# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const RUN_SPEED_MPS: float = 7.5
const GRAVITY_MPS2: float = 20.0
const JUMP_SPEED_MPS: float = 6.5

var min_y_seen: float = 0.75
var max_y_seen: float = 0.75
var floors_visited_mask: int = 1

func step_runner(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.6
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * RUN_SPEED_MPS
	velocity.z = move_dir.y * RUN_SPEED_MPS
	move_and_slide()

	var py: float = global_position.y
	if py < min_y_seen:
		min_y_seen = py
	if py > max_y_seen:
		max_y_seen = py

	if py < 2.0:
		floors_visited_mask = floors_visited_mask | 1
	elif py >= 3.2 and py < 5.2:
		floors_visited_mask = floors_visited_mask | 2
	elif py >= 6.2:
		floors_visited_mask = floors_visited_mask | 4
