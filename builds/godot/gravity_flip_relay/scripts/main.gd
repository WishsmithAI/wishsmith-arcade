# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
extends Node3D
## Upside-Down Barn Relay - Godot 4.4 target. Each player flips their OWN gravity (P1 Space, P2 Enter).
## Paired pads open gates / grow bridges; both players must reach the exit.

const PARAMS_JSON := """{"corridor_w":26,"corridor_h":8,"player_h":1.5,"player_hw":0.3,"speed":6,"accel":48,"air_accel":26,"gravity":38,"flip_kick":3,"spring_v":14,"spring_land":4.2,"coyote":0.1,"flip_buffer":0.14,"pad_radius":0.7,"pad_grace":0.35,"respawn_delay":0.9,"invuln":1.2,"lives":4,"coin_value":100,"chest_value":500,"relay_value":400,"combo_window":3,"combo_max":8,"clear_value":1000,"time_bonus_per_s":10,"life_bonus":100,"exit_hold":0.5,"stages":[{"name":"Hay Loft Hello","tip":"Flip gravity to dodge the beams!","par":35,"spawn":[[1.2,1],[2.2,-1]],"exit":23.2,"lasers":[{"x":6.5,"lane":"F","h":3.6},{"x":10.5,"lane":"C","h":3.6},{"x":14.5,"lane":"F","h":3.6},{"x":19.5,"lane":"C","h":3.6}],"floor":[[0,15.5],[17.2,26]],"ceil":[[0,26]],"coins":[[3.4,"F"],[4.2,"C"],[5.25,4],[8.5,"F"],[9.5,"F"],[8.4,"C"],[12.5,"C"],[12.2,"F"],[16.2,"C"],[17.8,4],[21.8,"F"],[22.6,"F"],[21.5,"C"]],"chest":[12,"F"],"links":[]},{"name":"First Relay","tip":"One holds the pad - one crosses the gate!","par":45,"spawn":[[1.2,1],[2.2,-1]],"exit":23.2,"lasers":[{"x":5.5,"lane":"F","h":3.6},{"x":20,"lane":"C","h":3.6}],"coins":[[3.2,"F"],[3.4,"C"],[4.4,4],[7,"C"],[7.8,"F"],[10.6,"F"],[10.8,"C"],[14.8,"C"],[15.4,"F"],[18.2,"C"],[18.9,4],[21.8,"F"],[22.6,"F"]],"chest":[7,"F"],"links":[{"id":"L1","kind":"gate","x":13,"starter":1,"a":{"x":9,"lane":"F"},"b":{"x":16.5,"lane":"C"}}]},{"name":"Spring Chicken","tip":"Spring pads launch you over pits and beams!","par":55,"spawn":[[1.2,1],[2.2,-1]],"exit":23.2,"lasers":[{"x":9.2,"lane":"C","h":3.6},{"x":22,"lane":"F","h":3.6}],"floor":[[0,8],[10.4,26]],"ceil":[[0,26]],"springs":[{"x":6.4,"lane":"F"}],"coins":[[3.4,"F"],[3.6,"C"],[8.6,2.6],[9.2,3.2],[10,2.6],[12,"F"],[12.6,"C"],[14.4,"C"],[14.8,"F"],[17.6,"F"],[17.8,"C"],[21,"C"],[23.8,"C"]],"chest":[8.8,4],"links":[{"id":"L1","kind":"gate","x":16,"starter":2,"a":{"x":13,"lane":"C"},"b":{"x":19.5,"lane":"F"}}]},{"name":"Bridge Builders","tip":"Hold the pad to grow a bridge over the void!","par":70,"spawn":[[1,1],[1.4,-1]],"exit":23.2,"lasers":[{"x":5,"lane":"F","h":1.3},{"x":5,"lane":"C","h":3.6}],"floor":[[0,10],[14,26]],"ceil":[[0,10],[14,26]],"springs":[{"x":3,"lane":"F"}],"coins":[[2,"F"],[5,3],[7.6,"F"],[8,"C"],[11,"F"],[12,"F"],[13,"F"],[15.2,"C"],[16.2,"F"],[17,"C"],[20.4,"F"],[20.8,"C"],[23.6,"F"]],"chest":[7.6,"C"],"links":[{"id":"L1","kind":"bridge","lane":"F","x0":10,"x1":14,"starter":2,"a":{"x":8.4,"lane":"F"},"b":{"x":15.6,"lane":"C"}},{"id":"L2","kind":"gate","x":19,"starter":1,"a":{"x":16.4,"lane":"F"},"b":{"x":21.8,"lane":"C"}}]},{"name":"Grand Barn Finale","tip":"Everything at once - relay like champions!","par":90,"spawn":[[1,1],[1,-1]],"exit":23.2,"lasers":[{"x":4.6,"lane":"F","h":1.3},{"x":4.6,"lane":"C","h":1.3},{"x":15.6,"lane":"C","h":3.6}],"floor":[[0,14.3],[16.8,18.5],[21.5,26]],"ceil":[[0,18.5],[21.5,26]],"springs":[{"x":2.7,"lane":"F"},{"x":2.7,"lane":"C"},{"x":12.9,"lane":"F"}],"coins":[[1.8,"F"],[1.8,"C"],[5,2.8],[4.4,5.2],[7,"F"],[7,"C"],[11,"F"],[11,"C"],[15.5,2.4],[17.4,"F"],[17.6,"C"],[20,3],[22.5,"F"],[24.2,"C"]],"chest":[15,3.3],"links":[{"id":"L1","kind":"gate","x":9.5,"starter":1,"a":{"x":7,"lane":"C"},"b":{"x":11,"lane":"F"}},{"id":"L2","kind":"bridge","lane":"F","x0":18.5,"x1":21.5,"starter":2,"a":{"x":17.4,"lane":"C"},"b":{"x":22.4,"lane":"C"}}]}]}"""
const SKY_HEX := "#fcd34d"
const GROUND_HEX := "#9a5b2b"
const ACCENT_HEX := "#f43f5e"
const GAME_TITLE := "Upside-Down Barn Relay"
const CELL: float = 0.5

# set true by test harnesses to let the AI drive both players
var debug_ai_both: bool = false

var P: Dictionary = {}
var H: float = 8.0
var W: float = 26.0
var HH: float = 0.75
var HW: float = 0.3
var NC: int = 52
var NN: int = 104

var sfx = null
var ai_on: bool = true
var human2_seen: bool = false

# ---------- inner data classes ----------
class Pl extends RefCounted:
	var i: int = 0
	var body: CharacterBody3D
	var vis: Node3D
	var inner: Node3D
	var fallback: Node3D
	var model: Node3D
	var anim: AnimationPlayer
	var tag: Label3D
	var x: float = 1.0
	var cy: float = 0.75
	var vx: float = 0.0
	var vy: float = 0.0
	var g: int = 1
	var grounded: bool = true
	var coyote: float = 0.0
	var flip_buf: float = 0.0
	var facing: int = 1
	var dead: bool = false
	var dead_t: float = 0.0
	var invuln: float = 0.0
	var spring_cd: float = 0.0
	var pressing: int = -1
	var in_exit: bool = false
	var safe: Array = []
	var safe_t: float = 0.0
	var spawn_x: float = 1.0
	var spawn_g: int = 1
	var rot_x: float = 0.0
	var yaw: float = 1.5708
	var sx: float = 1.0
	var sy: float = 1.0
	var anim_cur: String = ""
	var dust_t: float = 0.0
	var key_prev_flip: bool = false
	var pad_prev_flip: bool = false

class Pad extends RefCounted:
	var x: float = 0.0
	var lane: int = 0
	var link: int = 0
	var role: String = "A"
	var pressed: bool = false
	var glow: float = 0.0
	var idx: int = 0
	var node: Node3D
	var plate: MeshInstance3D
	var beam: MeshInstance3D

class Link extends RefCounted:
	var id: String = ""
	var k: int = 0
	var kind: String = "gate"
	var starter: int = 1
	var hold_t: float = 0.0
	var open: bool = false
	var open_amt: float = 0.0
	var passed: Array = [false, false]
	var done: bool = false
	var lane: int = 0
	var gx: float = 0.0
	var x0: float = 0.0
	var x1: float = 0.0
	var a: Pad
	var b: Pad
	var wall_shape: CollisionShape3D
	var field: MeshInstance3D
	var bridge_node: Node3D
	var bridge_shape: CollisionShape3D

class Laser extends RefCounted:
	var x: float = 0.0
	var lane: int = 0
	var h: float = 3.6
	var low: bool = false
	var flash: float = 0.0
	var node: Node3D

class Spring extends RefCounted:
	var x: float = 0.0
	var lane: int = 0
	var pulse: float = 0.0
	var node: Node3D
	var anim: AnimationPlayer

class Pick extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var lane: int = -1
	var taken: bool = false
	var kind: String = "coin"
	var node: Node3D
	var base_y: float = 0.0
	var anim: AnimationPlayer

class AiS extends RefCounted:
	var wait: float = 0.0
	var spring_dir: int = 0
	var tx: float = 0.0
	var ax: float = 0.0
	var t: float = 0.0

# ---------- game state ----------
var pl: Array = []
var links: Array = []
var pads: Array = []
var lasers: Array = []
var springs: Array = []
var coins: Array = []
var chest: Pick = null
var seg_floor: Array = []
var seg_ceil: Array = []
var ai: Array = []
var stages: Array = []
var stage_idx: int = 0
var st: Dictionary = {}
var phase: String = "play"
var phase_t: float = 0.0
var score: int = 0
var combo: int = 0
var combo_t: float = 0.0
var max_combo: int = 0
var lives: int = 4
var stage_t: float = 0.0
var stage_score0: int = 0
var exit_t: float = 0.0
var exit_x: float = 23.2
var relays: int = 0
var deaths: int = 0
var sim_t: float = 0.0
var last_clear_tb: int = 0
var first_spring: bool = true

