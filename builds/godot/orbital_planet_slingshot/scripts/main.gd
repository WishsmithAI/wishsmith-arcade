# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Pocket Solar Slingshot (orbital_planet_slingshot), Godot 4 target.
## P1 flies the retro rocket (CharacterBody3D, WASD thrust + Space boost) through planetary gravity wells.
## P2 (Arrows + Enter) drops gravity buoys and toggles warp rings so comets are slung into the goal portal.
## The play field is the x/y plane (z = 0); the dusty floor StaticBody3D has its top surface at y = 0.

const RECIPE_JSON: String = "{\"id\":\"orbital_planet_slingshot\",\"title\":\"Pocket Solar Slingshot\",\"genre\":\"orbital_planet_slingshot\",\"theme\":{\"sky\":\"#0b1026\",\"ground\":\"#2a2f55\",\"accent\":\"#a5b4fc\"},\"params\":{\"field_w\":40,\"field_h\":22,\"step_dt\":0.016667,\"soft\":1.4,\"rocket_r\":0.6,\"rocket_thrust\":9.5,\"rocket_max_speed\":14,\"rocket_drag\":0.04,\"bounce\":0.35,\"fuel_max\":100,\"fuel_use\":24,\"fuel_regen\":7,\"boost_impulse\":5.5,\"boost_cost\":22,\"boost_cooldown\":1.1,\"shields\":3,\"invuln\":1.6,\"comet_r\":0.5,\"comet_life\":22,\"comet_jitter\":[0,0.07,-0.07,0.03,-0.04],\"portal_r\":1.9,\"coin_r\":1,\"coin_fuel\":22,\"buoy_gm\":46,\"buoy_range\":9,\"buoy_soft\":1,\"ring_r\":1.2,\"ring_cd\":0.6,\"nudge_cd\":0.35,\"cursor_speed\":15,\"snap_r\":1.6,\"sling_band\":2.4,\"sling_close\":1.5,\"sling_cd\":4,\"coin_points\":100,\"comet_points\":500,\"sling_points\":250,\"pass_points\":100,\"clear_points\":1000,\"shield_points\":300,\"time_bonus\":20,\"combo_window\":6,\"combo_max\":5,\"predict_steps\":150,\"predict_stride\":5,\"ai_plan_secs\":0.9,\"ai_idle_secs\":1.3,\"buoys_max\":[3,3,4],\"quotas\":[3,4,5],\"supply\":[8,9,10],\"interval\":[6,5.2,4.6],\"par_time\":[70,95,120],\"stage_names\":[\"Pebble Pass\",\"Twin Moons\",\"Ringed Giant\"],\"tips\":[\"Closer to a planet = stronger pull!\",\"Gravity pulls harder the closer you get - fly wide to stay safe.\",\"A slingshot swings you around a planet and flings you faster.\",\"Buoys are mini gravity wells: P2 can bend a comet toward the portal.\",\"Heavier planets pull harder. Try going around the big one.\",\"Warp rings link two places - the comet keeps its speed!\"],\"stages\":[{\"start\":[5,6],\"portal\":[35,14],\"launcher\":[3,17,7.5,-2.2],\"planets\":[[19,10,80,1.9,0]],\"rings\":[],\"coins\":[[10,12],[14,5],[24,16],[28,8],[32,19]]},{\"start\":[4,4],\"portal\":[35,5],\"launcher\":[3,18,8,-2],\"planets\":[[14,12,70,1.7,1],[27,9,90,2.1,2]],\"rings\":[[8,6,31,17]],\"coins\":[[8,15],[20,4],[21,17],[33,11],[37,18],[11,8]]},{\"start\":[4,18],\"portal\":[36,4],\"launcher\":[3,19,8,-1.5],\"planets\":[[20,11,150,2.6,3],[10,15,50,1.3,4],[31,6,60,1.5,1]],\"rings\":[[6,10,34,11],[14,4,26,18]],\"coins\":[[7,6],[13,19],[27,14],[36,9],[22,3],[30,20],[17,8]]}]}}"

class Body:
	var x: float = 0.0; var y: float = 0.0; var vx: float = 0.0; var vy: float = 0.0; var fuel: float = 100.0; var wcd: float = 0.0; var age: float = 0.0
	var ring: int = -1

class World:
	var planets: Array = []; var pcol: Array = []; var rings: Array = []; var buoys: Array = []; var portal: Vector2 = Vector2.ZERO
	var launcher: Array = []

class Ent:
	var kind: String = ""; var size: float = 1.0; var node: Node3D = null; var wrap: Node3D = null; var anim: AnimationPlayer = null
	var idle_clip: String = ""; var act_clip: String = ""; var decor: bool = false

const ASSET_IDS: Dictionary = {
	"rocket": "vehicle_rocket_retro", "kid": "human_astronaut_kid", "portal": "landmark_magic_portal", "coin": "plat_star_coin",
	"island": "plat_floating_island", "lantern": "anim_cozy_lantern_sway", "cannon": "party_cannon_confetti", "racer": "anim_hero_racer"
}
const ASSET_SIZE: Dictionary = {"rocket": 2.1, "kid": 1.9, "portal": 4.6, "coin": 1.2, "island": 1.5, "lantern": 1.6, "cannon": 2.2, "racer": 2.2}
const ASSET_CLIPS: Dictionary = {"kid": ["wave", "idle"], "portal": ["pulse", "idle"], "lantern": ["idle"], "racer": ["idle"]}
const PCOL: Array = ["#fbbf77", "#7dd3fc", "#f9a8d4", "#c4b5fd", "#86efac"]
const PLAN_K: int = 1
const PLAN_H: float = 0.0333333

var P: Dictionary = {}; var TH: Dictionary = {}; var ST: Array = []; var FW: float = 40.0; var FH: float = 22.0; var q_soft: float = 1.4
var q_bgm: float = 46.0; var q_brange: float = 9.0; var q_bsoft: float = 1.0; var q_ringr: float = 1.2; var q_ringcd: float = 0.6
var q_cr: float = 0.5; var q_pr: float = 1.9; var q_rr: float = 0.6; var q_thrust: float = 9.5; var q_drag: float = 0.04; var q_maxv: float = 14.0

# game state
var phase: String = "intro"; var t: float = 0.0; var intro_t: float = 0.0; var score: int = 0; var combo: int = 0; var combo_t: float = 0.0
var combo_peak: int = 0; var best: int = 0; var si: int = 0; var stage_t: float = 0.0; var hint_text: String = ""; var hint_t: float = 0.0
var ai_on: bool = true; var ai_manual: bool = false; var ai_role: String = "BOTH"; var w: World = null; var comets: Array = []; var delivered: int = 0
var launched: int = 0; var launch_t: float = 2.0; var coins_on: Array = []; var coins_got: int = 0; var slings: int = 0; var run_comets: int = 0
var boost_cd: float = 0.0; var end_t: float = 0.0; var cur: Vector2 = Vector2(20.0, 11.0); var shake: float = 0.0; var last_portal_hint: float = -9.0
var banner_text: String = ""; var seen_p1: bool = false; var seen_p2: bool = false; var last_h1: float = -99.0; var last_h2: float = -99.0
var tab_prev: bool = false; var r_prev: bool = false; var enter_prev: bool = false; var in_tx: float = 0.0; var in_ty: float = 0.0
var in_boost: bool = false; var in_cx: float = 0.0; var in_cy: float = 0.0; var in_act: bool = false; var in_act_edge: bool = false

# rocket
var rk: Body = null; var rk_ang: float = 1.5708; var rk_shield: int = 3; var rk_inv: float = 0.0; var rk_thrusting: bool = false
var rk_near: Array = []; var rk_near_cd: Array = []; var rk_nudge_cd: float = 0.0

# ai
var a1_d: Vector2 = Vector2.ZERO; var a1_t: float = 0.0; var a2_act: Dictionary = {}; var a2_t: float = 0.5; var a2_presses: int = 0
var a2_pt: float = 0.0; var plan_on: bool = false; var plan_acts: Array = []; var plan_i: int = 0; var plan_best: Dictionary = {}
var plan_best_s: float = 0.0; var plan_w: World = null; var plan_comets: Array = []

# scene nodes
var cam: Camera3D = null; var env: Environment = null; var rocket_body: CharacterBody3D = null; var rocket_ent: Ent = null; var kid_ent: Ent = null
var racer_ent: Ent = null; var portal_ent: Ent = null; var cannon_ent: Ent = null; var stage_root: Node3D = null; var pviz: Array = []
var rviz: Array = []; var coin_ents: Array = []; var buoy_pool: Array = []; var comet_pool: Array = []; var dots_r: Array = []; var dots_c: Array = []
var cursor_node: Node3D = null; var cursor_mats: Array = []; var flame: MeshInstance3D = null; var shield_mat: StandardMaterial3D = null
var portal_glow: MeshInstance3D = null; var portal_glow_mat: StandardMaterial3D = null; var tex_glow: GradientTexture2D = null
var rng: RandomNumberGenerator = null; var fx_star: Array = []; var fx_ring: Array = []; var fx_smat: Array = []; var fx_rmat: Array = []
var fx_t: Array = []; var fx_life: Array = []; var fx_sc: Array = []; var fx_head: int = 0; var exhaust: Array = []; var exhaust_t: Array = []
var exhaust_v: Array = []; var ex_head: int = 0; var pops: Array = []; var pop_head: int = 0; var hud_tl: Label = null; var hud_hint: Label = null
var hud_score: Label = null; var hud_sub: Label = null; var hud_banner: Label = null; var hud_t: float = 0.0; var arc_cd: float = 0.0

# audio / glb
var sfx: Node = null; var sfx_script: Resource = null; var sfx_life: float = 0.0; var bark_player: AudioStreamPlayer = null
var bark_at: Dictionary = {}; var _gltf_docs: Array = []; var _gltf_states: Array = []; var _gltf_cache: Dictionary = {}

func _pf(k: String) -> float:
	return float(P.get(k, 0.0))

func _pi(k: String, i: int) -> float:
	var a: Array = P.get(k, [0.0])
	if a.size() == 0:
		return 0.0
	return float(a[mini(i, a.size() - 1)])

func _col(hex: String) -> Color:
	return Color.html(hex)

# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON); var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {}); TH = root_d.get("theme", {}); ST = P.get("stages", []); FW = _pf("field_w"); FH = _pf("field_h"); q_soft = _pf("soft")
	q_bgm = _pf("buoy_gm"); q_brange = _pf("buoy_range"); q_bsoft = _pf("buoy_soft"); q_ringr = _pf("ring_r"); q_ringcd = _pf("ring_cd")
	q_cr = _pf("comet_r"); q_pr = _pf("portal_r"); q_rr = _pf("rocket_r"); q_thrust = _pf("rocket_thrust"); q_drag = _pf("rocket_drag")
	q_maxv = _pf("rocket_max_speed"); rng = RandomNumberGenerator.new(); rng.seed = 987654
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	bark_player = AudioStreamPlayer.new(); add_child(bark_player); _make_textures(); _setup_env(); _build_backdrop(); _build_actors(); _build_fx()
	_build_hud(); _load_stage(0); _layout_hud()

func _make_textures() -> void:
	var g := Gradient.new(); g.set_color(0, Color(1, 1, 1, 1)); g.set_color(1, Color(1, 1, 1, 0)); tex_glow = GradientTexture2D.new()
	tex_glow.gradient = g; tex_glow.fill = GradientTexture2D.FILL_RADIAL; tex_glow.fill_from = Vector2(0.5, 0.5); tex_glow.fill_to = Vector2(1.0, 0.5)
	tex_glow.width = 64; tex_glow.height = 64

func _mat(c: Color, rough: float = 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough
	return m

func _glow_mat(c: Color, glow: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.albedo_color = c
	if glow:
		m.albedo_texture = tex_glow; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	return m

# every procedural mesh is decoration: tag it so floating / buried checks stay quiet
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = m; mi.position = pos; mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; parent.add_child(mi)
	return mi

func _quad(sz: float, m: Material, parent: Node, pos: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var q := QuadMesh.new(); q.size = Vector2(sz, sz)
	return _mi(q, m, pos, parent)

func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new(); s.radius = r; s.height = r * 2.0; s.radial_segments = 14; s.rings = 7
	var mi: MeshInstance3D = _mi(s, _mat(c), pos, parent); mi.scale = sc
	return mi

func _box(size: Vector3, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var b := BoxMesh.new(); b.size = size
	return _mi(b, _mat(c), pos, parent)

func _cyl(rt: float, rb: float, h: float, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var cy := CylinderMesh.new(); cy.top_radius = rt; cy.bottom_radius = rb; cy.height = h; cy.radial_segments = 12
	return _mi(cy, _mat(c), pos, parent)

func _torus(ri: float, ro: float, m: Material, parent: Node) -> MeshInstance3D:
	var tm := TorusMesh.new(); tm.inner_radius = ri; tm.outer_radius = ro; tm.rings = 28; tm.ring_segments = 6
	var mi: MeshInstance3D = _mi(tm, m, Vector3.ZERO, parent); mi.rotation.x = PI / 2.0
	return mi

func _ring_mesh(r0: float, r1: float, segs: int) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(segs):
		var a0: float = TAU * float(i) / float(segs); var a1: float = TAU * float(i + 1) / float(segs); var p00 := Vector3(cos(a0) * r0, sin(a0) * r0, 0.0)
		var p01 := Vector3(cos(a0) * r1, sin(a0) * r1, 0.0); var p10 := Vector3(cos(a1) * r0, sin(a1) * r0, 0.0)
		var p11 := Vector3(cos(a1) * r1, sin(a1) * r1, 0.0); st.add_vertex(p00); st.add_vertex(p01); st.add_vertex(p11); st.add_vertex(p00)
		st.add_vertex(p11); st.add_vertex(p10)
	return st.commit()

func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var b: Node3D = null
	if kind == "character":
		b = CharacterBody3D.new()
	else:
		b = StaticBody3D.new()
	var cs := CollisionShape3D.new(); cs.shape = shape; b.add_child(cs); b.position = pos
	return b

func _sph_shape(r: float) -> SphereShape3D:
	var s := SphereShape3D.new(); s.radius = r
	return s

func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm); remove_child(old); old.free()

func _setup_env() -> void:
	_clear_named("WorldEnvironment"); _clear_named("Camera3D"); _clear_named("Floor"); _clear_named("Rocket"); var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"; env = Environment.new(); env.background_mode = Environment.BG_COLOR
	env.background_color = _col(String(TH.get("sky", "#0b1026")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#8ea2ff")
	env.ambient_light_energy = 0.6; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.12; env.glow_enabled = true
	env.glow_intensity = 0.6; we.environment = env; add_child(we); var key := DirectionalLight3D.new()
	key.light_color = _col("#fff0d2")
	key.light_energy = 1.1; add_child(key); key.rotation_degrees = Vector3(-50.0, 20.0, 0.0); var rim := DirectionalLight3D.new()
	rim.light_color = _col("#ffc89a")
	rim.light_energy = 0.7; add_child(rim); rim.rotation_degrees = Vector3(-20.0, 200.0, 0.0); cam = Camera3D.new(); cam.name = "Camera3D"
	cam.fov = 45.0; cam.near = 0.5; cam.far = 200.0; cam.position = Vector3(FW / 2.0, 11.6, 34.0); add_child(cam)
	cam.look_at(Vector3(FW / 2.0, 11.0, 0.0), Vector3.UP); cam.current = true

func _build_backdrop() -> void:
	var verts := PackedVector3Array(); var cols := PackedColorArray()
	for i in range(360):
		verts.append(Vector3(-20.0 + rng.randf() * 80.0, -2.0 + rng.randf() * 40.0, -30.0 - rng.randf() * 30.0))
		cols.append(Color.from_hsv(0.55 + rng.randf() * 0.25, 0.35, 0.8 + rng.randf() * 0.2))
	var arrays: Array = []; arrays.resize(Mesh.ARRAY_MAX); arrays[Mesh.ARRAY_VERTEX] = verts; arrays[Mesh.ARRAY_COLOR] = cols; var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_POINTS, arrays); var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.vertex_color_use_as_albedo = true; sm.use_point_size = true; sm.point_size = 3.0; _mi(am, sm, Vector3.ZERO, self)
	# floor: top surface at y = 0
	var fl: Node3D = _make_body("static", _box_shape(Vector3(70.0, 1.0, 14.0)), Vector3(FW / 2.0, -0.5, 0.0)); fl.name = "Floor"; add_child(fl)
	var fm := BoxMesh.new(); fm.size = Vector3(70.0, 1.0, 14.0)
	_mi(fm, _mat(_col(String(TH.get("ground", "#2a2f55"))), 0.95), Vector3.ZERO, fl)
	for i in range(22):
		var s: MeshInstance3D = _sph(1.0, _col("#3a4070") if i % 2 == 0 else _col(String(TH.get("ground", "#2a2f55"))), Vector3(0.8 + rng.randf() * 1.6, 0.18 + rng.randf() * 0.25, 0.7 + rng.randf()), Vector3(-4.0 + rng.randf() * 48.0, -0.1, -4.0 + rng.randf() * 8.0), self)
		s.set_meta("allow_float", true)

func _box_shape(size: Vector3) -> BoxShape3D:
	var s := BoxShape3D.new(); s.size = size
	return s

# ------------------------------------------------------------------ models
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	if kind == "rocket":
		_cyl(0.42, 0.5, 1.5, _col("#f8fafc"), Vector3.ZERO, g)
		_cyl(0.0, 0.42, 0.7, _col("#f43f5e"), Vector3(0.0, 1.1, 0.0), g)
		_sph(0.22, _col("#67e8f9"), Vector3(1.0, 1.0, 0.6), Vector3(0.0, 0.25, 0.4), g)
		_box(Vector3(0.7, 0.6, 0.12), _col("#f43f5e"), Vector3(-0.55, -0.6, 0.0), g)
		_box(Vector3(0.7, 0.6, 0.12), _col("#f43f5e"), Vector3(0.55, -0.6, 0.0), g)
	elif kind == "kid":
		_sph(0.3, _col("#f8fafc"), Vector3(1.0, 1.6, 1.0), Vector3(0.0, 0.2, 0.0), g)
		_sph(0.42, _col("#e2e8f0"), Vector3.ONE, Vector3(0.0, 0.95, 0.0), g)
		_sph(0.3, _col("#67e8f9"), Vector3(1.0, 0.8, 0.6), Vector3(0.0, 0.95, 0.28), g)
	elif kind == "portal":
		_torus(1.2, 1.7, _mat(_col("#a78bfa")), g)
	elif kind == "coin":
		var cn: MeshInstance3D = _cyl(0.5, 0.5, 0.14, _col("#fde047"), Vector3.ZERO, g)
		cn.rotation.x = PI / 2.0
	elif kind == "island":
		_sph(0.7, _col("#86efac"), Vector3(1.2, 0.5, 1.0), Vector3(0.0, 0.1, 0.0), g)
		_cyl(0.7, 0.0, 0.9, _col("#78716c"), Vector3(0.0, -0.6, 0.0), g)
	elif kind == "lantern":
		_cyl(0.2, 0.26, 0.5, _col("#fbbf24"), Vector3.ZERO, g)
		_cyl(0.02, 0.02, 0.6, _col("#94a3b8"), Vector3(0.0, 0.5, 0.0), g)
	elif kind == "cannon":
		_cyl(0.35, 0.5, 1.1, _col("#ec4899"), Vector3.ZERO, g)
		var cr: MeshInstance3D = _torus(0.3, 0.42, _mat(_col("#fde047")), g)
		cr.position = Vector3(0.0, 0.55, 0.0)
	elif kind == "racer":
		_sph(0.3, _col("#fb923c"), Vector3(1.0, 1.9, 1.0), Vector3(0.0, 0.5, 0.0), g)
		_sph(0.3, _col("#fde68a"), Vector3.ONE, Vector3(0.0, 1.3, 0.0), g)
	g.scale = Vector3.ONE * (float(ASSET_SIZE.get(kind, 1.5)) / 2.4)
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

func _new_ent(kind: String, size: float, parent: Node) -> Ent:
	var e := Ent.new(); e.kind = kind; e.size = size; e.node = Node3D.new(); parent.add_child(e.node); e.wrap = _fallback(kind); e.node.add_child(e.wrap)
	_dress(e)
	return e

func _instance_glb(id: String) -> Node3D:
	var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	if not _gltf_cache.has(id):
		var doc := GLTFDocument.new(); var state := GLTFState.new(); var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			_gltf_cache[id] = -1
			return null
		_gltf_docs.append(doc); _gltf_states.append(state); _gltf_cache[id] = _gltf_docs.size() - 1
	var idx: int = int(_gltf_cache[id])
	if idx < 0:
		return null
	var n: Node = (_gltf_docs[idx] as GLTFDocument).generate_scene(_gltf_states[idx] as GLTFState)
	if n is Node3D:
		var root: Node3D = n as Node3D; _neutralize_bodies(root)
		return root
	if n != null:
		n.free()
	return null

# imported physics bodies are decoration only: keep them from blocking anything
func _neutralize_bodies(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0; (n as CollisionObject3D).collision_mask = 0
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

# swap the procedural fallback for the Pantry model; only anim_* models carry baked clips, others get a procedural bob
func _dress(e: Ent) -> void:
	var id: String = String(ASSET_IDS.get(e.kind, ""))
	if id == "":
		return
	var model: Node3D = _instance_glb(id)
	if model == null:
		return
	var wrap := Node3D.new(); var inner := Node3D.new(); e.node.add_child(wrap); wrap.add_child(inner); inner.add_child(model); var meshes: Array = []
	_collect_meshes(model, meshes); var inv: Transform3D = wrap.global_transform.affine_inverse(); var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m; mi.set_meta("allow_float", true); mi.set_meta("allow_buried", true); var bb: AABB = mi.get_aabb()
		var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z)); mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap); wrap.free()
		return
	var sz: Vector3 = mx - mn; var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001)); inner.position = -(mn + mx) * 0.5
	wrap.scale = Vector3.ONE * k; e.node.remove_child(e.wrap); e.wrap.free(); e.wrap = wrap; e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"])); e.act_clip = _clip_for(e.anim, ["activate"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)

func _build_actors() -> void:
	rocket_body = _make_body("character", _sph_shape(q_rr), Vector3(5.0, 6.0, 0.0)) as CharacterBody3D; rocket_body.name = "Rocket"
	rocket_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; rocket_body.collision_layer = 4; rocket_body.collision_mask = 1
	add_child(rocket_body); rocket_ent = _new_ent("rocket", float(ASSET_SIZE["rocket"]), rocket_body)
	flame = _quad(1.6, _glow_mat(Color(1.0, 0.65, 0.3, 0.9), true), rocket_body, Vector3(0.0, -1.0, 0.1)); var sh: SphereMesh = SphereMesh.new()
	sh.radius = 0.95; sh.height = 1.9; shield_mat = _glow_mat(Color(0.58, 0.77, 0.99, 0.0), false); _mi(sh, shield_mat, Vector3.ZERO, rocket_body)
	kid_ent = _new_ent("kid", float(ASSET_SIZE["kid"]), self); kid_ent.node.scale = Vector3.ONE * 0.7
	racer_ent = _new_ent("racer", float(ASSET_SIZE["racer"]), self); racer_ent.node.position = Vector3(2.6, 1.15, 1.2)
	for i in range(4):
		var g := Node3D.new(); g.visible = false; add_child(g); var isl: Ent = _new_ent("island", float(ASSET_SIZE["island"]), g)
		var cm: StandardMaterial3D = _glow_mat(Color(0.4, 0.9, 0.95, 0.9), true); var core: MeshInstance3D = _quad(3.0, cm, g)
		var rm: StandardMaterial3D = _glow_mat(Color(0.4, 0.9, 0.95, 0.16), false)
		var rng_mi: MeshInstance3D = _mi(_ring_mesh(q_brange - 0.07, q_brange, 64), rm, Vector3.ZERO, g)
		var hm: StandardMaterial3D = _glow_mat(Color(0.4, 0.9, 0.95, 0.9), false); var halo: MeshInstance3D = _torus(0.88, 1.02, hm, g)
		buoy_pool.append({"g": g, "isl": isl, "cm": cm, "rm": rm, "hm": hm, "halo": halo, "range": rng_mi})
	for i in range(3):
		var cg := Node3D.new(); cg.visible = false; add_child(cg)
		_sph(q_cr, _col("#e0f2fe"), Vector3.ONE, Vector3.ZERO, cg)
		_quad(2.6, _glow_mat(Color(0.6, 0.9, 1.0, 0.9), true), cg); var tm: CylinderMesh = CylinderMesh.new(); tm.top_radius = 0.0; tm.bottom_radius = 0.42
		tm.height = 3.2; var tail: MeshInstance3D = _mi(tm, _glow_mat(Color(0.6, 0.9, 1.0, 0.4), false), Vector3(0.0, 1.6, 0.0), cg); var pv := Node3D.new()
		cg.add_child(pv); cg.remove_child(tail); pv.add_child(tail); comet_pool.append({"g": cg, "pv": pv})
	for i in range(32):
		dots_r.append(_quad(0.34, _glow_mat(Color(1.0, 0.98, 0.78, 0.9), true), self))
		dots_c.append(_quad(0.3, _glow_mat(Color(0.49, 0.83, 0.99, 0.9), true), self)); (dots_r[i] as MeshInstance3D).visible = false
		(dots_c[i] as MeshInstance3D).visible = false
	cursor_node = Node3D.new(); add_child(cursor_node); var cmat: StandardMaterial3D = _glow_mat(Color(0.65, 0.71, 0.99, 0.85), false)
	cursor_mats.append(cmat); _torus(float(P.get("snap_r", 1.6)) - 0.06, float(P.get("snap_r", 1.6)) + 0.06, cmat, cursor_node)
	for i in range(4):
		var a: float = float(i) * PI / 2.0
		var tk: MeshInstance3D = _mi(BoxMesh.new(), cmat, Vector3(cos(a) * (float(P.get("snap_r", 1.6)) + 0.35), sin(a) * (float(P.get("snap_r", 1.6)) + 0.35), 0.0), cursor_node)
		(tk.mesh as BoxMesh).size = Vector3(0.1, 0.5, 0.05); tk.rotation.z = a + PI / 2.0

func _build_fx() -> void:
	for i in range(24):
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), true); var sq: MeshInstance3D = _quad(2.2, sm, self); sq.visible = false
		fx_star.append(sq); fx_smat.append(sm); var rm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), false)
		var ring: MeshInstance3D = _mi(_ring_mesh(0.8, 1.0, 40), rm, Vector3.ZERO, self); ring.visible = false; fx_ring.append(ring); fx_rmat.append(rm)
		fx_t.append(9.0); fx_life.append(1.0); fx_sc.append(1.0)
	for i in range(28):
		var em: StandardMaterial3D = _glow_mat(Color(1.0, 0.7, 0.42, 0.8), true); var eq: MeshInstance3D = _quad(0.8, em, self); eq.visible = false
		exhaust.append(eq); exhaust_t.append(9.0); exhaust_v.append(Vector2.ZERO)
	for i in range(10):
		var lb := Label3D.new(); lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true; lb.font_size = 56; lb.pixel_size = 0.012
		lb.outline_size = 12; lb.visible = false; add_child(lb); pops.append({"n": lb, "t": 9.0, "x": 0.0, "y": 0.0})

