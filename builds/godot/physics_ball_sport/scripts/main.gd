# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Dino-Koala Mega Bounce Cup (Godot 4.4.1 3D)
## 2v1 Toybox Co-op Mega-Ball Cup: P1 Koala (WASD+Space), P2 Dairy Cow (Arrows+Enter / Smart AI), Rival Baby T-Rex.

const PITCH_HALF_X := 12.6
const PITCH_HALF_Z := 7.6
const GOAL_HALF_Z := 2.65
const GOAL_HEIGHT := 2.75
const GOAL_DEPTH := 1.45
const BALL_RADIUS := 0.9
const BUMPER_RADIUS := 0.78
const GRAVITY := 24.0
const BALL_GRAVITY := 22.0
const PLAYER_SPEED := 7.8
const DASH_SPEED := 14.8
const KICK_RANGE := 2.45

var sfx: Node = null
var juicee: Node = null
var batch7: Node = null
var cam: Camera3D = null

var hud_score_label: Label = null
var hud_hint_label: Label = null

var ball_node: Node3D = null
var ball_spin_node: Node3D = null
var ball_vel := Vector3.ZERO

var p1_body: CharacterBody3D = null
var p1_visual: Node3D = null
var p1_dash_timer := 0.0
var p1_dash_cd := 0.0
var p1_dash_dir := Vector3.RIGHT

var p2_body: CharacterBody3D = null
var p2_visual: Node3D = null
var p2_dash_timer := 0.0
var p2_dash_cd := 0.0
var p2_dash_dir := Vector3.RIGHT
var p2_manual_timer := 0.0

var rival_body: CharacterBody3D = null
var rival_visual: Node3D = null
var rival_dash_timer := 0.0
var rival_dash_cd := 0.0
var rival_dash_dir := Vector3.LEFT

var bumpers: Array[Dictionary] = []

var blue_goals := 0
var red_goals := 0
var goal_reset_timer := 0.0
var last_kick_popup_ms := -1000
var last_bumper_ms := -1000
var r_was_down := false
var space_was_down := false
var enter_was_down := false


func _ready() -> void:
	_load_runtime_bridges()
	_setup_environment()
	_build_pitch_and_walls()
	_build_goal_frames()
	_build_mushroom_bumpers()
	_build_players()
	_build_mega_ball()
	_build_hud()
	_reset_kickoff(true)
	_play_voice_safe("race_go.ogg")
	_spawn_popup_safe(Vector3(0.0, 2.4, 0.0), "KICKOFF!", Color("#facc15"))


func _load_runtime_bridges() -> void:
	if FileAccess.file_exists("res://scripts/sfxr.gd"):
		var sfx_res = load("res://scripts/sfxr.gd")
		if sfx_res is Script:
			var sfx_node = sfx_res.new()
			if sfx_node is Node:
				sfx = sfx_node
				sfx.name = "SfxrAudio"
				add_child(sfx)

	if FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
		var juicee_res = load("res://scripts/juicee_bridge.gd")
		if juicee_res is Script:
			var juicee_node = juicee_res.new()
			if juicee_node is Node:
				juicee = juicee_node
				juicee.name = "JuiceeBridge"
				add_child(juicee)

	if FileAccess.file_exists("res://scripts/batch7_animator.gd"):
		var b7_res = load("res://scripts/batch7_animator.gd")
		if b7_res is Script:
			var b7_node = b7_res.new()
			if b7_node is Node:
				batch7 = b7_node
				batch7.name = "Batch7Animator"
				add_child(batch7)


func _setup_environment() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#0ea5e9").darkened(0.22)
	sky_mat.sky_horizon_color = Color("#0ea5e9").lightened(0.35)
	sky_mat.ground_bottom_color = Color(0.08, 0.14, 0.1)
	sky_mat.ground_horizon_color = Color("#15803d").darkened(0.15)

	var sky := Sky.new()
	sky.sky_material = sky_mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.78

	var we := WorldEnvironment.new()
	we.name = "StadiumWorldEnvironment"
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "StadiumSun"
	sun.rotation_degrees = Vector3(-52.0, 28.0, 0.0)
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	add_child(sun)

	cam = Camera3D.new()
	cam.name = "StadiumCamera"
	cam.position = Vector3(0.0, 14.5, 16.5)
	cam.fov = 48.0
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.4, 0.0), Vector3.UP)

	if juicee != null and juicee.has_method("attach_camera"):
		juicee.attach_camera(cam)


func _make_static_box(node_name: String, center: Vector3, box_size: Vector3, color: Color, visible_mesh: bool = true, roughness: float = 0.72, emission_energy: float = 0.0) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = node_name
	body.position = center

	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = box_size
	cs.shape = sh
	body.add_child(cs)

	if visible_mesh:
		var mi := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = box_size
		var mat := StandardMaterial3D.new()
		mat.albedo_color = color
		mat.roughness = roughness
		if emission_energy > 0.0:
			mat.emission_enabled = true
			mat.emission = color
			mat.emission_energy_multiplier = emission_energy
		bm.material = mat
		mi.mesh = bm
		body.add_child(mi)

	add_child(body)
	return body


