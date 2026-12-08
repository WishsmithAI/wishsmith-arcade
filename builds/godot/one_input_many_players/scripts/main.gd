# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Four-Button Barnyard Bonanza (Godot 4.4.1 3D)
## MIT License — One-Button 4P Party Medley with Energetic AI Takeover & Juicee/Batch7 Bridges

const STAGE_RADIUS := 6.2
const ROUND_DURATION := 14.0
const PODIUM_DURATION := 5.0
const AI_IDLE_TAKEOVER_S := 6.5

const ROUND_NAMES := [
	"Round 1/3: Sweeper Beam Jump",
	"Round 2/3: Bumper Hop Sumo",
	"Round 3/3: Balloon Pop Bonanza",
	"Winner Podium Celebration"
]

const ROUND_HINTS := [
	"Press your button to JUMP over the spinning sweeper beam!",
	"Press your button to HOP-SLAM rivals off the circular stage!",
	"Press your button to SUPER-LEAP and pop floating party balloons!",
	"Celebrate on the podium! Press R anytime for a fresh medley."
]

var sfx: Node = null
var juicee: Node = null
var batch7: Node = null

var _cam: Camera3D = null
var _hud_title: Label = null
var _hud_scores: Label = null
var _hud_hint: Label = null

var _sweeper_pivot: Node3D = null
var _sweeper_beam: MeshInstance3D = null
var _sweeper_angle: float = 0.0
var _sweeper_dir: float = 1.0

var _players: Array[Dictionary] = []
var _balloons: Array[Dictionary] = []
var _confetti: Array[Dictionary] = []

var _round_idx: int = 0
var _round_timer: float = ROUND_DURATION
var _elapsed_s: float = 0.0
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	_rng.randomize()
	_load_bridges()
	_setup_environment()
	_build_stage()
	_load_stage_props()
	_spawn_players()
	_build_sweeper()
	_build_hud()
	_start_round(0)
	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("guide_party_start.ogg")


func _load_bridges() -> void:
	if FileAccess.file_exists("res://scripts/sfxr.gd"):
		var sfx_res = load("res://scripts/sfxr.gd")
		if sfx_res is Script:
			sfx = sfx_res.new()
			if sfx != null:
				sfx.name = "Sfxr"
				add_child(sfx)

	if FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
		var juicee_res = load("res://scripts/juicee_bridge.gd")
		if juicee_res is Script:
			juicee = juicee_res.new()
			if juicee != null:
				juicee.name = "JuiceeBridge"
				add_child(juicee)

	if FileAccess.file_exists("res://scripts/batch7_animator.gd"):
		var b7_res = load("res://scripts/batch7_animator.gd")
		if b7_res is Script:
			batch7 = b7_res.new()
			if batch7 != null:
				batch7.name = "Batch7Animator"
				add_child(batch7)


func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#ec4899").darkened(0.25)
	sky_mat.sky_horizon_color = Color("#ec4899").lightened(0.28)
	sky_mat.ground_bottom_color = Color(0.14, 0.22, 0.16)
	sky_mat.ground_horizon_color = Color(0.45, 0.68, 0.42)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.72

	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "SunLight"
	sun.rotation_degrees = Vector3(-48.0, 28.0, 0.0)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	add_child(sun)

	_cam = Camera3D.new()
	_cam.name = "MainCamera"
	_cam.position = Vector3(0.0, 9.2, 11.4)
	_cam.current = true
	add_child(_cam)
	_cam.look_at(Vector3(0.0, 0.75, 0.0), Vector3.UP)

	if juicee != null and juicee.has_method("attach_camera"):
		juicee.attach_camera(_cam)


func _build_stage() -> void:
	var stage := StaticBody3D.new()
	stage.name = "PartyStage"
	stage.position = Vector3(0.0, -0.4, 0.0)

	var stage_mesh_inst := MeshInstance3D.new()
	stage_mesh_inst.name = "StageMesh"
	var cyl := CylinderMesh.new()
	cyl.top_radius = STAGE_RADIUS
	cyl.bottom_radius = STAGE_RADIUS + 0.35
	cyl.height = 0.8
	cyl.radial_segments = 48
	var stage_mat := StandardMaterial3D.new()
	stage_mat.albedo_color = Color("#fde047")
	stage_mat.roughness = 0.78
	cyl.material = stage_mat
	stage_mesh_inst.mesh = cyl
	stage.add_child(stage_mesh_inst)

	var stage_col := CollisionShape3D.new()
	stage_col.name = "StageCollision"
	var cyl_shape := CylinderShape3D.new()
	cyl_shape.radius = STAGE_RADIUS
	cyl_shape.height = 0.8
	stage_col.shape = cyl_shape
	stage.add_child(stage_col)
	add_child(stage)

	# Visual rim & center medallion
	var stage_rim := MeshInstance3D.new()
	stage_rim.name = "StageRim"
	stage_rim.set_meta("allow_buried", true)
	var torus := TorusMesh.new()
	torus.inner_radius = STAGE_RADIUS - 0.16
	torus.outer_radius = STAGE_RADIUS + 0.08
	torus.rings = 48
	var rim_mat := StandardMaterial3D.new()
	rim_mat.albedo_color = Color("#38bdf8")
	rim_mat.roughness = 0.35
	torus.material = rim_mat
	stage_rim.mesh = torus
	stage_rim.position = Vector3(0.0, 0.02, 0.0)
	add_child(stage_rim)

	var center_disc := MeshInstance3D.new()
	center_disc.name = "CenterMedallion"
	var disc_mesh := CylinderMesh.new()
	disc_mesh.top_radius = 1.65
	disc_mesh.bottom_radius = 1.65
	disc_mesh.height = 0.03
	var disc_mat := StandardMaterial3D.new()
	disc_mat.albedo_color = Color(0.95, 0.82, 0.32)
	disc_mat.roughness = 0.5
	disc_mesh.material = disc_mat
	center_disc.mesh = disc_mesh
	center_disc.position = Vector3(0.0, 0.015, 0.0)
	add_child(center_disc)


