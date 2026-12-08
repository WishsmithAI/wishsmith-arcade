# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Toybox Beat Machine - Godot build. Same rules, numbers and fixed-step beat clock as the web build.
extends Node3D

const CFG_JSON: String = "{\"id\":\"music_loop_factory\",\"title\":\"Toybox Beat Machine\",\"genre\":\"music_loop_factory\",\"theme\":{\"sky\":\"#7c3aed\",\"ground\":\"#fde68a\",\"accent\":\"#22d3ee\",\"accent2\":\"#f472b6\"},\"params\":{\"cols\":16,\"rows\":4,\"stepDiv\":2,\"hopTime\":0.2,\"hopHeight\":1.1,\"perfectWin\":0.075,\"goodWin\":0.16,\"moveSpeed\":9,\"padSpacingX\":1.25,\"padSpacingZ\":1.7,\"leadSteps\":4,\"warmupLoops\":1,\"loopsMax\":7,\"grooveStart\":80,\"grooveMax\":100,\"perfectGain\":2,\"goodGain\":1,\"missLoss\":4,\"wrongLoss\":5,\"roundHeal\":20,\"scorePerfect\":300,\"scoreGood\":150,\"comboCap\":16,\"comboMult\":0.1,\"assistMult\":0.5,\"rowLockBonus\":500,\"roundClearBonus\":1000,\"loopLeftBonus\":150,\"clearTime\":4,\"titleAuto\":3.5,\"aiDecideTime\":3,\"aiOverrideTime\":1,\"comboPerShot\":4,\"maxShots\":5,\"finaleTime\":11,\"wheelStart\":2.5,\"wheelSpin\":4.5,\"wheelBonuses\":[200,400,300,800,250,500,1200,600],\"rowNames\":[\"KICK\",\"SNARE\",\"HAT\",\"MELODY\"],\"rowColors\":[\"#f472b6\",\"#22d3ee\",\"#facc15\",\"#4ade80\"],\"scale\":[0,2,4,7,9,12,14,16],\"bassSemis\":[0,0,7,5],\"rounds\":[{\"name\":\"Warm Up Jam\",\"bpm\":84,\"pat\":[\"1000000010000010\",\"0000100000001000\",\"0010001000100010\",\"1000000010000000\"]},{\"name\":\"Funky Hoppers\",\"bpm\":96,\"pat\":[\"1000001010000010\",\"0000100000001001\",\"1010101010101010\",\"0100010001000101\"]},{\"name\":\"Bounce House\",\"bpm\":108,\"pat\":[\"1001001010010010\",\"0000100100001001\",\"0010011000100110\",\"1000100010001000\"]},{\"name\":\"Grand Finale Groove\",\"bpm\":120,\"pat\":[\"1001001010010100\",\"0000100000100011\",\"1010101010101000\",\"0101000101010011\"]}]}}"
const FIXED: float = 1.0 / 120.0
const BASE_Y: float = 0.8
const BODY_Y: float = 0.6
const SR: int = 16000

class Act:
	var root: Node3D
	var fb: Node3D
	var model: Node3D
	var ap: AnimationPlayer
	var clips: Dictionary = {}
	var cur: String = ""

class PadV:
	var r: int = 0
	var c: int = 0
	var g: Node3D
	var base_mat: StandardMaterial3D
	var ring: MeshInstance3D
	var ring_mat: StandardMaterial3D
	var spring: Node3D
	var fb: Node3D
	var ap: AnimationPlayer
	var clip: String = ""
	var pulse: float = 0.0
	var flash: float = 0.0
	var squash: float = 0.0
	var col: Color = Color.WHITE
	var tile: MeshInstance3D
	var tile_mat: StandardMaterial3D

class Pl:
	var slot: int = 0
	var body: CharacterBody3D
	var vis: Node3D
	var act: Act
	var halo: MeshInstance3D
	var x: float = 0.0
	var y: float = 0.8
	var z: float = 0.0
	var vx: float = 0.0
	var vz: float = 0.0
	var face: float = 0.0
	var hopping: bool = false
	var hop_t: float = 0.0
	var hop_sx: float = 0.0
	var hop_sz: float = 0.0
	var hop_tx: float = 0.0
	var hop_tz: float = 0.0
	var hop_r: int = 0
	var hop_c: int = 0
	var hops: int = 0

class Inp:
	var mx: float = 0.0
	var mz: float = 0.0
	var act: bool = false

var P: Dictionary = {}
var TH: Dictionary = {}
var COLS: int = 16
var ROWS: int = 4
var SPX: float = 1.25
var SPZ: float = 1.7
var ROW_Z0: float = 2.55
var LIMX: float = 9.8
var LIMZ: float = 3.0
var row_colors: Array = []
var row_names: Array = []
var rounds: Array = []

# game state
var phase: String = "title"
var gtime: float = 0.0
var phase_t: float = 0.0
var score: int = 0
var combo: int = 0
var best_combo: int = 0
var groove: float = 80.0
var rnd: int = 0
var loop_i: int = 0
var cur_col: int = 0
var bt: float = 0.0
var sd: float = 0.3
var step_done: int = -5
var miss_step: int = 0
var n_perfect: int = 0
var n_good: int = 0
var n_miss: int = 0
var n_wrong: int = 0
var cleared: int = 0
var layers: int = 0
var locked: Array = [false, false, false, false]
var ai_on: bool = true
var ai_slot: int = 1
var ai_manual: bool = false
var ai_decided: bool = false
var bonus: int = 0
var wheel_idx: int = -1
var hits: Array = [0, 0]
var msg: String = ""
var shots: int = 0
var shot_t: float = 0.0
var wheel_t: float = -1.0
var wheel_done: bool = false
var beat_pulse: float = 0.0
var acc: float = 0.0
var ai_pick: Array = []
var target: Array = []
var built: Array = []
var built_at: Array = []

var seen: Array = [false, false]
var last_human: Array = [-99.0, -99.0]
var act_prev: Array = [false, false]
var key_prev: Dictionary = {}

# scene
var pads: Array = []
var pls: Array = []
var gridroot: Node3D
var wall: Node3D
var playhead: MeshInstance3D
var penguin: Act
var cannon: Act
var wheel: Act
var podium: Act
var dice: Array = []
var dice_ring: Array = []
var wheel_label: Label3D
var wheel_spinner: Node3D
var decor: Array = []
var cam: Camera3D
var cam_look: Vector3 = Vector3(0, 0.8, -1.6)
var cam_pos_t: Vector3 = Vector3(0, 12.5, 15.5)
var cam_look_t: Vector3 = Vector3(0, 0.8, -1.6)
var fx_pool: Array = []
var fx_head: int = 0
var pop_pool: Array = []
var pop_head: int = 0
var cf_pool: Array = []
var cf_head: int = 0

# hud
var hud_tl: Label
var hud_score: Label
var hud_hint: Label
var hud_sub: Label
var hud_banner: Label

# audio + loaders
var streams: Dictionary = {}
var voices: Array = []
var voice_head: int = 0
var bark_player: AudioStreamPlayer
var bark_at: Dictionary = {}
var gltf_docs: Array = []
var gltf_states: Array = []
var templates: Dictionary = {}

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(CFG_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {})
	TH = root_d.get("theme", {})
	COLS = int(P.get("cols", 16))
	ROWS = int(P.get("rows", 4))
	SPX = float(P.get("padSpacingX", 1.25))
	SPZ = float(P.get("padSpacingZ", 1.7))
	ROW_Z0 = SPZ * 1.5
	LIMX = float(COLS - 1) / 2.0 * SPX + 0.45
	LIMZ = ROW_Z0 + 0.45
	row_colors = P.get("rowColors", ["#f472b6", "#22d3ee", "#facc15", "#4ade80"])
	row_names = P.get("rowNames", ["KICK", "SNARE", "HAT", "MELODY"])
	rounds = P.get("rounds", [])
	if rounds.size() == 0:
		rounds = [{"name": "Jam", "bpm": 84, "pat": ["1000000010000000", "0000100000001000", "0010001000100010", "1000000010000000"]}]
	groove = float(P.get("grooveStart", 80))
	sd = 60.0 / float(rounds[0].get("bpm", 84)) / float(P.get("stepDiv", 2))
	for r in range(ROWS):
		var tr: Array = []
		var br: Array = []
		var ba: Array = []
		for c in range(COLS):
			tr.append(0)
			br.append(0)
			ba.append(-99)
		target.append(tr)
		built.append(br)
		built_at.append(ba)
	_setup_env()
	_build_audio()
	_build_stage()
	_build_pads()
	_build_wall()
	_build_actors()
	_build_fx()
	_build_hud()
	_apply_round_layout()
	_update_hud()

# ---------------------------------------------------------------- helpers
func _col(s: Variant) -> Color:
	return Color.html(String(s))

func _mat(c: Color, rough: float = 0.6) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m

func _glow_mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi

func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var b: Node3D
	if kind == "character":
		b = CharacterBody3D.new()
	elif kind == "area":
		b = Area3D.new()
	else:
		b = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	b.add_child(cs)
	b.position = pos
	add_child(b)
	return b