func _make_line_strip(strip_name: String, pos: Vector3, size: Vector3, color: Color) -> void:
	var mi := MeshInstance3D.new()
	mi.name = strip_name
	mi.position = pos
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.5
	bm.material = mat
	mi.mesh = bm
	add_child(mi)


func _build_pitch_and_walls() -> void:
	# Grounded pitch floor: top surface rests precisely at y = 0.0
	_make_static_box("PitchFloor", Vector3(0.0, -0.4, 0.0), Vector3(31.0, 0.8, 19.0), Color("#15803d"), true, 0.82)

	# Alternating turf stripes & crisp chalk markings
	for i in range(-5, 6):
		var stripe_color := Color("#15803d").lightened(0.08) if (i % 2 == 0) else Color("#15803d").darkened(0.06)
		_make_line_strip("TurfStripe_%d" % i, Vector3(float(i) * 2.2, 0.004, 0.0), Vector3(2.2, 0.008, PITCH_HALF_Z * 2.0), stripe_color)

	var chalk := Color(0.95, 0.98, 1.0)
	_make_line_strip("CenterLine", Vector3(0.0, 0.012, 0.0), Vector3(0.14, 0.012, PITCH_HALF_Z * 2.0), chalk)
	_make_line_strip("SideLineNorth", Vector3(0.0, 0.012, -PITCH_HALF_Z), Vector3(PITCH_HALF_X * 2.0, 0.012, 0.14), chalk)
	_make_line_strip("SideLineSouth", Vector3(0.0, 0.012, PITCH_HALF_Z), Vector3(PITCH_HALF_X * 2.0, 0.012, 0.14), chalk)

	var ring_mi := MeshInstance3D.new()
	ring_mi.name = "CenterCircle"
	ring_mi.position = Vector3(0.0, 0.012, 0.0)
	var ring_mesh := TorusMesh.new()
	ring_mesh.inner_radius = 2.45
	ring_mesh.outer_radius = 2.62
	var ring_mat := StandardMaterial3D.new()
	ring_mat.albedo_color = chalk
	ring_mesh.material = ring_mat
	ring_mi.mesh = ring_mesh
	add_child(ring_mi)

	# Perimeter arena walls (all StaticBody3D with valid BoxShape3D)
	var wall_color := Color(0.16, 0.24, 0.36)
	var wall_h := 1.4
	var wall_y := wall_h * 0.5
	_make_static_box("WallNorth", Vector3(0.0, wall_y, -(PITCH_HALF_Z + 0.35)), Vector3(PITCH_HALF_X * 2.0 + 1.4, wall_h, 0.7), wall_color)
	_make_static_box("WallSouth", Vector3(0.0, wall_y, PITCH_HALF_Z + 0.35), Vector3(PITCH_HALF_X * 2.0 + 1.4, wall_h, 0.7), wall_color)

	var wing_len := PITCH_HALF_Z - GOAL_HALF_Z
	var wing_z := GOAL_HALF_Z + wing_len * 0.5
	_make_static_box("WallWestNorth", Vector3(-(PITCH_HALF_X + 0.35), wall_y, -wing_z), Vector3(0.7, wall_h, wing_len), wall_color)
	_make_static_box("WallWestSouth", Vector3(-(PITCH_HALF_X + 0.35), wall_y, wing_z), Vector3(0.7, wall_h, wing_len), wall_color)
	_make_static_box("WallEastNorth", Vector3(PITCH_HALF_X + 0.35, wall_y, -wing_z), Vector3(0.7, wall_h, wing_len), wall_color)
	_make_static_box("WallEastSouth", Vector3(PITCH_HALF_X + 0.35, wall_y, wing_z), Vector3(0.7, wall_h, wing_len), wall_color)

	# Goal backstops so ball stays inside goal pocket
	_make_static_box("GoalBackBlue", Vector3(-(PITCH_HALF_X + GOAL_DEPTH + 0.25), GOAL_HEIGHT * 0.5, 0.0), Vector3(0.5, GOAL_HEIGHT, GOAL_HALF_Z * 2.0 + 0.6), Color(0.12, 0.38, 0.65))
	_make_static_box("GoalBackRed", Vector3(PITCH_HALF_X + GOAL_DEPTH + 0.25, GOAL_HEIGHT * 0.5, 0.0), Vector3(0.5, GOAL_HEIGHT, GOAL_HALF_Z * 2.0 + 0.6), Color(0.65, 0.16, 0.2))


func _build_goal_frames() -> void:
	_create_single_goal("BlueGoalFrame", -PITCH_HALF_X, -1.0, Color("#38bdf8"))
	_create_single_goal("RedGoalFrame", PITCH_HALF_X, 1.0, Color("#ef4444"))


