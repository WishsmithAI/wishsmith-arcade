# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
extends Node3D
## Critter Brew Cauldron - Godot 4.4 target (mirrors the web target rules and numbers).
## P1 wizard (WASD + Space): grab reagent mushrooms, carry them to the cauldron, shoo gremlins.
## P2 gardener (Arrows + Enter): bounce wishing-well crystals, stir the brew, zap slime gremlins.

const CFG_JSON: String = "{\"id\":\"potion_alchemy_relay\",\"genre\":\"potion_alchemy_relay\",\"title\":\"Critter Brew Cauldron\",\"theme\":{\"sky\":\"#4c1d95\",\"ground\":\"#166534\",\"accent\":\"#f0abfc\"},\"params\":{\"lives\":5,\"comboWindow\":16,\"comboStep\":0.5,\"maxMult\":3,\"perItem\":40,\"freshMax\":60,\"coinValue\":15,\"coinLife\":10,\"zapScore\":25,\"roundBonus\":300,\"timeBonusPerSec\":5,\"sourPenalty\":20,\"sourFlush\":1.6,\"titleAuto\":3.5,\"briefTime\":2.4,\"clearTime\":3,\"speeds\":{\"p1\":7,\"p2\":7.4},\"arena\":{\"x\":9.6,\"z\":5.6},\"cauldron\":{\"x\":0,\"z\":-2.4,\"r\":1.15,\"dropR\":2.3,\"stirR\":2.7},\"well\":{\"x\":7.4,\"z\":1,\"useR\":2.4,\"cooldown\":2.2,\"flight\":0.9},\"patches\":[{\"x\":-7.4,\"z\":-3,\"kind\":0},{\"x\":-7.4,\"z\":0.4,\"kind\":1},{\"x\":-7.4,\"z\":3.6,\"kind\":2}],\"grabR\":2,\"shooR\":1.9,\"zapR\":2.8,\"zapCd\":0.45,\"stirCd\":0.1,\"p1Start\":{\"x\":-3.5,\"z\":2.8},\"p2Start\":{\"x\":3.5,\"z\":2.8},\"kinds\":[{\"id\":\"ember\",\"name\":\"Ember\",\"color\":\"#fb7185\"},{\"id\":\"frost\",\"name\":\"Frost\",\"color\":\"#67e8f9\"},{\"id\":\"moss\",\"name\":\"Moss\",\"color\":\"#a3e635\"},{\"id\":\"crystal\",\"name\":\"Crystal\",\"color\":\"#f0abfc\"}],\"potions\":[{\"name\":\"Spark Tonic\",\"color\":\"#fb7185\",\"recipe\":[0,1]},{\"name\":\"Mossy Mist\",\"color\":\"#a3e635\",\"recipe\":[2,2]},{\"name\":\"Glow Drops\",\"color\":\"#f0abfc\",\"recipe\":[2,3]},{\"name\":\"Frost Fizz\",\"color\":\"#67e8f9\",\"recipe\":[1,1,0]},{\"name\":\"Dusk Delight\",\"color\":\"#c084fc\",\"recipe\":[0,2,3]},{\"name\":\"Starlight Brew\",\"color\":\"#fde047\",\"recipe\":[1,2,3,3]},{\"name\":\"Gremlin Gulp\",\"color\":\"#fb923c\",\"recipe\":[0,0,1,2]}],\"rounds\":{\"quota\":[3,4,5,6],\"time\":[75,80,85,90],\"patience\":[48,44,40,36],\"maxTickets\":[2,2,3,3],\"ticketGap\":[8,6.5,5.5,4.5],\"gremlinGap\":[16,12,9,7],\"gremlinMax\":[1,1,2,2],\"gremlinSpeed\":[2.2,2.6,3,3.4],\"stirTaps\":[3,4,4,5],\"regrow\":[2,2.6,3,3.4],\"pool\":[[0,1,2],[0,1,2,3],[2,3,4,5],[3,4,5,6]]},\"seed\":20260612,\"assets\":[\"anim_hero_wizard\",\"anim_hero_gardener\",\"plat_bouncy_mushroom\",\"creature_slime_crystal\",\"anim_cozy_lantern_sway\",\"prop_campfire_cozy\",\"landmark_wishing_well\",\"plat_star_coin\"]}}"
const KIND_COUNT: int = 4
## The foreman sfxr helper keeps an AudioStreamGenerator playing, which can report an exit-time leak in headless runs.
## Default is the built-in PCM synth below; flip this to route sound effects through res://scripts/sfxr.gd instead.
const USE_SFXR: bool = false

class Pl extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var vx: float = 0.0
	var vz: float = 0.0
	var carry: int = -1
	var face: float = 0.0
	var hop: float = 0.0
	var cd: float = 0.0
	var speed: float = 0.0
	var tap: float = 0.0
	var body: CharacterBody3D = null
	var vis: Node3D = null
	var orb: MeshInstance3D = null
	var tag: Label3D = null

class Inp extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var act: bool = false

class Ticket extends RefCounted:
	var id: int = 0
	var pname: String = ""
	var recipe: Array = []
	var color: Color = Color.WHITE
	var ttl: float = 1.0
	var tmax: float = 1.0

class Gremlin extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var state: String = "hunt"
	var stun: float = 0.0
	var rt: float = 0.0
	var tk_t: String = ""
	var tk_i: int = -1
	var loot_t: String = ""
	var loot_i: int = -1
	var hop_t: float = 0.0
	var fx: float = 1.0
	var face: float = 0.0
	var slot: int = -1

class Coin extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var ttl: float = 10.0
	var t: float = 0.0
	var slot: int = -1

class Flight extends RefCounted:
	var t: float = 0.0
	var slot: int = -1

class Patch extends RefCounted:
	var x: float = 0.0
	var z: float = 0.0
	var kind: int = 0
	var ready: bool = true
	var regrow_t: float = 0.0
	var bounce: float = 0.0
	var vis: Node3D = null
	var orb: MeshInstance3D = null
	var ring: MeshInstance3D = null

# ---- config
var P: Dictionary = {}
var TH: Dictionary = {}
var R: Dictionary = {}
var NR: int = 4
var kind_col: Array = []
var kind_name: Array = []
var potions: Array = []
var cx: float = 0.0
var cz: float = -2.4
var c_r: float = 1.15
var c_drop: float = 2.3
var c_stir_r: float = 2.7
var wx: float = 7.4
var wz: float = 1.0
var w_use: float = 2.4
var w_cd: float = 2.2
var w_flight: float = 0.9
var arena_x: float = 9.6
var arena_z: float = 5.6
var rng: RandomNumberGenerator = RandomNumberGenerator.new()

# ---- game state
var phase: String = "title"
var phase_t: float = 0.0
var round_i: int = 0
var score: int = 0
var lives: int = 5
var served: int = 0
var streak: int = 0
var best_streak: int = 0
var since_serve: float = 99.0
var time_left: float = 0.0
var ticket_serial: int = 0
var ticket_t: float = 0.0
var gremlin_t: float = 0.0
var total_served: int = 0
var zaps: int = 0
var stolen: int = 0
var coins_got: int = 0
var shake: float = 0.0
var won: bool = false
var lost: bool = false
var gremlins_seen: int = 0
var tickets: Array = []
var gremlins: Array = []
var coins: Array = []
var flights: Array = []
var patches: Array = []
var c_contents: Array = []
var c_stir: int = 0
var c_state: String = "empty"
var c_sour_t: float = 0.0
var c_brew_id: int = -1
var c_pulse: float = 0.0
var well_cd: float = 0.0
var pl: Array = []
var seen: Array = [false, false]
var ai_on: bool = true
var ai_manual: bool = false
var ai_role: int = 1
var t_now: float = 0.0
var toast_t: float = 0.0

# ---- scene refs
var cam: Camera3D = null
var fire_light: OmniLight3D = null
var lamp_lights: Array = []
var liquid: MeshInstance3D = null
var liquid_mat: StandardMaterial3D = null
var spoon: MeshInstance3D = null
var c_ring: MeshInstance3D = null
var content_orbs: Array = []
var well_orb: MeshInstance3D = null
var w_ring: MeshInstance3D = null
var flight_nodes: Array = []
var gremlin_pool: Array = []
var coin_pool: Array = []
var lamp_vis: Array = []
var fx_parts: Array = []
var fx_rings: Array = []
var fx_stars: Array = []
var pops: Array = []
var _tpls: Dictionary = {}
var _gltf_keep: Array = []
var _voice_cache: Dictionary = {}
var _voice_last: Dictionary = {}
var voice_player: AudioStreamPlayer = null
var sfx_node: Node = null
var sfx_bank: Dictionary = {}
var sfx_pool: Array = []
var sfx_next: int = 0

# ---- hud
var hud_layer: CanvasLayer = null
var lb_tl: Label = null
var lb_score: Label = null
var lb_sub: Label = null
var lb_hint: Label = null
var lb_toast: Label = null
var cards: Array = []
var rail_sig: String = ""

# ---- input state
var prev_keys: Dictionary = {}
var pad_prev: Dictionary = {}
var edge: Dictionary = {}

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(CFG_JSON)
	var cfg: Dictionary = {}
	if parsed is Dictionary:
		cfg = parsed
	P = cfg.get("params", {})
	TH = cfg.get("theme", {})
	R = P.get("rounds", {})
	NR = (R.get("quota", [1]) as Array).size()
	var kinds: Array = P.get("kinds", [])
	for k in kinds:
		var kd: Dictionary = k
		kind_col.append(Color(str(kd.get("color", "#ffffff"))))
		kind_name.append(str(kd.get("name", "Reagent")))
	for p in (P.get("potions", []) as Array):
		var pd: Dictionary = p
		potions.append({"name": str(pd.get("name", "Potion")), "recipe": pd.get("recipe", [0]), "color": Color(str(pd.get("color", "#ffffff")))})
	var cd: Dictionary = P.get("cauldron", {})
	cx = float(cd.get("x", 0.0))
	cz = float(cd.get("z", -2.4))
	c_r = float(cd.get("r", 1.15))
	c_drop = float(cd.get("dropR", 2.3))
	c_stir_r = float(cd.get("stirR", 2.7))
	var wd: Dictionary = P.get("well", {})
	wx = float(wd.get("x", 7.4))
	wz = float(wd.get("z", 1.0))
	w_use = float(wd.get("useR", 2.4))
	w_cd = float(wd.get("cooldown", 2.2))
	w_flight = float(wd.get("flight", 0.9))
	var ad: Dictionary = P.get("arena", {})
	arena_x = float(ad.get("x", 9.6))
	arena_z = float(ad.get("z", 5.6))
	rng.seed = int(P.get("seed", 1))
	lives = int(P.get("lives", 5))
	_load_templates()
	_build_world()
	_build_hud()
	_setup_audio()
	_reset_world()
	print("CBC ready phase=", phase)