func _label3d(text: String, color: Color, size: int, px: float) -> Label3D:
	var l := Label3D.new()
	l.text = text
	l.modulate = color
	l.font_size = size
	l.pixel_size = px
	l.outline_size = 10
	l.outline_modulate = Color(0.12, 0.04, 0.28)
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	return l

func _padx(c: int) -> float:
	return (float(c) - float(COLS - 1) / 2.0) * SPX

func _padz(r: int) -> float:
	return ROW_Z0 - float(r) * SPZ

func _pi(r: int, c: int) -> int:
	return r * COLS + c

# ---------------------------------------------------------------- environment / stage
func _setup_env() -> void:
	if has_node("WorldEnvironment"):
		return
	var env := Environment.new()
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = _col(TH.get("sky", "#7c3aed"))
	psm.sky_horizon_color = Color("#fbcfe8")
	psm.ground_horizon_color = Color("#fde68a")
	psm.ground_bottom_color = _col(TH.get("ground", "#fde68a"))
	sky.sky_material = psm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.6
	var we := WorldEnvironment.new()
	we.environment = env
	we.name = "WorldEnvironment"
	add_child(we)
	var key := DirectionalLight3D.new()
	key.light_color = Color("#fff1d6")
	key.light_energy = 1.5
	key.shadow_enabled = true
	add_child(key)
	key.rotation_degrees = Vector3(-52, 28, 0)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color("#ffb27a")
	rim.light_energy = 0.8
	add_child(rim)
	rim.rotation_degrees = Vector3(-30, 160, 0)
	cam = Camera3D.new()
	cam.fov = 44.0
	cam.far = 300.0
	add_child(cam)
	cam.position = Vector3(0, 12.5, 15.5)
	cam.look_at(cam_look, Vector3.UP)
	cam.current = true

func _build_stage() -> void:
	var shp := BoxShape3D.new()
	shp.size = Vector3(160, 1, 160)
	var fl: Node3D = _make_body("static", shp, Vector3(0, -0.5, 0))
	fl.name = "Floor"
	_mesh(fl, _box(160, 1, 160), _mat(_col(TH.get("ground", "#fde68a")), 0.95), Vector3.ZERO)
	_mesh(self, _box(float(COLS) * SPX + 2.2, 0.2, float(ROWS) * SPZ + 1.2), _mat(Color("#7c3aed"), 0.6), Vector3(0, 0.1, 0))
	gridroot = Node3D.new()
	add_child(gridroot)
	for i in range(14):
		var cols: Array = ["#f472b6", "#22d3ee", "#facc15", "#4ade80"]
		var m: Mesh
		if i % 3 == 0:
			var sm := SphereMesh.new()
			sm.radius = 0.9
			sm.height = 1.8
			m = sm
		else:
			m = _box(1.4, 1.4, 1.4)
		var a: float = float(i) / 14.0 * TAU
		var d: MeshInstance3D = _mesh(self, m, _mat(_col(cols[i % 4]), 0.5), Vector3(cos(a) * (24.0 + float(i % 3) * 4.0), 0.7 + float(i % 2) * 0.4, -18.0 + sin(a) * 14.0))
		decor.append(d)

func _box(x: float, y: float, z: float) -> BoxMesh:
	var b := BoxMesh.new()
	b.size = Vector3(x, y, z)
	return b

func _cyl(rt: float, rb: float, h: float, seg: int = 24) -> CylinderMesh:
	var c := CylinderMesh.new()
	c.top_radius = rt
	c.bottom_radius = rb
	c.height = h
	c.radial_segments = seg
	return c

# ---------------------------------------------------------------- model loading (guarded)
func _get_model(id: String) -> Node3D:
	var path: String = "res://assets/%s.glb" % id
	if not templates.has(id):
		if not FileAccess.file_exists(path):
			return null
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		gltf_docs.append(doc)
		gltf_states.append(state)
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			templates[id] = null
			return null
		var n: Node = doc.generate_scene(state)
		if n is Node3D:
			_neutralize(n)
			templates[id] = n
		else:
			if n != null:
				n.free()
			templates[id] = null
	var t: Variant = templates[id]
	if t == null:
		return null
	var dup: Node = (t as Node3D).duplicate()
	if dup is Node3D:
		return dup as Node3D
	return null

