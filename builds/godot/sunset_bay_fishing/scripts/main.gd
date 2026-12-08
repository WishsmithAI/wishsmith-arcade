# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Fishing Pond 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var angler: CharacterBody3D
var bobber: MeshInstance3D
var sfx: Node
var hud_label: Label
var caught := 0

func _ready() -> void:
	_setup_env()
	_build_pond()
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

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 7.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0, 0, -1))

func _add_box(pos: Vector3, sz: Vector3, col: Color) -> void:
	var b := StaticBody3D.new()
	b.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = sz
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

func _build_pond() -> void:
	_add_box(Vector3(0, -0.35, -2.0), Vector3(18.0, 0.7, 14.0), Color("#0284c7"))
	_add_box(Vector3(0, 0.25, 4.5), Vector3(8.0, 0.5, 3.0), Color("#92400e"))

	angler = CharacterBody3D.new()
	angler.position = Vector3(0.0, 1.05, 4.5)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#f59e0b")
	cap.material = mat
	mi.mesh = cap
	angler.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.36
	sh.height = 1.1
	cs.shape = sh
	angler.add_child(cs)
	add_child(angler)

	bobber = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.25
	sm.height = 0.5
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ef4444")
	sm.material = bmat
	bobber.mesh = sm
	bobber.position = Vector3(0.0, 0.25, -1.5)
	add_child(bobber)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Sunset Harbor Pier Fishing — Caught: 0 | A/D: Dock · SPACE: Catch"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	angler.velocity.x = Input.get_axis("move_left", "move_right") * 5.0
	angler.velocity.z = Input.get_axis("move_forward", "move_back") * 4.0
	if not angler.is_on_floor():
		angler.velocity.y -= 20.0 * delta
	angler.move_and_slide()
	angler.position.x = clampf(angler.position.x, -3.5, 3.5)
	angler.position.z = clampf(angler.position.z, 3.4, 5.6)
	bobber.position.x = angler.position.x
	if Input.is_action_just_pressed("jump"):
		caught += 1
		if sfx: sfx.play_sfx("victory")
		hud_label.text = "Sunset Harbor Pier Fishing — Caught: %d Fish!" % caught
