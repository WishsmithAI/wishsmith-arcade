# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Reef Explorer Sub (submarine_sonar_duo), Godot 4 target.
## P1 pilots the sub (WASD + Space boost). P2 aims the sonar cone (Arrows) and pings (Enter).
## The sub is a CharacterBody3D moving in water (no gravity, gentle buoyancy drift) above a
## StaticBody3D seabed whose top surface sits at y = 0. Water is drawn with fog + a translucent surface.

const RECIPE_JSON: String = "{\"id\":\"submarine_sonar_duo\",\"title\":\"Reef Explorer Sub\",\"genre\":\"submarine_sonar_duo\",\"theme\":{\"sky\":\"#0e7490\",\"ground\":\"#fcd34d\",\"accent\":\"#fb7185\"},\"params\":{\"world_h\":20,\"world_len\":240,\"zone_len\":80,\"sub_radius\":0.95,\"sub_speed\":7.5,\"sub_accel\":3.4,\"boost_mult\":1.9,\"boost_drain\":2.2,\"oxygen_max\":90,\"oxygen_drain\":[0.95,1.15,1.35],\"friend_drain_cut\":0.06,\"friend_drain_cut_max\":0.3,\"bump_oxygen\":3,\"bump_speed\":4,\"ping_range\":22,\"ping_half_deg\":34,\"ping_cooldown\":1.5,\"ping_duration\":0.8,\"aim_turn_rate\":7,\"reveal_seconds\":[8,7,5.5],\"lamp_radius\":[6,5.5,4.5],\"pearl_radius\":1.5,\"pearl_points\":100,\"creature_points\":250,\"chest_points\":400,\"chest_range\":9,\"chest_pearls\":2,\"chest_oxygen\":10,\"vent_oxygen\":22,\"vent_cooldown\":14,\"vent_radius\":2.4,\"vent_height\":9,\"zone_clear_oxygen\":20,\"zone_clear_points\":500,\"win_oxygen_points\":10,\"combo_window\":7,\"combo_max\":5,\"hit_decay\":5,\"shy_radius\":[7,8,9],\"shy_speed\":[4,5,6],\"friend_speed\":8,\"quotas\":[6,8,10],\"zone_names\":[\"Sunny Shallows\",\"Kelp Canyon\",\"Deep Trench\"],\"need\":{\"clownfish\":1,\"seahorse\":1,\"crab\":1,\"dolphin\":2,\"whale\":2},\"pearls\":[[14,4],[17,11],[26,9],[28,3],[37,12],[48,6],[50,15],[60,10],[84,6],[93,8],[96,15],[106,5],[118,15],[128,4],[139,8],[141,15],[152,6],[164,6],[175,15],[176,4],[187,8],[197,16],[198,5],[209,6],[209,15],[220,9],[232,15]],\"chests\":[16,59,95,138,186,208],\"creatures\":[[\"clownfish\",24,8],[\"clownfish\",47,9],[\"seahorse\",60,12],[\"crab\",128,0],[\"seahorse\",118,9],[\"clownfish\",150,10],[\"dolphin\",176,8],[\"whale\",209,10],[\"crab\",233,0]],\"vents\":[26,48,108,150,177,218],\"pillars\":[[10,3,6],[32,4,8],[54,3,7],[101,4,9],[123,5,10],[145,4,11],[170,4,10],[192,5,12],[214,4,13]],\"overhangs\":[[21,5,15],[43,5,14],[65,6,14],[90,5,14],[112,6,13],[134,5,12],[181,6,13],[203,5,11],[225,6,12]]}}"

class Ent:
	var kind: String = ""
	var x: float = 0.0
	var y: float = 0.0
	var z: float = 0.0
	var hx: float = 0.0
	var hy: float = 0.0
	var vx: float = 0.0
	var vy: float = 0.0
	var state: String = "shy"
	var hits: int = 0
	var hit_t: float = 0.0
	var reveal: float = 0.0
	var got: bool = false
	var open: bool = false
	var cd: float = 0.0
	var ph: float = 0.0
	var r: float = 0.5
	var face: float = 1.0
	var yaw: float = 0.0
	var size: float = 1.0
	var has_tgt: bool = false
	var tgt: Vector2 = Vector2.ZERO
	var node: Node3D = null
	var wrap: Node3D = null
	var meshes: Array = []
	var anim: AnimationPlayer = null
	var idle_clip: String = ""
	var act_clip: String = ""
	var op: float = -1.0
	var halo: MeshInstance3D = null
	var halo_mat: StandardMaterial3D = null
	var pmat: StandardMaterial3D = null

const ASSET_IDS: Dictionary = {
	"sub": "vehicle_submarine_yellow", "diver": "human_diver_reef", "clownfish": "animal_clownfish",
	"seahorse": "animal_seahorse", "crab": "animal_crab_reef", "dolphin": "animal_dolphin",
	"whale": "animal_whale_baby", "chest": "anim_party_treasure_chest"
}
const ASSET_SIZE: Dictionary = {
	"sub": 3.3, "diver": 2.4, "clownfish": 1.2, "seahorse": 1.6, "crab": 1.3, "dolphin": 2.6, "whale": 3.2, "chest": 1.7
}
const ASSET_ROT: Dictionary = {
	"sub": Vector3(0.0, PI, 0.0), "seahorse": Vector3(0.0, 0.0, PI / 2.0), "crab": Vector3(-PI / 2.0, 0.0, 0.0), "dolphin": Vector3(0.0, 0.0, -PI / 2.0)
}
const ASSET_CLIPS: Dictionary = {
	"sub": ["idle"], "diver": ["swim", "idle"], "clownfish": ["swim", "idle"], "seahorse": ["bob", "idle"],
	"crab": ["scuttle", "idle"], "dolphin": ["swim", "idle"], "whale": ["swim", "idle"], "chest": ["idle"]
}

var P: Dictionary = {}
var TH: Dictionary = {}
var H: float = 20.0
var ZL: float = 80.0
var XEND: float = 240.0
var HALF: float = 0.59
var RSUB: float = 0.95

# game state
var phase: String = "play"
var t: float = 0.0
var score: int = 0
var combo: int = 0
var combo_t: float = 0.0
var oxy: float = 90.0
var got: Array = [0, 0, 0]
var gate: Array = [false, false, false]
var friends: int = 0
var chests_open: int = 0
var calmed: int = 0
var pings: int = 0
var pearls_total: int = 0
var best: int = 0
var zone: int = 0
var ai_on: bool = true
var ai_role: String = "BOTH"
var ai_manual: bool = false
var hint_text: String = ""
var hint_t: float = 0.0
var ping_cd: float = 0.0
var ping_on: bool = false
var ping_t: float = 0.0
var ping_a: float = 0.0
var ping_hit: Array = []
var shake: float = 0.0
var end_t: float = 0.0
var bump_cd: float = 0.0
var explore_dir: float = 1.0
var last_ai_ping: float = 0.0
var aim: float = 0.0
var sub_face: float = 1.0
var sub_boost: bool = false
var seen_p1: bool = false
var seen_p2: bool = false
var last_h1: float = -99.0
var last_h2: float = -99.0
var p1x: float = 0.0
var p1y: float = 0.0
var p1b: bool = false
var p2x: float = 0.0
var p2y: float = 0.0
var p2f: bool = false
var tab_prev: bool = false
var r_prev: bool = false
var hud_t: float = 0.0

# world
var boxes: Array = []
var pearls: Array = []
var chests: Array = []
var creatures: Array = []
var vents: Array = []
var all_ents: Array = []
var gates: Array = []
var kelp: Array = []
var sub_body: CharacterBody3D = null
var sub_ent: Ent = null
var diver_ent: Ent = null
var cam: Camera3D = null
var env: Environment = null
var sky_mat: ProceduralSkyMaterial = null
var key_light: DirectionalLight3D = null
var lamp: OmniLight3D = null
var sonar_root: Node3D = null
var aim_fill: MeshInstance3D = null
var ping_ring: MeshInstance3D = null
var ping_fill: MeshInstance3D = null
var ring_mat: StandardMaterial3D = null
var fill_mat: StandardMaterial3D = null
var amb_bubbles: CPUParticles3D = null
var zcols: Array = []
var fx_star: Array = []
var fx_ring: Array = []
var fx_smat: Array = []
var fx_rmat: Array = []
var fx_t: Array = []
var fx_life: Array = []
var fx_sc: Array = []
var fx_head: int = 0
var tex_glow: GradientTexture2D = null
var rng: RandomNumberGenerator = null
var pops: Array = []
var pop_head: int = 0

# hud
var hud_tl: Label = null
var hud_hint: Label = null
var hud_score: Label = null
var hud_sub: Label = null
var hud_end: Label = null

# audio / glb
var sfx_node: Node = null
var sfx_script: Resource = null
var sfx_life: float = 0.0
var bark_player: AudioStreamPlayer = null
var bark_at: Dictionary = {}
var _gltf_docs: Array = []
var _gltf_states: Array = []
var _gltf_cache: Dictionary = {}

func _pf(k: String) -> float:
	return float(P.get(k, 0.0))

func _pz(k: String, z: int) -> float:
	var a: Array = P.get(k, [0.0])
	if a.size() == 0:
		return 0.0
	return float(a[mini(z, a.size() - 1)])