# Imported glTF may carry physics bodies; models here are visual only, so switch their collision off.
func _neutralize(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for c in n.get_children():
		_neutralize(c)

func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_find_meshes(c, out)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null

# Fit model into holder (holder must already be in the tree): feet on y=0, centred on x/z.
func _fit(model: Node3D, holder: Node3D, h: float, w: float) -> void:
	holder.add_child(model)
	var meshes: Array = []
	_find_meshes(model, meshes)
	var inv: Transform3D = holder.global_transform.affine_inverse()
	var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m
		var bb: AABB = mi.get_aabb()
		var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var corner: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, corner.x), minf(mn.y, corner.y), minf(mn.z, corner.z))
					mx = Vector3(maxf(mx.x, corner.x), maxf(mx.y, corner.y), maxf(mx.z, corner.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		return
	var sc: float = 1.0
	if h > 0.0:
		sc = h / (mx.y - mn.y)
	else:
		sc = w / maxf(mx.x - mn.x, mx.z - mn.z)
	model.scale = Vector3(sc, sc, sc)
	model.position = Vector3(-(mn.x + mx.x) * 0.5 * sc, -mn.y * sc, -(mn.z + mx.z) * 0.5 * sc)

func _clip_for(ap: AnimationPlayer, want: String) -> String:
	var names: PackedStringArray = ap.get_animation_list()
	for n in names:
		if String(n).to_lower() == want:
			return String(n)
	for n in names:
		if String(n).to_lower().find(want) >= 0:
			return String(n)
	return ""

func _setup_clips(a: Act, ap: AnimationPlayer, wants: Array) -> void:
	a.ap = ap
	for nm in wants:
		var cn: String = _clip_for(ap, String(nm))
		if cn != "":
			a.clips[String(nm)] = cn
			var an: Animation = ap.get_animation(cn)
			if an != null:
				if String(nm) == "jump" or String(nm) == "activate":
					an.loop_mode = Animation.LOOP_NONE
				else:
					an.loop_mode = Animation.LOOP_LINEAR

func _play(a: Act, name: String) -> void:
	if a == null or a.cur == name:
		return
	a.cur = name
	if a.ap != null and a.clips.has(name) and is_instance_valid(a.ap):
		a.ap.play(String(a.clips[name]), 0.12)

# Actor = root + procedural fallback; real GLB swaps in when present.
func _make_actor(id: String, fb: Node3D, h: float, w: float, wants: Array) -> Act:
	var a := Act.new()
	a.root = Node3D.new()
	add_child(a.root)
	a.fb = fb
	a.root.add_child(fb)
	var m: Node3D = _get_model(id)
	if m != null:
		var holder := Node3D.new()
		a.root.add_child(holder)
		_fit(m, holder, h, w)
		a.root.remove_child(fb)
		fb.queue_free()
		a.fb = null
		a.model = holder
		var ap: AnimationPlayer = _find_ap(m)
		if ap != null:
			_setup_clips(a, ap, wants)
			if a.clips.has("idle"):
				a.cur = "idle"
				ap.play(String(a.clips["idle"]))
	return a

func _fb_critter(c: Color, h: float) -> Node3D:
	var g := Node3D.new()
	var cm := CapsuleMesh.new()
	cm.radius = h * 0.28
	cm.height = h * 0.9
	_mesh(g, cm, _mat(c), Vector3(0, h * 0.45, 0))
	var sm := SphereMesh.new()
	sm.radius = h * 0.26
	sm.height = h * 0.52
	_mesh(g, sm, _mat(c), Vector3(0, h * 0.88, 0))
	return g

func _fb_box(w: float, h: float, d: float, c: Color) -> Node3D:
	var g := Node3D.new()
	_mesh(g, _box(w, h, d), _mat(c), Vector3(0, h * 0.5, 0))
	return g

# ---------------------------------------------------------------- pads, wall, actors
func _build_pads() -> void:
	var tmpl_ok: bool = FileAccess.file_exists("res://assets/anim_plat_spring_bounce.glb")
	for r in range(ROWS):
		for c in range(COLS):
			var p := PadV.new()
			p.r = r
			p.c = c
			p.col = _col(row_colors[r])
			p.g = Node3D.new()
			gridroot.add_child(p.g)
			p.g.position = Vector3(_padx(c), 0.2, _padz(r))
			p.base_mat = _mat(p.col * 0.6, 0.5)
			p.base_mat.emission_enabled = true
			p.base_mat.emission = p.col
			p.base_mat.emission_energy_multiplier = 0.1
			_mesh(p.g, _cyl(0.56, 0.6, 0.14), p.base_mat, Vector3(0, 0.07, 0))
			var tm := TorusMesh.new()
			tm.inner_radius = 0.6
			tm.outer_radius = 0.76
			p.ring_mat = _glow_mat(Color(p.col.r, p.col.g, p.col.b, 0.0))
			p.ring = _mesh(p.g, tm, p.ring_mat, Vector3(0, 0.2, 0))
			p.ring.scale = Vector3(1, 0.05, 1)
			p.spring = Node3D.new()
			p.g.add_child(p.spring)
			p.spring.position = Vector3(0, 0.14, 0)
			p.fb = Node3D.new()
			p.spring.add_child(p.fb)
			_mesh(p.fb, _cyl(0.4, 0.46, 0.34, 16), _mat(p.col, 0.4), Vector3(0, 0.17, 0))
			if tmpl_ok:
				var m: Node3D = _get_model("anim_plat_spring_bounce")
				if m != null:
					var holder := Node3D.new()
					p.spring.add_child(holder)
					_fit(m, holder, 0.0, 0.8)
					p.spring.remove_child(p.fb)
					p.fb.queue_free()
					p.fb = null
					_tint_model(m, p.col)
					var ap: AnimationPlayer = _find_ap(m)
					if ap != null:
						var cn: String = _clip_for(ap, "activate")
						if cn != "":
							p.ap = ap
							p.clip = cn
							var an: Animation = ap.get_animation(cn)
							if an != null:
								an.loop_mode = Animation.LOOP_NONE
			pads.append(p)

func _tint_model(n: Node, col: Color) -> void:
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n
		if mi.mesh != null:
			for s in range(mi.mesh.get_surface_count()):
				var sm: Material = mi.mesh.surface_get_material(s)
				if sm is StandardMaterial3D:
					var d: StandardMaterial3D = (sm as StandardMaterial3D).duplicate()
					d.albedo_color = d.albedo_color.lerp(col, 0.5)
					d.emission_enabled = true
					d.emission = col
					d.emission_energy_multiplier = 0.22
					mi.set_surface_override_material(s, d)
	for ch in n.get_children():
		_tint_model(ch, col)

func _build_wall() -> void:
	wall = Node3D.new()
	add_child(wall)
	wall.position = Vector3(0, 3.7, -7.2)
	wall.rotation = Vector3(-0.1, 0, 0)
	_mesh(wall, _box(15.6, 3.6, 0.2), _mat(Color("#2e1065"), 0.7), Vector3(0, 0, -0.12))
	var title: Label3D = _label3d("TARGET PATTERN - match the ghost grid", Color("#fde68a"), 40, 0.012)
	wall.add_child(title)
	title.position = Vector3(0, 1.6, 0.3)
	title.billboard = BaseMaterial3D.BILLBOARD_DISABLED
	for r in range(ROWS):
		for c in range(COLS):
			var p: PadV = pads[_pi(r, c)]
			var m := _mat(Color("#4c1d95"), 0.5)
			m.emission_enabled = true
			m.emission = _col(row_colors[r])
			m.emission_energy_multiplier = 0.05
			p.tile_mat = m
			p.tile = _mesh(wall, _box(0.66, 0.46, 0.12), m, Vector3((float(c) - float(COLS - 1) / 2.0) * 0.88, (float(r) - 1.5) * 0.58 - 0.1, 0.02))
		var lb: Label3D = _label3d(String(row_names[r]), _col(row_colors[r]), 36, 0.01)
		lb.billboard = BaseMaterial3D.BILLBOARD_DISABLED
		wall.add_child(lb)
		lb.position = Vector3(-7.6, (float(r) - 1.5) * 0.58 - 0.1, 0.3)
	var gm := _glow_mat(Color(1, 1, 1, 0.3))
	playhead = _mesh(self, _box(SPX * 0.92, 0.12, float(ROWS) * SPZ + 0.3), gm, Vector3(0, 0.55, 0))

func _build_actors() -> void:
	var wants: Array = ["idle", "walk", "jump", "wave", "activate"]
	var pcols: Array = [_col(TH.get("accent", "#22d3ee")), _col(TH.get("accent2", "#f472b6"))]
	var pids: Array = ["anim_koala_cute", "anim_rain_frog"]
	var phs: Array = [1.4, 0.95]
	var pcol_fb: Array = [Color("#9ca3af"), Color("#4ade80")]
	for i in range(2):
		var pl := Pl.new()
		pl.slot = i
		var cap := CapsuleShape3D.new()
		cap.radius = 0.35
		cap.height = 1.2
		pl.body = _make_body("character", cap, Vector3(_padx(6 if i == 0 else 9), BODY_Y, _padz(0 if i == 0 else 3))) as CharacterBody3D
		pl.vis = Node3D.new()
		pl.body.add_child(pl.vis)
		pl.act = _make_actor(pids[i], _fb_critter(pcol_fb[i], float(phs[i])), float(phs[i]), 0.0, wants)
		remove_child(pl.act.root)
		pl.vis.add_child(pl.act.root)
		var pc: Color = pcols[i]
		var tag: Label3D = _label3d("P%d" % (i + 1), pc, 40, 0.012)
		pl.act.root.add_child(tag)
		tag.position = Vector3(0, float(phs[i]) + 0.7, 0)
		var rm := TorusMesh.new()
		rm.inner_radius = 0.5
		rm.outer_radius = 0.68
		pl.halo = _mesh(self, rm, _glow_mat(Color(pc.r, pc.g, pc.b, 0.8)), Vector3(0, 0.86, 0))
		pl.halo.scale = Vector3(1, 0.05, 1)
		pl.x = pl.body.position.x
		pl.z = pl.body.position.z
		pls.append(pl)
	penguin = _make_actor("anim_penguin_waddle", _fb_critter(Color("#1e293b"), 1.6), 1.7, 0.0, wants)
	penguin.root.position = Vector3(0, 0, -5.0)
	cannon = _make_actor("party_cannon_confetti", _fb_box(0.9, 1.2, 1.1, Color("#f472b6")), 1.7, 0.0, [])
	cannon.root.position = Vector3(-13.2, 0, -1.5)
	cannon.root.rotation.y = 0.5
	var wf := Node3D.new()
	wheel_spinner = Node3D.new()
	wf.add_child(wheel_spinner)
	wheel_spinner.position = Vector3(0, 2.0, 0)
	var disc: MeshInstance3D = _mesh(wheel_spinner, _cyl(1.3, 1.3, 0.3, 32), _mat(Color("#fff7ed"), 0.5), Vector3.ZERO)
	disc.rotation.x = PI / 2.0
	for k in range(8):
		var sm := SphereMesh.new()
		sm.radius = 0.3
		sm.height = 0.6
		var ka: float = float(k) * PI / 4.0
		_mesh(wheel_spinner, sm, _mat(_col(row_colors[k % 4]), 0.5), Vector3(cos(ka) * 0.95, sin(ka) * 0.95, 0.2))
	_mesh(wf, _box(0.3, 2.0, 0.3), _mat(Color("#7c3aed")), Vector3(0, 1.0, 0))
	wheel = _make_actor("anim_party_prize_wheel_spin", wf, 3.6, 0.0, ["idle", "activate"])
	wheel.root.position = Vector3(13.2, 0, -3.0)
	if wheel.fb == null:
		wheel_spinner = null
	podium = _make_actor("party_podium_winners", _fb_box(0.5, 1.1, 1.0, Color("#facc15")), 2.2, 0.0, [])
	podium.root.position = Vector3(0, 0, -1.2)
	podium.root.rotation.y = PI / 2.0
	podium.root.visible = false
	for i in range(4):
		var d: Act = _make_actor("party_dice_block", _fb_box(0.9, 0.9, 0.9, Color.WHITE), 0.95, 0.0, [])
		d.root.position = Vector3(-4.5 + float(i) * 3.0, 0, 5.4)
		dice.append(d)
		var rg: MeshInstance3D = _mesh(self, TorusMesh.new(), _glow_mat(Color(1, 1, 1, 0.6)), Vector3(-4.5 + float(i) * 3.0, 0.05, 5.4))
		(rg.mesh as TorusMesh).inner_radius = 0.75
		(rg.mesh as TorusMesh).outer_radius = 0.95
		rg.scale = Vector3(1, 0.05, 1)
		dice_ring.append(rg)
		var dl: Label3D = _label3d("R%d" % (i + 1), Color.WHITE, 36, 0.012)
		add_child(dl)
		dl.position = Vector3(-4.5 + float(i) * 3.0, 1.9, 5.4)
	wheel_label = _label3d("", Color("#fde68a"), 60, 0.014)
	add_child(wheel_label)
	wheel_label.position = Vector3(13.2, 4.6, -3.0)
	wheel_label.visible = false

# ---------------------------------------------------------------- fx / popups / hud
func _build_fx() -> void:
	var gt := GradientTexture2D.new()
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.5)
	gt.fill_to = Vector2(1.0, 0.5)
	var gr := Gradient.new()
	gr.set_color(0, Color(1, 1, 1, 1))
	gr.set_color(1, Color(1, 1, 1, 0))
	gt.gradient = gr
	for i in range(14):
		var node := Node3D.new()
		add_child(node)
		var qm := QuadMesh.new()
		qm.size = Vector2(1, 1)
		var sm := _glow_mat(Color.WHITE)
		sm.albedo_texture = gt
		sm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		sm.billboard_keep_scale = true
		var star := _mesh(node, qm, sm, Vector3.ZERO)
		var tm := TorusMesh.new()
		tm.inner_radius = 0.82
		tm.outer_radius = 1.0
		var rmat := _glow_mat(Color.WHITE)
		var ring := _mesh(node, tm, rmat, Vector3.ZERO)
		ring.scale = Vector3(1, 0.04, 1)
		node.visible = false
		fx_pool.append({"node": node, "star": star, "ring": ring, "sm": sm, "rm": rmat, "t": 9.0, "life": 0.6, "size": 1.0})
	for i in range(10):
		var l: Label3D = _label3d("", Color.WHITE, 64, 0.012)
		add_child(l)
		l.visible = false
		pop_pool.append({"l": l, "t": 9.0, "x": 0.0, "y": 0.0, "z": 0.0})
	for i in range(6):
		var cp := CPUParticles3D.new()
		var q := QuadMesh.new()
		q.size = Vector2(0.22, 0.22)
		var cm := StandardMaterial3D.new()
		cm.vertex_color_use_as_albedo = true
		cm.cull_mode = BaseMaterial3D.CULL_DISABLED
		cm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		q.material = cm
		cp.mesh = q
		cp.emitting = false
		cp.one_shot = true
		cp.explosiveness = 1.0
		cp.amount = 60
		cp.lifetime = 2.6
		cp.direction = Vector3(0, 1, 0)
		cp.spread = 40.0
		cp.initial_velocity_min = 3.0
		cp.initial_velocity_max = 10.0
		cp.gravity = Vector3(0, -9, 0)
		cp.angular_velocity_min = -360.0
		cp.angular_velocity_max = 360.0
		var cg := Gradient.new()
		cg.offsets = PackedFloat32Array([0.0, 0.25, 0.5, 0.75, 1.0])
		cg.colors = PackedColorArray([Color("#f472b6"), Color("#22d3ee"), Color("#facc15"), Color("#4ade80"), Color("#ffffff")])
		cp.color_initial_ramp = cg
		add_child(cp)
		cf_pool.append(cp)

func _burst(x: float, y: float, z: float, col: Color, size: float, life: float) -> void:
	var f: Dictionary = fx_pool[fx_head]
	fx_head = (fx_head + 1) % fx_pool.size()
	f["t"] = 0.0
	f["life"] = life
	f["size"] = size
	(f["sm"] as StandardMaterial3D).albedo_color = col
	(f["rm"] as StandardMaterial3D).albedo_color = col
	(f["node"] as Node3D).position = Vector3(x, y, z)
	(f["ring"] as Node3D).position = Vector3(0, 0.32 - y, 0)
	(f["node"] as Node3D).visible = true

func _emit_confetti(x: float, y: float, z: float, n: int, vx: float, vy: float, spread: float) -> void:
	var cp: CPUParticles3D = cf_pool[cf_head]
	cf_head = (cf_head + 1) % cf_pool.size()
	cp.position = Vector3(x, y, z)
	cp.amount = maxi(8, n)
	cp.direction = Vector3(vx, vy, 0.0).normalized()
	cp.spread = spread
	cp.emitting = false
	cp.restart()
	cp.emitting = true

func _popup(text: String, col: Color, x: float, y: float, z: float) -> void:
	var p: Dictionary = pop_pool[pop_head]
	pop_head = (pop_head + 1) % pop_pool.size()
	var l: Label3D = p["l"]
	l.text = text
	l.modulate = col
	l.visible = true
	p["t"] = 0.0
	p["x"] = x
	p["y"] = y
	p["z"] = z

func _mk_label(al: float, ar: float, at: float, ab: float, ol: float, orr: float, ot: float, ob: float, fs: int, ha: int, col: Color) -> Label:
	var l := Label.new()
	l.anchor_left = al
	l.anchor_right = ar
	l.anchor_top = at
	l.anchor_bottom = ab
	l.offset_left = ol
	l.offset_right = orr
	l.offset_top = ot
	l.offset_bottom = ob
	l.horizontal_alignment = ha as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0.18, 0.06, 0.4))
	l.add_theme_constant_override("outline_size", 6)
	return l

