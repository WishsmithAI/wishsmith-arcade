# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Sokoban Puzzle (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var crate: MeshInstance3D
var sfx: Node
var hud_label: Label
var moves := 0

func _ready() -> void:
	_setup_env()
	_build_room()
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
	cam.position = Vector3(0.0, 10.5, 9.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_room() -> void:
	var floor_b := StaticBody3D.new()
	floor_b.position = Vector3(0, -0.35, 0)
	var fmi := MeshInstance3D.new()
	var fbm := BoxMesh.new()
	fbm.size = Vector3(12.0, 0.7, 10.0)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color("#1e293b")
	fbm.material = fmat
	fmi.mesh = fbm
	floor_b.add_child(fmi)
	var fcs := CollisionShape3D.new()
	var fsh := BoxShape3D.new()
	fsh.size = Vector3(12.0, 0.7, 10.0)
	fcs.shape = fsh
	floor_b.add_child(fcs)
	add_child(floor_b)

	crate = MeshInstance3D.new()
	var cbm := BoxMesh.new()
	cbm.size = Vector3(1.1, 1.1, 1.1)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#b45309")
	cbm.material = cmat
	crate.mesh = cbm
	crate.position = Vector3(1.5, 0.55, 0.0)
	add_child(crate)

	player = CharacterBody3D.new()
	player.position = Vector3(-1.5, 0.55, 0.0)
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

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Cozy Bakery Crate Sokoban — Moves: 0 | WASD: Push Crate"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 5.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 5.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if player.position.distance_to(crate.position) < 1.15:
		var push := (crate.position - player.position).normalized()
		crate.position.x = clampf(crate.position.x + push.x * delta * 4.0, -4.5, 4.5)
		crate.position.z = clampf(crate.position.z + push.z * delta * 4.0, -3.5, 3.5)
		moves += 1
		if sfx: sfx.play_sfx("putt")
