# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Living Reef Caretakers (coral_garden_ecosystem), Godot 4 target.
## P1 diver (WASD + Space) swims and tends bleached coral; P2 crab (Arrows + Enter) turns currents and plants coral.
## Both are CharacterBody3D nodes resting on a StaticBody3D sand floor whose top surface sits at y = 0.
## Friends drift with the currents and become safe once they shelter in a blooming coral sanctuary.
const RECIPE_JSON: String = "{\"id\":\"coral_garden_ecosystem\",\"title\":\"Living Reef Caretakers\",\"genre\":\"coral_garden_ecosystem\",\"theme\":{\"sky\":\"#22c3c9\",\"ground\":\"#ecd49a\",\"accent\":\"#ff7a93\"},\"params\":{\"arena_hw\":22,\"arena_hd\":12,\"diver_speed\":7.2,\"diver_accel\":7,\"diver_radius\":0.7,\"diver_current_k\":0.3,\"crab_speed\":6.2,\"current_strength\":3.4,\"current_grace\":5,\"current_ramp\":4,\"tend_radius\":3.4,\"tend_rate\":0.11,\"symb_bonus\":0.3,\"spread_radius\":7,\"spread_rate\":0.015,\"sanct_radius\":4.8,\"sanct_cap\":2,\"seek_radius\":8,\"seek_pull\":0.9,\"call_radius\":8,\"call_pull\":0.85,\"wander\":0.5,\"friend_drag\":2.2,\"wall_push\":1.2,\"gate_reach\":3.6,\"act_cd\":0.45,\"frag_start\":1,\"frag_max\":5,\"frag_per_bloom\":1,\"plant_gap\":3.2,\"plant_bloom\":0.35,\"coral_cap\":14,\"chest_radius\":2.4,\"chest_points\":400,\"chest_frags\":2,\"chest_stay\":3,\"bloom_points\":300,\"shelter_points\":250,\"combo_window\":8,\"combo_max\":5,\"time_bonus\":5,\"coral_bonus\":50,\"clear_pause\":3.6,\"intro_auto\":2.5,\"kinds\":{\"clownfish\":{\"size\":1.3,\"speed\":2.6,\"sus\":1,\"y\":1.2,\"pts\":250},\"seahorse\":{\"size\":1.7,\"speed\":2,\"sus\":1.15,\"y\":1.5,\"pts\":300},\"turtle\":{\"size\":1.9,\"speed\":1.9,\"sus\":0.65,\"y\":0.9,\"pts\":300},\"dolphin\":{\"size\":3,\"speed\":3.2,\"sus\":0.45,\"y\":1.9,\"pts\":400},\"whale\":{\"size\":3.6,\"speed\":2.3,\"sus\":0.4,\"y\":1.9,\"pts\":500}},\"levels\":[{\"name\":\"Sunny Shallows\",\"time\":150,\"quota\":5,\"corals\":[[-13,-6,0.7],[-4,5,0],[3,-5,0],[12,6,0],[16,-4,0]],\"gates\":[[-16,4,7,3.5,2],[10,-8,5.5,4,3]],\"friends\":[[\"clownfish\",-10,3],[\"clownfish\",-1,0],[\"seahorse\",9,-6],[\"clownfish\",14,3],[\"turtle\",-9,-8],[\"seahorse\",0,8],[\"turtle\",4,3]],\"chest\":[-18,-9,25]},{\"name\":\"Kelp Channel\",\"time\":160,\"quota\":7,\"corals\":[[-16,-7,0.5],[-8,5,0],[-1,-3,0],[6,8,0],[13,-6,0],[18,5,0]],\"gates\":[[-14,4,7,3.5,2],[3,-9,6,4,3],[16,0,5,6,0]],\"friends\":[[\"clownfish\",-12,2],[\"seahorse\",-3,5],[\"clownfish\",2,-8],[\"turtle\",8,-2],[\"seahorse\",12,-7],[\"clownfish\",15,2],[\"turtle\",-8,-6],[\"clownfish\",5,7],[\"dolphin\",-17,-2],[\"clownfish\",-16,-9]],\"chest\":[20,10,28]},{\"name\":\"Open Blue\",\"time\":170,\"quota\":9,\"corals\":[[-18,-8,0.5],[-10,7,0],[-3,-5,0],[4,6,0],[10,-9,0],[17,7,0],[19,-3,0]],\"gates\":[[-15,-3,7,4,2],[2,-9,5,4,3],[8,5,5,3.5,0],[18,-5,5,4,1]],\"friends\":[[\"clownfish\",-12,-6],[\"seahorse\",-8,3],[\"turtle\",-4,-9],[\"dolphin\",0,2],[\"whale\",6,-2],[\"clownfish\",10,3],[\"seahorse\",13,-6],[\"turtle\",16,5],[\"dolphin\",-14,8],[\"clownfish\",3,-7],[\"whale\",-6,-3],[\"seahorse\",19,9]],\"chest\":[0,10,35]}],\"hints\":[\"Healthy coral hosts more fish: tend the pale coral until its color returns!\",\"Bleached coral turns white when the water is too warm. Gentle care brings it back to bloom.\",\"Fish and coral help each other. That teamwork is called symbiosis!\",\"Currents carry food, but they can sweep small friends away. Crab, turn the current!\",\"Clownfish and coral are partners: sheltered friends make nearby coral heal faster.\",\"A blooming coral is a sanctuary. Guide friends inside its glowing ring!\"]}}"
const ASSET_IDS: Dictionary = {
	"diver": "human_diver_reef", "crab": "animal_crab_reef", "clownfish": "animal_clownfish", "seahorse": "animal_seahorse",
	"turtle": "animal_turtle", "dolphin": "animal_dolphin", "whale": "animal_whale_baby", "chest": "anim_party_treasure_chest"
}
const ASSET_ROT: Dictionary = {
	"crab": Vector3(-PI / 2.0, 0.0, 0.0), "seahorse": Vector3(0.0, 0.0, PI / 2.0), "dolphin": Vector3(0.0, 0.0, -PI / 2.0)
}
const ASSET_CLIPS: Dictionary = {
	"diver": ["swim", "idle"], "crab": ["scuttle", "idle"], "clownfish": ["swim", "idle"], "seahorse": ["bob", "idle"],
	"turtle": ["walk", "idle"], "dolphin": ["swim", "idle"], "whale": ["swim", "idle"], "chest": ["idle"]
}
const FB_COLOR: Dictionary = {
	"diver": "#0ea5e9", "crab": "#ef4444", "clownfish": "#fb923c", "seahorse": "#fde047", "turtle": "#4ade80",
	"dolphin": "#7dd3fc", "whale": "#93c5fd", "chest": "#b45309"
}
const DIRS: Array = [Vector2(1.0, 0.0), Vector2(0.0, 1.0), Vector2(-1.0, 0.0), Vector2(0.0, -1.0)]
class Coral:
	var x: float = 0.0; var z: float = 0.0; var bloom: float = 0.0; var node: Node3D = null
	var mat: StandardMaterial3D = null; var ring: MeshInstance3D = null; var ring_mat: StandardMaterial3D = null; var bar: Node3D = null
	var fill: MeshInstance3D = null; var count: int = 0; var flash: float = 0.0; var tint: Color = Color(1, 1, 1)
	var done: bool = false; var ph: float = 0.0
class Gate:
	var cx: float = 0.0; var cz: float = 0.0; var hx: float = 0.0; var hz: float = 0.0
	var dir: int = 0; var ang: float = 0.0; var node: Node3D = null; var arrow: Node3D = null
	var reach: MeshInstance3D = null; var parts: Array = []; var ppos: Array = []
class Ent:
	var kind: String = ""; var x: float = 0.0; var z: float = 0.0; var vx: float = 0.0
	var vz: float = 0.0; var face: float = 0.0; var safe: bool = false; var gone: bool = false
	var coral: Coral = null; var ang: float = 0.0; var orbit: float = 2.0; var ph: float = 0.0
	var cur: Vector2 = Vector2.ZERO; var flash: float = 0.0; var size: float = 1.0; var speed: float = 2.0
	var sus: float = 1.0; var hy: float = 1.0; var pts: int = 250; var tending: bool = false
	var node: Node3D = null; var wrap: Node3D = null; var shadow: MeshInstance3D = null; var anim: AnimationPlayer = null
	var idle_clip: String = ""; var act_clip: String = ""