# ---------- scene refs ----------
var level_root: Node3D = null
var cam: Camera3D
var hud_title: Label
var hud_score: Label
var hud_sub: Label
var hud_hint: Label
var banner: Label
var banner_t: float = 0.0
var shake: float = 0.0
var bark_player: AudioStreamPlayer
var bark_last: Dictionary = {}
var bark_any: float = -9.0
var popups: Array = []
var pop_head: int = 0
var lanterns: Array = []
var hud_cache_sub: String = ""
var pending_flip: Array = [false, false]
var pad_prev: Array = [false, false]

# ---------- planner scratch ----------
var st_ok: PackedByteArray = PackedByteArray()
var dist: PackedFloat32Array = PackedFloat32Array()
var prev_n: PackedInt32Array = PackedInt32Array()
var kind_n: PackedStringArray = PackedStringArray()
var done_n: PackedByteArray = PackedByteArray()

func pf(k: String, d: float) -> float:
	return float(P.get(k, d))

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if parsed is Dictionary:
		P = parsed
	H = pf("corridor_h", 8.0)
	W = pf("corridor_w", 26.0)
	HH = pf("player_h", 1.5) * 0.5
	HW = pf("player_hw", 0.3)
	NC = int(floor(W / CELL))
	NN = NC * 2
	stages = P.get("stages", []) as Array
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)
	_setup_environment()
	_build_backdrop()
	_build_hud()
	for i in range(2):
		pl.append(_make_player(i))
		ai.append(AiS.new())
	_reset_run()
	_mark_visuals_grounding(self)

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

func _color(hex: String, fallback: Color) -> Color:
	if Color.html_is_valid(hex):
		return Color.html(hex)
	return fallback

# ---------------- environment ----------------
func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	var sky_c: Color = _color(SKY_HEX, Color("#fcd34d"))
	sm.sky_top_color = sky_c.darkened(0.5)
	sm.sky_horizon_color = sky_c
	sm.ground_bottom_color = Color("#2a1608")
	sm.ground_horizon_color = Color("#6b3a1a")
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 1.1
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.6
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, 20, 0)
	sun.light_energy = 1.5
	sun.light_color = Color("#ffd9a0")
	sun.shadow_enabled = true
	add_child(sun)
	var fill := OmniLight3D.new()
	fill.position = Vector3(W * 0.5, 4.0, 9.0)
	fill.light_color = Color("#ffb060")
	fill.light_energy = 1.2
	fill.omni_range = 40.0
	add_child(fill)
	cam = Camera3D.new()
	cam.fov = 36.0
	cam.current = true
	add_child(cam)
	cam.position = Vector3(W * 0.5, 4.5, 27.5)
	cam.look_at(Vector3(W * 0.5, 3.9, 0.0))