func _create_single_goal(goal_name: String, x_pos: float, out_sign: float, glow_color: Color) -> void:
	# Glowing posts + crossbar (each StaticBody3D has a BoxShape3D)
	_make_static_box(goal_name + "_PostN", Vector3(x_pos, GOAL_HEIGHT * 0.5, -GOAL_HALF_Z), Vector3(0.28, GOAL_HEIGHT, 0.28), glow_color, true, 0.25, 1.8)
	_make_static_box(goal_name + "_PostS", Vector3(x_pos, GOAL_HEIGHT * 0.5, GOAL_HALF_Z), Vector3(0.28, GOAL_HEIGHT, 0.28), glow_color, true, 0.25, 1.8)
	_make_static_box(goal_name + "_Crossbar", Vector3(x_pos, GOAL_HEIGHT + 0.12, 0.0), Vector3(0.28, 0.26, GOAL_HALF_Z * 2.0 + 0.28), glow_color, true, 0.25, 1.8)

	# Visual glowing goal zone floor & translucent side netting
	var floor_glow := MeshInstance3D.new()
	floor_glow.name = goal_name + "_Zone"
	floor_glow.position = Vector3(x_pos + out_sign * (GOAL_DEPTH * 0.5), 0.015, 0.0)
	var f_box := BoxMesh.new()
	f_box.size = Vector3(GOAL_DEPTH, 0.02, GOAL_HALF_Z * 2.0)
	var f_mat := StandardMaterial3D.new()
	f_mat.albedo_color = Color(glow_color.r, glow_color.g, glow_color.b, 0.45)
	f_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	f_mat.emission_enabled = true
	f_mat.emission = glow_color
	f_mat.emission_energy_multiplier = 1.2
	f_box.material = f_mat
	floor_glow.mesh = f_box
	add_child(floor_glow)

	for side_z in [-GOAL_HALF_Z, GOAL_HALF_Z]:
		var net_side := MeshInstance3D.new()
		net_side.position = Vector3(x_pos + out_sign * (GOAL_DEPTH * 0.5), GOAL_HEIGHT * 0.5, side_z)
		var nb := BoxMesh.new()
		nb.size = Vector3(GOAL_DEPTH, GOAL_HEIGHT, 0.08)
		var nm := StandardMaterial3D.new()
		nm.albedo_color = Color(glow_color.r, glow_color.g, glow_color.b, 0.25)
		nm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		nb.material = nm
		net_side.mesh = nb
		add_child(net_side)


func _build_mushroom_bumpers() -> void:
	var bumper_positions: Array[Vector3] = [
		Vector3(-5.2, 0.0, -4.6),
		Vector3(-5.2, 0.0, 4.6),
		Vector3(5.2, 0.0, -4.6),
		Vector3(5.2, 0.0, 4.6),
	]
	for i in range(bumper_positions.size()):
		var pos: Vector3 = bumper_positions[i]
		var body := StaticBody3D.new()
		body.name = "MushroomBumper_%d" % i
		body.position = pos

		var cs := CollisionShape3D.new()
		var cyl := CylinderShape3D.new()
		cyl.radius = BUMPER_RADIUS
		cyl.height = 1.25
		cs.shape = cyl
		cs.position = Vector3(0.0, 0.625, 0.0)
		body.add_child(cs)
		add_child(body)

		var visual: Node3D = null
		if batch7 != null and FileAccess.file_exists("res://assets/plat_bouncy_mushroom.glb"):
			visual = batch7.load_smart_glb(body, "res://assets/plat_bouncy_mushroom.glb", Vector3.ZERO, 1.05)
		else:
			visual = _build_procedural_mushroom(body)

		bumpers.append({
			"body": body,
			"visual": visual,
			"pos": pos,
		})


func _build_procedural_mushroom(parent: Node3D) -> Node3D:
	var root := Node3D.new()
	root.name = "ProceduralMushroom"
	parent.add_child(root)

	var stem := MeshInstance3D.new()
	var stem_m := CylinderMesh.new()
	stem_m.top_radius = 0.28
	stem_m.bottom_radius = 0.36
	stem_m.height = 0.72
	var stem_mat := StandardMaterial3D.new()
	stem_mat.albedo_color = Color(0.98, 0.94, 0.84)
	stem_m.material = stem_mat
	stem.mesh = stem_m
	stem.position = Vector3(0.0, 0.36, 0.0)
	root.add_child(stem)

	var cap := MeshInstance3D.new()
	var cap_m := SphereMesh.new()
	cap_m.radius = 0.76
	cap_m.height = 0.72
	var cap_mat := StandardMaterial3D.new()
	cap_mat.albedo_color = Color(0.92, 0.24, 0.44)
	cap_mat.emission_enabled = true
	cap_mat.emission = Color(0.95, 0.35, 0.65)
	cap_mat.emission_energy_multiplier = 0.35
	cap_m.material = cap_mat
	cap.mesh = cap_m
	cap.position = Vector3(0.0, 0.85, 0.0)
	root.add_child(cap)
	return root


func _spawn_character(char_name: String, glb_path: String, spawn_pos: Vector3, scale_factor: float, fallback_color: Color, face_dir: Vector3) -> Dictionary:
	var body := CharacterBody3D.new()
	body.name = char_name
	body.position = spawn_pos

	var cs := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.44
	cap.height = 1.28
	cs.shape = cap
	cs.position = Vector3(0.0, 0.64, 0.0)
	body.add_child(cs)
	add_child(body)

	var visual: Node3D = null
	if batch7 != null and FileAccess.file_exists(glb_path):
		visual = batch7.load_smart_glb(body, glb_path, Vector3.ZERO, scale_factor)
	else:
		visual = _build_procedural_actor(body, fallback_color, scale_factor)

	# Team ring marker on ground around feet
	var ring := MeshInstance3D.new()
	var rm := TorusMesh.new()
	rm.inner_radius = 0.52
	rm.outer_radius = 0.64
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = fallback_color
	rmat.emission_enabled = true
	rmat.emission = fallback_color
	rmat.emission_energy_multiplier = 0.9
	rm.material = rmat
	ring.mesh = rm
	ring.position = Vector3(0.0, 0.03, 0.0)
	body.add_child(ring)

	body.rotation.y = atan2(-face_dir.x, -face_dir.z)
	return {"body": body, "visual": visual}