var P: Dictionary = {}; var TH: Dictionary = {}; var HW: float = 22.0; var HD: float = 12.0
var phase: String = "intro"; var t: float = 0.0; var intro_t: float = 0.0; var lvl: int = 0
var score: int = 0; var combo: int = 0; var combo_t: float = 0.0; var best: int = 0
var ai_on: bool = true; var ai_role: String = "BOTH"; var hint_text: String = ""; var hint_t: float = 0.0
var hint_idx: int = 0; var shake: float = 0.0; var end_t: float = 0.0; var frags: int = 0
var act2_prev: bool = false; var cd_crab: float = 0.0; var turned: bool = false; var seen_p1: bool = false
var seen_p2: bool = false; var last_h1: float = -99.0; var last_h2: float = -99.0; var p1x: float = 0.0
var p1z: float = 0.0; var p1a: bool = false; var p2x: float = 0.0; var p2z: float = 0.0
var p2a: bool = false; var tab_prev: bool = false; var r_prev: bool = false; var hud_t: float = 0.0
var L_def: Dictionary = {}; var L_t: float = 0.0; var L_left: float = 100.0; var L_sheltered: int = 0
var L_swept: int = 0; var L_quota: int = 4; var L_slack: int = 2; var L_blooms: int = 0
var L_bonus: int = 0; var corals: Array = []; var gates: Array = []; var friends: Array = []
var chest: Ent = null; var chest_state: String = "wait"; var chest_x: float = 0.0; var chest_z: float = 0.0
var chest_at: float = 30.0; var chest_t: float = 0.0; var crab_near: Gate = null; var world: Node3D = null
var diver: Ent = null; var crab: Ent = null; var diver_body: CharacterBody3D = null; var crab_body: CharacterBody3D = null
var cam: Camera3D = null; var env: Environment = null; var key_light: DirectionalLight3D = null; var rng: RandomNumberGenerator = null
var tex_glow: GradientTexture2D = null; var kelp: Array = []; var fx_nodes: Array = []; var fx_mats: Array = []
var fx_vel: Array = []; var fx_t: Array = []; var fx_life: Array = []; var fx_sc: Array = []
var fx_head: int = 0; var pops: Array = []; var pop_head: int = 0; var hud_tl: Label = null
var hud_hint: Label = null; var hud_score: Label = null; var hud_sub: Label = null; var hud_end: Label = null
var sfx: Node = null; var sfx_script: Resource = null; var sfx_life: float = 0.0; var voice_player: AudioStreamPlayer = null
var voice_at: Dictionary = {}; var _gltf_docs: Array = []; var _gltf_states: Array = []; var _gltf_cache: Dictionary = {}
func _pf(k: String) -> float:
	return float(P.get(k, 0.0))
func _col(hex: String) -> Color:
	return Color.html(hex)
func _clampf2(v: float, a: float, b: float) -> float:
	return clampf(v, a, b)
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON); var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {}); TH = root_d.get("theme", {})
	HW = _pf("arena_hw"); HD = _pf("arena_hd")
	rng = RandomNumberGenerator.new(); rng.seed = 24681357
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	_make_textures()
	_setup_env()
	_build_floor()
	_build_decor()
	_build_players()
	_build_fx()
	_build_hud()
	_start_game()
func _make_textures() -> void:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	tex_glow = GradientTexture2D.new(); tex_glow.gradient = g
	tex_glow.fill = GradientTexture2D.FILL_RADIAL; tex_glow.fill_from = Vector2(0.5, 0.5)
	tex_glow.fill_to = Vector2(1.0, 0.5); tex_glow.width = 64
	tex_glow.height = 64
func _mat(c: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = rough
	return m
func _glow_mat(c: Color, glow: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.disable_fog = true; m.albedo_color = c
	if glow:
		m.albedo_texture = tex_glow
	return m
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh; mi.material_override = m
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new()
	s.radius = r; s.height = r * 2.0
	s.radial_segments = 12; s.rings = 6
	var mi: MeshInstance3D = _mi(s, _mat(c), pos, parent)
	mi.scale = sc
	return mi
func _box(size: Vector3, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	return _mi(b, _mat(c), pos, parent)
func _cone(r: float, h: float, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var cy := CylinderMesh.new()
	cy.top_radius = 0.0; cy.bottom_radius = r
	cy.height = h; cy.radial_segments = 6
	return _mi(cy, m, pos, parent)
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var b: Node3D = null
	if kind == "character":
		b = CharacterBody3D.new()
	else:
		b = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	b.add_child(cs)
	b.position = pos
	add_child(b)
	return b
func _box_shape(size: Vector3) -> BoxShape3D:
	var s := BoxShape3D.new()
	s.size = size
	return s
func _sph_shape(r: float) -> SphereShape3D:
	var s := SphereShape3D.new()
	s.radius = r
	return s
func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm)
		remove_child(old)
		old.free()
func _setup_env() -> void:
	_clear_named("WorldEnvironment")
	_clear_named("Camera3D")
	_clear_named("Floor")
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"; env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = _col(String(TH.get("sky", "#22c3c9")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#e6fbff")
	env.ambient_light_energy = 0.3; env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12; env.glow_enabled = true
	env.glow_intensity = 0.2; env.fog_enabled = true
	env.fog_light_color = _col(String(TH.get("sky", "#22c3c9")))
	env.fog_density = 0.0045; we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = _col("#fff1d0")
	key_light.light_energy = 0.28; key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 80.0
	add_child(key_light)
	key_light.rotation_degrees = Vector3(-62.0, 25.0, 0.0)
	var rim := DirectionalLight3D.new()
	rim.light_color = _col("#ffb48a")
	rim.light_energy = 0.07
	add_child(rim)
	rim.rotation_degrees = Vector3(-25.0, 200.0, 0.0); cam = Camera3D.new()
	cam.name = "Camera3D"; cam.fov = 45.0
	cam.near = 0.5; cam.far = 220.0
	cam.position = Vector3(0.0, 27.0, 19.0)
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.0, 1.0), Vector3.UP)
	cam.current = true
func _build_floor() -> void:
	var fl: Node3D = _make_body("static", _box_shape(Vector3(64.0, 1.0, 42.0)), Vector3(0.0, -0.5, 0.0))
	fl.name = "Floor"
	var fm := BoxMesh.new()
	fm.size = Vector3(64.0, 1.0, 42.0)
	_mi(fm, _mat(_col(String(TH.get("ground", "#ecd49a"))), 0.96), Vector3.ZERO, fl)
	var wp := PlaneMesh.new()
	wp.size = Vector2(120.0, 80.0)
	var wm: StandardMaterial3D = _glow_mat(Color(0.05, 0.65, 0.79, 0.2), false)
	wm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	_mi(wp, wm, Vector3(0.0, 5.0, 0.0), self).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func _build_decor() -> void:
	for i in range(40):
		var s: MeshInstance3D = _sph(1.0, _col("#ecd49a") if i % 3 != 0 else _col("#ead08e"), Vector3(1.5 + rng.randf() * 3.0, 0.14 + rng.randf() * 0.2, 1.0 + rng.randf() * 1.8), Vector3((rng.randf() - 0.5) * 60.0, -0.1, (rng.randf() - 0.5) * 38.0), self)
		s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in range(44):
		var side: float = 1.0 if i % 2 == 1 else -1.0; var on_z: bool = i % 4 < 2; var h: float = 2.0 + rng.randf() * 3.0
		var piv := Node3D.new()
		var px: float = (rng.randf() - 0.5) * 56.0 if on_z else side * (HW + 2.0 + rng.randf() * 5.0)
		var pz: float = side * (HD + 2.5 + rng.randf() * 4.0) if on_z else (rng.randf() - 0.5) * 36.0
		piv.position = Vector3(px, 0.0, pz)
		piv.set_meta("ph", rng.randf() * 6.0)
		add_child(piv)
		var cy := CylinderMesh.new()
		cy.top_radius = 0.05; cy.bottom_radius = 0.18
		cy.height = h; cy.radial_segments = 5
		_mi(cy, _mat(_col("#16a34a") if i % 3 != 0 else _col("#65a30d")), Vector3(0.0, h / 2.0, 0.0), piv)
		_sph(0.28, _col("#34d399"), Vector3.ONE, Vector3(0.0, h, 0.0), piv)
		kelp.append(piv)
	for i in range(16):
		var rs: float = 1.2 + rng.randf() * 1.6; var sgn: float = -1.0 if rng.randf() < 0.5 else 1.0
		_sph(rs, _col("#5b7f86") if i % 2 == 1 else _col("#7aa0a6"), Vector3(1.0, 0.8, 1.0), Vector3(sgn * (HW + 3.0 + rng.randf() * 7.0), 0.4, (rng.randf() - 0.5) * 36.0), self)
func _build_players() -> void:
	_clear_named("Player")
	_clear_named("Player2")
	var rd: float = _pf("diver_radius")
	diver_body = _make_body("character", _sph_shape(rd), Vector3(-18.0, rd + 0.02, 0.0)) as CharacterBody3D
	diver_body.name = "Player"; diver_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	crab_body = _make_body("character", _sph_shape(0.6), Vector3(-16.0, 0.62, 3.0)) as CharacterBody3D; crab_body.name = "Player2"
	crab_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; diver = _new_ent("diver", 2.6)
	crab = _new_ent("crab", 1.5)
	_dress(diver)
	_dress(crab)
func _build_fx() -> void:
	for i in range(40):
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), true)
		sm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		var q := QuadMesh.new()
		q.size = Vector2(1.2, 1.2)
		var mi: MeshInstance3D = _mi(q, sm, Vector3.ZERO, self)
		mi.visible = false; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fx_nodes.append(mi)
		fx_mats.append(sm)
		fx_vel.append(Vector3.ZERO)
		fx_t.append(9.0)
		fx_life.append(1.0)
		fx_sc.append(1.0)
	for i in range(8):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true
		lb.font_size = 56; lb.pixel_size = 0.012
		lb.outline_size = 12; lb.visible = false
		add_child(lb)
		pops.append({"n": lb, "t": 9.0, "x": 0.0, "y": 0.0, "z": 0.0})
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_tl = _label(cl, 15, HORIZONTAL_ALIGNMENT_LEFT); hud_hint = _label(cl, 18, HORIZONTAL_ALIGNMENT_CENTER)
	hud_score = _label(cl, 15, HORIZONTAL_ALIGNMENT_RIGHT); hud_sub = _label(cl, 13, HORIZONTAL_ALIGNMENT_CENTER)
	hud_end = _label(cl, 26, HORIZONTAL_ALIGNMENT_CENTER); hud_end.text = ""
	hud_end.visible = false
	hud_sub.text = "P1 diver: W A S D swim, hold Space tend coral | P2 crab: Arrows move, Enter turn current / plant coral | Tab AI buddy | R reset"
	hud_hint.text = "Healthy coral hosts more fish!"
	_layout_hud()