func _mat(col: Color, rough: float = 0.85, emis: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emis
	return m

func _add_shape(body: CollisionObject3D, shape: Shape3D) -> CollisionShape3D:
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	return cs

func _box_mesh(parent: Node, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi

func _build_backdrop() -> void:
	var back := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(70, 30)
	back.mesh = qm
	back.material_override = _mat(Color("#6b3418"), 0.95)
	back.position = Vector3(W * 0.5, 4.0, -4.0)
	add_child(back)
	var beam_mat := _mat(Color("#4a2a12"), 0.9)
	for i in range(6):
		_box_mesh(self, Vector3(0.7, 22.0, 0.7), Vector3(-2.0 + float(i) * 6.2, 4.0, -3.4), beam_mat)
	for j in range(2):
		_box_mesh(self, Vector3(44.0, 0.7, 0.8), Vector3(W * 0.5, 10.7 + float(j) * 1.8, -3.2), beam_mat)
	var win_mat := _mat(_color(SKY_HEX, Color("#fcd34d")), 0.5, 2.0)
	for i in range(3):
		_box_mesh(self, Vector3(3.0, 3.0, 0.1), Vector3(4.0 + float(i) * 9.0, 12.4, -3.7), win_mat)
	var hay_mat := _mat(Color("#d9a73a"), 1.0)
	for i in range(9):
		_box_mesh(self, Vector3(2.4, 1.4, 1.6), Vector3(1.5 + float(i) * 3.1, -2.6, -1.4 - float(i % 3) * 0.5), hay_mat)
	var lamp_mat := _mat(Color("#ffc766"), 0.4, 2.5)
	for i in range(4):
		var holder := Node3D.new()
		holder.position = Vector3(3.0 + float(i) * 7.2, 10.3, -2.2)
		add_child(holder)
		var rope := _box_mesh(holder, Vector3(0.06, 1.6, 0.06), Vector3(0, -0.8, 0), _mat(Color("#2a1a0c")))
		rope.name = "Rope"
		var lamp := MeshInstance3D.new()
		var sp := SphereMesh.new()
		sp.radius = 0.34
		sp.height = 0.85
		lamp.mesh = sp
		lamp.material_override = lamp_mat
		lamp.position = Vector3(0, -1.8, 0)
		holder.add_child(lamp)
		lanterns.append(holder)

# ---------------- HUD ----------------
func _mk_label(size: int, col: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0.1, 0.04, 0.0, 0.9))
	l.add_theme_constant_override("outline_size", 6)
	return l

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cl.add_child(root)
	hud_title = _mk_label(20, Color("#fde047"))
	hud_title.position = Vector2(16, 8)
	root.add_child(hud_title)
	hud_sub = _mk_label(20, Color("#fde68a"))
	hud_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(hud_sub)
	hud_score = _mk_label(20, Color("#fde047"))
	hud_score.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	root.add_child(hud_score)
	hud_hint = _mk_label(15, Color("#fed7aa"))
	hud_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(hud_hint)
	banner = _mk_label(64, Color("#fde047"))
	banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	banner.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	banner.visible = false
	root.add_child(banner)
	for i in range(8):
		var p := Label3D.new()
		p.font_size = 96
		p.pixel_size = 0.012
		p.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		p.no_depth_test = true
		p.outline_size = 18
		p.visible = false
		add_child(p)
		popups.append({"n": p, "life": 0.0, "vy": 0.0})

func _show_banner(text: String, secs: float, col: Color) -> void:
	banner.text = text
	banner.add_theme_color_override("font_color", col)
	banner.visible = true
	banner_t = secs

func _popup(x: float, y: float, text: String, col: Color) -> void:
	var d: Dictionary = popups[pop_head]
	pop_head = (pop_head + 1) % popups.size()
	var p: Label3D = d["n"]
	p.text = text
	p.modulate = col
	p.position = Vector3(x, y, 1.2)
	p.visible = true
	d["life"] = 1.1
	d["vy"] = 2.2

func _layout_hud() -> void:
	var vs: Vector2 = get_viewport().get_visible_rect().size
	hud_sub.position = Vector2(vs.x * 0.5 - 220.0, 10.0)
	hud_sub.size = Vector2(440.0, 30.0)
	hud_score.position = Vector2(vs.x - 340.0, 8.0)
	hud_score.size = Vector2(324.0, 60.0)
	hud_hint.position = Vector2(0.0, vs.y - 34.0)
	hud_hint.size = Vector2(vs.x, 28.0)
	banner.position = Vector2(vs.x * 0.5 - 420.0, vs.y * 0.5 - 130.0)
	banner.size = Vector2(840.0, 200.0)

func _update_hud() -> void:
	_layout_hud()
	hud_title.text = "%s\nStage %d/%d - %s" % [GAME_TITLE, stage_idx + 1, stages.size(), str(st.get("name", ""))]
	hud_score.text = "SCORE %d\nCombo x%d | Lives %d | %ds" % [score, maxi(1, combo), maxi(0, lives), int(stage_t)]
	hud_sub.text = _status_text()
	hud_hint.text = "AI partner: %s (H) | P1: A/D + SPACE flips | P2: Left/Right + ENTER flips | R: restart" % ("ON" if ai_on else "OFF")

# ---------------- assets ----------------
func _load_glb(id: String) -> Node3D:
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
		if bytes.size() == 0:
			return null
		state = GLTFState.new()
		err = doc.append_from_buffer(bytes, "", state)
		if err != OK:
			return null
	var scn: Node = doc.generate_scene(state)
	if scn == null:
		return null
	_disable_physics(scn)
	if scn is Node3D:
		return scn as Node3D
	scn.queue_free()
	return null

## Imported GLBs may carry their own collision bodies; they are visual only here.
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

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_anim_player(c)
		if r != null:
			return r
	return null

## Loads a GLB, scales to target height (or width), grounds feet at y = 0 and parents it under holder.
func _attach_model(holder: Node3D, id: String, target: float, by_width: bool, rot_z: float) -> Dictionary:
	var out: Dictionary = {"model": null, "anim": null}
	var node: Node3D = _load_glb(id)
	if node == null:
		return out
	var wrap := Node3D.new()
	wrap.add_child(node)
	node.rotation.z = rot_z
	var acc: Array = []
	_collect_aabb(node, Transform3D.IDENTITY, acc)
	var have: bool = not acc.is_empty()
	var mn := Vector3.ZERO
	var mx := Vector3.ZERO
	if have:
		var bb: AABB = acc[0]
		mn = bb.position
		mx = bb.position + bb.size
	if have:
		var size: Vector3 = mx - mn
		var ref: float = maxf(size.x if by_width else size.y, 0.01)
		var sc: float = target / ref
		wrap.scale = Vector3.ONE * sc
		var ctr: Vector3 = (mn + mx) * 0.5
		node.position = Vector3(-ctr.x, -mn.y, -ctr.z)
	holder.add_child(wrap)
	_mark_visuals_grounding(wrap)
	wrap.set_meta("allow_float", true)
	wrap.set_meta("allow_buried", true)
	wrap.set_meta("wishsmith_entity", true)
	out["model"] = wrap
	out["anim"] = _find_anim_player(node)
	return out

func _play_anim(ap: AnimationPlayer, names: Array, loop: bool) -> String:
	if ap == null:
		return ""
	for want in names:
		var w: String = str(want).to_lower()
		for a in ap.get_animation_list():
			var an: String = str(a)
			if an.to_lower().find(w) >= 0:
				var anim: Animation = ap.get_animation(an)
				if anim != null and loop:
					anim.loop_mode = Animation.LOOP_LINEAR
				if ap.current_animation != an:
					ap.play(an, 0.15)
				return an
	return ""

# ---------------- characters ----------------
func _make_player(i: int) -> Pl:
	var p := Pl.new()
	p.i = i
	p.body = CharacterBody3D.new()
	p.body.collision_layer = 2
	p.body.collision_mask = 1
	p.body.axis_lock_linear_z = true
	p.body.motion_mode = CharacterBody3D.MOTION_MODE_GROUNDED
	p.body.floor_max_angle = deg_to_rad(50.0)
	var cap := CapsuleShape3D.new()
	cap.radius = HW
	cap.height = HH * 2.0
	_add_shape(p.body, cap)
	add_child(p.body)
	p.vis = Node3D.new()
	add_child(p.vis)
	p.inner = Node3D.new()
	p.vis.add_child(p.inner)
	var col: Color = Color("#38bdf8") if i == 0 else Color("#fb923c")
	p.fallback = _critter(col)
	p.inner.add_child(p.fallback)
	var id: String = "anim_hero_adventurer" if i == 0 else "anim_hero_racer"
	var res: Dictionary = _attach_model(p.inner, id, 1.9, false, 0.0)
	if res["model"] != null:
		p.model = res["model"]
		p.fallback.visible = false
		p.anim = res["anim"]
	p.tag = Label3D.new()
	p.tag.text = "P1" if i == 0 else "P2 AI"
	p.tag.font_size = 64
	p.tag.pixel_size = 0.012
	p.tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	p.tag.no_depth_test = true
	p.tag.modulate = col
	p.tag.outline_size = 14
	add_child(p.tag)
	return p

func _critter(col: Color) -> Node3D:
	var g := Node3D.new()
	var body := MeshInstance3D.new()
	var cm := CapsuleMesh.new()
	cm.radius = 0.34
	cm.height = 1.25
	body.mesh = cm
	body.material_override = _mat(col, 0.55)
	body.position = Vector3(0, 0.62, 0)
	g.add_child(body)
	var head := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.32
	sm.height = 0.64
	head.mesh = sm
	head.material_override = _mat(col, 0.55)
	head.position = Vector3(0, 1.2, 0)
	g.add_child(head)
	for s in [-1.0, 1.0]:
		var e := MeshInstance3D.new()
		var es := SphereMesh.new()
		es.radius = 0.09
		es.height = 0.18
		e.mesh = es
		e.material_override = _mat(Color.WHITE, 0.3)
		e.position = Vector3(s * 0.13, 1.24, 0.28)
		g.add_child(e)
	return g

# ---------------- run / stage loading ----------------
func _reset_run() -> void:
	score = 0
	combo = 0
	combo_t = 0.0
	max_combo = 0
	relays = 0
	deaths = 0
	sim_t = 0.0
	_load_stage(0)

func _seg_array(v: Variant, def: Array) -> Array:
	var out: Array = []
	var src: Array = def
	if v is Array:
		src = v
	for q in src:
		var qa: Array = q
		out.append([float(qa[0]), float(qa[1])])
	return out

func _lane_of_str(s: Variant, def: int) -> int:
	if str(s) == "F":
		return 0
	if str(s) == "C":
		return 1
	return def

func _load_stage(idx: int) -> void:
	stage_idx = idx
	st = stages[idx] as Dictionary
	phase = "play"
	phase_t = 0.0
	stage_t = 0.0
	exit_t = 0.0
	stage_score0 = score
	lives = int(pf("lives", 4.0))
	seg_floor = _seg_array(st.get("floor", null), [[0.0, W]])
	seg_ceil = _seg_array(st.get("ceil", null), [[0.0, W]])
	exit_x = float(st.get("exit", 23.2))
	lasers = []
	for lv in (st.get("lasers", []) as Array):
		var ld: Dictionary = lv
		var l := Laser.new()
		l.x = float(ld["x"])
		l.lane = _lane_of_str(ld["lane"], 0)
		l.h = float(ld.get("h", 3.6))
		l.low = l.h < 1.8
		lasers.append(l)
	springs = []
	for sv in (st.get("springs", []) as Array):
		var sd: Dictionary = sv
		var s := Spring.new()
		s.x = float(sd["x"])
		s.lane = _lane_of_str(sd["lane"], 0)
		springs.append(s)
	pads = []
	links = []
	var k: int = 0
	for lv in (st.get("links", []) as Array):
		var ld: Dictionary = lv
		var L := Link.new()
		L.id = str(ld["id"])
		L.k = k
		L.kind = str(ld["kind"])
		L.starter = int(ld.get("starter", 1))
		if L.kind == "gate":
			L.gx = float(ld["x"])
			L.x0 = L.gx - 0.45
			L.x1 = L.gx + 0.45
		else:
			L.lane = _lane_of_str(ld["lane"], 0)
			L.x0 = float(ld["x0"])
			L.x1 = float(ld["x1"])
			L.gx = (L.x0 + L.x1) * 0.5
		var ad: Dictionary = ld["a"]
		var bd: Dictionary = ld["b"]
		var pa := Pad.new()
		pa.x = float(ad["x"])
		pa.lane = _lane_of_str(ad["lane"], 0)
		pa.link = k
		pa.role = "A"
		pa.idx = pads.size()
		pads.append(pa)
		var pb := Pad.new()
		pb.x = float(bd["x"])
		pb.lane = _lane_of_str(bd["lane"], 0)
		pb.link = k
		pb.role = "B"
		pb.idx = pads.size()
		pads.append(pb)
		L.a = pa
		L.b = pb
		links.append(L)
		k += 1
	coins = []
	for cv in (st.get("coins", []) as Array):
		var ca: Array = cv
		var c := Pick.new()
		c.x = float(ca[0])
		var ls: String = str(ca[1])
		if ls == "F":
			c.lane = 0
			c.y = 0.95
		elif ls == "C":
			c.lane = 1
			c.y = H - 0.95
		else:
			c.lane = -1
			c.y = float(ca[1])
		coins.append(c)
	chest = null
	if st.has("chest"):
		var cha: Array = st["chest"]
		var ch := Pick.new()
		ch.kind = "chest"
		ch.x = float(cha[0])
		var cls: String = str(cha[1])
		if cls == "F":
			ch.lane = 0
			ch.y = 0.75
		elif cls == "C":
			ch.lane = 1
			ch.y = H - 0.75
		else:
			ch.lane = -1
			ch.y = float(cha[1])
		chest = ch
	_build_level()
	var spawn: Array = st["spawn"]
	for n in range(2):
		var p: Pl = pl[n]
		var sp: Array = spawn[n]
		p.spawn_x = float(sp[0])
		p.spawn_g = int(sp[1])
		p.x = p.spawn_x
		p.g = p.spawn_g
		p.cy = HH if p.g == 1 else H - HH
		p.vx = 0.0
		p.vy = 0.0
		p.grounded = true
		p.coyote = 0.0
		p.flip_buf = 0.0
		p.dead = false
		p.dead_t = 0.0
		p.invuln = 0.6
		p.spring_cd = 0.0
		p.pressing = -1
		p.in_exit = false
		p.safe = []
		p.safe_t = 0.0
		p.facing = 1
		p.body.up_direction = Vector3(0, float(p.g), 0)
		p.body.velocity = Vector3.ZERO
		p.body.position = Vector3(p.x, p.cy, 0.0)
		p.rot_x = 0.0 if p.g == 1 else PI
		var a: AiS = ai[n]
		a.wait = 0.0
		a.spring_dir = 0
		a.t = 0.0
		a.ax = 0.0
	_ev("stage_start", {"stage": idx})

func _gaps(segs: Array) -> Array:
	var out: Array = []
	var cur: float = 0.0
	var sorted: Array = segs.duplicate()
	sorted.sort_custom(func(a, b): return a[0] < b[0])
	for s in sorted:
		if float(s[0]) > cur + 0.01:
			out.append([cur, float(s[0])])
		cur = maxf(cur, float(s[1]))
	if cur < W - 0.01:
		out.append([cur, W])
	return out

func _static_box(parent: Node, size: Vector3, pos: Vector3) -> StaticBody3D:
	var sb := StaticBody3D.new()
	sb.position = pos
	sb.collision_layer = 1
	sb.collision_mask = 0
	var bs := BoxShape3D.new()
	bs.size = size
	_add_shape(sb, bs)
	parent.add_child(sb)
	return sb

func _build_level() -> void:
	if level_root != null:
		remove_child(level_root)
		level_root.queue_free()
	level_root = Node3D.new()
	add_child(level_root)
	var wood := _mat(_color(GROUND_HEX, Color("#9a5b2b")), 0.9)
	var ceil_wood := _mat(_color(GROUND_HEX, Color("#9a5b2b")).darkened(0.15), 0.9)
	var trim := _mat(_color(ACCENT_HEX, Color("#f43f5e")), 0.6)
	var hazard := _mat(Color("#facc15"), 0.6)
	var dark := _mat(Color("#0a0503"), 1.0)
	# end walls
	_static_box(level_root, Vector3(1.0, H + 6.0, 4.0), Vector3(-0.5, H * 0.5, 0.0))
	_static_box(level_root, Vector3(1.0, H + 6.0, 4.0), Vector3(W + 0.5, H * 0.5, 0.0))
	for lane in range(2):
		var segs: Array = seg_floor if lane == 0 else seg_ceil
		for s in segs:
			var x0: float = float(s[0])
			var x1: float = float(s[1])
			var w: float = x1 - x0
			var cy: float = -0.75 if lane == 0 else H + 0.75
			var sb := _static_box(level_root, Vector3(w, 1.5, 3.2), Vector3((x0 + x1) * 0.5, cy, 0.0))
			_box_mesh(sb, Vector3(w, 1.5, 3.2), Vector3.ZERO, wood if lane == 0 else ceil_wood)
			_box_mesh(level_root, Vector3(w, 0.14, 0.5), Vector3((x0 + x1) * 0.5, 0.0 if lane == 0 else H, 1.45), trim)
		for gp in _gaps(segs):
			var g0: float = float(gp[0])
			var g1: float = float(gp[1])
			var cyg: float = -0.75 if lane == 0 else H + 0.75
			_box_mesh(level_root, Vector3(g1 - g0, 1.5, 0.3), Vector3((g0 + g1) * 0.5, cyg, -1.5), dark)
			_box_mesh(level_root, Vector3(0.1, 1.5, 3.22), Vector3(g0 + 0.05, cyg, 0.0), hazard)
			_box_mesh(level_root, Vector3(0.1, 1.5, 3.22), Vector3(g1 - 0.05, cyg, 0.0), hazard)
	# exit markers
	var exit_mat := _mat(Color("#86efac"), 0.4, 1.4)
	for lane in range(2):
		var ey: float = 0.03 if lane == 0 else H - 0.03
		_box_mesh(level_root, Vector3(W - exit_x, 0.05, 1.6), Vector3((exit_x + W) * 0.5, ey, 1.2), exit_mat)
		var holder := Node3D.new()
		holder.position = Vector3(W - 1.7, 0.0 if lane == 0 else H, -0.4 if lane == 0 else 0.4)
		if lane == 1:
			holder.rotation.x = PI
		level_root.add_child(holder)
		var pole := _box_mesh(holder, Vector3(0.12, 3.0, 0.12), Vector3(0, 1.5, 0), _mat(Color("#f1f5f9")))
		var flag := _box_mesh(holder, Vector3(1.0, 0.65, 0.05), Vector3(0.55, 2.6, 0), _mat(Color("#facc15"), 0.5, 0.6))
		var res: Dictionary = _attach_model(holder, "plat_goal_flagpole", 3.4, false, PI / 2.0)
		if res["model"] != null:
			pole.visible = false
			flag.visible = false
	var arch_holder := Node3D.new()
	arch_holder.position = Vector3(W - 2.3, 0.0, -2.3)
	level_root.add_child(arch_holder)
	_attach_model(arch_holder, "party_balloon_arch", 4.8, false, -PI / 2.0)
	# lasers
	for lv in lasers:
		var l: Laser = lv
		var g := Node3D.new()
		g.position = Vector3(l.x, 0.0 if l.lane == 0 else H, 0.0)
		if l.lane == 1:
			g.rotation.x = PI
		level_root.add_child(g)
		var col: Color = Color("#fbbf24") if l.low else Color("#ff3b5c")
		_box_mesh(g, Vector3(0.62, 0.42, 0.7), Vector3(0, 0.21, 0), _mat(Color("#334155"), 0.4))
		var beam := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.07
		cm.bottom_radius = 0.07
		cm.height = l.h
		beam.mesh = cm
		beam.material_override = _mat(col, 0.3, 3.0)
		beam.position = Vector3(0, l.h * 0.5, 0)
		g.add_child(beam)
		var node := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.2
		sm.height = 0.4
		node.mesh = sm
		node.material_override = _mat(col, 0.3, 3.0)
		node.position = Vector3(0, l.h, 0)
		g.add_child(node)
		l.node = g
	# links: gates / bridges / pads
	var pal: Array = [Color("#22d3ee"), Color("#f472b6"), Color("#a3e635")]
	for lv in links:
		var L: Link = lv
		var col: Color = pal[L.k % pal.size()]
		if L.kind == "gate":
			var sb := _static_box(level_root, Vector3(0.3, H + 2.0, 3.0), Vector3(L.gx, H * 0.5, 0.0))
			L.wall_shape = sb.get_child(0) as CollisionShape3D
			for lane in range(2):
				_box_mesh(level_root, Vector3(0.6, 0.55, 0.9), Vector3(L.gx, 0.28 if lane == 0 else H - 0.28, 0.0), _mat(col, 0.4, 0.6))
			var fm := _mat(Color("#ff3355"), 0.3, 2.2)
			fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			fm.albedo_color = Color(1.0, 0.2, 0.33, 0.55)
			L.field = _box_mesh(level_root, Vector3(0.16, H - 1.1, 1.1), Vector3(L.gx, H * 0.5, 0.0), fm)
		else:
			var w: float = L.x1 - L.x0
			var by: float = -0.11 if L.lane == 0 else H + 0.11
			var holder := Node3D.new()
			holder.position = Vector3(L.x0, 0.0, 0.0)
			level_root.add_child(holder)
			var bsb := StaticBody3D.new()
			bsb.collision_layer = 1
			bsb.collision_mask = 0
			var bs := BoxShape3D.new()
			bs.size = Vector3(w, 0.22, 3.0)
			L.bridge_shape = _add_shape(bsb, bs)
			bsb.position = Vector3(w * 0.5, by, 0.0)
			_box_mesh(bsb, Vector3(w, 0.22, 2.0), Vector3.ZERO, _mat(Color("#fde047"), 0.4, 0.8))
			holder.add_child(bsb)
			L.bridge_node = holder
		for pd in [L.a, L.b]:
			var pad: Pad = pd
			var g := Node3D.new()
			g.position = Vector3(pad.x, 0.0 if pad.lane == 0 else H, 0.0)
			if pad.lane == 1:
				g.rotation.x = PI
			level_root.add_child(g)
			_box_mesh(g, Vector3(1.7, 0.16, 1.7), Vector3(0, 0.08, 0), _mat(Color("#1f2937"), 0.5))
			pad.plate = _box_mesh(g, Vector3(1.4, 0.16, 1.4), Vector3(0, 0.2, 0), _mat(col, 0.3, 0.5))
			var bm := MeshInstance3D.new()
			var cyl := CylinderMesh.new()
			cyl.top_radius = 0.62
			cyl.bottom_radius = 0.62
			cyl.height = 3.2
			bm.mesh = cyl
			var bmat := _mat(col, 0.3, 1.5)
			bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			bmat.albedo_color = Color(col.r, col.g, col.b, 0.0)
			bm.material_override = bmat
			bm.position = Vector3(0, 1.7, 0)
			g.add_child(bm)
			pad.beam = bm
			pad.node = g
	# springs
	for sv in springs:
		var s: Spring = sv
		var g := Node3D.new()
		g.position = Vector3(s.x, 0.0 if s.lane == 0 else H, 0.0)
		if s.lane == 1:
			g.rotation.x = PI
		level_root.add_child(g)
		var coil := _box_mesh(g, Vector3(0.7, 0.45, 0.7), Vector3(0, 0.3, 0), _mat(Color("#ef4444"), 0.4))
		var disc := _box_mesh(g, Vector3(1.2, 0.12, 1.2), Vector3(0, 0.6, 0), _mat(Color("#facc15"), 0.4))
		var res: Dictionary = _attach_model(g, "anim_plat_spring_bounce", 1.25, true, 0.0)
		if res["model"] != null:
			coil.visible = false
			disc.visible = false
			s.anim = res["anim"]
			_play_anim(s.anim, ["idle"], true)
		s.node = g
	# pickups
	var all_picks: Array = coins.duplicate()
	if chest != null:
		all_picks.append(chest)
	for pv in all_picks:
		var c: Pick = pv
		var g := Node3D.new()
		g.position = Vector3(c.x, c.y, 0.0)
		level_root.add_child(g)
		var is_chest: bool = c.kind == "chest"
		if is_chest and c.lane >= 0:
			g.position.y = 0.0 if c.lane == 0 else H
			if c.lane == 1:
				g.rotation.x = PI
		var fb := MeshInstance3D.new()
		if is_chest:
			var bm := BoxMesh.new()
			bm.size = Vector3(1.0, 0.8, 0.7)
			fb.mesh = bm
			fb.position = Vector3(0, 0.4, 0)
			fb.material_override = _mat(Color("#92400e"), 0.6)
		else:
			var cm := CylinderMesh.new()
			cm.top_radius = 0.34
			cm.bottom_radius = 0.34
			cm.height = 0.09
			fb.mesh = cm
			fb.rotation.x = PI / 2.0
			fb.material_override = _mat(Color("#facc15"), 0.3, 1.0)
		g.add_child(fb)
		var res: Dictionary = _attach_model(g, "anim_party_treasure_chest" if is_chest else "plat_star_coin", 1.0 if is_chest else 0.8, false, 0.0)
		if res["model"] != null:
			fb.visible = false
			c.anim = res["anim"]
		c.node = g
		c.base_y = g.position.y

# ---------------- events (juice) ----------------
func _burst(pos: Vector3, col: Color, n: int, speed: float, life: float) -> void:
	var cp := CPUParticles3D.new()
	cp.one_shot = true
	cp.amount = n
	cp.lifetime = life
	cp.explosiveness = 1.0
	cp.direction = Vector3(0, 1, 0)
	cp.spread = 180.0
	cp.initial_velocity_min = speed * 0.4
	cp.initial_velocity_max = speed
	cp.gravity = Vector3(0, -6.0, 0)
	var sm := SphereMesh.new()
	sm.radius = 0.07
	sm.height = 0.14
	cp.mesh = sm
	cp.material_override = _mat(col, 0.3, 2.0)
	cp.position = pos
	add_child(cp)
	cp.emitting = true
	get_tree().create_timer(life + 0.2).timeout.connect(cp.queue_free)

func _confetti(n: int, x: float, y: float) -> void:
	var cols: Array = [Color("#facc15"), Color("#f472b6"), Color("#22d3ee"), Color("#a3e635"), Color("#fb923c")]
	for c in cols:
		var cp := CPUParticles3D.new()
		cp.one_shot = true
		cp.amount = maxi(4, int(float(n) / 5.0))
		cp.lifetime = 3.2
		cp.explosiveness = 0.9
		cp.direction = Vector3(0, 1, 0)
		cp.spread = 70.0
		cp.initial_velocity_min = 5.0
		cp.initial_velocity_max = 12.0
		cp.gravity = Vector3(0, -9.0, 0)
		cp.angular_velocity_min = -300.0
		cp.angular_velocity_max = 300.0
		var qm := QuadMesh.new()
		qm.size = Vector2(0.22, 0.34)
		cp.mesh = qm
		var m := _mat(c, 0.5, 1.2)
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		cp.material_override = m
		cp.position = Vector3(x, y, 0.5)
		add_child(cp)
		cp.emitting = true
		get_tree().create_timer(3.6).timeout.connect(cp.queue_free)

func _sfx(kind: String) -> void:
	if sfx:
		sfx.play_sfx(kind)

func _bark(clip: String) -> void:
	var now: float = Time.get_ticks_msec() / 1000.0
	if now - float(bark_last.get(clip, -99.0)) < 3.0 or now - bark_any < 1.4:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_last[clip] = now
	bark_any = now
	bark_player.stream = stream
	bark_player.play()

func _ev(n: String, d: Dictionary) -> void:
	match n:
		"stage_start":
			_show_banner("STAGE %d\n%s" % [stage_idx + 1, str(st.get("name", ""))], 2.3, Color("#fde047"))
			if stage_idx == 0:
				_bark("guide_coop_join")
		"flip":
			_sfx("jump")
			shake = maxf(shake, 0.05)
			var p: Pl = pl[int(d["i"])]
			p.sy = 1.35
			p.sx = 0.8
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.4), Color("#38bdf8") if int(d["i"]) == 0 else Color("#fb923c"), 14, 4.0, 0.45)
		"land":
			var p2: Pl = pl[int(d["i"])]
			var imp: float = minf(1.0, float(d["impact"]) / 20.0)
			p2.sy = 0.78 - imp * 0.1
			p2.sx = 1.22 + imp * 0.1
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.4), Color("#e7d3b0"), 8, 2.4, 0.4)
			if float(d["impact"]) > 7.0:
				_sfx("putt")
				shake = maxf(shake, 0.04 + imp * 0.12)
		"spring":
			_sfx("stomp")
			shake = maxf(shake, 0.12)
			for sv in springs:
				var s: Spring = sv
				if absf(s.x - float(d["x"])) < 0.2 and s.anim != null:
					_play_anim(s.anim, ["activate"], false)
			_burst(Vector3(float(d["x"]), 0.6 if int(d["g"]) == 1 else H - 0.6, 0.5), Color("#fde047"), 18, 5.0, 0.5)
			if first_spring:
				first_spring = false
				_bark("race_boost")
		"coin":
			_sfx("coin")
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.6), Color("#fde047"), 12, 3.4, 0.5)
			_popup(float(d["x"]), float(d["y"]) + 0.9, "+%d" % (int(pf("coin_value", 100.0)) * int(d["combo"])), Color("#f472b6") if int(d["combo"]) >= 4 else Color("#fde047"))
			if int(d["combo"]) == int(pf("combo_max", 8.0)):
				_bark("golf_nice_putt")
		"chest":
			_sfx("victory")
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.6), Color("#facc15"), 32, 6.0, 0.8)
			_popup(float(d["x"]), float(d["y"]) + 1.2, "TREASURE +%d" % int(pf("chest_value", 500.0)), Color("#fb923c"))
			if chest != null and chest.anim != null:
				_play_anim(chest.anim, ["activate"], false)
		"link_open":
			_sfx("bank")
			shake = maxf(shake, 0.06)
		"link_close":
			_sfx("bump")
		"cross":
			_popup(float(d["x"]), 5.4, "+%d" % int(pf("relay_value", 400.0) / 4.0), Color("#67e8f9"))
		"relay":
			_sfx("victory")
			_popup(float(d["x"]), 4.3, "RELAY! +%d" % int(pf("relay_value", 400.0)), Color("#f0abfc"))
			_confetti(40, float(d["x"]), 4.0)
			shake = maxf(shake, 0.14)
			var lk: Link = links[int(d["k"])]
			_bark("guide_fetch" if lk.kind == "bridge" else "guide_follow")
		"bump":
			_sfx("bump")
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.8), Color("#ff6b81"), 8, 3.0, 0.3)
		"death":
			_sfx("bump")
			shake = maxf(shake, 0.35)
			var dy: float = clampf(float(d["y"]), -1.0, H + 1.0)
			_burst(Vector3(float(d["x"]), dy, 0.4), Color("#ff4d6d") if str(d["why"]) == "zap" else Color("#fbbf24"), 36, 7.0, 0.8)
			_popup(float(d["x"]), clampf(float(d["y"]), 1.5, H - 1.5), "ZAP!" if str(d["why"]) == "zap" else "OOPS!", Color("#fb7185"))
			_bark("race_bump")
		"respawn":
			_sfx("coin")
			_burst(Vector3(float(d["x"]), 0.8 if int(d["g"]) == 1 else H - 0.8, 0.4), Color("#86efac"), 20, 3.5, 0.6)
		"stage_clear":
			_sfx("victory")
			_confetti(120, W * 0.5, 4.0)
			shake = maxf(shake, 0.2)
			_show_banner(("BARN SAVED!" if bool(d["last"]) else "STAGE CLEAR!") + "\n+%d" % int(d["gain"]), 3.0, Color("#86efac"))
			_bark("guide_party_win" if bool(d["last"]) else "guide_celebrate")
		"finale":
			_sfx("victory")
			_confetti(220, W * 0.5, 5.0)
			_show_banner("YOU DID IT!\nFinal score %d - press R" % score, 60.0, Color("#fde047"))
			_bark("guide_party_win")
		"retry":
			_show_banner("OUT OF LIVES\nRetrying the stage...", 2.0, Color("#fb7185"))

