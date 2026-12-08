# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Storm Harbor Pilots (lighthouse_harbor_guide), Godot 4 target.
## P1 sails the boat (WASD + Space boost). P2 steers the lighthouse beam (Arrows turn and focus, Enter pulse).
## The sailboat is a CharacterBody3D (floating motion mode) on a StaticBody3D sea floor whose top sits at y = 0.
## Light travels in straight lines: rocks and ships cast shadows in the beam.
const RECIPE_JSON: String = "{\"id\":\"lighthouse_harbor_guide\",\"title\":\"Storm Harbor Pilots\",\"genre\":\"lighthouse_harbor_guide\",\"theme\":{\"sky\":\"#5d6f86\",\"ground\":\"#1f8a8f\",\"accent\":\"#f6c453\"},\"params\":{\"world_x\":30,\"world_z\":17,\"boat_radius\":1,\"boat_speed\":6.4,\"boat_accel\":3.6,\"boost_mult\":1.55,\"boost_max\":100,\"boost_drain\":38,\"boost_regen\":20,\"fog_slow\":0.62,\"pick_radius\":1.7,\"hull_max\":5,\"bump_cooldown\":1.4,\"bump_bounce\":4.5,\"headland_radius\":3.2,\"aim_start_deg\":35,\"aim_turn_rate\":1.35,\"focus_rate\":0.9,\"focus_start\":0.45,\"beam_wide_deg\":36,\"beam_narrow_deg\":9,\"beam_range_wide\":27,\"beam_range_narrow\":52,\"beam_rays\":28,\"pulse_mult\":2.6,\"pulse_seconds\":1,\"pulse_cooldown\":3.5,\"pulse_range_bonus\":1.18,\"fog_burn_rate\":0.28,\"beacon_rate\":0.3,\"beacon_decay\":0.25,\"calm_rate\":0.22,\"dock_radius\":3.4,\"combo_window\":6,\"combo_max\":5,\"crate_points\":100,\"pengu_points\":250,\"coin_points\":50,\"beacon_points\":150,\"fog_points\":120,\"wave_points\":80,\"clear_points\":500,\"time_bonus_per_sec\":5,\"hull_bonus\":100,\"level_clear_pause\":2.6,\"ai_human_grace\":4,\"ai_think\":0.35,\"rain_drops\":700,\"lighthouse\":[-23,-11.5],\"wave_push\":[3.4,4.3,5.2],\"dock\":[25,11.5],\"start\":[-21,10],\"level_names\":[\"Misty Cove\",\"Rocky Shoals\",\"Thunder Channel\"],\"level_time\":[130,125,120],\"storm_dark\":[0,0.35,0.7],\"crate_quota\":[7,9,10],\"levels\":[{\"rocks\":[[-10,-3,2],[4,5,2.2],[14,-7,2],[-16,4,1.6]],\"ships\":[],\"fogs\":[[2,-10,5.5],[16,5,5]],\"waves\":[[-3,12,5,1,-0.4]],\"beacons\":[[-8,-12],[21,-2]],\"crates\":[[-14,-7],[-1,1],[9,-1],[10,12],[-6,13],[1,-11],[17,6]],\"pengus\":[[20,-13]],\"coins\":[[-12,12],[-5,6],[6,12],[18,1],[23,6],[-2,-5]]},{\"rocks\":[[-5.5,-1,2],[-7,9,2],[9,8.5,2.2],[18.5,-5,2],[24,3.5,1.8],[-24,-3,1.6]],\"ships\":[[2.5,4,2.4]],\"fogs\":[[-5,-9,5],[12,0,5.2],[20,8,4.6]],\"waves\":[[-4,7,5,1,0.3],[16,-6,5.2,-1,0.6]],\"beacons\":[[-14,-2],[8,13],[23,-9]],\"crates\":[[-16,-4],[-2,4],[6,-1],[-10,12],[12,14],[-5,-10],[11,0],[21,8]],\"pengus\":[[27,-3],[-18,13]],\"coins\":[[-9,5],[1,13],[7,3],[16,12],[25,-8],[-8,-6]]},{\"rocks\":[[-15,14,2],[-23,2.5,1.9],[5,13,2.2],[15.5,10,2],[22,-10.5,2.2],[13,-2.5,2],[-14,-14,1.8]],\"ships\":[[-5.5,8.5,2.5]],\"fogs\":[[-14,9,4.8],[8,0,5.4],[20,9,4.8]],\"waves\":[[-6,3,5,1,0.5],[10,13,5,-1,-0.5],[17,-10,5.4,-1,0.7]],\"beacons\":[[-18,-4],[12,4],[24,-4]],\"crates\":[[-18,2],[-8,4],[6,-6],[-1,8],[14,14],[-14,10],[8,-1],[20,9],[24,7]],\"pengus\":[[27,-14],[0,14.5]],\"coins\":[[-10,-4],[-1,5],[7,6],[17,4],[25,0],[4,-12]]}]}}"
class Ent:
	var kind: String = ""; var size: float = 1.0; var node: Node3D = null; var wrap: Node3D = null
	var meshes: Array = []; var anim: AnimationPlayer = null; var idle_clip: String = ""; var act_clip: String = ""
# one small record type serves fogs, waves, beacons and pickups
class Obj:
	var x: float = 0.0; var z: float = 0.0; var r: float = 1.0; var hp: float = 1.0
	var burn: float = 0.0; var calm: float = 0.0; var dx: float = 1.0; var dz: float = 0.0
	var prog: float = 0.0; var ph: float = 0.0; var done: bool = false; var lit: bool = false
	var got: bool = false; var hidden: bool = false; var pengu: bool = false; var node: Node3D = null
	var foam: Node3D = null; var arrow: Node3D = null; var ent: Ent = null; var glow: MeshInstance3D = null
	var light: OmniLight3D = null; var mat_a: StandardMaterial3D = null; var mat_b: StandardMaterial3D = null; var mat_c: StandardMaterial3D = null
	var sps: Array = []; var mats: Array = []; var base: Array = []
const ASSET_IDS: Dictionary = {
	"light": "prop_lighthouse_coastal", "boat": "vehicle_sailboat_island", "ship": "prop_pirate_ship",
	"fisher": "human_fisherman_harbor", "pengu": "anim_penguin_waddle", "lantern": "anim_cozy_lantern_sway",
	"flag": "plat_goal_flagpole", "coin": "plat_star_coin"
}
const ASSET_SIZE: Dictionary = {
	"light": 10.0, "boat": 4.2, "ship": 5.6, "fisher": 2.4, "pengu": 1.7, "lantern": 2.8, "flag": 5.2, "coin": 1.3
}
const ASSET_ROT: Dictionary = {
	"light": Vector3(0.0, 0.0, PI / 2.0), "boat": Vector3(0.0, 0.653, PI / 2.0), "ship": Vector3(0.0, 0.53, PI / 2.0),
	"fisher": Vector3(0.0, 1.2, PI / 2.0), "flag": Vector3(0.0, 0.0, PI / 2.0)
}
const ASSET_CLIPS: Dictionary = {
	"boat": ["sail", "idle"], "fisher": ["idle"], "pengu": ["walk", "idle"], "lantern": ["idle"]
}
const TIPS: Array = [
	"STEM tip: light travels in straight lines - a rock in the way makes a shadow the beam cannot cross!",
	"STEM tip: a narrow beam shines farther, a wide beam lights a bigger area.",
	"STEM tip: the lamp spins but each ray of light still goes straight. Turn the beam to aim it!",
	"P2: ArrowUp / ArrowDown focus the beam, Enter fires a bright pulse."
]
var P: Dictionary = {}; var TH: Dictionary = {}; var LX: float = -26.0; var LZ: float = -13.5
var WX: float = 30.0; var WZ: float = 17.0; var BR: float = 1.0; var DX: float = 25.0
var DZ: float = 11.5
# game state
var phase: String = "play"; var clock: float = 0.0; var t: float = 0.0; var tleft: float = 100.0
var level: int = 0; var score: int = 0; var combo: int = 0; var combo_t: float = 0.0
var hull: int = 5; var boost: float = 100.0; var bump_cd: float = 0.0; var bx: float = 0.0
var bz: float = 0.0; var bvx: float = 0.0; var bvz: float = 0.0; var byaw: float = 0.0
var boosting: bool = false; var in_fog: bool = false; var in_wave: bool = false; var aim: float = 0.0
var focus: float = 0.5; var pulse_t: float = 0.0; var pulse_cd: float = 0.0; var gate_open: bool = false
var ai_on: bool = true; var ai_role: String = "BOTH"; var hint_text: String = ""; var hint_t: float = 0.0
var shake: float = 0.0; var end_t: float = 0.0; var flash: float = 0.0; var got: int = 0
var lit_count: int = 0; var fogs_cleared: int = 0; var waves_calmed: int = 0; var lose_why: String = ""
var seen_p1: bool = false; var seen_p2: bool = false; var last_h1: float = -99.0; var last_h2: float = -99.0
var p1x: float = 0.0; var p1y: float = 0.0; var p1b: bool = false; var p2x: float = 0.0
var p2y: float = 0.0; var p2f: bool = false; var pulse_req: bool = false; var enter_prev: bool = false
var tab_prev: bool = false; var r_prev: bool = false; var hud_t: float = 0.0; var ai_think: float = 0.0
var ai_has_tgt: bool = false; var ai_tgt: Vector3 = Vector3.ZERO; var ai_tgt_kind: String = ""; var ai_stuck: float = 0.0
var ai_last: Vector2 = Vector2.ZERO; var ai_wander_t: float = 0.0; var ai_wander: Vector2 = Vector2.ZERO; var ai_beam_turn: float = 0.0
var ai_beam_foc: float = 0.0; var ai_beam_pulse: bool = false; var ai_pil: Vector3 = Vector3.ZERO
# world
var blk: Array = []; var fogs: Array = []; var waves: Array = []; var beacons: Array = []
var crates: Array = []; var coins: Array = []; var lv_ents: Array = []; var lv_root: Node3D = null
var boat_body: CharacterBody3D = null; var boat_ent: Ent = null; var light_ent: Ent = null; var fisher_ent: Ent = null
var flag_ent: Ent = null; var dock_ring_mat: StandardMaterial3D = null; var cam: Camera3D = null; var env: Environment = null
var sky_mat: ProceduralSkyMaterial = null; var key_light: DirectionalLight3D = null; var lamp_light: OmniLight3D = null; var lamp_head: Node3D = null
var lamp_glow_mat: StandardMaterial3D = null; var beam_mi: MeshInstance3D = null; var beam_im: ImmediateMesh = null; var beam_mat: StandardMaterial3D = null
var rain: CPUParticles3D = null; var fx_nodes: Array = []; var fx_mats: Array = []; var fx_t: Array = []
var fx_sc: Array = []; var fx_head: int = 0; var pop_nodes: Array = []; var pop_t: Array = []
var pop_head: int = 0; var rng: RandomNumberGenerator = null; var tex_glow: GradientTexture2D = null
# hud
var hud_tl: Label = null; var hud_hint: Label = null; var hud_score: Label = null; var hud_sub: Label = null
var hud_end: Label = null
# audio / glb
var sfx: Node = null; var sfx_script: Resource = null; var bark_player: AudioStreamPlayer = null; var bark_at: Dictionary = {}
var _gltf_docs: Array = []; var _gltf_states: Array = []; var _gltf_cache: Dictionary = {}
func _pf(k: String) -> float:
	return float(P.get(k, 0.0))
