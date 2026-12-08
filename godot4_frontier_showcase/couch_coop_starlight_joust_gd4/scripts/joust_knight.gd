# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const BASE_JOUST_MPS: float = 4.6
const TETHER_BOOST_MPS: float = 6.2
const GRAVITY_MPS2: float = 18.0

var player_slot: int = 1
var lance_ext_pos: float = 0.75
var lance_ext_vel: float = 0.0
var min_y_seen: float = 0.75

@onready var star_lance: MeshInstance3D = $StarLance

func step_knight(move_dir: Vector2, tether_boost_active: bool, gate_locked: bool, delta: float) -> void:
	if is_on_floor():
		velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	var spd: float = TETHER_BOOST_MPS if tether_boost_active else BASE_JOUST_MPS
	velocity.x = move_dir.x * spd
	velocity.z = move_dir.y * spd

	if gate_locked and global_position.x >= 5.8 and velocity.x > 0.0:
		velocity.x = 0.0

	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y

	var goal_ext: float = 1.05 if tether_boost_active else 0.75
	var y_rate: float = (4.0 * log(2.0)) / 0.08
	var w: float = 0.5 * y_rate
	var decay: float = exp(-w * delta)
	var j0: float = lance_ext_pos - goal_ext
	var j1: float = lance_ext_vel + j0 * w
	lance_ext_pos = goal_ext + (j0 + j1 * delta) * decay
	lance_ext_vel = (lance_ext_vel - j1 * w * delta) * decay
	if star_lance != null:
		star_lance.position.x = lance_ext_pos