# ---------------- geometry helpers ----------------
func _solid_point(lane: int, x: float) -> bool:
	var segs: Array = seg_floor if lane == 0 else seg_ceil
	for s in segs:
		if x >= float(s[0]) and x <= float(s[1]):
			return true
	for lv in links:
		var L: Link = lv
		if L.kind == "bridge" and L.lane == lane and L.open and x >= L.x0 and x <= L.x1:
			return true
	return false

func _fully_solid(lane: int, a: float, b: float) -> bool:
	return _solid_point(lane, a) and _solid_point(lane, (a + b) * 0.5) and _solid_point(lane, b)

func _near_hazard(lane: int, x: float) -> bool:
	for lv in lasers:
		var l: Laser = lv
		if l.lane == lane and absf(l.x - x) < 1.4:
			return true
	for sv in springs:
		var s: Spring = sv
		if s.lane == lane and absf(s.x - x) < 1.0:
			return true
	for lv in links:
		var L: Link = lv
		if L.kind == "gate" and absf(L.gx - x) < 1.2:
			return true
	return false

# ---------------- player logic ----------------
func _die(p: Pl, why: String) -> void:
	if p.dead or p.invuln > 0.0:
		return
	p.dead = true
	p.dead_t = pf("respawn_delay", 0.9)
	deaths += 1
	combo = 0
	combo_t = 0.0
	lives -= 1
	_ev("death", {"i": p.i, "why": why, "x": p.x, "y": p.cy})
	if lives <= 0 and phase == "play":
		phase = "retry"
		phase_t = 0.0
		_ev("retry", {})

