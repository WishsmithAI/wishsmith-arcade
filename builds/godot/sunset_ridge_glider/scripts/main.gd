# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Glider Course (Godot 4.4.1, Grounded Runway y=0, Procedural Audio)

var glider: CharacterBody3D
var sfx: Node
var hud_label: Label
var score := 0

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
	sun.rotation_degrees = Vector3(-40, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 5.5, 10.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_course() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(16.0, 0.7, 24.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(16.0, 0.7, 24.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	glider = CharacterBody3D.new()
	glider.position = Vector3(0.0, 0.35, 5.0)
	var gmi := MeshInstance3D.new()
	var gbm := BoxMesh.new()
	gbm.size = Vector3(2.2, 0.7, 1.4)
	var gmat := StandardMaterial3D.new()
	gmat.albedo_color = Color("#f8fafc")
	gbm.material = gmat
	gmi.mesh = gbm
	glider.add_child(gmi)
	var gcs := CollisionShape3D.new()
	var gsh := BoxShape3D.new()
	gsh.size = Vector3(2.2, 0.7, 1.4)
	gcs.shape = gsh
	glider.add_child(gcs)
	add_child(glider)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Sunset Ridge Thermal Flight — Rings: 0 | WASD: Bank · SPACE: Thermal Boost"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	glider.velocity.x = Input.get_axis("move_left", "move_right") * 7.0
	glider.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not glider.is_on_floor():
		glider.velocity.y -= 18.0 * delta
	glider.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		score += 1
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "Sunset Ridge Thermal Flight — Rings: %d" % score