func _exit_tree() -> void:
	for k in _tpls.keys():
		var n: Node = _tpls[k] as Node
		if n != null and is_instance_valid(n) and n.get_parent() == null:
			n.free()
	_tpls.clear()
	_gltf_keep.clear()
	_voice_cache.clear()
	_voice_last.clear()
	if voice_player != null and is_instance_valid(voice_player):
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	for spo in sfx_pool:
		var spl: AudioStreamPlayer = spo
		if spl != null and is_instance_valid(spl):
			spl.stop()
			spl.stream = null
	sfx_pool.clear()
	sfx_bank.clear()
	OS.delay_msec(120)
	if sfx_node != null and is_instance_valid(sfx_node):
		sfx_node.set_process(false)
		var sp: Variant = sfx_node.get("_player")
		if sp is AudioStreamPlayer:
			(sp as AudioStreamPlayer).stop()
			(sp as AudioStreamPlayer).stream = null
	sfx_node = null
	tickets.clear()
	gremlins.clear()
	coins.clear()
	flights.clear()
	patches.clear()
	pl.clear()
	cards.clear()
	pops.clear()
	fx_parts.clear()
	fx_rings.clear()
	fx_stars.clear()
	gremlin_pool.clear()
	coin_pool.clear()
	content_orbs.clear()
	flight_nodes.clear()
	lamp_lights.clear()
	lamp_vis.clear()
	cam = null
	liquid = null
	liquid_mat = null

# ---------------------------------------------------------------- helpers
func _pf(key: String) -> float:
	return float(P.get(key, 0.0))

func _rf(key: String) -> float:
	var a: Array = R.get(key, [0.0])
	return float(a[mini(round_i, a.size() - 1)])

func _col(s: String) -> Color:
	return Color(s)

func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if kind == "character":
		body = CharacterBody3D.new()
	elif kind == "area":
		body = Area3D.new()
	elif kind == "rigid":
		body = RigidBody3D.new()
	else:
		body = StaticBody3D.new()
	var cs: CollisionShape3D = CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

func _mk_mat(col: Color, emis: float = 0.0, rough: float = 0.75, metal: float = 0.05) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic = metal
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emis
	return m

func _add_mat(col: Color) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = col
	return m

func _add_mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3 = Vector3.ZERO, shadow: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	if not shadow:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi

func _sphere(r: float) -> SphereMesh:
	var s: SphereMesh = SphereMesh.new()
	s.radius = r
	s.height = r * 2.0
	s.radial_segments = 14
	s.rings = 8
	return s

func _cyl(rt: float, rb: float, h: float) -> CylinderMesh:
	var c: CylinderMesh = CylinderMesh.new()
	c.top_radius = rt
	c.bottom_radius = rb
	c.height = h
	c.radial_segments = 16
	return c

func _flat_ring(r_in: float, r_out: float) -> TorusMesh:
	var t: TorusMesh = TorusMesh.new()
	t.inner_radius = r_in
	t.outer_radius = r_out
	t.rings = 40
	t.ring_segments = 4
	return t

func _lerpf2(a: float, b: float, t: float) -> float:
	return a + (b - a) * t

func _rnd(a: float, b: float) -> float:
	return rng.randf_range(a, b)

# ---------------------------------------------------------------- model loading (optional GLB swap-in)
func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_find_meshes(c, out)

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_anim_player(c)
		if r != null:
			return r
	return null

func _strip_collision(n: Node) -> void:
	if n is CollisionObject3D:
		var co: CollisionObject3D = n as CollisionObject3D
		co.collision_layer = 0
		co.collision_mask = 0
	for c in n.get_children():
		_strip_collision(c)

func _load_glb(id: String) -> Node3D:
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path):
		return null
	var doc: GLTFDocument = GLTFDocument.new()
	var state: GLTFState = GLTFState.new()
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		return null
	_gltf_keep.append(doc)
	_gltf_keep.append(state)
	var scene: Node = doc.generate_scene(state)
	if scene == null:
		return null
	if scene is Node3D:
		_strip_collision(scene)
		_ensure_visuals(scene as Node3D, state)
		return scene as Node3D
	scene.free()
	return null

## Some static models import as a physics body that only keeps the collider; rebuild the visual mesh from the glTF state.
func _ensure_visuals(root: Node3D, state: GLTFState) -> void:
	var existing: Array = []
	_find_meshes(root, existing)
	if not existing.is_empty():
		return
	for gm in state.get_meshes():
		var glt: GLTFMesh = gm as GLTFMesh
		if glt == null or glt.mesh == null:
			continue
		var am: ArrayMesh = glt.mesh.get_mesh()
		if am == null:
			continue
		var mi: MeshInstance3D = MeshInstance3D.new()
		mi.mesh = am
		root.add_child(mi)

func _load_templates() -> void:
	for id_v in (P.get("assets", []) as Array):
		var id: String = str(id_v)
		var n: Node3D = _load_glb(id)
		if n != null:
			_tpls[id] = n

func _attach_model(parent: Node3D, node: Node3D, height: float, fit_w: bool) -> void:
	parent.add_child(node)
	var meshes: Array = []
	_find_meshes(node, meshes)
	var have: bool = false
	var mn: Vector3 = Vector3.ZERO
	var mx: Vector3 = Vector3.ZERO
	var inv: Transform3D = node.global_transform.affine_inverse()
	for m in meshes:
		var mi: MeshInstance3D = m as MeshInstance3D
		var xf: Transform3D = inv * mi.global_transform
		var ab: AABB = xf * mi.get_aabb()
		if not have:
			mn = ab.position
			mx = ab.position + ab.size
			have = true
		else:
			mn = Vector3(minf(mn.x, ab.position.x), minf(mn.y, ab.position.y), minf(mn.z, ab.position.z))
			var e: Vector3 = ab.position + ab.size
			mx = Vector3(maxf(mx.x, e.x), maxf(mx.y, e.y), maxf(mx.z, e.z))
	if not have:
		return
	var base: float = maxf(0.001, mx.y - mn.y)
	if fit_w:
		base = maxf(0.001, maxf(mx.x - mn.x, mx.z - mn.z))
	var s: float = height / base
	var c: Vector3 = (mn + mx) * 0.5
	node.scale = Vector3(s, s, s)
	node.position = Vector3(-c.x * s, -mn.y * s, -c.z * s)

## Create a visual root holding a procedural fallback; swap in the GLB (scaled to "h", grounded) when available.
func _make_vis(id: String, h: float, fb: Node3D, fit_w: bool = false) -> Node3D:
	var root: Node3D = Node3D.new()
	add_child(root)
	root.add_child(fb)
	if _tpls.has(id):
		var inst: Node3D = (_tpls[id] as Node3D).duplicate() as Node3D
		if inst != null:
			root.remove_child(fb)
			fb.free()
			_attach_model(root, inst, h, fit_w)
			var ap: AnimationPlayer = _find_anim_player(inst)
			if ap != null:
				root.set_meta("ap", ap)
				_play(root, "idle")
	return root

func _anim_name(ap: AnimationPlayer, want: String) -> String:
	var cands: Array = [want]
	if want == "idle":
		cands = ["idle", "flicker"]
	elif want == "walk":
		cands = ["walk", "run"]
	for cnd in cands:
		for nm in ap.get_animation_list():
			if str(nm).to_lower() == str(cnd):
				return str(nm)
	return ""

func _play(vis: Node3D, want: String) -> void:
	if vis == null or not vis.has_meta("ap"):
		return
	var ap: AnimationPlayer = vis.get_meta("ap") as AnimationPlayer
	if ap == null or not is_instance_valid(ap):
		return
	var nm: String = _anim_name(ap, want)
	if nm == "" or ap.current_animation == nm:
		return
	var an: Animation = ap.get_animation(nm)
	if an != null and want != "activate":
		an.loop_mode = Animation.LOOP_LINEAR
	ap.play(nm, 0.15)

func _idle_if_stopped(vis: Node3D) -> void:
	if vis == null or not vis.has_meta("ap"):
		return
	var ap: AnimationPlayer = vis.get_meta("ap") as AnimationPlayer
	if ap != null and is_instance_valid(ap) and not ap.is_playing():
		_play(vis, "idle")

# ---------------------------------------------------------------- procedural fallbacks
func _fb_human(body_c: String, hat_c: String) -> Node3D:
	var g: Node3D = Node3D.new()
	var cap: CapsuleMesh = CapsuleMesh.new()
	cap.radius = 0.42
	cap.height = 1.5
	_add_mesh(g, cap, _mk_mat(_col(body_c)), Vector3(0, 0.95, 0))
	_add_mesh(g, _sphere(0.34), _mk_mat(_col("#fde7c8")), Vector3(0, 1.85, 0))
	var cone: CylinderMesh = _cyl(0.0, 0.45, 0.8)
	_add_mesh(g, cone, _mk_mat(_col(hat_c)), Vector3(0, 2.4, 0))
	return g

func _fb_mushroom() -> Node3D:
	var g: Node3D = Node3D.new()
	_add_mesh(g, _cyl(0.28, 0.36, 0.7), _mk_mat(_col("#f5f0dc")), Vector3(0, 0.35, 0))
	var cap: SphereMesh = _sphere(0.75)
	cap.height = 0.9
	_add_mesh(g, cap, _mk_mat(_col("#e879f9"), 0.4), Vector3(0, 0.8, 0))
	return g

func _fb_slime() -> Node3D:
	var g: Node3D = Node3D.new()
	_add_mesh(g, _sphere(0.5), _mk_mat(_col("#4ade80"), 0.5), Vector3(0, 0.4, 0))
	_add_mesh(g, _cyl(0.0, 0.16, 0.4), _mk_mat(_col("#bbf7d0")), Vector3(0, 0.95, 0))
	return g

func _fb_lantern() -> Node3D:
	var g: Node3D = Node3D.new()
	_add_mesh(g, _cyl(0.06, 0.08, 2.2), _mk_mat(_col("#4b2e1a")), Vector3(0, 1.1, 0))
	_add_mesh(g, _sphere(0.34), _mk_mat(_col("#fde68a"), 1.2), Vector3(0, 2.3, 0))
	return g

func _fb_fire() -> Node3D:
	var g: Node3D = Node3D.new()
	_add_mesh(g, _cyl(0.0, 0.4, 0.9), _mk_mat(_col("#fb923c"), 1.5), Vector3(0, 0.45, 0))
	return g

func _fb_well() -> Node3D:
	var g: Node3D = Node3D.new()
	_add_mesh(g, _cyl(1.0, 1.1, 0.9), _mk_mat(_col("#9ca3af")), Vector3(0, 0.45, 0))
	var post: BoxMesh = BoxMesh.new()
	post.size = Vector3(0.15, 1.6, 0.15)
	_add_mesh(g, post, _mk_mat(_col("#7c4a24")), Vector3(-0.9, 1.7, 0))
	_add_mesh(g, post, _mk_mat(_col("#7c4a24")), Vector3(0.9, 1.7, 0))
	_add_mesh(g, _cyl(0.0, 1.4, 0.7), _mk_mat(_col("#b45309")), Vector3(0, 2.8, 0))
	return g

func _fb_coin() -> Node3D:
	var g: Node3D = Node3D.new()
	var c: MeshInstance3D = _add_mesh(g, _cyl(0.4, 0.4, 0.1), _mk_mat(_col("#fde047"), 0.8, 0.3, 0.6), Vector3(0, 0.45, 0))
	c.rotation.x = PI / 2.0
	return g