func _load_stage_props() -> void:
	# Grounded side plinths for cannons and rear plinth for winner podium
	var prop_specs := [
		{"path": "res://assets/party_cannon_confetti.glb", "pos": Vector3(-6.9, 0.0, -3.4), "rot_y": 0.65, "scale": 1.15, "name": "CannonLeft"},
		{"path": "res://assets/party_cannon_confetti.glb", "pos": Vector3(6.9, 0.0, -3.4), "rot_y": -0.65, "scale": 1.15, "name": "CannonRight"},
		{"path": "res://assets/party_podium_winners.glb", "pos": Vector3(0.0, 0.0, -7.1), "rot_y": 0.0, "scale": 1.2, "name": "WinnerPodium"},
	]
	for spec in prop_specs:
		var p_pos: Vector3 = spec["pos"] as Vector3
		_create_grounded_plinth(String(spec["name"]) + "Plinth", Vector3(p_pos.x, -0.2, p_pos.z), Vector3(2.4, 0.4, 2.4))
		var prop_node: Node3D = _smart_load(self, String(spec["path"]), p_pos, float(spec["scale"]), Color("#38bdf8"))
		if prop_node != null:
			prop_node.name = String(spec["name"])
			prop_node.rotation.y = float(spec["rot_y"])
			_sanitize_loaded_physics(prop_node, false)


func _create_grounded_plinth(plinth_name: String, pos: Vector3, sz: Vector3) -> void:
	var sb := StaticBody3D.new()
	sb.name = plinth_name
	sb.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.24, 0.28, 0.36)
	mat.roughness = 0.85
	bm.material = mat
	mi.mesh = bm
	sb.add_child(mi)
	var cs := CollisionShape3D.new()
	var bshape := BoxShape3D.new()
	bshape.size = sz
	cs.shape = bshape
	sb.add_child(cs)
	add_child(sb)


func _spawn_players() -> void:
	var defs := [
		{"name": "Koala", "glb": "res://assets/anim_koala_cute.glb", "color": Color("#38bdf8"), "key": "SPACE", "slot": 0},
		{"name": "Penguin", "glb": "res://assets/anim_penguin_waddle.glb", "color": Color("#f472b6"), "key": "ENTER", "slot": 1},
		{"name": "Red Panda", "glb": "res://assets/anim_red_panda.glb", "color": Color("#facc15"), "key": "Q", "slot": 2},
		{"name": "Rain Frog", "glb": "res://assets/anim_rain_frog.glb", "color": Color("#4ade80"), "key": "P", "slot": 3}
	]
	var start_angles := [0.0, PI * 0.5, PI, PI * 1.5]
	for i in range(defs.size()):
		var d: Dictionary = defs[i]
		var col_val: Color = d["color"] as Color
		var ang: float = float(start_angles[i])
		var start_pos := Vector3(cos(ang) * 3.5, 0.0, sin(ang) * 3.5)

		var body := CharacterBody3D.new()
		body.name = "Player%d" % i
		body.position = start_pos

		var cs := CollisionShape3D.new()
		cs.name = "PlayerCollision"
		var cap := CapsuleShape3D.new()
		cap.radius = 0.36
		cap.height = 1.15
		cs.shape = cap
		cs.position = Vector3(0.0, 0.575, 0.0)
		body.add_child(cs)

		var pivot := Node3D.new()
		pivot.name = "VisualPivot"
		body.add_child(pivot)

		var entity: Node3D = _smart_load(pivot, String(d["glb"]), Vector3.ZERO, 1.0, col_val)
		if entity != null:
			_sanitize_loaded_physics(entity, true)

		# Player floor ring & aim arrow
		var ring := MeshInstance3D.new()
		ring.name = "PlayerRing"
		var ring_mesh := TorusMesh.new()
		ring_mesh.inner_radius = 0.44
		ring_mesh.outer_radius = 0.56
		ring_mesh.rings = 20
		var ring_mat := StandardMaterial3D.new()
		ring_mat.albedo_color = col_val
		ring_mat.emission_enabled = true
		ring_mat.emission = col_val * 0.45
		ring_mesh.material = ring_mat
		ring.mesh = ring_mesh
		ring.position = Vector3(0.0, 0.04, 0.0)
		body.add_child(ring)

		var arrow := MeshInstance3D.new()
		arrow.name = "AimArrow"
		var prism := PrismMesh.new()
		prism.size = Vector3(0.28, 0.28, 0.08)
		var arrow_mat := StandardMaterial3D.new()
		arrow_mat.albedo_color = col_val.lightened(0.2)
		arrow_mat.emission_enabled = true
		arrow_mat.emission = col_val * 0.5
		prism.material = arrow_mat
		arrow.mesh = prism
		arrow.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		arrow.position = Vector3(0.0, 0.08, 0.72)
		pivot.add_child(arrow)

		var tag := Label3D.new()
		tag.name = "NameTag"
		tag.text = "P%d %s" % [i + 1, String(d["name"])]
		tag.modulate = col_val.lightened(0.25)
		tag.outline_modulate = Color(0.06, 0.08, 0.14, 0.95)
		tag.outline_size = 8
		tag.font_size = 34
		tag.pixel_size = 0.011
		tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		tag.position = Vector3(0.0, 1.85, 0.0)
		body.add_child(tag)

		add_child(body)
		_players.append({
			"slot": i,
			"name": String(d["name"]),
			"key": String(d["key"]),
			"color": col_val,
			"body": body,
			"pivot": pivot,
			"entity": entity,
			"tag": tag,
			"score": 0,
			"human": false,
			"last_input_s": -99.0,
			"orbit_angle": ang,
			"aim_angle": ang + PI * 0.5,
			"dash_cd": 0.0,
			"dash_timer": 0.0,
			"invuln_timer": 0.0,
			"ai_cd": 0.35 + float(i) * 0.18,
			"ring_out_timer": 0.0,
			"last_hitter": -1,
			"beam_cleared": false
		})