func _build_hud() -> void:
	if has_node("HudLayer"):
		return
	var cl := CanvasLayer.new()
	cl.name = "HudLayer"
	add_child(cl)
	hud_tl = _mk_label(0, 0, 0, 0, 16, 190, 10, 90, 16, HORIZONTAL_ALIGNMENT_LEFT, Color("#fde68a"))
	hud_score = _mk_label(1, 1, 0, 0, -200, -16, 10, 90, 20, HORIZONTAL_ALIGNMENT_RIGHT, Color("#fde047"))
	hud_hint = _mk_label(0.5, 0.5, 0, 0, -420, 420, 10, 80, 13, HORIZONTAL_ALIGNMENT_CENTER, Color("#ede9fe"))
	hud_sub = _mk_label(0.5, 0.5, 1, 1, -480, 480, -44, -10, 15, HORIZONTAL_ALIGNMENT_CENTER, Color("#fef08a"))
	hud_banner = _mk_label(0.5, 0.5, 0, 0, -420, 420, 110, 260, 28, HORIZONTAL_ALIGNMENT_CENTER, Color.WHITE)
	hud_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hud_banner.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	for l in [hud_tl, hud_score, hud_hint, hud_sub, hud_banner]:
		cl.add_child(l)

func _fmt(n: int) -> String:
	var s: String = str(absi(n))
	var out: String = ""
	var cnt: int = 0
	for i in range(s.length() - 1, -1, -1):
		out = s[i] + out
		cnt += 1
		if cnt % 3 == 0 and i > 0:
			out = "," + out
	return out

func _update_hud() -> void:
	var rd: Dictionary = rounds[rnd]
	var loop_txt: String = phase.to_upper()
	if phase == "play":
		if loop_i < int(P.get("warmupLoops", 1)):
			loop_txt = "WARM-UP"
		else:
			loop_txt = "LOOP %d/%d" % [loop_i - int(P.get("warmupLoops", 1)) + 1, int(P.get("loopsMax", 7))]
	hud_tl.text = "ROUND %d/%d\n%d BPM\n%s" % [rnd + 1, rounds.size(), int(rd.get("bpm", 84)), loop_txt]
	hud_score.text = "SCORE\n%s\nCOMBO x%d" % [_fmt(score), combo]
	var gp: int = roundi(clampf(groove, 0.0, float(P.get("grooveMax", 100))))
	var nb: int = roundi(float(gp) / 5.0)
	var bar: String = "#".repeat(nb) + "-".repeat(20 - nb)
	var ai_txt: String = "OFF"
	if ai_on:
		ai_txt = "P%d ON" % (ai_slot + 1)
	hud_sub.text = "GROOVE [%s] %d%%  |  PERFECT %d  GOOD %d  MISS %d  |  LAYERS %d/%d  |  AI %s" % [bar, gp, n_perfect, n_good, n_miss + n_wrong, layers, ROWS, ai_txt]
	hud_hint.text = "P1 WASD move + SPACE hop-stomp (KICK / SNARE rows) | P2 Arrows + ENTER hop-stomp (HAT / MELODY rows)\nHop so you LAND on a glowing target pad as the playhead arrives | TAB AI buddy | R restart"

func _banner(t: String) -> void:
	hud_banner.text = t

# ---------------------------------------------------------------- procedural audio (AudioStreamWAV from PackedByteArray)
var _seed: int = 12345

func _rnd() -> float:
	_seed = (_seed * 1103515245 + 12345) & 0x7fffffff
	return float(_seed) / 1073741823.5 - 1.0

func _to_wav(buf: PackedFloat32Array) -> AudioStreamWAV:
	var bytes := PackedByteArray()
	bytes.resize(buf.size() * 2)
	for i in range(buf.size()):
		var v: int = int(clampf(buf[i], -1.0, 1.0) * 32000.0)
		bytes.encode_s16(i * 2, v)
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = SR
	w.stereo = false
	w.data = bytes
	return w

