# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Kart Racer 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var kart: CharacterBody3D
var cam: Camera3D
var sfx: Node
var hud_label: Label
var rivals: Array[MeshInstance3D] = []
var speed := 0.0
var yaw := 0.0
var boost_t := 0.0

func _ready() -> void:
	_setup_env()
	_build_track()
	_build_karts()
	_build_hud()
	var sfx_script = load("res://scripts/sfxr.gd")
	sfx = sfx_script.new()
	add_child(sfx)
	var pl_script = load("res://scripts/pantry_loader.gd")
	if pl_script: add_child(pl_script.new())

func _setup_env() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	sky.sky_material = ProceduralSkyMaterial.new()
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	cam = Camera3D.new()
	cam.position = Vector3(0.0, 6.0, 12.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_track() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(36.0, 0.7, 26.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e293b")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(36.0, 0.7, 26.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

func _build_karts() -> void:
	kart = CharacterBody3D.new()
	kart.position = Vector3(0.0, 0.4, 8.0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(1.2, 0.8, 1.8)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	bm.material = mat
	mi.mesh = bm
	kart.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(1.2, 0.8, 1.8)
	cs.shape = sh
	kart.add_child(cs)
	add_child(kart)

	var rcols := [Color("#ef4444"), Color("#facc15"), Color("#4ade80")]
	for i in range(3):
		var r := MeshInstance3D.new()
		var rb := BoxMesh.new()
		rb.size = Vector3(1.1, 0.75, 1.7)
		var rmat := StandardMaterial3D.new()
		rmat.albedo_color = rcols[i]
		rb.material = rmat
		r.mesh = rb
		r.position = Vector3(-4.0 + i * 4.0, 0.38, -6.0)
		add_child(r)
		rivals.append(r)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Harbor Sunset Grand Prix — W/S: Drive · A/D: Steer · SPACE: Turbo Boost"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	if boost_t > 0.0:
		boost_t -= delta
	var throttle := Input.get_axis("move_back", "move_forward")
	var steer := Input.get_axis("move_right", "move_left")
	if Input.is_action_just_pressed("jump"):
		boost_t = 0.8
		if sfx: sfx.play_sfx("jump")
	var max_s := 16.0 if boost_t > 0.0 else 10.5
	speed = move_toward(speed, throttle * max_s, 18.0 * delta)
	yaw += steer * 2.2 * delta
	kart.rotation.y = yaw
	var fwd := Vector3(-sin(yaw), 0.0, -cos(yaw))
	kart.velocity.x = fwd.x * speed
	kart.velocity.z = fwd.z * speed
	if not kart.is_on_floor():
		kart.velocity.y -= 20.0 * delta
	kart.move_and_slide()
	kart.position.x = clampf(kart.position.x, -16.5, 16.5)
	kart.position.z = clampf(kart.position.z, -11.5, 11.5)

	var t := Time.get_ticks_msec() * 0.001
	for i in range(rivals.size()):
		var ang := t * (0.75 + i * 0.12) + i * 2.1
		rivals[i].position = Vector3(cos(ang) * 11.0, 0.38, sin(ang) * 7.5)
		rivals[i].rotation.y = -ang

	cam.position = cam.position.lerp(kart.position - fwd * 8.5 + Vector3(0, 4.8, 0), delta * 5.0)
	cam.look_at(kart.position + Vector3(0, 0.5, 0))
