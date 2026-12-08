# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Soccer Brawl (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var ball: MeshInstance3D
var sfx: Node
var hud_label: Label
var ball_vel := Vector3.ZERO
var goals := 0

func _ready() -> void:
	_setup_env()
	_build_pitch()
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
	cam.position = Vector3(0.0, 11.5, 13.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_pitch() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(20.0, 0.7, 13.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#15803d")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(20.0, 0.7, 13.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	player = CharacterBody3D.new()
	player.position = Vector3(-4.0, 0.55, 0.0)
	var pmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.38
	cap.height = 1.1
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#38bdf8")
	cap.material = pmat
	pmi.mesh = cap
	player.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := CapsuleShape3D.new()
	psh.radius = 0.38
	psh.height = 1.1
	pcs.shape = psh
	player.add_child(pcs)
	add_child(player)

	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.36
	sm.height = 0.72
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ffffff")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(0.0, 0.36, 0.0)
	add_child(ball)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Rooftop City 2v2 Soccer — Goals: 0 | WASD: Run · SPACE: Kick"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 7.5
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 7.5
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Vector2(ball.position.x - player.position.x, ball.position.z - player.position.z).length() < 1.0:
		var dir := (ball.position - player.position).normalized()
		ball_vel = Vector3(dir.x, 0.0, dir.z) * 11.0
		if sfx: sfx.play_sfx("putt")
	ball.position += ball_vel * delta
	ball_vel *= pow(0.97, delta * 60.0)
	if ball.position.x > 9.0:
		goals += 1
		ball.position = Vector3(0.0, 0.36, 0.0)
		ball_vel = Vector3.ZERO
		if sfx: sfx.play_sfx("victory")
		hud_label.text = "Rooftop City 2v2 Soccer — Goals: %d" % goals