func _build_sweeper() -> void:
	_sweeper_pivot = Node3D.new()
	_sweeper_pivot.name = "SweeperPivot"
	add_child(_sweeper_pivot)

	var hub := MeshInstance3D.new()
	hub.name = "SweeperHub"
	var hub_mesh := CylinderMesh.new()
	hub_mesh.top_radius = 0.55
	hub_mesh.bottom_radius = 0.72
	hub_mesh.height = 0.9
	var hub_mat := StandardMaterial3D.new()
	hub_mat.albedo_color = Color(0.95, 0.35, 0.25)
	hub_mat.roughness = 0.4
	hub_mesh.material = hub_mat
	hub.mesh = hub_mesh
	hub.position = Vector3(0.0, 0.45, 0.0)
	_sweeper_pivot.add_child(hub)

	_sweeper_beam = MeshInstance3D.new()
	_sweeper_beam.name = "SweeperBeam"
	_sweeper_beam.set_meta("allow_float", true)
	var beam_mesh := CylinderMesh.new()
	beam_mesh.top_radius = 0.18
	beam_mesh.bottom_radius = 0.18
	beam_mesh.height = 5.6
	var beam_mat := StandardMaterial3D.new()
	beam_mat.albedo_color = Color(1.0, 0.22, 0.28)
	beam_mat.emission_enabled = true
	beam_mat.emission = Color(1.0, 0.35, 0.12)
	beam_mat.emission_energy_multiplier = 0.9
	beam_mesh.material = beam_mat
	_sweeper_beam.mesh = beam_mesh
	_sweeper_beam.rotation_degrees = Vector3(0.0, 0.0, 90.0)
	_sweeper_beam.position = Vector3(2.95, 0.42, 0.0)
	_sweeper_pivot.add_child(_sweeper_beam)


func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "HudLayer"
	add_child(cl)

	_hud_title = Label.new()
	_hud_title.name = "HudTitle"
	_hud_title.position = Vector2(20.0, 14.0)
	_hud_title.add_theme_font_size_override("font_size", 22)
	_hud_title.add_theme_color_override("font_color", Color(1.0, 0.94, 0.45))
	_hud_title.add_theme_color_override("font_outline_color", Color(0.05, 0.07, 0.12))
	_hud_title.add_theme_constant_override("outline_size", 5)
	cl.add_child(_hud_title)

	_hud_scores = Label.new()
	_hud_scores.name = "HudScores"
	_hud_scores.position = Vector2(20.0, 56.0)
	_hud_scores.add_theme_font_size_override("font_size", 18)
	_hud_scores.add_theme_color_override("font_color", Color(0.95, 0.98, 1.0))
	_hud_scores.add_theme_color_override("font_outline_color", Color(0.05, 0.07, 0.12))
	_hud_scores.add_theme_constant_override("outline_size", 4)
	cl.add_child(_hud_scores)

	_hud_hint = Label.new()
	_hud_hint.name = "HudHint"
	_hud_hint.position = Vector2(20.0, 682.0)
	_hud_hint.add_theme_font_size_override("font_size", 16)
	_hud_hint.add_theme_color_override("font_color", Color(0.82, 0.95, 1.0))
	_hud_hint.add_theme_color_override("font_outline_color", Color(0.05, 0.07, 0.12))
	_hud_hint.add_theme_constant_override("outline_size", 4)
	cl.add_child(_hud_hint)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var ke := event as InputEventKey
		if ke.keycode == KEY_SPACE:
			_on_player_button(0, true)
		elif ke.keycode == KEY_ENTER or ke.keycode == KEY_KP_ENTER:
			_on_player_button(1, true)
		elif ke.keycode == KEY_Q:
			_on_player_button(2, true)
		elif ke.keycode == KEY_P:
			_on_player_button(3, true)
		elif ke.keycode == KEY_R:
			_restart_medley()
	elif event is InputEventJoypadButton and event.pressed:
		var jb := event as InputEventJoypadButton
		if jb.device >= 0 and jb.device < 4:
			_on_player_button(jb.device, true)


func _restart_medley() -> void:
	for p in _players:
		p["score"] = 0
	_start_round(0)
	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("guide_party_start.ogg")


