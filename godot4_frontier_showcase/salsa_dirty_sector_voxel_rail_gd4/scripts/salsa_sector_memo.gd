# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Salsa-style dirty-sector incremental memoization table across 0.75m-snapped rail chunks
# paired with invertible RFC-6902 JSON Patch sector state transitions.

const SEAM_M: float = 0.75
const CELLS_PER_CHUNK: int = 4
const CHUNK_LEN_M: float = 3.0
const TOTAL_CHUNKS: int = 8

var sectors: Array[Dictionary] = []
var rfc6902_patches: Array[Dictionary] = []
var dirty_recomputes: int = 0
var memo_cache_hits: int = 0

func _init() -> void:
	for i in range(TOTAL_CHUNKS):
		var start_x: float = float(i) * CHUNK_LEN_M
		sectors.append({
			"id": i,
			"seam_start_m": start_x,
			"seam_end_m": start_x + CHUNK_LEN_M,
			"rail_tier": 0,
			"rev": 1,
			"memo_rev": 1,
			"dirty": false,
			"cached_ties": CELLS_PER_CHUNK
		})

func apply_rfc6902_replace(sector_idx: int, next_tier: int) -> bool:
	var idx: int = clampi(sector_idx, 0, TOTAL_CHUNKS - 1)
	var sec: Dictionary = sectors[idx]
	var prev_tier: int = int(sec["rail_tier"])
	# Salsa early-cutoff durability check: unchanged value does not dirty downstream queries
	if prev_tier == next_tier:
		flush_dirty_sectors()
		return false
	rfc6902_patches.append({
		"op": "replace",
		"path": "/sectors/%d/rail_tier" % idx,
		"value": next_tier,
		"prev": prev_tier
	})
	sec["rail_tier"] = next_tier
	sec["rev"] = int(sec["rev"]) + 1
	sec["dirty"] = true
	flush_dirty_sectors()
	return true

func flush_dirty_sectors() -> void:
	for i in range(TOTAL_CHUNKS):
		var sec: Dictionary = sectors[i]
		if (not bool(sec["dirty"])) and int(sec["memo_rev"]) == int(sec["rev"]):
			memo_cache_hits += 1
			continue
		sec["cached_ties"] = CELLS_PER_CHUNK
		sec["memo_rev"] = int(sec["rev"])
		sec["dirty"] = false
		dirty_recomputes += 1

func verify_all_seams_snapped_075m() -> bool:
	for sec in sectors:
		var start_m: float = float(sec["seam_start_m"])
		var ratio: float = start_m / SEAM_M
		if absf(ratio - roundf(ratio)) > 0.0001:
			return false
	return true
