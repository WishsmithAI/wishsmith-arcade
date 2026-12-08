# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Clean-room tri-floor portal-funnel waypoint planner for patrol drone rerouting.

static func build_floor_patrol_route(floor_index: int, bridge_active: bool) -> Array[Vector3]:
	if floor_index == 1:
		var y1: float = 4.05
		if bridge_active:
			return [
				Vector3(10.5, y1, -1.5),
				Vector3(9.0, y1, -1.5),
				Vector3(9.0, y1, 1.5),
				Vector3(10.5, y1, 1.5)
			]
		return [
			Vector3(10.5, y1, -1.5),
			Vector3(10.5, y1, 1.5)
		]
	var y2: float = 7.05
	if bridge_active:
		return [
			Vector3(22.5, y2, 1.5),
			Vector3(21.0, y2, 0.0),
			Vector3(22.5, y2, -1.5)
		]
	return [
		Vector3(22.5, y2, 1.5),
		Vector3(22.5, y2, -1.5)
	]
