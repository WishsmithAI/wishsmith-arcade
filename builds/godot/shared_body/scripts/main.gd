# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## Wishsmith Arcade — Turbo Turtle Mech (shared_body Co-op)
## MIT License — Godot 4.4.1 3D Implementation

const ARENA_HALF_W := 13.0
const ARENA_HALF_D := 10.0
const GOAL_MIN_X := 8.2
const GOAL_HALF_Z := 4.4
const MECH_MAX_SPEED := 9.2
const MECH_TURN_SPEED := 2.65
const TURRET_TURN_SPEED := 2.9
const RECOIL_IMPULSE := 5.2
const FIRE_COOLDOWN := 0.34
const STOMP_COOLDOWN := 1.25
const STOMP_RADIUS := 2.85
const ORB_SPEED := 20.5

var sfx: Node = null
var juicee: Node = null
var batch7: Node = null

var cam_rig: Node3D = null
var cam: Camera3D = null
var hud_label: Label = null

var mech: CharacterBody3D = null
var mech_visual: Node3D = null
var turret: Node3D = null
var cannon_barrels: Node3D = null
var driver_actor: Node3D = null
var gunner_actor: Node3D = null
var treasure_chest: Node3D = null

var leg_meshes: Array[MeshInstance3D] = []
var leg_base_pos: Array[Vector3] = []
var exhaust_flames: Array[MeshInstance3D] = []

var ember_pits: Array[Dictionary] = []
var boost_pads: Array[Dictionary] = []
var crates: Array[Dictionary] = []
var water_orbs: Array[Dictionary] = []
var shockwaves: Array[Dictionary] = []

var mech_vel := Vector3.ZERO
var gait_phase := 0.0
var fire_cd := 0.0
var stomp_cd := 0.0
var turbo_timer := 0.0
var barrel_recoil := 0.0
var p2_manual_timer := 0.0
var ai_fire_timer := 0.8
var elapsed_time := 0.0
var score := 0
var pits_cleared := 0
var crates_scored := 0
var won := false
var shift_was_down := false
var r_was_down := false


func _ready() -> void:
	_setup_bridges()
	_setup_env()
	_build_courtyard()
	_build_bumper_walls()
	_build_turtle_mech()
	_spawn_objectives()
	_build_hud()
	_update_hud()
	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("race_go.ogg")
	if juicee != null and juicee.has_method("spawn_popup") and is_instance_valid(mech):
		juicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.5, 0.0), "TURBO TURTLE GO!", Color("#fb923c"))


func _setup_bridges() -> void:
	if FileAccess.file_exists("res://scripts/sfxr.gd"):
		var sfx_script = load("res://scripts/sfxr.gd")
		if sfx_script != null:
			sfx = sfx_script.new()
			add_child(sfx)

	if FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
		var juicee_script = load("res://scripts/juicee_bridge.gd")
		if juicee_script != null:
			juicee = juicee_script.new()
			add_child(juicee)

	if FileAccess.file_exists("res://scripts/batch7_animator.gd"):
		var batch7_script = load("res://scripts/batch7_animator.gd")
		if batch7_script != null:
			batch7 = batch7_script.new()
			add_child(batch7)


func _setup_env() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#0284c7")
	sky_mat.sky_horizon_color = Color("#bae6fd")
	sky_mat.ground_bottom_color = Color("#1e293b")
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.65

	var we := WorldEnvironment.new()
	we.name = "WorldEnv"
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "SunLight"
	sun.rotation_degrees = Vector3(-52.0, 32.0, 0.0)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	add_child(sun)

	cam_rig = Node3D.new()
	cam_rig.name = "CameraRig"
	cam_rig.position = Vector3(-4.0, 12.5, 13.5)
	add_child(cam_rig)
	cam_rig.look_at(Vector3(0.0, 0.8, 0.0), Vector3.UP)

	cam = Camera3D.new()
	cam.name = "MainCamera"
	cam.fov = 52.0
	cam.current = true
	cam_rig.add_child(cam)

	if juicee != null and juicee.has_method("attach_camera"):
		juicee.attach_camera(cam)


