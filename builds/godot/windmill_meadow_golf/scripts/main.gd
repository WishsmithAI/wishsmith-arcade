# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Mini-Golf 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var ball: MeshInstance3D
var aim_arrow: MeshInstance3D
var windmill_blades: Node3D
var sfx: Node
var hud_label: Label
var ball_vel := Vector3.ZERO
var aim_angle := 0.0
var strokes := 0
var cup_pos := Vector3(7.0, 0.0, 0.0)
var won := false

func _ready() -> void:
	_setup_env()
	_build_course()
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
	sun.rotation_degrees = Vector3(-48, 35, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 11.5, 12.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.0, 0.0))

func _make_box(pos: Vector3, sz: Vector3, col: Color, with_collider: bool = true) -> Node3D:
	var body := StaticBody3D.new()
	body.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	if with_collider:
		var cs := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = sz
		cs.shape = shape
		body.add_child(cs)
	add_child(body)
	return body

func _build_course() -> void:
	# Fairway grounded so top surface is at y=0.0
	_make_box(Vector3(0, -0.25, 0), Vector3(18.0, 0.5, 8.0), Color("#2f9e44"), true)
	# Perimeter bumper walls resting on y=0.0
	var wood := Color("#8b5a2b")
	_make_box(Vector3(0, 0.35, -4.15), Vector3(18.6, 0.7, 0.3), wood, true)
	_make_box(Vector3(0, 0.35, 4.15), Vector3(18.6, 0.7, 0.3), wood, true)
	_make_box(Vector3(-9.15, 0.35, 0), Vector3(0.3, 0.7, 8.6), wood, true)
	_make_box(Vector3(9.15, 0.35, 0), Vector3(0.3, 0.7, 8.6), wood, true)
	# Center bank bumper
	_make_box(Vector3(0.5, 0.35, 1.4), Vector3(0.6, 0.7, 2.8), Color("#d97706"), true)

	# Grounded Windmill Tower + Turnstile Gate Blades resting strictly on y=0.0
	_make_box(Vector3(2.8, 0.8, 0.0), Vector3(0.7, 1.6, 0.7), Color("#b45309"), true)
	windmill_blades = Node3D.new()
	windmill_blades.position = Vector3(2.8, 0.75, 0.0)
	add_child(windmill_blades)
	for i in range(2):
		var blade := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(0.14, 1.5, 2.2)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#ef4444")
		bm.material = mat
		blade.mesh = bm
		blade.rotation.y = i * PI * 0.5
		windmill_blades.add_child(blade)

	# Cup & Flag resting at y=0
	var cup := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.38
	cm.bottom_radius = 0.38
	cm.height = 0.04
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#0f172a")
	cm.material = cmat
	cup.mesh = cm
	cup.position = Vector3(cup_pos.x, 0.02, cup_pos.z)
	add_child(cup)

	# Golf ball resting on y=0 (radius 0.22 -> center y=0.22)
	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.22
	sm.height = 0.44
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ffffff")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(-7.0, 0.22, 0.0)
	add_child(ball)

	aim_arrow = MeshInstance3D.new()
	var am := BoxMesh.new()
	am.size = Vector3(1.2, 0.08, 0.14)
	var amat := StandardMaterial3D.new()
	amat.albedo_color = Color("#fde047")
	am.material = amat
	aim_arrow.mesh = am
	aim_arrow.add_to_group("float_exempt")
	add_child(aim_arrow)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Windmill Meadow Mini-Golf — Strokes: 0 | A/D: Aim · SPACE/W: Putt"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	if windmill_blades:
		windmill_blades.rotate_y(delta * 1.4)
	if Input.is_action_pressed("move_left"):
		aim_angle -= delta * 2.0
	if Input.is_action_pressed("move_right"):
		aim_angle += delta * 2.0
	if (Input.is_action_just_pressed("jump") or Input.is_action_just_pressed("move_forward")) and ball_vel.length() < 0.15 and not won:
		ball_vel = Vector3(cos(aim_angle), 0.0, sin(aim_angle)) * 10.5
		strokes += 1
		if sfx: sfx.play_sfx("putt")
		hud_label.text = "Windmill Meadow Mini-Golf — Strokes: %d" % strokes

	if ball_vel.length() > 0.08:
		ball.position += ball_vel * delta
		ball_vel *= pow(0.975, delta * 60.0)
		if ball.position.x < -8.7:
			ball.position.x = -8.7
			ball_vel.x = absf(ball_vel.x) * 0.85
			if sfx: sfx.play_sfx("bank")
		if ball.position.x > 8.7:
			ball.position.x = 8.7
			ball_vel.x = -absf(ball_vel.x) * 0.85
			if sfx: sfx.play_sfx("bank")
		if ball.position.z < -3.7:
			ball.position.z = -3.7
			ball_vel.z = absf(ball_vel.z) * 0.85
			if sfx: sfx.play_sfx("bank")
		if ball.position.z > 3.7:
			ball.position.z = 3.7
			ball_vel.z = -absf(ball_vel.z) * 0.85
			if sfx: sfx.play_sfx("bank")
		if Vector2(ball.position.x - cup_pos.x, ball.position.z - cup_pos.z).length() < 0.55 and ball_vel.length() < 5.0:
			ball_vel = Vector3.ZERO
			won = true
			if sfx: sfx.play_sfx("hole")
			hud_label.text = "Windmill Meadow Mini-Golf — IN THE CUP in %d strokes!" % strokes
	else:
		ball_vel = Vector3.ZERO

	aim_arrow.visible = ball_vel.length() < 0.15 and not won
	aim_arrow.position = Vector3(ball.position.x + cos(aim_angle) * 0.9, 0.04, ball.position.z + sin(aim_angle) * 0.9)
	aim_arrow.rotation.y = -aim_angle
