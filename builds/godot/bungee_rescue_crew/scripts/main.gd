# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Canyon Bungee Rescue - Godot target. P1 braces on the canyon ledge, P2 dives on the spring tether.
# Same fixed-step rules and numbers as the web build (params are shared through the recipe).
extends Node3D

const PARAMS_JSON: String = '{"gravity":18,"lives":3,"p1Speed":6.5,"p1Accel":38,"p1Friction":12,"p1Mass":3,"p1Lim":25,"p2Mass":1,"p2Air":24,"p2Up":15,"p2Down":22,"p2Ground":6.5,"p2MaxSpeed":24,"airDrag":0.25,"braceDrag":1.1,"diveVel":10,"diveVx":5,"diveCd":0.7,"dropTime":0.4,"k":11,"damp":3.4,"braceK":1.8,"braceDamp":2,"warnK":2,"restMin":2.5,"restMax":14,"restStart":6,"reelSpeed":5,"warnLen":15.5,"snapLen":17.5,"invTime":2,"anchorY":1,"anchorY2":0.9,"shelfHalf":31,"floorY":-19,"islandHalf":1.8,"treeX":-21,"deliverR":3.6,"haulR":9,"grabR":1.9,"coinR":1.15,"padVel":17,"pads":[-1.5,7.5,16],"pointsCritter":100,"pointsCoin":10,"pointsBigCoin":30,"timeBonus":2,"comboBonus":25,"comboWindow":14,"clearPause":3,"rounds":[{"time":80,"critters":[[-12,-5,0],[-4,-6.5,1],[5,-5.5,2]]},{"time":95,"critters":[[-14,-7,1],[-6,-9,2],[4,-8,0],[13,-6.5,1]]},{"time":110,"critters":[[-16,-8,2],[-8,-11,0],[1,-9.5,1],[10,-12,2],[19,-9,0]]}],"humanIdle":4,"aiDecideAt":3.5,"theme_sky":"#38bdf8","theme_ground":"#78716c","theme_accent":"#f472b6"}'
const GAME_ID: String = 'bungee_rescue_crew'
const STEP: float = 1.0 / 120.0
const ROPE_N: int = 22

class Act extends RefCounted:
	var root: Node3D = null
	var fallback: Node3D = null
	var model: Node3D = null
	var ap: AnimationPlayer = null
	var cur: String = ""
	var ry: float = 0.0
	var kind: int = -1
	var keep_top: bool = false

var P: Dictionary = {}
# ---- sim state ----
var phase: String = "play"
var round_i: int = 0
var time_left: float = 0.0
var score: int = 0
var lives: int = 3
var combo: int = 0
var combo_t: float = 0.0
var inv: float = 0.0
var clear_t: float = 0.0
var saved: int = 0
var sim_t: float = 0.0
var ai_cd: float = 0.0
var hint_code: String = ""
var p1x: float = 0.0
var p1vx: float = 0.0
var p1face: float = 1.0
var p1brace: bool = false
var p2x: float = 0.0
var p2y: float = 0.0
var p2vx: float = 0.0
var p2vy: float = 0.0
var p2ground: bool = true
var p2carry: int = -1
var p2drop: float = 0.0
var p2cd: float = 0.0
var p2face: float = 1.0
var rope_rest: float = 6.0
var rope_len: float = 0.0
var rope_nx: float = 0.0
var rope_ny: float = 1.0
var rope_tension: float = 0.0
var rope_warn: bool = false
var cr: Array = []
var coins: Array = []
var pads: Array = []
var events: Array = []
# ---- input / ai ----
var clock: float = 0.0
var end_at: float = 0.0
var ai_on: bool = true
var ai_auto: bool = true
var seen1: bool = false
var seen2: bool = false
var last1: float = -99.0
var last2: float = -99.0
var prev_enter: bool = false
var prev_tab: bool = false
var prev_r: bool = false
var prev_restart: bool = false
var prev_pad_a2: bool = false
var act_q: bool = false
# ---- nodes ----
var built: bool = false
var env_node: WorldEnvironment = null
var cam: Camera3D = null
var cam_x: float = -14.0
var cam_y: float = -2.0
var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null
var a_p1: Act = null
var a_p2: Act = null
var a_tree: Act = null
var a_crit: Array = []
var a_isl: Array = []
var a_pads: Array = []
var a_coins: Array = []
var arrows: Array = []
var rope_segs: Array = []
var rope_mats: Array = []
var zone_mat: StandardMaterial3D = null
var anchor_node: MeshInstance3D = null
var hud_label: Label = null
var banner_label: Label = null
var sfx: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var sfx_idle: float = 0.0
var headless: bool = false
var star_tex: GradientTexture2D = null
var fx: Array = []
var gltf_refs: Array = []
var templates: Dictionary = {}
var tried: Dictionary = {}

func pf(k: String) -> float:
	return float(P.get(k, 0.0))

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		P = parsed
	_build_env()
	_build_world()
	_build_entities()
	_build_hud()
	_init_audio()
	built = true
	reset_game()
	_voice("guide_coop_join")

# ====================================================================== helpers
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if kind == "static":
		body = StaticBody3D.new()
	elif kind == "character":
		body = CharacterBody3D.new()
	else:
		body = Area3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

func _mat(color: Color, rough: float = 0.85) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	return m

func _mesh_inst(mesh: Mesh, color: Color, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = _mat(color)
	mi.position = pos
	return mi

func _box(w: float, h: float, d: float, color: Color, pos: Vector3) -> MeshInstance3D:
	var bm := BoxMesh.new()
	bm.size = Vector3(w, h, d)
	var mi: MeshInstance3D = _mesh_inst(bm, color, pos)
	add_child(mi)
	return mi

func _rounds() -> Array:
	return P.get("rounds", [])

# ====================================================================== environment
func _build_env() -> void:
	var sky_col: Color = Color.html(String(P.get("theme_sky", "#38bdf8")))
	var env := Environment.new()
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = sky_col.darkened(0.15)
	psm.sky_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.45)
	psm.ground_bottom_color = Color(0.35, 0.3, 0.27)
	psm.ground_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.45)
	sky.sky_material = psm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.72, 0.8, 0.95)
	env.ambient_light_energy = 0.4
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_bloom = 0.0
	env.fog_enabled = true
	env.fog_light_color = sky_col.lerp(Color(1, 1, 1), 0.35)
	env.fog_density = 0.0012
	env.fog_sky_affect = 0.0
	env_node = WorldEnvironment.new()
	env_node.environment = env
	add_child(env_node)
	var key := DirectionalLight3D.new()
	key.light_color = Color(1.0, 0.94, 0.81)
	key.light_energy = 1.1
	key.shadow_enabled = true
	key.rotation_degrees = Vector3(-52.0, -28.0, 0.0)
	add_child(key)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.7, 0.48)
	rim.light_energy = 0.7
	rim.rotation_degrees = Vector3(-18.0, 150.0, 0.0)
	add_child(rim)
	cam = Camera3D.new()
	cam.fov = 42.0
	cam.position = Vector3(cam_x, cam_y + 1.0, 31.0)
	add_child(cam)
	cam.look_at(Vector3(cam_x, cam_y, 0.0), Vector3.UP)
	cam.current = true