func _start_round(idx: int) -> void:
	_round_idx = idx
	_round_timer = PODIUM_DURATION if idx == 3 else ROUND_DURATION
	_clear_balloons()

	if _sweeper_pivot != null:
		_sweeper_pivot.visible = (idx == 0)
	_sweeper_angle = 0.0
	_sweeper_dir = 1.0

	var start_angles := [0.0, PI * 0.5, PI, PI * 1.5]
	for i in range(_players.size()):
		var p: Dictionary = _players[i]
		var body := p["body"] as CharacterBody3D
		var entity: Node3D = p["entity"] as Node3D
		var ang: float = float(start_angles[i])
		var rad: float = 3.6 if idx == 0 else (2.7 if idx == 1 else 3.1)
		if idx == 3:
			rad = 2.6
		body.position = Vector3(cos(ang) * rad, 0.0, sin(ang) * rad)
		body.velocity = Vector3.ZERO
		p["orbit_angle"] = ang
		p["aim_angle"] = ang + PI * 0.5
		p["dash_cd"] = 0.0
		p["dash_timer"] = 0.0
		p["invuln_timer"] = 0.0
		p["ring_out_timer"] = 0.0
		p["last_hitter"] = -1
		p["beam_cleared"] = false
		if entity != null and batch7 != null and batch7.has_method("play_clip"):
			batch7.play_clip(entity, "walk" if idx < 3 else "wave")

	if idx == 2:
		for _b in range(8):
			_spawn_balloon()

	if idx == 3:
		_enter_podium()
	else:
		_juice_popup(Vector3(0.0, 2.6, 0.0), String(ROUND_NAMES[idx]), Color(1.0, 0.92, 0.35))
		if sfx != null and sfx.has_method("play_sfx"):
			sfx.play_sfx("victory" if idx == 0 else "coin")

	_update_hud()


func _enter_podium() -> void:
	var best_idx: int = 0
	var best_score: int = -999
	for i in range(_players.size()):
		var sc: int = int(_players[i]["score"])
		if sc > best_score:
			best_score = sc
			best_idx = i

	var podium_spots := [
		Vector3(0.0, 0.4, 0.0),
		Vector3(-2.4, 0.0, 1.3),
		Vector3(2.4, 0.0, 1.3),
		Vector3(0.0, 0.0, 2.6)
	]
	var rank_slot: int = 1
	for i in range(_players.size()):
		var p: Dictionary = _players[i]
		var body := p["body"] as CharacterBody3D
		var pivot := p["pivot"] as Node3D
		var entity: Node3D = p["entity"] as Node3D
		if i == best_idx:
			body.position = podium_spots[0]
			pivot.rotation.y = 0.0
		else:
			body.position = podium_spots[mini(rank_slot, podium_spots.size() - 1)]
			pivot.rotation.y = 0.0
			rank_slot += 1
		body.velocity = Vector3.ZERO
		if entity != null and batch7 != null and batch7.has_method("play_clip"):
			batch7.play_clip(entity, "wave" if i == best_idx else "idle")

	var win_p: Dictionary = _players[best_idx]
	_juice_popup(Vector3(0.0, 2.8, 0.0), "WINNER: P%d %s!" % [best_idx + 1, String(win_p["name"])], win_p["color"] as Color)
	_spawn_confetti_burst(Vector3(-6.2, 1.6, -3.0), 14)
	_spawn_confetti_burst(Vector3(6.2, 1.6, -3.0), 14)
	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("victory")
	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("guide_party_win.ogg")


func _on_player_button(slot: int, is_human: bool) -> void:
	if slot < 0 or slot >= _players.size():
		return
	var p: Dictionary = _players[slot]
	if is_human:
		p["human"] = true
		p["last_input_s"] = _elapsed_s
	if float(p["ring_out_timer"]) > 0.0 or _round_idx >= 3:
		return

	var body := p["body"] as CharacterBody3D
	var pivot := p["pivot"] as Node3D
	var entity: Node3D = p["entity"] as Node3D
	var col_val: Color = p["color"] as Color

	if _round_idx == 0:
		# Round 1: Jump over sweeper beam
		if body.is_on_floor() or body.position.y <= 0.12:
			body.velocity.y = 9.6
			_play_critter_action(entity, pivot, "jump", Vector3(0.76, 1.32, 0.76), Vector3.UP)
			if sfx != null and sfx.has_method("play_sfx"):
				sfx.play_sfx("jump")
		else:
			# Mid-air double tuck for crisp feeling
			_juice_squash(pivot, Vector3(0.84, 1.2, 0.84), 0.12)
	elif _round_idx == 1:
		# Round 2: Bumper Hop-Slam along aim_angle
		if float(p["dash_cd"]) <= 0.0:
			var ang: float = float(p["aim_angle"])
			var dir := Vector3(sin(ang), 0.0, cos(ang))
			body.velocity.x = dir.x * 10.2
			body.velocity.z = dir.z * 10.2
			if body.is_on_floor() or body.position.y <= 0.15:
				body.velocity.y = 5.4
			p["dash_cd"] = 0.55
			p["dash_timer"] = 0.28
			_play_critter_action(entity, pivot, "jump", Vector3(1.24, 0.80, 1.24), dir)
			_juice_popup(body.global_position + Vector3(0.0, 1.4, 0.0), "HOP!", col_val)
			if sfx != null and sfx.has_method("play_sfx"):
				sfx.play_sfx("stomp")
	elif _round_idx == 2:
		# Round 3: Balloon Pop Super-Leap
		if body.is_on_floor() or body.position.y <= 0.18:
			var ang: float = float(p["aim_angle"])
			var dir := Vector3(sin(ang), 0.0, cos(ang))
			body.velocity.x = dir.x * 6.5
			body.velocity.z = dir.z * 6.5
			body.velocity.y = 10.4
			_play_critter_action(entity, pivot, "jump", Vector3(0.74, 1.35, 0.74), dir)
			if sfx != null and sfx.has_method("play_sfx"):
				sfx.play_sfx("jump")


