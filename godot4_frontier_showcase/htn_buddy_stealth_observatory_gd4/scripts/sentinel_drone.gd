# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const HtnPlanner = preload("res://scripts/htn_planner.gd")

var drone_slot: int = 0
var active_macro: String = "PATROL"
var active_primitive: String = "ADVANCE_RING_WAYPOINT"
var visited_macro_mask: int = 1
var decompositions_run: int = 0

func step_sentinel(world_state: Dictionary, delta: float) -> void:
	var plan: Dictionary = HtnPlanner.decompose_root_task(drone_slot, world_state)
	active_macro = str(plan["macro"])
	var prims: Array = plan["primitives"]
	active_primitive = str(prims[0]) if prims.size() > 0 else "IDLE"
	visited_macro_mask = visited_macro_mask | int(plan["macro_bit"])
	decompositions_run += 1

	var goal: Vector3 = plan["goal"]
	var diff: Vector3 = goal - global_position
	var dist: float = diff.length()
	var spd: float = 4.2 if active_macro == "GUARD_MIRROR" else 3.4
	if dist > 0.02:
		var step_m: float = minf(dist, spd * delta)
		global_position += (diff / dist) * step_m