func _pz(k: String, z: int) -> float:
	var a: Array = P.get(k, [0.0])
	if a.size() == 0:
		return 0.0
	return float(a[mini(z, a.size() - 1)])
func _col(hex: String) -> Color:
	return Color.html(hex)
# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {}); TH = root_d.get("theme", {})
	var lp: Array = P.get("lighthouse", [-26.0, -13.5])
	LX = float(lp[0]); LZ = float(lp[1])
	var dp: Array = P.get("dock", [25.0, 11.5])
	DX = float(dp[0]); DZ = float(dp[1]); WX = _pf("world_x")
	WZ = _pf("world_z"); BR = _pf("boat_radius"); rng = RandomNumberGenerator.new()
	rng.seed = 7654321
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)
	_make_textures()
	_setup_env()
	_build_world()
	_build_fx()
	_build_hud()
	_reset_game()
func _make_textures() -> void:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	tex_glow = GradientTexture2D.new(); tex_glow.gradient = g; tex_glow.fill = GradientTexture2D.FILL_RADIAL
	tex_glow.fill_from = Vector2(0.5, 0.5); tex_glow.fill_to = Vector2(1.0, 0.5); tex_glow.width = 64
	tex_glow.height = 64
func _mat(c: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = rough
	return m
func _glow_mat(c: Color, use_tex: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.albedo_color = c
	if use_tex:
		m.albedo_texture = tex_glow
	return m
func _soft_mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.disable_fog = true; m.albedo_color = c
	return m
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh; mi.material_override = m; mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new()
	s.radius = r; s.height = r * 2.0; s.radial_segments = 12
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
	cy.top_radius = rt; cy.bottom_radius = rb; cy.height = h
	cy.radial_segments = 10
	return _mi(cy, _mat(c), pos, parent)
func _make_body(kind: String, shape: Shape3D, pos: Vector3, parent: Node) -> Node3D:
	var b: Node3D = CharacterBody3D.new() if kind == "character" else StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	b.add_child(cs)
	b.position = pos
	parent.add_child(b)
	return b
func _cyl_shape(r: float, h: float) -> CylinderShape3D:
	var s := CylinderShape3D.new()
	s.radius = r; s.height = h
	return s
# a staged scene may already hold placeholder nodes with these names: replace them, never duplicate
func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm)
		remove_child(old)
		old.free()
func _setup_env() -> void:
	for nm in ["WorldEnvironment", "Camera3D", "Sea", "Sailboat"]:
		_clear_named(nm)
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"; env = Environment.new()
	var sky := Sky.new()
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = _col("#3b4a62")
	sky_mat.sky_horizon_color = _col(String(TH.get("sky", "#5d6f86")))
	sky_mat.ground_horizon_color = _col("#4a5a70")
	sky_mat.ground_bottom_color = _col("#26303f")
	sky.sky_material = sky_mat; env.background_mode = Environment.BG_SKY; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#a9bdd6")
	env.ambient_light_energy = 0.55; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.12
	env.glow_enabled = true; env.glow_intensity = 0.4; env.fog_enabled = true
	env.fog_light_color = _col("#5d6f86")
	env.fog_density = 0.004; we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new(); key_light.name = "KeyLight"
	key_light.light_color = _col("#ffe6bf")
	key_light.light_energy = 1.1; key_light.shadow_enabled = true; key_light.rotation_degrees = Vector3(-58.0, -35.0, 0.0)
	add_child(key_light)
	cam = Camera3D.new(); cam.name = "Camera3D"; cam.fov = 45.0
	cam.position = Vector3(0.0, 36.0, 27.0)
	add_child(cam)
	cam.current = true
	cam.look_at(Vector3(0.0, 0.0, 1.5), Vector3.UP)
func _rock_pile(r: float, seed_v: float, parent: Node, pos: Vector3) -> Node3D:
	var g := Node3D.new()
	g.position = pos
	parent.add_child(g)
	for i in range(4):
		var rr: float = r * (0.95 if i == 0 else 0.5 + 0.12 * float((int(seed_v) + i) % 3))
		var off: Vector3 = Vector3.ZERO
		if i > 0:
			off = Vector3(cos(seed_v + float(i) * 2.1) * r * 0.75, 0.0, sin(seed_v + float(i) * 2.1) * r * 0.75)
		var mi: MeshInstance3D = _sph(rr, _col("#6b7480") if i % 2 == 0 else _col("#4b5461"), Vector3(1.0, 0.75, 1.0), Vector3(off.x, r * 0.35, off.z), g)
		mi.rotation = Vector3(seed_v + float(i), float(i), seed_v)
	var ring := TorusMesh.new()
	ring.inner_radius = r * 1.05; ring.outer_radius = r * 1.4
	var fm: StandardMaterial3D = _soft_mat(Color(0.93, 0.97, 0.97, 0.5))
	_mi(ring, fm, Vector3(0.0, 0.1, 0.0), g).scale = Vector3(1.0, 0.1, 1.0)
	return g
func _build_world() -> void:
	# sea floor: top surface at y = 0
	var sea := StaticBody3D.new()
	sea.name = "Sea"; sea.collision_layer = 4; sea.collision_mask = 0
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(96.0, 1.0, 64.0); cs.shape = bs
	sea.add_child(cs)
	sea.position = Vector3(0.0, -0.5, 0.0)
	add_child(sea)
	var pm := PlaneMesh.new()
	pm.size = Vector2(200.0, 130.0)
	var sm: StandardMaterial3D = _mat(_col(String(TH.get("ground", "#1f8a8f"))), 0.35)
	sm.metallic = 0.1
	var smi: MeshInstance3D = _mi(pm, sm, Vector3(0.0, 0.5, 0.0), sea)
	smi.name = "SeaSurface"
	# headland + lighthouse
	var hl := StaticBody3D.new()
	hl.name = "Headland"
	var hcs := CollisionShape3D.new()
	hcs.shape = _cyl_shape(_pf("headland_radius"), 4.0)
	hl.add_child(hcs)
	hl.position = Vector3(LX, 2.0, LZ)
	add_child(hl)
	var piles: Node3D = _rock_pile(_pf("headland_radius") * 1.05, 3.0, self, Vector3(LX, 0.0, LZ))
	piles.scale = Vector3(1.15, 0.7, 1.15); light_ent = _new_ent("light", self); light_ent.node.position = Vector3(LX, 0.8, LZ)
	lamp_head = Node3D.new(); lamp_head.position = Vector3(LX, 8.4, LZ)
	add_child(lamp_head)
	var lcone := CylinderMesh.new()
	lcone.top_radius = 0.0; lcone.bottom_radius = 0.45; lcone.height = 1.6
	var lm: MeshInstance3D = _mi(lcone, _glow_mat(Color(1.0, 0.82, 0.45, 0.9), false), Vector3(0.9, 0.0, 0.0), lamp_head)
	lm.rotation = Vector3(0.0, 0.0, -PI / 2.0)
	var lg := QuadMesh.new()
	lg.size = Vector2(1.0, 1.0); lamp_glow_mat = _glow_mat(Color(1.0, 0.82, 0.48, 0.8), true); lamp_glow_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	var lgm: MeshInstance3D = _mi(lg, lamp_glow_mat, Vector3(LX, 8.4, LZ), self)
	lgm.scale = Vector3(7.0, 7.0, 7.0); lamp_light = OmniLight3D.new()
	lamp_light.light_color = _col("#ffd27a")
	lamp_light.light_energy = 2.0; lamp_light.omni_range = 38.0; lamp_light.position = Vector3(LX, 8.4, LZ)
	add_child(lamp_light)
	# dock + goal flag
	var dock := Node3D.new()
	dock.position = Vector3(DX, 0.0, DZ)
	add_child(dock)
	_box(Vector3(7.5, 0.5, 4.4), _col("#8a5a2b"), Vector3(1.4, 0.15, 0.6), dock)
	for i in range(4):
		_cyl(0.22, 0.26, 1.6, _col("#5b3a1c"), Vector3(-1.9 + float(i) * 1.5, 0.3, -1.7), dock)
	var dr := TorusMesh.new()
	dr.inner_radius = _pf("dock_radius") - 0.35; dr.outer_radius = _pf("dock_radius"); dock_ring_mat = _glow_mat(Color(0.96, 0.77, 0.33, 0.3), false)
	_mi(dr, dock_ring_mat, Vector3(0.0, 0.3, 0.0), dock).scale = Vector3(1.0, 0.05, 1.0)
	flag_ent = _new_ent("flag", dock); flag_ent.node.position = Vector3(3.2, 0.4, -0.2); fisher_ent = _new_ent("fisher", dock)
	fisher_ent.node.position = Vector3(0.6, 0.4, 1.1); fisher_ent.node.rotation.y = -0.7
	# the sailboat: a floating CharacterBody3D (its collision cylinder rests just above the sea floor)
	var bb: CharacterBody3D = _make_body("character", _cyl_shape(BR, 1.0), Vector3(0.0, 0.0, 0.0), self) as CharacterBody3D
	boat_body = bb; boat_body.name = "Sailboat"; boat_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	boat_body.collision_layer = 2; boat_body.collision_mask = 1
	(boat_body.get_child(0) as CollisionShape3D).position = Vector3(0.0, 0.58, 0.0)
	boat_ent = _new_ent("boat", self)
	# beam
	beam_im = ImmediateMesh.new(); beam_mat = StandardMaterial3D.new(); beam_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	beam_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; beam_mat.cull_mode = BaseMaterial3D.CULL_DISABLED; beam_mat.vertex_color_use_as_albedo = true
	beam_mat.disable_fog = true; beam_mi = MeshInstance3D.new(); beam_mi.mesh = beam_im
	beam_mi.set_meta("allow_float", true)
	beam_mi.set_meta("allow_buried", true)
	beam_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(beam_mi)
	# rain
	rain = CPUParticles3D.new(); rain.amount = 260; rain.lifetime = 0.9
	rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; rain.emission_box_extents = Vector3(45.0, 0.2, 30.0); rain.direction = Vector3(0.0, -1.0, 0.0)
	rain.initial_velocity_min = 26.0; rain.initial_velocity_max = 32.0
	var rm := BoxMesh.new()
	rm.size = Vector3(0.04, 1.0, 0.04); rain.mesh = rm; rain.material_override = _soft_mat(Color(0.8, 0.9, 1.0, 0.3))
	rain.position = Vector3(0.0, 28.0, 0.0)
	rain.set_meta("allow_float", true)
	rain.set_meta("allow_buried", true)
	add_child(rain)
	rain.emitting = true
# ------------------------------------------------------------------ GLB entities
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	if kind == "light":
		_cyl(1.0, 1.6, 6.0, _col("#f4f1ea"), Vector3(0.0, 3.0, 0.0), g)
		_cyl(1.2, 1.2, 0.8, _col("#d9534f"), Vector3(0.0, 3.0, 0.0), g)
		_cyl(0.8, 0.8, 1.0, _col("#ffd27a"), Vector3(0.0, 6.8, 0.0), g)
		_cyl(0.0, 1.1, 0.9, _col("#d9534f"), Vector3(0.0, 7.8, 0.0), g)
	elif kind == "boat":
		_box(Vector3(2.6, 0.5, 1.1), _col("#fff3d6"), Vector3(0.0, 0.3, 0.0), g)
		_cyl(0.06, 0.06, 2.4, _col("#8a5a2b"), Vector3(0.1, 1.7, 0.0), g)
		_box(Vector3(1.4, 1.9, 0.05), _col("#ffffff"), Vector3(-0.3, 1.8, 0.0), g)
	elif kind == "ship":
		_box(Vector3(4.4, 0.9, 1.7), _col("#6b4426"), Vector3(0.0, 0.5, 0.0), g)
		_box(Vector3(1.6, 1.8, 0.06), _col("#2b2b33"), Vector3(0.3, 2.6, 0.0), g)
	elif kind == "fisher":
		_cyl(0.34, 0.34, 1.4, _col("#f6c453"), Vector3(0.0, 0.9, 0.0), g)
		_sph(0.3, _col("#f2c6a0"), Vector3.ONE, Vector3(0.0, 1.75, 0.0), g)
	elif kind == "pengu":
		_sph(0.5, _col("#1f2937"), Vector3(1.0, 1.3, 0.9), Vector3(0.0, 0.7, 0.0), g)
		_sph(0.36, _col("#ffffff"), Vector3(0.9, 1.1, 0.5), Vector3(0.0, 0.62, 0.3), g)
	elif kind == "lantern":
		_cyl(0.5, 0.6, 0.3, _col("#374151"), Vector3(0.0, 0.15, 0.0), g)
		_cyl(0.45, 0.45, 1.2, _col("#ffe3a3"), Vector3(0.0, 0.9, 0.0), g)
		_cyl(0.0, 0.6, 0.45, _col("#374151"), Vector3(0.0, 1.7, 0.0), g)
	elif kind == "flag":
		_cyl(0.1, 0.12, 5.0, _col("#e5e7eb"), Vector3(0.0, 2.5, 0.0), g)
		_box(Vector3(1.8, 1.0, 0.05), _col("#f6c453"), Vector3(0.95, 4.4, 0.0), g)
	elif kind == "coin":
		_cyl(0.55, 0.55, 0.12, _col("#ffd34d"), Vector3(0.0, 0.6, 0.0), g).rotation = Vector3(PI / 2.0, 0.0, 0.0)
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
func _new_ent(kind: String, parent: Node) -> Ent:
	var e := Ent.new()
	e.kind = kind; e.size = float(ASSET_SIZE.get(kind, 1.0)); e.node = Node3D.new()
	parent.add_child(e.node)
	e.wrap = _fallback(kind)
	e.node.add_child(e.wrap)
	_collect_meshes(e.wrap, e.meshes)
	_dress(e)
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
# imported physics bodies are decoration only here: keep them from blocking the boat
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
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z)); mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap)
		wrap.free()
		return
	var sz: Vector3 = mx - mn
	var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = Vector3(-(mn.x + mx.x) * 0.5, -mn.y, -(mn.z + mx.z) * 0.5); wrap.scale = Vector3.ONE * k
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap; e.meshes = []
	_collect_meshes(wrap, e.meshes)
	for m2 in e.meshes:
		(m2 as MeshInstance3D).set_meta("allow_float", true)
		(m2 as MeshInstance3D).set_meta("allow_buried", true)
	e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"])); e.act_clip = _clip_for(e.anim, ["activate", "wave", "cast"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)
