# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Maze Adventure (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var keys_list: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var got := 0

func _ready() -> void:
	_setup_env()
	_build_maze()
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
	sun.rotation_degrees = Vector3(-52, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 14.0, 11.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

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

func _build_maze() -> void:
	_add_box(Vector3(0, -0.35, 0), Vector3(16.0, 0.7, 12.0), Color("#1e293b"))
	var wc := Color("#d97706")
	_add_box(Vector3(0, 0.9, -5.8), Vector3(16.0, 1.8, 0.5), wc)
	_add_box(Vector3(0, 0.9, 5.8), Vector3(16.0, 1.8, 0.5), wc)
	_add_box(Vector3(-3.0, 0.9, -1.5), Vector3(0.6, 1.8, 6.0), wc)
	_add_box(Vector3(3.0, 0.9, 1.5), Vector3(0.6, 1.8, 6.0), wc)
	for kp in [Vector3(-5.5, 0.35, -3.0), Vector3(0.0, 0.35, 0.0), Vector3(5.5, 0.35, 3.0)]:
		var k := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.35
		sm.height = 0.7
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#facc15")
		sm.material = mat
		k.mesh = sm
		k.position = kp
		add_child(k)
		keys_list.append(k)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(-5.5, 0.55, 3.5)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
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
	hud_label.text = "Autumn Orchard Hedge Maze — Keys: 0 / 3 | WASD: Explore"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	for k in keys_list:
		if k.visible and k.position.distance_to(player.position) < 1.2:
			k.visible = false
			got += 1
			if sfx: sfx.play_sfx("coin")
			hud_label.text = "Autumn Orchard Hedge Maze — Keys: %d / 3" % got
