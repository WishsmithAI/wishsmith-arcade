# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — 4-Round Party Medley 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var rivals: Array[MeshInstance3D] = []
var coins: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var score := 0
var round_time := 15.0

func _ready() -> void:
	_setup_env()
	_build_arena()
	_build_contestants()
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
	sun.rotation_degrees = Vector3(-52, 25, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 12.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_arena() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(14.0, 0.7, 10.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(14.0, 0.7, 10.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

	for pos in [Vector3(-3, 0.35, -2), Vector3(3, 0.35, -2), Vector3(0, 0.35, 2.5), Vector3(-4, 0.35, 2), Vector3(4, 0.35, 2)]:
		var c := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.35
		sm.height = 0.7
		var cmat := StandardMaterial3D.new()
		cmat.albedo_color = Color("#facc15")
		sm.material = cmat
		c.mesh = sm
		c.position = pos
		c.add_to_group("float_exempt")
		add_child(c)
		coins.append(c)

func _build_contestants() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 0.0)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.38
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.38
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

	var rival_cols := [Color("#f472b6"), Color("#facc15"), Color("#4ade80")]
	var rival_pos := [Vector3(-4, 0.55, -3), Vector3(4, 0.55, -3), Vector3(0, 0.55, -3.5)]
	for i in range(3):
		var r := MeshInstance3D.new()
		var rc := CapsuleMesh.new()
		rc.radius = 0.36
		rc.height = 1.05
		var rmat := StandardMaterial3D.new()
		rmat.albedo_color = rival_cols[i]
		rc.material = rmat
		r.mesh = rc
		r.position = rival_pos[i]
		add_child(r)
		rivals.append(r)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "Starlight Crown Party Medley — Round 1/4 | Score: 0"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	round_time = maxf(0.0, round_time - delta)
	var vx := Input.get_axis("move_left", "move_right")
	var vz := Input.get_axis("move_forward", "move_back")
	player.velocity.x = vx * 6.5
	player.velocity.z = vz * 6.5
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	player.position.x = clampf(player.position.x, -6.5, 6.5)
	player.position.z = clampf(player.position.z, -4.5, 4.5)

	for i in range(rivals.size()):
		var r := rivals[i]
		var ang := Time.get_ticks_msec() * 0.0012 + i * 2.1
		r.position.x = clampf(cos(ang) * 4.2, -6.0, 6.0)
		r.position.z = clampf(sin(ang * 1.3) * 3.0, -4.0, 4.0)

	for c in coins:
		if c.visible and c.position.distance_to(player.position) < 1.1:
			c.visible = false
			score += 1
			if sfx: sfx.play_sfx("coin")
			hud_label.text = "Starlight Crown Party Medley — Round 1/4 | Score: %d" % score