# ---------------------------------------------------------------- world
func _build_world() -> void:
	# environment: dusk sky, ACES tonemap, glow
	var we: WorldEnvironment = WorldEnvironment.new()
	var env: Environment = Environment.new()
	var sky: Sky = Sky.new()
	var psm: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	psm.sky_top_color = _col(str(TH.get("sky", "#4c1d95")))
	psm.sky_horizon_color = _col("#c084fc")
	psm.ground_horizon_color = _col("#c084fc")
	psm.ground_bottom_color = _col("#3b0764")
	sky.sky_material = psm
	env.sky = sky
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#8b7bd8")
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.fog_enabled = true
	env.fog_light_color = _col("#6d3aa8")
	env.fog_density = 0.004
	we.environment = env
	add_child(we)

	var key: DirectionalLight3D = DirectionalLight3D.new()
	key.light_color = _col("#ffc98a")
	key.light_energy = 1.5
	key.shadow_enabled = true
	key.position = Vector3(8, 16, 9)
	add_child(key)
	key.look_at(Vector3.ZERO)
	var rim: DirectionalLight3D = DirectionalLight3D.new()
	rim.light_color = _col("#f0abfc")
	rim.light_energy = 0.8
	rim.position = Vector3(-9, 7, -12)
	add_child(rim)
	rim.look_at(Vector3.ZERO)
	fire_light = OmniLight3D.new()
	fire_light.light_color = _col("#ff8a3c")
	fire_light.light_energy = 2.4
	fire_light.omni_range = 11.0
	fire_light.position = Vector3(cx, 1.2, cz + 0.4)
	add_child(fire_light)
	for lx in [-9.3, 9.3]:
		var l: OmniLight3D = OmniLight3D.new()
		l.light_color = _col("#ffd27a")
		l.light_energy = 1.4
		l.omni_range = 9.0
		l.position = Vector3(float(lx), 2.4, -5.2)
		add_child(l)
		lamp_lights.append(l)

	cam = Camera3D.new()
	cam.fov = 40.0
	cam.position = Vector3(0, 13.2, 12.2)
	add_child(cam)
	cam.look_at(Vector3(0, 0.4, -0.3))
	cam.current = true

	# grounded floor: top surface at y = 0
	var fshape: BoxShape3D = BoxShape3D.new()
	fshape.size = Vector3(70, 0.4, 46)
	var floor_body: CollisionObject3D = _make_body("static", fshape, Vector3(0, -0.2, -2))
	floor_body.name = "Floor"
	var fbox: BoxMesh = BoxMesh.new()
	fbox.size = Vector3(70, 0.4, 46)
	_add_mesh(floor_body, fbox, _mk_mat(_col(str(TH.get("ground", "#166534"))), 0.0, 0.95), Vector3.ZERO, false)
	var clr: CylinderMesh = _cyl(4.2, 4.2, 0.02)
	clr.radial_segments = 40
	_add_mesh(self, clr, _mk_mat(_col("#14532d"), 0.0, 1.0), Vector3(cx, 0.02, cz + 0.4), false)
	var pth: BoxMesh = BoxMesh.new()
	pth.size = Vector3(17, 0.02, 2.4)
	_add_mesh(self, pth, _mk_mat(_col("#365314"), 0.0, 1.0), Vector3(0, 0.02, 2.8), false)
	for i in range(11):
		_tree(-14.0 + float(i) * 2.8 + float(i % 2) * 0.7, -8.2 - float(i % 3) * 1.1, 1.2 + float(i % 3) * 0.25)
	for i in range(4):
		_tree(-13.5 - float(i % 2), -3.0 + float(i) * 3.4, 1.1 + float(i % 2) * 0.3)
		_tree(13.5 + float(i % 2), -3.0 + float(i) * 3.4, 1.1 + float(i % 2) * 0.3)

	# props with real colliders (own layer so they never fight the arena push-out logic)
	var fire_vis: Node3D = _make_vis("prop_campfire_cozy", 1.3, _fb_fire())
	fire_vis.position = Vector3(cx, 0, cz + 0.2)
	var cshape: CylinderShape3D = CylinderShape3D.new()
	cshape.radius = c_r
	cshape.height = 2.4
	var cb: CollisionObject3D = _make_body("static", cshape, Vector3(cx, 1.2, cz))
	cb.collision_layer = 2
	cb.collision_mask = 0
	cb.name = "CauldronBody"
	var well_vis: Node3D = _make_vis("landmark_wishing_well", 2.6, _fb_well())
	well_vis.position = Vector3(wx, 0, wz)
	var wshape: CylinderShape3D = CylinderShape3D.new()
	wshape.radius = 1.2
	wshape.height = 2.0
	var wb: CollisionObject3D = _make_body("static", wshape, Vector3(wx, 1.0, wz))
	wb.collision_layer = 2
	wb.collision_mask = 0
	wb.name = "WellBody"
	for lxp in [-9.3, 9.3]:
		var lv: Node3D = _make_vis("anim_cozy_lantern_sway", 2.9, _fb_lantern())
		lv.position = Vector3(float(lxp), 0, -5.2)
		lamp_vis.append(lv)

	# reagent patches (bouncy mushrooms)
	var pdata: Array = P.get("patches", [])
	for i in range(pdata.size()):
		var pd: Dictionary = pdata[i]
		var p: Patch = Patch.new()
		p.x = float(pd.get("x", 0.0))
		p.z = float(pd.get("z", 0.0))
		p.kind = int(pd.get("kind", 0))
		var col: Color = kind_col[p.kind]
		p.vis = _make_vis("plat_bouncy_mushroom", 1.5, _fb_mushroom())
		p.vis.position = Vector3(p.x, 0, p.z)
		p.ring = _add_mesh(self, _flat_ring(1.3, 1.55), _add_mat(Color(col.r, col.g, col.b, 0.8)), Vector3(p.x, 0.04, p.z), false)
		p.ring.scale = Vector3(1, 0.1, 1)
		var orb_mat: StandardMaterial3D = _mk_mat(col, 1.4)
		p.orb = _add_mesh(self, _sphere(0.32), orb_mat, Vector3(p.x, 2.3, p.z), false)
		patches.append(p)

	# cauldron
	var cg: Node3D = Node3D.new()
	cg.position = Vector3(cx, 0, cz)
	add_child(cg)
	_add_mesh(cg, _cyl(1.15, 0.85, 1.3), _mk_mat(_col("#1f2937"), 0.0, 0.4, 0.5), Vector3(0, 1.65, 0))
	var rim_t: TorusMesh = TorusMesh.new()
	rim_t.inner_radius = 0.99
	rim_t.outer_radius = 1.25
	_add_mesh(cg, rim_t, _mk_mat(_col("#374151"), 0.0, 0.35, 0.6), Vector3(0, 2.3, 0))
	for i in range(3):
		var a: float = float(i) * 2.094 + 0.5
		_add_mesh(cg, _cyl(0.08, 0.08, 1.0), _mk_mat(_col("#111827")), Vector3(cos(a) * 0.8, 0.5, sin(a) * 0.8))
	liquid_mat = _mk_mat(_col("#312e81"), 0.6)
	var disc: CylinderMesh = _cyl(0.98, 0.98, 0.02)
	liquid = _add_mesh(cg, disc, liquid_mat, Vector3(0, 2.2, 0), false)
	spoon = _add_mesh(cg, _cyl(0.05, 0.05, 1.8), _mk_mat(_col("#a16207")), Vector3(0, 2.4, 0))
	spoon.rotation.z = 0.5
	c_ring = _add_mesh(self, _flat_ring(c_drop - 0.2, c_drop), _add_mat(Color(0.98, 0.57, 0.24, 0.45)), Vector3(cx, 0.04, cz), false)
	c_ring.scale = Vector3(1, 0.1, 1)
	for i in range(6):
		var o: MeshInstance3D = _add_mesh(self, _sphere(0.2), _mk_mat(Color.WHITE, 1.2), Vector3.ZERO, false)
		o.visible = false
		content_orbs.append(o)

	# well crystal + ring + flight crystals
	var cry: SphereMesh = _sphere(0.36)
	cry.radial_segments = 4
	cry.rings = 2
	well_orb = _add_mesh(self, cry, _mk_mat(kind_col[3], 1.6), Vector3(wx, 3.7, wz), false)
	w_ring = _add_mesh(self, _flat_ring(w_use - 0.2, w_use), _add_mat(Color(kind_col[3].r, kind_col[3].g, kind_col[3].b, 0.45)), Vector3(wx, 0.04, wz), false)
	w_ring.scale = Vector3(1, 0.1, 1)
	for i in range(4):
		var fm: SphereMesh = _sphere(0.3)
		fm.radial_segments = 4
		fm.rings = 2
		var f: MeshInstance3D = _add_mesh(self, fm, _mk_mat(kind_col[3], 1.8), Vector3.ZERO, false)
		f.visible = false
		flight_nodes.append(f)

	# players
	var starts: Array = [P.get("p1Start", {}), P.get("p2Start", {})]
	for i in range(2):
		var p: Pl = Pl.new()
		var sd: Dictionary = starts[i]
		p.x = float(sd.get("x", 0.0))
		p.z = float(sd.get("z", 0.0))
		var cap_s: CapsuleShape3D = CapsuleShape3D.new()
		cap_s.radius = 0.4
		cap_s.height = 1.8
		p.body = _make_body("character", cap_s, Vector3(p.x, 0.92, p.z)) as CharacterBody3D
		p.body.collision_layer = 4
		p.body.collision_mask = 1
		p.body.name = "Player" + str(i + 1)
		if i == 0:
			p.vis = _make_vis("anim_hero_wizard", 2.1, _fb_human("#7c3aed", "#4c1d95"))
		else:
			p.vis = _make_vis("anim_hero_gardener", 2.0, _fb_human("#16a34a", "#ca8a04"))
		p.orb = _add_mesh(self, _sphere(0.28), _mk_mat(Color.WHITE, 1.3), Vector3.ZERO, false)
		p.orb.visible = false
		p.tag = Label3D.new()
		p.tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		p.tag.no_depth_test = true
		p.tag.pixel_size = 0.012
		p.tag.font_size = 64
		p.tag.outline_size = 16
		p.tag.modulate = _col("#c4b5fd") if i == 0 else _col("#86efac")
		add_child(p.tag)
		pl.append(p)

	# pools: gremlins + coins
	for i in range(4):
		var gv: Node3D = _make_vis("creature_slime_crystal", 1.25, _fb_slime())
		gv.visible = false
		gremlin_pool.append({"v": gv, "used": false})
	for i in range(12):
		var cv: Node3D = _make_vis("plat_star_coin", 0.85, _fb_coin())
		cv.visible = false
		coin_pool.append({"v": cv, "used": false})

	# vfx pools
	for i in range(90):
		var m: MeshInstance3D = _add_mesh(self, _sphere(0.5), _add_mat(Color.WHITE), Vector3.ZERO, false)
		m.visible = false
		fx_parts.append({"m": m, "vx": 0.0, "vy": 0.0, "vz": 0.0, "life": 0.0, "max": 1.0, "size": 0.3})
	for i in range(10):
		var sm: MeshInstance3D = _add_mesh(self, _sphere(0.5), _add_mat(Color.WHITE), Vector3.ZERO, false)
		sm.visible = false
		fx_stars.append({"m": sm, "life": 0.0, "max": 0.6, "size": 3.0})
	for i in range(14):
		var rm: MeshInstance3D = _add_mesh(self, _flat_ring(0.82, 1.0), _add_mat(Color.WHITE), Vector3.ZERO, false)
		rm.visible = false
		fx_rings.append({"m": rm, "life": 0.0, "max": 0.7, "size": 3.0})
	for i in range(8):
		var lb: Label3D = Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.pixel_size = 0.014
		lb.font_size = 48
		lb.outline_size = 14
		lb.visible = false
		add_child(lb)
		pops.append({"n": lb, "life": 0.0, "y": 2.8})