func _make_mat(col: Color, rough: float = 0.5, metal: float = 0.05, emit_col: Color = Color.BLACK, emit_energy: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic = metal
	if emit_energy > 0.0:
		m.emission_enabled = true
		m.emission = emit_col
		m.emission_energy_multiplier = emit_energy
	return m


func _build_courtyard() -> void:
	# Grounded StaticBody3D floor whose top surface sits exactly at y = 0.0
	var floor_body := StaticBody3D.new()
	floor_body.name = "CourtyardFloor"
	floor_body.position = Vector3(0.0, -0.5, 0.0)

	var floor_mi := MeshInstance3D.new()
	var floor_mesh := BoxMesh.new()
	floor_mesh.size = Vector3(28.0, 1.0, 22.0)
	floor_mesh.material = _make_mat(Color("#2d5a4c"), 0.82, 0.04)
	floor_mi.mesh = floor_mesh
	floor_body.add_child(floor_mi)

	var floor_col := CollisionShape3D.new()
	var floor_shape := BoxShape3D.new()
	floor_shape.size = Vector3(28.0, 1.0, 22.0)
	floor_col.shape = floor_shape
	floor_body.add_child(floor_col)
	add_child(floor_body)

	# Courtyard decorative grid pavers
	var tile_mat := _make_mat(Color("#3b7361"), 0.78, 0.05)
	for ix in range(-5, 5):
		for iz in range(-4, 5):
			if (ix + iz) % 2 == 0:
				var tile := MeshInstance3D.new()
				var tm := BoxMesh.new()
				tm.size = Vector3(2.2, 0.03, 2.0)
				tm.material = tile_mat
				tile.mesh = tm
				tile.position = Vector3(float(ix) * 2.35, 0.015, float(iz) * 2.15)
				add_child(tile)

	# Goal Zone drop pad on the East courtyard wing
	var goal_pad := MeshInstance3D.new()
	goal_pad.name = "GoalZonePad"
	var gp_mesh := BoxMesh.new()
	gp_mesh.size = Vector3(4.6, 0.06, 8.8)
	gp_mesh.material = _make_mat(Color("#166534"), 0.55, 0.1, Color("#4ade80"), 0.45)
	goal_pad.mesh = gp_mesh
	goal_pad.position = Vector3(10.5, 0.03, 0.0)
	add_child(goal_pad)

	var stripe_mat := _make_mat(Color("#fb923c"), 0.35, 0.2, Color("#fb923c"), 0.8)
	for z_sign in [-1.0, 1.0]:
		var pylon := MeshInstance3D.new()
		var pm := CylinderMesh.new()
		pm.top_radius = 0.24
		pm.bottom_radius = 0.3
		pm.height = 1.9
		pm.material = stripe_mat
		pylon.mesh = pm
		pylon.position = Vector3(8.3, 0.95, z_sign * 4.4)
		add_child(pylon)


func _build_bumper_walls() -> void:
	var wall_defs := [
		{"name": "WallNorth", "pos": Vector3(0.0, 0.9, -10.5), "size": Vector3(28.0, 1.8, 1.0)},
		{"name": "WallSouth", "pos": Vector3(0.0, 0.9, 10.5), "size": Vector3(28.0, 1.8, 1.0)},
		{"name": "WallWest", "pos": Vector3(-13.5, 0.9, 0.0), "size": Vector3(1.0, 1.8, 22.0)},
		{"name": "WallEast", "pos": Vector3(13.5, 0.9, 0.0), "size": Vector3(1.0, 1.8, 22.0)},
	]
	var wall_mat := _make_mat(Color("#475569"), 0.55, 0.2)
	var trim_mat := _make_mat(Color("#f97316"), 0.35, 0.15, Color("#fb923c"), 0.35)

	for wd in wall_defs:
		var wb := StaticBody3D.new()
		wb.name = String(wd["name"])
		wb.position = wd["pos"] as Vector3
		var sz: Vector3 = wd["size"] as Vector3

		var wmi := MeshInstance3D.new()
		var wm := BoxMesh.new()
		wm.size = sz
		wm.material = wall_mat
		wmi.mesh = wm
		wb.add_child(wmi)

		var trim := MeshInstance3D.new()
		var tm := BoxMesh.new()
		tm.size = Vector3(sz.x + 0.08, 0.24, sz.z + 0.08)
		tm.material = trim_mat
		trim.mesh = tm
		trim.position = Vector3(0.0, 0.65, 0.0)
		wb.add_child(trim)

		var wcol := CollisionShape3D.new()
		var wsh := BoxShape3D.new()
		wsh.size = sz
		wcol.shape = wsh
		wb.add_child(wcol)
		add_child(wb)


func _build_turtle_mech() -> void:
	mech = CharacterBody3D.new()
	mech.name = "TurboTurtleMech"
	mech.position = Vector3(-6.5, 0.0, 0.0)
	mech.rotation_degrees = Vector3(0.0, -90.0, 0.0)

	var mcol := CollisionShape3D.new()
	var msh := BoxShape3D.new()
	msh.size = Vector3(1.85, 1.5, 2.25)
	mcol.shape = msh
	mcol.position = Vector3(0.0, 0.75, 0.0)
	mech.add_child(mcol)

	mech_visual = Node3D.new()
	mech_visual.name = "MechVisual"
	mech.add_child(mech_visual)

	# Lower armored belly frame
	var chassis := MeshInstance3D.new()
	var cm := BoxMesh.new()
	cm.size = Vector3(1.6, 0.36, 2.05)
	cm.material = _make_mat(Color("#1e3a5f"), 0.45, 0.45)
	chassis.mesh = cm
	chassis.position = Vector3(0.0, 0.44, 0.0)
	mech_visual.add_child(chassis)

	# Stylized armored turtle shell dome
	var shell := MeshInstance3D.new()
	shell.name = "TurtleShell"
	var sm := SphereMesh.new()
	sm.radius = 0.85
	sm.height = 1.7
	sm.material = _make_mat(Color("#10b981"), 0.38, 0.25)
	shell.mesh = sm
	shell.scale = Vector3(1.12, 0.62, 1.28)
	shell.position = Vector3(0.0, 0.78, 0.05)
	mech_visual.add_child(shell)

	# Shell rim & gold armor scutes
	var rim := MeshInstance3D.new()
	var rm := CylinderMesh.new()
	rm.top_radius = 1.04
	rm.bottom_radius = 1.12
	rm.height = 0.16
	rm.material = _make_mat(Color("#fb923c"), 0.32, 0.55)
	rim.mesh = rm
	rim.scale = Vector3(0.95, 1.0, 1.15)
	rim.position = Vector3(0.0, 0.64, 0.05)
	mech_visual.add_child(rim)

	# Front helm deck for P1 Driver
	var helm := MeshInstance3D.new()
	var hm := BoxMesh.new()
	hm.size = Vector3(0.92, 0.18, 0.78)
	hm.material = _make_mat(Color("#334155"), 0.4, 0.5)
	helm.mesh = hm
	helm.position = Vector3(0.0, 0.56, -1.02)
	mech_visual.add_child(helm)

	var wheel := MeshInstance3D.new()
	var whm := CylinderMesh.new()
	whm.top_radius = 0.2
	whm.bottom_radius = 0.2
	whm.height = 0.06
	whm.material = _make_mat(Color("#38bdf8"), 0.25, 0.4, Color("#38bdf8"), 0.9)
	wheel.mesh = whm
	wheel.rotation_degrees = Vector3(65.0, 0.0, 0.0)
	wheel.position = Vector3(0.0, 0.86, -1.32)
	mech_visual.add_child(wheel)

	# Rear twin turbo exhaust thrusters
	var pipe_mat := _make_mat(Color("#475569"), 0.35, 0.7)
	var flame_mat := _make_mat(Color("#38bdf8"), 0.15, 0.0, Color("#38bdf8"), 2.2)
	exhaust_flames.clear()
	for sx in [-0.46, 0.46]:
		var pipe := MeshInstance3D.new()
		var pm := CylinderMesh.new()
		pm.top_radius = 0.14
		pm.bottom_radius = 0.18
		pm.height = 0.45
		pm.material = pipe_mat
		pipe.mesh = pm
		pipe.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		pipe.position = Vector3(sx, 0.54, 1.08)
		mech_visual.add_child(pipe)

		var fl := MeshInstance3D.new()
		var fm := CylinderMesh.new()
		fm.top_radius = 0.02
		fm.bottom_radius = 0.12
		fm.height = 0.4
		fm.material = flame_mat
		fl.mesh = fm
		fl.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		fl.position = Vector3(sx, 0.54, 1.44)
		mech_visual.add_child(fl)
		exhaust_flames.append(fl)

	# 4 bobbing armored turtle leg meshes
	leg_meshes.clear()
	leg_base_pos.clear()
	var leg_offsets := [
		Vector3(-0.88, 0.24, -0.72),
		Vector3(0.88, 0.24, -0.72),
		Vector3(-0.88, 0.24, 0.72),
		Vector3(0.88, 0.24, 0.72),
	]
	var leg_mat := _make_mat(Color("#0f766e"), 0.45, 0.35)
	for i in range(leg_offsets.size()):
		var leg := MeshInstance3D.new()
		leg.name = "TurtleLeg_%d" % i
		var lm := BoxMesh.new()
		lm.size = Vector3(0.38, 0.48, 0.48)
		lm.material = leg_mat
		leg.mesh = lm
		leg.position = leg_offsets[i]
		mech_visual.add_child(leg)
		leg_meshes.append(leg)
		leg_base_pos.append(leg_offsets[i])

	# Rotating Turret Node3D on top of shell
	turret = Node3D.new()
	turret.name = "HydroTurret"
	turret.position = Vector3(0.0, 1.22, 0.08)
	mech_visual.add_child(turret)

	var turret_base := MeshInstance3D.new()
	var tbm := CylinderMesh.new()
	tbm.top_radius = 0.52
	tbm.bottom_radius = 0.6
	tbm.height = 0.22
	tbm.material = _make_mat(Color("#1d4ed8"), 0.35, 0.45)
	turret_base.mesh = tbm
	turret_base.position = Vector3(0.0, 0.08, 0.0)
	turret.add_child(turret_base)

	cannon_barrels = Node3D.new()
	cannon_barrels.name = "CannonBarrels"
	turret.add_child(cannon_barrels)

	var barrel_mat := _make_mat(Color("#94a3b8"), 0.28, 0.75)
	var tip_mat := _make_mat(Color("#38bdf8"), 0.2, 0.2, Color("#38bdf8"), 1.6)
	for bx in [-0.24, 0.24]:
		var b_mi := MeshInstance3D.new()
		var b_mesh := CylinderMesh.new()
		b_mesh.top_radius = 0.09
		b_mesh.bottom_radius = 0.11
		b_mesh.height = 0.95
		b_mesh.material = barrel_mat
		b_mi.mesh = b_mesh
		b_mi.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		b_mi.position = Vector3(bx, 0.24, -0.58)
		cannon_barrels.add_child(b_mi)

		var tip := MeshInstance3D.new()
		var tip_m := CylinderMesh.new()
		tip_m.top_radius = 0.12
		tip_m.bottom_radius = 0.12
		tip_m.height = 0.12
		tip_m.material = tip_mat
		tip.mesh = tip_m
		tip.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		tip.position = Vector3(bx, 0.24, -1.05)
		cannon_barrels.add_child(tip)

	add_child(mech)

	# Load Batch 7 Driver (anim_dairy_cow.glb) at front helm and Gunner (anim_hero_wizard.glb) on turret
	if batch7 != null and batch7.has_method("load_smart_glb"):
		driver_actor = batch7.load_smart_glb(mech_visual, "res://assets/anim_dairy_cow.glb", Vector3(0.0, 0.65, -0.96), 0.72)
		if is_instance_valid(driver_actor):
			driver_actor.rotation_degrees.y = 180.0

		gunner_actor = batch7.load_smart_glb(turret, "res://assets/anim_hero_wizard.glb", Vector3(0.0, 0.19, 0.16), 0.72)
		if is_instance_valid(gunner_actor):
			gunner_actor.rotation_degrees.y = 180.0


func _spawn_objectives() -> void:
	# 5 Ember Fire-Pit Targets
	var pit_coords := [
		Vector3(-3.0, 0.0, -5.8),
		Vector3(-2.5, 0.0, 5.8),
		Vector3(2.8, 0.0, -5.6),
		Vector3(3.2, 0.0, 5.5),
		Vector3(5.6, 0.0, 0.0),
	]
	var stone_mat := _make_mat(Color("#64748b"), 0.8, 0.1)
	for i in range(pit_coords.size()):
		var p_root := Node3D.new()
		p_root.name = "EmberPit_%d" % i
		p_root.position = pit_coords[i]

		var ring := MeshInstance3D.new()
		var rm := CylinderMesh.new()
		rm.top_radius = 1.05
		rm.bottom_radius = 1.2
		rm.height = 0.28
		rm.material = stone_mat
		ring.mesh = rm
		ring.position = Vector3(0.0, 0.14, 0.0)
		p_root.add_child(ring)

		var coal := MeshInstance3D.new()
		coal.set_meta("allow_float", true)
		coal.set_meta("submesh_part", true)
		var cm := CylinderMesh.new()
		cm.top_radius = 0.8
		cm.bottom_radius = 0.8
		cm.height = 0.16
		var coal_mat := _make_mat(Color("#ea580c"), 0.4, 0.0, Color("#f97316"), 1.8)
		cm.material = coal_mat
		coal.mesh = cm
		coal.position = Vector3(0.0, 0.22, 0.0)
		p_root.add_child(coal)

		var flames := Node3D.new()
		flames.position = Vector3(0.0, 0.3, 0.0)
		p_root.add_child(flames)
		var flame_mat := _make_mat(Color("#fde047"), 0.2, 0.0, Color("#fb923c"), 2.4)
		for f_idx in range(3):
			var f_mi := MeshInstance3D.new()
			f_mi.set_meta("allow_float", true)
			f_mi.set_meta("submesh_part", true)
			var fm := CylinderMesh.new()
			fm.top_radius = 0.02
			fm.bottom_radius = 0.28
			fm.height = 0.85
			fm.material = flame_mat
			f_mi.mesh = fm
			var ang := float(f_idx) * TAU / 3.0
			f_mi.position = Vector3(cos(ang) * 0.28, 0.42, sin(ang) * 0.28)
			flames.add_child(f_mi)

		add_child(p_root)
		ember_pits.append({
			"node": p_root,
			"coal_mat": coal_mat,
			"flames": flames,
			"extinguished": false,
			"phase": float(i) * 1.3,
		})

	# 3 Boost Pads
	var pad_coords := [
		Vector3(-8.5, 0.02, -4.8),
		Vector3(-8.5, 0.02, 4.8),
		Vector3(0.0, 0.02, 0.0),
	]
	for i in range(pad_coords.size()):
		var pad := MeshInstance3D.new()
		pad.name = "BoostPad_%d" % i
		var pm := CylinderMesh.new()
		pm.top_radius = 1.05
		pm.bottom_radius = 1.15
		pm.height = 0.08
		pm.material = _make_mat(Color("#0284c7"), 0.25, 0.3, Color("#38bdf8"), 1.9)
		pad.mesh = pm
		pad.position = pad_coords[i]
		add_child(pad)
		boost_pads.append({"node": pad, "cd": 0.0})

	# 4 Target Crates (CharacterBody3D with BoxShape3D CollisionShape3D)
	var crate_coords := [
		Vector3(-1.5, 0.0, -2.5),
		Vector3(-1.5, 0.0, 2.5),
		Vector3(3.4, 0.0, -2.4),
		Vector3(3.4, 0.0, 2.4),
	]
	for i in range(crate_coords.size()):
		var cb := CharacterBody3D.new()
		cb.name = "TargetCrate_%d" % i
		cb.position = crate_coords[i]

		var c_mi := MeshInstance3D.new()
		var c_mesh := BoxMesh.new()
		c_mesh.size = Vector3(1.15, 1.15, 1.15)
		c_mesh.material = _make_mat(Color("#d97706"), 0.55, 0.12)
		c_mi.mesh = c_mesh
		c_mi.position = Vector3(0.0, 0.575, 0.0)
		cb.add_child(c_mi)

		var band := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.2, 0.22, 1.2)
		bm.material = _make_mat(Color("#fb923c"), 0.35, 0.25)
		band.mesh = bm
		band.position = Vector3(0.0, 0.575, 0.0)
		cb.add_child(band)

		var c_col := CollisionShape3D.new()
		var c_sh := BoxShape3D.new()
		c_sh.size = Vector3(1.15, 1.15, 1.15)
		c_col.shape = c_sh
		c_col.position = Vector3(0.0, 0.575, 0.0)
		cb.add_child(c_col)

		add_child(cb)
		crates.append({
			"body": cb,
			"vel": Vector3.ZERO,
			"scored": false,
			"home": crate_coords[i],
		})

	# Treasure chest prop inside the Goal Zone
	if batch7 != null and batch7.has_method("load_smart_glb"):
		treasure_chest = batch7.load_smart_glb(self, "res://assets/anim_party_treasure_chest.glb", Vector3(11.1, 0.0, 0.0), 1.1)
		if is_instance_valid(treasure_chest):
			treasure_chest.rotation_degrees.y = -90.0


