# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Illinois-algorithm Glicko-2 cooperative wave pacing controller
# maintaining team challenge inside the [0.62, 0.78] playful flow band.

const GLICKO_SCALE: float = 173.7178

var rating: float = 1500.0
var rd: float = 135.0
var sigma: float = 0.06
var wave: int = 1
var flow_prob: float = 0.70

func _g(phi: float) -> float:
	return 1.0 / sqrt(1.0 + (3.0 * phi * phi) / (PI * PI))

func record_wave_outcome(score_outcome: float, challenge_rating: float) -> void:
	var s: float = clampf(score_outcome, 0.0, 1.0)
	var mu: float = (rating - 1500.0) / GLICKO_SCALE
	var phi: float = maxf(25.0, rd) / GLICKO_SCALE
	var mu_j: float = (challenge_rating - 1500.0) / GLICKO_SCALE
	var phi_j: float = 55.0 / GLICKO_SCALE
	var g_j: float = _g(phi_j)
	var e_j: float = 1.0 / (1.0 + exp(-g_j * (mu - mu_j)))
	var v: float = 1.0 / maxf(0.0000001, g_j * g_j * e_j * (1.0 - e_j))
	var delta_val: float = v * g_j * (s - e_j)
	var a: float = log(sigma * sigma)
	var phi_sq: float = phi * phi
	var delta_sq: float = delta_val * delta_val
	var tau_sq: float = 0.25

	var cap_a: float = a
	var cap_b: float = log(delta_sq - phi_sq - v) if delta_sq > (phi_sq + v) else (a - 0.5)
	var f_a: float = _illinois_f(cap_a, delta_sq, phi_sq, v, a, tau_sq)
	var f_b: float = _illinois_f(cap_b, delta_sq, phi_sq, v, a, tau_sq)

	for _it in range(20):
		if absf(cap_b - cap_a) <= 0.000001:
			break
		var den: float = f_b - f_a
		if absf(den) < 0.000000001:
			break
		var cap_c: float = cap_a + ((cap_a - cap_b) * f_a) / den
		var f_c: float = _illinois_f(cap_c, delta_sq, phi_sq, v, a, tau_sq)
		if f_c * f_b <= 0.0:
			cap_a = cap_b
			f_a = f_b
		else:
			f_a *= 0.5
		cap_b = cap_c
		f_b = f_c

	sigma = clampf(exp(0.5 * cap_a), 0.02, 0.25)
	var phi_star: float = sqrt(phi_sq + sigma * sigma)
	var phi_p: float = 1.0 / sqrt((1.0 / (phi_star * phi_star)) + (1.0 / v))
	var mu_p: float = mu + phi_p * phi_p * g_j * (s - e_j)
	rating = clampf(1500.0 + GLICKO_SCALE * mu_p, 900.0, 2200.0)
	rd = clampf(GLICKO_SCALE * phi_p, 30.0, 320.0)
	flow_prob = clampf(1.0 / (1.0 + exp(-g_j * (mu_p - mu_j))), 0.62, 0.78)
	wave += 1

func _illinois_f(x: float, delta_sq: float, phi_sq: float, v: float, a: float, tau_sq: float) -> float:
	var ex: float = exp(x)
	var d: float = phi_sq + v + ex
	return (ex * (delta_sq - phi_sq - v - ex)) / (2.0 * d * d) - (x - a) / tau_sq