func _label(parent: Node, fs: int, al: int) -> Label:
	var l := Label.new(); l.horizontal_alignment = al as HorizontalAlignment; l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.93, 0.95, 1.0)); l.add_theme_color_override("font_outline_color", Color(0.04, 0.06, 0.16))
	l.add_theme_constant_override("outline_size", 6); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; parent.add_child(l)
	return l

func _build_hud() -> void:
	var cl := CanvasLayer.new(); add_child(cl); hud_tl = _label(cl, 14, HORIZONTAL_ALIGNMENT_LEFT)
	hud_hint = _label(cl, 17, HORIZONTAL_ALIGNMENT_CENTER); hud_score = _label(cl, 14, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_sub = _label(cl, 13, HORIZONTAL_ALIGNMENT_CENTER); hud_banner = _label(cl, 28, HORIZONTAL_ALIGNMENT_CENTER); hud_banner.visible = false

# the window can report 64x64 under headless runs, so layout always works on a clamped size
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0); hud_tl.size = Vector2(164.0, 100.0); hud_hint.position = Vector2(180.0, 8.0)
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 56.0); hud_score.position = Vector2(vs.x - 190.0, 10.0); hud_score.size = Vector2(180.0, 90.0)
	hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 52.0); hud_sub.position = Vector2(180.0, vs.y - 8.0 - 52.0); hud_banner.size = Vector2(640.0, 200.0)
	hud_banner.position = Vector2(vs.x / 2.0 - 320.0, vs.y / 2.0 - 140.0)

# ------------------------------------------------------------------ stage
func _make_world(i: int) -> World:
	var s: Dictionary = ST[i]; var wd := World.new()
	for a in s.get("planets", []):
		var arr: Array = a; wd.planets.append(Vector4(float(arr[0]), float(arr[1]), float(arr[2]), float(arr[3]))); wd.pcol.append(int(arr[4]))
	for a in s.get("rings", []):
		var ar: Array = a; wd.rings.append(PackedFloat32Array([float(ar[0]), float(ar[1]), float(ar[2]), float(ar[3]), 0.0]))
	var pt: Array = s.get("portal", [35, 14]); wd.portal = Vector2(float(pt[0]), float(pt[1])); wd.launcher = s.get("launcher", [3, 17, 7, -2])
	return wd

func _clone_world(src: World) -> World:
	var wd := World.new(); wd.planets = src.planets; wd.pcol = src.pcol; wd.portal = src.portal; wd.launcher = src.launcher
	for g in src.rings:
		wd.rings.append((g as PackedFloat32Array).duplicate())
	for b in src.buoys:
		wd.buoys.append(b)
	return wd