func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "HudLayer"
	add_child(cl)

	hud_label = Label.new()
	hud_label.name = "HudLabel"
	hud_label.position = Vector2(20, 16)
	hud_label.add_theme_font_size_override("font_size", 20)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.08, 0.14, 0.72)
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(10)
	hud_label.add_theme_stylebox_override("normal", sb)
	cl.add_child(hud_label)


func _update_hud() -> void:
	if not is_instance_valid(hud_label):
		return
	var mode_str := "P2 MANUAL" if p2_manual_timer > 0.0 else "AI GUNNER"
	var banner := ""
	if won:
		banner = " | VICTORY! Press R to Reset"
	hud_label.text = "Turbo Turtle Mech | Pits: %d/%d | Crates: %d/%d | Score: %d | %s%s\nP1: WASD Drive + SHIFT Stomp | P2: Left/Right Aim + SPACE/ENTER Water Orb (Recoil!)" % [
		pits_cleared, ember_pits.size(), crates_scored, crates.size(), score, mode_str, banner
	]


func _physics_process(delta: float) -> void:
	elapsed_time += delta
	fire_cd = maxf(fire_cd - delta, 0.0)
	stomp_cd = maxf(stomp_cd - delta, 0.0)
	turbo_timer = maxf(turbo_timer - delta, 0.0)
	barrel_recoil = maxf(barrel_recoil - delta * 3.8, 0.0)
	p2_manual_timer = maxf(p2_manual_timer - delta, 0.0)

	var r_down := Input.is_key_pressed(KEY_R)
	if r_down and not r_was_down:
		_reset_game()
	r_was_down = r_down

	_step_mech(delta)
	_step_turret_and_gunner(delta)
	_step_orbs(delta)
	_step_crates(delta)
	_step_boost_pads(delta)
	_step_visuals(delta)
	_step_camera(delta)
	_update_hud()


