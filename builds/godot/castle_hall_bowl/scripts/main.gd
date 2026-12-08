# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Physics Bowling 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var ball: MeshInstance3D
var pins: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var rolling := false
var ball_vel := Vector3.ZERO
var score := 0

func _ready() -> void:
	_setup_env()
	_build_alley()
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
	sun.rotation_degrees = Vector3(-45, 25, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 5.2, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.4, -3.0))

func _build_alley() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.25, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(5.0, 0.5, 20.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#d97706")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(5.0, 0.5, 20.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

	# 10 pins grounded at y=0 (height 0.9 -> center y=0.45)
	for r in range(4):
		for c in range(r + 1):
			var p := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.14
			cm.bottom_radius = 0.18
			cm.height = 0.9
			var pmat := StandardMaterial3D.new()
			pmat.albedo_color = Color("#ffffff")
			cm.material = pmat
			p.mesh = cm
			p.position = Vector3((c - r * 0.5) * 0.72, 0.45, -5.0 - r * 0.65)
			add_child(p)
			pins.append(p)

	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.34
	sm.height = 0.68
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#38bdf8")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(0.0, 0.34, 6.5)
	add_child(ball)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Royal Castle Hall Bowling — Score: 0 | A/D: Aim · SPACE: Roll"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	if not rolling:
		ball.position.x = clampf(ball.position.x + Input.get_axis("move_left", "move_right") * 4.0 * delta, -1.9, 1.9)
		if Input.is_action_just_pressed("jump") or Input.is_action_just_pressed("move_forward"):
			rolling = true
			ball_vel = Vector3(0.0, 0.0, -14.0)
			if sfx: sfx.play_sfx("putt")
	else:
		ball.position += ball_vel * delta
		for p in pins:
			if p.visible and Vector2(p.position.x - ball.position.x, p.position.z - ball.position.z).length() < 0.75:
				p.visible = false
				score += 10
				if sfx: sfx.play_sfx("bump")
				hud_label.text = "Royal Castle Hall Bowling — Score: %d" % score
		if ball.position.z < -9.0:
			rolling = false
			ball.position = Vector3(0.0, 0.34, 6.5)
