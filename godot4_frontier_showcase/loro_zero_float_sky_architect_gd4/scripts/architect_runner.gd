# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const RUN_SPEED_MPS: float = 4.5
const GRAVITY_MPS2: float = 19.0
const JUMP_SPEED_MPS: float = 6.5
const COYOTE_MAX_SEC: float = 0.12

var coyote_timer_sec: float = 0.0
var min_y_seen: float = 0.75

func step_architect(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		coyote_timer_sec = COYOTE_MAX_SEC
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
			coyote_timer_sec = 0.0
		else:
			velocity.y = -0.5
	else:
		coyote_timer_sec = maxf(0.0, coyote_timer_sec - delta)
		if want_jump and coyote_timer_sec > 0.0:
			velocity.y = JUMP_SPEED_MPS
			coyote_timer_sec = 0.0
		else:
			velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * RUN_SPEED_MPS
	velocity.z = move_dir.y * RUN_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