func _build_procedural_actor(parent: Node3D, body_color: Color, scale_factor: float) -> Node3D:
	var root := Node3D.new()
	root.name = "ProceduralActor"
	parent.add_child(root)

	var torso := MeshInstance3D.new()
	var cm := CapsuleMesh.new()
	cm.radius = 0.36 * scale_factor
	cm.height = 1.15 * scale_factor
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = body_color
	cmat.roughness = 0.42
	cm.material = cmat
	torso.mesh = cm
	torso.position = Vector3(0.0, 0.58 * scale_factor, 0.0)
	root.add_child(torso)

	var snout := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(0.38, 0.2, 0.28) * scale_factor
	var smat := StandardMaterial3D.new()
	smat.albedo_color = body_color.lightened(0.35)
	bm.material = smat
	snout.mesh = bm
	snout.position = Vector3(0.0, 0.88 * scale_factor, -0.26 * scale_factor)
	root.add_child(snout)
	return root


func _build_players() -> void:
	var p1 = _spawn_character("P1_Koala", "res://assets/anim_koala_cute.glb", Vector3(-4.2, 0.0, -1.6), 1.15, Color("#38bdf8"), Vector3.RIGHT)
	p1_body = p1["body"]
	p1_visual = p1["visual"]

	var p2 = _spawn_character("P2_DairyCow", "res://assets/anim_dairy_cow.glb", Vector3(-6.4, 0.0, 2.0), 0.96, Color("#60a5fa"), Vector3.RIGHT)
	p2_body = p2["body"]
	p2_visual = p2["visual"]

	var rival = _spawn_character("Rival_BabyTRex", "res://assets/anim_baby_trex.glb", Vector3(5.2, 0.0, 0.0), 1.12, Color("#ef4444"), Vector3.LEFT)
	rival_body = rival["body"]
	rival_visual = rival["visual"]


func _build_mega_ball() -> void:
	ball_node = Node3D.new()
	ball_node.name = "MegaBall"
	ball_node.position = Vector3(0.0, BALL_RADIUS, 0.0)
	ball_node.set_meta("allow_float", true)
	ball_node.set_meta("wishsmith_entity", true)
	add_child(ball_node)

	ball_spin_node = Node3D.new()
	ball_spin_node.name = "MegaBallSpin"
	ball_node.add_child(ball_spin_node)

	var sphere_mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = BALL_RADIUS
	sm.height = BALL_RADIUS * 2.0
	sm.radial_segments = 28
	sm.rings = 16
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.98, 0.98, 1.0)
	mat.roughness = 0.28
	sm.material = mat
	sphere_mi.mesh = sm
	ball_spin_node.add_child(sphere_mi)

	# Glowing gold equatorial band so spin and bounce read clearly
	var band_mi := MeshInstance3D.new()
	var bm := TorusMesh.new()
	bm.inner_radius = BALL_RADIUS * 0.88
	bm.outer_radius = BALL_RADIUS * 1.03
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#facc15")
	bmat.emission_enabled = true
	bmat.emission = Color("#facc15")
	bmat.emission_energy_multiplier = 0.85
	bm.material = bmat
	band_mi.mesh = bm
	ball_spin_node.add_child(band_mi)

	var band_mi2 := MeshInstance3D.new()
	band_mi2.mesh = bm
	band_mi2.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	ball_spin_node.add_child(band_mi2)


func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "MatchHUD"
	add_child(cl)

	hud_score_label = Label.new()
	hud_score_label.name = "ScoreLabel"
	hud_score_label.position = Vector2(24, 16)
	hud_score_label.add_theme_font_size_override("font_size", 26)
	hud_score_label.add_theme_color_override("font_color", Color(1.0, 0.96, 0.72))
	hud_score_label.add_theme_color_override("font_outline_color", Color(0.04, 0.08, 0.14))
	hud_score_label.add_theme_constant_override("outline_size", 6)
	cl.add_child(hud_score_label)

	hud_hint_label = Label.new()
	hud_hint_label.name = "HintLabel"
	hud_hint_label.position = Vector2(24, 676)
	hud_hint_label.add_theme_font_size_override("font_size", 17)
	hud_hint_label.add_theme_color_override("font_color", Color(0.88, 0.95, 1.0))
	hud_hint_label.add_theme_color_override("font_outline_color", Color(0.04, 0.08, 0.14))
	hud_hint_label.add_theme_constant_override("outline_size", 4)
	hud_hint_label.text = "P1 Koala: WASD + Space Dash-Kick  |  P2 Cow: Arrows + Enter (Smart AI when idle)  |  R: Reset"
	cl.add_child(hud_hint_label)
	_update_hud()