func _step_mech(delta: float) -> void:
	if not is_instance_valid(mech):
		return

	var steer := Input.get_axis("move_left", "move_right")
	var drive := -Input.get_axis("move_forward", "move_back")
	mech.rotation.y -= steer * MECH_TURN_SPEED * delta

	var fwd := -mech.global_transform.basis.z
	fwd.y = 0.0
	if fwd.length_squared() > 1e-6:
		fwd = fwd.normalized()

	var top_speed := MECH_MAX_SPEED * (1.48 if turbo_timer > 0.0 else 1.0)
	var target_vel := fwd * (drive * top_speed)
	var rate := 20.0 if absf(drive) > 0.05 else 6.0
	mech_vel.x = move_toward(mech_vel.x, target_vel.x, rate * delta)
	mech_vel.z = move_toward(mech_vel.z, target_vel.z, rate * delta)

	# P1 Turbo Stomp on KEY_SHIFT
	var shift_down := Input.is_key_pressed(KEY_SHIFT)
	if shift_down and not shift_was_down and stomp_cd <= 0.0:
		_trigger_turbo_stomp(fwd)
	shift_was_down = shift_down

	mech.velocity.x = mech_vel.x
	mech.velocity.z = mech_vel.z
	if not mech.is_on_floor():
		mech.velocity.y -= 22.0 * delta
	elif mech.velocity.y < 0.0:
		mech.velocity.y = 0.0

	mech.move_and_slide()
	mech_vel.x = mech.velocity.x
	mech_vel.z = mech.velocity.z

	# Transfer ram momentum to crates on collision
	for ci in range(mech.get_slide_collision_count()):
		var col := mech.get_slide_collision(ci)
		var collider := col.get_collider()
		for cr in crates:
			if cr["body"] == collider and not bool(cr["scored"]):
				var cb := cr["body"] as CharacterBody3D
				var push_dir := cb.global_position - mech.global_position
				push_dir.y = 0.0
				if push_dir.length_squared() < 1e-4:
					push_dir = fwd
				else:
					push_dir = push_dir.normalized()
				var speed_mag := maxf(Vector2(mech_vel.x, mech_vel.z).length(), 4.2)
				cr["vel"] = push_dir * (speed_mag * 1.45 + 3.2)
				if sfx != null and sfx.has_method("play_sfx"):
					sfx.play_sfx("bump")
				if juicee != null:
					if juicee.has_method("add_trauma"):
						juicee.add_trauma(0.22)
					if juicee.has_method("squash_stretch"):
						juicee.squash_stretch(cb, Vector3(1.24, 0.78, 1.24), 0.16)

	# Driver animation state
	var hspeed := Vector2(mech_vel.x, mech_vel.z).length()
	if batch7 != null and batch7.has_method("play_clip") and is_instance_valid(driver_actor):
		if won:
			batch7.play_clip(driver_actor, "wave")
		elif hspeed > 0.8:
			batch7.play_clip(driver_actor, "walk")
		else:
			batch7.play_clip(driver_actor, "idle")