func _play_act(e: Ent) -> void:
	if e != null and e.anim != null and e.act_clip != "":
		e.anim.play(e.act_clip)
# ------------------------------------------------------------------ level objects
func _clear_level() -> void:
	if lv_root != null:
		if lv_root.get_parent() != null:
			lv_root.get_parent().remove_child(lv_root)
		lv_root.free()
		lv_root = null
	lv_ents.clear()
	blk.clear()
	fogs.clear()
	waves.clear()
	beacons.clear()
	crates.clear()
	coins.clear()
func _build_level(li: int) -> void:
	_clear_level()
	lv_root = Node3D.new(); lv_root.name = "LevelRoot"
	add_child(lv_root)
	var lvs: Array = P.get("levels", [])
	var lv: Dictionary = lvs[li]
	for a in lv.get("rocks", []):
		var arr: Array = a
		var rx: float = float(arr[0])
		var rz: float = float(arr[1])
		var rr: float = float(arr[2])
		_rock_pile(rr, float(blk.size() + li * 5 + 1), lv_root, Vector3(rx, 0.0, rz))
		var rb: Node3D = _make_body("static", _cyl_shape(rr, 3.0), Vector3(rx, 1.5, rz), lv_root)
		rb.collision_layer = 1
		blk.append(Vector3(rx, rz, rr))
	for a in lv.get("ships", []):
		var arr2: Array = a
		var sx: float = float(arr2[0])
		var sz: float = float(arr2[1])
		var sr: float = float(arr2[2])
		var e: Ent = _new_ent("ship", lv_root)
		e.node.position = Vector3(sx, 0.1, sz); e.node.rotation.y = 0.5
		lv_ents.append(e)
		var sb: Node3D = _make_body("static", _cyl_shape(sr, 3.0), Vector3(sx, 1.5, sz), lv_root)
		sb.collision_layer = 1
		blk.append(Vector3(sx, sz, sr))
	for a in lv.get("fogs", []):
		var arr3: Array = a
		var f := Obj.new()
		f.x = float(arr3[0]); f.z = float(arr3[1]); f.r = float(arr3[2])
		f.node = Node3D.new(); f.node.position = Vector3(f.x, 0.0, f.z)
		lv_root.add_child(f.node)
		for i in range(11):
			var an: float = rng.randf() * TAU
			var rr2: float = sqrt(rng.randf()) * f.r * 0.62
			var sc: float = f.r * (1.0 + rng.randf() * 0.6)
			var fm: StandardMaterial3D = _soft_mat(Color(0.84, 0.87, 0.91, 0.5))
			var s: MeshInstance3D = _sph(1.0, Color.WHITE, Vector3(sc, sc * 0.45, sc), Vector3(cos(an) * rr2, 1.6 + rng.randf(), sin(an) * rr2), f.node)
			s.material_override = fm
			f.sps.append(s)
			f.mats.append(fm)
			f.base.append(Vector3(s.position.x, sc, s.position.z))
		fogs.append(f)
	for a in lv.get("waves", []):
		var arr4: Array = a
		var w := Obj.new()
		w.x = float(arr4[0]); w.z = float(arr4[1]); w.r = float(arr4[2])
		var n: float = maxf(0.001, sqrt(float(arr4[3]) * float(arr4[3]) + float(arr4[4]) * float(arr4[4])))
		w.dx = float(arr4[3]) / n; w.dz = float(arr4[4]) / n; w.node = Node3D.new()
		w.node.position = Vector3(w.x, 0.0, w.z)
		lv_root.add_child(w.node)
		var dm := CylinderMesh.new()
		dm.top_radius = w.r; dm.bottom_radius = w.r; dm.height = 0.05
		w.mat_a = _soft_mat(Color(0.04, 0.18, 0.23, 0.4))
		_mi(dm, w.mat_a, Vector3(0.0, 0.14, 0.0), w.node)
		w.foam = Node3D.new()
		w.node.add_child(w.foam)
		w.mat_b = _soft_mat(Color(0.95, 0.98, 0.98, 0.8))
		for i in range(10):
			var fa: float = float(i) * TAU / 10.0
			var fr: float = w.r * (0.45 + 0.08 * float(i % 4))
			var piece: MeshInstance3D = _box(Vector3(1.4, 0.06, 0.25), Color.WHITE, Vector3(cos(fa) * fr, 0.22, sin(fa) * fr), w.foam)
			piece.material_override = w.mat_b; piece.rotation.y = -fa + PI / 2.0
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0; cone.bottom_radius = 0.7; cone.height = 1.6
		w.mat_c = _glow_mat(Color(1.0, 0.82, 0.48, 0.8), false)
		var arrow_holder := Node3D.new()
		arrow_holder.position = Vector3(0.0, 0.5, 0.0); arrow_holder.rotation = Vector3(PI / 2.0, atan2(w.dx, w.dz), 0.0)
		w.node.add_child(arrow_holder)
		_mi(cone, w.mat_c, Vector3.ZERO, arrow_holder)
		w.arrow = arrow_holder
		waves.append(w)
	for a in lv.get("beacons", []):
		var arr5: Array = a
		var bc := Obj.new()
		bc.x = float(arr5[0]); bc.z = float(arr5[1]); bc.ent = _new_ent("lantern", lv_root)
		bc.ent.node.position = Vector3(bc.x, 0.1, bc.z)
		lv_ents.append(bc.ent)
		_cyl(1.1, 1.3, 0.3, _col("#3b4a5a"), Vector3(bc.x, 0.0, bc.z), lv_root)
		var qm := QuadMesh.new()
		qm.size = Vector2(1.0, 1.0); bc.mat_a = _glow_mat(Color(1.0, 0.75, 0.3, 0.0), true); bc.mat_a.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		bc.glow = _mi(qm, bc.mat_a, Vector3(bc.x, 1.9, bc.z), lv_root); bc.light = OmniLight3D.new()
		bc.light.light_color = _col("#ffc04d")
		bc.light.light_energy = 0.0; bc.light.omni_range = 9.0; bc.light.position = Vector3(bc.x, 2.0, bc.z)
		lv_root.add_child(bc.light)
		beacons.append(bc)
	var ci: int = 0
	for a in lv.get("crates", []):
		var arr6: Array = a
		var it := Obj.new()
		it.x = float(arr6[0]); it.z = float(arr6[1]); it.ph = float(ci)
		ci += 1; it.node = Node3D.new(); it.node.position = Vector3(it.x, 0.0, it.z)
		lv_root.add_child(it.node)
		_box(Vector3(1.2, 1.0, 1.2), _col("#b0763a"), Vector3(0.0, 0.5, 0.0), it.node)
		_box(Vector3(1.26, 0.18, 1.26), _col("#f6c453"), Vector3(0.0, 0.5, 0.0), it.node)
		_box(Vector3(0.18, 1.06, 1.26), _col("#f6c453"), Vector3(0.0, 0.5, 0.0), it.node)
		crates.append(it)
	for a in lv.get("pengus", []):
		var arr7: Array = a
		var pt := Obj.new()
		pt.x = float(arr7[0]); pt.z = float(arr7[1]); pt.pengu = true
		pt.ph = float(ci); ci += 1; pt.node = Node3D.new()
		pt.node.position = Vector3(pt.x, 0.0, pt.z)
		lv_root.add_child(pt.node)
		_cyl(1.5, 1.7, 0.3, _col("#e8f4f8"), Vector3(0.0, 0.05, 0.0), pt.node)
		pt.ent = _new_ent("pengu", pt.node); pt.ent.node.position = Vector3(0.0, 0.2, 0.0)
		lv_ents.append(pt.ent)
		crates.append(pt)
	var ki: int = 0
	for a in lv.get("coins", []):
		var arr8: Array = a
		var cn := Obj.new()
		cn.x = float(arr8[0]); cn.z = float(arr8[1]); cn.ph = float(ki)
		ki += 1; cn.ent = _new_ent("coin", lv_root); cn.ent.node.position = Vector3(cn.x, 0.9, cn.z)
		lv_ents.append(cn.ent)
		coins.append(cn)
