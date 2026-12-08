# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Memory Match Board (Godot 4.4.1, Grounded y=0, Procedural Audio)

var cursor: CharacterBody3D
var sfx: Node
var hud_label: Label
var flips := 0

func _ready() -> void:
	_setup_env()
	_build_board()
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
	sun.rotation_degrees = Vector3(-52, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 10.5, 9.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_board() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(14.0, 0.7, 10.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e293b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(14.0, 0.7, 10.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	for r in range(3):
		for c in range(4):
			var tile := MeshInstance3D.new()
			var tbm := BoxMesh.new()
			tbm.size = Vector3(1.6, 0.2, 1.6)
			var tmat := StandardMaterial3D.new()
			tmat.albedo_color = Color("#38bdf8")
			tbm.material = tmat
			tile.mesh = tbm
			tile.position = Vector3(-3.3 + c * 2.2, 0.1, -2.2 + r * 2.2)
			add_child(tile)

	cursor = CharacterBody3D.new()
	cursor.position = Vector3(0.0, 0.55, 0.0)
	var cmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.35
	cap.height = 1.1
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#fde047")
	cap.material = cmat
	cmi.mesh = cap
	cursor.add_child(cmi)
	var ccs := CollisionShape3D.new()
	var csh := CapsuleShape3D.new()
	csh.radius = 0.35
	csh.height = 1.1
	ccs.shape = csh
	cursor.add_child(ccs)
	add_child(cursor)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Critter Pairs Memory Match — Flips: 0 | WASD: Move · SPACE: Flip"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	cursor.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	cursor.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not cursor.is_on_floor():
		cursor.velocity.y -= 20.0 * delta
	cursor.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		flips += 1
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "Critter Pairs Memory Match — Flips: %d" % flips
