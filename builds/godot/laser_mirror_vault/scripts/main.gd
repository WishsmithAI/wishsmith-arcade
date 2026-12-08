# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Sunbeam Temple Mirrors - Godot 4 target. Same rules, numbers and level data as the web build.
## P1 Knight (WASD + Space) and P2 Wizard (Arrows + Enter) turn the nearest mirror 45 degrees per press.

const PARAMS_JSON: String = """{"cell":1.6,"speed":4.4,"accel":16,"radius":0.3,"reach":1.7,"turn_cooldown":0.16,"melt_time":1.5,"golem_decay":1.2,"portal_hold":0.6,"vault_hold":0.4,"enter_radius":0.95,"enter_hold":0.5,"clear_delay":4,"retry_delay":3,"lives":3,"ai_press":0.45,"ai_free_lock":8,"hint_after":14,"score":{"target":150,"golem":200,"chest":500,"clear":1000,"par_bonus":600,"par_step":60,"time_per_s":5},"levels":[{"name":"Dawn Courtyard","tip":"Walk to a mirror and press your action key to turn it. Light the sun crystal!","time_limit":80,"par_time":40,"mk":[1,1],"grid":[".....t.C......","..............",".....m....T...","...#......#...",".1............",".2............",">....m.......P",".............."],"plan":{"par":4,"stages":[{"ks":[3,3],"m":0,"f":1}]}},{"name":"Pillar Gallery","tip":"Blue mirrors obey the Knight, violet mirrors the Wizard. The prism splits the beam!","time_limit":100,"par_time":60,"mk":[0,3,0],"grid":[".......#......",">...b..#.T....",".1.....#......",".2.....#......",".......#......",".......#......","....w....x..T.",".........tC..P"],"plan":{"par":6,"stages":[{"ks":[1,1,3],"m":0,"f":1}]}},{"name":"Mossy Gate","tip":"Hold the beam on the golem for 1.5 seconds to melt its mossy shield.","time_limit":120,"par_time":80,"mk":[0,3,0],"grid":[".......#..T...",">..b...#......",".......#.....C","...m...G..w..t",".1.....#......",".2.....#......",".......#....P.",".......#......"],"plan":{"par":6,"stages":[{"ks":[1,1,0],"m":1,"f":0},{"ks":[1,1,3],"m":1,"f":1}]}},{"name":"Twin Vaults","tip":"Straighten the first mirror, split the beam, and open both golem gates.","time_limit":150,"par_time":105,"mk":[0,1,1,2],"grid":["..........T...","....b......T..","..............","####G#####.###",".......#......",">.m.x..G..w...",".1.....#......",".2.....#..tC.P"],"plan":{"par":9,"stages":[{"ks":[0,0,3,2],"m":3,"f":0},{"ks":[3,0,3,3],"m":3,"f":1}]}},{"name":"Sun Temple","tip":"Three crystals, two golems, two prisms. Talk it out and turn together!","time_limit":170,"par_time":125,"mk":[1,3,2,0,3],"grid":["...b........T.",".#.........#..","...G.....#....",">m.x..G..x...T",".1.....#.....#",".2............",".........w..T.",".......P.t.C.."],"plan":{"par":7,"stages":[{"ks":[1,0,3,0,3],"m":3,"f":0},{"ks":[3,0,3,1,1],"m":3,"f":1}]}}]}"""
const GAME_TITLE: String = "Sunbeam Temple Mirrors"
const THEME_SKY: String = "#fbbf24"
const THEME_GROUND: String = "#a16207"
const THEME_ACCENT: String = "#fde047"
const BEAM_Y: float = 1.2
const MAXES: Array = [[1, 0], [1, 1], [0, 1], [-1, 1]]
const OWNER_COL: Array = ["#fde047", "#60a5fa", "#c084fc"]
const PLAYER_COL: Array = ["#60a5fa", "#c084fc"]
const HERO_IDS: Array = ["anim_hero_knight", "anim_hero_wizard"]

var P: Dictionary = {}
var levels: Array = []
var CELL: float = 1.6

# ---- level state ----
var lv: Dictionary = {}
var level_idx: int = 0
var LW: int = 14
var LH: int = 8
var kind: PackedInt32Array = PackedInt32Array()
var refi: PackedInt32Array = PackedInt32Array()
var mirrors: Array = []
var golems: Array = []
var tps: Array = []
var tvs: Array = []
var chests: Array = []
var src: Dictionary = {"x": 0, "y": 0, "dx": 1, "dy": 0}
var portal_cell: Vector2i = Vector2i(13, 7)
var spawn: Array = [Vector2(1, 1), Vector2(2, 1)]
var ks: Array = []
var turns: Array = []
var melted: Array = []
var heat: Array = []
var tp_ever: Array = []
var vt: Array = []
var chest_open: Array = []
var touch_t: Array = []
var touch_h: Array = []
var beam: Dictionary = {}
var portal_open: bool = false
var portal_charge: float = 0.0
var moves: int = 0
var time_used: float = 0.0
var time_left: float = 0.0
var enter_t: float = 0.0
var phase: String = "play"
var phase_t: float = 0.0
var score: int = 0
var score_start: int = 0
var final_score: int = 0
var lives: int = 3
var clock: float = 0.0
var last_turn_at: float = 0.0
var msg: String = ""
var msg_t: float = 0.0
var bonus: Dictionary = {}

# ---- players / ai ----
var pbody: Array = []
var pvel: Array = [Vector2.ZERO, Vector2.ZERO]
var pface: Array = [1.5708, 1.5708]
var pcd: Array = [0.0, 0.0]
var pmoving: Array = [false, false]
var pvis: Array = []
var pap: Array = [null, null]
var pmove_state: Array = [false, false]
var ai_on: bool = true
var ai_slot: int = 1
var ai_fixed: bool = false
var seen: Array = [false, false]
var ai_t: Array = [0.0, 0.0]
var ai_press: Array = [0.0, 0.0]
var ai_goal_kind: Array = ["", ""]
var ai_goal_i: Array = [-1, -1]
var ai_field: Array = [PackedInt32Array(), PackedInt32Array()]
var prev_act: Array = [false, false]
var prev_tab: bool = false
var prev_r: bool = false
var events: Array = []

# ---- scene ----
var cam: Camera3D = null
var level_root: Node3D = null
var lvl_mirrors: Array = []
var lvl_golems: Array = []
var lvl_tps: Array = []
var lvl_tvs: Array = []
var lvl_chests: Array = []
var lvl_hi: Array = []
var lvl_portal: Dictionary = {}
var lvl_src: Dictionary = {}
var beam_pool: Array = []
var fx_list: Array = []
var shake: float = 0.0
var bark_player: AudioStreamPlayer = null
var bark_last: float = -99.0
var sfx: Node = null
var lanterns: Array = []
var hud_title: Label = null
var hud_score: Label = null
var hud_hint: Label = null
var hud_sub: Label = null
var hud_banner: Label = null
var banner_key: String = ""
var _tmpl: Dictionary = {}
var _gltf_keep: Array = []
var sky_mat: ProceduralSkyMaterial = null
var mat_stone: StandardMaterial3D = null
var mat_stone_dark: StandardMaterial3D = null
var mat_gold: StandardMaterial3D = null
var mat_moss: StandardMaterial3D = null

func pf(key: String, def: float) -> float:
	if P.has(key):
		return float(P[key])
	return def

func psc(key: String, def: float) -> float:
	var s: Variant = P.get("score", {})
	if s is Dictionary and (s as Dictionary).has(key):
		return float((s as Dictionary)[key])
	return def

func _pc(s: int) -> Color:
	return Color(String(PLAYER_COL[s]))

func _oc(o: int) -> Color:
	return Color(String(OWNER_COL[o]))

func _color(hex: String, fallback: Color) -> Color:
	if Color.html_is_valid(hex):
		return Color.html(hex)
	return fallback

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if parsed is Dictionary:
		P = parsed
	levels = P.get("levels", []) as Array
	CELL = pf("cell", 1.6)
	lives = int(pf("lives", 3.0))
	# the generator-based synth is skipped under the headless display server (no audio device, avoids exit leaks)
	if DisplayServer.get_name() != "headless" and ResourceLoader.exists("res://scripts/sfxr.gd"):
		var sfx_script: Variant = load("res://scripts/sfxr.gd")
		if sfx_script != null:
			sfx = sfx_script.new()
			add_child(sfx)
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)
	mat_stone = _mat(Color("#d9c08a"), 0.85)
	mat_stone_dark = _mat(Color("#b89a62"), 0.9)
	mat_gold = _mat(Color("#f5b73b"), 0.45)
	mat_gold.metallic = 0.5
	mat_moss = _mat(Color("#5f8a3a"), 0.95)
	_setup_environment()
	_build_backdrop()
	_build_hud()
	for i in range(2):
		pbody.append(_make_player(i))
	_load_level(0)

func _exit_tree() -> void:
	for k in _tmpl.keys():
		var n: Variant = _tmpl[k]
		if n is Node and is_instance_valid(n as Node) and (n as Node).get_parent() == null:
			(n as Node).free()
	_tmpl.clear()
	_gltf_keep.clear()
	fx_list.clear()
	beam_pool.clear()
	lanterns.clear()
	lvl_mirrors.clear()
	lvl_golems.clear()
	lvl_tps.clear()
	lvl_tvs.clear()
	lvl_chests.clear()
	lvl_hi.clear()
	lvl_portal.clear()
	lvl_src.clear()
	pbody.clear()
	pvis.clear()
	pap.clear()
	events.clear()
	if bark_player != null and is_instance_valid(bark_player):
		bark_player.stop()
		bark_player.stream = null
		# let the audio thread drop its playback reference before the stream is released (avoids an exit-time leak report)
		OS.delay_msec(120)
	bark_player = null
	if sfx != null and is_instance_valid(sfx):
		for ch in sfx.get_children():
			if ch is AudioStreamPlayer:
				(ch as AudioStreamPlayer).stop()
				(ch as AudioStreamPlayer).stream = null
		if sfx.get_parent() != null:
			sfx.get_parent().remove_child(sfx)
		sfx.free()
	sfx = null
	cam = null
	level_root = null