func _synth(kind: String, f: float, dur: float) -> AudioStreamWAV:
	var n: int = int(dur * float(SR))
	var buf := PackedFloat32Array()
	buf.resize(n)
	var ph: float = 0.0
	var prev: float = 0.0
	for i in range(n):
		var t: float = float(i) / float(SR)
		var env: float = 0.0
		var s: float = 0.0
		if kind == "kick":
			ph += (42.0 + 108.0 * exp(-t * 16.0)) / float(SR)
			s = sin(ph * TAU) * exp(-t * 8.0) * 0.95
		elif kind == "snare":
			var nz: float = _rnd()
			s = (nz - prev * 0.4) * exp(-t * 18.0) * 0.5 + sin(t * 190.0 * TAU) * exp(-t * 28.0) * 0.3
			prev = nz
		elif kind == "hat":
			var nz2: float = _rnd()
			s = (nz2 - prev) * exp(-t * 70.0) * 0.28
			prev = nz2
		elif kind == "mel":
			ph += f / float(SR)
			var sq: float = 1.0 if fmod(ph, 1.0) < 0.5 else -1.0
			s = (sq * 0.11 + sin(ph * 2.0 * TAU) * 0.06) * exp(-t * 7.0) * 3.0
		elif kind == "bass":
			ph += f / float(SR)
			s = (absf(fmod(ph, 1.0) - 0.5) * 4.0 - 1.0) * exp(-t * 5.0) * 0.42
		elif kind == "chord":
			s = (sin(t * f * TAU) + sin(t * f * 1.26 * TAU) + sin(t * f * 1.5 * TAU)) * exp(-t * 3.0) * 0.1
		elif kind == "sweep":
			ph += (f + f * 0.5 * (t / dur)) / float(SR)
			s = sin(ph * TAU) * exp(-t * 7.0) * 0.4
		elif kind == "down":
			ph += (f - f * 0.5 * (t / dur)) / float(SR)
			var sw: float = fmod(ph, 1.0) * 2.0 - 1.0
			s = sw * exp(-t * 6.0) * 0.3
		elif kind == "boom":
			var nz3: float = _rnd()
			ph += (60.0 + 80.0 * exp(-t * 6.0)) / float(SR)
			s = nz3 * exp(-t * 7.0) * 0.5 + sin(ph * TAU) * exp(-t * 5.0) * 0.6
		elif kind == "click":
			ph += f / float(SR)
			s = (1.0 if fmod(ph, 1.0) < 0.5 else -1.0) * exp(-t * 60.0) * 0.25
		else:
			s = sin(t * f * TAU) * exp(-t * 20.0) * 0.2
		env = 1.0
		buf[i] = s * env
	return _to_wav(buf)

func _hz(semi: float, base: float) -> float:
	return base * pow(2.0, semi / 12.0)

func _build_audio() -> void:
	var scl: Array = P.get("scale", [0, 2, 4, 7, 9, 12, 14, 16])
	streams["kick"] = _synth("kick", 0.0, 0.3)
	streams["snare"] = _synth("snare", 0.0, 0.2)
	streams["hat"] = _synth("hat", 0.0, 0.06)
	for i in range(scl.size()):
		streams["mel%d" % i] = _synth("mel", _hz(float(scl[i]), 261.63), 0.28)
	for s in P.get("bassSemis", [0, 0, 7, 5]):
		var key: String = "bass%d" % int(s)
		if not streams.has(key):
			streams[key] = _synth("bass", _hz(float(s), 65.41), 0.4)
	streams["chord0"] = _synth("chord", 261.63, 0.6)
	streams["chord5"] = _synth("chord", _hz(5.0, 261.63), 0.6)
	streams["shim"] = _synth("tone", 1568.0, 0.16)
	streams["perfect"] = _synth("sweep", 880.0, 0.16)
	streams["good"] = _synth("sweep", 620.0, 0.14)
	streams["miss"] = _synth("down", 170.0, 0.22)
	streams["lock"] = _synth("sweep", 1047.0, 0.3)
	streams["fan"] = _synth("sweep", 1319.0, 0.5)
	streams["boom"] = _synth("boom", 0.0, 0.45)
	streams["tick"] = _synth("click", 1300.0, 0.05)
	streams["click1"] = _synth("click", 1000.0, 0.06)
	streams["click2"] = _synth("click", 1400.0, 0.06)
	streams["hop"] = _synth("sweep", 420.0, 0.12)
	for i in range(12):
		var ap := AudioStreamPlayer.new()
		add_child(ap)
		voices.append(ap)
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)

func _snd(name: String, vol_db: float = 0.0) -> void:
	if not streams.has(name) or voices.size() == 0:
		return
	var ap: AudioStreamPlayer = voices[voice_head]
	voice_head = (voice_head + 1) % voices.size()
	ap.stream = streams[name]
	ap.volume_db = vol_db
	ap.play()

func _melname(col: int) -> String:
	var sc: Array = P.get("scale", [0, 2, 4, 7, 9, 12, 14, 16])
	return "mel%d" % (col % sc.size())

func _play_row(r: int, col: int) -> void:
	if r == 0:
		_snd("kick")
	elif r == 1:
		_snd("snare", -3.0)
	elif r == 2:
		_snd("hat", -6.0)
	else:
		_snd(_melname(col), -4.0)

func _layer_step(col: int) -> void:
	var bs: Array = P.get("bassSemis", [0, 0, 7, 5])
	if layers >= 1 and col % 4 == 0:
		_snd("bass%d" % int(bs[int(floor(float(col) / 4.0)) % bs.size()]), -2.0)
	if layers >= 2 and col % 8 == 0:
		_snd("chord5" if col == 8 else "chord0", -4.0)
	if layers >= 3 and col % 2 == 1:
		_snd(_melname(col + 3), -12.0)
	if layers >= 4 and col % 4 == 2:
		_snd("shim", -10.0)

func _bark(clip: String, gap: float = 8.0) -> void:
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if bark_at.has(clip) and now - float(bark_at[clip]) < gap:
		return
	if bark_at.has("_any") and now - float(bark_at["_any"]) < 2.5:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var st: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if st == null:
		return
	bark_at[clip] = now
	bark_at["_any"] = now
	bark_player.stream = st
	bark_player.play()

# ---------------------------------------------------------------- game logic
func _apply_round_layout() -> void:
	rnd = clampi(rnd, 0, rounds.size() - 1)
	var rd: Dictionary = rounds[rnd]
	var pat: Array = rd.get("pat", [])
	for r in range(ROWS):
		var line: String = String(pat[r]) if r < pat.size() else ""
		for c in range(COLS):
			target[r][c] = 1 if (c < line.length() and line[c] == "1") else 0
			built[r][c] = 0
			built_at[r][c] = -99

func _start_round(i: int) -> void:
	rnd = i
	var rd: Dictionary = rounds[i]
	sd = 60.0 / float(rd.get("bpm", 84)) / float(P.get("stepDiv", 2))
	phase = "play"
	phase_t = 0.0
	bt = -float(P.get("leadSteps", 4)) * sd
	step_done = -int(P.get("leadSteps", 4)) - 1
	miss_step = 0
	loop_i = 0
	cur_col = 0
	_apply_round_layout()
	locked = [false, false, false, false]
	layers = 0
	if i > 0:
		groove = minf(float(P.get("grooveMax", 100)), groove + float(P.get("roundHeal", 20)))
	for k in range(2):
		var pl: Pl = pls[k]
		pl.hopping = false
		pl.body.position = Vector3(_padx(6 if k == 0 else 9), BODY_Y, _padz(0 if k == 0 else 3))
		pl.x = pl.body.position.x
		pl.z = pl.body.position.z
	cam_pos_t = Vector3(0, 12.5, 15.5)
	cam_look_t = Vector3(0, 0.8, -1.6)
	gridroot.visible = true
	podium.root.visible = false
	playhead.visible = true
	_banner("ROUND %d: %s\n%d BPM - lock KICK, SNARE, HAT and MELODY" % [i + 1, String(rd.get("name", "")).to_upper(), int(rd.get("bpm", 84))])
	if i == 0:
		_bark("guide_coop_join", 20.0)

func _reset_game() -> void:
	score = 0
	combo = 0
	best_combo = 0
	groove = float(P.get("grooveStart", 80))
	n_perfect = 0
	n_good = 0
	n_miss = 0
	n_wrong = 0
	cleared = 0
	bonus = 0
	wheel_idx = -1
	hits = [0, 0]
	shots = 0
	shot_t = 0.0
	wheel_t = -1.0
	wheel_done = false
	msg = ""
	wheel_label.visible = false
	_start_round(0)

func _toggle_ai() -> void:
	ai_on = not ai_on
	ai_manual = true
	if ai_on:
		_bark("guide_follow", 6.0)

func _jitter(c: int, r: int) -> float:
	return float((c * 7 + r * 3) % 7 - 3) * 0.03

func _key_edge(code: int) -> bool:
	var now: bool = Input.is_key_pressed(code as Key)
	var was: bool = bool(key_prev.get(code, false))
	key_prev[code] = now
	return now and not was

func _joy_state(slot: int) -> Vector3:
	var v := Vector3.ZERO
	for d in Input.get_connected_joypads():
		if int(d) % 2 != slot:
			continue
		var x: float = Input.get_joy_axis(d, JOY_AXIS_LEFT_X)
		var y: float = Input.get_joy_axis(d, JOY_AXIS_LEFT_Y)
		if Input.is_joy_button_pressed(d, JOY_BUTTON_DPAD_LEFT):
			x = -1.0
		if Input.is_joy_button_pressed(d, JOY_BUTTON_DPAD_RIGHT):
			x = 1.0
		if Input.is_joy_button_pressed(d, JOY_BUTTON_DPAD_UP):
			y = -1.0
		if Input.is_joy_button_pressed(d, JOY_BUTTON_DPAD_DOWN):
			y = 1.0
		if Vector2(x, y).length() < 0.18:
			x = 0.0
			y = 0.0
		if absf(x) > absf(v.x):
			v.x = x
		if absf(y) > absf(v.y):
			v.y = y
		if Input.is_joy_button_pressed(d, JOY_BUTTON_A):
			v.z = 1.0
	return v