func _load_stage(i: int) -> void:
	si = i; w = _make_world(i); var st: Dictionary = ST[i]; var sp: Array = st.get("start", [5, 6])
	var keep: int = rk_shield if rk != null else int(_pf("shields")); rk = Body.new(); rk.x = float(sp[0]); rk.y = float(sp[1])
	rk.fuel = _pf("fuel_max"); rk_shield = keep; rk_inv = 1.2; rk_ang = PI / 2.0; rk_near = []; rk_near_cd = []
	for p in w.planets:
		rk_near.append(99.0); rk_near_cd.append(0.0)
	rk_nudge_cd = 0.0; rocket_body.position = Vector3(rk.x, rk.y, 0.0); rocket_body.velocity = Vector3.ZERO; comets.clear(); delivered = 0; launched = 0
	launch_t = 1.5; coins_on = []
	for c in st.get("coins", []):
		coins_on.append(true)
	stage_t = 0.0; cur = Vector2(20.0, 11.0); a2_act = {}; plan_on = false; a2_t = 0.5; _build_stage_viz()
	_set_hint("Stage " + str(i + 1) + ": " + String((P.get("stage_names", ["", "", ""]) as Array)[i]) + " - bring " + str(int(_pi("quotas", i))) + " comets to the portal, then fly in!", 5.0)

func _build_stage_viz() -> void:
	if stage_root != null:
		remove_child(stage_root); stage_root.queue_free()
	pviz = []; rviz = []; coin_ents = []; stage_root = Node3D.new(); add_child(stage_root); var st: Dictionary = ST[si]
	for pi in range(w.planets.size()):
		var pv: Vector4 = w.planets[pi]; var pc: Color = _col(String(PCOL[int(w.pcol[pi]) % 5]))
		var body: StaticBody3D = _make_body("static", _sph_shape(pv.w), Vector3(pv.x, pv.y, 0.0)) as StaticBody3D; body.collision_layer = 2
		body.collision_mask = 0; stage_root.add_child(body); var pm: StandardMaterial3D = _mat(pc, 0.55); pm.emission_enabled = true; pm.emission = pc
		pm.emission_energy_multiplier = 0.12; var sm := SphereMesh.new(); sm.radius = pv.w; sm.height = pv.w * 2.0; sm.radial_segments = 32; sm.rings = 16
		var bm: MeshInstance3D = _mi(sm, pm, Vector3.ZERO, body)
		if pv.w > 2.3:
			var rgm: MeshInstance3D = _torus(pv.w * 1.45, pv.w * 1.65, _mat(_col("#e9d5ff"), 0.5), body)
			rgm.rotation.x = 1.25
		var wells: Array = []; var wmats: Array = []
		for k in range(3):
			var wm: StandardMaterial3D = _glow_mat(Color(pc.r, pc.g, pc.b, 0.0), false)
			wells.append(_mi(_ring_mesh(0.94, 1.0, 56), wm, Vector3(pv.x, pv.y, 0.0), stage_root)); wmats.append(wm)
		pviz.append({"body": bm, "wells": wells, "wmats": wmats, "p": pv})
	for ri in range(w.rings.size()):
		var rg: PackedFloat32Array = w.rings[ri]
		for e in range(2):
			var g := Node3D.new(); g.position = Vector3(rg[2 * e], rg[2 * e + 1], 0.0); stage_root.add_child(g)
			var col: Color = Color(0.4, 0.9, 0.95, 0.25) if e == 0 else Color(0.98, 0.57, 0.24, 0.25); var tm: StandardMaterial3D = _glow_mat(col, false)
			var tor: MeshInstance3D = _torus(q_ringr - 0.1, q_ringr + 0.1, tm, g)
			var dm: StandardMaterial3D = _glow_mat(Color(col.r, col.g, col.b, 0.0), false)
			var disc: MeshInstance3D = _mi(_ring_mesh(0.0, q_ringr, 28), dm, Vector3.ZERO, g)
			var lan: Ent = _new_ent("lantern", float(ASSET_SIZE["lantern"]), g); lan.node.position = Vector3(0.0, q_ringr + 0.5, 0.0)
			rviz.append({"g": g, "tm": tm, "dm": dm, "tor": tor, "lan": lan, "i": ri, "e": e, "col": col, "disc": disc})
	for c in st.get("coins", []):
		var ca: Array = c; var ce: Ent = _new_ent("coin", float(ASSET_SIZE["coin"]), stage_root)
		ce.node.position = Vector3(float(ca[0]), float(ca[1]), 0.0); coin_ents.append(ce)
	portal_ent = _new_ent("portal", float(ASSET_SIZE["portal"]), stage_root); portal_ent.node.position = Vector3(w.portal.x, w.portal.y, 0.0)
	portal_glow_mat = _glow_mat(Color(0.77, 0.71, 0.99, 0.1), false)
	portal_glow = _mi(_ring_mesh(0.0, q_pr * 1.1, 32), portal_glow_mat, Vector3(w.portal.x, w.portal.y, -0.2), stage_root); var la: Array = w.launcher
	cannon_ent = _new_ent("cannon", float(ASSET_SIZE["cannon"]), stage_root); cannon_ent.node.position = Vector3(float(la[0]) - 0.8, float(la[1]), 0.0)
	cannon_ent.node.rotation.z = atan2(float(la[3]), float(la[2])) - PI / 2.0
	for i in range(4):
		var de: Ent = _new_ent("island", 1.4 + rng.randf(), stage_root); de.decor = true
		de.node.position = Vector3(4.0 + rng.randf() * 32.0, 3.0 + rng.randf() * 16.0, -5.0 - rng.randf() * 4.0)

# ------------------------------------------------------------------ simulation core (mirrors the web build)
func _grav(wd: World, x: float, y: float) -> Vector2:
	var ax: float = 0.0; var ay: float = 0.0; var s2: float = q_soft * q_soft
	for p in wd.planets:
		var pv: Vector4 = p; var dx: float = pv.x - x; var dy: float = pv.y - y; var r2: float = dx * dx + dy * dy + s2
		var k: float = pv.z / (r2 * sqrt(r2)); ax += dx * k; ay += dy * k
	var bs2: float = q_bsoft * q_bsoft
	for b in wd.buoys:
		var bv: Vector3 = b; var bx: float = bv.x - x; var by: float = bv.y - y; var d: float = sqrt(bx * bx + by * by)
		if d > q_brange:
			continue
		var br2: float = d * d + bs2; var bk: float = bv.z * q_bgm * (1.0 - d / q_brange) / (br2 * sqrt(br2)); ax += bx * bk; ay += by * bk
	return Vector2(ax, ay)

func _warp(wd: World, o: Body) -> int:
	if o.wcd > 0.0:
		return -1
	for i in range(wd.rings.size()):
		var g: PackedFloat32Array = wd.rings[i]
		if g[4] < 0.5:
			continue
		for e in range(2):
			var fx: float = g[2 * e]; var fy: float = g[2 * e + 1]; var tx: float = g[2 * (1 - e)]; var ty: float = g[2 * (1 - e) + 1]
			if Vector2(o.x - fx, o.y - fy).length() < q_ringr:
				var sp: float = maxf(Vector2(o.vx, o.vy).length(), 0.0001); o.x = tx + o.vx / sp * (q_ringr + 0.4); o.y = ty + o.vy / sp * (q_ringr + 0.4)
				o.wcd = q_ringcd
				return i
	return -1

# result: 0 flying, 1 goal, 2 crashed, 3 lost
func _step_comet(wd: World, c: Body, h: float) -> int:
	var g: Vector2 = _grav(wd, c.x, c.y); c.vx += g.x * h; c.vy += g.y * h; c.x += c.vx * h; c.y += c.vy * h; c.age += h
	if c.wcd > 0.0:
		c.wcd -= h
	c.ring = _warp(wd, c)
	if Vector2(c.x - wd.portal.x, c.y - wd.portal.y).length() < q_pr:
		return 1
	for p in wd.planets:
		var pv: Vector4 = p
		if Vector2(c.x - pv.x, c.y - pv.y).length() < pv.w + q_cr:
			return 2
	if c.y < q_cr:
		return 2
	if c.x < -2.0 or c.x > FW + 2.0 or c.y > FH + 2.0 or c.age > _pf("comet_life"):
		return 3
	return 0

func _new_comet(wd: World, n: int) -> Body:
	var l: Array = wd.launcher; var jit: Array = P.get("comet_jitter", [0.0]); var j: float = float(jit[n % jit.size()]); var co: float = cos(j)
	var sn: float = sin(j); var c := Body.new(); c.x = float(l[0]); c.y = float(l[1]); c.vx = float(l[2]) * co - float(l[3]) * sn
	c.vy = float(l[2]) * sn + float(l[3]) * co
	return c

func _copy_body(c: Body) -> Body:
	var b := Body.new(); b.x = c.x; b.y = c.y; b.vx = c.vx; b.vy = c.vy; b.age = c.age; b.wcd = c.wcd; b.fuel = c.fuel
	return b

func _sim_comet(wd: World, c0: Body, steps: int, h: float) -> Vector3:
	var c: Body = _copy_body(c0); var md: float = 1e9
	for i in range(steps):
		var r: int = _step_comet(wd, c, h); md = minf(md, Vector2(c.x - wd.portal.x, c.y - wd.portal.y).length())
		if r == 1:
			return Vector3(1.0, 0.0, float(i) * h)
		if r != 0:
			return Vector3(float(r), md, float(i) * h)
	return Vector3(0.0, md, float(steps) * h)

# rocket physics: returns 2 when it touches a planet
func _rocket_step(wd: World, r: Body, tx: float, ty: float, h: float) -> int:
	var g: Vector2 = _grav(wd, r.x, r.y); var k: float = q_thrust if ((tx != 0.0 or ty != 0.0) and r.fuel > 0.0) else 0.0
	r.vx += (g.x + tx * k - r.vx * q_drag) * h; r.vy += (g.y + ty * k - r.vy * q_drag) * h; var sp: float = Vector2(r.vx, r.vy).length()
	if sp > q_maxv:
		r.vx *= q_maxv / sp; r.vy *= q_maxv / sp
	r.x += r.vx * h; r.y += r.vy * h
	if r.wcd > 0.0:
		r.wcd -= h
	_warp(wd, r); var m: float = 0.9
	if r.x < m:
		r.x = m; r.vx = absf(r.vx) * 0.5
	if r.x > FW - m:
		r.x = FW - m; r.vx = -absf(r.vx) * 0.5
	if r.y < m + 0.3:
		r.y = m + 0.3; r.vy = absf(r.vy) * 0.5
	if r.y > FH - m:
		r.y = FH - m; r.vy = -absf(r.vy) * 0.5
	for p in wd.planets:
		var pv: Vector4 = p
		if Vector2(r.x - pv.x, r.y - pv.y).length() < pv.w + q_rr:
			return 2
	return 0

