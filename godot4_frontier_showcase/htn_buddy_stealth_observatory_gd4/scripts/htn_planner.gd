# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Clean-room Hierarchical Task Network (HTN) planner decomposing compound root task
# SECURE_OBSERVATORY into ordered primitive operators: PATROL -> INVESTIGATE -> GUARD_MIRROR.

static func decompose_root_task(drone_slot: int, world_state: Dictionary) -> Dictionary:
	var aligned_n: int = int(world_state.get("mirrors_aligned", 0))
	var noise_alert: float = float(world_state.get("acoustic_alert", 0.0))
	var guard_x: float = float(world_state.get("guard_mirror_x", 8.25))
	var ping_x: float = float(world_state.get("ping_x", 3.0))
	var side_z: float = -1.8 if drone_slot == 0 else 1.8

	if aligned_n >= 1:
		return {
			"macro": "GUARD_MIRROR",
			"macro_bit": 4,
			"primitives": ["SYNC_BUDDY_COMMS", "FLY_TO_ACTIVE_MIRROR", "ORBIT_GUARD_MIRROR"],
			"goal": Vector3(guard_x, 2.25, side_z)
		}
	if noise_alert > 0.2:
		return {
			"macro": "INVESTIGATE",
			"macro_bit": 2,
			"primitives": ["MARK_NOISE_WAYPOINT", "TRIANGULATE_BUDDY_CONE", "SWEEP_SECTOR"],
			"goal": Vector3(ping_x + float(drone_slot) * 1.5, 2.1, side_z * 0.85)
		}
	var patrol_x: float = 6.0 if drone_slot == 0 else 10.5
	return {
		"macro": "PATROL",
		"macro_bit": 1,
		"primitives": ["ADVANCE_RING_WAYPOINT", "SCAN_STAR_DECK"],
		"goal": Vector3(patrol_x, 2.25, side_z)
	}