func _build_world() -> void:
	var strata: Array = [Color("8b7867"), Color("9a8570"), Color("a8917a"), Color("7d6b5c"), Color("b59d84"), Color("6f5f52")]
	for i in range(8):
		var sc0: Color = strata[i % 6]
		_box(190.0, 5.2, 4.0, sc0, Vector3(0.0, -34.0 + float(i) * 5.2, -26.0))
	for si in range(2):
		var s: float = -1.0 if si == 0 else 1.0
		for j in range(7):
			var h: float = 20.0 + float((j * 37) % 23)
			var w: float = 5.0 + float((j * 11) % 5)
			var sc1: Color = strata[j % 6]
			_box(w, h, 6.0, sc1, Vector3(s * (44.0 + float(j) * 7.0), -22.0 + h / 2.0 - 2.0, -13.0 - float(j % 3) * 2.0))
		_box(12.0, 44.0, 9.0, Color("78716c"), Vector3(s * 37.5, -22.0, -1.5))
		_box(12.5, 1.2, 9.4, Color("a8a29e"), Vector3(s * 37.5, 0.5, -1.5))
	for q in range(6):
		var ph: float = 12.0 + float((q * 7) % 13)
		var sc2: Color = strata[(q + 2) % 6]
		_box(3.5, ph, 3.0, sc2, Vector3(-34.0 + float(q) * 14.0, -26.0 + ph / 2.0, -14.0))
	var river := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(200.0, 50.0)
	river.mesh = pm
	var rm: StandardMaterial3D = _mat(Color(0.22, 0.74, 0.97, 0.85), 0.25)
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	river.material_override = rm
	river.position = Vector3(0.0, -22.0, -8.0)
	add_child(river)
	# the ledge P1 stands on: top surface at y = 0
	var half: float = pf("shelfHalf") + 3.0
	var fshape := BoxShape3D.new()
	fshape.size = Vector3(half * 2.0, 1.6, 6.0)
	var floor_body: CollisionObject3D = _make_body("static", fshape, Vector3(0.0, -0.8, 0.0))
	var fm := BoxMesh.new()
	fm.size = Vector3(half * 2.0, 1.6, 6.0)
	floor_body.add_child(_mesh_inst(fm, Color.html(String(P.get("theme_ground", "#78716c"))), Vector3.ZERO))
	_box(half * 2.0, 0.2, 6.1, Color("a8a29e"), Vector3(0.0, -0.1, 0.0))
	var fx_i: float = -30.0
	while fx_i <= 30.0:
		_box(0.22, 1.1, 0.22, Color("92400e"), Vector3(fx_i, 0.55, 2.7))
		fx_i += 6.0
	_box(half * 2.0 - 6.0, 0.12, 0.12, Color("b45309"), Vector3(0.0, 1.05, 2.7))

# ====================================================================== GLB handling
func _load_template(id: String) -> Node3D:
	if templates.has(id):
		return templates[id] as Node3D
	if tried.has(id):
		return null
	tried[id] = true
	var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	gltf_refs.append(doc)
	gltf_refs.append(state)
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		return null
	var n: Node = doc.generate_scene(state)
	if n is Node3D:
		_strip_bodies(n)
		if _count_meshes(n) == 0:
			# static props arrive as bare physics bodies: rebuild the visual from the parsed GLTF meshes
			for gm in state.get_meshes():
				var gmesh: GLTFMesh = gm as GLTFMesh
				if gmesh != null and gmesh.mesh != null:
					var vis := MeshInstance3D.new()
					vis.mesh = gmesh.mesh.get_mesh()
					n.add_child(vis)
		templates[id] = n
		return n as Node3D
	if n != null:
		n.free()
	return null

# Pantry GLBs ship physics bodies (the meshes live under them); the game owns collision, so switch them off.
func _strip_bodies(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for ch in n.get_children():
		_strip_bodies(ch)

func _count_meshes(n: Node) -> int:
	var c: int = 1 if n is MeshInstance3D else 0
	for ch in n.get_children():
		c += _count_meshes(ch)
	return c

func _collect_aabb(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n as MeshInstance3D
		var bb: AABB = mi.get_aabb()
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = cur * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					var mn: Vector3 = acc[0]
					var mx: Vector3 = acc[1]
					acc[0] = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z))
					acc[1] = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	for ch in n.get_children():
		_collect_aabb(ch, cur, acc)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for ch in n.get_children():
		var r: AnimationPlayer = _find_ap(ch)
		if r != null:
			return r
	return null

func _tint(n: Node, color: Color) -> void:
	if n is MeshInstance3D:
		var ov := StandardMaterial3D.new()
		ov.albedo_color = Color(color.r, color.g, color.b, 0.4)
		ov.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		(n as MeshInstance3D).material_overlay = ov
	for ch in n.get_children():
		_tint(ch, color)

# Build an actor: procedural fallback first, then swap in the GLB (fitted + grounded) when present.
func _make_act(parent: Node3D, fallback: Node3D, id: String, h: float, w: float, top: bool, tint: Color, do_tint: bool) -> Act:
	var a := Act.new()
	a.root = Node3D.new()
	parent.add_child(a.root)
	a.fallback = fallback
	a.keep_top = (id == "plat_floating_island")
	a.root.add_child(fallback)
	_attach_glb(a, id, h, w, top, tint, do_tint)
	return a

func _attach_glb(a: Act, id: String, h: float, w: float, top: bool, tint: Color, do_tint: bool) -> void:
	if a.model != null:
		a.model.queue_free()
		a.model = null
		a.ap = null
		a.cur = ""
	var tpl: Node3D = _load_template(id)
	if tpl == null:
		a.fallback.visible = true
		return
	var model: Node3D = tpl.duplicate() as Node3D
	var acc: Array = [Vector3(1e9, 1e9, 1e9), Vector3(-1e9, -1e9, -1e9)]
	_collect_aabb(model, Transform3D.IDENTITY, acc)
	var mn: Vector3 = acc[0]
	var mx: Vector3 = acc[1]
	if mx.y <= mn.y:
		model.free()
		return
	var sc: float = h / (mx.y - mn.y)
	if w > 0.0:
		sc = w / maxf(mx.x - mn.x, 0.01)
	model.scale = Vector3(sc, sc, sc)
	var ypos: float = -mn.y * sc
	if top:
		ypos = -mx.y * sc - 0.12
	model.position = Vector3(-(mn.x + mx.x) * 0.5 * sc, ypos, -(mn.z + mx.z) * 0.5 * sc)
	if do_tint:
		_tint(model, tint)
	var holder := Node3D.new()
	holder.add_child(model)
	a.root.add_child(holder)
	if a.keep_top and a.fallback.get_child_count() > 1:
		(a.fallback.get_child(0) as Node3D).visible = false
	else:
		a.fallback.visible = false
	a.model = holder
	a.ap = _find_ap(model)
	if a.ap != null:
		for an_name in a.ap.get_animation_list():
			var an: Animation = a.ap.get_animation(an_name)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
		_play(a, ["idle", "walk"])

func _clip_for(ap: AnimationPlayer, want: String) -> String:
	var names: PackedStringArray = ap.get_animation_list()
	for n in names:
		if String(n).to_lower() == want:
			return String(n)
	for n in names:
		if String(n).to_lower().find(want) >= 0:
			return String(n)
	return ""

func _play(a: Act, names: Array) -> void:
	if a.ap == null:
		return
	for nm in names:
		var cn: String = _clip_for(a.ap, String(nm))
		if cn != "":
			if a.cur != cn:
				a.cur = cn
				a.ap.play(cn, 0.15)
			return

func _face(a: Act, dir: float, dt: float) -> void:
	var target: float = dir * 1.15
	a.ry += (target - a.ry) * minf(1.0, dt * 10.0)
	a.root.rotation.y = a.ry

# ====================================================================== procedural fallbacks
func _proc_person(color: Color, hat: Color) -> Node3D:
	var g := Node3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.42
	cap.height = 1.8
	g.add_child(_mesh_inst(cap, color, Vector3(0.0, 0.95, 0.0)))
	var sph := SphereMesh.new()
	sph.radius = 0.36
	sph.height = 0.72
	g.add_child(_mesh_inst(sph, Color("fde68a"), Vector3(0.0, 1.78, 0.0)))
	var hm := SphereMesh.new()
	hm.radius = 0.38
	hm.height = 0.5
	g.add_child(_mesh_inst(hm, hat, Vector3(0.0, 1.9, 0.0)))
	return g