func _tree(x: float, z: float, s: float) -> void:
	var g: Node3D = Node3D.new()
	g.position = Vector3(x, 0, z)
	add_child(g)
	_add_mesh(g, _cyl(0.22 * s, 0.32 * s, 1.4 * s), _mk_mat(_col("#5b3a29")), Vector3(0, 0.7 * s, 0))
	var cols: Array = ["#14532d", "#166534", "#0f3d2e"]
	for i in range(3):
		_add_mesh(g, _cyl(0.0, (1.7 - float(i) * 0.4) * s, (2.1 - float(i) * 0.3) * s), _mk_mat(_col(str(cols[i]))), Vector3(0, (1.9 + float(i) * 1.1) * s, 0))

# ---------------------------------------------------------------- audio
func _setup_audio() -> void:
	if has_node("VoicePlayer"):
		voice_player = get_node("VoicePlayer") as AudioStreamPlayer
	else:
		voice_player = AudioStreamPlayer.new()
		voice_player.name = "VoicePlayer"
		add_child(voice_player)
	_build_sfx_bank()
	for i in range(4):
		var sp: AudioStreamPlayer = AudioStreamPlayer.new()
		add_child(sp)
		sfx_pool.append(sp)
	if USE_SFXR and ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Variant = load("res://scripts/sfxr.gd")
		if scr is GDScript:
			var inst: Variant = (scr as GDScript).new()
			if inst is Node:
				sfx_node = inst as Node
				add_child(sfx_node)

func _synth(notes: Array) -> AudioStreamWAV:
	var rate: int = 22050
	var total: float = 0.05
	for nt in notes:
		var na: Array = nt
		total = maxf(total, float(na[2]) + float(na[3]))
	var n: int = int(total * float(rate))
	var buf: Array = []
	buf.resize(n)
	buf.fill(0.0)
	for nt in notes:
		var na: Array = nt
		var f0: float = float(na[0])
		var f1: float = float(na[1])
		var st: int = int(float(na[2]) * float(rate))
		var cnt: int = int(float(na[3]) * float(rate))
		var wave: int = int(na[4])
		var vol: float = float(na[5])
		var phase: float = 0.0
		for i in range(cnt):
			if st + i >= n:
				break
			var u: float = float(i) / float(maxi(1, cnt))
			phase += lerpf(f0, f1, u) / float(rate)
			var ph: float = phase - floorf(phase)
			var v: float = 0.0
			if wave == 0:
				v = sin(ph * TAU)
			elif wave == 1:
				v = 1.0 if ph < 0.5 else -1.0
			elif wave == 2:
				v = 1.0 - 4.0 * absf(ph - 0.5)
			else:
				v = rng.randf_range(-1.0, 1.0)
			var env: float = minf(1.0, u * 24.0) * (1.0 - u)
			buf[st + i] = float(buf[st + i]) + v * env * vol
	var data: PackedByteArray = PackedByteArray()
	data.resize(n * 2)
	for i in range(n):
		data.encode_s16(i * 2, int(clampf(float(buf[i]), -1.0, 1.0) * 30000.0))
	var w: AudioStreamWAV = AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = rate
	w.stereo = false
	w.data = data
	return w

func _seq(freqs: Array, gap: float, dur: float, wave: int, vol: float) -> Array:
	var out: Array = []
	for i in range(freqs.size()):
		out.append([float(freqs[i]), float(freqs[i]), float(i) * gap, dur, wave, vol])
	return out

func _build_sfx_bank() -> void:
	sfx_bank["grab"] = _synth([[400.0, 900.0, 0.0, 0.12, 0, 0.5]])
	sfx_bank["drop"] = _synth([[520.0, 300.0, 0.0, 0.14, 2, 0.5], [900.0, 200.0, 0.0, 0.1, 3, 0.15]])
	sfx_bank["crystal"] = _synth([[700.0, 1500.0, 0.0, 0.3, 0, 0.4], [1400.0, 2100.0, 0.08, 0.25, 2, 0.3]])
	sfx_bank["stir"] = _synth([[300.0, 420.0, 0.0, 0.08, 2, 0.45], [700.0, 600.0, 0.0, 0.1, 3, 0.1]])
	sfx_bank["serve"] = _synth(_seq([523, 659, 784, 1047], 0.07, 0.16, 2, 0.4))
	sfx_bank["zap"] = _synth([[900.0, 120.0, 0.0, 0.18, 1, 0.3], [2000.0, 300.0, 0.0, 0.15, 3, 0.25]])
	sfx_bank["steal"] = _synth([[300.0, 120.0, 0.0, 0.22, 1, 0.3]])
	sfx_bank["coin"] = _synth([[988.0, 1319.0, 0.0, 0.1, 1, 0.25]])
	sfx_bank["sour"] = _synth([[220.0, 70.0, 0.0, 0.4, 1, 0.3], [400.0, 100.0, 0.0, 0.3, 3, 0.2]])
	sfx_bank["expire"] = _synth([[400.0, 100.0, 0.0, 0.5, 1, 0.3]])
	sfx_bank["deny"] = _synth([[160.0, 120.0, 0.0, 0.12, 1, 0.3]])
	sfx_bank["clear"] = _synth(_seq([523, 659, 784, 1047, 1319], 0.09, 0.2, 1, 0.22))
	sfx_bank["win"] = _synth(_seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.11, 0.24, 1, 0.22))
	sfx_bank["lose"] = _synth(_seq([392, 330, 262, 196], 0.18, 0.3, 1, 0.25))
	sfx_bank["start"] = _synth([[440.0, 880.0, 0.0, 0.25, 2, 0.4]])

func _sfx(name: String) -> void:
	if not USE_SFXR:
		if sfx_bank.has(name) and sfx_pool.size() > 0:
			var sp: AudioStreamPlayer = sfx_pool[sfx_next % sfx_pool.size()]
			sfx_next += 1
			sp.stream = sfx_bank[name] as AudioStream
			sp.volume_db = -6.0
			sp.play()
		return
	if sfx_node == null or not is_instance_valid(sfx_node) or not sfx_node.has_method("play_sfx"):
		return
	var map: Dictionary = {"grab": "coin", "drop": "bank", "crystal": "jump", "stir": "putt", "serve": "victory", "zap": "stomp", "steal": "bump", "coin": "coin", "sour": "bump", "expire": "bump", "deny": "bump", "clear": "victory", "win": "victory", "lose": "bump", "start": "jump"}
	sfx_node.call("play_sfx", str(map.get(name, "jump")))

func _voice(id: String, force: bool = false) -> void:
	if voice_player == null or not is_instance_valid(voice_player):
		return
	var now: float = t_now
	if not force and now - float(_voice_last.get("any", -99.0)) < 3.5:
		return
	if now - float(_voice_last.get(id, -99.0)) < 9.0:
		return
	var vp: String = "res://voices/godot_vorbis/" + id + ".ogg"
	if not FileAccess.file_exists(vp):
		return
	if not _voice_cache.has(id):
		_voice_cache[id] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(vp))
	var st: AudioStream = _voice_cache[id] as AudioStream
	if st == null:
		return
	_voice_last[id] = now
	_voice_last["any"] = now
	voice_player.stream = st
	voice_player.volume_db = -3.0
	voice_player.play()

# ---------------------------------------------------------------- vfx
func _ring(x: float, z: float, color: Color, size: float, life: float = 0.7) -> void:
	for r in fx_rings:
		var d: Dictionary = r
		if float(d["life"]) <= 0.0:
			d["life"] = life
			d["max"] = life
			d["size"] = size
			var m: MeshInstance3D = d["m"]
			m.position = Vector3(x, 0.08, z)
			(m.material_override as StandardMaterial3D).albedo_color = color
			m.visible = true
			return

func _starburst(x: float, y: float, z: float, color: Color, size: float) -> void:
	for s in fx_stars:
		var d: Dictionary = s
		if float(d["life"]) <= 0.0:
			d["life"] = 0.6
			d["max"] = 0.6
			d["size"] = size
			var m: MeshInstance3D = d["m"]
			m.position = Vector3(x, y, z)
			(m.material_override as StandardMaterial3D).albedo_color = color
			m.visible = true
			return

func _burst(x: float, y: float, z: float, color: Color, n: int, spd: float, life: float) -> void:
	var made: int = 0
	for p in fx_parts:
		if made >= n:
			return
		var d: Dictionary = p
		if float(d["life"]) <= 0.0:
			var a: float = _rnd(0.0, TAU)
			var e: float = _rnd(0.2, 1.0)
			var sp: float = spd * _rnd(0.4, 1.0)
			d["vx"] = cos(a) * sp * e
			d["vz"] = sin(a) * sp * e
			d["vy"] = _rnd(1.0, 1.6) * spd * 0.8
			d["life"] = life * _rnd(0.6, 1.2)
			d["max"] = d["life"]
			d["size"] = _rnd(0.2, 0.45)
			var m: MeshInstance3D = d["m"]
			m.position = Vector3(x, y, z)
			(m.material_override as StandardMaterial3D).albedo_color = color
			m.visible = true
			made += 1

func _celebrate(x: float, z: float, color: Color, big: bool) -> void:
	_starburst(x, 2.2, z, color, 6.0 if big else 3.5)
	_ring(x, z, color, 5.5 if big else 3.2, 0.8)
	_burst(x, 1.6, z, color, 36 if big else 16, 6.0 if big else 4.0, 0.9)

func _update_fx(dt: float) -> void:
	for p in fx_parts:
		var d: Dictionary = p
		if float(d["life"]) <= 0.0:
			continue
		d["life"] = float(d["life"]) - dt
		var m: MeshInstance3D = d["m"]
		if float(d["life"]) <= 0.0:
			m.visible = false
			continue
		d["vy"] = float(d["vy"]) - 9.0 * dt
		m.position.x += float(d["vx"]) * dt
		m.position.y = maxf(0.05, m.position.y + float(d["vy"]) * dt)
		m.position.z += float(d["vz"]) * dt
		var k: float = float(d["life"]) / float(d["max"])
		var mat: StandardMaterial3D = m.material_override as StandardMaterial3D
		mat.albedo_color.a = k
		m.scale = Vector3.ONE * float(d["size"]) * (0.5 + k)
	for s in fx_stars:
		var d: Dictionary = s
		if float(d["life"]) <= 0.0:
			continue
		d["life"] = float(d["life"]) - dt
		var m: MeshInstance3D = d["m"]
		if float(d["life"]) <= 0.0:
			m.visible = false
			continue
		var k: float = float(d["life"]) / float(d["max"])
		var smat: StandardMaterial3D = m.material_override as StandardMaterial3D
		smat.albedo_color.a = k
		m.scale = Vector3.ONE * float(d["size"]) * (1.2 - k * 0.6) * 0.4
	for r in fx_rings:
		var d: Dictionary = r
		if float(d["life"]) <= 0.0:
			continue
		d["life"] = float(d["life"]) - dt
		var m: MeshInstance3D = d["m"]
		if float(d["life"]) <= 0.0:
			m.visible = false
			continue
		var k: float = float(d["life"]) / float(d["max"])
		var rmat: StandardMaterial3D = m.material_override as StandardMaterial3D
		rmat.albedo_color.a = k * 0.9
		var sz: float = float(d["size"]) * (1.1 - k)
		m.scale = Vector3(sz, 0.1, sz)
	for pp in pops:
		var d: Dictionary = pp
		if float(d["life"]) <= 0.0:
			continue
		d["life"] = float(d["life"]) - dt
		var n: Label3D = d["n"]
		if float(d["life"]) <= 0.0:
			n.visible = false
			continue
		d["y"] = float(d["y"]) + dt * 1.3
		n.position.y = float(d["y"])
		n.modulate.a = clampf(float(d["life"]) * 2.0, 0.0, 1.0)