func _read_input(s: int) -> Inp:
	var o := Inp.new()
	var l: bool = false
	var rr: bool = false
	var u: bool = false
	var dn: bool = false
	var a: bool = false
	if s == 0:
		l = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
		rr = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
		u = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
		dn = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
		a = Input.is_key_pressed(KEY_SPACE) or ((Input.is_action_pressed("jump") or Input.is_action_pressed("ui_accept")) and not Input.is_key_pressed(KEY_ENTER) and not Input.is_key_pressed(KEY_KP_ENTER))
	else:
		l = Input.is_key_pressed(KEY_LEFT)
		rr = Input.is_key_pressed(KEY_RIGHT)
		u = Input.is_key_pressed(KEY_UP)
		dn = Input.is_key_pressed(KEY_DOWN)
		a = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var mx: float = (1.0 if rr else 0.0) - (1.0 if l else 0.0)
	var mz: float = (1.0 if dn else 0.0) - (1.0 if u else 0.0)
	var human: bool = mx != 0.0 or mz != 0.0
	var jv: Vector3 = _joy_state(s)
	if jv.x != 0.0 or jv.y != 0.0:
		mx = jv.x
		mz = jv.y
		human = true
	if jv.z > 0.0:
		a = true
	var ln: float = Vector2(mx, mz).length()
	if ln > 1.0:
		mx /= ln
		mz /= ln
	o.mx = mx
	o.mz = mz
	o.act = a and not bool(act_prev[s])
	act_prev[s] = a
	if a:
		human = true
	if human:
		seen[s] = true
		last_human[s] = gtime
	return o

func _next_trigger(c: int, min_t: float) -> float:
	var L: float = float(COLS) * sd
	var base: float = float(c) * sd
	return base + ceilf((min_t - base) / L) * L

func _ai_input(s: int, pl: Pl) -> Inp:
	var out := Inp.new()
	if phase != "play" or pl.hopping:
		return out
	var home: Array = [0, 1] if s == 0 else [2, 3]
	var other: Array = [2, 3] if s == 0 else [0, 1]
	var cands: Array = []
	for pass_i in range(2):
		var rows: Array = home if pass_i == 0 else other
		if cands.size() > 0:
			break
		for r in rows:
			for c in range(COLS):
				if target[r][c] == 1 and built[r][c] == 0:
					var T: float = _next_trigger(c, bt + float(P.get("hopTime", 0.2)) - _jitter(c, r) - 0.02)
					cands.append({"r": r, "c": c, "T": T, "tp": T - float(P.get("hopTime", 0.2)) + _jitter(c, r)})
	if cands.size() == 0:
		out.mx = clampf((_padx(5 if s == 0 else 10) - pl.x) * 0.8, -1.0, 1.0)
		out.mz = clampf((_padz(0 if s == 0 else 3) - pl.z) * 0.8, -1.0, 1.0)
		return out
	cands.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a["T"]) < float(b["T"]))
	var pick: Dictionary = cands[0]
	var spd: float = float(P.get("moveSpeed", 9))
	for cd in cands:
		var d: float = Vector2(_padx(int(cd["c"])) - pl.x, _padz(int(cd["r"])) - pl.z).length()
		if d / spd <= float(cd["tp"]) - bt + 0.03:
			pick = cd
			break
	ai_pick = [int(pick["r"]), int(pick["c"]), snappedf(float(pick["tp"]) - bt, 0.01)]
	var tx: float = _padx(int(pick["c"]))
	var tz: float = _padz(int(pick["r"]))
	var dx: float = tx - pl.x
	var dz: float = tz - pl.z
	var dist: float = Vector2(dx, dz).length()
	if dist > 0.05:
		var k: float = minf(1.0, dist / 0.7)
		out.mx = dx / dist * k
		out.mz = dz / dist * k
	if dist < 0.4 and bt >= float(pick["tp"]):
		out.act = true
	return out

func _start_hop(pl: Pl) -> void:
	var c: int = clampi(roundi(pl.x / SPX + float(COLS - 1) / 2.0), 0, COLS - 1)
	var r: int = clampi(roundi((ROW_Z0 - pl.z) / SPZ), 0, ROWS - 1)
	pl.hopping = true
	pl.hop_t = 0.0
	pl.hop_sx = pl.x
	pl.hop_sz = pl.z
	pl.hop_tx = _padx(c)
	pl.hop_tz = _padz(r)
	pl.hop_r = r
	pl.hop_c = c
	pl.face = atan2(_padx(c) - pl.x, _padz(r) - pl.z)
	_play(pl.act, "jump")
	_snd("hop", -8.0)

func _add_combo(n: int) -> void:
	combo = n
	if n > best_combo:
		best_combo = n
	if n == 8 or n == 16:
		_bark("guide_celebrate", 10.0)

func _lose_groove(v: float) -> void:
	groove = maxf(0.0, groove - v)
	if groove <= 0.0 and phase == "play":
		_end_game("GROOVE LOST")

func _judge(pl: Pl, r: int, c: int) -> void:
	var x: float = _padx(c)
	var z: float = _padz(r)
	var p: PadV = pads[_pi(r, c)]
	var L: float = float(COLS) * sd
	var n_near: int = roundi((bt - float(c) * sd) / L)
	var d: float = bt - (float(c) * sd + float(n_near) * L)
	var practice: bool = n_near < int(P.get("warmupLoops", 1))
	_pad_bounce(p, true)
	if built[r][c] == 1:
		_snd("tick", -10.0)
		return
	if target[r][c] == 0:
		n_wrong += 1
		_snd("miss", -4.0)
		_popup("OFF!", Color("#fb7185"), x, 1.6, z)
		p.flash = 0.5
		if not practice:
			_add_combo(0)
			_lose_groove(float(P.get("wrongLoss", 5)))
		return
	var ad: float = absf(d)
	if ad > float(P.get("goodWin", 0.16)):
		n_wrong += 1
		_snd("miss", -4.0)
		_popup("EARLY" if d < 0.0 else "LATE", Color("#fb7185"), x, 1.6, z)
		p.flash = 0.5
		if not practice:
			_add_combo(0)
			_lose_groove(float(P.get("wrongLoss", 5)) * 0.5)
		return
	var perfect: bool = ad <= float(P.get("perfectWin", 0.075))
	built[r][c] = 1
	built_at[r][c] = c + n_near * COLS
	_play_row(r, c)
	_add_combo(combo + 1)
	var home: bool = (pl.slot == 0) == (r < 2)
	var base: float = float(P.get("scorePerfect", 300)) if perfect else float(P.get("scoreGood", 150))
	var mult: float = 1.0 + float(mini(combo, int(P.get("comboCap", 16)))) * float(P.get("comboMult", 0.1))
	score += roundi(base * mult * (1.0 if home else float(P.get("assistMult", 0.5))))
	var gmax: float = float(P.get("grooveMax", 100))
	if perfect:
		n_perfect += 1
		groove = minf(gmax, groove + float(P.get("perfectGain", 2)))
		_snd("perfect", -6.0)
	else:
		n_good += 1
		groove = minf(gmax, groove + float(P.get("goodGain", 1)))
		_snd("good", -6.0)
	hits[pl.slot] = int(hits[pl.slot]) + 1
	_popup("PERFECT!" if perfect else "GOOD", Color("#fde047") if perfect else Color("#67e8f9"), x, 1.7, z)
	_burst(x, 0.9, z, _col(row_colors[r]), 2.2 if perfect else 1.5, 0.6)
	p.pulse = 1.0
	var done: bool = true
	for k in range(COLS):
		if target[r][k] == 1 and built[r][k] == 0:
			done = false
			break
	if done:
		_lock_row(r)

func _pad_bounce(p: PadV, strong: bool) -> void:
	p.squash = 1.0 if strong else 0.5
	if p.ap != null and is_instance_valid(p.ap) and p.clip != "":
		p.ap.play(p.clip)

func _lock_row(r: int) -> void:
	locked[r] = true
	layers = 0
	for k in range(ROWS):
		if locked[k]:
			layers += 1
	var lb: int = int(P.get("rowLockBonus", 500))
	score += lb
	_popup("%s LOCKED +%d" % [String(row_names[r]), lb], _col(row_colors[r]), 0.0, 2.6, _padz(r))
	_burst(0.0, 1.2, _padz(r), _col(row_colors[r]), 5.0, 0.9)
	_snd("lock", -4.0)
	_bark("race_boost", 12.0)
	_emit_confetti(0.0, 1.5, _padz(r), 18, 0.0, 1.0, 60.0)
	var all_done: bool = true
	for k in range(ROWS):
		if not locked[k]:
			all_done = false
	if all_done:
		_round_clear()

func _check_miss(n: int) -> void:
	var c: int = posmod(n, COLS)
	var practice: bool = int(floor(float(n) / float(COLS))) < int(P.get("warmupLoops", 1))
	for r in range(ROWS):
		if target[r][c] == 1 and built[r][c] == 0:
			n_miss += 1
			var p: PadV = pads[_pi(r, c)]
			p.flash = 0.6
			p.squash = 0.0
			if not practice:
				_add_combo(0)
				_snd("miss", -4.0)
				_popup("MISS", Color("#fb7185"), _padx(c), 1.4, _padz(r))
				_lose_groove(float(P.get("missLoss", 4)))

