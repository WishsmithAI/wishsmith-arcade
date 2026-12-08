// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Toybox Co-op Flagship #4: physics_ball_sport (Godot 4.4.1 Target)
 * "Dino-Koala Mega Bounce Cup"
 * MIT License — Clean-room implementation.
 */

function sanitizeGodotString(value, fallback) {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback;
  return raw.replace(/\\/g, '\\\\').replace(/"/g, "'");
}

function sanitizeHexColor(value, fallback) {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

export function buildGodot(recipe = {}) {
  const title = sanitizeGodotString(recipe?.title, 'Dino-Koala Mega Bounce Cup');
  const theme = recipe?.theme && typeof recipe.theme === 'object' ? recipe.theme : {};
  const skyHex = sanitizeHexColor(theme.sky, '#0ea5e9');
  const groundHex = sanitizeHexColor(theme.ground, '#15803d');
  const accentHex = sanitizeHexColor(theme.accent, '#facc15');

  const mainGd = `extends Node3D
## Wishsmith Arcade — ${title} (Godot 4.4.1 3D)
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
\t_load_runtime_bridges()
\t_setup_environment()
\t_build_pitch_and_walls()
\t_build_goal_frames()
\t_build_mushroom_bumpers()
\t_build_players()
\t_build_mega_ball()
\t_build_hud()
\t_reset_kickoff(true)
\t_play_voice_safe("race_go.ogg")
\t_spawn_popup_safe(Vector3(0.0, 2.4, 0.0), "KICKOFF!", Color("${accentHex}"))


func _load_runtime_bridges() -> void:
\tif FileAccess.file_exists("res://scripts/sfxr.gd"):
\t\tvar sfx_res = load("res://scripts/sfxr.gd")
\t\tif sfx_res is Script:
\t\t\tvar sfx_node = sfx_res.new()
\t\t\tif sfx_node is Node:
\t\t\t\tsfx = sfx_node
\t\t\t\tsfx.name = "SfxrAudio"
\t\t\t\tadd_child(sfx)

\tif FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
\t\tvar juicee_res = load("res://scripts/juicee_bridge.gd")
\t\tif juicee_res is Script:
\t\t\tvar juicee_node = juicee_res.new()
\t\t\tif juicee_node is Node:
\t\t\t\tjuicee = juicee_node
\t\t\t\tjuicee.name = "JuiceeBridge"
\t\t\t\tadd_child(juicee)

\tif FileAccess.file_exists("res://scripts/batch7_animator.gd"):
\t\tvar b7_res = load("res://scripts/batch7_animator.gd")
\t\tif b7_res is Script:
\t\t\tvar b7_node = b7_res.new()
\t\t\tif b7_node is Node:
\t\t\t\tbatch7 = b7_node
\t\t\t\tbatch7.name = "Batch7Animator"
\t\t\t\tadd_child(batch7)


func _setup_environment() -> void:
\tvar sky_mat := ProceduralSkyMaterial.new()
\tsky_mat.sky_top_color = Color("${skyHex}").darkened(0.22)
\tsky_mat.sky_horizon_color = Color("${skyHex}").lightened(0.35)
\tsky_mat.ground_bottom_color = Color(0.08, 0.14, 0.1)
\tsky_mat.ground_horizon_color = Color("${groundHex}").darkened(0.15)

\tvar sky := Sky.new()
\tsky.sky_material = sky_mat

\tvar env := Environment.new()
\tenv.background_mode = Environment.BG_SKY
\tenv.sky = sky
\tenv.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
\tenv.ambient_light_energy = 0.78

\tvar we := WorldEnvironment.new()
\twe.name = "StadiumWorldEnvironment"
\twe.environment = env
\tadd_child(we)

\tvar sun := DirectionalLight3D.new()
\tsun.name = "StadiumSun"
\tsun.rotation_degrees = Vector3(-52.0, 28.0, 0.0)
\tsun.light_energy = 1.35
\tsun.shadow_enabled = true
\tadd_child(sun)

\tcam = Camera3D.new()
\tcam.name = "StadiumCamera"
\tcam.position = Vector3(0.0, 14.5, 16.5)
\tcam.fov = 48.0
\tcam.current = true
\tadd_child(cam)
\tcam.look_at(Vector3(0.0, 0.4, 0.0), Vector3.UP)

\tif juicee != null and juicee.has_method("attach_camera"):
\t\tjuicee.attach_camera(cam)


func _make_static_box(node_name: String, center: Vector3, box_size: Vector3, color: Color, visible_mesh: bool = true, roughness: float = 0.72, emission_energy: float = 0.0) -> StaticBody3D:
\tvar body := StaticBody3D.new()
\tbody.name = node_name
\tbody.position = center

\tvar cs := CollisionShape3D.new()
\tvar sh := BoxShape3D.new()
\tsh.size = box_size
\tcs.shape = sh
\tbody.add_child(cs)

\tif visible_mesh:
\t\tvar mi := MeshInstance3D.new()
\t\tvar bm := BoxMesh.new()
\t\tbm.size = box_size
\t\tvar mat := StandardMaterial3D.new()
\t\tmat.albedo_color = color
\t\tmat.roughness = roughness
\t\tif emission_energy > 0.0:
\t\t\tmat.emission_enabled = true
\t\t\tmat.emission = color
\t\t\tmat.emission_energy_multiplier = emission_energy
\t\tbm.material = mat
\t\tmi.mesh = bm
\t\tbody.add_child(mi)

\tadd_child(body)
\treturn body


func _make_line_strip(strip_name: String, pos: Vector3, size: Vector3, color: Color) -> void:
\tvar mi := MeshInstance3D.new()
\tmi.name = strip_name
\tmi.position = pos
\tvar bm := BoxMesh.new()
\tbm.size = size
\tvar mat := StandardMaterial3D.new()
\tmat.albedo_color = color
\tmat.roughness = 0.5
\tbm.material = mat
\tmi.mesh = bm
\tadd_child(mi)


func _build_pitch_and_walls() -> void:
\t# Grounded pitch floor: top surface rests precisely at y = 0.0
\t_make_static_box("PitchFloor", Vector3(0.0, -0.4, 0.0), Vector3(31.0, 0.8, 19.0), Color("${groundHex}"), true, 0.82)

\t# Alternating turf stripes & crisp chalk markings
\tfor i in range(-5, 6):
\t\tvar stripe_color := Color("${groundHex}").lightened(0.08) if (i % 2 == 0) else Color("${groundHex}").darkened(0.06)
\t\t_make_line_strip("TurfStripe_%d" % i, Vector3(float(i) * 2.2, 0.004, 0.0), Vector3(2.2, 0.008, PITCH_HALF_Z * 2.0), stripe_color)

\tvar chalk := Color(0.95, 0.98, 1.0)
\t_make_line_strip("CenterLine", Vector3(0.0, 0.012, 0.0), Vector3(0.14, 0.012, PITCH_HALF_Z * 2.0), chalk)
\t_make_line_strip("SideLineNorth", Vector3(0.0, 0.012, -PITCH_HALF_Z), Vector3(PITCH_HALF_X * 2.0, 0.012, 0.14), chalk)
\t_make_line_strip("SideLineSouth", Vector3(0.0, 0.012, PITCH_HALF_Z), Vector3(PITCH_HALF_X * 2.0, 0.012, 0.14), chalk)

\tvar ring_mi := MeshInstance3D.new()
\tring_mi.name = "CenterCircle"
\tring_mi.position = Vector3(0.0, 0.012, 0.0)
\tvar ring_mesh := TorusMesh.new()
\tring_mesh.inner_radius = 2.45
\tring_mesh.outer_radius = 2.62
\tvar ring_mat := StandardMaterial3D.new()
\tring_mat.albedo_color = chalk
\tring_mesh.material = ring_mat
\tring_mi.mesh = ring_mesh
\tadd_child(ring_mi)

\t# Perimeter arena walls (all StaticBody3D with valid BoxShape3D)
\tvar wall_color := Color(0.16, 0.24, 0.36)
\tvar wall_h := 1.4
\tvar wall_y := wall_h * 0.5
\t_make_static_box("WallNorth", Vector3(0.0, wall_y, -(PITCH_HALF_Z + 0.35)), Vector3(PITCH_HALF_X * 2.0 + 1.4, wall_h, 0.7), wall_color)
\t_make_static_box("WallSouth", Vector3(0.0, wall_y, PITCH_HALF_Z + 0.35), Vector3(PITCH_HALF_X * 2.0 + 1.4, wall_h, 0.7), wall_color)

\tvar wing_len := PITCH_HALF_Z - GOAL_HALF_Z
\tvar wing_z := GOAL_HALF_Z + wing_len * 0.5
\t_make_static_box("WallWestNorth", Vector3(-(PITCH_HALF_X + 0.35), wall_y, -wing_z), Vector3(0.7, wall_h, wing_len), wall_color)
\t_make_static_box("WallWestSouth", Vector3(-(PITCH_HALF_X + 0.35), wall_y, wing_z), Vector3(0.7, wall_h, wing_len), wall_color)
\t_make_static_box("WallEastNorth", Vector3(PITCH_HALF_X + 0.35, wall_y, -wing_z), Vector3(0.7, wall_h, wing_len), wall_color)
\t_make_static_box("WallEastSouth", Vector3(PITCH_HALF_X + 0.35, wall_y, wing_z), Vector3(0.7, wall_h, wing_len), wall_color)

\t# Goal backstops so ball stays inside goal pocket
\t_make_static_box("GoalBackBlue", Vector3(-(PITCH_HALF_X + GOAL_DEPTH + 0.25), GOAL_HEIGHT * 0.5, 0.0), Vector3(0.5, GOAL_HEIGHT, GOAL_HALF_Z * 2.0 + 0.6), Color(0.12, 0.38, 0.65))
\t_make_static_box("GoalBackRed", Vector3(PITCH_HALF_X + GOAL_DEPTH + 0.25, GOAL_HEIGHT * 0.5, 0.0), Vector3(0.5, GOAL_HEIGHT, GOAL_HALF_Z * 2.0 + 0.6), Color(0.65, 0.16, 0.2))


func _build_goal_frames() -> void:
\t_create_single_goal("BlueGoalFrame", -PITCH_HALF_X, -1.0, Color("#38bdf8"))
\t_create_single_goal("RedGoalFrame", PITCH_HALF_X, 1.0, Color("#ef4444"))


func _create_single_goal(goal_name: String, x_pos: float, out_sign: float, glow_color: Color) -> void:
\t# Glowing posts + crossbar (each StaticBody3D has a BoxShape3D)
\t_make_static_box(goal_name + "_PostN", Vector3(x_pos, GOAL_HEIGHT * 0.5, -GOAL_HALF_Z), Vector3(0.28, GOAL_HEIGHT, 0.28), glow_color, true, 0.25, 1.8)
\t_make_static_box(goal_name + "_PostS", Vector3(x_pos, GOAL_HEIGHT * 0.5, GOAL_HALF_Z), Vector3(0.28, GOAL_HEIGHT, 0.28), glow_color, true, 0.25, 1.8)
\t_make_static_box(goal_name + "_Crossbar", Vector3(x_pos, GOAL_HEIGHT + 0.12, 0.0), Vector3(0.28, 0.26, GOAL_HALF_Z * 2.0 + 0.28), glow_color, true, 0.25, 1.8)

\t# Visual glowing goal zone floor & translucent side netting
\tvar floor_glow := MeshInstance3D.new()
\tfloor_glow.name = goal_name + "_Zone"
\tfloor_glow.position = Vector3(x_pos + out_sign * (GOAL_DEPTH * 0.5), 0.015, 0.0)
\tvar f_box := BoxMesh.new()
\tf_box.size = Vector3(GOAL_DEPTH, 0.02, GOAL_HALF_Z * 2.0)
\tvar f_mat := StandardMaterial3D.new()
\tf_mat.albedo_color = Color(glow_color.r, glow_color.g, glow_color.b, 0.45)
\tf_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
\tf_mat.emission_enabled = true
\tf_mat.emission = glow_color
\tf_mat.emission_energy_multiplier = 1.2
\tf_box.material = f_mat
\tfloor_glow.mesh = f_box
\tadd_child(floor_glow)

\tfor side_z in [-GOAL_HALF_Z, GOAL_HALF_Z]:
\t\tvar net_side := MeshInstance3D.new()
\t\tnet_side.position = Vector3(x_pos + out_sign * (GOAL_DEPTH * 0.5), GOAL_HEIGHT * 0.5, side_z)
\t\tvar nb := BoxMesh.new()
\t\tnb.size = Vector3(GOAL_DEPTH, GOAL_HEIGHT, 0.08)
\t\tvar nm := StandardMaterial3D.new()
\t\tnm.albedo_color = Color(glow_color.r, glow_color.g, glow_color.b, 0.25)
\t\tnm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
\t\tnb.material = nm
\t\tnet_side.mesh = nb
\t\tadd_child(net_side)


func _build_mushroom_bumpers() -> void:
\tvar bumper_positions: Array[Vector3] = [
\t\tVector3(-5.2, 0.0, -4.6),
\t\tVector3(-5.2, 0.0, 4.6),
\t\tVector3(5.2, 0.0, -4.6),
\t\tVector3(5.2, 0.0, 4.6),
\t]
\tfor i in range(bumper_positions.size()):
\t\tvar pos: Vector3 = bumper_positions[i]
\t\tvar body := StaticBody3D.new()
\t\tbody.name = "MushroomBumper_%d" % i
\t\tbody.position = pos

\t\tvar cs := CollisionShape3D.new()
\t\tvar cyl := CylinderShape3D.new()
\t\tcyl.radius = BUMPER_RADIUS
\t\tcyl.height = 1.25
\t\tcs.shape = cyl
\t\tcs.position = Vector3(0.0, 0.625, 0.0)
\t\tbody.add_child(cs)
\t\tadd_child(body)

\t\tvar visual: Node3D = null
\t\tif batch7 != null and FileAccess.file_exists("res://assets/plat_bouncy_mushroom.glb"):
\t\t\tvisual = batch7.load_smart_glb(body, "res://assets/plat_bouncy_mushroom.glb", Vector3.ZERO, 1.05)
\t\telse:
\t\t\tvisual = _build_procedural_mushroom(body)

\t\tbumpers.append({
\t\t\t"body": body,
\t\t\t"visual": visual,
\t\t\t"pos": pos,
\t\t})


func _build_procedural_mushroom(parent: Node3D) -> Node3D:
\tvar root := Node3D.new()
\troot.name = "ProceduralMushroom"
\tparent.add_child(root)

\tvar stem := MeshInstance3D.new()
\tvar stem_m := CylinderMesh.new()
\tstem_m.top_radius = 0.28
\tstem_m.bottom_radius = 0.36
\tstem_m.height = 0.72
\tvar stem_mat := StandardMaterial3D.new()
\tstem_mat.albedo_color = Color(0.98, 0.94, 0.84)
\tstem_m.material = stem_mat
\tstem.mesh = stem_m
\tstem.position = Vector3(0.0, 0.36, 0.0)
\troot.add_child(stem)

\tvar cap := MeshInstance3D.new()
\tvar cap_m := SphereMesh.new()
\tcap_m.radius = 0.76
\tcap_m.height = 0.72
\tvar cap_mat := StandardMaterial3D.new()
\tcap_mat.albedo_color = Color(0.92, 0.24, 0.44)
\tcap_mat.emission_enabled = true
\tcap_mat.emission = Color(0.95, 0.35, 0.65)
\tcap_mat.emission_energy_multiplier = 0.35
\tcap_m.material = cap_mat
\tcap.mesh = cap_m
\tcap.position = Vector3(0.0, 0.85, 0.0)
\troot.add_child(cap)
\treturn root


func _spawn_character(char_name: String, glb_path: String, spawn_pos: Vector3, scale_factor: float, fallback_color: Color, face_dir: Vector3) -> Dictionary:
\tvar body := CharacterBody3D.new()
\tbody.name = char_name
\tbody.position = spawn_pos

\tvar cs := CollisionShape3D.new()
\tvar cap := CapsuleShape3D.new()
\tcap.radius = 0.44
\tcap.height = 1.28
\tcs.shape = cap
\tcs.position = Vector3(0.0, 0.64, 0.0)
\tbody.add_child(cs)
\tadd_child(body)

\tvar visual: Node3D = null
\tif batch7 != null and FileAccess.file_exists(glb_path):
\t\tvisual = batch7.load_smart_glb(body, glb_path, Vector3.ZERO, scale_factor)
\telse:
\t\tvisual = _build_procedural_actor(body, fallback_color, scale_factor)

\t# Team ring marker on ground around feet
\tvar ring := MeshInstance3D.new()
\tvar rm := TorusMesh.new()
\trm.inner_radius = 0.52
\trm.outer_radius = 0.64
\tvar rmat := StandardMaterial3D.new()
\trmat.albedo_color = fallback_color
\trmat.emission_enabled = true
\trmat.emission = fallback_color
\trmat.emission_energy_multiplier = 0.9
\trm.material = rmat
\tring.mesh = rm
\tring.position = Vector3(0.0, 0.03, 0.0)
\tbody.add_child(ring)

\tbody.rotation.y = atan2(-face_dir.x, -face_dir.z)
\treturn {"body": body, "visual": visual}


func _build_procedural_actor(parent: Node3D, body_color: Color, scale_factor: float) -> Node3D:
\tvar root := Node3D.new()
\troot.name = "ProceduralActor"
\tparent.add_child(root)

\tvar torso := MeshInstance3D.new()
\tvar cm := CapsuleMesh.new()
\tcm.radius = 0.36 * scale_factor
\tcm.height = 1.15 * scale_factor
\tvar cmat := StandardMaterial3D.new()
\tcmat.albedo_color = body_color
\tcmat.roughness = 0.42
\tcm.material = cmat
\ttorso.mesh = cm
\ttorso.position = Vector3(0.0, 0.58 * scale_factor, 0.0)
\troot.add_child(torso)

\tvar snout := MeshInstance3D.new()
\tvar bm := BoxMesh.new()
\tbm.size = Vector3(0.38, 0.2, 0.28) * scale_factor
\tvar smat := StandardMaterial3D.new()
\tsmat.albedo_color = body_color.lightened(0.35)
\tbm.material = smat
\tsnout.mesh = bm
\tsnout.position = Vector3(0.0, 0.88 * scale_factor, -0.26 * scale_factor)
\troot.add_child(snout)
\treturn root


func _build_players() -> void:
\tvar p1 = _spawn_character("P1_Koala", "res://assets/anim_koala_cute.glb", Vector3(-4.2, 0.0, -1.6), 1.15, Color("#38bdf8"), Vector3.RIGHT)
\tp1_body = p1["body"]
\tp1_visual = p1["visual"]

\tvar p2 = _spawn_character("P2_DairyCow", "res://assets/anim_dairy_cow.glb", Vector3(-6.4, 0.0, 2.0), 0.96, Color("#60a5fa"), Vector3.RIGHT)
\tp2_body = p2["body"]
\tp2_visual = p2["visual"]

\tvar rival = _spawn_character("Rival_BabyTRex", "res://assets/anim_baby_trex.glb", Vector3(5.2, 0.0, 0.0), 1.12, Color("#ef4444"), Vector3.LEFT)
\trival_body = rival["body"]
\trival_visual = rival["visual"]


func _build_mega_ball() -> void:
\tball_node = Node3D.new()
\tball_node.name = "MegaBall"
\tball_node.position = Vector3(0.0, BALL_RADIUS, 0.0)
\tball_node.set_meta("allow_float", true)
\tball_node.set_meta("wishsmith_entity", true)
\tadd_child(ball_node)

\tball_spin_node = Node3D.new()
\tball_spin_node.name = "MegaBallSpin"
\tball_node.add_child(ball_spin_node)

\tvar sphere_mi := MeshInstance3D.new()
\tvar sm := SphereMesh.new()
\tsm.radius = BALL_RADIUS
\tsm.height = BALL_RADIUS * 2.0
\tsm.radial_segments = 28
\tsm.rings = 16
\tvar mat := StandardMaterial3D.new()
\tmat.albedo_color = Color(0.98, 0.98, 1.0)
\tmat.roughness = 0.28
\tsm.material = mat
\tsphere_mi.mesh = sm
\tball_spin_node.add_child(sphere_mi)

\t# Glowing gold equatorial band so spin and bounce read clearly
\tvar band_mi := MeshInstance3D.new()
\tvar bm := TorusMesh.new()
\tbm.inner_radius = BALL_RADIUS * 0.88
\tbm.outer_radius = BALL_RADIUS * 1.03
\tvar bmat := StandardMaterial3D.new()
\tbmat.albedo_color = Color("${accentHex}")
\tbmat.emission_enabled = true
\tbmat.emission = Color("${accentHex}")
\tbmat.emission_energy_multiplier = 0.85
\tbm.material = bmat
\tband_mi.mesh = bm
\tball_spin_node.add_child(band_mi)

\tvar band_mi2 := MeshInstance3D.new()
\tband_mi2.mesh = bm
\tband_mi2.rotation_degrees = Vector3(90.0, 0.0, 0.0)
\tball_spin_node.add_child(band_mi2)


func _build_hud() -> void:
\tvar cl := CanvasLayer.new()
\tcl.name = "MatchHUD"
\tadd_child(cl)

\thud_score_label = Label.new()
\thud_score_label.name = "ScoreLabel"
\thud_score_label.position = Vector2(24, 16)
\thud_score_label.add_theme_font_size_override("font_size", 26)
\thud_score_label.add_theme_color_override("font_color", Color(1.0, 0.96, 0.72))
\thud_score_label.add_theme_color_override("font_outline_color", Color(0.04, 0.08, 0.14))
\thud_score_label.add_theme_constant_override("outline_size", 6)
\tcl.add_child(hud_score_label)

\thud_hint_label = Label.new()
\thud_hint_label.name = "HintLabel"
\thud_hint_label.position = Vector2(24, 676)
\thud_hint_label.add_theme_font_size_override("font_size", 17)
\thud_hint_label.add_theme_color_override("font_color", Color(0.88, 0.95, 1.0))
\thud_hint_label.add_theme_color_override("font_outline_color", Color(0.04, 0.08, 0.14))
\thud_hint_label.add_theme_constant_override("outline_size", 4)
\thud_hint_label.text = "P1 Koala: WASD + Space Dash-Kick  |  P2 Cow: Arrows + Enter (Smart AI when idle)  |  R: Reset"
\tcl.add_child(hud_hint_label)
\t_update_hud()


func _update_hud() -> void:
\tif hud_score_label != null:
\t\thud_score_label.text = "${title}  —  Blue %d  vs  %d Red" % [blue_goals, red_goals]


func _reset_kickoff(drop_ball: bool = true) -> void:
\tball_node.position = Vector3(0.0, BALL_RADIUS + (2.2 if drop_ball else 0.0), 0.0)
\tball_vel = Vector3.ZERO

\tp1_body.position = Vector3(-4.2, 0.0, -1.6)
\tp1_body.velocity = Vector3.ZERO
\tp1_body.rotation.y = atan2(-1.0, 0.0)
\tp1_dash_timer = 0.0

\tp2_body.position = Vector3(-6.4, 0.0, 2.0)
\tp2_body.velocity = Vector3.ZERO
\tp2_body.rotation.y = atan2(-1.0, 0.0)
\tp2_dash_timer = 0.0

\trival_body.position = Vector3(5.2, 0.0, 0.0)
\trival_body.velocity = Vector3.ZERO
\trival_body.rotation.y = atan2(1.0, 0.0)
\trival_dash_timer = 0.0

\t_play_clip_safe(p1_visual, "idle")
\t_play_clip_safe(p2_visual, "idle")
\t_play_clip_safe(rival_visual, "idle")


func _physics_process(delta: float) -> void:
\tvar r_down := Input.is_key_pressed(KEY_R)
\tif r_down and not r_was_down:
\t\tblue_goals = 0
\t\tred_goals = 0
\t\tgoal_reset_timer = 0.0
\t\t_update_hud()
\t\t_reset_kickoff(true)
\t\t_play_voice_safe("race_go.ogg")
\t\t_spawn_popup_safe(Vector3(0.0, 2.4, 0.0), "NEW MATCH!", Color("${accentHex}"))
\tr_was_down = r_down

\tif goal_reset_timer > 0.0:
\t\tgoal_reset_timer -= delta
\t\t_step_ball(delta, false)
\t\tif goal_reset_timer <= 0.0:
\t\t\t_reset_kickoff(true)
\t\treturn

\t_step_p1(delta)
\t_step_p2(delta)
\t_step_rival(delta)
\t_step_ball(delta, true)


func _step_p1(delta: float) -> void:
\tp1_dash_cd = maxf(p1_dash_cd - delta, 0.0)
\tvar move_dir := Vector3.ZERO
\tif Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
\t\tmove_dir.x -= 1.0
\tif Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
\t\tmove_dir.x += 1.0
\tif Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
\t\tmove_dir.z -= 1.0
\tif Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
\t\tmove_dir.z += 1.0

\tvar space_down := Input.is_key_pressed(KEY_SPACE)
\tvar dash_pressed := space_down and not space_was_down
\tspace_was_down = space_down

\tif dash_pressed and p1_dash_cd <= 0.0:
\t\tp1_dash_dir = move_dir.normalized() if move_dir.length_squared() > 0.01 else Vector3(-sin(p1_body.rotation.y), 0.0, -cos(p1_body.rotation.y)).normalized()
\t\tp1_dash_timer = 0.20
\t\tp1_dash_cd = 0.58
\t\t_trigger_dash_kick(p1_body, p1_visual, p1_dash_dir, true)

\tp1_dash_timer = _apply_actor_motion(p1_body, p1_visual, move_dir, p1_dash_dir, p1_dash_timer, PLAYER_SPEED, delta)


func _step_p2(delta: float) -> void:
\tp2_dash_cd = maxf(p2_dash_cd - delta, 0.0)
\tvar move_dir := Vector3.ZERO
\tif Input.is_key_pressed(KEY_LEFT):
\t\tmove_dir.x -= 1.0
\tif Input.is_key_pressed(KEY_RIGHT):
\t\tmove_dir.x += 1.0
\tif Input.is_key_pressed(KEY_UP):
\t\tmove_dir.z -= 1.0
\tif Input.is_key_pressed(KEY_DOWN):
\t\tmove_dir.z += 1.0

\tvar enter_down := Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
\tvar dash_pressed := enter_down and not enter_was_down
\tenter_was_down = enter_down

\tif move_dir.length_squared() > 0.01 or enter_down:
\t\tp2_manual_timer = 6.0
\telse:
\t\tp2_manual_timer = maxf(p2_manual_timer - delta, 0.0)

\tif p2_manual_timer > 0.0:
\t\tif dash_pressed and p2_dash_cd <= 0.0:
\t\t\tp2_dash_dir = move_dir.normalized() if move_dir.length_squared() > 0.01 else Vector3(-sin(p2_body.rotation.y), 0.0, -cos(p2_body.rotation.y)).normalized()
\t\t\tp2_dash_timer = 0.20
\t\t\tp2_dash_cd = 0.58
\t\t\t_trigger_dash_kick(p2_body, p2_visual, p2_dash_dir, true)
\t\tp2_dash_timer = _apply_actor_motion(p2_body, p2_visual, move_dir, p2_dash_dir, p2_dash_timer, PLAYER_SPEED, delta)
\telse:
\t\t# Smart AI co-op helper: defend Blue goal if ball is on left half, else attack Red goal
\t\tvar ball_xz := Vector3(ball_node.position.x, 0.0, ball_node.position.z)
\t\tvar p2_xz := Vector3(p2_body.position.x, 0.0, p2_body.position.z)
\t\tvar red_goal := Vector3(PITCH_HALF_X, 0.0, 0.0)
\t\tvar blue_goal := Vector3(-PITCH_HALF_X, 0.0, 0.0)

\t\tvar target: Vector3
\t\tif ball_xz.x < -2.0:
\t\t\tvar clear_dir := (red_goal - ball_xz).normalized()
\t\t\ttarget = ball_xz - clear_dir * 1.15
\t\t\tif p2_xz.x > ball_xz.x:
\t\t\t\ttarget = (ball_xz + blue_goal) * 0.5
\t\telse:
\t\t\tvar attack_dir := (red_goal - ball_xz).normalized()
\t\t\ttarget = ball_xz - attack_dir * 1.45
\t\t\t# Keep spacing from P1 so cow flanks nicely
\t\t\tif p1_body.position.distance_to(ball_xz) < 2.6:
\t\t\t\ttarget.z = clampf(target.z + (-2.4 if ball_xz.z > 0.0 else 2.4), -PITCH_HALF_Z + 1.2, PITCH_HALF_Z - 1.2)

\t\tvar to_target := target - p2_xz
\t\tif to_target.length() > 0.35:
\t\t\tmove_dir = to_target.normalized()

\t\tvar to_ball := ball_xz - p2_xz
\t\tif to_ball.length() < KICK_RANGE and p2_dash_cd <= 0.0 and to_ball.x > -0.2:
\t\t\tp2_dash_dir = (red_goal - ball_xz).normalized()
\t\t\tp2_dash_timer = 0.19
\t\t\tp2_dash_cd = 1.15
\t\t\t_trigger_dash_kick(p2_body, p2_visual, p2_dash_dir, true)

\t\tp2_dash_timer = _apply_actor_motion(p2_body, p2_visual, move_dir, p2_dash_dir, p2_dash_timer, PLAYER_SPEED * 0.82, delta)


func _step_rival(delta: float) -> void:
\trival_dash_cd = maxf(rival_dash_cd - delta, 0.0)
\tvar ball_xz := Vector3(ball_node.position.x, 0.0, ball_node.position.z)
\tvar rival_xz := Vector3(rival_body.position.x, 0.0, rival_body.position.z)
\tvar blue_goal := Vector3(-PITCH_HALF_X, 0.0, 0.0)

\tvar attack_dir := (blue_goal - ball_xz).normalized()
\tvar approach_target := ball_xz - attack_dir * 1.25
\tif rival_xz.x < ball_xz.x - 0.5:
\t\tapproach_target.z = clampf(ball_xz.z + (2.6 if rival_xz.z >= ball_xz.z else -2.6), -PITCH_HALF_Z + 1.1, PITCH_HALF_Z - 1.1)

\tvar to_target := approach_target - rival_xz
\tvar move_dir := to_target.normalized() if to_target.length() > 0.3 else Vector3.ZERO

\tvar to_ball := ball_xz - rival_xz
\tif to_ball.length() < KICK_RANGE and rival_dash_cd <= 0.0 and to_ball.x < 0.35:
\t\trival_dash_dir = attack_dir
\t\trival_dash_timer = 0.20
\t\trival_dash_cd = 1.25
\t\t_trigger_dash_kick(rival_body, rival_visual, rival_dash_dir, false)

\trival_dash_timer = _apply_actor_motion(rival_body, rival_visual, move_dir, rival_dash_dir, rival_dash_timer, PLAYER_SPEED * 0.84, delta)


func _apply_actor_motion(body: CharacterBody3D, visual: Node3D, move_dir: Vector3, dash_dir: Vector3, dash_timer: float, base_speed: float, delta: float) -> float:
\tvar next_dash := maxf(dash_timer - delta, 0.0)
\tif next_dash > 0.0:
\t\tbody.velocity.x = dash_dir.x * DASH_SPEED
\t\tbody.velocity.z = dash_dir.z * DASH_SPEED
\t\tvar target_yaw := atan2(-dash_dir.x, -dash_dir.z)
\t\tbody.rotation.y = lerp_angle(body.rotation.y, target_yaw, minf(1.0, delta * 18.0))
\telif move_dir.length_squared() > 0.01:
\t\tvar norm := move_dir.normalized()
\t\tbody.velocity.x = norm.x * base_speed
\t\tbody.velocity.z = norm.z * base_speed
\t\tvar target_yaw := atan2(-norm.x, -norm.z)
\t\tbody.rotation.y = lerp_angle(body.rotation.y, target_yaw, minf(1.0, delta * 12.0))
\t\t_play_clip_safe(visual, "walk")
\telse:
\t\tbody.velocity.x = move_toward(body.velocity.x, 0.0, 28.0 * delta)
\t\tbody.velocity.z = move_toward(body.velocity.z, 0.0, 28.0 * delta)
\t\t_play_clip_safe(visual, "idle")

\tif not body.is_on_floor():
\t\tbody.velocity.y -= GRAVITY * delta
\telif body.velocity.y < 0.0:
\t\tbody.velocity.y = 0.0

\tbody.move_and_slide()
\tbody.position.x = clampf(body.position.x, -PITCH_HALF_X + 0.55, PITCH_HALF_X - 0.55)
\tbody.position.z = clampf(body.position.z, -PITCH_HALF_Z + 0.55, PITCH_HALF_Z - 0.55)

\t# Bounce player if touching a mushroom bumper
\tfor b_item in bumpers:
\t\tvar b_pos: Vector3 = b_item["pos"]
\t\tvar d_vec := Vector2(body.position.x - b_pos.x, body.position.z - b_pos.z)
\t\tvar min_d := BUMPER_RADIUS + 0.48
\t\tif d_vec.length() < min_d and d_vec.length() > 0.001:
\t\t\tvar n := d_vec.normalized()
\t\t\tbody.position.x = b_pos.x + n.x * min_d
\t\t\tbody.position.z = b_pos.z + n.y * min_d
\t\t\tbody.velocity.y = 8.4
\t\t\t_squash_safe(b_item["visual"], Vector3(1.25, 0.72, 1.25), 0.18)
\t\t\t_play_clip_safe(visual, "jump")
\t\t\t_play_sfx_safe("jump")

\treturn next_dash


func _trigger_dash_kick(body: CharacterBody3D, visual: Node3D, dash_dir: Vector3, is_human_team: bool) -> void:
\t_play_clip_safe(visual, "jump")
\t_squash_safe(visual, Vector3(0.85, 1.22, 0.85), 0.16)
\t_impulse_wiggle_safe(visual, dash_dir, 1.4)
\t_play_sfx_safe("jump")

\tvar to_ball := ball_node.position - body.position
\tvar flat_dist := Vector2(to_ball.x, to_ball.z).length()
\tif flat_dist <= KICK_RANGE and ball_node.position.y <= 3.2:
\t\tvar kick_vec := Vector3(to_ball.x, 0.0, to_ball.z)
\t\tif kick_vec.length_squared() < 0.01:
\t\t\tkick_vec = dash_dir
\t\tkick_vec = (kick_vec.normalized() * 0.65 + dash_dir * 0.35).normalized()
\t\tball_vel = Vector3(kick_vec.x * 18.8, 9.6, kick_vec.z * 18.8)

\t\t_squash_safe(ball_node, Vector3(1.38, 0.68, 1.38), 0.2)
\t\t_flash_safe(ball_node, Color(1.0, 0.92, 0.28), 0.14)
\t\t_hitstop_safe(0.045)
\t\t_trauma_safe(0.34)
\t\t_play_sfx_safe("stomp")
\t\tvar now_ms := Time.get_ticks_msec()
\t\tif now_ms - last_kick_popup_ms > 450:
\t\t\tlast_kick_popup_ms = now_ms
\t\t\tvar lbl_text := "MEGA KICK!" if is_human_team else "DINO STRIKE!"
\t\t\tvar lbl_col := Color(1.0, 0.9, 0.2) if is_human_team else Color(1.0, 0.42, 0.32)
\t\t\t_spawn_popup_safe(ball_node.position + Vector3(0.0, 1.3, 0.0), lbl_text, lbl_col)


func _step_ball(delta: float, check_goals: bool) -> void:
\t# Gravity & arc integration
\tball_vel.y -= BALL_GRAVITY * delta
\tball_node.position += ball_vel * delta

\t# Floor bounce (pitch top at y = 0.0)
\tif ball_node.position.y <= BALL_RADIUS:
\t\tball_node.position.y = BALL_RADIUS
\t\tif ball_vel.y < -2.2:
\t\t\tvar impact_ratio := clampf(absf(ball_vel.y) / 14.0, 0.12, 0.42)
\t\t\tball_vel.y = -ball_vel.y * 0.78
\t\t\t_squash_safe(ball_node, Vector3(1.0 + impact_ratio, 1.0 - impact_ratio * 0.75, 1.0 + impact_ratio), 0.16)
\t\t\t_play_sfx_safe("putt")
\t\telse:
\t\t\tball_vel.y = 0.0

\t# Horizontal damping
\tvar damp := pow(0.988, delta * 60.0) if ball_node.position.y <= BALL_RADIUS + 0.08 else pow(0.996, delta * 60.0)
\tball_vel.x *= damp
\tball_vel.z *= damp

\t# Visual ball roll
\tif ball_spin_node != null:
\t\tball_spin_node.rotate_x(ball_vel.z * delta / BALL_RADIUS)
\t\tball_spin_node.rotate_z(-ball_vel.x * delta / BALL_RADIUS)

\t# Actor dribble collisions
\tvar actors: Array[CharacterBody3D] = [p1_body, p2_body, rival_body]
\tfor body in actors:
\t\tif body == null:
\t\t\tcontinue
\t\tvar dx: float = ball_node.position.x - body.position.x
\t\tvar dz: float = ball_node.position.z - body.position.z
\t\tvar flat_d: float = Vector2(dx, dz).length()
\t\tvar min_dist: float = BALL_RADIUS + 0.56
\t\tif flat_d < min_dist and ball_node.position.y < 2.3:
\t\t\tvar nx: float = dx / maxf(flat_d, 0.01)
\t\t\tvar nz: float = dz / maxf(flat_d, 0.01)
\t\t\tball_node.position.x = body.position.x + nx * min_dist
\t\t\tball_node.position.z = body.position.z + nz * min_dist
\t\t\tvar push_speed: float = maxf(10.8, Vector2(body.velocity.x, body.velocity.z).length() * 1.45)
\t\t\tball_vel.x = nx * push_speed
\t\t\tball_vel.z = nz * push_speed
\t\t\tball_vel.y = maxf(ball_vel.y, 4.8)
\t\t\t_squash_safe(ball_node, Vector3(0.84, 1.24, 0.84), 0.14)
\t\t\t_play_sfx_safe("putt")

\t# Bouncy mushroom bumper collisions
\tfor b_item in bumpers:
\t\tvar b_pos: Vector3 = b_item["pos"]
\t\tvar dx := ball_node.position.x - b_pos.x
\t\tvar dz := ball_node.position.z - b_pos.z
\t\tvar flat_d := Vector2(dx, dz).length()
\t\tvar min_d := BALL_RADIUS + BUMPER_RADIUS
\t\tif flat_d < min_d and ball_node.position.y < 2.4:
\t\t\tvar nx := dx / maxf(flat_d, 0.01)
\t\t\tvar nz := dz / maxf(flat_d, 0.01)
\t\t\tball_node.position.x = b_pos.x + nx * min_d
\t\t\tball_node.position.z = b_pos.z + nz * min_d
\t\t\tvar horiz_speed := maxf(14.0, Vector2(ball_vel.x, ball_vel.z).length() * 1.18)
\t\t\tball_vel.x = nx * horiz_speed
\t\t\tball_vel.z = nz * horiz_speed
\t\t\tball_vel.y = maxf(ball_vel.y, 9.2)
\t\t\t_squash_safe(b_item["visual"], Vector3(1.36, 0.64, 1.36), 0.22)
\t\t\t_squash_safe(ball_node, Vector3(0.76, 1.32, 0.76), 0.18)
\t\t\t_hitstop_safe(0.035)
\t\t\t_trauma_safe(0.28)
\t\t\t_play_sfx_safe("jump")
\t\t\tvar now_ms := Time.get_ticks_msec()
\t\t\tif now_ms - last_bumper_ms > 350:
\t\t\t\tlast_bumper_ms = now_ms
\t\t\t\t_spawn_popup_safe(b_pos + Vector3(0.0, 1.55, 0.0), "BOING!", Color(0.98, 0.45, 0.96))

\t# North / South wall bounces
\tvar max_z := PITCH_HALF_Z - BALL_RADIUS
\tif ball_node.position.z < -max_z:
\t\tball_node.position.z = -max_z
\t\tball_vel.z = absf(ball_vel.z) * 0.86
\t\t_squash_safe(ball_node, Vector3(1.16, 1.12, 0.78), 0.12)
\t\t_play_sfx_safe("bank")
\telif ball_node.position.z > max_z:
\t\tball_node.position.z = max_z
\t\tball_vel.z = -absf(ball_vel.z) * 0.86
\t\t_squash_safe(ball_node, Vector3(1.16, 1.12, 0.78), 0.12)
\t\t_play_sfx_safe("bank")

\t# West / East wall & goal mouth logic
\tvar in_goal_mouth := absf(ball_node.position.z) < (GOAL_HALF_Z - 0.18) and ball_node.position.y < GOAL_HEIGHT
\tvar max_x := PITCH_HALF_X - BALL_RADIUS
\tif not in_goal_mouth:
\t\tif ball_node.position.x < -max_x:
\t\t\tball_node.position.x = -max_x
\t\t\tball_vel.x = absf(ball_vel.x) * 0.86
\t\t\t_squash_safe(ball_node, Vector3(0.78, 1.12, 1.16), 0.12)
\t\t\t_play_sfx_safe("bank")
\t\telif ball_node.position.x > max_x:
\t\t\tball_node.position.x = max_x
\t\t\tball_vel.x = -absf(ball_vel.x) * 0.86
\t\t\t_squash_safe(ball_node, Vector3(0.78, 1.12, 1.16), 0.12)
\t\t\t_play_sfx_safe("bank")
\telse:
\t\t# Clamp inside goal backstop pocket
\t\tvar pocket_x := PITCH_HALF_X + GOAL_DEPTH - BALL_RADIUS * 0.55
\t\tball_node.position.x = clampf(ball_node.position.x, -pocket_x, pocket_x)
\t\tif check_goals:
\t\t\tif ball_node.position.x > PITCH_HALF_X + 0.15:
\t\t\t\t_score_goal(true)
\t\t\telif ball_node.position.x < -(PITCH_HALF_X + 0.15):
\t\t\t\t_score_goal(false)


func _score_goal(blue_scored: bool) -> void:
\tgoal_reset_timer = 1.35
\tball_vel *= 0.25
\t_hitstop_safe(0.065)
\t_trauma_safe(0.62)
\tif blue_scored:
\t\tblue_goals += 1
\t\t_update_hud()
\t\t_play_sfx_safe("victory")
\t\t_play_voice_safe("race_win_player.ogg")
\t\t_play_clip_safe(p1_visual, "wave")
\t\t_play_clip_safe(p2_visual, "wave")
\t\t_spawn_popup_safe(ball_node.position + Vector3(0.0, 1.8, 0.0), "BLUE GOAL!", Color(0.22, 0.78, 0.98))
\telse:
\t\tred_goals += 1
\t\t_update_hud()
\t\t_play_sfx_safe("bump")
\t\t_play_clip_safe(rival_visual, "wave")
\t\t_spawn_popup_safe(ball_node.position + Vector3(0.0, 1.8, 0.0), "DINO GOAL!", Color(0.98, 0.36, 0.36))


func _play_sfx_safe(kind: String) -> void:
\tif sfx != null and sfx.has_method("play_sfx"):
\t\tsfx.play_sfx(kind)


func _play_clip_safe(entity: Node3D, clip_name: String) -> void:
\tif batch7 != null and is_instance_valid(entity) and batch7.has_method("play_clip"):
\t\tbatch7.play_clip(entity, clip_name, 0.14)


func _play_voice_safe(clip_filename: String) -> void:
\tif batch7 != null and batch7.has_method("play_voice"):
\t\tbatch7.play_voice(clip_filename)


func _squash_safe(node: Node3D, scale_vec: Vector3, dur: float) -> void:
\tif juicee != null and is_instance_valid(node) and juicee.has_method("squash_stretch"):
\t\tjuicee.squash_stretch(node, scale_vec, dur)


func _hitstop_safe(dur: float) -> void:
\tif juicee != null and juicee.has_method("hitstop"):
\t\tjuicee.hitstop(dur)


func _trauma_safe(amount: float) -> void:
\tif juicee != null and juicee.has_method("add_trauma"):
\t\tjuicee.add_trauma(amount)


func _spawn_popup_safe(world_pos: Vector3, text: String, color: Color) -> void:
\tif juicee != null and juicee.has_method("spawn_popup"):
\t\tjuicee.spawn_popup(self, world_pos, text, color)


func _flash_safe(node: Node3D, color: Color, dur: float) -> void:
\tif juicee != null and is_instance_valid(node) and juicee.has_method("flash_node"):
\t\tjuicee.flash_node(node, color, dur)


func _impulse_wiggle_safe(entity: Node3D, dir: Vector3, strength: float) -> void:
\tif not is_instance_valid(entity):
\t\treturn
\tif entity.has_meta("wiggle"):
\t\tvar w = entity.get_meta("wiggle")
\t\tif is_instance_valid(w) and w.has_method("impulse"):
\t\t\tw.impulse(dir, strength)
`;

  return { mainGd };
}
