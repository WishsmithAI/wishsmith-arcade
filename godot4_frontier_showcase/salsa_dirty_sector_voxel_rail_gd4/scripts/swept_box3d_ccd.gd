# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Exact 3D Minkowski-sum slab time-of-impact (TOI in [0, 1]) Swept-Box3D CCD solver
# preventing high-speed minecart ore pickups from tunneling across physics steps.

static func sweep_box3d_toi(p0: Vector3, p1: Vector3, half_cart: Vector3, ore_pos: Vector3, half_ore: Vector3) -> Dictionary:
	var ext: Vector3 = half_cart + half_ore
	var min_b: Vector3 = ore_pos - ext
	var max_b: Vector3 = ore_pos + ext
	var d: Vector3 = p1 - p0

	var t_enter: float = 0.0
	var t_exit: float = 1.0

	var starts: Array[float] = [p0.x, p0.y, p0.z]
	var deltas: Array[float] = [d.x, d.y, d.z]
	var mins: Array[float] = [min_b.x, min_b.y, min_b.z]
	var maxs: Array[float] = [max_b.x, max_b.y, max_b.z]

	for axis in range(3):
		var s_val: float = starts[axis]
		var d_val: float = deltas[axis]
		var mn: float = mins[axis]
		var mx: float = maxs[axis]
		if absf(d_val) < 0.0000001:
			if s_val < mn or s_val > mx:
				return {"hit": false, "toi": 1.0}
		else:
			var t1: float = (mn - s_val) / d_val
			var t2: float = (mx - s_val) / d_val
			if t1 > t2:
				var tmp: float = t1
				t1 = t2
				t2 = tmp
			if t1 > t_enter:
				t_enter = t1
			if t2 < t_exit:
				t_exit = t2
			if t_enter > t_exit:
				return {"hit": false, "toi": 1.0}

	var hit_ok: bool = (t_enter <= 1.0) and (t_exit >= 0.0)
	return {"hit": hit_ok, "toi": maxf(0.0, t_enter)}