func _respawn(p: Pl) -> void:
	var rx: float = p.spawn_x
	var rg: int = p.spawn_g
	if p.safe.size() > 0:
		var rec: Vector2 = p.safe[maxi(0, p.safe.size() - 4)]
		rx = rec.x
		rg = int(rec.y)
	p.x = rx
	p.g = rg
	p.cy = HH if rg == 1 else H - HH
	p.vx = 0.0
	p.vy = 0.0
	p.grounded = true
	p.dead = false
	p.invuln = pf("invuln", 1.2)
	p.coyote = 0.0
	p.flip_buf = 0.0
	p.spring_cd = 0.3
	p.body.up_direction = Vector3(0, float(p.g), 0)
	p.body.velocity = Vector3.ZERO
	p.body.position = Vector3(p.x, p.cy, 0.0)
	if p.safe.size() > 3:
		p.safe = p.safe.slice(0, p.safe.size() - 3)
	else:
		p.safe = []
	_ev("respawn", {"i": p.i, "x": p.x, "g": p.g})

func _update_player(p: Pl, ax_in: float, flip_in: bool, dt: float) -> void:
	if p.dead:
		p.dead_t -= dt
		if p.dead_t <= 0.0:
			_respawn(p)
		return
	var playing: bool = phase == "play"
	var ax: float = clampf(ax_in, -1.0, 1.0) if playing else 0.0
	p.invuln = maxf(0.0, p.invuln - dt)
	p.spring_cd = maxf(0.0, p.spring_cd - dt)
	p.coyote = pf("coyote", 0.1) if p.grounded else maxf(0.0, p.coyote - dt)
	p.flip_buf = maxf(0.0, p.flip_buf - dt)
	if flip_in and playing:
		p.flip_buf = pf("flip_buffer", 0.14)
	if p.flip_buf > 0.0 and (p.grounded or p.coyote > 0.0):
		p.g = -p.g
		p.grounded = false
		p.coyote = 0.0
		p.flip_buf = 0.0
		p.vy = -float(p.g) * pf("flip_kick", 3.0)
		p.body.up_direction = Vector3(0, float(p.g), 0)
		_ev("flip", {"i": p.i, "x": p.x, "y": p.cy, "g": p.g})
	var acc: float = pf("accel", 48.0) if p.grounded else pf("air_accel", 26.0)
	var speed: float = pf("speed", 6.0)
	p.vx += clampf(ax * speed - p.vx, -acc * dt, acc * dt)
	if ax != 0.0:
		p.facing = 1 if ax > 0.0 else -1
	var lane: int = 0 if p.g == 1 else 1
	# gravity along -g
	if p.grounded:
		p.vy = -float(p.g) * 2.0
	else:
		p.vy -= float(p.g) * pf("gravity", 38.0) * dt
	p.body.velocity = Vector3(p.vx, p.vy, 0.0)
	p.body.move_and_slide()
	p.x = p.body.position.x
	p.cy = p.body.position.y
	p.vx = p.body.velocity.x
	var was_grounded: bool = p.grounded
	p.grounded = p.body.is_on_floor()
	if p.grounded:
		var imp: float = absf(p.vy)
		p.vy = 0.0
		if not was_grounded:
			_ev("land", {"i": p.i, "x": p.x, "y": 0.0 if p.g == 1 else H, "g": p.g, "impact": imp})
	else:
		p.vy = p.body.velocity.y
	if p.cy < -3.6 or p.cy > H + 3.6:
		_die(p, "fall")
	# springs
	if p.grounded and p.spring_cd <= 0.0:
		for sv in springs:
			var sp: Spring = sv
			if sp.lane == lane and absf(p.x - sp.x) < 0.55:
				p.vy = float(p.g) * pf("spring_v", 14.0)
				p.grounded = false
				p.spring_cd = 0.35
				p.coyote = 0.0
				sp.pulse = 1.0
				_ev("spring", {"i": p.i, "x": sp.x, "g": p.g})
	# lasers
	if not p.dead:
		for lv in lasers:
			var ls: Laser = lv
			var y0: float = 0.0 if ls.lane == 0 else H - ls.h
			var y1: float = ls.h if ls.lane == 0 else H
			if absf(p.x - ls.x) < 0.12 + HW - 0.05 and p.cy + HH > y0 and p.cy - HH < y1:
				ls.flash = 1.0
				_die(p, "zap")
				break
	# pads
	p.pressing = -1
	if p.grounded and not p.dead:
		for pdv in pads:
			var pd: Pad = pdv
			if pd.lane == lane and absf(p.x - pd.x) < pf("pad_radius", 0.7):
				p.pressing = pd.idx
				break
	# safe records
	if p.grounded and not p.dead:
		p.safe_t -= dt
		if p.safe_t <= 0.0:
			p.safe_t = 0.3
			if not _near_hazard(lane, p.x) and _fully_solid(lane, p.x - 0.5, p.x + 0.5):
				p.safe.append(Vector2(p.x, float(p.g)))
				if p.safe.size() > 12:
					p.safe.pop_front()
	p.in_exit = p.grounded and not p.dead and p.x >= exit_x
	if p.dead:
		p.body.velocity = Vector3.ZERO