func _plan_rocket(wd: World, r: Body, tgt: Vector2) -> Vector2:
	var dirs: Array = [Vector2(0, 0), Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1), Vector2(0.7071, 0.7071), Vector2(-0.7071, 0.7071), Vector2(0.7071, -0.7071), Vector2(-0.7071, -0.7071)]
	var best: Vector2 = Vector2.ZERO; var bs: float = 1e9
	for d in dirs:
		var dv: Vector2 = d; var s: Body = _copy_body(r); var md: float = 1e9; var bad: float = 0.0
		for i in range(80):
			var on: bool = i < 22; var c: int = _rocket_step(wd, s, dv.x if on else 0.0, dv.y if on else 0.0, 0.016667)
			md = minf(md, Vector2(s.x - tgt.x, s.y - tgt.y).length())
			if c != 0:
				bad = 1.0
				break
			for p in wd.planets:
				var pv: Vector4 = p
				if Vector2(s.x - pv.x, s.y - pv.y).length() < pv.w + q_rr + 0.7:
					bad += 0.02
		var sc: float = md + 0.25 * Vector2(s.x - tgt.x, s.y - tgt.y).length() + bad * 40.0
		if dv.x != 0.0 or dv.y != 0.0:
			sc += 0.6
			if r.fuel < 5.0:
				sc += 9.0
		if sc < bs:
			bs = sc; best = dv
	return best

func _eval_world(wd: World, cs: Array) -> float:
	var s: float = 0.0
	for c in cs:
		var q: Vector3 = _sim_comet(wd, c as Body, 360, PLAN_H)
		if int(q.x) == 1:
			s += -1000.0 + q.z * 4.0
		else:
			s += q.y + (3.0 if int(q.x) == 2 else 0.0)
	return s

func _apply_action(wd: World, a: Dictionary) -> World:
	var w2: World = _clone_world(wd); var t_: String = String(a["t"])
	if t_ == "ring":
		var g: PackedFloat32Array = (w2.rings[int(a["i"])] as PackedFloat32Array).duplicate(); g[4] = 0.0 if g[4] > 0.5 else 1.0; w2.rings[int(a["i"])] = g
	elif t_ == "cycle":
		var b: Vector3 = w2.buoys[int(a["i"])]
		if b.z > 0.0:
			w2.buoys[int(a["i"])] = Vector3(b.x, b.y, -1.0)
		else:
			w2.buoys.remove_at(int(a["i"]))
	else:
		w2.buoys.append(Vector3(float(a["x"]), float(a["y"]), float(a["s"])))
	return w2

func _plan_start() -> void:
	plan_w = _clone_world(w); plan_comets = []
	for c in comets:
		plan_comets.append(c)
	var n: int = 0
	while plan_comets.size() < 2:
		plan_comets.append(_new_comet(w, launched + n)); n += 1
	var base: float = _eval_world(plan_w, plan_comets); plan_acts = []
	for i in range(plan_w.rings.size()):
		var g: PackedFloat32Array = plan_w.rings[i]; plan_acts.append({"t": "ring", "i": i, "tx": g[0], "ty": g[1], "presses": 1})
	for i in range(plan_w.buoys.size()):
		var b: Vector3 = plan_w.buoys[i]; plan_acts.append({"t": "cycle", "i": i, "tx": b.x, "ty": b.y, "presses": 1})
	var snap: float = float(P.get("snap_r", 1.6)) + 0.5
	if plan_w.buoys.size() < int(_pi("buoys_max", si)):
		var gx: float = 3.0
		while gx <= 37.0:
			var gy: float = 3.0
			while gy <= 19.0:
				if _plan_spot_ok(Vector2(gx, gy), snap):
					plan_acts.append({"t": "place", "s": 1.0, "x": gx, "y": gy, "tx": gx, "ty": gy, "presses": 1})
					plan_acts.append({"t": "place", "s": -1.0, "x": gx, "y": gy, "tx": gx, "ty": gy, "presses": 2})
				gy += 3.0
			gx += 3.0
	plan_i = 0; plan_best = {}; plan_best_s = base - 8.0; plan_on = true

func _plan_spot_ok(p: Vector2, snap: float) -> bool:
	for pl in w.planets:
		var pv: Vector4 = pl
		if Vector2(p.x - pv.x, p.y - pv.y).length() < pv.w + 1.5:
			return false
	for g in w.rings:
		var rg: PackedFloat32Array = g
		if Vector2(p.x - rg[0], p.y - rg[1]).length() < snap or Vector2(p.x - rg[2], p.y - rg[3]).length() < snap:
			return false
	for b in w.buoys:
		var bv: Vector3 = b
		if Vector2(p.x - bv.x, p.y - bv.y).length() < snap:
			return false
	return true

func _plan_tick() -> void:
	for k in range(PLAN_K):
		if plan_i >= plan_acts.size():
			if not plan_best.is_empty():
				a2_act = plan_best; a2_presses = int(plan_best["presses"]); a2_pt = 0.1
			plan_on = false; a2_t = _pf("ai_plan_secs"); plan_w = null; plan_comets = []
			return
		var a: Dictionary = plan_acts[plan_i]; plan_i += 1
		var sc: float = _eval_world(_apply_action(plan_w, a), plan_comets) + (1.5 if String(a["t"]) == "place" else 0.0)
		if sc < plan_best_s:
			plan_best_s = sc; plan_best = a

# ------------------------------------------------------------------ gameplay helpers
func _mult() -> int:
	return mini(int(_pf("combo_max")), 1 + int(floor(float(combo) / 2.0)))

func _set_hint(s: String, secs: float) -> void:
	hint_text = s; hint_t = secs

func _award(base: int, x: float, y: float, c: Color) -> void:
	var m: int = _mult(); score += base * m; combo += 1; combo_t = _pf("combo_window"); combo_peak = maxi(combo_peak, combo)
	_pop("+" + str(base * m) + (" x" + str(m) if m > 1 else ""), x, y + 1.0, c)
	if _mult() > m:
		_burst(rk.x, rk.y, _col("#fcd34d"), 2.2)
		_pop("COMBO x" + str(_mult()) + "!", x, y + 2.2, _col("#fcd34d"))

