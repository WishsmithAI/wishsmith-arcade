# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Tower Defense 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var sfx: Node
var hud_label: Label
var towers: Array[MeshInstance3D] = []
var enemies: Array[MeshInstance3D] = []
var gold := 120
var kills := 0
var spawn_t := 0.8

func _ready() -> void:
	_setup_env()
	_build_map()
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

func _build_map() -> void:
	_add_box(Vector3(0, -0.35, 0), Vector3(20.0, 0.7, 12.0), Color("#15803d"))
	_add_box(Vector3(7.5, 1.2, 0), Vector3(2.4, 2.4, 2.4), Color("#475569"))
	for tx in [-3.5, 1.5]:
		var t := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.1, 1.8, 1.1)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#38bdf8")
		bm.material = mat
		t.mesh = bm
		t.position = Vector3(tx, 0.9, -2.5)
		add_child(t)
		towers.append(t)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Emerald River Crossing TD — Gold: 120 | SPACE: Build Tower"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	spawn_t -= delta
	if spawn_t <= 0.0 and enemies.size() < 5:
		spawn_t = 1.6
		var e := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.4
		sm.height = 0.8
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#ef4444")
		sm.material = mat
		e.mesh = sm
		e.position = Vector3(-8.5, 0.4, 0.0)
		add_child(e)
		enemies.append(e)

	if Input.is_action_just_pressed("jump") and gold >= 50:
		gold -= 50
		var t := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.1, 1.8, 1.1)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#f97316")
		bm.material = mat
		t.mesh = bm
		t.position = Vector3(-1.0 + towers.size() * 1.8, 0.9, 2.5)
		add_child(t)
		towers.append(t)
		if sfx: sfx.play_sfx("putt")
		hud_label.text = "Emerald River Crossing TD — Gold: %d | Defeated: %d" % [gold, kills]

	for e in enemies:
		if e.visible:
			e.position.x += delta * 2.4
			if e.position.x > 6.5:
				e.position.x = -8.5
				kills += 1
				if sfx: sfx.play_sfx("stomp")
