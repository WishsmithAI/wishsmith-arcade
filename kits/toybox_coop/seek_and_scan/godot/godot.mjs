// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Flagship #5: seek_and_scan ("Lantern Meadow Treasure Hunt")
 * Godot 4.4.1 3D Generator (MIT License)
 *
 * Exports buildGodot(recipe) -> { mainGd }
 */

export function buildGodot(recipe = {}) {
  const safeTitle = String(recipe.title || 'Lantern Meadow Treasure Hunt')
    .replace(/\\/g, ' ')
    .replace(/"/g, "'")
    .replace(/\r?\n/g, ' ');
  const treasureCount = Math.max(3, Math.min(8, Number(recipe.treasure_count) || 5));

  const mainGd = `extends Node3D
## Wishsmith Arcade — ${safeTitle} (Godot 4.4.1 Co-op 3D)
## MIT License — Clean-room implementation.

const MEADOW_HALF_W := 11.5
const MEADOW_HALF_D := 8.5
const TREASURE_TARGET := ${treasureCount}
const SCAN_RADIUS := 2.65
const TRIANGULATION_WINDOW_S := 1.85

const COLOR_COLD := Color(0.13, 0.83, 0.93)   # Cyan
const COLOR_WARM := Color(0.98, 0.80, 0.08)   # Gold
const COLOR_HOT := Color(0.98, 0.44, 0.52)    # Coral
const COLOR_GOLD_BURST := Color(1.0, 0.86, 0.25)

var sfx: Node = null
var juicee: Node = null
var batch7: Node = null

var cam: Camera3D = null
var hud_label: Label = null
var status_label: Label = null

var p1_body: CharacterBody3D = null
var p1_visual: Node3D = null
var p1_actor: Node3D = null
var p1_lantern: Node3D = null
var p1_light: OmniLight3D = null
var p1_warmth: float = 0.0
var p1_sonar_timer: float = 0.35
var p1_scan_cooldown: float = 0.0
var p1_dig_was_down: bool = false

var p2_body: CharacterBody3D = null
var p2_visual: Node3D = null
var p2_actor: Node3D = null
var p2_light: OmniLight3D = null
var p2_warmth: float = 0.0
var p2_sonar_timer: float = 0.65
var p2_scan_cooldown: float = 0.0
var p2_dig_was_down: bool = false
var p2_manual_timer: float = 0.0
var p2_scout_angle: float = 0.0

var treasures: Array[Dictionary] = []
var sonar_rings: Array[Dictionary] = []
var active_coins: Array[Dictionary] = []

var treasures_found: int = 0
var score: int = 0
var bonus_count: int = 0
var elapsed_s: float = 0.0
var victory_triggered: bool = false
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	_rng.randomize()
	_load_bridges()
	_setup_environment()
	_build_meadow()
	_spawn_treasures()
	_spawn_players()
	_build_hud()

	if juicee != null and juicee.has_method("attach_camera") and is_instance_valid(cam):
		juicee.attach_camera(cam)

	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("guide_welcome.ogg")

	_update_hud()


func _load_bridges() -> void:
	if FileAccess.file_exists("res://scripts/sfxr.gd"):
		var sfx_script = load("res://scripts/sfxr.gd")
		if sfx_script is Script:
			sfx = sfx_script.new()
			if sfx is Node:
				sfx.name = "Sfxr"
				add_child(sfx)

	if FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
		var juicee_script = load("res://scripts/juicee_bridge.gd")
		if juicee_script is Script:
			juicee = juicee_script.new()
			if juicee is Node:
				juicee.name = "JuiceeBridge"
				add_child(juicee)

	if FileAccess.file_exists("res://scripts/batch7_animator.gd"):
		var batch7_script = load("res://scripts/batch7_animator.gd")
		if batch7_script is Script:
			batch7 = batch7_script.new()
			if batch7 is Node:
				batch7.name = "Batch7Animator"
				add_child(batch7)


func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.08, 0.10, 0.24)
	sky_mat.sky_horizon_color = Color(0.32, 0.22, 0.42)
	sky_mat.ground_bottom_color = Color(0.06, 0.12, 0.09)
	sky_mat.ground_horizon_color = Color(0.18, 0.22, 0.28)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.55
	env.glow_enabled = true
	env.glow_intensity = 0.45

	var world_env := WorldEnvironment.new()
	world_env.name = "TwilightEnvironment"
	world_env.environment = env
	add_child(world_env)

	var sun := DirectionalLight3D.new()
	sun.name = "WarmTwilightLight"
	sun.light_color = Color(1.0, 0.84, 0.58)
	sun.light_energy = 0.85
	sun.rotation_degrees = Vector3(-48.0, 32.0, 0.0)
	sun.shadow_enabled = true
	add_child(sun)

	cam = Camera3D.new()
	cam.name = "MeadowCamera"
	cam.position = Vector3(0.0, 11.2, 13.2)
	cam.fov = 46.0
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.3, 0.0), Vector3.UP)


func _add_static_box(node_name: String, pos: Vector3, sz: Vector3, col: Color, roughness: float = 0.82) -> void:
	var body := StaticBody3D.new()
	body.name = node_name
	body.position = pos

	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.roughness = roughness
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)

	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = sz
	cs.shape = sh
	body.add_child(cs)

	add_child(body)


func _build_meadow() -> void:
	# Grounded meadow floor with top surface exactly at y = 0.0
	_add_static_box("MeadowFloor", Vector3(0.0, -0.4, 0.0), Vector3(26.0, 0.8, 20.0), Color(0.14, 0.34, 0.22), 0.9)

	# Cozy perimeter mossy stones / logs with valid CollisionShape3D
	var border_stones := [
		[Vector3(-12.2, 0.4, -7.0), Vector3(1.4, 0.8, 1.4), Color(0.28, 0.34, 0.36)],
		[Vector3(12.2, 0.4, 6.5), Vector3(1.4, 0.8, 1.4), Color(0.28, 0.34, 0.36)],
		[Vector3(-11.8, 0.35, 6.8), Vector3(1.2, 0.7, 1.2), Color(0.32, 0.38, 0.34)],
		[Vector3(11.8, 0.35, -6.8), Vector3(1.2, 0.7, 1.2), Color(0.32, 0.38, 0.34)],
	]
	for i in range(border_stones.size()):
		var spec: Array = border_stones[i]
		_add_static_box("MeadowStone_%d" % i, spec[0], spec[1], spec[2], 0.88)

	# Decorative twilight glow mushrooms & flower tufts (pure MeshInstance3D, no unshaped CollisionObject3D)
	var tuft_positions := [
		Vector3(-9.0, 0.0, -5.5), Vector3(8.5, 0.0, -5.8),
		Vector3(-8.4, 0.0, 5.2), Vector3(9.2, 0.0, 4.9),
		Vector3(-3.5, 0.0, -6.8), Vector3(4.2, 0.0, 6.6),
		Vector3(0.5, 0.0, -6.2), Vector3(-5.2, 0.0, 1.2)
	]
	for idx in range(tuft_positions.size()):
		var tuft := MeshInstance3D.new()
		tuft.name = "GlowTuft_%d" % idx
		var cyl := CylinderMesh.new()
		cyl.top_radius = 0.08
		cyl.bottom_radius = 0.24
		cyl.height = 0.22
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.25, 0.75, 0.65) if idx % 2 == 0 else Color(0.85, 0.65, 0.28)
		mat.emission_enabled = true
		mat.emission = mat.albedo_color
		mat.emission_energy_multiplier = 0.75
		cyl.material = mat
		tuft.mesh = cyl
		var p: Vector3 = tuft_positions[idx]
		tuft.position = Vector3(p.x, 0.11, p.z)
		add_child(tuft)


func _spawn_treasures() -> void:
	var candidate_spots := [
		Vector3(-6.8, 0.0, -4.4),
		Vector3(6.6, 0.0, -4.2),
		Vector3(-5.8, 0.0, 4.5),
		Vector3(6.2, 0.0, 4.1),
		Vector3(0.4, 0.0, -5.4),
		Vector3(-8.8, 0.0, 0.6),
		Vector3(8.6, 0.0, 0.4),
		Vector3(0.0, 0.0, 5.3)
	]

	for i in range(TREASURE_TARGET):
		var base_pos: Vector3 = candidate_spots[i % candidate_spots.size()]
		var jitter := Vector3(_rng.randf_range(-0.9, 0.9), 0.0, _rng.randf_range(-0.7, 0.7))
		var pos := Vector3(
			clampf(base_pos.x + jitter.x, -MEADOW_HALF_W + 1.5, MEADOW_HALF_W - 1.5),
			0.0,
			clampf(base_pos.z + jitter.z, -MEADOW_HALF_D + 1.5, MEADOW_HALF_D - 1.5)
		)

		var marker := MeshInstance3D.new()
		marker.name = "TreasureMarker_%d" % i
		var disc := CylinderMesh.new()
		disc.top_radius = 0.55
		disc.bottom_radius = 0.62
		disc.height = 0.04
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.20, 0.45, 0.34, 0.68)
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.emission_enabled = true
		mat.emission = Color(0.18, 0.65, 0.55)
		mat.emission_energy_multiplier = 0.35
		disc.material = mat
		marker.mesh = disc
		marker.position = Vector3(pos.x, 0.02, pos.z)
		add_child(marker)

		treasures.append({
			"id": i,
			"pos": pos,
			"marker": marker,
			"marker_mat": mat,
			"found": false,
			"chest": null,
			"primed_by": 0,
			"primed_at": -10.0,
		})


func _spawn_players() -> void:
	# Player 1: Hero Gardener + Cozy Lantern + OmniLight3D
	p1_body = CharacterBody3D.new()
	p1_body.name = "Player1Gardener"
	p1_body.position = Vector3(-1.8, 0.7, 1.4)

	var p1_col := CollisionShape3D.new()
	var p1_shape := CapsuleShape3D.new()
	p1_shape.radius = 0.38
	p1_shape.height = 1.4
	p1_col.shape = p1_shape
	p1_body.add_child(p1_col)

	p1_visual = Node3D.new()
	p1_visual.name = "P1VisualPivot"
	p1_body.add_child(p1_visual)
	add_child(p1_body)

	p1_actor = _load_glb_or_fallback(
		p1_visual,
		"res://assets/anim_hero_gardener.glb",
		Vector3(0.0, -0.7, 0.0),
		1.0,
		Color(0.24, 0.72, 0.45)
	)
	_play_actor_clip(p1_actor, "idle")

	# Attach swaying lantern to P1
	var lantern_mount := Node3D.new()
	lantern_mount.name = "LanternMount"
	lantern_mount.position = Vector3(0.46, 0.18, -0.32)
	p1_visual.add_child(lantern_mount)

	p1_lantern = _load_glb_or_fallback(
		lantern_mount,
		"res://assets/anim_cozy_lantern_sway.glb",
		Vector3.ZERO,
		0.85,
		Color(0.98, 0.78, 0.22)
	)
	_play_actor_clip(p1_lantern, "idle")

	p1_light = OmniLight3D.new()
	p1_light.name = "P1LanternLight"
	p1_light.position = Vector3(0.0, 0.28, 0.0)
	p1_light.light_color = COLOR_COLD
	p1_light.light_energy = 2.4
	p1_light.omni_range = 7.5
	lantern_mount.add_child(p1_light)

	# Player 2: Earthworm Buddy + OmniLight3D + AI Scout Helper
	p2_body = CharacterBody3D.new()
	p2_body.name = "Player2Earthworm"
	p2_body.position = Vector3(1.8, 0.5, 1.4)

	var p2_col := CollisionShape3D.new()
	var p2_shape := CapsuleShape3D.new()
	p2_shape.radius = 0.32
	p2_shape.height = 1.0
	p2_col.shape = p2_shape
	p2_body.add_child(p2_col)

	p2_visual = Node3D.new()
	p2_visual.name = "P2VisualPivot"
	p2_body.add_child(p2_visual)
	add_child(p2_body)

	p2_actor = _load_glb_or_fallback(
		p2_visual,
		"res://assets/anim_earthworm_buddy.glb",
		Vector3(0.0, -0.5, 0.0),
		1.0,
		Color(0.95, 0.56, 0.62)
	)
	_play_actor_clip(p2_actor, "idle")

	p2_light = OmniLight3D.new()
	p2_light.name = "P2BuddyLight"
	p2_light.position = Vector3(0.0, 0.55, 0.0)
	p2_light.light_color = COLOR_COLD
	p2_light.light_energy = 1.8
	p2_light.omni_range = 6.0
	p2_visual.add_child(p2_light)


func _load_glb_or_fallback(parent: Node3D, res_path: String, local_pos: Vector3, scale_factor: float, fallback_color: Color) -> Node3D:
	if batch7 != null and batch7.has_method("load_smart_glb"):
		return batch7.load_smart_glb(parent, res_path, local_pos, scale_factor)

	var root := Node3D.new()
	root.name = "FallbackActor"
	root.position = local_pos
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.30 * scale_factor
	cap.height = 0.90 * scale_factor
	var mat := StandardMaterial3D.new()
	mat.albedo_color = fallback_color
	mat.roughness = 0.45
	cap.material = mat
	mi.mesh = cap
	mi.position = Vector3(0.0, 0.45 * scale_factor, 0.0)
	root.add_child(mi)
	parent.add_child(root)
	return root


func _play_actor_clip(actor: Node3D, clip_name: String) -> void:
	if batch7 != null and batch7.has_method("play_clip") and is_instance_valid(actor):
		batch7.play_clip(actor, clip_name)


func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "HudLayer"
	add_child(cl)

	hud_label = Label.new()
	hud_label.name = "HudMainLabel"
	hud_label.position = Vector2(22, 16)
	hud_label.add_theme_font_size_override("font_size", 20)
	hud_label.add_theme_color_override("font_color", Color(0.99, 0.95, 0.72))
	hud_label.text = "${safeTitle} — Warmth: 0%% | Treasures Found: 0 / %d" % TREASURE_TARGET
	cl.add_child(hud_label)

	status_label = Label.new()
	status_label.name = "HudControlsLabel"
	status_label.position = Vector2(22, 46)
	status_label.add_theme_font_size_override("font_size", 14)
	status_label.add_theme_color_override("font_color", Color(0.75, 0.92, 0.98))
	status_label.text = "P1: WASD + SPACE Scan/Dig | P2 Worm Scout: Arrows + ENTER (AI assists!) | 2P Triangulation = 2x Bonus"
	cl.add_child(status_label)


func _physics_process(delta: float) -> void:
	elapsed_s += delta
	_step_player1(delta)
	_step_player2(delta)
	_step_sonar_and_lights(delta)
	_step_sonar_rings(delta)
	_step_primed_treasures()
	_step_coins(delta)
	_step_camera(delta)
	_update_hud()


func _step_player1(delta: float) -> void:
	if not is_instance_valid(p1_body):
		return

	var move_x: float = 0.0
	var move_z: float = 0.0
	if Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
		move_x -= 1.0
	if Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
		move_x += 1.0
	if Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
		move_z -= 1.0
	if Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
		move_z += 1.0

	var dir := Vector3(move_x, 0.0, move_z)
	if dir.length_squared() > 1.0:
		dir = dir.normalized()

	var speed := 5.6
	p1_body.velocity.x = dir.x * speed
	p1_body.velocity.z = dir.z * speed
	if not p1_body.is_on_floor():
		p1_body.velocity.y -= 20.0 * delta
	p1_body.move_and_slide()

	p1_body.position.x = clampf(p1_body.position.x, -MEADOW_HALF_W, MEADOW_HALF_W)
	p1_body.position.z = clampf(p1_body.position.z, -MEADOW_HALF_D, MEADOW_HALF_D)

	if dir.length_squared() > 0.02:
		var target_yaw: float = atan2(dir.x, dir.z)
		p1_visual.rotation.y = lerp_angle(p1_visual.rotation.y, target_yaw, minf(delta * 10.0, 1.0))
		_play_actor_clip(p1_actor, "walk")
		if is_instance_valid(p1_lantern):
			p1_lantern.rotation.z = sin(elapsed_s * 7.0) * 0.14
	else:
		_play_actor_clip(p1_actor, "idle")
		if is_instance_valid(p1_lantern):
			p1_lantern.rotation.z = sin(elapsed_s * 2.5) * 0.05

	p1_scan_cooldown = maxf(p1_scan_cooldown - delta, 0.0)
	var space_down: bool = Input.is_key_pressed(KEY_SPACE)
	if space_down and not p1_dig_was_down and p1_scan_cooldown <= 0.0:
		_trigger_scan_dig(1)
	p1_dig_was_down = space_down


func _step_player2(delta: float) -> void:
	if not is_instance_valid(p2_body):
		return

	var move_x: float = 0.0
	var move_z: float = 0.0
	if Input.is_key_pressed(KEY_LEFT):
		move_x -= 1.0
	if Input.is_key_pressed(KEY_RIGHT):
		move_x += 1.0
	if Input.is_key_pressed(KEY_UP):
		move_z -= 1.0
	if Input.is_key_pressed(KEY_DOWN):
		move_z += 1.0

	var dir := Vector3(move_x, 0.0, move_z)
	if dir.length_squared() > 0.01:
		p2_manual_timer = 3.0
		dir = dir.normalized()
	else:
		p2_manual_timer = maxf(p2_manual_timer - delta, 0.0)
		if p2_manual_timer <= 0.0:
			dir = _compute_p2_ai_scout_dir(delta)

	var speed := 5.1
	p2_body.velocity.x = dir.x * speed
	p2_body.velocity.z = dir.z * speed
	if not p2_body.is_on_floor():
		p2_body.velocity.y -= 20.0 * delta
	p2_body.move_and_slide()

	p2_body.position.x = clampf(p2_body.position.x, -MEADOW_HALF_W, MEADOW_HALF_W)
	p2_body.position.z = clampf(p2_body.position.z, -MEADOW_HALF_D, MEADOW_HALF_D)

	if dir.length_squared() > 0.02:
		var target_yaw: float = atan2(dir.x, dir.z)
		p2_visual.rotation.y = lerp_angle(p2_visual.rotation.y, target_yaw, minf(delta * 9.0, 1.0))
		_play_actor_clip(p2_actor, "walk")
	else:
		_play_actor_clip(p2_actor, "idle")

	p2_scan_cooldown = maxf(p2_scan_cooldown - delta, 0.0)
	var enter_down: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	if enter_down and not p2_dig_was_down and p2_scan_cooldown <= 0.0:
		_trigger_scan_dig(2)
	p2_dig_was_down = enter_down


func _compute_p2_ai_scout_dir(delta: float) -> Vector3:
	p2_scout_angle += delta * 0.9
	var target_treasure: Dictionary = _nearest_unfound_treasure(p1_body.position if is_instance_valid(p1_body) else p2_body.position)
	if target_treasure.is_empty():
		return Vector3.ZERO

	var t_pos: Vector3 = target_treasure["pos"]
	var scout_offset := Vector3(cos(p2_scout_angle) * 1.15, 0.0, sin(p2_scout_angle) * 1.15)
	var desired := Vector3(t_pos.x + scout_offset.x, p2_body.position.y, t_pos.z + scout_offset.z)
	var delta_vec := Vector3(desired.x - p2_body.position.x, 0.0, desired.z - p2_body.position.z)
	if delta_vec.length() < 0.35:
		return Vector3.ZERO
	return delta_vec.normalized()


func _nearest_unfound_treasure(from_pos: Vector3) -> Dictionary:
	var best: Dictionary = {}
	var best_dist: float = 1e9
	for t in treasures:
		if bool(t["found"]):
			continue
		var t_pos: Vector3 = t["pos"]
		var d: float = Vector2(from_pos.x - t_pos.x, from_pos.z - t_pos.z).length()
		if d < best_dist:
			best_dist = d
			best = t
	return best


func _warmth_from_pos(from_pos: Vector3) -> float:
	var nearest := _nearest_unfound_treasure(from_pos)
	if nearest.is_empty():
		return 1.0 if victory_triggered else 0.0
	var t_pos: Vector3 = nearest["pos"]
	var d: float = Vector2(from_pos.x - t_pos.x, from_pos.z - t_pos.z).length()
	return clampf(1.0 - (d / 11.0), 0.0, 1.0)


func _warmth_color(w: float) -> Color:
	var cw: float = clampf(w, 0.0, 1.0)
	if cw < 0.5:
		return COLOR_COLD.lerp(COLOR_WARM, cw * 2.0)
	return COLOR_WARM.lerp(COLOR_HOT, (cw - 0.5) * 2.0)


func _step_sonar_and_lights(delta: float) -> void:
	if is_instance_valid(p1_body):
		p1_warmth = _warmth_from_pos(p1_body.position)
		var c1: Color = _warmth_color(p1_warmth)
		if is_instance_valid(p1_light):
			p1_light.light_color = c1
			p1_light.light_energy = lerpf(1.9, 3.6, p1_warmth)

		if not victory_triggered:
			p1_sonar_timer -= delta
			if p1_sonar_timer <= 0.0:
				var interval1: float = lerpf(1.25, 0.24, p1_warmth)
				p1_sonar_timer = interval1
				_spawn_sonar_ring(Vector3(p1_body.position.x, 0.06, p1_body.position.z), c1, 1.8 + p1_warmth * 1.4)
				_play_warmth_chime(p1_warmth)

	if is_instance_valid(p2_body):
		p2_warmth = _warmth_from_pos(p2_body.position)
		var c2: Color = _warmth_color(p2_warmth)
		if is_instance_valid(p2_light):
			p2_light.light_color = c2
			p2_light.light_energy = lerpf(1.5, 3.0, p2_warmth)

		if not victory_triggered:
			p2_sonar_timer -= delta
			if p2_sonar_timer <= 0.0:
				var interval2: float = lerpf(1.45, 0.30, p2_warmth)
				p2_sonar_timer = interval2
				_spawn_sonar_ring(Vector3(p2_body.position.x, 0.05, p2_body.position.z), c2, 1.4 + p2_warmth * 1.1)


func _play_warmth_chime(w: float) -> void:
	if sfx == null or not sfx.has_method("play_sfx"):
		return
	if w >= 0.72:
		sfx.play_sfx("coin")
	elif w >= 0.36:
		sfx.play_sfx("jump")
	else:
		sfx.play_sfx("putt")


func _spawn_sonar_ring(origin: Vector3, col: Color, max_scale: float) -> void:
	var mi := MeshInstance3D.new()
	mi.name = "SonarRing"
	var torus := TorusMesh.new()
	torus.inner_radius = 0.78
	torus.outer_radius = 0.92
	torus.rings = 24
	torus.ring_segments = 8

	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(col.r, col.g, col.b, 0.85)
	mat.emission_enabled = true
	mat.emission = col
	mat.emission_energy_multiplier = 2.0
	torus.material = mat

	mi.mesh = torus
	mi.position = origin
	mi.scale = Vector3(0.3, 0.35, 0.3)
	add_child(mi)

	sonar_rings.append({
		"mesh": mi,
		"mat": mat,
		"age": 0.0,
		"max_age": 0.75,
		"max_scale": max_scale,
		"color": col,
	})


func _step_sonar_rings(delta: float) -> void:
	for i in range(sonar_rings.size() - 1, -1, -1):
		var entry: Dictionary = sonar_rings[i]
		var age: float = float(entry["age"]) + delta
		var max_age: float = float(entry["max_age"])
		var mi: MeshInstance3D = entry["mesh"]
		var mat: StandardMaterial3D = entry["mat"]

		if age >= max_age or not is_instance_valid(mi):
			if is_instance_valid(mi):
				mi.queue_free()
			sonar_rings.remove_at(i)
			continue

		entry["age"] = age
		var t: float = age / max_age
		var s: float = lerpf(0.32, float(entry["max_scale"]), t)
		mi.scale = Vector3(s, 0.35, s)
		var col: Color = entry["color"]
		mat.albedo_color = Color(col.r, col.g, col.b, (1.0 - t) * 0.82)
		mat.emission_energy_multiplier = (1.0 - t) * 2.0


func _trigger_scan_dig(player_id: int) -> void:
	var actor_body: CharacterBody3D = p1_body if player_id == 1 else p2_body
	var actor_node: Node3D = p1_actor if player_id == 1 else p2_actor
	var actor_warmth: float = p1_warmth if player_id == 1 else p2_warmth
	var ring_color: Color = _warmth_color(actor_warmth)

	if player_id == 1:
		p1_scan_cooldown = 0.38
	else:
		p2_scan_cooldown = 0.38

	if is_instance_valid(actor_body):
		_spawn_sonar_ring(Vector3(actor_body.position.x, 0.08, actor_body.position.z), ring_color, 3.2)

	if juicee != null and is_instance_valid(actor_node):
		if juicee.has_method("squash_stretch"):
			juicee.squash_stretch(actor_node, Vector3(1.25, 0.78, 1.25), 0.20)
		if juicee.has_method("flash_node"):
			juicee.flash_node(actor_node, ring_color, 0.14)

	if is_instance_valid(actor_node) and actor_node.has_meta("wiggle"):
		var wiggle = actor_node.get_meta("wiggle")
		if wiggle != null and wiggle.has_method("impulse"):
			wiggle.impulse(Vector3.UP, 1.2)

	var hit_treasure: Dictionary = _nearest_unfound_treasure(actor_body.position)
	if hit_treasure.is_empty():
		_play_warmth_chime(actor_warmth)
		return

	var t_pos: Vector3 = hit_treasure["pos"]
	var dist: float = Vector2(actor_body.position.x - t_pos.x, actor_body.position.z - t_pos.z).length()
	if dist > SCAN_RADIUS:
		_play_warmth_chime(actor_warmth)
		if juicee != null and juicee.has_method("spawn_popup"):
			var pct: int = int(round(actor_warmth * 100.0))
			juicee.spawn_popup(self, actor_body.position + Vector3(0.0, 1.3, 0.0), "Scan %d%%" % pct, ring_color)
		return

	# Check 2P triangulation: both P1 and P2 near the treasure and co-op scanning!
	var d1: float = Vector2(p1_body.position.x - t_pos.x, p1_body.position.z - t_pos.z).length() if is_instance_valid(p1_body) else 999.0
	var d2: float = Vector2(p2_body.position.x - t_pos.x, p2_body.position.z - t_pos.z).length() if is_instance_valid(p2_body) else 999.0
	var both_near: bool = (d1 <= SCAN_RADIUS) and (d2 <= SCAN_RADIUS)
	var p2_ai_assisting: bool = (player_id == 1) and (p2_manual_timer <= 0.0) and (d2 <= SCAN_RADIUS + 0.4)

	if both_near:
		var primed_by: int = int(hit_treasure["primed_by"])
		var primed_at: float = float(hit_treasure["primed_at"])
		if p2_ai_assisting:
			_unearth_treasure(hit_treasure, true)
			return
		if primed_by == 0 or (elapsed_s - primed_at) > TRIANGULATION_WINDOW_S:
			hit_treasure["primed_by"] = player_id
			hit_treasure["primed_at"] = elapsed_s
			_play_warmth_chime(1.0)
			_spawn_sonar_ring(Vector3(t_pos.x, 0.10, t_pos.z), COLOR_WARM, 3.0)
			if juicee != null and juicee.has_method("spawn_popup"):
				juicee.spawn_popup(self, t_pos + Vector3(0.0, 1.35, 0.0), "LOCKED! Partner Dig = 2x!", COLOR_WARM)
			return
		elif primed_by != player_id:
			_unearth_treasure(hit_treasure, true)
			return
		else:
			_unearth_treasure(hit_treasure, false)
			return

	_unearth_treasure(hit_treasure, false)


func _step_primed_treasures() -> void:
	for t in treasures:
		if bool(t["found"]):
			continue
		var primed_by: int = int(t["primed_by"])
		var primed_at: float = float(t["primed_at"])
		if primed_by != 0 and (elapsed_s - primed_at) >= TRIANGULATION_WINDOW_S:
			t["primed_by"] = 0
			_unearth_treasure(t, false)


func _unearth_treasure(t: Dictionary, is_triangulated: bool) -> void:
	t["found"] = true
	treasures_found += 1
	var gained: int = 200 if is_triangulated else 100
	score += gained
	if is_triangulated:
		bonus_count += 1

	var t_pos: Vector3 = t["pos"]
	var marker: MeshInstance3D = t["marker"]
	if is_instance_valid(marker):
		marker.visible = false

	# Spawn unearthed chest GLB + star coin reward(s)
	var chest: Node3D = _load_glb_or_fallback(
		self,
		"res://assets/anim_party_treasure_chest.glb",
		t_pos,
		1.0,
		Color(0.85, 0.58, 0.14)
	)
	t["chest"] = chest
	_play_actor_clip(chest, "open")

	var coin_total: int = 2 if is_triangulated else 1
	for c_idx in range(coin_total):
		var offset_x: float = (-0.42 + 0.84 * float(c_idx)) if coin_total > 1 else 0.0
		var coin_pos := Vector3(t_pos.x + offset_x, 1.15, t_pos.z)
		var coin: Node3D = _load_glb_or_fallback(
			self,
			"res://assets/plat_star_coin.glb",
			coin_pos,
			0.75,
			Color(1.0, 0.88, 0.22)
		)
		active_coins.append({
			"node": coin,
			"base_y": coin.position.y,
			"phase": float(c_idx) * 1.4,
		})

	_spawn_sonar_ring(Vector3(t_pos.x, 0.10, t_pos.z), COLOR_GOLD_BURST, 4.2)

	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("victory" if is_triangulated else "coin")

	if juicee != null:
		if juicee.has_method("squash_stretch") and is_instance_valid(chest):
			juicee.squash_stretch(chest, Vector3(1.32, 0.72, 1.32), 0.26)
		if juicee.has_method("add_trauma"):
			juicee.add_trauma(0.55 if is_triangulated else 0.35)
		if juicee.has_method("hitstop"):
			juicee.hitstop(0.055 if is_triangulated else 0.035)
		if juicee.has_method("spawn_popup"):
			var msg: String = "2P TRIANGULATION 2x! +%d" % gained if is_triangulated else "TREASURE! +%d" % gained
			var pop_col: Color = COLOR_HOT if is_triangulated else COLOR_WARM
			juicee.spawn_popup(self, t_pos + Vector3(0.0, 1.7, 0.0), msg, pop_col)

	if treasures_found >= TREASURE_TARGET and not victory_triggered:
		victory_triggered = true
		if sfx != null and sfx.has_method("play_sfx"):
			sfx.play_sfx("victory")
		if batch7 != null and batch7.has_method("play_voice"):
			batch7.play_voice("guide_party_win.ogg")
		if juicee != null and juicee.has_method("spawn_popup"):
			juicee.spawn_popup(self, t_pos + Vector3(0.0, 2.35, 0.0), "MEADOW COMPLETE!", Color(0.55, 1.0, 0.65))


func _step_coins(delta: float) -> void:
	for entry in active_coins:
		var node: Node3D = entry["node"]
		if not is_instance_valid(node):
			continue
		node.rotate_y(delta * 2.6)
		var base_y: float = float(entry["base_y"])
		var phase: float = float(entry["phase"])
		node.position.y = base_y + sin(elapsed_s * 3.2 + phase) * 0.16


func _step_camera(delta: float) -> void:
	if not is_instance_valid(cam) or not is_instance_valid(p1_body) or not is_instance_valid(p2_body):
		return
	var mid: Vector3 = (p1_body.position + p2_body.position) * 0.5
	var desired_pos := Vector3(mid.x * 0.45, 11.2, 13.2 + mid.z * 0.35)
	cam.position = cam.position.lerp(desired_pos, minf(delta * 4.5, 1.0))
	cam.look_at(Vector3(mid.x * 0.4, 0.35, mid.z * 0.4), Vector3.UP)


func _update_hud() -> void:
	if not is_instance_valid(hud_label):
		return
	var best_warmth: float = maxf(p1_warmth, p2_warmth)
	var warmth_pct: int = int(round(best_warmth * 100.0))
	if victory_triggered:
		hud_label.text = "${safeTitle} — Warmth: 100%% | Treasures Found: %d / %d | Score: %d (2x: %d) — YOU WIN!" % [
			treasures_found, TREASURE_TARGET, score, bonus_count
		]
	else:
		hud_label.text = "${safeTitle} — Warmth: %d%% | Treasures Found: %d / %d | Score: %d (2x: %d)" % [
			warmth_pct, treasures_found, TREASURE_TARGET, score, bonus_count
		]
`;

  return { mainGd };
}