func _pop(txt: String, x: float, y: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pops.size(); var d: Dictionary = pops[pop_head]; var lb: Label3D = d["n"]; lb.text = txt; lb.modulate = c; d["t"] = 0.0
	d["x"] = x; d["y"] = y; lb.position = Vector3(x, y, 1.0); lb.visible = true

func _upd_pops(dt: float) -> void:
	for d in pops:
		var pd: Dictionary = d
		if float(pd["t"]) < 1.2:
			pd["t"] = float(pd["t"]) + dt; var lb: Label3D = pd["n"]; lb.position = Vector3(float(pd["x"]), float(pd["y"]) + float(pd["t"]) * 1.6, 1.0)
			lb.modulate.a = clampf(1.2 - float(pd["t"]), 0.0, 1.0)
			if float(pd["t"]) >= 1.2:
				lb.visible = false

func _burst(x: float, y: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_star.size(); var i: int = fx_head; (fx_star[i] as MeshInstance3D).position = Vector3(x, y, 1.0)
	(fx_ring[i] as MeshInstance3D).position = Vector3(x, y, 0.8); (fx_star[i] as MeshInstance3D).visible = true
	(fx_ring[i] as MeshInstance3D).visible = true; (fx_smat[i] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 1.0)
	(fx_rmat[i] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.9); fx_t[i] = 0.0; fx_life[i] = 0.8; fx_sc[i] = sc

func _confetti(x: float, y: float) -> void:
	var cols: Array = ["#fde047", "#f472b6", "#67e8f9", "#a78bfa", "#86efac"]
	for i in range(5):
		_burst(x + (rng.randf() - 0.5) * 5.0, y + (rng.randf() - 0.5) * 3.0, _col(String(cols[i])), 1.6 + rng.randf() * 1.6)

func _upd_fx(dt: float) -> void:
	for i in range(fx_star.size()):
		if float(fx_t[i]) < float(fx_life[i]):
			fx_t[i] = float(fx_t[i]) + dt; var k: float = clampf(float(fx_t[i]) / float(fx_life[i]), 0.0, 1.0); var sn: MeshInstance3D = fx_star[i]
			var rg: MeshInstance3D = fx_ring[i]; sn.scale = Vector3.ONE * float(fx_sc[i]) * (0.6 + 2.2 * k)
			rg.scale = Vector3.ONE * float(fx_sc[i]) * (0.5 + 3.4 * k); var sm: StandardMaterial3D = fx_smat[i]; var rm: StandardMaterial3D = fx_rmat[i]
			sm.albedo_color.a = 1.0 - k; rm.albedo_color.a = (1.0 - k) * 0.9
			if k >= 1.0:
				sn.visible = false; rg.visible = false
	for i in range(exhaust.size()):
		if float(exhaust_t[i]) < 0.6:
			exhaust_t[i] = float(exhaust_t[i]) + dt; var eq: MeshInstance3D = exhaust[i]; var ev: Vector2 = exhaust_v[i]
			eq.position += Vector3(ev.x * dt, ev.y * dt, 0.0); eq.scale = Vector3.ONE * (0.5 + float(exhaust_t[i]) * 1.6)
			if float(exhaust_t[i]) >= 0.6:
				eq.visible = false

func _puff(x: float, y: float, vx: float, vy: float) -> void:
	ex_head = (ex_head + 1) % exhaust.size(); var eq: MeshInstance3D = exhaust[ex_head]; eq.position = Vector3(x, y, 0.2); eq.visible = true
	exhaust_t[ex_head] = 0.0; exhaust_v[ex_head] = Vector2(vx, vy)

# ------------------------------------------------------------------ audio helpers
func _sfx_release() -> void:
	if sfx == null:
		return
	sfx.set_process(false); var sp: Variant = sfx.get("_player")
	if sp is AudioStreamPlayer:
		(sp as AudioStreamPlayer).stop(); (sp as AudioStreamPlayer).stream = null
	remove_child(sfx); sfx.free(); sfx = null

func _sfx(kind: String) -> void:
	# no audio device in headless runs; the generator voice would also leak at engine exit there
	if DisplayServer.get_name() == "headless":
		return
	if sfx == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx = inst as Node; add_child(sfx)
	sfx_life = 0.5
	if sfx != null and sfx.has_method("play_sfx"):
		var map: Dictionary = {"coin": "coin", "boost": "jump", "place": "bank", "flip": "putt", "ring": "stomp", "goal": "victory", "sling": "jump", "bump": "bump", "clear": "victory", "win": "victory", "lose": "bump", "miss": "putt"}
		sfx.call("play_sfx", String(map.get(kind, "coin")))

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
	bark_at[clip] = now; bark_player.stream = stream; bark_player.play()

# ------------------------------------------------------------------ rules
func _start_run() -> void:
	score = 0; combo = 0; combo_t = 0.0; combo_peak = 0; slings = 0; coins_got = 0; run_comets = 0; rk = null; t = 0.0; end_t = 0.0; banner_text = ""
	last_h1 = -99.0; last_h2 = -99.0; phase = "play"; intro_t = 0.0; _load_stage(0); _voice("guide_coop_join")

func _any_input() -> void:
	if phase == "intro":
		phase = "play"; intro_t = 0.0; banner_text = ""; _voice("guide_coop_join")

func _end_game(win: bool) -> void:
	phase = "win" if win else "lose"; end_t = 0.0
	if win:
		_sfx("win"); _voice("guide_party_win"); _confetti(20.0, 11.0)
	else:
		_sfx("lose"); _voice("race_bump")
	best = maxi(best, score)
	banner_text = ("Solar System Saved!" if win else "Rocket Needs Repairs") + "\nScore " + str(score) + "  Best " + str(best) + "\nComets " + str(run_comets) + "  Coins " + str(coins_got) + "  Slingshots " + str(slings) + "\nPress R to fly again (or Enter / Space)"

func _clear_stage() -> void:
	var bonus: int = int(_pf("clear_points")) + rk_shield * int(_pf("shield_points")) + int(round(maxf(0.0, _pi("par_time", si) - stage_t) * _pf("time_bonus")))
	score += bonus; phase = "clear"; end_t = 0.0; shake = 0.3; _sfx("clear"); _voice("guide_party_start"); _confetti(w.portal.x, w.portal.y)
	banner_text = "Stage " + str(si + 1) + " clear!\nBonus +" + str(bonus) + "\nShields kept: " + str(rk_shield) + "  Time " + str(int(stage_t)) + "s"

func _comet_done(c: Body, res: int) -> void:
	if res == 1:
		delivered += 1; run_comets += 1
		_award(int(_pf("comet_points")), w.portal.x, w.portal.y, _col("#c4b5fd"))
		_burst(w.portal.x, w.portal.y, _col("#c4b5fd"), 3.4)
		_sfx("goal"); _voice("guide_celebrate")
		if delivered == int(_pi("quotas", si)):
			_set_hint("Portal open! P1: fly into the glowing portal!", 5.0); _confetti(w.portal.x, w.portal.y)
		else:
			_set_hint("Comet delivered " + str(delivered) + " / " + str(int(_pi("quotas", si))) + "!", 2.5)
	else:
		_burst(c.x, clampf(c.y, 0.5, FH), _col("#fb923c") if res == 2 else _col("#94a3b8"), 1.2)
		_sfx("miss")

func _crash_rocket() -> void:
	var hit: Vector4 = w.planets[0]
	for p in w.planets:
		var pv: Vector4 = p
		if Vector2(rk.x - pv.x, rk.y - pv.y).length() < pv.w + q_rr + 0.05:
			hit = pv
	var n: Vector2 = Vector2(rk.x - hit.x, rk.y - hit.y); var l: float = maxf(n.length(), 0.0001); n = n / l; rk.x = hit.x + n.x * (hit.w + q_rr + 0.06)
	rk.y = hit.y + n.y * (hit.w + q_rr + 0.06); var vn: float = rk.vx * n.x + rk.vy * n.y; var bn: float = _pf("bounce")
	if vn < 0.0:
		rk.vx -= (1.0 + bn) * vn * n.x; rk.vy -= (1.0 + bn) * vn * n.y
	rocket_body.position = Vector3(rk.x, rk.y, 0.0)
	if rk_inv > 0.0:
		return
	for i in range(rk_near.size()):
		rk_near[i] = 99.0
	rk_shield -= 1; rk_inv = _pf("invuln"); combo = 0; shake = 0.35
	_burst(rk.x, rk.y, _col("#fb7185"), 2.0)
	_sfx("bump"); _voice("race_bump"); _set_hint("Ouch! Too close - gravity pulls harder near a planet. Shields " + str(rk_shield), 3.5)
	if rk_shield <= 0:
		_end_game(false)

func _update_rocket(h: float) -> void:
	var tx: float = in_tx if in_tx != 0.0 else (in_ty * 0.45)
	var ty: float = in_ty; var tl: float = Vector2(tx, ty).length()
	if tl > 1.0:
		tx /= tl; ty /= tl
	rk_thrusting = (tx != 0.0 or ty != 0.0) and rk.fuel > 0.0
	if rk_thrusting:
		rk.fuel = maxf(0.0, rk.fuel - _pf("fuel_use") * h * minf(1.0, tl)); rk_ang = atan2(ty, tx)
	else:
		rk.fuel = minf(_pf("fuel_max"), rk.fuel + _pf("fuel_regen") * h)
	boost_cd = maxf(0.0, boost_cd - h); rk_inv = maxf(0.0, rk_inv - h)
	if in_boost and boost_cd <= 0.0 and rk.fuel >= _pf("boost_cost"):
		var dx: float = rk.vx; var dy: float = rk.vy
		if Vector2(dx, dy).length() < 1.0:
			dx = tx if tx != 0.0 else cos(rk_ang); dy = ty if ty != 0.0 else sin(rk_ang)
		var dl: float = maxf(Vector2(dx, dy).length(), 0.0001); rk.vx += dx / dl * _pf("boost_impulse"); rk.vy += dy / dl * _pf("boost_impulse")
		rk.fuel -= _pf("boost_cost"); boost_cd = _pf("boost_cooldown"); _sfx("boost"); _voice("race_boost")
		_burst(rk.x, rk.y, _col("#fbbf24"), 1.4)
	var hit: int = _rocket_step(w, rk, tx, ty, h)
	# the CharacterBody3D carries the rocket: it starts the step where the integrator began and slides by the new velocity
	rocket_body.velocity = Vector3(rk.vx, rk.vy, 0.0); rocket_body.position = Vector3(rk.x - rk.vx * h, rk.y - rk.vy * h, 0.0)
	rocket_body.move_and_slide(); rk.x = rocket_body.position.x; rk.y = rocket_body.position.y; rocket_body.position.z = 0.0
	if hit != 0:
		_crash_rocket()
	if absf(rk.wcd - _pf("ring_cd")) < 0.00001:
		_burst(rk.x, rk.y, _col("#c4b5fd"), 2.0)
		_sfx("ring")
	for i in range(w.planets.size()):
		var pv: Vector4 = w.planets[i]; rk_near_cd[i] = maxf(0.0, float(rk_near_cd[i]) - h)
		var d: float = Vector2(rk.x - pv.x, rk.y - pv.y).length() - pv.w - q_rr
		if d < _pf("sling_band"):
			rk_near[i] = minf(float(rk_near[i]), d)
		elif float(rk_near[i]) < 90.0:
			if float(rk_near_cd[i]) <= 0.0:
				var close: bool = float(rk_near[i]) < _pf("sling_close")
				if close:
					slings += 1
				_award(int(_pf("sling_points")) if close else int(_pf("pass_points")), rk.x, rk.y, _col("#fde047") if close else _col("#a5f3fc"))
				_pop("SLINGSHOT!" if close else "Nice pass", rk.x, rk.y + 2.0, _col("#fde047"))
				_sfx("sling")
				_burst(rk.x, rk.y, _col("#fde047"), 1.8)
				rk_near_cd[i] = _pf("sling_cd")
				if close:
					_set_hint("Slingshot! Passing close to a planet swings you around and speeds you up.", 4.0)
			rk_near[i] = 99.0
	var coins: Array = ST[si].get("coins", [])
	for i in range(coins.size()):
		var ca: Array = coins[i]
		if bool(coins_on[i]) and Vector2(rk.x - float(ca[0]), rk.y - float(ca[1])).length() < _pf("coin_r") + 0.3:
			coins_on[i] = false; coins_got += 1; rk.fuel = minf(_pf("fuel_max"), rk.fuel + _pf("coin_fuel"))
			_award(int(_pf("coin_points")), float(ca[0]), float(ca[1]), _col("#fde047"))
			_burst(float(ca[0]), float(ca[1]), _col("#fde047"), 1.1)
			_sfx("coin")
	rk_nudge_cd = maxf(0.0, rk_nudge_cd - h)
	for c in comets:
		var cb: Body = c
		if rk_nudge_cd <= 0.0 and Vector2(rk.x - cb.x, rk.y - cb.y).length() < q_rr + q_cr + 0.35:
			cb.vx = cb.vx * 0.4 + rk.vx * 0.8; cb.vy = cb.vy * 0.4 + rk.vy * 0.8; rk_nudge_cd = _pf("nudge_cd")
			_pop("Nudge!", cb.x, cb.y + 1.0, _col("#a5f3fc"))
			_sfx("flip")
	if Vector2(rk.x - w.portal.x, rk.y - w.portal.y).length() < q_pr + 0.5:
		if delivered >= int(_pi("quotas", si)):
			_clear_stage()
		elif t - last_portal_hint > 5.0:
			last_portal_hint = t
			_set_hint("The portal needs " + str(int(_pi("quotas", si)) - delivered) + " more comets - P2 can sling them in with buoys!", 4.0)

func _update_comets(h: float) -> void:
	launch_t -= h
	if launch_t <= 0.0 and comets.size() < 2 and launched < int(_pi("supply", si)):
		comets.append(_new_comet(w, launched)); launched += 1; launch_t = _pi("interval", si); var la: Array = w.launcher
		_burst(float(la[0]), float(la[1]), _col("#f9a8d4"), 1.6)
		_confetti(float(la[0]) + 1.0, float(la[1]))
	var i: int = comets.size() - 1
	while i >= 0:
		var c: Body = comets[i]; var res: int = _step_comet(w, c, h)
		if c.ring >= 0:
			_burst(c.x, c.y, _col("#67e8f9"), 1.6)
			_sfx("ring")
		if res != 0:
			_comet_done(c, res); comets.remove_at(i)
		i -= 1
	if launched >= int(_pi("supply", si)) and comets.size() == 0 and delivered < int(_pi("quotas", si)) and phase == "play":
		_set_hint("Out of comets!", 3.0); _end_game(false)

func _cursor_target() -> Dictionary:
	var snap: float = _pf("snap_r")
	for i in range(w.rings.size()):
		var g: PackedFloat32Array = w.rings[i]
		if Vector2(cur.x - g[0], cur.y - g[1]).length() < snap or Vector2(cur.x - g[2], cur.y - g[3]).length() < snap:
			return {"t": "ring", "i": i}
	for i in range(w.buoys.size()):
		var b: Vector3 = w.buoys[i]
		if Vector2(cur.x - b.x, cur.y - b.y).length() < snap:
			return {"t": "cycle", "i": i}
	return {"t": "place"}

func _press_action() -> void:
	var tg: Dictionary = _cursor_target(); var kind: String = String(tg["t"])
	if kind == "ring":
		var g: PackedFloat32Array = (w.rings[int(tg["i"])] as PackedFloat32Array).duplicate(); g[4] = 0.0 if g[4] > 0.5 else 1.0; w.rings[int(tg["i"])] = g
		_sfx("ring")
		_burst(cur.x, cur.y, _col("#c4b5fd"), 1.6)
		_set_hint("Warp ring " + ("ON: comets that enter come out the other ring!" if g[4] > 0.5 else "off"), 3.0)
		for rv in rviz:
			var rd: Dictionary = rv
			if int(rd["i"]) == int(tg["i"]):
				var lan: Ent = rd["lan"]
				if lan.anim != null and lan.act_clip != "" and g[4] > 0.5:
					lan.anim.play(lan.act_clip)
	elif kind == "cycle":
		var bi: int = int(tg["i"]); var b: Vector3 = w.buoys[bi]
		if b.z > 0.0:
			w.buoys[bi] = Vector3(b.x, b.y, -1.0); _set_hint("Repel buoy: it pushes things away. Press again to pick it up.", 3.0)
		else:
			w.buoys.remove_at(bi); _set_hint("Buoy picked up.", 2.0)
		_sfx("flip")
		_burst(cur.x, cur.y, _col("#fb923c"), 1.2)
	elif w.buoys.size() < int(_pi("buoys_max", si)):
		for p in w.planets:
			var pv: Vector4 = p
			if Vector2(cur.x - pv.x, cur.y - pv.y).length() < pv.w + 0.8:
				_set_hint("Too close to a planet - place buoys in open space.", 2.0)
				return
		w.buoys.append(Vector3(cur.x, cur.y, 1.0)); _sfx("place")
		_burst(cur.x, cur.y, _col("#67e8f9"), 1.5)
		_set_hint("Buoy placed: a mini gravity well that pulls comets toward it!", 3.5)
	else:
		_set_hint("No buoys left - press Enter on a buoy to flip or pick it up.", 2.5)

func _ai_role_now() -> String:
	if not seen_p1 and not seen_p2:
		return "BOTH"
	if seen_p2 and not seen_p1:
		return "P1"
	return "P2"

# ------------------------------------------------------------------ input
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER); in_tx = (1.0 if r else 0.0) - (1.0 if l else 0.0)
	in_ty = (1.0 if u else 0.0) - (1.0 if dn else 0.0); in_boost = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter)
	in_cx = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	in_cy = (1.0 if Input.is_key_pressed(KEY_UP) else 0.0) - (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0); in_act = enter; var pad_act: bool = false
	for dev in Input.get_connected_joypads():
		var di: int = int(dev); var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X); var ay: float = -Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.2:
			ax = 0.0
		if absf(ay) < 0.2:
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
			in_tx = clampf(in_tx + ax, -1.0, 1.0); in_ty = clampf(in_ty + ay, -1.0, 1.0); in_boost = in_boost or a_btn
		else:
			in_cx = clampf(in_cx + ax, -1.0, 1.0); in_cy = clampf(in_cy + ay, -1.0, 1.0); pad_act = pad_act or a_btn
	in_act = in_act or pad_act; var h1: bool = in_tx != 0.0 or in_ty != 0.0 or in_boost; var h2: bool = in_cx != 0.0 or in_cy != 0.0 or in_act
	if h1:
		seen_p1 = true; last_h1 = t
	if h2:
		seen_p2 = true; last_h2 = t
	in_act_edge = in_act and not enter_prev; enter_prev = in_act
	if h1 or h2:
		_any_input()
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on; ai_manual = true; ai_role = _ai_role_now(); _set_hint("AI buddy " + ("ON (plays " + ai_role + ")" if ai_on else "off"), 2.5)
		_voice("guide_follow")
	tab_prev = tab_now; var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_start_run()
	r_prev = r_now
	if (phase == "win" or phase == "lose") and end_t > 1.2 and (enter or Input.is_key_pressed(KEY_SPACE)):
		_start_run()