func _proc_critter(color: Color, belly: Color) -> Node3D:
	var g := Node3D.new()
	var b := SphereMesh.new()
	b.radius = 0.55
	b.height = 1.1
	g.add_child(_mesh_inst(b, color, Vector3(0.0, 0.6, 0.0)))
	var bl := SphereMesh.new()
	bl.radius = 0.36
	bl.height = 0.72
	g.add_child(_mesh_inst(bl, belly, Vector3(0.0, 0.5, 0.3)))
	var hd := SphereMesh.new()
	hd.radius = 0.38
	hd.height = 0.76
	g.add_child(_mesh_inst(hd, color, Vector3(0.0, 1.2, 0.0)))
	return g

func _crit_colors(kind: int) -> Array:
	if kind == 0:
		return [Color("c2410c"), Color("fed7aa")]
	if kind == 1:
		return [Color("22c55e"), Color("fef08a")]
	return [Color("1e293b"), Color("f8fafc")]

func _crit_id(kind: int) -> String:
	if kind == 0:
		return "anim_red_panda"
	if kind == 1:
		return "anim_rain_frog"
	return "anim_penguin_waddle"

func _crit_h(kind: int) -> float:
	if kind == 1:
		return 1.0
	return 1.5

func _proc_island() -> Node3D:
	var g := Node3D.new()
	var rock := CylinderMesh.new()
	rock.top_radius = 1.8
	rock.bottom_radius = 0.7
	rock.height = 1.6
	g.add_child(_mesh_inst(rock, Color("78716c"), Vector3(0.0, -0.8, 0.0)))
	var gr := CylinderMesh.new()
	gr.top_radius = 1.85
	gr.bottom_radius = 1.85
	gr.height = 0.2
	g.add_child(_mesh_inst(gr, Color("65a30d"), Vector3(0.0, -0.1, 0.0)))
	return g

func _proc_pad() -> Node3D:
	var g := Node3D.new()
	var base := CylinderMesh.new()
	base.top_radius = 0.7
	base.bottom_radius = 0.8
	base.height = 0.35
	g.add_child(_mesh_inst(base, Color("ef4444"), Vector3(0.0, 0.18, 0.0)))
	var tp := CylinderMesh.new()
	tp.top_radius = 0.75
	tp.bottom_radius = 0.75
	tp.height = 0.12
	g.add_child(_mesh_inst(tp, Color("facc15"), Vector3(0.0, 0.55, 0.0)))
	return g

func _proc_tree() -> Node3D:
	var g := Node3D.new()
	var tr := CylinderMesh.new()
	tr.top_radius = 0.7
	tr.bottom_radius = 0.9
	tr.height = 3.2
	g.add_child(_mesh_inst(tr, Color("78350f"), Vector3(0.0, 1.6, 0.0)))
	var hut := BoxMesh.new()
	hut.size = Vector3(3.4, 1.8, 3.0)
	g.add_child(_mesh_inst(hut, Color("d6a15e"), Vector3(0.0, 4.0, 0.0)))
	var roof := CylinderMesh.new()
	roof.top_radius = 0.0
	roof.bottom_radius = 2.7
	roof.height = 1.6
	roof.radial_segments = 4
	g.add_child(_mesh_inst(roof, Color("dc2626"), Vector3(0.0, 5.7, 0.0)))
	var crown := SphereMesh.new()
	crown.radius = 2.4
	crown.height = 3.0
	g.add_child(_mesh_inst(crown, Color(0.09, 0.64, 0.29, 1.0), Vector3(0.0, 5.0, -0.6)))
	return g

func _proc_coin() -> Node3D:
	var g := Node3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.42
	cm.bottom_radius = 0.42
	cm.height = 0.14
	cm.radial_segments = 5
	var mi: MeshInstance3D = _mesh_inst(cm, Color("facc15"), Vector3.ZERO)
	mi.rotation.x = PI / 2.0
	g.add_child(mi)
	return g

# ====================================================================== entities
func _build_entities() -> void:
	var accent: Color = Color.html(String(P.get("theme_accent", "#f472b6")))
	a_p1 = _make_act(self, _proc_person(Color("2563eb"), Color("facc15")), "anim_hero_adventurer", 2.0, 0.0, false, Color.WHITE, false)
	a_p2 = _make_act(self, _proc_person(Color("f472b6"), Color("f8fafc")), "anim_hero_adventurer", 1.75, 0.0, false, Color("f472b6"), true)
	var cshape := CapsuleShape3D.new()
	cshape.radius = 0.42
	cshape.height = 1.9
	p1_body = _make_body("character", cshape, Vector3(0.0, 0.0, 0.4)) as CharacterBody3D
	p1_body.collision_layer = 2
	p1_body.collision_mask = 1
	var cs1: Node = p1_body.get_child(0)
	(cs1 as Node3D).position = Vector3(0.0, 0.95, 0.0)
	var sshape := CapsuleShape3D.new()
	sshape.radius = 0.4
	sshape.height = 1.7
	p2_body = _make_body("character", sshape, Vector3(0.0, 0.0, 0.0)) as CharacterBody3D
	p2_body.collision_layer = 0
	p2_body.collision_mask = 0
	var cs2: Node = p2_body.get_child(0)
	(cs2 as Node3D).position = Vector3(0.0, 0.85, 0.0)
	remove_child(a_p1.root)
	p1_body.add_child(a_p1.root)
	remove_child(a_p2.root)
	p2_body.add_child(a_p2.root)
	a_tree = _make_act(self, _proc_tree(), "prop_treehouse_cozy", 6.8, 0.0, false, Color.WHITE, false)
	a_tree.root.position = Vector3(pf("treeX") - 1.5, 0.0, -1.8)
	for i in range(6):
		var kind: int = i % 3
		var cc: Array = _crit_colors(kind)
		var ca: Act = _make_act(self, _proc_critter(cc[0], cc[1]), _crit_id(kind), _crit_h(kind), 0.0, false, Color.WHITE, false)
		ca.kind = kind
		ca.root.position = Vector3(0.0, -50.0, 0.0)
		a_crit.append(ca)
		var ia: Act = _make_act(self, _proc_island(), "plat_floating_island", 0.0, 3.4, true, Color.WHITE, false)
		ia.root.position = Vector3(0.0, -50.0, -0.2)
		a_isl.append(ia)
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0
		cone.bottom_radius = 0.35
		cone.height = 0.7
		cone.radial_segments = 4
		var am := MeshInstance3D.new()
		am.mesh = cone
		var amat: StandardMaterial3D = _mat(accent)
		amat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		am.material_override = amat
		am.rotation.x = PI
		am.visible = false
		add_child(am)
		arrows.append(am)
	var pad_list: Array = P.get("pads", [])
	for i in range(pad_list.size()):
		var pa: Act = _make_act(self, _proc_pad(), "anim_plat_spring_bounce", 0.95, 0.0, false, Color.WHITE, false)
		pa.root.position = Vector3(float(pad_list[i]), 0.0, 0.9)
		a_pads.append(pa)
	for i in range(24):
		var ko: Act = _make_act(self, _proc_coin(), "plat_star_coin", 0.95, 0.0, false, Color("facc15"), true)
		ko.root.visible = false
		a_coins.append(ko)
	for i in range(ROPE_N):
		var bm := BoxMesh.new()
		bm.size = Vector3(1.0, 1.0, 1.0)
		var rmat: StandardMaterial3D = _mat(Color("fde68a"), 0.6)
		var seg := MeshInstance3D.new()
		seg.mesh = bm
		seg.material_override = rmat
		add_child(seg)
		rope_segs.append(seg)
		rope_mats.append(rmat)
	var zt := TorusMesh.new()
	zt.inner_radius = pf("deliverR") - 0.25
	zt.outer_radius = pf("deliverR")
	zone_mat = _mat(Color(0.29, 0.87, 0.5, 0.5))
	zone_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	zone_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	zone_mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	var zn := MeshInstance3D.new()
	zn.mesh = zt
	zn.material_override = zone_mat
	zn.position = Vector3(pf("treeX"), 0.05, 1.4)
	zn.scale = Vector3(1.0, 0.1, 1.0)
	add_child(zn)
	var at := TorusMesh.new()
	at.inner_radius = 0.7
	at.outer_radius = 0.9
	var amat2: StandardMaterial3D = _mat(accent)
	amat2.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	amat2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	amat2.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	anchor_node = MeshInstance3D.new()
	anchor_node.mesh = at
	anchor_node.material_override = amat2
	anchor_node.visible = false
	add_child(anchor_node)
	star_tex = GradientTexture2D.new()
	var grad := Gradient.new()
	grad.set_color(0, Color(1, 1, 1, 1))
	grad.set_color(1, Color(1, 1, 1, 0))
	star_tex.gradient = grad
	star_tex.fill = GradientTexture2D.FILL_RADIAL
	star_tex.fill_from = Vector2(0.5, 0.5)
	star_tex.fill_to = Vector2(0.5, 0.0)

