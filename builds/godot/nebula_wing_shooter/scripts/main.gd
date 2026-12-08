# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Space Shooter (Godot 4.4.1, Grounded Deck y=0, Procedural Audio)

var ship: CharacterBody3D
var enemies: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_deck()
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
	sun.rotation_degrees = Vector3(-45, 25, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 10.0, 12.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_deck() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(18.0, 0.7, 16.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#0f172a")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(18.0, 0.7, 16.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	ship = CharacterBody3D.new()
	ship.position = Vector3(0.0, 0.4, 5.5)
	var smi := MeshInstance3D.new()
	var sbm := BoxMesh.new()
	sbm.size = Vector3(1.2, 0.8, 1.6)
	var smat := StandardMaterial3D.new()
	smat.albedo_color = Color("#38bdf8")
	sbm.material = smat
	smi.mesh = sbm
	ship.add_child(smi)
	var scs := CollisionShape3D.new()
	var ssh := BoxShape3D.new()
	ssh.size = Vector3(1.2, 0.8, 1.6)
	scs.shape = ssh
	ship.add_child(scs)
	add_child(ship)

	for i in range(4):
		var e := MeshInstance3D.new()
		var eb := BoxMesh.new()
		eb.size = Vector3(1.0, 0.8, 1.0)
		var emat := StandardMaterial3D.new()
		emat.albedo_color = Color("#f43f5e")
		eb.material = emat
		e.mesh = eb
		e.position = Vector3(-4.5 + i * 3.0, 0.4, -5.5)
		add_child(e)
		enemies.append(e)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Nebula Wing Starfighter — Score: 0 | WASD: Fly · SPACE: Laser"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	ship.velocity.x = Input.get_axis("move_left", "move_right") * 8.0
	ship.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not ship.is_on_floor():
		ship.velocity.y -= 20.0 * delta
	ship.move_and_slide()
	ship.position.x = clampf(ship.position.x, -7.5, 7.5)
	ship.position.z = clampf(ship.position.z, -6.0, 6.5)

	if Input.is_action_just_pressed("jump"):
		score += 100
		if sfx: sfx.play_sfx("jump")
		hud_label.text = "Nebula Wing Starfighter — Score: %d" % score

	for e in enemies:
		e.position.z += delta * 2.5
		if e.position.z > 6.5:
			e.position.z = -6.5
