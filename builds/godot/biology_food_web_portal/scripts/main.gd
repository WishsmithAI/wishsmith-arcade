# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Homeschool Portal (Godot 4.4.1, Grounded y=0, COPPA-Safe, Procedural Audio)

var player: CharacterBody3D
var pads: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var stars := 0

func _ready() -> void:
	_setup_env()
	_build_portal()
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
	cam.position = Vector3(0.0, 9.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_portal() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(18.0, 0.7, 14.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#15803d")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(18.0, 0.7, 14.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	for px in [-5.0, 0.0, 5.0]:
		var p := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 1.0
		cm.bottom_radius = 1.0
		cm.height = 0.2
		var pmat := StandardMaterial3D.new()
		pmat.albedo_color = Color("#facc15")
		cm.material = pmat
		p.mesh = cm
		p.position = Vector3(px, 0.1, -2.5)
		add_child(p)
		pads.append(p)

	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 3.0)
	var pmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat2 := StandardMaterial3D.new()
	mat2.albedo_color = Color("#38bdf8")
	cap.material = mat2
	pmi.mesh = cap
	player.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := CapsuleShape3D.new()
	psh.radius = 0.36
	psh.height = 1.1
	pcs.shape = psh
	player.add_child(pcs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Critter Food Web Biology Portal — Stars: 0 / 3 | WASD: Walk · SPACE: Complete Station"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		for p in pads:
			if p.visible and p.position.distance_to(player.position) < 2.2:
				p.visible = false
				stars += 1
				if sfx: sfx.play_sfx("victory")
				hud_label.text = "Critter Food Web Biology Portal — Stars: %d / 3" % stars
