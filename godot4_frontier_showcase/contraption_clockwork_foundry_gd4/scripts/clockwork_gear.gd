# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

var gear_ratio: float = 1.0

func step_gear(omega_rad_s: float, delta: float) -> void:
	rotate_y(omega_rad_s * gear_ratio * delta)
