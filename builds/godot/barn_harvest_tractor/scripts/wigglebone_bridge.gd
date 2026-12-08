# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## Wishsmith Arcade — Secondary Spring-Damper Wiggle Bone Bridge
## MIT License — Clean-room implementation for Godot 4.4.1 / 4.7.2.

const MAX_BONES := 4
const PREFERRED_TAGS := [
	"tail", "ear", "head", "hair", "cape", "wing",
	"antenna", "fin", "leaf", "ribbon", "crest", "neck"
]

var _bones: Array[Dictionary] = []
var _stiffness: float = 18.0
var _damping: float = 4.5
var _max_angle_rad: float = 0.35


func attach_skeleton(root: Node, stiffness: float = 18.0, damping: float = 4.5, max_angle_rad: float = 0.35) -> int:
	if not is_instance_valid(root):
		return 0

	_stiffness = maxf(stiffness, 0.1)
	_damping = maxf(damping, 0.0)
	_max_angle_rad = clampf(max_angle_rad, 0.0, 1.5)

	var skeletons: Array[Skeleton3D] = []
	_collect_skeletons(root, skeletons)
	if skeletons.is_empty():
		return 0

	var attached_count: int = 0
	for skel in skeletons:
		if not is_instance_valid(skel):
			continue
		var picked: Array[int] = _select_bones(skel, MAX_BONES - attached_count)
		for idx in picked:
			if _has_bone_entry(skel, idx):
				continue
			var rest_rot: Quaternion = skel.get_bone_pose_rotation(idx)
			if rest_rot.length_squared() < 0.0001:
				rest_rot = skel.get_bone_rest(idx).basis.get_rotation_quaternion()
			rest_rot = rest_rot.normalized()
			_bones.append({
				"skel": skel,
				"idx": idx,
				"rest_rot": rest_rot,
				"angle": Vector3.ZERO,
				"vel": Vector3.ZERO,
			})
			attached_count += 1
			if attached_count >= MAX_BONES:
				break
		if attached_count >= MAX_BONES:
			break

	return attached_count


func impulse(dir: Vector3, strength: float = 1.0) -> void:
	if _bones.is_empty() or dir.length_squared() < 1e-6:
		return

	var norm_dir: Vector3 = dir.normalized()
	var axis: Vector3 = norm_dir.cross(Vector3.UP)
	if axis.length_squared() < 1e-4:
		axis = Vector3(1.0, 0.0, 0.35)
	axis = axis.normalized()

	var vel_kick: Vector3 = axis * (strength * 6.5)
	for i in range(_bones.size()):
		var entry: Dictionary = _bones[i]
		var phase_scale: float = 1.0 + 0.15 * float(i)
		entry["vel"] = (entry["vel"] as Vector3) + vel_kick * phase_scale


func _process(delta: float) -> void:
	if _bones.is_empty():
		return

	var dt: float = minf(delta, 0.05)
	if dt <= 0.0:
		return

	for i in range(_bones.size() - 1, -1, -1):
		var entry: Dictionary = _bones[i]
		var skel_obj = entry["skel"]
		if not is_instance_valid(skel_obj) or not (skel_obj is Skeleton3D):
			_bones.remove_at(i)
			continue

		var skel: Skeleton3D = skel_obj as Skeleton3D
		var idx: int = int(entry["idx"])
		if idx < 0 or idx >= skel.get_bone_count():
			_bones.remove_at(i)
			continue

		var angle_vec: Vector3 = entry["angle"] as Vector3
		var vel_vec: Vector3 = entry["vel"] as Vector3

		var accel: Vector3 = -_stiffness * angle_vec - _damping * vel_vec
		vel_vec += accel * dt
		angle_vec += vel_vec * dt

		var mag: float = angle_vec.length()
		if mag > _max_angle_rad and mag > 1e-6:
			angle_vec = angle_vec * (_max_angle_rad / mag)
			vel_vec *= 0.5

		entry["angle"] = angle_vec
		entry["vel"] = vel_vec

		var delta_quat: Quaternion = Quaternion.IDENTITY
		if mag > 1e-5:
			var safe_axis: Vector3 = angle_vec.normalized()
			if safe_axis.is_normalized():
				delta_quat = Quaternion(safe_axis, minf(mag, _max_angle_rad))

		var rest_rot: Quaternion = entry["rest_rot"] as Quaternion
		skel.set_bone_pose_rotation(idx, (rest_rot * delta_quat).normalized())


func _collect_skeletons(node: Node, out_skels: Array[Skeleton3D]) -> void:
	if node is Skeleton3D:
		out_skels.append(node as Skeleton3D)
	for child in node.get_children():
		_collect_skeletons(child, out_skels)


func _select_bones(skel: Skeleton3D, limit: int) -> Array[int]:
	var selected: Array[int] = []
	if limit <= 0:
		return selected

	var bone_count: int = skel.get_bone_count()
	if bone_count <= 1:
		return selected

	# First pass: keyword-matched non-root bones.
	for idx in range(1, bone_count):
		var lower_name: String = skel.get_bone_name(idx).to_lower()
		for tag in PREFERRED_TAGS:
			if lower_name.contains(tag):
				selected.append(idx)
				break
		if selected.size() >= limit:
			return selected

	# Second pass: leaf bones (no children) starting from tips.
	for idx in range(bone_count - 1, 0, -1):
		if idx in selected:
			continue
		if skel.get_bone_children(idx).is_empty():
			selected.append(idx)
			if selected.size() >= limit:
				return selected

	# Third pass: any remaining non-root bones.
	for idx in range(bone_count - 1, 0, -1):
		if idx in selected:
			continue
		selected.append(idx)
		if selected.size() >= limit:
			break

	return selected


func _has_bone_entry(skel: Skeleton3D, idx: int) -> bool:
	for entry in _bones:
		if entry["skel"] == skel and int(entry["idx"]) == idx:
			return true
	return false
