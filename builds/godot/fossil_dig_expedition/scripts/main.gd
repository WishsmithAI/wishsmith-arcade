# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Dino Brush & Crane - co-op paleontology dig (Godot 4 target).
# P1 = pulse scanner / brush (WASD + Space). P2 = crane hauler (Arrows + Enter).
# Same rules and numbers as the web target (shared params).
extends Node3D

const COLS: int = 9
const ROWS: int = 6
const TILE: float = 2.0
const BRUSH_HITS: int = 3
const BRUSH_COOLDOWN: float = 0.2
const SCAN_COOLDOWN: float = 1.6
const SCAN_RADIUS: float = 3.5
const SCAN_GLOW: float = 5.0
const SCAN_SPEED: float = 9.0
const P1_SPEED: float = 6.2
const P2_SPEED: float = 6.8
const CARRY_SLOW: float = 0.8
const PICKUP_RANGE: float = 1.9
const DEPOSIT_RANGE: float = 3.7
const COMBO_WINDOW: float = 7.0
const COMBO_MAX: int = 5
const COMBO_STEP: float = 0.5
const BRUSH_PTS: int = 5
const UNCOVER_PTS: int = 50
const BONE_PTS: int = 100
const COMPLETE_PTS: int = 500
const TIME_PTS: int = 10
const SLIDE_WARN: float = 2.0
const CELEBRATE: float = 4.5
const AI_IDLE: float = 2.5
const SKY_HEX: String = "#fdba74"
const GROUND_HEX: String = "#d6a756"
const ACCENT_HEX: String = "#fbbf24"
const DIGS: Array = [{"name":"Baby T-Rex Gulch","bones":4,"time":90,"slide":0,"companion":"anim_baby_trex"},{"name":"Triceratops Ridge","bones":4,"time":85,"slide":0,"companion":"dino_triceratops"},{"name":"Stegosaurus Flats","bones":5,"time":90,"slide":18,"companion":"dino_stegosaurus"},{"name":"Brachiosaurus Basin","bones":5,"time":85,"slide":13,"companion":"dino_brachiosaurus"},{"name":"Ankylosaurus Canyon","bones":6,"time":95,"slide":10,"companion":"dino_ankylosaurus"}]

const PLX: float = 0.0
const PLZ: float = -10.5
const WBX0: float = -11.0
const WBX1: float = 11.0
const WBZ0: float = -12.6
const WBZ1: float = 7.8
const DEAD: float = 0.18
const USE_SFXR: bool = false

class Tile extends RefCounted:
	var c: int = 0
	var r: int = 0
	var x: float = 0.0
	var z: float = 0.0
	var depth: int = 3
	var bone: int = -1
	var mesh: MeshInstance3D = null
	var mat: StandardMaterial3D = null
	var glow: float = 0.0
	var w: float = 0.0
	var pend_on: bool = false
	var pend: float = 0.0
	var pend_w: float = 0.0
	var shake: float = 0.0
	var h: float = 0.1

class Bone extends RefCounted:
	var kind: int = 0
	var state: String = "buried"
	var x: float = 0.0
	var z: float = 0.0
	var node: Node3D = null
	var glow: MeshInstance3D = null
	var warn: float = 0.0
	var slot: int = -1
	var bob: float = 0.0

class Actor extends RefCounted:
	var id: String = ""
	var kind: String = "dino"
	var h: float = 1.5
	var c1: Color = Color.WHITE
	var c2: Color = Color.GRAY
	var horns: bool = false
	var plates: bool = false
	var neck: bool = false
	var cheer_names: Array = []
	var root: Node3D = null
	var holder: Node3D = null
	var fb: Node3D = null
	var ap: AnimationPlayer = null
	var anims: Dictionary = {}
	var cur: String = ""
	var t: float = 0.0

class Comp extends RefCounted:
	var id: String = ""
	var actor: Actor = null
	var active: bool = false
	var x: float = 0.0
	var z: float = 0.0
	var cheer: float = 0.0
	var spawn_t: float = 0.0
	var moving: bool = false
	var face: float = 0.0

class Plr extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var face: float = 0.0
	var moving: bool = false
	var brush_cd: float = 0.0
	var scan_cd: float = 0.0
	var scout_t: float = 0.0
	var carry: int = -1
	var body: CharacterBody3D = null

class Inp extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var held: bool = false
	var edge: bool = false

class Fx extends RefCounted:
	var node: Node3D = null
	var mat: StandardMaterial3D = null
	var life: float = 0.0
	var mx: float = 1.0
	var r0: float = 1.0
	var r1: float = 2.0
	var op: float = 0.9
	var size: float = 1.0
	var vx: float = 0.0
	var vy: float = 0.0
	var vz: float = 0.0
	var col: Color = Color.WHITE

class Pop extends RefCounted:
	var node: Label3D = null
	var life: float = 0.0

var SKY_COL: Color = Color.html(SKY_HEX)
var GROUND_COL: Color = Color.html(GROUND_HEX)
var ACCENT_COL: Color = Color.html(ACCENT_HEX)
var WARM_COL: Color = Color.html(ACCENT_HEX).lerp(Color(1.0, 0.48, 0.0), 0.6)
var COLD_COL: Color = Color(0.23, 0.42, 1.0)
var CLEARED_COL: Color = Color(0.66, 0.48, 0.21)
var SAND_A: Color = Color(0.89, 0.72, 0.41)
var SAND_B: Color = Color(0.86, 0.68, 0.36)

var gx0: float = 0.0
var gz0: float = 0.0
var tiles: Array = []
var bones: Array = []
var comps: Array = []
var actors: Dictionary = {}
var p1: Plr = null
var p2: Plr = null
var slots: Array = []
var fx_rings: Array = []
var fx_stars: Array = []
var fx_sparks: Array = []
var fx_chips: Array = []
var fx_pops: Array = []
var fx_cursor: int = 0
var tex_glow: ImageTexture = null
var tex_star: ImageTexture = null
var bone_mat: StandardMaterial3D = null
var cursor_node: Node3D = null
var cursor_mat: StandardMaterial3D = null
var foot_ring: MeshInstance3D = null
var foot_mat: StandardMaterial3D = null
var plinth_glow: MeshInstance3D = null
var plinth_glow_mat: StandardMaterial3D = null
var crane: Node3D = null
var crane_cable: MeshInstance3D = null
var crane_hook: MeshInstance3D = null
var trophy_actor: Actor = null
var cam: Camera3D = null
var _gltf_keep: Array = []
var sfx_node: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var sfx_pool: Array = []
var sfx_streams: Dictionary = {}
var sfx_idx: int = 0
var lbl_tl: Label = null
var lbl_score: Label = null
var lbl_hint: Label = null
var lbl_sub: Label = null
var lbl_banner: Label = null
var prev_keys: Dictionary = {}
var prev_held: Array = [false, false]
var rs: int = 0

var state: String = "play"
var state_t: float = 0.0
var score: int = 0
var combo: int = 0
var combo_t: float = 0.0
var combo_best: int = 0
var dig: int = 0
var dig_start_score: int = 0
var time_left: float = 0.0
var need: int = 0
var placed: int = 0
var t_total: float = 0.0
var toast_msg: String = ""
var toast_t: float = 0.0
var slide_t: float = 0.0
var retries: int = 0
var frames: int = 0
var ai_on: bool = true
var ai_touched: bool = false
var ai_tgt: int = -1
var ai_arrive: int = -1
var born_at: float = 0.0
var greeted: bool = false
var last_in: Array = [-99.0, -99.0]
var seen: Array = [false, false]

# ---------------------------------------------------------------- helpers
func _now() -> float:
	return t_total

func _imul(a: int, b: int) -> int:
	return ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF

