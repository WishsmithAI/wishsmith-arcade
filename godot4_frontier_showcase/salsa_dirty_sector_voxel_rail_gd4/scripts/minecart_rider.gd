# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const RAIL_CRUISE_MPS: float = 6.0
const GRAVITY_MPS2: float = 18.0

var prev_world_pos: Vector3 = Vector3.ZERO
var min_y_seen: float = 0.75

func _ready() -> void:
	prev_world_pos = global_position

func step_minecart(throttle_x: float, delta: float) -> void:
	prev_world_pos = global_position
	if is_on_floor():
		velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = throttle_x * RAIL_CRUISE_MPS
	velocity.z = 0.0
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