# ------------------------------------------------------------------ fx and pops
func _build_fx() -> void:
	for i in range(14):
		var holder := Node3D.new()
		holder.visible = false
		add_child(holder)
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0.8), true)
		sm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		var q := QuadMesh.new()
		q.size = Vector2(1.0, 1.0)
		_mi(q, sm, Vector3(0.0, 1.2, 0.0), holder)
		var tm := TorusMesh.new()
		tm.inner_radius = 0.8; tm.outer_radius = 1.0
		var rm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0.8), false)
		_mi(tm, rm, Vector3(0.0, 0.3, 0.0), holder).scale = Vector3(1.0, 0.1, 1.0)
		fx_nodes.append(holder)
		fx_mats.append([sm, rm])
		fx_t.append(9.0)
		fx_sc.append(1.0)
	for i in range(10):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true; lb.pixel_size = 0.02
		lb.font_size = 64; lb.outline_size = 14; lb.visible = false
		add_child(lb)
		pop_nodes.append(lb)
		pop_t.append(9.0)
func _burst(x: float, z: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_nodes.size()
	var i: int = fx_head
	(fx_nodes[i] as Node3D).position = Vector3(x, 0.0, z)
	(fx_nodes[i] as Node3D).visible = true
	for m in fx_mats[i]:
		(m as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.9)
	fx_t[i] = 0.0
	fx_sc[i] = sc
func _upd_fx(dt: float) -> void:
	for i in range(fx_nodes.size()):
		if float(fx_t[i]) >= 1.0:
			continue
		fx_t[i] = float(fx_t[i]) + dt
		var k: float = minf(1.0, float(fx_t[i]) / 0.9)
		var n: Node3D = fx_nodes[i]
		n.scale = Vector3.ONE * float(fx_sc[i]) * (0.8 + 2.6 * k)
		for m in fx_mats[i]:
			var cc: Color = (m as StandardMaterial3D).albedo_color
			(m as StandardMaterial3D).albedo_color = Color(cc.r, cc.g, cc.b, 0.9 * (1.0 - k))
		if k >= 1.0:
			n.visible = false
	for i in range(pop_nodes.size()):
		if float(pop_t[i]) >= 1.2:
			continue
		pop_t[i] = float(pop_t[i]) + dt
		var lb: Label3D = pop_nodes[i]
		lb.position.y += dt * 1.8
		lb.modulate = Color(lb.modulate.r, lb.modulate.g, lb.modulate.b, maxf(0.0, 1.2 - float(pop_t[i])))
		if float(pop_t[i]) >= 1.2:
			lb.visible = false
func _pop(txt: String, x: float, z: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pop_nodes.size()
	var lb: Label3D = pop_nodes[pop_head]
	lb.text = txt; lb.modulate = c; lb.position = Vector3(x, 2.5, z)
	lb.visible = true
	pop_t[pop_head] = 0.0
# ------------------------------------------------------------------ hud
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_tl = _label(cl, 15, HORIZONTAL_ALIGNMENT_LEFT); hud_hint = _label(cl, 18, HORIZONTAL_ALIGNMENT_CENTER); hud_score = _label(cl, 15, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_sub = _label(cl, 13, HORIZONTAL_ALIGNMENT_CENTER); hud_end = _label(cl, 28, HORIZONTAL_ALIGNMENT_CENTER); hud_end.visible = false
	_layout_hud()
func _label(parent: Node, fs: int, al: int) -> Label:
	var l := Label.new()
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.95, 0.97, 1.0))
	l.add_theme_color_override("font_outline_color", Color(0.06, 0.1, 0.16))
	l.add_theme_constant_override("outline_size", 6)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(l)
	return l
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0); hud_tl.size = Vector2(164.0, 110.0); hud_hint.position = Vector2(180.0, 8.0)
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 44.0); hud_score.position = Vector2(vs.x - 190.0, 10.0); hud_score.size = Vector2(180.0, 90.0)
	hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0); hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 40.0); hud_end.position = Vector2(vs.x * 0.5 - 300.0, vs.y * 0.5 - 130.0)
	hud_end.size = Vector2(600.0, 200.0)
