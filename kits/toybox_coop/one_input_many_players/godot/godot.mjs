// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Flagship #3: one_input_many_players ("Four-Button Barnyard Bonanza")
 * Godot 4.4.1 3D Generator (MIT License — Clean-Room Implementation)
 */

const DEFAULT_CONTESTANTS = [
  { name: 'Koala', glb: 'anim_koala_cute.glb', color: '#38bdf8', keyLabel: 'SPACE' },
  { name: 'Penguin', glb: 'anim_penguin_waddle.glb', color: '#f472b6', keyLabel: 'ENTER' },
  { name: 'Red Panda', glb: 'anim_red_panda.glb', color: '#facc15', keyLabel: 'Q' },
  { name: 'Rain Frog', glb: 'anim_rain_frog.glb', color: '#4ade80', keyLabel: 'P' },
];

function sanitizeGdString(value, fallback) {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback;
  return raw.replace(/\\/g, '/').replace(/"/g, "'").replace(/\r?\n/g, ' ');
}

export function buildGodot(recipe = {}) {
  const title = sanitizeGdString(recipe?.title, 'Four-Button Barnyard Bonanza');
  const stageColor = sanitizeGdString(recipe?.theme?.ground || recipe?.theme?.arena, '#22a35a');
  const accentColor = sanitizeGdString(recipe?.theme?.accent, '#facc15');
  const skyColor = sanitizeGdString(recipe?.theme?.sky, '#38bdf8');

  const contestants = DEFAULT_CONTESTANTS.map((def, idx) => {
    const custom = Array.isArray(recipe?.contestants) ? recipe.contestants[idx] : null;
    return {
      name: sanitizeGdString(custom?.name, def.name),
      glb: def.glb,
      color: sanitizeGdString(custom?.color, def.color),
      keyLabel: def.keyLabel,
    };
  });

  const critterEntriesGd = contestants
    .map(
      (c, i) =>
        `\t\t{"name": "${c.name}", "glb": "res://assets/${c.glb}", "color": Color("${c.color}"), "key": "${c.keyLabel}", "slot": ${i}}`
    )
    .join(',\n');

  const mainGd = `extends Node3D
## Wishsmith Arcade — Four-Button Barnyard Bonanza (Godot 4.4.1 3D)
## MIT License — One-Button 4P Party Medley with Energetic AI Takeover & Juicee/Batch7 Bridges

const STAGE_RADIUS := 6.2
const ROUND_DURATION := 14.0
const PODIUM_DURATION := 5.0
const AI_IDLE_TAKEOVER_S := 6.5

const ROUND_NAMES := [
\t"Round 1/3: Sweeper Beam Jump",
\t"Round 2/3: Bumper Hop Sumo",
\t"Round 3/3: Balloon Pop Bonanza",
\t"Winner Podium Celebration"
]

const ROUND_HINTS := [
\t"Press your button to JUMP over the spinning sweeper beam!",
\t"Press your button to HOP-SLAM rivals off the circular stage!",
\t"Press your button to SUPER-LEAP and pop floating party balloons!",
\t"Celebrate on the podium! Press R anytime for a fresh medley."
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
\t_rng.randomize()
\t_load_bridges()
\t_setup_environment()
\t_build_stage()
\t_load_stage_props()
\t_spawn_players()
\t_build_sweeper()
\t_build_hud()
\t_start_round(0)
\tif batch7 != null and batch7.has_method("play_voice"):
\t\tbatch7.play_voice("guide_party_start.ogg")


func _load_bridges() -> void:
\tif FileAccess.file_exists("res://scripts/sfxr.gd"):
\t\tvar sfx_res = load("res://scripts/sfxr.gd")
\t\tif sfx_res is Script:
\t\t\tsfx = sfx_res.new()
\t\t\tif sfx != null:
\t\t\t\tsfx.name = "Sfxr"
\t\t\t\tadd_child(sfx)

\tif FileAccess.file_exists("res://scripts/juicee_bridge.gd"):
\t\tvar juicee_res = load("res://scripts/juicee_bridge.gd")
\t\tif juicee_res is Script:
\t\t\tjuicee = juicee_res.new()
\t\t\tif juicee != null:
\t\t\t\tjuicee.name = "JuiceeBridge"
\t\t\t\tadd_child(juicee)

\tif FileAccess.file_exists("res://scripts/batch7_animator.gd"):
\t\tvar b7_res = load("res://scripts/batch7_animator.gd")
\t\tif b7_res is Script:
\t\t\tbatch7 = b7_res.new()
\t\t\tif batch7 != null:
\t\t\t\tbatch7.name = "Batch7Animator"
\t\t\t\tadd_child(batch7)


func _setup_environment() -> void:
\tvar env := Environment.new()
\tenv.background_mode = Environment.BG_SKY
\tvar sky := Sky.new()
\tvar sky_mat := ProceduralSkyMaterial.new()
\tsky_mat.sky_top_color = Color("${skyColor}").darkened(0.25)
\tsky_mat.sky_horizon_color = Color("${skyColor}").lightened(0.28)
\tsky_mat.ground_bottom_color = Color(0.14, 0.22, 0.16)
\tsky_mat.ground_horizon_color = Color(0.45, 0.68, 0.42)
\tsky.sky_material = sky_mat
\tenv.sky = sky
\tenv.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
\tenv.ambient_light_energy = 0.72

\tvar we := WorldEnvironment.new()
\twe.name = "WorldEnvironment"
\twe.environment = env
\tadd_child(we)

\tvar sun := DirectionalLight3D.new()
\tsun.name = "SunLight"
\tsun.rotation_degrees = Vector3(-48.0, 28.0, 0.0)
\tsun.light_energy = 1.25
\tsun.shadow_enabled = true
\tadd_child(sun)

\t_cam = Camera3D.new()
\t_cam.name = "MainCamera"
\t_cam.position = Vector3(0.0, 9.2, 11.4)
\t_cam.current = true
\tadd_child(_cam)
\t_cam.look_at(Vector3(0.0, 0.75, 0.0), Vector3.UP)

\tif juicee != null and juicee.has_method("attach_camera"):
\t\tjuicee.attach_camera(_cam)


func _build_stage() -> void:
\tvar stage := StaticBody3D.new()
\tstage.name = "PartyStage"
\tstage.position = Vector3(0.0, -0.4, 0.0)

\tvar stage_mesh_inst := MeshInstance3D.new()
\tstage_mesh_inst.name = "StageMesh"
\tvar cyl := CylinderMesh.new()
\tcyl.top_radius = STAGE_RADIUS
\tcyl.bottom_radius = STAGE_RADIUS + 0.35
\tcyl.height = 0.8
\tcyl.radial_segments = 48
\tvar stage_mat := StandardMaterial3D.new()
\tstage_mat.albedo_color = Color("${stageColor}")
\tstage_mat.roughness = 0.78
\tcyl.material = stage_mat
\tstage_mesh_inst.mesh = cyl
\tstage.add_child(stage_mesh_inst)

\tvar stage_col := CollisionShape3D.new()
\tstage_col.name = "StageCollision"
\tvar cyl_shape := CylinderShape3D.new()
\tcyl_shape.radius = STAGE_RADIUS
\tcyl_shape.height = 0.8
\tstage_col.shape = cyl_shape
\tstage.add_child(stage_col)
\tadd_child(stage)

\t# Visual rim & center medallion
\tvar stage_rim := MeshInstance3D.new()
\tstage_rim.name = "StageRim"
\tstage_rim.set_meta("allow_buried", true)
\tvar torus := TorusMesh.new()
\ttorus.inner_radius = STAGE_RADIUS - 0.16
\ttorus.outer_radius = STAGE_RADIUS + 0.08
\ttorus.rings = 48
\tvar rim_mat := StandardMaterial3D.new()
\trim_mat.albedo_color = Color("${accentColor}")
\trim_mat.roughness = 0.35
\ttorus.material = rim_mat
\tstage_rim.mesh = torus
\tstage_rim.position = Vector3(0.0, 0.02, 0.0)
\tadd_child(stage_rim)

\tvar center_disc := MeshInstance3D.new()
\tcenter_disc.name = "CenterMedallion"
\tvar disc_mesh := CylinderMesh.new()
\tdisc_mesh.top_radius = 1.65
\tdisc_mesh.bottom_radius = 1.65
\tdisc_mesh.height = 0.03
\tvar disc_mat := StandardMaterial3D.new()
\tdisc_mat.albedo_color = Color(0.95, 0.82, 0.32)
\tdisc_mat.roughness = 0.5
\tdisc_mesh.material = disc_mat
\tcenter_disc.mesh = disc_mesh
\tcenter_disc.position = Vector3(0.0, 0.015, 0.0)
\tadd_child(center_disc)


func _load_stage_props() -> void:
\t# Grounded side plinths for cannons and rear plinth for winner podium
\tvar prop_specs := [
\t\t{"path": "res://assets/party_cannon_confetti.glb", "pos": Vector3(-6.9, 0.0, -3.4), "rot_y": 0.65, "scale": 1.15, "name": "CannonLeft"},
\t\t{"path": "res://assets/party_cannon_confetti.glb", "pos": Vector3(6.9, 0.0, -3.4), "rot_y": -0.65, "scale": 1.15, "name": "CannonRight"},
\t\t{"path": "res://assets/party_podium_winners.glb", "pos": Vector3(0.0, 0.0, -7.1), "rot_y": 0.0, "scale": 1.2, "name": "WinnerPodium"},
\t]
\tfor spec in prop_specs:
\t\tvar p_pos: Vector3 = spec["pos"] as Vector3
\t\t_create_grounded_plinth(String(spec["name"]) + "Plinth", Vector3(p_pos.x, -0.2, p_pos.z), Vector3(2.4, 0.4, 2.4))
\t\tvar prop_node: Node3D = _smart_load(self, String(spec["path"]), p_pos, float(spec["scale"]), Color("${accentColor}"))
\t\tif prop_node != null:
\t\t\tprop_node.name = String(spec["name"])
\t\t\tprop_node.rotation.y = float(spec["rot_y"])
\t\t\t_sanitize_loaded_physics(prop_node, false)


func _create_grounded_plinth(plinth_name: String, pos: Vector3, sz: Vector3) -> void:
\tvar sb := StaticBody3D.new()
\tsb.name = plinth_name
\tsb.position = pos
\tvar mi := MeshInstance3D.new()
\tvar bm := BoxMesh.new()
\tbm.size = sz
\tvar mat := StandardMaterial3D.new()
\tmat.albedo_color = Color(0.24, 0.28, 0.36)
\tmat.roughness = 0.85
\tbm.material = mat
\tmi.mesh = bm
\tsb.add_child(mi)
\tvar cs := CollisionShape3D.new()
\tvar bshape := BoxShape3D.new()
\tbshape.size = sz
\tcs.shape = bshape
\tsb.add_child(cs)
\tadd_child(sb)


func _spawn_players() -> void:
\tvar defs := [
${critterEntriesGd}
\t]
\tvar start_angles := [0.0, PI * 0.5, PI, PI * 1.5]
\tfor i in range(defs.size()):
\t\tvar d: Dictionary = defs[i]
\t\tvar col_val: Color = d["color"] as Color
\t\tvar ang: float = float(start_angles[i])
\t\tvar start_pos := Vector3(cos(ang) * 3.5, 0.0, sin(ang) * 3.5)

\t\tvar body := CharacterBody3D.new()
\t\tbody.name = "Player%d" % i
\t\tbody.position = start_pos

\t\tvar cs := CollisionShape3D.new()
\t\tcs.name = "PlayerCollision"
\t\tvar cap := CapsuleShape3D.new()
\t\tcap.radius = 0.36
\t\tcap.height = 1.15
\t\tcs.shape = cap
\t\tcs.position = Vector3(0.0, 0.575, 0.0)
\t\tbody.add_child(cs)

\t\tvar pivot := Node3D.new()
\t\tpivot.name = "VisualPivot"
\t\tbody.add_child(pivot)

\t\tvar entity: Node3D = _smart_load(pivot, String(d["glb"]), Vector3.ZERO, 1.0, col_val)
\t\tif entity != null:
\t\t\t_sanitize_loaded_physics(entity, true)

\t\t# Player floor ring & aim arrow
\t\tvar ring := MeshInstance3D.new()
\t\tring.name = "PlayerRing"
\t\tvar ring_mesh := TorusMesh.new()
\t\tring_mesh.inner_radius = 0.44
\t\tring_mesh.outer_radius = 0.56
\t\tring_mesh.rings = 20
\t\tvar ring_mat := StandardMaterial3D.new()
\t\tring_mat.albedo_color = col_val
\t\tring_mat.emission_enabled = true
\t\tring_mat.emission = col_val * 0.45
\t\tring_mesh.material = ring_mat
\t\tring.mesh = ring_mesh
\t\tring.position = Vector3(0.0, 0.04, 0.0)
\t\tbody.add_child(ring)

\t\tvar arrow := MeshInstance3D.new()
\t\tarrow.name = "AimArrow"
\t\tvar prism := PrismMesh.new()
\t\tprism.size = Vector3(0.28, 0.28, 0.08)
\t\tvar arrow_mat := StandardMaterial3D.new()
\t\tarrow_mat.albedo_color = col_val.lightened(0.2)
\t\tarrow_mat.emission_enabled = true
\t\tarrow_mat.emission = col_val * 0.5
\t\tprism.material = arrow_mat
\t\tarrow.mesh = prism
\t\tarrow.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
\t\tarrow.position = Vector3(0.0, 0.08, 0.72)
\t\tpivot.add_child(arrow)

\t\tvar tag := Label3D.new()
\t\ttag.name = "NameTag"
\t\ttag.text = "P%d %s" % [i + 1, String(d["name"])]
\t\ttag.modulate = col_val.lightened(0.25)
\t\ttag.outline_modulate = Color(0.06, 0.08, 0.14, 0.95)
\t\ttag.outline_size = 8
\t\ttag.font_size = 34
\t\ttag.pixel_size = 0.011
\t\ttag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
\t\ttag.position = Vector3(0.0, 1.85, 0.0)
\t\tbody.add_child(tag)

\t\tadd_child(body)
\t\t_players.append({
\t\t\t"slot": i,
\t\t\t"name": String(d["name"]),
\t\t\t"key": String(d["key"]),
\t\t\t"color": col_val,
\t\t\t"body": body,
\t\t\t"pivot": pivot,
\t\t\t"entity": entity,
\t\t\t"tag": tag,
\t\t\t"score": 0,
\t\t\t"human": false,
\t\t\t"last_input_s": -99.0,
\t\t\t"orbit_angle": ang,
\t\t\t"aim_angle": ang + PI * 0.5,
\t\t\t"dash_cd": 0.0,
\t\t\t"dash_timer": 0.0,
\t\t\t"invuln_timer": 0.0,
\t\t\t"ai_cd": 0.35 + float(i) * 0.18,
\t\t\t"ring_out_timer": 0.0,
\t\t\t"last_hitter": -1,
\t\t\t"beam_cleared": false
\t\t})


func _build_sweeper() -> void:
\t_sweeper_pivot = Node3D.new()
\t_sweeper_pivot.name = "SweeperPivot"
\tadd_child(_sweeper_pivot)

\tvar hub := MeshInstance3D.new()
\thub.name = "SweeperHub"
\tvar hub_mesh := CylinderMesh.new()
\thub_mesh.top_radius = 0.55
\thub_mesh.bottom_radius = 0.72
\thub_mesh.height = 0.9
\tvar hub_mat := StandardMaterial3D.new()
\thub_mat.albedo_color = Color(0.95, 0.35, 0.25)
\thub_mat.roughness = 0.4
\thub_mesh.material = hub_mat
\thub.mesh = hub_mesh
\thub.position = Vector3(0.0, 0.45, 0.0)
\t_sweeper_pivot.add_child(hub)

\t_sweeper_beam = MeshInstance3D.new()
\t_sweeper_beam.name = "SweeperBeam"
\t_sweeper_beam.set_meta("allow_float", true)
\tvar beam_mesh := CylinderMesh.new()
\tbeam_mesh.top_radius = 0.18
\tbeam_mesh.bottom_radius = 0.18
\tbeam_mesh.height = 5.6
\tvar beam_mat := StandardMaterial3D.new()
\tbeam_mat.albedo_color = Color(1.0, 0.22, 0.28)
\tbeam_mat.emission_enabled = true
\tbeam_mat.emission = Color(1.0, 0.35, 0.12)
\tbeam_mat.emission_energy_multiplier = 0.9
\tbeam_mesh.material = beam_mat
\t_sweeper_beam.mesh = beam_mesh
\t_sweeper_beam.rotation_degrees = Vector3(0.0, 0.0, 90.0)
\t_sweeper_beam.position = Vector3(2.95, 0.42, 0.0)
\t_sweeper_pivot.add_child(_sweeper_beam)


func _build_hud() -> void:
\tvar cl := CanvasLayer.new()
\tcl.name = "HudLayer"
\tadd_child(cl)

\t_hud_title = Label.new()
\t_hud_title.name = "HudTitle"
\t_hud_title.position = Vector2(20.0, 14.0)
\t_hud_title.add_theme_font_size_override("font_size", 22)
\t_hud_title.add_theme_color_override("font_color", Color(1.0, 0.94, 0.45))
\t_hud_title.add_theme_color_override("font_outline_color", Color(0.05, 0.07, 0.12))
\t_hud_title.add_theme_constant_override("outline_size", 5)
\tcl.add_child(_hud_title)

\t_hud_scores = Label.new()
\t_hud_scores.name = "HudScores"
\t_hud_scores.position = Vector2(20.0, 56.0)
\t_hud_scores.add_theme_font_size_override("font_size", 18)
\t_hud_scores.add_theme_color_override("font_color", Color(0.95, 0.98, 1.0))
\t_hud_scores.add_theme_color_override("font_outline_color", Color(0.05, 0.07, 0.12))
\t_hud_scores.add_theme_constant_override("outline_size", 4)
\tcl.add_child(_hud_scores)

\t_hud_hint = Label.new()
\t_hud_hint.name = "HudHint"
\t_hud_hint.position = Vector2(20.0, 682.0)
\t_hud_hint.add_theme_font_size_override("font_size", 16)
\t_hud_hint.add_theme_color_override("font_color", Color(0.82, 0.95, 1.0))
\t_hud_hint.add_theme_color_override("font_outline_color", Color(0.05, 0.07, 0.12))
\t_hud_hint.add_theme_constant_override("outline_size", 4)
\tcl.add_child(_hud_hint)


func _unhandled_input(event: InputEvent) -> void:
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar ke := event as InputEventKey
\t\tif ke.keycode == KEY_SPACE:
\t\t\t_on_player_button(0, true)
\t\telif ke.keycode == KEY_ENTER or ke.keycode == KEY_KP_ENTER:
\t\t\t_on_player_button(1, true)
\t\telif ke.keycode == KEY_Q:
\t\t\t_on_player_button(2, true)
\t\telif ke.keycode == KEY_P:
\t\t\t_on_player_button(3, true)
\t\telif ke.keycode == KEY_R:
\t\t\t_restart_medley()
\telif event is InputEventJoypadButton and event.pressed:
\t\tvar jb := event as InputEventJoypadButton
\t\tif jb.device >= 0 and jb.device < 4:
\t\t\t_on_player_button(jb.device, true)


func _restart_medley() -> void:
\tfor p in _players:
\t\tp["score"] = 0
\t_start_round(0)
\tif batch7 != null and batch7.has_method("play_voice"):
\t\tbatch7.play_voice("guide_party_start.ogg")


func _start_round(idx: int) -> void:
\t_round_idx = idx
\t_round_timer = PODIUM_DURATION if idx == 3 else ROUND_DURATION
\t_clear_balloons()

\tif _sweeper_pivot != null:
\t\t_sweeper_pivot.visible = (idx == 0)
\t_sweeper_angle = 0.0
\t_sweeper_dir = 1.0

\tvar start_angles := [0.0, PI * 0.5, PI, PI * 1.5]
\tfor i in range(_players.size()):
\t\tvar p: Dictionary = _players[i]
\t\tvar body := p["body"] as CharacterBody3D
\t\tvar entity: Node3D = p["entity"] as Node3D
\t\tvar ang: float = float(start_angles[i])
\t\tvar rad: float = 3.6 if idx == 0 else (2.7 if idx == 1 else 3.1)
\t\tif idx == 3:
\t\t\trad = 2.6
\t\tbody.position = Vector3(cos(ang) * rad, 0.0, sin(ang) * rad)
\t\tbody.velocity = Vector3.ZERO
\t\tp["orbit_angle"] = ang
\t\tp["aim_angle"] = ang + PI * 0.5
\t\tp["dash_cd"] = 0.0
\t\tp["dash_timer"] = 0.0
\t\tp["invuln_timer"] = 0.0
\t\tp["ring_out_timer"] = 0.0
\t\tp["last_hitter"] = -1
\t\tp["beam_cleared"] = false
\t\tif entity != null and batch7 != null and batch7.has_method("play_clip"):
\t\t\tbatch7.play_clip(entity, "walk" if idx < 3 else "wave")

\tif idx == 2:
\t\tfor _b in range(8):
\t\t\t_spawn_balloon()

\tif idx == 3:
\t\t_enter_podium()
\telse:
\t\t_juice_popup(Vector3(0.0, 2.6, 0.0), String(ROUND_NAMES[idx]), Color(1.0, 0.92, 0.35))
\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\tsfx.play_sfx("victory" if idx == 0 else "coin")

\t_update_hud()


func _enter_podium() -> void:
\tvar best_idx: int = 0
\tvar best_score: int = -999
\tfor i in range(_players.size()):
\t\tvar sc: int = int(_players[i]["score"])
\t\tif sc > best_score:
\t\t\tbest_score = sc
\t\t\tbest_idx = i

\tvar podium_spots := [
\t\tVector3(0.0, 0.4, 0.0),
\t\tVector3(-2.4, 0.0, 1.3),
\t\tVector3(2.4, 0.0, 1.3),
\t\tVector3(0.0, 0.0, 2.6)
\t]
\tvar rank_slot: int = 1
\tfor i in range(_players.size()):
\t\tvar p: Dictionary = _players[i]
\t\tvar body := p["body"] as CharacterBody3D
\t\tvar pivot := p["pivot"] as Node3D
\t\tvar entity: Node3D = p["entity"] as Node3D
\t\tif i == best_idx:
\t\t\tbody.position = podium_spots[0]
\t\t\tpivot.rotation.y = 0.0
\t\telse:
\t\t\tbody.position = podium_spots[mini(rank_slot, podium_spots.size() - 1)]
\t\t\tpivot.rotation.y = 0.0
\t\t\trank_slot += 1
\t\tbody.velocity = Vector3.ZERO
\t\tif entity != null and batch7 != null and batch7.has_method("play_clip"):
\t\t\tbatch7.play_clip(entity, "wave" if i == best_idx else "idle")

\tvar win_p: Dictionary = _players[best_idx]
\t_juice_popup(Vector3(0.0, 2.8, 0.0), "WINNER: P%d %s!" % [best_idx + 1, String(win_p["name"])], win_p["color"] as Color)
\t_spawn_confetti_burst(Vector3(-6.2, 1.6, -3.0), 14)
\t_spawn_confetti_burst(Vector3(6.2, 1.6, -3.0), 14)
\tif sfx != null and sfx.has_method("play_sfx"):
\t\tsfx.play_sfx("victory")
\tif batch7 != null and batch7.has_method("play_voice"):
\t\tbatch7.play_voice("guide_party_win.ogg")


func _on_player_button(slot: int, is_human: bool) -> void:
\tif slot < 0 or slot >= _players.size():
\t\treturn
\tvar p: Dictionary = _players[slot]
\tif is_human:
\t\tp["human"] = true
\t\tp["last_input_s"] = _elapsed_s
\tif float(p["ring_out_timer"]) > 0.0 or _round_idx >= 3:
\t\treturn

\tvar body := p["body"] as CharacterBody3D
\tvar pivot := p["pivot"] as Node3D
\tvar entity: Node3D = p["entity"] as Node3D
\tvar col_val: Color = p["color"] as Color

\tif _round_idx == 0:
\t\t# Round 1: Jump over sweeper beam
\t\tif body.is_on_floor() or body.position.y <= 0.12:
\t\t\tbody.velocity.y = 9.6
\t\t\t_play_critter_action(entity, pivot, "jump", Vector3(0.76, 1.32, 0.76), Vector3.UP)
\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\tsfx.play_sfx("jump")
\t\telse:
\t\t\t# Mid-air double tuck for crisp feeling
\t\t\t_juice_squash(pivot, Vector3(0.84, 1.2, 0.84), 0.12)
\telif _round_idx == 1:
\t\t# Round 2: Bumper Hop-Slam along aim_angle
\t\tif float(p["dash_cd"]) <= 0.0:
\t\t\tvar ang: float = float(p["aim_angle"])
\t\t\tvar dir := Vector3(sin(ang), 0.0, cos(ang))
\t\t\tbody.velocity.x = dir.x * 10.2
\t\t\tbody.velocity.z = dir.z * 10.2
\t\t\tif body.is_on_floor() or body.position.y <= 0.15:
\t\t\t\tbody.velocity.y = 5.4
\t\t\tp["dash_cd"] = 0.55
\t\t\tp["dash_timer"] = 0.28
\t\t\t_play_critter_action(entity, pivot, "jump", Vector3(1.24, 0.80, 1.24), dir)
\t\t\t_juice_popup(body.global_position + Vector3(0.0, 1.4, 0.0), "HOP!", col_val)
\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\tsfx.play_sfx("stomp")
\telif _round_idx == 2:
\t\t# Round 3: Balloon Pop Super-Leap
\t\tif body.is_on_floor() or body.position.y <= 0.18:
\t\t\tvar ang: float = float(p["aim_angle"])
\t\t\tvar dir := Vector3(sin(ang), 0.0, cos(ang))
\t\t\tbody.velocity.x = dir.x * 6.5
\t\t\tbody.velocity.z = dir.z * 6.5
\t\t\tbody.velocity.y = 10.4
\t\t\t_play_critter_action(entity, pivot, "jump", Vector3(0.74, 1.35, 0.74), dir)
\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\tsfx.play_sfx("jump")


func _physics_process(delta: float) -> void:
\tvar dt: float = minf(delta, 0.05)
\t_elapsed_s += dt
\t_round_timer = maxf(0.0, _round_timer - dt)

\tif _round_timer <= 0.0:
\t\tif _round_idx < 3:
\t\t\t_start_round(_round_idx + 1)
\t\telse:
\t\t\t_restart_medley()
\t\treturn

\tfor p in _players:
\t\tif bool(p["human"]) and (_elapsed_s - float(p["last_input_s"])) > AI_IDLE_TAKEOVER_S:
\t\t\tp["human"] = false

\tif _round_idx == 0:
\t\t_step_round_sweeper(dt)
\telif _round_idx == 1:
\t\t_step_round_sumo(dt)
\telif _round_idx == 2:
\t\t_step_round_balloons(dt)
\telse:
\t\t_step_podium(dt)

\t_step_confetti(dt)
\t_update_hud()


func _step_round_sweeper(dt: float) -> void:
\tif _round_timer < ROUND_DURATION * 0.45:
\t\t_sweeper_dir = -1.0
\tvar speed: float = (2.25 + (ROUND_DURATION - _round_timer) * 0.11) * _sweeper_dir
\tvar prev_beam_ang: float = fposmod(_sweeper_angle, TAU)
\t_sweeper_angle += speed * dt
\tif _sweeper_pivot != null:
\t\t_sweeper_pivot.rotation.y = -_sweeper_angle

\tvar beam_ang: float = fposmod(_sweeper_angle, TAU)
\tfor p in _players:
\t\tvar body := p["body"] as CharacterBody3D
\t\tvar pivot := p["pivot"] as Node3D
\t\tvar entity: Node3D = p["entity"] as Node3D
\t\tp["invuln_timer"] = maxf(0.0, float(p["invuln_timer"]) - dt)

\t\tvar orb_speed: float = 0.55 if (int(p["slot"]) % 2 == 0) else -0.55
\t\tvar orbit_ang: float = float(p["orbit_angle"]) + orb_speed * dt
\t\tp["orbit_angle"] = orbit_ang
\t\tvar target_xz := Vector3(cos(orbit_ang) * 3.6, 0.0, sin(orbit_ang) * 3.6)
\t\tvar to_target := Vector2(target_xz.x - body.position.x, target_xz.z - body.position.z)
\t\tbody.velocity.x = to_target.x * 5.2
\t\tbody.velocity.z = to_target.y * 5.2

\t\tvar face_ang: float = atan2(body.velocity.x, body.velocity.z)
\t\tp["aim_angle"] = face_ang
\t\tpivot.rotation.y = face_ang

\t\tif not body.is_on_floor():
\t\t\tbody.velocity.y -= 24.0 * dt
\t\tbody.move_and_slide()
\t\tif body.is_on_floor() and entity != null and batch7 != null and batch7.has_method("play_clip"):
\t\t\tbatch7.play_clip(entity, "walk")

\t\t# Energetic AI takeover for unpressed players
\t\tvar p_ang: float = fposmod(atan2(body.position.z, body.position.x), TAU)
\t\tvar ang_diff: float = absf(_wrap_angle_diff(p_ang, beam_ang))
\t\tif not bool(p["human"]):
\t\t\tp["ai_cd"] = maxf(0.0, float(p["ai_cd"]) - dt)
\t\t\tvar approaching: bool = ang_diff < 0.62 and absf(_wrap_angle_diff(p_ang, prev_beam_ang)) > ang_diff * 0.7
\t\t\tif approaching and float(p["ai_cd"]) <= 0.0 and body.is_on_floor():
\t\t\t\t_on_player_button(int(p["slot"]), false)
\t\t\t\tp["ai_cd"] = 0.55

\t\t# Beam pass / hit check
\t\tif ang_diff < 0.22:
\t\t\tif body.position.y >= 0.58:
\t\t\t\tif not bool(p["beam_cleared"]):
\t\t\t\t\tp["beam_cleared"] = true
\t\t\t\t\tp["score"] = int(p["score"]) + 1
\t\t\t\t\t_juice_popup(body.global_position + Vector3(0.0, 1.5, 0.0), "CLEAN! +1", p["color"] as Color)
\t\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\t\tsfx.play_sfx("coin")
\t\t\telif float(p["invuln_timer"]) <= 0.0:
\t\t\t\tp["invuln_timer"] = 0.9
\t\t\t\tp["beam_cleared"] = true
\t\t\t\tbody.velocity.y = 4.8
\t\t\t\t_juice_hitstop(0.035)
\t\t\t\t_juice_trauma(0.28)
\t\t\t\t_juice_flash(entity, Color(1.0, 0.35, 0.25), 0.16)
\t\t\t\t_juice_squash(pivot, Vector3(1.36, 0.68, 1.36), 0.2)
\t\t\t\t_juice_popup(body.global_position + Vector3(0.0, 1.5, 0.0), "BONK!", Color(1.0, 0.35, 0.25))
\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\tsfx.play_sfx("bump")
\t\telif ang_diff > 0.65:
\t\t\tp["beam_cleared"] = false


func _step_round_sumo(dt: float) -> void:
\tfor p in _players:
\t\tvar body := p["body"] as CharacterBody3D
\t\tvar pivot := p["pivot"] as Node3D
\t\tvar entity: Node3D = p["entity"] as Node3D
\t\tp["dash_cd"] = maxf(0.0, float(p["dash_cd"]) - dt)
\t\tp["dash_timer"] = maxf(0.0, float(p["dash_timer"]) - dt)

\t\tif float(p["ring_out_timer"]) > 0.0:
\t\t\tp["ring_out_timer"] = float(p["ring_out_timer"]) - dt
\t\t\tbody.velocity.y -= 24.0 * dt
\t\t\tbody.move_and_slide()
\t\t\tif float(p["ring_out_timer"]) <= 0.0:
\t\t\t\tvar resp_ang: float = _rng.randf_range(0.0, TAU)
\t\t\t\tbody.position = Vector3(cos(resp_ang) * 2.2, 1.2, sin(resp_ang) * 2.2)
\t\t\t\tbody.velocity = Vector3.ZERO
\t\t\t\tp["last_hitter"] = -1
\t\t\t\t_juice_squash(pivot, Vector3(0.8, 1.25, 0.8), 0.18)
\t\t\tcontinue

\t\tvar aim_ang: float = float(p["aim_angle"])
\t\tif not bool(p["human"]):
\t\t\t# AI aims toward closest active rival or back to stage center if near rim
\t\t\tvar dist_center: float = Vector2(body.position.x, body.position.z).length()
\t\t\tvar desired_ang: float = aim_ang
\t\t\tif dist_center > 4.2:
\t\t\t\tdesired_ang = atan2(-body.position.x, -body.position.z)
\t\t\telse:
\t\t\t\tvar nearest_idx: int = _find_nearest_rival(int(p["slot"]))
\t\t\t\tif nearest_idx >= 0:
\t\t\t\t\tvar rv_body := _players[nearest_idx]["body"] as CharacterBody3D
\t\t\t\t\tdesired_ang = atan2(rv_body.position.x - body.position.x, rv_body.position.z - body.position.z)
\t\t\taim_ang = lerp_angle(aim_ang, desired_ang, clampf(dt * 4.2, 0.0, 1.0))
\t\t\tp["ai_cd"] = maxf(0.0, float(p["ai_cd"]) - dt)
\t\t\tif float(p["ai_cd"]) <= 0.0 and float(p["dash_cd"]) <= 0.0:
\t\t\t\t_on_player_button(int(p["slot"]), false)
\t\t\t\tp["ai_cd"] = _rng.randf_range(0.85, 1.35)
\t\telse:
\t\t\t# One-button human: continuous sweep rotation so pressing button dashes along arrow
\t\t\taim_ang += (2.4 if (int(p["slot"]) % 2 == 0) else -2.4) * dt
\t\tp["aim_angle"] = aim_ang
\t\tpivot.rotation.y = aim_ang

\t\tif float(p["dash_timer"]) <= 0.0:
\t\t\tvar trot := Vector3(sin(aim_ang), 0.0, cos(aim_ang)) * 2.4
\t\t\tvar inward := Vector3(-body.position.x, 0.0, -body.position.z) * 0.35
\t\t\tbody.velocity.x = lerpf(body.velocity.x, trot.x + inward.x, clampf(dt * 5.0, 0.0, 1.0))
\t\t\tbody.velocity.z = lerpf(body.velocity.z, trot.z + inward.z, clampf(dt * 5.0, 0.0, 1.0))

\t\tif not body.is_on_floor():
\t\t\tbody.velocity.y -= 24.0 * dt
\t\tbody.move_and_slide()
\t\tif body.is_on_floor() and entity != null and batch7 != null and batch7.has_method("play_clip"):
\t\t\tbatch7.play_clip(entity, "walk")

\t\t# Ring-out detection
\t\tvar radial: float = Vector2(body.position.x, body.position.z).length()
\t\tif radial > STAGE_RADIUS + 0.15 or body.position.y < -1.1:
\t\t\tp["ring_out_timer"] = 1.15
\t\t\t_juice_trauma(0.42)
\t\t\t_juice_popup(body.global_position + Vector3(0.0, 1.4, 0.0), "RING OUT!", Color(1.0, 0.4, 0.3))
\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\tsfx.play_sfx("hole")
\t\t\tvar hitter: int = int(p["last_hitter"])
\t\t\tif hitter >= 0 and hitter < _players.size() and hitter != int(p["slot"]):
\t\t\t\t_players[hitter]["score"] = int(_players[hitter]["score"]) + 3
\t\t\t\tvar h_body := _players[hitter]["body"] as CharacterBody3D
\t\t\t\t_juice_popup(h_body.global_position + Vector3(0.0, 1.7, 0.0), "KO! +3", _players[hitter]["color"] as Color)

\t# Player-vs-player sumo bumps
\tfor i in range(_players.size()):
\t\tif float(_players[i]["ring_out_timer"]) > 0.0:
\t\t\tcontinue
\t\tfor j in range(i + 1, _players.size()):
\t\t\tif float(_players[j]["ring_out_timer"]) > 0.0:
\t\t\t\tcontinue
\t\t\tvar ba := _players[i]["body"] as CharacterBody3D
\t\t\tvar bb := _players[j]["body"] as CharacterBody3D
\t\t\tvar diff := Vector3(bb.position.x - ba.position.x, 0.0, bb.position.z - ba.position.z)
\t\t\tvar d: float = diff.length()
\t\t\tif d < 0.94 and d > 0.001:
\t\t\t\tvar n := diff / d
\t\t\t\tvar a_dashing: bool = float(_players[i]["dash_timer"]) > 0.0
\t\t\t\tvar b_dashing: bool = float(_players[j]["dash_timer"]) > 0.0
\t\t\t\tvar push_b: float = 11.2 if a_dashing else 6.8
\t\t\t\tvar push_a: float = 11.2 if b_dashing else 6.8
\t\t\t\tba.velocity.x = -n.x * push_a
\t\t\t\tba.velocity.z = -n.z * push_a
\t\t\t\tbb.velocity.x = n.x * push_b
\t\t\t\tbb.velocity.z = n.z * push_b
\t\t\t\t_players[i]["last_hitter"] = j
\t\t\t\t_players[j]["last_hitter"] = i
\t\t\t\t_juice_hitstop(0.04)
\t\t\t\t_juice_trauma(0.32)
\t\t\t\t_juice_flash(_players[i]["entity"] as Node3D, Color.WHITE, 0.12)
\t\t\t\t_juice_flash(_players[j]["entity"] as Node3D, Color.WHITE, 0.12)
\t\t\t\t_juice_squash(_players[i]["pivot"] as Node3D, Vector3(1.3, 0.72, 1.3), 0.16)
\t\t\t\t_juice_squash(_players[j]["pivot"] as Node3D, Vector3(1.3, 0.72, 1.3), 0.16)
\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\tsfx.play_sfx("bump")


func _step_round_balloons(dt: float) -> void:
\tfor b in _balloons:
\t\tvar bnode := b["node"] as Node3D
\t\tvar base_y: float = float(b["base_y"])
\t\tvar phase: float = float(b["phase"])
\t\tbnode.position.y = base_y + sin(_elapsed_s * 2.8 + phase) * 0.25
\t\tbnode.rotation.y += dt * 1.4

\tfor p in _players:
\t\tvar body := p["body"] as CharacterBody3D
\t\tvar pivot := p["pivot"] as Node3D
\t\tvar entity: Node3D = p["entity"] as Node3D
\t\tvar aim_ang: float = float(p["aim_angle"])

\t\tif not bool(p["human"]):
\t\t\tvar nearest_b: Dictionary = _find_nearest_balloon(body.position)
\t\t\tif not nearest_b.is_empty():
\t\t\t\tvar bn := nearest_b["node"] as Node3D
\t\t\t\tvar desired_ang: float = atan2(bn.position.x - body.position.x, bn.position.z - body.position.z)
\t\t\t\taim_ang = lerp_angle(aim_ang, desired_ang, clampf(dt * 4.8, 0.0, 1.0))
\t\t\t\tvar horiz_d: float = Vector2(bn.position.x - body.position.x, bn.position.z - body.position.z).length()
\t\t\t\tp["ai_cd"] = maxf(0.0, float(p["ai_cd"]) - dt)
\t\t\t\tif horiz_d < 1.9 and float(p["ai_cd"]) <= 0.0 and body.is_on_floor():
\t\t\t\t\t_on_player_button(int(p["slot"]), false)
\t\t\t\t\tp["ai_cd"] = 0.65
\t\telse:
\t\t\taim_ang += (2.1 if (int(p["slot"]) % 2 == 0) else -2.1) * dt
\t\tp["aim_angle"] = aim_ang
\t\tpivot.rotation.y = aim_ang

\t\tif body.is_on_floor():
\t\t\tvar dir := Vector3(sin(aim_ang), 0.0, cos(aim_ang))
\t\t\tbody.velocity.x = dir.x * 3.8
\t\t\tbody.velocity.z = dir.z * 3.8
\t\t\tif entity != null and batch7 != null and batch7.has_method("play_clip"):
\t\t\t\tbatch7.play_clip(entity, "walk")
\t\telse:
\t\t\tbody.velocity.y -= 23.0 * dt

\t\tbody.move_and_slide()
\t\tvar radial: float = Vector2(body.position.x, body.position.z).length()
\t\tif radial > STAGE_RADIUS - 0.55:
\t\t\tvar clamped := Vector2(body.position.x, body.position.z).normalized() * (STAGE_RADIUS - 0.55)
\t\t\tbody.position.x = clamped.x
\t\t\tbody.position.z = clamped.y
\t\t\tp["aim_angle"] = atan2(-body.position.x, -body.position.z)

\t\t# Balloon pop check
\t\tfor i in range(_balloons.size() - 1, -1, -1):
\t\t\tvar b: Dictionary = _balloons[i]
\t\t\tvar bn := b["node"] as Node3D
\t\t\tif (body.global_position + Vector3(0.0, 0.65, 0.0)).distance_to(bn.global_position) < 1.18:
\t\t\t\tvar pts: int = int(b["points"])
\t\t\t\tp["score"] = int(p["score"]) + pts
\t\t\t\t_spawn_confetti_burst(bn.global_position, 10)
\t\t\t\t_juice_hitstop(0.03)
\t\t\t\t_juice_trauma(0.22)
\t\t\t\t_juice_squash(pivot, Vector3(1.28, 0.78, 1.28), 0.16)
\t\t\t\t_juice_popup(bn.global_position + Vector3(0.0, 0.5, 0.0), "+%d POP!" % pts, p["color"] as Color)
\t\t\t\tif sfx != null and sfx.has_method("play_sfx"):
\t\t\t\t\tsfx.play_sfx("coin")
\t\t\t\tbn.queue_free()
\t\t\t\t_balloons.remove_at(i)
\t\t\t\t_spawn_balloon()


func _step_podium(dt: float) -> void:
\tfor p in _players:
\t\tvar pivot := p["pivot"] as Node3D
\t\tpivot.rotation.y = sin(_elapsed_s * 2.5 + float(p["slot"])) * 0.25
\tif int(_elapsed_s * 10.0) % 12 == 0 and _confetti.size() < 28:
\t\t_spawn_confetti_burst(Vector3(_rng.randf_range(-3.0, 3.0), 2.5, _rng.randf_range(-2.0, 1.5)), 4)


func _spawn_balloon() -> void:
\tvar is_gold: bool = _rng.randf() < 0.28
\tvar ang: float = _rng.randf_range(0.0, TAU)
\tvar rad: float = _rng.randf_range(1.2, STAGE_RADIUS - 1.3)
\tvar base_y: float = _rng.randf_range(1.15, 2.15)
\tvar b_color: Color = Color(1.0, 0.85, 0.15) if is_gold else Color.from_hsv(_rng.randf(), 0.82, 0.96)

\tvar root := Node3D.new()
\troot.name = "PartyBalloon"
\troot.position = Vector3(cos(ang) * rad, base_y, sin(ang) * rad)

\tvar orb := MeshInstance3D.new()
\tvar sm := SphereMesh.new()
\tsm.radius = 0.44 if is_gold else 0.36
\tsm.height = 0.96 if is_gold else 0.78
\tvar mat := StandardMaterial3D.new()
\tmat.albedo_color = b_color
\tmat.roughness = 0.22
\tmat.emission_enabled = true
\tmat.emission = b_color * (0.45 if is_gold else 0.22)
\tsm.material = mat
\torb.mesh = sm
\troot.add_child(orb)

\tvar str_mi := MeshInstance3D.new()
\tvar str_mesh := CylinderMesh.new()
\tstr_mesh.top_radius = 0.02
\tstr_mesh.bottom_radius = 0.02
\tstr_mesh.height = 0.55
\tstr_mi.mesh = str_mesh
\tstr_mi.position = Vector3(0.0, -0.62, 0.0)
\troot.add_child(str_mi)

\tadd_child(root)
\t_balloons.append({
\t\t"node": root,
\t\t"base_y": base_y,
\t\t"phase": _rng.randf_range(0.0, TAU),
\t\t"points": 4 if is_gold else 2
\t})


func _clear_balloons() -> void:
\tfor b in _balloons:
\t\tvar n := b["node"] as Node3D
\t\tif is_instance_valid(n):
\t\t\tn.queue_free()
\t_balloons.clear()


func _spawn_confetti_burst(origin: Vector3, count: int) -> void:
\tfor _i in range(count):
\t\tvar mi := MeshInstance3D.new()
\t\tvar bm := BoxMesh.new()
\t\tbm.size = Vector3(0.14, 0.14, 0.05)
\t\tvar mat := StandardMaterial3D.new()
\t\tmat.albedo_color = Color.from_hsv(_rng.randf(), 0.85, 0.98)
\t\tmat.emission_enabled = true
\t\tmat.emission = mat.albedo_color * 0.35
\t\tbm.material = mat
\t\tmi.mesh = bm
\t\tmi.position = origin
\t\tadd_child(mi)
\t\t_confetti.append({
\t\t\t"node": mi,
\t\t\t"vel": Vector3(_rng.randf_range(-4.5, 4.5), _rng.randf_range(2.8, 6.8), _rng.randf_range(-4.5, 4.5)),
\t\t\t"life": _rng.randf_range(0.6, 1.25)
\t\t})


func _step_confetti(dt: float) -> void:
\tfor i in range(_confetti.size() - 1, -1, -1):
\t\tvar c: Dictionary = _confetti[i]
\t\tvar n := c["node"] as MeshInstance3D
\t\tvar life: float = float(c["life"]) - dt
\t\tif life <= 0.0 or not is_instance_valid(n):
\t\t\tif is_instance_valid(n):
\t\t\t\tn.queue_free()
\t\t\t_confetti.remove_at(i)
\t\t\tcontinue
\t\tvar vel: Vector3 = c["vel"] as Vector3
\t\tvel.y -= 11.0 * dt
\t\tn.position += vel * dt
\t\tn.rotation += Vector3(6.0, 8.0, 5.0) * dt
\t\tc["vel"] = vel
\t\tc["life"] = life


func _find_nearest_rival(my_slot: int) -> int:
\tvar me := _players[my_slot]["body"] as CharacterBody3D
\tvar best_idx: int = -1
\tvar best_d: float = 1e9
\tfor i in range(_players.size()):
\t\tif i == my_slot or float(_players[i]["ring_out_timer"]) > 0.0:
\t\t\tcontinue
\t\tvar other := _players[i]["body"] as CharacterBody3D
\t\tvar d: float = me.position.distance_to(other.position)
\t\tif d < best_d:
\t\t\tbest_d = d
\t\t\tbest_idx = i
\treturn best_idx


func _find_nearest_balloon(pos: Vector3) -> Dictionary:
\tvar best: Dictionary = {}
\tvar best_d: float = 1e9
\tfor b in _balloons:
\t\tvar bn := b["node"] as Node3D
\t\tvar d: float = pos.distance_to(bn.position)
\t\tif d < best_d:
\t\t\tbest_d = d
\t\t\tbest = b
\treturn best


func _wrap_angle_diff(a: float, b: float) -> float:
\treturn fposmod(a - b + PI, TAU) - PI


func _play_critter_action(entity: Node3D, pivot: Node3D, clip: String, squash_vec: Vector3, dir: Vector3) -> void:
\tif entity != null and batch7 != null and batch7.has_method("play_clip"):
\t\tbatch7.play_clip(entity, clip)
\t_juice_squash(pivot, squash_vec, 0.18)
\tif entity != null and entity.has_meta("wiggle"):
\t\tvar w = entity.get_meta("wiggle")
\t\tif is_instance_valid(w) and w.has_method("impulse"):
\t\t\tw.impulse(dir, 1.0)


func _smart_load(parent: Node3D, res_path: String, pos: Vector3, scale_factor: float, fallback_color: Color) -> Node3D:
\tif batch7 != null and batch7.has_method("load_smart_glb"):
\t\treturn batch7.load_smart_glb(parent, res_path, pos, scale_factor)
\tvar proxy := Node3D.new()
\tproxy.name = "FallbackProp"
\tvar mi := MeshInstance3D.new()
\tvar cap := CapsuleMesh.new()
\tcap.radius = 0.34 * scale_factor
\tcap.height = 1.15 * scale_factor
\tvar mat := StandardMaterial3D.new()
\tmat.albedo_color = fallback_color
\tcap.material = mat
\tmi.mesh = cap
\tmi.position = Vector3(0.0, 0.58 * scale_factor, 0.0)
\tproxy.add_child(mi)
\tproxy.position = pos
\tparent.add_child(proxy)
\treturn proxy


func _sanitize_loaded_physics(node: Node, disable_collision: bool) -> void:
\t# Ensure zero CollisionObject3D lacks a valid CollisionShape3D (shape != null)
\tif node is CollisionObject3D:
\t\tvar co := node as CollisionObject3D
\t\tif disable_collision:
\t\t\tco.collision_layer = 0
\t\t\tco.collision_mask = 0
\t\tvar has_valid_shape := false
\t\tfor c in co.get_children():
\t\t\tif c is CollisionShape3D:
\t\t\t\tvar cs := c as CollisionShape3D
\t\t\t\tif cs.shape == null:
\t\t\t\t\tvar box := BoxShape3D.new()
\t\t\t\t\tbox.size = Vector3(0.5, 0.5, 0.5)
\t\t\t\t\tcs.shape = box
\t\t\t\thas_valid_shape = true
\t\tif not has_valid_shape:
\t\t\tvar fallback_cs := CollisionShape3D.new()
\t\t\tvar fallback_box := BoxShape3D.new()
\t\t\tfallback_box.size = Vector3(0.5, 0.5, 0.5)
\t\t\tfallback_cs.shape = fallback_box
\t\t\tco.add_child(fallback_cs)
\tfor child in node.get_children():
\t\t_sanitize_loaded_physics(child, disable_collision)


func _juice_squash(node: Node3D, scale_vec: Vector3, dur: float) -> void:
\tif juicee != null and juicee.has_method("squash_stretch"):
\t\tjuicee.squash_stretch(node, scale_vec, dur)


func _juice_hitstop(dur: float) -> void:
\tif juicee != null and juicee.has_method("hitstop"):
\t\tjuicee.hitstop(dur)


func _juice_trauma(amount: float) -> void:
\tif juicee != null and juicee.has_method("add_trauma"):
\t\tjuicee.add_trauma(amount)


func _juice_popup(world_pos: Vector3, text: String, col: Color) -> void:
\tif juicee != null and juicee.has_method("spawn_popup"):
\t\tjuicee.spawn_popup(self, world_pos, text, col)


func _juice_flash(node: Node3D, col: Color, dur: float) -> void:
\tif node != null and juicee != null and juicee.has_method("flash_node"):
\t\tjuicee.flash_node(node, col, dur)


func _update_hud() -> void:
\tif _hud_title != null:
\t\t_hud_title.text = "${title} — %s (%.1fs)" % [String(ROUND_NAMES[_round_idx]), _round_timer]
\tif _hud_scores != null:
\t\tvar parts: Array[String] = []
\t\tfor p in _players:
\t\t\tvar mode_tag: String = "YOU" if bool(p["human"]) else "AI"
\t\t\tparts.append("P%d %s [%s/%s]: %d" % [int(p["slot"]) + 1, String(p["name"]), String(p["key"]), mode_tag, int(p["score"])])
\t\t\tvar tag_lbl := p["tag"] as Label3D
\t\t\tif is_instance_valid(tag_lbl):
\t\t\t\ttag_lbl.text = "P%d %s (%d)" % [int(p["slot"]) + 1, mode_tag, int(p["score"])]
\t\t_hud_scores.text = "  |  ".join(parts)
\tif _hud_hint != null:
\t\t_hud_hint.text = "%s  [P1:SPACE  P2:ENTER  P3:Q  P4:P  or Joypads 0-3  |  R:Restart]" % String(ROUND_HINTS[_round_idx])
`;

  return { mainGd };
}
