# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

# 2-float Gray-Scott reaction-diffusion coral canyon biomarker & spire height field.

const GRID_N: int = 20
const DIFF_U: float = 0.16
const DIFF_V: float = 0.08
const FEED_F: float = 0.037
const KILL_K: float = 0.060

var u_curr: PackedFloat32Array = PackedFloat32Array()
var v_curr: PackedFloat32Array = PackedFloat32Array()
var u_next: PackedFloat32Array = PackedFloat32Array()
var v_next: PackedFloat32Array = PackedFloat32Array()
var spires: Array[MeshInstance3D] = []
var pde_steps_completed: int = 0
var pde_accum_sec: float = 0.0

func _ready() -> void:
	var total: int = GRID_N * GRID_N
	u_curr.resize(total)
	v_curr.resize(total)
	u_next.resize(total)
	v_next.resize(total)

	for gz in range(GRID_N):
		for gx in range(GRID_N):
			var idx: int = gz * GRID_N + gx
			u_curr[idx] = 1.0
			v_curr[idx] = 0.0
			if (gx >= 8 and gx <= 11 and gz >= 8 and gz <= 11) or ((gx * 7 + gz * 13) % 19 == 0):
				u_curr[idx] = 0.5
				v_curr[idx] = 0.25

	for _it in range(36):
		step_pde(0.85)

	_spawn_coral_spires()

func _idx(x: int, z: int) -> int:
	var wx: int = (x + GRID_N) % GRID_N
	var wz: int = (z + GRID_N) % GRID_N
	return wz * GRID_N + wx

func step_pde(dt_pde: float) -> void:
	for gz in range(GRID_N):
		for gx in range(GRID_N):
			var c: int = _idx(gx, gz)
			var u: float = u_curr[c]
			var v: float = v_curr[c]
			var lap_u: float = 0.2 * (u_curr[_idx(gx - 1, gz)] + u_curr[_idx(gx + 1, gz)] + u_curr[_idx(gx, gz - 1)] + u_curr[_idx(gx, gz + 1)]) + 0.05 * (u_curr[_idx(gx - 1, gz - 1)] + u_curr[_idx(gx + 1, gz - 1)] + u_curr[_idx(gx - 1, gz + 1)] + u_curr[_idx(gx + 1, gz + 1)]) - u
			var lap_v: float = 0.2 * (v_curr[_idx(gx - 1, gz)] + v_curr[_idx(gx + 1, gz)] + v_curr[_idx(gx, gz - 1)] + v_curr[_idx(gx, gz + 1)]) + 0.05 * (v_curr[_idx(gx - 1, gz - 1)] + v_curr[_idx(gx + 1, gz - 1)] + v_curr[_idx(gx - 1, gz + 1)] + v_curr[_idx(gx + 1, gz + 1)]) - v
			var uvv: float = u * v * v
			u_next[c] = clampf(u + dt_pde * (DIFF_U * lap_u - uvv + FEED_F * (1.0 - u)), 0.0, 1.0)
			v_next[c] = clampf(v + dt_pde * (DIFF_V * lap_v + uvv - (FEED_F + KILL_K) * v), 0.0, 1.0)

	for i in range(GRID_N * GRID_N):
		u_curr[i] = u_next[i]
		v_curr[i] = v_next[i]
	pde_steps_completed += 1

func advance_live_field(delta: float) -> void:
	pde_accum_sec += delta
	while pde_accum_sec >= 0.25:
		pde_accum_sec -= 0.25
		step_pde(0.5)

func _spawn_coral_spires() -> void:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = Color(0.94, 0.42, 0.64, 1.0)
	mat.roughness = 0.4
	for i in range(12):
		var spire: MeshInstance3D = MeshInstance3D.new()
		var cyl: CylinderMesh = CylinderMesh.new()
		var sample_v: float = v_curr[_idx(i + 3, (i * 3) % GRID_N)]
		var h: float = 0.75 + sample_v * 2.25
		cyl.top_radius = 0.22
		cyl.bottom_radius = 0.38
		cyl.height = h
		cyl.material = mat
		spire.mesh = cyl
		var side_z: float = -3.0 if (i % 2 == 0) else 3.0
		spire.position = Vector3(float(i) * 2.25 + 1.5, h * 0.5, side_z)
		add_child(spire)
		spires.append(spire)

func sample_coral_height(world_x: float, world_z: float) -> float:
	var gx: int = int(floor(absf(world_x) / 0.75)) % GRID_N
	var gz: int = int(floor(absf(world_z + 15.0) / 0.75)) % GRID_N
	return 0.35 + v_curr[_idx(gx, gz)] * 1.4

func compute_v_variance() -> float:
	var n: int = v_curr.size()
	if n == 0:
		return 0.0
	var mean: float = 0.0
	for i in range(n):
		mean += v_curr[i]
	mean /= float(n)
	var acc: float = 0.0
	for i in range(n):
		var d: float = v_curr[i] - mean
		acc += d * d
	return acc / float(n)

func has_any_nan() -> bool:
	for i in range(v_curr.size()):
		if is_nan(u_curr[i]) or is_nan(v_curr[i]) or is_inf(u_curr[i]) or is_inf(v_curr[i]):
			return true
	return false