func _update_hud() -> void:
	if hud_score_label != null:
		hud_score_label.text = "Dino-Koala Mega Bounce Cup  —  Blue %d  vs  %d Red" % [blue_goals, red_goals]


func _reset_kickoff(drop_ball: bool = true) -> void:
	ball_node.position = Vector3(0.0, BALL_RADIUS + (2.2 if drop_ball else 0.0), 0.0)
	ball_vel = Vector3.ZERO

	p1_body.position = Vector3(-4.2, 0.0, -1.6)
	p1_body.velocity = Vector3.ZERO
	p1_body.rotation.y = atan2(-1.0, 0.0)
	p1_dash_timer = 0.0

	p2_body.position = Vector3(-6.4, 0.0, 2.0)
	p2_body.velocity = Vector3.ZERO
	p2_body.rotation.y = atan2(-1.0, 0.0)
	p2_dash_timer = 0.0

	rival_body.position = Vector3(5.2, 0.0, 0.0)
	rival_body.velocity = Vector3.ZERO
	rival_body.rotation.y = atan2(1.0, 0.0)
	rival_dash_timer = 0.0

	_play_clip_safe(p1_visual, "idle")
	_play_clip_safe(p2_visual, "idle")
	_play_clip_safe(rival_visual, "idle")


func _physics_process(delta: float) -> void:
	var r_down := Input.is_key_pressed(KEY_R)
	if r_down and not r_was_down:
		blue_goals = 0
		red_goals = 0
		goal_reset_timer = 0.0
		_update_hud()
		_reset_kickoff(true)
		_play_voice_safe("race_go.ogg")
		_spawn_popup_safe(Vector3(0.0, 2.4, 0.0), "NEW MATCH!", Color("#facc15"))
	r_was_down = r_down

	if goal_reset_timer > 0.0:
		goal_reset_timer -= delta
		_step_ball(delta, false)
		if goal_reset_timer <= 0.0:
			_reset_kickoff(true)
		return

	_step_p1(delta)
	_step_p2(delta)
	_step_rival(delta)
	_step_ball(delta, true)


func _step_p1(delta: float) -> void:
	p1_dash_cd = maxf(p1_dash_cd - delta, 0.0)
	var move_dir := Vector3.ZERO
	if Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
		move_dir.x -= 1.0
	if Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
		move_dir.x += 1.0
	if Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
		move_dir.z -= 1.0
	if Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
		move_dir.z += 1.0

	var space_down := Input.is_key_pressed(KEY_SPACE)
	var dash_pressed := space_down and not space_was_down
	space_was_down = space_down

	if dash_pressed and p1_dash_cd <= 0.0:
		p1_dash_dir = move_dir.normalized() if move_dir.length_squared() > 0.01 else Vector3(-sin(p1_body.rotation.y), 0.0, -cos(p1_body.rotation.y)).normalized()
		p1_dash_timer = 0.20
		p1_dash_cd = 0.58
		_trigger_dash_kick(p1_body, p1_visual, p1_dash_dir, true)

	p1_dash_timer = _apply_actor_motion(p1_body, p1_visual, move_dir, p1_dash_dir, p1_dash_timer, PLAYER_SPEED, delta)


func _step_p2(delta: float) -> void:
	p2_dash_cd = maxf(p2_dash_cd - delta, 0.0)
	var move_dir := Vector3.ZERO
	if Input.is_key_pressed(KEY_LEFT):
		move_dir.x -= 1.0
	if Input.is_key_pressed(KEY_RIGHT):
		move_dir.x += 1.0
	if Input.is_key_pressed(KEY_UP):
		move_dir.z -= 1.0
	if Input.is_key_pressed(KEY_DOWN):
		move_dir.z += 1.0

	var enter_down := Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var dash_pressed := enter_down and not enter_was_down
	enter_was_down = enter_down

	if move_dir.length_squared() > 0.01 or enter_down:
		p2_manual_timer = 6.0
	else:
		p2_manual_timer = maxf(p2_manual_timer - delta, 0.0)

	if p2_manual_timer > 0.0:
		if dash_pressed and p2_dash_cd <= 0.0:
			p2_dash_dir = move_dir.normalized() if move_dir.length_squared() > 0.01 else Vector3(-sin(p2_body.rotation.y), 0.0, -cos(p2_body.rotation.y)).normalized()
			p2_dash_timer = 0.20
			p2_dash_cd = 0.58
			_trigger_dash_kick(p2_body, p2_visual, p2_dash_dir, true)
		p2_dash_timer = _apply_actor_motion(p2_body, p2_visual, move_dir, p2_dash_dir, p2_dash_timer, PLAYER_SPEED, delta)
	else:
		# Smart AI co-op helper: defend Blue goal if ball is on left half, else attack Red goal
		var ball_xz := Vector3(ball_node.position.x, 0.0, ball_node.position.z)
		var p2_xz := Vector3(p2_body.position.x, 0.0, p2_body.position.z)
		var red_goal := Vector3(PITCH_HALF_X, 0.0, 0.0)
		var blue_goal := Vector3(-PITCH_HALF_X, 0.0, 0.0)

		var target: Vector3
		if ball_xz.x < -2.0:
			var clear_dir := (red_goal - ball_xz).normalized()
			target = ball_xz - clear_dir * 1.15
			if p2_xz.x > ball_xz.x:
				target = (ball_xz + blue_goal) * 0.5
		else:
			var attack_dir := (red_goal - ball_xz).normalized()
			target = ball_xz - attack_dir * 1.45
			# Keep spacing from P1 so cow flanks nicely
			if p1_body.position.distance_to(ball_xz) < 2.6:
				target.z = clampf(target.z + (-2.4 if ball_xz.z > 0.0 else 2.4), -PITCH_HALF_Z + 1.2, PITCH_HALF_Z - 1.2)

		var to_target := target - p2_xz
		if to_target.length() > 0.35:
			move_dir = to_target.normalized()

		var to_ball := ball_xz - p2_xz
		if to_ball.length() < KICK_RANGE and p2_dash_cd <= 0.0 and to_ball.x > -0.2:
			p2_dash_dir = (red_goal - ball_xz).normalized()
			p2_dash_timer = 0.19
			p2_dash_cd = 1.15
			_trigger_dash_kick(p2_body, p2_visual, p2_dash_dir, true)

		p2_dash_timer = _apply_actor_motion(p2_body, p2_visual, move_dir, p2_dash_dir, p2_dash_timer, PLAYER_SPEED * 0.82, delta)


