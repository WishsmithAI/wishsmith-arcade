// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Flagship #6: familiar_p2 ("Frog & Wizard Sky-Builder")
 * Godot 4.4.1 3D Generator (`godot.mjs`)
 * MIT License — Clean-room original implementation.
 */

export function buildGodot(recipe = {}) {
  const title = String(recipe?.title || 'Frog & Wizard Sky-Builder').replace(/"/g, "'");
  const theme = recipe?.theme || {};
  const skyHex = String(theme.sky || '#38bdf8');
  const groundHex = String(theme.ground || '#22c55e');
  const accentHex = String(theme.accent || '#facc15');

  const mainGd = `extends Node3D
## Wishsmith Arcade — Frog & Wizard Sky-Builder (familiar_p2)
## Godot 4.4.1 3D Co-Op Platformer: P1 Wizard Hero + P2 Flying Rain Frog Familiar

const GRAVITY := 24.0
const P1_SPEED := 7.6
const P1_JUMP_VEL := 9.8
const SPRING_BOUNCE_VEL := 14.0
const P2_FLY_SPEED := 11.5
const MAX_SPRING_PADS := 8
const RESCUE_COOLDOWN_S := 1.15
const PAD_PLACE_COOLDOWN_S := 0.28

var sfx: Node = null
var juicee: Node = null
var batch7: Node = null

var cam: Camera3D = null
var hud_label: Label = null
var sub_label: Label = null

var p1: CharacterBody3D = null
var p1_visual: Node3D = null
var p2: Node3D = null
var p2_visual: Node3D = null
var goal_flag: Node3D = null

var islands: Array[Dictionary] = []
var spring_pads: Array[Dictionary] = []
var summit_pos: Vector3 = Vector3(38.8, 7.7, 0.0)
var last_safe_pos: Vector3 = Vector3(0.0, 0.9, 0.0)

var coyote_timer: float = 0.0
var jump_buf_timer: float = 0.0
var pad_place_cd: float = 0.0
var rescue_cd: float = 0.0
var p2_manual_timer: float = 0.0
var spring_bounces: int = 0
var pads_placed: int = 0
var won: bool = false
var elapsed_s: float = 0.0

var _prev_space: bool = false
var _prev_enter: bool = false
var _prev_reset: bool = false
var _prev_joy0_jump: bool = false
var _prev_joy1_place: bool = false


func _ready() -> void:
	_load_bridges()
	_setup_environment()
	_build_sky_course()
	_build_players()
	_build_hud()
	if juicee != null and juicee.has_method("attach_camera"):
		juicee.attach_camera(cam)
	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("guide_coop_join.ogg")


func _load_bridges() -> void:
	if FileAccess.file_exists("res://scripts/sfxr.gd"):
		var sfx_script = load("res://scripts/sfxr.gd")
		if sfx_script != null:
			sfx = sfx_script.new()
			if sfx != null:
				sfx.name = "Sfxr"
				add_child(sfx)

	if FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
		var juicee_script = load("res://scripts/juicee_bridge.gd")
		if juicee_script != null:
			juicee = juicee_script.new()
			if juicee != null:
				juicee.name = "JuiceeBridge"
				add_child(juicee)

	if FileAccess.file_exists("res://scripts/batch7_animator.gd"):
		var b7_script = load("res://scripts/batch7_animator.gd")
		if b7_script != null:
			batch7 = b7_script.new()
			if batch7 != null:
				batch7.name = "Batch7Animator"
				add_child(batch7)


func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	var sky_col := Color("${skyHex}")
	sky_mat.sky_top_color = sky_col.darkened(0.18)
	sky_mat.sky_horizon_color = sky_col.lightened(0.35)
	sky_mat.ground_bottom_color = Color(0.14, 0.24, 0.42)
	sky_mat.ground_horizon_color = sky_col.lightened(0.22)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.85

	var we := WorldEnvironment.new()
	we.name = "SkyWorldEnv"
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "SunLight"
	sun.rotation_degrees = Vector3(-42.0, 32.0, 0.0)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	add_child(sun)

	cam = Camera3D.new()
	cam.name = "MainCamera"
	cam.fov = 56.0
	cam.position = Vector3(2.0, 5.4, 13.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(2.0, 1.0, 0.0), Vector3.UP)


func _build_sky_course() -> void:
	# Grounded start island with top surface strictly at y = 0.0
	_spawn_sky_island("StartSkyIsland", Vector3(0.0, 0.0, 0.0), Vector3(8.0, 1.0, 6.0), Color("${groundHex}"), true)

	# 5 stepped sky islands ascending across open sky chasms
	var island_specs := [
		{"name": "SkyIsland_1", "pos": Vector3(8.2, 1.1, 0.0), "size": Vector3(4.2, 1.0, 4.2), "col": Color("${groundHex}")},
		{"name": "SkyIsland_2", "pos": Vector3(15.6, 2.5, -0.7), "size": Vector3(4.2, 1.0, 4.2), "col": Color("#34d399")},
		{"name": "SkyIsland_3", "pos": Vector3(23.2, 4.1, 0.6), "size": Vector3(4.2, 1.0, 4.2), "col": Color("${groundHex}")},
		{"name": "SkyIsland_4", "pos": Vector3(31.0, 5.9, -0.5), "size": Vector3(4.2, 1.0, 4.2), "col": Color("#34d399")},
		{"name": "SkyIsland_5_Summit", "pos": summit_pos, "size": Vector3(6.8, 1.0, 5.4), "col": Color("${accentHex}")},
	]
	for spec in island_specs:
		_spawn_sky_island(spec["name"], spec["pos"], spec["size"], spec["col"], false)

	# Summit goal flagpole grounded neatly on SkyIsland_5_Summit top surface
	goal_flag = _load_glb_or_fallback("res://assets/plat_goal_flagpole.glb", summit_pos, 0.85, Color("${accentHex}"), Vector3(0.4, 2.6, 0.4))
	goal_flag.name = "SummitGoalFlagpole"


func _spawn_sky_island(node_name: String, top_center: Vector3, box_size: Vector3, top_color: Color, is_start: bool) -> void:
	var body := StaticBody3D.new()
	body.name = node_name
	body.position = Vector3(top_center.x, top_center.y - box_size.y * 0.5, top_center.z)

	var col_shape := CollisionShape3D.new()
	col_shape.name = "IslandCollider"
	var box_sh := BoxShape3D.new()
	box_sh.size = box_size
	col_shape.shape = box_sh
	body.add_child(col_shape)

	# Crisp top deck slab so collision surface and visual landing pad always match 1:1
	var deck_mi := MeshInstance3D.new()
	deck_mi.name = "IslandDeckMesh"
	deck_mi.set_meta("ground_surface", true)
	var deck_bm := BoxMesh.new()
	deck_bm.size = Vector3(box_size.x, 0.34, box_size.z)
	var deck_mat := StandardMaterial3D.new()
	deck_mat.albedo_color = top_color
	deck_mat.roughness = 0.65
	deck_bm.material = deck_mat
	deck_mi.mesh = deck_bm
	deck_mi.position = Vector3(0.0, box_size.y * 0.5 - 0.17, 0.0)
	body.add_child(deck_mi)

	add_child(body)

	# Floating island GLB nestled directly beneath/around the deck
	var glb_scale: float = 3.2 if is_start else 2.65
	if not is_start or FileAccess.file_exists("res://assets/plat_floating_island.glb"):
		var island_vis: Node3D = _load_glb_or_fallback(
			"res://assets/plat_floating_island.glb",
			Vector3.ZERO,
			glb_scale,
			Color(0.55, 0.42, 0.30),
			Vector3(box_size.x * 0.85, 1.4, box_size.z * 0.85),
			body
		)
		if island_vis != null:
			island_vis.name = node_name + "_Mesh"
			island_vis.set_meta("allow_float", true)
			island_vis.set_meta("ground_surface", true)
			var max_local_y: float = _compute_node_max_y(island_vis)
			if max_local_y > -1e7:
				island_vis.position.y += (box_size.y * 0.5 - 0.04) - max_local_y
			else:
				island_vis.position = Vector3(0.0, -box_size.y * 0.45, 0.0)

	islands.append({
		"body": body,
		"top_center": top_center,
		"half_x": box_size.x * 0.5,
		"half_z": box_size.z * 0.5,
	})


func _build_players() -> void:
	# P1 Hero Adventurer (CharacterBody3D with CapsuleShape3D)
	p1 = CharacterBody3D.new()
	p1.name = "Player1Hero"
	p1.position = Vector3(0.0, 0.85, 0.0)

	var p1_col := CollisionShape3D.new()
	p1_col.name = "HeroCapsule"
	var cap := CapsuleShape3D.new()
	cap.radius = 0.38
	cap.height = 1.6
	p1_col.shape = cap
	p1.add_child(p1_col)
	add_child(p1)

	p1_visual = _load_glb_or_fallback(
		"res://assets/anim_hero_adventurer.glb",
		Vector3(0.0, -0.8, 0.0),
		0.82,
		Color("#2563eb"),
		Vector3(0.7, 1.5, 0.55),
		p1
	)
	if p1_visual != null:
		p1_visual.name = "HeroModel"
		# Face +X along the sky island course
		p1_visual.rotation.y = PI * 0.5

	# P2 Flying Rain Frog Familiar (Node3D flying helper)
	p2 = Node3D.new()
	p2.name = "Player2Familiar"
	p2.position = Vector3(2.2, 2.2, 1.3)
	p2.set_meta("allow_float", true)
	add_child(p2)

	p2_visual = _load_glb_or_fallback(
		"res://assets/anim_rain_frog.glb",
		Vector3(0.0, -0.25, 0.0),
		1.45,
		Color("#4ade80"),
		Vector3(0.7, 0.6, 0.7),
		p2
	)
	if p2_visual != null:
		p2_visual.name = "FamiliarFrogModel"
		p2_visual.set_meta("allow_float", true)
		p2_visual.rotation.y = PI * 0.5


func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "HudLayer"
	add_child(cl)

	hud_label = Label.new()
	hud_label.name = "HudTitleScore"
	hud_label.position = Vector2(20.0, 16.0)
	hud_label.size = Vector2(780.0, 32.0)
	cl.add_child(hud_label)

	sub_label = Label.new()
	sub_label.name = "HudControls"
	sub_label.position = Vector2(20.0, 50.0)
	sub_label.size = Vector2(1080.0, 32.0)
	sub_label.text = "P1 Hero: WASD + SPACE | P2 Frog: Arrows + ENTER (Sky Spring Pad) | R: Reset"
	cl.add_child(sub_label)

	_refresh_hud()


func _refresh_hud() -> void:
	if hud_label == null:
		return
	var status_txt := "SUMMIT REACHED!" if won else "Reach the Summit Flagpole!"
	hud_label.text = "${title} — %s | Spring Bounces: %d | Pads Placed: %d" % [status_txt, spring_bounces, pads_placed]


func _physics_process(delta: float) -> void:
	elapsed_s += delta
	pad_place_cd = maxf(0.0, pad_place_cd - delta)
	rescue_cd = maxf(0.0, rescue_cd - delta)
	p2_manual_timer = maxf(0.0, p2_manual_timer - delta)

	var space_down: bool = Input.is_key_pressed(KEY_SPACE)
	var enter_down: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var reset_down: bool = Input.is_key_pressed(KEY_R)

	var joy0_jump: bool = _read_joy_button(0, JOY_BUTTON_A)
	var joy1_place: bool = _read_joy_button(1, JOY_BUTTON_A)

	var space_just: bool = (space_down and not _prev_space) or (joy0_jump and not _prev_joy0_jump)
	var enter_just: bool = (enter_down and not _prev_enter) or (joy1_place and not _prev_joy1_place)
	var reset_just: bool = reset_down and not _prev_reset

	_prev_space = space_down
	_prev_enter = enter_down
	_prev_reset = reset_down
	_prev_joy0_jump = joy0_jump
	_prev_joy1_place = joy1_place

	if reset_just:
		_reset_run()
		return

	_step_p1(delta, space_just)
	_step_p2(delta, enter_just)
	_step_spring_pads(delta)
	_check_summit_goal()
	_update_camera(delta)


func _step_p1(delta: float, jump_just_pressed: bool) -> void:
	if p1 == null:
		return

	var move_x: float = (1.0 if (Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))) else 0.0) - (1.0 if (Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))) else 0.0)
	var move_z: float = (1.0 if (Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))) else 0.0) - (1.0 if (Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))) else 0.0)

	var j0: Vector2 = _read_joy_axes(0)
	if absf(j0.x) > 0.2:
		move_x = j0.x
	if absf(j0.y) > 0.2:
		move_z = j0.y

	var wish_dir := Vector3(move_x, 0.0, move_z)
	if wish_dir.length() > 1.0:
		wish_dir = wish_dir.normalized()

	p1.velocity.x = move_toward(p1.velocity.x, wish_dir.x * P1_SPEED, 38.0 * delta)
	p1.velocity.z = move_toward(p1.velocity.z, wish_dir.z * (P1_SPEED * 0.85), 34.0 * delta)

	if p1.is_on_floor():
		coyote_timer = 0.14
		# Record safe respawn spot when grounded on an island
		for isl in islands:
			var tc: Vector3 = isl["top_center"]
			if absf(p1.global_position.x - tc.x) <= float(isl["half_x"]) - 0.3 and absf(p1.global_position.z - tc.z) <= float(isl["half_z"]) - 0.3 and absf((p1.global_position.y - 0.8) - tc.y) < 0.5:
				last_safe_pos = Vector3(tc.x, tc.y + 0.9, tc.z)
				break
	else:
		coyote_timer = maxf(0.0, coyote_timer - delta)
		p1.velocity.y -= GRAVITY * delta

	if jump_just_pressed:
		jump_buf_timer = 0.14
	else:
		jump_buf_timer = maxf(0.0, jump_buf_timer - delta)

	if jump_buf_timer > 0.0 and coyote_timer > 0.0:
		p1.velocity.y = P1_JUMP_VEL
		jump_buf_timer = 0.0
		coyote_timer = 0.0
		if sfx != null and sfx.has_method("play_sfx"):
			sfx.play_sfx("jump")
		if juicee != null and p1_visual != null:
			juicee.squash_stretch(p1_visual, Vector3(0.82, 1.24, 0.82), 0.16)

	var pre_vel_y: float = p1.velocity.y
	p1.move_and_slide()

	# Check spring pad bounce on landing or contact
	_check_spring_pad_bounce(pre_vel_y)

	# Face travel direction & play skeletal clip
	var horiz_speed: float = Vector2(p1.velocity.x, p1.velocity.z).length()
	if p1_visual != null:
		if horiz_speed > 0.4:
			p1_visual.rotation.y = lerp_angle(p1_visual.rotation.y, atan2(p1.velocity.x, p1.velocity.z), minf(1.0, delta * 12.0))
		if batch7 != null and batch7.has_method("play_clip"):
			if not p1.is_on_floor():
				batch7.play_clip(p1_visual, "jump", 0.1)
			elif horiz_speed > 4.8:
				batch7.play_clip(p1_visual, "run", 0.12)
			elif horiz_speed > 0.4:
				batch7.play_clip(p1_visual, "walk", 0.12)
			else:
				batch7.play_clip(p1_visual, "idle", 0.18)

	# Respawn if P1 falls into the sky abyss
	if p1.global_position.y < -8.0:
		p1.global_position = last_safe_pos
		p1.velocity = Vector3.ZERO
		if sfx != null and sfx.has_method("play_sfx"):
			sfx.play_sfx("bump")
		if juicee != null:
			juicee.spawn_popup(self, p1.global_position + Vector3(0.0, 1.3, 0.0), "RESPAWN!", Color(1.0, 0.65, 0.4))


func _step_p2(delta: float, place_just_pressed: bool) -> void:
	if p2 == null or p1 == null:
		return

	var p2_x: float = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	var p2_z: float = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)

	var j1: Vector2 = _read_joy_axes(1)
	if absf(j1.x) > 0.2:
		p2_x = j1.x
	if absf(j1.y) > 0.2:
		p2_z = j1.y

	var manual_active: bool = (absf(p2_x) > 0.05 or absf(p2_z) > 0.05 or place_just_pressed)
	if manual_active:
		p2_manual_timer = 3.5

	if p2_manual_timer > 0.0:
		var move_vec := Vector3(p2_x, 0.0, p2_z)
		if move_vec.length() > 1.0:
			move_vec = move_vec.normalized()
		p2.position.x += move_vec.x * P2_FLY_SPEED * delta
		p2.position.z += move_vec.z * P2_FLY_SPEED * delta
		var desired_y: float = maxf(1.2, p1.global_position.y + 0.9) + sin(elapsed_s * 3.4) * 0.22
		p2.position.y = lerpf(p2.position.y, desired_y, minf(1.0, delta * 5.0))
		if p2_visual != null and move_vec.length() > 0.1:
			p2_visual.rotation.y = lerp_angle(p2_visual.rotation.y, atan2(move_vec.x, move_vec.z), minf(1.0, delta * 10.0))
	else:
		# Smart AI Familiar idle escort: hover ahead of P1 toward the next chasm
		var escort_target := Vector3(
			p1.global_position.x + 2.4 + cos(elapsed_s * 1.4) * 0.7,
			maxf(1.4, p1.global_position.y + 1.15) + sin(elapsed_s * 3.2) * 0.28,
			p1.global_position.z + sin(elapsed_s * 1.4) * 1.1
		)
		p2.global_position = p2.global_position.lerp(escort_target, minf(1.0, delta * 4.2))
		if p2_visual != null:
			p2_visual.rotation.y = lerp_angle(p2_visual.rotation.y, PI * 0.5, minf(1.0, delta * 6.0))

	# Keep P2 within reasonable sky distance of P1
	p2.position.x = clampf(p2.position.x, p1.global_position.x - 10.0, p1.global_position.x + 12.0)
	p2.position.z = clampf(p2.position.z, -7.0, 7.0)

	# Manual spring pad placement (P2 ENTER)
	if place_just_pressed and pad_place_cd <= 0.0:
		var place_pos := Vector3(p2.global_position.x, maxf(-0.2, p2.global_position.y - 1.25), p2.global_position.z)
		_spawn_spring_pad(place_pos, false)
		pad_place_cd = PAD_PLACE_COOLDOWN_S

	# Smart Rescue AI helper fallback: if P1 jumps over a chasm with no support below, P2 swoops in and spawns a spring pad under P1!
	if not won and rescue_cd <= 0.0 and not p1.is_on_floor() and p1.velocity.y < 2.2:
		if not _has_support_under_p1():
			var catch_pos := Vector3(
				p1.global_position.x + clampf(p1.velocity.x * 0.14, -1.2, 1.8),
				p1.global_position.y - 1.35,
				p1.global_position.z + clampf(p1.velocity.z * 0.14, -1.0, 1.0)
			)
			# Swoop P2 visibly over to P1's rescue point
			p2.global_position = p2.global_position.lerp(catch_pos + Vector3(0.0, 1.15, 0.0), 0.78)
			_spawn_spring_pad(catch_pos, true)
			rescue_cd = RESCUE_COOLDOWN_S

	if batch7 != null and batch7.has_method("play_clip") and p2_visual != null:
		if manual_active:
			batch7.play_clip(p2_visual, "walk", 0.12)
		else:
			batch7.play_clip(p2_visual, "idle", 0.18)


func _has_support_under_p1() -> bool:
	if p1 == null:
		return true
	var px: float = p1.global_position.x
	var py: float = p1.global_position.y
	var pz: float = p1.global_position.z

	for isl in islands:
		var tc: Vector3 = isl["top_center"]
		if absf(px - tc.x) <= float(isl["half_x"]) + 0.35 and absf(pz - tc.z) <= float(isl["half_z"]) + 0.35 and py >= tc.y - 0.8:
			return true

	for pad_info in spring_pads:
		var body: StaticBody3D = pad_info["body"]
		if is_instance_valid(body):
			var bp: Vector3 = body.global_position
			if absf(px - bp.x) <= 1.25 and absf(pz - bp.z) <= 1.25 and py >= bp.y - 0.6:
				return true

	return false


func _spawn_spring_pad(world_pos: Vector3, is_rescue: bool) -> void:
	# Recycle oldest pad if pool exceeds MAX_SPRING_PADS
	while spring_pads.size() >= MAX_SPRING_PADS:
		var oldest: Dictionary = spring_pads.pop_front()
		var old_body = oldest.get("body", null)
		if is_instance_valid(old_body):
			old_body.queue_free()

	var pad := StaticBody3D.new()
	pad.name = "SkySpringPad_%d" % (pads_placed + 1)
	pad.position = world_pos

	var cs := CollisionShape3D.new()
	cs.name = "SpringPadCollider"
	var sh := BoxShape3D.new()
	sh.size = Vector3(1.85, 0.56, 1.85)
	cs.shape = sh
	pad.add_child(cs)

	var glow_ring := MeshInstance3D.new()
	glow_ring.name = "SpringBaseRing"
	glow_ring.set_meta("ground_surface", true)
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.92
	cyl.bottom_radius = 0.98
	cyl.height = 0.14
	var ring_mat := StandardMaterial3D.new()
	ring_mat.albedo_color = Color(0.25, 0.95, 0.65)
	ring_mat.emission_enabled = true
	ring_mat.emission = Color(0.2, 0.85, 0.55)
	ring_mat.emission_energy_multiplier = 0.65
	cyl.material = ring_mat
	glow_ring.mesh = cyl
	glow_ring.position = Vector3(0.0, -0.18, 0.0)
	pad.add_child(glow_ring)

	add_child(pad)

	var pad_vis: Node3D = _load_glb_or_fallback(
		"res://assets/anim_plat_spring_bounce.glb",
		Vector3(0.0, -0.26, 0.0),
		1.45,
		Color("#4ade80"),
		Vector3(1.4, 0.5, 1.4),
		pad
	)
	if pad_vis != null:
		pad_vis.name = "SpringPadModel"
		pad_vis.set_meta("allow_float", true)
		pad_vis.set_meta("ground_surface", true)

	pads_placed += 1
	spring_pads.append({
		"body": pad,
		"vis": pad_vis,
		"cooldown": 0.0,
	})

	if batch7 != null and batch7.has_method("play_clip") and p2_visual != null:
		batch7.play_clip(p2_visual, "wave", 0.08)
	if juicee != null:
		if pad_vis != null:
			juicee.squash_stretch(pad_vis, Vector3(1.28, 0.72, 1.28), 0.18)
		if is_rescue:
			juicee.spawn_popup(self, world_pos + Vector3(0.0, 1.1, 0.0), "RESCUE PAD!", Color(0.45, 0.92, 1.0))
		else:
			juicee.spawn_popup(self, world_pos + Vector3(0.0, 1.0, 0.0), "SPRING READY!", Color(0.55, 1.0, 0.65))
	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("putt")
	_refresh_hud()


func _step_spring_pads(delta: float) -> void:
	for entry in spring_pads:
		entry["cooldown"] = maxf(0.0, float(entry["cooldown"]) - delta)


func _check_spring_pad_bounce(pre_vel_y: float) -> void:
	if p1 == null:
		return

	var hit_pad_entry: Dictionary = {}

	# Primary check: physics slide collision against any placed spring pad
	for i in range(p1.get_slide_collision_count()):
		var col := p1.get_slide_collision(i)
		if col == null:
			continue
		var collider = col.get_collider()
		for entry in spring_pads:
			if entry["body"] == collider and float(entry["cooldown"]) <= 0.0:
				hit_pad_entry = entry
				break
		if not hit_pad_entry.is_empty():
			break

	# Secondary check: descending directly onto pad top zone
	if hit_pad_entry.is_empty() and pre_vel_y <= 0.5:
		var p1_foot_y: float = p1.global_position.y - 0.8
		for entry in spring_pads:
			if float(entry["cooldown"]) > 0.0:
				continue
			var body: StaticBody3D = entry["body"]
			if not is_instance_valid(body):
				continue
			var bp: Vector3 = body.global_position
			var pad_top_y: float = bp.y + 0.28
			if absf(p1.global_position.x - bp.x) <= 1.15 and absf(p1.global_position.z - bp.z) <= 1.15 and p1_foot_y <= pad_top_y + 0.28 and p1_foot_y >= bp.y - 0.45:
				hit_pad_entry = entry
				break

	if hit_pad_entry.is_empty():
		return

	hit_pad_entry["cooldown"] = 0.24
	p1.velocity.y = SPRING_BOUNCE_VEL
	coyote_timer = 0.0
	spring_bounces += 1

	var pad_body: StaticBody3D = hit_pad_entry["body"]
	var pad_vis: Node3D = hit_pad_entry["vis"]

	if batch7 != null:
		if pad_vis != null and batch7.has_method("play_clip"):
			batch7.play_clip(pad_vis, "activate", 0.05)
		if batch7.has_method("play_voice"):
			batch7.play_voice("guide_qa_healed.ogg")

	if juicee != null:
		if pad_vis != null and juicee.has_method("squash_stretch"):
			juicee.squash_stretch(pad_vis, Vector3(1.38, 0.62, 1.38), 0.22)
		if p1_visual != null and juicee.has_method("squash_stretch"):
			juicee.squash_stretch(p1_visual, Vector3(0.76, 1.32, 0.76), 0.22)
		if juicee.has_method("hitstop"):
			juicee.hitstop(0.045)
		if juicee.has_method("add_trauma"):
			juicee.add_trauma(0.28)
		if is_instance_valid(pad_body) and juicee.has_method("spawn_popup"):
			juicee.spawn_popup(self, pad_body.global_position + Vector3(0.0, 1.15, 0.0), "BOING!", Color(0.45, 1.0, 0.55))

	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("stomp")
	_refresh_hud()


func _check_summit_goal() -> void:
	if won or p1 == null:
		return
	var d: float = p1.global_position.distance_to(summit_pos + Vector3(0.0, 0.9, 0.0))
	if d < 2.2:
		won = true
		if sfx != null and sfx.has_method("play_sfx"):
			sfx.play_sfx("victory")
		if batch7 != null and batch7.has_method("play_voice"):
			batch7.play_voice("guide_celebrate.ogg")
		if juicee != null:
			if goal_flag != null:
				juicee.squash_stretch(goal_flag, Vector3(1.22, 1.18, 1.22), 0.30)
			juicee.spawn_popup(self, summit_pos + Vector3(0.0, 2.4, 0.0), "SUMMIT CLEAR!", Color(1.0, 0.92, 0.25))
		_refresh_hud()


func _reset_run() -> void:
	won = false
	spring_bounces = 0
	pads_placed = 0
	last_safe_pos = Vector3(0.0, 0.9, 0.0)
	for entry in spring_pads:
		var b = entry.get("body", null)
		if is_instance_valid(b):
			b.queue_free()
	spring_pads.clear()
	if p1 != null:
		p1.global_position = Vector3(0.0, 0.85, 0.0)
		p1.velocity = Vector3.ZERO
	if p2 != null:
		p2.global_position = Vector3(2.2, 2.2, 1.3)
	_refresh_hud()


func _update_camera(delta: float) -> void:
	if cam == null or p1 == null:
		return
	var focus: Vector3 = p1.global_position
	if p2 != null:
		focus = p1.global_position.lerp(p2.global_position, 0.22)
	var desired_pos := Vector3(focus.x + 2.2, maxf(4.6, focus.y + 4.4), focus.z + 13.0)
	cam.position = cam.position.lerp(desired_pos, minf(1.0, delta * 4.8))
	cam.look_at(focus + Vector3(1.4, 0.6, 0.0), Vector3.UP)


func _read_joy_axes(pad_idx: int) -> Vector2:
	var pads := Input.get_connected_joypads()
	if pad_idx >= pads.size():
		return Vector2.ZERO
	var dev_id: int = pads[pad_idx]
	return Vector2(
		Input.get_joy_axis(dev_id, JOY_AXIS_LEFT_X),
		Input.get_joy_axis(dev_id, JOY_AXIS_LEFT_Y)
	)


func _read_joy_button(pad_idx: int, btn: int) -> bool:
	var pads := Input.get_connected_joypads()
	if pad_idx >= pads.size():
		return false
	return Input.is_joy_button_pressed(pads[pad_idx], btn)


func _load_glb_or_fallback(res_path: String, pos: Vector3, scale_factor: float, fallback_col: Color, fallback_sz: Vector3, parent_node: Node3D = null) -> Node3D:
	var target_parent: Node3D = parent_node if parent_node != null else self
	if batch7 != null and batch7.has_method("load_smart_glb"):
		var loaded: Node3D = batch7.load_smart_glb(target_parent, res_path, pos, scale_factor)
		if loaded != null:
			return loaded

	var fallback := Node3D.new()
	fallback.name = "FallbackMeshRoot"
	fallback.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = fallback_sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = fallback_col
	bm.material = mat
	mi.mesh = bm
	mi.position = Vector3(0.0, fallback_sz.y * 0.5, 0.0)
	fallback.add_child(mi)
	target_parent.add_child(fallback)
	return fallback


func _compute_node_max_y(root: Node3D) -> float:
	var acc := [-1e9]
	var base_xf := Transform3D(root.transform.basis, Vector3.ZERO)
	_collect_max_y(root, base_xf, acc)
	return float(acc[0])


func _collect_max_y(node: Node, parent_xf: Transform3D, acc: Array) -> void:
	var cur_xf: Transform3D = parent_xf
	if node is Node3D and node.get_parent() != null and node != node.get_parent():
		if not (node.get_parent() is StaticBody3D):
			cur_xf = parent_xf * (node as Node3D).transform
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			var aabb: AABB = mi.get_aabb()
			for dx in [0.0, 1.0]:
				for dy in [0.0, 1.0]:
					for dz in [0.0, 1.0]:
						var corner: Vector3 = cur_xf * (aabb.position + Vector3(aabb.size.x * dx, aabb.size.y * dy, aabb.size.z * dz))
						if corner.y > float(acc[0]):
							acc[0] = corner.y
	for ch in node.get_children():
		_collect_max_y(ch, cur_xf, acc)
`;

  return { mainGd };
}