# ------------------------------------------------------------------ audio helpers
func _sfx(kind: String) -> void:
	# no audio device in headless runs; the generator voice would also leak at engine exit there
	if DisplayServer.get_name() == "headless":
		return
	if sfx == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx = inst as Node
			add_child(sfx)
	if sfx != null and sfx.has_method("play_sfx"):
		var map: Dictionary = {"crate": "coin", "coin": "coin", "beacon": "victory", "fog": "jump", "calm": "jump", "pulse": "putt", "bump": "bump", "gate": "stomp", "clear": "victory", "win": "victory", "lose": "bump", "thunder": "bump"}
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
	bark_at[clip] = now
	bark_player.stream = stream
	bark_player.play()
# ------------------------------------------------------------------ gameplay
func _set_hint(s: String, secs: float) -> void:
	hint_text = s; hint_t = secs
func _combo_mult() -> int:
	return mini(int(P.get("combo_max", 5)), 1 + int(floor(float(combo) / 2.0)))
func _award(base: int, x: float, z: float, c: Color) -> void:
	var m: int = _combo_mult()
	score += base * m; combo += 1; combo_t = _pf("combo_window")
	_pop("+" + str(base * m) + (" x" + str(m) if m > 1 else ""), x, z, c)
	var m2: int = _combo_mult()
	if m2 > m:
		_burst(bx, bz, Color(0.96, 0.77, 0.33), 2.2)
		_voice("guide_celebrate")
		_pop("COMBO x" + str(m2) + "!", bx, bz - 1.5, Color(0.96, 0.77, 0.33))
func _seg_hit(ax: float, az: float, cx: float, cz: float, px: float, pz: float, rad: float) -> bool:
	var dx: float = cx - ax
	var dz: float = cz - az
	var l2: float = dx * dx + dz * dz
	if l2 < 0.000001:
		l2 = 1.0
	var u: float = clampf(((px - ax) * dx + (pz - az) * dz) / l2, 0.0, 1.0)
	return Vector2(ax + dx * u - px, az + dz * u - pz).length() < rad
func _clear_line(tx: float, tz: float) -> bool:
	for b in blk:
		var v: Vector3 = b
		if Vector2(tx - v.x, tz - v.y).length() < v.z + 0.05:
			continue
		if _seg_hit(LX, LZ, tx, tz, v.x, v.y, v.z):
			return false
	return true
func _beam_half() -> float:
	return (_pf("beam_wide_deg") + (_pf("beam_narrow_deg") - _pf("beam_wide_deg")) * focus) * PI / 180.0
func _beam_range() -> float:
	var pb: float = _pf("pulse_range_bonus") if pulse_t > 0.0 else 1.0
	return (_pf("beam_range_wide") + (_pf("beam_range_narrow") - _pf("beam_range_wide")) * focus) * pb
func _lit(tx: float, tz: float, tr: float) -> bool:
	var dx: float = tx - LX
	var dz: float = tz - LZ
	var d: float = sqrt(dx * dx + dz * dz)
	if d > _beam_range() + tr:
		return false
	var da: float = atan2(dz, dx) - aim
	da = atan2(sin(da), cos(da))
	if absf(da) > _beam_half() + asin(minf(1.0, tr / maxf(d, 0.01))):
		return false
	return _clear_line(tx, tz)
func _fog_at(x: float, z: float, pad: float) -> bool:
	for f in fogs:
		var fg: Obj = f
		if fg.hp > 0.0 and Vector2(x - fg.x, z - fg.z).length() < fg.r - pad:
			return true
	return false
func _refresh_gate() -> void:
	var quota: int = int(_pz("crate_quota", level))
	var open: bool = got >= quota and lit_count >= beacons.size()
	if open and not gate_open:
		_sfx("gate")
		_voice("guide_party_start")
		_set_hint("The harbor is ready! Sail P1 to the golden flagpole dock!", 6.0)
	gate_open = open
func _reset_level_state() -> void:
	t = 0.0; tleft = _pz("level_time", level); got = 0; lit_count = 0; fogs_cleared = 0; waves_calmed = 0
	gate_open = false; bump_cd = 0.0; pulse_t = 0.0; pulse_cd = 0.0; boost = _pf("boost_max")
	aim = _pf("aim_start_deg") * PI / 180.0; focus = _pf("focus_start")
	var sp: Array = P.get("start", [-21.0, 10.0])
	bx = float(sp[0]); bz = float(sp[1])
	bvx = 0.0; bvz = 0.0; byaw = 0.0; boosting = false; in_fog = false; in_wave = false
	ai_has_tgt = false; ai_wander_t = 0.0; ai_think = 0.0; ai_stuck = 0.0
	ai_last = Vector2(bx, bz); boat_body.position = Vector3(bx, 0.0, bz); boat_body.velocity = Vector3.ZERO
	_build_level(level)
	var names: Array = P.get("level_names", ["", "", ""])
	_set_hint("Level " + str(level + 1) + ": " + String(names[level]) + ". P1 sail to crates, P2 aim the beam to clear fog!", 5.0)
func _reset_game() -> void:
	phase = "play"; level = 0; score = 0
	combo = 0; combo_t = 0.0; hull = int(_pf("hull_max"))
	end_t = 0.0; flash = 0.0
	_reset_level_state()
	hud_end.text = ""; hud_end.visible = false
func _end_level() -> void:
	var bonus: int = int(_pf("clear_points")) + int(floor(tleft * _pf("time_bonus_per_sec"))) + hull * int(_pf("hull_bonus"))
	score += bonus; end_t = 0.0
	_burst(DX, DZ, Color(0.96, 0.77, 0.33), 4.0)
	_pop("LEVEL CLEAR +" + str(bonus), DX, DZ - 2.0, Color(0.96, 0.77, 0.33))
	if level >= 2:
		phase = "win"
		_sfx("win")
		_voice("guide_party_win")
	else:
		phase = "levelclear"
		_sfx("clear")
		_voice("guide_celebrate")
	_play_act(fisher_ent)