func _step_rival(delta: float) -> void:
	rival_dash_cd = maxf(rival_dash_cd - delta, 0.0)
	var ball_xz := Vector3(ball_node.position.x, 0.0, ball_node.position.z)
	var rival_xz := Vector3(rival_body.position.x, 0.0, rival_body.position.z)
	var blue_goal := Vector3(-PITCH_HALF_X, 0.0, 0.0)

	var attack_dir := (blue_goal - ball_xz).normalized()
	var approach_target := ball_xz - attack_dir * 1.25
	if rival_xz.x < ball_xz.x - 0.5:
		approach_target.z = clampf(ball_xz.z + (2.6 if rival_xz.z >= ball_xz.z else -2.6), -PITCH_HALF_Z + 1.1, PITCH_HALF_Z - 1.1)

	var to_target := approach_target - rival_xz
	var move_dir := to_target.normalized() if to_target.length() > 0.3 else Vector3.ZERO

	var to_ball := ball_xz - rival_xz
	if to_ball.length() < KICK_RANGE and rival_dash_cd <= 0.0 and to_ball.x < 0.35:
		rival_dash_dir = attack_dir
		rival_dash_timer = 0.20
		rival_dash_cd = 1.25
		_trigger_dash_kick(rival_body, rival_visual, rival_dash_dir, false)

	rival_dash_timer = _apply_actor_motion(rival_body, rival_visual, move_dir, rival_dash_dir, rival_dash_timer, PLAYER_SPEED * 0.84, delta)


func _apply_actor_motion(body: CharacterBody3D, visual: Node3D, move_dir: Vector3, dash_dir: Vector3, dash_timer: float, base_speed: float, delta: float) -> float:
	var next_dash := maxf(dash_timer - delta, 0.0)
	if next_dash > 0.0:
		body.velocity.x = dash_dir.x * DASH_SPEED
		body.velocity.z = dash_dir.z * DASH_SPEED
		var target_yaw := atan2(-dash_dir.x, -dash_dir.z)
		body.rotation.y = lerp_angle(body.rotation.y, target_yaw, minf(1.0, delta * 18.0))
	elif move_dir.length_squared() > 0.01:
		var norm := move_dir.normalized()
		body.velocity.x = norm.x * base_speed
		body.velocity.z = norm.z * base_speed
		var target_yaw := atan2(-norm.x, -norm.z)
		body.rotation.y = lerp_angle(body.rotation.y, target_yaw, minf(1.0, delta * 12.0))
		_play_clip_safe(visual, "walk")
	else:
		body.velocity.x = move_toward(body.velocity.x, 0.0, 28.0 * delta)
		body.velocity.z = move_toward(body.velocity.z, 0.0, 28.0 * delta)
		_play_clip_safe(visual, "idle")

	if not body.is_on_floor():
		body.velocity.y -= GRAVITY * delta
	elif body.velocity.y < 0.0:
		body.velocity.y = 0.0

	body.move_and_slide()
	body.position.x = clampf(body.position.x, -PITCH_HALF_X + 0.55, PITCH_HALF_X - 0.55)
	body.position.z = clampf(body.position.z, -PITCH_HALF_Z + 0.55, PITCH_HALF_Z - 0.55)

	# Bounce player if touching a mushroom bumper
	for b_item in bumpers:
		var b_pos: Vector3 = b_item["pos"]
		var d_vec := Vector2(body.position.x - b_pos.x, body.position.z - b_pos.z)
		var min_d := BUMPER_RADIUS + 0.48
		if d_vec.length() < min_d and d_vec.length() > 0.001:
			var n := d_vec.normalized()
			body.position.x = b_pos.x + n.x * min_d
			body.position.z = b_pos.z + n.y * min_d
			body.velocity.y = 8.4
			_squash_safe(b_item["visual"], Vector3(1.25, 0.72, 1.25), 0.18)
			_play_clip_safe(visual, "jump")
			_play_sfx_safe("jump")

	return next_dash


