# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Cozy Animal Farm 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var animals: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var hearts := 0

func _ready() -> void:
	_setup_env()
	_build_farm()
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
	sun.rotation_degrees = Vector3(-45, 35, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 10.5, 12.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _add_grounded_box(pos: Vector3, sz: Vector3, col: Color) -> void:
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

func _build_farm() -> void:
	_add_grounded_box(Vector3(0, -0.35, 0), Vector3(22.0, 0.7, 16.0), Color("#4ade80"))
	_add_grounded_box(Vector3(-6.5, 1.5, -4.5), Vector3(4.0, 3.0, 3.2), Color("#b91c1c"))
	var acols := [Color("#f8fafc"), Color("#94a3b8"), Color("#84cc16"), Color("#fef08a")]
	var apos := [Vector3(-2, 0.45, -1), Vector3(3, 0.45, -2), Vector3(4, 0.45, 2.5), Vector3(-3, 0.45, 3)]
	for i in range(4):
		var a := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.45
		sm.height = 0.9
		var mat := StandardMaterial3D.new()
		mat.albedo_color = acols[i]
		sm.material = mat
		a.mesh = sm
		a.position = apos[i]
		add_child(a)
		animals.append(a)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 2.0)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#2563eb")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.36
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Highland Llama & Horse Farm — Hearts: 0 | WASD: Walk · SPACE: Pet"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		for a in animals:
			if a.position.distance_to(player.position) < 2.2:
				hearts += 1
				if sfx: sfx.play_sfx("coin")
				hud_label.text = "Highland Llama & Horse Farm — Hearts: %d" % hearts