func _lose_game(why: String) -> void:
	phase = "lose"; end_t = 0.0; lose_why = why
	_sfx("lose")
	_set_hint(why, 6.0)
func _bump(nx: float, nz: float) -> void:
	bvx = nx * _pf("bump_bounce"); bvz = nz * _pf("bump_bounce")
	if bump_cd <= 0.0:
		bump_cd = _pf("bump_cooldown"); hull -= 1; combo = 0
		shake = 0.35
		_sfx("bump")
		_voice("race_bump")
		_burst(bx, bz, Color.WHITE, 1.4)
		_pop("Bump! hull " + str(hull), bx, bz, Color(1.0, 0.6, 0.55))
		if hull <= 0:
			_lose_game("The boat is wrecked - try again!")
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	p1x = (1.0 if r else 0.0) - (1.0 if l else 0.0); p1y = (1.0 if dn else 0.0) - (1.0 if u else 0.0); p1b = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter)
	p2x = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	p2y = (1.0 if Input.is_key_pressed(KEY_UP) else 0.0) - (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0)
	p2f = enter
	for dev in Input.get_connected_joypads():
		var di: int = int(dev)
		var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X)
		var ay: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		ax = 0.0 if absf(ax) < 0.2 else ax; ay = 0.0 if absf(ay) < 0.2 else ay
		var a_btn: bool = Input.is_joy_button_pressed(di, JOY_BUTTON_A)
		if di % 2 == 0:
			p1x = clampf(p1x + ax, -1.0, 1.0); p1y = clampf(p1y + ay, -1.0, 1.0); p1b = p1b or a_btn
		else:
			p2x = clampf(p2x + ax, -1.0, 1.0); p2y = clampf(p2y - ay, -1.0, 1.0); p2f = p2f or a_btn
	if p1x != 0.0 or p1y != 0.0 or p1b:
		seen_p1 = true; last_h1 = clock
	if p2x != 0.0 or p2y != 0.0 or p2f:
		seen_p2 = true; last_h2 = clock
	if p2f and not enter_prev:
		pulse_req = true
	enter_prev = p2f
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		_set_hint("AI buddy " + ("ON" if ai_on else "off"), 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_reset_game()
	r_prev = r_now
	if (phase == "win" or phase == "lose") and end_t > 1.2 and (enter or Input.is_key_pressed(KEY_SPACE)):
		_reset_game()
func _ai_role_now() -> String:
	var g: float = _pf("ai_human_grace")
	var h1: bool = clock - last_h1 < g
	var h2: bool = clock - last_h2 < g
	if h1 and h2:
		return "NONE"
	if h1:
		return "P2"
	if h2:
		return "P1"
	return "BOTH"
func _ang_diff(a: float, b: float) -> float:
	var d: float = a - b
	return atan2(sin(d), cos(d))
func _ai_pilot(dt: float) -> void:
	var tx: float = 0.0
	var tz: float = 0.0
	var has: bool = false
	var best: float = 1e9
	for c in crates:
		var it: Obj = c
		if not it.got and not it.hidden:
			var d0: float = Vector2(it.x - bx, it.z - bz).length() * (0.8 if it.pengu else 1.0)
			if d0 < best:
				best = d0; tx = it.x; tz = it.z
				has = true
	for c in coins:
		var cn: Obj = c
		if not cn.got and not cn.hidden:
			var d1: float = Vector2(cn.x - bx, cn.z - bz).length() * 2.4
			if d1 < best:
				best = d1; tx = cn.x; tz = cn.z
				has = true
	if gate_open:
		tx = DX; tz = DZ
	elif not has:
		var bf: Obj = null
		var bd: float = 1e9
		for f in fogs:
			var fg: Obj = f
			if fg.hp > 0.0:
				var dd: float = Vector2(fg.x - bx, fg.z - bz).length()
				if dd < bd:
					bd = dd; bf = fg
		if bf != null:
			var dl: float = maxf(0.01, Vector2(bx - bf.x, bz - bf.z).length())
			tx = bf.x + (bx - bf.x) / dl * (bf.r + 1.2); tz = bf.z + (bz - bf.z) / dl * (bf.r + 1.2)
		else:
			tx = 0.0; tz = 9.0
	ai_stuck += dt
	if ai_stuck > 1.4:
		if Vector2(bx - ai_last.x, bz - ai_last.y).length() < 0.7 and Vector2(tx - bx, tz - bz).length() > 2.5:
			ai_wander = Vector2(clampf(bx + (rng.randf() - 0.5) * 16.0, -WX + 3.0, WX - 3.0), clampf(bz + (rng.randf() - 0.5) * 12.0, -WZ + 3.0, WZ - 3.0))
			ai_wander_t = 1.6
		ai_last = Vector2(bx, bz); ai_stuck = 0.0
	if ai_wander_t > 0.0:
		ai_wander_t -= dt; tx = ai_wander.x; tz = ai_wander.y
	var dx: float = tx - bx
	var dz: float = tz - bz
	var d: float = maxf(0.001, sqrt(dx * dx + dz * dz))
	var sx: float = dx / d
	var sz: float = dz / d
	var near: float = 0.0
	var obs: Array = blk.duplicate()
	obs.append(Vector3(LX, LZ, _pf("headland_radius") + 1.2))
	for o in obs:
		var ov: Vector3 = o
		var rd: float = maxf(0.01, Vector2(bx - ov.x, bz - ov.y).length())
		var lim: float = ov.z + BR + 3.0
		if rd < lim:
			var k: float = (lim - rd) / 3.0
			var nx: float = (bx - ov.x) / rd
			var nz: float = (bz - ov.y) / rd
			near = maxf(near, k)
			var t1: float = -nz
			var t2: float = nx
			if t1 * dx + t2 * dz < 0.0:
				t1 = -t1; t2 = -t2
			sx += nx * k * 1.8 + t1 * k * 1.9; sz += nz * k * 1.8 + t2 * k * 1.9
	if bx < -WX + 3.0:
		sx += 1.0
	if bx > WX - 3.0:
		sx -= 1.0
	if bz < -WZ + 3.0:
		sz += 1.0
	if bz > WZ - 3.0:
		sz -= 1.0
	var sl: float = maxf(0.001, sqrt(sx * sx + sz * sz))
	ai_pil = Vector3(sx / sl, sz / sl, 1.0 if (d > 9.0 and near < 0.05 and boost > 35.0) else 0.0)
func _ai_cand(x: float, z: float, r: float, w: float, kind: String, pen: float) -> void:
	if not _clear_line(x, z):
		return
	var sc: float = w * 10.0 - Vector2(x - bx, z - bz).length() * pen
	if sc > ai_cand_best:
		ai_cand_best = sc; ai_tgt = Vector3(x, z, r); ai_tgt_kind = kind
		ai_has_tgt = true
var ai_cand_best: float = -1e9
func _ai_beam(dt: float) -> void:
	ai_think -= dt
	if ai_think <= 0.0 or not ai_has_tgt:
		ai_think = _pf("ai_think"); ai_cand_best = -1e9; ai_has_tgt = false
		for b in beacons:
			var bc: Obj = b
			if not bc.lit:
				_ai_cand(bc.x, bc.z, 1.0, 3.2, "b", 0.2)
		for f in fogs:
			var fg: Obj = f
			if fg.hp > 0.0:
				var items: int = 0
				for c in crates:
					var it: Obj = c
					if not it.got and it.hidden and Vector2(it.x - fg.x, it.z - fg.z).length() < fg.r:
						items += 1
				for c in coins:
					var cn: Obj = c
					if not cn.got and cn.hidden and Vector2(cn.x - fg.x, cn.z - fg.z).length() < fg.r:
						items += 1
				_ai_cand(fg.x, fg.z, fg.r * 0.5, (4.0 + float(items) * 0.3) if items > 0 else 1.2, "f", 0.3)
		for w in waves:
			var wv: Obj = w
			if not wv.done:
				var dd: float = Vector2(bx - wv.x, bz - wv.z).length()
				_ai_cand(wv.x, wv.z, wv.r * 0.5, 5.0 if dd < wv.r + 6.0 else 1.5, "w", 0.3)
	ai_beam_turn = 0.0; ai_beam_foc = 0.0; ai_beam_pulse = false
	if not ai_has_tgt:
		return
	var dist: float = Vector2(ai_tgt.x - LX, ai_tgt.y - LZ).length()
	var want: float = atan2(ai_tgt.y - LZ, ai_tgt.x - LX)
	var diff: float = _ang_diff(want, aim)
	var f_need: float = clampf((dist + 1.5 - _pf("beam_range_wide")) / (_pf("beam_range_narrow") - _pf("beam_range_wide")), 0.0, 1.0)
	var f_want: float = maxf(f_need, 0.55 if ai_tgt_kind == "b" else 0.2)
	ai_beam_turn = clampf(diff * 5.0, -1.0, 1.0); ai_beam_foc = clampf((f_want - focus) * 4.0, -1.0, 1.0)
	ai_beam_pulse = absf(diff) < _beam_half() * 0.55 and pulse_cd <= 0.0 and _lit(ai_tgt.x, ai_tgt.y, ai_tgt.z)
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	_read_inputs()
	_step(dt)
	_visuals(dt)
	_update_hud(dt)
func _step(dt: float) -> void:
	clock += dt
	if hint_t > 0.0:
		hint_t -= dt
	if phase != "play":
		end_t += dt
		if phase == "levelclear" and end_t > _pf("level_clear_pause"):
			level += 1; phase = "play"
			_reset_level_state()
		combo_t = 0.0; pulse_req = false
		return
	t += dt; tleft -= dt; bump_cd = maxf(0.0, bump_cd - dt)
	pulse_cd = maxf(0.0, pulse_cd - dt); pulse_t = maxf(0.0, pulse_t - dt)
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	var m1x: float = p1x
	var m1z: float = p1y
	var m1b: bool = p1b
	var t_turn: float = p2x
	var t_foc: float = p2y
	var t_pulse: bool = pulse_req
	pulse_req = false; ai_role = _ai_role_now()
	if ai_on:
		if ai_role == "P1" or ai_role == "BOTH":
			_ai_pilot(dt)
			m1x = ai_pil.x; m1z = ai_pil.y; m1b = ai_pil.z > 0.5
		if ai_role == "P2" or ai_role == "BOTH":
			_ai_beam(dt)
			t_turn = ai_beam_turn; t_foc = ai_beam_foc; t_pulse = ai_beam_pulse
	# lighthouse beam (P2)
	aim += t_turn * _pf("aim_turn_rate") * dt; aim = atan2(sin(aim), cos(aim)); focus = clampf(focus + t_foc * _pf("focus_rate") * dt, 0.0, 1.0)
	if t_pulse and pulse_cd <= 0.0:
		pulse_t = _pf("pulse_seconds"); pulse_cd = _pf("pulse_cooldown"); flash = 0.4
		_sfx("pulse")
		_burst(LX, LZ, Color(1.0, 0.82, 0.48), 2.4)
	var mult: float = _pf("pulse_mult") if pulse_t > 0.0 else 1.0
	for f in fogs:
		var fg: Obj = f
		if fg.hp <= 0.0:
			continue
		fg.burn = 1.0 if _lit(fg.x, fg.z, fg.r * 0.5) else 0.0
		if fg.burn > 0.0:
			fg.hp -= _pf("fog_burn_rate") * mult * dt
			if fg.hp <= 0.0:
				fg.hp = 0.0; fogs_cleared += 1
				_award(int(_pf("fog_points")), fg.x, fg.z, Color(0.9, 0.95, 1.0))
				_sfx("fog")
				_burst(fg.x, fg.z, Color(0.87, 0.92, 1.0), 3.0)
				_set_hint("Obj burned away! Hidden crates are free to grab!", 3.0)
	for w in waves:
		var wv: Obj = w
		if wv.done:
			continue
		if _lit(wv.x, wv.z, wv.r * 0.5):
			wv.calm += _pf("calm_rate") * mult * dt
			if wv.calm >= 1.0:
				wv.calm = 1.0; wv.done = true; waves_calmed += 1
				_award(int(_pf("wave_points")), wv.x, wv.z, Color(0.62, 0.94, 1.0))
				_sfx("calm")
				_burst(wv.x, wv.z, Color(0.62, 0.94, 1.0), 3.0)
				_set_hint("Storm waves calmed - smooth sailing!", 3.0)
		else:
			wv.calm = maxf(0.0, wv.calm - 0.06 * dt)
	for b in beacons:
		var bc: Obj = b
		if bc.lit:
			continue
		if _lit(bc.x, bc.z, 1.0):
			bc.prog += _pf("beacon_rate") * mult * dt
			if bc.prog >= 1.0:
				bc.prog = 1.0; bc.lit = true; lit_count += 1
				_award(int(_pf("beacon_points")), bc.x, bc.z, Color(1.0, 0.82, 0.48))
				_sfx("beacon")
				_voice("guide_follow")
				_burst(bc.x, bc.z, Color(1.0, 0.75, 0.3), 3.2)
				_play_act(bc.ent)
				_refresh_gate()
				_set_hint("Obj lit! " + str(lit_count) + " of " + str(beacons.size()) + " glowing.", 3.0)
		else:
			bc.prog = maxf(0.0, bc.prog - _pf("beacon_decay") * dt)
	# boat (P1)
	in_fog = false; in_wave = false
	for f in fogs:
		var fg2: Obj = f
		if fg2.hp > 0.0 and Vector2(bx - fg2.x, bz - fg2.z).length() < fg2.r:
			in_fog = true
	boosting = m1b and boost > 0.0 and (m1x != 0.0 or m1z != 0.0)
	boost = clampf(boost + (-_pf("boost_drain") if boosting else _pf("boost_regen")) * dt, 0.0, _pf("boost_max"))
	var spd: float = _pf("boat_speed") * (_pf("boost_mult") if boosting else 1.0) * (_pf("fog_slow") if in_fog else 1.0)
	var ml: float = maxf(1.0, sqrt(m1x * m1x + m1z * m1z))
	var kk: float = minf(1.0, _pf("boat_accel") * dt)
	bvx += (m1x / ml * spd - bvx) * kk; bvz += (m1z / ml * spd - bvz) * kk
	var px: float = 0.0
	var pz: float = 0.0
	for w in waves:
		var wv2: Obj = w
		if Vector2(bx - wv2.x, bz - wv2.z).length() < wv2.r:
			in_wave = true
			var s: float = _pz("wave_push", level) * (1.0 - wv2.calm)
			px += wv2.dx * s; pz += wv2.dz * s
	boat_body.velocity = Vector3(bvx + px, 0.0, bvz + pz)
	boat_body.move_and_slide()
	bx = clampf(boat_body.position.x, -WX + 1.2, WX - 1.2); bz = clampf(boat_body.position.z, -WZ + 1.2, WZ - 1.2)
	var obs: Array = blk.duplicate()
	obs.append(Vector3(LX, LZ, _pf("headland_radius") + 0.4))
	for o in obs:
		var ov: Vector3 = o
		var odx: float = bx - ov.x
		var odz: float = bz - ov.y
		var od: float = maxf(0.001, sqrt(odx * odx + odz * odz))
		var lim: float = ov.z + BR
		if od < lim + 0.12:
			var nx: float = odx / od
			var nz: float = odz / od
			if od < lim:
				bx = ov.x + nx * lim; bz = ov.y + nz * lim
			_bump(nx, nz)
	boat_body.position = Vector3(bx, 0.0, bz)
	if phase != "play":
		return
	if sqrt(bvx * bvx + bvz * bvz) > 0.4:
		byaw += _ang_diff(atan2(bvz, bvx), byaw) * minf(1.0, dt * 7.0)
	# pickups
	for c in crates:
		var it: Obj = c
		if it.got:
			continue
		it.hidden = _fog_at(it.x, it.z, 0.3)
		if not it.hidden and Vector2(bx - it.x, bz - it.z).length() < _pf("pick_radius"):
			it.got = true; got += 1
			_award(int(_pf("pengu_points")) if it.pengu else int(_pf("crate_points")), it.x, it.z, Color(1.0, 1.0, 1.0) if it.pengu else Color(1.0, 0.82, 0.48))
			_sfx("crate")
			_burst(it.x, it.z, Color(0.87, 0.96, 1.0) if it.pengu else Color(1.0, 0.82, 0.48), 2.2)
			if it.pengu:
				_voice("guide_coop_join")
				_play_act(it.ent)
			_refresh_gate()
	for c in coins:
		var cn: Obj = c
		if cn.got:
			continue
		cn.hidden = _fog_at(cn.x, cn.z, 0.3)
		if not cn.hidden and Vector2(bx - cn.x, bz - cn.z).length() < _pf("pick_radius"):
			cn.got = true
			_award(int(_pf("coin_points")), cn.x, cn.z, Color(1.0, 0.89, 0.48))
			_sfx("coin")
			_burst(cn.x, cn.z, Color(1.0, 0.89, 0.48), 1.4)
	if gate_open and Vector2(bx - DX, bz - DZ).length() < _pf("dock_radius"):
		_end_level()
		return
	if tleft <= 0.0:
		tleft = 0.0
		_lose_game("The storm won this round - try again!")
# ------------------------------------------------------------------ visuals
func _upd_beam() -> void:
	var half: float = _beam_half()
	var rng_len: float = _beam_range()
	var n: int = int(_pf("beam_rays"))
	var pulse: float = 1.0 if pulse_t > 0.0 else 0.0
	var pts: Array = []
	for i in range(n + 1):
		var a: float = aim - half + 2.0 * half * float(i) / float(n)
		var ln: float = rng_len
		var dx: float = cos(a)
		var dz: float = sin(a)
		for b in blk:
			var v: Vector3 = b
			var ox: float = v.x - LX
			var oz: float = v.y - LZ
			var pr: float = ox * dx + oz * dz
			if pr <= 0.0:
				continue
			var d2: float = ox * ox + oz * oz - pr * pr
			if d2 >= v.z * v.z:
				continue
			var tt: float = pr - sqrt(v.z * v.z - d2)
			if tt > 0.0 and tt < ln:
				ln = tt
		pts.append(Vector3(LX + dx * ln, 0.5, LZ + dz * ln))
	beam_im.clear_surfaces()
	beam_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES, beam_mat)
	var f: float = 0.8 + 0.2 * pulse
	var apex: Vector3 = Vector3(LX, 0.5, LZ)
	for i in range(n):
		beam_im.surface_set_color(Color(1.0, 0.86, 0.46, 0.5))
		beam_im.surface_add_vertex(apex)
		beam_im.surface_set_color(Color(f, f * 0.78, f * 0.25, 0.2 + 0.12 * pulse))
		beam_im.surface_add_vertex(pts[i])
		beam_im.surface_set_color(Color(f, f * 0.78, f * 0.25, 0.2 + 0.12 * pulse))
		beam_im.surface_add_vertex(pts[i + 1])
	beam_im.surface_end()
	lamp_head.rotation.y = -aim; lamp_glow_mat.albedo_color = Color(1.0, 0.82, 0.48, 0.6 + 0.4 * pulse); lamp_light.light_energy = 2.0 + 3.0 * pulse