func _trigger_dash_kick(body: CharacterBody3D, visual: Node3D, dash_dir: Vector3, is_human_team: bool) -> void:
	_play_clip_safe(visual, "jump")
	_squash_safe(visual, Vector3(0.85, 1.22, 0.85), 0.16)
	_impulse_wiggle_safe(visual, dash_dir, 1.4)
	_play_sfx_safe("jump")

	var to_ball := ball_node.position - body.position
	var flat_dist := Vector2(to_ball.x, to_ball.z).length()
	if flat_dist <= KICK_RANGE and ball_node.position.y <= 3.2:
		var kick_vec := Vector3(to_ball.x, 0.0, to_ball.z)
		if kick_vec.length_squared() < 0.01:
			kick_vec = dash_dir
		kick_vec = (kick_vec.normalized() * 0.65 + dash_dir * 0.35).normalized()
		ball_vel = Vector3(kick_vec.x * 18.8, 9.6, kick_vec.z * 18.8)

		_squash_safe(ball_node, Vector3(1.38, 0.68, 1.38), 0.2)
		_flash_safe(ball_node, Color(1.0, 0.92, 0.28), 0.14)
		_hitstop_safe(0.045)
		_trauma_safe(0.34)
		_play_sfx_safe("stomp")
		var now_ms := Time.get_ticks_msec()
		if now_ms - last_kick_popup_ms > 450:
			last_kick_popup_ms = now_ms
			var lbl_text := "MEGA KICK!" if is_human_team else "DINO STRIKE!"
			var lbl_col := Color(1.0, 0.9, 0.2) if is_human_team else Color(1.0, 0.42, 0.32)
			_spawn_popup_safe(ball_node.position + Vector3(0.0, 1.3, 0.0), lbl_text, lbl_col)


func _step_ball(delta: float, check_goals: bool) -> void:
	# Gravity & arc integration
	ball_vel.y -= BALL_GRAVITY * delta
	ball_node.position += ball_vel * delta

	# Floor bounce (pitch top at y = 0.0)
	if ball_node.position.y <= BALL_RADIUS:
		ball_node.position.y = BALL_RADIUS
		if ball_vel.y < -2.2:
			var impact_ratio := clampf(absf(ball_vel.y) / 14.0, 0.12, 0.42)
			ball_vel.y = -ball_vel.y * 0.78
			_squash_safe(ball_node, Vector3(1.0 + impact_ratio, 1.0 - impact_ratio * 0.75, 1.0 + impact_ratio), 0.16)
			_play_sfx_safe("putt")
		else:
			ball_vel.y = 0.0

	# Horizontal damping
	var damp := pow(0.988, delta * 60.0) if ball_node.position.y <= BALL_RADIUS + 0.08 else pow(0.996, delta * 60.0)
	ball_vel.x *= damp
	ball_vel.z *= damp

	# Visual ball roll
	if ball_spin_node != null:
		ball_spin_node.rotate_x(ball_vel.z * delta / BALL_RADIUS)
		ball_spin_node.rotate_z(-ball_vel.x * delta / BALL_RADIUS)

	# Actor dribble collisions
	var actors: Array[CharacterBody3D] = [p1_body, p2_body, rival_body]
	for body in actors:
		if body == null:
			continue
		var dx: float = ball_node.position.x - body.position.x
		var dz: float = ball_node.position.z - body.position.z
		var flat_d: float = Vector2(dx, dz).length()
		var min_dist: float = BALL_RADIUS + 0.56
		if flat_d < min_dist and ball_node.position.y < 2.3:
			var nx: float = dx / maxf(flat_d, 0.01)
			var nz: float = dz / maxf(flat_d, 0.01)
			ball_node.position.x = body.position.x + nx * min_dist
			ball_node.position.z = body.position.z + nz * min_dist
			var push_speed: float = maxf(10.8, Vector2(body.velocity.x, body.velocity.z).length() * 1.45)
			ball_vel.x = nx * push_speed
			ball_vel.z = nz * push_speed
			ball_vel.y = maxf(ball_vel.y, 4.8)
			_squash_safe(ball_node, Vector3(0.84, 1.24, 0.84), 0.14)
			_play_sfx_safe("putt")

	# Bouncy mushroom bumper collisions
	for b_item in bumpers:
		var b_pos: Vector3 = b_item["pos"]
		var dx := ball_node.position.x - b_pos.x
		var dz := ball_node.position.z - b_pos.z
		var flat_d := Vector2(dx, dz).length()
		var min_d := BALL_RADIUS + BUMPER_RADIUS
		if flat_d < min_d and ball_node.position.y < 2.4:
			var nx := dx / maxf(flat_d, 0.01)
			var nz := dz / maxf(flat_d, 0.01)
			ball_node.position.x = b_pos.x + nx * min_d
			ball_node.position.z = b_pos.z + nz * min_d
			var horiz_speed := maxf(14.0, Vector2(ball_vel.x, ball_vel.z).length() * 1.18)
			ball_vel.x = nx * horiz_speed
			ball_vel.z = nz * horiz_speed
			ball_vel.y = maxf(ball_vel.y, 9.2)
			_squash_safe(b_item["visual"], Vector3(1.36, 0.64, 1.36), 0.22)
			_squash_safe(ball_node, Vector3(0.76, 1.32, 0.76), 0.18)
			_hitstop_safe(0.035)
			_trauma_safe(0.28)
			_play_sfx_safe("jump")
			var now_ms := Time.get_ticks_msec()
			if now_ms - last_bumper_ms > 350:
				last_bumper_ms = now_ms
				_spawn_popup_safe(b_pos + Vector3(0.0, 1.55, 0.0), "BOING!", Color(0.98, 0.45, 0.96))

	# North / South wall bounces
	var max_z := PITCH_HALF_Z - BALL_RADIUS
	if ball_node.position.z < -max_z:
		ball_node.position.z = -max_z
		ball_vel.z = absf(ball_vel.z) * 0.86
		_squash_safe(ball_node, Vector3(1.16, 1.12, 0.78), 0.12)
		_play_sfx_safe("bank")
	elif ball_node.position.z > max_z:
		ball_node.position.z = max_z
		ball_vel.z = -absf(ball_vel.z) * 0.86
		_squash_safe(ball_node, Vector3(1.16, 1.12, 0.78), 0.12)
		_play_sfx_safe("bank")

	# West / East wall & goal mouth logic
	var in_goal_mouth := absf(ball_node.position.z) < (GOAL_HALF_Z - 0.18) and ball_node.position.y < GOAL_HEIGHT
	var max_x := PITCH_HALF_X - BALL_RADIUS
	if not in_goal_mouth:
		if ball_node.position.x < -max_x:
			ball_node.position.x = -max_x
			ball_vel.x = absf(ball_vel.x) * 0.86
			_squash_safe(ball_node, Vector3(0.78, 1.12, 1.16), 0.12)
			_play_sfx_safe("bank")
		elif ball_node.position.x > max_x:
			ball_node.position.x = max_x
			ball_vel.x = -absf(ball_vel.x) * 0.86
			_squash_safe(ball_node, Vector3(0.78, 1.12, 1.16), 0.12)
			_play_sfx_safe("bank")
	else:
		# Clamp inside goal backstop pocket
		var pocket_x := PITCH_HALF_X + GOAL_DEPTH - BALL_RADIUS * 0.55
		ball_node.position.x = clampf(ball_node.position.x, -pocket_x, pocket_x)
		if check_goals:
			if ball_node.position.x > PITCH_HALF_X + 0.15:
				_score_goal(true)
			elif ball_node.position.x < -(PITCH_HALF_X + 0.15):
				_score_goal(false)