func _on_step(n: int) -> void:
	beat_pulse = 1.0
	if n < 0:
		_snd("click1" if n == -1 else "click2", -8.0)
		return
	var col: int = posmod(n, COLS)
	cur_col = col
	if col == 0:
		loop_i = int(floor(float(n) / float(COLS)))
		if loop_i >= int(P.get("warmupLoops", 1)) + int(P.get("loopsMax", 7)) and phase == "play":
			_end_game("OUT OF LOOPS")
			return
	for r in range(ROWS):
		if built[r][col] == 1 and int(built_at[r][col]) != n:
			_play_row(r, col)
			var p: PadV = pads[_pi(r, col)]
			p.pulse = 1.0
			_pad_bounce(p, false)
	_layer_step(col)

func _round_clear() -> void:
	phase = "clear"
	phase_t = 0.0
	var left: int = maxi(0, int(P.get("warmupLoops", 1)) + int(P.get("loopsMax", 7)) - 1 - loop_i)
	var bn: int = int(P.get("roundClearBonus", 1000)) + left * int(P.get("loopLeftBonus", 150))
	score += bn
	cleared += 1
	_snd("fan", -4.0)
	_bark("guide_celebrate", 4.0)
	_fire_cannon(2 if combo >= int(P.get("comboPerShot", 4)) else 1)
	_banner("ROUND CLEAR!\n+%s (loops left %d)  -  combo x%d" % [_fmt(bn), left, combo])

func _fire_cannon(n: int) -> void:
	_snd("boom", -2.0)
	var cp: Vector3 = cannon.root.position
	for k in range(n):
		_emit_confetti(cp.x + 1.1, 2.0, cp.z, 60, 0.6, 1.0, 40.0)
	_burst(cp.x + 1.1, 2.0, cp.z, Color("#f472b6"), 4.0, 0.8)

func _start_finale() -> void:
	phase = "finale"
	phase_t = 0.0
	shots = 0
	shot_t = 0.0
	wheel_t = -1.0
	wheel_done = false
	gridroot.visible = false
	playhead.visible = false
	podium.root.visible = true
	cam_pos_t = Vector3(0, 6.5, 13.0)
	cam_look_t = Vector3(0, 1.6, -2.0)
	_banner("FINALE!\nLocked combos fire the cannon - spin the prize wheel!")
	_bark("guide_party_start", 4.0)

func _finale_tick(dt: float) -> void:
	phase_t += dt
	shot_t += dt
	var max_shots: int = mini(int(P.get("maxShots", 5)), 1 + int(floor(float(best_combo) / float(P.get("comboPerShot", 4)))))
	if shots < max_shots and shot_t >= 0.7:
		shot_t = 0.0
		shots += 1
		_fire_cannon(1)
	if wheel_t < 0.0 and phase_t >= float(P.get("wheelStart", 2.5)):
		wheel_t = 0.0
		_play(wheel, "activate")
	if wheel_t >= 0.0 and not wheel_done:
		wheel_t += dt
		if int(wheel_t * 12.0) != int((wheel_t - dt) * 12.0):
			_snd("tick", -12.0)
		if wheel_t >= float(P.get("wheelSpin", 4.5)):
			wheel_done = true
			_play(wheel, "idle")
			var wb: Array = P.get("wheelBonuses", [200, 400, 300, 800, 250, 500, 1200, 600])
			wheel_idx = (best_combo + n_perfect + cleared) % wb.size()
			bonus = int(wb[wheel_idx])
			score += bonus
			wheel_label.visible = true
			wheel_label.text = "BONUS +%d" % bonus
			_burst(13.2, 3.0, -3.0, Color("#fde68a"), 6.0, 1.0)
			_emit_confetti(13.2, 3.0, -3.0, 60, -0.4, 1.0, 50.0)
			_snd("fan", -4.0)
	if phase_t >= float(P.get("finaleTime", 11)):
		phase = "win"
		_bark("guide_party_win", 4.0)
		var tot: int = n_perfect + n_good + n_miss + n_wrong
		var accu: float = 0.0
		if tot > 0:
			accu = (float(n_perfect) + 0.6 * float(n_good)) / float(tot)
		var stars: int = 1
		if accu >= 0.8:
			stars = 3
		elif accu >= 0.55:
			stars = 2
		_banner("YOU ROCKED THE TOYBOX!\n%s  Score %s  -  best combo x%d  -  wheel +%d\nPress R / SPACE / ENTER to play again" % ["*".repeat(stars), _fmt(score), best_combo, bonus])

func _end_game(why: String) -> void:
	phase = "lose"
	msg = why
	_snd("miss", -2.0)
	_bark("race_win_ai", 6.0)
	_banner("%s\nScore %s  -  round %d  -  best combo x%d\nPress R / SPACE / ENTER to retry" % [why, _fmt(score), rnd + 1, best_combo])

func _tick(dt: float) -> void:
	gtime += dt
	if phase != "finale":
		phase_t += dt
	if not ai_decided and gtime > float(P.get("aiDecideTime", 3)):
		ai_decided = true
		if not ai_manual:
			ai_on = not (bool(seen[0]) and bool(seen[1]))
			ai_slot = 0 if (not bool(seen[0]) and bool(seen[1])) else 1
	var inp: Array = [_read_input(0), _read_input(1)]
	var over: float = float(P.get("aiOverrideTime", 1))
	if ai_on and gtime - float(last_human[ai_slot]) > over:
		inp[ai_slot] = _ai_input(ai_slot, pls[ai_slot])
	var any_act: bool = (inp[0] as Inp).act or (inp[1] as Inp).act
	if phase == "title":
		if any_act or gtime > float(P.get("titleAuto", 3.5)):
			_start_round(0)
	elif phase == "play":
		bt += dt
		var n: int = int(floor(bt / sd))
		while step_done < n and phase == "play":
			step_done += 1
			_on_step(step_done)
		while phase == "play" and bt >= float(miss_step) * sd + float(P.get("goodWin", 0.16)) + 0.0005:
			_check_miss(miss_step)
			miss_step += 1
	elif phase == "clear":
		if phase_t > float(P.get("clearTime", 4)):
			if rnd + 1 < rounds.size():
				_start_round(rnd + 1)
			else:
				_start_finale()
	elif phase == "finale":
		_finale_tick(dt)
	elif (phase == "win" or phase == "lose") and any_act and phase_t > 0.8:
		_reset_game()
	var moving: bool = phase == "play" or phase == "title" or phase == "clear"
	var spd: float = float(P.get("moveSpeed", 9))
	var hop_time: float = float(P.get("hopTime", 0.2))
	for s in range(2):
		var pl: Pl = pls[s]
		var ip: Inp = inp[s]
		if pl.hopping:
			pl.hop_t += dt
			var k: float = minf(1.0, pl.hop_t / hop_time)
			pl.x = pl.hop_sx + (pl.hop_tx - pl.hop_sx) * k
			pl.z = pl.hop_sz + (pl.hop_tz - pl.hop_sz) * k
			pl.y = BASE_Y + 4.0 * float(P.get("hopHeight", 1.1)) * k * (1.0 - k)
			pl.body.position.x = pl.x
			pl.body.position.z = pl.z
			pl.body.velocity = Vector3.ZERO
			if k >= 1.0:
				pl.hopping = false
				pl.y = BASE_Y
				pl.hops += 1
				if phase == "play":
					_judge(pl, pl.hop_r, pl.hop_c)
			continue
		if phase == "finale" or phase == "win":
			var win0: bool = int(hits[0]) >= int(hits[1])
			var tx: float = 0.0 if (win0 == (s == 0)) else -2.4
			var ty: float = 2.2 if tx == 0.0 else 0.0
			var kk: float = minf(1.0, dt * 3.0)
			pl.x += (tx - pl.x) * kk
			pl.z += (-1.2 - pl.z) * kk
			pl.y += (ty - pl.y) * kk
			pl.body.position.x = pl.x
			pl.body.position.z = pl.z
			pl.body.velocity = Vector3.ZERO
			continue
		if not moving:
			pl.body.velocity = Vector3.ZERO
			continue
		var ax: float = spd * 9.0
		pl.vx += clampf(ip.mx * spd - pl.vx, -ax * dt, ax * dt)
		pl.vz += clampf(ip.mz * spd - pl.vz, -ax * dt, ax * dt)
		pl.y = BASE_Y
		pl.body.velocity = Vector3(pl.vx, -1.0, pl.vz)
		if Vector2(pl.vx, pl.vz).length() > 0.8:
			pl.face = atan2(pl.vx, pl.vz)
		if ip.act and (phase == "play" or phase == "title"):
			_start_hop(pl)

