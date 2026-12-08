# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Voxel Builder Mini 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var cursor: MeshInstance3D
var sfx: Node
var hud_label: Label
var placed := 0

func _ready() -> void:
	_setup_env()
	_build_pad()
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
	cam.position = Vector3(0.0, 10.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_pad() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(14.0, 0.7, 12.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e293b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(14.0, 0.7, 12.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	cursor = MeshInstance3D.new()
	var cbm := BoxMesh.new()
	cbm.size = Vector3(1.0, 1.0, 1.0)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#fde047")
	cbm.material = cmat
	cursor.mesh = cbm
	cursor.position = Vector3(0.0, 0.5, 0.0)
	add_child(cursor)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Harbor Lighthouse Voxel Studio — Blocks: 0 | WASD: Move · SPACE: Place Block"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	cursor.position.x = clampf(cursor.position.x + Input.get_axis("move_left", "move_right") * 6.0 * delta, -5.5, 5.5)
	cursor.position.z = clampf(cursor.position.z + Input.get_axis("move_forward", "move_back") * 6.0 * delta, -4.5, 4.5)
	if Input.is_action_just_pressed("jump"):
		var v := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.0, 1.0, 1.0)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#d97706")
		bm.material = mat
		v.mesh = bm
		v.position = Vector3(roundf(cursor.position.x), 0.5, roundf(cursor.position.z))
		add_child(v)
		placed += 1
		if sfx: sfx.play_sfx("putt")
		hud_label.text = "Harbor Lighthouse Voxel Studio — Blocks: %d" % placed
