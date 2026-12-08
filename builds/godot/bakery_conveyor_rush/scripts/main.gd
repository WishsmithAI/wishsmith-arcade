# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Corgi Cloud Bakery (bakery_conveyor_rush), Godot 4 target.
## P1 Corgi (WASD + Space) flips pastries onto the matching belt; P2 Chef (Arrows + Enter) boxes the frosted
## pastries to fill the order tickets before the bell. Both are CharacterBody3D nodes on a StaticBody3D floor (top at y = 0).
const RECIPE_JSON: String = "{\"id\":\"bakery_conveyor_rush\",\"title\":\"Corgi Cloud Bakery\",\"genre\":\"bakery_conveyor_rush\",\"theme\":{\"sky\":\"#fff1d6\",\"ground\":\"#f8dcc0\",\"accent\":\"#ff8fb8\"},\"params\":{\"laneZ\":[-3.4,0,3.4],\"ovenX\":-11.4,\"padX\":-6.4,\"padWindow\":1.3,\"padReach\":2.3,\"frostX\":0,\"endX\":11.6,\"p1Speed\":8.2,\"p2Speed\":7.8,\"p1MinX\":-10,\"p1MaxX\":-1.5,\"p2MinX\":1.8,\"p2MaxX\":10.6,\"zLimit\":5.4,\"catchRX\":1.5,\"catchRZ\":1.7,\"flipTime\":0.3,\"flipCooldown\":0.2,\"flipArc\":1.5,\"boxCooldown\":0.25,\"introTime\":2.2,\"clearTime\":3.4,\"endDelay\":1.4,\"maxTickets\":3,\"comboWindow\":5,\"comboStep\":2,\"comboMax\":5,\"coinTime\":2,\"helperEvery\":2,\"aiSlip\":0.15,\"scoreFlip\":10,\"scoreHome\":20,\"scoreMatch\":50,\"scoreSpare\":5,\"scoreTicket\":300,\"scoreCoin\":100,\"scoreClear\":500,\"scoreTimeLeft\":10,\"types\":[{\"name\":\"croissant\",\"letter\":\"C\",\"color\":\"#f0b445\"},{\"name\":\"cupcake\",\"letter\":\"U\",\"color\":\"#ff8fb8\"},{\"name\":\"donut\",\"letter\":\"D\",\"color\":\"#b9774a\"}],\"levels\":[{\"name\":\"Morning Batch\",\"time\":70,\"beltSpeed\":2.8,\"spawnEvery\":1.9,\"goal\":3,\"ticketMin\":2,\"ticketMax\":3,\"pHome\":0.45,\"pFar\":0,\"pNeed\":0.6,\"coinChance\":0.12},{\"name\":\"Lunch Rush\",\"time\":75,\"beltSpeed\":3.8,\"spawnEvery\":1.5,\"goal\":5,\"ticketMin\":2,\"ticketMax\":4,\"pHome\":0.35,\"pFar\":0.15,\"pNeed\":0.6,\"coinChance\":0.1},{\"name\":\"Rush-Hour Bell\",\"time\":80,\"beltSpeed\":5,\"spawnEvery\":1.2,\"goal\":6,\"ticketMin\":3,\"ticketMax\":4,\"pHome\":0.3,\"pFar\":0.3,\"pNeed\":0.65,\"coinChance\":0.1}]}}"
const ASSET_IDS: Dictionary = {
	"corgi": "animal_corgi", "chef": "anim_hero_chef", "koala": "anim_koala_cute", "pad": "anim_plat_spring_bounce",
	"coin": "plat_star_coin", "gift": "party_gift_box", "arch": "party_balloon_arch", "cottage": "landmark_bakery_cottage"
}
const ASSET_SIZE: Dictionary = {"corgi": 1.9, "chef": 2.9, "koala": 1.7, "pad": 1.5, "coin": 0.95, "gift": 0.95, "arch": 2.6, "cottage": 5.0}
const ASSET_CLIPS: Dictionary = {"corgi": ["idle"], "chef": ["idle"], "koala": ["idle"], "pad": ["idle"]}
const ASSET_WALK: Dictionary = {"corgi": ["walk"], "chef": ["walk", "run"]}
const ASSET_ACT: Dictionary = {"koala": ["wave", "jump"], "pad": ["activate"]}
class Ent:
	var kind: String = ""
	var node: Node3D = null
	var wrap: Node3D = null
	var anim: AnimationPlayer = null
	var idle_clip: String = ""
	var walk_clip: String = ""
	var act_clip: String = ""
	var base_y: float = 0.0
	var ph: float = 0.0
	var kick: float = 0.0
	var act_left: float = 0.0
	var moving: bool = false
	var dressed: bool = false
class Item:
	var kind: String = "pastry"
	var type: int = 0
	var lane: int = 0
	var x: float = 0.0
	var y: float = 0.3
	var z: float = 0.0
	var state: String = "belt"
	var ft: float = 0.0
	var fz: float = 0.0
	var tz: float = 0.0
	var frosted: bool = false
	var node: Node3D = null
	var frost: Node3D = null
	var ent: Ent = null
	var skip: bool = false
var P: Dictionary = {}
var TH: Dictionary = {}
var LZ: Array = []
var TYPES: Array = []
var LEVELS: Array = []
# game state
var phase: String = "intro"
var t: float = 0.0
var phase_t: float = 0.0
var lvl: int = 0
var time_left: float = 70.0
var score: int = 0
var best: int = 0
var combo: int = 0
var combo_t: float = 0.0
var done: int = 0
var issued: int = 0
var gifts_n: int = 0
var tickets: Array = []
var items: Array = []
var spawn_t: float = 1.0
var ai_on: bool = true
var ai_role: String = "BOTH"
var hint_text: String = ""
var hint_t: float = 0.0
var hint_clock: float = 0.0
var flip_cd: float = 0.0
var box_cd: float = 0.0
var helper: int = 0
var helper_ready: bool = false
var flips: int = 0
var boxed: int = 0
var missed: int = 0
var end_lock: float = 0.0
var shake: float = 0.0
var toast_t: float = 0.0
var seen_p1: bool = false
var seen_p2: bool = false
var last_h1: float = -99.0
var last_h2: float = -99.0
var flip_prev: bool = false
var box_prev: bool = false
var tab_prev: bool = false
var r_prev: bool = false
var pad_prev: Array = [false, false]
var pend_flip: bool = false
var pend_box: bool = false
var ai_dir: int = 0
var p1v: Vector2 = Vector2.ZERO
var p2v: Vector2 = Vector2.ZERO
var p1_yaw: float = 0.0
var p2_yaw: float = 0.0
var rng: RandomNumberGenerator = null
# world nodes
var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null
var corgi_e: Ent = null
var chef_e: Ent = null
var koala_e: Ent = null
var pads: Array = []
var arches: Array = []
var gifts: Array = []
var coin_pool: Array = []
var all_ents: Array = []
var bars: Array = []
var pad_hi: Array = []
var pad_hi_mats: Array = []
var clouds: Array = []
var cam: Camera3D = null
var catch_box: MeshInstance3D = null
var ring1: MeshInstance3D = null
var ring2: MeshInstance3D = null
var fx_nodes: Array = []
var fx_t: Array = []
var fx_sc: Array = []
var fx_head: int = 0
# caches
var _mats: Dictionary = {}
var _meshes: Dictionary = {}
var _gltf_docs: Array = []
var _gltf_states: Array = []
var _gltf_cache: Dictionary = {}
# hud
var hud_tl: Label = null
var hud_hint: Label = null
var hud_score: Label = null
var hud_sub: Label = null
var hud_ctl: Label = null
var hud_banner: Label = null
var hud_toast: Label = null
# audio
var sfx: Node = null
var sfx_script: Resource = null
var sfx_life: float = 0.0
var voice_player: AudioStreamPlayer = null
var voice_at: Dictionary = {}
func _pf(k: String) -> float:
	return float(P.get(k, 0.0))