func _rnd() -> float:
	rs = (rs + 0x6D2B79F5) & 0xFFFFFFFF
	var t: int = _imul(rs ^ (rs >> 15), 1 | rs)
	t = ((t + _imul(t ^ (t >> 7), 61 | t)) ^ t) & 0xFFFFFFFF
	return float((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0

func _hash2(a: float, b: float) -> float:
	var s: float = sin(a * 127.1 + b * 311.7) * 43758.5453
	return s - floorf(s)

func _edge(key: String, now: bool) -> bool:
	var was: bool = false
	if prev_keys.has(key):
		was = bool(prev_keys[key])
	prev_keys[key] = now
	return now and not was

func _mat(col: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	return m

func _add_mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi

func _box(sz: Vector3) -> BoxMesh:
	var b := BoxMesh.new()
	b.size = sz
	return b

func _sphere(r: float) -> SphereMesh:
	var s := SphereMesh.new()
	s.radius = r
	s.height = r * 2.0
	return s

func _cyl(rt: float, rb: float, h: float) -> CylinderMesh:
	var c := CylinderMesh.new()
	c.top_radius = rt
	c.bottom_radius = rb
	c.height = h
	c.radial_segments = 14
	return c

func _torus(ri: float, ro: float) -> TorusMesh:
	var t := TorusMesh.new()
	t.inner_radius = ri
	t.outer_radius = ro
	t.rings = 32
	t.ring_segments = 8
	return t

func _add_mat(col: Color, tex: Texture2D, billboard: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = col
	if tex != null:
		m.albedo_texture = tex
	if billboard:
		m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	return m

# EVERY physics body is created here so it always owns a CollisionShape3D with a shape.
func _make_body(kind: String, shape: Shape3D, pos: Vector3, shape_offset: Vector3 = Vector3.ZERO) -> Node3D:
	var body: Node3D = null
	if kind == "character":
		var cb := CharacterBody3D.new()
		cb.collision_layer = 2
		cb.collision_mask = 1
		body = cb
	elif kind == "area":
		body = Area3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.position = shape_offset
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

func _box_shape(sz: Vector3) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = sz
	return b

func _slot_pos(i: int, n: int) -> Vector3:
	return Vector3(PLX + (float(i) - float(n - 1) / 2.0) * 0.62, 0.72, PLZ + 0.2)

func _tile_h(d: int) -> float:
	if d <= 0:
		return 0.07
	return 0.1 + float(d) * 0.14

func _dig() -> Dictionary:
	return DIGS[dig] as Dictionary

# ---------------------------------------------------------------- setup
func _ready() -> void:
	gx0 = -float(COLS) * TILE / 2.0
	gz0 = -float(ROWS) * TILE / 2.0
	_make_textures()
	_build_env()
	_build_world()
	_build_players()
	_build_fx()
	_build_hud()
	_build_audio()
	born_at = _now()
	_full_reset()

func _make_textures() -> void:
	var g: Image = Image.create(64, 64, false, Image.FORMAT_RGBA8)
	var s: Image = Image.create(64, 64, false, Image.FORMAT_RGBA8)
	for y in range(64):
		for x in range(64):
			var dx: float = float(x) - 31.5
			var dy: float = float(y) - 31.5
			var d: float = Vector2(dx, dy).length() / 32.0
			var a: float = clampf(1.0 - d, 0.0, 1.0)
			a = a * a
			g.set_pixel(x, y, Color(1.0, 1.0, 1.0, a))
			var ang: float = atan2(dy, dx)
			var ray: float = pow(absf(cos(ang * 4.0)), 14.0) * clampf(1.0 - d, 0.0, 1.0)
			s.set_pixel(x, y, Color(1.0, 1.0, 1.0, maxf(a * 0.8, ray)))
	tex_glow = ImageTexture.create_from_image(g)
	tex_star = ImageTexture.create_from_image(s)

func _build_env() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = SKY_COL.lerp(Color(0.55, 0.7, 1.0), 0.35)
	sm.sky_horizon_color = SKY_COL
	sm.ground_horizon_color = GROUND_COL
	sm.ground_bottom_color = GROUND_COL.darkened(0.3)
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.fog_enabled = true
	env.fog_light_color = SKY_COL
	env.fog_density = 0.004
	we.environment = env
	add_child(we)
	var key := DirectionalLight3D.new()
	key.light_color = Color(1.0, 0.88, 0.69)
	key.light_energy = 1.5
	key.shadow_enabled = true
	add_child(key)
	key.look_at_from_position(Vector3(-11.0, 19.0, 9.0), Vector3.ZERO)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.66, 0.38)
	rim.light_energy = 0.9
	add_child(rim)
	rim.look_at_from_position(Vector3(9.0, 7.0, -20.0), Vector3.ZERO)
	cam = Camera3D.new()
	cam.fov = 45.0
	cam.far = 300.0
	add_child(cam)
	cam.position = Vector3(0.0, 18.5, 14.6)
	cam.look_at(Vector3(0.0, 0.0, -2.4), Vector3.UP)
	cam.current = true

func _build_world() -> void:
	var fl: Node3D = _make_body("static", _box_shape(Vector3(220.0, 1.0, 220.0)), Vector3(0.0, -0.5, 0.0))
	var pm := PlaneMesh.new()
	pm.size = Vector2(220.0, 220.0)
	_add_mesh(fl, pm, _mat(GROUND_COL, 1.0), Vector3(0.0, 0.5, 0.0))
	var wood: StandardMaterial3D = _mat(Color(0.42, 0.27, 0.14), 0.8)
	var gw: float = float(COLS) * TILE
	var gd: float = float(ROWS) * TILE
	_add_mesh(self, _box(Vector3(gw + 1.0, 0.5, 0.5)), wood, Vector3(0.0, 0.25, gz0 - 0.25))
	_add_mesh(self, _box(Vector3(gw + 1.0, 0.5, 0.5)), wood, Vector3(0.0, 0.25, -gz0 + 0.25))
	_add_mesh(self, _box(Vector3(0.5, 0.5, gd)), wood, Vector3(gx0 - 0.25, 0.25, 0.0))
	_add_mesh(self, _box(Vector3(0.5, 0.5, gd)), wood, Vector3(-gx0 + 0.25, 0.25, 0.0))
	for r in range(ROWS):
		for c in range(COLS):
			var t := Tile.new()
			t.c = c
			t.r = r
			t.x = gx0 + (float(c) + 0.5) * TILE
			t.z = gz0 + (float(r) + 0.5) * TILE
			t.mat = _mat(SAND_A if (c + r) % 2 == 0 else SAND_B, 0.95)
			t.mat.emission_enabled = true
			t.mat.emission = Color.BLACK
			t.depth = BRUSH_HITS
			t.h = _tile_h(BRUSH_HITS)
			t.mesh = _add_mesh(self, _box(Vector3(TILE * 0.95, 1.0, TILE * 0.95)), t.mat, Vector3(t.x, t.h * 0.5, t.z))
			t.mesh.scale = Vector3(1.0, t.h, 1.0)
			tiles.append(t)
	# decor: rocks, cacti, mesas
	var rock_m: StandardMaterial3D = _mat(Color(0.67, 0.43, 0.24), 1.0)
	var cact_m: StandardMaterial3D = _mat(Color(0.3, 0.6, 0.32), 0.8)
	rs = 900
	for i in range(16):
		var side: float = 1.0 if _rnd() > 0.5 else -1.0
		var s: float = 0.6 + _rnd() * 1.2
		var rk := _add_mesh(self, _sphere(1.0), rock_m, Vector3(side * (13.0 + _rnd() * 10.0), s * 0.4, -14.0 + _rnd() * 26.0))
		rk.scale = Vector3(s * 1.2, s * 0.8, s)
		if i % 2 == 0:
			var cs: float = 0.9 + _rnd() * 0.6
			var cx: float = side * (13.5 + _rnd() * 9.0)
			var cz: float = -12.0 + _rnd() * 24.0
			_add_mesh(self, _cyl(0.28 * cs, 0.32 * cs, 2.2 * cs), cact_m, Vector3(cx, 1.1 * cs, cz))
			_add_mesh(self, _cyl(0.16 * cs, 0.18 * cs, 0.9 * cs), cact_m, Vector3(cx + 0.5 * cs, 1.3 * cs, cz))
	rs = 300
	for i in range(6):
		var w: float = 8.0 + _rnd() * 10.0
		var mh: float = 6.0 + _rnd() * 8.0
		_add_mesh(self, _box(Vector3(w, mh, 6.0)), _mat(Color(0.76, 0.44, 0.23), 1.0), Vector3(-46.0 + float(i) * 18.0 + _rnd() * 5.0, mh / 2.0 - 0.2, -48.0 - _rnd() * 10.0))
	# exhibit plinth (collider + visuals)
	var plinth_body: Node3D = _make_body("static", _cyl_shape(2.3, 1.0), Vector3(PLX, 0.5, PLZ))
	if plinth_body == null:
		return
	var pl := Node3D.new()
	pl.position = Vector3(PLX, 0.0, PLZ)
	add_child(pl)
	_add_mesh(pl, _cyl(2.2, 2.4, 0.5), _mat(Color(0.91, 0.84, 0.69), 0.7), Vector3(0.0, 0.25, 0.0))
	_add_mesh(pl, _cyl(1.95, 2.1, 0.12), _mat(Color(0.79, 0.66, 0.41), 0.6), Vector3(0.0, 0.56, 0.0))
	plinth_glow_mat = _add_mat(Color(ACCENT_COL.r, ACCENT_COL.g, ACCENT_COL.b, 0.5), null, false)
	plinth_glow = _add_mesh(pl, _torus(1.9, 2.3), plinth_glow_mat, Vector3(0.0, 0.05, 0.0))
	plinth_glow.scale = Vector3(1.0, 0.1, 1.0)
	var sign3 := Label3D.new()
	sign3.text = "EXHIBIT"
	sign3.font_size = 64
	sign3.pixel_size = 0.016
	sign3.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign3.modulate = ACCENT_COL
	sign3.outline_size = 12
	sign3.position = Vector3(0.0, 3.6, -0.5)
	pl.add_child(sign3)
	for i in range(6):
		var sm: StandardMaterial3D = _add_mat(Color(1.0, 0.82, 0.48, 0.45), null, false)
		var ring := _add_mesh(self, _torus(0.22, 0.34), sm, Vector3.ZERO)
		ring.scale = Vector3(1.0, 0.1, 1.0)
		ring.visible = false
		slots.append(ring)
	# tile cursor + foot ring
	cursor_node = Node3D.new()
	add_child(cursor_node)
	cursor_mat = _add_mat(Color(ACCENT_COL.r, ACCENT_COL.g, ACCENT_COL.b, 0.85), null, false)
	for sd in [Vector2(0, 1), Vector2(0, -1), Vector2(1, 0), Vector2(-1, 0)]:
		var sv: Vector2 = sd
		var bx: Vector3 = Vector3(0.09 if sv.x != 0.0 else TILE * 0.98, 0.06, 0.09 if sv.y != 0.0 else TILE * 0.98)
		_add_mesh(cursor_node, _box(bx), cursor_mat, Vector3(sv.x * TILE * 0.49, 0.0, sv.y * TILE * 0.49))
	foot_mat = _add_mat(Color(0.23, 0.51, 0.96, 0.75), null, false)
	foot_ring = _add_mesh(self, _torus(0.85, 1.0), foot_mat, Vector3.ZERO)
	foot_ring.scale = Vector3(1.0, 0.1, 1.0)
	bone_mat = _mat(Color(1.0, 0.94, 0.75), 0.5)
	bone_mat.emission_enabled = true
	bone_mat.emission = ACCENT_COL
	bone_mat.emission_energy_multiplier = 0.85

func _cyl_shape(r: float, h: float) -> CylinderShape3D:
	var c := CylinderShape3D.new()
	c.radius = r
	c.height = h
	return c

func _capsule_shape(r: float, h: float) -> CapsuleShape3D:
	var c := CapsuleShape3D.new()
	c.radius = r
	c.height = h
	return c

# ---------------------------------------------------------------- actors
func _spec(id: String) -> Dictionary:
	var specs: Dictionary = {
		"anim_baby_trex": {"kind": "dino", "h": 1.9, "c1": "#4ade80", "c2": "#166534", "cheer": ["wave", "jump"]},
		"dino_triceratops": {"kind": "dino", "h": 1.5, "c1": "#60a5fa", "c2": "#1e3a8a", "horns": true, "cheer": ["charge"]},
		"dino_stegosaurus": {"kind": "dino", "h": 1.6, "c1": "#f472b6", "c2": "#9d174d", "plates": true, "cheer": []},
		"dino_brachiosaurus": {"kind": "dino", "h": 2.1, "c1": "#a78bfa", "c2": "#5b21b6", "neck": true, "cheer": ["eat"]},
		"dino_ankylosaurus": {"kind": "dino", "h": 1.2, "c1": "#fb923c", "c2": "#9a3412", "cheer": []},
		"human_explorer_safari": {"kind": "human", "h": 2.3, "c1": "#d6b370", "c2": "#7c5a22", "cheer": []},
		"anim_hero_adventurer": {"kind": "human", "h": 2.3, "c1": "#f97316", "c2": "#7c2d12", "cheer": []},
		"party_trophy_cup": {"kind": "trophy", "h": 2.0, "c1": "#fbbf24", "c2": "#b45309", "cheer": []},
	}
	if specs.has(id):
		return specs[id] as Dictionary
	return {"kind": "dino", "h": 1.2, "c1": "#a3e635", "c2": "#3f6212", "cheer": []}

func _make_actor(id: String) -> Actor:
	var sp: Dictionary = _spec(id)
	var a := Actor.new()
	a.id = id
	a.kind = String(sp["kind"])
	a.h = float(sp["h"])
	a.c1 = Color.html(String(sp["c1"]))
	a.c2 = Color.html(String(sp["c2"]))
	a.horns = sp.has("horns")
	a.plates = sp.has("plates")
	a.neck = sp.has("neck")
	a.cheer_names = sp["cheer"] as Array
	a.root = Node3D.new()
	a.holder = Node3D.new()
	a.root.add_child(a.holder)
	add_child(a.root)
	_build_fallback(a)
	_try_glb(a)
	actors[id] = a
	return a

func _build_fallback(a: Actor) -> void:
	var h: float = a.h
	var m1: StandardMaterial3D = _mat(a.c1, 0.7)
	var m2: StandardMaterial3D = _mat(a.c2, 0.8)
	var fb := Node3D.new()
	a.holder.add_child(fb)
	a.fb = fb
	if a.kind == "human":
		var cap := CapsuleMesh.new()
		cap.radius = h * 0.17
		cap.height = h * 0.74
		_add_mesh(fb, cap, m1, Vector3(0.0, h * 0.42, 0.0))
		_add_mesh(fb, _sphere(h * 0.14), _mat(Color(0.95, 0.78, 0.6), 0.8), Vector3(0.0, h * 0.84, 0.0))
		_add_mesh(fb, _cyl(h * 0.2, h * 0.2, 0.06), m2, Vector3(0.0, h * 0.95, 0.0))
		_add_mesh(fb, _cyl(h * 0.11, h * 0.13, 0.12), m2, Vector3(0.0, h * 0.99, 0.0))
	elif a.kind == "trophy":
		var gold: StandardMaterial3D = _mat(a.c1, 0.25)
		gold.metallic = 0.85
		_add_mesh(fb, _cyl(0.55, 0.3, h * 0.45), gold, Vector3(0.0, h * 0.62, 0.0))
		_add_mesh(fb, _cyl(0.12, 0.12, h * 0.25), gold, Vector3(0.0, h * 0.3, 0.0))
		_add_mesh(fb, _cyl(0.45, 0.5, h * 0.1), m2, Vector3(0.0, h * 0.06, 0.0))
		var t1 := _add_mesh(fb, _torus(0.24, 0.36), gold, Vector3(0.62, h * 0.66, 0.0))
		t1.rotation.x = PI / 2.0
		var t2 := _add_mesh(fb, _torus(0.24, 0.36), gold, Vector3(-0.62, h * 0.66, 0.0))
		t2.rotation.x = PI / 2.0
	else:
		var inner := Node3D.new()
		inner.rotation.y = -PI / 2.0
		fb.add_child(inner)
		var body := _add_mesh(inner, _sphere(1.0), m1, Vector3(0.0, h * 0.5, 0.0))
		body.scale = Vector3(h * 0.62, h * 0.36, h * 0.4)
		var head_y: float = h * 0.95 if a.neck else h * 0.62
		var head_x: float = h * 0.62 if a.neck else h * 0.58
		if a.neck:
			var nk := _add_mesh(inner, _cyl(h * 0.09, h * 0.14, h * 0.6), m1, Vector3(h * 0.5, h * 0.72, 0.0))
			nk.rotation.z = -0.35
		_add_mesh(inner, _sphere(h * 0.17), m1, Vector3(head_x, head_y, 0.0))
		var tail := _add_mesh(inner, _cyl(0.0, h * 0.16, h * 0.9), m1, Vector3(-h * 0.75, h * 0.42, 0.0))
		tail.rotation.z = PI / 2.0 + 0.2
		for lx in [-0.3, 0.3]:
			for lz in [-0.2, 0.2]:
				_add_mesh(inner, _cyl(h * 0.07, h * 0.07, h * 0.28), m2, Vector3(h * float(lx), h * 0.14, h * float(lz)))
		if a.horns:
			for hz in [-0.1, 0.1]:
				var hn := _add_mesh(inner, _cyl(0.0, h * 0.05, h * 0.3), m2, Vector3(h * 0.72, h * 0.78, h * float(hz)))
				hn.rotation.z = -1.0
		if a.plates:
			for i in range(4):
				_add_mesh(inner, _cyl(0.0, h * 0.1, h * 0.28), m2, Vector3(h * (0.3 - float(i) * 0.22), h * 0.82, 0.0))

func _try_glb(a: Actor) -> void:
	var path: String = "res://assets/" + a.id + ".glb"
	if not FileAccess.file_exists(path):
		return
	var doc := GLTFDocument.new()
	var st := GLTFState.new()
	_gltf_keep.append(doc)
	_gltf_keep.append(st)
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), st)
	if err != OK:
		return
	var n: Node = doc.generate_scene(st)
	if n == null:
		return
	if not (n is Node3D):
		n.free()
		return
	var model: Node3D = n as Node3D
	_disable_physics(model)
	var wrap := Node3D.new()
	a.holder.add_child(wrap)
	wrap.add_child(model)
	var acc: Array = [Vector3(1e9, 1e9, 1e9), Vector3(-1e9, -1e9, -1e9)]
	_aabb_rec(model, Transform3D.IDENTITY, acc)
	var mn: Vector3 = acc[0] as Vector3
	var mx: Vector3 = acc[1] as Vector3
	var size: Vector3 = mx - mn
	if size.y <= 0.001:
		return
	var lim: float = 1.1 if a.kind == "human" else 1.9
	var s: float = minf(a.h / size.y, (a.h * lim) / maxf(maxf(size.x, size.z), 0.001))
	wrap.scale = Vector3(s, s, s)
	wrap.position = Vector3(-(mn.x + mx.x) * 0.5 * s, -mn.y * s, -(mn.z + mx.z) * 0.5 * s)
	if a.fb != null:
		a.fb.queue_free()
		a.fb = null
	var ap: AnimationPlayer = _find_ap(model)
	if ap != null:
		a.ap = ap
		for nm in ap.get_animation_list():
			var key: String = String(nm).to_lower()
			a.anims[key] = String(nm)
			var an: Animation = ap.get_animation(nm)
			if an != null and (key == "idle" or key == "walk" or key == "run"):
				an.loop_mode = Animation.LOOP_LINEAR
		_play(a, ["idle"])

# Imported models may carry physics bodies; they must never push the players around.
func _disable_physics(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for ch in n.get_children():
		_disable_physics(ch)

func _aabb_rec(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n as MeshInstance3D
		if mi.mesh != null:
			var bb: AABB = mi.get_aabb()
			var mn: Vector3 = acc[0] as Vector3
			var mx: Vector3 = acc[1] as Vector3
			for ix in range(2):
				for iy in range(2):
					for iz in range(2):
						var corner: Vector3 = cur * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
						mn = Vector3(minf(mn.x, corner.x), minf(mn.y, corner.y), minf(mn.z, corner.z))
						mx = Vector3(maxf(mx.x, corner.x), maxf(mx.y, corner.y), maxf(mx.z, corner.z))
			acc[0] = mn
			acc[1] = mx
	for ch in n.get_children():
		_aabb_rec(ch, cur, acc)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for ch in n.get_children():
		var r: AnimationPlayer = _find_ap(ch)
		if r != null:
			return r
	return null

func _play(a: Actor, names: Array) -> bool:
	if a.ap == null:
		return false
	for nm in names:
		var key: String = String(nm)
		if a.anims.has(key):
			if a.cur != key:
				a.ap.play(String(a.anims[key]), 0.2)
				a.cur = key
			return true
	return false

func _has_anim(a: Actor, nm: String) -> bool:
	return a.anims.has(nm)

func _label3d(txt: String, col: Color, px: float, pos: Vector3) -> Label3D:
	var lb := Label3D.new()
	lb.text = txt
	lb.font_size = 48
	lb.pixel_size = px
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lb.no_depth_test = true
	lb.modulate = col
	lb.outline_size = 10
	lb.position = pos
	return lb

func _build_players() -> void:
	p1 = Plr.new()
	p1.x = -2.0
	p1.z = 6.8
	p2 = Plr.new()
	p2.x = 3.0
	p2.z = -7.0
	p1.body = _make_body("character", _capsule_shape(0.4, 1.8), Vector3(p1.x, 0.0, p1.z), Vector3(0.0, 0.9, 0.0)) as CharacterBody3D
	p2.body = _make_body("character", _capsule_shape(0.4, 1.8), Vector3(p2.x, 0.0, p2.z), Vector3(0.0, 0.9, 0.0)) as CharacterBody3D
	for id in ["anim_baby_trex", "dino_triceratops", "dino_stegosaurus", "dino_brachiosaurus", "dino_ankylosaurus", "human_explorer_safari", "anim_hero_adventurer", "party_trophy_cup"]:
		_make_actor(String(id))
	var a1: Actor = actors["human_explorer_safari"] as Actor
	var a2: Actor = actors["anim_hero_adventurer"] as Actor
	a1.root.add_child(_label3d("P1 DIGGER", Color(0.49, 0.83, 0.99), 0.012, Vector3(0.0, 3.2, 0.0)))
	a2.root.add_child(_label3d("P2 CRANE", Color(0.99, 0.73, 0.45), 0.012, Vector3(0.0, 3.2, 0.0)))
	trophy_actor = actors["party_trophy_cup"] as Actor
	trophy_actor.root.visible = false
	# crane rig following P2
	crane = Node3D.new()
	add_child(crane)
	var cm: StandardMaterial3D = _mat(Color(0.54, 0.35, 0.17), 0.6)
	_add_mesh(crane, _cyl(0.07, 0.09, 3.6), cm, Vector3(0.85, 1.8, 0.0))
	_add_mesh(crane, _box(Vector3(0.95, 0.09, 0.09)), cm, Vector3(0.38, 3.6, 0.0))
	crane_cable = _add_mesh(crane, _cyl(0.02, 0.02, 1.0), _mat(Color(0.1, 0.1, 0.1), 0.5), Vector3(0.0, 3.0, 0.0))
	var hm: StandardMaterial3D = _mat(Color(0.85, 0.85, 0.85), 0.3)
	hm.metallic = 0.8
	crane_hook = _add_mesh(crane, _torus(0.09, 0.15), hm, Vector3(0.0, 2.6, 0.0))
	crane_hook.rotation.x = PI / 2.0
	# companions
	for i in range(DIGS.size()):
		var d: Dictionary = DIGS[i] as Dictionary
		var cid: String = String(d["companion"])
		var c := Comp.new()
		c.id = cid
		if actors.has(cid):
			c.actor = actors[cid] as Actor
		else:
			c.actor = _make_actor(cid)
		c.x = PLX
		c.z = PLZ + 3.0
		c.actor.root.visible = false
		comps.append(c)

# ---------------------------------------------------------------- fx
func _build_fx() -> void:
	for i in range(24):
		var f := Fx.new()
		f.mat = _add_mat(Color(1, 1, 1, 0), null, false)
		var m := MeshInstance3D.new()
		m.mesh = _torus(0.93, 1.0)
		m.material_override = f.mat
		m.visible = false
		add_child(m)
		f.node = m
		fx_rings.append(f)
	for i in range(14):
		var f := Fx.new()
		f.mat = _add_mat(Color(1, 1, 1, 0), tex_star, true)
		var q := QuadMesh.new()
		q.size = Vector2(1.0, 1.0)
		var m := MeshInstance3D.new()
		m.mesh = q
		m.material_override = f.mat
		m.visible = false
		add_child(m)
		f.node = m
		fx_stars.append(f)
	for i in range(70):
		var f := Fx.new()
		f.mat = _add_mat(Color(1, 1, 1, 0), tex_glow, true)
		var q := QuadMesh.new()
		q.size = Vector2(1.0, 1.0)
		var m := MeshInstance3D.new()
		m.mesh = q
		m.material_override = f.mat
		m.visible = false
		add_child(m)
		f.node = m
		fx_sparks.append(f)
	var chip_mat: StandardMaterial3D = _mat(GROUND_COL, 1.0)
	for i in range(40):
		var f := Fx.new()
		var m := MeshInstance3D.new()
		m.mesh = _box(Vector3(0.16, 0.12, 0.16))
		m.material_override = chip_mat
		m.visible = false
		add_child(m)
		f.node = m
		fx_chips.append(f)

func _next_fx(pool: Array) -> Fx:
	fx_cursor += 1
	return pool[fx_cursor % pool.size()] as Fx

func _fx_ring(x: float, y: float, z: float, col: Color, r0: float, r1: float, life: float, op: float) -> void:
	var f: Fx = _next_fx(fx_rings)
	f.life = life
	f.mx = life
	f.r0 = r0
	f.r1 = r1
	f.op = op
	f.col = col
	f.node.position = Vector3(x, y, z)
	f.node.scale = Vector3(r0, 0.3, r0)
	f.node.visible = true

func _fx_star(x: float, y: float, z: float, col: Color, size: float, life: float) -> void:
	var f: Fx = _next_fx(fx_stars)
	f.life = life
	f.mx = life
	f.size = size
	f.col = col
	f.node.position = Vector3(x, y, z)
	f.node.scale = Vector3(size * 0.3, size * 0.3, size * 0.3)
	f.node.visible = true

func _fx_sparks(x: float, y: float, z: float, col: Color, n: int, speed: float) -> void:
	for i in range(n):
		var f: Fx = _next_fx(fx_sparks)
		var a: float = randf() * TAU
		var e: float = randf() * 0.9 + 0.1
		f.life = 0.5 + randf() * 0.6
		f.mx = f.life
		f.size = 0.25 + randf() * 0.3
		f.vx = cos(a) * speed * e
		f.vz = sin(a) * speed * e
		f.vy = speed * (0.5 + randf())
		f.col = col
		f.node.position = Vector3(x, y, z)
		f.node.visible = true

func _fx_burst(x: float, y: float, z: float, col: Color, big: bool) -> void:
	_fx_star(x, y + 0.4, z, col, 6.0 if big else 3.2, 0.9 if big else 0.6)
	_fx_ring(x, y + 0.08, z, col, 0.4, 6.5 if big else 3.2, 0.9 if big else 0.6, 0.9)
	_fx_sparks(x, y + 0.4, z, col, 26 if big else 12, 6.0 if big else 3.5)

func _fx_chips(x: float, z: float, n: int) -> void:
	for i in range(n):
		var f: Fx = _next_fx(fx_chips)
		f.life = 0.6 + randf() * 0.3
		f.vx = (randf() - 0.5) * 3.0
		f.vz = (randf() - 0.5) * 3.0
		f.vy = 2.0 + randf() * 2.0
		f.node.position = Vector3(x + (randf() - 0.5) * 0.8, 0.5, z + (randf() - 0.5) * 0.8)
		f.node.visible = true

func _fx_pop(txt: String, x: float, y: float, z: float, col: Color) -> void:
	var p := Pop.new()
	p.node = _label3d(txt, col, 0.014, Vector3(x, y, z))
	p.life = 1.3
	add_child(p.node)
	fx_pops.append(p)

func _update_fx(dt: float) -> void:
	for it in fx_rings:
		var f: Fx = it as Fx
		if f.life <= 0.0:
			continue
		f.life -= dt
		var t: float = clampf(1.0 - f.life / f.mx, 0.0, 1.0)
		var e: float = 1.0 - (1.0 - t) * (1.0 - t)
		var r: float = lerpf(f.r0, f.r1, e)
		f.node.scale = Vector3(r, 0.3, r)
		f.mat.albedo_color = Color(f.col.r, f.col.g, f.col.b, (1.0 - t) * f.op)
		if f.life <= 0.0:
			f.node.visible = false
	for it in fx_stars:
		var f: Fx = it as Fx
		if f.life <= 0.0:
			continue
		f.life -= dt
		var t: float = clampf(1.0 - f.life / f.mx, 0.0, 1.0)
		var s: float = f.size * (0.3 + 0.9 * sqrt(t))
		f.node.scale = Vector3(s, s, s)
		f.mat.albedo_color = Color(f.col.r, f.col.g, f.col.b, 1.0 - t)
		if f.life <= 0.0:
			f.node.visible = false
	for it in fx_sparks:
		var f: Fx = it as Fx
		if f.life <= 0.0:
			continue
		f.life -= dt
		f.vy -= 7.0 * dt
		var p: Vector3 = f.node.position
		p.x += f.vx * dt
		p.y = maxf(0.1, p.y + f.vy * dt)
		p.z += f.vz * dt
		f.node.position = p
		var k: float = clampf(f.life / f.mx, 0.0, 1.0)
		var s: float = f.size * (0.5 + k)
		f.node.scale = Vector3(s, s, s)
		f.mat.albedo_color = Color(f.col.r, f.col.g, f.col.b, k)
		if f.life <= 0.0:
			f.node.visible = false
	for it in fx_chips:
		var f: Fx = it as Fx
		if f.life <= 0.0:
			continue
		f.life -= dt
		f.vy -= 12.0 * dt
		var p: Vector3 = f.node.position
		p.x += f.vx * dt
		p.z += f.vz * dt
		p.y = maxf(0.06, p.y + f.vy * dt)
		f.node.position = p
		f.node.rotation.x += dt * 6.0
		if f.life <= 0.0:
			f.node.visible = false
	var i: int = fx_pops.size() - 1
	while i >= 0:
		var pp: Pop = fx_pops[i] as Pop
		pp.life -= dt
		pp.node.position.y += dt * 1.4
		pp.node.modulate.a = clampf(pp.life / 0.5, 0.0, 1.0)
		if pp.life <= 0.0:
			pp.node.queue_free()
			fx_pops.remove_at(i)
		i -= 1

# ---------------------------------------------------------------- hud / audio
func _mk_box(al: float, ar: float, at: float, ab: float, ol: float, orr: float, ot: float, ob: float, fs: int, ha: int, bg: bool) -> Label:
	var root := ColorRect.new()
	root.color = Color(0.27, 0.16, 0.03, 0.62 if bg else 0.0)
	root.anchor_left = al
	root.anchor_right = ar
	root.anchor_top = at
	root.anchor_bottom = ab
	root.offset_left = ol
	root.offset_right = orr
	root.offset_top = ot
	root.offset_bottom = ob
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_layer.add_child(root)
	var lb := Label.new()
	lb.set_anchors_preset(Control.PRESET_FULL_RECT)
	lb.offset_left = 8.0
	lb.offset_right = -8.0
	lb.horizontal_alignment = ha as HorizontalAlignment
	lb.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lb.add_theme_font_size_override("font_size", fs)
	lb.add_theme_color_override("font_color", Color(1.0, 0.97, 0.88))
	lb.add_theme_color_override("font_outline_color", Color(0.1, 0.05, 0.0))
	lb.add_theme_constant_override("outline_size", 4)
	lb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(lb)
	return lb

var hud_layer: CanvasLayer = null

func _build_hud() -> void:
	if has_node("Hud"):
		hud_layer = get_node("Hud") as CanvasLayer
	else:
		hud_layer = CanvasLayer.new()
		hud_layer.name = "Hud"
		add_child(hud_layer)
	lbl_tl = _mk_box(0.0, 0.0, 0.0, 0.0, 8.0, 172.0, 8.0, 62.0, 16, HORIZONTAL_ALIGNMENT_LEFT, true)
	lbl_score = _mk_box(1.0, 1.0, 0.0, 0.0, -188.0, -8.0, 8.0, 62.0, 16, HORIZONTAL_ALIGNMENT_RIGHT, true)
	lbl_hint = _mk_box(0.0, 1.0, 0.0, 0.0, 180.0, -196.0, 8.0, 62.0, 16, HORIZONTAL_ALIGNMENT_CENTER, true)
	lbl_sub = _mk_box(0.0, 1.0, 1.0, 1.0, 8.0, -8.0, -40.0, -8.0, 14, HORIZONTAL_ALIGNMENT_CENTER, true)
	lbl_banner = _mk_box(0.5, 0.5, 0.5, 0.5, -400.0, 400.0, -150.0, 10.0, 34, HORIZONTAL_ALIGNMENT_CENTER, false)
	lbl_banner.get_parent().visible = false

func _build_audio() -> void:
	if USE_SFXR and ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: GDScript = load("res://scripts/sfxr.gd") as GDScript
		if scr != null:
			var inst: Variant = scr.new()
			if inst is Node:
				sfx_node = inst as Node
				add_child(sfx_node)
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	for i in range(6):
		var ap := AudioStreamPlayer.new()
		ap.volume_db = -6.0
		add_child(ap)
		sfx_pool.append(ap)
	# tiny procedural SFX bank (16-bit mono PCM built in code, no generator playback objects)
	sfx_streams["brush"] = _make_wav(220.0, 140.0, 0.07, 3, 0.5)
	sfx_streams["scan"] = _make_wav(300.0, 1100.0, 0.45, 0, 0.45)
	sfx_streams["find"] = _make_wav(660.0, 1320.0, 0.35, 1, 0.3)
	sfx_streams["clear"] = _make_wav(240.0, 160.0, 0.08, 2, 0.4)
	sfx_streams["pickup"] = _make_wav(420.0, 760.0, 0.12, 2, 0.5)
	sfx_streams["drop"] = _make_wav(300.0, 140.0, 0.14, 2, 0.5)
	sfx_streams["place"] = _make_wav(520.0, 780.0, 0.22, 1, 0.3)
	sfx_streams["combo"] = _make_wav(880.0, 1760.0, 0.3, 2, 0.45)
	sfx_streams["complete"] = _make_wav(523.0, 1319.0, 0.7, 1, 0.3)
	sfx_streams["lose"] = _make_wav(300.0, 80.0, 0.8, 1, 0.35)
	sfx_streams["tick"] = _make_wav(900.0, 900.0, 0.05, 1, 0.25)
	sfx_streams["rumble"] = _make_wav(120.0, 80.0, 0.5, 3, 0.5)
	sfx_streams["win"] = _make_wav(523.0, 1568.0, 1.0, 1, 0.3)

func _make_wav(f0: float, f1: float, dur: float, wave: int, vol: float) -> AudioStreamWAV:
	var rate: int = 22050
	var n: int = int(float(rate) * dur)
	var bytes := PackedByteArray()
	bytes.resize(n * 2)
	var phase: float = 0.0
	for i in range(n):
		var t: float = float(i) / float(n)
		var f: float = lerpf(f0, f1, t)
		phase = fmod(phase + f / float(rate), 1.0)
		var s: float = 0.0
		if wave == 0:
			s = sin(phase * TAU)
		elif wave == 1:
			s = 1.0 if phase < 0.5 else -1.0
		elif wave == 2:
			s = 4.0 * absf(phase - 0.5) - 1.0
		else:
			s = randf_range(-1.0, 1.0)
		var v: int = int(clampf(s * (1.0 - t) * vol, -1.0, 1.0) * 32000.0)
		bytes.encode_s16(i * 2, v)
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = rate
	w.stereo = false
	w.data = bytes
	return w

func _sfx(kind: String) -> void:
	if sfx_streams.has(kind) and sfx_pool.size() > 0:
		sfx_idx = (sfx_idx + 1) % sfx_pool.size()
		var ap: AudioStreamPlayer = sfx_pool[sfx_idx] as AudioStreamPlayer
		ap.stream = sfx_streams[kind] as AudioStream
		ap.play()
	elif sfx_node != null and sfx_node.has_method("play_sfx"):
		sfx_node.call("play_sfx", "bump")

func _voice(clip: String) -> void:
	if voice_player == null:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var s: AudioStream = null
	if voice_cache.has(clip):
		s = voice_cache[clip] as AudioStream
	else:
		s = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
		voice_cache[clip] = s
	if s != null:
		voice_player.stream = s
		voice_player.play()

# ---------------------------------------------------------------- dig logic
func _tile_at(x: float, z: float) -> Tile:
	var c: int = int(floorf((x - gx0) / TILE))
	var r: int = int(floorf((z - gz0) / TILE))
	if c < 0 or r < 0 or c >= COLS or r >= ROWS:
		return null
	return tiles[r * COLS + c] as Tile

func _warmth_at(x: float, z: float, rng_t: float) -> float:
	var best: float = 0.0
	for it in bones:
		var b: Bone = it as Bone
		if b.state != "buried":
			continue
		var w: float = 1.0 - (Vector2(b.x - x, b.z - z).length() / TILE) / (rng_t + 0.5)
		if w > best:
			best = w
	return best

func _refresh_tile(t: Tile) -> void:
	if t.depth > 0:
		t.mat.albedo_color = SAND_A if (t.c + t.r) % 2 == 0 else SAND_B
	else:
		t.mat.albedo_color = CLEARED_COL
	t.h = _tile_h(t.depth)

func _toast(msg: String, secs: float) -> void:
	toast_msg = msg
	toast_t = secs

func _clear_bones() -> void:
	for it in bones:
		var b: Bone = it as Bone
		if b.node != null:
			b.node.queue_free()
	bones.clear()

func _make_bone_node(kind: int) -> Node3D:
	var g := Node3D.new()
	add_child(g)
	if kind == 0:
		_add_mesh(g, _box(Vector3(0.55, 0.38, 0.62)), bone_mat, Vector3.ZERO)
		_add_mesh(g, _box(Vector3(0.5, 0.14, 0.4)), bone_mat, Vector3(0.0, -0.24, 0.12))
	elif kind == 1:
		var cap := CapsuleMesh.new()
		cap.radius = 0.1
		cap.height = 0.9
		var c := _add_mesh(g, cap, bone_mat, Vector3.ZERO)
		c.rotation.z = PI / 2.0
		_add_mesh(g, _sphere(0.17), bone_mat, Vector3(-0.5, 0.05, 0.0))
		_add_mesh(g, _sphere(0.17), bone_mat, Vector3(0.5, -0.05, 0.0))
	elif kind == 2:
		var tr := _add_mesh(g, _torus(0.27, 0.41), bone_mat, Vector3(0.0, -0.1, 0.0))
		tr.rotation.x = PI / 2.0
	elif kind == 3:
		for i in range(4):
			_add_mesh(g, _sphere(0.15), bone_mat, Vector3(-0.45 + float(i) * 0.3, 0.0, 0.0))
		var sc := _add_mesh(g, _cyl(0.06, 0.06, 0.9), bone_mat, Vector3.ZERO)
		sc.rotation.z = PI / 2.0
	elif kind == 4:
		var cn := _add_mesh(g, _cyl(0.0, 0.17, 0.65), bone_mat, Vector3.ZERO)
		cn.rotation.z = -PI / 2.0
	else:
		var tl := _add_mesh(g, _cyl(0.05, 0.17, 0.95), bone_mat, Vector3.ZERO)
		tl.rotation.z = PI / 2.0
	return g

func _start_dig(i: int) -> void:
	dig = clampi(i, 0, DIGS.size() - 1)
	var d: Dictionary = _dig()
	rs = dig * 977 + retries * 131 + 7
	need = int(d["bones"])
	placed = 0
	time_left = float(d["time"])
	slide_t = float(d["slide"])
	combo = 0
	combo_t = 0.0
	dig_start_score = score
	state = "play"
	state_t = 0.0
	ai_tgt = -1
	ai_arrive = -1
	for it in tiles:
		var t: Tile = it as Tile
		t.depth = BRUSH_HITS
		t.bone = -1
		t.glow = 0.0
		t.pend_on = false
		t.shake = 0.0
		_refresh_tile(t)
		t.mesh.scale = Vector3(1.0, t.h, 1.0)
		t.mesh.position.y = t.h * 0.5
	_clear_bones()
	var chosen: Array = []
	var n: int = 0
	var guard: int = 0
	while n < need and guard < 2000:
		guard += 1
		var c: int = int(floorf(_rnd() * float(COLS)))
		var r: int = int(floorf(_rnd() * float(ROWS)))
		var ok: bool = true
		for q in chosen:
			var qv: Vector2i = q as Vector2i
			if maxi(absi(qv.x - c), absi(qv.y - r)) < 2:
				ok = false
		if not ok:
			continue
		chosen.append(Vector2i(c, r))
		n += 1
	for k in range(chosen.size()):
		var cv: Vector2i = chosen[k] as Vector2i
		var t: Tile = tiles[cv.y * COLS + cv.x] as Tile
		var b := Bone.new()
		b.kind = k % 6
		b.state = "buried"
		b.x = t.x
		b.z = t.z
		b.node = _make_bone_node(b.kind)
		b.node.visible = false
		var gm: StandardMaterial3D = _add_mat(Color(1.0, 0.77, 0.23, 0.8), tex_glow, true)
		b.glow = _add_mesh(b.node, _quad(2.2), gm, Vector3.ZERO)
		b.bob = _rnd() * 6.0
		t.bone = k
		bones.append(b)
	need = bones.size()
	for i2 in range(slots.size()):
		var sr: MeshInstance3D = slots[i2] as MeshInstance3D
		sr.visible = i2 < need
		if i2 < need:
			var sp: Vector3 = _slot_pos(i2, need)
			sr.position = Vector3(sp.x, sp.y - 0.1, sp.z)
			var smat: StandardMaterial3D = sr.material_override as StandardMaterial3D
			smat.albedo_color.a = 0.45
	p2.carry = -1
	p1.brush_cd = 0.0
	p1.scan_cd = 0.0
	trophy_actor.root.visible = false
	if dig > 0:
		_voice("guide_party_start")
	_toast("DIG " + str(dig + 1) + ": " + String(d["name"]) + " - find " + str(need) + " bones!", 3.2)

func _quad(sz: float) -> QuadMesh:
	var q := QuadMesh.new()
	q.size = Vector2(sz, sz)
	return q

func _full_reset() -> void:
	score = 0
	retries = 0
	combo_best = 0
	for it in comps:
		var c: Comp = it as Comp
		c.active = false
		c.actor.root.visible = false
	_start_dig(0)

func _scan() -> void:
	if p1.scan_cd > 0.0:
		return
	p1.scan_cd = SCAN_COOLDOWN
	p1.scout_t = 0.7
	var reach: float = (SCAN_RADIUS + 0.5) * TILE
	_fx_ring(p1.x, 0.12, p1.z, Color(1.0, 0.91, 0.66), 0.5, reach, reach / SCAN_SPEED, 0.95)
	_fx_ring(p1.x, 0.14, p1.z, Color(1, 1, 1), 0.2, SCAN_RADIUS * TILE * 0.7, 0.6, 0.6)
	_sfx("scan")
	for it in tiles:
		var t: Tile = it as Tile
		if t.depth <= 0:
			continue
		var d: float = Vector2(t.x - p1.x, t.z - p1.z).length()
		if d / TILE > SCAN_RADIUS + 0.5:
			continue
		t.pend_on = true
		t.pend = d / SCAN_SPEED
		t.pend_w = _warmth_at(t.x, t.z, SCAN_RADIUS)

func _brush() -> void:
	var t: Tile = _tile_at(p1.x, p1.z)
	if t == null or t.depth <= 0 or state == "lost":
		_sfx("clear")
		return
	t.depth -= 1
	t.shake = 0.2
	score += BRUSH_PTS
	_fx_chips(t.x, t.z, 6)
	_sfx("brush")
	if t.depth <= 0:
		_refresh_tile(t)
		if t.bone >= 0:
			var b: Bone = bones[t.bone] as Bone
			b.state = "exposed"
			b.x = t.x
			b.z = t.z
			b.node.visible = true
			b.node.scale = Vector3.ONE
			score += UNCOVER_PTS
			_fx_burst(t.x, 0.6, t.z, Color(1.0, 0.77, 0.23), false)
			_fx_pop("+" + str(UNCOVER_PTS + BRUSH_PTS) + " BONE!", t.x, 2.1, t.z, Color(1.0, 0.89, 0.54))
			_sfx("find")
			_toast("Bone uncovered! P2: haul it to the plinth with Enter!", 2.5)
		else:
			_sfx("clear")
		for it in tiles:
			var q: Tile = it as Tile
			q.pend_on = q.pend_on and q.depth > 0

func _near_plinth(p: Plr) -> bool:
	return Vector2(p.x - PLX, p.z - PLZ).length() < DEPOSIT_RANGE

func _haul_action() -> void:
	var h: Plr = p2
	if state == "lost":
		return
	if h.carry >= 0:
		var b: Bone = bones[h.carry] as Bone
		if _near_plinth(h) and state == "play":
			_place_bone(b)
		else:
			b.state = "exposed"
			b.x = clampf(h.x + sin(h.face) * 1.0, WBX0, WBX1)
			b.z = clampf(h.z + cos(h.face) * 1.0, WBZ0, WBZ1)
			if Vector2(b.x - PLX, b.z - PLZ).length() < 2.6:
				b.x = PLX
				b.z = PLZ + 3.0
			b.node.scale = Vector3.ONE
			_sfx("drop")
		h.carry = -1
	else:
		var best: int = -1
		var bd: float = PICKUP_RANGE
		for i in range(bones.size()):
			var bb: Bone = bones[i] as Bone
			if bb.state == "exposed":
				var d: float = Vector2(bb.x - h.x, bb.z - h.z).length()
				if d < bd:
					bd = d
					best = i
		if best >= 0:
			var pb: Bone = bones[best] as Bone
			pb.state = "carried"
			pb.warn = 0.0
			h.carry = best
			_sfx("pickup")
			_fx_ring(h.x, 0.1, h.z, Color(1.0, 0.82, 0.48), 0.3, 1.8, 0.4, 0.8)

func _place_bone(b: Bone) -> void:
	b.state = "placed"
	b.slot = placed
	placed += 1
	if combo_t > 0.0:
		combo = mini(COMBO_MAX, combo + 1)
	else:
		combo = 1
	combo_t = COMBO_WINDOW
	combo_best = maxi(combo_best, combo)
	var pts: int = int(roundf(float(BONE_PTS) * (1.0 + COMBO_STEP * float(combo - 1))))
	score += pts
	var sp: Vector3 = _slot_pos(b.slot, need)
	var slot_mat: StandardMaterial3D = (slots[b.slot] as MeshInstance3D).material_override as StandardMaterial3D
	slot_mat.albedo_color = Color(1.0, 0.82, 0.48, 1.0)
	_fx_burst(sp.x, sp.y, sp.z, Color(0.98, 0.75, 0.14), false)
	_fx_pop("+" + str(pts) + ("  x" + str(combo) if combo > 1 else ""), sp.x, 2.6, sp.z, Color(1.0, 0.95, 0.77))
	_sfx("place")
	for it in comps:
		var c: Comp = it as Comp
		if c.active:
			c.cheer = 1.0
	if combo >= 3:
		_sfx("combo")
		_voice("guide_celebrate")
		_toast("COMBO x" + str(combo) + "! Keep the crane swinging!", 2.2)
	if placed >= need:
		_complete_dig()

func _complete_dig() -> void:
	var bonus: int = COMPLETE_PTS + int(roundf(time_left)) * TIME_PTS
	score += bonus
	state = "celebrate"
	state_t = 0.0
	var c: Comp = comps[dig] as Comp
	c.active = true
	c.actor.root.visible = true
	c.x = PLX + 1.0
	c.z = PLZ + 2.8
	c.spawn_t = 0.0
	c.cheer = 2.5
	_fx_burst(PLX, 0.7, PLZ, Color(1.0, 0.82, 0.48), true)
	_fx_ring(PLX, 0.1, PLZ, Color(1, 1, 1), 0.5, 9.0, 1.2, 0.8)
	_fx_pop("SKELETON! +" + str(bonus), PLX, 4.2, PLZ, Color(1.0, 0.89, 0.54))
	_sfx("complete")
	_voice("guide_follow")
	if dig >= DIGS.size() - 1:
		state = "won"
		trophy_actor.root.visible = true
		trophy_actor.root.position = Vector3(PLX, 1.0, PLZ - 0.4)
		_sfx("win")
		_voice("guide_party_win")

func _lose_dig() -> void:
	state = "lost"
	state_t = 0.0
	_sfx("lose")
	if p2.carry >= 0:
		(bones[p2.carry] as Bone).state = "exposed"
		p2.carry = -1

func _retry_dig() -> void:
	retries += 1
	score = dig_start_score
	_start_dig(dig)

func _update_rules(dt: float) -> void:
	if toast_t > 0.0:
		toast_t -= dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	if state == "play":
		var before: int = int(ceilf(time_left))
		time_left -= dt
		if time_left <= 10.0 and int(ceilf(time_left)) < before and time_left > 0.0:
			_sfx("tick")
		if time_left <= 0.0:
			time_left = 0.0
			_lose_dig()
			return
		var d: Dictionary = _dig()
		var slide_every: float = float(d["slide"])
		if slide_every > 0.0:
			slide_t -= dt
			if slide_t <= 0.0:
				slide_t = slide_every
				var cand: Array = []
				for i in range(bones.size()):
					var b: Bone = bones[i] as Bone
					if b.state == "exposed" and b.warn <= 0.0:
						var t: Tile = _tile_at(b.x, b.z)
						if t != null and t.bone < 0:
							cand.append(i)
				if cand.size() > 0:
					var pick: int = int(cand[randi() % cand.size()])
					(bones[pick] as Bone).warn = SLIDE_WARN
					_sfx("rumble")
					_toast("Sand slide! Grab that bone before it gets buried!", 2.4)
		for i in range(bones.size()):
			var b2: Bone = bones[i] as Bone
			if b2.warn > 0.0 and b2.state == "exposed":
				b2.warn -= dt
				if b2.warn <= 0.0:
					var t2: Tile = _tile_at(b2.x, b2.z)
					if t2 != null and t2.bone < 0:
						t2.bone = i
						t2.depth = 2
						_refresh_tile(t2)
						b2.state = "buried"
						b2.x = t2.x
						b2.z = t2.z
						b2.node.visible = false
						_fx_chips(t2.x, t2.z, 14)
						_fx_ring(t2.x, 0.1, t2.z, Color(0.84, 0.65, 0.34), 0.3, 3.0, 0.5, 0.5)
						_sfx("clear")
						_toast("The bone got buried again - scan and re-brush!", 2.4)
			elif b2.state != "exposed":
				b2.warn = 0.0
	elif state == "celebrate":
		state_t += dt
		if state_t >= CELEBRATE:
			_start_dig(dig + 1)
	else:
		state_t += dt

# ---------------------------------------------------------------- input + AI
func _note_side(s: int) -> void:
	seen[s] = true
	last_in[s] = _now()

func _read_input(side: int) -> Inp:
	var inp := Inp.new()
	var l: bool = false
	var r: bool = false
	var u: bool = false
	var d: bool = false
	var held: bool = false
	if side == 0:
		l = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
		r = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
		u = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
		d = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
		held = Input.is_key_pressed(KEY_SPACE) or ((Input.is_action_pressed("jump") or Input.is_action_pressed("ui_accept")) and not Input.is_key_pressed(KEY_ENTER))
	else:
		l = Input.is_key_pressed(KEY_LEFT)
		r = Input.is_key_pressed(KEY_RIGHT)
		u = Input.is_key_pressed(KEY_UP)
		d = Input.is_key_pressed(KEY_DOWN)
		held = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var x: float = (1.0 if r else 0.0) - (1.0 if l else 0.0)
	var z: float = (1.0 if d else 0.0) - (1.0 if u else 0.0)
	for dev in Input.get_connected_joypads():
		if int(dev) % 2 != side:
			continue
		var ax: float = Input.get_joy_axis(int(dev), JOY_AXIS_LEFT_X)
		var ay: float = Input.get_joy_axis(int(dev), JOY_AXIS_LEFT_Y)
		if Vector2(ax, ay).length() < DEAD:
			ax = 0.0
			ay = 0.0
		if Input.is_joy_button_pressed(int(dev), JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(int(dev), JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(int(dev), JOY_BUTTON_DPAD_UP):
			ay -= 1.0
		if Input.is_joy_button_pressed(int(dev), JOY_BUTTON_DPAD_DOWN):
			ay += 1.0
		x += ax
		z += ay
		if Input.is_joy_button_pressed(int(dev), JOY_BUTTON_A):
			held = true
	var m: float = Vector2(x, z).length()
	if m > 1.0:
		x /= m
		z /= m
	if m > 0.01 or held:
		_note_side(side)
	inp.x = x
	inp.z = z
	inp.held = held
	inp.edge = held and not bool(prev_held[side])
	prev_held[side] = held
	return inp

func _human_recent(s: int) -> bool:
	return _now() - float(last_in[s]) < AI_IDLE

func _ai_drives(s: int) -> bool:
	if not ai_on or _human_recent(s):
		return false
	if s == 1:
		return true
	var age: float = _now() - born_at
	return (bool(seen[1]) and not bool(seen[0])) or (not bool(seen[0]) and not bool(seen[1]) and age > 6.0)

func _ai_label() -> String:
	if not ai_on:
		return "OFF"
	if bool(seen[1]) and not bool(seen[0]):
		return "ON (P1)"
	return "ON (P2)"

func _steer(p: Plr, tx: float, tz: float, stop: float) -> Vector3:
	var dx: float = tx - p.x
	var dz: float = tz - p.z
	var d: float = Vector2(dx, dz).length()
	if d < stop:
		return Vector3(0.0, 0.0, d)
	return Vector3(dx / d, dz / d, d)

func _ai_hauler() -> Inp:
	var inp := Inp.new()
	if state == "lost":
		return inp
	var h: Plr = p2
	var tx: float = h.x
	var tz: float = h.z
	if h.carry >= 0:
		tx = PLX + 0.3
		tz = PLZ + 2.9
		if _near_plinth(h) and state == "play":
			inp.edge = true
	else:
		var best: int = -1
		var bd: float = 1e9
		for i in range(bones.size()):
			var b: Bone = bones[i] as Bone
			if b.state == "exposed":
				var d: float = Vector2(b.x - h.x, b.z - h.z).length()
				if d < bd:
					bd = d
					best = i
		if best >= 0:
			var tb: Bone = bones[best] as Bone
			tx = tb.x
			tz = tb.z
			if bd < PICKUP_RANGE * 0.7:
				inp.edge = true
		else:
			tx = 4.0 + sin(t_total * 0.5) * 2.0
			tz = -6.8
	var s: Vector3 = _steer(h, tx, tz, 0.3)
	inp.x = s.x
	inp.z = s.y
	return inp

func _ai_digger() -> Inp:
	var inp := Inp.new()
	if state != "play":
		return inp
	var p: Plr = p1
	var tgt: Tile = null
	if ai_tgt >= 0:
		tgt = tiles[ai_tgt] as Tile
	if tgt == null or tgt.depth <= 0:
		tgt = null
		var best: float = -1e9
		for it in tiles:
			var t: Tile = it as Tile
			if t.depth <= 0:
				continue
			var d: float = Vector2(t.x - p.x, t.z - p.z).length()
			var sense: float = 0.0
			if d < 8.0:
				sense = _warmth_at(t.x, t.z, 3.5)
			var sc: float = sense * 14.0 - d * 0.7 + _hash2(float(t.c), float(t.r + dig * 7)) * 1.5
			if sc > best:
				best = sc
				tgt = t
		if tgt != null:
			ai_tgt = tgt.r * COLS + tgt.c
		else:
			ai_tgt = -1
		ai_arrive = -1
	if tgt == null:
		return inp
	var s: Vector3 = _steer(p, tgt.x, tgt.z, 0.25)
	if s.z < 0.5:
		var first: bool = ai_arrive != ai_tgt
		ai_arrive = ai_tgt
		var k: float = 0.0 if s.z < 0.25 else 0.4
		inp.x = s.x * k
		inp.z = s.y * k
		inp.held = true
		inp.edge = first
		return inp
	inp.x = s.x
	inp.z = s.y
	return inp

# ---------------------------------------------------------------- main loop
func _move_plr(p: Plr, ix: float, iz: float, speed: float, dt: float) -> void:
	var vx: float = ix * speed
	var vz: float = iz * speed
	var vy: float = p.body.velocity.y - 20.0 * dt
	if p.body.is_on_floor():
		vy = -0.5
	p.body.velocity = Vector3(vx, vy, vz)
	p.body.move_and_slide()
	p.x = clampf(p.body.position.x, WBX0, WBX1)
	p.z = clampf(p.body.position.z, WBZ0, WBZ1)
	p.body.position.x = p.x
	p.body.position.z = p.z
	p.moving = Vector2(vx, vz).length() > 0.3
	if p.moving:
		p.face = lerp_angle(p.face, atan2(vx, vz), 1.0 - exp(-dt * 14.0))

func _physics_process(dt: float) -> void:
	frames += 1
	t_total += dt
	if _edge("tab", Input.is_key_pressed(KEY_TAB)):
		ai_on = not ai_on
		ai_touched = true
		_toast("AI buddy " + ("ON" if ai_on else "OFF"), 1.8)
		_voice("guide_fetch")
	if _edge("r", Input.is_key_pressed(KEY_R)):
		_full_reset()
	if not ai_touched and _now() - born_at > 4.0 and bool(seen[0]) and bool(seen[1]):
		ai_on = false
	var ai1: bool = _ai_drives(0)
	var ai2: bool = _ai_drives(1)
	var h1: Inp = _read_input(0)
	var h2: Inp = _read_input(1)
	var i1: Inp = _ai_digger() if ai1 else h1
	var i2: Inp = _ai_hauler() if ai2 else h2
	if not greeted and (bool(seen[0]) or bool(seen[1])):
		greeted = true
		_voice("guide_coop_join")
	if state == "lost" or (state == "won" and state_t > 1.5):
		if (i1.edge or i2.edge) and not ai1 and not ai2:
			if state == "lost":
				_retry_dig()
			else:
				_full_reset()
		elif state == "lost" and state_t > 6.0 and (ai1 or ai2):
			_retry_dig()
		elif state == "won" and state_t > 14.0 and (ai1 or ai2):
			_full_reset()
	if state != "lost":
		var carry_mul: float = CARRY_SLOW if p2.carry >= 0 else 1.0
		_move_plr(p1, i1.x, i1.z, P1_SPEED, dt)
		_move_plr(p2, i2.x, i2.z, P2_SPEED * carry_mul, dt)
		p1.brush_cd -= dt
		p1.scan_cd -= dt
		if state != "won":
			if i1.edge:
				_scan()
				if p1.brush_cd <= 0.0:
					_brush()
					p1.brush_cd = BRUSH_COOLDOWN
			elif i1.held and p1.brush_cd <= 0.0:
				_brush()
				p1.brush_cd = BRUSH_COOLDOWN
			if i2.edge:
				_haul_action()
	_update_rules(dt)
	_update_tiles(dt)
	_update_bones(dt)
	_update_actors(dt)
	_update_fx(dt)
	_update_hud()

func _update_tiles(dt: float) -> void:
	for it in tiles:
		var t: Tile = it as Tile
		if t.pend_on:
			t.pend -= dt
			if t.pend <= 0.0:
				t.pend_on = false
				t.glow = SCAN_GLOW
				t.w = t.pend_w
		if t.glow > 0.0:
			t.glow -= dt
		var g: float = clampf(t.glow / (SCAN_GLOW * 0.5), 0.0, 1.0)
		if g > 0.0 and t.depth > 0:
			if t.w > 0.08:
				var k: float = (0.2 + 0.9 * t.w) * (0.8 + 0.2 * sin(t_total * 9.0 + float(t.c)))
				t.mat.emission = COLD_COL.lerp(WARM_COL, clampf(t.w * 1.6, 0.0, 1.0)) * (k * g)
			else:
				t.mat.emission = COLD_COL * (0.3 * g)
		else:
			t.mat.emission = Color.BLACK
		if t.shake > 0.0:
			t.shake -= dt
			t.mesh.position.x = t.x + (randf() - 0.5) * 0.14
		else:
			t.mesh.position.x = t.x
		var sy: float = lerpf(t.mesh.scale.y, t.h, 1.0 - exp(-dt * 16.0))
		t.mesh.scale = Vector3(1.0, sy, 1.0)
		t.mesh.position.y = sy * 0.5

func _update_bones(dt: float) -> void:
	for i in range(bones.size()):
		var b: Bone = bones[i] as Bone
		var m: Node3D = b.node
		b.bob += dt * 3.0
		if b.state == "buried":
			m.visible = false
			continue
		m.visible = true
		var gmat: StandardMaterial3D = b.glow.material_override as StandardMaterial3D
		if b.state == "exposed":
			var jx: float = (randf() - 0.5) * 0.2 if b.warn > 0.0 else 0.0
			m.position = Vector3(b.x + jx, 0.75 + sin(b.bob) * 0.12, b.z)
			m.rotation.y += dt * 1.2
			var sc: float = lerpf(m.scale.x, 1.0, 0.2)
			m.scale = Vector3(sc, sc, sc)
			gmat.albedo_color.a = 0.55 + 0.35 * sin(b.bob * 2.0)
		elif b.state == "carried":
			m.position = Vector3(p2.x, 2.25 + sin(b.bob) * 0.05, p2.z)
			m.rotation.y += dt * 1.6
			var sc2: float = lerpf(m.scale.x, 0.8, 0.2)
			m.scale = Vector3(sc2, sc2, sc2)
		elif b.state == "placed":
			var sp: Vector3 = _slot_pos(b.slot, need)
			m.position = Vector3(lerpf(m.position.x, sp.x, 0.25), lerpf(m.position.y, sp.y + 0.2 + sin(t_total * 3.0 + float(i)) * 0.03, 0.25), lerpf(m.position.z, sp.z, 0.25))
			m.rotation.y = lerp_angle(m.rotation.y, 0.0, 0.2)
			var target: float = 0.55
			if state == "celebrate" or state == "won":
				target = 0.5 + 0.1 * sin(t_total * 10.0 + float(i))
			var sc3: float = lerpf(m.scale.x, target, 0.3)
			m.scale = Vector3(sc3, sc3, sc3)
			gmat.albedo_color.a = 0.6

func _animate_actor(a: Actor, moving: bool, dt: float, extra: Array) -> void:
	a.t += dt
	if a.ap != null:
		var names: Array = extra
		if names.size() == 0:
			names = ["walk"] if moving else ["idle"]
		_play(a, names)
	else:
		a.holder.position.y = absf(sin(a.t * 12.0)) * 0.12 if moving else sin(a.t * 3.0) * 0.02

func _update_actors(dt: float) -> void:
	var a1: Actor = actors["human_explorer_safari"] as Actor
	var a2: Actor = actors["anim_hero_adventurer"] as Actor
	a1.root.position = Vector3(p1.x, 0.0, p1.z)
	a1.root.rotation.y = p1.face
	if p1.scout_t > 0.0:
		p1.scout_t -= dt
	var ex1: Array = []
	if p1.scout_t > 0.0 and _has_anim(a1, "scout"):
		ex1 = ["scout"]
	_animate_actor(a1, p1.moving, dt, ex1)
	a2.root.position = Vector3(p2.x, 0.0, p2.z)
	a2.root.rotation.y = p2.face
	var ex2: Array = []
	if p2.moving:
		ex2 = ["walk"] if _has_anim(a2, "walk") else ["run"]
	_animate_actor(a2, p2.moving, dt, ex2)
	crane.position = Vector3(p2.x, 0.0, p2.z)
	var hy: float = 2.55 if p2.carry >= 0 else 2.9
	crane_cable.scale = Vector3(1.0, 3.6 - hy, 1.0)
	crane_cable.position.y = (3.6 + hy) / 2.0
	crane_hook.position.y = hy - 0.1
	# tile cursor + foot ring
	var t: Tile = _tile_at(p1.x, p1.z)
	cursor_node.visible = t != null and t.depth > 0 and state != "lost"
	if t != null:
		cursor_node.position = Vector3(t.x, t.h + 0.04, t.z)
		cursor_mat.albedo_color.a = 0.6 + 0.3 * sin(t_total * 8.0)
	var w: float = 0.0
	if t != null and t.depth > 0:
		w = _warmth_at(p1.x, p1.z, 5.0)
	foot_ring.position = Vector3(p1.x, 0.1, p1.z)
	var fc: Color = COLD_COL.lerp(WARM_COL, clampf(w * 1.7, 0.0, 1.0))
	foot_mat.albedo_color = Color(fc.r, fc.g, fc.b, 0.55 + 0.4 * w)
	var fs: float = 1.0 + 0.18 * sin(t_total * (3.0 + w * 12.0)) + w * 0.3
	foot_ring.scale = Vector3(fs, 0.1, fs)
	# companions
	for i in range(comps.size()):
		var c: Comp = comps[i] as Comp
		if not c.active:
			continue
		var lead: Plr = p1 if i % 2 == 0 else p2
		var ang: float = float(i) * 1.15 + 2.6
		var rad: float = 2.3 + 0.35 * float(i)
		var tx: float = lead.x + sin(ang) * rad
		var tz: float = lead.z + cos(ang) * rad
		if state == "celebrate" or state == "won":
			tx = PLX + sin(float(i) * 1.3) * 3.4
			tz = PLZ + 3.2 + cos(float(i) * 1.7) * 1.2
		var dx: float = tx - c.x
		var dz: float = tz - c.z
		var d: float = Vector2(dx, dz).length()
		var sp: float = minf(6.2, d * 2.2)
		c.moving = d > 0.5
		if c.moving:
			c.x += dx / d * sp * dt
			c.z += dz / d * sp * dt
			c.face = lerp_angle(c.face, atan2(dx, dz), 1.0 - exp(-dt * 10.0))
		c.x = clampf(c.x, WBX0 - 1.0, WBX1 + 1.0)
		c.z = clampf(c.z, WBZ0, WBZ1 + 1.0)
		var dxp: float = c.x - PLX
		var dzp: float = c.z - PLZ
		var dp: float = Vector2(dxp, dzp).length()
		if dp < 2.6 and dp > 0.001:
			c.x = PLX + dxp / dp * 2.6
			c.z = PLZ + dzp / dp * 2.6
		c.spawn_t = minf(1.0, c.spawn_t + dt * 1.4)
		if c.cheer > 0.0:
			c.cheer -= dt
		var hop: float = absf(sin(c.cheer * 9.0)) * 0.9 if c.cheer > 0.0 else 0.0
		var e: float = 1.0 - pow(1.0 - c.spawn_t, 3.0)
		c.actor.root.position = Vector3(c.x, hop + (1.0 - e) * 1.5, c.z)
		c.actor.root.rotation.y = c.face
		var es: float = maxf(0.01, e)
		c.actor.root.scale = Vector3(es, es, es)
		var cheer_clip: Array = []
		if c.cheer > 0.0:
			for nm in c.actor.cheer_names:
				if _has_anim(c.actor, String(nm)):
					cheer_clip.append(String(nm))
		_animate_actor(c.actor, c.moving, dt, cheer_clip)
	if trophy_actor.root.visible:
		trophy_actor.root.rotation.y += dt * 1.2
		trophy_actor.root.position.y = 0.62 + sin(t_total * 2.0) * 0.1
		if state == "won" and int(floorf(t_total * 2.0)) != int(floorf((t_total - dt) * 2.0)):
			var a: float = t_total * 2.3
			var cols: Array = [Color(0.98, 0.75, 0.14), Color(1.0, 0.48, 0.48), Color(0.49, 0.83, 0.99), Color(0.64, 0.9, 0.21)]
			_fx_burst(PLX + sin(a) * 3.2, 1.6 + absf(sin(a * 1.7)) * 2.5, PLZ + cos(a) * 1.8, cols[int(floorf(t_total * 2.0)) % 4] as Color, true)
	var pg: float = 0.35 + 0.2 * sin(t_total * 3.0)
	if _near_plinth(p2) and p2.carry >= 0:
		pg += 0.35
	plinth_glow_mat.albedo_color.a = pg
	var mx: float = (p1.x + p2.x) / 2.0
	cam.position.x = lerpf(cam.position.x, mx * 0.2, 1.0 - exp(-dt * 2.0))
	cam.look_at(Vector3(cam.position.x * 0.8, 0.0, -2.4), Vector3.UP)

# ---------------------------------------------------------------- HUD text
func _hint_text() -> String:
	if toast_t > 0.0 and toast_msg != "":
		return toast_msg
	if state == "lost":
		return "Out of time! Press Space or Enter to retry this dig."
	if state == "won":
		return "Trophy time! Press Space or Enter to dig again."
	if state == "celebrate":
		return "The skeleton came alive! Next dig starting..."
	if p2.carry >= 0:
		return "P2: carry it to the glowing plinth and press Enter to place!"
	for it in bones:
		if (it as Bone).state == "exposed":
			return "A bone is uncovered! P2: walk to it and press Enter to grab it."
	if t_total < 14.0:
		return "P1: WASD + Space scans and brushes (warm glow = bone close). P2: Arrows + Enter hauls."
	return "P1: scan with Space, follow the warm glow, brush the hot tile 3 times!"

func _update_hud() -> void:
	var d: Dictionary = _dig()
	var tl: int = int(ceilf(time_left))
	lbl_tl.text = "DIG " + str(dig + 1) + "/" + str(DIGS.size()) + "\nTIME " + str(tl) + "s"
	lbl_score.text = "SCORE " + str(score) + "\nCOMBO " + (("x" + str(combo)) if combo > 1 else "-")
	lbl_hint.text = _hint_text()
	var crew: int = 0
	for it in comps:
		if (it as Comp).active:
			crew += 1
	lbl_sub.text = String(d["name"]) + " | Bones " + str(placed) + "/" + str(need) + " | Crew " + str(crew) + "/" + str(DIGS.size()) + " | AI buddy: " + _ai_label() + " [Tab] | [R] reset | P1 WASD+Space  P2 Arrows+Enter"
	var b: String = ""
	if state == "lost":
		b = "TIME'S UP!\nPress Space or Enter to retry this dig (R = full restart)"
	elif state == "won":
		b = "EXPEDITION COMPLETE!\nFinal score " + str(score) + " - best combo x" + str(combo_best) + " - Space or Enter to dig again"
	elif state == "celebrate":
		b = "SKELETON COMPLETE!\n" + String(d["name"]) + " crew member joined the team!"
	lbl_banner.text = b
	lbl_banner.get_parent().visible = b != ""

# ---------------------------------------------------------------- teardown
func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	voice_cache.clear()
	for ap in sfx_pool:
		if ap != null and is_instance_valid(ap):
			(ap as AudioStreamPlayer).stop()
			(ap as AudioStreamPlayer).stream = null
	# let the audio thread drop its playback references before the streams are released
	OS.delay_msec(120)
	sfx_pool.clear()
	sfx_streams.clear()
	if sfx_node != null and is_instance_valid(sfx_node):
		sfx_node.set_process(false)
	sfx_node = null
	_gltf_keep.clear()
	tiles.clear()
	bones.clear()
	comps.clear()
	actors.clear()
	slots.clear()
	fx_rings.clear()
	fx_stars.clear()
	fx_sparks.clear()
	fx_chips.clear()
	fx_pops.clear()
	prev_keys.clear()
	p1 = null
	p2 = null
	trophy_actor = null
	tex_glow = null
	tex_star = null
	bone_mat = null
	cursor_mat = null
	foot_mat = null
	plinth_glow_mat = null
	cam = null
	hud_layer = null
	lbl_tl = null
	lbl_score = null
	lbl_hint = null
	lbl_sub = null
	lbl_banner = null