func _label(parent: Node, fs: int, al: int) -> Label:
	var l := Label.new()
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.94, 1.0, 0.98))
	l.add_theme_color_override("font_outline_color", Color(0.02, 0.2, 0.24))
	l.add_theme_constant_override("outline_size", 6)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(l)
	return l
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0); hud_tl.size = Vector2(164.0, 110.0)
	hud_hint.position = Vector2(180.0, 8.0); hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 56.0)
	hud_score.position = Vector2(vs.x - 190.0, 10.0); hud_score.size = Vector2(180.0, 90.0)
	hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0); hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 40.0)
	hud_end.position = Vector2(vs.x * 0.5 - 260.0, vs.y * 0.5 - 150.0); hud_end.size = Vector2(520.0, 280.0)
func _collect_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_collect_meshes(c, out)
func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null
func _fallback(kind: String, size: float) -> Node3D:
	var g := Node3D.new()
	var c: Color = _col(String(FB_COLOR.get(kind, "#ffffff")))
	var k: float = size / 2.0
	if kind == "diver":
		_sph(0.5, c, Vector3(1.6, 0.7, 0.8), Vector3.ZERO, g)
		_sph(0.3, _col("#fde68a"), Vector3.ONE, Vector3(0.9, 0.0, 0.0), g)
		_box(Vector3(0.5, 0.08, 0.3), _col("#ff7a93"), Vector3(-1.0, -0.1, 0.0), g)
	elif kind == "crab":
		_sph(0.5, c, Vector3(1.3, 0.6, 1.0), Vector3(0.0, 0.3, 0.0), g)
		_sph(0.2, _col("#f87171"), Vector3.ONE, Vector3(0.65, 0.4, 0.5), g)
		_sph(0.2, _col("#f87171"), Vector3.ONE, Vector3(0.65, 0.4, -0.5), g)
	elif kind == "chest":
		_box(Vector3(1.3, 0.7, 0.9), c, Vector3(0.0, 0.35, 0.0), g)
		_box(Vector3(1.3, 0.3, 0.9), _col("#92400e"), Vector3(0.0, 0.85, 0.0), g)
		_box(Vector3(0.2, 0.3, 0.95), _col("#fcd34d"), Vector3(0.45, 0.75, 0.0), g)
	else:
		_sph(1.0, c, Vector3(1.5, 0.7, 0.7), Vector3.ZERO, g)
		_cone(0.45, 1.0, _mat(c), Vector3(-1.8, 0.0, 0.0), g).rotation.z = -PI / 2.0
		_sph(0.16, _col("#111827"), Vector3.ONE, Vector3(1.0, 0.3, 0.45), g)
	g.scale = Vector3.ONE * (k / 1.5 if kind != "diver" else k / 1.4)
	return g
func _new_ent(kind: String, size: float) -> Ent:
	var e := Ent.new()
	e.kind = kind; e.size = size
	e.node = Node3D.new(); e.node.name = "Ent_" + kind
	add_child(e.node)
	e.wrap = _fallback(kind, size)
	e.node.add_child(e.wrap)
	return e
func _instance_glb(id: String) -> Node3D:
	var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	if not _gltf_cache.has(id):
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			_gltf_cache[id] = -1
			return null
		_gltf_docs.append(doc)
		_gltf_states.append(state)
		_gltf_cache[id] = _gltf_docs.size() - 1
	var idx: int = int(_gltf_cache[id])
	if idx < 0:
		return null
	var n: Node = (_gltf_docs[idx] as GLTFDocument).generate_scene(_gltf_states[idx] as GLTFState)
	if n is Node3D:
		var root: Node3D = n as Node3D; var found: Array = []
		_collect_meshes(root, found)
		if found.size() == 0:
			_attach_state_meshes(root, _gltf_states[idx] as GLTFState)
		_neutralize_bodies(root)
		return root
	if n != null:
		n.free()
	return null
func _attach_state_meshes(root: Node3D, state: GLTFState) -> void:
	var metas: Array = state.get_meshes()
	for gn in state.get_nodes():
		var g: GLTFNode = gn
		if g.mesh < 0 or g.mesh >= metas.size():
			continue
		var gm: GLTFMesh = metas[g.mesh]; var im: ImporterMesh = gm.mesh
		if im == null:
			continue
		var mi := MeshInstance3D.new()
		mi.mesh = im.get_mesh()
		root.add_child(mi)
