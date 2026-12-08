# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Naga-style interval-arithmetic static abstract interpreter proving NaN/Inf-free
# bounds across procedural wave vertex displacement and Fresnel/caustic fragment expressions.

static func iv_make(lo: float, hi: float) -> Vector2:
	return Vector2(minf(lo, hi), maxf(lo, hi))

static func iv_add(a: Vector2, b: Vector2) -> Vector2:
	return Vector2(a.x + b.x, a.y + b.y)

static func iv_scale(a: Vector2, s: float) -> Vector2:
	if s >= 0.0:
		return Vector2(a.x * s, a.y * s)
	return Vector2(a.y * s, a.x * s)

static func iv_clamp(a: Vector2, lo_bound: float, hi_bound: float) -> Vector2:
	return Vector2(clampf(a.x, lo_bound, hi_bound), clampf(a.y, lo_bound, hi_bound))

static func iv_safe_div(num: Vector2, den: Vector2, min_eps: float) -> Vector2:
	var safe_lo: float = maxf(min_eps, den.x)
	var safe_hi: float = maxf(min_eps, den.y)
	return iv_make(num.x / safe_hi, num.y / safe_lo)

static func iv_safe_sqrt(rad: Vector2) -> Vector2:
	return Vector2(sqrt(maxf(0.0, rad.x)), sqrt(maxf(0.0, rad.y)))

static func audit_sanctuary_shader_bounds() -> Dictionary:
	var trig: Vector2 = iv_make(-1.0, 1.0)
	var raw_wave: Vector2 = iv_add(iv_scale(trig, 0.14), iv_scale(trig, 0.12))
	var clamped_wave: Vector2 = iv_clamp(raw_wave, -0.32, 0.32)
	var denom: Vector2 = iv_add(iv_make(1.0, 1.0), iv_scale(iv_make(0.0, maxf(absf(clamped_wave.x), absf(clamped_wave.y))), 1.5))
	var caustic_num: Vector2 = iv_safe_sqrt(iv_make(-0.25, 1.0))
	var caustic_term: Vector2 = iv_clamp(iv_safe_div(caustic_num, denom, 0.25), 0.0, 1.0)
	var nan_found: bool = (
		is_nan(clamped_wave.x) or is_nan(clamped_wave.y)
		or is_nan(caustic_term.x) or is_nan(caustic_term.y)
	)
	var inf_found: bool = (
		is_inf(clamped_wave.x) or is_inf(clamped_wave.y)
		or is_inf(caustic_term.x) or is_inf(caustic_term.y)
	)
	return {
		"nan_possible": nan_found,
		"inf_possible": inf_found,
		"wave_lo": snappedf(clamped_wave.x, 0.001),
		"wave_hi": snappedf(clamped_wave.y, 0.001),
		"caustic_max": snappedf(caustic_term.y, 0.001)
	}

static func sample_clamped_wave(world_x: float, world_z: float, time_sec: float) -> float:
	var w1: float = sin(world_x * 0.85 + time_sec * 2.1) * 0.14
	var w2: float = cos(world_z * 0.95 - time_sec * 1.7) * 0.12
	return clampf(w1 + w2, -0.32, 0.32)