func _physics_process(delta: float) -> void:
	acc += minf(delta, 0.05)
	while acc >= FIXED:
		_tick(FIXED)
		acc -= FIXED
	for pl in pls:
		var p: Pl = pl
		if not p.hopping and (phase == "play" or phase == "title" or phase == "clear"):
			p.body.move_and_slide()
			p.body.position.x = clampf(p.body.position.x, -LIMX, LIMX)
			p.body.position.z = clampf(p.body.position.z, -LIMZ, LIMZ)
			p.x = p.body.position.x
			p.z = p.body.position.z

# ---------------------------------------------------------------- per-frame visuals
func _process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	if _key_edge(KEY_TAB):
		_toggle_ai()
	if _key_edge(KEY_R):
		_reset_game()
	var t: float = float(Time.get_ticks_msec()) / 1000.0
	_visuals(dt, t)
	_update_hud()

func _visuals(dt: float, t: float) -> void:
	var L: float = float(COLS) * sd
	var ph: float = 0.0
	if phase == "play":
		ph = fmod(maxf(0.0, bt) / sd, float(COLS))
	playhead.position.x = _padx(0) + ph * SPX
	(playhead.material_override as StandardMaterial3D).albedo_color = Color(1, 1, 1, 0.18 + 0.2 * beat_pulse)
	var cur: int = int(floor(ph))
	for pp in pads:
		var p: PadV = pp
		var is_t: bool = target[p.r][p.c] == 1 and phase == "play"
		var is_b: bool = built[p.r][p.c] == 1
		var tt: float = fposmod(float(p.c) * sd - fmod(maxf(0.0, bt), L), L)
		var near: float = 0.0
		if is_t and not is_b:
			near = clampf(1.0 - tt / (3.5 * sd), 0.0, 1.0)
		p.pulse = maxf(0.0, p.pulse - dt * 3.0)
		p.flash = maxf(0.0, p.flash - dt * 2.5)
		p.squash = maxf(0.0, p.squash - dt * 4.0)
		p.base_mat.emission_energy_multiplier = 0.1 + (0.5 if is_b else 0.0) + p.pulse * 0.9 + near * 0.5
		var bc: Color = p.col * (0.95 if is_b else 0.55 + near * 0.3)
		bc.a = 1.0
		if p.flash > 0.0:
			bc = bc.lerp(Color("#ef4444"), p.flash)
		p.base_mat.albedo_color = bc
		var ra: float = 0.0
		var rs: float = 1.0
		if is_t and not is_b:
			ra = 0.5 + 0.3 * sin(t * 6.0 + float(p.c)) + near * 0.4
			rs = 1.0 + near * 0.25 + 0.05 * sin(t * 6.0 + float(p.c))
		elif is_b:
			ra = 0.25 + p.pulse * 0.6
			rs = 1.0 + p.pulse * 0.3
		p.ring_mat.albedo_color = Color(p.col.r, p.col.g, p.col.b, clampf(ra, 0.0, 1.0))
		p.ring.scale = Vector3(rs, 0.05, rs)
		p.spring.scale = Vector3(1.0 + p.squash * 0.12, 1.0 - p.squash * 0.35, 1.0 + p.squash * 0.12)
		var hl: float = 1.0 if (cur == p.c and phase == "play") else 0.0
		p.tile_mat.emission_energy_multiplier = (1.0 if is_b else (0.4 if is_t else 0.04)) + hl * 0.5
		if is_b:
			p.tile_mat.albedo_color = Color("#fef9c3")
		elif is_t:
			p.tile_mat.albedo_color = Color("#6d28d9")
		else:
			p.tile_mat.albedo_color = Color("#3b0764")
		var ts: float = 1.0 + hl * 0.18 + p.pulse * 0.15
		p.tile.scale = Vector3(ts, ts, ts)
	beat_pulse = maxf(0.0, beat_pulse - dt * 4.0)
	for i in range(2):
		var pl: Pl = pls[i]
		pl.vis.position = Vector3(0, pl.y - BODY_Y, 0)
		pl.vis.rotation.y = pl.face
		var sp: float = Vector2(pl.vx, pl.vz).length()
		if pl.hopping:
			_play(pl.act, "jump")
		elif sp > 0.8:
			_play(pl.act, "walk")
		else:
			_play(pl.act, "idle")
		pl.halo.position = Vector3(pl.x, 0.86, pl.z)
		pl.halo.visible = phase != "finale" and phase != "win"
	var hot: bool = combo >= 6 or phase == "finale" or phase == "win"
	_play(penguin, "wave" if hot else "idle")
	penguin.root.position.y = absf(sin(t * PI / sd * 0.5)) * (0.15 + float(mini(combo, 12)) * 0.03)
	penguin.root.rotation.y = sin(t * 2.0) * 0.3
	var px_t: float = 3.2 if (phase == "finale" or phase == "win") else 0.0
	penguin.root.position.x += (px_t - penguin.root.position.x) * minf(1.0, dt * 2.0)
	if wheel_spinner != null and wheel_t >= 0.0:
		var u: float = clampf(wheel_t / float(P.get("wheelSpin", 4.5)), 0.0, 1.0)
		wheel_spinner.rotation.z = -(1.0 - pow(1.0 - u, 3.0)) * PI * 14.0
	for i in range(dice.size()):
		var d: Act = dice[i]
		var is_cur: bool = i == rnd
		var is_done: bool = i < cleared
		d.root.position.y = absf(sin(t * 4.0)) * 0.4 if is_cur else 0.0
		d.root.rotation.y = t * 1.5 if is_done else (sin(t * 3.0) * 0.4 if is_cur else 0.0)
		var rg: MeshInstance3D = dice_ring[i]
		var rc: Color = Color("#a78bfa")
		var ra2: float = 0.3
		if is_done:
			rc = Color("#facc15")
			ra2 = 0.85
		elif is_cur:
			rc = _col(TH.get("accent", "#22d3ee"))
			ra2 = 0.85
		(rg.material_override as StandardMaterial3D).albedo_color = Color(rc.r, rc.g, rc.b, ra2)
	for i in range(decor.size()):
		var m: MeshInstance3D = decor[i]
		m.rotation.y += dt * 0.4
		m.position.y = 0.9 + sin(t * 1.2 + float(i)) * 0.35 + beat_pulse * 0.15
	for fx in fx_pool:
		var f: Dictionary = fx
		if float(f["t"]) > float(f["life"]):
			continue
		f["t"] = float(f["t"]) + dt
		var k: float = clampf(float(f["t"]) / float(f["life"]), 0.0, 1.0)
		var node: Node3D = f["node"]
		if k >= 1.0:
			node.visible = false
			continue
		var sz: float = float(f["size"])
		(f["star"] as Node3D).scale = Vector3.ONE * sz * (0.5 + k * 1.4)
		var sm: StandardMaterial3D = f["sm"]
		sm.albedo_color.a = (1.0 - k) * 0.95
		var rsc: float = sz * (0.4 + k * 2.4)
		(f["ring"] as Node3D).scale = Vector3(rsc, 0.04, rsc)
		var rm: StandardMaterial3D = f["rm"]
		rm.albedo_color.a = (1.0 - k) * 0.85
	for pp2 in pop_pool:
		var q: Dictionary = pp2
		var lb: Label3D = q["l"]
		if not lb.visible:
			continue
		q["t"] = float(q["t"]) + dt
		var kq: float = float(q["t"])
		if kq >= 1.0:
			lb.visible = false
			continue
		lb.position = Vector3(float(q["x"]), float(q["y"]) + kq * 1.6, float(q["z"]))
		lb.modulate.a = 1.0 if kq < 0.6 else (1.0 - kq) / 0.4
	var cp: Vector3 = cam.position.lerp(cam_pos_t, minf(1.0, dt * 1.6))
	cam_look = cam_look.lerp(cam_look_t, minf(1.0, dt * 1.6))
	cam.position = cp
	cam.look_at(cam_look, Vector3.UP)
	if phase == "title":
		_banner("TOYBOX BEAT MACHINE\nHop-stomp the glowing pads on the beat. Lock all four rows!\nPress SPACE / ENTER to start")
	elif phase == "play" and phase_t > 2.6 and hud_banner.text.begins_with("ROUND "):
		_banner("")

func _exit_tree() -> void:
	for p in voices:
		if is_instance_valid(p):
			var ap: AudioStreamPlayer = p
			ap.stop()
			ap.stream = null
	if bark_player != null and is_instance_valid(bark_player):
		bark_player.stop()
		bark_player.stream = null
	# give the audio thread a moment to drop its playbacks so no stream stays referenced at exit
	OS.delay_msec(120)
	voices.clear()
	streams.clear()
	for k in templates.keys():
		var t: Variant = templates[k]
		if t != null and is_instance_valid(t):
			var tn: Node = t
			if tn.get_parent() == null:
				tn.free()
	templates.clear()
	gltf_docs.clear()
	gltf_states.clear()
	pads.clear()
	pls.clear()
	dice.clear()
	dice_ring.clear()
	decor.clear()
	fx_pool.clear()
	pop_pool.clear()
	cf_pool.clear()
	target.clear()
	built.clear()
	built_at.clear()
	penguin = null
	cannon = null
	wheel = null
	podium = null
	wheel_spinner = null