func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	_elapsed_s += dt
	_round_timer = maxf(0.0, _round_timer - dt)

	if _round_timer <= 0.0:
		if _round_idx < 3:
			_start_round(_round_idx + 1)
		else:
			_restart_medley()
		return

	for p in _players:
		if bool(p["human"]) and (_elapsed_s - float(p["last_input_s"])) > AI_IDLE_TAKEOVER_S:
			p["human"] = false

	if _round_idx == 0:
		_step_round_sweeper(dt)
	elif _round_idx == 1:
		_step_round_sumo(dt)
	elif _round_idx == 2:
		_step_round_balloons(dt)
	else:
		_step_podium(dt)

	_step_confetti(dt)
	_update_hud()


func _step_round_sweeper(dt: float) -> void:
	if _round_timer < ROUND_DURATION * 0.45:
		_sweeper_dir = -1.0
	var speed: float = (2.25 + (ROUND_DURATION - _round_timer) * 0.11) * _sweeper_dir
	var prev_beam_ang: float = fposmod(_sweeper_angle, TAU)
	_sweeper_angle += speed * dt
	if _sweeper_pivot != null:
		_sweeper_pivot.rotation.y = -_sweeper_angle

	var beam_ang: float = fposmod(_sweeper_angle, TAU)
	for p in _players:
		var body := p["body"] as CharacterBody3D
		var pivot := p["pivot"] as Node3D
		var entity: Node3D = p["entity"] as Node3D
		p["invuln_timer"] = maxf(0.0, float(p["invuln_timer"]) - dt)

		var orb_speed: float = 0.55 if (int(p["slot"]) % 2 == 0) else -0.55
		var orbit_ang: float = float(p["orbit_angle"]) + orb_speed * dt
		p["orbit_angle"] = orbit_ang
		var target_xz := Vector3(cos(orbit_ang) * 3.6, 0.0, sin(orbit_ang) * 3.6)
		var to_target := Vector2(target_xz.x - body.position.x, target_xz.z - body.position.z)
		body.velocity.x = to_target.x * 5.2
		body.velocity.z = to_target.y * 5.2

		var face_ang: float = atan2(body.velocity.x, body.velocity.z)
		p["aim_angle"] = face_ang
		pivot.rotation.y = face_ang

		if not body.is_on_floor():
			body.velocity.y -= 24.0 * dt
		body.move_and_slide()
		if body.is_on_floor() and entity != null and batch7 != null and batch7.has_method("play_clip"):
			batch7.play_clip(entity, "walk")

		# Energetic AI takeover for unpressed players
		var p_ang: float = fposmod(atan2(body.position.z, body.position.x), TAU)
		var ang_diff: float = absf(_wrap_angle_diff(p_ang, beam_ang))
		if not bool(p["human"]):
			p["ai_cd"] = maxf(0.0, float(p["ai_cd"]) - dt)
			var approaching: bool = ang_diff < 0.62 and absf(_wrap_angle_diff(p_ang, prev_beam_ang)) > ang_diff * 0.7
			if approaching and float(p["ai_cd"]) <= 0.0 and body.is_on_floor():
				_on_player_button(int(p["slot"]), false)
				p["ai_cd"] = 0.55

		# Beam pass / hit check
		if ang_diff < 0.22:
			if body.position.y >= 0.58:
				if not bool(p["beam_cleared"]):
					p["beam_cleared"] = true
					p["score"] = int(p["score"]) + 1
					_juice_popup(body.global_position + Vector3(0.0, 1.5, 0.0), "CLEAN! +1", p["color"] as Color)
					if sfx != null and sfx.has_method("play_sfx"):
						sfx.play_sfx("coin")
			elif float(p["invuln_timer"]) <= 0.0:
				p["invuln_timer"] = 0.9
				p["beam_cleared"] = true
				body.velocity.y = 4.8
				_juice_hitstop(0.035)
				_juice_trauma(0.28)
				_juice_flash(entity, Color(1.0, 0.35, 0.25), 0.16)
				_juice_squash(pivot, Vector3(1.36, 0.68, 1.36), 0.2)
				_juice_popup(body.global_position + Vector3(0.0, 1.5, 0.0), "BONK!", Color(1.0, 0.35, 0.25))
				if sfx != null and sfx.has_method("play_sfx"):
					sfx.play_sfx("bump")
		elif ang_diff > 0.65:
			p["beam_cleared"] = false


