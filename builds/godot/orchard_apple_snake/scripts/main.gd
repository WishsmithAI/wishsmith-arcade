# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Snake Garden (Godot 4.4.1, Grounded y=0, Procedural Audio)

var head: CharacterBody3D
var berry: MeshInstance3D
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_garden()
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
	sun.rotation_degrees = Vector3(-50, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 12.0, 10.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_garden() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(16.0, 0.7, 12.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#14532d")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(16.0, 0.7, 12.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	head = CharacterBody3D.new()
	head.position = Vector3(0.0, 0.45, 0.0)
	var hmi := MeshInstance3D.new()
	var hbm := BoxMesh.new()
	hbm.size = Vector3(0.9, 0.9, 0.9)
	var hmat := StandardMaterial3D.new()
	hmat.albedo_color = Color("#fde047")
	hbm.material = hmat
	hmi.mesh = hbm
	head.add_child(hmi)
	var hcs := CollisionShape3D.new()
	var hsh := BoxShape3D.new()
	hsh.size = Vector3(0.9, 0.9, 0.9)
	hcs.shape = hsh
	head.add_child(hcs)
	add_child(head)

	berry = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.36
	sm.height = 0.72
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ef4444")
	sm.material = bmat
	berry.mesh = sm
	berry.position = Vector3(3.5, 0.36, -2.0)
	add_child(berry)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Orchard Apple Caterpillar — Berries: 0 | WASD: Steer"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	head.velocity.x = Input.get_axis("move_left", "move_right") * 6.5
	head.velocity.z = Input.get_axis("move_forward", "move_back") * 6.5
	if not head.is_on_floor():
		head.velocity.y -= 20.0 * delta
	head.move_and_slide()
	if head.position.distance_to(berry.position) < 1.1:
		score += 1
		berry.position = Vector3(randf_range(-6.0, 6.0), 0.36, randf_range(-4.0, 4.0))
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "Orchard Apple Caterpillar — Berries: %d" % score
