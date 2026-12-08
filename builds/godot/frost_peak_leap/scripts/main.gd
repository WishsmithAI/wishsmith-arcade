# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Mario-Style 3D Platformer (Godot 4.4.1, Coyote+Buffer, Grounded y=0)

var player: CharacterBody3D
var cam: Camera3D
var sfx: Node
var hud_label: Label
var coins: Array[MeshInstance3D] = []
var collected := 0
var coyote := 0.0
var jump_buf := 0.0

func _ready() -> void:
	_setup_env()
	_build_world()
	_build_player()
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
	sun.rotation_degrees = Vector3(-45, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	cam = Camera3D.new()
	cam.position = Vector3(0.0, 5.0, 10.5)
	cam.current = true
	add_child(cam)

func _add_platform(pos: Vector3, sz: Vector3, col: Color) -> void:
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
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = sz
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

func _build_world() -> void:
	# Grounded starter island + stepping stone platforms
	_add_platform(Vector3(0, -0.5, 0), Vector3(10.0, 1.0, 4.0), Color("#38bdf8"))
	_add_platform(Vector3(8.5, 0.5, 0), Vector3(4.5, 1.0, 4.0), Color("#f59e0b"))
	_add_platform(Vector3(15.5, 1.5, 0), Vector3(5.0, 1.0, 4.0), Color("#38bdf8"))
	_add_platform(Vector3(23.0, 1.5, 0), Vector3(7.0, 1.0, 4.0), Color("#38bdf8"))

	# Gold coins grounded neatly on each platform surface
	for cx in [3.0, 8.5, 15.5, 21.0]:
		var c := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.35
		cm.bottom_radius = 0.35
		cm.height = 0.12
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#facc15")
		cm.material = mat
		c.mesh = cm
		c.rotation_degrees = Vector3(90, 0, 0)
		c.position = Vector3(cx, 0.35 if cx < 6 else 1.35 if cx < 12 else 2.35, 0.0)
		add_child(c)
		coins.append(c)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(-2.0, 0.55, 0.0)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.35
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#ef4444")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.35
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Frost Peak Sky Leap — Coins: 0 / 4 | WASD: Move · SPACE: Jump"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	var dir := Input.get_axis("move_left", "move_right")
	player.velocity.x = move_toward(player.velocity.x, dir * 7.2, 36.0 * delta)
	var dz := Input.get_axis("move_forward", "move_back")
	player.velocity.z = move_toward(player.velocity.z, dz * 5.0, 30.0 * delta)

	if player.is_on_floor():
		coyote = 0.12
	else:
		coyote = maxf(0.0, coyote - delta)
		player.velocity.y -= 24.0 * delta

	if Input.is_action_just_pressed("jump"):
		jump_buf = 0.12
	else:
		jump_buf = maxf(0.0, jump_buf - delta)

	if jump_buf > 0.0 and coyote > 0.0:
		player.velocity.y = 10.5
		jump_buf = 0.0
		coyote = 0.0
		if sfx: sfx.play_sfx("jump")

	player.move_and_slide()
	if player.position.y < -8.0:
		player.position = Vector3(-2.0, 0.8, 0.0)
		player.velocity = Vector3.ZERO

	cam.position = cam.position.lerp(Vector3(player.position.x + 2.0, player.position.y + 4.5, 10.5), delta * 5.0)
	cam.look_at(player.position + Vector3(0.5, 0.5, 0.0))

	for c in coins:
		if c.visible:
			c.rotate_y(delta * 3.0)
			if c.position.distance_to(player.position) < 1.1:
				c.visible = false
				collected += 1
				if sfx: sfx.play_sfx("coin")
				hud_label.text = "Frost Peak Sky Leap — Coins: %d / 4" % collected
