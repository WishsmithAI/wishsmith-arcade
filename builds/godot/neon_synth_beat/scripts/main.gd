# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 3D Rhythm Beat Highway (Godot 4.4.1, Grounded y=0, Procedural Audio)

var notes: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_stage()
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
	cam.position = Vector3(0.0, 5.5, 9.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.3, -2.0))

func _build_stage() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.25, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(8.0, 0.5, 18.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(8.0, 0.5, 18.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

	var cols := [Color("#38bdf8"), Color("#4ade80"), Color("#facc15"), Color("#f472b6")]
	for i in range(4):
		var n := MeshInstance3D.new()
		var nb := BoxMesh.new()
		nb.size = Vector3(1.2, 0.3, 0.6)
		var nmat := StandardMaterial3D.new()
		nmat.albedo_color = cols[i]
		nb.material = nmat
		n.mesh = nb
		n.position = Vector3(-2.4 + i * 1.6, 0.15, -6.0 + i * 2.0)
		add_child(n)
		notes.append(n)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Neon Synth Beat Highway — Score: 0 | WASD / SPACE: Hit Beat"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	for n in notes:
		n.position.z += delta * 5.0
		if n.position.z > 6.5:
			n.position.z = -7.5
	if Input.is_action_just_pressed("jump") or Input.is_action_just_pressed("move_left") or Input.is_action_just_pressed("move_right"):
		score += 100
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "Neon Synth Beat Highway — Score: %d" % score
