# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Breakout Paddle (Godot 4.4.1, Grounded Table y=0, Procedural Audio)

var paddle: CharacterBody3D
var ball: MeshInstance3D
var bricks: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var bvel := Vector3(5.0, 0.0, -7.0)
var score := 0

func _ready() -> void:
	_setup_env()
	_build_table()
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

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 12.0, 11.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_table() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(16.0, 0.7, 14.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(16.0, 0.7, 14.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	paddle = CharacterBody3D.new()
	paddle.position = Vector3(0.0, 0.35, 5.2)
	var pmi := MeshInstance3D.new()
	var pbm := BoxMesh.new()
	pbm.size = Vector3(2.8, 0.7, 0.7)
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#38bdf8")
	pbm.material = pmat
	pmi.mesh = pbm
	paddle.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := BoxShape3D.new()
	psh.size = Vector3(2.8, 0.7, 0.7)
	pcs.shape = psh
	paddle.add_child(pcs)
	add_child(paddle)

	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.32
	sm.height = 0.64
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ffffff")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(0.0, 0.32, 3.0)
	add_child(ball)

	for i in range(6):
		var br := MeshInstance3D.new()
		var bbm := BoxMesh.new()
		bbm.size = Vector3(1.8, 0.7, 0.8)
		var brmat := StandardMaterial3D.new()
		brmat.albedo_color = Color("#f97316")
		bbm.material = brmat
		br.mesh = bbm
		br.position = Vector3(-5.0 + i * 2.0, 0.35, -4.5)
		add_child(br)
		bricks.append(br)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Emerald Temple Breakout — Score: 0 | WASD: Move Paddle"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	paddle.velocity.x = Input.get_axis("move_left", "move_right") * 9.0
	paddle.velocity.z = Input.get_axis("move_forward", "move_back") * 4.0
	if not paddle.is_on_floor():
		paddle.velocity.y -= 20.0 * delta
	paddle.move_and_slide()
	paddle.position.x = clampf(paddle.position.x, -6.2, 6.2)
	paddle.position.z = clampf(paddle.position.z, 3.5, 6.0)

	ball.position += bvel * delta
	if absf(ball.position.x) > 7.2: bvel.x = -bvel.x
	if ball.position.z < -6.2 or ball.position.z > 6.2: bvel.z = -bvel.z
	for br in bricks:
		if br.visible and ball.position.distance_to(br.position) < 1.2:
			br.visible = false
			bvel.z = -bvel.z
			score += 50
			if sfx: sfx.play_sfx("coin")
			hud_label.text = "Emerald Temple Breakout — Score: %d" % score