func _step_round_sumo(dt: float) -> void:
	for p in _players:
		var body := p["body"] as CharacterBody3D
		var pivot := p["pivot"] as Node3D
		var entity: Node3D = p["entity"] as Node3D
		p["dash_cd"] = maxf(0.0, float(p["dash_cd"]) - dt)
		p["dash_timer"] = maxf(0.0, float(p["dash_timer"]) - dt)

		if float(p["ring_out_timer"]) > 0.0:
			p["ring_out_timer"] = float(p["ring_out_timer"]) - dt
			body.velocity.y -= 24.0 * dt
			body.move_and_slide()
			if float(p["ring_out_timer"]) <= 0.0:
				var resp_ang: float = _rng.randf_range(0.0, TAU)
				body.position = Vector3(cos(resp_ang) * 2.2, 1.2, sin(resp_ang) * 2.2)
				body.velocity = Vector3.ZERO
				p["last_hitter"] = -1
				_juice_squash(pivot, Vector3(0.8, 1.25, 0.8), 0.18)
			continue

		var aim_ang: float = float(p["aim_angle"])
		if not bool(p["human"]):
			# AI aims toward closest active rival or back to stage center if near rim
			var dist_center: float = Vector2(body.position.x, body.position.z).length()
			var desired_ang: float = aim_ang
			if dist_center > 4.2:
				desired_ang = atan2(-body.position.x, -body.position.z)
			else:
				var nearest_idx: int = _find_nearest_rival(int(p["slot"]))
				if nearest_idx >= 0:
					var rv_body := _players[nearest_idx]["body"] as CharacterBody3D
					desired_ang = atan2(rv_body.position.x - body.position.x, rv_body.position.z - body.position.z)
			aim_ang = lerp_angle(aim_ang, desired_ang, clampf(dt * 4.2, 0.0, 1.0))
			p["ai_cd"] = maxf(0.0, float(p["ai_cd"]) - dt)
			if float(p["ai_cd"]) <= 0.0 and float(p["dash_cd"]) <= 0.0:
				_on_player_button(int(p["slot"]), false)
				p["ai_cd"] = _rng.randf_range(0.85, 1.35)
		else:
			# One-button human: continuous sweep rotation so pressing button dashes along arrow
			aim_ang += (2.4 if (int(p["slot"]) % 2 == 0) else -2.4) * dt
		p["aim_angle"] = aim_ang
		pivot.rotation.y = aim_ang

		if float(p["dash_timer"]) <= 0.0:
			var trot := Vector3(sin(aim_ang), 0.0, cos(aim_ang)) * 2.4
			var inward := Vector3(-body.position.x, 0.0, -body.position.z) * 0.35
			body.velocity.x = lerpf(body.velocity.x, trot.x + inward.x, clampf(dt * 5.0, 0.0, 1.0))
			body.velocity.z = lerpf(body.velocity.z, trot.z + inward.z, clampf(dt * 5.0, 0.0, 1.0))

		if not body.is_on_floor():
			body.velocity.y -= 24.0 * dt
		body.move_and_slide()
		if body.is_on_floor() and entity != null and batch7 != null and batch7.has_method("play_clip"):
			batch7.play_clip(entity, "walk")

		# Ring-out detection
		var radial: float = Vector2(body.position.x, body.position.z).length()
		if radial > STAGE_RADIUS + 0.15 or body.position.y < -1.1:
			p["ring_out_timer"] = 1.15
			_juice_trauma(0.42)
			_juice_popup(body.global_position + Vector3(0.0, 1.4, 0.0), "RING OUT!", Color(1.0, 0.4, 0.3))
			if sfx != null and sfx.has_method("play_sfx"):
				sfx.play_sfx("hole")
			var hitter: int = int(p["last_hitter"])
			if hitter >= 0 and hitter < _players.size() and hitter != int(p["slot"]):
				_players[hitter]["score"] = int(_players[hitter]["score"]) + 3
				var h_body := _players[hitter]["body"] as CharacterBody3D
				_juice_popup(h_body.global_position + Vector3(0.0, 1.7, 0.0), "KO! +3", _players[hitter]["color"] as Color)

	# Player-vs-player sumo bumps
	for i in range(_players.size()):
		if float(_players[i]["ring_out_timer"]) > 0.0:
			continue
		for j in range(i + 1, _players.size()):
			if float(_players[j]["ring_out_timer"]) > 0.0:
				continue
			var ba := _players[i]["body"] as CharacterBody3D
			var bb := _players[j]["body"] as CharacterBody3D
			var diff := Vector3(bb.position.x - ba.position.x, 0.0, bb.position.z - ba.position.z)
			var d: float = diff.length()
			if d < 0.94 and d > 0.001:
				var n := diff / d
				var a_dashing: bool = float(_players[i]["dash_timer"]) > 0.0
				var b_dashing: bool = float(_players[j]["dash_timer"]) > 0.0
				var push_b: float = 11.2 if a_dashing else 6.8
				var push_a: float = 11.2 if b_dashing else 6.8
				ba.velocity.x = -n.x * push_a
				ba.velocity.z = -n.z * push_a
				bb.velocity.x = n.x * push_b
				bb.velocity.z = n.z * push_b
				_players[i]["last_hitter"] = j
				_players[j]["last_hitter"] = i
				_juice_hitstop(0.04)
				_juice_trauma(0.32)
				_juice_flash(_players[i]["entity"] as Node3D, Color.WHITE, 0.12)
				_juice_flash(_players[j]["entity"] as Node3D, Color.WHITE, 0.12)
				_juice_squash(_players[i]["pivot"] as Node3D, Vector3(1.3, 0.72, 1.3), 0.16)
				_juice_squash(_players[j]["pivot"] as Node3D, Vector3(1.3, 0.72, 1.3), 0.16)
				if sfx != null and sfx.has_method("play_sfx"):
					sfx.play_sfx("bump")


