# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const EPISODE_DURATION_SEC: float = 90.0
const VISEMES: Array[String] = [
	"sil", "PP", "FF", "TH", "DD",
	"kk", "CH", "SS", "nn", "RR",
	"aa", "E", "ih", "oh", "ou"
]
const SHOTS: Array[String] = [
	"WIDE_ESTABLISH", "CLOSE_NOVA", "CLOSE_PIP", "OVER_SHOULDER", "TWO_SHOT"
]
const GRAVITY: float = 18.0

@onready var stage_cam: Camera3D = $Camera3D
@onready var actor_nova: CharacterBody3D = $ActorNova
@onready var nova_jaw: MeshInstance3D = $ActorNova/JawMesh
@onready var pip_jaw: MeshInstance3D = $ActorPip/JawMesh

var episode_time: float = 0.0
var shot_cuts: int = 0
var last_shot_idx: int = -1
var cur_viseme_idx: int = 0

func _physics_process(delta: float) -> void:
	episode_time = fmod(episode_time + delta, EPISODE_DURATION_SEC)
	var shot_idx: int = int(floor(episode_time * 1.2)) % SHOTS.size()
	if shot_idx != last_shot_idx:
		last_shot_idx = shot_idx
		shot_cuts += 1
		if stage_cam != null:
			var cam_x: float = -1.5 if shot_idx == 1 else (1.5 if shot_idx == 2 else 0.0)
			var cam_z: float = 5.25 if (shot_idx == 1 or shot_idx == 2) else 10.5
			stage_cam.position = Vector3(cam_x, 3.75, cam_z)

	cur_viseme_idx = int(floor(episode_time * 10.0)) % VISEMES.size()
	var jaw_open: float = 0.08 + float((cur_viseme_idx * 37) % 100) * 0.004
	if nova_jaw != null:
		nova_jaw.scale.y = jaw_open
	if pip_jaw != null:
		pip_jaw.scale.y = 0.08 + float(((cur_viseme_idx + 5) * 29) % 100) * 0.003

	if actor_nova != null:
		actor_nova.velocity.x = sin(episode_time * 1.5) * 1.2
		actor_nova.velocity.z = 0.0
		if not actor_nova.is_on_floor():
			actor_nova.velocity.y -= GRAVITY * delta
		else:
			actor_nova.velocity.y = 0.0
		actor_nova.move_and_slide()

func get_sim_metrics() -> Dictionary:
	return {
		"ok": episode_time > 2.5 and shot_cuts >= 2 and VISEMES.size() == 15,
		"episode_time": episode_time,
		"shot_cuts": shot_cuts,
		"viseme": VISEMES[cur_viseme_idx]
	}