func _assign_round_visuals() -> void:
	for i in range(a_crit.size()):
		var ca: Act = a_crit[i]
		var ia: Act = a_isl[i]
		if i < cr.size():
			var c: Dictionary = cr[i]
			var want: int = int(c["kind"]) % 3
			ia.root.visible = true
			ca.root.visible = true
			if ca.kind != want:
				ca.kind = want
				var cc: Array = _crit_colors(want)
				ca.fallback.queue_free()
				ca.fallback = _proc_critter(cc[0], cc[1])
				ca.root.add_child(ca.fallback)
				_attach_glb(ca, _crit_id(want), _crit_h(want), 0.0, false, Color.WHITE, false)
		else:
			ia.root.visible = false
			ca.root.visible = false
			ca.root.position = Vector3(0.0, -50.0, 0.0)

# ====================================================================== HUD / audio
func _build_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	hud_label = Label.new()
	hud_label.position = Vector2(14.0, 10.0)
	hud_label.add_theme_font_size_override("font_size", 17)
	hud_label.add_theme_color_override("font_color", Color("f8fafc"))
	hud_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 1))
	hud_label.add_theme_constant_override("outline_size", 6)
	layer.add_child(hud_label)
	banner_label = Label.new()
	banner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	banner_label.position = Vector2(vs.x * 0.5 - 340.0, vs.y * 0.34)
	banner_label.size = Vector2(680.0, 160.0)
	banner_label.visible = false
	banner_label.add_theme_font_size_override("font_size", 40)
	banner_label.add_theme_color_override("font_color", Color("fde047"))
	banner_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 1))
	banner_label.add_theme_constant_override("outline_size", 10)
	layer.add_child(banner_label)

func _init_audio() -> void:
	headless = DisplayServer.get_name() == "headless"
	if headless:
		return
	if has_node("Sfx"):
		sfx = get_node("Sfx")
	elif ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Script = load("res://scripts/sfxr.gd") as Script
		if scr != null:
			var inst: Variant = scr.new()
			if inst is Node:
				sfx = inst as Node
				sfx.name = "Sfx"
				add_child(sfx)
				sfx_idle = 0.5
	if has_node("Voice"):
		voice_player = get_node("Voice") as AudioStreamPlayer
	else:
		voice_player = AudioStreamPlayer.new()
		voice_player.name = "Voice"
		add_child(voice_player)

func _sfx(kind: String) -> void:
	if sfx != null and sfx.has_method("play_sfx"):
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer and not (spl as AudioStreamPlayer).playing:
			(spl as AudioStreamPlayer).play()
		sfx.call("play_sfx", kind)
		sfx_idle = 0.4

# The synth keeps an AudioStreamGenerator voice running; park it when idle so it never lingers at exit.
func _tick_audio(dt: float) -> void:
	if sfx == null or sfx_idle <= 0.0:
		return
	sfx_idle -= dt
	if sfx_idle <= 0.0:
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer:
			(spl as AudioStreamPlayer).stop()

func _voice(clip: String) -> void:
	if voice_player == null:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not voice_cache.has(clip):
		if FileAccess.file_exists(path):
			voice_cache[clip] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
		else:
			voice_cache[clip] = null
	var s: Variant = voice_cache[clip]
	if s != null:
		voice_player.stream = s as AudioStream
		voice_player.volume_db = -3.0
		voice_player.play()

