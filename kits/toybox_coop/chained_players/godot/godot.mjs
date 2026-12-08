// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Chained Players ("Tethered Tower Tumble") Godot 4.4.1 Builder
 * MIT License — Clean-room implementation.
 */

export function buildGodot(recipe = {}) {
  const title = String(recipe?.title || 'Tethered Tower Tumble').replace(/"/g, "'");
  const plazaHex = String(recipe?.theme?.plaza || recipe?.theme?.grass || '#38bdf8');
  const trimHex = String(recipe?.theme?.trim || recipe?.theme?.accent || '#facc15');
  const p1Hex = String(recipe?.theme?.p1 || '#3b82f6');
  const p2Hex = String(recipe?.theme?.p2 || '#ec4899');
  const skyTopHex = String(recipe?.theme?.sky_top || '#1e40af');
  const skyHorizonHex = String(recipe?.theme?.sky_horizon || '#bae6fd');

  const mainGd = `extends Node3D
## Wishsmith Arcade — Tethered Tower Tumble (Godot 4.4.1 Co-Op Climbing)
## MIT License — Clean-room implementation.

const GRAVITY := 24.0
const MOVE_SPEED := 6.8
const ACCEL := 38.0
const JUMP_VEL := 11.2
const SPRING_VEL := 16.8
const COYOTE_MAX := 0.13
const BUFFER_MAX := 0.13
const MAX_ROPE_LEN := 4.5
const HARD_ROPE_LEN := 6.4
const ROPE_SPRING_K := 28.0
const ROPE_DAMPING := 3.8
const REEL_FORCE := 34.0
const ROPE_BEAD_COUNT := 10
const AI_IDLE_THRESHOLD := 3.0

var cam: Camera3D = null
var sfx: Node = null
var juicee: Node = null
var batch7: Node = null
var hud_label: Label = null

var p1: CharacterBody3D = null
var p2: CharacterBody3D = null
var p1_actor: Node3D = null
var p2_actor: Node3D = null
var p1_anchor_ring: MeshInstance3D = null

var p1_coyote := 0.0
var p1_jump_buf := 0.0
var p1_was_floor := true
var p1_prev_space := false
var p1_anchored := false

var p2_coyote := 0.0
var p2_jump_buf := 0.0
var p2_was_floor := true
var p2_prev_enter := false
var p2_manual_idle_t := 99.0
var p2_ai_active := true
var p2_ai_jump_cd := 0.0

var rope_beads: Array[MeshInstance3D] = []
var rope_mat: StandardMaterial3D = null
var rope_was_taut := false

var spring_pads: Array[Dictionary] = []
var star_coins: Array[Dictionary] = []
var platforms_meta: Array[Dictionary] = []
var goal_node: Node3D = null
var goal_pos := Vector3(0.5, 12.25, -1.5)

var coins_collected := 0
var total_coins := 0
var max_height := 0.0
var summit_height := 12.25
var checkpoint_pos := Vector3(0.0, 0.8, 0.4)
var won := false
var elapsed := 0.0


func _ready() -> void:
	_load_helpers()
	_setup_env()
	_build_world()
	_build_players()
	_build_rope()
	_build_hud()
	if juicee != null and is_instance_valid(cam):
		juicee.attach_camera(cam)
	if batch7 != null:
		batch7.play_voice("guide_party_start.ogg")
	_update_hud(0.0)


func _load_helpers() -> void:
	if FileAccess.file_exists("res://scripts/sfxr.gd"):
		var sfx_script = load("res://scripts/sfxr.gd")
		if sfx_script:
			var inst = sfx_script.new()
			if inst is Node:
				sfx = inst
				sfx.name = "Sfxr"
				add_child(sfx)

	if FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
		var juice_script = load("res://scripts/juicee_bridge.gd")
		if juice_script:
			var inst = juice_script.new()
			if inst is Node:
				juicee = inst
				juicee.name = "JuiceeBridge"
				add_child(juicee)

	if FileAccess.file_exists("res://scripts/batch7_animator.gd"):
		var b7_script = load("res://scripts/batch7_animator.gd")
		if b7_script:
			var inst = b7_script.new()
			if inst is Node:
				batch7 = inst
				batch7.name = "Batch7Animator"
				add_child(batch7)


func _setup_env() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("${skyTopHex}")
	sky_mat.sky_horizon_color = Color("${skyHorizonHex}")
	sky_mat.ground_bottom_color = Color("#0f172a")
	sky_mat.ground_horizon_color = Color("#93c5fd")
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.85

	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "SunLight"
	sun.rotation_degrees = Vector3(-48.0, 32.0, 0.0)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	add_child(sun)

	cam = Camera3D.new()
	cam.name = "FollowCamera"
	cam.position = Vector3(0.0, 5.2, 13.5)
	cam.fov = 52.0
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 1.4, 0.0), Vector3.UP)


func _add_platform(plat_name: String, pos: Vector3, sz: Vector3, deck_col: Color, trim_col: Color, is_base: bool = false) -> void:
	var body := StaticBody3D.new()
	body.name = plat_name
	body.position = pos

	var deck_mi := MeshInstance3D.new()
	deck_mi.name = "DeckMesh"
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = deck_col
	mat.roughness = 0.55
	bm.material = mat
	deck_mi.mesh = bm
	body.add_child(deck_mi)

	var trim_mi := MeshInstance3D.new()
	trim_mi.name = "GlowTrim"
	var trim_box := BoxMesh.new()
	trim_box.size = Vector3(sz.x + 0.14, 0.16, sz.z + 0.14)
	var trim_mat := StandardMaterial3D.new()
	trim_mat.albedo_color = trim_col
	trim_mat.emission_enabled = true
	trim_mat.emission = trim_col
	trim_mat.emission_energy_multiplier = 0.9
	trim_mat.roughness = 0.3
	trim_box.material = trim_mat
	trim_mi.mesh = trim_box
	trim_mi.position = Vector3(0.0, sz.y * 0.5 - 0.12, 0.0)
	body.add_child(trim_mi)

	var cs := CollisionShape3D.new()
	cs.name = "CollisionShape"
	var sh := BoxShape3D.new()
	sh.size = sz
	cs.shape = sh
	body.add_child(cs)

	add_child(body)
	var top_y: float = pos.y + sz.y * 0.5
	platforms_meta.append({
		"name": plat_name,
		"pos": pos,
		"size": sz,
		"top_y": top_y,
		"is_base": is_base,
	})


func _spawn_spring_pad(pad_name: String, world_pos: Vector3) -> void:
	var holder := Node3D.new()
	holder.name = pad_name
	holder.position = world_pos
	add_child(holder)

	var actor: Node3D = null
	if batch7 != null:
		actor = batch7.load_smart_glb(holder, "res://assets/anim_plat_spring_bounce.glb", Vector3.ZERO, 1.0)
	else:
		actor = _make_fallback_spring(holder)

	spring_pads.append({
		"node": holder,
		"actor": actor,
		"pos": world_pos,
		"cd_p1": 0.0,
		"cd_p2": 0.0,
	})


func _make_fallback_spring(parent: Node3D) -> Node3D:
	var root := Node3D.new()
	root.name = "SpringFallback"
	var base := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.65
	cyl.bottom_radius = 0.72
	cyl.height = 0.24
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#f97316")
	mat.emission_enabled = true
	mat.emission = Color("#fb923c")
	mat.emission_energy_multiplier = 0.6
	cyl.material = mat
	base.mesh = cyl
	base.position = Vector3(0.0, 0.12, 0.0)
	root.add_child(base)
	parent.add_child(root)
	return root


func _spawn_star_coin(idx: int, world_pos: Vector3) -> void:
	var holder := Node3D.new()
	holder.name = "StarCoin_%d" % idx
	holder.position = world_pos
	add_child(holder)

	if batch7 != null:
		batch7.load_smart_glb(holder, "res://assets/plat_star_coin.glb", Vector3.ZERO, 0.9)
	else:
		_make_fallback_coin(holder)

	star_coins.append({
		"node": holder,
		"base_y": world_pos.y,
		"phase": float(idx) * 0.75,
		"taken": false,
	})


func _make_fallback_coin(parent: Node3D) -> void:
	var mi := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.36
	cyl.bottom_radius = 0.36
	cyl.height = 0.14
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#facc15")
	mat.emission_enabled = true
	mat.emission = Color("#fde047")
	mat.emission_energy_multiplier = 0.8
	cyl.material = mat
	mi.mesh = cyl
	mi.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	mi.position = Vector3(0.0, 0.38, 0.0)
	parent.add_child(mi)


func _spawn_goal_flagpole(world_pos: Vector3) -> void:
	goal_pos = world_pos
	goal_node = Node3D.new()
	goal_node.name = "GoalFlagpole"
	goal_node.position = world_pos
	add_child(goal_node)

	if batch7 != null:
		batch7.load_smart_glb(goal_node, "res://assets/plat_goal_flagpole.glb", Vector3.ZERO, 1.2)
	else:
		_make_fallback_flagpole(goal_node)


func _make_fallback_flagpole(parent: Node3D) -> void:
	var pole := MeshInstance3D.new()
	var pm := CylinderMesh.new()
	pm.top_radius = 0.09
	pm.bottom_radius = 0.12
	pm.height = 3.2
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#f8fafc")
	pm.material = pmat
	pole.mesh = pm
	pole.position = Vector3(0.0, 1.6, 0.0)
	parent.add_child(pole)

	var flag := MeshInstance3D.new()
	var fm := BoxMesh.new()
	fm.size = Vector3(1.1, 0.65, 0.08)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color("#facc15")
	fmat.emission_enabled = true
	fmat.emission = Color("#fde047")
	fmat.emission_energy_multiplier = 0.9
	fm.material = fmat
	flag.mesh = fm
	flag.position = Vector3(0.55, 2.75, 0.0)
	parent.add_child(flag)


func _build_world() -> void:
	# Grounded base plaza (top surface cleanly at y = 0.0)
	_add_platform("BasePlaza", Vector3(0.0, -0.5, 0.0), Vector3(12.0, 1.0, 8.0), Color("${plazaHex}"), Color("${trimHex}"), true)

	# 6 stepped floating sky platforms climbing toward the summit
	var step_specs := [
		{"name": "SkyStep1", "pos": Vector3(6.2, 1.3, -1.0), "size": Vector3(4.8, 0.8, 4.4), "deck": Color("#22c55e"), "trim": Color("#86efac")},
		{"name": "SkyStep2", "pos": Vector3(1.2, 3.0, -3.0), "size": Vector3(5.0, 0.8, 4.4), "deck": Color("#14b8a6"), "trim": Color("#5eead4")},
		{"name": "SkyStep3", "pos": Vector3(-4.4, 5.1, -0.8), "size": Vector3(5.2, 0.8, 4.6), "deck": Color("#f59e0b"), "trim": Color("#fde047")},
		{"name": "SkyStep4", "pos": Vector3(-0.8, 7.2, 2.6), "size": Vector3(5.2, 0.8, 4.6), "deck": Color("#8b5cf6"), "trim": Color("#c4b5fd")},
		{"name": "SkyStep5", "pos": Vector3(5.0, 9.5, 0.8), "size": Vector3(5.2, 0.8, 4.6), "deck": Color("#ec4899"), "trim": Color("#f9a8d4")},
		{"name": "SkyStep6_Summit", "pos": Vector3(0.5, 11.8, -1.5), "size": Vector3(6.8, 0.9, 5.8), "deck": Color("#eab308"), "trim": Color("#fef08a")},
	]
	for s in step_specs:
		_add_platform(s["name"], s["pos"], s["size"], s["deck"], s["trim"], false)

	summit_height = 12.25

	# Bouncy spring pads on base & mid-tower platforms
	_spawn_spring_pad("SpringPad_Base", Vector3(3.6, 0.0, -0.8))
	_spawn_spring_pad("SpringPad_Step2", Vector3(-0.4, 3.4, -3.0))
	_spawn_spring_pad("SpringPad_Step4", Vector3(0.8, 7.6, 2.4))

	# Collectible spinning Star Coins across plaza and tower climb
	var coin_positions: Array[Vector3] = [
		Vector3(0.0, 0.45, -2.0),
		Vector3(4.8, 2.15, -0.2),
		Vector3(6.8, 2.15, -1.8),
		Vector3(2.2, 3.85, -3.0),
		Vector3(-3.6, 5.95, -0.4),
		Vector3(-5.2, 5.95, -1.4),
		Vector3(-1.4, 8.05, 2.6),
		Vector3(4.2, 10.35, 1.2),
		Vector3(5.8, 10.35, 0.2),
		Vector3(-1.0, 12.75, -1.5),
		Vector3(2.0, 12.75, -1.5),
	]
	for i in range(coin_positions.size()):
		_spawn_star_coin(i, coin_positions[i])
	total_coins = star_coins.size()

	# Goal Flagpole at summit
	_spawn_goal_flagpole(Vector3(0.5, 12.25, -1.5))


func _build_players() -> void:
	p1 = _create_player_body("Player1", Vector3(-1.3, 0.56, 0.6), Color("${p1Hex}"))
	p2 = _create_player_body("Player2", Vector3(1.3, 0.56, 0.6), Color("${p2Hex}"))

	if batch7 != null:
		p1_actor = batch7.load_smart_glb(p1, "res://assets/anim_hero_adventurer.glb", Vector3(0.0, -0.55, 0.0), 1.0)
		p2_actor = batch7.load_smart_glb(p2, "res://assets/anim_hero_knight.glb", Vector3(0.0, -0.55, 0.0), 1.0)
	else:
		p1_actor = _make_fallback_hero(p1, Color("${p1Hex}"), Color("#fef08a"))
		p2_actor = _make_fallback_hero(p2, Color("${p2Hex}"), Color("#bae6fd"))

	# Anchor indicator ring under P1 (visible while Shift is held)
	p1_anchor_ring = MeshInstance3D.new()
	p1_anchor_ring.name = "AnchorRing"
	var ring_mesh := CylinderMesh.new()
	ring_mesh.top_radius = 0.68
	ring_mesh.bottom_radius = 0.72
	ring_mesh.height = 0.06
	var ring_mat := StandardMaterial3D.new()
	ring_mat.albedo_color = Color("#ff6b00")
	ring_mat.emission_enabled = true
	ring_mat.emission = Color("#ff8c00")
	ring_mat.emission_energy_multiplier = 1.4
	ring_mesh.material = ring_mat
	p1_anchor_ring.mesh = ring_mesh
	p1_anchor_ring.position = Vector3(0.0, -0.51, 0.0)
	p1_anchor_ring.visible = false
	p1.add_child(p1_anchor_ring)


func _create_player_body(body_name: String, spawn_pos: Vector3, _accent: Color) -> CharacterBody3D:
	var body := CharacterBody3D.new()
	body.name = body_name
	body.position = spawn_pos

	var cs := CollisionShape3D.new()
	cs.name = "PlayerCollision"
	var cap := CapsuleShape3D.new()
	cap.radius = 0.35
	cap.height = 1.1
	cs.shape = cap
	body.add_child(cs)

	add_child(body)
	return body


func _make_fallback_hero(parent: CharacterBody3D, body_col: Color, visor_col: Color) -> Node3D:
	var root := Node3D.new()
	root.name = "FallbackHero"
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.34
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = body_col
	cap.material = mat
	mi.mesh = cap
	root.add_child(mi)

	var visor := MeshInstance3D.new()
	var vmesh := BoxMesh.new()
	vmesh.size = Vector3(0.42, 0.16, 0.24)
	var vmat := StandardMaterial3D.new()
	vmat.albedo_color = visor_col
	vmesh.material = vmat
	visor.mesh = vmesh
	visor.position = Vector3(0.0, 0.28, -0.25)
	root.add_child(visor)

	parent.add_child(root)
	return root


func _build_rope() -> void:
	rope_mat = StandardMaterial3D.new()
	rope_mat.albedo_color = Color("#38bdf8")
	rope_mat.emission_enabled = true
	rope_mat.emission = Color("#38bdf8")
	rope_mat.emission_energy_multiplier = 0.55
	rope_mat.roughness = 0.25

	for i in range(ROPE_BEAD_COUNT):
		var bead := MeshInstance3D.new()
		bead.name = "RopeBead_%d" % i
		bead.set_meta("allow_float", true)
		bead.set_meta("submesh_part", true)
		var sm := SphereMesh.new()
		sm.radius = 0.11
		sm.height = 0.22
		sm.material = rope_mat
		bead.mesh = sm
		add_child(bead)
		rope_beads.append(bead)


func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "HUDLayer"
	add_child(cl)

	hud_label = Label.new()
	hud_label.name = "HUDLabel"
	hud_label.position = Vector2(20, 16)
	hud_label.add_theme_font_size_override("font_size", 20)
	hud_label.add_theme_color_override("font_color", Color("#f8fafc"))
	hud_label.add_theme_color_override("font_outline_color", Color(0.02, 0.04, 0.08, 0.92))
	hud_label.add_theme_constant_override("outline_size", 4)
	cl.add_child(hud_label)


func _physics_process(delta: float) -> void:
	elapsed += delta

	if won and Input.is_key_pressed(KEY_R):
		_reset_run()
		return

	_step_p1(delta)
	_step_p2(delta)
	_apply_tether_physics(delta)

	p1.move_and_slide()
	p2.move_and_slide()

	_handle_landings()
	_check_spring_pads(delta)
	_update_checkpoint_and_falls()
	_update_coins(delta)
	_check_goal()
	_update_animations(delta)
	_update_rope_visuals()
	_update_camera(delta)

	var dist: float = p1.position.distance_to(p2.position)
	_update_hud(dist)


func _step_p1(delta: float) -> void:
	var p2_arrows_active := (
		Input.is_key_pressed(KEY_LEFT)
		or Input.is_key_pressed(KEY_RIGHT)
		or Input.is_key_pressed(KEY_UP)
		or Input.is_key_pressed(KEY_DOWN)
	)
	var ix := 0.0
	var iz := 0.0
	if p2_arrows_active:
		# Keep WASD isolated for P1 when P2 is actively using Arrow keys.
		ix = (1.0 if Input.is_key_pressed(KEY_D) else 0.0) - (1.0 if Input.is_key_pressed(KEY_A) else 0.0)
		iz = (1.0 if Input.is_key_pressed(KEY_S) else 0.0) - (1.0 if Input.is_key_pressed(KEY_W) else 0.0)
	else:
		ix = Input.get_axis("move_left", "move_right")
		iz = Input.get_axis("move_forward", "move_back")

	var move_dir := Vector3(ix, 0.0, iz)
	if move_dir.length_squared() > 1.0:
		move_dir = move_dir.normalized()

	p1_anchored = Input.is_key_pressed(KEY_SHIFT) and p1.is_on_floor() and not won
	if is_instance_valid(p1_anchor_ring):
		p1_anchor_ring.visible = p1_anchored

	if won:
		p1.velocity.x = move_toward(p1.velocity.x, 0.0, ACCEL * delta)
		p1.velocity.z = move_toward(p1.velocity.z, 0.0, ACCEL * delta)
	elif p1_anchored:
		p1.velocity.x = move_toward(p1.velocity.x, 0.0, ACCEL * 1.8 * delta)
		p1.velocity.z = move_toward(p1.velocity.z, 0.0, ACCEL * 1.8 * delta)
	else:
		p1.velocity.x = move_toward(p1.velocity.x, move_dir.x * MOVE_SPEED, ACCEL * delta)
		p1.velocity.z = move_toward(p1.velocity.z, move_dir.z * MOVE_SPEED, ACCEL * delta)

	if p1.is_on_floor():
		p1_coyote = COYOTE_MAX
	else:
		p1_coyote = maxf(0.0, p1_coyote - delta)
		p1.velocity.y -= GRAVITY * delta

	var space_down := Input.is_key_pressed(KEY_SPACE)
	var jump_just := Input.is_action_just_pressed("jump") or (space_down and not p1_prev_space)
	p1_prev_space = space_down

	if jump_just and not won:
		p1_jump_buf = BUFFER_MAX
	else:
		p1_jump_buf = maxf(0.0, p1_jump_buf - delta)

	if p1_jump_buf > 0.0 and p1_coyote > 0.0 and not p1_anchored:
		p1.velocity.y = JUMP_VEL
		p1_jump_buf = 0.0
		p1_coyote = 0.0
		_play_sfx("jump")
		if juicee != null:
			juicee.squash_stretch(p1, Vector3(0.8, 1.26, 0.8), 0.16)


func _step_p2(delta: float) -> void:
	var ix := (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	var iz := (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)
	var enter_down := Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var enter_just := enter_down and not p2_prev_enter
	p2_prev_enter = enter_down

	if absf(ix) > 0.01 or absf(iz) > 0.01 or enter_just:
		p2_manual_idle_t = 0.0
		p2_ai_active = false
	else:
		p2_manual_idle_t += delta
		if p2_manual_idle_t >= AI_IDLE_THRESHOLD:
			p2_ai_active = true

	p2_ai_jump_cd = maxf(0.0, p2_ai_jump_cd - delta)
	var move_dir := Vector3(ix, 0.0, iz)
	var want_jump := enter_just

	if p2_ai_active and not won:
		var ai_res := _compute_ai_buddy_input()
		move_dir = ai_res["dir"] as Vector3
		want_jump = bool(ai_res["jump"])

	if move_dir.length_squared() > 1.0:
		move_dir = move_dir.normalized()

	if won:
		p2.velocity.x = move_toward(p2.velocity.x, 0.0, ACCEL * delta)
		p2.velocity.z = move_toward(p2.velocity.z, 0.0, ACCEL * delta)
	else:
		p2.velocity.x = move_toward(p2.velocity.x, move_dir.x * MOVE_SPEED, ACCEL * delta)
		p2.velocity.z = move_toward(p2.velocity.z, move_dir.z * MOVE_SPEED, ACCEL * delta)

	if p2.is_on_floor():
		p2_coyote = COYOTE_MAX
	else:
		p2_coyote = maxf(0.0, p2_coyote - delta)
		p2.velocity.y -= GRAVITY * delta

	if want_jump and not won:
		p2_jump_buf = BUFFER_MAX
	else:
		p2_jump_buf = maxf(0.0, p2_jump_buf - delta)

	if p2_jump_buf > 0.0 and p2_coyote > 0.0:
		p2.velocity.y = JUMP_VEL
		p2_jump_buf = 0.0
		p2_coyote = 0.0
		p2_ai_jump_cd = 0.45
		_play_sfx("jump")
		if juicee != null:
			juicee.squash_stretch(p2, Vector3(0.8, 1.26, 0.8), 0.16)


func _compute_ai_buddy_input() -> Dictionary:
	# Smart AI buddy keeps a friendly co-op offset beside P1 and jumps up toward P1's ledge.
	var target: Vector3 = p1.position + Vector3(1.55, 0.0, 0.4)
	var flat_to_p1 := Vector3(target.x - p2.position.x, 0.0, target.z - p2.position.z)
	var flat_dist := flat_to_p1.length()
	var height_diff := p1.position.y - p2.position.y

	var dir := Vector3.ZERO
	if flat_dist > 0.85:
		dir = flat_to_p1 / flat_dist

	var should_jump := false
	if p2.is_on_floor() and p2_ai_jump_cd <= 0.0:
		if height_diff > 0.75 and flat_dist < 4.5:
			should_jump = true
		elif p2.is_on_wall() and flat_dist > 0.9:
			should_jump = true

	return {"dir": dir, "jump": should_jump}


func _apply_tether_physics(delta: float) -> void:
	var diff: Vector3 = p2.position - p1.position
	var dist: float = diff.length()
	if dist < 0.001:
		rope_was_taut = false
		return

	var dir_1_to_2: Vector3 = diff / dist
	var taut_now := dist > MAX_ROPE_LEN

	if taut_now and not rope_was_taut:
		_play_sfx("bank")
		if juicee != null:
			juicee.add_trauma(0.07)
	rope_was_taut = taut_now

	# Anchored P1 reels P2 inward and upward even before reaching max slack!
	if p1_anchored and dist > 1.6:
		var reel_dir := -dir_1_to_2
		var lift_y := clampf((p1.position.y + 0.75 - p2.position.y) * 2.2, 0.35, 1.8)
		p2.velocity += (reel_dir * REEL_FORCE + Vector3(0.0, lift_y * 12.0, 0.0)) * delta
		if not p2.is_on_floor() and p2.velocity.y < 3.5:
			p2.velocity.y += 14.0 * delta

	if dist > MAX_ROPE_LEN:
		var excess: float = dist - MAX_ROPE_LEN
		var rel_vel: Vector3 = p2.velocity - p1.velocity
		var vel_along: float = rel_vel.dot(dir_1_to_2)
		var spring_mag: float = excess * ROPE_SPRING_K + maxf(0.0, vel_along) * ROPE_DAMPING
		var impulse_vec: Vector3 = dir_1_to_2 * spring_mag * delta

		var w1 := 0.1 if p1_anchored else 0.5
		var w2 := 0.9 if p1_anchored else 0.5
		p1.velocity += impulse_vec * w1
		p2.velocity -= impulse_vec * w2

		# Soft tether ceiling so partners never drift wildly out of co-op range
		if dist > HARD_ROPE_LEN:
			var pull_back := (dist - HARD_ROPE_LEN) * 0.55
			if not p1_anchored:
				p1.position += dir_1_to_2 * (pull_back * w1)
			p2.position -= dir_1_to_2 * (pull_back * w2)


func _handle_landings() -> void:
	if p1.is_on_floor() and not p1_was_floor:
		if juicee != null:
			juicee.squash_stretch(p1, Vector3(1.22, 0.78, 1.22), 0.14)
	p1_was_floor = p1.is_on_floor()

	if p2.is_on_floor() and not p2_was_floor:
		if juicee != null:
			juicee.squash_stretch(p2, Vector3(1.22, 0.78, 1.22), 0.14)
	p2_was_floor = p2.is_on_floor()


func _check_spring_pads(delta: float) -> void:
	for pad in spring_pads:
		pad["cd_p1"] = maxf(0.0, float(pad["cd_p1"]) - delta)
		pad["cd_p2"] = maxf(0.0, float(pad["cd_p2"]) - delta)
		var ppos: Vector3 = pad["pos"] as Vector3

		if float(pad["cd_p1"]) <= 0.0 and p1.position.distance_to(ppos + Vector3(0.0, 0.45, 0.0)) < 1.1:
			p1.velocity.y = SPRING_VEL
			pad["cd_p1"] = 0.35
			_trigger_spring_fx(pad, p1)

		if float(pad["cd_p2"]) <= 0.0 and p2.position.distance_to(ppos + Vector3(0.0, 0.45, 0.0)) < 1.1:
			p2.velocity.y = SPRING_VEL
			pad["cd_p2"] = 0.35
			_trigger_spring_fx(pad, p2)


func _trigger_spring_fx(pad: Dictionary, jumper: CharacterBody3D) -> void:
	_play_sfx("stomp")
	var pad_node: Node3D = pad["node"] as Node3D
	var pad_actor: Node3D = pad["actor"] as Node3D
	if batch7 != null and is_instance_valid(pad_actor):
		batch7.play_clip(pad_actor, "bounce", 0.05)
	if juicee != null:
		juicee.squash_stretch(pad_node, Vector3(1.35, 0.62, 1.35), 0.22)
		juicee.squash_stretch(jumper, Vector3(0.75, 1.35, 0.75), 0.2)
		juicee.add_trauma(0.18)
		juicee.spawn_popup(self, (pad["pos"] as Vector3) + Vector3(0.0, 1.1, 0.0), "BOING!", Color("#fb923c"))


func _update_checkpoint_and_falls() -> void:
	for pl in [p1, p2]:
		var body: CharacterBody3D = pl as CharacterBody3D
		if body.is_on_floor():
			max_height = maxf(max_height, body.position.y - 0.55)
			for pm in platforms_meta:
				var ppos: Vector3 = pm["pos"] as Vector3
				var psz: Vector3 = pm["size"] as Vector3
				var top_y: float = float(pm["top_y"])
				if absf((body.position.y - 0.55) - top_y) < 0.45:
					if absf(body.position.x - ppos.x) <= psz.x * 0.42 and absf(body.position.z - ppos.z) <= psz.z * 0.42:
						if top_y + 0.6 > checkpoint_pos.y:
							checkpoint_pos = Vector3(ppos.x, top_y + 0.65, ppos.z)

	if p1.position.y < -8.0 or p2.position.y < -8.0:
		p1.position = checkpoint_pos + Vector3(-0.85, 0.2, 0.0)
		p2.position = checkpoint_pos + Vector3(0.85, 0.2, 0.0)
		p1.velocity = Vector3.ZERO
		p2.velocity = Vector3.ZERO
		_play_sfx("bump")
		if juicee != null:
			juicee.add_trauma(0.22)
			juicee.spawn_popup(self, checkpoint_pos + Vector3(0.0, 1.3, 0.0), "TETHER RESPAWN!", Color("#38bdf8"))


func _update_coins(delta: float) -> void:
	for c in star_coins:
		if bool(c["taken"]):
			continue
		var node: Node3D = c["node"] as Node3D
		node.rotate_y(delta * 2.8)
		node.position.y = float(c["base_y"]) + sin(elapsed * 3.5 + float(c["phase"])) * 0.14

		if node.position.distance_to(p1.position) < 1.15 or node.position.distance_to(p2.position) < 1.15:
			c["taken"] = true
			node.visible = false
			coins_collected += 1
			_play_sfx("coin")
			if juicee != null:
				juicee.flash_node(p1, Color("#fde047"), 0.14)
				juicee.squash_stretch(p1, Vector3(1.16, 1.16, 1.16), 0.14)
				juicee.add_trauma(0.08)
				juicee.spawn_popup(self, node.position + Vector3(0.0, 0.7, 0.0), "+1 STAR!", Color("#fde047"))


func _check_goal() -> void:
	if won:
		return
	var d1 := p1.position.distance_to(goal_pos + Vector3(0.0, 0.8, 0.0))
	var d2 := p2.position.distance_to(goal_pos + Vector3(0.0, 0.8, 0.0))
	if d1 < 1.75 or d2 < 1.75:
		won = true
		max_height = summit_height
		_play_sfx("victory")
		if batch7 != null:
			batch7.play_voice("guide_party_win.ogg")
		if juicee != null:
			juicee.hitstop(0.06)
			juicee.add_trauma(0.45)
			juicee.flash_node(goal_node, Color("#fde047"), 0.35)
			juicee.squash_stretch(goal_node, Vector3(1.22, 1.25, 1.22), 0.32)
			juicee.spawn_popup(self, goal_pos + Vector3(0.0, 2.3, 0.0), "SUMMIT CLEAR!", Color("#4ade80"))


func _update_animations(delta: float) -> void:
	_update_one_actor(p1, p1_actor, delta)
	_update_one_actor(p2, p2_actor, delta)


func _update_one_actor(body: CharacterBody3D, actor: Node3D, delta: float) -> void:
	if not is_instance_valid(actor):
		return
	var horiz := Vector2(body.velocity.x, body.velocity.z)
	if horiz.length() > 0.35:
		var target_yaw := atan2(-horiz.x, -horiz.y)
		actor.rotation.y = lerp_angle(actor.rotation.y, target_yaw, minf(1.0, delta * 12.0))

	if batch7 != null:
		if not body.is_on_floor():
			batch7.play_clip(actor, "jump", 0.1)
		elif horiz.length() > 0.35:
			batch7.play_clip(actor, "walk", 0.12)
		else:
			batch7.play_clip(actor, "idle", 0.15)


func _update_rope_visuals() -> void:
	var a: Vector3 = p1.position + Vector3(0.0, 0.18, 0.0)
	var b: Vector3 = p2.position + Vector3(0.0, 0.18, 0.0)
	var dist: float = a.distance_to(b)
	var stretch_ratio: float = clampf((dist - MAX_ROPE_LEN * 0.72) / (MAX_ROPE_LEN * 0.45), 0.0, 1.0)
	var slack_ratio: float = clampf(1.0 - (dist / MAX_ROPE_LEN), 0.0, 1.0)

	if rope_mat != null:
		var slack_col := Color("#38bdf8")
		var orange_col := Color("#ff6b00")
		var cur_col: Color = slack_col.lerp(orange_col, stretch_ratio)
		if p1_anchored:
			cur_col = cur_col.lerp(Color("#ff8c00"), 0.55)
		rope_mat.albedo_color = cur_col
		rope_mat.emission = cur_col
		rope_mat.emission_energy_multiplier = 0.55 + stretch_ratio * 1.45

	for i in range(rope_beads.size()):
		var t: float = float(i + 1) / float(rope_beads.size() + 1)
		var sag: float = 4.0 * t * (1.0 - t) * (0.12 + 1.05 * slack_ratio)
		var pt: Vector3 = a.lerp(b, t) - Vector3(0.0, sag, 0.0)
		rope_beads[i].position = pt
		var bead_scale := 1.0 + stretch_ratio * 0.25
		rope_beads[i].scale = Vector3(bead_scale, bead_scale, bead_scale)


func _update_camera(delta: float) -> void:
	if not is_instance_valid(cam):
		return
	var mid: Vector3 = (p1.position + p2.position) * 0.5
	var spread: float = p1.position.distance_to(p2.position)
	var zoom_back: float = 12.5 + clampf(spread * 0.85, 0.0, 6.0)
	var target_cam := Vector3(mid.x * 0.75, mid.y + 4.4, mid.z + zoom_back)
	cam.position = cam.position.lerp(target_cam, minf(1.0, delta * 5.2))
	cam.look_at(mid + Vector3(0.0, 0.85, 0.0), Vector3.UP)


func _update_hud(dist: float) -> void:
	if not is_instance_valid(hud_label):
		return
	var tether_state := "REELING (SHIFT)" if p1_anchored else ("TAUT!" if dist > MAX_ROPE_LEN else "SLACK")
	var p2_mode := "AI Buddy" if p2_ai_active else "P2 Manual"
	var height_now := maxf(p1.position.y - 0.55, p2.position.y - 0.55)
	if won:
		hud_label.text = "${title} — SUMMIT CLEAR! | Coins: %d/%d | Height: %.1fm | Press R to Climb Again" % [
			coins_collected, total_coins, summit_height
		]
	else:
		hud_label.text = "${title} | Coins: %d/%d | Height: %.1fm / %.1fm | Co-Op Tether: %.1fm (%s) | %s\\nP1: WASD+Space+Shift(Anchor/Reel)  |  P2: Arrows+Enter" % [
			coins_collected, total_coins, maxf(0.0, height_now), summit_height, dist, tether_state, p2_mode
		]


func _reset_run() -> void:
	won = false
	coins_collected = 0
	max_height = 0.0
	checkpoint_pos = Vector3(0.0, 0.8, 0.4)
	p1.position = Vector3(-1.3, 0.56, 0.6)
	p2.position = Vector3(1.3, 0.56, 0.6)
	p1.velocity = Vector3.ZERO
	p2.velocity = Vector3.ZERO
	for c in star_coins:
		c["taken"] = false
		var node: Node3D = c["node"] as Node3D
		node.visible = true
	if batch7 != null:
		batch7.play_voice("guide_party_start.ogg")


func _play_sfx(kind: String) -> void:
	if sfx != null and sfx.has_method("play_sfx"):
		sfx.call("play_sfx", kind)
`;

  return { mainGd };
}