func _pop(text: String, x: float, z: float, color: Color) -> void:
	var pick: Dictionary = pops[0]
	for pp in pops:
		var d: Dictionary = pp
		if float(d["life"]) <= 0.0:
			pick = d
			break
	pick["life"] = 1.1
	pick["y"] = 2.8
	var n: Label3D = pick["n"]
	n.text = text
	n.modulate = color
	n.position = Vector3(x, 2.8, z)
	n.visible = true

# ---------------------------------------------------------------- hud
func _mk_label(size: Vector2, fsize: int, border: Color, align: int) -> Label:
	var lb: Label = Label.new()
	lb.custom_minimum_size = size
	lb.size = size
	lb.clip_text = true
	lb.horizontal_alignment = align as HorizontalAlignment
	lb.add_theme_font_size_override("font_size", fsize)
	lb.add_theme_color_override("font_color", _col("#f5d0fe"))
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.14, 0.05, 0.26, 0.86)
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	lb.add_theme_stylebox_override("normal", sb)
	hud_layer.add_child(lb)
	return lb

func _build_hud() -> void:
	if has_node("HudLayer"):
		return
	hud_layer = CanvasLayer.new()
	hud_layer.name = "HudLayer"
	add_child(hud_layer)
	lb_tl = _mk_label(Vector2(160, 60), 15, _col("#f0abfc"), HORIZONTAL_ALIGNMENT_LEFT)
	lb_score = _mk_label(Vector2(176, 60), 15, _col("#fde047"), HORIZONTAL_ALIGNMENT_RIGHT)
	lb_sub = _mk_label(Vector2(560, 60), 15, _col("#a3e635"), HORIZONTAL_ALIGNMENT_LEFT)
	lb_hint = _mk_label(Vector2(900, 60), 14, _col("#67e8f9"), HORIZONTAL_ALIGNMENT_CENTER)
	lb_toast = Label.new()
	lb_toast.add_theme_font_size_override("font_size", 40)
	lb_toast.add_theme_color_override("font_color", _col("#fde68a"))
	lb_toast.add_theme_color_override("font_outline_color", _col("#3b0764"))
	lb_toast.add_theme_constant_override("outline_size", 10)
	lb_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hud_layer.add_child(lb_toast)
	for i in range(3):
		var card: Label = _mk_label(Vector2(200, 76), 14, _col("#f0abfc"), HORIZONTAL_ALIGNMENT_CENTER)
		card.visible = false
		var pips: Array = []
		for j in range(5):
			var pr: ColorRect = ColorRect.new()
			pr.size = Vector2(18, 18)
			pr.position = Vector2(100.0 - 5.0 * 11.0 + float(j) * 22.0, 28)
			card.add_child(pr)
			pips.append(pr)
		var bar: ColorRect = ColorRect.new()
		bar.size = Vector2(180, 7)
		bar.position = Vector2(10, 62)
		card.add_child(bar)
		cards.append({"label": card, "pips": pips, "bar": bar})

func _toast(text: String, sec: float) -> void:
	lb_toast.text = text
	lb_toast.modulate.a = 1.0
	toast_t = sec

func _update_rail(vs: Vector2) -> void:
	var cnt: Array = [0, 0, 0, 0]
	for k in c_contents:
		cnt[int(k)] += 1
	var n: int = mini(tickets.size(), 3)
	var total_w: float = float(n) * 200.0 + float(maxi(0, n - 1)) * 14.0
	for i in range(cards.size()):
		var cd: Dictionary = cards[i]
		var lb: Label = cd["label"]
		if i >= n:
			lb.visible = false
			continue
		var t: Ticket = tickets[i]
		lb.visible = true
		lb.position = Vector2(vs.x * 0.5 - total_w * 0.5 + float(i) * 214.0, 78)
		lb.text = t.pname
		lb.add_theme_color_override("font_color", t.color)
		var sbx: StyleBoxFlat = lb.get_theme_stylebox("normal") as StyleBoxFlat
		if sbx != null:
			sbx.border_color = t.color
			sbx.set_border_width_all(3)
		var c2: Array = cnt.duplicate()
		var pips: Array = cd["pips"]
		for j in range(pips.size()):
			var pr: ColorRect = pips[j]
			if j < t.recipe.size():
				var kk: int = int(t.recipe[j])
				var on: bool = int(c2[kk]) > 0
				if on:
					c2[kk] = int(c2[kk]) - 1
				var pc: Color = kind_col[kk]
				pr.color = Color(pc.r, pc.g, pc.b, 1.0 if on else 0.3)
				pr.visible = true
				pr.position.x = 100.0 - float(t.recipe.size()) * 11.0 + float(j) * 22.0
			else:
				pr.visible = false
		var bar: ColorRect = cd["bar"]
		bar.size.x = 180.0 * clampf(t.ttl / t.tmax, 0.0, 1.0)
		bar.color = t.color

func _update_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	lb_tl.position = Vector2(12, 10)
	lb_score.position = Vector2(vs.x - 188.0, 10)
	lb_sub.position = Vector2(12, vs.y - 70.0)
	lb_hint.position = Vector2(180, 10)
	lb_hint.size = Vector2(maxf(100.0, vs.x - 180.0 - 196.0), 60)
	lb_toast.position = Vector2(0, vs.y * 0.38)
	lb_toast.size = Vector2(vs.x, 60)
	var need: int = int(_rf("stirTaps"))
	lb_tl.text = "Round " + str(round_i + 1) + "/" + str(NR) + "\nTime " + str(int(ceil(time_left))) + "s"
	lb_score.text = "Score " + str(score) + "\nx" + ("%.1f" % _mult()) + " | Streak " + str(streak)
	var carry_txt: String = "P1 hands empty"
	var p1: Pl = pl[0]
	if p1.carry >= 0:
		carry_txt = "P1 carries " + str(kind_name[p1.carry])
	var pot_txt: String = c_state
	if c_state == "stirring" or c_state == "ready":
		pot_txt += " " + str(c_stir) + "/" + str(need)
	var well_txt: String = "ready"
	if well_cd > 0.0:
		well_txt = ("%.1f" % well_cd) + "s"
	if phase == "title":
		lb_sub.text = "Press SPACE or ENTER to open the kitchen\nReady"
	else:
		lb_sub.text = carry_txt + " | Pot: " + pot_txt + "\nLives " + str(lives) + " | Served " + str(served) + "/" + str(int(_rf("quota"))) + " | Well " + well_txt
	var role_txt: String = "P2"
	if ai_role == 0:
		role_txt = "P1"
	var ai_txt: String = "OFF"
	if ai_on:
		ai_txt = "ON"
	lb_hint.text = "P1 WASD+SPACE: grab / drop / shoo   |   P2 Arrows+ENTER: crystal / stir / zap\nAI buddy (" + role_txt + "): " + ai_txt + "  [Tab]   R: restart"
	if phase == "title":
		lb_toast.text = "CRITTER BREW CAULDRON - press SPACE or ENTER"
		lb_toast.modulate.a = 1.0
	elif toast_t <= 0.0 and phase != "won" and phase != "lost":
		lb_toast.modulate.a = 0.0
	_update_rail(vs)

# ---------------------------------------------------------------- logic helpers
func _mult() -> float:
	return minf(_pf("maxMult"), 1.0 + _pf("comboStep") * float(streak))

func _multi_eq(a: Array, b: Array) -> bool:
	if a.size() != b.size():
		return false
	var c: Array = [0, 0, 0, 0]
	for k in a:
		c[int(k)] += 1
	for k in b:
		c[int(k)] -= 1
	for v in c:
		if int(v) != 0:
			return false
	return true

func _sub_multi(a: Array, b: Array) -> bool:
	var c: Array = [0, 0, 0, 0]
	for k in b:
		c[int(k)] += 1
	for k in a:
		c[int(k)] -= 1
		if int(c[int(k)]) < 0:
			return false
	return true

func _sorted_tickets() -> Array:
	var out: Array = tickets.duplicate()
	out.sort_custom(func(a: Ticket, b: Ticket) -> bool: return a.ttl < b.ttl)
	return out

func _remaining(t: Ticket) -> Array:
	var rem: Array = t.recipe.duplicate()
	for k in c_contents:
		var i: int = rem.find(k)
		if i >= 0:
			rem.remove_at(i)
	return rem

func _plan_ticket() -> Ticket:
	for t_obj in _sorted_tickets():
		var t: Ticket = t_obj
		if _sub_multi(c_contents, t.recipe):
			return t
	return null

func _plan_or_first() -> Ticket:
	var t: Ticket = _plan_ticket()
	if t == null and c_contents.is_empty():
		var s: Array = _sorted_tickets()
		if not s.is_empty():
			t = s[0]
	return t

func _locked() -> bool:
	return c_state == "stirring"

func _find_ticket(id: int) -> Ticket:
	for t_obj in tickets:
		var t: Ticket = t_obj
		if t.id == id:
			return t
	return null

func _eval_cauldron() -> void:
	if c_contents.is_empty():
		c_state = "empty"
		c_stir = 0
		c_brew_id = -1
		return
	var exact: Ticket = null
	var sub: bool = false
	for t_obj in _sorted_tickets():
		var t: Ticket = t_obj
		if exact == null and _multi_eq(c_contents, t.recipe):
			exact = t
		if _sub_multi(c_contents, t.recipe):
			sub = true
	if c_stir > 0 and c_brew_id >= 0:
		var bt: Ticket = _find_ticket(c_brew_id)
		if bt != null and _multi_eq(c_contents, bt.recipe):
			c_state = "stirring"
			return
		c_stir = 0
		c_brew_id = -1
	if exact != null:
		c_state = "ready"
		c_brew_id = exact.id
	elif sub:
		c_state = "filling"
		c_brew_id = -1
	else:
		if c_state != "sour":
			c_sour_t = _pf("sourFlush")
		c_state = "sour"
		c_brew_id = -1

func _add_ingredient(k: int, from_flight: bool) -> void:
	c_contents.append(k)
	c_pulse = 1.0
	_celebrate(cx, cz, kind_col[k], false)
	_sfx("crystal" if from_flight else "drop")
	_eval_cauldron()
	if c_state == "sour":
		var pen: int = int(_pf("sourPenalty"))
		score = maxi(0, score - pen)
		streak = 0
		_pop("FIZZLE! -" + str(pen), cx, cz, _col("#bef264"))
		_sfx("sour")
		shake = 0.4

func _serve() -> void:
	var t: Ticket = _find_ticket(c_brew_id)
	if t == null:
		c_stir = 0
		_eval_cauldron()
		return
	if since_serve > _pf("comboWindow"):
		streak = 0
	var m: float = _mult()
	var fresh: int = int(round(_pf("freshMax") * clampf(t.ttl / t.tmax, 0.0, 1.0)))
	var pts: int = int(round((_pf("perItem") * float(t.recipe.size()) + float(fresh)) * m))
	score += pts
	served += 1
	total_served += 1
	streak += 1
	best_streak = maxi(best_streak, streak)
	since_serve = 0.0
	tickets.erase(t)
	c_contents = []
	c_stir = 0
	c_brew_id = -1
	c_state = "empty"
	_celebrate(cx, cz, t.color, true)
	_sfx("serve")
	shake = 0.35
	var extra: String = ""
	if m > 1.0:
		extra = " x" + ("%.1f" % m)
	_pop("+" + str(pts) + extra, cx, cz + 0.5, _col("#fde047"))
	var nc: int = 1 + mini(2, streak - 1)
	for i in range(nc):
		_spawn_coin()
	if streak >= 2:
		_voice("guide_celebrate")
	if served >= int(_rf("quota")):
		_round_clear()

