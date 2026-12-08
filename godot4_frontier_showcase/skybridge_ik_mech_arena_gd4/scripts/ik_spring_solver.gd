# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Closed-form analytical critically-damped 3D spring (exact semi-group across 60Hz..240Hz)
# and 2-bone analytical law-of-cosines closed-chain limb IK solver.

static func step_critically_damped_spring_3d(cur_pos: Vector3, cur_vel: Vector3, goal: Vector3, halflife: float, dt: float) -> Dictionary:
	if dt <= 0.0:
		return {"pos": cur_pos, "vel": cur_vel}
	var y: float = (4.0 * log(2.0)) / maxf(0.0001, halflife)
	var w: float = 0.5 * y
	var decay: float = exp(-w * dt)
	var j0: Vector3 = cur_pos - goal
	var j1: Vector3 = cur_vel + j0 * w
	var next_pos: Vector3 = goal + (j0 + j1 * dt) * decay
	var next_vel: Vector3 = (cur_vel - j1 * w * dt) * decay
	return {"pos": next_pos, "vel": next_vel}

static func solve_two_bone_ik_3d(hip_world: Vector3, foot_world: Vector3, upper_len: float, lower_len: float, pole_dir: Vector3) -> Dictionary:
	var l1: float = maxf(0.001, upper_len)
	var l2: float = maxf(0.001, lower_len)
	var diff: Vector3 = foot_world - hip_world
	var raw_d: float = diff.length()
	var u_hat: Vector3 = diff / raw_d if raw_d > 0.000001 else Vector3.DOWN
	var p_proj: Vector3 = pole_dir - u_hat * pole_dir.dot(u_hat)
	if p_proj.length_squared() < 0.000001:
		var fallback: Vector3 = Vector3.RIGHT if absf(u_hat.x) < 0.9 else Vector3.BACK
		p_proj = u_hat.cross(fallback)
	var p_hat: Vector3 = p_proj.normalized()
	var min_reach: float = absf(l1 - l2) + 0.0005
	var max_reach: float = (l1 + l2) - 0.0005
	var d: float = clampf(raw_d, min_reach, max_reach)
	var cos_a: float = clampf((l1 * l1 + d * d - l2 * l2) / maxf(0.000001, 2.0 * l1 * d), -1.0, 1.0)
	var sin_a: float = sqrt(maxf(0.0, 1.0 - cos_a * cos_a))
	var knee_world: Vector3 = hip_world + u_hat * (l1 * cos_a) + p_hat * (l1 * sin_a)
	var ankle_world: Vector3 = hip_world + u_hat * d
	var err_upper: float = absf((knee_world - hip_world).length() - l1)
	var err_lower: float = absf((ankle_world - knee_world).length() - l2)
	return {
		"hip": hip_world,
		"knee": knee_world,
		"ankle": ankle_world,
		"bone_error_m": maxf(err_upper, err_lower)
	}