func _trigger_turbo_stomp(fwd: Vector3) -> void:
	stomp_cd = STOMP_COOLDOWN
	turbo_timer = 0.65
	mech_vel += fwd * 11.5
	mech.velocity.y = 5.2

	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("stomp")
	if juicee != null:
		if juicee.has_method("add_trauma"):
			juicee.add_trauma(0.45)
		if juicee.has_method("hitstop"):
			juicee.hitstop(0.035)
		if juicee.has_method("squash_stretch") and is_instance_valid(mech_visual):
			juicee.squash_stretch(mech_visual, Vector3(1.28, 0.72, 1.28), 0.2)
		if juicee.has_method("spawn_popup"):
			juicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.3, 0.0), "TURBO STOMP!", Color("#fb923c"))
	if batch7 != null and batch7.has_method("play_clip") and is_instance_valid(driver_actor):
		batch7.play_clip(driver_actor, "jump")

	_spawn_shockwave(mech.global_position)

	# Stomp shockwave extinguishes nearby pits and blasts crates
	for pit in ember_pits:
		if bool(pit["extinguished"]):
			continue
		var pnode := pit["node"] as Node3D
		var d := Vector2(pnode.global_position.x - mech.global_position.x, pnode.global_position.z - mech.global_position.z).length()
		if d <= STOMP_RADIUS:
			_extinguish_pit(pit)

	for cr in crates:
		if bool(cr["scored"]):
			continue
		var cb := cr["body"] as CharacterBody3D
		var diff := cb.global_position - mech.global_position
		diff.y = 0.0
		var dist := diff.length()
		if dist <= STOMP_RADIUS + 0.8:
			var dir := fwd if dist < 0.05 else diff.normalized()
			cr["vel"] = (cr["vel"] as Vector3) + dir * 13.5
			if juicee != null and juicee.has_method("squash_stretch"):
				juicee.squash_stretch(cb, Vector3(1.25, 0.75, 1.25), 0.18)