func _score_goal(blue_scored: bool) -> void:
	goal_reset_timer = 1.35
	ball_vel *= 0.25
	_hitstop_safe(0.065)
	_trauma_safe(0.62)
	if blue_scored:
		blue_goals += 1
		_update_hud()
		_play_sfx_safe("victory")
		_play_voice_safe("race_win_player.ogg")
		_play_clip_safe(p1_visual, "wave")
		_play_clip_safe(p2_visual, "wave")
		_spawn_popup_safe(ball_node.position + Vector3(0.0, 1.8, 0.0), "BLUE GOAL!", Color(0.22, 0.78, 0.98))
	else:
		red_goals += 1
		_update_hud()
		_play_sfx_safe("bump")
		_play_clip_safe(rival_visual, "wave")
		_spawn_popup_safe(ball_node.position + Vector3(0.0, 1.8, 0.0), "DINO GOAL!", Color(0.98, 0.36, 0.36))


func _play_sfx_safe(kind: String) -> void:
	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx(kind)


func _play_clip_safe(entity: Node3D, clip_name: String) -> void:
	if batch7 != null and is_instance_valid(entity) and batch7.has_method("play_clip"):
		batch7.play_clip(entity, clip_name, 0.14)


func _play_voice_safe(clip_filename: String) -> void:
	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice(clip_filename)


func _squash_safe(node: Node3D, scale_vec: Vector3, dur: float) -> void:
	if juicee != null and is_instance_valid(node) and juicee.has_method("squash_stretch"):
		juicee.squash_stretch(node, scale_vec, dur)


func _hitstop_safe(dur: float) -> void:
	if juicee != null and juicee.has_method("hitstop"):
		juicee.hitstop(dur)


func _trauma_safe(amount: float) -> void:
	if juicee != null and juicee.has_method("add_trauma"):
		juicee.add_trauma(amount)


func _spawn_popup_safe(world_pos: Vector3, text: String, color: Color) -> void:
	if juicee != null and juicee.has_method("spawn_popup"):
		juicee.spawn_popup(self, world_pos, text, color)


func _flash_safe(node: Node3D, color: Color, dur: float) -> void:
	if juicee != null and is_instance_valid(node) and juicee.has_method("flash_node"):
		juicee.flash_node(node, color, dur)


func _impulse_wiggle_safe(entity: Node3D, dir: Vector3, strength: float) -> void:
	if not is_instance_valid(entity):
		return
	if entity.has_meta("wiggle"):
		var w = entity.get_meta("wiggle")
		if is_instance_valid(w) and w.has_method("impulse"):
			w.impulse(dir, strength)