func _zone_of(x: float) -> int:
	return clampi(int(floor(x / ZL)), 0, 2)

func _col(hex: String) -> Color:
	return Color.html(hex)

# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {})
	TH = root_d.get("theme", {})
	H = _pf("world_h")
	ZL = _pf("zone_len")
	XEND = _pf("world_len")
	RSUB = _pf("sub_radius")
	HALF = _pf("ping_half_deg") * PI / 180.0
	oxy = _pf("oxygen_max")
	rng = RandomNumberGenerator.new()
	rng.seed = 1234567
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)
	_make_textures()
	_setup_env()
	_build_world()
	_build_entities()
	_build_fx()
	_build_hud()
	for e in all_ents:
		_dress(e as Ent)
	_reset_game()

func _make_textures() -> void:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	tex_glow = GradientTexture2D.new()
	tex_glow.gradient = g
	tex_glow.fill = GradientTexture2D.FILL_RADIAL
	tex_glow.fill_from = Vector2(0.5, 0.5)
	tex_glow.fill_to = Vector2(1.0, 0.5)
	tex_glow.width = 64
	tex_glow.height = 64

func _mat(c: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m

func _glow_mat(c: Color, glow: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.no_depth_test = false
	m.disable_fog = true
	m.albedo_color = c
	if glow:
		m.albedo_texture = tex_glow
	return m

func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	parent.add_child(mi)
	return mi

func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new()
	s.radius = r
	s.height = r * 2.0
	s.radial_segments = 12
	s.rings = 6
	var mi: MeshInstance3D = _mi(s, _mat(c), pos, parent)
	mi.scale = sc
	return mi

func _box(size: Vector3, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	return _mi(b, _mat(c), pos, parent)

func _cyl(rt: float, rb: float, h: float, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var cy := CylinderMesh.new()
	cy.top_radius = rt
	cy.bottom_radius = rb
	cy.height = h
	cy.radial_segments = 9
	return _mi(cy, _mat(c), pos, parent)

func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var b: Node3D = null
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

func _box_shape(size: Vector3) -> BoxShape3D:
	var s := BoxShape3D.new()
	s.size = size
	return s

# a staged scene may already hold placeholder nodes with these names: replace them, never duplicate
func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm)
		remove_child(old)
		old.free()

func _setup_env() -> void:
	_clear_named("WorldEnvironment")
	_clear_named("Camera3D")
	_clear_named("Seabed")
	_clear_named("Submarine")
	zcols = [_col(String(TH.get("sky", "#0e7490"))), _col("#0b5d7c"), _col("#0a3252")]
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	env = Environment.new()
	var sky := Sky.new()
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = _col("#155e75")
	sky_mat.sky_horizon_color = zcols[0]
	sky_mat.ground_horizon_color = zcols[0]
	sky_mat.ground_bottom_color = _col("#082f49")
	sky.sky_material = sky_mat
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#7dd3fc")
	env.ambient_light_energy = 0.4
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.5
	env.fog_enabled = true
	env.fog_light_color = zcols[0]
	env.fog_density = 0.03
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = _col("#fff1d0")
	key_light.light_energy = 1.0
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 70.0
	add_child(key_light)
	key_light.rotation_degrees = Vector3(-55.0, 20.0, 0.0)
	var rim := DirectionalLight3D.new()
	rim.light_color = _col("#ffb48a")
	rim.light_energy = 0.8
	add_child(rim)
	rim.rotation_degrees = Vector3(-25.0, 200.0, 0.0)
	lamp = OmniLight3D.new()
	lamp.light_color = _col("#fff0c0")
	lamp.omni_range = 16.0
	lamp.light_energy = 2.0
	add_child(lamp)
	cam = Camera3D.new()
	cam.name = "Camera3D"
	cam.fov = 45.0
	cam.near = 0.5
	cam.far = 200.0
	cam.position = Vector3(15.0, 10.3, 24.0)
	add_child(cam)
	cam.look_at(Vector3(15.0, 9.6, 0.0), Vector3.UP)
	cam.current = true

func _build_world() -> void:
	# seabed: top surface at y = 0
	var fl: Node3D = _make_body("static", _box_shape(Vector3(280.0, 1.0, 40.0)), Vector3(120.0, -0.5, 0.0))
	fl.name = "Seabed"
	var fm := BoxMesh.new()
	fm.size = Vector3(280.0, 1.0, 40.0)
	_mi(fm, _mat(_col(String(TH.get("ground", "#fcd34d"))), 0.95), Vector3.ZERO, fl)
	# ceiling (the water surface), collider plus translucent sheet
	var ce: Node3D = _make_body("static", _box_shape(Vector3(280.0, 1.0, 40.0)), Vector3(120.0, H + 0.5, 0.0))
	ce.name = "Surface"
	var pm := PlaneMesh.new()
	pm.size = Vector2(320.0, 60.0)
	var wm: StandardMaterial3D = _glow_mat(Color(0.55, 0.94, 1.0, 0.2), false)
	wm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	_mi(pm, wm, Vector3(120.0, H - 0.01, 0.0), self)
	for i in range(46):
		var s: MeshInstance3D = _sph(1.0, _col("#fcd34d") if i % 3 != 0 else _col("#f6c443"), Vector3(1.5 + rng.randf() * 3.0, 0.25 + rng.randf() * 0.5, 1.0 + rng.randf() * 2.0), Vector3(rng.randf() * 250.0, -0.15, -9.0 + rng.randf() * 16.0), self)
		s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# coral pillars and overhangs
	for a in P.get("pillars", []):
		var arr: Array = a
		boxes.append([float(arr[0]) - float(arr[1]) / 2.0, float(arr[0]) + float(arr[1]) / 2.0, 0.0, float(arr[2]), 0])
	for a in P.get("overhangs", []):
		var arr2: Array = a
		boxes.append([float(arr2[0]) - float(arr2[1]) / 2.0, float(arr2[0]) + float(arr2[1]) / 2.0, float(arr2[2]), H, 1])
	var pal: Array = [
		[_col("#fb7185"), _col("#fda4af"), _col("#fdba74"), _col("#fcd34d")],
		[_col("#c084fc"), _col("#fb7185"), _col("#f9a8d4"), _col("#5eead4")],
		[_col("#38bdf8"), _col("#818cf8"), _col("#22d3ee"), _col("#f472b6")]]
	var bi: int = 0
	for bx in boxes:
		var b: Array = bx
		var x0: float = b[0]
		var x1: float = b[1]
		var y0: float = b[2]
		var y1: float = b[3]
		var over: bool = int(b[4]) == 1
		var w: float = x1 - x0
		var hh: float = y1 - y0
		var cx: float = (x0 + x1) / 2.0
		var cy: float = (y0 + y1) / 2.0
		var body: Node3D = _make_body("static", _box_shape(Vector3(w, hh, 6.0)), Vector3(cx, cy, 0.0))
		var zc: int = _zone_of(cx)
		var pcol: Array = pal[zc]
		var vis_h: float = hh + (3.0 if over else 0.0)
		var cm: MeshInstance3D = _cyl(w * (0.55 if over else 0.42), w * (0.38 if over else 0.55), vis_h, pcol[bi % 4], Vector3(0.0, 3.0 / 2.0 if over else 0.0, 0.0), body)
		cm.scale = Vector3(1.0, 1.0, 1.6)
		for i in range(5):
			var rr: float = 0.3 + rng.randf() * 0.45
			var sy: float = (hh / 2.0 - 0.2) if not over else (-hh / 2.0 + 0.2)
			_sph(rr, pcol[(bi + i + 1) % 4], Vector3.ONE, Vector3((rng.randf() - 0.5) * w * 0.9, sy + (rng.randf() - 0.5) * 1.2, 1.2 + rng.randf() * 1.4), body)
		bi += 1
	for i in range(80):
		var kh: float = 2.5 + rng.randf() * 5.0
		var fg: bool = i % 9 == 0
		var hgt: float = 1.6 if fg else kh
		var piv := Node3D.new()
		piv.position = Vector3(rng.randf() * 250.0, 0.0, (5.0 + rng.randf() * 4.0) if fg else (-2.0 - rng.randf() * 8.0))
		add_child(piv)
		var kc: MeshInstance3D = _cyl(0.06, 0.2, hgt, _col("#16a34a") if i % 2 == 1 else _col("#65a30d"), Vector3(0.0, hgt / 2.0, 0.0), piv)
		kc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		piv.set_meta("ph", rng.randf() * 6.0)
		kelp.append(piv)
	for i in range(36):
		var ms: MeshInstance3D = _sph(1.0, _col("#0f6a85") if i % 2 == 1 else _col("#0c5a74"), Vector3(5.0 + rng.randf() * 8.0, 3.0 + rng.randf() * 6.0, 4.0), Vector3(rng.randf() * 260.0, 0.0, -20.0 - rng.randf() * 12.0), self)
		ms.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# gates
	var acc: Color = _col(String(TH.get("accent", "#fb7185")))
	for z in range(3):
		var g := Node3D.new()
		g.position = Vector3(float(z + 1) * ZL, 0.0, 0.0)
		add_child(g)
		var qm := QuadMesh.new()
		qm.size = Vector2(12.0, H)
		var cmat: StandardMaterial3D = _glow_mat(Color(acc.r, acc.g, acc.b, 0.3), false)
		var cur: MeshInstance3D = _mi(qm, cmat, Vector3(0.0, H / 2.0, 0.0), g)
		cur.rotation.y = PI / 2.0
		var pmat: StandardMaterial3D = _mat(acc, 0.5)
		pmat.emission_enabled = true
		pmat.emission = acc
		pmat.emission_energy_multiplier = 0.6
		for dz in [-5.0, 5.0]:
			var pc: MeshInstance3D = _cyl(0.7, 0.9, H, acc, Vector3(0.0, H / 2.0, float(dz)), g)
			pc.material_override = pmat
		gates.append({"node": g, "cmat": cmat, "pmat": pmat})
	# ambient bubbles
	var bm := SphereMesh.new()
	bm.radius = 0.07
	bm.height = 0.14
	bm.radial_segments = 6
	bm.rings = 3
	bm.material = _glow_mat(Color(0.8, 0.98, 1.0, 0.45), false)
	amb_bubbles = _make_bubbles(bm, 140, 8.0, Vector3(26.0, 10.0, 5.0))
	amb_bubbles.position = Vector3(15.0, 10.0, -1.0)
	add_child(amb_bubbles)

func _make_bubbles(bm: Mesh, amount: int, life: float, ext: Vector3) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = amount
	p.lifetime = life
	p.local_coords = false
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	p.emission_box_extents = ext
	p.direction = Vector3(0.0, 1.0, 0.0)
	p.spread = 8.0
	p.gravity = Vector3.ZERO
	p.initial_velocity_min = 0.8
	p.initial_velocity_max = 1.8
	p.mesh = bm
	return p

# ------------------------------------------------------------------ entities
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	var nat: float = 1.7
	if kind == "chest":
		nat = 1.8
	elif kind == "sub":
		nat = 3.4
	elif kind == "dolphin":
		nat = 4.2
	if kind == "sub":
		_sph(1.0, _col("#facc15"), Vector3(1.45, 0.85, 0.85), Vector3.ZERO, g)
		_cyl(0.35, 0.42, 0.55, _col("#f59e0b"), Vector3(-0.1, 0.95, 0.0), g)
		_sph(0.3, _col("#67e8f9"), Vector3(1.0, 1.0, 0.6), Vector3(0.85, 0.2, 0.75), g)
		_box(Vector3(0.1, 1.2, 0.18), _col("#fb7185"), Vector3(-1.5, 0.0, 0.0), g)
		_box(Vector3(0.1, 0.18, 1.2), _col("#fb7185"), Vector3(-1.5, 0.0, 0.0), g)
	elif kind == "diver":
		var c := CapsuleMesh.new()
		c.radius = 0.28
		c.height = 1.5
		var cm: MeshInstance3D = _mi(c, _mat(_col("#0ea5e9")), Vector3.ZERO, g)
		cm.rotation.z = PI / 2.0
		_sph(0.3, _col("#fde68a"), Vector3.ONE, Vector3(0.85, 0.0, 0.0), g)
		_sph(0.2, _col("#67e8f9"), Vector3(1.0, 1.0, 0.7), Vector3(0.98, 0.05, 0.2), g)
		_box(Vector3(0.5, 0.08, 0.3), _col("#fb7185"), Vector3(-0.95, -0.1, 0.0), g)
	elif kind == "clownfish":
		_sph(0.5, _col("#fb923c"), Vector3(1.3, 0.85, 0.7), Vector3.ZERO, g)
		var tl: MeshInstance3D = _cyl(0.0, 0.3, 0.5, _col("#fb923c"), Vector3(-0.75, 0.0, 0.0), g)
		tl.rotation.z = PI / 2.0
		_box(Vector3(0.08, 0.9, 0.5), _col("#ffffff"), Vector3(0.1, 0.0, 0.0), g)
	elif kind == "seahorse":
		var c2 := CapsuleMesh.new()
		c2.radius = 0.2
		c2.height = 1.3
		_mi(c2, _mat(_col("#fde047")), Vector3.ZERO, g)
		_sph(0.26, _col("#fde047"), Vector3.ONE, Vector3(0.12, 0.7, 0.0), g)
		var sn: MeshInstance3D = _cyl(0.05, 0.08, 0.5, _col("#fde047"), Vector3(0.3, 0.7, 0.0), g)
		sn.rotation.z = -PI / 2.0
		_sph(0.18, _col("#fb923c"), Vector3.ONE, Vector3(-0.2, -0.65, 0.0), g)
	elif kind == "crab":
		_sph(0.5, _col("#ef4444"), Vector3(1.3, 0.6, 1.0), Vector3.ZERO, g)
		for s in [-1.0, 1.0]:
			_sph(0.2, _col("#f87171"), Vector3.ONE, Vector3(0.65, 0.1, float(s) * 0.5), g)
			_box(Vector3(0.6, 0.06, 0.06), _col("#dc2626"), Vector3(0.0, -0.1, float(s) * 0.7), g)
	elif kind == "dolphin":
		_sph(1.0, _col("#7dd3fc"), Vector3(1.7, 0.6, 0.6), Vector3.ZERO, g)
		var nose: MeshInstance3D = _cyl(0.0, 0.2, 0.9, _col("#7dd3fc"), Vector3(1.9, 0.0, 0.0), g)
		nose.rotation.z = -PI / 2.0
		_cyl(0.0, 0.3, 0.6, _col("#38bdf8"), Vector3(0.0, 0.7, 0.0), g)
		_box(Vector3(0.15, 0.2, 1.1), _col("#38bdf8"), Vector3(-1.9, 0.0, 0.0), g)
	elif kind == "whale":
		_sph(1.0, _col("#93c5fd"), Vector3(1.4, 0.9, 0.9), Vector3.ZERO, g)
		_sph(0.18, _col("#111827"), Vector3.ONE, Vector3(1.0, 0.25, 0.7), g)
		_box(Vector3(0.2, 0.2, 1.8), _col("#60a5fa"), Vector3(-1.9, 0.2, 0.0), g)
	elif kind == "chest":
		_box(Vector3(1.3, 0.7, 0.9), _col("#b45309"), Vector3(0.0, 0.35, 0.0), g)
		var lid: MeshInstance3D = _cyl(0.45, 0.45, 1.3, _col("#92400e"), Vector3(0.0, 0.7, 0.0), g)
		lid.rotation.z = PI / 2.0
		_box(Vector3(0.2, 0.3, 0.95), _col("#fcd34d"), Vector3(0.45, 0.75, 0.0), g)
	var sz: float = float(ASSET_SIZE.get(kind, 1.0))
	g.scale = Vector3.ONE * (sz / nat)
	if kind == "crab":
		g.position.y = 0.3 * sz / nat
	return g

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

func _new_ent(kind: String) -> Ent:
	var e := Ent.new()
	e.kind = kind
	e.size = float(ASSET_SIZE.get(kind, 1.0))
	e.node = Node3D.new()
	add_child(e.node)
	e.wrap = _fallback(kind)
	e.node.add_child(e.wrap)
	_collect_meshes(e.wrap, e.meshes)
	all_ents.append(e)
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
		var root: Node3D = n as Node3D
		var found: Array = []
		_collect_meshes(root, found)
		if found.size() == 0:
			# the glTF physics extension can swallow the mesh of a static body node: rebuild it from the parsed state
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
		var gm: GLTFMesh = metas[g.mesh]
		var im: ImporterMesh = gm.mesh
		if im == null:
			continue
		var mi := MeshInstance3D.new()
		mi.mesh = im.get_mesh()
		root.add_child(mi)

# imported physics bodies are decoration only here: keep them from blocking the sub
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
	var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = -(mn + mx) * 0.5
	wrap.scale = Vector3.ONE * k
	if e.kind == "crab" or e.kind == "chest":
		wrap.position.y = sz.y * k / 2.0
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap
	e.meshes = []
	_collect_meshes(wrap, e.meshes)
	e.op = -1.0
	e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"]))
		e.act_clip = _clip_for(e.anim, ["activate"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)

func _set_ghost(e: Ent, a: float) -> void:
	if absf(a - e.op) < 0.01:
		return
	e.op = a
	for m in e.meshes:
		(m as MeshInstance3D).transparency = clampf(1.0 - a, 0.0, 0.98)

func _build_entities() -> void:
	for a in P.get("pearls", []):
		var arr: Array = a
		var e := Ent.new()
		e.kind = "pearl"
		e.x = float(arr[0])
		e.y = float(arr[1])
		e.ph = rng.randf() * 6.0
		e.node = Node3D.new()
		e.node.position = Vector3(e.x, e.y, 0.0)
		add_child(e.node)
		var sm := SphereMesh.new()
		sm.radius = 0.42
		sm.height = 0.84
		e.pmat = _mat(_col("#fdf4ff"), 0.2)
		e.pmat.emission_enabled = true
		e.pmat.emission = _col("#c4b5fd")
		e.pmat.emission_energy_multiplier = 0.9
		var pmi: MeshInstance3D = _mi(sm, e.pmat, Vector3.ZERO, e.node)
		e.meshes = [pmi]
		var qm := QuadMesh.new()
		qm.size = Vector2(2.4, 2.4)
		e.halo_mat = _glow_mat(Color(0.91, 0.84, 1.0, 0.0), true)
		e.halo_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		e.halo = _mi(qm, e.halo_mat, Vector3.ZERO, e.node)
		pearls.append(e)
	for xv in P.get("chests", []):
		var c: Ent = _new_ent("chest")
		c.x = float(xv)
		c.y = 0.6
		c.node.position = Vector3(c.x, 0.0, 0.3)
		chests.append(c)
	for a in P.get("creatures", []):
		var arr3: Array = a
		var k: String = String(arr3[0])
		var cr: Ent = _new_ent(k)
		var crab: bool = k == "crab"
		cr.x = float(arr3[1])
		cr.y = 0.0 if crab else float(arr3[2])
		cr.hx = cr.x
		cr.hy = cr.y
		cr.ph = rng.randf() * 6.0
		cr.z = (rng.randf() - 0.5) * 2.0
		cr.r = 1.3 if k == "whale" else (1.1 if k == "dolphin" else 0.55)
		creatures.append(cr)
	for xv2 in P.get("vents", []):
		var v := Ent.new()
		v.kind = "vent"
		v.x = float(xv2)
		v.node = Node3D.new()
		v.node.position = Vector3(v.x, 0.0, 0.5)
		add_child(v.node)
		var cone: MeshInstance3D = _cyl(0.0, 0.7, 0.8, _col("#64748b"), Vector3(0.0, 0.4, 0.0), v.node)
		cone.scale = Vector3.ONE
		var bm := SphereMesh.new()
		bm.radius = 0.09
		bm.height = 0.18
		bm.radial_segments = 6
		bm.rings = 3
		bm.material = _glow_mat(Color(0.7, 0.98, 1.0, 0.7), false)
		var bp: CPUParticles3D = _make_bubbles(bm, 14, _pf("vent_height") / 2.0, Vector3(0.4, 0.2, 0.2))
		bp.position = Vector3(0.0, 0.8, 0.0)
		bp.initial_velocity_min = 3.0
		bp.initial_velocity_max = 4.5
		bp.spread = 3.0
		v.node.add_child(bp)
		vents.append(v)
	sub_ent = _new_ent("sub")
	diver_ent = _new_ent("diver")
	sub_body = _make_body("character", _sph_shape(RSUB), Vector3(4.0, 7.0, 0.0)) as CharacterBody3D
	sub_body.name = "Submarine"
	sub_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING

func _sph_shape(r: float) -> SphereShape3D:
	var s := SphereShape3D.new()
	s.radius = r
	return s

func _build_fx() -> void:
	for i in range(24):
		var sn := Node3D.new()
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), true)
		var q1 := QuadMesh.new()
		q1.size = Vector2(3.0, 3.0)
		_mi(q1, sm, Vector3.ZERO, sn)
		var q2 := QuadMesh.new()
		q2.size = Vector2(4.0, 0.14)
		_mi(q2, sm, Vector3.ZERO, sn)
		var q3 := QuadMesh.new()
		q3.size = Vector2(0.14, 4.0)
		_mi(q3, sm, Vector3.ZERO, sn)
		sn.visible = false
		add_child(sn)
		fx_star.append(sn)
		fx_smat.append(sm)
		var rm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), false)
		var ring: MeshInstance3D = _mi(_sector_mesh(0.8, 1.0, 0.0, TAU, 40), rm, Vector3.ZERO, self)
		ring.visible = false
		fx_ring.append(ring)
		fx_rmat.append(rm)
		fx_t.append(9.0)
		fx_life.append(1.0)
		fx_sc.append(1.0)
	sonar_root = Node3D.new()
	add_child(sonar_root)
	aim_fill = _mi(_sector_mesh(0.0, 1.0, -HALF, HALF, 12), _glow_mat(Color(0.4, 0.9, 0.95, 0.1), false), Vector3.ZERO, sonar_root)
	aim_fill.scale = Vector3.ONE * 7.0
	ring_mat = _glow_mat(Color(0.65, 0.95, 0.99, 1.0), false)
	ping_ring = _mi(_sector_mesh(0.9, 1.0, -HALF, HALF, 32), ring_mat, Vector3.ZERO, sonar_root)
	ping_ring.visible = false
	fill_mat = _glow_mat(Color(0.13, 0.83, 0.93, 0.2), false)
	ping_fill = _mi(_sector_mesh(0.0, 1.0, -HALF, HALF, 24), fill_mat, Vector3.ZERO, sonar_root)
	ping_fill.visible = false
	for i in range(10):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.font_size = 56
		lb.pixel_size = 0.012
		lb.outline_size = 12
		lb.visible = false
		add_child(lb)
		pops.append({"n": lb, "t": 9.0, "x": 0.0, "y": 0.0})

