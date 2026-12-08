// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Flagship #2: Turbo Turtle Mech (shared_body)
 * Godot 4.4.1 3D Kit Generator (MIT License)
 */

export function buildGodot(recipe = {}) {
  const safeTitle = String(recipe?.title || 'Turbo Turtle Mech').replace(/"/g, "'");
  const skyColor = String(recipe?.theme?.sky || recipe?.palette?.sky || '#0ea5e9').replace(/"/g, '');
  const floorColor = String(recipe?.theme?.floor || recipe?.palette?.floor || '#2d5a4c').replace(/"/g, '');
  const accentColor = String(recipe?.theme?.accent || recipe?.palette?.accent || '#facc15').replace(/"/g, '');

  const mainGd = `extends Node3D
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
\t_setup_bridges()
\t_setup_env()
\t_build_courtyard()
\t_build_bumper_walls()
\t_build_turtle_mech()
\t_spawn_objectives()
\t_build_hud()
\t_update_hud()
\tif batch7 != null and batch7.has_method("play_voice"):
\t\tbatch7.play_voice("race_go.ogg")
\tif juicee != null and juicee.has_method("spawn_popup") and is_instance_valid(mech):
\t\tjuicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.5, 0.0), "TURBO TURTLE GO!", Color("${accentColor}"))


func _setup_bridges() -> void:
\tif FileAccess.file_exists("res://scripts/sfxr.gd"):
\t\tvar sfx_script = load("res://scripts/sfxr.gd")
\t\tif sfx_script != null:
\t\t\tsfx = sfx_script.new()
\t\t\tadd_child(sfx)

\tif FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
\t\tvar juicee_script = load("res://scripts/juicee_bridge.gd")
\t\tif juicee_script != null:
\t\t\tjuicee = juicee_script.new()
\t\t\tadd_child(juicee)

\tif FileAccess.file_exists("res://scripts/batch7_animator.gd"):
\t\tvar batch7_script = load("res://scripts/batch7_animator.gd")
\t\tif batch7_script != null:
\t\t\tbatch7 = batch7_script.new()
\t\t\tadd_child(batch7)


func _setup_env() -> void:
\tvar env := Environment.new()
\tenv.background_mode = Environment.BG_SKY
\tvar sky := Sky.new()
\tvar sky_mat := ProceduralSkyMaterial.new()
\tsky_mat.sky_top_color = Color("${skyColor}")
\tsky_mat.sky_horizon_color = Color("#bae6fd")
\tsky_mat.ground_bottom_color = Color("#1e293b")
\tsky.sky_material = sky_mat
\tenv.sky = sky
\tenv.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
\tenv.ambient_light_energy = 0.65

\tvar we := WorldEnvironment.new()
\twe.name = "WorldEnv"
\twe.environment = env
\tadd_child(we)

\tvar sun := DirectionalLight3D.new()
\tsun.name = "SunLight"
\tsun.rotation_degrees = Vector3(-52.0, 32.0, 0.0)
\tsun.light_energy = 1.25
\tsun.shadow_enabled = true
\tadd_child(sun)

\tcam_rig = Node3D.new()
\tcam_rig.name = "CameraRig"
\tcam_rig.position = Vector3(-4.0, 12.5, 13.5)
\tadd_child(cam_rig)
\tcam_rig.look_at(Vector3(0.0, 0.8, 0.0), Vector3.UP)

\tcam = Camera3D.new()
\tcam.name = "MainCamera"
\tcam.fov = 52.0
\tcam.current = true
\tcam_rig.add_child(cam)

\tif juicee != null and juicee.has_method("attach_camera"):
\t\tjuicee.attach_camera(cam)


func _make_mat(col: Color, rough: float = 0.5, metal: float = 0.05, emit_col: Color = Color.BLACK, emit_energy: float = 0.0) -> StandardMaterial3D:
\tvar m := StandardMaterial3D.new()
\tm.albedo_color = col
\tm.roughness = rough
\tm.metallic = metal
\tif emit_energy > 0.0:
\t\tm.emission_enabled = true
\t\tm.emission = emit_col
\t\tm.emission_energy_multiplier = emit_energy
\treturn m


func _build_courtyard() -> void:
\t# Grounded StaticBody3D floor whose top surface sits exactly at y = 0.0
\tvar floor_body := StaticBody3D.new()
\tfloor_body.name = "CourtyardFloor"
\tfloor_body.position = Vector3(0.0, -0.5, 0.0)

\tvar floor_mi := MeshInstance3D.new()
\tvar floor_mesh := BoxMesh.new()
\tfloor_mesh.size = Vector3(28.0, 1.0, 22.0)
\tfloor_mesh.material = _make_mat(Color("${floorColor}"), 0.82, 0.04)
\tfloor_mi.mesh = floor_mesh
\tfloor_body.add_child(floor_mi)

\tvar floor_col := CollisionShape3D.new()
\tvar floor_shape := BoxShape3D.new()
\tfloor_shape.size = Vector3(28.0, 1.0, 22.0)
\tfloor_col.shape = floor_shape
\tfloor_body.add_child(floor_col)
\tadd_child(floor_body)

\t# Courtyard decorative grid pavers
\tvar tile_mat := _make_mat(Color("#3b7361"), 0.78, 0.05)
\tfor ix in range(-5, 5):
\t\tfor iz in range(-4, 5):
\t\t\tif (ix + iz) % 2 == 0:
\t\t\t\tvar tile := MeshInstance3D.new()
\t\t\t\tvar tm := BoxMesh.new()
\t\t\t\ttm.size = Vector3(2.2, 0.03, 2.0)
\t\t\t\ttm.material = tile_mat
\t\t\t\ttile.mesh = tm
\t\t\t\ttile.position = Vector3(float(ix) * 2.35, 0.015, float(iz) * 2.15)
\t\t\t\tadd_child(tile)

\t# Goal Zone drop pad on the East courtyard wing
\tvar goal_pad := MeshInstance3D.new()
\tgoal_pad.name = "GoalZonePad"
\tvar gp_mesh := BoxMesh.new()
\tgp_mesh.size = Vector3(4.6, 0.06, 8.8)
\tgp_mesh.material = _make_mat(Color("#166534"), 0.55, 0.1, Color("#4ade80"), 0.45)
\tgoal_pad.mesh = gp_mesh
\tgoal_pad.position = Vector3(10.5, 0.03, 0.0)
\tadd_child(goal_pad)

\tvar stripe_mat := _make_mat(Color("${accentColor}"), 0.35, 0.2, Color("${accentColor}"), 0.8)
\tfor z_sign in [-1.0, 1.0]:
\t\tvar pylon := MeshInstance3D.new()
\t\tvar pm := CylinderMesh.new()
\t\tpm.top_radius = 0.24
\t\tpm.bottom_radius = 0.3
\t\tpm.height = 1.9
\t\tpm.material = stripe_mat
\t\tpylon.mesh = pm
\t\tpylon.position = Vector3(8.3, 0.95, z_sign * 4.4)
\t\tadd_child(pylon)


func _build_bumper_walls() -> void:
\tvar wall_defs := [
\t\t{"name": "WallNorth", "pos": Vector3(0.0, 0.9, -10.5), "size": Vector3(28.0, 1.8, 1.0)},
\t\t{"name": "WallSouth", "pos": Vector3(0.0, 0.9, 10.5), "size": Vector3(28.0, 1.8, 1.0)},
\t\t{"name": "WallWest", "pos": Vector3(-13.5, 0.9, 0.0), "size": Vector3(1.0, 1.8, 22.0)},
\t\t{"name": "WallEast", "pos": Vector3(13.5, 0.9, 0.0), "size": Vector3(1.0, 1.8, 22.0)},
\t]
\tvar wall_mat := _make_mat(Color("#475569"), 0.55, 0.2)
\tvar trim_mat := _make_mat(Color("#f97316"), 0.35, 0.15, Color("#fb923c"), 0.35)

\tfor wd in wall_defs:
\t\tvar wb := StaticBody3D.new()
\t\twb.name = String(wd["name"])
\t\twb.position = wd["pos"] as Vector3
\t\tvar sz: Vector3 = wd["size"] as Vector3

\t\tvar wmi := MeshInstance3D.new()
\t\tvar wm := BoxMesh.new()
\t\twm.size = sz
\t\twm.material = wall_mat
\t\twmi.mesh = wm
\t\twb.add_child(wmi)

\t\tvar trim := MeshInstance3D.new()
\t\tvar tm := BoxMesh.new()
\t\ttm.size = Vector3(sz.x + 0.08, 0.24, sz.z + 0.08)
\t\ttm.material = trim_mat
\t\ttrim.mesh = tm
\t\ttrim.position = Vector3(0.0, 0.65, 0.0)
\t\twb.add_child(trim)

\t\tvar wcol := CollisionShape3D.new()
\t\tvar wsh := BoxShape3D.new()
\t\twsh.size = sz
\t\twcol.shape = wsh
\t\twb.add_child(wcol)
\t\tadd_child(wb)


func _build_turtle_mech() -> void:
\tmech = CharacterBody3D.new()
\tmech.name = "TurboTurtleMech"
\tmech.position = Vector3(-6.5, 0.0, 0.0)
\tmech.rotation_degrees = Vector3(0.0, -90.0, 0.0)

\tvar mcol := CollisionShape3D.new()
\tvar msh := BoxShape3D.new()
\tmsh.size = Vector3(1.85, 1.5, 2.25)
\tmcol.shape = msh
\tmcol.position = Vector3(0.0, 0.75, 0.0)
\tmech.add_child(mcol)

\tmech_visual = Node3D.new()
\tmech_visual.name = "MechVisual"
\tmech.add_child(mech_visual)

\t# Lower armored belly frame
\tvar chassis := MeshInstance3D.new()
\tvar cm := BoxMesh.new()
\tcm.size = Vector3(1.6, 0.36, 2.05)
\tcm.material = _make_mat(Color("#1e3a5f"), 0.45, 0.45)
\tchassis.mesh = cm
\tchassis.position = Vector3(0.0, 0.44, 0.0)
\tmech_visual.add_child(chassis)

\t# Stylized armored turtle shell dome
\tvar shell := MeshInstance3D.new()
\tshell.name = "TurtleShell"
\tvar sm := SphereMesh.new()
\tsm.radius = 0.85
\tsm.height = 1.7
\tsm.material = _make_mat(Color("#10b981"), 0.38, 0.25)
\tshell.mesh = sm
\tshell.scale = Vector3(1.12, 0.62, 1.28)
\tshell.position = Vector3(0.0, 0.78, 0.05)
\tmech_visual.add_child(shell)

\t# Shell rim & gold armor scutes
\tvar rim := MeshInstance3D.new()
\tvar rm := CylinderMesh.new()
\trm.top_radius = 1.04
\trm.bottom_radius = 1.12
\trm.height = 0.16
\trm.material = _make_mat(Color("${accentColor}"), 0.32, 0.55)
\trim.mesh = rm
\trim.scale = Vector3(0.95, 1.0, 1.15)
\trim.position = Vector3(0.0, 0.64, 0.05)
\tmech_visual.add_child(rim)

\t# Front helm deck for P1 Driver
\tvar helm := MeshInstance3D.new()
\tvar hm := BoxMesh.new()
\thm.size = Vector3(0.92, 0.18, 0.78)
\thm.material = _make_mat(Color("#334155"), 0.4, 0.5)
\thelm.mesh = hm
\thelm.position = Vector3(0.0, 0.56, -1.02)
\tmech_visual.add_child(helm)

\tvar wheel := MeshInstance3D.new()
\tvar whm := CylinderMesh.new()
\twhm.top_radius = 0.2
\twhm.bottom_radius = 0.2
\twhm.height = 0.06
\twhm.material = _make_mat(Color("#38bdf8"), 0.25, 0.4, Color("#38bdf8"), 0.9)
\twheel.mesh = whm
\twheel.rotation_degrees = Vector3(65.0, 0.0, 0.0)
\twheel.position = Vector3(0.0, 0.86, -1.32)
\tmech_visual.add_child(wheel)

\t# Rear twin turbo exhaust thrusters
\tvar pipe_mat := _make_mat(Color("#475569"), 0.35, 0.7)
\tvar flame_mat := _make_mat(Color("#38bdf8"), 0.15, 0.0, Color("#38bdf8"), 2.2)
\texhaust_flames.clear()
\tfor sx in [-0.46, 0.46]:
\t\tvar pipe := MeshInstance3D.new()
\t\tvar pm := CylinderMesh.new()
\t\tpm.top_radius = 0.14
\t\tpm.bottom_radius = 0.18
\t\tpm.height = 0.45
\t\tpm.material = pipe_mat
\t\tpipe.mesh = pm
\t\tpipe.rotation_degrees = Vector3(90.0, 0.0, 0.0)
\t\tpipe.position = Vector3(sx, 0.54, 1.08)
\t\tmech_visual.add_child(pipe)

\t\tvar fl := MeshInstance3D.new()
\t\tvar fm := CylinderMesh.new()
\t\tfm.top_radius = 0.02
\t\tfm.bottom_radius = 0.12
\t\tfm.height = 0.4
\t\tfm.material = flame_mat
\t\tfl.mesh = fm
\t\tfl.rotation_degrees = Vector3(90.0, 0.0, 0.0)
\t\tfl.position = Vector3(sx, 0.54, 1.44)
\t\tmech_visual.add_child(fl)
\t\texhaust_flames.append(fl)

\t# 4 bobbing armored turtle leg meshes
\tleg_meshes.clear()
\tleg_base_pos.clear()
\tvar leg_offsets := [
\t\tVector3(-0.88, 0.24, -0.72),
\t\tVector3(0.88, 0.24, -0.72),
\t\tVector3(-0.88, 0.24, 0.72),
\t\tVector3(0.88, 0.24, 0.72),
\t]
\tvar leg_mat := _make_mat(Color("#0f766e"), 0.45, 0.35)
\tfor i in range(leg_offsets.size()):
\t\tvar leg := MeshInstance3D.new()
\t\tleg.name = "TurtleLeg_%d" % i
\t\tvar lm := BoxMesh.new()
\t\tlm.size = Vector3(0.38, 0.48, 0.48)
\t\tlm.material = leg_mat
\t\tleg.mesh = lm
\t\tleg.position = leg_offsets[i]
\t\tmech_visual.add_child(leg)
\t\tleg_meshes.append(leg)
\t\tleg_base_pos.append(leg_offsets[i])

\t# Rotating Turret Node3D on top of shell
\tturret = Node3D.new()
\tturret.name = "HydroTurret"
\tturret.position = Vector3(0.0, 1.22, 0.08)
\tmech_visual.add_child(turret)

\tvar turret_base := MeshInstance3D.new()
\tvar tbm := CylinderMesh.new()
\ttbm.top_radius = 0.52
\ttbm.bottom_radius = 0.6
\ttbm.height = 0.22
\ttbm.material = _make_mat(Color("#1d4ed8"), 0.35, 0.45)
\tturret_base.mesh = tbm
\tturret_base.position = Vector3(0.0, 0.08, 0.0)
\tturret.add_child(turret_base)

\tcannon_barrels = Node3D.new()
\tcannon_barrels.name = "CannonBarrels"
\tturret.add_child(cannon_barrels)

\tvar barrel_mat := _make_mat(Color("#94a3b8"), 0.28, 0.75)
\tvar tip_mat := _make_mat(Color("#38bdf8"), 0.2, 0.2, Color("#38bdf8"), 1.6)
\tfor bx in [-0.24, 0.24]:
\t\tvar b_mi := MeshInstance3D.new()
\t\tvar b_mesh := CylinderMesh.new()
\t\tb_mesh.top_radius = 0.09
\t\tb_mesh.bottom_radius = 0.11
\t\tb_mesh.height = 0.95
\t\tb_mesh.material = barrel_mat
\t\tb_mi.mesh = b_mesh
\t\tb_mi.rotation_degrees = Vector3(90.0, 0.0, 0.0)
\t\tb_mi.position = Vector3(bx, 0.24, -0.58)
\t\tcannon_barrels.add_child(b_mi)

\t\tvar tip := MeshInstance3D.new()
\t\tvar tip_m := CylinderMesh.new()
\t\ttip_m.top_radius = 0.12
\t\ttip_m.bottom_radius = 0.12
\t\ttip_m.height = 0.12
\t\ttip_m.material = tip_mat
\t\ttip.mesh = tip_m
\t\ttip.rotation_degrees = Vector3(90.0, 0.0, 0.0)
\t\ttip.position = Vector3(bx, 0.24, -1.05)
\t\tcannon_barrels.add_child(tip)

\tadd_child(mech)

\t# Load Batch 7 Driver (anim_dairy_cow.glb) at front helm and Gunner (anim_hero_wizard.glb) on turret
\tif batch7 != null and batch7.has_method("load_smart_glb"):
\t\tdriver_actor = batch7.load_smart_glb(mech_visual, "res://assets/anim_dairy_cow.glb", Vector3(0.0, 0.65, -0.96), 0.72)
\t\tif is_instance_valid(driver_actor):
\t\t\tdriver_actor.rotation_degrees.y = 180.0

\t\tgunner_actor = batch7.load_smart_glb(turret, "res://assets/anim_hero_wizard.glb", Vector3(0.0, 0.19, 0.16), 0.72)
\t\tif is_instance_valid(gunner_actor):
\t\t\tgunner_actor.rotation_degrees.y = 180.0


func _spawn_objectives() -> void:
\t# 5 Ember Fire-Pit Targets
\tvar pit_coords := [
\t\tVector3(-3.0, 0.0, -5.8),
\t\tVector3(-2.5, 0.0, 5.8),
\t\tVector3(2.8, 0.0, -5.6),
\t\tVector3(3.2, 0.0, 5.5),
\t\tVector3(5.6, 0.0, 0.0),
\t]
\tvar stone_mat := _make_mat(Color("#64748b"), 0.8, 0.1)
\tfor i in range(pit_coords.size()):
\t\tvar p_root := Node3D.new()
\t\tp_root.name = "EmberPit_%d" % i
\t\tp_root.position = pit_coords[i]

\t\tvar ring := MeshInstance3D.new()
\t\tvar rm := CylinderMesh.new()
\t\trm.top_radius = 1.05
\t\trm.bottom_radius = 1.2
\t\trm.height = 0.28
\t\trm.material = stone_mat
\t\tring.mesh = rm
\t\tring.position = Vector3(0.0, 0.14, 0.0)
\t\tp_root.add_child(ring)

\t\tvar coal := MeshInstance3D.new()
\t\tcoal.set_meta("allow_float", true)
\t\tcoal.set_meta("submesh_part", true)
\t\tvar cm := CylinderMesh.new()
\t\tcm.top_radius = 0.8
\t\tcm.bottom_radius = 0.8
\t\tcm.height = 0.16
\t\tvar coal_mat := _make_mat(Color("#ea580c"), 0.4, 0.0, Color("#f97316"), 1.8)
\t\tcm.material = coal_mat
\t\tcoal.mesh = cm
\t\tcoal.position = Vector3(0.0, 0.22, 0.0)
\t\tp_root.add_child(coal)

\t\tvar flames := Node3D.new()
\t\tflames.position = Vector3(0.0, 0.3, 0.0)
\t\tp_root.add_child(flames)
\t\tvar flame_mat := _make_mat(Color("#fde047"), 0.2, 0.0, Color("#fb923c"), 2.4)
\t\tfor f_idx in range(3):
\t\t\tvar f_mi := MeshInstance3D.new()
\t\t\tf_mi.set_meta("allow_float", true)
\t\t\tf_mi.set_meta("submesh_part", true)
\t\t\tvar fm := CylinderMesh.new()
\t\t\tfm.top_radius = 0.02
\t\t\tfm.bottom_radius = 0.28
\t\t\tfm.height = 0.85
\t\t\tfm.material = flame_mat
\t\t\tf_mi.mesh = fm
\t\t\tvar ang := float(f_idx) * TAU / 3.0
\t\t\tf_mi.position = Vector3(cos(ang) * 0.28, 0.42, sin(ang) * 0.28)
\t\t\tflames.add_child(f_mi)

\t\tadd_child(p_root)
\t\tember_pits.append({
\t\t\t"node": p_root,
\t\t\t"coal_mat": coal_mat,
\t\t\t"flames": flames,
\t\t\t"extinguished": false,
\t\t\t"phase": float(i) * 1.3,
\t\t})

\t# 3 Boost Pads
\tvar pad_coords := [
\t\tVector3(-8.5, 0.02, -4.8),
\t\tVector3(-8.5, 0.02, 4.8),
\t\tVector3(0.0, 0.02, 0.0),
\t]
\tfor i in range(pad_coords.size()):
\t\tvar pad := MeshInstance3D.new()
\t\tpad.name = "BoostPad_%d" % i
\t\tvar pm := CylinderMesh.new()
\t\tpm.top_radius = 1.05
\t\tpm.bottom_radius = 1.15
\t\tpm.height = 0.08
\t\tpm.material = _make_mat(Color("#0284c7"), 0.25, 0.3, Color("#38bdf8"), 1.9)
\t\tpad.mesh = pm
\t\tpad.position = pad_coords[i]
\t\tadd_child(pad)
\t\tboost_pads.append({"node": pad, "cd": 0.0})

\t# 4 Target Crates (CharacterBody3D with BoxShape3D CollisionShape3D)
\tvar crate_coords := [
\t\tVector3(-1.5, 0.0, -2.5),
\t\tVector3(-1.5, 0.0, 2.5),
\t\tVector3(3.4, 0.0, -2.4),
\t\tVector3(3.4, 0.0, 2.4),
\t]
\tfor i in range(crate_coords.size()):
\t\tvar cb := CharacterBody3D.new()
\t\tcb.name = "TargetCrate_%d" % i
\t\tcb.position = crate_coords[i]

\t\tvar c_mi := MeshInstance3D.new()
\t\tvar c_mesh := BoxMesh.new()
\t\tc_mesh.size = Vector3(1.15, 1.15, 1.15)
\t\tc_mesh.material = _make_mat(Color("#d97706"), 0.55, 0.12)
\t\tc_mi.mesh = c_mesh
\t\tc_mi.position = Vector3(0.0, 0.575, 0.0)
\t\tcb.add_child(c_mi)

\t\tvar band := MeshInstance3D.new()
\t\tvar bm := BoxMesh.new()
\t\tbm.size = Vector3(1.2, 0.22, 1.2)
\t\tbm.material = _make_mat(Color("${accentColor}"), 0.35, 0.25)
\t\tband.mesh = bm
\t\tband.position = Vector3(0.0, 0.575, 0.0)
\t\tcb.add_child(band)

\t\tvar c_col := CollisionShape3D.new()
\t\tvar c_sh := BoxShape3D.new()
\t\tc_sh.size = Vector3(1.15, 1.15, 1.15)
\t\tc_col.shape = c_sh
\t\tc_col.position = Vector3(0.0, 0.575, 0.0)
\t\tcb.add_child(c_col)

\t\tadd_child(cb)
\t\tcrates.append({
\t\t\t"body": cb,
\t\t\t"vel": Vector3.ZERO,
\t\t\t"scored": false,
\t\t\t"home": crate_coords[i],
\t\t})

\t# Treasure chest prop inside the Goal Zone
\tif batch7 != null and batch7.has_method("load_smart_glb"):
\t\ttreasure_chest = batch7.load_smart_glb(self, "res://assets/anim_party_treasure_chest.glb", Vector3(11.1, 0.0, 0.0), 1.1)
\t\tif is_instance_valid(treasure_chest):
\t\t\ttreasure_chest.rotation_degrees.y = -90.0


func _build_hud() -> void:
\tvar cl := CanvasLayer.new()
\tcl.name = "HudLayer"
\tadd_child(cl)

\thud_label = Label.new()
\thud_label.name = "HudLabel"
\thud_label.position = Vector2(20, 16)
\thud_label.add_theme_font_size_override("font_size", 20)
\tvar sb := StyleBoxFlat.new()
\tsb.bg_color = Color(0.05, 0.08, 0.14, 0.72)
\tsb.set_corner_radius_all(8)
\tsb.set_content_margin_all(10)
\thud_label.add_theme_stylebox_override("normal", sb)
\tcl.add_child(hud_label)


func _update_hud() -> void:
\tif not is_instance_valid(hud_label):
\t\treturn
\tvar mode_str := "P2 MANUAL" if p2_manual_timer > 0.0 else "AI GUNNER"
\tvar banner := ""
\tif won:
\t\tbanner = " | VICTORY! Press R to Reset"
\thud_label.text = "${safeTitle} | Pits: %d/%d | Crates: %d/%d | Score: %d | %s%s\\nP1: WASD Drive + SHIFT Stomp | P2: Left/Right Aim + SPACE/ENTER Water Orb (Recoil!)" % [
\t\tpits_cleared, ember_pits.size(), crates_scored, crates.size(), score, mode_str, banner
\t]


func _physics_process(delta: float) -> void:
\telapsed_time += delta
\tfire_cd = maxf(fire_cd - delta, 0.0)
\tstomp_cd = maxf(stomp_cd - delta, 0.0)
\tturbo_timer = maxf(turbo_timer - delta, 0.0)
\tbarrel_recoil = maxf(barrel_recoil - delta * 3.8, 0.0)
\tp2_manual_timer = maxf(p2_manual_timer - delta, 0.0)

\tvar r_down := Input.is_key_pressed(KEY_R)
\tif r_down and not r_was_down:
\t\t_reset_game()
\tr_was_down = r_down

\t_step_mech(delta)
\t_step_turret_and_gunner(delta)
\t_step_orbs(delta)
\t_step_crates(delta)
\t_step_boost_pads(delta)
\t_step_visuals(delta)
\t_step_camera(delta)
\t_update_hud()


func _step_mech(delta: float) -> void:
\tif not is_instance_valid(mech):
\t\treturn

\tvar steer := Input.get_axis("move_left", "move_right")
\tvar drive := -Input.get_axis("move_forward", "move_back")
\tmech.rotation.y -= steer * MECH_TURN_SPEED * delta

\tvar fwd := -mech.global_transform.basis.z
\tfwd.y = 0.0
\tif fwd.length_squared() > 1e-6:
\t\tfwd = fwd.normalized()

\tvar top_speed := MECH_MAX_SPEED * (1.48 if turbo_timer > 0.0 else 1.0)
\tvar target_vel := fwd * (drive * top_speed)
\tvar rate := 20.0 if absf(drive) > 0.05 else 6.0
\tmech_vel.x = move_toward(mech_vel.x, target_vel.x, rate * delta)
\tmech_vel.z = move_toward(mech_vel.z, target_vel.z, rate * delta)

\t# P1 Turbo Stomp on KEY_SHIFT
\tvar shift_down := Input.is_key_pressed(KEY_SHIFT)
\tif shift_down and not shift_was_down and stomp_cd <= 0.0:
\t\t_trigger_turbo_stomp(fwd)
\tshift_was_down = shift_down

\tmech.velocity.x = mech_vel.x
\tmech.velocity.z = mech_vel.z
\tif not mech.is_on_floor():
\t\tmech.velocity.y -= 22.0 * delta
\telif mech.velocity.y < 0.0:
\t\tmech.velocity.y = 0.0

\tmech.move_and_slide()
\tmech_vel.x = mech.velocity.x
\tmech_vel.z = mech.velocity.z

\t# Transfer ram momentum to crates on collision
\tfor ci in range(mech.get_slide_collision_count()):
\t\tvar col := mech.get_slide_collision(ci)
\t\tvar collider := col.get_collider()
\t\tfor cr in crates:
\t\t\tif cr["body"] == collider and not bool(cr["scored"]):
\t\t\t\tvar cb := cr["body"] as CharacterBody3D
\t\t\t\tvar push_dir := cb.global_position - mech.global_position
\t\t\t\tpush_dir.y = 0.0
\t\t\t\tif push_dir.length_squared() < 1e-4:
\t\t\t\t\tpush_dir = fwd
\t\t\t\telse:
\t\t\t\t\tpush_dir = push_dir.normalized()
\t\t\t\tvar speed_mag := maxf(Vector2(mech_vel.x, mech_vel.z).length(), 4.2)
\t\t\t\tcr["vel"] = push_dir * (speed_mag * 1.45 + 3.2)
\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\tsfx.play_sfx("bump")
\t\t\t\tif juicee != null:
\t\t\t\t\tif juicee.has_method("add_trauma"):
\t\t\t\t\t\tjuicee.add_trauma(0.22)
\t\t\t\t\tif juicee.has_method("squash_stretch"):
\t\t\t\t\t\tjuicee.squash_stretch(cb, Vector3(1.24, 0.78, 1.24), 0.16)

\t# Driver animation state
\tvar hspeed := Vector2(mech_vel.x, mech_vel.z).length()
\tif batch7 != null and batch7.has_method("play_clip") and is_instance_valid(driver_actor):
\t\tif won:
\t\t\tbatch7.play_clip(driver_actor, "wave")
\t\telif hspeed > 0.8:
\t\t\tbatch7.play_clip(driver_actor, "walk")
\t\telse:
\t\t\tbatch7.play_clip(driver_actor, "idle")


func _trigger_turbo_stomp(fwd: Vector3) -> void:
\tstomp_cd = STOMP_COOLDOWN
\tturbo_timer = 0.65
\tmech_vel += fwd * 11.5
\tmech.velocity.y = 5.2

\tif sfx != null and sfx.has_method("play_sfx"):
\t\tsfx.play_sfx("stomp")
\tif juicee != null:
\t\tif juicee.has_method("add_trauma"):
\t\t\tjuicee.add_trauma(0.45)
\t\tif juicee.has_method("hitstop"):
\t\t\tjuicee.hitstop(0.035)
\t\tif juicee.has_method("squash_stretch") and is_instance_valid(mech_visual):
\t\t\tjuicee.squash_stretch(mech_visual, Vector3(1.28, 0.72, 1.28), 0.2)
\t\tif juicee.has_method("spawn_popup"):
\t\t\tjuicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.3, 0.0), "TURBO STOMP!", Color("${accentColor}"))
\tif batch7 != null and batch7.has_method("play_clip") and is_instance_valid(driver_actor):
\t\tbatch7.play_clip(driver_actor, "jump")

\t_spawn_shockwave(mech.global_position)

\t# Stomp shockwave extinguishes nearby pits and blasts crates
\tfor pit in ember_pits:
\t\tif bool(pit["extinguished"]):
\t\t\tcontinue
\t\tvar pnode := pit["node"] as Node3D
\t\tvar d := Vector2(pnode.global_position.x - mech.global_position.x, pnode.global_position.z - mech.global_position.z).length()
\t\tif d <= STOMP_RADIUS:
\t\t\t_extinguish_pit(pit)

\tfor cr in crates:
\t\tif bool(cr["scored"]):
\t\t\tcontinue
\t\tvar cb := cr["body"] as CharacterBody3D
\t\tvar diff := cb.global_position - mech.global_position
\t\tdiff.y = 0.0
\t\tvar dist := diff.length()
\t\tif dist <= STOMP_RADIUS + 0.8:
\t\t\tvar dir := fwd if dist < 0.05 else diff.normalized()
\t\t\tcr["vel"] = (cr["vel"] as Vector3) + dir * 13.5
\t\t\tif juicee != null and juicee.has_method("squash_stretch"):
\t\t\t\tjuicee.squash_stretch(cb, Vector3(1.25, 0.75, 1.25), 0.18)


func _step_turret_and_gunner(delta: float) -> void:
\tif not is_instance_valid(turret):
\t\treturn

\tvar turn := 0.0
\tvar manual_active := false
\tif Input.is_key_pressed(KEY_LEFT):
\t\tturn -= 1.0
\t\tmanual_active = true
\tif Input.is_key_pressed(KEY_RIGHT):
\t\tturn += 1.0
\t\tmanual_active = true

\tvar manual_fire := Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_SPACE)
\tif manual_fire:
\t\tmanual_active = true

\tif manual_active:
\t\tp2_manual_timer = 4.5
\t\tturret.rotation.y -= turn * TURRET_TURN_SPEED * delta
\t\tif manual_fire and fire_cd <= 0.0:
\t\t\t_fire_water_orb()
\t\treturn

\t# Smart AI Gunner Fallback when P2 is idle
\tif p2_manual_timer <= 0.0 and not won:
\t\tvar target_pos := _pick_ai_target()
\t\tvar to_target := target_pos - turret.global_position
\t\tto_target.y = 0.0
\t\tif to_target.length_squared() > 0.05:
\t\t\tvar desired_world_yaw := atan2(-to_target.x, -to_target.z)
\t\t\tvar desired_local_yaw := wrapf(desired_world_yaw - mech.rotation.y, -PI, PI)
\t\t\tvar yaw_diff := wrapf(desired_local_yaw - turret.rotation.y, -PI, PI)
\t\t\tvar max_step := TURRET_TURN_SPEED * 0.85 * delta
\t\t\tturret.rotation.y += clampf(yaw_diff, -max_step, max_step)

\t\t\tai_fire_timer -= delta
\t\t\tif absf(yaw_diff) < 0.22 and ai_fire_timer <= 0.0 and fire_cd <= 0.0:
\t\t\t\t_fire_water_orb()
\t\t\t\tai_fire_timer = 1.05


func _pick_ai_target() -> Vector3:
\tvar best_pos := mech.global_position + (-mech.global_transform.basis.z * 6.0)
\tvar best_dist := 1e9
\tfor pit in ember_pits:
\t\tif not bool(pit["extinguished"]):
\t\t\tvar pn := pit["node"] as Node3D
\t\t\tvar d := pn.global_position.distance_to(mech.global_position)
\t\t\tif d < best_dist:
\t\t\t\tbest_dist = d
\t\t\t\tbest_pos = pn.global_position
\tif best_dist < 1e8:
\t\treturn best_pos

\tfor cr in crates:
\t\tif not bool(cr["scored"]):
\t\t\tvar cb := cr["body"] as CharacterBody3D
\t\t\treturn cb.global_position
\treturn best_pos


func _fire_water_orb() -> void:
\tfire_cd = FIRE_COOLDOWN
\tbarrel_recoil = 0.24

\tvar fire_dir := -turret.global_transform.basis.z
\tfire_dir.y = 0.0
\tif fire_dir.length_squared() < 1e-6:
\t\tfire_dir = Vector3.FORWARD
\telse:
\t\tfire_dir = fire_dir.normalized()

\t# Recoil pushes the shared Turtle-Mech velocity backward!
\tmech_vel -= fire_dir * RECOIL_IMPULSE

\tvar orb := MeshInstance3D.new()
\tvar om := SphereMesh.new()
\tom.radius = 0.34
\tom.height = 0.68
\tom.material = _make_mat(Color("#38bdf8"), 0.15, 0.1, Color("#0ea5e9"), 2.1)
\torb.mesh = om
\torb.position = turret.global_position + fire_dir * 1.15 + Vector3(0.0, 0.22, 0.0)
\tadd_child(orb)
\twater_orbs.append({
\t\t"node": orb,
\t\t"vel": fire_dir * ORB_SPEED,
\t\t"life": 1.6,
\t})

\tif sfx != null and sfx.has_method("play_sfx"):
\t\tsfx.play_sfx("putt")
\tif juicee != null:
\t\tif juicee.has_method("add_trauma"):
\t\t\tjuicee.add_trauma(0.18)
\t\tif juicee.has_method("squash_stretch") and is_instance_valid(turret):
\t\t\tjuicee.squash_stretch(turret, Vector3(1.14, 0.88, 0.78), 0.14)
\tif batch7 != null and batch7.has_method("play_clip") and is_instance_valid(gunner_actor):
\t\tbatch7.play_clip(gunner_actor, "jump")


func _step_orbs(delta: float) -> void:
\tfor i in range(water_orbs.size() - 1, -1, -1):
\t\tvar orb_d: Dictionary = water_orbs[i]
\t\tvar orb := orb_d["node"] as MeshInstance3D
\t\tvar vel := orb_d["vel"] as Vector3
\t\tvar life := float(orb_d["life"]) - delta
\t\torb_d["life"] = life

\t\tif not is_instance_valid(orb) or life <= 0.0:
\t\t\tif is_instance_valid(orb):
\t\t\t\torb.queue_free()
\t\t\twater_orbs.remove_at(i)
\t\t\tcontinue

\t\torb.position += vel * delta

\t\t# Bumper wall bounds
\t\tif absf(orb.position.x) >= ARENA_HALF_W or absf(orb.position.z) >= ARENA_HALF_D:
\t\t\torb.queue_free()
\t\t\twater_orbs.remove_at(i)
\t\t\tcontinue

\t\tvar hit := false
\t\tfor pit in ember_pits:
\t\t\tif bool(pit["extinguished"]):
\t\t\t\tcontinue
\t\t\tvar pn := pit["node"] as Node3D
\t\t\tvar dist := Vector2(orb.position.x - pn.global_position.x, orb.position.z - pn.global_position.z).length()
\t\t\tif dist < 1.35:
\t\t\t\t_extinguish_pit(pit)
\t\t\t\thit = true
\t\t\t\tbreak

\t\tif not hit:
\t\t\tvar orb_dir := Vector3(vel.x, 0.0, vel.z).normalized()
\t\t\tfor cr in crates:
\t\t\t\tif bool(cr["scored"]):
\t\t\t\t\tcontinue
\t\t\t\tvar cb := cr["body"] as CharacterBody3D
\t\t\t\tvar dist := Vector2(orb.position.x - cb.global_position.x, orb.position.z - cb.global_position.z).length()
\t\t\t\tif dist < 1.05:
\t\t\t\t\tcr["vel"] = (cr["vel"] as Vector3) + orb_dir * 10.8
\t\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\t\tsfx.play_sfx("bump")
\t\t\t\t\tif juicee != null:
\t\t\t\t\t\tif juicee.has_method("squash_stretch"):
\t\t\t\t\t\t\tjuicee.squash_stretch(cb, Vector3(1.24, 0.8, 1.24), 0.16)
\t\t\t\t\t\tif juicee.has_method("flash_node"):
\t\t\t\t\t\t\tjuicee.flash_node(cb, Color("#38bdf8"), 0.12)
\t\t\t\t\t\tif juicee.has_method("spawn_popup"):
\t\t\t\t\t\t\tjuicee.spawn_popup(self, cb.global_position + Vector3(0.0, 1.4, 0.0), "SPLASH!", Color("#38bdf8"))
\t\t\t\t\thit = true
\t\t\t\t\tbreak

\t\tif hit:
\t\t\torb.queue_free()
\t\t\twater_orbs.remove_at(i)


func _extinguish_pit(pit: Dictionary) -> void:
\tif bool(pit["extinguished"]):
\t\treturn
\tpit["extinguished"] = true
\tpits_cleared += 1
\tscore += 100

\tvar flames := pit["flames"] as Node3D
\tif is_instance_valid(flames):
\t\tflames.visible = false

\tvar coal_mat := pit["coal_mat"] as StandardMaterial3D
\tif coal_mat != null:
\t\tcoal_mat.albedo_color = Color("#0ea5e9")
\t\tcoal_mat.emission = Color("#38bdf8")
\t\tcoal_mat.emission_energy_multiplier = 0.85

\tvar pn := pit["node"] as Node3D
\tif sfx != null and sfx.has_method("play_sfx"):
\t\tsfx.play_sfx("coin")
\tif juicee != null:
\t\tif juicee.has_method("add_trauma"):
\t\t\tjuicee.add_trauma(0.32)
\t\tif juicee.has_method("hitstop"):
\t\t\tjuicee.hitstop(0.03)
\t\tif juicee.has_method("flash_node"):
\t\t\tjuicee.flash_node(pn, Color("#38bdf8"), 0.16)
\t\tif juicee.has_method("spawn_popup"):
\t\t\tjuicee.spawn_popup(self, pn.global_position + Vector3(0.0, 1.35, 0.0), "DOUSED! +100", Color("#38bdf8"))
\t_check_victory()


func _step_crates(delta: float) -> void:
\tfor cr in crates:
\t\tvar cb := cr["body"] as CharacterBody3D
\t\tvar vel := cr["vel"] as Vector3
\t\tvel.x *= pow(0.92, delta * 60.0)
\t\tvel.z *= pow(0.92, delta * 60.0)
\t\tif vel.length() < 0.05:
\t\t\tvel = Vector3.ZERO
\t\tcb.velocity.x = vel.x
\t\tcb.velocity.z = vel.z
\t\tif not cb.is_on_floor():
\t\t\tcb.velocity.y -= 20.0 * delta
\t\telse:
\t\t\tcb.velocity.y = 0.0
\t\tcb.move_and_slide()

\t\t# Bounce gently off bumper walls
\t\tif cb.is_on_wall():
\t\t\tvar n := cb.get_wall_normal()
\t\t\tvel = vel.bounce(Vector3(n.x, 0.0, n.z)) * 0.72
\t\tcr["vel"] = vel

\t\tif not bool(cr["scored"]):
\t\t\tif cb.global_position.x >= GOAL_MIN_X and absf(cb.global_position.z) <= GOAL_HALF_Z:
\t\t\t\tcr["scored"] = true
\t\t\t\tcrates_scored += 1
\t\t\t\tscore += 250
\t\t\t\tcr["vel"] = Vector3.ZERO
\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\tsfx.play_sfx("hole")
\t\t\t\tif batch7 != null and batch7.has_method("play_clip") and is_instance_valid(treasure_chest):
\t\t\t\t\tbatch7.play_clip(treasure_chest, "activate")
\t\t\t\tif juicee != null:
\t\t\t\t\tif juicee.has_method("add_trauma"):
\t\t\t\t\t\tjuicee.add_trauma(0.36)
\t\t\t\t\tif juicee.has_method("hitstop"):
\t\t\t\t\t\tjuicee.hitstop(0.035)
\t\t\t\t\tif juicee.has_method("squash_stretch"):
\t\t\t\t\t\tjuicee.squash_stretch(cb, Vector3(1.25, 0.78, 1.25), 0.2)
\t\t\t\t\tif is_instance_valid(treasure_chest) and juicee.has_method("squash_stretch"):
\t\t\t\t\t\tjuicee.squash_stretch(treasure_chest, Vector3(1.22, 0.84, 1.22), 0.22)
\t\t\t\t\tif juicee.has_method("spawn_popup"):
\t\t\t\t\t\tjuicee.spawn_popup(self, cb.global_position + Vector3(0.0, 1.6, 0.0), "GOAL CRATE! +250", Color("${accentColor}"))
\t\t\t\t_check_victory()


func _step_boost_pads(delta: float) -> void:
\tif not is_instance_valid(mech):
\t\treturn
\tfor pad in boost_pads:
\t\tpad["cd"] = maxf(float(pad["cd"]) - delta, 0.0)
\t\tvar pn := pad["node"] as Node3D
\t\tvar d := Vector2(mech.global_position.x - pn.global_position.x, mech.global_position.z - pn.global_position.z).length()
\t\tif d < 1.45 and float(pad["cd"]) <= 0.0:
\t\t\tpad["cd"] = 1.6
\t\t\tturbo_timer = 0.9
\t\t\tvar fwd := -mech.global_transform.basis.z
\t\t\tfwd.y = 0.0
\t\t\tif fwd.length_squared() > 1e-4:
\t\t\t\tmech_vel += fwd.normalized() * 10.0
\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\tsfx.play_sfx("jump")
\t\t\tif batch7 != null and batch7.has_method("play_voice"):
\t\t\t\tbatch7.play_voice("race_boost.ogg")
\t\t\tif juicee != null:
\t\t\t\tif juicee.has_method("add_trauma"):
\t\t\t\t\tjuicee.add_trauma(0.28)
\t\t\t\tif juicee.has_method("squash_stretch") and is_instance_valid(mech_visual):
\t\t\t\t\tjuicee.squash_stretch(mech_visual, Vector3(0.86, 1.15, 1.24), 0.18)
\t\t\t\tif juicee.has_method("spawn_popup"):
\t\t\t\t\tjuicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.3, 0.0), "BOOST!", Color("#38bdf8"))


func _spawn_shockwave(origin: Vector3) -> void:
\tvar ring := MeshInstance3D.new()
\tvar tm := TorusMesh.new()
\ttm.inner_radius = 0.72
\ttm.outer_radius = 0.95
\tvar mat := _make_mat(Color("${accentColor}"), 0.2, 0.0, Color("${accentColor}"), 2.0)
\tmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
\ttm.material = mat
\tring.mesh = tm
\tring.position = Vector3(origin.x, 0.08, origin.z)
\tadd_child(ring)
\tshockwaves.append({"node": ring, "mat": mat, "age": 0.0, "dur": 0.35})


func _step_visuals(delta: float) -> void:
\t# 4 bobbing turtle-mech legs
\tvar speed := Vector2(mech_vel.x, mech_vel.z).length()
\tgait_phase += delta * (2.5 + speed * 1.45)
\tvar amp := clampf(speed * 0.025, 0.02, 0.14)
\tfor i in range(leg_meshes.size()):
\t\tvar leg := leg_meshes[i]
\t\tvar base := leg_base_pos[i]
\t\tvar phase_offset := 0.0 if (i == 0 or i == 3) else PI
\t\tvar s := sin(gait_phase + phase_offset)
\t\tvar c := cos(gait_phase + phase_offset)
\t\tleg.position = Vector3(base.x, base.y + maxf(0.0, s) * amp, base.z + c * amp * 1.25)

\t# Exhaust flame pulse & barrel recoil
\tvar flame_s := 1.0 + (0.65 if turbo_timer > 0.0 else 0.0) + 0.2 * sin(elapsed_time * 24.0)
\tfor fl in exhaust_flames:
\t\tfl.scale = Vector3(1.0, flame_s, 1.0)
\tif is_instance_valid(cannon_barrels):
\t\tcannon_barrels.position.z = barrel_recoil

\t# Animate ember flames
\tfor pit in ember_pits:
\t\tif not bool(pit["extinguished"]):
\t\t\tvar flames := pit["flames"] as Node3D
\t\t\tvar ph := float(pit["phase"])
\t\t\tflames.scale = Vector3(1.0, 0.85 + 0.28 * sin(elapsed_time * 8.5 + ph), 1.0)
\t\t\tflames.rotation.y += delta * 1.6

\t# Expand & fade shockwaves
\tfor i in range(shockwaves.size() - 1, -1, -1):
\t\tvar sw: Dictionary = shockwaves[i]
\t\tvar age := float(sw["age"]) + delta
\t\tvar dur := float(sw["dur"])
\t\tsw["age"] = age
\t\tvar ring := sw["node"] as MeshInstance3D
\t\tvar mat := sw["mat"] as StandardMaterial3D
\t\tif age >= dur or not is_instance_valid(ring):
\t\t\tif is_instance_valid(ring):
\t\t\t\tring.queue_free()
\t\t\tshockwaves.remove_at(i)
\t\t\tcontinue
\t\tvar t := age / dur
\t\tvar sc := 1.0 + t * 2.6
\t\tring.scale = Vector3(sc, 0.35, sc)
\t\tmat.albedo_color.a = 1.0 - t


func _step_camera(delta: float) -> void:
\tif not is_instance_valid(cam_rig) or not is_instance_valid(mech):
\t\treturn
\tvar target_cam_pos := mech.global_position + Vector3(-2.5, 11.8, 12.2)
\ttarget_cam_pos.x = clampf(target_cam_pos.x, -9.0, 7.5)
\ttarget_cam_pos.z = clampf(target_cam_pos.z, 6.0, 16.0)
\tcam_rig.position = cam_rig.position.lerp(target_cam_pos, clampf(delta * 4.5, 0.0, 1.0))
\tvar look_target := mech.global_position.lerp(Vector3(2.0, 0.8, 0.0), 0.35)
\tlook_target.y = 0.8
\tcam_rig.look_at(look_target, Vector3.UP)


func _check_victory() -> void:
\tif won:
\t\treturn
\tif pits_cleared >= ember_pits.size() and crates_scored >= crates.size():
\t\twon = true
\t\tscore += 500
\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\tsfx.play_sfx("victory")
\t\tif batch7 != null:
\t\t\tif batch7.has_method("play_voice"):
\t\t\t\tbatch7.play_voice("guide_party_win.ogg")
\t\t\tif batch7.has_method("play_clip"):
\t\t\t\tif is_instance_valid(driver_actor):
\t\t\t\t\tbatch7.play_clip(driver_actor, "wave")
\t\t\t\tif is_instance_valid(gunner_actor):
\t\t\t\t\tbatch7.play_clip(gunner_actor, "jump")
\t\t\t\tif is_instance_valid(treasure_chest):
\t\t\t\t\tbatch7.play_clip(treasure_chest, "activate")
\t\tif juicee != null:
\t\t\tif juicee.has_method("add_trauma"):
\t\t\t\tjuicee.add_trauma(0.55)
\t\t\tif juicee.has_method("spawn_popup") and is_instance_valid(mech):
\t\t\t\tjuicee.spawn_popup(self, mech.global_position + Vector3(0.0, 2.8, 0.0), "ARENA CLEARED! +500", Color("#4ade80"))


func _reset_game() -> void:
\twon = false
\tscore = 0
\tpits_cleared = 0
\tcrates_scored = 0
\tmech_vel = Vector3.ZERO
\tmech.position = Vector3(-6.5, 0.0, 0.0)
\tmech.rotation_degrees = Vector3(0.0, -90.0, 0.0)
\tturret.rotation = Vector3.ZERO

\tfor pit in ember_pits:
\t\tpit["extinguished"] = false
\t\tvar flames := pit["flames"] as Node3D
\t\tif is_instance_valid(flames):
\t\t\tflames.visible = true
\t\tvar coal_mat := pit["coal_mat"] as StandardMaterial3D
\t\tif coal_mat != null:
\t\t\tcoal_mat.albedo_color = Color("#ea580c")
\t\t\tcoal_mat.emission = Color("#f97316")
\t\t\tcoal_mat.emission_energy_multiplier = 1.8

\tfor cr in crates:
\t\tcr["scored"] = false
\t\tcr["vel"] = Vector3.ZERO
\t\tvar cb := cr["body"] as CharacterBody3D
\t\tcb.position = cr["home"] as Vector3
\t\tcb.velocity = Vector3.ZERO

\tif batch7 != null and batch7.has_method("play_voice"):
\t\tbatch7.play_voice("race_go.ogg")
\t_update_hud()
`;

  return { mainGd };
}

export default buildGodot;