# ====================================================================== VFX
func _fx_mat(color: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return m

func burst(x: float, y: float, color: Color, size: float) -> void:
	if fx.size() > 70:
		return
	var qm := QuadMesh.new()
	qm.size = Vector2(1.0, 1.0)
	var smat: StandardMaterial3D = _fx_mat(color)
	smat.albedo_texture = star_tex
	smat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	var star := MeshInstance3D.new()
	star.mesh = qm
	star.material_override = smat
	star.position = Vector3(x, y, 1.2)
	add_child(star)
	fx.append({"n": star, "m": smat, "kind": "star", "age": 0.0, "life": 0.6, "s": 4.2 * size, "col": color, "vx": 0.0, "vy": 0.0})
	var tm := TorusMesh.new()
	tm.inner_radius = 0.82
	tm.outer_radius = 1.0
	var rmat: StandardMaterial3D = _fx_mat(color)
	var ring := MeshInstance3D.new()
	ring.mesh = tm
	ring.material_override = rmat
	ring.rotation.x = PI / 2.0
	ring.position = Vector3(x, y, 1.0)
	add_child(ring)
	fx.append({"n": ring, "m": rmat, "kind": "ring", "age": 0.0, "life": 0.7, "s": 5.5 * size, "col": color, "vx": 0.0, "vy": 0.0})
	for i in range(8):
		var ang: float = float(i) / 8.0 * TAU + x
		var pmat: StandardMaterial3D = _fx_mat(color)
		pmat.albedo_texture = star_tex
		pmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		var sp := MeshInstance3D.new()
		sp.mesh = qm
		sp.material_override = pmat
		sp.position = Vector3(x, y, 1.3)
		add_child(sp)
		fx.append({"n": sp, "m": pmat, "kind": "spark", "age": 0.0, "life": 0.55, "s": 0.7, "col": color, "vx": cos(ang) * 6.0 * size, "vy": sin(ang) * 6.0 * size + 2.0})

func _update_fx(dt: float) -> void:
	var i: int = fx.size() - 1
	while i >= 0:
		var it: Dictionary = fx[i]
		var age: float = float(it["age"]) + dt
		it["age"] = age
		var u: float = age / float(it["life"])
		var node: MeshInstance3D = it["n"] as MeshInstance3D
		if u >= 1.0:
			node.queue_free()
			fx.remove_at(i)
			i -= 1
			continue
		var col: Color = it["col"]
		var mat: StandardMaterial3D = it["m"] as StandardMaterial3D
		mat.albedo_color = Color(col.r, col.g, col.b, 1.0 - u)
		var kind: String = String(it["kind"])
		var s: float = float(it["s"])
		if kind == "star":
			var sz: float = s * (0.35 + u * 0.9)
			node.scale = Vector3(sz, sz, sz)
		elif kind == "ring":
			var rz: float = 0.3 + s * u
			node.scale = Vector3(rz, rz, rz)
		else:
			var vy: float = float(it["vy"]) - 9.0 * dt
			it["vy"] = vy
			node.position += Vector3(float(it["vx"]) * dt, vy * dt, 0.0)
			var pz: float = s * (1.0 - u * 0.6)
			node.scale = Vector3(pz, pz, pz)
		i -= 1

# ====================================================================== sim (mirrors the web build)
func _ev(t: String, o: Dictionary) -> void:
	o["t"] = t
	events.append(o)

func rope_geom() -> void:
	var dx: float = p1x - p2x
	var dy: float = pf("anchorY") - (p2y + pf("anchorY2"))
	var l: float = sqrt(dx * dx + dy * dy)
	rope_len = l
	if l > 0.0001:
		rope_nx = dx / l
		rope_ny = dy / l
	else:
		rope_nx = 0.0
		rope_ny = 1.0

func load_round(i: int) -> void:
	var rd: Array = _rounds()
	var R: Dictionary = rd[i]
	round_i = i
	time_left = float(R["time"])
	clear_t = 0.0
	saved = 0
	inv = 0.0
	combo = 0
	combo_t = 0.0
	phase = "play"
	cr = []
	coins = []
	pads = []
	var crits: Array = R["critters"]
	for n in range(crits.size()):
		var c: Array = crits[n]
		cr.append({"id": n, "x": float(c[0]), "y": float(c[1]), "hx": float(c[0]), "hy": float(c[1]), "kind": int(c[2]), "state": 0, "slot": -1})
		coins.append({"x": float(c[0]) - 1.4, "y": float(c[1]) + 3.0, "v": int(pf("pointsCoin")), "got": false, "big": false})
		coins.append({"x": float(c[0]) + 2.6, "y": float(c[1]) + 1.4, "v": int(pf("pointsCoin")), "got": false, "big": false})
	for k in range(4 + i):
		coins.append({"x": -9.0 + float(k) * 7.0, "y": 1.4, "v": int(pf("pointsCoin")), "got": false, "big": false})
	var pad_list: Array = P.get("pads", [])
	for k in range(pad_list.size()):
		pads.append({"x": float(pad_list[k]), "t": 0.0})
		coins.append({"x": float(pad_list[k]), "y": 6.6, "v": int(pf("pointsBigCoin")), "got": false, "big": true})
	p1x = pf("treeX") + 3.5
	p1vx = 0.0
	p1face = 1.0
	p1brace = false
	p2x = pf("treeX") + 5.0
	p2y = 0.0
	p2vx = 0.0
	p2vy = 0.0
	p2ground = true
	p2carry = -1
	p2drop = 0.0
	p2cd = 0.0
	p2face = 1.0
	rope_rest = pf("restStart")
	rope_warn = false
	rope_tension = 0.0
	hint_code = ""
	rope_geom()
	if built:
		_assign_round_visuals()

func reset_game() -> void:
	score = 0
	lives = int(pf("lives"))
	sim_t = 0.0
	events.clear()
	load_round(0)
	_ev("start", {})

func next_target() -> int:
	var best: int = -1
	var bd: float = 1e9
	for n in range(cr.size()):
		var c: Dictionary = cr[n]
		if int(c["state"]) != 0:
			continue
		var d: float = absf(float(c["x"]) - p1x)
		if d < bd:
			bd = d
			best = n
	return best

func do_snap() -> void:
	lives -= 1
	inv = pf("invTime")
	combo = 0
	if p2carry >= 0:
		var c: Dictionary = cr[p2carry]
		c["state"] = 0
		c["x"] = c["hx"]
		c["y"] = c["hy"]
		p2carry = -1
	_ev("snap", {"x": p2x, "y": p2y})
	p2x = p1x + 1.2
	p2y = 0.0
	p2vx = 0.0
	p2vy = 0.0
	p2ground = true
	p2drop = 0.0
	rope_rest = clampf(rope_rest, pf("restMin"), pf("restMax"))
	rope_geom()
	if lives <= 0:
		lives = 0
		phase = "lost"
		end_at = clock
		_ev("lose", {})

func sim_step(dt: float, a_mx: float, a_reel: float, a_brace: bool, b_mx: float, b_my: float, b_act: bool) -> void:
	if phase == "clear":
		clear_t -= dt
		if clear_t <= 0.0:
			if round_i + 1 >= _rounds().size():
				phase = "won"
				end_at = clock
				_ev("win", {})
			else:
				load_round(round_i + 1)
				_ev("round", {})
		return
	if phase != "play":
		return
	sim_t += dt
	time_left -= dt
	ai_cd = maxf(0.0, ai_cd - dt)
	if time_left <= 0.0:
		time_left = 0.0
		phase = "lost"
		end_at = clock
		_ev("lose", {})
		return
	inv = maxf(0.0, inv - dt)
	combo_t = maxf(0.0, combo_t - dt)
	if combo_t <= 0.0:
		combo = 0
	for i in range(pads.size()):
		var pd0: Dictionary = pads[i]
		pd0["t"] = maxf(0.0, float(pd0["t"]) - dt)
	p2cd = maxf(0.0, p2cd - dt)
	p2drop = maxf(0.0, p2drop - dt)
	# ---- rope forces ----
	p1brace = a_brace
	rope_rest = clampf(rope_rest + a_reel * pf("reelSpeed") * dt, pf("restMin"), pf("restMax"))
	rope_geom()
	var length: float = rope_len
	var F: float = 0.0
	var was_warn: bool = rope_warn
	rope_warn = length > pf("warnLen")
	if rope_warn and not was_warn:
		_ev("warn", {})
	if length > rope_rest:
		var kk: float = pf("k")
		var cc: float = pf("damp")
		if p1brace:
			kk *= pf("braceK")
			cc *= pf("braceDamp")
		if rope_warn:
			kk *= pf("warnK")
		var rv: float = (p1vx - p2vx) * rope_nx + (0.0 - p2vy) * rope_ny
		F = maxf(0.0, kk * (length - rope_rest) + cc * rv)
	rope_tension = F
	# ---- P1 on the ledge ----
	if p1brace:
		p1vx = 0.0
	else:
		var tgt: float = a_mx * pf("p1Speed")
		if a_mx != 0.0:
			p1vx += clampf(tgt - p1vx, -pf("p1Accel") * dt, pf("p1Accel") * dt)
		else:
			p1vx -= clampf(p1vx, -pf("p1Friction") * dt, pf("p1Friction") * dt)
		p1vx += (-F * rope_nx / pf("p1Mass")) * dt
		p1vx = clampf(p1vx, -pf("p1Speed") * 1.6, pf("p1Speed") * 1.6)
	p1x += p1vx * dt
	if p1x < -pf("p1Lim"):
		p1x = -pf("p1Lim")
		p1vx = 0.0
	if p1x > pf("p1Lim"):
		p1x = pf("p1Lim")
		p1vx = 0.0
	if a_mx != 0.0:
		p1face = signf(a_mx)
	elif absf(p1vx) > 0.5:
		p1face = signf(p1vx)
	# ---- P2 actions ----
	if b_mx != 0.0:
		p2face = signf(b_mx)
	if b_act:
		var grabbed: bool = false
		if p2carry < 0:
			for n in range(cr.size()):
				var cg: Dictionary = cr[n]
				if int(cg["state"]) != 0:
					continue
				var gx: float = p2x - float(cg["x"])
				var gy: float = p2y + 0.9 - float(cg["y"]) - 0.7
				if sqrt(gx * gx + gy * gy) < pf("grabR"):
					cg["state"] = 1
					p2carry = n
					grabbed = true
					_ev("grab", {"x": float(cg["x"]), "y": float(cg["y"]), "kind": int(cg["kind"])})
					break
		if not grabbed and p2cd <= 0.0:
			p2cd = pf("diveCd")
			if p2ground:
				p2ground = false
				p2drop = pf("dropTime")
				p2vy = -pf("diveVel") * 0.6
				_ev("dive", {"x": p2x, "y": p2y})
			else:
				p2vy = minf(p2vy, -pf("diveVel"))
				p2vx += p2face * pf("diveVx")
				_ev("dive", {"x": p2x, "y": p2y})
	# ---- P2 physics ----
	var ax: float = 0.0
	var ay: float = 0.0
	if rope_tension > 0.0:
		ax = F * rope_nx / pf("p2Mass")
		ay = F * rope_ny / pf("p2Mass")
	ay -= pf("gravity")
	if p2ground:
		var tv: float = b_mx * pf("p2Ground")
		p2vx += clampf(tv - p2vx, -60.0 * dt, 60.0 * dt)
		if b_mx == 0.0:
			p2vx *= (1.0 - 6.0 * dt)
	else:
		ax += b_mx * pf("p2Air")
		if b_my > 0.0:
			ay += pf("p2Up") * b_my
		elif b_my < 0.0:
			ay += pf("p2Down") * b_my
		var drag: float = pf("airDrag")
		if p1brace:
			drag += pf("braceDrag")
		p2vx *= (1.0 - drag * dt)
	p2vx += ax * dt
	p2vy += ay * dt
	var sp: float = sqrt(p2vx * p2vx + p2vy * p2vy)
	if sp > pf("p2MaxSpeed"):
		p2vx *= pf("p2MaxSpeed") / sp
		p2vy *= pf("p2MaxSpeed") / sp
	var py: float = p2y
	p2x += p2vx * dt
	p2y += p2vy * dt
	p2x = clampf(p2x, -pf("shelfHalf"), pf("shelfHalf"))
	p2ground = false
	if p2drop <= 0.0 and p2vy <= 0.0:
		if py >= -0.02 and p2y <= 0.0 and absf(p2x) <= pf("shelfHalf"):
			p2y = 0.0
			p2vy = 0.0
			p2ground = true
		else:
			for n in range(cr.size()):
				var il: Dictionary = cr[n]
				if py >= float(il["hy"]) - 0.03 and p2y <= float(il["hy"]) and absf(p2x - float(il["hx"])) < pf("islandHalf"):
					p2y = float(il["hy"])
					p2vy = 0.0
					p2ground = true
					break
	if p2y < pf("floorY"):
		p2y = pf("floorY")
		if p2vy < -3.0:
			p2vy = -p2vy * 0.3
		else:
			p2vy = 0.0
	if p2ground and p2y > -0.01 and p2y < 0.01:
		for i in range(pads.size()):
			var pd: Dictionary = pads[i]
			if float(pd["t"]) <= 0.0 and absf(p2x - float(pd["x"])) < 1.1:
				pd["t"] = 0.6
				p2vy = pf("padVel")
				p2ground = false
				_ev("pad", {"x": float(pd["x"]), "y": 0.0})
	# ---- carried critter + delivery ----
	hint_code = ""
	if p2carry >= 0:
		var cc2: Dictionary = cr[p2carry]
		cc2["x"] = p2x
		cc2["y"] = p2y + 2.0
		if p2y >= -0.3 and absf(p2x - pf("treeX")) < pf("deliverR"):
			if absf(p1x - pf("treeX")) <= pf("haulR"):
				cc2["state"] = 2
				cc2["slot"] = saved
				saved += 1
				p2carry = -1
				combo += 1
				combo_t = pf("comboWindow")
				var pts: int = int(pf("pointsCritter")) + (combo - 1) * int(pf("comboBonus"))
				score += pts
				_ev("deliver", {"x": pf("treeX"), "y": 1.5, "pts": pts, "combo": combo})
				if saved >= cr.size():
					var bonus: int = int(floor(time_left)) * int(pf("timeBonus"))
					score += bonus
					phase = "clear"
					clear_t = pf("clearPause")
					_ev("clear", {"bonus": bonus})
			else:
				hint_code = "haul"
	# ---- coins ----
	var cr2: float = pf("coinR") * pf("coinR")
	for i in range(coins.size()):
		var co: Dictionary = coins[i]
		if bool(co["got"]):
			continue
		var cx: float = float(co["x"])
		var cy: float = float(co["y"])
		var d2: float = (p2x - cx) * (p2x - cx) + (p2y + 0.9 - cy) * (p2y + 0.9 - cy)
		var d1: float = (p1x - cx) * (p1x - cx) + (1.0 - cy) * (1.0 - cy)
		if d2 < cr2 or d1 < cr2:
			co["got"] = true
			score += int(co["v"])
			_ev("coin", {"x": cx, "y": cy, "big": bool(co["big"])})
	# ---- snap ----
	rope_geom()
	if rope_len > pf("snapLen") and inv <= 0.0:
		do_snap()

# ---- AI buddy (same logic as web) ----
func ai1() -> Dictionary:
	var o: Dictionary = {"mx": 0.0, "reel": 0.0, "brace": false}
	if phase != "play":
		return o
	var want: float = 0.0
	if p2carry >= 0:
		var gx: float = pf("treeX") + 3.0
		want = pf("restMin") + 1.0
		var dh: float = gx - p1x
		if absf(dh) > 0.5:
			o["mx"] = signf(dh)
		if rope_rest > want:
			o["reel"] = -1.0
		return o
	var ti: int = next_target()
	if ti < 0:
		return o
	var c: Dictionary = cr[ti]
	var dx: float = float(c["x"]) - p1x
	if absf(dx) > 0.6:
		o["mx"] = signf(dx)
	want = clampf(-float(c["hy"]) + 1.6, pf("restMin"), pf("restMax"))
	if rope_rest < want - 0.25:
		o["reel"] = 1.0
	elif rope_rest > want + 0.25:
		o["reel"] = -1.0
	o["brace"] = absf(dx) <= 0.6 and p2y < -1.0
	return o

func ai2() -> Dictionary:
	var o: Dictionary = {"mx": 0.0, "my": 0.0, "act": false}
	if phase != "play":
		return o
	var dx: float = 0.0
	if p2carry >= 0:
		dx = pf("treeX") - p2x
		if absf(dx) > 0.8:
			o["mx"] = signf(dx)
		if p2y < 1.5:
			o["my"] = 1.0
		return o
	var ti: int = next_target()
	if ti < 0:
		return o
	var c: Dictionary = cr[ti]
	var cx: float = float(c["x"])
	var cy: float = float(c["y"])
	var gx: float = p2x - cx
	var gy: float = p2y + 0.9 - cy - 0.7
	if sqrt(gx * gx + gy * gy) < pf("grabR") * 0.9 and ai_cd <= 0.0:
		o["act"] = true
		ai_cd = 0.4
		return o
	if absf(cx - p1x) > 1.8:
		dx = p1x - p2x
		if absf(dx) > 1.0:
			o["mx"] = signf(dx)
		return o
	dx = cx - p2x
	if absf(dx) > 0.4:
		o["mx"] = signf(dx)
	if p2y > -0.2 and p2ground:
		if absf(dx) < 1.2 and ai_cd <= 0.0:
			o["act"] = true
			ai_cd = 0.6
		return o
	if p2y < cy - 0.6:
		o["my"] = 1.0
	elif p2y > cy + 0.8:
		o["my"] = -1.0
	return o

# ====================================================================== input
func _key(k: Key) -> bool:
	return Input.is_key_pressed(k)

func ai_role1() -> bool:
	return ai_on and (clock - last1 > pf("humanIdle"))

func ai_role2() -> bool:
	return ai_on and (clock - last2 > pf("humanIdle"))

var in_a: Dictionary = {"mx": 0.0, "reel": 0.0, "brace": false}
var in_b: Dictionary = {"mx": 0.0, "my": 0.0, "act": false}

func _poll_inputs() -> void:
	var l1: bool = _key(KEY_A) or (Input.is_action_pressed("move_left") and not _key(KEY_LEFT))
	var r1: bool = _key(KEY_D) or (Input.is_action_pressed("move_right") and not _key(KEY_RIGHT))
	var f1: bool = _key(KEY_W) or (Input.is_action_pressed("move_forward") and not _key(KEY_UP))
	var s1: bool = _key(KEY_S) or (Input.is_action_pressed("move_back") and not _key(KEY_DOWN))
	var br: bool = _key(KEY_SPACE) or (Input.is_action_pressed("jump") and not _key(KEY_ENTER))
	var h1x: float = (1.0 if r1 else 0.0) - (1.0 if l1 else 0.0)
	var h1r: float = (1.0 if s1 else 0.0) - (1.0 if f1 else 0.0)
	var h2x: float = (1.0 if _key(KEY_RIGHT) else 0.0) - (1.0 if _key(KEY_LEFT) else 0.0)
	var h2y: float = (1.0 if _key(KEY_UP) else 0.0) - (1.0 if _key(KEY_DOWN) else 0.0)
	var enter: bool = _key(KEY_ENTER) or _key(KEY_KP_ENTER) or (Input.is_action_pressed("ui_accept") and not _key(KEY_SPACE))
	var pad2_a: bool = false
	var pad1_a: bool = false
	for dev in Input.get_connected_joypads():
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var ay: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.18:
			ax = 0.0
		if absf(ay) < 0.18:
			ay = 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			ax = -1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			ax = 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
			ay = -1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			ay = 1.0
		var pa: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		if dev % 2 == 0:
			if ax != 0.0:
				h1x = ax
			if ay != 0.0:
				h1r = signf(ay)
			if pa:
				pad1_a = true
		else:
			if ax != 0.0:
				h2x = ax
			if ay != 0.0:
				h2y = -signf(ay)
			if pa:
				pad2_a = true
	var hb: bool = br or pad1_a
	if h1x != 0.0 or h1r != 0.0 or hb:
		seen1 = true
		last1 = clock
	if h2x != 0.0 or h2y != 0.0 or enter or pad2_a:
		seen2 = true
		last2 = clock
	var act_now: bool = enter or pad2_a
	if act_now and not prev_enter:
		act_q = true
	prev_enter = act_now
	var tab_now: bool = _key(KEY_TAB)
	if tab_now and not prev_tab:
		ai_on = not ai_on
		ai_auto = false
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	var r_now: bool = _key(KEY_R)
	if r_now and not prev_r:
		reset_game()
	prev_r = r_now
	var rs_now: bool = _key(KEY_SPACE) or _key(KEY_ENTER)
	if rs_now and not prev_restart and (phase == "won" or phase == "lost") and clock - end_at > 0.8:
		reset_game()
	prev_restart = rs_now
	if ai_auto and clock > pf("aiDecideAt"):
		ai_auto = false
		if seen1 and seen2:
			ai_on = false
	in_a = {"mx": h1x, "reel": h1r, "brace": hb}
	in_b = {"mx": h2x, "my": h2y, "act": false}
	if ai_role1():
		in_a = ai1()
	if ai_role2():
		in_b = ai2()

# ====================================================================== presentation
func _handle_events() -> void:
	for e in events:
		var ed: Dictionary = e
		var t: String = String(ed["t"])
		if t == "coin":
			var big: bool = bool(ed["big"])
			burst(float(ed["x"]), float(ed["y"]), Color("facc15") if big else Color("fde047"), 1.2 if big else 0.6)
			_sfx("coin")
		elif t == "grab":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("f472b6"), 1.0)
			_sfx("jump")
			_voice("guide_fetch")
		elif t == "deliver":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("4ade80"), 1.6)
			burst(float(ed["x"]) + 2.0, float(ed["y"]) + 2.0, Color("facc15"), 1.0)
			_sfx("victory")
			if int(ed["combo"]) >= 2:
				_voice("guide_celebrate")
		elif t == "dive":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("7dd3fc"), 0.5)
			_sfx("stomp")
		elif t == "pad":
			burst(float(ed["x"]), 0.6, Color("ef4444"), 0.8)
			_sfx("jump")
		elif t == "warn":
			_sfx("bank")
		elif t == "snap":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("ef4444"), 1.4)
			_sfx("bump")
		elif t == "clear":
			burst(pf("treeX"), 4.0, Color("facc15"), 2.0)
			burst(pf("treeX") + 3.0, 3.0, Color("4ade80"), 1.6)
			_sfx("victory")
			_voice("guide_celebrate")
		elif t == "round":
			_voice("guide_party_start")
		elif t == "win":
			burst(pf("treeX"), 5.0, Color("facc15"), 2.4)
			_sfx("victory")
			_voice("guide_party_win")
		elif t == "lose":
			_sfx("bump")
			_voice("race_win_ai")
	events.clear()

