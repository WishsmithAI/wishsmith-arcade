# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const PortalNav = preload("res://scripts/polyanya_portal_nav.gd")

@export var assigned_floor: int = 1
@export var drone_speed_mps: float = 3.2

var waypoints: Array[Vector3] = []
var wp_index: int = 0
var replans_count: int = 0

func configure_drone(floor_idx: int, bridge_open: bool) -> void:
	assigned_floor = floor_idx
	replan_portal_route(bridge_open)

func replan_portal_route(bridge_open: bool) -> void:
	waypoints = PortalNav.build_floor_patrol_route(assigned_floor, bridge_open)
	if waypoints.size() > 0:
		wp_index = wp_index % waypoints.size()
	replans_count += 1

func step_drone(delta: float) -> void:
	if waypoints.is_empty():
		return
	var target: Vector3 = waypoints[wp_index]
	var to_target: Vector3 = target - global_position
	var dist: float = to_target.length()
	var step_m: float = drone_speed_mps * delta
	if dist <= step_m or dist < 0.02:
		global_position = target
		wp_index = (wp_index + 1) % waypoints.size()
	else:
		global_position += (to_target / dist) * step_m
