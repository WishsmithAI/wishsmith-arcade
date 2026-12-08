# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Pure integer-millimeter (750 mm = 0.75 m) voxel builder & Lamport CRDT op-log kernel.
# Zero floating-point state inside voxel coordinates or CRDT history; converts to meters
# solely at the Godot Node3D boundary.

const CELL_MM: int = 750
const HALF_CELL_MM: int = 375

var active_cells_mm: Dictionary = {}
var op_log: Array[Dictionary] = []
var lamport_clock: int = 0
var undo_count: int = 0

func cell_key(cell: Vector3i) -> String:
	return "%d:%d:%d" % [cell.x, cell.y, cell.z]

func compute_sector_bitmask(cell: Vector3i) -> int:
	return ((cell.x & 7) << 6) | ((cell.y & 7) << 3) | (cell.z & 7)

func cell_center_mm(cell: Vector3i) -> Vector3i:
	return Vector3i(
		cell.x * CELL_MM + HALF_CELL_MM,
		cell.y * CELL_MM + HALF_CELL_MM,
		cell.z * CELL_MM
	)

func place_voxel_cell(cell: Vector3i) -> Dictionary:
	var key: String = cell_key(cell)
	if active_cells_mm.has(key):
		return {"placed": false, "key": key}
	lamport_clock += 1
	var center_mm: Vector3i = cell_center_mm(cell)
	active_cells_mm[key] = center_mm
	op_log.append({
		"lamport": lamport_clock,
		"op": "place",
		"cell": cell,
		"key": key,
		"center_mm": center_mm,
		"sector_mask": compute_sector_bitmask(cell)
	})
	return {"placed": true, "key": key, "center_mm": center_mm}

func undo_last_op() -> Dictionary:
	if op_log.is_empty():
		return {"undone": false, "key": ""}
	var last_entry: Dictionary = op_log.pop_back()
	var key: String = str(last_entry["key"])
	if active_cells_mm.has(key):
		active_cells_mm.erase(key)
	lamport_clock += 1
	undo_count += 1
	return {"undone": true, "key": key}

func mm_to_world_meters(mm: Vector3i) -> Vector3:
	return Vector3(float(mm.x) * 0.001, float(mm.y) * 0.001, float(mm.z) * 0.001)

func verify_all_cells_750mm_aligned() -> bool:
	for key in active_cells_mm.keys():
		var mm: Vector3i = active_cells_mm[key]
		if ((mm.x - HALF_CELL_MM) % CELL_MM) != 0:
			return false
		if ((mm.y - HALF_CELL_MM) % CELL_MM) != 0:
			return false
		if (mm.z % CELL_MM) != 0:
			return false
	return true