func _lv(k: String) -> float:
	var d: Dictionary = LEVELS[clampi(lvl, 0, LEVELS.size() - 1)]
	return float(d.get(k, 0.0))
func _lane_z(i: int) -> float:
	return float(LZ[clampi(i, 0, LZ.size() - 1)])
func _tcol(ti: int) -> Color:
	return Color.html(String((TYPES[ti] as Dictionary).get("color", "#ffffff")))
func _tname(ti: int) -> String:
	return String((TYPES[ti] as Dictionary).get("name", "pastry"))
func _tletter(ti: int) -> String:
	return String((TYPES[ti] as Dictionary).get("letter", "?"))

# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {})
	TH = root_d.get("theme", {})
	LZ = P.get("laneZ", [-3.4, 0.0, 3.4])
	TYPES = P.get("types", [])
	LEVELS = P.get("levels", [])
	rng = RandomNumberGenerator.new()
	rng.seed = 987654321
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	_setup_env()
	_build_world()
	_build_actors()
	_build_fx()
	_build_hud()
	for e in all_ents:
		_dress(e as Ent)
	_start_level(0)
	_layout_hud()
	_update_hud()
func _setup_env() -> void:
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color.html(String(TH.get("sky", "#fff1d6")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color.html("#fff0dc")
	env.ambient_light_energy = 0.75
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	we.environment = env
	add_child(we)
	var key := DirectionalLight3D.new()
	key.name = "KeyLight"
	key.light_color = Color.html("#ffe2b0")
	key.light_energy = 1.1
	key.shadow_enabled = true
	key.directional_shadow_max_distance = 45.0
	add_child(key)
	key.rotation_degrees = Vector3(-58.0, 25.0, 0.0)
	var rim := DirectionalLight3D.new()
	rim.name = "RimLight"
	rim.light_color = Color.html("#ffb6c8")
	rim.light_energy = 0.6
	add_child(rim)
	rim.rotation_degrees = Vector3(-30.0, 200.0, 0.0)
	cam = Camera3D.new()
	cam.name = "Camera3D"
	cam.fov = 44.0
	cam.near = 0.5
	cam.far = 150.0
	add_child(cam)
	cam.position = Vector3(0.0, 15.0, 14.6)
	cam.look_at(Vector3(0.0, 0.0, -0.6), Vector3.UP)
	cam.current = true

# ------------------------------------------------------------------ primitive helpers
func _mat(c: Color, rough: float = 0.7, emis: float = 0.0, unshaded: bool = false, alpha: float = 1.0) -> StandardMaterial3D:
	var key: String = "%s_%.2f_%.2f_%s_%.2f" % [c.to_html(true), rough, emis, str(unshaded), alpha]
	if _mats.has(key):
		return _mats[key] as StandardMaterial3D
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = emis
	if unshaded:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if alpha < 0.999:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mats[key] = m
	return m
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _cmesh(key: String, kind: String, a: float, b: float, c: float) -> Mesh:
	if _meshes.has(key):
		return _meshes[key] as Mesh
	var r: Mesh = null
	if kind == "box":
		var bm := BoxMesh.new()
		bm.size = Vector3(a, b, c)
		r = bm
	elif kind == "sph":
		var sm := SphereMesh.new()
		sm.radius = a
		sm.height = a * 2.0
		sm.radial_segments = 16
		sm.rings = 8
		r = sm
	elif kind == "cyl":
		var cm := CylinderMesh.new()
		cm.top_radius = a
		cm.bottom_radius = b
		cm.height = c
		cm.radial_segments = 16
		r = cm
	elif kind == "tor":
		var tm := TorusMesh.new()
		tm.inner_radius = a
		tm.outer_radius = b
		tm.rings = 16
		tm.ring_segments = 8
		r = tm
	elif kind == "cap":
		var km := CapsuleMesh.new()
		km.radius = a
		km.height = b
		r = km
	elif kind == "pln":
		var pm := PlaneMesh.new()
		pm.size = Vector2(a, b)
		r = pm
	_meshes[key] = r
	return r
func _box(parent: Node, size: Vector3, c: Color, pos: Vector3) -> MeshInstance3D:
	return _mi(_cmesh("b%.2f_%.2f_%.2f" % [size.x, size.y, size.z], "box", size.x, size.y, size.z), _mat(c), pos, parent)
func _sph(parent: Node, r: float, c: Color, pos: Vector3, sc: Vector3 = Vector3.ONE) -> MeshInstance3D:
	var mi: MeshInstance3D = _mi(_cmesh("s%.2f" % r, "sph", r, 0.0, 0.0), _mat(c), pos, parent)
	mi.scale = sc
	return mi
func _cyl(parent: Node, rt: float, rb: float, h: float, c: Color, pos: Vector3) -> MeshInstance3D:
	return _mi(_cmesh("c%.2f_%.2f_%.2f" % [rt, rb, h], "cyl", rt, rb, h), _mat(c), pos, parent)
func _tor(parent: Node, ri: float, ro: float, c: Color, pos: Vector3) -> MeshInstance3D:
	return _mi(_cmesh("t%.2f_%.2f" % [ri, ro], "tor", ri, ro, 0.0), _mat(c), pos, parent)
func _collect_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_collect_meshes(c, out)
func _tag_tree(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for c in n.get_children():
		_tag_tree(c)
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var body: Node3D = null
	if kind == "char":
		body = CharacterBody3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

# ------------------------------------------------------------------ world
func _build_world() -> void:
	var bx := BoxShape3D.new()
	bx.size = Vector3(44.0, 0.6, 26.0)
	var fl: Node3D = _make_body("static", bx, Vector3(0.0, -0.3, -1.0))
	fl.name = "Floor"
	_mi(_cmesh("floor", "box", 44.0, 0.6, 26.0), _mat(Color.html(String(TH.get("ground", "#f8dcc0"))), 0.95), Vector3.ZERO, fl)
	for ix in range(-11, 11):
		for iz in range(-6, 6):
			if (ix + iz) % 2 == 0:
				_mi(_cmesh("tile", "pln", 2.0, 2.0, 0.0), _mat(Color.html("#fbd9d0"), 0.9), Vector3(float(ix) * 2.0 + 1.0, 0.31, float(iz) * 2.0), fl)
	for i in range(LZ.size()):
		var z: float = _lane_z(i)
		var tc: Color = _tcol(i)
		_box(self, Vector3(23.6, 0.24, 2.3), Color.html("#7a6762"), Vector3(0.1, 0.12, z))
		_mi(_cmesh("rail", "box", 23.6, 0.2, 0.2), _mat(tc, 0.6, 0.3), Vector3(0.1, 0.22, z - 1.2), self)
		_mi(_cmesh("rail", "box", 23.6, 0.2, 0.2), _mat(tc, 0.6, 0.3), Vector3(0.1, 0.22, z + 1.2), self)
		for k in range(18):
			var bar: MeshInstance3D = _box(self, Vector3(0.34, 0.05, 2.1), Color.html("#a08d86"), Vector3(-11.7 + float(k) * 1.3, 0.26, z))
			bars.append(bar)
		var og := Node3D.new()
		og.position = Vector3(_pf("ovenX") - 0.6, 0.0, z)
		add_child(og)
		_box(og, Vector3(2.4, 2.4, 2.4), Color.html("#f7b6c8"), Vector3(0.0, 1.2, 0.0))
		_box(og, Vector3(1.4, 1.1, 0.1), Color.html("#3b2a2a"), Vector3(0.2, 1.1, 1.22))
		_mi(_cmesh("oven_door", "box", 1.2, 0.9, 0.06), _mat(Color.html("#ff9a3c"), 0.6, 0.9), Vector3(0.2, 1.1, 1.26), og)
		_cyl(og, 0.3, 0.36, 0.9, Color.html("#c9858f"), Vector3(-0.6, 2.8, 0.0))
		for sx in [-8.6, 9.9]:
			var lb := Label3D.new()
			lb.text = _tletter(i)
			lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			lb.pixel_size = 0.012
			lb.font_size = 96
			lb.outline_size = 24
			lb.modulate = tc
			lb.outline_modulate = Color(1, 1, 1, 1)
			lb.no_depth_test = true
			lb.position = Vector3(float(sx), 1.5, z - 1.5)
			add_child(lb)
		var hm: StandardMaterial3D = StandardMaterial3D.new()
		hm.albedo_color = Color(tc.r, tc.g, tc.b, 0.15)
		hm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		hm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		pad_hi_mats.append(hm)
		var hi: MeshInstance3D = _mi(_cmesh("padhi", "pln", _pf("padWindow") * 2.0, 2.3, 0.0), hm, Vector3(_pf("padX"), 0.31, z), self)
		pad_hi.append(hi)
	var fm: MeshInstance3D = _mi(_cmesh("frost", "pln", 0.16, 11.5, 0.0), _mat(Color(1, 1, 1, 0.55), 0.9, 0.0, true, 0.55), Vector3(_pf("frostX"), 0.3, 0.0), self)
	fm.name = "FrostLine"
	catch_box = _mi(_cmesh("catch", "pln", _pf("catchRX") * 2.0, _pf("catchRZ") * 2.0, 0.0), _mat(Color(0.49, 0.83, 0.99, 0.28), 0.9, 0.0, true, 0.28), Vector3(5.0, 0.33, 0.0), self)
	ring1 = _mi(_cmesh("ring", "cyl", 0.8, 0.8, 0.03), _mat(Color(1.0, 0.48, 0.66, 0.6), 0.9, 0.0, true, 0.6), Vector3(0.0, 0.34, 0.0), self)
	ring2 = _mi(_cmesh("ring", "cyl", 0.8, 0.8, 0.03), _mat(Color(0.22, 0.74, 0.97, 0.6), 0.9, 0.0, true, 0.6), Vector3(0.0, 0.34, 0.0), self)
	for i in range(7):
		var cg := Node3D.new()
		cg.position = Vector3(-24.0 + float(i) * 8.0, 6.0 + float(i % 3) * 1.6, -15.0 - float(i % 2) * 4.0)
		add_child(cg)
		for k in range(4):
			_mi(_cmesh("cloud%d" % (k % 2), "sph", 1.1 + float(k % 2) * 0.5, 0.0, 0.0), _mat(Color(1, 1, 1), 1.0, 0.0, true), Vector3(float(k) * 1.2 - 1.8, float(k % 2) * 0.3, 0.0), cg)
		clouds.append(cg)
func _build_actors() -> void:
	var cap := CapsuleShape3D.new()
	cap.radius = 0.4
	cap.height = 1.2
	p1_body = _make_body("char", cap, Vector3(-7.5, 0.62, 1.7)) as CharacterBody3D
	p1_body.name = "Player1"
	var cap2 := CapsuleShape3D.new()
	cap2.radius = 0.4
	cap2.height = 1.2
	p2_body = _make_body("char", cap2, Vector3(5.5, 0.62, 1.7)) as CharacterBody3D
	p2_body.name = "Player2"
	corgi_e = _new_ent("corgi", p1_body)
	corgi_e.node.position = Vector3(0.0, -0.6, 0.0)
	chef_e = _new_ent("chef", p2_body)
	chef_e.node.position = Vector3(0.0, -0.6, 0.0)
	var cot: Ent = _new_ent("cottage", self)
	cot.node.position = Vector3(-6.5, 0.0, -8.4)
	for i in range(LZ.size()):
		var a: Ent = _new_ent("arch", self)
		a.node.position = Vector3(_pf("frostX"), 0.3, _lane_z(i))
		arches.append(a)
		var pd: Ent = _new_ent("pad", self)
		pd.node.position = Vector3(_pf("padX"), 0.24, _lane_z(i))
		pads.append(pd)
	koala_e = _new_ent("koala", self)
	koala_e.node.position = Vector3(10.2, 0.0, -6.2)
	koala_e.node.rotation.y = -0.5
	for i in range(8):
		var g: Ent = _new_ent("gift", self)
		g.node.position = Vector3(6.2 + float(i % 4) * 1.1, float(i / 4) * 0.8, -7.6)
		g.node.visible = false
		gifts.append(g)
	for i in range(6):
		var c: Ent = _new_ent("coin", self)
		c.node.visible = false
		coin_pool.append(c)

# ------------------------------------------------------------------ entities and models
func _new_ent(kind: String, parent: Node) -> Ent:
	var e := Ent.new()
	e.kind = kind
	e.node = Node3D.new()
	parent.add_child(e.node)
	e.wrap = _fallback(kind)
	e.node.add_child(e.wrap)
	e.ph = rng.randf() * 6.0
	all_ents.append(e)
	return e
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	if kind == "corgi":
		var body: MeshInstance3D = _mi(_cmesh("cap_c", "cap", 0.3, 1.2, 0.0), _mat(Color.html("#f2a65a")), Vector3(0.0, 0.5, 0.0), g)
		body.rotation.x = PI / 2.0
		_sph(g, 0.3, Color.html("#f2a65a"), Vector3(0.0, 0.72, 0.62))
		_box(g, Vector3(0.3, 0.2, 0.28), Color.html("#fff4e6"), Vector3(0.0, 0.62, 0.88))
		_sph(g, 0.07, Color.html("#2b1d1d"), Vector3(0.0, 0.7, 1.03))
		for s in [-1.0, 1.0]:
			_cyl(g, 0.0, 0.11, 0.3, Color.html("#d9822b"), Vector3(float(s) * 0.2, 1.05, 0.55))
			_cyl(g, 0.07, 0.07, 0.35, Color.html("#fff4e6"), Vector3(float(s) * 0.2, 0.17, 0.35))
			_cyl(g, 0.07, 0.07, 0.35, Color.html("#fff4e6"), Vector3(float(s) * 0.2, 0.17, -0.3))
		_sph(g, 0.12, Color.html("#fff4e6"), Vector3(0.0, 0.62, -0.72))
	elif kind == "chef":
		_mi(_cmesh("cap_w", "cap", 0.42, 1.8, 0.0), _mat(Color.WHITE), Vector3(0.0, 1.0, 0.0), g)
		_box(g, Vector3(0.7, 0.8, 0.12), Color.html("#ff9ebd"), Vector3(0.0, 0.95, 0.4))
		_sph(g, 0.4, Color.html("#f6c9a0"), Vector3(0.0, 1.95, 0.0))
		_cyl(g, 0.32, 0.36, 0.55, Color.WHITE, Vector3(0.0, 2.5, 0.0))
		_sph(g, 0.4, Color.WHITE, Vector3(0.0, 2.9, 0.0))
		for s in [-1.0, 1.0]:
			_sph(g, 0.12, Color.WHITE, Vector3(float(s) * 0.6, 1.1, 0.1), Vector3(1.0, 2.4, 1.0))
			_sph(g, 0.05, Color.html("#2b1d1d"), Vector3(float(s) * 0.15, 2.0, 0.37))
	elif kind == "koala":
		_sph(g, 0.62, Color.html("#9aa3b2"), Vector3(0.0, 0.62, 0.0), Vector3(1.0, 1.05, 0.9))
		_sph(g, 0.48, Color.html("#aab2c0"), Vector3(0.0, 1.5, 0.05))
		for s in [-1.0, 1.0]:
			_sph(g, 0.26, Color.html("#8a93a3"), Vector3(float(s) * 0.5, 1.8, 0.0))
			_sph(g, 0.05, Color.html("#222222"), Vector3(float(s) * 0.17, 1.58, 0.43))
		_sph(g, 0.15, Color.html("#2f2f38"), Vector3(0.0, 1.46, 0.46), Vector3(1.0, 1.3, 0.8))
	elif kind == "pad":
		_cyl(g, 0.6, 0.66, 0.14, Color.html("#ff8fb8"), Vector3(0.0, 0.07, 0.0))
		for k in range(3):
			_tor(g, 0.26, 0.38, Color.html("#ffd24d"), Vector3(0.0, 0.2 + float(k) * 0.16, 0.0))
		_cyl(g, 0.62, 0.62, 0.1, Color.html("#ffb3cf"), Vector3(0.0, 0.76, 0.0))
	elif kind == "coin":
		var cm: MeshInstance3D = _mi(_cmesh("coin", "cyl", 0.42, 0.42, 0.12), _mat(Color.html("#ffd24d"), 0.3, 0.2), Vector3.ZERO, g)
		cm.rotation.x = PI / 2.0
		_sph(g, 0.16, Color.html("#fff2a8"), Vector3(0.0, 0.0, 0.08))
	elif kind == "gift":
		_box(g, Vector3(0.8, 0.7, 0.8), Color.html("#ff8fb8"), Vector3(0.0, 0.35, 0.0))
		_box(g, Vector3(0.86, 0.14, 0.2), Color.html("#fff4b0"), Vector3(0.0, 0.35, 0.0))
		_box(g, Vector3(0.2, 0.74, 0.86), Color.html("#fff4b0"), Vector3(0.0, 0.35, 0.0))
		_sph(g, 0.15, Color.html("#fff4b0"), Vector3(0.0, 0.8, 0.0))
	elif kind == "arch":
		var cols: Array = ["#ff8fb8", "#ffd24d", "#8fe3ff", "#b9f2a0"]
		for k in range(9):
			var a: float = PI * float(k) / 8.0
			_sph(g, 0.24, Color.html(String(cols[k % 4])), Vector3(0.0, sin(a) * 1.4 + 0.2, -cos(a) * 1.4))
		for s in [-1.0, 1.0]:
			_cyl(g, 0.06, 0.06, 0.4, Color.html("#f5e1c8"), Vector3(0.0, 0.2, float(s) * 1.4))
	elif kind == "cottage":
		_box(g, Vector3(4.6, 2.4, 3.4), Color.html("#fff0d9"), Vector3(0.0, 1.2, 0.0))
		var roof: MeshInstance3D = _cyl(g, 0.0, 3.8, 1.8, Color.html("#ff9ebd"), Vector3(0.0, 3.3, 0.0))
		roof.rotation.y = PI / 4.0
		_box(g, Vector3(0.9, 1.5, 0.1), Color.html("#b9774a"), Vector3(0.0, 0.75, 1.72))
		_box(g, Vector3(0.8, 0.8, 0.1), Color.html("#9fd8ff"), Vector3(1.5, 1.4, 1.72))
		_cyl(g, 0.28, 0.32, 1.2, Color.html("#c9858f"), Vector3(1.5, 3.7, -0.6))
	return g
func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null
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
func _neutralize(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = true
	for c in n.get_children():
		_neutralize(c)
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
		var root: Node3D = n as Node3D
		_neutralize(root)
		_tag_tree(root)
		return root
	if n != null:
		n.free()
	return null
func _dress(e: Ent) -> void:
	if e.dressed:
		return
	e.dressed = true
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
	if e.kind == "arch":
		inner.rotation.y = PI / 2.0
	var meshes: Array = []
	_collect_meshes(model, meshes)
	var inv: Transform3D = wrap.global_transform.affine_inverse()
	var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m
		var bb: AABB = mi.get_aabb()
		var xf: Transform3D = inv * mi.global_transform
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
	var sz: Vector3 = mx - mn
	var k: float = float(ASSET_SIZE.get(e.kind, 1.0)) / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = -(mn + mx) * 0.5
	wrap.scale = Vector3.ONE * k
	if e.kind != "coin":
		wrap.position.y = sz.y * k / 2.0
	e.base_y = wrap.position.y
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap
	e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"]))
		e.walk_clip = _clip_for(e.anim, ASSET_WALK.get(e.kind, []))
		e.act_clip = _clip_for(e.anim, ASSET_ACT.get(e.kind, []))
		for cn in [e.idle_clip, e.walk_clip]:
			if String(cn) != "":
				var an: Animation = e.anim.get_animation(String(cn))
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
		if e.idle_clip != "":
			e.anim.play(e.idle_clip)
func _kick(e: Ent) -> void:
	e.kick = 1.0
	if e.anim != null and e.act_clip != "":
		e.anim.play(e.act_clip)
		e.act_left = e.anim.get_animation(e.act_clip).length
func _anim_ent(e: Ent, dt: float, moving: bool) -> void:
	e.ph += dt
	if e.anim != null and e.idle_clip != "":
		if e.act_left > 0.0:
			e.act_left -= dt
			if e.act_left <= 0.0:
				e.anim.play(e.idle_clip, 0.15)
		elif e.walk_clip != "" and moving != e.moving:
			e.moving = moving
			e.anim.play(e.walk_clip if moving else e.idle_clip, 0.2)
	else:
		var bob: float = absf(sin(e.ph * 11.0)) * 0.14 if moving else sin(e.ph * 2.2) * 0.03
		e.wrap.position.y = e.base_y + bob
		e.wrap.rotation.z = sin(e.ph * 11.0) * 0.07 if moving else 0.0
	if e.kick > 0.0:
		e.kick = maxf(0.0, e.kick - dt * 3.2)
		if e.kind == "pad" and e.act_clip == "":
			e.wrap.scale.y = 1.0 + 0.45 * sin(e.kick * PI)
		if e.kind == "koala" and e.act_clip == "":
			e.wrap.position.y = e.base_y + sin(e.kick * PI) * 0.7

# ------------------------------------------------------------------ fx
func _build_fx() -> void:
	for i in range(14):
		var m := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.5
		sm.height = 1.0
		sm.radial_segments = 10
		sm.rings = 5
		m.mesh = sm
		m.set_meta("allow_float", true)
		m.set_meta("allow_buried", true)
		var mt := StandardMaterial3D.new()
		mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mt.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		m.material_override = mt
		m.visible = false
		add_child(m)
		fx_nodes.append(m)
		fx_t.append(9.0)
		fx_sc.append(1.0)
func _burst(x: float, y: float, z: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_nodes.size()
	var m: MeshInstance3D = fx_nodes[fx_head]
	(m.material_override as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.8)
	m.position = Vector3(x, y, z)
	m.visible = true
	fx_t[fx_head] = 0.0
	fx_sc[fx_head] = sc
func _update_fx(dt: float) -> void:
	for i in range(fx_nodes.size()):
		var tt: float = float(fx_t[i])
		if tt >= 1.0:
			continue
		tt += dt * 1.6
		fx_t[i] = tt
		var m: MeshInstance3D = fx_nodes[i]
		if tt >= 1.0:
			m.visible = false
			continue
		m.scale = Vector3.ONE * float(fx_sc[i]) * (0.6 + 2.0 * tt)
		var sm: StandardMaterial3D = m.material_override as StandardMaterial3D
		sm.albedo_color.a = (1.0 - tt) * 0.8

# ------------------------------------------------------------------ hud
func _label(parent: Node, fs: int, al: int, boxed_bg: bool) -> Label:
	var l := Label.new()
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color.html("#5b3a29"))
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if boxed_bg:
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(1.0, 0.96, 0.9, 0.88)
		sb.border_color = Color.html(String(TH.get("accent", "#ff8fb8")))
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(10)
		sb.content_margin_left = 8.0
		sb.content_margin_right = 8.0
		sb.content_margin_top = 5.0
		sb.content_margin_bottom = 5.0
		l.add_theme_stylebox_override("normal", sb)
	parent.add_child(l)
	return l
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "Hud"
	add_child(cl)
	hud_tl = _label(cl, 13, HORIZONTAL_ALIGNMENT_LEFT, true)
	hud_hint = _label(cl, 15, HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_score = _label(cl, 13, HORIZONTAL_ALIGNMENT_LEFT, true)
	hud_sub = _label(cl, 14, HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_ctl = _label(cl, 11, HORIZONTAL_ALIGNMENT_LEFT, true)
	hud_ctl.text = "P1 Corgi: WASD + Space flip\nP2 Chef: Arrows + Enter box\nTab AI buddy | R reset"
	hud_banner = _label(cl, 28, HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_banner.text = ""
	hud_banner.visible = false
	hud_toast = _label(cl, 22, HORIZONTAL_ALIGNMENT_CENTER, false)
	hud_toast.text = ""
	hud_toast.visible = false
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0)
	hud_tl.size = Vector2(164.0, 100.0)
	hud_hint.position = Vector2(180.0, 8.0)
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 44.0)
	hud_score.position = Vector2(vs.x - 190.0, 10.0)
	hud_score.size = Vector2(180.0, 84.0)
	hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0)
	hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 40.0)
	hud_ctl.position = Vector2(10.0, vs.y - 8.0 - 62.0)
	hud_ctl.size = Vector2(164.0, 62.0)
	hud_banner.position = Vector2(vs.x * 0.5 - 280.0, vs.y * 0.5 - 130.0)
	hud_banner.size = Vector2(560.0, 130.0)
	hud_toast.position = Vector2(vs.x * 0.5 - 200.0, 70.0)
	hud_toast.size = Vector2(400.0, 36.0)
func _hint_now() -> String:
	if hint_t > 0.0:
		return hint_text
	var sp: float = _lv("beltSpeed")
	var win: float = 2.0 * _pf("padWindow")
	var n: int = int(floor(hint_clock / 7.0)) % 4
	if phase == "intro":
		return "Press any key to open the bakery! Belt speed = distance / time."
	if phase == "clear":
		return "Belts get faster next level: less time to flip!"
	if n == 0:
		return "SPEED: belts move %.1f m/s and the flip pad is %.1f m long, so you get %.2f s to flip!" % [sp, win, win / sp]
	if n == 1:
		return "MATCH: flip each pastry onto the belt with its color and letter, then box what the ticket needs."
	if n == 2:
		return "RATE: %d orders in %d s means one order every %.1f s. Keep the pace!" % [int(_lv("goal")), int(_lv("time")), _lv("time") / maxf(_lv("goal"), 1.0)]
	return "TEAM: Corgi flips with Space (hold W or S to pick the way), Chef boxes with Enter on frosted pastries."
func _combo_mult() -> int:
	return mini(int(_pf("comboMax")), 1 + int(floor(float(combo) / _pf("comboStep"))))
func _update_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_hint.size.x = vs.x - 180.0 - 196.0
	hud_sub.position.y = vs.y - 8.0 - 40.0
	var lvn: String = String((LEVELS[lvl] as Dictionary).get("name", ""))
	hud_tl.text = "CORGI CLOUD BAKERY\nL%d %s\nTIME %ds | %.1f m/s\nKoala %s | AI %s" % [lvl + 1, lvn, int(ceil(time_left)), _lv("beltSpeed"), "READY" if helper_ready else ("%d/%d" % [helper, int(_pf("helperEvery"))]), ai_role if ai_on else "off"]
	hud_score.text = "SCORE %d\nORDERS %d/%d\nCOMBO x%d (%d)\nBEST %d" % [score, done, int(_lv("goal")), _combo_mult(), combo, best]
	hud_hint.text = _hint_now()
	var s: String = "ORDERS "
	for ti in range(tickets.size()):
		var k: Dictionary = tickets[ti]
		s += "#%d " % (done + ti + 1)
		for ty in range(TYPES.size()):
			for j in range(int((k["need"] as Array)[ty])):
				if j < int((k["have"] as Array)[ty]):
					s += "[x]"
				else:
					s += "[%s]" % _tletter(ty)
		s += "   "
	if tickets.size() == 0:
		s += "(all boxed!)"
	hud_sub.text = s
	hud_toast.visible = toast_t > 0.0 and hud_toast.text != ""
	if phase == "clear":
		hud_banner.text = "BELL RINGS! Level %d clear\nNext: belts run faster!" % (lvl + 1)
	elif phase == "win":
		hud_banner.text = "ALL ORDERS BOXED!\nScore %d - Space, Enter or R to bake again" % score
	elif phase == "lose":
		hud_banner.text = "The bell rang too soon\n%d of %d orders boxed - Space, Enter or R to retry" % [done, int(_lv("goal"))]
	else:
		hud_banner.text = ""
	hud_banner.visible = hud_banner.text != ""

# ------------------------------------------------------------------ audio helpers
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
		var map: Dictionary = {"flip": "jump", "home": "coin", "box": "putt", "spare": "bump", "coin": "coin", "bell": "victory", "miss": "bump", "win": "victory", "lose": "bump", "helper": "stomp"}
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
	voice_at[clip] = now
	voice_player.stream = stream
	voice_player.play()

# ------------------------------------------------------------------ game logic
func _set_hint(txt: String, secs: float) -> void:
	hint_text = txt
	hint_t = secs
func _toast(txt: String) -> void:
	toast_t = 1.1
	hud_toast.text = txt
func _make_ticket() -> Dictionary:
	var lo: int = int(_lv("ticketMin"))
	var hi: int = int(_lv("ticketMax"))
	var n: int = lo + rng.randi_range(0, maxi(0, hi - lo))
	var need: Array = []
	var have: Array = []
	for i in range(TYPES.size()):
		need.append(0)
		have.append(0)
	for i in range(n):
		var ti: int = rng.randi_range(0, TYPES.size() - 1)
		need[ti] = int(need[ti]) + 1
	return {"need": need, "have": have, "n": n}
func _issue_tickets() -> void:
	while tickets.size() < int(_pf("maxTickets")) and issued < int(_lv("goal")):
		tickets.append(_make_ticket())
		issued += 1
func _clear_items() -> void:
	for o in items:
		var it: Item = o as Item
		if it.node != null:
			it.node.queue_free()
		if it.ent != null:
			it.ent.node.visible = false
	items.clear()
func _start_level(i: int) -> void:
	lvl = i
	time_left = _lv("time")
	tickets.clear()
	issued = 0
	done = 0
	spawn_t = 0.8
	flip_cd = 0.0
	box_cd = 0.0
	_clear_items()
	_issue_tickets()
	_set_hint("Level %d: %s - %d orders before the bell!" % [i + 1, String((LEVELS[i] as Dictionary).get("name", "")), int(_lv("goal"))], 3.5)
func _start_play() -> void:
	if phase != "intro":
		return
	phase = "play"
	phase_t = 0.0
	_voice("guide_party_start")
	_sfx("bell")
func _reset_game() -> void:
	score = 0
	combo = 0
	combo_t = 0.0
	gifts_n = 0
	helper = 0
	helper_ready = false
	flips = 0
	boxed = 0
	missed = 0
	for g in gifts:
		(g as Ent).node.visible = false
	_start_level(0)
	phase = "play"
	phase_t = 0.0
	end_lock = 0.0
func _demand(ty: int) -> int:
	var d: int = 0
	for k in tickets:
		d += maxi(0, int((k["need"] as Array)[ty]) - int((k["have"] as Array)[ty]))
	for o in items:
		var it: Item = o as Item
		if it.kind == "pastry" and it.type == ty:
			d -= 1
	return d
func _needed(ty: int) -> int:
	for i in range(tickets.size()):
		var k: Dictionary = tickets[i]
		if int((k["need"] as Array)[ty]) > int((k["have"] as Array)[ty]):
			return i
	return -1
func _build_pastry(it: Item) -> void:
	var g := Node3D.new()
	var tc: Color = _tcol(it.type)
	_mi(_cmesh("plate", "cyl", 0.5, 0.5, 0.05), _mat(tc, 0.6, 0.3), Vector3(0.0, 0.02, 0.0), g)
	var fr := Node3D.new()
	g.add_child(fr)
	if it.type == 0:
		var c0: MeshInstance3D = _mi(_cmesh("cro0", "cap", 0.17, 0.8, 0.0), _mat(Color.html("#e9a53c")), Vector3(0.0, 0.2, 0.0), g)
		c0.rotation.z = PI / 2.0
		for s in [-1.0, 1.0]:
			var c1: MeshInstance3D = _mi(_cmesh("cro1", "cap", 0.13, 0.5, 0.0), _mat(Color.html("#d9922c")), Vector3(float(s) * 0.34, 0.18, 0.16), g)
			c1.rotation.z = PI / 2.0
			c1.rotation.y = float(s) * 0.7
		_sph(fr, 0.2, Color.html("#fff0b8"), Vector3(0.0, 0.34, 0.0), Vector3(1.6, 0.4, 0.8))
	elif it.type == 1:
		_cyl(g, 0.28, 0.2, 0.28, Color.html("#e8a76c"), Vector3(0.0, 0.17, 0.0))
		_sph(g, 0.3, Color.html("#fff4e0"), Vector3(0.0, 0.34, 0.0))
		_cyl(fr, 0.0, 0.26, 0.32, Color.html("#ff9ebd"), Vector3(0.0, 0.62, 0.0))
		_sph(fr, 0.07, Color.html("#e5384c"), Vector3(0.0, 0.82, 0.0))
	else:
		_tor(g, 0.14, 0.42, Color.html("#b9774a"), Vector3(0.0, 0.18, 0.0))
		var ic: MeshInstance3D = _tor(fr, 0.14, 0.44, Color.html("#ff9ebd"), Vector3(0.0, 0.24, 0.0))
		ic.scale = Vector3(1.0, 0.6, 1.0)
	g.scale = Vector3.ONE * 1.3
	fr.visible = false
	it.node = g
	it.frost = fr
	add_child(g)
func _spawn_item() -> void:
	if rng.randf() < _lv("coinChance"):
		var ce: Ent = null
		for o in coin_pool:
			if not (o as Ent).node.visible:
				ce = o as Ent
				break
		if ce == null:
			return
		var cl: int = rng.randi_range(0, 2)
		ce.node.visible = true
		var ci := Item.new()
		ci.kind = "coin"
		ci.type = -1
		ci.lane = cl
		ci.x = _pf("ovenX") + 1.0
		ci.z = _lane_z(cl)
		ci.y = 0.95
		ci.ent = ce
		items.append(ci)
		return
	var ty: int = rng.randi_range(0, TYPES.size() - 1)
	if rng.randf() < _lv("pNeed"):
		var ds: Array = []
		for k in range(TYPES.size()):
			if _demand(k) > 0:
				ds.append(k)
		if ds.size() > 0:
			ty = int(ds[rng.randi_range(0, ds.size() - 1)])
	var lane: int = ty
	if rng.randf() >= _lv("pHome"):
		var far: int = -1
		if ty == 0:
			far = 2
		elif ty == 2:
			far = 0
		if far >= 0 and rng.randf() < _lv("pFar") * 2.0:
			lane = far
		elif ty == 1:
			lane = 0 if rng.randf() < 0.5 else 2
		else:
			lane = 1
	var it := Item.new()
	it.kind = "pastry"
	it.type = ty
	it.lane = lane
	it.x = _pf("ovenX") + 1.0
	it.z = _lane_z(lane)
	it.y = 0.3
	_build_pastry(it)
	it.node.position = Vector3(it.x, it.y, it.z)
	it.skip = rng.randf() < _pf("aiSlip")
	items.append(it)
func _drop_item(it: Item) -> void:
	if it.node != null:
		it.node.queue_free()
		it.node = null
	if it.ent != null:
		it.ent.node.visible = false
	items.erase(it)
func _award(pts: int, x: float, z: float) -> int:
	var mult: int = _combo_mult()
	var v: int = pts * mult
	score += v
	best = maxi(best, score)
	_toast("+%d" % v)
	return mult
func _do_flip(dir: int) -> bool:
	if flip_cd > 0.0:
		return false
	var cand: Item = null
	var bd: float = 1e9
	var bp: Vector3 = p1_body.position
	for o in items:
		var it: Item = o as Item
		if it.kind != "pastry" or it.state != "belt" or absf(it.x - _pf("padX")) > _pf("padWindow"):
			continue
		var d: float = Vector2(it.x - bp.x, it.z - bp.z).length()
		if d <= _pf("padReach") and d < bd:
			bd = d
			cand = it
	if cand == null:
		return false
	var dd: int = dir
	if dd == 0:
		dd = int(signf(float(cand.type - cand.lane)))
	if dd == 0:
		_set_hint("Already on the %s belt - perfect! Let it ride." % _tname(cand.type), 2.0)
		return false
	var nl: int = clampi(cand.lane + dd, 0, TYPES.size() - 1)
	if nl == cand.lane:
		return false
	var from_lane: int = cand.lane
	cand.state = "flip"
	cand.ft = 0.0
	cand.fz = cand.z
	cand.tz = _lane_z(nl)
	cand.lane = nl
	flip_cd = _pf("flipCooldown")
	flips += 1
	_kick(pads[nl] as Ent)
	_kick(pads[from_lane] as Ent)
	_sfx("flip")
	shake = 0.12
	if nl == cand.type:
		_award(int(_pf("scoreHome")), cand.x, cand.z)
		_burst(cand.x, 1.0, cand.z, _tcol(cand.type), 1.6)
		_sfx("home")
		_set_hint("%s is on its own belt!" % _tname(cand.type), 2.0)
	else:
		_award(int(_pf("scoreFlip")), cand.x, cand.z)
	return true
func _box_item(it: Item, by_helper: bool) -> void:
	if it.kind == "coin":
		score += int(_pf("scoreCoin"))
		time_left += _pf("coinTime")
		_toast("+%d +%ds" % [int(_pf("scoreCoin")), int(_pf("coinTime"))])
		_burst(it.x, 1.0, it.z, Color.html("#ffd24d"), 2.0)
		_sfx("coin")
		_drop_item(it)
		return
	boxed += 1
	var ti: int = _needed(it.type)
	var x: float = it.x
	var z: float = it.z
	if ti >= 0:
		var k: Dictionary = tickets[ti]
		(k["have"] as Array)[it.type] = int((k["have"] as Array)[it.type]) + 1
		combo += 1
		combo_t = _pf("comboWindow")
		_award(int(_pf("scoreMatch")), x, z)
		_burst(x, 1.0, z, _tcol(it.type), 1.6)
		_sfx("box")
		var complete: bool = true
		for ty in range(TYPES.size()):
			if int((k["have"] as Array)[ty]) < int((k["need"] as Array)[ty]):
				complete = false
		if complete:
			_complete_ticket(ti)
	else:
		combo = 0
		score += int(_pf("scoreSpare"))
		_toast("spare +%d" % int(_pf("scoreSpare")))
		_sfx("spare")
	if by_helper:
		_set_hint("Koala saved a pastry!", 2.0)
		_kick(koala_e)
	_drop_item(it)
func _complete_ticket(ti: int) -> void:
	tickets.remove_at(ti)
	done += 1
	score += int(_pf("scoreTicket"))
	best = maxi(best, score)
	gifts_n += 1
	var ge: Ent = gifts[(gifts_n - 1) % gifts.size()] as Ent
	ge.node.visible = true
	_kick(ge)
	_kick(koala_e)
	_burst(p2_body.position.x, 1.6, p2_body.position.z, Color.html("#ff8fb8"), 3.2)
	_sfx("bell")
	_voice("guide_celebrate")
	_toast("ORDER BOXED! +%d" % int(_pf("scoreTicket")))
	helper += 1
	if helper >= int(_pf("helperEvery")) and not helper_ready:
		helper_ready = true
		_sfx("helper")
		_set_hint("Koala helper is ready to save the next missed pastry!", 2.5)
	_issue_tickets()
	if done >= int(_lv("goal")):
		_finish_level()
func _finish_level() -> void:
	score += int(_pf("scoreClear")) + int(floor(time_left)) * int(_pf("scoreTimeLeft"))
	best = maxi(best, score)
	_clear_items()
	if lvl >= LEVELS.size() - 1:
		phase = "win"
		end_lock = _pf("endDelay")
		_sfx("win")
		_voice("guide_party_win")
	else:
		phase = "clear"
		phase_t = 0.0
		_sfx("win")
		_voice("race_final_lap")
func _lose_game() -> void:
	phase = "lose"
	end_lock = _pf("endDelay")
	_clear_items()
	_sfx("lose")
	_voice("race_bump")
func _tick(dt: float) -> void:
	var sp: float = _lv("beltSpeed")
	time_left -= dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	flip_cd = maxf(0.0, flip_cd - dt)
	box_cd = maxf(0.0, box_cd - dt)
	spawn_t -= dt
	if spawn_t <= 0.0:
		_spawn_item()
		spawn_t += _lv("spawnEvery") * (0.8 + 0.4 * rng.randf())
	var i: int = items.size() - 1
	while i >= 0:
		if i >= items.size():
			i = items.size() - 1
			if i < 0:
				break
		var it: Item = items[i] as Item
		i -= 1
		it.x += sp * dt
		if it.state == "flip":
			it.ft += dt
			var u: float = minf(1.0, it.ft / _pf("flipTime"))
			var e: float = u * u * (3.0 - 2.0 * u)
			it.z = it.fz + (it.tz - it.fz) * e
			it.y = 0.3 + sin(u * PI) * _pf("flipArc")
			if u >= 1.0:
				it.state = "belt"
				it.y = 0.3
				it.z = it.tz
		if not it.frosted and it.kind == "pastry" and it.x >= _pf("frostX"):
			it.frosted = true
			it.frost.visible = true
			_burst(it.x, 1.2, it.z, Color.WHITE, 1.0)
		if it.x > _pf("endX"):
			if helper_ready and it.kind == "pastry":
				helper_ready = false
				helper = 0
				_box_item(it, true)
			else:
				if it.kind == "pastry":
					missed += 1
					combo = 0
					_sfx("miss")
				_drop_item(it)
	if time_left <= 0.0:
		time_left = 0.0
		if phase == "play":
			_lose_game()
func _do_box() -> void:
	if box_cd > 0.0:
		return
	var cand: Item = null
	var bd: float = 1e9
	var bp: Vector3 = p2_body.position
	for o in items:
		var it: Item = o as Item
		if it.x < _pf("frostX") or (it.kind == "pastry" and not it.frosted):
			continue
		var dx: float = absf(it.x - bp.x)
		var dz: float = absf(it.z - bp.z)
		if dx > _pf("catchRX") or dz > _pf("catchRZ"):
			continue
		if dx + dz < bd:
			bd = dx + dz
			cand = it
	box_cd = _pf("boxCooldown") if cand != null else 0.12
	if cand != null:
		_box_item(cand, false)

# ------------------------------------------------------------------ ai buddy
func _ai_p1() -> Dictionary:
	var tgt: Item = null
	var pxx: float = _pf("padX")
	var pw: float = _pf("padWindow")
	for o in items:
		var it: Item = o as Item
		if it.kind == "pastry" and not it.skip and it.state == "belt" and it.type != it.lane and it.x < pxx + pw * 0.6:
			if tgt == null or it.x > tgt.x:
				tgt = it
	var p: Vector3 = p1_body.position
	var tz: float = 1.7
	if tgt != null:
		tz = tgt.z
	else:
		var nx: Item = null
		for o in items:
			var it2: Item = o as Item
			if it2.kind == "pastry" and it2.x < pxx and (nx == null or it2.x > nx.x):
				nx = it2
		if nx != null:
			tz = nx.z
	var ax: float = clampf((pxx - 0.3 - p.x) * 2.5, -1.0, 1.0)
	var az: float = clampf((tz - p.z) * 3.0, -1.0, 1.0)
	var act: bool = false
	var dir: int = 0
	if tgt != null and absf(tgt.x - pxx) < pw * 0.55 and Vector2(tgt.x - p.x, tgt.z - p.z).length() < _pf("padReach") - 0.3:
		act = true
		dir = int(signf(float(tgt.type - tgt.lane)))
	if absf(ax) < 0.12:
		ax = 0.0
	if absf(az) < 0.12:
		az = 0.0
	return {"ax": ax, "az": az, "act": act, "dir": dir}
func _ai_p2() -> Dictionary:
	var tgt: Item = null
	var p: Vector3 = p2_body.position
	for o in items:
		var it: Item = o as Item
		if it.x > _pf("endX") - 0.2 or it.x < p.x - 1.2 or it.x < _pf("frostX") - 4.0:
			continue
		if it.kind == "pastry" and (it.skip or _needed(it.type) < 0):
			continue
		if tgt == null or it.x < tgt.x:
			tgt = it
	var tx: float = 5.5
	var tz: float = 1.7
	var act: bool = false
	if tgt != null:
		tx = clampf(tgt.x, _pf("p2MinX"), _pf("p2MaxX"))
		tz = tgt.z
		act = tgt.x >= _pf("frostX") and (tgt.kind == "coin" or tgt.frosted) and absf(tgt.x - p.x) < 0.9 and absf(tgt.z - p.z) < 1.0
	var ax: float = clampf((tx - p.x) * 3.0, -1.0, 1.0)
	var az: float = clampf((tz - p.z) * 3.0, -1.0, 1.0)
	if absf(ax) < 0.1:
		ax = 0.0
	if absf(az) < 0.1:
		az = 0.0
	return {"ax": ax, "az": az, "act": act, "dir": 0}

# ------------------------------------------------------------------ input and movement
func _p1_axes() -> Vector2:
	var ax: float = 0.0
	var az: float = 0.0
	if Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
		ax += 1.0
	if Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
		ax -= 1.0
	if Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
		az += 1.0
	if Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
		az -= 1.0
	return Vector2(ax, az)
func _p2_axes() -> Vector2:
	var ax: float = 0.0
	var az: float = 0.0
	if Input.is_key_pressed(KEY_RIGHT):
		ax += 1.0
	if Input.is_key_pressed(KEY_LEFT):
		ax -= 1.0
	if Input.is_key_pressed(KEY_DOWN):
		az += 1.0
	if Input.is_key_pressed(KEY_UP):
		az -= 1.0
	return Vector2(ax, az)
func _control() -> void:
	var h1: Vector2 = _p1_axes()
	var h2: Vector2 = _p2_axes()
	var gp: Array = Input.get_connected_joypads()
	for i in range(mini(gp.size(), 2)):
		var id: int = int(gp[i])
		var gv := Vector2(Input.get_joy_axis(id, JOY_AXIS_LEFT_X), Input.get_joy_axis(id, JOY_AXIS_LEFT_Y))
		if gv.length() < 0.2:
			gv = Vector2.ZERO
		if i == 0:
			h1 += gv
		else:
			h2 += gv
		var ga: bool = Input.is_joy_button_pressed(id, JOY_BUTTON_A)
		if ga and not bool(pad_prev[i]):
			if i == 0:
				pend_flip = true
			else:
				pend_box = true
		pad_prev[i] = ga
	h1 = h1.limit_length(1.0)
	h2 = h2.limit_length(1.0)
	var f_now: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump")
	if f_now and not flip_prev:
		pend_flip = true
	flip_prev = f_now
	var b_now: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	if b_now and not box_prev:
		pend_box = true
	box_prev = b_now
	var h1_act: bool = h1.length() > 0.1 or f_now
	var h2_act: bool = h2.length() > 0.1 or b_now
	if h1_act:
		seen_p1 = true
		last_h1 = t
	if h2_act:
		seen_p2 = true
		last_h2 = t
	if phase == "intro" and (h1_act or h2_act or pend_flip or pend_box):
		_start_play()
	if (phase == "win" or phase == "lose") and end_lock <= 0.0 and (pend_flip or pend_box):
		pend_flip = false
		pend_box = false
		_reset_game()
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		_set_hint("AI buddy is helping the missing player." if ai_on else "AI buddy is resting. Humans only!", 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_reset_game()
	r_prev = r_now
	var c1: bool = ai_on and (t - last_h1 > 6.0)
	var c2: bool = ai_on and (t - last_h2 > 6.0)
	ai_role = "BOTH" if (c1 and c2) else ("P1" if c1 else ("P2" if c2 else "off"))
	var dir: int = 0
	p1v = h1
	p2v = h2
	if c1:
		var r1: Dictionary = _ai_p1()
		p1v = Vector2(float(r1["ax"]), float(r1["az"]))
		if bool(r1["act"]):
			pend_flip = true
			dir = int(r1["dir"])
	elif absf(h1.y) > 0.3:
		dir = int(signf(h1.y))
	if c2:
		var r2: Dictionary = _ai_p2()
		p2v = Vector2(float(r2["ax"]), float(r2["az"]))
		if bool(r2["act"]):
			pend_box = true
	if phase == "intro" and (pend_flip or pend_box):
		_start_play()
	if pend_flip:
		pend_flip = false
		if phase == "play":
			_do_flip(dir)
	if pend_box:
		pend_box = false
		if phase == "play":
			_do_box()
func _move_player(body: CharacterBody3D, axes: Vector2, spd: float, minx: float, maxx: float, dt: float, yaw_v: float) -> float:
	var a: Vector2 = axes.limit_length(1.0)
	var k: float = minf(1.0, dt * 14.0)
	var vx: float = body.velocity.x + (a.x * spd - body.velocity.x) * k
	var vz: float = body.velocity.z + (a.y * spd - body.velocity.z) * k
	var vy: float = body.velocity.y - 20.0 * dt
	if body.is_on_floor():
		vy = 0.0
	body.velocity = Vector3(vx, vy, vz)
	body.move_and_slide()
	body.position.x = clampf(body.position.x, minx, maxx)
	body.position.z = clampf(body.position.z, -_pf("zLimit"), _pf("zLimit"))
	var yaw: float = yaw_v
	if Vector2(vx, vz).length() > 0.8:
		var d: float = atan2(vx, vz) - yaw
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		yaw += d * minf(1.0, dt * 12.0)
	return yaw
func _physics_process(dt: float) -> void:
	t += dt
	hint_clock += dt
	if hint_t > 0.0:
		hint_t -= dt
	if end_lock > 0.0:
		end_lock -= dt
	if toast_t > 0.0:
		toast_t -= dt
	if sfx_life > 0.0:
		sfx_life -= dt
		if sfx_life <= 0.0:
			_sfx_release()
	_control()
	p1_yaw = _move_player(p1_body, p1v, _pf("p1Speed"), _pf("p1MinX"), _pf("p1MaxX"), dt, p1_yaw)
	p2_yaw = _move_player(p2_body, p2v, _pf("p2Speed"), _pf("p2MinX"), _pf("p2MaxX"), dt, p2_yaw)
	if phase == "intro":
		phase_t += dt
		if phase_t > _pf("introTime"):
			_start_play()
	elif phase == "play":
		_tick(dt)
	elif phase == "clear":
		phase_t += dt
		if phase_t > _pf("clearTime"):
			_start_level(lvl + 1)
			phase = "play"
			phase_t = 0.0

# ------------------------------------------------------------------ render
func _process(dt: float) -> void:
	var sp: float = _lv("beltSpeed")
	var off: float = fposmod(t * sp, 1.3)
	for i in range(bars.size()):
		var b: MeshInstance3D = bars[i]
		var lane: int = i / 18
		var k: int = i % 18
		b.position = Vector3(-11.7 + float(k) * 1.3 + off, 0.26, _lane_z(lane))
		b.visible = b.position.x < 11.8
	for o in items:
		var it: Item = o as Item
		if it.node != null:
			it.node.position = Vector3(it.x, it.y, it.z)
			it.node.rotation.y += dt * (9.0 if it.state == "flip" else 0.4)
		if it.ent != null:
			it.ent.node.position = Vector3(it.x, it.y, it.z)
			it.ent.node.rotation.y += dt * 3.0
	for i in range(pad_hi_mats.size()):
		var on: bool = false
		for o in items:
			var it2: Item = o as Item
			if it2.kind == "pastry" and it2.state == "belt" and it2.lane == i and absf(it2.x - _pf("padX")) < _pf("padWindow"):
				on = true
		var hm: StandardMaterial3D = pad_hi_mats[i]
		hm.albedo_color.a = (0.45 + 0.2 * sin(t * 14.0)) if on else 0.14
	var q1: Vector3 = p1_body.position
	var q2: Vector3 = p2_body.position
	corgi_e.node.rotation.y = p1_yaw
	chef_e.node.rotation.y = p2_yaw
	ring1.position = Vector3(q1.x, 0.34, q1.z)
	ring2.position = Vector3(q2.x, 0.34, q2.z)
	catch_box.position = Vector3(q2.x, 0.33, q2.z)
	_anim_ent(corgi_e, dt, Vector2(p1_body.velocity.x, p1_body.velocity.z).length() > 0.8)
	_anim_ent(chef_e, dt, Vector2(p2_body.velocity.x, p2_body.velocity.z).length() > 0.8)
	for e in all_ents:
		var en: Ent = e as Ent
		if en != corgi_e and en != chef_e and en.node.visible:
			_anim_ent(en, dt, false)
	for c in clouds:
		var cn: Node3D = c
		cn.position.x += dt * 0.4
		if cn.position.x > 30.0:
			cn.position.x = -30.0
	shake = maxf(0.0, shake - dt)
	cam.position = Vector3((randf() - 0.5) * shake * 0.8 if shake > 0.0 else 0.0, 15.0, 14.6)
	cam.look_at(Vector3(0.0, 0.0, -0.6), Vector3.UP)
	_update_fx(dt)
	_layout_hud()
	_update_hud()
func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "level": lvl + 1, "time_left": time_left, "orders_done": done,
		"combo": combo, "boxed": boxed, "flips": flips, "missed": missed, "items": items.size(),
		"p1": Vector2(p1_body.position.x, p1_body.position.z), "p2": Vector2(p2_body.position.x, p2_body.position.z),
		"ai": ai_on, "ai_role": ai_role}
func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null
	sfx_script = null
	items.clear()
	tickets.clear()
	all_ents.clear()
	pads.clear()
	arches.clear()
	gifts.clear()
	coin_pool.clear()
	bars.clear()
	pad_hi.clear()
	pad_hi_mats.clear()
	clouds.clear()
	fx_nodes.clear()
	fx_t.clear()
	fx_sc.clear()
	voice_at.clear()
	_mats.clear()
	_meshes.clear()
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	corgi_e = null
	chef_e = null
	koala_e = null
	rng = null