func _step_turret_and_gunner(delta: float) -> void:
	if not is_instance_valid(turret):
		return

	var turn := 0.0
	var manual_active := false
	if Input.is_key_pressed(KEY_LEFT):
		turn -= 1.0
		manual_active = true
	if Input.is_key_pressed(KEY_RIGHT):
		turn += 1.0
		manual_active = true

	var manual_fire := Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_SPACE)
	if manual_fire:
		manual_active = true

	if manual_active:
		p2_manual_timer = 4.5
		turret.rotation.y -= turn * TURRET_TURN_SPEED * delta
		if manual_fire and fire_cd <= 0.0:
			_fire_water_orb()
		return

	# Smart AI Gunner Fallback when P2 is idle
	if p2_manual_timer <= 0.0 and not won:
		var target_pos := _pick_ai_target()
		var to_target := target_pos - turret.global_position
		to_target.y = 0.0
		if to_target.length_squared() > 0.05:
			var desired_world_yaw := atan2(-to_target.x, -to_target.z)
			var desired_local_yaw := wrapf(desired_world_yaw - mech.rotation.y, -PI, PI)
			var yaw_diff := wrapf(desired_local_yaw - turret.rotation.y, -PI, PI)
			var max_step := TURRET_TURN_SPEED * 0.85 * delta
			turret.rotation.y += clampf(yaw_diff, -max_step, max_step)

			ai_fire_timer -= delta
			if absf(yaw_diff) < 0.22 and ai_fire_timer <= 0.0 and fire_cd <= 0.0:
				_fire_water_orb()
				ai_fire_timer = 1.05


func _pick_ai_target() -> Vector3:
	var best_pos := mech.global_position + (-mech.global_transform.basis.z * 6.0)
	var best_dist := 1e9
	for pit in ember_pits:
		if not bool(pit["extinguished"]):
			var pn := pit["node"] as Node3D
			var d := pn.global_position.distance_to(mech.global_position)
			if d < best_dist:
				best_dist = d
				best_pos = pn.global_position
	if best_dist < 1e8:
		return best_pos

	for cr in crates:
		if not bool(cr["scored"]):
			var cb := cr["body"] as CharacterBody3D
			return cb.global_position
	return best_pos


func _fire_water_orb() -> void:
	fire_cd = FIRE_COOLDOWN
	barrel_recoil = 0.24

	var fire_dir := -turret.global_transform.basis.z
	fire_dir.y = 0.0
	if fire_dir.length_squared() < 1e-6:
		fire_dir = Vector3.FORWARD
	else:
		fire_dir = fire_dir.normalized()

	# Recoil pushes the shared Turtle-Mech velocity backward!
	mech_vel -= fire_dir * RECOIL_IMPULSE

	var orb := MeshInstance3D.new()
	var om := SphereMesh.new()
	om.radius = 0.34
	om.height = 0.68
	om.material = _make_mat(Color("#38bdf8"), 0.15, 0.1, Color("#0ea5e9"), 2.1)
	orb.mesh = om
	orb.position = turret.global_position + fire_dir * 1.15 + Vector3(0.0, 0.22, 0.0)
	add_child(orb)
	water_orbs.append({
		"node": orb,
		"vel": fire_dir * ORB_SPEED,
		"life": 1.6,
	})

	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("putt")
	if juicee != null:
		if juicee.has_method("add_trauma"):
			juicee.add_trauma(0.18)
		if juicee.has_method("squash_stretch") and is_instance_valid(turret):
			juicee.squash_stretch(turret, Vector3(1.14, 0.88, 0.78), 0.14)
	if batch7 != null and batch7.has_method("play_clip") and is_instance_valid(gunner_actor):
		batch7.play_clip(gunner_actor, "jump")


func _step_orbs(delta: float) -> void:
	for i in range(water_orbs.size() - 1, -1, -1):
		var orb_d: Dictionary = water_orbs[i]
		var orb := orb_d["node"] as MeshInstance3D
		var vel := orb_d["vel"] as Vector3
		var life := float(orb_d["life"]) - delta
		orb_d["life"] = life

		if not is_instance_valid(orb) or life <= 0.0:
			if is_instance_valid(orb):
				orb.queue_free()
			water_orbs.remove_at(i)
			continue

		orb.position += vel * delta

		# Bumper wall bounds
		if absf(orb.position.x) >= ARENA_HALF_W or absf(orb.position.z) >= ARENA_HALF_D:
			orb.queue_free()
			water_orbs.remove_at(i)
			continue

		var hit := false
		for pit in ember_pits:
			if bool(pit["extinguished"]):
				continue
			var pn := pit["node"] as Node3D
			var dist := Vector2(orb.position.x - pn.global_position.x, orb.position.z - pn.global_position.z).length()
			if dist < 1.35:
				_extinguish_pit(pit)
				hit = true
				break

		if not hit:
			var orb_dir := Vector3(vel.x, 0.0, vel.z).normalized()
			for cr in crates:
				if bool(cr["scored"]):
					continue
				var cb := cr["body"] as CharacterBody3D
				var dist := Vector2(orb.position.x - cb.global_position.x, orb.position.z - cb.global_position.z).length()
				if dist < 1.05:
					cr["vel"] = (cr["vel"] as Vector3) + orb_dir * 10.8
					if sfx != null and sfx.has_method("play_sfx"):
						sfx.play_sfx("bump")
					if juicee != null:
						if juicee.has_method("squash_stretch"):
							juicee.squash_stretch(cb, Vector3(1.24, 0.8, 1.24), 0.16)
						if juicee.has_method("flash_node"):
							juicee.flash_node(cb, Color("#38bdf8"), 0.12)
						if juicee.has_method("spawn_popup"):
							juicee.spawn_popup(self, cb.global_position + Vector3(0.0, 1.4, 0.0), "SPLASH!", Color("#38bdf8"))
					hit = true
					break

		if hit:
			orb.queue_free()
			water_orbs.remove_at(i)