func _add_score(v: int, _why: String) -> void:
	score += v

func _collect(p: Pl) -> void:
	var list: Array = coins.duplicate()
	if chest != null:
		list.append(chest)
	for cv in list:
		var c: Pick = cv
		if c.taken:
			continue
		if absf(p.x - c.x) < 0.75 and absf(p.cy - c.y) < 1.15:
			c.taken = true
			if c.node != null:
				c.node.visible = false
			if c.kind == "chest":
				_add_score(int(pf("chest_value", 500.0)), "chest")
				_ev("chest", {"i": p.i, "x": c.x, "y": c.y})
			else:
				combo = mini(int(pf("combo_max", 8.0)), combo + 1)
				combo_t = pf("combo_window", 3.0)
				max_combo = maxi(max_combo, combo)
				_add_score(int(pf("coin_value", 100.0)) * combo, "coin")
				_ev("coin", {"i": p.i, "x": c.x, "y": c.y, "combo": combo})

# ---------------- main physics step ----------------
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 1.0 / 20.0)
	if stages.is_empty():
		return
	sim_t += dt
	phase_t += dt
	var playing: bool = phase == "play"
	if playing:
		stage_t += dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	# links
	for pdv in pads:
		var pd0: Pad = pdv
		pd0.pressed = false
	for n in range(2):
		var pr: int = (pl[n] as Pl).pressing
		if pr >= 0:
			(pads[pr] as Pad).pressed = true
	for lv in links:
		var L: Link = lv
		var was: bool = L.open
		if L.a.pressed or L.b.pressed:
			L.hold_t = pf("pad_grace", 0.35)
		else:
			L.hold_t = maxf(0.0, L.hold_t - dt)
		L.open = L.hold_t > 0.0
		L.open_amt += ((1.0 if L.open else 0.0) - L.open_amt) * minf(1.0, dt * 10.0)
		L.a.glow += ((1.0 if L.a.pressed else 0.0) - L.a.glow) * minf(1.0, dt * 14.0)
		L.b.glow += ((1.0 if L.b.pressed else 0.0) - L.b.glow) * minf(1.0, dt * 14.0)
		if L.kind == "gate" and L.wall_shape != null:
			L.wall_shape.disabled = L.open
		if L.kind == "bridge" and L.bridge_shape != null:
			L.bridge_shape.disabled = not L.open
		if L.open and not was:
			_ev("link_open", {"k": L.k, "kind": L.kind, "x": L.gx})
		if not L.open and was:
			_ev("link_close", {"k": L.k, "kind": L.kind, "x": L.gx})
	for sv in springs:
		var s: Spring = sv
		s.pulse = maxf(0.0, s.pulse - dt * 3.0)
	for lv in lasers:
		var l: Laser = lv
		l.flash = maxf(0.0, l.flash - dt * 4.0)
	# inputs
	var inp: Array = _gather_input(dt)
	for i in range(2):
		var cmd: Array = inp[i]
		_update_player(pl[i], float(cmd[0]), bool(cmd[1]), dt)
	if playing:
		for j in range(2):
			if not (pl[j] as Pl).dead:
				_collect(pl[j])
		for q in range(links.size()):
			var LK: Link = links[q]
			for m in range(2):
				var pm: Pl = pl[m]
				if not bool(LK.passed[m]) and not pm.dead and pm.x > LK.x1 + 0.05 and pm.cy > -2.0 and pm.cy < H + 2.0:
					LK.passed[m] = true
					if LK.open:
						_add_score(int(pf("relay_value", 400.0) / 4.0), "cross")
						_ev("cross", {"i": m, "k": q, "x": LK.gx})
			if not LK.done and bool(LK.passed[0]) and bool(LK.passed[1]):
				LK.done = true
				relays += 1
				_add_score(int(pf("relay_value", 400.0)), "relay")
				combo = mini(int(pf("combo_max", 8.0)), combo + 2)
				combo_t = pf("combo_window", 3.0)
				max_combo = maxi(max_combo, combo)
				_ev("relay", {"k": q, "x": LK.gx})
		if (pl[0] as Pl).in_exit and (pl[1] as Pl).in_exit:
			exit_t += dt
		else:
			exit_t = 0.0
		if exit_t >= pf("exit_hold", 0.5):
			var par: float = float(st.get("par", 60))
			var tb: int = maxi(0, int(round((par - stage_t) * pf("time_bonus_per_s", 10.0))))
			var lb: int = maxi(0, lives) * int(pf("life_bonus", 100.0))
			var gain: int = int(pf("clear_value", 1000.0)) + tb + lb
			last_clear_tb = tb
			_add_score(gain, "clear")
			phase = "clear"
			phase_t = 0.0
			_ev("stage_clear", {"stage": stage_idx, "gain": gain, "last": stage_idx >= stages.size() - 1})
			if debug_ai_both:
				print("SELFTEST stage_clear ", stage_idx + 1, " time=", snappedf(stage_t, 0.1), " deaths=", deaths, " score=", score)
	elif phase == "clear":
		var last_stage: bool = stage_idx >= stages.size() - 1
		if last_stage:
			if phase_t > 2.4:
				phase = "finale"
				phase_t = 0.0
				_ev("finale", {"score": score})
				if debug_ai_both:
					print("SELFTEST finale score=", score)
		elif phase_t > 3.0:
			_load_stage(stage_idx + 1)
	elif phase == "retry":
		if phase_t > 2.0:
			score = stage_score0
			combo = 0
			_load_stage(stage_idx)