func _spawn_coin() -> void:
	var a: float = _rnd(0.0, TAU)
	var r: float = _rnd(2.2, 3.4)
	_spawn_coin_at(clampf(cx + cos(a) * r, -arena_x, arena_x), clampf(cz + 1.0 + sin(a) * r * 0.8, -arena_z, arena_z))

func _spawn_coin_at(x: float, z: float) -> void:
	for i in range(coin_pool.size()):
		var d: Dictionary = coin_pool[i]
		if not bool(d["used"]):
			d["used"] = true
			var c: Coin = Coin.new()
			c.x = clampf(x, -arena_x, arena_x)
			c.z = clampf(z, -arena_z, arena_z)
			c.ttl = _pf("coinLife")
			c.t = _rnd(0.0, 6.0)
			c.slot = i
			var v: Node3D = d["v"]
			v.visible = true
			v.position = Vector3(c.x, 0, c.z)
			coins.append(c)
			return

func _spawn_ticket() -> void:
	var pool: Array = (R.get("pool", [[0]]) as Array)[mini(round_i, (R.get("pool", [[0]]) as Array).size() - 1)]
	var pi: int = int(pool[rng.randi() % pool.size()])
	var pot: Dictionary = potions[mini(pi, potions.size() - 1)]
	var t: Ticket = Ticket.new()
	ticket_serial += 1
	t.id = ticket_serial
	t.pname = str(pot["name"])
	for rk in (pot["recipe"] as Array):
		t.recipe.append(int(rk))
	t.color = pot["color"]
	t.ttl = _rf("patience")
	t.tmax = t.ttl
	tickets.append(t)
	_eval_cauldron()
	if lamp_vis.size() > 0:
		_play(lamp_vis[0] as Node3D, "activate")
	_sfx("start")

func _spawn_gremlin() -> void:
	if gremlins.size() >= int(_rf("gremlinMax")):
		return
	for i in range(gremlin_pool.size()):
		var d: Dictionary = gremlin_pool[i]
		if bool(d["used"]):
			continue
		var side: float = _rnd(0.0, 1.0)
		var g: Gremlin = Gremlin.new()
		if side < 0.4:
			g.x = -11.8
			g.z = _rnd(-3.0, 4.0)
		elif side < 0.8:
			g.x = 11.8
			g.z = _rnd(-3.0, 4.0)
		else:
			g.x = _rnd(-8.0, 8.0)
			g.z = 7.4
		d["used"] = true
		g.slot = i
		g.hop_t = _rnd(0.0, 6.0)
		(d["v"] as Node3D).visible = true
		gremlins.append(g)
		gremlins_seen += 1
		if gremlins_seen == 1:
			_toast("Slime gremlins! P2: zap them!", 2.2)
			_voice("guide_fetch")
		_ring(g.x, g.z, _col("#4ade80"), 2.5, 0.6)
		return

func _free_gremlin_slot(g: Gremlin) -> void:
	var d: Dictionary = gremlin_pool[g.slot]
	d["used"] = false
	(d["v"] as Node3D).visible = false

func _kill_gremlin(g: Gremlin, zapped: bool) -> void:
	gremlins.erase(g)
	_free_gremlin_slot(g)
	if zapped:
		_celebrate(g.x, g.z, _col("#4ade80"), true)
		_sfx("zap")
		zaps += 1
		var zs: int = int(_pf("zapScore"))
		score += zs
		_pop("ZAP +" + str(zs), g.x, g.z, _col("#86efac"))
		if g.loot_t == "patch" and g.loot_i >= 0:
			var p: Patch = patches[g.loot_i]
			p.ready = true
			p.regrow_t = 0.0
			_pop("Saved!", p.x, p.z, _col("#a7f3d0"))
		_spawn_coin_at(g.x, g.z)

func _gremlin_target(g: Gremlin) -> void:
	var best_t: String = ""
	var best_i: int = -1
	var bd: float = 1e9
	for i in range(patches.size()):
		var p: Patch = patches[i]
		if p.ready:
			var d: float = Vector2(p.x - g.x, p.z - g.z).length()
			if d < bd:
				bd = d
				best_t = "patch"
				best_i = i
	if not c_contents.is_empty():
		var d2: float = Vector2(cx - g.x, cz - g.z).length() - 1.2
		if d2 < bd:
			bd = d2
			best_t = "cauldron"
			best_i = -1
	var p1: Pl = pl[0]
	if p1.carry >= 0:
		var d3: float = Vector2(p1.x - g.x, p1.z - g.z).length()
		if d3 < bd:
			bd = d3
			best_t = "player"
			best_i = -1
	g.tk_t = best_t
	g.tk_i = best_i

func _steal(g: Gremlin) -> void:
	var tt: String = g.tk_t
	var ti: int = g.tk_i
	if tt == "":
		return
	g.tk_t = ""
	g.rt = 0.0
	if tt == "patch":
		var p: Patch = patches[ti]
		if not p.ready:
			return
		p.ready = false
		p.regrow_t = _rf("regrow") + 1.5
		g.loot_t = "patch"
		g.loot_i = ti
	elif tt == "cauldron":
		if c_contents.is_empty():
			return
		c_contents.pop_back()
		c_stir = 0
		c_brew_id = -1
		g.loot_t = "cauldron"
		_eval_cauldron()
	elif tt == "player":
		var p1: Pl = pl[0]
		if p1.carry < 0:
			return
		g.loot_t = "carry"
		p1.carry = -1
	g.state = "flee"
	g.fx = 1.0 if g.x >= 0.0 else -1.0
	stolen += 1
	_sfx("steal")
	shake = 0.25
	_pop("Stolen!", g.x, g.z, _col("#fca5a5"))
	_burst(g.x, 0.8, g.z, _col("#4ade80"), 10, 3.0, 0.6)

func _update_gremlins(dt: float) -> void:
	var sp: float = _rf("gremlinSpeed")
	var p1: Pl = pl[0]
	for g_obj in gremlins.duplicate():
		var g: Gremlin = g_obj
		g.hop_t += dt * 9.0
		if g.stun > 0.0:
			g.stun -= dt
			continue
		if g.state == "hunt":
			g.rt -= dt
			var stale: bool = g.tk_t == ""
			if g.tk_t == "patch" and g.tk_i >= 0 and not (patches[g.tk_i] as Patch).ready:
				stale = true
			if g.rt <= 0.0 or stale:
				_gremlin_target(g)
				g.rt = 0.4
			var tx: float = cx
			var tz: float = cz + 2.6
			var reach: float = 0.3
			if g.tk_t == "patch":
				var pp: Patch = patches[g.tk_i]
				tx = pp.x
				tz = pp.z
				reach = 1.0
			elif g.tk_t == "cauldron":
				tx = cx
				tz = cz
				reach = c_r + 0.9
			elif g.tk_t == "player":
				tx = p1.x
				tz = p1.z
				reach = 1.0
			var dx: float = tx - g.x
			var dz: float = tz - g.z
			var d: float = sqrt(dx * dx + dz * dz)
			if d > reach:
				g.x += dx / d * sp * dt
				g.z += dz / d * sp * dt
				g.face = atan2(dx, dz)
			elif g.tk_t != "":
				_steal(g)
		else:
			g.x += g.fx * sp * 1.25 * dt
			g.face = atan2(g.fx, 0.0)
			if absf(g.x) > 11.9:
				_kill_gremlin(g, false)
				_pop("Got away...", clampf(g.x, -10.0, 10.0), g.z, _col("#fca5a5"))

func _update_coins(dt: float) -> void:
	for c_obj in coins.duplicate():
		var c: Coin = c_obj
		c.ttl -= dt
		c.t += dt * 3.0
		var got: int = -1
		for i in range(2):
			var p: Pl = pl[i]
			if Vector2(p.x - c.x, p.z - c.z).length() < 1.25:
				got = i
		var d: Dictionary = coin_pool[c.slot]
		var v: Node3D = d["v"]
		if got >= 0 or c.ttl <= 0.0:
			if got >= 0:
				var cv: int = int(_pf("coinValue"))
				score += cv
				coins_got += 1
				_sfx("coin")
				_burst(c.x, 0.8, c.z, _col("#fde047"), 8, 3.0, 0.5)
				_pop("+" + str(cv), c.x, c.z, _col("#fde047"))
			d["used"] = false
			v.visible = false
			coins.erase(c)
			continue
		v.position = Vector3(c.x, 0.5 + sin(c.t) * 0.12, c.z)
		v.rotation.y = c.t
		v.visible = c.ttl > 2.0 or int(floor(c.ttl * 6.0)) % 2 == 0

# ---------------------------------------------------------------- player actions
func _nearest_patch(me: Pl, ready_only: bool) -> int:
	var best: int = -1
	var bd: float = _pf("grabR")
	for i in range(patches.size()):
		var p: Patch = patches[i]
		if ready_only and not p.ready:
			continue
		var d: float = Vector2(p.x - me.x, p.z - me.z).length()
		if d < bd:
			bd = d
			best = i
	return best

func _nearest_gremlin(me: Pl, r: float) -> Gremlin:
	var best: Gremlin = null
	var bd: float = r
	for g_obj in gremlins:
		var g: Gremlin = g_obj
		var d: float = Vector2(g.x - me.x, g.z - me.z).length()
		if d < bd:
			bd = d
			best = g
	return best

func _p1_action(me: Pl) -> void:
	me.hop = 1.0
	if me.carry < 0:
		var i: int = _nearest_patch(me, true)
		if i >= 0:
			var p: Patch = patches[i]
			p.ready = false
			p.regrow_t = _rf("regrow")
			p.bounce = 1.0
			me.carry = p.kind
			_sfx("grab")
			_burst(p.x, 1.4, p.z, kind_col[p.kind], 12, 3.5, 0.6)
			_ring(p.x, p.z, kind_col[p.kind], 2.6, 0.5)
			return
		var g: Gremlin = _nearest_gremlin(me, _pf("shooR"))
		if g != null:
			g.stun = 1.3
			var dx: float = g.x - me.x
			var dz: float = g.z - me.z
			var d: float = maxf(0.1, sqrt(dx * dx + dz * dz))
			g.x += dx / d * 2.2
			g.z += dz / d * 2.2
			_sfx("deny")
			_ring(g.x, g.z, _col("#c4b5fd"), 2.2, 0.4)
			_pop("Shoo!", g.x, g.z, _col("#c4b5fd"))
		return
	var dc: float = Vector2(cx - me.x, cz - me.z).length()
	if dc < c_drop:
		if _locked():
			_sfx("deny")
			_pop("Busy stirring!", cx, cz, _col("#fca5a5"))
			return
		var k: int = me.carry
		me.carry = -1
		_add_ingredient(k, false)
		return
	var pi: int = _nearest_patch(me, false)
	if pi >= 0 and (patches[pi] as Patch).kind == me.carry:
		var pp: Patch = patches[pi]
		pp.ready = true
		pp.regrow_t = 0.0
		me.carry = -1
		_sfx("drop")
		return
	me.carry = -1
	_sfx("deny")
	_burst(me.x, 1.0, me.z, _col("#9ca3af"), 8, 2.0, 0.4)