func _extinguish_pit(pit: Dictionary) -> void:
	if bool(pit["extinguished"]):
		return
	pit["extinguished"] = true
	pits_cleared += 1
	score += 100

	var flames := pit["flames"] as Node3D
	if is_instance_valid(flames):
		flames.visible = false

	var coal_mat := pit["coal_mat"] as StandardMaterial3D
	if coal_mat != null:
		coal_mat.albedo_color = Color("#0ea5e9")
		coal_mat.emission = Color("#38bdf8")
		coal_mat.emission_energy_multiplier = 0.85

	var pn := pit["node"] as Node3D
	if sfx != null and sfx.has_method("play_sfx"):
		sfx.play_sfx("coin")
	if juicee != null:
		if juicee.has_method("add_trauma"):
			juicee.add_trauma(0.32)
		if juicee.has_method("hitstop"):
			juicee.hitstop(0.03)
		if juicee.has_method("flash_node"):
			juicee.flash_node(pn, Color("#38bdf8"), 0.16)
		if juicee.has_method("spawn_popup"):
			juicee.spawn_popup(self, pn.global_position + Vector3(0.0, 1.35, 0.0), "DOUSED! +100", Color("#38bdf8"))
	_check_victory()


func _step_crates(delta: float) -> void:
	for cr in crates:
		var cb := cr["body"] as CharacterBody3D
		var vel := cr["vel"] as Vector3
		vel.x *= pow(0.92, delta * 60.0)
		vel.z *= pow(0.92, delta * 60.0)
		if vel.length() < 0.05:
			vel = Vector3.ZERO
		cb.velocity.x = vel.x
		cb.velocity.z = vel.z
		if not cb.is_on_floor():
			cb.velocity.y -= 20.0 * delta
		else:
			cb.velocity.y = 0.0
		cb.move_and_slide()

		# Bounce gently off bumper walls
		if cb.is_on_wall():
			var n := cb.get_wall_normal()
			vel = vel.bounce(Vector3(n.x, 0.0, n.z)) * 0.72
		cr["vel"] = vel

		if not bool(cr["scored"]):
			if cb.global_position.x >= GOAL_MIN_X and absf(cb.global_position.z) <= GOAL_HALF_Z:
				cr["scored"] = true
				crates_scored += 1
				score += 250
				cr["vel"] = Vector3.ZERO
				if sfx != null and sfx.has_method("play_sfx"):
					sfx.play_sfx("hole")
				if batch7 != null and batch7.has_method("play_clip") and is_instance_valid(treasure_chest):
					batch7.play_clip(treasure_chest, "activate")
				if juicee != null:
					if juicee.has_method("add_trauma"):
						juicee.add_trauma(0.36)
					if juicee.has_method("hitstop"):
						juicee.hitstop(0.035)
					if juicee.has_method("squash_stretch"):
						juicee.squash_stretch(cb, Vector3(1.25, 0.78, 1.25), 0.2)
					if is_instance_valid(treasure_chest) and juicee.has_method("squash_stretch"):
						juicee.squash_stretch(treasure_chest, Vector3(1.22, 0.84, 1.22), 0.22)
					if juicee.has_method("spawn_popup"):
						juicee.spawn_popup(self, cb.global_position + Vector3(0.0, 1.6, 0.0), "GOAL CRATE! +250", Color("#fb923c"))
				_check_victory()


func _step_boost_pads(delta: float) -> void:
	if not is_instance_valid(mech):
		return
	for pad in boost_pads:
		pad["cd"] = maxf(float(pad["cd"]) - delta, 0.0)
		var pn := pad["node"] as Node3D
		var d := Vector2(mech.global_position.x - pn.global_position.x, mech.global_position.z - pn.global_position.z).length()
		if d < 1.45 and float(pad["cd"]) <= 0.0:
			pad["cd"] = 1.6
			turbo_timer = 0.9
			var fwd := -mech.global_transform.basis.z
			fwd.y = 0.0
			if fwd.length_squared() > 1e-4:
				mech_vel += fwd.normalized() * 10.0
			if sfx != null and sfx.has_method("play_sfx"):
				sfx.play_sfx("jump")
			if batch7 != null and batch7.has_method("play_voice"):
				batch7.play_voice("race_boost.ogg")
			if juicee != null:
				if juicee.has_method("add_trauma"):
					juicee.add_trauma(0.28)
				if juicee.has_method("squash_stretch") and is_instance_valid(mech_visual):
					juicee.squash_stretch(mech_visual, Vector3(0.86, 1.15, 1.24), 0.18)
				if juicee.has_method("spawn_popup"):
					juicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.3, 0.0), "BOOST!", Color("#38bdf8"))