func _neutralize_bodies(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = true
	for c in n.get_children():
		_neutralize_bodies(c)
func _clip_for(ap: AnimationPlayer, names: Array) -> String:
	var list: PackedStringArray = ap.get_animation_list()
	for want in names:
		for nm in list:
			if String(nm).to_lower() == String(want):
				return String(nm)
	for want in names:
		for nm in list:
			if String(nm).to_lower().find(String(want)) >= 0:
				return String(nm)
	return ""
func _dress(e: Ent) -> void:
	var id: String = String(ASSET_IDS.get(e.kind, ""))
	if id == "":
		return
	var model: Node3D = _instance_glb(id)
	if model == null:
		return
	var wrap := Node3D.new()
	var inner := Node3D.new()
	e.node.add_child(wrap)
	wrap.add_child(inner)
	inner.add_child(model)
	inner.rotation = ASSET_ROT.get(e.kind, Vector3.ZERO)
	var meshes: Array = []
	_collect_meshes(model, meshes)
	var inv: Transform3D = wrap.global_transform.affine_inverse()
	var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m
		mi.set_meta("allow_float", true)
		mi.set_meta("allow_buried", true)
		var bb: AABB = mi.get_aabb(); var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z))
					mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap)
		wrap.free()
		return
	var sz: Vector3 = mx - mn; var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = -(mn + mx) * 0.5; wrap.scale = Vector3.ONE * k
	if e.kind == "crab" or e.kind == "chest":
		wrap.position.y = sz.y * k / 2.0
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap; e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"])); e.act_clip = _clip_for(e.anim, ["activate"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)
func _make_coral(x: float, z: float, b0: float) -> Coral:
	var c := Coral.new()
	c.x = x; c.z = z
	c.bloom = b0; c.done = b0 >= 1.0
	c.ph = rng.randf() * 6.0
	var tints: Array = ["#ff7a93", "#ff9f68", "#f472b6", "#ffb86b", "#c77dff"]
	c.tint = _col(String(tints[corals.size() % tints.size()])); c.node = Node3D.new()
	c.node.position = Vector3(x, 0.0, z)
	world.add_child(c.node)
	c.mat = _mat(Color(0.9, 0.94, 0.93), 0.65)
	for i in range(8):
		var a: float = float(i) / 8.0 * TAU + rng.randf(); var r: float = 0.35 + rng.randf() * 1.0; var h: float = 1.0 + rng.randf() * 1.4
		var cn: MeshInstance3D = _cone(0.34, h, c.mat, Vector3(cos(a) * r, h / 2.0, sin(a) * r), c.node)
		cn.rotation = Vector3((rng.randf() - 0.5) * 0.4, 0.0, (rng.randf() - 0.5) * 0.4)
		var tip := SphereMesh.new()
		tip.radius = 0.2; tip.height = 0.4
		tip.radial_segments = 8; tip.rings = 4
		_mi(tip, c.mat, Vector3(cos(a) * r, h, sin(a) * r), c.node)
	var dm := SphereMesh.new()
	dm.radius = 0.95; dm.height = 1.9
	dm.radial_segments = 12; dm.rings = 6
	var dome: MeshInstance3D = _mi(dm, c.mat, Vector3(0.0, 0.4, 0.0), c.node)
	dome.scale = Vector3(1.0, 0.8, 1.0); c.ring_mat = _glow_mat(Color(0.95, 0.3, 0.45, 0.0), false)
	c.ring_mat.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	var rm := TorusMesh.new()
	rm.inner_radius = _pf("sanct_radius") - 0.3; rm.outer_radius = _pf("sanct_radius")
	rm.rings = 48; rm.ring_segments = 3
	c.ring = _mi(rm, c.ring_mat, Vector3(x, 0.06, z), world); c.ring.scale = Vector3(1.0, 0.02, 1.0)
	c.bar = Node3D.new(); c.bar.position = Vector3(x, 3.4, z)
	world.add_child(c.bar)
	var bg := QuadMesh.new()
	bg.size = Vector2(2.4, 0.26)
	var bgm: StandardMaterial3D = _glow_mat(Color(0.02, 0.2, 0.23, 0.85), false)
	bgm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX; bgm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	bgm.no_depth_test = true
	_mi(bg, bgm, Vector3.ZERO, c.bar)
	var fl := QuadMesh.new()
	fl.size = Vector2(2.4, 0.2)
	var flm: StandardMaterial3D = _glow_mat(Color(1.0, 0.48, 0.58, 1.0), false)
	flm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX; flm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	flm.no_depth_test = true; c.fill = _mi(fl, flm, Vector3.ZERO, c.bar)
	c.bar.visible = false
	corals.append(c)
	return c
func _make_gate(d: Array) -> void:
	var g := Gate.new()
	g.cx = float(d[0]); g.cz = float(d[1])
	g.hx = float(d[2]); g.hz = float(d[3])
	g.dir = int(d[4]); g.node = Node3D.new()
	g.node.position = Vector3(g.cx, 0.0, g.cz)
	world.add_child(g.node)
	var pm := PlaneMesh.new()
	pm.size = Vector2(g.hx * 2.0, g.hz * 2.0)
	var zm: StandardMaterial3D = _glow_mat(Color(0.7, 0.98, 1.0, 0.22), false)
	zm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	_mi(pm, zm, Vector3(0.0, 0.05, 0.0), g.node)
	var post := CylinderMesh.new()
	post.top_radius = 0.55; post.bottom_radius = 0.7
	post.height = 1.4
	var pmat: StandardMaterial3D = _mat(_col("#0e7490"))
	pmat.emission_enabled = true
	pmat.emission = _col("#0e7490")
	pmat.emission_energy_multiplier = 0.5
	_mi(post, pmat, Vector3(0.0, 0.7, 0.0), g.node)
	g.arrow = Node3D.new(); g.arrow.position = Vector3(0.0, 1.9, 0.0)
	g.node.add_child(g.arrow)
	var am: StandardMaterial3D = _mat(_col("#fff3b0"), 0.5)
	am.emission_enabled = true
	am.emission = _col("#ffd166")
	am.emission_energy_multiplier = 0.7
	var sh := BoxMesh.new()
	sh.size = Vector3(2.0, 0.28, 0.45)
	_mi(sh, am, Vector3(0.3, 0.0, 0.0), g.arrow)
	var hd: MeshInstance3D = _cone(0.6, 1.1, am, Vector3(1.7, 0.0, 0.0), g.arrow)
	hd.rotation.z = -PI / 2.0
	var rr := TorusMesh.new()
	rr.inner_radius = _pf("gate_reach") - 0.15; rr.outer_radius = _pf("gate_reach")
	rr.rings = 40; rr.ring_segments = 3
	g.reach = _mi(rr, _glow_mat(Color(1.0, 0.88, 0.54, 0.7), false), Vector3(0.0, 0.07, 0.0), g.node)
	g.reach.scale = Vector3(1.0, 0.02, 1.0); g.reach.visible = false
	var bm := SphereMesh.new()
	bm.radius = 0.18; bm.height = 0.36
	bm.radial_segments = 6; bm.rings = 3
	var bmat: StandardMaterial3D = _glow_mat(Color(0.8, 1.0, 1.0, 0.85), false)
	for i in range(18):
		var px: float = (rng.randf() * 2.0 - 1.0) * g.hx; var pz: float = (rng.randf() * 2.0 - 1.0) * g.hz; var py: float = 0.5 + rng.randf() * 1.2
		var mi: MeshInstance3D = _mi(bm, bmat, Vector3(px, py, pz), g.node)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		g.parts.append(mi)
		g.ppos.append(Vector2(px, pz))
	g.ang = -atan2((DIRS[g.dir] as Vector2).y, (DIRS[g.dir] as Vector2).x); g.arrow.rotation.y = g.ang
	gates.append(g)
func _make_friend(kind: String, x: float, z: float) -> void:
	var K: Dictionary = P.get("kinds", {}).get(kind, {}); var e: Ent = _new_ent(kind, float(K.get("size", 1.5)))
	e.node.reparent(world, false)
	e.x = x; e.z = z
	e.face = rng.randf() * TAU; e.ph = rng.randf() * 6.0
	e.speed = float(K.get("speed", 2.0)); e.sus = float(K.get("sus", 1.0))
	e.hy = float(K.get("y", 1.2)); e.pts = int(K.get("pts", 250))
	var sm := _disc_mesh(e.size * 0.4)
	e.shadow = _mi(sm, _glow_mat(Color(0.04, 0.33, 0.38, 0.28), false), Vector3(x, 0.04, z), world)
	(e.shadow.material_override as StandardMaterial3D).blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	e.shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_dress(e)
	friends.append(e)
func _disc_mesh(r: float) -> Mesh:
	var cm := CylinderMesh.new()
	cm.top_radius = r; cm.bottom_radius = r
	cm.height = 0.02; cm.radial_segments = 16
	cm.rings = 1
	return cm
func _load_level(i: int) -> void:
	var lv: Array = P.get("levels", [])
	L_def = lv[i]; lvl = i
	corals.clear()
	gates.clear()
	friends.clear()
	crab_near = null
	if world != null:
		remove_child(world)
		world.free()
	world = Node3D.new(); world.name = "LevelWorld"
	add_child(world)
	L_t = 0.0; L_left = float(L_def.get("time", 120.0))
	L_sheltered = 0; L_swept = 0
	L_blooms = 0; L_bonus = 0
	L_quota = int(L_def.get("quota", 4))
	var fl: Array = L_def.get("friends", [])
	L_slack = fl.size() - L_quota
	for c in L_def.get("corals", []):
		var ca: Array = c
		_make_coral(float(ca[0]), float(ca[1]), float(ca[2]))
	for g in L_def.get("gates", []):
		_make_gate(g)
	for f in fl:
		var fa: Array = f
		_make_friend(String(fa[0]), float(fa[1]), float(fa[2]))
	chest = _new_ent("chest", 1.9)
	chest.node.reparent(world, false)
	_dress(chest)
	chest.node.visible = false
	var cd: Array = L_def.get("chest", [0.0, 0.0, 30.0])
	chest_x = float(cd[0]); chest_z = float(cd[1])
	chest_at = float(cd[2]); chest_state = "wait"
	chest_t = 0.0
	_place_players(-18.0, 0.0, -16.0, 3.0)
	if i > 0:
		frags = mini(int(_pf("frag_max")), frags + 1)
	hint_idx = (i * 2) % (P.get("hints", [""]) as Array).size()
	_set_hint("Level " + str(i + 1) + ": " + String(L_def.get("name", "")) + " - shelter " + str(L_quota) + " friends in blooming coral!", 5.0)