func _p2_action(me: Pl) -> void:
	me.hop = 1.0
	var g: Gremlin = _nearest_gremlin(me, _pf("zapR"))
	if g != null and me.cd <= 0.0:
		me.cd = _pf("zapCd")
		_ring(me.x, me.z, _col("#86efac"), 3.0, 0.4)
		_kill_gremlin(g, true)
		return
	if Vector2(wx - me.x, wz - me.z).length() < w_use:
		if well_cd > 0.0:
			_sfx("deny")
			return
		var slot: int = -1
		for i in range(flight_nodes.size()):
			if not (flight_nodes[i] as MeshInstance3D).visible:
				slot = i
				break
		if slot < 0:
			return
		well_cd = w_cd
		(flight_nodes[slot] as MeshInstance3D).visible = true
		var f: Flight = Flight.new()
		f.slot = slot
		flights.append(f)
		_sfx("crystal")
		_ring(wx, wz, kind_col[3], 3.0, 0.6)
		_starburst(wx, 2.6, wz, kind_col[3], 3.0)
		return
	if Vector2(cx - me.x, cz - me.z).length() < c_stir_r and (c_state == "ready" or c_state == "stirring") and me.cd <= 0.0:
		me.cd = _pf("stirCd")
		c_stir += 1
		c_pulse = 1.0
		_sfx("stir")
		_burst(cx, 2.3, cz, _col("#fde68a"), 6, 2.5, 0.5)
		_eval_cauldron()
		if c_stir >= int(_rf("stirTaps")):
			_serve()

# ---------------------------------------------------------------- AI buddy
func _go_to(inp: Inp, me: Pl, tx: float, tz: float, stop: float) -> float:
	var dx: float = tx - me.x
	var dz: float = tz - me.z
	var d: float = sqrt(dx * dx + dz * dz)
	if d > stop:
		inp.x = dx / d
		inp.z = dz / d
	return d

func _ai_input(i: int, dt: float) -> Inp:
	var me: Pl = pl[i]
	var inp: Inp = Inp.new()
	me.tap -= dt
	if phase != "play":
		return inp
	var dist_c: float = Vector2(cx - me.x, cz - me.z).length()
	if i == 1:
		var g: Gremlin = _nearest_gremlin(me, _pf("zapR") * 0.85)
		if g != null and me.cd <= 0.0:
			inp.act = true
			return inp
		if c_state == "ready" or c_state == "stirring":
			_go_to(inp, me, cx + 1.2, cz + 1.5, 0.2)
			if dist_c < c_stir_r * 0.95 and me.tap <= 0.0:
				inp.act = true
				me.tap = 0.14
			return inp
		var pt: Ticket = _plan_or_first()
		var need_crystal: bool = pt != null and _remaining(pt).has(3) and flights.is_empty() and not _locked()
		if need_crystal:
			var d: float = _go_to(inp, me, wx - 1.5, wz + 0.3, 0.4)
			if d < 0.7 and well_cd <= 0.0:
				inp.act = true
			return inp
		var gc: Gremlin = _nearest_gremlin(me, 12.0)
		if gc != null:
			_go_to(inp, me, gc.x, gc.z, 1.4)
			return inp
		_go_to(inp, me, 2.6, 1.2, 0.6)
		return inp
	# P1 buddy: haul mushrooms
	var state: String = c_state
	if me.carry >= 0:
		var pt0: Ticket = _plan_or_first()
		if pt0 == null or not _remaining(pt0).has(me.carry):
			var bp: Patch = null
			for p_obj in patches:
				var pp: Patch = p_obj
				if pp.kind == me.carry:
					bp = pp
					break
			if bp != null:
				var d0: float = _go_to(inp, me, bp.x + 1.2, bp.z, 0.4)
				if d0 < 0.7 and me.tap <= 0.0:
					inp.act = true
					me.tap = 0.3
			return inp
		_go_to(inp, me, cx - 1.2, cz + 1.5, 0.2)
		if dist_c < c_drop * 0.95 and not _locked() and state != "ready" and state != "sour" and me.tap <= 0.0:
			inp.act = true
			me.tap = 0.3
		return inp
	var ptp: Ticket = _plan_or_first()
	if ptp != null and state != "ready" and state != "stirring" and state != "sour":
		var rem: Array = []
		for k in _remaining(ptp):
			if int(k) != 3:
				rem.append(k)
		if not rem.is_empty():
			var kk: int = int(rem[0])
			for q in rem:
				for p_obj in patches:
					var pq: Patch = p_obj
					if pq.kind == int(q) and pq.ready:
						kk = int(q)
						break
				if kk != int(rem[0]):
					break
			var tp: Patch = null
			for p_obj in patches:
				var pr: Patch = p_obj
				if pr.kind == kk:
					tp = pr
					break
			if tp != null:
				var d1: float = _go_to(inp, me, tp.x + 1.2, tp.z, 0.4)
				if d1 < 0.7 and tp.ready and me.tap <= 0.0:
					inp.act = true
					me.tap = 0.3
				return inp
	var gs: Gremlin = _nearest_gremlin(me, 7.0)
	if gs != null:
		var d2: float = _go_to(inp, me, gs.x, gs.z, 0.8)
		if d2 < _pf("shooR") * 0.8 and me.tap <= 0.0:
			inp.act = true
			me.tap = 0.5
		return inp
	_go_to(inp, me, -2.2, 1.8, 0.6)
	return inp

# ---------------------------------------------------------------- input
func _key_edge(code: int) -> bool:
	var now: bool = Input.is_key_pressed(code as Key)
	var was: bool = bool(prev_keys.get(code, false))
	prev_keys[code] = now
	return now and not was

func _human_input(i: int) -> Inp:
	var inp: Inp = Inp.new()
	var x: float = 0.0
	var z: float = 0.0
	if i == 0:
		if Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
			x -= 1.0
		if Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
			x += 1.0
		if Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
			z -= 1.0
		if Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
			z += 1.0
		inp.act = bool(edge.get("space", false)) or bool(edge.get("jump", false)) or bool(edge.get("accept", false))
	else:
		if Input.is_key_pressed(KEY_LEFT):
			x -= 1.0
		if Input.is_key_pressed(KEY_RIGHT):
			x += 1.0
		if Input.is_key_pressed(KEY_UP):
			z -= 1.0
		if Input.is_key_pressed(KEY_DOWN):
			z += 1.0
		inp.act = bool(edge.get("enter", false))
	# gamepads: device 0 -> P1, 1 -> P2, extra pads fold in (index mod 2)
	for dev_v in Input.get_connected_joypads():
		var dev: int = int(dev_v)
		if dev % 2 != i:
			continue
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var az: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			ax = -1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			ax = 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
			az = -1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			az = 1.0
		if Vector2(ax, az).length() < 0.18:
			ax = 0.0
			az = 0.0
		x += ax
		z += az
		var a_now: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		var a_was: bool = bool(pad_prev.get(dev, false))
		pad_prev[dev] = a_now
		if a_now and not a_was:
			inp.act = true
	var v: Vector2 = Vector2(x, z)
	if v.length() > 1.0:
		v = v.normalized()
	inp.x = v.x
	inp.z = v.y
	if v.length() > 0.01 or inp.act:
		seen[i] = true
	return inp

# ---------------------------------------------------------------- phases
func _reset_world() -> void:
	tickets.clear()
	for f_obj in flights:
		var f: Flight = f_obj
		(flight_nodes[f.slot] as MeshInstance3D).visible = false
	flights.clear()
	for g_obj in gremlins.duplicate():
		_kill_gremlin(g_obj as Gremlin, false)
	for c_obj in coins.duplicate():
		var c: Coin = c_obj
		var d: Dictionary = coin_pool[c.slot]
		d["used"] = false
		(d["v"] as Node3D).visible = false
	coins.clear()
	c_contents = []
	c_stir = 0
	c_state = "empty"
	c_sour_t = 0.0
	c_brew_id = -1
	c_pulse = 0.0
	for p_obj in patches:
		var p: Patch = p_obj
		p.ready = true
		p.regrow_t = 0.0
		p.bounce = 0.0
	well_cd = 0.0
	var starts: Array = [P.get("p1Start", {}), P.get("p2Start", {})]
	for i in range(2):
		var me: Pl = pl[i]
		var sd: Dictionary = starts[i]
		me.x = float(sd.get("x", 0.0))
		me.z = float(sd.get("z", 0.0))
		me.vx = 0.0
		me.vz = 0.0
		me.carry = -1
		me.cd = 0.0
		me.hop = 0.0
		me.body.position = Vector3(me.x, 0.92, me.z)

func _begin_round(r: int) -> void:
	round_i = r
	served = 0
	time_left = _rf("time")
	ticket_t = 0.4
	gremlin_t = 9.0
	since_serve = 99.0
	_reset_world()
	phase = "brief"
	phase_t = 0.0
	_toast("ROUND " + str(r + 1) + " - serve " + str(int(_rf("quota"))) + " potions!", _pf("briefTime"))
	_voice("guide_party_start")
	_sfx("start")

func _start_game() -> void:
	rng.seed = int(P.get("seed", 1))
	score = 0
	lives = int(_pf("lives"))
	streak = 0
	best_streak = 0
	total_served = 0
	zaps = 0
	stolen = 0
	coins_got = 0
	won = false
	lost = false
	gremlins_seen = 0
	ticket_serial = 0
	shake = 0.0
	_begin_round(0)
	_voice("guide_coop_join", true)

func _round_clear() -> void:
	var bonus: int = int(_pf("roundBonus")) + int(floor(time_left)) * int(_pf("timeBonusPerSec"))
	score += bonus
	phase = "clear"
	phase_t = 0.0
	_celebrate(cx, cz, _col("#fde047"), true)
	_celebrate(cx - 3.0, cz + 2.0, _col("#f0abfc"), true)
	_celebrate(cx + 3.0, cz + 2.0, _col("#67e8f9"), true)
	_toast("ROUND CLEAR! +" + str(bonus), _pf("clearTime"))
	_sfx("clear")
	_voice("guide_celebrate")

func _lose_game(why_txt: String) -> void:
	if phase == "lost":
		return
	phase = "lost"
	phase_t = 0.0
	lost = true
	_sfx("lose")
	_toast(why_txt + "  Press SPACE / ENTER / R to retry", 99.0)
	_voice("guide_follow")

func _win_game() -> void:
	phase = "won"
	phase_t = 0.0
	won = true
	_sfx("win")
	_voice("guide_party_win", true)
	var cols: Array = ["#fde047", "#f0abfc", "#67e8f9", "#a3e635", "#fb7185"]
	for i in range(5):
		_celebrate(cx + _rnd(-5.0, 5.0), cz + _rnd(-1.0, 4.0), _col(str(cols[i])), true)
	_toast("ALL ORDERS BREWED! Score " + str(score) + "  (SPACE / R to play again)", 99.0)

