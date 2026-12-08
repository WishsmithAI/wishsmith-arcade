# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends CharacterBody3D

const IkSolver = preload("res://scripts/ik_spring_solver.gd")

const WALK_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.5
const UPPER_LEG_M: float = 0.52
const LOWER_LEG_M: float = 0.52

var stride_phase: float = 0.0
var spring_offset: Vector3 = Vector3.ZERO
var spring_vel: Vector3 = Vector3.ZERO
var recoil_target: Vector3 = Vector3.ZERO
var max_ik_bone_error_m: float = 0.0
var ik_solves_count: int = 0
var min_y_seen: float = 0.75

@onready var chassis_visual: MeshInstance3D = $ChassisVisual
@onready var left_knee_mesh: MeshInstance3D = $LeftKneeJoint
@onready var left_foot_mesh: MeshInstance3D = $LeftFootJoint
@onready var right_knee_mesh: MeshInstance3D = $RightKneeJoint
@onready var right_foot_mesh: MeshInstance3D = $RightFootJoint

func trigger_pickup_pulse() -> void:
	recoil_target = Vector3(0.0, 0.14, 0.0)

func step_mech(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * WALK_SPEED_MPS
	velocity.z = move_dir.y * WALK_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y

	var horiz_speed: float = Vector2(velocity.x, velocity.z).length()
	stride_phase += horiz_speed * delta * 3.4
	recoil_target = recoil_target * exp(-8.0 * delta)
	var bob_goal: Vector3 = Vector3(0.0, sin(stride_phase * 2.0) * 0.045, 0.0) + recoil_target
	var sp: Dictionary = IkSolver.step_critically_damped_spring_3d(spring_offset, spring_vel, bob_goal, 0.09, delta)
	spring_offset = sp["pos"]
	spring_vel = sp["vel"]
	chassis_visual.position = Vector3(0.0, 0.35, 0.0) + spring_offset

	_update_limb_ik(-0.28, stride_phase, left_knee_mesh, left_foot_mesh)
	_update_limb_ik(0.28, stride_phase + PI, right_knee_mesh, right_foot_mesh)

func _sample_deck_y(world_x: float, world_z: float) -> float:
	var w3d: World3D = get_world_3d()
	if w3d != null:
		var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
			Vector3(world_x, global_position.y + 1.5, world_z),
			Vector3(world_x, global_position.y - 3.0, world_z),
			1
		)
		var hit: Dictionary = w3d.direct_space_state.intersect_ray(query)
		if hit.has("position"):
			var hp: Vector3 = hit["position"]
			return hp.y
	return 0.0

func _update_limb_ik(lateral_z: float, phase_rad: float, knee_node: MeshInstance3D, foot_node: MeshInstance3D) -> void:
	var hip_world: Vector3 = global_position + Vector3(0.0, 0.12, lateral_z) + spring_offset * 0.5
	var swing_x: float = sin(phase_rad) * 0.28
	var lift_y: float = maxf(0.0, cos(phase_rad)) * 0.12
	var deck_y: float = _sample_deck_y(hip_world.x + swing_x, hip_world.z)
	var foot_target: Vector3 = Vector3(hip_world.x + swing_x, deck_y + 0.06 + lift_y, hip_world.z)
	var solved: Dictionary = IkSolver.solve_two_bone_ik_3d(hip_world, foot_target, UPPER_LEG_M, LOWER_LEG_M, Vector3.RIGHT)
	var knee_w: Vector3 = solved["knee"]
	var ankle_w: Vector3 = solved["ankle"]
	var bone_err: float = float(solved["bone_error_m"])
	if bone_err > max_ik_bone_error_m:
		max_ik_bone_error_m = bone_err
	ik_solves_count += 1
	knee_node.global_position = knee_w
	foot_node.global_position = (knee_w + ankle_w) * 0.5