func _hint_line() -> String:
	if rope_warn:
		return "TETHER STRETCHED! P1 hold Space to brace or walk closer"
	if hint_code == "haul":
		return "Critter is home! P1 walk to the treehouse to finish the haul"
	if p2carry >= 0:
		return "Got one! P1 press W to reel in and walk home, P2 steer to the treehouse"
	if sim_t < 10.0:
		return "P1 walk above a critter and set depth with W/S. P2 press Enter to dive, Enter again to grab"
	return "Rescue the stranded critters before time runs out - stay inside the tether limit"

func _update_hud() -> void:
	var tpct: int = mini(100, int(round(100.0 * rope_len / pf("snapLen"))))
	var role: String = "AI: off"
	if ai_role1() and ai_role2():
		role = "AI: P1 + P2"
	elif ai_role2():
		role = "AI buddy: P2"
	elif ai_role1():
		role = "AI buddy: P1"
	var combo_s: String = ""
	if combo > 1:
		combo_s = "  x" + str(combo) + " combo"
	var txt: String = "BUNGEE RESCUE  Round " + str(round_i + 1) + "/" + str(_rounds().size()) + "  Lives " + str(lives) + "\n"
	txt += "SCORE " + str(score) + combo_s + "\n"
	txt += "Time " + str(int(ceil(time_left))) + "s  Rescued " + str(saved) + "/" + str(cr.size()) + "  Tether " + str(tpct) + "%  " + role + "\n"
	txt += "P1 WASD move, W/S depth, Space brace | P2 Arrows steer, Enter dive/grab | Tab AI | R reset\n"
	txt += _hint_line()
	if hud_label != null:
		hud_label.text = txt
	var b: String = ""
	if phase == "clear":
		b = "ROUND " + str(round_i + 1) + " CLEAR!\nScore " + str(score)
	elif phase == "won":
		b = "CANYON CHAMPIONS!\nFinal score " + str(score) + "\nPress R or Space to play again"
	elif phase == "lost":
		b = "RESCUE FAILED\nScore " + str(score) + "\nPress R or Space to retry"
	elif sim_t < 2.2:
		b = "ROUND " + str(round_i + 1) + "\n" + str(cr.size()) + " critters need you!"
	if banner_label != null:
		banner_label.text = b