func _step_round_balloons(dt: float) -> void:
	for b in _balloons:
		var bnode := b["node"] as Node3D
		var base_y: float = float(b["base_y"])
		var phase: float = float(b["phase"])
		bnode.position.y = base_y + sin(_elapsed_s * 2.8 + phase) * 0.25
		bnode.rotation.y += dt * 1.4

	for p in _players:
		var body := p["body"] as CharacterBody3D
		var pivot := p["pivot"] as Node3D
		var entity: Node3D = p["entity"] as Node3D
		var aim_ang: float = float(p["aim_angle"])

		if not bool(p["human"]):
			var nearest_b: Dictionary = _find_nearest_balloon(body.position)
			if not nearest_b.is_empty():
				var bn := nearest_b["node"] as Node3D
				var desired_ang: float = atan2(bn.position.x - body.position.x, bn.position.z - body.position.z)
				aim_ang = lerp_angle(aim_ang, desired_ang, clampf(dt * 4.8, 0.0, 1.0))
				var horiz_d: float = Vector2(bn.position.x - body.position.x, bn.position.z - body.position.z).length()
				p["ai_cd"] = maxf(0.0, float(p["ai_cd"]) - dt)
				if horiz_d < 1.9 and float(p["ai_cd"]) <= 0.0 and body.is_on_floor():
					_on_player_button(int(p["slot"]), false)
					p["ai_cd"] = 0.65
		else:
			aim_ang += (2.1 if (int(p["slot"]) % 2 == 0) else -2.1) * dt
		p["aim_angle"] = aim_ang
		pivot.rotation.y = aim_ang

		if body.is_on_floor():
			var dir := Vector3(sin(aim_ang), 0.0, cos(aim_ang))
			body.velocity.x = dir.x * 3.8
			body.velocity.z = dir.z * 3.8
			if entity != null and batch7 != null and batch7.has_method("play_clip"):
				batch7.play_clip(entity, "walk")
		else:
			body.velocity.y -= 23.0 * dt

		body.move_and_slide()
		var radial: float = Vector2(body.position.x, body.position.z).length()
		if radial > STAGE_RADIUS - 0.55:
			var clamped := Vector2(body.position.x, body.position.z).normalized() * (STAGE_RADIUS - 0.55)
			body.position.x = clamped.x
			body.position.z = clamped.y
			p["aim_angle"] = atan2(-body.position.x, -body.position.z)

		# Balloon pop check
		for i in range(_balloons.size() - 1, -1, -1):
			var b: Dictionary = _balloons[i]
			var bn := b["node"] as Node3D
			if (body.global_position + Vector3(0.0, 0.65, 0.0)).distance_to(bn.global_position) < 1.18:
				var pts: int = int(b["points"])
				p["score"] = int(p["score"]) + pts
				_spawn_confetti_burst(bn.global_position, 10)
				_juice_hitstop(0.03)
				_juice_trauma(0.22)
				_juice_squash(pivot, Vector3(1.28, 0.78, 1.28), 0.16)
				_juice_popup(bn.global_position + Vector3(0.0, 0.5, 0.0), "+%d POP!" % pts, p["color"] as Color)
				if sfx != null and sfx.has_method("play_sfx"):
					sfx.play_sfx("coin")
				bn.queue_free()
				_balloons.remove_at(i)
				_spawn_balloon()


func _step_podium(dt: float) -> void:
	for p in _players:
		var pivot := p["pivot"] as Node3D
		pivot.rotation.y = sin(_elapsed_s * 2.5 + float(p["slot"])) * 0.25
	if int(_elapsed_s * 10.0) % 12 == 0 and _confetti.size() < 28:
		_spawn_confetti_burst(Vector3(_rng.randf_range(-3.0, 3.0), 2.5, _rng.randf_range(-2.0, 1.5)), 4)


func _spawn_balloon() -> void:
	var is_gold: bool = _rng.randf() < 0.28
	var ang: float = _rng.randf_range(0.0, TAU)
	var rad: float = _rng.randf_range(1.2, STAGE_RADIUS - 1.3)
	var base_y: float = _rng.randf_range(1.15, 2.15)
	var b_color: Color = Color(1.0, 0.85, 0.15) if is_gold else Color.from_hsv(_rng.randf(), 0.82, 0.96)

	var root := Node3D.new()
	root.name = "PartyBalloon"
	root.position = Vector3(cos(ang) * rad, base_y, sin(ang) * rad)

	var orb := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.44 if is_gold else 0.36
	sm.height = 0.96 if is_gold else 0.78
	var mat := StandardMaterial3D.new()
	mat.albedo_color = b_color
	mat.roughness = 0.22
	mat.emission_enabled = true
	mat.emission = b_color * (0.45 if is_gold else 0.22)
	sm.material = mat
	orb.mesh = sm
	root.add_child(orb)

	var str_mi := MeshInstance3D.new()
	var str_mesh := CylinderMesh.new()
	str_mesh.top_radius = 0.02
	str_mesh.bottom_radius = 0.02
	str_mesh.height = 0.55
	str_mi.mesh = str_mesh
	str_mi.position = Vector3(0.0, -0.62, 0.0)
	root.add_child(str_mi)

	add_child(root)
	_balloons.append({
		"node": root,
		"base_y": base_y,
		"phase": _rng.randf_range(0.0, TAU),
		"points": 4 if is_gold else 2
	})


func _clear_balloons() -> void:
	for b in _balloons:
		var n := b["node"] as Node3D
		if is_instance_valid(n):
			n.queue_free()
	_balloons.clear()


func _spawn_confetti_burst(origin: Vector3, count: int) -> void:
	for _i in range(count):
		var mi := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(0.14, 0.14, 0.05)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color.from_hsv(_rng.randf(), 0.85, 0.98)
		mat.emission_enabled = true
		mat.emission = mat.albedo_color * 0.35
		bm.material = mat
		mi.mesh = bm
		mi.position = origin
		add_child(mi)
		_confetti.append({
			"node": mi,
			"vel": Vector3(_rng.randf_range(-4.5, 4.5), _rng.randf_range(2.8, 6.8), _rng.randf_range(-4.5, 4.5)),
			"life": _rng.randf_range(0.6, 1.25)
		})