func _place_players(dx: float, dz: float, cx: float, cz: float) -> void:
	var rd: float = _pf("diver_radius")
	diver_body.position = Vector3(dx, rd + 0.02, dz); diver_body.velocity = Vector3.ZERO
	crab_body.position = Vector3(cx, 0.62, cz); crab_body.velocity = Vector3.ZERO
	diver.x = dx; diver.z = dz
	diver.vx = 0.0; diver.vz = 0.0
	crab.x = cx; crab.z = cz
	crab.vx = 0.0; crab.vz = 0.0
func _start_game() -> void:
	score = 0; combo = 0
	combo_t = 0.0; frags = int(_pf("frag_start"))
	end_t = 0.0; phase = "intro"
	intro_t = 0.0; hud_end.text = ""
	hud_end.visible = false
	_load_level(0)
	_set_hint("Healthy coral hosts more fish! P1 tends coral, P2 turns currents.", 6.0)
func _start_play() -> void:
	if phase != "intro":
		return
	phase = "play"
	_voice("guide_coop_join")
func _set_hint(h: String, secs: float) -> void:
	hint_text = h; hint_t = secs
func _sfx_release() -> void:
	if sfx == null:
		return
	sfx.set_process(false)
	var sp: Variant = sfx.get("_player")
	if sp is AudioStreamPlayer:
		(sp as AudioStreamPlayer).stop()
		(sp as AudioStreamPlayer).stream = null
	remove_child(sfx)
	sfx.free()
	sfx = null