# ------------------------------------------------------------------ AI buddy
func _ai_think(h: float) -> void:
	var idle1: bool = t - last_h1 > _pf("ai_idle_secs"); var idle2: bool = t - last_h2 > _pf("ai_idle_secs")
	if ai_role != "P2" and idle1:
		a1_t -= h
		if a1_t <= 0.0:
			a1_t = 0.18; var tgt: Vector2 = Vector2(float((ST[si]["start"] as Array)[0]), float((ST[si]["start"] as Array)[1]))
			var coins: Array = ST[si].get("coins", []); var q: int = int(_pi("quotas", si))
			if delivered < q or coins_on.has(true):
				var bd: float = 1e9
				for i in range(coins.size()):
					var ca: Array = coins[i]; var d: float = Vector2(float(ca[0]) - rk.x, float(ca[1]) - rk.y).length()
					if bool(coins_on[i]) and d < bd:
						bd = d; tgt = Vector2(float(ca[0]), float(ca[1]))
				if bd > 1e8 and delivered >= q:
					tgt = w.portal
			else:
				tgt = w.portal
			a1_d = _plan_rocket(w, rk, tgt)
		in_tx = a1_d.x; in_ty = a1_d.y; in_boost = false
	if ai_role != "P1" and idle2:
		a2_t -= h; in_cx = 0.0; in_cy = 0.0; in_act_edge = false
		if not a2_act.is_empty():
			var tgt2: Vector2 = Vector2(float(a2_act["tx"]), float(a2_act["ty"])); var dv: Vector2 = tgt2 - cur; var dist: float = dv.length()
			if dist > 0.35:
				var spd: float = minf(1.0, dist * 1.2); in_cx = dv.x / dist * spd; in_cy = dv.y / dist * spd
			else:
				a2_pt -= h
				if a2_pt <= 0.0:
					_press_action(); a2_presses -= 1; a2_pt = 0.3
					if a2_presses <= 0:
						a2_act = {}; a2_t = _pf("ai_plan_secs")
		elif plan_on:
			_plan_tick()
		elif a2_t <= 0.0:
			_plan_start()

# ------------------------------------------------------------------ main loop
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	if sfx_life > 0.0:
		sfx_life -= dt
		if sfx_life <= 0.0:
			_sfx_release()
	_step(dt); _visuals(dt); _update_hud(dt)

func _step(dt: float) -> void:
	t += dt; _read_inputs()
	if hint_t > 0.0:
		hint_t -= dt
	if phase == "intro":
		intro_t += dt
		if ai_on and intro_t > 1.6:
			_any_input()
		if phase == "intro":
			return
	if phase == "clear":
		end_t += dt
		if end_t > 2.8:
			banner_text = ""
			if si + 1 >= ST.size():
				_end_game(true)
			else:
				phase = "play"; _load_stage(si + 1)
				if si == 2:
					_voice("race_final_lap")
		return
	if phase != "play":
		end_t += dt
		return
	stage_t += dt; combo_t -= dt
	if combo_t <= 0.0:
		combo = 0
	if not ai_manual:
		ai_on = not (seen_p1 and seen_p2)
	ai_role = _ai_role_now()
	if ai_on:
		_ai_think(dt)
	cur.x = clampf(cur.x + in_cx * _pf("cursor_speed") * dt, 1.0, FW - 1.0); cur.y = clampf(cur.y + in_cy * _pf("cursor_speed") * dt, 1.4, FH - 1.0)
	if in_act_edge:
		in_act_edge = false; _press_action()
	_update_rocket(dt)
	if phase != "play":
		return
	_update_comets(dt)