func _spawn_shockwave(origin: Vector3) -> void:
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.72
	tm.outer_radius = 0.95
	var mat := _make_mat(Color("#fb923c"), 0.2, 0.0, Color("#fb923c"), 2.0)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	tm.material = mat
	ring.mesh = tm
	ring.position = Vector3(origin.x, 0.08, origin.z)
	add_child(ring)
	shockwaves.append({"node": ring, "mat": mat, "age": 0.0, "dur": 0.35})


func _step_visuals(delta: float) -> void:
	# 4 bobbing turtle-mech legs
	var speed := Vector2(mech_vel.x, mech_vel.z).length()
	gait_phase += delta * (2.5 + speed * 1.45)
	var amp := clampf(speed * 0.025, 0.02, 0.14)
	for i in range(leg_meshes.size()):
		var leg := leg_meshes[i]
		var base := leg_base_pos[i]
		var phase_offset := 0.0 if (i == 0 or i == 3) else PI
		var s := sin(gait_phase + phase_offset)
		var c := cos(gait_phase + phase_offset)
		leg.position = Vector3(base.x, base.y + maxf(0.0, s) * amp, base.z + c * amp * 1.25)

	# Exhaust flame pulse & barrel recoil
	var flame_s := 1.0 + (0.65 if turbo_timer > 0.0 else 0.0) + 0.2 * sin(elapsed_time * 24.0)
	for fl in exhaust_flames:
		fl.scale = Vector3(1.0, flame_s, 1.0)
	if is_instance_valid(cannon_barrels):
		cannon_barrels.position.z = barrel_recoil

	# Animate ember flames
	for pit in ember_pits:
		if not bool(pit["extinguished"]):
			var flames := pit["flames"] as Node3D
			var ph := float(pit["phase"])
			flames.scale = Vector3(1.0, 0.85 + 0.28 * sin(elapsed_time * 8.5 + ph), 1.0)
			flames.rotation.y += delta * 1.6

	# Expand & fade shockwaves
	for i in range(shockwaves.size() - 1, -1, -1):
		var sw: Dictionary = shockwaves[i]
		var age := float(sw["age"]) + delta
		var dur := float(sw["dur"])
		sw["age"] = age
		var ring := sw["node"] as MeshInstance3D
		var mat := sw["mat"] as StandardMaterial3D
		if age >= dur or not is_instance_valid(ring):
			if is_instance_valid(ring):
				ring.queue_free()
			shockwaves.remove_at(i)
			continue
		var t := age / dur
		var sc := 1.0 + t * 2.6
		ring.scale = Vector3(sc, 0.35, sc)
		mat.albedo_color.a = 1.0 - t


func _step_camera(delta: float) -> void:
	if not is_instance_valid(cam_rig) or not is_instance_valid(mech):
		return
	var target_cam_pos := mech.global_position + Vector3(-2.5, 11.8, 12.2)
	target_cam_pos.x = clampf(target_cam_pos.x, -9.0, 7.5)
	target_cam_pos.z = clampf(target_cam_pos.z, 6.0, 16.0)
	cam_rig.position = cam_rig.position.lerp(target_cam_pos, clampf(delta * 4.5, 0.0, 1.0))
	var look_target := mech.global_position.lerp(Vector3(2.0, 0.8, 0.0), 0.35)
	look_target.y = 0.8
	cam_rig.look_at(look_target, Vector3.UP)


func _check_victory() -> void:
	if won:
		return
	if pits_cleared >= ember_pits.size() and crates_scored >= crates.size():
		won = true
		score += 500
		if sfx != null and sfx.has_method("play_sfx"):
			sfx.play_sfx("victory")
		if batch7 != null:
			if batch7.has_method("play_voice"):
				batch7.play_voice("guide_party_win.ogg")
			if batch7.has_method("play_clip"):
				if is_instance_valid(driver_actor):
					batch7.play_clip(driver_actor, "wave")
				if is_instance_valid(gunner_actor):
					batch7.play_clip(gunner_actor, "jump")
				if is_instance_valid(treasure_chest):
					batch7.play_clip(treasure_chest, "activate")
		if juicee != null:
			if juicee.has_method("add_trauma"):
				juicee.add_trauma(0.55)
			if juicee.has_method("spawn_popup") and is_instance_valid(mech):
				juicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.8, 0.0), "ARENA CLEARED! +500", Color("#4ade80"))


func _reset_game() -> void:
	won = false
	score = 0
	pits_cleared = 0
	crates_scored = 0
	mech_vel = Vector3.ZERO
	mech.position = Vector3(-6.5, 0.0, 0.0)
	mech.rotation_degrees = Vector3(0.0, -90.0, 0.0)
	turret.rotation = Vector3.ZERO

	for pit in ember_pits:
		pit["extinguished"] = false
		var flames := pit["flames"] as Node3D
		if is_instance_valid(flames):
			flames.visible = true
		var coal_mat := pit["coal_mat"] as StandardMaterial3D
		if coal_mat != null:
			coal_mat.albedo_color = Color("#ea580c")
			coal_mat.emission = Color("#f97316")
			coal_mat.emission_energy_multiplier = 1.8

	for cr in crates:
		cr["scored"] = false
		cr["vel"] = Vector3.ZERO
		var cb := cr["body"] as CharacterBody3D
		cb.position = cr["home"] as Vector3
		cb.velocity = Vector3.ZERO

	if batch7 != null and batch7.has_method("play_voice"):
		batch7.play_voice("race_go.ogg")
	_update_hud()