func _step_confetti(dt: float) -> void:
	for i in range(_confetti.size() - 1, -1, -1):
		var c: Dictionary = _confetti[i]
		var n := c["node"] as MeshInstance3D
		var life: float = float(c["life"]) - dt
		if life <= 0.0 or not is_instance_valid(n):
			if is_instance_valid(n):
				n.queue_free()
			_confetti.remove_at(i)
			continue
		var vel: Vector3 = c["vel"] as Vector3
		vel.y -= 11.0 * dt
		n.position += vel * dt
		n.rotation += Vector3(6.0, 8.0, 5.0) * dt
		c["vel"] = vel
		c["life"] = life


func _find_nearest_rival(my_slot: int) -> int:
	var me := _players[my_slot]["body"] as CharacterBody3D
	var best_idx: int = -1
	var best_d: float = 1e9
	for i in range(_players.size()):
		if i == my_slot or float(_players[i]["ring_out_timer"]) > 0.0:
			continue
		var other := _players[i]["body"] as CharacterBody3D
		var d: float = me.position.distance_to(other.position)
		if d < best_d:
			best_d = d
			best_idx = i
	return best_idx


func _find_nearest_balloon(pos: Vector3) -> Dictionary:
	var best: Dictionary = {}
	var best_d: float = 1e9
	for b in _balloons:
		var bn := b["node"] as Node3D
		var d: float = pos.distance_to(bn.position)
		if d < best_d:
			best_d = d
			best = b
	return best


func _wrap_angle_diff(a: float, b: float) -> float:
	return fposmod(a - b + PI, TAU) - PI


func _play_critter_action(entity: Node3D, pivot: Node3D, clip: String, squash_vec: Vector3, dir: Vector3) -> void:
	if entity != null and batch7 != null and batch7.has_method("play_clip"):
		batch7.play_clip(entity, clip)
	_juice_squash(pivot, squash_vec, 0.18)
	if entity != null and entity.has_meta("wiggle"):
		var w = entity.get_meta("wiggle")
		if is_instance_valid(w) and w.has_method("impulse"):
			w.impulse(dir, 1.0)


func _smart_load(parent: Node3D, res_path: String, pos: Vector3, scale_factor: float, fallback_color: Color) -> Node3D:
	if batch7 != null and batch7.has_method("load_smart_glb"):
		return batch7.load_smart_glb(parent, res_path, pos, scale_factor)
	var proxy := Node3D.new()
	proxy.name = "FallbackProp"
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.34 * scale_factor
	cap.height = 1.15 * scale_factor
	var mat := StandardMaterial3D.new()
	mat.albedo_color = fallback_color
	cap.material = mat
	mi.mesh = cap
	mi.position = Vector3(0.0, 0.58 * scale_factor, 0.0)
	proxy.add_child(mi)
	proxy.position = pos
	parent.add_child(proxy)
	return proxy


func _sanitize_loaded_physics(node: Node, disable_collision: bool) -> void:
	# Ensure zero CollisionObject3D lacks a valid CollisionShape3D (shape != null)
	if node is CollisionObject3D:
		var co := node as CollisionObject3D
		if disable_collision:
			co.collision_layer = 0
			co.collision_mask = 0
		var has_valid_shape := false
		for c in co.get_children():
			if c is CollisionShape3D:
				var cs := c as CollisionShape3D
				if cs.shape == null:
					var box := BoxShape3D.new()
					box.size = Vector3(0.5, 0.5, 0.5)
					cs.shape = box
				has_valid_shape = true
		if not has_valid_shape:
			var fallback_cs := CollisionShape3D.new()
			var fallback_box := BoxShape3D.new()
			fallback_box.size = Vector3(0.5, 0.5, 0.5)
			fallback_cs.shape = fallback_box
			co.add_child(fallback_cs)
	for child in node.get_children():
		_sanitize_loaded_physics(child, disable_collision)


func _juice_squash(node: Node3D, scale_vec: Vector3, dur: float) -> void:
	if juicee != null and juicee.has_method("squash_stretch"):
		juicee.squash_stretch(node, scale_vec, dur)


func _juice_hitstop(dur: float) -> void:
	if juicee != null and juicee.has_method("hitstop"):
		juicee.hitstop(dur)


func _juice_trauma(amount: float) -> void:
	if juicee != null and juicee.has_method("add_trauma"):
		juicee.add_trauma(amount)


func _juice_popup(world_pos: Vector3, text: String, col: Color) -> void:
	if juicee != null and juicee.has_method("spawn_popup"):
		juicee.spawn_popup(self, world_pos, text, col)


func _juice_flash(node: Node3D, col: Color, dur: float) -> void:
	if node != null and juicee != null and juicee.has_method("flash_node"):
		juicee.flash_node(node, col, dur)


func _update_hud() -> void:
	if _hud_title != null:
		_hud_title.text = "Four-Button Barnyard Bonanza — %s (%.1fs)" % [String(ROUND_NAMES[_round_idx]), _round_timer]
	if _hud_scores != null:
		var parts: Array[String] = []
		for p in _players:
			var mode_tag: String = "YOU" if bool(p["human"]) else "AI"
			parts.append("P%d %s [%s/%s]: %d" % [int(p["slot"]) + 1, String(p["name"]), String(p["key"]), mode_tag, int(p["score"])])
			var tag_lbl := p["tag"] as Label3D
			if is_instance_valid(tag_lbl):
				tag_lbl.text = "P%d %s (%d)" % [int(p["slot"]) + 1, mode_tag, int(p["score"])]
		_hud_scores.text = "  |  ".join(parts)
	if _hud_hint != null:
		_hud_hint.text = "%s  [P1:SPACE  P2:ENTER  P3:Q  P4:P  or Joypads 0-3  |  R:Restart]" % String(ROUND_HINTS[_round_idx])