func _visuals(dt: float) -> void:
	var tt: float = t
	if rk == null:
		return
	rocket_ent.node.position = Vector3.ZERO; var spd: float = Vector2(rk.vx, rk.vy).length()
	var want: float = rk_ang if rk_thrusting else (atan2(rk.vy, rk.vx) if spd > 0.5 else PI / 2.0)
	var d: float = want - rocket_ent.node.rotation.z - PI / 2.0; d = fposmod(d + PI, TAU) - PI; rocket_ent.node.rotation.z += d * minf(1.0, dt * 8.0)
	flame.rotation = Vector3.ZERO; flame.visible = rk_thrusting
	flame.position = Vector3(cos(rocket_ent.node.rotation.z - PI / 2.0) * 1.0, sin(rocket_ent.node.rotation.z - PI / 2.0) * 1.0, 0.1)
	flame.scale = Vector3.ONE * (1.2 + sin(tt * 40.0) * 0.3); shield_mat.albedo_color.a = (0.25 + 0.2 * sin(tt * 18.0)) if rk_inv > 0.0 else 0.0
	if rk_thrusting:
		_puff(rk.x - cos(rk_ang) * 0.6, rk.y - sin(rk_ang) * 0.6, -rk.vx * 0.1 - cos(rk_ang) * 2.0, -rk.vy * 0.1 - sin(rk_ang) * 2.0)
	for i in range(pviz.size()):
		var pv: Dictionary = pviz[i]; var pp: Vector4 = pv["p"]; (pv["body"] as MeshInstance3D).rotation.y = tt * 0.2 + float(i)
		for k in range(3):
			var u: float = fposmod(tt * 0.35 + float(k) / 3.0, 1.0); (pv["wells"][k] as MeshInstance3D).scale = Vector3.ONE * pp.w * (4.6 - 3.3 * u)
			(pv["wmats"][k] as StandardMaterial3D).albedo_color.a = sin(u * PI) * 0.3
	for rv in rviz:
		var rd: Dictionary = rv; var on: bool = (w.rings[int(rd["i"])] as PackedFloat32Array)[4] > 0.5
		(rd["tm"] as StandardMaterial3D).albedo_color.a = 0.95 if on else 0.22
		(rd["dm"] as StandardMaterial3D).albedo_color.a = (0.28 + 0.12 * sin(tt * 6.0)) if on else 0.0
		(rd["tor"] as MeshInstance3D).scale = Vector3.ONE * (1.0 + (0.06 * sin(tt * 6.0) if on else 0.0))
		((rd["lan"] as Ent).node).rotation.z = sin(tt * 2.0 + float(rd["e"])) * 0.15
	var cs: Array = ST[si].get("coins", [])
	for i in range(coin_ents.size()):
		var ce: Ent = coin_ents[i]; ce.node.visible = bool(coins_on[i]); ce.node.rotation.y = tt * 2.5 + float(i)
		ce.node.position.y = float((cs[i] as Array)[1]) + sin(tt * 2.0 + float(i)) * 0.15
	var open: bool = delivered >= int(_pi("quotas", si))
	if portal_ent != null:
		portal_ent.node.scale = Vector3.ONE * ((1.08 + sin(tt * 4.0) * 0.05) if open else 0.95)
		portal_glow_mat.albedo_color.a = (0.35 + 0.15 * sin(tt * 5.0)) if open else 0.08; portal_glow.scale = Vector3.ONE * (1.3 if open else 0.8)
	for i in range(buoy_pool.size()):
		var bp: Dictionary = buoy_pool[i]; var g: Node3D = bp["g"]
		if i >= w.buoys.size():
			g.visible = false
			continue
		var bv: Vector3 = w.buoys[i]; g.visible = true; g.position = Vector3(bv.x, bv.y + sin(tt * 2.0 + float(i)) * 0.12, 0.3)
		var bc: Color = Color(0.4, 0.9, 0.95) if bv.z > 0.0 else Color(0.98, 0.57, 0.24)
		(bp["cm"] as StandardMaterial3D).albedo_color = Color(bc.r, bc.g, bc.b, 0.9)
		(bp["rm"] as StandardMaterial3D).albedo_color = Color(bc.r, bc.g, bc.b, 0.16)
		(bp["hm"] as StandardMaterial3D).albedo_color = Color(bc.r, bc.g, bc.b, 0.9)
		(bp["halo"] as MeshInstance3D).scale = Vector3.ONE * (1.0 + 0.08 * sin(tt * 4.0))
		(bp["range"] as MeshInstance3D).scale = Vector3.ONE * (0.96 + 0.04 * sin(tt * 3.0)); (bp["isl"] as Ent).node.position.y = -0.2
	for i in range(comet_pool.size()):
		var cp: Dictionary = comet_pool[i]; var cg: Node3D = cp["g"]
		if i >= comets.size():
			cg.visible = false
			continue
		var cb: Body = comets[i]; cg.visible = true; cg.position = Vector3(cb.x, cb.y, 0.2); var sp2: float = maxf(Vector2(cb.vx, cb.vy).length(), 0.001)
		(cp["pv"] as Node3D).rotation.z = atan2(cb.vy, cb.vx) + PI / 2.0; (cp["pv"] as Node3D).scale = Vector3(1.0, 0.6 + sp2 * 0.07, 1.0)
	# predicted trajectory (dotted arcs): rocket coasting path and the comet / next-launch path
	var show: bool = phase == "play" or phase == "intro"; arc_cd -= dt
	if arc_cd > 0.0 and show:
		_finish_visuals(dt)
		return
	arc_cd = 0.066; var pr: Array = []
	if show:
		var rb: Body = _copy_body(rk); rb.fuel = 0.0; rb.wcd = rk.wcd
		for i in range(int(_pf("predict_steps"))):
			var cc: int = _rocket_step(w, rb, 0.0, 0.0, 0.016667)
			if i % int(_pf("predict_stride")) == 0:
				pr.append(Vector2(rb.x, rb.y))
			if cc != 0:
				break
	for i in range(dots_r.size()):
		var dq: MeshInstance3D = dots_r[i]; dq.visible = i < pr.size()
		if i < pr.size():
			var pp2: Vector2 = pr[i]; dq.position = Vector3(pp2.x, pp2.y, 0.3); dq.scale = Vector3.ONE * maxf(0.2, 1.0 - float(i) * 0.02)
	var pc: Array = []; var cc0: Body = null
	if comets.size() > 0:
		cc0 = comets[0]
	elif launched < int(_pi("supply", si)):
		cc0 = _new_comet(w, launched)
	if show and cc0 != null:
		var cb2: Body = _copy_body(cc0)
		for i in range(520):
			var cr: int = _step_comet(w, cb2, 0.016667)
			if i % 17 == 0:
				pc.append(Vector2(cb2.x, cb2.y))
			if cr != 0:
				break
	for i in range(dots_c.size()):
		var dc: MeshInstance3D = dots_c[i]; dc.visible = i < pc.size()
		if i < pc.size():
			var pp3: Vector2 = pc[i]; dc.position = Vector3(pp3.x, pp3.y, 0.3)
	_finish_visuals(dt)

func _finish_visuals(dt: float) -> void:
	var tt: float = t; var ai_p2: bool = ai_on and ai_role != "P1" and t - last_h2 > _pf("ai_idle_secs")
	for m in cursor_mats:
		var cm: StandardMaterial3D = m; cm.albedo_color = Color(0.98, 0.57, 0.24, 0.85) if ai_p2 else Color(0.65, 0.71, 0.99, 0.85)
	cursor_node.position = Vector3(cur.x, cur.y, 0.6); cursor_node.rotation.z = tt * 0.8
	kid_ent.node.position = Vector3(cur.x + 0.2, cur.y + 1.9 + sin(tt * 3.0) * 0.12, 0.8)
	racer_ent.node.position.y = 1.15 + maxf(0.0, sin(tt * 5.0) * 0.25) * (2.0 if (phase == "clear" or phase == "win") else 0.2); _upd_fx(dt)
	_upd_pops(dt); shake = maxf(0.0, shake - dt); var sh: float = shake * 1.2 if shake > 0.0 else 0.0
	cam.position = Vector3(FW / 2.0 + (rng.randf() - 0.5) * sh, 11.6 + (rng.randf() - 0.5) * sh, 34.0)
	cam.look_at(Vector3(FW / 2.0, 11.0, 0.0), Vector3.UP)

func _update_hud(dt: float) -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0)); hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1; hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 56.0); hud_score.position = Vector2(vs.x - 190.0, 10.0)
	hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 52.0); hud_sub.position = Vector2(180.0, vs.y - 8.0 - 52.0)
	hud_banner.position = Vector2(vs.x / 2.0 - 320.0, vs.y / 2.0 - 140.0); var q: int = int(_pi("quotas", si))
	var names: Array = P.get("stage_names", ["", "", ""])
	hud_tl.text = "POCKET SOLAR SLINGSHOT\nStage " + str(si + 1) + ": " + String(names[si]) + "\nComets " + str(delivered) + " / " + str(q) + (" (portal open)" if delivered >= q else "") + "\nCoins " + str(coins_got)
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nSlingshots " + str(slings) + "\nBest " + str(maxi(best, score))
	var tips: Array = P.get("tips", ["Closer to a planet = stronger pull!"]); var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		h = String(tips[int(floor(t / 7.0)) % tips.size()])
	if phase == "intro":
		h = "Press any key to launch! " + String(tips[0])
	if phase == "win":
		h = "You slung every comet home! Gravity is awesome."
	if phase == "lose":
		h = "Try again - closer to a planet = stronger pull!"
	hud_hint.text = "STEM: " + h; var tg: Dictionary = _cursor_target(); var tk: String = String(tg["t"])
	var act: String = "toggle warp ring" if tk == "ring" else ("flip / pick up buoy" if tk == "cycle" else "place buoy")
	hud_sub.text = "Fuel " + str(int(rk.fuel)) + "  Shields " + str(rk_shield) + "   Buoys " + str(int(_pi("buoys_max", si)) - w.buoys.size()) + " left   Enter: " + act + "   AI buddy: " + ("ON (" + ai_role + ")" if ai_on else "off") + "\nP1: WASD thrust, Space boost | P2: Arrows move, Enter place | Tab AI | R reset"
	hud_banner.text = banner_text; hud_banner.visible = banner_text != ""

func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "stage": si + 1, "delivered": delivered, "quota": int(_pi("quotas", si)), "combo": combo,
		"shields": rk_shield, "fuel": rk.fuel if rk != null else 0.0, "coins": coins_got, "slings": slings, "buoys": w.buoys.size() if w != null else 0,
		"p1": Vector2(rk.x, rk.y) if rk != null else Vector2.ZERO, "p2": cur, "ai": ai_on, "ai_role": ai_role}

func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null; sfx_script = null
	if bark_player != null:
		bark_player.stop(); bark_player.stream = null
	bark_player = null; comets.clear(); plan_comets.clear(); plan_acts.clear(); plan_w = null; w = null; rk = null; pviz.clear(); rviz.clear()
	coin_ents.clear(); buoy_pool.clear(); comet_pool.clear(); dots_r.clear(); dots_c.clear(); fx_star.clear(); fx_ring.clear(); fx_smat.clear()
	fx_rmat.clear(); exhaust.clear(); pops.clear(); bark_at.clear(); _gltf_cache.clear(); _gltf_docs.clear(); _gltf_states.clear(); portal_ent = null
	cannon_ent = null; rocket_ent = null; kid_ent = null; racer_ent = null; tex_glow = null; shield_mat = null; portal_glow_mat = null
	cursor_mats.clear(); env = null; rng = null