func _sector_mesh(r0: float, r1: float, a0: float, a1: float, segs: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(segs):
		var t0: float = a0 + (a1 - a0) * float(i) / float(segs)
		var t1: float = a0 + (a1 - a0) * float(i + 1) / float(segs)
		var p00 := Vector3(cos(t0) * r0, sin(t0) * r0, 0.0)
		var p01 := Vector3(cos(t0) * r1, sin(t0) * r1, 0.0)
		var p10 := Vector3(cos(t1) * r0, sin(t1) * r0, 0.0)
		var p11 := Vector3(cos(t1) * r1, sin(t1) * r1, 0.0)
		st.add_vertex(p00)
		st.add_vertex(p01)
		st.add_vertex(p11)
		st.add_vertex(p00)
		st.add_vertex(p11)
		st.add_vertex(p10)
	return st.commit()

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_tl = _label(cl, Vector2(10, 10), Vector2(250, 100), 15, HORIZONTAL_ALIGNMENT_LEFT)
	hud_hint = _label(cl, Vector2(280, 10), Vector2(720, 60), 18, HORIZONTAL_ALIGNMENT_CENTER)
	hud_score = _label(cl, Vector2(1020, 10), Vector2(250, 70), 15, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_sub = _label(cl, Vector2(1020, 90), Vector2(250, 90), 15, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_end = _label(cl, Vector2(340, 240), Vector2(600, 220), 26, HORIZONTAL_ALIGNMENT_CENTER)
	hud_end.visible = false
	var ctl: Label = _label(cl, Vector2(180, 690), Vector2(920, 24), 13, HORIZONTAL_ALIGNMENT_CENTER)
	ctl.text = "P1: W A S D swim, Space boost  |  P2: Arrows aim sonar, Enter ping  |  Tab AI buddy  |  R reset"

func _label(parent: Node, pos: Vector2, size: Vector2, fs: int, al: int) -> Label:
	var l := Label.new()
	l.position = pos
	l.size = size
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.93, 1.0, 1.0))
	l.add_theme_color_override("font_outline_color", Color(0.02, 0.12, 0.16))
	l.add_theme_constant_override("outline_size", 6)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(l)
	return l

# ------------------------------------------------------------------ audio helpers
func _sfx_release() -> void:
	if sfx_node == null:
		return
	sfx_node.set_process(false)
	var sp: Variant = sfx_node.get("_player")
	if sp is AudioStreamPlayer:
		(sp as AudioStreamPlayer).stop()
		(sp as AudioStreamPlayer).stream = null
	remove_child(sfx_node)
	sfx_node.free()
	sfx_node = null

func _sfx(kind: String) -> void:
	# no audio device in headless runs; the generator voice would also leak at engine exit there
	if DisplayServer.get_name() == "headless":
		return
	if sfx_node == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx_node = inst as Node
			add_child(sfx_node)
	sfx_life = 0.5
	if sfx_node != null and sfx_node.has_method("play_sfx"):
		var map: Dictionary = {"ping": "putt", "pearl": "coin", "calm": "jump", "chest": "victory", "bump": "bump", "vent": "bank", "zone": "stomp", "win": "victory", "lose": "bump", "low": "bank"}
		sfx_node.call("play_sfx", String(map.get(kind, "coin")))

func _voice(clip: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if bark_at.has(clip) and now - float(bark_at[clip]) < 4.0:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path) or bark_player == null:
		return
	var stream: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_at[clip] = now
	bark_player.stream = stream
	bark_player.play()

# ------------------------------------------------------------------ fx
func _burst(x: float, y: float, z: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_star.size()
	var i: int = fx_head
	var sn: Node3D = fx_star[i]
	var rg: MeshInstance3D = fx_ring[i]
	sn.position = Vector3(x, y, z + 0.5)
	rg.position = Vector3(x, y, z + 0.4)
	sn.visible = true
	rg.visible = true
	(fx_smat[i] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 1.0)
	(fx_rmat[i] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.9)
	fx_t[i] = 0.0
	fx_life[i] = 0.8
	fx_sc[i] = sc

func _upd_fx(dt: float) -> void:
	for i in range(fx_star.size()):
		var tt: float = float(fx_t[i])
		if tt >= float(fx_life[i]):
			continue
		tt += dt
		fx_t[i] = tt
		var k: float = minf(1.0, tt / float(fx_life[i]))
		var sc: float = float(fx_sc[i])
		var sn: Node3D = fx_star[i]
		var rg: MeshInstance3D = fx_ring[i]
		sn.scale = Vector3.ONE * sc * (0.6 + 2.2 * k)
		sn.rotation.z = k * 1.5
		rg.scale = Vector3.ONE * sc * (0.5 + 3.4 * k)
		var sm: StandardMaterial3D = fx_smat[i]
		var rm: StandardMaterial3D = fx_rmat[i]
		sm.albedo_color.a = 1.0 - k
		rm.albedo_color.a = (1.0 - k) * 0.9
		if k >= 1.0:
			sn.visible = false
			rg.visible = false

func _pop(txt: String, x: float, y: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pops.size()
	var d: Dictionary = pops[pop_head]
	var lb: Label3D = d["n"]
	lb.text = txt
	lb.modulate = c
	lb.visible = true
	d["t"] = 0.0
	d["x"] = x
	d["y"] = y

func _upd_pops(dt: float) -> void:
	for d in pops:
		var dd: Dictionary = d
		var tt: float = float(dd["t"])
		if tt > 1.2:
			continue
		tt += dt
		dd["t"] = tt
		var lb: Label3D = dd["n"]
		lb.position = Vector3(float(dd["x"]), float(dd["y"]) + tt * 1.6, 2.0)
		lb.modulate.a = maxf(0.0, 1.2 - tt)
		if tt > 1.2:
			lb.visible = false

func _set_hint(s: String, secs: float) -> void:
	hint_text = s
	hint_t = secs

# ------------------------------------------------------------------ gameplay
func _combo_mult() -> int:
	return mini(int(_pf("combo_max")), 1 + int(floor(float(combo) / 2.0)))

func _award(base: int, x: float, y: float, c: Color) -> void:
	var m: int = _combo_mult()
	score += base * m
	combo += 1
	combo_t = _pf("combo_window")
	_pop("+" + str(base * m) + (" x" + str(m) if m > 1 else ""), x, y + 0.8, c)
	var m2: int = _combo_mult()
	if m2 > m:
		_burst(sub_body.position.x, sub_body.position.y + 1.2, 0.5, _col("#fcd34d"), 2.2)
		_voice("guide_celebrate")
		_pop("COMBO x" + str(m2) + "!", sub_body.position.x, sub_body.position.y + 2.4, _col("#fcd34d"))

func _check_gate(z: int) -> void:
	var quotas: Array = P.get("quotas", [6, 8, 10])
	if not bool(gate[z]) and int(got[z]) >= int(quotas[z]):
		gate[z] = true
		score += int(_pf("zone_clear_points"))
		oxy = minf(_pf("oxygen_max"), oxy + _pf("zone_clear_oxygen"))
		_burst(float(z + 1) * ZL, 9.0, 0.0, _col("#5eead4"), 4.0)
		_sfx("zone")
		_voice("guide_party_start")
		_set_hint("Exit grotto open! Swim to the far right to finish!" if z == 2 else "Gate open! Swim on to the next reef zone ->", 5.0)
		_pop("GATE OPEN +" + str(int(_pf("zone_clear_points"))), sub_body.position.x, sub_body.position.y + 2.5, _col("#5eead4"))

func _gain_pearl(n: int, z: int) -> void:
	got[z] = int(got[z]) + n
	pearls_total += n
	_check_gate(z)

func _open_chest(c: Ent) -> void:
	c.open = true
	chests_open += 1
	oxy = minf(_pf("oxygen_max"), oxy + _pf("chest_oxygen"))
	_award(int(_pf("chest_points")), c.x, c.y + 1.0, _col("#fcd34d"))
	_gain_pearl(int(_pf("chest_pearls")), _zone_of(c.x))
	_burst(c.x, c.y + 0.8, 0.5, _col("#fcd34d"), 3.0)
	_sfx("chest")
	_voice("guide_celebrate")
	_set_hint("Chest opened! +" + str(int(_pf("chest_pearls"))) + " pearls and fresh air!", 3.0)
	if c.anim != null and c.act_clip != "":
		c.anim.play(c.act_clip)

func _calm(c: Ent) -> void:
	c.state = "friend"
	friends += 1
	calmed += 1
	_award(int(_pf("creature_points")), c.x, c.y + 1.0, _col("#fb7185"))
	_burst(c.x, c.y, 0.5, _col("#fb7185"), 2.4)
	_sfx("calm")
	_voice("guide_follow")
	_set_hint("New friend! Follow it - it knows where the pearls are!", 3.5)

func _on_ping_hit(kind: String, o: Ent) -> void:
	var z: int = _zone_of(sub_body.position.x)
	var rv: float = _pz("reveal_seconds", z)
	if kind == "pearl":
		o.reveal = rv
		_burst(o.x, o.y, 0.5, _col("#c4b5fd"), 0.9)
	elif kind == "chest":
		o.reveal = rv
		if not o.open:
			if Vector2(o.x - sub_body.position.x, o.y - sub_body.position.y).length() <= _pf("chest_range"):
				_open_chest(o)
			else:
				_burst(o.x, o.y + 0.6, 0.5, _col("#67e8f9"), 1.2)
				_set_hint("Chest is sealed - bring the sub within " + str(int(_pf("chest_range"))) + "m and ping it!", 2.5)
	else:
		o.reveal = rv
		if o.state != "shy":
			return
		o.hits += 1
		o.hit_t = _pf("hit_decay")
		_burst(o.x, o.y, 0.5, _col("#67e8f9"), 1.2)
		var need: Dictionary = P.get("need", {})
		var nd: int = int(need.get(o.kind, 1))
		_pop(str(o.hits) + "/" + str(nd), o.x, o.y + 1.0, _col("#a5f3fc"))
		if o.hits >= nd:
			_calm(o)

func _ang_diff(a: float, b: float) -> float:
	var d: float = a - b
	while d > PI:
		d -= TAU
	while d < -PI:
		d += TAU
	return absf(d)

func _start_ping() -> void:
	ping_cd = _pf("ping_cooldown")
	pings += 1
	ping_on = true
	ping_t = 0.0
	ping_a = aim
	ping_hit = []
	_sfx("ping")
	_burst(sub_body.position.x + cos(aim) * 1.2, sub_body.position.y + sin(aim) * 1.2, 1.0, _col("#67e8f9"), 1.0)

func _ping_test(kind: String, o: Ent, rr: float) -> void:
	if ping_hit.has(o):
		return
	var dx: float = o.x - sub_body.position.x
	var dy: float = o.y - sub_body.position.y
	var d: float = sqrt(dx * dx + dy * dy)
	if d <= rr and (d < 1.5 or _ang_diff(atan2(dy, dx), ping_a) <= HALF):
		ping_hit.append(o)
		_on_ping_hit(kind, o)

func _upd_ping(dt: float) -> void:
	ping_cd = maxf(0.0, ping_cd - dt)
	if not ping_on:
		ping_ring.visible = false
		ping_fill.visible = false
		return
	ping_t += dt
	var k: float = minf(1.0, ping_t / _pf("ping_duration"))
	var rr: float = _pf("ping_range") * (1.0 - (1.0 - k) * (1.0 - k))
	for p in pearls:
		if not (p as Ent).got:
			_ping_test("pearl", p as Ent, rr)
	for c in chests:
		_ping_test("chest", c as Ent, rr)
	for cr in creatures:
		_ping_test("creature", cr as Ent, rr)
	ping_ring.visible = true
	ping_fill.visible = true
	ping_ring.scale = Vector3.ONE * maxf(0.1, rr)
	ping_fill.scale = Vector3.ONE * maxf(0.1, rr)
	ping_ring.rotation.z = ping_a
	ping_fill.rotation.z = ping_a
	ring_mat.albedo_color.a = 1.0 - k * 0.8
	fill_mat.albedo_color.a = 0.22 * (1.0 - k)
	if k >= 1.0:
		ping_on = false

# circle versus world boxes for non-physics creatures
func _collide_ent(o: Ent, r: float) -> void:
	if o.x < 1.2:
		o.x = 1.2
		o.vx = maxf(o.vx, 0.0)
	if o.y < r:
		o.y = r
		o.vy = maxf(o.vy, 0.0)
	if o.y > H - r:
		o.y = H - r
		o.vy = minf(o.vy, 0.0)
	for bx in boxes:
		var b: Array = bx
		var bx0: float = b[0]
		var bx1: float = b[1]
		var by0: float = b[2]
		var by1: float = b[3]
		var cx: float = clampf(o.x, bx0, bx1)
		var cy: float = clampf(o.y, by0, by1)
		var dx: float = o.x - cx
		var dy: float = o.y - cy
		var d2: float = dx * dx + dy * dy
		if d2 >= r * r:
			continue
		var nx: float = 0.0
		var ny: float = 0.0
		var pen: float = 0.0
		if d2 > 0.000001:
			var d: float = sqrt(d2)
			nx = dx / d
			ny = dy / d
			pen = r - d
		else:
			var l: float = o.x - bx0
			var rr: float = bx1 - o.x
			var tp: float = by1 - o.y
			var bt: float = o.y - by0
			var m: float = minf(minf(l, rr), minf(tp, bt))
			if m == l:
				nx = -1.0
			elif m == rr:
				nx = 1.0
			elif m == tp:
				ny = 1.0
			else:
				ny = -1.0
			pen = m + r
		o.x += nx * pen
		o.y += ny * pen
		var vn: float = o.vx * nx + o.vy * ny
		if vn < 0.0:
			o.vx -= vn * nx
			o.vy -= vn * ny

func _gate_limit() -> float:
	for z in range(3):
		if not bool(gate[z]):
			return float(z + 1) * ZL - RSUB - 0.3
	return XEND + 6.0

func _corridor(x0: float, x1: float, rad: float) -> Vector2:
	var lo: float = rad
	var hi: float = H - rad
	for bx in boxes:
		var b: Array = bx
		if float(b[1]) > x0 and float(b[0]) < x1:
			if int(b[4]) == 0:
				lo = maxf(lo, float(b[3]) + rad + 0.3)
			else:
				hi = minf(hi, float(b[2]) - rad - 0.3)
	return Vector2(lo, hi)

func _steer_vec(x: float, y: float, tx: float, ty: float, rad: float) -> Vector2:
	var dir: float = 1.0 if tx >= x else -1.0
	var lk: float = minf(4.0, absf(tx - x))
	var c: Vector2 = _corridor(x - rad, x + rad + lk, rad) if dir > 0.0 else _corridor(x - rad - lk, x + rad, rad)
	var ty2: float = (c.x + c.y) / 2.0 if c.x > c.y else clampf(ty, c.x, c.y)
	var my: float = clampf((ty2 - y) * 1.3, -1.0, 1.0)
	var mx: float = 0.0
	if absf(tx - x) >= 0.5:
		mx = dir * (1.0 if absf(y - ty2) < 1.6 else 0.12)
	return Vector2(mx, my)

func _ai_role_now() -> String:
	if not seen_p1 and not seen_p2:
		return "BOTH"
	if seen_p2 and not seen_p1:
		return "P1"
	return "P2"

# returns (mx, my, boost 0/1)
func _ai_pilot() -> Vector3:
	var sx: float = sub_body.position.x
	var sy: float = sub_body.position.y
	var z: int = _zone_of(sx)
	var tx: float = 0.0
	var ty: float = 0.0
	var have: bool = false
	var bd: float = 1e9
	var lamp_r: float = _pz("lamp_radius", z)
	for pe in pearls:
		var p: Ent = pe
		if p.got or _zone_of(p.x) != z:
			continue
		var d: float = Vector2(p.x - sx, p.y - sy).length()
		if (p.reveal > 0.6 or d < lamp_r) and d < bd:
			bd = d
			tx = p.x
			ty = p.y
			have = true
	for ce in chests:
		var c: Ent = ce
		if c.open or c.reveal <= 0.6 or _zone_of(c.x) != z:
			continue
		var d2: float = Vector2(c.x - sx, c.y - sy).length()
		if d2 < 40.0 and d2 - 6.0 < bd:
			bd = d2 - 6.0
			tx = c.x
			ty = c.y + 2.2
			have = true
	for fe in creatures:
		var f: Ent = fe
		if f.state == "friend" and f.has_tgt and Vector2(f.x - sx, f.y - sy).length() < 40.0 and bd > 12.0:
			tx = f.tgt.x
			ty = f.tgt.y
			bd = 12.0
			have = true
	if bool(gate[z]):
		tx = float(z + 1) * ZL + 3.0
		ty = 9.0
	elif not have:
		var lo: float = float(z) * ZL + 8.0
		var hi: float = float(z + 1) * ZL - 6.0
		if sx > hi:
			explore_dir = -1.0
		elif sx < lo:
			explore_dir = 1.0
		tx = sx + 12.0 * explore_dir
		ty = 8.0 + 5.0 * sin(t * 0.45)
	var v: Vector2 = _steer_vec(sx, sy, tx, ty, RSUB)
	var far: bool = absf(tx - sx) > 18.0 and oxy > 45.0
	return Vector3(v.x, v.y, 1.0 if far else 0.0)

# returns (angle, fire 0/1)
func _ai_sonar() -> Vector2:
	var sx: float = sub_body.position.x
	var sy: float = sub_body.position.y
	var bd: float = 1e9
	var bx: float = 0.0
	var by: float = 0.0
	var have: bool = false
	var rng_max: float = _pf("ping_range") - 2.0
	for pe in pearls:
		var p: Ent = pe
		if not p.got and p.reveal < 1.5:
			var d: float = Vector2(p.x - sx, p.y - sy).length()
			if d < rng_max and d < bd:
				bd = d
				bx = p.x
				by = p.y
				have = true
	for ce in chests:
		var c: Ent = ce
		if c.open:
			continue
		var d2: float = Vector2(c.x - sx, c.y - sy).length()
		var w: float = 0.1 if d2 <= _pf("chest_range") else (1.0 if c.reveal < 1.5 else 4.0)
		if d2 < rng_max and d2 * w < bd:
			bd = d2 * w
			bx = c.x
			by = c.y
			have = true
	for fe in creatures:
		var f: Ent = fe
		if f.state != "friend":
			var d3: float = Vector2(f.x - sx, f.y - sy).length()
			if d3 < rng_max and d3 < bd:
				bd = d3
				bx = f.x
				by = f.y
				have = true
	var ang: float = 0.0
	var fire: bool = false
	if have:
		ang = atan2(by - sy, bx - sx)
		fire = ping_cd <= 0.0 and _ang_diff(ang, aim) < HALF * 0.55
	else:
		ang = (0.0 if sub_face > 0.0 else PI) + sin(t * 1.3) * 0.75
		fire = ping_cd <= 0.0 and t - last_ai_ping > 2.2
	if fire:
		last_ai_ping = t
	return Vector2(ang, 1.0 if fire else 0.0)

# ------------------------------------------------------------------ input
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	p1x = (1.0 if r else 0.0) - (1.0 if l else 0.0)
	p1y = (1.0 if u else 0.0) - (1.0 if dn else 0.0)
	p1b = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter) or (Input.is_action_pressed("ui_accept") and not enter)
	p2x = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	p2y = (1.0 if Input.is_key_pressed(KEY_UP) else 0.0) - (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0)
	p2f = enter
	for dev in Input.get_connected_joypads():
		var di: int = int(dev)
		var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X)
		var ay: float = -Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.18:
			ax = 0.0
		if absf(ay) < 0.18:
			ay = 0.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_UP):
			ay += 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_DOWN):
			ay -= 1.0
		var a_btn: bool = Input.is_joy_button_pressed(di, JOY_BUTTON_A)
		if di % 2 == 0:
			p1x = clampf(p1x + ax, -1.0, 1.0)
			p1y = clampf(p1y + ay, -1.0, 1.0)
			p1b = p1b or a_btn
		else:
			p2x = clampf(p2x + ax, -1.0, 1.0)
			p2y = clampf(p2y + ay, -1.0, 1.0)
			p2f = p2f or a_btn
	if p1x != 0.0 or p1y != 0.0 or p1b:
		seen_p1 = true
		last_h1 = t
	if p2x != 0.0 or p2y != 0.0 or p2f:
		seen_p2 = true
		last_h2 = t
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		ai_manual = true
		if ai_on:
			ai_role = _ai_role_now()
		_set_hint("AI buddy " + ("ON (plays " + ai_role + ")" if ai_on else "off"), 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_reset_game()
	r_prev = r_now
	if phase != "play" and end_t > 1.2 and (enter or Input.is_key_pressed(KEY_SPACE)):
		_reset_game()

# ------------------------------------------------------------------ game flow
func _reset_game() -> void:
	phase = "play"
	t = 0.0
	score = 0
	combo = 0
	combo_t = 0.0
	oxy = _pf("oxygen_max")
	got = [0, 0, 0]
	gate = [false, false, false]
	friends = 0
	chests_open = 0
	calmed = 0
	pings = 0
	pearls_total = 0
	zone = 0
	hint_text = ""
	hint_t = 0.0
	ping_cd = 0.0
	ping_on = false
	end_t = 0.0
	bump_cd = 0.0
	explore_dir = 1.0
	aim = 0.0
	last_ai_ping = 0.0
	sub_face = 1.0
	sub_boost = false
	last_h1 = -99.0
	last_h2 = -99.0
	sub_body.position = Vector3(4.0, 7.0, 0.0)
	sub_body.velocity = Vector3.ZERO
	for pe in pearls:
		var p: Ent = pe
		p.got = false
		p.reveal = 0.0
		p.node.visible = true
	for ce in chests:
		var c: Ent = ce
		c.open = false
		c.reveal = 0.0
		if c.anim != null and c.idle_clip != "":
			c.anim.play(c.idle_clip)
	for fe in creatures:
		var f: Ent = fe
		f.state = "shy"
		f.hits = 0
		f.x = f.hx
		f.y = f.hy
		f.vx = 0.0
		f.vy = 0.0
		f.reveal = 0.0
		f.has_tgt = false
	for ve in vents:
		(ve as Ent).cd = 0.0
	if hud_end != null:
		hud_end.visible = false
	_voice("guide_coop_join")
	_set_hint("P1 swims (WASD, Space = boost). P2 aims sonar (Arrows) and pings (Enter)!", 6.0)

func _end_game(win: bool) -> void:
	phase = "win" if win else "lose"
	end_t = 0.0
	if win:
		score += int(round(oxy * _pf("win_oxygen_points")))
		_sfx("win")
		_voice("guide_party_win")
		_burst(sub_body.position.x, sub_body.position.y, 1.0, _col("#fcd34d"), 5.0)
	else:
		_sfx("lose")
	best = maxi(best, score)
	hud_end.text = ("Reef Explored!" if win else "Out of Air!") + "\nScore " + str(score) + "  Best " + str(best) + "\nPearls " + str(pearls_total) + "  Friends " + str(friends) + "  Chests " + str(chests_open) + "\nPress R to retry (or Enter / Space)"
	hud_end.visible = true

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
	if phase != "play":
		end_t += dt
		return
	if not ai_manual:
		ai_on = not (seen_p1 and seen_p2)
		ai_role = _ai_role_now()
	var q1x: float = p1x
	var q1y: float = p1y
	var q1b: bool = p1b
	var q2x: float = p2x
	var q2y: float = p2y
	var q2f: bool = p2f
	var use_ang: bool = false
	var ang_t: float = 0.0
	if ai_on:
		if ai_role != "P1":
			var sa: Vector2 = _ai_sonar()
			if t - last_h2 > 1.2:
				use_ang = true
				ang_t = sa.x
				q2x = 0.0
				q2y = 0.0
				q2f = sa.y > 0.5
		if ai_role != "P2" and t - last_h1 > 1.2:
			var pv: Vector3 = _ai_pilot()
			q1x = pv.x
			q1y = pv.y
			q1b = pv.z > 0.5
	var sx: float = sub_body.position.x
	var z: int = _zone_of(sx)
	var zn: Array = P.get("zone_names", ["", "", ""])
	var quotas: Array = P.get("quotas", [6, 8, 10])
	if z != zone:
		zone = z
		_set_hint("Zone " + str(z + 1) + ": " + String(zn[z]) + " - " + str(int(quotas[z])) + " pearls to open the gate", 4.0)
		_sfx("zone")
		if z == 2:
			_voice("race_final_lap")
	# sub motion: buoyancy drift, no gravity
	var sp: float = _pf("sub_speed") * (_pf("boost_mult") if q1b else 1.0)
	var ix: float = q1x
	var iy: float = q1y
	var il: float = sqrt(ix * ix + iy * iy)
	if il > 1.0:
		ix /= il
		iy /= il
	var kk: float = 1.0 - exp(-_pf("sub_accel") * dt)
	var vel: Vector3 = sub_body.velocity
	vel.x += (ix * sp - vel.x) * kk
	vel.y += (iy * sp + sin(t * 1.7) * 0.5 - vel.y) * kk
	vel.z = 0.0
	sub_body.velocity = vel
	sub_boost = q1b and (ix != 0.0 or iy != 0.0)
	var before: Vector3 = vel
	sub_body.move_and_slide()
	var sp3: Vector3 = sub_body.position
	sp3.z = 0.0
	var lim: float = _gate_limit()
	var imp: float = 0.0
	if sp3.x > lim:
		sp3.x = lim
		sub_body.velocity.x = minf(sub_body.velocity.x, 0.0)
		imp = maxf(imp, before.x)
	if sp3.x < 1.2:
		sp3.x = 1.2
		sub_body.velocity.x = maxf(sub_body.velocity.x, 0.0)
	sub_body.position = sp3
	for i in range(sub_body.get_slide_collision_count()):
		var col: KinematicCollision3D = sub_body.get_slide_collision(i)
		var n: Vector3 = col.get_normal()
		var im: float = maxf(0.0, -before.dot(n))
		if absf(n.y) > 0.98:
			im *= 0.3
		imp = maxf(imp, im)
	bump_cd = maxf(0.0, bump_cd - dt)
	if imp > _pf("bump_speed") and bump_cd <= 0.0:
		bump_cd = 0.8
		oxy -= _pf("bump_oxygen")
		shake = 0.3
		_sfx("bump")
		_burst(sp3.x, sp3.y, 0.5, Color(1, 1, 1), 1.0)
		_pop("-" + str(int(_pf("bump_oxygen"))) + " air", sp3.x, sp3.y + 1.4, _col("#fda4af"))
	if absf(sub_body.velocity.x) > 0.6:
		sub_face = 1.0 if sub_body.velocity.x > 0.0 else -1.0
	# sonar aim and ping
	var tx: float = q2x
	var ty: float = q2y
	if use_ang:
		tx = cos(ang_t)
		ty = sin(ang_t)
	if tx != 0.0 or ty != 0.0:
		var want: float = atan2(ty, tx)
		var d: float = want - aim
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		var st: float = _pf("aim_turn_rate") * dt
		aim += d if absf(d) < st else signf(d) * st
	if q2f and ping_cd <= 0.0:
		_start_ping()
	_upd_ping(dt)
	# pearls, chests, vents
	var lamp_r: float = _pz("lamp_radius", z)
	for pe in pearls:
		var p: Ent = pe
		if p.got:
			continue
		p.reveal = maxf(0.0, p.reveal - dt)
		var dd: float = Vector2(p.x - sp3.x, p.y - sp3.y).length()
		var lv: float = clampf(1.3 - dd / lamp_r, 0.0, 1.0) * 0.75
		var vis: float = maxf(minf(1.0, p.reveal), lv)
		p.pmat.emission_energy_multiplier = 0.3 + 1.2 * vis
		p.halo_mat.albedo_color.a = vis
		_set_ghost(p, 0.06 + 0.94 * vis)
		if dd < _pf("pearl_radius"):
			p.got = true
			p.node.visible = false
			_gain_pearl(1, _zone_of(p.x))
			_award(int(_pf("pearl_points")), p.x, p.y, _col("#e9d5ff"))
			_burst(p.x, p.y, 0.5, _col("#e9d5ff"), 1.6)
			_sfx("pearl")
	for ce in chests:
		var c: Ent = ce
		c.reveal = maxf(0.0, c.reveal - dt)
		var dc: float = Vector2(c.x - sp3.x, c.y - sp3.y).length()
		var lvc: float = clampf(1.3 - dc / lamp_r, 0.0, 1.0) * 0.75
		var visc: float = 1.0 if c.open else maxf(minf(1.0, c.reveal), lvc)
		_set_ghost(c, 0.25 + 0.75 * visc)
	for ve in vents:
		var v: Ent = ve
		v.cd = maxf(0.0, v.cd - dt)
		if v.cd <= 0.0 and absf(sp3.x - v.x) < _pf("vent_radius") and sp3.y < _pf("vent_height"):
			v.cd = _pf("vent_cooldown")
			oxy = minf(_pf("oxygen_max"), oxy + _pf("vent_oxygen"))
			_sfx("vent")
			_burst(v.x, sp3.y, 0.5, _col("#67e8f9"), 1.6)
			_pop("+" + str(int(_pf("vent_oxygen"))) + " air", v.x, sp3.y + 1.5, _col("#a5f3fc"))
	_upd_creatures(dt)
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	var cut: float = minf(_pf("friend_drain_cut_max"), float(friends) * _pf("friend_drain_cut"))
	oxy -= (_pz("oxygen_drain", z) * (1.0 - cut) + (_pf("boost_drain") if sub_boost else 0.0)) * dt
	if oxy <= 0.0:
		oxy = 0.0
		_end_game(false)
		return
	if bool(gate[2]) and sp3.x >= XEND:
		_end_game(true)

func _upd_creatures(dt: float) -> void:
	var sx: float = sub_body.position.x
	var sy: float = sub_body.position.y
	var z: int = _zone_of(sx)
	var claimed: Array = []
	var lamp_r: float = _pz("lamp_radius", z)
	for ce in creatures:
		var c: Ent = ce
		c.reveal = maxf(0.0, c.reveal - dt)
		c.hit_t = maxf(0.0, c.hit_t - dt)
		if c.hit_t <= 0.0:
			c.hits = 0
		var d: float = maxf(0.01, Vector2(c.x - sx, c.y - sy).length())
		var crab: bool = c.kind == "crab"
		var dx: float = 0.0
		var dy: float = 0.0
		var spd: float = 0.0
		if c.state == "shy":
			if d < _pz("shy_radius", z):
				dx = (c.x - sx) / d
				dy = 0.0 if crab else (c.y - sy) / d
				if crab:
					dx = 1.0 if dx >= 0.0 else -1.0
				spd = _pz("shy_speed", z)
			else:
				var hx: float = c.hx + sin(t * 0.5 + c.ph) * 2.0
				var hy: float = 0.0 if crab else c.hy + sin(t * 0.7 + c.ph)
				dx = hx - c.x
				dy = hy - c.y
				var l: float = sqrt(dx * dx + dy * dy)
				if l > 0.25:
					dx /= l
					dy /= l
					spd = minf(2.0, l * 1.5)
				else:
					dx = 0.0
					dy = 0.0
		else:
			var tg: Ent = null
			var bd: float = 1e9
			for pe in pearls:
				var p: Ent = pe
				if p.got or _zone_of(p.x) != z or claimed.has(p):
					continue
				var dd: float = Vector2(p.x - sx, p.y - sy).length()
				if dd < bd:
					bd = dd
					tg = p
			for qe in chests:
				var q: Ent = qe
				if q.open or _zone_of(q.x) != z or claimed.has(q):
					continue
				var dq: float = Vector2(q.x - sx, q.y - sy).length()
				if dq < bd:
					bd = dq
					tg = q
			if tg != null:
				claimed.append(tg)
				c.has_tgt = true
				c.tgt = Vector2(tg.x, tg.y + (1.6 if tg.kind == "chest" else 0.0))
			elif bool(gate[z]):
				c.has_tgt = true
				c.tgt = Vector2(float(z + 1) * ZL - 1.0, 9.0)
			else:
				c.has_tgt = false
			var gx: float = c.tgt.x if c.has_tgt else sx - 2.5 * sub_face
			var gy: float = c.tgt.y if c.has_tgt else sy + 1.8
			var away: float = Vector2(c.x - sx, c.y - sy).length()
			if away > 55.0:
				c.x = sx
				c.y = sy + 1.0
			if crab:
				var cgx: float = c.tgt.x if (c.has_tgt and c.tgt.y < 3.0) else sx
				dx = 0.0 if absf(cgx - c.x) < 0.6 else (1.0 if cgx > c.x else -1.0)
				spd = _pf("friend_speed") * 0.5
			elif away < 24.0 and Vector2(gx - c.x, gy - c.y).length() > 1.2:
				var v: Vector2 = _steer_vec(c.x, c.y, gx, gy, c.r)
				dx = v.x
				dy = v.y
				spd = _pf("friend_speed")
			elif away >= 24.0:
				var v2: Vector2 = _steer_vec(c.x, c.y, sx, sy, c.r)
				dx = v2.x
				dy = v2.y
				spd = _pf("friend_speed")
		var kk: float = minf(1.0, dt * 4.0)
		c.vx += (dx * spd - c.vx) * kk
		c.vy += (dy * spd - c.vy) * kk
		c.x += c.vx * dt
		c.y += c.vy * dt
		_collide_ent(c, c.r)
		if crab:
			c.y = 0.0
		if absf(c.vx) > 0.4:
			c.face = 1.0 if c.vx > 0.0 else -1.0
		var lv: float = clampf(1.3 - d / lamp_r, 0.0, 1.0) * 0.75
		_set_ghost(c, 1.0 if c.state == "friend" else 0.3 + 0.7 * maxf(minf(1.0, c.reveal), lv))

# ------------------------------------------------------------------ visuals
func _face(e: Ent, dirx: float, vy: float, dt: float, roll: float) -> void:
	var want: float = 0.0 if dirx > 0.0 else PI
	var d: float = want - e.yaw
	while d > PI:
		d -= TAU
	while d < -PI:
		d += TAU
	e.yaw += d * minf(1.0, dt * 8.0)
	e.node.rotation = Vector3(0.0, e.yaw, 0.0)
	e.node.rotate_object_local(Vector3(0.0, 0.0, 1.0), clampf(vy * 0.05, -0.5, 0.5) + roll)

func _visuals(dt: float) -> void:
	var sp: Vector3 = sub_body.position
	var vy: float = sub_body.velocity.y
	_face(sub_ent, sub_face, vy, dt, 0.0)
	sub_ent.node.position = Vector3(sp.x, sp.y + sin(t * 2.1) * 0.08, 0.0)
	var ax: float = cos(aim)
	var ay: float = sin(aim)
	var dxp: float = sp.x - sub_face * 2.4
	var dyp: float = sp.y + 1.5 + sin(t * 1.9) * 0.2
	var dp: Vector3 = diver_ent.node.position
	var kf: float = minf(1.0, dt * 4.0)
	diver_ent.node.position = Vector3(dp.x + (dxp - dp.x) * kf, dp.y + (dyp - dp.y) * kf, 0.6)
	_face(diver_ent, ax, 0.0, dt, ay * 0.5)
	lamp.position = Vector3(sp.x + sub_face * 1.8, sp.y + 0.5, 2.5)
	sonar_root.position = Vector3(sp.x, sp.y, 1.2)
	aim_fill.rotation.z = aim
	var am: StandardMaterial3D = aim_fill.material_override as StandardMaterial3D
	am.albedo_color.a = (0.13 + 0.04 * sin(t * 6.0)) if ping_cd <= 0.0 else 0.04
	for ce in creatures:
		var c: Ent = ce
		var crab: bool = c.kind == "crab"
		c.node.position = Vector3(c.x, c.y + (0.0 if crab else sin(t * 2.0 + c.ph) * 0.12), c.z)
		_face(c, c.face, c.vy, dt, (sin(t * 2.0 + c.ph) * 0.12) if c.kind == "seahorse" else 0.0)
		c.node.scale = Vector3.ONE * ((1.0 + 0.05 * sin(t * 6.0 + c.ph)) if c.state == "friend" else 1.0)
	for ce2 in chests:
		var ch: Ent = ce2
		ch.node.position = Vector3(ch.x, 0.0, 0.3)
	for pe in pearls:
		var p: Ent = pe
		p.node.position = Vector3(p.x, p.y + sin(t * 2.0 + p.ph) * 0.12, 0.0)
		p.node.rotation.y += dt
	for kn in kelp:
		var kp: Node3D = kn
		kp.rotation.z = sin(t * 0.9 + float(kp.get_meta("ph", 0.0))) * 0.12
	for i in range(gates.size()):
		var g: Dictionary = gates[i]
		var open: bool = bool(gate[i])
		var cm: StandardMaterial3D = g["cmat"]
		var tgt_a: float = 0.0 if open else 0.28 + 0.06 * sin(t * 3.0)
		cm.albedo_color.a += (tgt_a - cm.albedo_color.a) * minf(1.0, dt * 3.0)
		var pm: StandardMaterial3D = g["pmat"]
		pm.emission = _col("#5eead4") if open else _col(String(TH.get("accent", "#fb7185")))
		pm.emission_energy_multiplier = 0.5 + 0.3 * sin(t * 3.0 + float(i))
	# atmosphere by depth zone
	var f: float = clampf(sp.x / ZL, 0.0, 2.0)
	var a: int = int(floor(f))
	var b: int = mini(2, a + 1)
	var u: float = f - float(a)
	var cc: Color = (zcols[a] as Color).lerp(zcols[b] as Color, u)
	env.fog_light_color = cc
	env.fog_density = 0.026 + 0.008 * f
	sky_mat.sky_horizon_color = cc
	sky_mat.ground_horizon_color = cc
	# camera
	shake = maxf(0.0, shake - dt)
	var cx_t: float = clampf(sp.x + sub_face * 2.5, 15.0, XEND - 12.0)
	var cp: Vector3 = cam.position
	cp.x += (cx_t - cp.x) * minf(1.0, dt * 3.2)
	cp.y = 10.3 + (sp.y - 10.0) * 0.18 + (rng.randf_range(-0.2, 0.2) if shake > 0.0 else 0.0)
	cam.position = cp
	cam.look_at(Vector3(cp.x, 9.6, 0.0), Vector3.UP)
	amb_bubbles.position = Vector3(cp.x, 10.0, -1.0)
	key_light.position = Vector3(cp.x + 10.0, 22.0, 14.0)
	_upd_fx(dt)
	_upd_pops(dt)

func _update_hud(dt: float) -> void:
	hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1
	var z: int = zone
	var quotas: Array = P.get("quotas", [6, 8, 10])
	var zn: Array = P.get("zone_names", ["", "", ""])
	hud_tl.text = "REEF EXPLORER SUB\nZone " + str(z + 1) + ": " + String(zn[z]) + "\nPearls " + str(int(got[z])) + " / " + str(int(quotas[z])) + (" (gate open)" if bool(gate[z]) else "") + "\nFriends " + str(friends) + "  Chests " + str(chests_open)
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_combo_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nPearls total " + str(pearls_total)
	hud_sub.text = "AIR " + str(ceili(oxy)) + "\nSonar " + ("READY" if ping_cd <= 0.0 else "%.1fs" % ping_cd) + "\nAI buddy: " + ("ON (plays " + ai_role + ")" if ai_on else "off") + " [Tab]"
	var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		if oxy < 25.0:
			h = "Low air! Dive into a bubble vent or open a chest!"
		elif bool(gate[z]):
			h = "Gate is open - swim on to the right!"
		else:
			var tips: Array = ["P2: ping (Enter) to light up hidden pearls, P1: grab them!", "Calm shy sea friends with pings: they lead you to pearls.", "Chests open when pinged with the sub close by."]
			h = String(tips[int(floor(t / 8.0)) % 3])
	if phase != "play":
		h = "You explored the whole reef together!" if phase == "win" else "The air ran out - try again!"
	hud_hint.text = h

func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "zone": zone, "pearls": int(got[zone]), "pearls_total": pearls_total,
		"oxygen": oxy, "friends": friends, "chests_opened": chests_open, "pings": pings, "gates": gate.duplicate(),
		"p1": Vector2(sub_body.position.x, sub_body.position.y), "aim": aim, "ai": ai_on, "ai_role": ai_role}

func _exit_tree() -> void:
	if bark_player != null:
		bark_player.stop()
		bark_player.stream = null
	bark_player = null
	sfx_node = null
	sfx_script = null
	pearls.clear()
	chests.clear()
	creatures.clear()
	vents.clear()
	all_ents.clear()
	gates.clear()
	kelp.clear()
	boxes.clear()
	fx_star.clear()
	fx_ring.clear()
	fx_smat.clear()
	fx_rmat.clear()
	pops.clear()
	bark_at.clear()
	ping_hit.clear()
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	sub_ent = null
	diver_ent = null
	tex_glow = null
	ring_mat = null
	fill_mat = null
	sky_mat = null
	env = null
	rng = null