func _visuals(dt: float) -> void:
	var tt: float = clock
	var dk: float = _pz("storm_dark", level)
	flash = maxf(0.0, flash - dt)
	sky_mat.sky_horizon_color = _col(String(TH.get("sky", "#5d6f86"))).lerp(_col("#262f40"), dk)
	sky_mat.sky_top_color = _col("#3b4a62").lerp(_col("#1a2130"), dk)
	env.ambient_light_energy = 0.55 - 0.2 * dk + flash * 1.2; key_light.light_energy = 1.1 - 0.4 * dk + flash * 1.5
	# boat
	var wob: float = 0.12 if in_wave else 0.04
	boat_ent.node.position = Vector3(bx, 0.15 + sin(tt * 2.4) * 0.08, bz); boat_ent.node.rotation = Vector3(sin(tt * 2.1) * wob, -byaw, sin(tt * 1.7) * wob)
	# set pieces
	fisher_ent.node.position.y = 0.4 + (absf(sin(tt * 6.0)) * 0.4 if (phase == "levelclear" or phase == "win") else 0.0)
	flag_ent.node.rotation.y = sin(tt * 2.0) * 0.1
	dock_ring_mat.albedo_color = Color(0.96, 0.77, 0.33, (0.55 + 0.35 * sin(tt * 5.0)) if gate_open else 0.15)
	_upd_beam()
	for f in fogs:
		var fg: Obj = f
		fg.node.visible = fg.hp > 0.0
		for i in range(fg.sps.size()):
			var s: MeshInstance3D = fg.sps[i]
			var bs: Vector3 = fg.base[i]
			s.position.x = bs.x + sin(tt * 0.4 + float(i)) * 0.8; s.position.z = bs.z + cos(tt * 0.35 + float(i)) * 0.8
			var al: float = (0.15 + 0.7 * fg.hp) * ((0.7 + 0.3 * sin(tt * 12.0 + float(i))) if fg.burn > 0.0 else 1.0)
			var col: Color = Color(1.0, 0.91, 0.74, al) if fg.burn > 0.0 else Color(0.84, 0.87, 0.91, al)
			(fg.mats[i] as StandardMaterial3D).albedo_color = col
			var sc2: float = bs.y * (0.5 + 0.5 * fg.hp)
			s.scale = Vector3(sc2, sc2 * 0.45, sc2)
	for w in waves:
		var wv: Obj = w
		wv.mat_a.albedo_color = Color(0.04, 0.18, 0.23, 0.42 * (1.0 - wv.calm) + 0.05)
		wv.mat_b.albedo_color = Color(1.0, 0.91, 0.65, 0.5) if wv.done else Color(0.95, 0.98, 0.98, 0.85 * (1.0 - wv.calm))
		wv.mat_c.albedo_color = Color(1.0, 0.82, 0.48, 0.85 * (1.0 - wv.calm)); wv.foam.rotation.y += dt * (1.2 - 0.9 * wv.calm); wv.arrow.position.y = 0.5 + 0.12 * sin(tt * 4.0)
	for b in beacons:
		var bc: Obj = b
		var ga: float = (0.7 + 0.2 * sin(tt * 4.0 + bc.x)) if bc.lit else bc.prog * 0.9
		bc.mat_a.albedo_color = Color(1.0, 0.75, 0.3, ga); bc.glow.scale = Vector3.ONE * (5.5 if bc.lit else 2.0 + bc.prog * 3.0); bc.light.light_energy = 2.5 if bc.lit else bc.prog * 1.5
		bc.ent.node.rotation.z = sin(tt * 1.6 + bc.x) * 0.06; bc.ent.node.position.y = 0.15 + sin(tt * 2.0 + bc.z) * 0.08
	for c in crates:
		var it: Obj = c
		it.node.visible = (not it.got) and (not it.hidden)
		if it.pengu:
			it.node.position.y = sin(tt * 1.8 + it.ph) * 0.08
		else:
			it.node.position.y = 0.1 + sin(tt * 2.2 + it.ph) * 0.12; it.node.rotation.y = tt * 0.5 + it.ph
	for c in coins:
		var cn: Obj = c
		cn.ent.node.visible = (not cn.got) and (not cn.hidden); cn.ent.node.rotation.y = tt * 2.4 + cn.ph; cn.ent.node.position.y = 0.9 + sin(tt * 2.0 + cn.ph) * 0.15
	shake = maxf(0.0, shake - dt); cam.position = Vector3((rng.randf() - 0.5) * 0.5 if shake > 0.0 else 0.0, 36.0, 27.0)
	_upd_fx(dt)