# ---------------- input ----------------
func _gather_input(dt: float) -> Array:
	var ax0: float = 0.0
	var ax1: float = 0.0
	var fl0: bool = false
	var fl1: bool = false
	# keyboard
	if Input.is_physical_key_pressed(KEY_D):
		ax0 += 1.0
	if Input.is_physical_key_pressed(KEY_A):
		ax0 -= 1.0
	if InputMap.has_action("move_left") and InputMap.has_action("move_right"):
		var bot_ax: float = Input.get_axis("move_left", "move_right")
		if absf(bot_ax) > 0.2 and ax0 == 0.0 and not (Input.is_physical_key_pressed(KEY_LEFT) or Input.is_physical_key_pressed(KEY_RIGHT)):
			ax0 = bot_ax
	if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward") and not Input.is_physical_key_pressed(KEY_W) and not Input.is_physical_key_pressed(KEY_UP):
		ax0 = 1.0
	if Input.is_physical_key_pressed(KEY_RIGHT):
		ax1 += 1.0
	if Input.is_physical_key_pressed(KEY_LEFT):
		ax1 -= 1.0
	var k0: bool = Input.is_physical_key_pressed(KEY_SPACE)
	var k1: bool = Input.is_physical_key_pressed(KEY_ENTER) or Input.is_physical_key_pressed(KEY_KP_ENTER)
	var p0: Pl = pl[0]
	var p1: Pl = pl[1]
	if k0 and not p0.key_prev_flip:
		fl0 = true
	if k1 and not p1.key_prev_flip:
		fl1 = true
	p0.key_prev_flip = k0
	p1.key_prev_flip = k1
	if ax1 != 0.0 or k1:
		human2_seen = true
	# joypads
	var pads_c: Array = Input.get_connected_joypads()
	for idx in range(mini(2, pads_c.size())):
		var jid: int = int(pads_c[idx])
		var jx: float = Input.get_joy_axis(jid, JOY_AXIS_LEFT_X)
		if absf(jx) < 0.2:
			jx = 0.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_LEFT):
			jx = -1.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_RIGHT):
			jx = 1.0
		var a: bool = Input.is_joy_button_pressed(jid, JOY_BUTTON_A)
		if idx == 0:
			if jx != 0.0:
				ax0 = jx
			if a and not bool(pad_prev[0]):
				fl0 = true
			pad_prev[0] = a
		else:
			if jx != 0.0:
				ax1 = jx
				human2_seen = true
			if a and not bool(pad_prev[1]):
				fl1 = true
				human2_seen = true
			pad_prev[1] = a
	if human2_seen and ai_on and not debug_ai_both:
		ai_on = false
	if debug_ai_both:
		var c0: Array = _ai_step(0, dt)
		ax0 = float(c0[0])
		fl0 = bool(c0[1])
	if ai_on or debug_ai_both:
		var c1: Array = _ai_step(1, dt)
		ax1 = float(c1[0])
		fl1 = bool(c1[1])
	return [[ax0, fl0], [ax1, fl1]]

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var ke: InputEventKey = event
		if ke.pressed and not ke.echo:
			if ke.physical_keycode == KEY_R:
				_reset_run()
			elif ke.physical_keycode == KEY_H:
				ai_on = not ai_on
				human2_seen = not ai_on

# ---------------- AI partner (grid planner) ----------------
func _standable(lane: int, ci: int) -> bool:
	if ci < 0 or ci >= NC:
		return false
	var x: float = (float(ci) + 0.5) * CELL
	if not _fully_solid(lane, x - 0.35, x + 0.35):
		return false
	for lv in lasers:
		var l: Laser = lv
		if l.lane == lane and absf(l.x - x) < 1.1:
			return false
	for sv in springs:
		var s: Spring = sv
		if s.lane == lane and absf(s.x - x) < 0.85:
			return false
	for lv in links:
		var L: Link = lv
		if L.kind == "gate" and not L.open and absf(L.gx - x) < 1.0:
			return false
	return true

func _coin_near(lane: int, x: float) -> bool:
	for cv in coins:
		var c: Pick = cv
		if not c.taken and c.lane == lane and absf(c.x - x) < 0.5:
			return true
	return false

func _blocked_between(lane: int, xa: float, xb: float) -> bool:
	var lo: float = minf(xa, xb)
	var hi: float = maxf(xa, xb)
	for lv in lasers:
		var l: Laser = lv
		if l.lane == lane and not l.low and l.x > lo - 0.3 and l.x < hi + 0.3:
			return true
	for lv in links:
		var L: Link = lv
		if L.kind == "gate" and not L.open and L.gx > lo - 0.4 and L.gx < hi + 0.4:
			return true
	return false

func _relax(u: int, v: int, cost: float, kind: String) -> void:
	if dist[u] + cost < dist[v]:
		dist[v] = dist[u] + cost
		prev_n[v] = u
		kind_n[v] = kind

func _dijkstra(start: int) -> void:
	st_ok.resize(NN)
	dist.resize(NN)
	prev_n.resize(NN)
	kind_n.resize(NN)
	done_n.resize(NN)
	for ln in range(2):
		for ci in range(NC):
			st_ok[ln * NC + ci] = 1 if _standable(ln, ci) else 0
	for q in range(NN):
		dist[q] = 1e9
		prev_n[q] = -1
		kind_n[q] = ""
		done_n[q] = 0
	dist[start] = 0.0
	while true:
		var u: int = -1
		var best: float = 1e9
		for w in range(NN):
			if done_n[w] == 0 and dist[w] < best:
				best = dist[w]
				u = w
		if u < 0:
			break
		done_n[u] = 1
		var lane: int = 1 if u >= NC else 0
		var c: int = u - lane * NC
		for d: int in [-1, 1]:
			var c2: int = c + d
			if c2 < 0 or c2 >= NC:
				continue
			if st_ok[lane * NC + c2] == 1:
				_relax(u, lane * NC + c2, 0.45 if _coin_near(lane, (float(c2) + 0.5) * CELL) else 1.0, "walk")
			else:
				var x2: float = (float(c2) + 0.5) * CELL
				for sv in springs:
					var sp: Spring = sv
					if sp.lane != lane or absf(sp.x - x2) >= 0.85:
						continue
					if (sp.x - (float(c) + 0.5) * CELL) * float(d) <= 0.0:
						continue
					var tx: float = sp.x + float(d) * pf("spring_land", 4.2)
					var lc: int = int(floor(tx / CELL))
					var found: int = -1
					for off in range(4):
						if found >= 0:
							break
						if lc + off >= 0 and lc + off < NC and st_ok[lane * NC + lc + off] == 1:
							found = lc + off
						elif lc - off >= 0 and lc - off < NC and st_ok[lane * NC + lc - off] == 1:
							found = lc - off
					if found >= 0 and not _blocked_between(lane, sp.x, (float(found) + 0.5) * CELL):
						_relax(u, lane * NC + found, 3.0, "spring")
		if st_ok[(1 - lane) * NC + c] == 1:
			_relax(u, (1 - lane) * NC + c, 5.0, "flip")

func _pick_goal(gx: float, tol: float, glane: int) -> int:
	var best_n: int = -1
	var best_d: float = 1e9
	for ln in range(2):
		if glane >= 0 and glane != ln:
			continue
		for ci in range(NC):
			var x: float = (float(ci) + 0.5) * CELL
			if absf(x - gx) > tol:
				continue
			var n: int = ln * NC + ci
			var cost: float = dist[n] + absf(x - gx) * 0.3
			if cost < best_d:
				best_d = cost
				best_n = n
	return best_n if best_d < 1e8 else -1

func _goal(x: float, tol: float, lane: int, why: String, hold: bool = false, waiting: bool = false) -> Dictionary:
	return {"x": x, "tol": tol, "lane": lane, "why": why, "hold": hold, "waiting": waiting}

func _ai_goal(i: int) -> Dictionary:
	var me: Pl = pl[i]
	var ot: Pl = pl[1 - i]
	var a: AiS = ai[i]
	for lv in links:
		var L: Link = lv
		var pm: bool = me.x > L.x1 + 0.05
		var po: bool = ot.x > L.x1 + 0.05
		if pm and po:
			continue
		var on_a: bool = me.pressing == L.a.idx
		var other_on_b: bool = ot.pressing == L.b.idx
		var in_band: bool = me.x >= L.x0 and me.x <= L.x1 + 0.05
		if not pm and not po:
			var share_a: bool = on_a and ot.pressing == L.a.idx and L.starter - 1 != i
			if in_band or (L.open and (not on_a or share_a)):
				a.wait = 0.0
				return _goal(L.b.x, 0.36, L.b.lane, "cross")
			if on_a:
				return _goal(L.a.x, 0.36, L.a.lane, "hold_a", true)
			if L.starter - 1 == i or a.wait > 6.0:
				return _goal(L.a.x, 0.36, L.a.lane, "to_a")
			return _goal(L.a.x - 1.8, 0.4, -1, "wait", false, true)
		if pm and not po:
			return _goal(L.b.x, 0.36, L.b.lane, "hold_b", true)
		if on_a:
			if other_on_b:
				return _goal(L.x1 + 1.2, 0.5, -1, "release")
			return _goal(L.a.x, 0.36, L.a.lane, "hold_a2", true)
		if L.open or in_band:
			return _goal(L.x1 + 1.2, 0.5, -1, "cross2")
		return _goal(L.a.x - 1.8, 0.4, -1, "wait2", false, true)
	return _goal(exit_x + 0.9, 0.8, -1, "exit")