func _sfx(kind: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	if sfx == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx = inst as Node
			add_child(sfx)
	sfx_life = 0.5
	if sfx != null and sfx.has_method("play_sfx"):
		var map: Dictionary = {"tend": "coin", "bloom": "victory", "shelter": "coin", "turn": "bank", "plant": "jump", "chest": "victory", "swept": "bump", "clear": "victory", "win": "victory", "lose": "bump"}
		sfx.call("play_sfx", String(map.get(kind, "coin")))
func _voice(clip: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if voice_at.has(clip) and now - float(voice_at[clip]) < 4.0:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path) or voice_player == null:
		return
	var stream: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	voice_at[clip] = now; voice_player.stream = stream
	voice_player.play()
func _burst(x: float, y: float, z: float, c: Color, n: int, sc: float) -> void:
	for i in range(n):
		fx_head = (fx_head + 1) % fx_nodes.size()
		var k: int = fx_head; var a: float = rng.randf() * TAU; var s: float = 1.5 + rng.randf() * 3.0
		fx_vel[k] = Vector3(cos(a) * s, 1.0 + rng.randf() * 3.0, sin(a) * s); fx_t[k] = 0.0
		fx_life[k] = 0.7 + rng.randf() * 0.4; fx_sc[k] = sc * (0.6 + rng.randf() * 0.8)
		(fx_mats[k] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 1.0)
		var nd: MeshInstance3D = fx_nodes[k]
		nd.position = Vector3(x, y, z); nd.visible = true
func _upd_fx(dt: float) -> void:
	for k in range(fx_nodes.size()):
		var nd: MeshInstance3D = fx_nodes[k]
		if not nd.visible:
			continue
		fx_t[k] = float(fx_t[k]) + dt
		var u: float = float(fx_t[k]) / float(fx_life[k])
		if u >= 1.0:
			nd.visible = false
			continue
		var v: Vector3 = fx_vel[k]
		nd.position += v * dt; v.y -= 3.0 * dt
		fx_vel[k] = v; nd.scale = Vector3.ONE * float(fx_sc[k]) * (1.0 - u * 0.6)
		var m: StandardMaterial3D = fx_mats[k]
		m.albedo_color.a = 1.0 - u * u
	for p in pops:
		var pd: Dictionary = p; var lb: Label3D = pd["n"]
		pd["t"] = float(pd["t"]) + dt
		if float(pd["t"]) > 1.3:
			lb.visible = false
		else:
			lb.visible = true; lb.position = Vector3(float(pd["x"]), float(pd["y"]) + float(pd["t"]) * 1.2, float(pd["z"]))
			lb.modulate.a = 1.0 - float(pd["t"]) / 1.3
func _pop(txt: String, x: float, y: float, z: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pops.size()
	var pd: Dictionary = pops[pop_head]; var lb: Label3D = pd["n"]
	lb.text = txt; lb.modulate = c
	lb.outline_modulate = Color(0.02, 0.2, 0.24); pd["t"] = 0.0
	pd["x"] = x; pd["y"] = y
	pd["z"] = z; lb.position = Vector3(x, y, z)
	lb.visible = true
func _combo_mult() -> int:
	return mini(int(_pf("combo_max")), 1 + int(floor(float(combo) / 2.0)))
func _award(base: int, x: float, z: float, c: Color) -> void:
	combo += 1; combo_t = _pf("combo_window")
	var pts: int = base * _combo_mult()
	score += pts
	_pop("+" + str(pts), x, 2.6, z, c)
func _on_bloom(c: Coral) -> void:
	c.done = true; L_blooms += 1
	c.flash = 1.0
	_award(int(_pf("bloom_points")), c.x, c.z, _col("#ffd1dc"))
	_burst(c.x, 2.0, c.z, c.tint, 18, 1.6)
	_sfx("bloom")
	frags = mini(int(_pf("frag_max")), frags + int(_pf("frag_per_bloom")))
	if L_blooms % 2 == 1:
		_set_hint("A new coral bloomed! Healthy coral hosts more fish.", 3.5)
	else:
		_set_hint("Color is back! Friends will swim over to shelter here.", 3.5)
func _on_shelter(f: Ent, c: Coral) -> void:
	f.safe = true; f.coral = c
	f.flash = 1.0; L_sheltered += 1
	f.ang = atan2(f.z - c.z, f.x - c.x); f.orbit = 1.8 + rng.randf() * 1.8
	_award(f.pts, f.x, f.z, _col("#a7f3d0"))
	_burst(f.x, 2.0, f.z, _col("#fff3b0"), 14, 1.3)
	_sfx("shelter")
	if L_sheltered == 1:
		_set_hint("Sheltered! Fish keep coral clean and make nearby coral heal faster.", 4.0)
	_voice("guide_celebrate" if L_sheltered >= L_quota else "guide_follow")
func _on_swept(f: Ent) -> void:
	f.gone = true; L_swept += 1
	combo = 0; shake = 0.5
	f.node.visible = false; f.shadow.visible = false
	_pop("Swept away!", clampf(f.x, -HW, HW), 2.0, clampf(f.z, -HD, HD), _col("#fecaca"))
	_sfx("swept")
	_voice("race_bump")
	_set_hint("Oh no! A friend was swept away. Crab: turn the current!", 3.5)
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	p1x = (1.0 if r else 0.0) - (1.0 if l else 0.0); p1z = (1.0 if dn else 0.0) - (1.0 if u else 0.0)
	p1a = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter)
	p2x = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	p2z = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0); p2a = enter
	for dev in Input.get_connected_joypads():
		var di: int = int(dev); var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X); var ay: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.2:
			ax = 0.0
		if absf(ay) < 0.2:
			ay = 0.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_UP):
			ay -= 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_DOWN):
			ay += 1.0
		var a_btn: bool = Input.is_joy_button_pressed(di, JOY_BUTTON_A)
		if di % 2 == 0:
			p1x = clampf(p1x + ax, -1.0, 1.0); p1z = clampf(p1z + ay, -1.0, 1.0)
			p1a = p1a or a_btn
		else:
			p2x = clampf(p2x + ax, -1.0, 1.0); p2z = clampf(p2z + ay, -1.0, 1.0)
			p2a = p2a or a_btn
	if p1x != 0.0 or p1z != 0.0 or p1a:
		seen_p1 = true; last_h1 = t
	if p2x != 0.0 or p2z != 0.0 or p2a:
		seen_p2 = true; last_h2 = t
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		_set_hint("AI buddy " + ("ON: it plays whoever is missing" if ai_on else "off"), 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_start_game()
	r_prev = r_now
func _near_coral(x: float, z: float, flt: String, max_d: float) -> Coral:
	var best_c: Coral = null; var bd: float = 1e9
	for cc in corals:
		var c: Coral = cc
		if flt == "bleached" and c.bloom >= 1.0:
			continue
		if flt == "free" and (c.bloom < 1.0 or c.count >= int(_pf("sanct_cap"))):
			continue
		var d: float = Vector2(x - c.x, z - c.z).length()
		if d < bd and d < max_d:
			bd = d; best_c = c
	return best_c
func _sanct_for(f: Ent) -> Coral:
	var c: Coral = _near_coral(f.x, f.z, "free", 1e9)
	if c == null:
		c = _near_coral(f.x, f.z, "bleached", 1e9)
	return c
func _steer(fx: float, fz: float, tx: float, tz: float, stop: float) -> Vector2:
	var d: Vector2 = Vector2(tx - fx, tz - fz)
	if d.length() < stop:
		return Vector2.ZERO
	return d.normalized()
func _ai_diver() -> Vector3:
	var tgt: Coral = null; var bw: float = 1e9
	for cc in corals:
		var c: Coral = cc
		if c.bloom >= 1.0:
			continue
		var w: float = Vector2(diver.x - c.x, diver.z - c.z).length()
		for ff in friends:
			var f: Ent = ff
			if not f.safe and not f.gone and Vector2(f.x - c.x, f.z - c.z).length() < _pf("sanct_radius") + 4.0:
				w -= 3.0
		if w < bw:
			bw = w; tgt = c
	if chest_state == "ready" and Vector2(diver.x - chest_x, diver.z - chest_z).length() < 14.0:
		var m0: Vector2 = _steer(diver.x, diver.z, chest_x, chest_z, 0.3)
		return Vector3(m0.x, m0.y, 0.0)
	if tgt != null:
		var dd: float = Vector2(diver.x - tgt.x, diver.z - tgt.z).length()
		if dd > _pf("tend_radius") * 0.7:
			var m1: Vector2 = _steer(diver.x, diver.z, tgt.x, tgt.z, 0.2)
			return Vector3(m1.x, m1.y, 0.0)
		return Vector3(0.0, 0.0, 1.0)
	var fr: Ent = null; var fd: float = 1e9
	for ff2 in friends:
		var f2: Ent = ff2
		if f2.safe or f2.gone:
			continue
		var q: float = Vector2(diver.x - f2.x, diver.z - f2.z).length()
		if q < fd:
			fd = q; fr = f2
	if fr != null:
		if fd > 3.2:
			var m2: Vector2 = _steer(diver.x, diver.z, fr.x, fr.z, 0.2)
			return Vector3(m2.x, m2.y, 0.0)
		var sc: Coral = _sanct_for(fr)
		if sc != null:
			var m3: Vector2 = _steer(diver.x, diver.z, sc.x, sc.z, 0.5)
			return Vector3(m3.x, m3.y, 0.0)
	return Vector3.ZERO
func _best_gate_dir(g: Gate) -> int:
	var sc: Array = [0.0, 0.0, 0.0, 0.0]; var n: int = 0
	for ff in friends:
		var f: Ent = ff
		if f.safe or f.gone or absf(f.x - g.cx) > g.hx + 1.5 or absf(f.z - g.cz) > g.hz + 1.5:
			continue
		var c: Coral = _sanct_for(f)
		if c == null:
			continue
		var dx: float = c.x - f.x; var dz: float = c.z - f.z; var dl: float = maxf(0.01, sqrt(dx * dx + dz * dz))
		n += 1
		for k in range(4):
			var dv: Vector2 = DIRS[k]
			sc[k] = float(sc[k]) + (dv.x * dx + dv.y * dz) / dl
	if n == 0:
		return -1
	var bk: int = 0
	for k2 in range(1, 4):
		if float(sc[k2]) > float(sc[bk]):
			bk = k2
	return bk
func _ai_crab() -> Vector3:
	var need: Gate = null; var nd: float = 1e9
	for gg in gates:
		var g: Gate = gg; var b: int = _best_gate_dir(g)
		if b < 0 or b == g.dir:
			continue
		var dd: float = Vector2(crab.x - g.cx, crab.z - g.cz).length()
		if dd < nd:
			nd = dd; need = g
	var can_act: float = 1.0 if cd_crab <= 0.0 else 0.0
	if need != null:
		if nd > _pf("gate_reach") * 0.6:
			var m: Vector2 = _steer(crab.x, crab.z, need.cx, need.cz, 0.2)
			return Vector3(m.x, m.y, 0.0)
		return Vector3(0.0, 0.0, can_act)
	if frags > 0 and corals.size() < int(_pf("coral_cap")):
		var fr: Ent = null; var fd: float = 1e9
		for ff in friends:
			var f: Ent = ff
			if f.safe or f.gone:
				continue
			var q: float = Vector2(crab.x - f.x, crab.z - f.z).length()
			if q < fd:
				fd = q; fr = f
		if fr != null:
			var sx: float = fr.x * 0.8; var sz: float = fr.z * 0.8; var ok: bool = _near_coral(sx, sz, "any", _pf("plant_gap")) == null
			for gg2 in gates:
				var g2: Gate = gg2
				if Vector2(sx - g2.cx, sz - g2.cz).length() < _pf("gate_reach") + 0.5:
					ok = false
			if ok:
				if Vector2(crab.x - sx, crab.z - sz).length() > 0.8:
					var m2: Vector2 = _steer(crab.x, crab.z, sx, sz, 0.2)
					return Vector3(m2.x, m2.y, 0.0)
				return Vector3(0.0, 0.0, can_act)
	var m3: Vector2 = _steer(crab.x, crab.z, 0.0, 6.0, 1.5)
	return Vector3(m3.x * 0.5, m3.y * 0.5, 0.0)
func _current_at(x: float, z: float, ramp: float) -> Vector2:
	var v: Vector2 = Vector2.ZERO
	for gg in gates:
		var g: Gate = gg
		if absf(x - g.cx) <= g.hx and absf(z - g.cz) <= g.hz:
			v += DIRS[g.dir] as Vector2
	return v * (_pf("current_strength") * ramp)
func _plant_coral() -> void:
	if frags <= 0 or corals.size() >= int(_pf("coral_cap")):
		return
	if _near_coral(crab.x, crab.z, "any", _pf("plant_gap")) != null:
		_pop("Too close!", crab.x, 2.0, crab.z, Color(1, 1, 1))
		return
	if absf(crab.x) > HW - 2.0 or absf(crab.z) > HD - 1.5:
		return
	frags -= 1
	var c: Coral = _make_coral(crab.x, crab.z, _pf("plant_bloom"))
	_burst(c.x, 1.0, c.z, _col("#fff3b0"), 10, 1.2)
	_sfx("plant")
	_pop("Planted!", c.x, 2.0, c.z, _col("#d9f99d"))
	_set_hint("You planted a coral fragment! Ask the diver to tend it.", 3.0)
func _turn_face(e: Ent, vx: float, vz: float, dt: float) -> void:
	if absf(vx) + absf(vz) > 0.8:
		var d: float = atan2(vz, vx) - e.face
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		e.face += d * minf(1.0, dt * 9.0)
func _upd_diver(dt: float, ix: float, iz: float, act: bool, ramp: float) -> void:
	var k: float = 1.0 - exp(-_pf("diver_accel") * dt); var l: float = sqrt(ix * ix + iz * iz); var s: float = 1.0 / l if l > 1.0 else 1.0
	diver.vx += (ix * s * _pf("diver_speed") - diver.vx) * k; diver.vz += (iz * s * _pf("diver_speed") - diver.vz) * k
	var cur: Vector2 = _current_at(diver.x, diver.z, ramp); var ck: float = _pf("diver_current_k")
	diver_body.velocity = Vector3(diver.vx + cur.x * ck, 0.0, diver.vz + cur.y * ck)
	diver_body.move_and_slide()
	var bp: Vector3 = diver_body.position
	bp.x = clampf(bp.x, -HW + 1.0, HW - 1.0); bp.z = clampf(bp.z, -HD + 1.0, HD - 1.0)
	bp.y = _pf("diver_radius") + 0.02; diver_body.position = bp
	diver.x = bp.x; diver.z = bp.z
	_turn_face(diver, diver.vx, diver.vz, dt)
	diver.tending = false
	if act:
		var c: Coral = _near_coral(diver.x, diver.z, "bleached", _pf("tend_radius"))
		if c != null:
			diver.tending = true; c.bloom = minf(1.0, c.bloom + _pf("tend_rate") * (1.0 + _pf("symb_bonus") * float(c.count)) * dt)
			if rng.randf() < dt * 8.0:
				_burst(c.x + (rng.randf() - 0.5) * 2.0, 1.4, c.z + (rng.randf() - 0.5) * 2.0, c.tint, 1, 0.7)
				_sfx("tend")
			if c.bloom >= 1.0 and not c.done:
				_on_bloom(c)
	if chest_state == "ready" and Vector2(diver.x - chest_x, diver.z - chest_z).length() < _pf("chest_radius"):
		chest_state = "open"; chest_t = 0.0
		frags = mini(int(_pf("frag_max")), frags + int(_pf("chest_frags")))
		if chest.anim != null and chest.act_clip != "":
			chest.anim.play(chest.act_clip)
		_award(int(_pf("chest_points")), chest_x, chest_z, _col("#fde68a"))
		_burst(chest_x, 1.5, chest_z, _col("#fde047"), 22, 1.8)
		_sfx("chest")
		_set_hint("Treasure chest! +" + str(int(_pf("chest_frags"))) + " coral fragments for the crab to plant.", 4.0)
func _upd_crab(dt: float, ix: float, iz: float, act: bool) -> void:
	var k: float = 1.0 - exp(-9.0 * dt); var l: float = sqrt(ix * ix + iz * iz); var s: float = 1.0 / l if l > 1.0 else 1.0
	crab.vx += (ix * s * _pf("crab_speed") - crab.vx) * k; crab.vz += (iz * s * _pf("crab_speed") - crab.vz) * k
	crab_body.velocity = Vector3(crab.vx, 0.0, crab.vz)
	crab_body.move_and_slide()
	var bp: Vector3 = crab_body.position
	bp.x = clampf(bp.x, -HW + 1.0, HW - 1.0); bp.z = clampf(bp.z, -HD + 1.0, HD - 1.0)
	bp.y = 0.62; crab_body.position = bp
	crab.x = bp.x; crab.z = bp.z
	_turn_face(crab, crab.vx, crab.vz, dt)
	var g: Gate = null; var gd: float = 1e9
	for gg in gates:
		var q: Gate = gg; var d: float = Vector2(crab.x - q.cx, crab.z - q.cz).length()
		if d < _pf("gate_reach") and d < gd:
			gd = d; g = q
	crab_near = g; cd_crab = maxf(0.0, cd_crab - dt)
	var edge: bool = act and not act2_prev
	act2_prev = act
	if edge and cd_crab <= 0.0:
		cd_crab = _pf("act_cd")
		if g != null:
			g.dir = (g.dir + 1) % 4
			_sfx("turn")
			_burst(g.cx, 2.0, g.cz, _col("#ffe08a"), 8, 1.0)
			_pop("Current turned", g.cx, 2.8, g.cz, _col("#fff3b0"))
			if not turned:
				turned = true
				_set_hint("Nice! Currents carry food and fish. Point them at a blooming coral.", 3.5)
		else:
			_plant_coral()
func _upd_friends(dt: float, ramp: float) -> void:
	for cc in corals:
		(cc as Coral).count = 0
	for ff in friends:
		var f0: Ent = ff
		if f0.safe and not f0.gone:
			f0.coral.count += 1
	var cap: int = int(_pf("sanct_cap"))
	for ff2 in friends:
		var f: Ent = ff2
		if f.gone:
			continue
		if f.safe:
			f.ang += dt * (0.5 + 0.1 * fmod(f.ph, 3.0))
			var tx: float = f.coral.x + cos(f.ang) * f.orbit; var tz: float = f.coral.z + sin(f.ang) * f.orbit; var kk0: float = minf(1.0, dt * 3.0)
			var ox: float = f.x; var oz: float = f.z
			f.x += (tx - f.x) * kk0; f.z += (tz - f.z) * kk0
			f.vx = (f.x - ox) / maxf(dt, 0.001); f.vz = (f.z - oz) / maxf(dt, 0.001)
			f.cur = Vector2.ZERO; f.flash = maxf(0.0, f.flash - dt)
			continue
		var dx: float = sin(t * 0.7 + f.ph) * _pf("wander"); var dz: float = cos(t * 0.9 + f.ph * 1.3) * _pf("wander")
		var sc: Coral = _near_coral(f.x, f.z, "free", _pf("seek_radius"))
		if sc != null:
			var d: float = maxf(0.01, Vector2(f.x - sc.x, f.z - sc.z).length())
			dx += (sc.x - f.x) / d * _pf("seek_pull"); dz += (sc.z - f.z) / d * _pf("seek_pull")
		var dd: float = Vector2(f.x - diver.x, f.z - diver.z).length()
		if dd < _pf("call_radius") and dd > 2.4:
			dx += (diver.x - f.x) / dd * _pf("call_pull"); dz += (diver.z - f.z) / dd * _pf("call_pull")
		if f.x > HW - 2.0:
			dx -= _pf("wall_push")
		if f.x < -HW + 2.0:
			dx += _pf("wall_push")
		if f.z > HD - 2.0:
			dz -= _pf("wall_push")
		if f.z < -HD + 2.0:
			dz += _pf("wall_push")
		var dl: float = sqrt(dx * dx + dz * dz)
		if dl > 1.0:
			dx /= dl; dz /= dl
		var kk: float = 1.0 - exp(-_pf("friend_drag") * dt)
		f.vx += (dx * f.speed - f.vx) * kk; f.vz += (dz * f.speed - f.vz) * kk
		f.cur = _current_at(f.x, f.z, ramp) * f.sus; f.x += (f.vx + f.cur.x) * dt
		f.z += (f.vz + f.cur.y) * dt
		if absf(f.x) > HW + 1.5 or absf(f.z) > HD + 1.5:
			_on_swept(f)
			continue
		var c: Coral = _near_coral(f.x, f.z, "free", _pf("sanct_radius"))
		if c != null and c.count < cap:
			c.count += 1
			_on_shelter(f, c)
	for cc2 in corals:
		var c2: Coral = cc2
		if c2.bloom >= 1.0 or c2.count > 0:
			continue
		var h: int = 0
		for oo in corals:
			var o: Coral = oo
			if o.bloom >= 1.0 and o.count > 0 and Vector2(c2.x - o.x, c2.z - o.z).length() < _pf("spread_radius"):
				h += o.count
		if h > 0:
			c2.bloom = minf(1.0, c2.bloom + _pf("spread_rate") * float(h) * dt)
			if c2.bloom >= 1.0 and not c2.done:
				_on_bloom(c2)
func _upd_chest(dt: float) -> void:
	if chest_state == "wait" and L_t >= chest_at:
		chest_state = "ready"; chest.node.visible = true
		chest.node.position = Vector3(chest_x, 0.0, chest_z)
		_burst(chest_x, 1.5, chest_z, _col("#fde047"), 12, 1.4)
		_pop("Treasure!", chest_x, 2.8, chest_z, _col("#fde68a"))
		_set_hint("A treasure chest appeared! Diver, swim over to open it.", 4.0)
	elif chest_state == "open":
		chest_t += dt
		if chest_t > _pf("chest_stay"):
			chest_state = "done"; chest.node.visible = false
func _end_level() -> void:
	phase = "clear"; end_t = 0.0
	var nb: int = 0
	for cc in corals:
		if (cc as Coral).bloom >= 1.0:
			nb += 1
	L_bonus = int(floor(L_left)) * int(_pf("time_bonus")) + nb * int(_pf("coral_bonus")); score += L_bonus
	_sfx("clear")
	_voice("guide_celebrate")
	shake = 0.3; best = maxi(best, score)
	_show_end("clear")
func _end_game(win: bool) -> void:
	phase = "win" if win else "lose"; end_t = 0.0
	best = maxi(best, score)
	_sfx("win" if win else "lose")
	_voice("guide_party_win" if win else "race_behind")
	_show_end("win" if win else "lose")
func _show_end(kind: String) -> void:
	var s: String = ""
	if kind == "clear":
		s = "Reef Restored!\nLevel " + str(lvl + 1) + ": " + String(L_def.get("name", "")) + " complete\nBonus +" + str(L_bonus) + "  Score " + str(score) + "\nNext reef coming up..."
	elif kind == "win":
		s = "Living Reef Saved!\nAll three reefs are blooming and full of friends.\nScore " + str(score) + "  Best " + str(best) + "\nPress R or Enter to play again"
	else:
		s = "Reef Needs Another Try\n" + ("Too many friends were swept away." if L_swept > L_slack else "Time ran out before enough friends found shelter.") + "\nScore " + str(score) + "  Best " + str(best) + "\nPress R or Enter to try again"
	hud_end.text = s; hud_end.visible = s != ""
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	if sfx_life > 0.0:
		sfx_life -= dt
		if sfx_life <= 0.0:
			_sfx_release()
	_step(dt)
	_visuals(dt)
	_update_hud(dt)
func _step(dt: float) -> void:
	t += dt
	if hint_t > 0.0:
		hint_t -= dt
	_read_inputs()
	var any_in: bool = p1x != 0.0 or p1z != 0.0 or p1a or p2x != 0.0 or p2z != 0.0 or p2a
	if phase == "intro":
		intro_t += dt
		if intro_t > _pf("intro_auto") or any_in:
			_start_play()
	if phase == "intro":
		return
	if phase != "play":
		end_t += dt
		if phase == "clear" and end_t > _pf("clear_pause"):
			hud_end.text = ""; hud_end.visible = false
			_load_level(lvl + 1)
			phase = "play"
		if (phase == "win" or phase == "lose") and end_t > 1.2 and (p1a or p2a):
			_start_game()
			return
	var c1x: float = p1x; var c1z: float = p1z; var c1a: bool = p1a; var c2x: float = p2x
	var c2z: float = p2z; var c2a: bool = p2a
	if ai_on and phase == "play":
		var role: String = ""
		if t - last_h1 > 1.5:
			var v1: Vector3 = _ai_diver()
			c1x = v1.x; c1z = v1.y
			c1a = v1.z > 0.5; role += "P1 "
		if t - last_h2 > 1.5:
			var v2: Vector3 = _ai_crab()
			c2x = v2.x; c2z = v2.y
			c2a = v2.z > 0.5; role += "P2"
		ai_role = role.strip_edges() if role != "" else "standby"
	var ramp: float = clampf((L_t - _pf("current_grace")) / _pf("current_ramp"), 0.0, 1.0)
	if phase == "play":
		L_t += dt; L_left -= dt
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	_upd_diver(dt, c1x, c1z, c1a, ramp)
	_upd_crab(dt, c2x, c2z, c2a)
	_upd_friends(dt, ramp)
	_upd_chest(dt)
	if phase == "play":
		if L_sheltered >= L_quota:
			if lvl >= (P.get("levels", []) as Array).size() - 1:
				L_bonus = int(floor(L_left)) * int(_pf("time_bonus")); score += L_bonus
				_end_game(true)
			else:
				_end_level()
		elif L_swept > L_slack or L_left <= 0.0:
			L_left = maxf(0.0, L_left)
			_end_game(false)
func _visuals(dt: float) -> void:
	for cc in corals:
		var c: Coral = cc; var b: float = clampf(c.bloom, 0.0, 1.0)
		c.mat.albedo_color = Color(0.9, 0.94, 0.93).lerp(c.tint, b); c.mat.emission_enabled = true
		c.mat.emission = c.tint
		c.mat.emission_energy_multiplier = (0.18 + 0.1 * sin(t * 3.0 + c.ph) + c.flash * 0.5) if c.bloom >= 1.0 else b * 0.06
		c.flash = maxf(0.0, c.flash - dt * 1.5)
		var sc: float = 0.78 + 0.32 * b + ((0.03 * sin(t * 2.0 + c.ph)) if c.bloom >= 1.0 else 0.0)
		c.node.scale = Vector3.ONE * sc; c.ring_mat.albedo_color.a = (0.55 + 0.2 * sin(t * 2.5 + c.ph)) if c.bloom >= 1.0 else 0.0
		c.ring.visible = c.bloom >= 1.0
		var show_bar: bool = c.bloom > 0.0 and c.bloom < 1.0
		c.bar.visible = show_bar
		if show_bar:
			c.fill.scale.x = maxf(0.001, c.bloom); c.fill.position.x = -1.2 * (1.0 - c.bloom)
	for gg in gates:
		var g: Gate = gg; var dv: Vector2 = DIRS[g.dir]; var want: float = -atan2(dv.y, dv.x); var d: float = want - g.ang
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		g.ang += d * minf(1.0, dt * 8.0); g.arrow.rotation.y = g.ang
		g.arrow.position.y = 1.9 + 0.12 * sin(t * 3.0); g.reach.visible = crab_near == g
		var sp: float = (2.2 + _pf("current_strength")) * dt
		for i in range(g.parts.size()):
			var pp: Vector2 = g.ppos[i]
			pp += dv * sp
			if pp.x > g.hx:
				pp.x -= g.hx * 2.0
			if pp.x < -g.hx:
				pp.x += g.hx * 2.0
			if pp.y > g.hz:
				pp.y -= g.hz * 2.0
			if pp.y < -g.hz:
				pp.y += g.hz * 2.0
			g.ppos[i] = pp
			var mi: MeshInstance3D = g.parts[i]
			mi.position = Vector3(pp.x, mi.position.y, pp.y)
	for ff in friends:
		var f: Ent = ff
		if f.gone:
			continue
		var spd: float = Vector2(f.vx + f.cur.x, f.vz + f.cur.y).length()
		if spd > 0.3:
			var dd: float = atan2(f.vz + f.cur.y, f.vx + f.cur.x) - f.face
			while dd > PI:
				dd -= TAU
			while dd < -PI:
				dd += TAU
			f.face += dd * minf(1.0, dt * 6.0)
		var bob: float = sin(t * 2.2 + f.ph) * 0.15
		f.node.position = Vector3(f.x, f.hy + bob, f.z); f.node.scale = Vector3.ONE * (1.0 + 0.25 * f.flash)
		f.node.rotation = Vector3(0.0, -f.face, 0.0); f.wrap.rotation.z = sin(t * 5.0 + f.ph) * 0.08 * minf(1.0, spd / 2.0)
		f.shadow.position = Vector3(f.x, 0.04, f.z)
	diver.node.position = Vector3(diver.x, 1.5 + sin(t * 2.4) * 0.12, diver.z); diver.node.rotation = Vector3(0.0, -diver.face, 0.0)
	diver.wrap.rotation.z = (sin(t * 14.0) * 0.12) if diver.tending else 0.0; crab.node.position = Vector3(crab.x, 0.0, crab.z)
	crab.node.rotation = Vector3(0.0, -crab.face, 0.0)
	crab.wrap.rotation.z = sin(t * 12.0) * 0.06 * minf(1.0, Vector2(crab.vx, crab.vz).length() / 3.0)
	if chest != null and chest.node.visible:
		var cy: float = 0.0
		if chest_state == "ready":
			cy = 0.15 + 0.12 * absf(sin(t * 3.0))
		chest.node.position = Vector3(chest_x, cy, chest_z); chest.node.rotation = Vector3(0.0, sin(t) * 0.2, 0.0)
	for kn in kelp:
		var kp: Node3D = kn
		kp.rotation.z = sin(t * 0.9 + float(kp.get_meta("ph", 0.0))) * 0.12
	shake = maxf(0.0, shake - dt)
	var cp: Vector3 = Vector3(0.0, 27.0, 19.0)
	if shake > 0.0:
		cp += Vector3(rng.randf_range(-0.4, 0.4) * shake, 0.0, rng.randf_range(-0.3, 0.3) * shake)
	cam.position = cp
	cam.look_at(Vector3(0.0, 0.0, 1.0), Vector3.UP)
	_upd_fx(dt)
func _update_hud(dt: float) -> void:
	_layout_hud()
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_end.position = Vector2(vs.x * 0.5 - 260.0, vs.y * 0.5 - 150.0); hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1
	var nb: int = 0
	for cc in corals:
		if (cc as Coral).bloom >= 1.0:
			nb += 1
	hud_tl.text = "REEF CARETAKERS\nLevel " + str(lvl + 1) + ": " + String(L_def.get("name", "")) + "\nSheltered " + str(L_sheltered) + " / " + str(L_quota) + "\nCoral " + str(nb) + " / " + str(corals.size()) + " blooming"
	var tl: int = maxi(0, int(ceil(L_left))); var ss: int = tl % 60
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_combo_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nLost " + str(L_swept) + " / " + str(L_slack + 1) + "  Time " + str(int(floor(float(tl) / 60.0))) + ":" + ("0" if ss < 10 else "") + str(ss)
	hud_sub.text = "P1 diver: W A S D swim, hold Space tend coral | P2 crab: Arrows move, Enter turns current / plants coral | Fragments " + str(frags) + " | AI buddy " + ("ON (" + ai_role + ")" if ai_on else "off") + " [Tab] | R reset"
	var hints: Array = P.get("hints", [""]); var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		h = String(hints[(int(floor(t / 9.0)) + hint_idx) % hints.size()])
	if phase == "intro":
		h = "Press any key to dive in! " + String(hints[0])
	hud_hint.text = h; hud_end.visible = hud_end.text != ""
func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "level": lvl, "sheltered": L_sheltered, "quota": L_quota, "swept": L_swept,
		"time_left": L_left, "combo": combo, "fragments": frags, "p1": Vector2(diver.x, diver.z), "p2": Vector2(crab.x, crab.z), "ai": ai_on, "ai_role": ai_role}
func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null; sfx_script = null
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	corals.clear()
	gates.clear()
	friends.clear()
	kelp.clear()
	fx_nodes.clear()
	fx_mats.clear()
	fx_vel.clear()
	pops.clear()
	voice_at.clear()
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	chest = null; diver = null
	crab = null; crab_near = null
	tex_glow = null; env = null
	rng = null