func _update_hud(dt: float) -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 44.0); hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0)
	_layout_hud()
	hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1
	var lv: int = level
	var names: Array = P.get("level_names", ["", "", ""])
	var quota: int = int(_pz("crate_quota", lv))
	hud_tl.text = "STORM HARBOR\nLevel " + str(lv + 1) + ": " + String(names[lv]) + "\nCrates " + str(got) + " / " + str(quota) + "\nBeacons " + str(lit_count) + " / " + str(beacons.size()) + "\nTime " + str(ceili(tleft))
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_combo_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nHull " + str(hull) + " / " + str(int(_pf("hull_max"))) + "\nBoost " + str(int(round(boost))) + "%"
	hud_sub.text = "P1 WASD sail, Space boost  |  P2 Arrows turn/focus beam (range " + str(int(round(_beam_range()))) + "), Enter pulse " + ("READY" if pulse_cd <= 0.0 else "%.1fs" % pulse_cd) + "\nAI buddy: " + ("ON (plays " + ai_role + ")" if ai_on else "off") + " [Tab]  |  R reset"
	var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		if hull <= 2:
			h = "Careful! Rocks hurt the hull - steer around them."
		elif gate_open:
			h = "Everything is ready! Sail to the golden flagpole dock!"
		elif in_fog:
			h = "Lost in fog! P2: sweep the beam over the fog bank to burn it off."
		else:
			h = String(TIPS[int(floor(clock / 7.0)) % TIPS.size()])
	var banner: String = ""
	if phase == "win":
		h = "The whole harbor is lit and safe - great teamwork!"
		banner = "HARBOR SAVED!\nScore " + str(score) + "\nPress R, Enter or Space to play again"
	elif phase == "lose":
		h = lose_why if lose_why != "" else "Try again!"; banner = "STORM WON\nScore " + str(score) + "\nPress R, Enter or Space to try again"
	elif phase == "levelclear":
		h = "Level clear! The next storm is getting bigger..."; banner = "LEVEL CLEAR\nScore " + str(score)
	hud_end.text = banner; hud_end.visible = banner != ""; hud_hint.text = h
func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "level": level + 1, "combo": combo, "hull": hull, "crates": got,
		"beacons_lit": lit_count, "gate_open": gate_open, "time_left": tleft, "p1": Vector2(bx, bz), "aim": aim,
		"focus": focus, "ai": ai_on, "ai_role": ai_role}
func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null; sfx_script = null
	if bark_player != null:
		bark_player.stop()
		bark_player.stream = null
	bark_player = null
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	beam_im = null; beam_mat = null; dock_ring_mat = null
	lamp_glow_mat = null; tex_glow = null; sky_mat = null
	env = null; rng = null