func _update_visuals(dt: float) -> void:
	var tm: float = clock
	p2_body.position = Vector3(p2x, p2y, 0.1)
	_face(a_p1, p1face, dt)
	_face(a_p2, p2face, dt)
	if p1brace:
		_play(a_p1, ["idle"])
	elif absf(p1vx) > 3.0:
		_play(a_p1, ["run", "walk"])
	elif absf(p1vx) > 0.4:
		_play(a_p1, ["walk"])
	else:
		_play(a_p1, ["idle"])
	a_p1.root.scale.y = 0.93 if p1brace else 1.0
	if p2ground:
		_play(a_p2, ["walk"] if absf(p2vx) > 0.8 else ["idle"])
		a_p2.root.rotation.z = 0.0
	else:
		_play(a_p2, ["jump", "idle"])
		a_p2.root.rotation.z = -clampf(p2vx * 0.05, -0.5, 0.5)
	anchor_node.visible = p1brace
	anchor_node.position = Vector3(p1x, 0.1, 0.4)
	var asc: float = 1.0 + 0.12 * sin(tm * 9.0)
	anchor_node.scale = Vector3(asc, asc, asc) * Vector3(1.0, 0.2, 1.0)
	var zc: Color = zone_mat.albedo_color
	zone_mat.albedo_color = Color(zc.r, zc.g, zc.b, (0.5 + 0.4 * sin(tm * 6.0)) if p2carry >= 0 else 0.18)
	for i in range(cr.size()):
		var c: Dictionary = cr[i]
		var ca: Act = a_crit[i]
		var ar: MeshInstance3D = arrows[i]
		ar.visible = false
		var st: int = int(c["state"])
		if st == 0:
			ca.root.position = Vector3(float(c["hx"]), float(c["hy"]), 0.3)
			_face(ca, 1.0 if p2x > float(c["hx"]) else -1.0, dt)
			_play(ca, ["wave", "idle"])
			ar.visible = true
			ar.position = Vector3(float(c["hx"]), float(c["hy"]) + 2.7 + 0.3 * sin(tm * 4.0 + float(i)), 0.3)
		elif st == 1:
			ca.root.position = Vector3(float(c["x"]), float(c["y"]) - 0.5, 0.3)
			_face(ca, p2face, dt)
			_play(ca, ["jump", "wave", "idle"])
		else:
			var hop: float = maxf(0.0, sin(tm * 5.0 + float(i) * 1.7)) * 0.25
			ca.root.position = Vector3(pf("treeX") + 3.6 + float(c["slot"]) * 1.2, hop, 1.5)
			_face(ca, -1.0, dt)
			_play(ca, ["wave", "idle"])
		var ia: Act = a_isl[i]
		ia.root.position = Vector3(float(c["hx"]), float(c["hy"]), -0.2)
	for i in range(a_pads.size()):
		var pd: Dictionary = pads[i]
		var pa: Act = a_pads[i]
		pa.root.position = Vector3(float(pd["x"]), 0.0, 0.9)
		_play(pa, ["activate", "idle"] if float(pd["t"]) > 0.0 else ["idle"])
		pa.fallback.scale.y = 0.6 if float(pd["t"]) > 0.3 else 1.0
	for i in range(a_coins.size()):
		var ko: Act = a_coins[i]
		if i < coins.size():
			var co: Dictionary = coins[i]
			ko.root.visible = not bool(co["got"])
			ko.root.position = Vector3(float(co["x"]), float(co["y"]) - 0.45 + 0.15 * sin(tm * 3.0 + float(i)), 0.3)
			ko.root.rotation.y = tm * 2.2 + float(i)
			var csz: float = 1.5 if bool(co["big"]) else 1.0
			ko.root.scale = Vector3(csz, csz, csz)
		else:
			ko.root.visible = false
	# rope: segmented curve between the two anchors, thinner when stretched, red when about to snap
	var ax: float = p1x
	var ay: float = pf("anchorY")
	var bx: float = p2x
	var by: float = p2y + pf("anchorY2")
	var slack: float = maxf(0.0, rope_rest - rope_len)
	var sag: float = minf(5.0, sqrt(slack * (rope_rest + 1.0)) * 0.5)
	var stretch: float = maxf(0.0, rope_len - rope_rest)
	var th: float = 0.22 / (1.0 + stretch * 0.12)
	var ratio: float = rope_len / pf("snapLen")
	var rc: Color = Color("fde68a")
	if ratio > 0.6:
		rc = rc.lerp(Color("fb923c"), minf(1.0, (ratio - 0.6) / 0.25))
	if rope_warn:
		rc = Color("ef4444") if (int(floor(tm * 8.0)) % 2 == 0) else Color("ffffff")
	var px: float = ax
	var py: float = ay
	for i in range(1, ROPE_N + 1):
		var t: float = float(i) / float(ROPE_N)
		var qx: float = ax + (bx - ax) * t
		var qy: float = ay + (by - ay) * t - 4.0 * t * (1.0 - t) * sag
		var seg: MeshInstance3D = rope_segs[i - 1]
		var dxs: float = qx - px
		var dys: float = qy - py
		var sl: float = sqrt(dxs * dxs + dys * dys) + 0.02
		seg.position = Vector3((qx + px) / 2.0, (qy + py) / 2.0, 0.5)
		seg.rotation = Vector3(0.0, 0.0, atan2(dys, dxs))
		seg.scale = Vector3(sl, th, th)
		var rm: StandardMaterial3D = rope_mats[i - 1]
		rm.albedo_color = rc
		px = qx
		py = qy