func _seek(dx: float, vx: float) -> float:
	var ad: float = absf(dx)
	if ad < 0.04 and absf(vx) < 0.6:
		return 0.0
	var v: float = minf(pf("speed", 6.0), sqrt(2.0 * 14.0 * maxf(0.0, ad - 0.02)))
	var want: float = (1.0 if dx > 0.0 else -1.0) * v
	return clampf((want - vx) / (pf("accel", 48.0) * 0.06), -1.0, 1.0)

func _ai_step(i: int, dt: float) -> Array:
	var me: Pl = pl[i]
	var a: AiS = ai[i]
	a.t -= dt
	if a.t > 0.0:
		return [a.ax, false]
	a.t = 0.04
	if me.dead or phase != "play":
		a.ax = 0.0
		return [0.0, false]
	if not me.grounded:
		a.ax = clampf((a.tx - me.x) * 1.5, -1.0, 1.0) if a.spring_dir != 0 else 0.0
		return [a.ax, false]
	a.spring_dir = 0
	var goal: Dictionary = _ai_goal(i)
	if bool(goal["waiting"]):
		a.wait += 0.04
	elif str(goal["why"]) != "to_a":
		a.wait = maxf(0.0, a.wait - 0.04)
	var lane: int = 0 if me.g == 1 else 1
	var c0: int = clampi(int(floor(me.x / CELL)), 0, NC - 1)
	var start_n: int = -1
	for off in range(5):
		if start_n >= 0:
			break
		var cands: Array = [c0] if off == 0 else [c0 + off, c0 - off]
		for cc in cands:
			var ci: int = int(cc)
			if ci >= 0 and ci < NC and _standable(lane, ci):
				start_n = lane * NC + ci
				break
	if start_n < 0:
		a.ax = 0.0
		return [0.0, false]
	_dijkstra(start_n)
	var gn: int = _pick_goal(float(goal["x"]), float(goal["tol"]), int(goal["lane"]))
	if gn < 0:
		a.ax = 0.0
		return [0.0, false]
	var gx: float = (float(gn % NC) + 0.5) * CELL
	if gn == start_n:
		var fx: float = float(goal["x"]) if bool(goal["hold"]) else gx
		a.ax = _seek(fx - me.x, me.vx)
		return [a.ax, false]
	var n: int = gn
	while prev_n[n] != start_n and prev_n[n] >= 0:
		n = prev_n[n]
	var nxt: int = n
	var k: String = kind_n[nxt]
	var nx: float = (float(nxt % NC) + 0.5) * CELL
	var sxc: float = (float(start_n % NC) + 0.5) * CELL
	if k == "walk":
		a.ax = clampf((nx - me.x) * 8.0, -1.0, 1.0)
		if absf(nx - me.x) < 0.05:
			a.ax = 0.3 if nx > me.x else -0.3
	elif k == "flip":
		var ddx: float = sxc - me.x
		if absf(ddx) < 0.12 and absf(me.vx) < 0.9:
			a.ax = 0.0
			return [0.0, true]
		a.ax = _seek(ddx, me.vx)
	elif k == "spring":
		var dir: int = 1 if nx > sxc else -1
		a.spring_dir = dir
		a.tx = nx
		a.ax = float(dir)
	return [a.ax, false]

func _status_text() -> String:
	if phase == "clear":
		return "BARN SAVED!" if stage_idx >= stages.size() - 1 else "STAGE CLEAR!"
	if phase == "finale":
		return "ALL STAGES CLEARED!"
	if phase == "retry":
		return "Lives out - retry stage"
	for lv in links:
		var L: Link = lv
		var p0: bool = (pl[0] as Pl).x > L.x1 + 0.05
		var p1: bool = (pl[1] as Pl).x > L.x1 + 0.05
		if p0 and p1:
			continue
		if L.open and (not p0 or not p1):
			return "Gate open - cross now!" if L.kind == "gate" else "Bridge out - cross now!"
		if p0 or p1:
			return "Hold the far pad for your partner"
		return "Stand on a glowing pad"
	return str(st.get("tip", ""))

# ---------------- visuals ----------------
func _process(delta: float) -> void:
	if stages.is_empty() or level_root == null:
		return
	var t: float = float(Time.get_ticks_msec()) / 1000.0
	# players
	for i in range(2):
		var p: Pl = pl[i]
		var feet: float = p.cy - float(p.g) * HH
		var zoff: float = 0.45 if i == 0 else -0.45
		p.vis.position = Vector3(p.x, feet, zoff)
		var want_x: float = PI if p.g == -1 else 0.0
		p.rot_x += (want_x - p.rot_x) * minf(1.0, delta * 11.0)
		p.vis.rotation.x = p.rot_x
		var want_yaw: float = (1.0 if p.facing > 0 else -1.0) * PI / 2.0
		p.yaw += (want_yaw - p.yaw) * minf(1.0, delta * 14.0)
		p.inner.rotation.y = p.yaw
		p.sx += (1.0 - p.sx) * minf(1.0, delta * 10.0)
		p.sy += (1.0 - p.sy) * minf(1.0, delta * 10.0)
		var cel: float = 0.0
		if phase == "clear" or phase == "finale":
			cel = absf(sin(t * 7.0 + float(i))) * 0.14
		p.inner.scale = Vector3(p.sx, p.sy + cel, p.sx)
		var show: bool = not p.dead
		if p.invuln > 0.0 and not p.dead:
			show = int(t * 18.0) % 2 == 0 or p.invuln > pf("invuln", 1.2) - 0.15
		p.vis.visible = show
		p.tag.visible = not p.dead
		p.tag.position = Vector3(p.x, p.cy + float(p.g) * (HH + 0.62), zoff + 0.3)
		p.tag.text = "P1" if i == 0 else ("P2 AI" if ai_on else "P2")
		var spd: float = absf(p.vx)
		if p.anim != null:
			if not p.grounded:
				_play_anim(p.anim, ["jump"], true)
			elif spd > 3.4:
				var an: String = _play_anim(p.anim, ["run", "walk"], true)
				if an != "":
					p.anim.speed_scale = maxf(0.6, spd / 4.2)
			elif spd > 0.5:
				_play_anim(p.anim, ["walk"], true)
				p.anim.speed_scale = 1.0
			else:
				_play_anim(p.anim, ["idle"], true)
				p.anim.speed_scale = 1.0
		p.dust_t -= delta
		if p.grounded and spd > 3.0 and p.dust_t <= 0.0:
			p.dust_t = 0.12
			_burst(Vector3(p.x, feet + (0.06 if p.g == 1 else -0.06), zoff), Color("#d9c7a3"), 3, 1.2, 0.35)
	# level visuals
	for lv in links:
		var L: Link = lv
		if L.field != null:
			L.field.visible = L.open_amt < 0.98
			L.field.scale.y = maxf(0.001, 1.0 - L.open_amt)
		if L.bridge_node != null:
			L.bridge_node.scale.x = maxf(0.001, minf(1.0, L.open_amt * 1.05))
			L.bridge_node.visible = L.open_amt > 0.02
		for pd in [L.a, L.b]:
			var pad: Pad = pd
			if pad.plate != null:
				pad.plate.position.y = 0.2 - pad.glow * 0.08
				var bm: StandardMaterial3D = pad.beam.material_override as StandardMaterial3D
				bm.albedo_color.a = pad.glow * 0.5
	for sv in springs:
		var s: Spring = sv
		if s.node != null:
			s.node.scale = Vector3(1.0 + s.pulse * 0.12, 1.0 - s.pulse * 0.25, 1.0 + s.pulse * 0.12)
	var all_picks: Array = coins.duplicate()
	if chest != null:
		all_picks.append(chest)
	for pv in all_picks:
		var c: Pick = pv
		if c.node == null or c.taken:
			continue
		if c.kind == "coin":
			c.node.rotation.y = t * 3.0 + c.x
			c.node.position.y = c.base_y + sin(t * 3.0 + c.x * 1.7) * 0.1
	for i in range(lanterns.size()):
		(lanterns[i] as Node3D).rotation.z = sin(t * 1.1 + float(i) * 1.7) * 0.07
	# popups
	for d in popups:
		var life: float = float(d["life"])
		if life > 0.0:
			life -= delta
			var n: Label3D = d["n"]
			n.position.y += float(d["vy"]) * delta
			d["vy"] = float(d["vy"]) * 0.96
			d["life"] = life
			var col: Color = n.modulate
			col.a = minf(1.0, life * 2.2)
			n.modulate = col
			if life <= 0.0:
				n.visible = false
	# banner
	if banner_t > 0.0:
		banner_t -= delta
		if banner_t <= 0.0:
			banner.visible = false
	# camera
	shake = maxf(0.0, shake - delta * 1.4)
	var mx: float = ((pl[0] as Pl).x + (pl[1] as Pl).x) * 0.5
	var base := Vector3(W * 0.5 + (mx - W * 0.5) * 0.06 + sin(t * 0.35) * 0.18, 4.5 + sin(t * 0.5) * 0.1, 27.5)
	base += Vector3(randf_range(-1.0, 1.0) * shake * 0.8, randf_range(-1.0, 1.0) * shake * 0.6, 0.0)
	cam.position = base
	cam.look_at(Vector3(W * 0.5 + (mx - W * 0.5) * 0.1, 3.9, 0.0))
	_update_hud()