func _update_play(dt: float) -> void:
	time_left -= dt
	since_serve += dt
	if time_left <= 0.0:
		time_left = 0.0
		_lose_game("CLOSING TIME!")
		return
	ticket_t -= dt
	if ticket_t <= 0.0 and tickets.size() < int(_rf("maxTickets")) and served + tickets.size() < int(_rf("quota")):
		_spawn_ticket()
		ticket_t = _rf("ticketGap")
	for t_obj in tickets.duplicate():
		var t: Ticket = t_obj
		t.ttl -= dt
		if t.ttl <= 0.0:
			tickets.erase(t)
			lives -= 1
			streak = 0
			_sfx("expire")
			shake = 0.5
			_pop("ORDER LOST", cx, cz + 1.0, _col("#fca5a5"))
			_eval_cauldron()
			if lives <= 0:
				_lose_game("NO PATIENCE LEFT!")
				return
	gremlin_t -= dt
	if gremlin_t <= 0.0:
		_spawn_gremlin()
		gremlin_t = _rf("gremlinGap") * _rnd(0.8, 1.25)
	_update_gremlins(dt)
	_update_coins(dt)
	for p_obj in patches:
		var p: Patch = p_obj
		if not p.ready:
			p.regrow_t -= dt
			if p.regrow_t <= 0.0:
				p.ready = true
				_ring(p.x, p.z, kind_col[p.kind], 2.4, 0.5)
	well_cd = maxf(0.0, well_cd - dt)
	for f_obj in flights.duplicate():
		var f: Flight = f_obj
		f.t += dt
		var u: float = clampf(f.t / w_flight, 0.0, 1.0)
		var fn: MeshInstance3D = flight_nodes[f.slot]
		fn.position = Vector3(_lerpf2(wx, cx, u), _lerpf2(2.6, 2.4, u) + 4.0 * 3.2 * u * (1.0 - u), _lerpf2(wz, cz, u))
		fn.rotation.y += dt * 8.0
		if u >= 1.0:
			fn.visible = false
			flights.erase(f)
			if _locked():
				_sfx("deny")
				_pop("Fizzled", cx, cz, _col("#fca5a5"))
			else:
				_add_ingredient(3, true)
	_eval_cauldron()
	if c_state == "sour":
		c_sour_t -= dt
		if c_sour_t <= 0.0:
			c_contents = []
			c_stir = 0
			_burst(cx, 2.3, cz, _col("#84cc16"), 20, 3.0, 0.8)
			_eval_cauldron()

func _step(dt: float) -> void:
	phase_t += dt
	t_now += dt
	shake = maxf(0.0, shake - dt * 1.5)
	if toast_t > 0.0:
		toast_t -= dt
		if toast_t <= 0.0 and phase != "won" and phase != "lost" and phase != "title":
			lb_toast.modulate.a = 0.0
	# edges
	edge["space"] = _key_edge(KEY_SPACE)
	edge["enter"] = _key_edge(KEY_ENTER)
	edge["tab"] = _key_edge(KEY_TAB)
	edge["r"] = _key_edge(KEY_R)
	edge["jump"] = Input.is_action_just_pressed("jump") and not Input.is_key_pressed(KEY_ENTER)
	edge["accept"] = Input.is_action_just_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER)
	if bool(edge["tab"]):
		ai_manual = true
		ai_on = not ai_on
	if bool(edge["r"]):
		_start_game()
		return
	if not ai_manual:
		ai_on = not (bool(seen[0]) and bool(seen[1]))
	ai_role = 0 if (bool(seen[1]) and not bool(seen[0])) else 1
	var hum: Array = [_human_input(0), _human_input(1)]
	var ins: Array = []
	for i in range(2):
		if ai_on and ai_role == i:
			ins.append(_ai_input(i, dt))
		else:
			ins.append(hum[i])
	var any_act: bool = (ins[0] as Inp).act or (ins[1] as Inp).act
	if phase == "title":
		if any_act or phase_t > _pf("titleAuto"):
			_start_game()
	elif phase == "won" or phase == "lost":
		if phase_t > 1.0 and (bool(edge["space"]) or bool(edge["enter"]) or any_act):
			_start_game()
	elif phase == "brief":
		if phase_t > _pf("briefTime"):
			phase = "play"
			phase_t = 0.0
	elif phase == "clear":
		if phase_t > _pf("clearTime"):
			if round_i + 1 < NR:
				_begin_round(round_i + 1)
			else:
				_win_game()
	# players
	var spd: Dictionary = P.get("speeds", {})
	for i in range(2):
		var me: Pl = pl[i]
		var inp: Inp = ins[i]
		var sp: float = float(spd.get("p1" if i == 0 else "p2", 7.0))
		me.vx += (inp.x * sp - me.vx) * minf(1.0, dt * 14.0)
		me.vz += (inp.z * sp - me.vz) * minf(1.0, dt * 14.0)
		me.body.velocity = Vector3(me.vx, -1.0, me.vz)
		me.body.move_and_slide()
		me.x = clampf(me.body.position.x, -arena_x, arena_x)
		me.z = clampf(me.body.position.z, -arena_z, arena_z)
		var dx: float = me.x - cx
		var dz: float = me.z - cz
		var d: float = sqrt(dx * dx + dz * dz)
		if d < c_r + 0.55:
			if d < 0.01:
				dx = 0.0
				dz = 1.0
				d = 1.0
			me.x = cx + dx / d * (c_r + 0.55)
			me.z = cz + dz / d * (c_r + 0.55)
		dx = me.x - wx
		dz = me.z - wz
		d = sqrt(dx * dx + dz * dz)
		if d < 1.5:
			if d < 0.01:
				dx = 0.0
				dz = 1.0
				d = 1.0
			me.x = wx + dx / d * 1.5
			me.z = wz + dz / d * 1.5
		me.body.position = Vector3(me.x, 0.92, me.z)
		me.speed = sqrt(me.vx * me.vx + me.vz * me.vz)
		if me.speed > 0.4:
			me.face = lerp_angle(me.face, atan2(me.vx, me.vz), clampf(dt * 14.0, 0.0, 1.0))
		me.cd = maxf(0.0, me.cd - dt)
		me.hop = maxf(0.0, me.hop - dt * 4.0)
		if inp.act and phase == "play":
			if i == 0:
				_p1_action(me)
			else:
				_p2_action(me)
	if phase == "play":
		_update_play(dt)
	elif phase == "brief" or phase == "clear":
		_update_coins(dt)

func _animate(dt: float) -> void:
	var t: float = t_now
	for i in range(2):
		var me: Pl = pl[i]
		me.vis.position = Vector3(me.x, sin(me.hop * PI) * 0.5, me.z)
		me.vis.rotation.y = me.face
		if me.vis.has_meta("ap"):
			_play(me.vis, "walk" if me.speed > 0.6 else "idle")
		me.tag.position = Vector3(me.x, 3.2, me.z)
		var is_ai: bool = ai_on and ai_role == i
		var base_txt: String = "P1" if i == 0 else "P2"
		var tag_txt: String = base_txt
		if is_ai:
			tag_txt += " AI"
		if me.tag.text != tag_txt:
			me.tag.text = tag_txt
		if me.carry >= 0:
			me.orb.visible = true
			me.orb.position = Vector3(me.x, 2.6 + sin(t * 6.0) * 0.08, me.z)
			var mat: StandardMaterial3D = me.orb.material_override as StandardMaterial3D
			mat.albedo_color = kind_col[me.carry]
			mat.emission = kind_col[me.carry]
		else:
			me.orb.visible = false
	for i in range(patches.size()):
		var p: Patch = patches[i]
		p.bounce = maxf(0.0, p.bounce - dt * 2.2)
		var sq: float = 1.0 + sin(p.bounce * 12.0) * 0.25 * p.bounce
		var inv: float = 1.0 / sqrt(sq)
		p.vis.scale = Vector3(inv, sq, inv)
		p.orb.visible = p.ready
		p.orb.position = Vector3(p.x, 2.3 + sin(t * 3.0 + float(i)) * 0.15, p.z)
		var rc: Color = kind_col[p.kind]
		var pra: float = 0.25
		if p.ready:
			pra = 0.8
		var prm: StandardMaterial3D = p.ring.material_override as StandardMaterial3D
		prm.albedo_color = Color(rc.r, rc.g, rc.b, pra)
	for lv in lamp_vis:
		_idle_if_stopped(lv as Node3D)
	c_pulse = maxf(0.0, c_pulse - dt * 3.0)
	var lc: Color = _col("#312e81")
	if c_state == "sour":
		lc = _col("#4d7c0f")
	elif not c_contents.is_empty():
		lc = Color(0, 0, 0)
		for k in c_contents:
			var kc: Color = kind_col[int(k)]
			lc = Color(lc.r + kc.r, lc.g + kc.g, lc.b + kc.b)
		var inv_n: float = 1.0 / float(c_contents.size())
		lc = Color(lc.r * inv_n, lc.g * inv_n, lc.b * inv_n)
	liquid_mat.albedo_color = lc
	liquid_mat.emission = lc
	var need: float = maxf(1.0, _rf("stirTaps"))
	var em: float = 0.5 + c_pulse * 1.2 + float(c_stir) / need
	if c_state == "ready":
		em += 0.6 + sin(t * 10.0) * 0.4
	liquid_mat.emission_energy_multiplier = em
	liquid.position.y = 2.2 + sin(t * 5.0) * 0.02
	var spin: float = 1.0
	if c_state == "stirring":
		spin = 6.0 + 10.0 * float(c_stir) / need
	spoon.rotation.y += dt * spin
	spoon.position = Vector3(cos(t * 3.0) * 0.2, 2.4, sin(t * 3.0) * 0.2)
	var ra: float = 0.4
	if c_state == "ready":
		ra = 0.6 + sin(t * 10.0) * 0.3
	var crm: StandardMaterial3D = c_ring.material_override as StandardMaterial3D
	crm.albedo_color.a = ra
	fire_light.light_energy = 2.4 + sin(t * 17.0) * 0.4 + sin(t * 9.3) * 0.3
	for i in range(lamp_lights.size()):
		(lamp_lights[i] as OmniLight3D).light_energy = 1.4 + sin(t * 2.1 + float(i) * 2.0) * 0.2
	for i in range(content_orbs.size()):
		var o: MeshInstance3D = content_orbs[i]
		if i >= c_contents.size():
			o.visible = false
			continue
		var a: float = t * 1.5 + float(i) * (TAU / maxf(3.0, float(c_contents.size())))
		o.visible = true
		o.position = Vector3(cx + cos(a) * 0.65, 3.0 + sin(t * 3.0 + float(i)) * 0.1, cz + sin(a) * 0.65)
		var om: StandardMaterial3D = o.material_override as StandardMaterial3D
		var ok: Color = kind_col[int(c_contents[i])]
		om.albedo_color = ok
		om.emission = ok
	if c_state != "empty" and _rnd(0.0, 1.0) < dt * 14.0:
		_burst(cx + _rnd(-0.6, 0.6), 2.3, cz + _rnd(-0.6, 0.6), lc, 1, 1.2, 0.6)
	well_orb.visible = well_cd <= 0.0
	well_orb.position = Vector3(wx, 3.7 + sin(t * 3.0) * 0.15, wz)
	well_orb.rotation.y = t * 2.0
	var wc: Color = kind_col[3]
	var wa: float = 0.15
	if well_cd <= 0.0:
		wa = 0.5 + sin(t * 6.0) * 0.15
	var wrm: StandardMaterial3D = w_ring.material_override as StandardMaterial3D
	wrm.albedo_color = Color(wc.r, wc.g, wc.b, wa)
	for g_obj in gremlins:
		var g: Gremlin = g_obj
		var gv: Node3D = (gremlin_pool[g.slot] as Dictionary)["v"]
		gv.position = Vector3(g.x, absf(sin(g.hop_t)) * 0.35, g.z)
		gv.rotation.y = g.face
		var gs: float = 1.0
		if g.stun > 0.0:
			gs = 1.0 + sin(t * 40.0) * 0.08
		gv.scale = Vector3(gs, gs, gs)
	var sh: float = shake * 0.35
	cam.position = Vector3(_rnd(-0.5, 0.5) * sh, 13.2 + _rnd(-0.5, 0.5) * sh, 12.2)
	cam.look_at(Vector3(0, 0.4, -0.3))
	_update_fx(dt)

func _process(delta: float) -> void:
	var dt: float = clampf(delta, 0.0, 0.05)
	_step(dt)
	if cam != null:
		_animate(dt)
		_update_hud()
