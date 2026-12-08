# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Meteor Dodge Arena (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var meteors: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var stars := 0

func _ready() -> void:
	_setup_env()
	_build_arena()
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
	cam.position = Vector3(0.0, 12.0, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_arena() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(18.0, 0.7, 14.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(18.0, 0.7, 14.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 0.0)
	var pmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#38bdf8")
	cap.material = pmat
	pmi.mesh = cap
	player.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := CapsuleShape3D.new()
	psh.radius = 0.36
	psh.height = 1.1
	pcs.shape = psh
	player.add_child(pcs)
	add_child(player)

	for i in range(4):
		var m := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.45
		sm.height = 0.9
		var mmat := StandardMaterial3D.new()
		mmat.albedo_color = Color("#f97316")
		sm.material = mmat
		m.mesh = sm
		m.position = Vector3(-6.0 + i * 4.0, 0.45, -4.5)
		add_child(m)
		meteors.append(m)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Snowball Avalanche Arena — Stars: 0 | WASD: Dodge · SPACE: Dash"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 7.5
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 7.5
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		stars += 1
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "Snowball Avalanche Arena — Stars: %d" % stars
	var t := Time.get_ticks_msec() * 0.001
	for i in range(meteors.size()):
		meteors[i].position.z = sin(t * (1.2 + i * 0.3) + i) * 5.0
