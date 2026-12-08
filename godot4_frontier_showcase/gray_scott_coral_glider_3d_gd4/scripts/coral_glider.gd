# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const BASE_CRUISE_MPS: float = 6.2
const PITCH_SPEED_MPS: float = 4.2
const BANK_SPEED_MPS: float = 4.5
const BOOST_DECAY_RATE: float = 1.6

var boost_bonus_mps: float = 0.0
var roll_angle_rad: float = 0.0
var pitch_angle_rad: float = 0.0
var min_altitude_m: float = 3.75

@onready var wing_visual: MeshInstance3D = $WingVisual

func apply_thermal_boost(extra_mps: float) -> void:
	boost_bonus_mps = minf(5.5, boost_bonus_mps + extra_mps)

func current_forward_speed() -> float:
	return BASE_CRUISE_MPS + boost_bonus_mps

func step_glider(bank_cmd: float, pitch_cmd: float, coral_floor_y: float, delta: float) -> void:
	boost_bonus_mps = boost_bonus_mps * exp(-BOOST_DECAY_RATE * delta)
	var fwd_mps: float = BASE_CRUISE_MPS + boost_bonus_mps
	velocity.x = fwd_mps
	velocity.z = bank_cmd * BANK_SPEED_MPS
	velocity.y = pitch_cmd * PITCH_SPEED_MPS

	var safe_floor_y: float = coral_floor_y + 1.1
	if global_position.y + velocity.y * delta < safe_floor_y:
		velocity.y = maxf(0.0, (safe_floor_y - global_position.y) * 4.0)

	move_and_slide()

	if global_position.y < min_altitude_m:
		min_altitude_m = global_position.y

	var blend: float = 1.0 - exp(-10.0 * delta)
	roll_angle_rad = lerpf(roll_angle_rad, -bank_cmd * 0.42, blend)
	pitch_angle_rad = lerpf(pitch_angle_rad, pitch_cmd * 0.28, blend)
	if wing_visual != null:
		wing_visual.rotation = Vector3(roll_angle_rad, 0.0, pitch_angle_rad)