func _physics_process(delta: float) -> void:
	if not built:
		return
	clock += delta
	_poll_inputs()
	var n_sub: int = clampi(int(ceil(delta / STEP)), 1, 8)
	var h: float = delta / float(n_sub)
	for i in range(n_sub):
		var act: bool = false
		if i == 0:
			if ai_role2():
				act = bool(in_b["act"])
			else:
				act = act_q
		sim_step(h, float(in_a["mx"]), float(in_a["reel"]), bool(in_a["brace"]), float(in_b["mx"]), float(in_b["my"]), act)
	act_q = false
	# P1 is a real CharacterBody3D riding the ledge floor
	p1_body.velocity = Vector3((p1x - p1_body.position.x) / maxf(delta, 0.0001), -4.0, 0.0)
	p1_body.move_and_slide()
	p1x = p1_body.position.x
	p1_body.position.z = 0.4
	_handle_events()
	var mx: float = (p1x + p2x) / 2.0
	var my: float = (0.5 + p2y) / 2.0 - 1.5
	var tx: float = clampf(mx, -12.0, 12.0)
	var ty: float = clampf(my, -8.0, 2.5)
	cam_x += (tx - cam_x) * minf(1.0, delta * 3.0)
	cam_y += (ty - cam_y) * minf(1.0, delta * 3.0)
	cam.position = Vector3(cam_x, cam_y + 1.0, 31.0)
	cam.look_at(Vector3(cam_x, cam_y, 0.0), Vector3.UP)
	_update_visuals(delta)
	_update_fx(delta)
	_update_hud()
	_tick_audio(delta)

func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_cache.clear()
	if sfx != null and is_instance_valid(sfx):
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer:
			(spl as AudioStreamPlayer).stop()
			(spl as AudioStreamPlayer).stream = null
		sfx.set_process(false)
		sfx.free()
	for k in templates.keys():
		var t: Node = templates[k] as Node
		if t != null and is_instance_valid(t) and t.get_parent() == null:
			t.free()
	templates.clear()
	tried.clear()
	gltf_refs.clear()
	fx.clear()
	a_crit.clear()
	a_isl.clear()
	a_pads.clear()
	a_coins.clear()
	arrows.clear()
	rope_segs.clear()
	rope_mats.clear()
	cr.clear()
	coins.clear()
	pads.clear()
	events.clear()
	a_p1 = null
	a_p2 = null
	a_tree = null
	zone_mat = null
	star_tex = null
	sfx = null
	voice_player = null
	built = false