# ---------------------------------------------------------------------------------------------
# Helpers: materials, bodies, meshes
# ---------------------------------------------------------------------------------------------
func _mat(c: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m

func _add_mat(c: Color, alpha: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(c.r, c.g, c.b, alpha)
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _alpha_mat(c: Color, a: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(c.r, c.g, c.b, a)
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _emit_mat(c: Color, energy: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = energy
	m.roughness = 0.3
	return m

func _mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi

## The ONE place physics bodies are created: every body gets a CollisionShape3D with a shape.
func _make_body(body_kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if body_kind == "character":
		var cb := CharacterBody3D.new()
		cb.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
		cb.collision_layer = 2
		cb.collision_mask = 1
		body = cb
	elif body_kind == "area":
		var ar := Area3D.new()
		ar.collision_layer = 0
		ar.collision_mask = 0
		body = ar
	else:
		var sb := StaticBody3D.new()
		sb.collision_layer = 1
		sb.collision_mask = 0
		body = sb
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	return body

func _box_shape(sx: float, sy: float, sz: float) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = Vector3(sx, sy, sz)
	return b

func _wx(cx: float) -> float:
	return (cx - float(LW - 1) / 2.0) * CELL

func _wz(cy: float) -> float:
	return (cy - float(LH - 1) / 2.0) * CELL

func _cell_pos(cx: float, cy: float, y: float) -> Vector3:
	return Vector3(_wx(cx), y, _wz(cy))

# ---------------------------------------------------------------------------------------------
# Environment, backdrop, HUD
# ---------------------------------------------------------------------------------------------
func _setup_environment() -> void:
	if has_node("World"):
		return
	var we := WorldEnvironment.new()
	we.name = "World"
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	sky_mat = ProceduralSkyMaterial.new()
	var skc: Color = _color(THEME_SKY, Color("#fbbf24"))
	sky_mat.sky_top_color = skc.darkened(0.15)
	sky_mat.sky_horizon_color = Color("#fff1c1")
	sky_mat.ground_horizon_color = Color("#fff1c1")
	sky_mat.ground_bottom_color = _color(THEME_GROUND, Color("#a16207"))
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.1
	env.fog_enabled = true
	env.fog_light_color = Color("#fde7a8")
	env.fog_density = 0.004
	we.environment = env
	add_child(we)
	var key := DirectionalLight3D.new()
	key.light_color = Color("#ffd9a0")
	key.light_energy = 1.7
	key.shadow_enabled = true
	add_child(key)
	key.rotation_degrees = Vector3(-58, -35, 0)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color("#ffb066")
	rim.light_energy = 0.8
	add_child(rim)
	rim.rotation_degrees = Vector3(-20, 150, 0)
	cam = Camera3D.new()
	cam.fov = 40.0
	cam.current = true
	cam.position = Vector3(0, 19.0, 11.8)
	add_child(cam)
	cam.look_at(Vector3(0, 0.2, 0.9))
	# grounded floor (top surface at y = 0 under the courtyard) with mesh + collider
	var floor_body := _make_body("static", _box_shape(90.0, 1.0, 90.0), Vector3(0, -0.5, 0))
	add_child(floor_body)
	var fm := BoxMesh.new()
	fm.size = Vector3(90.0, 1.0, 90.0)
	_mesh(floor_body, fm, _mat(_color(THEME_GROUND, Color("#a16207")), 0.95), Vector3.ZERO)

func _build_backdrop() -> void:
	var keep := Node3D.new()
	keep.position = Vector3(0, 0, -13.5)
	add_child(keep)
	var fb := Node3D.new()
	keep.add_child(fb)
	var bm := BoxMesh.new()
	bm.size = Vector3(9, 6, 4)
	_mesh(fb, bm, mat_stone, Vector3(0, 3, 0))
	for sx in [-4.5, 4.5]:
		var cm := CylinderMesh.new()
		cm.top_radius = 1.2
		cm.bottom_radius = 1.4
		cm.height = 8.0
		_mesh(fb, cm, mat_stone_dark, Vector3(sx, 4, 0.5))
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0
		cone.bottom_radius = 1.6
		cone.height = 2.0
		_mesh(fb, cone, mat_gold, Vector3(sx, 9, 0.5))
	if _attach_glb(keep, "landmark_castle_keep", 13.0, true, 0.0, ""):
		fb.visible = false
	for sx2 in [-20.0, 20.0]:
		var side := Node3D.new()
		side.position = Vector3(sx2, 0, -8)
		add_child(side)
		var sb := BoxMesh.new()
		sb.size = Vector3(3, 5, 3)
		var sm := _mesh(side, sb, mat_stone_dark, Vector3(0, 2.5, 0))
		if _attach_glb(side, "landmark_castle_keep", 6.5, true, -signf(sx2) * 0.5, ""):
			sm.visible = false
	var hx: float = (14.0 * CELL) / 2.0 + 1.3
	var pts: Array = [[-hx, -4.8], [-hx, 0.2], [-hx, 4.8], [hx, -4.8], [hx, 0.2], [hx, 4.8], [-5.0, -7.6], [5.0, -7.6]]
	for p in pts:
		var lan := Node3D.new()
		lan.position = Vector3(float(p[0]), 0, float(p[1]))
		add_child(lan)
		var pole := CylinderMesh.new()
		pole.top_radius = 0.06
		pole.bottom_radius = 0.08
		pole.height = 1.5
		var pm := _mesh(lan, pole, mat_gold, Vector3(0, 0.75, 0))
		var bulb := SphereMesh.new()
		bulb.radius = 0.22
		bulb.height = 0.44
		var bm2 := _mesh(lan, bulb, _emit_mat(Color("#ffd36b"), 2.0), Vector3(0, 1.6, 0))
		if _attach_glb(lan, "anim_cozy_lantern_sway", 1.7, false, 0.0, "idle"):
			pm.visible = false
			bm2.visible = false
		lanterns.append(lan)

func _style(a: float) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.11, 0.055, 0.02, a)
	sb.border_color = Color(0.98, 0.75, 0.14, 0.85)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	return sb

func _mk_label(size: int, col: Color, align: int) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_stylebox_override("normal", _style(0.84))
	l.horizontal_alignment = align as HorizontalAlignment
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.clip_text = true
	return l

func _build_hud() -> void:
	if has_node("HudLayer"):
		return
	var layer := CanvasLayer.new()
	layer.name = "HudLayer"
	add_child(layer)
	hud_title = _mk_label(15, Color("#fde047"), HORIZONTAL_ALIGNMENT_LEFT)
	hud_score = _mk_label(15, Color("#fde047"), HORIZONTAL_ALIGNMENT_RIGHT)
	hud_hint = _mk_label(14, Color("#fed7aa"), HORIZONTAL_ALIGNMENT_CENTER)
	hud_sub = _mk_label(15, Color("#fde68a"), HORIZONTAL_ALIGNMENT_CENTER)
	hud_banner = _mk_label(26, Color("#fff7ed"), HORIZONTAL_ALIGNMENT_CENTER)
	hud_banner.add_theme_stylebox_override("normal", _style(0.7))
	hud_banner.clip_text = false
	hud_banner.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hud_banner.visible = false
	for l in [hud_title, hud_score, hud_hint, hud_sub, hud_banner]:
		layer.add_child(l)

func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	var sx: float = vs.x / 1280.0
	var sy: float = vs.y / 720.0
	hud_title.position = Vector2(12 * sx, 10 * sy)
	hud_title.size = Vector2(160 * sx, 58 * sy)
	hud_score.position = Vector2(vs.x - 188 * sx, 10 * sy)
	hud_score.size = Vector2(176 * sx, 58 * sy)
	hud_hint.position = Vector2(180 * sx, 10 * sy)
	hud_hint.size = Vector2(vs.x - 376 * sx, 58 * sy)
	hud_sub.position = Vector2(180 * sx, vs.y - 56 * sy)
	hud_sub.size = Vector2(vs.x - 376 * sx, 46 * sy)
	hud_banner.position = Vector2(vs.x * 0.2, vs.y * 0.34)
	hud_banner.size = Vector2(vs.x * 0.6, vs.y * 0.24)

# ---------------------------------------------------------------------------------------------
# GLB loading (templates cached unparented, freed in _exit_tree)
# ---------------------------------------------------------------------------------------------
func _template(id: String) -> Node3D:
	if _tmpl.has(id):
		return _tmpl[id] as Node3D
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path):
		_tmpl[id] = null
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	_gltf_keep.append(doc)
	_gltf_keep.append(state)
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		_tmpl[id] = null
		return null
	var scn: Node = doc.generate_scene(state)
	if scn == null:
		_tmpl[id] = null
		return null
	_disable_physics(scn)
	if scn is Node3D:
		_tmpl[id] = scn
		return scn as Node3D
	scn.free()
	_tmpl[id] = null
	return null

func _disable_physics(n: Node) -> void:
	if n is CollisionObject3D:
		var co: CollisionObject3D = n as CollisionObject3D
		co.collision_layer = 0
		co.collision_mask = 0
	for c in n.get_children():
		_disable_physics(c)

func _collect_aabb(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var bb: AABB = cur * (n as MeshInstance3D).get_aabb()
		if acc.is_empty():
			acc.append(bb)
		else:
			acc[0] = (acc[0] as AABB).merge(bb)
	for c in n.get_children():
		_collect_aabb(c, cur, acc)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null

func _find_anim(ap: AnimationPlayer, names: Array) -> String:
	var list: PackedStringArray = ap.get_animation_list()
	for nm in names:
		for a in list:
			if String(a).to_lower() == String(nm):
				return String(a)
	for nm2 in names:
		for a2 in list:
			if String(a2).to_lower().contains(String(nm2)):
				return String(a2)
	return ""

func _play_anim(ap: AnimationPlayer, names: Array, loop: bool) -> bool:
	if ap == null:
		return false
	var a: String = _find_anim(ap, names)
	if a == "":
		return false
	var an: Animation = ap.get_animation(a)
	if an != null and loop:
		an.loop_mode = Animation.LOOP_LINEAR
	ap.play(a)
	return true

## Clones the cached GLB, scales to target height (or width), grounds it at y = 0 and parents it under holder.
func _attach_glb(holder: Node3D, id: String, target: float, by_width: bool, rot_y: float, idle_clip: String) -> bool:
	var tmpl: Node3D = _template(id)
	if tmpl == null:
		return false
	var inst: Node3D = tmpl.duplicate() as Node3D
	if inst == null:
		return false
	var wrap := Node3D.new()
	wrap.add_child(inst)
	wrap.rotation.y = rot_y
	var acc: Array = []
	_collect_aabb(inst, Transform3D.IDENTITY, acc)
	if not acc.is_empty():
		var bb: AABB = acc[0]
		var base: float = bb.size.x if by_width else bb.size.y
		if base > 0.0001:
			inst.scale = Vector3.ONE * (target / base)
		acc.clear()
		_collect_aabb(inst, Transform3D.IDENTITY, acc)
		if not acc.is_empty():
			var bb2: AABB = acc[0]
			inst.position = Vector3(-(bb2.position.x + bb2.size.x * 0.5), -bb2.position.y, -(bb2.position.z + bb2.size.z * 0.5))
	holder.add_child(wrap)
	holder.set_meta("glb", wrap)
	var ap: AnimationPlayer = _find_ap(inst)
	if ap != null:
		holder.set_meta("ap", ap)
		if idle_clip != "":
			_play_anim(ap, [idle_clip], true)
	return true

# ---------------------------------------------------------------------------------------------
# Level parse, beam trace (exact reflection on the 8 compass headings)
# ---------------------------------------------------------------------------------------------
func _parse_level(i: int) -> void:
	lv = levels[i] as Dictionary
	var rows: Array = lv["grid"] as Array
	LH = rows.size()
	LW = (rows[0] as String).length()
	kind = PackedInt32Array()
	refi = PackedInt32Array()
	kind.resize(LW * LH)
	refi.resize(LW * LH)
	for q in range(LW * LH):
		kind[q] = 0
		refi[q] = -1
	mirrors = []
	golems = []
	tps = []
	tvs = []
	chests = []
	src = {"x": 0, "y": 0, "dx": 1, "dy": 0}
	portal_cell = Vector2i(LW - 1, LH - 1)
	spawn = [Vector2(1, 1), Vector2(2, 1)]
	var mk: Array = lv.get("mk", []) as Array
	for y in range(LH):
		var row: String = rows[y] as String
		for x in range(LW):
			var c: String = row.substr(x, 1)
			var idx: int = y * LW + x
			if c == "#":
				kind[idx] = 1
			elif c == "G":
				kind[idx] = 2
				refi[idx] = golems.size()
				golems.append(Vector2i(x, y))
			elif c == "m" or c == "b" or c == "w" or c == "x":
				kind[idx] = 3
				refi[idx] = mirrors.size()
				var k0: int = 0
				if mirrors.size() < mk.size():
					k0 = int(mk[mirrors.size()]) & 3
				var own: int = 0
				if c == "b":
					own = 1
				elif c == "w":
					own = 2
				mirrors.append({"x": x, "y": y, "own": own, "type": 1 if c == "x" else 0, "k0": k0})
			elif c == "T":
				kind[idx] = 4
				refi[idx] = tps.size()
				tps.append(Vector2i(x, y))
			elif c == "t":
				kind[idx] = 5
				refi[idx] = tvs.size()
				tvs.append(Vector2i(x, y))
			elif c == "C":
				kind[idx] = 6
				refi[idx] = chests.size()
				chests.append(Vector2i(x, y))
			elif c == "P":
				kind[idx] = 7
				portal_cell = Vector2i(x, y)
			elif c == ">" or c == "<" or c == "^" or c == "v":
				kind[idx] = 8
				var ddx: int = 0
				var ddy: int = 0
				if c == ">":
					ddx = 1
				elif c == "<":
					ddx = -1
				elif c == "v":
					ddy = 1
				else:
					ddy = -1
				src = {"x": x, "y": y, "dx": ddx, "dy": ddy}
			elif c == "1":
				spawn[0] = Vector2(x, y)
			elif c == "2":
				spawn[1] = Vector2(x, y)

func _trace(ksv: Array, mel: Array) -> Dictionary:
	var segs: Array = []
	var og: Array = []
	var otp: Array = []
	var otv: Array = []
	var omir: Array = []
	for _g in golems:
		og.append(false)
	for _t in tps:
		otp.append(false)
	for _v in tvs:
		otv.append(false)
	for _m in mirrors:
		omir.append(false)
	var seen_keys: Dictionary = {}
	var q: Array = [[int(src["x"]), int(src["y"]), int(src["dx"]), int(src["dy"])]]
	var guard: int = 0
	while q.size() > 0 and guard < 64:
		guard += 1
		var b: Array = q.pop_front() as Array
		var x: int = int(b[0])
		var y: int = int(b[1])
		var dx: int = int(b[2])
		var dy: int = int(b[3])
		var sx: float = float(x)
		var sy: float = float(y)
		for _n in range(80):
			var nx: int = x + dx
			var ny: int = y + dy
			var ex: float = float(x) + float(dx) * 0.5
			var ey: float = float(y) + float(dy) * 0.5
			if nx < 0 or ny < 0 or nx >= LW or ny >= LH:
				segs.append([sx, sy, ex, ey])
				break
			var i: int = ny * LW + nx
			var kd: int = kind[i]
			var rf: int = refi[i]
			if kd == 1 or kd == 8:
				segs.append([sx, sy, ex, ey])
				break
			if kd == 2 and not bool(mel[rf]):
				segs.append([sx, sy, ex, ey])
				og[rf] = true
				break
			if kd == 4:
				segs.append([sx, sy, float(nx), float(ny)])
				otp[rf] = true
				break
			if kd == 5:
				segs.append([sx, sy, float(nx), float(ny)])
				otv[rf] = true
				break
			if kd == 3:
				omir[rf] = true
				segs.append([sx, sy, float(nx), float(ny)])
				var m: Array = MAXES[int(ksv[rf]) & 3] as Array
				var m0: int = int(m[0])
				var m1: int = int(m[1])
				var dot: int = dx * m0 + dy * m1
				var f: int = dot if (m0 * m0 + m1 * m1) == 2 else 2 * dot
				var rx: int = f * m0 - dx
				var ry: int = f * m1 - dy
				var dirs: Array = [[rx, ry]]
				if int((mirrors[rf] as Dictionary)["type"]) == 1:
					dirs.append([dx, dy])
				for d in dirs:
					var key: String = "%d,%d,%d,%d" % [nx, ny, int(d[0]), int(d[1])]
					if not seen_keys.has(key):
						seen_keys[key] = true
						q.append([nx, ny, int(d[0]), int(d[1])])
				break
			x = nx
			y = ny
	return {"segs": segs, "golem": og, "tp": otp, "tv": otv, "mir": omir}

# ---------------------------------------------------------------------------------------------
# Level lifecycle
# ---------------------------------------------------------------------------------------------
func _load_level(i: int) -> void:
	level_idx = i
	_parse_level(i)
	ks = []
	turns = []
	touch_t = []
	touch_h = []
	for m in mirrors:
		ks.append(int((m as Dictionary)["k0"]))
		turns.append(int((m as Dictionary)["k0"]))
		touch_t.append(-99.0)
		touch_h.append(false)
	melted = []
	heat = []
	for _g in golems:
		melted.append(false)
		heat.append(0.0)
	tp_ever = []
	for _t in tps:
		tp_ever.append(false)
	vt = []
	chest_open = []
	for _v in tvs:
		vt.append(0.0)
		chest_open.append(false)
	portal_charge = 0.0
	portal_open = false
	moves = 0
	time_used = 0.0
	time_left = float(lv.get("time_limit", 90))
	enter_t = 0.0
	phase = "play"
	phase_t = 0.0
	score_start = score
	last_turn_at = clock
	msg = ""
	msg_t = 0.0
	bonus = {}
	beam = _trace(ks, melted)
	for s in range(2):
		var sp: Vector2 = spawn[s] as Vector2
		pvel[s] = Vector2.ZERO
		pface[s] = 1.5708
		pcd[s] = 0.0
		ai_t[s] = 0.0
		ai_press[s] = 0.0
		ai_goal_kind[s] = ""
		ai_goal_i[s] = -1
		ai_field[s] = PackedInt32Array()
	_build_level_scene()
	for s2 in range(2):
		var sp2: Vector2 = spawn[s2] as Vector2
		(pbody[s2] as CharacterBody3D).position = Vector3(_wx(sp2.x), 0.8, _wz(sp2.y))
	events.append({"t": "level", "i": i})

func _reset_game() -> void:
	score = 0
	lives = int(pf("lives", 3.0))
	score_start = 0
	final_score = 0
	_load_level(0)

func _free_level() -> void:
	if level_root != null and is_instance_valid(level_root):
		remove_child(level_root)
		level_root.queue_free()
	level_root = null
	lvl_mirrors = []
	lvl_golems = []
	lvl_tps = []
	lvl_tvs = []
	lvl_chests = []
	lvl_hi = []
	lvl_portal = {}
	lvl_src = {}

func _cell_block(x: int, y: int) -> CollisionObject3D:
	var b := _make_body("static", _box_shape(CELL, 2.4, CELL), _cell_pos(float(x), float(y), 1.2))
	level_root.add_child(b)
	return b

func _build_level_scene() -> void:
	_free_level()
	level_root = Node3D.new()
	add_child(level_root)
	# platform + checker tiles
	var plat := BoxMesh.new()
	plat.size = Vector3(float(LW) * CELL + 1.6, 0.4, float(LH) * CELL + 1.6)
	_mesh(level_root, plat, mat_stone_dark, Vector3(0, -0.14, 0))
	var tile := BoxMesh.new()
	tile.size = Vector3(CELL * 0.97, 0.2, CELL * 0.97)
	var m1: StandardMaterial3D = _mat(Color("#e3cb94"), 0.9)
	var m2: StandardMaterial3D = _mat(Color("#d2b77a"), 0.9)
	for y in range(LH):
		for x in range(LW):
			_mesh(level_root, tile, m1 if ((x + y) & 1) == 1 else m2, _cell_pos(float(x), float(y), -0.02))
	# boundary walls (invisible) so players cannot leave the courtyard
	var wl: float = float(LW) * CELL
	var wh: float = float(LH) * CELL
	level_root.add_child(_make_body("static", _box_shape(1.0, 4.0, wh + 2.0), Vector3(-wl / 2.0 - 0.5, 2.0, 0)))
	level_root.add_child(_make_body("static", _box_shape(1.0, 4.0, wh + 2.0), Vector3(wl / 2.0 + 0.5, 2.0, 0)))
	level_root.add_child(_make_body("static", _box_shape(wl + 2.0, 4.0, 1.0), Vector3(0, 2.0, -wh / 2.0 - 0.5)))
	level_root.add_child(_make_body("static", _box_shape(wl + 2.0, 4.0, 1.0), Vector3(0, 2.0, wh / 2.0 + 0.5)))
	# pillars
	var pil := CylinderMesh.new()
	pil.top_radius = 0.44
	pil.bottom_radius = 0.52
	pil.height = 1.6
	var cap := BoxMesh.new()
	cap.size = Vector3(1.2, 0.22, 1.2)
	for y2 in range(LH):
		for x2 in range(LW):
			if kind[y2 * LW + x2] == 1:
				var pb: CollisionObject3D = _cell_block(x2, y2)
				_mesh(pb, pil, mat_stone, Vector3(0, -0.4, 0))
				_mesh(pb, cap, mat_stone_dark, Vector3(0, 0.5, 0))
				_mesh(pb, cap, mat_stone_dark, Vector3(0, -1.09, 0))
	_build_source()
	for i in range(mirrors.size()):
		_build_mirror(i)
	for g in range(golems.size()):
		_build_golem(g)
	for j in range(tps.size()):
		lvl_tps.append(_build_target(tps[j] as Vector2i, Color("#ffd23f")))
	for j2 in range(tvs.size()):
		lvl_tvs.append(_build_target(tvs[j2] as Vector2i, Color("#2dd4bf")))
	for c in range(chests.size()):
		_build_chest(c)
	_build_portal()
	for s in range(2):
		var rm := TorusMesh.new()
		rm.inner_radius = 0.86
		rm.outer_radius = 1.0
		var hi: MeshInstance3D = _mesh(level_root, rm, _add_mat(_pc(s), 0.9), Vector3(0, 0.08, 0))
		hi.visible = false
		lvl_hi.append(hi)
	# beam pool
	beam_pool.clear()
	for k in range(64):
		var holder := Node3D.new()
		level_root.add_child(holder)
		var core_m := BoxMesh.new()
		core_m.size = Vector3(1.0, 0.075, 0.075)
		var glow_m := BoxMesh.new()
		glow_m.size = Vector3(1.0, 0.3, 0.3)
		var core: MeshInstance3D = _mesh(holder, core_m, _add_mat(Color("#fff6d0"), 0.98), Vector3.ZERO)
		var glow: MeshInstance3D = _mesh(holder, glow_m, _add_mat(Color("#ffb020"), 0.3), Vector3.ZERO)
		var sp := SphereMesh.new()
		sp.radius = 0.28
		sp.height = 0.56
		var spark: MeshInstance3D = _mesh(level_root, sp, _add_mat(Color("#ffd15c"), 0.8), Vector3.ZERO)
		holder.visible = false
		spark.visible = false
		beam_pool.append({"h": holder, "core": core, "glow": glow, "spark": spark})

func _build_source() -> void:
	var g := Node3D.new()
	g.position = _cell_pos(float(src["x"]), float(src["y"]), 0.0)
	level_root.add_child(g)
	var blk: CollisionObject3D = _cell_block(int(src["x"]), int(src["y"]))
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.62
	cyl.bottom_radius = 0.78
	cyl.height = 0.7
	_mesh(g, cyl, mat_stone_dark, Vector3(0, 0.35, 0))
	var orb := SphereMesh.new()
	orb.radius = 0.42
	orb.height = 0.84
	var om: MeshInstance3D = _mesh(g, orb, _add_mat(Color("#fff1b0"), 1.0), Vector3(0, BEAM_Y, 0))
	var halo := SphereMesh.new()
	halo.radius = 0.9
	halo.height = 1.8
	var hm: MeshInstance3D = _mesh(g, halo, _add_mat(Color("#ffc54a"), 0.28), Vector3(0, BEAM_Y, 0))
	var rays := Node3D.new()
	rays.position = Vector3(0, BEAM_Y, 0)
	g.add_child(rays)
	for r in range(8):
		var rb := BoxMesh.new()
		rb.size = Vector3(0.5, 0.1, 0.1)
		var a: float = float(r) * PI / 4.0
		var rmi: MeshInstance3D = _mesh(rays, rb, _add_mat(Color("#ffd45e"), 0.95), Vector3(cos(a) * 0.7, 0, sin(a) * 0.7))
		rmi.rotation.y = -a
	lvl_src = {"g": g, "rays": rays, "halo": hm, "orb": om, "blk": blk}

func _build_mirror(i: int) -> void:
	var m: Dictionary = mirrors[i] as Dictionary
	var g := Node3D.new()
	g.position = _cell_pos(float(m["x"]), float(m["y"]), 0.0)
	level_root.add_child(g)
	_cell_block(int(m["x"]), int(m["y"]))
	var ped := Node3D.new()
	g.add_child(ped)
	var pbox := BoxMesh.new()
	pbox.size = Vector3(0.75, 0.75, 0.75)
	var pm: MeshInstance3D = _mesh(ped, pbox, mat_gold, Vector3(0, 0.375, 0))
	if _attach_glb(ped, "plat_question_block", 0.78, false, 0.0, ""):
		pm.visible = false
	var own: int = int(m["own"])
	var tor := TorusMesh.new()
	tor.inner_radius = 0.61
	tor.outer_radius = 0.71
	_mesh(g, tor, _emit_mat(_oc(own), 1.2), Vector3(0, 0.08, 0))
	var gem := Node3D.new()
	gem.position = Vector3(0, BEAM_Y, 0)
	g.add_child(gem)
	var cm := StandardMaterial3D.new()
	cm.albedo_color = Color(0.78, 0.96, 1.0, 0.6 if int(m["type"]) == 1 else 0.82)
	cm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	cm.emission_enabled = true
	cm.emission = Color("#38bdf8")
	cm.emission_energy_multiplier = 0.25
	cm.roughness = 0.08
	var slab := BoxMesh.new()
	slab.size = Vector3(1.25, 0.8, 0.07)
	_mesh(gem, slab, cm, Vector3.ZERO)
	var fr := BoxMesh.new()
	fr.size = Vector3(1.34, 0.9, 0.04)
	_mesh(gem, fr, _emit_mat(_oc(own), 0.55), Vector3.ZERO)
	var diamond: MeshInstance3D = null
	if int(m["type"]) == 1:
		var dm := SphereMesh.new()
		dm.radius = 0.34
		dm.height = 0.7
		dm.radial_segments = 4
		dm.rings = 2
		diamond = _mesh(gem, dm, _add_mat(Color("#fff0a0"), 0.95), Vector3.ZERO)
	var gl := SphereMesh.new()
	gl.radius = 0.8
	gl.height = 1.6
	var glow: MeshInstance3D = _mesh(g, gl, _add_mat(Color("#fff0a0"), 0.0), Vector3(0, BEAM_Y, 0))
	var ang: float = -float(turns[i]) * PI / 4.0
	gem.rotation.y = ang
	lvl_mirrors.append({"g": g, "gem": gem, "cm": cm, "glow": glow, "ang": ang, "flash": 0.0, "diamond": diamond})

func _build_golem(gi: int) -> void:
	var gc: Vector2i = golems[gi] as Vector2i
	var g := Node3D.new()
	g.position = _cell_pos(float(gc.x), float(gc.y), 0.0)
	level_root.add_child(g)
	var blk: CollisionObject3D = _cell_block(gc.x, gc.y)
	var hold := Node3D.new()
	g.add_child(hold)
	var bb := BoxMesh.new()
	bb.size = Vector3(1.1, 1.0, 0.9)
	var body_m: MeshInstance3D = _mesh(hold, bb, mat_moss, Vector3(0, 0.6, 0))
	var hb := BoxMesh.new()
	hb.size = Vector3(0.62, 0.5, 0.6)
	var head_m: MeshInstance3D = _mesh(hold, hb, mat_moss, Vector3(0, 1.35, 0))
	if _attach_glb(hold, "creature_golem_mossy", 1.6, true, 0.0, "idle"):
		body_m.visible = false
		head_m.visible = false
	var sh := SphereMesh.new()
	sh.radius = 1.0
	sh.height = 2.0
	var shm: StandardMaterial3D = _alpha_mat(Color("#4ade80"), 0.4)
	var shield: MeshInstance3D = _mesh(g, sh, shm, Vector3(0, 0.95, 0))
	lvl_golems.append({"g": g, "hold": hold, "shield": shield, "mat": shm, "pop": 1.0, "blk": blk})

func _build_target(cell: Vector2i, col: Color) -> Dictionary:
	var g := Node3D.new()
	g.position = _cell_pos(float(cell.x), float(cell.y), 0.0)
	level_root.add_child(g)
	_cell_block(cell.x, cell.y)
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.45
	cyl.bottom_radius = 0.62
	cyl.height = 0.8
	_mesh(g, cyl, mat_stone_dark, Vector3(0, 0.4, 0))
	var dm := SphereMesh.new()
	dm.radius = 0.42
	dm.height = 0.84
	dm.radial_segments = 4
	dm.rings = 2
	var mat: StandardMaterial3D = _emit_mat(col, 0.1)
	var d: MeshInstance3D = _mesh(g, dm, mat, Vector3(0, 1.25, 0))
	d.scale = Vector3(1, 1.4, 1)
	var gl := SphereMesh.new()
	gl.radius = 0.8
	gl.height = 1.6
	var glow: MeshInstance3D = _mesh(g, gl, _add_mat(col, 0.0), Vector3(0, 1.25, 0))
	return {"g": g, "d": d, "mat": mat, "glow": glow, "lit": 0.0}

func _build_chest(c: int) -> void:
	var cc: Vector2i = chests[c] as Vector2i
	var g := Node3D.new()
	g.position = _cell_pos(float(cc.x), float(cc.y), 0.0)
	g.rotation.y = 0.2
	level_root.add_child(g)
	_cell_block(cc.x, cc.y)
	var bx := BoxMesh.new()
	bx.size = Vector3(0.95, 0.6, 0.65)
	var bm: MeshInstance3D = _mesh(g, bx, _mat(Color("#8b4a16"), 0.6), Vector3(0, 0.3, 0))
	var lid := BoxMesh.new()
	lid.size = Vector3(1.0, 0.25, 0.7)
	var lm: MeshInstance3D = _mesh(g, lid, mat_gold, Vector3(0, 0.72, 0))
	if _attach_glb(g, "anim_party_treasure_chest", 0.85, false, 0.0, "idle"):
		bm.visible = false
		lm.visible = false
	var hl := SphereMesh.new()
	hl.radius = 0.9
	hl.height = 1.8
	var halo: MeshInstance3D = _mesh(g, hl, _add_mat(Color("#ffe27a"), 0.0), Vector3(0, 0.6, 0))
	lvl_chests.append({"g": g, "halo": halo, "lid": lm, "open": false})

func _build_portal() -> void:
	var g := Node3D.new()
	g.position = _cell_pos(float(portal_cell.x), float(portal_cell.y), 0.0)
	level_root.add_child(g)
	var tor := TorusMesh.new()
	tor.inner_radius = 0.76
	tor.outer_radius = 1.04
	var arch: MeshInstance3D = _mesh(g, tor, _emit_mat(Color("#8b5cf6"), 0.6), Vector3(0, 1.15, 0))
	arch.rotation_degrees.x = 90.0
	if _attach_glb(g, "landmark_magic_portal", 2.1, false, 0.0, "idle"):
		arch.visible = false
	var disc := CylinderMesh.new()
	disc.top_radius = 0.85
	disc.bottom_radius = 0.85
	disc.height = 0.04
	var vm: StandardMaterial3D = _add_mat(Color("#a78bfa"), 0.0)
	var vortex: MeshInstance3D = _mesh(g, disc, vm, Vector3(0, 1.15, 0.1))
	vortex.rotation_degrees.x = 90.0
	var sb := BoxMesh.new()
	sb.size = Vector3(1.7, 2.1, 0.06)
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0.49, 0.23, 0.93, 0.45)
	sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var seal: MeshInstance3D = _mesh(g, sb, sm, Vector3(0, 1.15, 0.45))
	var pips: Array = []
	for j in range(tps.size()):
		var ps := SphereMesh.new()
		ps.radius = 0.13
		ps.height = 0.26
		var pmat := StandardMaterial3D.new()
		pmat.albedo_color = Color("#4b3a2a")
		pmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		var p: MeshInstance3D = _mesh(g, ps, pmat, Vector3((float(j) - float(tps.size() - 1) / 2.0) * 0.42, 2.55, 0.1))
		pips.append({"mi": p, "mat": pmat})
	lvl_portal = {"g": g, "vm": vm, "vortex": vortex, "sm": sm, "seal": seal, "pips": pips, "open": 0.0}

func _make_player(s: int) -> CharacterBody3D:
	var cyl := CylinderShape3D.new()
	cyl.radius = pf("radius", 0.3) * CELL
	cyl.height = 1.5
	var body: CharacterBody3D = _make_body("character", cyl, Vector3(0, 0.8, 0)) as CharacterBody3D
	add_child(body)
	var vis := Node3D.new()
	vis.position = Vector3(0, -0.8, 0)
	body.add_child(vis)
	var col: Color = _pc(s)
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.5
	var cmesh: MeshInstance3D = _mesh(vis, cap, _mat(col, 0.6), Vector3(0, 0.85, 0))
	var hs := SphereMesh.new()
	hs.radius = 0.26
	hs.height = 0.52
	var hmesh: MeshInstance3D = _mesh(vis, hs, _mat(Color("#ffe0b8"), 0.7), Vector3(0, 1.7, 0))
	var nz := BoxMesh.new()
	nz.size = Vector3(0.12, 0.12, 0.3)
	var nmesh: MeshInstance3D = _mesh(vis, nz, _mat(col, 0.6), Vector3(0, 1.3, 0.4))
	var ring := TorusMesh.new()
	ring.inner_radius = 0.42
	ring.outer_radius = 0.55
	_mesh(vis, ring, _add_mat(col, 0.85), Vector3(0, 0.05, 0))
	if _attach_glb(vis, HERO_IDS[s], 1.9, false, 0.0, "idle"):
		cmesh.visible = false
		hmesh.visible = false
		nmesh.visible = false
	pvis.append(vis)
	pap[s] = vis.get_meta("ap") if vis.has_meta("ap") else null
	return body

# ---------------------------------------------------------------------------------------------
# Simulation (mirrors the web Game class)
# ---------------------------------------------------------------------------------------------
func _blocked(cx: int, cy: int) -> bool:
	if cx < 0 or cy < 0 or cx >= LW or cy >= LH:
		return true
	var i: int = cy * LW + cx
	var k: int = kind[i]
	if k == 0 or k == 7:
		return false
	if k == 2:
		return not bool(melted[refi[i]])
	return true

func _pcell(s: int) -> Vector2:
	var p: Vector3 = (pbody[s] as CharacterBody3D).position
	return Vector2(p.x / CELL + float(LW - 1) / 2.0, p.z / CELL + float(LH - 1) / 2.0)

func _nearest_mirror(x: float, y: float) -> Dictionary:
	var best: int = -1
	var bd: float = 1e9
	for i in range(mirrors.size()):
		var m: Dictionary = mirrors[i] as Dictionary
		var d: float = Vector2(float(m["x"]) - x, float(m["y"]) - y).length()
		if d < bd:
			bd = d
			best = i
	return {"i": best, "d": bd}

func _say(text: String) -> void:
	msg = text
	msg_t = 2.6

func _is_ai(s: int) -> bool:
	return ai_on and s == ai_slot

func _note_human(s: int) -> void:
	if not ai_fixed and not bool(seen[1 - s]):
		ai_slot = 1 - s
	seen[s] = true
	if bool(seen[0]) and bool(seen[1]) and not ai_fixed:
		ai_on = false
		ai_fixed = true
		_say("Two heroes detected - AI buddy off (Tab toggles)")

func _toggle_ai() -> void:
	ai_on = not ai_on
	ai_fixed = true
	_say("AI buddy " + ("ON" if ai_on else "OFF"))

func _turn(s: int) -> bool:
	var pc: Vector2 = _pcell(s)
	var nm: Dictionary = _nearest_mirror(pc.x, pc.y)
	var ni: int = int(nm["i"])
	if ni < 0 or float(nm["d"]) > pf("reach", 1.7):
		_say("No mirror in reach - walk up to one!")
		events.append({"t": "nomirror"})
		pcd[s] = 0.2
		return false
	var m: Dictionary = mirrors[ni] as Dictionary
	var own: int = int(m["own"])
	if own != 0 and own != s + 1:
		if own == 1:
			_say("Only the Knight (P1) can turn blue mirrors!")
		else:
			_say("Only the Wizard (P2) can turn violet mirrors!")
		events.append({"t": "denied"})
		pcd[s] = 0.3
		return false
	turns[ni] = int(turns[ni]) + 1
	ks[ni] = int(turns[ni]) & 3
	moves += 1
	pcd[s] = pf("turn_cooldown", 0.16)
	touch_t[ni] = clock
	touch_h[ni] = not _is_ai(s)
	last_turn_at = clock
	beam = _trace(ks, melted)
	events.append({"t": "turn", "i": ni, "x": int(m["x"]), "y": int(m["y"])})
	return true

func _stage() -> Dictionary:
	var plan: Dictionary = lv["plan"] as Dictionary
	var st: Array = plan["stages"] as Array
	var mm: int = 0
	for g in range(melted.size()):
		if bool(melted[g]):
			mm |= (1 << g)
	for j in range(st.size()):
		var s: Dictionary = st[j] as Dictionary
		if int(s["f"]) != 0:
			return s
		if (int(s["m"]) & ~mm) != 0:
			return s
	return st[st.size() - 1] as Dictionary

func _hint() -> String:
	if phase != "play" or portal_open:
		return ""
	if clock - last_turn_at < pf("hint_after", 14.0):
		return ""
	var stage: Dictionary = _stage()
	var sk: Array = stage["ks"] as Array
	var names: Array = ["golden", "blue", "violet"]
	var who: Array = ["either hero", "the Knight", "the Wizard"]
	for i in range(mirrors.size()):
		var m: Dictionary = mirrors[i] as Dictionary
		var need: int = (int(sk[i]) - int(ks[i])) & 3
		if need == 0:
			continue
		var own: int = int(m["own"])
		if ai_on and own == ai_slot + 1:
			continue
		var what: String = " prism" if int(m["type"]) == 1 else " mirror"
		return "Hint: %s should turn the %s%s at column %d, row %d (%d more)" % [who[own], names[own], what, int(m["x"]) + 1, int(m["y"]) + 1, need]
	return ""

func _progress(dt: float) -> void:
	var melt_time: float = pf("melt_time", 1.5)
	var changed: bool = false
	for g in range(golems.size()):
		if bool(melted[g]):
			continue
		if bool((beam["golem"] as Array)[g]):
			heat[g] = float(heat[g]) + dt
			if float(heat[g]) >= melt_time:
				melted[g] = true
				changed = true
				score += int(psc("golem", 200.0))
				var gc: Vector2i = golems[g] as Vector2i
				events.append({"t": "golem", "i": g, "x": gc.x, "y": gc.y})
		else:
			heat[g] = maxf(0.0, float(heat[g]) - pf("golem_decay", 1.2) * dt)
	if changed:
		beam = _trace(ks, melted)
	var all_lit: bool = tps.size() > 0
	var btp: Array = beam["tp"] as Array
	for j in range(tps.size()):
		if bool(btp[j]) and not bool(tp_ever[j]):
			tp_ever[j] = true
			score += int(psc("target", 150.0))
			var tc: Vector2i = tps[j] as Vector2i
			events.append({"t": "target", "i": j, "x": tc.x, "y": tc.y})
		if not bool(btp[j]):
			all_lit = false
	if not portal_open:
		if all_lit:
			portal_charge += dt
			if portal_charge >= pf("portal_hold", 0.6):
				portal_open = true
				events.append({"t": "portal", "x": portal_cell.x, "y": portal_cell.y})
		else:
			portal_charge = maxf(0.0, portal_charge - dt * 2.0)
	var btv: Array = beam["tv"] as Array
	for j2 in range(tvs.size()):
		if bool(chest_open[j2]):
			continue
		if bool(btv[j2]):
			vt[j2] = float(vt[j2]) + dt
			if float(vt[j2]) >= pf("vault_hold", 0.4):
				chest_open[j2] = true
				score += int(psc("chest", 500.0))
				var cc: Vector2i = (chests[j2] as Vector2i) if j2 < chests.size() else (tvs[j2] as Vector2i)
				events.append({"t": "chest", "i": j2, "x": cc.x, "y": cc.y})
		else:
			vt[j2] = 0.0

func _clear_level() -> void:
	var par: int = int(((lv["plan"] as Dictionary)["par"]))
	var par_bonus: int = int(psc("par_bonus", 600.0))
	if moves > par:
		par_bonus = maxi(0, par_bonus - (moves - par) * int(psc("par_step", 60.0)))
	var time_bonus: int = int(floor(maxf(0.0, time_left) * psc("time_per_s", 5.0)))
	var clear_pts: int = int(psc("clear", 1000.0))
	score += clear_pts + par_bonus + time_bonus
	bonus = {"clear": clear_pts, "par": par_bonus, "time": time_bonus, "moves": moves, "parMoves": par}
	phase = "clear"
	phase_t = 0.0
	events.append({"t": "clear"})

func _sim(dt: float, hin: Array) -> void:
	dt = minf(maxf(dt, 0.0), 0.05)
	clock += dt
	phase_t += dt
	if msg_t > 0.0:
		msg_t -= dt
	if phase == "play":
		time_used += dt
		time_left -= dt
		for s in range(2):
			var inp: Dictionary = hin[s] as Dictionary
			pcd[s] = float(pcd[s]) - dt
			_move_player(s, float(inp["ax"]), float(inp["ay"]), dt)
			if bool(inp["act"]) and float(pcd[s]) <= 0.0:
				_turn(s)
		_progress(dt)
		if portal_open:
			var both: bool = true
			for s2 in range(2):
				var pc: Vector2 = _pcell(s2)
				if pc.distance_to(Vector2(float(portal_cell.x), float(portal_cell.y))) > pf("enter_radius", 0.95):
					both = false
			enter_t = enter_t + dt if both else 0.0
			if enter_t >= pf("enter_hold", 0.5):
				_clear_level()
		if phase == "play" and time_left <= 0.0:
			time_left = 0.0
			lives -= 1
			phase = "lose"
			phase_t = 0.0
			events.append({"t": "lose"})
	elif phase == "clear":
		if phase_t >= pf("clear_delay", 4.0):
			if level_idx + 1 < levels.size():
				_load_level(level_idx + 1)
			else:
				phase = "win"
				phase_t = 0.0
				final_score = score
				events.append({"t": "win"})
	elif phase == "lose":
		if phase_t >= pf("retry_delay", 3.0):
			if lives > 0:
				score = score_start
				_load_level(level_idx)
			else:
				phase = "over"
				phase_t = 0.0
				events.append({"t": "over"})

func _move_player(s: int, ax_in: float, ay_in: float, dt: float) -> void:
	var ax: float = ax_in
	var ay: float = ay_in
	var m: float = sqrt(ax * ax + ay * ay)
	if m > 1.0:
		ax /= m
		ay /= m
		m = 1.0
	var k: float = 1.0 - exp(-pf("accel", 16.0) * dt)
	var v: Vector2 = pvel[s] as Vector2
	var spd: float = pf("speed", 4.4)
	v.x += (ax * spd - v.x) * k
	v.y += (ay * spd - v.y) * k
	var body: CharacterBody3D = pbody[s] as CharacterBody3D
	body.velocity = Vector3(v.x * CELL, 0.0, v.y * CELL)
	body.move_and_slide()
	# keep the sim velocity honest when the body is blocked
	var real: Vector3 = body.get_real_velocity()
	if absf(real.x / CELL) < absf(v.x) * 0.5:
		v.x = real.x / CELL
	if absf(real.z / CELL) < absf(v.y) * 0.5:
		v.y = real.z / CELL
	body.position.y = 0.8
	pvel[s] = v
	pmoving[s] = absf(v.x) + absf(v.y) > 0.4
	if m > 0.2:
		var da: float = atan2(ax, ay) - float(pface[s])
		while da > PI:
			da -= TAU
		while da < -PI:
			da += TAU
		pface[s] = float(pface[s]) + da * minf(1.0, dt * 14.0)

# ---------------------------------------------------------------------------------------------
# AI buddy
# ---------------------------------------------------------------------------------------------
func _bfs(srcs: Array) -> PackedInt32Array:
	var d := PackedInt32Array()
	d.resize(LW * LH)
	for i in range(LW * LH):
		d[i] = -1
	var q: Array = []
	for c in srcs:
		if d[int(c)] < 0:
			d[int(c)] = 0
			q.append(int(c))
	var h: int = 0
	var ox: Array = [1, -1, 0, 0]
	var oy: Array = [0, 0, 1, -1]
	while h < q.size():
		var c2: int = int(q[h])
		h += 1
		var cx: int = c2 % LW
		var cy: int = c2 / LW
		for k in range(4):
			var nx: int = cx + int(ox[k])
			var ny: int = cy + int(oy[k])
			if _blocked(nx, ny):
				continue
			var ni: int = ny * LW + nx
			if d[ni] < 0:
				d[ni] = d[c2] + 1
				q.append(ni)
	return d

func _stand_cells(i: int) -> Array:
	var out: Array = []
	var m: Dictionary = mirrors[i] as Dictionary
	var lim: float = pf("reach", 1.7) * 0.85
	for cy in range(LH):
		for cx in range(LW):
			if _blocked(cx, cy):
				continue
			if Vector2(float(cx) - float(m["x"]), float(cy) - float(m["y"])).length() > lim:
				continue
			if int(_nearest_mirror(float(cx), float(cy))["i"]) != i:
				continue
			out.append(cy * LW + cx)
	return out

func _ai_plan(s: int) -> void:
	ai_goal_kind[s] = ""
	ai_goal_i[s] = -1
	var pc: Vector2 = _pcell(s)
	var ci: int = roundi(pc.y) * LW + roundi(pc.x)
	if portal_open:
		ai_goal_kind[s] = "portal"
		ai_field[s] = _bfs([portal_cell.y * LW + portal_cell.x])
		return
	var stage: Dictionary = _stage()
	var sk: Array = stage["ks"] as Array
	var best_d: int = 1000000
	for i in range(mirrors.size()):
		var m: Dictionary = mirrors[i] as Dictionary
		if ((int(sk[i]) - int(ks[i])) & 3) == 0:
			continue
		var own: int = int(m["own"])
		if own != 0 and own != s + 1:
			continue
		if own == 0 and bool(touch_h[i]) and clock - float(touch_t[i]) < pf("ai_free_lock", 8.0):
			continue
		var cells: Array = _stand_cells(i)
		if cells.is_empty():
			continue
		var f: PackedInt32Array = _bfs(cells)
		var dd: int = f[ci] if ci >= 0 and ci < f.size() else -1
		if dd < 0:
			continue
		if dd < best_d:
			best_d = dd
			ai_goal_kind[s] = "mirror"
			ai_goal_i[s] = i
			ai_field[s] = f

func _ai_input(s: int, dt: float) -> Dictionary:
	var out: Dictionary = {"ax": 0.0, "ay": 0.0, "act": false}
	if phase != "play":
		return out
	ai_t[s] = float(ai_t[s]) - dt
	ai_press[s] = float(ai_press[s]) - dt
	if float(ai_t[s]) <= 0.0:
		ai_t[s] = 0.25
		_ai_plan(s)
	if String(ai_goal_kind[s]) == "":
		return out
	var pc: Vector2 = _pcell(s)
	var px: int = roundi(pc.x)
	var py: int = roundi(pc.y)
	var f: PackedInt32Array = ai_field[s] as PackedInt32Array
	if f.size() != LW * LH or px < 0 or py < 0 or px >= LW or py >= LH:
		ai_t[s] = 0.0
		return out
	var here: int = f[py * LW + px]
	if here < 0:
		ai_t[s] = 0.0
		return out
	if here == 0:
		out["ax"] = clampf((float(px) - pc.x) * 5.0, -1.0, 1.0)
		out["ay"] = clampf((float(py) - pc.y) * 5.0, -1.0, 1.0)
		if String(ai_goal_kind[s]) == "mirror":
			var nm: Dictionary = _nearest_mirror(pc.x, pc.y)
			if int(nm["i"]) == int(ai_goal_i[s]) and float(nm["d"]) <= pf("reach", 1.7) * 0.95 and float(ai_press[s]) <= 0.0:
				out["act"] = true
				ai_press[s] = pf("ai_press", 0.45)
		return out
	var ox: Array = [1, -1, 0, 0]
	var oy: Array = [0, 0, 1, -1]
	for k in range(4):
		var nx: int = px + int(ox[k])
		var ny: int = py + int(oy[k])
		if _blocked(nx, ny):
			continue
		if f[ny * LW + nx] == here - 1:
			var v := Vector2(float(nx) - pc.x, float(ny) - pc.y)
			var ln: float = v.length()
			if ln < 0.0001:
				ln = 1.0
			out["ax"] = v.x / ln
			out["ay"] = v.y / ln
			break
	return out

# ---------------------------------------------------------------------------------------------
# Input
# ---------------------------------------------------------------------------------------------
func _read_human(s: int) -> Dictionary:
	var ax: float = 0.0
	var ay: float = 0.0
	var act_now: bool = false
	if s == 0:
		var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
		var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
		var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
		var d: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
		ax = (1.0 if r else 0.0) - (1.0 if l else 0.0)
		ay = (1.0 if d else 0.0) - (1.0 if u else 0.0)
		act_now = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump") or (Input.is_action_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER))
	else:
		ax = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
		ay = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)
		act_now = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	for dev in Input.get_connected_joypads():
		if int(dev) % 2 != s:
			continue
		var jx: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var jy: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(jx) < 0.18:
			jx = 0.0
		if absf(jy) < 0.18:
			jy = 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			jx += 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			jx -= 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			jy += 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
			jy -= 1.0
		ax += jx
		ay += jy
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_A):
			act_now = true
	ax = clampf(ax, -1.0, 1.0)
	ay = clampf(ay, -1.0, 1.0)
	var act_edge: bool = act_now and not bool(prev_act[s])
	prev_act[s] = act_now
	var has: bool = absf(ax) + absf(ay) > 0.01 or act_edge
	return {"ax": ax, "ay": ay, "act": act_edge, "has": has}

func _physics_process(delta: float) -> void:
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab:
		_toggle_ai()
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r:
		_reset_game()
	prev_r = r_now
	var hin: Array = [_read_human(0), _read_human(1)]
	for s in range(2):
		if bool((hin[s] as Dictionary)["has"]):
			_note_human(s)
	var inp: Array = []
	for s2 in range(2):
		var h: Dictionary = hin[s2] as Dictionary
		if not bool(h["has"]) and _is_ai(s2):
			inp.append(_ai_input(s2, delta))
		else:
			inp.append(h)
	_sim(delta, inp)

# ---------------------------------------------------------------------------------------------
# Visuals, events, HUD
# ---------------------------------------------------------------------------------------------
func _sfx(kind_name: String) -> void:
	if sfx != null and sfx.has_method("play_sfx"):
		sfx.call("play_sfx", kind_name)

func _bark(clip: String) -> void:
	var now: float = Time.get_ticks_msec() / 1000.0
	if now - bark_last < 3.2:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_last = now
	bark_player.stream = stream
	bark_player.play()

func _burst(pos: Vector3, col: Color, size: float, sparks: int) -> void:
	var st := SphereMesh.new()
	st.radius = 0.5
	st.height = 1.0
	var sm: StandardMaterial3D = _add_mat(col, 0.9)
	var star: MeshInstance3D = _mesh(self, st, sm, pos)
	fx_list.append({"n": star, "t": 0.0, "dur": 0.5, "kind": "star", "size": 2.0 * size, "mat": sm, "vel": Vector3.ZERO})
	var rt := TorusMesh.new()
	rt.inner_radius = 0.82
	rt.outer_radius = 1.0
	var rmat: StandardMaterial3D = _add_mat(col, 0.9)
	var ring: MeshInstance3D = _mesh(self, rt, rmat, Vector3(pos.x, 0.1, pos.z))
	fx_list.append({"n": ring, "t": 0.0, "dur": 0.7, "kind": "ring", "size": 2.2 * size, "mat": rmat, "vel": Vector3.ZERO})
	for i in range(sparks):
		var sp := SphereMesh.new()
		sp.radius = 0.1
		sp.height = 0.2
		var spm: StandardMaterial3D = _add_mat(col, 0.9)
		var node: MeshInstance3D = _mesh(self, sp, spm, pos)
		var a: float = randf() * TAU
		var v: float = (1.5 + randf() * 3.5) * size
		fx_list.append({"n": node, "t": 0.0, "dur": 0.8, "kind": "spark", "size": 1.0, "mat": spm, "vel": Vector3(cos(a) * v, 2.0 + randf() * 3.0, sin(a) * v)})

func _update_fx(dt: float) -> void:
	var i: int = fx_list.size() - 1
	while i >= 0:
		var f: Dictionary = fx_list[i] as Dictionary
		var node: MeshInstance3D = f["n"] as MeshInstance3D
		var t: float = float(f["t"]) + dt
		f["t"] = t
		var k: float = minf(1.0, t / float(f["dur"]))
		var m: StandardMaterial3D = f["mat"] as StandardMaterial3D
		var fk: String = String(f["kind"])
		if fk == "star":
			node.scale = Vector3.ONE * float(f["size"]) * (0.35 + k * 0.9)
			m.albedo_color.a = (1.0 - k) * 0.9
		elif fk == "ring":
			var sc: float = float(f["size"]) * (0.2 + k * 1.6)
			node.scale = Vector3(sc, 1.0, sc)
			m.albedo_color.a = (1.0 - k) * 0.9
		else:
			var vel: Vector3 = f["vel"] as Vector3
			vel.y -= 9.0 * dt
			f["vel"] = vel
			node.position += vel * dt
			node.scale = Vector3.ONE * (1.0 - k * 0.6)
			m.albedo_color.a = (1.0 - k) * 0.9
		if k >= 1.0:
			node.queue_free()
			fx_list.remove_at(i)
		i -= 1

func _handle_events() -> void:
	var evs: Array = events
	events = []
	for e in evs:
		var ev: Dictionary = e as Dictionary
		var t: String = String(ev["t"])
		if t == "level":
			if int(ev["i"]) == 0:
				_bark("guide_coop_join")
		elif t == "turn":
			_sfx("jump")
			_burst(Vector3(_wx(float(ev["x"])), BEAM_Y, _wz(float(ev["y"]))), Color("#fff0a0"), 0.55, 6)
			shake = maxf(shake, 0.05)
			var mi: int = int(ev["i"])
			if mi < lvl_mirrors.size():
				var mdict: Dictionary = lvl_mirrors[mi] as Dictionary
				mdict["flash"] = 1.0
		elif t == "denied":
			_sfx("bump")
			shake = maxf(shake, 0.1)
		elif t == "nomirror":
			_sfx("bank")
		elif t == "golem":
			_sfx("stomp")
			_burst(Vector3(_wx(float(ev["x"])), 1.0, _wz(float(ev["y"]))), Color("#86efac"), 1.3, 18)
			shake = maxf(shake, 0.3)
			var gi: int = int(ev["i"])
			if gi < lvl_golems.size():
				var go: Dictionary = lvl_golems[gi] as Dictionary
				go["pop"] = 0.999
				var blk: Node = go["blk"] as Node
				if blk != null and is_instance_valid(blk):
					blk.queue_free()
				var hold: Node3D = go["hold"] as Node3D
				if hold != null and hold.has_meta("ap"):
					_play_anim(hold.get_meta("ap") as AnimationPlayer, ["stomp"], false)
		elif t == "target":
			_sfx("coin")
			_burst(Vector3(_wx(float(ev["x"])), 1.25, _wz(float(ev["y"]))), Color("#ffd23f"), 1.0, 10)
		elif t == "chest":
			_sfx("coin")
			_burst(Vector3(_wx(float(ev["x"])), 0.8, _wz(float(ev["y"]))), Color("#ffe27a"), 1.2, 16)
			_bark("guide_celebrate")
			var ci: int = int(ev["i"])
			if ci < lvl_chests.size():
				var co: Dictionary = lvl_chests[ci] as Dictionary
				co["open"] = true
				var cg: Node3D = co["g"] as Node3D
				if cg != null and cg.has_meta("ap"):
					_play_anim(cg.get_meta("ap") as AnimationPlayer, ["activate"], false)
		elif t == "portal":
			_sfx("victory")
			_burst(Vector3(_wx(float(ev["x"])), 1.2, _wz(float(ev["y"]))), Color("#c4b5fd"), 1.8, 24)
			_bark("guide_follow")
			shake = maxf(shake, 0.25)
		elif t == "clear":
			_sfx("victory")
			_bark("guide_party_win")
			for s in range(2):
				var pc: Vector2 = _pcell(s)
				_burst(Vector3(_wx(pc.x), 1.0, _wz(pc.y)), _pc(s), 1.4, 14)
		elif t == "lose":
			_sfx("bump")
		elif t == "win":
			_bark("guide_party_win")
			for q in range(6):
				_burst(Vector3((randf() - 0.5) * 18.0, 2.0 + randf() * 3.0, (randf() - 0.5) * 8.0), Color("#ffd23f") if q % 2 == 0 else Color("#c4b5fd"), 1.6, 14)

func _sync_scene(dt: float) -> void:
	var t: float = clock
	for s in range(2):
		var body: CharacterBody3D = pbody[s] as CharacterBody3D
		(pvis[s] as Node3D).rotation.y = float(pface[s])
		var ap: Variant = pap[s]
		if ap != null and is_instance_valid(ap as Object):
			var want: bool = bool(pmoving[s])
			if want != bool(pmove_state[s]):
				pmove_state[s] = want
				if want:
					if not _play_anim(ap as AnimationPlayer, ["walk", "run"], true):
						_play_anim(ap as AnimationPlayer, ["idle"], true)
				else:
					_play_anim(ap as AnimationPlayer, ["idle"], true)
		elif body != null:
			(pvis[s] as Node3D).position.y = -0.8 + (absf(sin(t * 12.0)) * 0.08 if bool(pmoving[s]) else 0.0)
	# mirrors
	for i in range(lvl_mirrors.size()):
		var m: Dictionary = lvl_mirrors[i] as Dictionary
		var target: float = -float(turns[i]) * PI / 4.0
		var ang: float = float(m["ang"])
		ang += (target - ang) * minf(1.0, dt * 14.0)
		m["ang"] = ang
		(m["gem"] as Node3D).rotation.y = ang
		var fl: float = maxf(0.0, float(m["flash"]) - dt * 3.0)
		m["flash"] = fl
		var hit: float = 1.0 if bool((beam["mir"] as Array)[i]) else 0.0
		(m["cm"] as StandardMaterial3D).emission_energy_multiplier = 0.25 + hit * 0.9 + fl * 0.8
		var gm: StandardMaterial3D = (m["glow"] as MeshInstance3D).material_override as StandardMaterial3D
		gm.albedo_color.a += (hit * 0.18 - gm.albedo_color.a) * minf(1.0, dt * 8.0)
		var dmd: Variant = m["diamond"]
		if dmd != null:
			(dmd as Node3D).rotation.y = t * 1.5
	# highlight rings
	for s2 in range(2):
		var pc: Vector2 = _pcell(s2)
		var nm: Dictionary = _nearest_mirror(pc.x, pc.y)
		var hi: MeshInstance3D = lvl_hi[s2] as MeshInstance3D
		if int(nm["i"]) >= 0 and float(nm["d"]) <= pf("reach", 1.7) and phase == "play":
			var mm: Dictionary = mirrors[int(nm["i"])] as Dictionary
			var own: int = int(mm["own"])
			var ok: bool = own == 0 or own == s2 + 1
			hi.visible = true
			hi.position = Vector3(_wx(float(mm["x"])) + (0.06 if s2 == 1 else -0.06), 0.08, _wz(float(mm["y"])))
			var sc: float = (1.0 if ok else 0.8) + sin(t * 6.0 + float(s2) * 2.0) * 0.05
			hi.scale = Vector3(sc, 1.0, sc)
		else:
			hi.visible = false
	# golems
	for g in range(lvl_golems.size()):
		var go: Dictionary = lvl_golems[g] as Dictionary
		var gn: Node3D = go["g"] as Node3D
		var sh: MeshInstance3D = go["shield"] as MeshInstance3D
		var gmat: StandardMaterial3D = go["mat"] as StandardMaterial3D
		if bool(melted[g]):
			var pop: float = maxf(0.0, float(go["pop"]) - dt * 1.6)
			go["pop"] = pop
			sh.visible = false
			gn.scale = Vector3.ONE * maxf(0.001, pop)
			gn.visible = pop > 0.01
		else:
			var h: float = minf(1.0, float(heat[g]) / pf("melt_time", 1.5))
			sh.visible = true
			gmat.albedo_color = Color(0.29 + h * 0.7, 0.87 - h * 0.05, 0.5 - h * 0.3, 0.38 + h * 0.3 + sin(t * 6.0) * 0.04)
			sh.scale = Vector3.ONE * (1.0 - h * 0.18 + sin(t * 3.0 + float(g)) * 0.02)
			(go["hold"] as Node3D).position.x = sin(t * 50.0) * 0.04 * h if h > 0.05 else 0.0
	# targets
	_sync_targets(lvl_tps, beam["tp"] as Array, dt, t)
	_sync_targets(lvl_tvs, beam["tv"] as Array, dt, t)
	for j in range(lvl_chests.size()):
		var c: Dictionary = lvl_chests[j] as Dictionary
		var hm: StandardMaterial3D = (c["halo"] as MeshInstance3D).material_override as StandardMaterial3D
		var goal: float = 0.0
		if bool(c["open"]):
			goal = 0.18
		elif j < vt.size() and bool((beam["tv"] as Array)[j]):
			goal = 0.1 + float(vt[j]) * 0.2
		hm.albedo_color.a += (goal - hm.albedo_color.a) * minf(1.0, dt * 6.0)
	# portal
	if not lvl_portal.is_empty():
		var po: float = float(lvl_portal["open"])
		po += ((1.0 if portal_open else 0.0) - po) * minf(1.0, dt * 3.0)
		lvl_portal["open"] = po
		(lvl_portal["vm"] as StandardMaterial3D).albedo_color.a = po * 0.7
		(lvl_portal["vortex"] as Node3D).rotation.y = t * 2.4
		(lvl_portal["sm"] as StandardMaterial3D).albedo_color.a = 0.45 * (1.0 - po)
		(lvl_portal["seal"] as Node3D).visible = po < 0.98
		var pips: Array = lvl_portal["pips"] as Array
		for q in range(pips.size()):
			var lit: bool = bool((beam["tp"] as Array)[q])
			((pips[q] as Dictionary)["mat"] as StandardMaterial3D).albedo_color = Color("#ffe066") if lit else Color("#4b3a2a")
	if not lvl_src.is_empty():
		(lvl_src["rays"] as Node3D).rotation.y = t * 1.2
	# beam
	var segs: Array = beam["segs"] as Array
	for b in range(beam_pool.size()):
		var bp: Dictionary = beam_pool[b] as Dictionary
		var holder: Node3D = bp["h"] as Node3D
		var spark: MeshInstance3D = bp["spark"] as MeshInstance3D
		if b >= segs.size():
			holder.visible = false
			spark.visible = false
			continue
		var sg: Array = segs[b] as Array
		var x0: float = _wx(float(sg[0]))
		var z0: float = _wz(float(sg[1]))
		var x1: float = _wx(float(sg[2]))
		var z1: float = _wz(float(sg[3]))
		var ddx: float = x1 - x0
		var ddz: float = z1 - z0
		var ln: float = sqrt(ddx * ddx + ddz * ddz)
		if ln < 0.02:
			holder.visible = false
			spark.visible = false
			continue
		holder.visible = true
		holder.position = Vector3((x0 + x1) / 2.0, BEAM_Y, (z0 + z1) / 2.0)
		holder.rotation = Vector3(0.0, -atan2(ddz, ddx), 0.0)
		holder.scale = Vector3(ln, 1.0, 1.0)
		var pulse: float = 0.85 + sin(t * 14.0 + float(b)) * 0.15
		(bp["core"] as Node3D).scale = Vector3(1.0, pulse, pulse)
		((bp["glow"] as MeshInstance3D).material_override as StandardMaterial3D).albedo_color.a = 0.22 + 0.1 * pulse
		spark.visible = true
		spark.position = Vector3(x1, BEAM_Y, z1)
		spark.scale = Vector3.ONE * (0.7 + pulse * 0.4)

func _sync_targets(list: Array, flags: Array, dt: float, t: float) -> void:
	for j in range(list.size()):
		var o: Dictionary = list[j] as Dictionary
		var on: float = 1.0 if bool(flags[j]) else 0.0
		var lit: float = float(o["lit"])
		lit += (on - lit) * minf(1.0, dt * 9.0)
		o["lit"] = lit
		(o["mat"] as StandardMaterial3D).emission_energy_multiplier = 0.1 + lit * 1.6
		((o["glow"] as MeshInstance3D).material_override as StandardMaterial3D).albedo_color.a = lit * 0.3
		var d: Node3D = o["d"] as Node3D
		d.rotation.y = t * 1.8
		d.position.y = 1.25 + sin(t * 2.0 + float(j)) * 0.06

func _banner_text() -> String:
	if phase == "play" and phase_t < 3.2:
		var plan: Dictionary = lv["plan"] as Dictionary
		return "LEVEL %d: %s\n%s\nPar %d turns | Par time %ds" % [level_idx + 1, String(lv["name"]), String(lv["tip"]), int(plan["par"]), int(lv.get("par_time", 60))]
	if phase == "clear" and not bonus.is_empty():
		return "LEVEL CLEAR!\nClear +%d | Par bonus +%d (%d turns vs par %d) | Time bonus +%d" % [int(bonus["clear"]), int(bonus["par"]), int(bonus["moves"]), int(bonus["parMoves"]), int(bonus["time"])]
	if phase == "lose":
		return "The sun slips away...\n" + ("Lives left %d - retrying the level shortly" % lives if lives > 0 else "No lives left")
	if phase == "over":
		return "GAME OVER\nFinal score %d\nPress R to try the temple again" % score
	if phase == "win":
		return "THE TEMPLE SHINES!\nAll %d courtyards solved - final score %d\nPress R to play again" % [levels.size(), final_score]
	return ""

func _update_hud() -> void:
	var plan: Dictionary = lv["plan"] as Dictionary
	var par: int = int(plan["par"])
	hud_title.text = "LEVEL %d/%d\n%s" % [level_idx + 1, levels.size(), String(lv["name"])]
	hud_score.text = "SCORE %d\nLives %d | Time %ds" % [score, maxi(0, lives), int(ceil(maxf(0.0, time_left)))]
	var lit: int = 0
	for v in (beam["tp"] as Array):
		if bool(v):
			lit += 1
	var mel: int = 0
	for v2 in melted:
		if bool(v2):
			mel += 1
	var ch: int = 0
	for v3 in chest_open:
		if bool(v3):
			ch += 1
	var sub: String = "Crystals %d/%d | Golems %d/%d | Vaults %d/%d | Turns %d (par %d)" % [lit, tps.size(), mel, golems.size(), ch, tvs.size(), moves, par]
	if portal_open:
		sub = "PORTAL OPEN - both heroes step into the portal! | Turns %d (par %d)" % [moves, par]
	var note: String = msg if msg_t > 0.0 else _hint()
	hud_sub.text = note if note != "" else sub
	var ai_txt: String = "AI buddy OFF"
	if ai_on:
		ai_txt = "AI buddy ON as " + ("P1 Knight" if ai_slot == 0 else "P2 Wizard")
	hud_hint.text = ai_txt + " (Tab) | P1 WASD + SPACE | P2 Arrows + ENTER | turn the nearest mirror | R restart"
	var bt: String = _banner_text()
	hud_banner.visible = bt != ""
	hud_banner.text = bt

func _process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	_layout_hud()
	_handle_events()
	if beam.is_empty() or level_root == null:
		return
	_sync_scene(dt)
	_update_fx(dt)
	shake = maxf(0.0, shake - dt * 1.6)
	if cam != null:
		cam.position = Vector3(sin(clock * 0.3) * 0.25 + (randf() - 0.5) * shake, 19.0 + sin(clock * 0.4) * 0.12 + (randf() - 0.5) * shake, 11.8)
		cam.look_at(Vector3(0, 0.2, 0.9))
	for i in range(lanterns.size()):
		(lanterns[i] as Node3D).rotation.z = sin(clock * 1.4 + float(i)) * 0.04
	_update_hud()
