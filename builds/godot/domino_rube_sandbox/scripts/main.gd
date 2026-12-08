# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Toybox Domino Chain Lab - Godot 4.4 main script (own deterministic 2.5D chain-reaction sim, mirrors the web build)
extends Node3D

const PARAMS: Dictionary = {"physics": {"cell": 0.6, "cols": 36, "rows": 12, "g": 12, "dom_h": 1, "dom_w": 0.16, "dom_fall": 17, "ball_r": 0.3, "spring_v": 10.6, "spring_h": 0.5, "ramp_cols": 3, "ramp_rise": 1.2, "spin_cols": 3, "spin_h": 1.7, "spin_hub": 0.93, "spin_r": 0.62, "wheel_r": 0.95, "wheel_h": 2.6, "star_r": 0.42, "max_run": 45, "idle_fail": 2.2, "roll_res": 1.1, "spin_kick_x": 2.2, "spin_kick_y": 7}, "ai": {"move_s": 0.045, "select_s": 0.2, "place_s": 0.22, "help_after_s": 16}, "levels": [{"id": "first_tumble", "name": "First Tumble", "hint": "Line up dominoes from the ramp to the prize wheel!", "par": 22, "blueprint": true, "budget": {"domino": 16, "ball": 1, "spring": 0, "spinner": 0, "ramp": 0}, "solids": [], "locked": [{"t": "ramp", "c": 0, "r": 0, "f": 1}], "starter": {"c": 0, "r": 2}, "starter_v": [1.5, 0], "wheel": {"c": 22, "r": 0}, "stars": [{"c": 13, "r": 1}], "plan": [{"t": "domino", "c": 7, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 8, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 9, "r": 0, "f": 0, "o": "p1"}, {"t": "domino", "c": 10, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 11, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 12, "r": 0, "f": 0, "o": "p1"}, {"t": "domino", "c": 13, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 14, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 15, "r": 0, "f": 0, "o": "p1"}, {"t": "domino", "c": 16, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 17, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 18, "r": 0, "f": 0, "o": "p1"}, {"t": "domino", "c": 19, "r": 0, "f": 0, "o": "a"}]}, {"id": "spring_surprise", "name": "Spring Surprise", "hint": "A wall blocks the floor! Bounce the ball over it twice.", "par": 20, "blueprint": false, "budget": {"domino": 8, "ball": 1, "spring": 2, "spinner": 0, "ramp": 1}, "solids": [[14, 0, 16, 3], [24, 0, 35, 4]], "locked": [{"t": "ramp", "c": 0, "r": 0, "f": 1}], "starter": {"c": 0, "r": 2}, "starter_v": [1.5, 0], "wheel": {"c": 31, "r": 4}, "stars": [{"c": 19, "r": 7}], "plan": [{"t": "spring", "c": 6, "r": 0, "f": 0, "o": "a"}, {"t": "spring", "c": 17, "r": 0, "f": 0, "o": "p1"}]}, {"id": "windmill_whirl", "name": "Windmill Whirl", "hint": "Fling the ball onto the plateau, then chain the dominoes!", "par": 26, "blueprint": false, "budget": {"domino": 10, "ball": 1, "spring": 1, "spinner": 1, "ramp": 2}, "solids": [[20, 0, 36, 3]], "locked": [{"t": "ramp", "c": 0, "r": 0, "f": 1}], "starter": {"c": 0, "r": 2}, "starter_v": [1.5, 0], "wheel": {"c": 34, "r": 3}, "stars": [{"c": 16, "r": 5}], "plan": [{"t": "spinner", "c": 11, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 24, "r": 3, "f": 0, "o": "a"}, {"t": "domino", "c": 25, "r": 3, "f": 0, "o": "a"}, {"t": "domino", "c": 26, "r": 3, "f": 0, "o": "p1"}, {"t": "domino", "c": 27, "r": 3, "f": 0, "o": "a"}, {"t": "domino", "c": 28, "r": 3, "f": 0, "o": "a"}, {"t": "domino", "c": 29, "r": 3, "f": 0, "o": "p1"}, {"t": "domino", "c": 30, "r": 3, "f": 0, "o": "a"}, {"t": "domino", "c": 31, "r": 3, "f": 0, "o": "a"}]}, {"id": "free_sandbox", "name": "Free Sandbox", "hint": "No rules: build wild chains! Space or Enter drops spare balls while running.", "par": 30, "sandbox": true, "blueprint": false, "budget": {"domino": 36, "ball": 4, "spring": 3, "spinner": 3, "ramp": 6}, "solids": [], "locked": [{"t": "ramp", "c": 0, "r": 0, "f": 1}], "starter": {"c": 0, "r": 2}, "starter_v": [1.5, 0], "wheel": {"c": 34, "r": 0}, "stars": [], "plan": [{"t": "domino", "c": 6, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 7, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 8, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 9, "r": 0, "f": 0, "o": "p1"}, {"t": "domino", "c": 10, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 11, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 12, "r": 0, "f": 0, "o": "a"}, {"t": "ball", "c": 13, "r": 0, "f": 0, "o": "a"}, {"t": "spring", "c": 16, "r": 0, "f": 0, "o": "a"}, {"t": "spinner", "c": 22, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 27, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 28, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 29, "r": 0, "f": 0, "o": "p1"}, {"t": "domino", "c": 30, "r": 0, "f": 0, "o": "a"}, {"t": "domino", "c": 31, "r": 0, "f": 0, "o": "a"}]}]}
const THEME: Dictionary = {"sky": "#7dd3fc", "ground": "#a3e635", "accent": "#fb923c"}
const GAME_ID: String = "domino_rube_sandbox"

const KIND_T: Array = ["domino", "ball", "spring", "spinner", "spinner", "ramp", "ramp"]
const KIND_F: Array = [0, 0, 0, 0, 1, 0, 1]
const KIND_NAME: Array = ["Domino", "Bowling Ball", "Spring Pad", "Windmill CCW", "Windmill CW", "Ramp Up-R", "Ramp Up-L"]
const CONFETTI: Array = [Color(0.94, 0.27, 0.27), Color(0.98, 0.8, 0.08), Color(0.13, 0.77, 0.37), Color(0.23, 0.51, 0.96), Color(0.93, 0.28, 0.6), Color(0.98, 0.45, 0.09), Color(1, 1, 1)]
const DOM_COLORS: Array = [Color(0.94, 0.27, 0.27), Color(0.23, 0.51, 0.96), Color(0.98, 0.8, 0.08), Color(0.13, 0.77, 0.37), Color(0.66, 0.33, 0.97), Color(0.98, 0.57, 0.24)]

class Rect extends RefCounted:
	var x0: float = 0.0
	var y0: float = 0.0
	var x1: float = 0.0
	var y1: float = 0.0

class Piece extends RefCounted:
	var id: int = 0
	var t: String = ""
	var f: int = 0
	var col: int = 0
	var row: int = 0
	var own: int = 0
	var lock: bool = false
	var spawned: bool = false
	var starter: bool = false
	var box: Rect = null
	var x: float = 0.0
	var y: float = 0.0
	var kidx: int = 0
	var lx: float = 0.0
	var ly: float = 0.0
	var hx: float = 0.0
	var hy: float = 0.0
	var st: int = 0
	var dir: int = 0
	var th: float = 0.0
	var om: float = 0.0
	var counted: bool = false
	var bx: float = 0.0
	var by: float = 0.0
	var vx: float = 0.0
	var vy: float = 0.0
	var rot: float = 0.0
	var rad: float = 0.3
	var cool: float = 0.0
	var used: bool = false
	var act: bool = false
	var ph: float = 0.0
	var node: Node3D = null
	var body: Node3D = null
	var pop: float = 0.28
	var fired: bool = false
	var sq: float = 0.0
	var holder: Holder = null
	var arm: Node3D = null

class Holder extends RefCounted:
	var root: Node3D = null
	var fallback: Node3D = null
	var model: Node3D = null
	var anim: AnimationPlayer = null
	var base: String = "idle"
	var idle_speed: float = 1.0
	var shot_t: float = 0.0
	var keep: String = "idle"

class Star extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var hit: bool = false
	var node: Node3D = null

class Player extends RefCounted:
	var name: String = ""
	var col: int = 0
	var row: int = 0
	var sel: int = 0
	var ax: float = 0.0
	var face: float = 0.0
	var color: Color = Color.WHITE
	var mv_dx: int = 0
	var mv_dy: int = 0
	var mv_t: float = 0.0
	var body: CharacterBody3D = null
	var holder: Holder = null
	var frame_mat: StandardMaterial3D = null
	var ghost_mat: StandardMaterial3D = null
	var ghosts: Array = []
	var label: Label3D = null
	var beam: ImmediateMesh = null
	var frame: MeshInstance3D = null

# ---- physics constants (from params.physics, same defaults as web) ----
var cell: float = 0.6
var cols: int = 36
var rows: int = 12
var grav: float = 12.0
var dom_h: float = 1.0
var dom_w: float = 0.16
var dom_fall: float = 17.0
var ball_r: float = 0.3
var spring_v: float = 10.6
var spring_h: float = 0.5
var ramp_cols: int = 3
var ramp_rise: float = 1.2
var spin_cols: int = 3
var spin_h: float = 1.7
var spin_hub: float = 0.93
var spin_r: float = 0.62
var wheel_r: float = 0.95
var wheel_h: float = 2.6
var star_r: float = 0.42
var max_run: float = 45.0
var idle_fail: float = 2.2
var roll_res: float = 1.1
var spin_kick_x: float = 2.2
var spin_kick_y: float = 7.0
var world_w: float = 21.6
var world_h: float = 7.2

# ---- level / sim state ----
var levels: Array = []
var lv: Dictionary = {}
var lvl_idx: int = 0
var lvl_name: String = ""
var lvl_par: float = 25.0
var lvl_sandbox: bool = false
var lvl_blueprint: bool = false
var budget: Dictionary = {}
var left: Dictionary = {}
var solids: Array = []
var stars: Array = []
var plan: Array = []
var starter_v: Array = [3.0, 0.0]
var wheel_x: float = 0.0
var wheel_y0: float = 0.0
var wheel_y: float = 0.0
var wheel_reached: bool = false
var reserved: Rect = null
var pieces: Array = []
var next_id: int = 1
var ev_q: Array = []
var phase: String = "build"
var s_t: float = 0.0
var s_chain: int = 0
var s_stages: int = 0
var s_stars: int = 0
var s_won: bool = false
var s_lost: bool = false
var s_win_t: float = 0.0
var s_idle: float = 0.0
var s_score: int = 0
var s_why: String = ""
var best: Array = [0, 0, 0, 0, 0, 0]
var sim_acc: float = 0.0

# ---- scene / runtime ----
var sfx = null
var voice_player: AudioStreamPlayer = null
var last_bark: Dictionary = {}
var last_bark_any: float = -9.0
var clock: float = 0.0
var camera: Camera3D = null
var sun: DirectionalLight3D = null
var floor_body: StaticBody3D = null
var pieces_root: Node3D = null
var level_root: Node3D = null
var grid_mat: StandardMaterial3D = null
var clouds: Array = []
var players: Array = []
var ai_on: bool = true
var ai_ready: bool = false
var ai_seen_p2: bool = false
var ai_task: Dictionary = {}
var ai_has_task: bool = false
var ai_task_idx: int = -1
var ai_skip: Dictionary = {}
var aip_move: float = 0.045
var aip_select: float = 0.2
var aip_place: float = 0.22
var aip_help: float = 16.0
var ai_wait: float = 0.6
var human_idle: float = 0.0
var plan_ghosts: Array = []
var wheel_h_holder: Holder = null
var koala_holder: Holder = null
var wheel_fb_disc: MeshInstance3D = null
var particle_pool: Array = []
var particle_idx: int = 0
var pops: Array = []
var pop_life: Array = []
var pop_base_y: Array = []
var pop_idx: int = 0
var glb_cache: Dictionary = {}
var shake: float = 0.0
var finale_t: float = 0.0
var result_t: float = 0.0
var prev_phase: String = "build"
var cam_pos: Vector3 = Vector3.ZERO
var cam_look_x: float = 0.0
var hud_tl: Label = null
var hud_score: Label = null
var hud_sub: Label = null
var hud_hint: Label = null
var hud_key: String = ""
var key_prev: Dictionary = {}
var pad_prev: Array = [{"a": false, "x": false, "y": false}, {"a": false, "x": false, "y": false}]
var placed_count: int = 0
var stripe_cols: Array = [Color("fb7185"), Color("38bdf8"), Color("facc15"), Color("4ade80"), Color("c084fc")]
var mat_cache: Dictionary = {}

func _ready() -> void:
	_init_physics()
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	_build_environment()
	_build_hud()
	_build_pools()
	_build_players()
	levels = PARAMS.get("levels", [])
	_start_level(0)
	_mark_visuals_grounding(self)

func _exit_tree() -> void:
	for k in glb_cache.keys():
		var v: Variant = glb_cache[k]
		if v != null and v is Node and is_instance_valid(v):
			(v as Node).free()
	glb_cache.clear()

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

func _init_physics() -> void:
	var ph: Dictionary = PARAMS.get("physics", {})
	cell = float(ph.get("cell", 0.6))
	cols = int(ph.get("cols", 36))
	rows = int(ph.get("rows", 12))
	grav = float(ph.get("g", 12.0))
	dom_h = float(ph.get("dom_h", 1.0))
	dom_w = float(ph.get("dom_w", 0.16))
	dom_fall = float(ph.get("dom_fall", 17.0))
	ball_r = float(ph.get("ball_r", 0.3))
	spring_v = float(ph.get("spring_v", 10.6))
	spring_h = float(ph.get("spring_h", 0.5))
	ramp_cols = int(ph.get("ramp_cols", 3))
	ramp_rise = float(ph.get("ramp_rise", 1.2))
	spin_cols = int(ph.get("spin_cols", 3))
	spin_h = float(ph.get("spin_h", 1.7))
	spin_hub = float(ph.get("spin_hub", 0.93))
	spin_r = float(ph.get("spin_r", 0.62))
	wheel_r = float(ph.get("wheel_r", 0.95))
	wheel_h = float(ph.get("wheel_h", 2.6))
	star_r = float(ph.get("star_r", 0.42))
	max_run = float(ph.get("max_run", 45.0))
	idle_fail = float(ph.get("idle_fail", 2.2))
	roll_res = float(ph.get("roll_res", 1.1))
	spin_kick_x = float(ph.get("spin_kick_x", 2.2))
	spin_kick_y = float(ph.get("spin_kick_y", 7.0))
	var aip: Dictionary = PARAMS.get("ai", {})
	aip_move = float(aip.get("move_s", 0.045))
	aip_select = float(aip.get("select_s", 0.2))
	aip_place = float(aip.get("place_s", 0.22))
	aip_help = float(aip.get("help_after_s", 16.0))
	world_w = float(cols) * cell
	world_h = float(rows) * cell

func _push_ev(k: String, x: float, y: float, n: float) -> void:
	ev_q.append({"k": k, "x": x, "y": y, "n": n})
	if ev_q.size() > 160:
		ev_q.pop_front()

# =====================================================================
# SIM CORE (mirrors the web build)
# =====================================================================
func _kind_of(t: String, f: int) -> int:
	for i in range(KIND_T.size()):
		if KIND_T[i] == t and int(KIND_F[i]) == f:
			return i
	return 0

func _footprint_w(t: String) -> int:
	if t == "domino" or t == "ball":
		return 1
	if t == "spring":
		return 2
	if t == "spinner":
		return spin_cols
	return ramp_cols

func _footprint_h(t: String) -> float:
	if t == "domino":
		return dom_h
	if t == "ball":
		return cell
	if t == "spring":
		return spring_h
	if t == "spinner":
		return spin_h
	return ramp_rise

func _overlap(a: Rect, b: Rect) -> bool:
	return a.x0 < b.x1 - 1e-4 and a.x1 > b.x0 + 1e-4 and a.y0 < b.y1 - 1e-4 and a.y1 > b.y0 + 1e-4

func _mk_rect(x0: float, y0: float, x1: float, y1: float) -> Rect:
	var r: Rect = Rect.new()
	r.x0 = x0
	r.y0 = y0
	r.x1 = x1
	r.y1 = y1
	return r

func _reset_sim_state() -> void:
	phase = "build"
	s_t = 0.0
	s_chain = 0
	s_stages = 0
	s_stars = 0
	s_won = false
	s_lost = false
	s_win_t = 0.0
	s_idle = 0.0
	s_score = 0
	s_why = ""

func _load_level_data(i: int) -> void:
	lvl_idx = i
	lv = levels[i]
	_reset_sim_state()
	lvl_name = str(lv.get("name", "Level"))
	lvl_par = float(lv.get("par", 25))
	lvl_sandbox = bool(lv.get("sandbox", false))
	lvl_blueprint = bool(lv.get("blueprint", false))
	budget = {"domino": 0, "ball": 0, "spring": 0, "spinner": 0, "ramp": 0}
	var bd: Dictionary = lv.get("budget", {})
	for k in bd.keys():
		budget[k] = int(bd[k])
	solids = []
	for s in lv.get("solids", []):
		solids.append(_mk_rect(float(s[0]) * cell, float(s[1]) * cell, float(s[2]) * cell, float(s[3]) * cell))
	var wd: Dictionary = lv.get("wheel", {"c": 20, "r": 0})
	wheel_x = (float(wd.get("c", 20)) + 0.5) * cell
	wheel_y0 = float(wd.get("r", 0)) * cell
	wheel_y = wheel_y0 + wheel_h * 0.5
	wheel_reached = false
	stars = []
	for sd in lv.get("stars", []):
		var st: Star = Star.new()
		st.x = (float(sd.get("c", 0)) + 0.5) * cell
		st.y = (float(sd.get("r", 0)) + 0.5) * cell
		stars.append(st)
	plan = lv.get("plan", [])
	starter_v = lv.get("starter_v", [3.0, 0.0])
	reserved = _mk_rect(wheel_x - 0.95, wheel_y0, wheel_x + 0.95, wheel_y0 + wheel_h)
	_clear_piece_nodes()
	pieces = []
	next_id = 1
	ev_q = []
	left = budget.duplicate()
	for q in lv.get("locked", []):
		var kk: int = _kind_of(str(q.get("t", "ramp")), int(q.get("f", 0)))
		var rr: Dictionary = _try_place(kk, int(q.get("c", 0)), int(q.get("r", 0)), true)
		if rr["ok"]:
			_add_piece(kk, int(q.get("c", 0)), int(q.get("r", 0)), 0, true, rr)
	if lv.has("starter"):
		var sd2: Dictionary = lv["starter"]
		var rb: Dictionary = _try_place(1, int(sd2.get("c", 0)), int(sd2.get("r", 2)), true)
		if rb["ok"]:
			var sp: Piece = _add_piece(1, int(sd2.get("c", 0)), int(sd2.get("r", 2)), 0, true, rb)
			sp.starter = true

func _support_y(x0: float, x1: float, ybase: float) -> float:
	var s: float = 0.0
	for o in solids:
		var ro: Rect = o
		if ro.x1 > x0 + 1e-6 and ro.x0 < x1 - 1e-6 and ro.y1 <= ybase + 1e-6 and ro.y1 > s:
			s = ro.y1
	return s

func _preview_box(kidx: int, c: int, r: int) -> Rect:
	var t: String = KIND_T[kidx]
	var fw: int = _footprint_w(t)
	if c < 0 or c + fw > cols or r < 0 or r >= rows:
		return null
	var x0: float = float(c) * cell
	var x1: float = float(c + fw) * cell
	var y: float = float(r) * cell
	if t != "ball":
		y = _support_y(x0, x1, float(r) * cell)
	return _mk_rect(x0, y, x1, y + _footprint_h(t))

func _try_place(kidx: int, c: int, r: int, lock: bool) -> Dictionary:
	var box: Rect = _preview_box(kidx, c, r)
	if box == null:
		return {"ok": false, "why": "edge"}
	if box.y1 > world_h + 1e-6:
		return {"ok": false, "why": "too high"}
	for o in solids:
		if _overlap(box, o):
			return {"ok": false, "why": "blocked"}
	if _overlap(box, reserved):
		return {"ok": false, "why": "blocked"}
	for p in pieces:
		var pp: Piece = p
		if not pp.spawned and _overlap(box, pp.box):
			return {"ok": false, "why": "occupied"}
	var t: String = KIND_T[kidx]
	if not lock and int(left.get(t, 0)) <= 0:
		return {"ok": false, "why": "none left"}
	return {"ok": true, "box": box, "y": box.y0}

func _add_piece(kidx: int, c: int, r: int, own: int, lock: bool, res: Dictionary) -> Piece:
	var p: Piece = Piece.new()
	p.id = next_id
	next_id += 1
	p.t = KIND_T[kidx]
	p.f = int(KIND_F[kidx])
	p.col = c
	p.row = r
	p.own = own
	p.lock = lock
	p.box = res["box"]
	p.x = (p.box.x0 + p.box.x1) * 0.5
	p.y = float(res["y"])
	p.kidx = kidx
	if p.t == "ramp":
		if p.f == 0:
			p.lx = p.box.x0
			p.ly = p.y
			p.hx = p.box.x1
			p.hy = p.y + ramp_rise
		else:
			p.lx = p.box.x1
			p.ly = p.y
			p.hx = p.box.x0
			p.hy = p.y + ramp_rise
	_reset_piece(p)
	pieces.append(p)
	_make_piece_view(p)
	return p

func _reset_piece(p: Piece) -> void:
	if p.t == "domino":
		p.st = 0
		p.dir = 0
		p.th = 0.0
		p.om = 0.0
		p.counted = false
	elif p.t == "ball":
		p.bx = p.x
		if p.box != null:
			p.by = (p.box.y0 + p.box.y1) * 0.5
		p.vx = 0.0
		p.vy = 0.0
		p.rot = 0.0
		p.rad = ball_r
	elif p.t == "spring":
		p.cool = 0.0
		p.sq = 0.0
		p.used = false
	elif p.t == "spinner":
		p.act = false
		p.ph = 0.0
		p.used = false
		p.hx = p.x
		p.hy = p.y + spin_hub
	elif p.t == "ramp":
		p.used = false

func _place_at(kidx: int, c: int, r: int, own: int) -> Dictionary:
	var res: Dictionary = _try_place(kidx, c, r, false)
	if not res["ok"]:
		return res
	var p: Piece = _add_piece(kidx, c, r, own, false, res)
	var t: String = KIND_T[kidx]
	left[t] = int(left[t]) - 1
	return {"ok": true, "p": p}

func _remove_at(c: int, r: int) -> Piece:
	var cx: float = (float(c) + 0.5) * cell
	var cy: float = (float(r) + 0.5) * cell
	for i in range(pieces.size() - 1, -1, -1):
		var p: Piece = pieces[i]
		if p.lock or p.spawned:
			continue
		var b: Rect = p.box
		if cx >= b.x0 - 1e-6 and cx <= b.x1 + 1e-6 and cy >= b.y0 - 1e-6 and cy <= b.y1 + 1e-6:
			pieces.remove_at(i)
			left[p.t] = int(left[p.t]) + 1
			_free_piece_view(p)
			return p
	return null

func _clear_placed() -> void:
	for i in range(pieces.size() - 1, -1, -1):
		var p: Piece = pieces[i]
		if not p.lock and not p.spawned:
			left[p.t] = int(left[p.t]) + 1
			pieces.remove_at(i)
			_free_piece_view(p)

func _reset_run() -> void:
	for i in range(pieces.size() - 1, -1, -1):
		var p: Piece = pieces[i]
		if p.spawned:
			pieces.remove_at(i)
			_free_piece_view(p)
		else:
			_reset_piece(p)
	for s in stars:
		var st: Star = s
		st.hit = false
	wheel_reached = false
	_reset_sim_state()
	ev_q = []

func _start_run() -> void:
	_reset_run()
	phase = "run"
	for p in pieces:
		var pp: Piece = p
		if pp.starter:
			pp.vx = float(starter_v[0])
			pp.vy = float(starter_v[1])
	_push_ev("go", 0.0, 0.0, 0.0)

func _spawn_ball(x: float, y: float) -> Piece:
	var p: Piece = Piece.new()
	p.id = next_id
	next_id += 1
	p.t = "ball"
	p.spawned = true
	p.bx = x
	p.by = y
	p.x = x
	p.y = y
	p.rad = ball_r
	p.kidx = 1
	pieces.append(p)
	_make_piece_view(p)
	return p

func _compute_score() -> int:
	var s: int = s_chain * 10 + s_stages * 150 + s_stars * 100
	if s_won:
		s += 500 + int(round(maxf(0.0, lvl_par - s_win_t) * 25.0))
	s_score = s
	return s

func _topple(d: Piece, dir: int, om: float) -> void:
	if d.st != 0:
		return
	d.st = 1
	d.dir = dir
	d.th = 0.03
	d.om = om
	if not d.counted:
		d.counted = true
		s_chain += 1
		_push_ev("tick", d.x, d.y + 0.5, float(s_chain))

func _stage_hit(p: Piece, kind: String) -> void:
	if p.lock or p.used:
		return
	p.used = true
	s_stages += 1
	_push_ev("stage", p.x, p.y + 0.6, float(s_stages))
	_push_ev(kind, p.x, p.y + 0.5, 0.0)

func _dom_step(d: Piece, dt: float) -> void:
	if d.st != 1:
		return
	d.om += dom_fall * sin(d.th + 0.03) * dt
	d.th += d.om * dt
	var hw: float = dom_w * 0.5
	var h: float = dom_h
	var px: float = d.x + float(d.dir) * hw
	var sn: float = sin(d.th)
	var cs: float = cos(d.th)
	for e in pieces:
		var ep: Piece = e
		if ep.t != "domino" or ep.st != 0:
			continue
		if absf(ep.x - d.x) > h * 1.05 + 0.2:
			continue
		var s: float = 0.5
		while s <= 1.0001:
			var sx: float = px + float(d.dir) * sn * h * s
			var sy: float = d.y + cs * h * s
			if sx > ep.x - hw - 0.04 and sx < ep.x + hw + 0.04 and sy > ep.y - 0.02 and sy < ep.y + h + 0.02:
				_topple(ep, d.dir, clampf(d.om * 0.85 + 0.5, 1.4, 7.0))
				d.om *= 0.92
				break
			s += 0.125
	if d.th >= 1.5:
		d.th = 1.5
		d.st = 2
		d.om = 0.0
		_push_ev("thud", d.x + float(d.dir) * 0.5, d.y + 0.1, 0.0)

# returns [hit, nx, ny, v]
func _ball_vs_aabb(b: Piece, x0: float, y0: float, x1: float, y1: float, e: float) -> Array:
	var qx: float = clampf(b.bx, x0, x1)
	var qy: float = clampf(b.by, y0, y1)
	var nx: float = b.bx - qx
	var ny: float = b.by - qy
	var d2: float = nx * nx + ny * ny
	if d2 >= b.rad * b.rad:
		return []
	var pen: float = 0.0
	if d2 > 1e-10:
		var d: float = sqrt(d2)
		nx /= d
		ny /= d
		pen = b.rad - d
	else:
		var dl: float = b.bx - x0
		var dr: float = x1 - b.bx
		var db: float = b.by - y0
		var dtp: float = y1 - b.by
		var m: float = minf(minf(dl, dr), minf(db, dtp))
		if m == dtp:
			nx = 0.0
			ny = 1.0
		elif m == db:
			nx = 0.0
			ny = -1.0
		elif m == dl:
			nx = -1.0
			ny = 0.0
		else:
			nx = 1.0
			ny = 0.0
		pen = m + b.rad
	b.bx += nx * pen
	b.by += ny * pen
	var vn: float = b.vx * nx + b.vy * ny
	if vn < 0.0:
		var ee: float = 0.0 if -vn < 1.2 else e
		b.vx -= (1.0 + ee) * vn * nx
		b.vy -= (1.0 + ee) * vn * ny
		if -vn > 3.0:
			var tx: float = -ny
			var ty: float = nx
			var vt: float = b.vx * tx + b.vy * ty
			b.vx -= vt * 0.22 * tx
			b.vy -= vt * 0.22 * ty
	return [true, nx, ny, -vn]

func _ball_vs_seg(b: Piece, ax: float, ay: float, bx: float, by: float, rad: float, e: float, om: float, px: float, py: float) -> Array:
	var dx: float = bx - ax
	var dy: float = by - ay
	var t: float = ((b.bx - ax) * dx + (b.by - ay) * dy) / (dx * dx + dy * dy)
	t = clampf(t, 0.0, 1.0)
	var qx: float = ax + dx * t
	var qy: float = ay + dy * t
	var nx: float = b.bx - qx
	var ny: float = b.by - qy
	var d2: float = nx * nx + ny * ny
	var rr: float = b.rad + rad
	if d2 >= rr * rr:
		return []
	var d: float = sqrt(d2)
	if d < 1e-6:
		nx = -dy
		ny = dx
		var l: float = sqrt(nx * nx + ny * ny)
		if l == 0.0:
			l = 1.0
		nx /= l
		ny /= l
		d = 0.0
	else:
		nx /= d
		ny /= d
	b.bx += nx * (rr - d)
	b.by += ny * (rr - d)
	var svx: float = om * (-(qy - py))
	var svy: float = om * (qx - px)
	var rvx: float = b.vx - svx
	var rvy: float = b.vy - svy
	var vn: float = rvx * nx + rvy * ny
	if vn < 0.0:
		var ee: float = 0.0 if -vn < 1.2 else e
		b.vx -= (1.0 + ee) * vn * nx
		b.vy -= (1.0 + ee) * vn * ny
	return [true, nx, ny, -vn]

func _ball_step(b: Piece, dt: float) -> void:
	b.vy -= grav * dt
	b.bx += b.vx * dt
	b.by += b.vy * dt
	b.rot += (b.vx / b.rad) * dt
	var r: float = b.rad
	if b.bx < r:
		b.bx = r
		if b.vx < 0.0:
			b.vx = -b.vx * 0.5
	if b.bx > world_w - r:
		b.bx = world_w - r
		if b.vx > 0.0:
			b.vx = -b.vx * 0.5
	if b.by < r:
		b.by = r
		if b.vy < 0.0:
			if -b.vy > 2.5:
				_push_ev("bonk", b.bx, 0.1, -b.vy)
			if -b.vy > 3.0:
				b.vx *= 0.78
			b.vy = 0.0 if -b.vy < 1.2 else -b.vy * 0.28
		var dec: float = roll_res * dt
		if absf(b.vx) <= dec:
			b.vx = 0.0
		else:
			b.vx -= signf(b.vx) * dec
	for so in solids:
		var s: Rect = so
		var hit: Array = _ball_vs_aabb(b, s.x0, s.y0, s.x1, s.y1, 0.3)
		if hit.size() > 0 and float(hit[3]) > 3.0:
			_push_ev("bonk", b.bx, b.by, float(hit[3]))
	for pi in pieces:
		var p: Piece = pi
		if p.t == "ramp":
			var h1: Array = _ball_vs_seg(b, p.lx, p.ly, p.hx, p.hy, 0.02, 0.2, 0.0, 0.0, 0.0)
			var h2: Array = _ball_vs_seg(b, p.hx, p.hy, p.hx, p.ly, 0.02, 0.3, 0.0, 0.0, 0.0)
			if (h1.size() > 0 or h2.size() > 0) and not p.used and not p.lock and (b.vx * b.vx + b.vy * b.vy) > 1.0:
				_stage_hit(p, "ramp")
		elif p.t == "spring":
			if p.cool <= 0.0 and b.bx > p.box.x0 - 0.05 and b.bx < p.box.x1 + 0.05 and b.by - b.rad < p.box.y1 + 0.05 and b.by > p.box.y0 and b.vy < 3.0:
				b.vy = spring_v
				b.by = maxf(b.by, p.box.y1 + b.rad + 0.02)
				p.cool = 0.35
				p.sq = 1.0
				_push_ev("spring", p.x, p.box.y1, 0.0)
				_stage_hit(p, "springhit")
		elif p.t == "spinner":
			var dx: float = b.bx - p.hx
			var dy: float = b.by - p.hy
			var rr: float = spin_r + b.rad
			var d2: float = dx * dx + dy * dy
			if d2 < rr * rr:
				var d: float = sqrt(d2)
				var nx: float = 0.0
				var ny: float = 1.0
				if d >= 1e-5:
					nx = dx / d
					ny = dy / d
				b.bx = p.hx + nx * rr
				b.by = p.hy + ny * rr
				var vn: float = b.vx * nx + b.vy * ny
				if vn < 0.0:
					var sg: float = 1.0 if p.f == 0 else -1.0
					b.vx = sg * (0.55 * absf(b.vx) + spin_kick_x)
					b.vy = spin_kick_y + 0.1 * absf(vn)
					p.act = true
					_push_ev("whirl", p.hx, p.hy, 0.0)
					_stage_hit(p, "spinhit")
		elif p.t == "domino":
			if p.st == 0:
				var hw: float = dom_w * 0.5
				var h: float = dom_h
				var qx: float = clampf(b.bx, p.x - hw, p.x + hw)
				var qy: float = clampf(b.by, p.y, p.y + h)
				var ddx: float = b.bx - qx
				var ddy: float = b.by - qy
				if ddx * ddx + ddy * ddy < b.rad * b.rad:
					var sp: float = absf(b.vx)
					if sp > 0.45 or b.by > p.y + h:
						var dir: int = 1 if b.vx >= 0.0 else -1
						if sp < 0.45:
							dir = 1 if b.bx >= p.x else -1
						_topple(p, dir, clampf(0.9 + sp * 0.5, 0.9, 5.0))
						b.vx *= 0.9
					else:
						_ball_vs_aabb(b, p.x - hw, p.y, p.x + hw, p.y + h, 0.1)
			elif p.st == 1:
				var h2d: float = dom_h
				var hw2: float = dom_w * 0.5
				var px: float = p.x + float(p.dir) * hw2
				var py: float = p.y
				var sn: float = sin(p.th)
				var cs: float = cos(p.th)
				var tx: float = px + float(p.dir) * sn * h2d
				var ty: float = py + cs * h2d
				var ex: float = tx - px
				var ey: float = ty - py
				var t: float = ((b.bx - px) * ex + (b.by - py) * ey) / (ex * ex + ey * ey)
				t = clampf(t, 0.0, 1.0)
				var qx2: float = px + ex * t
				var qy2: float = py + ey * t
				var nx0: float = b.bx - qx2
				var lead: float = nx0 * float(p.dir)
				var dd: float = sqrt(nx0 * nx0 + (b.by - qy2) * (b.by - qy2))
				if dd < b.rad + hw2:
					if lead < 0.0:
						var s2: float = maxf(0.3, t * h2d)
						var need: float = (b.vx * float(p.dir)) / s2
						if need > p.om:
							p.om = minf(7.0, need)
						b.vx *= 0.985
					else:
						_ball_vs_seg(b, px, py, tx, ty, hw2, 0.2, -float(p.dir) * p.om, px, py)

func _balls_vs_balls() -> void:
	for i in range(pieces.size()):
		var a: Piece = pieces[i]
		if a.t != "ball":
			continue
		for j in range(i + 1, pieces.size()):
			var b: Piece = pieces[j]
			if b.t != "ball":
				continue
			var dx: float = b.bx - a.bx
			var dy: float = b.by - a.by
			var rr: float = a.rad + b.rad
			var d2: float = dx * dx + dy * dy
			if d2 >= rr * rr or d2 < 1e-10:
				continue
			var d: float = sqrt(d2)
			var nx: float = dx / d
			var ny: float = dy / d
			var pen: float = (rr - d) * 0.5
			a.bx -= nx * pen
			a.by -= ny * pen
			b.bx += nx * pen
			b.by += ny * pen
			var vn: float = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
			if vn < 0.0:
				var j2: float = -(1.0 + 0.55) * vn * 0.5
				a.vx -= j2 * nx
				a.vy -= j2 * ny
				b.vx += j2 * nx
				b.vy += j2 * ny
				if -vn > 1.5:
					_push_ev("bonk", a.bx, a.by, -vn)

func _spinner_sweep() -> void:
	for i in range(pieces.size()):
		var sp: Piece = pieces[i]
		if sp.t != "spinner" or not sp.act:
			continue
		for j in range(pieces.size()):
			var d: Piece = pieces[j]
			if d.t != "domino" or d.st != 0:
				continue
			if absf(d.x - sp.hx) > 1.1:
				continue
			var qx: float = clampf(sp.hx, d.x - 0.08, d.x + 0.08)
			var qy: float = clampf(sp.hy, d.y, d.y + dom_h)
			var dx: float = sp.hx - qx
			var dy: float = sp.hy - qy
			if dx * dx + dy * dy < 0.95 * 0.95:
				_topple(d, 1 if d.x >= sp.hx else -1, 2.8)

func _targets_step() -> void:
	for i in range(pieces.size()):
		var p: Piece = pieces[i]
		var px: float = 0.0
		var py: float = 0.0
		var has: bool = false
		if p.t == "ball":
			px = p.bx
			py = p.by
			has = true
		elif p.t == "domino" and p.st == 1:
			px = p.x + float(p.dir) * dom_w * 0.5 + float(p.dir) * sin(p.th) * dom_h
			py = p.y + cos(p.th) * dom_h
			has = true
		if not has:
			continue
		var rr: float = p.rad if p.t == "ball" else 0.05
		for k in range(stars.size()):
			var s: Star = stars[k]
			if s.hit:
				continue
			var dx: float = px - s.x
			var dy: float = py - s.y
			if dx * dx + dy * dy < (star_r + rr) * (star_r + rr):
				s.hit = true
				s_stars += 1
				s_stages += 1
				_push_ev("star", s.x, s.y, float(k))
		if not wheel_reached:
			var wdx: float = px - wheel_x
			var wdy: float = py - clampf(py, wheel_y0 + 0.45, wheel_y0 + 1.6)
			if wdx * wdx + wdy * wdy < (wheel_r + rr * 0.6) * (wheel_r + rr * 0.6):
				wheel_reached = true
				s_stages += 1
				s_won = true
				s_win_t = s_t
				_push_ev("finale", wheel_x, wheel_y, 0.0)

func _sim_step(dt: float) -> void:
	if phase != "run":
		return
	s_t += dt
	var active: bool = false
	for i in range(pieces.size()):
		var p: Piece = pieces[i]
		if p.t == "spring":
			if p.cool > 0.0:
				p.cool -= dt
				active = true
		elif p.t == "spinner":
			if p.act:
				p.ph += 6.2 * dt
		elif p.t == "domino":
			if p.st == 1:
				_dom_step(p, dt)
				active = true
	for i in range(pieces.size()):
		var p2: Piece = pieces[i]
		if p2.t == "ball":
			_ball_step(p2, dt)
			if p2.vx * p2.vx + p2.vy * p2.vy > 0.35:
				active = true
	_balls_vs_balls()
	_spinner_sweep()
	_targets_step()
	if s_won:
		if s_t - s_win_t > 3.4 and phase == "run":
			phase = "result"
	else:
		if active:
			s_idle = 0.0
		else:
			s_idle += dt
		if s_t > 1.0 and s_idle > idle_fail:
			s_lost = true
			phase = "result"
			s_why = "The chain fizzled out"
		elif s_t > max_run:
			s_lost = true
			phase = "result"
			s_why = "Out of time"
	_compute_score()

# =====================================================================
# SCENE BUILDING
# =====================================================================
func _mat(color: Color, rough: float = 0.6, metal: float = 0.0) -> StandardMaterial3D:
	var key: String = "%s_%s_%s" % [color.to_html(true), rough, metal]
	if mat_cache.has(key):
		return mat_cache[key]
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	m.metallic = metal
	mat_cache[key] = m
	return m

func _ghost_mat(color: Color) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = color
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _add_shape(body: CollisionObject3D, shape: Shape3D) -> CollisionShape3D:
	var cs: CollisionShape3D = CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	return cs

func _mesh_node(mesh: Mesh, mat: Material, parent: Node3D, pos: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi

func _build_environment() -> void:
	var we: WorldEnvironment = WorldEnvironment.new()
	var env: Environment = Environment.new()
	var sky: Sky = Sky.new()
	var psm: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	var sky_col: Color = Color(str(THEME.get("sky", "#7dd3fc")))
	psm.sky_top_color = sky_col
	psm.sky_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.6)
	psm.ground_horizon_color = Color(0.85, 0.9, 0.8)
	psm.ground_bottom_color = Color(0.45, 0.6, 0.4)
	sky.sky_material = psm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.35
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 0.8
	env.glow_enabled = true
	env.glow_intensity = 0.15
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.light_energy = 0.7
	sun.shadow_enabled = true
	sun.rotation_degrees = Vector3(-50, -25, 0)
	add_child(sun)
	camera = Camera3D.new()
	camera.fov = 34.0
	camera.current = true
	add_child(camera)
	cam_pos = Vector3(world_w * 0.5, 4.2, 21.0)
	cam_look_x = world_w * 0.5
	camera.look_at_from_position(cam_pos, Vector3(cam_look_x, 2.7, 0.0), Vector3.UP)
	# floor (toy table): top surface at y = 0
	floor_body = StaticBody3D.new()
	floor_body.position = Vector3(world_w * 0.5, -0.35, -1.0)
	add_child(floor_body)
	var fsize: Vector3 = Vector3(world_w + 8.0, 0.7, 12.0)
	var fshape: BoxShape3D = BoxShape3D.new()
	fshape.size = fsize
	_add_shape(floor_body, fshape)
	var fmesh: BoxMesh = BoxMesh.new()
	fmesh.size = fsize
	var ground_col: Color = Color(str(THEME.get("ground", "#a3e635")))
	_mesh_node(fmesh, _mat(ground_col, 0.9), floor_body)
	# backdrop hills
	for i in range(6):
		var hill: MeshInstance3D = MeshInstance3D.new()
		var sm: SphereMesh = SphereMesh.new()
		var rr: float = 5.0 + float(i % 3) * 1.6
		sm.radius = rr
		sm.height = rr * 2.0
		hill.mesh = sm
		hill.material_override = _mat(Color(0.36, 0.64, 0.4), 1.0)
		hill.scale = Vector3(1.6, 0.7, 0.8)
		hill.position = Vector3(-6.0 + float(i) * 6.2, -1.4, -10.0 - float(i % 2) * 2.0)
		add_child(hill)
	# clouds
	for i in range(6):
		var g: Node3D = Node3D.new()
		for k in range(4):
			var cm: SphereMesh = SphereMesh.new()
			var cr: float = 0.9 + float(k % 2) * 0.35
			cm.radius = cr
			cm.height = cr * 2.0
			_mesh_node(cm, _mat(Color(1, 1, 1), 1.0), g, Vector3(float(k) * 0.95 - 1.4, float(k % 2) * 0.3, 0.0))
		g.position = Vector3(-8.0 + float(i) * 7.5, 9.0 + float(i % 3) * 1.4, -9.0 - float(i % 2) * 2.0)
		g.set_meta("sp", 0.25 + float(i % 3) * 0.12)
		add_child(g)
		clouds.append(g)
	# build grid on a back panel (thin line mesh)
	var im: ImmediateMesh = ImmediateMesh.new()
	im.surface_begin(Mesh.PRIMITIVE_LINES)
	for i in range(cols + 1):
		im.surface_add_vertex(Vector3(float(i) * cell, 0.0, -0.5))
		im.surface_add_vertex(Vector3(float(i) * cell, world_h, -0.5))
	for j in range(rows + 1):
		im.surface_add_vertex(Vector3(0.0, float(j) * cell, -0.5))
		im.surface_add_vertex(Vector3(world_w, float(j) * cell, -0.5))
	im.surface_end()
	grid_mat = StandardMaterial3D.new()
	grid_mat.albedo_color = Color(0.12, 0.25, 0.7, 0.35)
	grid_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	grid_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var gi: MeshInstance3D = MeshInstance3D.new()
	gi.mesh = im
	gi.material_override = grid_mat
	add_child(gi)
	level_root = Node3D.new()
	add_child(level_root)
	pieces_root = Node3D.new()
	add_child(pieces_root)

func _label_box(parent: Control, x: float, y: float, w: float, h: float, align: int, font_size: int, col: Color, border: Color) -> Label:
	var panel: Panel = Panel.new()
	panel.position = Vector2(x, y)
	panel.size = Vector2(w, h)
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.06, 0.09, 0.16, 0.86)
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	panel.add_theme_stylebox_override("panel", sb)
	parent.add_child(panel)
	var lb: Label = Label.new()
	lb.position = Vector2(10, 4)
	lb.size = Vector2(w - 20.0, h - 8.0)
	lb.horizontal_alignment = align
	lb.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lb.add_theme_font_size_override("font_size", font_size)
	lb.add_theme_color_override("font_color", col)
	lb.clip_text = true
	panel.add_child(lb)
	return lb

func _build_hud() -> void:
	var cl: CanvasLayer = CanvasLayer.new()
	add_child(cl)
	var root: Control = Control.new()
	root.position = Vector2.ZERO
	root.size = Vector2(1280, 720)
	cl.add_child(root)
	hud_tl = _label_box(root, 14, 12, 330, 56, HORIZONTAL_ALIGNMENT_LEFT, 15, Color(0.99, 0.94, 0.54), Color(0.49, 0.83, 0.99))
	hud_sub = _label_box(root, 358, 12, 556, 56, HORIZONTAL_ALIGNMENT_CENTER, 15, Color(0.88, 0.91, 1.0), Color(0.65, 0.55, 0.98))
	hud_score = _label_box(root, 914, 12, 352, 56, HORIZONTAL_ALIGNMENT_RIGHT, 15, Color(0.99, 0.9, 0.54), Color(0.98, 0.75, 0.14))
	hud_hint = _label_box(root, 14, 664, 1252, 44, HORIZONTAL_ALIGNMENT_CENTER, 13, Color(0.89, 0.91, 0.94), Color(0.58, 0.64, 0.72))

func _build_pools() -> void:
	for i in range(8):
		var cp: CPUParticles3D = CPUParticles3D.new()
		cp.emitting = false
		cp.one_shot = true
		cp.explosiveness = 1.0
		cp.amount = 40
		cp.lifetime = 1.0
		cp.spread = 180.0
		cp.direction = Vector3(0, 1, 0)
		cp.initial_velocity_min = 2.0
		cp.initial_velocity_max = 6.0
		cp.gravity = Vector3(0, -7.0, 0)
		var bm: BoxMesh = BoxMesh.new()
		bm.size = Vector3(0.14, 0.14, 0.03)
		var pm: StandardMaterial3D = StandardMaterial3D.new()
		pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		pm.vertex_color_use_as_albedo = true
		bm.material = pm
		cp.mesh = bm
		add_child(cp)
		particle_pool.append(cp)
	for i in range(8):
		var lb: Label3D = Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.pixel_size = 0.008
		lb.font_size = 64
		lb.outline_size = 14
		lb.visible = false
		add_child(lb)
		pops.append(lb)
		pop_life.append(0.0)
		pop_base_y.append(0.0)

func _gradient_from(colors: Array) -> Gradient:
	var g: Gradient = Gradient.new()
	var offs: PackedFloat32Array = PackedFloat32Array()
	var cs: PackedColorArray = PackedColorArray()
	var n: int = colors.size()
	if n == 1:
		offs.append(0.0)
		offs.append(1.0)
		cs.append(colors[0])
		cs.append(colors[0])
	else:
		for i in range(n):
			offs.append(float(i) / float(maxi(1, n - 1)))
			cs.append(colors[i])
	g.offsets = offs
	g.colors = cs
	return g

func _burst(x: float, y: float, z: float, n: int, spd: float, colors: Array, life: float, g: float, up: float) -> void:
	var cp: CPUParticles3D = particle_pool[particle_idx % particle_pool.size()]
	particle_idx += 1
	cp.position = Vector3(x, y, z)
	cp.amount = n
	cp.lifetime = life
	cp.initial_velocity_min = spd * 0.35
	cp.initial_velocity_max = spd
	cp.gravity = Vector3(0, -g, 0)
	cp.direction = Vector3(0, 1.0 + up * 0.15, 0)
	cp.color_initial_ramp = _gradient_from(colors)
	cp.emitting = false
	cp.restart()
	cp.emitting = true

func _pop(text: String, x: float, y: float, color: Color, big: bool) -> void:
	var i: int = pop_idx % pops.size()
	pop_idx += 1
	var lb: Label3D = pops[i]
	lb.text = text
	lb.modulate = color
	lb.pixel_size = 0.013 if big else 0.008
	lb.visible = true
	lb.position = Vector3(x, y, 1.2)
	pop_life[i] = 1.3
	pop_base_y[i] = y

# ---- GLB helpers ----
func _find_meshes(node: Node, out: Array) -> void:
	if node is MeshInstance3D:
		out.append(node)
	for c in node.get_children():
		_find_meshes(c, out)

func _find_anim_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node
	for c in node.get_children():
		var r: AnimationPlayer = _find_anim_player(c)
		if r != null:
			return r
	return null

func _strip_physics(node: Node) -> void:
	if node is CollisionObject3D:
		(node as CollisionObject3D).collision_layer = 0
		(node as CollisionObject3D).collision_mask = 0
	if node is CollisionShape3D:
		(node as CollisionShape3D).disabled = true
	for c in node.get_children():
		_strip_physics(c)

func _load_glb(id: String) -> Node3D:
	if glb_cache.has(id):
		var tpl: Node3D = glb_cache[id]
		if tpl == null:
			return null
		return tpl.duplicate()
	var path: String = "res://assets/%s.glb" % id
	var scene: Node3D = null
	if FileAccess.file_exists(path):
		var doc: GLTFDocument = GLTFDocument.new()
		var state: GLTFState = GLTFState.new()
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
			if bytes.size() > 0:
				err = doc.append_from_buffer(bytes, "", state)
		if err == OK:
			var gen: Node = doc.generate_scene(state)
			if gen is Node3D:
				scene = gen
	glb_cache[id] = scene
	if scene == null:
		return null
	return scene.duplicate()

func _new_holder(parent: Node3D) -> Holder:
	var h: Holder = Holder.new()
	h.root = Node3D.new()
	parent.add_child(h.root)
	return h

func _attach_glb(h: Holder, id: String, target_h: float, target_w: float) -> void:
	var m: Node3D = _load_glb(id)
	if m == null:
		return
	_strip_physics(m)
	var pivot: Node3D = Node3D.new()
	h.root.add_child(pivot)
	pivot.add_child(m)
	_mark_visuals_grounding(pivot)
	pivot.set_meta("allow_float", true)
	pivot.set_meta("allow_buried", true)
	pivot.set_meta("wishsmith_entity", true)
	var meshes: Array = []
	_find_meshes(m, meshes)
	var have: bool = false
	var box: AABB = AABB()
	var inv: Transform3D = pivot.global_transform.affine_inverse()
	for mi in meshes:
		var mesh_i: MeshInstance3D = mi
		var a: AABB = (inv * mesh_i.global_transform) * mesh_i.get_aabb()
		if not have:
			box = a
			have = true
		else:
			box = box.merge(a)
	if not have:
		pivot.queue_free()
		return
	var sc: float = 1.0
	if target_h > 0.0:
		sc = target_h / maxf(0.01, box.size.y)
	elif target_w > 0.0:
		sc = target_w / maxf(0.01, box.size.x)
	var ctr: Vector3 = box.get_center()
	m.scale = Vector3(sc, sc, sc)
	m.position = Vector3(-ctr.x * sc, -box.position.y * sc, -ctr.z * sc)
	h.model = pivot
	h.anim = _find_anim_player(m)
	if h.fallback != null:
		h.fallback.visible = false
	_h_cross(h, h.base, h.idle_speed)

func _clip_of(h: Holder, name: String) -> String:
	if h.anim == null:
		return ""
	if h.anim.has_animation(name):
		return name
	for n in h.anim.get_animation_list():
		if String(n).to_lower() == name:
			return String(n)
	return ""

func _h_cross(h: Holder, name: String, speed: float = 1.0) -> void:
	h.base = name
	if h.anim == null:
		return
	var an: String = _clip_of(h, name)
	if an == "":
		return
	var a: Animation = h.anim.get_animation(an)
	a.loop_mode = Animation.LOOP_LINEAR
	if speed == 0.0:
		h.anim.play(an, 0.1)
		h.anim.seek(0.0, true)
		h.anim.pause()
	elif speed < 0.0:
		h.anim.play(an, 0.1, speed, true)
	else:
		h.anim.play(an, 0.15, speed)

func _h_shot(h: Holder, name: String, keep: String) -> void:
	if h.anim == null:
		return
	var an: String = _clip_of(h, name)
	if an == "":
		return
	var a: Animation = h.anim.get_animation(an)
	a.loop_mode = Animation.LOOP_NONE
	h.anim.play(an, 0.1)
	h.shot_t = a.length + 0.05
	h.keep = keep

func _h_update(h: Holder, dt: float) -> void:
	if h.shot_t > 0.0:
		h.shot_t -= dt
		if h.shot_t <= 0.0:
			_h_cross(h, h.keep, h.idle_speed)

# ---- piece meshes ----
func _proc_piece(kidx: int, ghost: StandardMaterial3D) -> Node3D:
	var t: String = KIND_T[kidx]
	var f: int = int(KIND_F[kidx])
	var g: Node3D = Node3D.new()
	if t == "domino":
		var bm: BoxMesh = BoxMesh.new()
		bm.size = Vector3(dom_w, dom_h, 0.7)
		var mat: Material = ghost if ghost != null else _mat(DOM_COLORS[0], 0.45)
		var mi: MeshInstance3D = _mesh_node(bm, mat, g, Vector3(0, dom_h * 0.5, 0))
		g.set_meta("body", mi)
	elif t == "ball":
		var sm: SphereMesh = SphereMesh.new()
		sm.radius = ball_r
		sm.height = ball_r * 2.0
		var mat2: Material = ghost if ghost != null else _mat(Color(0.15, 0.39, 0.92), 0.25, 0.1)
		var mb: MeshInstance3D = _mesh_node(sm, mat2, g)
		g.set_meta("body", mb)
		if ghost == null:
			for i in range(3):
				var hm: SphereMesh = SphereMesh.new()
				hm.radius = 0.045
				hm.height = 0.09
				var a: float = 0.5 + float(i) * 0.5
				_mesh_node(hm, _mat(Color(0.06, 0.09, 0.16), 0.5), mb, Vector3(cos(a) * ball_r * 0.55, sin(a + 0.4) * ball_r * 0.5, ball_r * 0.8))
	elif t == "spring":
		var cb: CylinderMesh = CylinderMesh.new()
		cb.top_radius = 0.5
		cb.bottom_radius = 0.55
		cb.height = 0.12
		_mesh_node(cb, ghost if ghost != null else _mat(Color(0.8, 0.84, 0.88), 0.4, 0.4), g, Vector3(0, 0.06, 0))
		var cc: CylinderMesh = CylinderMesh.new()
		cc.top_radius = 0.2
		cc.bottom_radius = 0.2
		cc.height = 0.26
		_mesh_node(cc, ghost if ghost != null else _mat(Color(0.94, 0.27, 0.27), 0.5), g, Vector3(0, 0.25, 0))
		var ct: CylinderMesh = CylinderMesh.new()
		ct.top_radius = 0.5
		ct.bottom_radius = 0.52
		ct.height = 0.1
		_mesh_node(ct, ghost if ghost != null else _mat(Color(0.99, 0.88, 0.28), 0.3), g, Vector3(0, 0.45, 0))
	elif t == "spinner":
		var cp: CylinderMesh = CylinderMesh.new()
		cp.top_radius = 0.1
		cp.bottom_radius = 0.22
		cp.height = spin_hub
		_mesh_node(cp, ghost if ghost != null else _mat(Color(0.8, 0.84, 0.88), 0.4, 0.4), g, Vector3(0, spin_hub * 0.5, 0))
		var arm: Node3D = Node3D.new()
		arm.position = Vector3(0, spin_hub, 0.12)
		g.add_child(arm)
		g.set_meta("arm", arm)
		var b1: BoxMesh = BoxMesh.new()
		b1.size = Vector3(1.5, 0.16, 0.08)
		_mesh_node(b1, ghost if ghost != null else _mat(Color(0.94, 0.27, 0.27), 0.5), arm)
		var b2: BoxMesh = BoxMesh.new()
		b2.size = Vector3(0.16, 1.5, 0.08)
		_mesh_node(b2, ghost if ghost != null else _mat(Color(0.99, 0.88, 0.28), 0.5), arm)
	else:
		var pm: PrismMesh = PrismMesh.new()
		pm.size = Vector3(float(ramp_cols) * cell, ramp_rise, 0.8)
		pm.left_to_right = 1.0 if f == 0 else 0.0
		var mr: MeshInstance3D = _mesh_node(pm, ghost if ghost != null else _mat(Color(0.96, 0.62, 0.04), 0.6), g, Vector3(0, ramp_rise * 0.5, 0))
		g.set_meta("body", mr)
	return g

func _make_piece_view(p: Piece) -> void:
	var v: Node3D = Node3D.new()
	pieces_root.add_child(v)
	p.node = v
	p.pop = 0.28
	if p.t == "domino":
		var g: Node3D = _proc_piece(0, null)
		var mi: MeshInstance3D = g.get_meta("body")
		mi.material_override = _mat(DOM_COLORS[(p.col * 7 + p.id) % DOM_COLORS.size()], 0.45)
		g.remove_child(mi)
		v.add_child(mi)
		g.queue_free()
		p.body = mi
		# center line detail
		var lm: BoxMesh = BoxMesh.new()
		lm.size = Vector3(dom_w + 0.01, 0.03, 0.71)
		_mesh_node(lm, _mat(Color(0.1, 0.1, 0.15), 0.5), mi)
	elif p.t == "ball":
		var g2: Node3D = _proc_piece(1, null)
		var mb: MeshInstance3D = g2.get_meta("body")
		var bc: Color = Color(0.15, 0.39, 0.92)
		if p.starter:
			bc = Color(0.96, 0.62, 0.04)
		elif p.spawned:
			bc = Color(0.08, 0.72, 0.65)
		mb.material_override = _mat(bc, 0.22, 0.12)
		v.add_child(g2)
		p.body = mb
	elif p.t == "ramp":
		var g3: Node3D = _proc_piece(p.kidx, null)
		var mr: MeshInstance3D = g3.get_meta("body")
		mr.material_override = _mat(Color(0.58, 0.64, 0.72) if p.lock else Color(0.96, 0.62, 0.04), 0.6)
		v.add_child(g3)
		v.position = Vector3(p.x, p.y, 0.0)
	elif p.t == "spring":
		var g4: Node3D = _proc_piece(2, null)
		p.holder = _new_holder(v)
		p.holder.fallback = g4
		p.holder.root.add_child(g4)
		v.position = Vector3(p.x, p.y, 0.0)
		_attach_glb(p.holder, "anim_plat_spring_bounce", 0.0, 1.0)
	elif p.t == "spinner":
		var g5: Node3D = _proc_piece(p.kidx, null)
		p.arm = g5.get_meta("arm")
		p.holder = _new_holder(v)
		p.holder.fallback = g5
		p.holder.idle_speed = 0.0
		p.holder.root.add_child(g5)
		v.position = Vector3(p.x, p.y, 0.0)
		_attach_glb(p.holder, "anim_golf_windmill_spin", spin_h, 0.0)

func _free_piece_view(p: Piece) -> void:
	if p.node != null and is_instance_valid(p.node):
		p.node.queue_free()
	p.node = null

func _clear_piece_nodes() -> void:
	for p in pieces:
		_free_piece_view(p)
	for g in plan_ghosts:
		if is_instance_valid(g):
			g.queue_free()
	plan_ghosts = []
	if level_root != null:
		for c in level_root.get_children():
			c.queue_free()
	wheel_h_holder = null
	koala_holder = null

func _update_view(p: Piece, dt: float) -> void:
	if p.node == null:
		return
	if p.pop > 0.0:
		p.pop -= dt
	var pk: float = 1.0
	if p.pop > 0.0:
		pk = 1.0 + sin((p.pop / 0.28) * 3.14) * 0.22
	if p.t == "domino":
		var hw: float = dom_w * 0.5
		if p.st == 0:
			p.node.position = Vector3(p.x, p.y, 0.0)
			p.node.rotation = Vector3.ZERO
			p.body.position = Vector3(0, dom_h * 0.5, 0)
			p.node.scale = Vector3(1.0 / pk, pk, 1.0)
		else:
			p.node.position = Vector3(p.x + float(p.dir) * hw, p.y, 0.0)
			p.node.rotation = Vector3(0, 0, -float(p.dir) * p.th)
			p.body.position = Vector3(-float(p.dir) * hw, dom_h * 0.5, 0)
			p.node.scale = Vector3.ONE
	elif p.t == "ball":
		p.node.position = Vector3(p.bx, p.by, 0.0)
		p.body.rotation = Vector3(0, 0, -p.rot)
		p.node.scale = Vector3(pk, 1.0 / pk, pk)
	elif p.t == "ramp":
		p.node.scale = Vector3(1.0, pk, 1.0)
	elif p.t == "spring":
		if p.cool > 0.3 and not p.fired:
			p.fired = true
			p.sq = 1.0
			if p.holder != null:
				_h_shot(p.holder, "activate", "idle")
		if p.cool <= 0.0:
			p.fired = false
		if p.sq > 0.0:
			p.sq = maxf(0.0, p.sq - dt * 3.5)
		var sy: float = 1.0 - 0.35 * sin(p.sq * 3.14) + (pk - 1.0)
		p.node.scale = Vector3(1.0 + 0.2 * sin(p.sq * 3.14), sy, 1.0)
		if p.holder != null:
			_h_update(p.holder, dt)
	elif p.t == "spinner":
		if p.act and not p.fired:
			p.fired = true
			if p.holder != null:
				_h_cross(p.holder, "activate", 1.0 if p.f == 0 else -1.0)
		if not p.act and p.fired:
			p.fired = false
			if p.holder != null:
				_h_cross(p.holder, "idle", 0.0)
		if p.arm != null:
			p.arm.rotation = Vector3(0, 0, (1.0 if p.f == 0 else -1.0) * p.ph)
		p.node.scale = Vector3(pk, pk, pk)
		if p.holder != null:
			_h_update(p.holder, dt)

# =====================================================================
# LEVEL SCENE / PLAYERS
# =====================================================================
func _build_level_scene() -> void:
	for i in range(solids.size()):
		var s: Rect = solids[i]
		var w: float = s.x1 - s.x0
		var h: float = s.y1 - s.y0
		var body: StaticBody3D = StaticBody3D.new()
		body.position = Vector3((s.x0 + s.x1) * 0.5, (s.y0 + s.y1) * 0.5, 0.0)
		level_root.add_child(body)
		var sh: BoxShape3D = BoxShape3D.new()
		sh.size = Vector3(w, h, 1.4)
		_add_shape(body, sh)
		var bm: BoxMesh = BoxMesh.new()
		bm.size = Vector3(w, h, 1.4)
		_mesh_node(bm, _mat(stripe_cols[i % stripe_cols.size()], 0.7), body)
	for i in range(stars.size()):
		var st: Star = stars[i]
		var sn: Node3D = Node3D.new()
		sn.position = Vector3(st.x, st.y, 0.0)
		level_root.add_child(sn)
		var om: SphereMesh = SphereMesh.new()
		om.radius = 0.28
		om.height = 0.56
		om.radial_segments = 6
		om.rings = 3
		var sm: StandardMaterial3D = StandardMaterial3D.new()
		sm.albedo_color = Color(0.99, 0.88, 0.28)
		sm.emission_enabled = true
		sm.emission = Color(0.96, 0.62, 0.04)
		sm.emission_energy_multiplier = 0.6
		_mesh_node(om, sm, sn)
		var tm: TorusMesh = TorusMesh.new()
		tm.inner_radius = 0.38
		tm.outer_radius = 0.46
		var tmat: StandardMaterial3D = StandardMaterial3D.new()
		tmat.albedo_color = Color(0.99, 0.88, 0.28, 0.6)
		tmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		tmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		var tmi: MeshInstance3D = _mesh_node(tm, tmat, sn)
		tmi.rotation = Vector3(PI * 0.5, 0, 0)
		st.node = sn
	# prize wheel + koala spectator
	wheel_h_holder = _new_holder(level_root)
	wheel_h_holder.root.position = Vector3(wheel_x, wheel_y0, 0.0)
	wheel_h_holder.idle_speed = 0.0
	var fb: Node3D = Node3D.new()
	wheel_h_holder.root.add_child(fb)
	var disc: CylinderMesh = CylinderMesh.new()
	disc.top_radius = 1.05
	disc.bottom_radius = 1.05
	disc.height = 0.25
	wheel_fb_disc = _mesh_node(disc, _mat(Color(0.66, 0.55, 0.98), 0.5), fb, Vector3(0, 1.3, 0))
	wheel_fb_disc.rotation = Vector3(PI * 0.5, 0, 0)
	var post: CylinderMesh = CylinderMesh.new()
	post.top_radius = 0.12
	post.bottom_radius = 0.2
	post.height = 1.3
	_mesh_node(post, _mat(Color(0.8, 0.84, 0.88), 0.4, 0.4), fb, Vector3(0, 0.65, -0.2))
	wheel_h_holder.fallback = fb
	_attach_glb(wheel_h_holder, "anim_party_prize_wheel_spin", wheel_h, 0.0)
	koala_holder = _new_holder(level_root)
	var kx: float = wheel_x + 1.8
	if wheel_x > world_w * 0.7:
		kx = wheel_x - 1.8
	koala_holder.root.position = Vector3(kx, wheel_y0, -0.9)
	var kf: Node3D = Node3D.new()
	koala_holder.root.add_child(kf)
	var kb: SphereMesh = SphereMesh.new()
	kb.radius = 0.4
	kb.height = 0.8
	_mesh_node(kb, _mat(Color(0.61, 0.64, 0.69), 0.8), kf, Vector3(0, 0.45, 0))
	var kh: SphereMesh = SphereMesh.new()
	kh.radius = 0.28
	kh.height = 0.56
	_mesh_node(kh, _mat(Color(0.8, 0.84, 0.88), 0.8), kf, Vector3(0, 1.0, 0))
	koala_holder.fallback = kf
	_attach_glb(koala_holder, "anim_koala_cute", 1.05, 0.0)
	# blueprint ghosts
	var gm: StandardMaterial3D = _ghost_mat(Color(1, 1, 1, 0.3))
	for i in range(plan.size()):
		var it: Dictionary = plan[i]
		var kidx: int = _kind_of(str(it.get("t", "domino")), int(it.get("f", 0)))
		var g: Node3D = _proc_piece(kidx, gm)
		var bx: Rect = _preview_box(kidx, int(it.get("c", 0)), int(it.get("r", 0)))
		if bx != null:
			var gy: float = bx.y0
			if str(it.get("t", "")) == "ball":
				gy = (bx.y0 + bx.y1) * 0.5
			g.position = Vector3((bx.x0 + bx.x1) * 0.5, gy, 0.0)
		g.visible = false
		level_root.add_child(g)
		plan_ghosts.append(g)

func _make_avatar(id: String, color: Color, h: float, z: float) -> Player:
	var pl: Player = Player.new()
	pl.color = color
	var body: CharacterBody3D = CharacterBody3D.new()
	body.position = Vector3(world_w * 0.3, 0.85, z)
	add_child(body)
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.3
	cap.height = 1.6
	_add_shape(body, cap)
	pl.body = body
	pl.holder = _new_holder(body)
	pl.holder.root.position = Vector3(0, -0.85, 0)
	var fb: Node3D = Node3D.new()
	pl.holder.root.add_child(fb)
	var cm: CapsuleMesh = CapsuleMesh.new()
	cm.radius = 0.3
	cm.height = 1.2
	_mesh_node(cm, _mat(color, 0.6), fb, Vector3(0, 0.65, 0))
	var hm: SphereMesh = SphereMesh.new()
	hm.radius = 0.28
	hm.height = 0.56
	_mesh_node(hm, _mat(Color(0.99, 0.91, 0.78), 0.7), fb, Vector3(0, 1.3, 0))
	pl.holder.fallback = fb
	_attach_glb(pl.holder, id, h, 0.0)
	return pl

func _build_players() -> void:
	var p1: Player = _make_avatar("anim_hero_gardener", Color(0.13, 0.83, 0.93), 1.6, -1.7)
	var p2: Player = _make_avatar("anim_hero_adventurer", Color(0.98, 0.57, 0.24), 1.55, -2.4)
	p1.name = "P1"
	p2.name = "P2"
	p1.col = 8
	p2.col = 26
	p1.ax = 4.8
	p2.ax = 15.6
	players = [p1, p2]
	for i in range(2):
		var pl: Player = players[i]
		pl.frame_mat = StandardMaterial3D.new()
		pl.frame_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		pl.frame_mat.albedo_color = pl.color
		var fm: ImmediateMesh = ImmediateMesh.new()
		var hx: float = cell * 0.5
		var hz: float = 0.45
		var corners: Array = []
		for sx in [-1.0, 1.0]:
			for sy in [-1.0, 1.0]:
				for sz in [-1.0, 1.0]:
					corners.append(Vector3(hx * sx, hx * sy, hz * sz))
		fm.surface_begin(Mesh.PRIMITIVE_LINES)
		for a in range(8):
			for b in range(a + 1, 8):
				var diff: int = 0
				for ax_i in range(3):
					if absf(corners[a][ax_i] - corners[b][ax_i]) > 0.001:
						diff += 1
				if diff == 1:
					fm.surface_add_vertex(corners[a])
					fm.surface_add_vertex(corners[b])
		fm.surface_end()
		pl.frame = MeshInstance3D.new()
		pl.frame.mesh = fm
		pl.frame.material_override = pl.frame_mat
		add_child(pl.frame)
		pl.ghost_mat = _ghost_mat(Color(pl.color.r, pl.color.g, pl.color.b, 0.45))
		for k in range(KIND_T.size()):
			var gg: Node3D = _proc_piece(k, pl.ghost_mat)
			gg.visible = false
			add_child(gg)
			pl.ghosts.append(gg)
		pl.label = Label3D.new()
		pl.label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		pl.label.no_depth_test = true
		pl.label.pixel_size = 0.0075
		pl.label.font_size = 56
		pl.label.outline_size = 14
		add_child(pl.label)
		pl.beam = ImmediateMesh.new()
		var bmi: MeshInstance3D = MeshInstance3D.new()
		bmi.mesh = pl.beam
		bmi.material_override = pl.frame_mat
		add_child(bmi)

func _start_level(i: int) -> void:
	_load_level_data(i)
	_build_level_scene()
	players[0].col = 8
	players[0].row = 0
	players[1].col = 26
	players[1].row = 0
	players[0].sel = 0
	players[1].sel = 0
	ai_task = {}
	ai_has_task = false
	ai_ready = false
	ai_skip = {}
	human_idle = 0.0
	ai_wait = 0.8
	finale_t = 0.0
	result_t = 0.0
	prev_phase = "build"
	_hud_dirty()
	_bark("guide_coop_join" if i == 0 else "guide_welcome")

func _hud_dirty() -> void:
	hud_key = ""

func _budget_of(t: String) -> int:
	return int(budget.get(t, 0))

func _cycle_sel(p: int, dir: int) -> void:
	var me: Player = players[p]
	var k: int = me.sel
	for n in range(KIND_T.size()):
		k = (k + dir + KIND_T.size()) % KIND_T.size()
		if _budget_of(KIND_T[k]) > 0:
			me.sel = k
			break
	_sfx("cycle")
	_hud_dirty()

func _cell_center(c: int, r: int) -> Vector2:
	return Vector2((float(c) + 0.5) * cell, (float(r) + 0.5) * cell)

func _do_place(p: int) -> Dictionary:
	var me: Player = players[p]
	if phase == "result":
		if result_t > 0.9:
			if s_won:
				_next_level()
			else:
				_retry()
		return {"ok": false}
	if phase == "run":
		if lvl_sandbox and int(left["ball"]) > 0:
			var cc0: Vector2 = _cell_center(me.col, me.row)
			_spawn_ball(cc0.x, cc0.y)
			left["ball"] = int(left["ball"]) - 1
			_sfx("place")
			_burst(cc0.x, cc0.y, 0.3, 8, 3.0, [Color.WHITE], 0.5, 4.0, 0.0)
			_hud_dirty()
		else:
			_h_shot(me.holder, "jump", "idle")
		return {"ok": false}
	var rem: Piece = _remove_at(me.col, me.row)
	if rem != null:
		_sfx("pick")
		var cc: Vector2 = _cell_center(me.col, me.row)
		_burst(cc.x, cc.y, 0.3, 8, 2.5, [Color.WHITE], 0.5, 3.0, 0.0)
		_pop("picked up", cc.x, cc.y + 0.9, Color(0.89, 0.91, 0.94), false)
		_hud_dirty()
		return {"ok": false}
	var res: Dictionary = _place_at(me.sel, me.col, me.row, p + 1)
	if res["ok"]:
		_sfx("place")
		placed_count += 1
		_h_shot(me.holder, "jump", "idle")
		var b: Rect = (res["p"] as Piece).box
		_burst((b.x0 + b.x1) * 0.5, b.y0 + 0.05, 0.3, 10, 2.8, [Color.WHITE], 0.55, 3.0, 0.0)
		if p == 0:
			human_idle = 0.0
		_hud_dirty()
	else:
		_sfx("nope")
		shake = maxf(shake, 0.08)
		var cc2: Vector2 = _cell_center(me.col, me.row)
		_pop(str(res["why"]), cc2.x, cc2.y + 0.8, Color(0.99, 0.65, 0.65), false)
	return res

func _go_run() -> void:
	if phase != "build":
		return
	_start_run()
	_sfx("go")
	_bark("guide_party_start")
	shake = 0.12
	_h_shot(players[0].holder, "jump", "idle")
	_h_shot(players[1].holder, "jump", "idle")
	_hud_dirty()

func _retry() -> void:
	_reset_run()
	finale_t = 0.0
	result_t = 0.0
	prev_phase = "build"
	if wheel_h_holder != null:
		_h_cross(wheel_h_holder, "idle", 0.0)
	for s in stars:
		var st: Star = s
		if st.node != null:
			st.node.visible = true
	_sfx("pick")
	_hud_dirty()

func _next_level() -> void:
	_start_level(mini(levels.size() - 1, lvl_idx + 1))

func _clear_all() -> void:
	if phase != "build":
		return
	_clear_placed()
	ai_has_task = false
	ai_skip = {}
	_sfx("pick")
	_hud_dirty()

func _plan_satisfied(it: Dictionary) -> bool:
	var t: String = str(it.get("t", "domino"))
	for p in pieces:
		var pp: Piece = p
		if pp.t == t and pp.col == int(it.get("c", 0)) and pp.row == int(it.get("r", 0)) and pp.f == int(it.get("f", 0)) and not pp.spawned:
			return true
	return false

# =====================================================================
# AI PARTNER (P2)
# =====================================================================
func _human_p2_seen() -> void:
	if not ai_seen_p2:
		ai_seen_p2 = true
		ai_on = false
		ai_has_task = false
		_hud_dirty()

func _ai_update(dt: float) -> void:
	if not ai_on or phase != "build":
		return
	human_idle += dt
	var help_all: bool = lvl_sandbox or human_idle > aip_help
	ai_wait -= dt
	if ai_wait > 0.0:
		return
	var me: Player = players[1]
	if not ai_has_task:
		for i in range(plan.size()):
			var it: Dictionary = plan[i]
			if ai_skip.has(i) or _plan_satisfied(it):
				continue
			if str(it.get("o", "a")) == "p1" and not help_all:
				continue
			ai_task = it
			ai_task_idx = i
			ai_has_task = true
			break
		if not ai_has_task:
			ai_ready = true
			ai_wait = 0.25
			return
		ai_ready = false
	var tc: int = int(ai_task.get("c", 0))
	var tr: int = int(ai_task.get("r", 0))
	if me.col != tc or me.row != tr:
		if me.col != tc:
			me.col += 1 if me.col < tc else -1
		else:
			me.row += 1 if me.row < tr else -1
		ai_wait = aip_move
		return
	var kidx: int = _kind_of(str(ai_task.get("t", "domino")), int(ai_task.get("f", 0)))
	if me.sel != kidx:
		me.sel = kidx
		_sfx("cycle")
		ai_wait = aip_select
		_hud_dirty()
		return
	var res: Dictionary = _do_place(1)
	if not res.get("ok", false):
		ai_skip[ai_task_idx] = true
	ai_has_task = false
	ai_wait = aip_place

# =====================================================================
# AUDIO
# =====================================================================
func _sfx(kind: String) -> void:
	if sfx == null:
		return
	match kind:
		"place":
			sfx.play_sfx("bank")
		"pick":
			sfx.play_sfx("bump")
		"nope":
			sfx.play_sfx("bump")
		"cycle":
			sfx.play_sfx("putt")
		"go":
			sfx.play_sfx("jump")
		"tick":
			sfx.play_sfx("putt")
		"thud":
			sfx.play_sfx("bump")
		"bonk":
			sfx.play_sfx("bump")
		"spring":
			sfx.play_sfx("jump")
		"whirl":
			sfx.play_sfx("stomp")
		"stage":
			sfx.play_sfx("coin")
		"star":
			sfx.play_sfx("coin")
		"win":
			sfx.play_sfx("victory")
		"lose":
			sfx.play_sfx("bump")

func _bark(clip: String) -> void:
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if now - float(last_bark.get(clip, -99.0)) < 3.0 or now - last_bark_any < 1.4:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null or voice_player == null:
		return
	last_bark[clip] = now
	last_bark_any = now
	voice_player.stream = stream
	voice_player.play()

# =====================================================================
# INPUT
# =====================================================================
const PK: Array = [
	{"l": KEY_A, "r": KEY_D, "u": KEY_W, "d": KEY_S, "act": KEY_SPACE, "act2": KEY_SPACE, "cyc": KEY_Q, "prev": KEY_E, "go": KEY_F},
	{"l": KEY_LEFT, "r": KEY_RIGHT, "u": KEY_UP, "d": KEY_DOWN, "act": KEY_ENTER, "act2": KEY_KP_ENTER, "cyc": KEY_SHIFT, "prev": KEY_PERIOD, "go": KEY_SLASH}
]
const EXTRA_KEYS: Array = [KEY_R, KEY_C, KEY_H, KEY_B, KEY_N, KEY_1, KEY_2, KEY_3, KEY_4]

func _poll_input(dt: float) -> void:
	var kd: Dictionary = {}
	for p in range(2):
		var k: Dictionary = PK[p]
		for name in k.keys():
			kd[int(k[name])] = Input.is_physical_key_pressed(int(k[name]))
	for ek in EXTRA_KEYS:
		kd[int(ek)] = Input.is_physical_key_pressed(int(ek))
	var edge: Dictionary = {}
	for key in kd.keys():
		edge[key] = bool(kd[key]) and not bool(key_prev.get(key, false))
	key_prev = kd
	# discrete actions
	for p in range(2):
		var k2: Dictionary = PK[p]
		var touched: bool = false
		for nm in ["l", "r", "u", "d", "act", "act2", "cyc", "prev", "go"]:
			if bool(kd[int(k2[nm])]):
				touched = true
		if p == 1 and touched:
			_human_p2_seen()
		if bool(edge[int(k2["act"])]) or bool(edge[int(k2["act2"])]):
			if phase == "build" and p == 0:
				human_idle = 0.0
			_do_place(p)
		if bool(edge[int(k2["cyc"])]) and phase == "build":
			_cycle_sel(p, 1)
		if bool(edge[int(k2["prev"])]) and phase == "build":
			_cycle_sel(p, -1)
		if bool(edge[int(k2["go"])]):
			_go_run()
	if bool(edge[KEY_R]):
		if phase != "build":
			_retry()
	if bool(edge[KEY_C]):
		_clear_all()
	if bool(edge[KEY_H]):
		ai_on = not ai_on
		ai_seen_p2 = false
		ai_has_task = false
		_hud_dirty()
		_sfx("cycle")
	if bool(edge[KEY_B]):
		lvl_blueprint = not lvl_blueprint
		_hud_dirty()
		_sfx("cycle")
	if bool(edge[KEY_N]) and phase == "result":
		if s_won:
			_next_level()
		else:
			_retry()
	var digit_keys: Array = [KEY_1, KEY_2, KEY_3, KEY_4]
	for di in range(digit_keys.size()):
		if bool(edge[int(digit_keys[di])]) and di < levels.size():
			_start_level(di)
	_poll_pads()
	_move_cursors(dt, kd)

func _pad_state(p: int) -> Dictionary:
	var pads: Array = Input.get_connected_joypads()
	if p >= pads.size():
		return {"x": 0.0, "y": 0.0, "a": false, "x2": false, "y2": false}
	var id: int = int(pads[p])
	var x: float = Input.get_joy_axis(id, JOY_AXIS_LEFT_X)
	var y: float = Input.get_joy_axis(id, JOY_AXIS_LEFT_Y)
	if Input.is_joy_button_pressed(id, JOY_BUTTON_DPAD_LEFT):
		x = -1.0
	if Input.is_joy_button_pressed(id, JOY_BUTTON_DPAD_RIGHT):
		x = 1.0
	if Input.is_joy_button_pressed(id, JOY_BUTTON_DPAD_UP):
		y = -1.0
	if Input.is_joy_button_pressed(id, JOY_BUTTON_DPAD_DOWN):
		y = 1.0
	return {
		"x": x, "y": y,
		"a": Input.is_joy_button_pressed(id, JOY_BUTTON_A),
		"x2": Input.is_joy_button_pressed(id, JOY_BUTTON_X) or Input.is_joy_button_pressed(id, JOY_BUTTON_RIGHT_SHOULDER),
		"y2": Input.is_joy_button_pressed(id, JOY_BUTTON_Y) or Input.is_joy_button_pressed(id, JOY_BUTTON_START)
	}

func _poll_pads() -> void:
	for p in range(2):
		var st: Dictionary = _pad_state(p)
		var pv: Dictionary = pad_prev[p]
		var a: bool = bool(st["a"])
		var xb: bool = bool(st["x2"])
		var yb: bool = bool(st["y2"])
		if p == 1 and (a or xb or yb or absf(float(st["x"])) > 0.5 or absf(float(st["y"])) > 0.5):
			_human_p2_seen()
		if a and not bool(pv["a"]):
			_do_place(p)
		if xb and not bool(pv["x"]) and phase == "build":
			_cycle_sel(p, 1)
		if yb and not bool(pv["y"]):
			_go_run()
		pv["a"] = a
		pv["x"] = xb
		pv["y"] = yb

func _dir_of(p: int, kd: Dictionary) -> Vector2i:
	var k: Dictionary = PK[p]
	var dx: int = 0
	var dy: int = 0
	if bool(kd[int(k["l"])]):
		dx -= 1
	if bool(kd[int(k["r"])]):
		dx += 1
	if bool(kd[int(k["u"])]):
		dy += 1
	if bool(kd[int(k["d"])]):
		dy -= 1
	if p == 0:
		if InputMap.has_action("move_left") and Input.is_action_pressed("move_left"):
			dx = -1
		if InputMap.has_action("move_right") and Input.is_action_pressed("move_right"):
			dx = 1
		if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward"):
			if not bool(kd[KEY_W]) and not bool(kd[KEY_UP]):
				dx = 1
			else:
				dy = 1
		if InputMap.has_action("move_back") and Input.is_action_pressed("move_back"):
			dy = -1
	var st: Dictionary = _pad_state(p)
	var gx: float = float(st["x"])
	var gy: float = float(st["y"])
	if gx < -0.5:
		dx = -1
	if gx > 0.5:
		dx = 1
	if gy < -0.5:
		dy = 1
	if gy > 0.5:
		dy = -1
	if dx != 0 and dy != 0:
		if absf(gx) > absf(gy) or (gx == 0.0 and gy == 0.0):
			dy = 0
		else:
			dx = 0
	return Vector2i(dx, dy)

func _move_cursors(dt: float, kd: Dictionary) -> void:
	for p in range(2):
		if p == 1 and ai_on:
			continue
		var d: Vector2i = _dir_of(p, kd)
		var me: Player = players[p]
		if d.x == 0 and d.y == 0:
			me.mv_dx = 0
			me.mv_dy = 0
			me.mv_t = 0.0
			continue
		var step: bool = false
		if d.x != me.mv_dx or d.y != me.mv_dy:
			me.mv_dx = d.x
			me.mv_dy = d.y
			me.mv_t = 0.24
			step = true
		else:
			me.mv_t -= dt
			if me.mv_t <= 0.0:
				me.mv_t = 0.07
				step = true
		if step:
			me.col = clampi(me.col + d.x, 0, cols - 1)
			me.row = clampi(me.row + d.y, 0, rows - 1)
			if p == 1:
				_human_p2_seen()

# =====================================================================
# EVENTS / HUD
# =====================================================================
func _handle_events() -> void:
	for e in ev_q:
		var k: String = str(e["k"])
		var ex: float = float(e["x"])
		var ey: float = float(e["y"])
		var en: float = float(e["n"])
		if k == "tick":
			_sfx("tick")
			_burst(ex, 0.12, 0.2, 3, 1.6, [Color.WHITE], 0.35, 4.0, 0.0)
			if int(en) % 5 == 0:
				_pop("Chain x%d" % int(en), ex, ey + 1.1, Color(0.99, 0.88, 0.28), false)
				shake = maxf(shake, 0.05)
		elif k == "thud":
			_sfx("thud")
			_burst(ex, 0.08, 0.3, 4, 1.8, [Color.WHITE], 0.4, 3.0, 0.0)
		elif k == "bonk":
			_sfx("bonk")
			_burst(ex, maxf(0.1, ey - 0.2), 0.3, 5, 2.5, [Color.WHITE], 0.4, 4.0, 0.0)
			shake = maxf(shake, minf(0.12, en * 0.01))
		elif k == "spring":
			_sfx("spring")
			_burst(ex, ey + 0.1, 0.3, 14, 4.5, [Color(0.99, 0.88, 0.28), Color.WHITE, Color(0.98, 0.45, 0.09)], 0.6, 6.0, 2.0)
			shake = maxf(shake, 0.18)
			_bark("race_boost")
		elif k == "whirl":
			_sfx("whirl")
			_burst(ex, ey, 0.3, 16, 5.0, [Color(0.94, 0.27, 0.27), Color(0.99, 0.88, 0.28), Color.WHITE], 0.7, 5.0, 0.0)
			shake = maxf(shake, 0.16)
			_bark("golf_nice_putt")
		elif k == "stage":
			_sfx("stage")
			_pop("+150 Stage %d" % int(en), ex, ey + 0.8, Color(0.53, 0.94, 0.67), true)
		elif k == "star":
			_sfx("star")
			_pop("+100 Bell!", ex, ey + 0.8, Color(0.99, 0.88, 0.28), true)
			_burst(ex, ey, 0.3, 24, 5.0, [Color(0.99, 0.88, 0.28), Color.WHITE, Color(0.98, 0.57, 0.24)], 0.9, 3.0, 0.0)
			if int(en) < stars.size():
				var st: Star = stars[int(en)]
				if st.node != null:
					st.node.visible = false
		elif k == "finale":
			_sfx("win")
			_bark("guide_celebrate")
			finale_t = 0.001
			shake = 0.4
			_burst(ex, ey, 0.6, 140, 9.0, CONFETTI, 2.6, 7.0, 4.0)
			_burst(ex - 1.5, 1.0, 0.6, 60, 7.0, CONFETTI, 2.2, 7.0, 5.0)
			_burst(ex + 1.5, 1.0, 0.6, 60, 7.0, CONFETTI, 2.2, 7.0, 5.0)
			_pop("FINALE!", ex, ey + 2.3, Color(0.99, 0.88, 0.28), true)
			if wheel_h_holder != null:
				_h_cross(wheel_h_holder, "activate", 1.0)
			if koala_holder != null:
				_h_shot(koala_holder, "wave", "idle")
			_h_shot(players[0].holder, "jump", "idle")
			_h_shot(players[1].holder, "jump", "idle")
	ev_q.clear()

func _hud_update() -> void:
	var ph: String = phase.to_upper()
	var key: String = "%s|%d|%d|%d|%d|%d|%s|%s|%d|%d|%d|%d|%d|%d|%d|%s|%d|%s" % [phase, lvl_idx, s_score, s_chain, s_stages, int(s_t * 4.0), ai_on, ai_ready, players[0].sel, players[1].sel, int(left["domino"]), int(left["ball"]), int(left["spring"]), int(left["spinner"]), int(left["ramp"]), s_won, int(best[lvl_idx]), lvl_blueprint]
	if key == hud_key:
		return
	hud_key = key
	hud_tl.text = "Domino Chain Lab\n%d. %s - %s" % [lvl_idx + 1, lvl_name, ph]
	hud_score.text = "Score %d\nChain %d | Stages %d | Best %d" % [s_score, s_chain, s_stages, int(best[lvl_idx])]
	var sub: String = ""
	if phase == "build":
		sub = "P1 %s | P2 %s\nLeft D%d B%d S%d W%d R%d" % [KIND_NAME[players[0].sel], KIND_NAME[players[1].sel], int(left["domino"]), int(left["ball"]), int(left["spring"]), int(left["spinner"]), int(left["ramp"])]
	elif phase == "run":
		var tail: String = "Watch the chain reaction!"
		if lvl_sandbox:
			tail = "Space/Enter: spare ball (%d)" % int(left["ball"])
		sub = "RUN %.1fs | Par %ds\n%s" % [s_t, int(lvl_par), tail]
	else:
		if s_won:
			sub = "WIN! Time %.1fs\nWheel reached, confetti!" % s_win_t
		else:
			sub = (s_why if s_why != "" else "Try again") + "\nRebuild and re-run"
	hud_sub.text = sub
	var ai_txt: String = "ON" if ai_on else "OFF"
	var hint: String = ""
	if phase == "build":
		hint = "P1 WASD move, Space place/pick, Q/E piece, F GO | P2 Arrows, Enter place/pick, Shift piece, / GO | AI P2 %s (H) | 1-4 level, B blueprint, C clear" % ai_txt
	elif phase == "run":
		hint = "Chain reaction running! R: back to build | AI P2 %s (H)" % ai_txt
	else:
		hint = ("Space/Enter/N: next level" if s_won else "R or Space/Enter: retry") + " | R: rebuild | 1-4: pick level"
	hud_hint.text = hint

# =====================================================================
# FRAME LOOP
# =====================================================================
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 1.0 / 20.0)
	_poll_input(dt)
	_ai_update(dt)
	if phase == "run":
		sim_acc += dt
		var guard: int = 0
		while sim_acc >= 1.0 / 120.0 and guard < 12:
			_sim_step(1.0 / 120.0)
			sim_acc -= 1.0 / 120.0
			guard += 1
	else:
		sim_acc = 0.0
	_handle_events()
	if phase == "result" and prev_phase != "result":
		result_t = 0.0
		if s_won:
			_sfx("win")
			_bark("guide_party_win")
			if s_score > int(best[lvl_idx]):
				best[lvl_idx] = s_score
			_burst(wheel_x, 3.0, 0.6, 120, 8.0, CONFETTI, 2.8, 7.0, 5.0)
			_pop("SCORE %d" % s_score, wheel_x - 3.0, 4.2, Color(0.99, 0.88, 0.28), true)
		else:
			_sfx("lose")
			_bark("guide_follow")
			_pop(s_why, world_w * 0.5, 3.5, Color(0.99, 0.65, 0.65), true)
		_hud_dirty()
	prev_phase = phase
	if phase == "result":
		result_t += dt
	_move_avatars(dt)

func _move_avatars(dt: float) -> void:
	for p in range(2):
		var me: Player = players[p]
		var b: CharacterBody3D = me.body
		var tx: float = (float(me.col) + 0.5) * cell
		var dx: float = tx - b.position.x
		b.velocity.x = clampf(dx * 7.0, -14.0, 14.0)
		b.velocity.z = 0.0
		if b.is_on_floor():
			b.velocity.y = -0.5
		else:
			b.velocity.y -= 25.0 * dt
		b.move_and_slide()
		me.ax = b.position.x

func _process(delta: float) -> void:
	var dt: float = minf(delta, 1.0 / 20.0)
	clock += dt
	_update_scene(dt)
	for p in pieces:
		_update_view(p, dt)
	_hud_update()

func _update_scene(dt: float) -> void:
	var t: float = clock
	for c in clouds:
		var cn: Node3D = c
		cn.position.x += float(cn.get_meta("sp")) * dt
		if cn.position.x > world_w + 12.0:
			cn.position.x = -12.0
	var ga: float = 0.35 if phase == "build" else 0.07
	grid_mat.albedo_color.a += (ga - grid_mat.albedo_color.a) * minf(1.0, dt * 4.0)
	for i in range(stars.size()):
		var st: Star = stars[i]
		if st.node != null:
			st.node.rotation.y += dt * 2.2
			st.node.position.y = st.y + sin(t * 2.5 + float(i)) * 0.08
	if wheel_h_holder != null:
		_h_update(wheel_h_holder, dt)
		if wheel_fb_disc != null and wheel_h_holder.fallback != null and wheel_h_holder.fallback.visible:
			wheel_fb_disc.rotation.y += dt * (9.0 if wheel_reached else 0.6)
		var ws: float = 1.0
		if finale_t > 0.0:
			ws = 1.0 + sin(minf(finale_t, 1.0) * 3.14) * 0.08
		wheel_h_holder.root.scale = Vector3(ws, ws, ws)
	if koala_holder != null:
		_h_update(koala_holder, dt)
	var showing: bool = phase == "build"
	for p in range(2):
		var me: Player = players[p]
		var h: Holder = me.holder
		var dx: float = (float(me.col) + 0.5) * cell - me.ax
		var moving: bool = absf(dx) > 0.12
		if moving and h.base != "walk" and h.shot_t <= 0.0:
			_h_cross(h, "walk", 1.0)
		elif not moving and h.base == "walk" and h.shot_t <= 0.0:
			_h_cross(h, "idle", 1.0)
		var ty: float = 0.0
		if moving:
			ty = 1.0 if dx > 0.0 else -1.0
		me.face += (ty - me.face) * minf(1.0, dt * 8.0)
		h.root.rotation.y = me.face
		if h.fallback != null and h.fallback.visible:
			h.fallback.position.y = absf(sin(t * 3.0 + float(p))) * (0.14 if moving else 0.05)
		_h_update(h, dt)
		var cc: Vector2 = _cell_center(me.col, me.row)
		me.frame.position = Vector3(cc.x, cc.y, 0.0)
		var kidx: int = me.sel
		var bx: Rect = null
		var ok: bool = false
		var why: String = ""
		if showing:
			bx = _preview_box(kidx, me.col, me.row)
			if bx != null:
				var rs: Dictionary = _try_place(kidx, me.col, me.row, false)
				ok = bool(rs["ok"])
				why = str(rs.get("why", ""))
		var rm: bool = showing and not ok and why == "occupied"
		for gk in me.ghosts:
			(gk as Node3D).visible = false
		if bx != null and not rm:
			var gg: Node3D = me.ghosts[kidx]
			gg.visible = true
			var gy: float = bx.y0
			if KIND_T[kidx] == "ball":
				gy = (bx.y0 + bx.y1) * 0.5
			gg.position = Vector3((bx.x0 + bx.x1) * 0.5, gy, 0.05 + float(p) * 0.02)
		var gc: Color = me.color if ok else Color(0.94, 0.27, 0.27)
		me.ghost_mat.albedo_color = Color(gc.r, gc.g, gc.b, 0.42 + sin(t * 6.0 + float(p)) * 0.1)
		if rm:
			me.frame_mat.albedo_color = Color(0.99, 0.88, 0.28)
		elif ok or not showing:
			me.frame_mat.albedo_color = me.color
		else:
			me.frame_mat.albedo_color = Color(0.94, 0.27, 0.27)
		me.label.visible = showing
		me.label.position = Vector3(cc.x, cc.y + 1.5 + float(p) * 0.55, 1.0)
		if showing:
			var kn: String = KIND_NAME[kidx]
			var txt: String = "%s %s (%d)" % [me.name, kn, int(left.get(KIND_T[kidx], 0))]
			if rm:
				txt = "%s pick up" % me.name
			me.label.text = txt
			me.label.modulate = Color(0.99, 0.88, 0.28) if rm else (Color.WHITE if ok else Color(0.99, 0.65, 0.65))
		me.beam.clear_surfaces()
		if showing:
			me.beam.surface_begin(Mesh.PRIMITIVE_LINES)
			me.beam.surface_add_vertex(Vector3(me.ax, 1.7, me.body.position.z))
			me.beam.surface_add_vertex(Vector3(cc.x, cc.y, 0.0))
			me.beam.surface_end()
	for i in range(plan_ghosts.size()):
		var it: Dictionary = plan[i]
		var show: bool = lvl_blueprint and phase == "build" and (not ai_on or str(it.get("o", "a")) == "p1") and not _plan_satisfied(it)
		(plan_ghosts[i] as Node3D).visible = show
	for i in range(pops.size()):
		if float(pop_life[i]) <= 0.0:
			continue
		pop_life[i] = float(pop_life[i]) - dt
		var lb: Label3D = pops[i]
		if float(pop_life[i]) <= 0.0:
			lb.visible = false
			continue
		lb.modulate.a = minf(1.0, float(pop_life[i]) * 2.0)
		lb.position.y = float(pop_base_y[i]) + (1.3 - float(pop_life[i])) * 1.1
	# camera
	var fx: float = world_w * 0.5
	if phase == "run":
		var sum: float = 0.0
		var n: int = 0
		for pi in pieces:
			var pp: Piece = pi
			if pp.t == "ball" and pp.vx * pp.vx + pp.vy * pp.vy > 1.0:
				sum += pp.bx
				n += 1
			elif pp.t == "domino" and pp.st == 1:
				sum += pp.x
				n += 1
		if n > 0:
			fx = world_w * 0.5 + (sum / float(n) - world_w * 0.5) * 0.22
	var tz: float = 21.0
	var tcx: float = fx
	var tlx: float = fx
	if finale_t > 0.0:
		finale_t += dt
		var kk: float = minf(1.0, finale_t / 2.2)
		var ee: float = kk * kk * (3.0 - 2.0 * kk)
		tz = 21.0 - 4.5 * ee
		tcx = fx + (wheel_x - fx) * 0.55 * ee
		tlx = tcx
	cam_pos.x += (tcx - cam_pos.x) * minf(1.0, dt * 2.5)
	cam_pos.z += (tz - cam_pos.z) * minf(1.0, dt * 2.5)
	cam_look_x += (tlx - cam_look_x) * minf(1.0, dt * 3.0)
	shake = maxf(0.0, shake - dt * 0.9)
	var rp: Vector3 = Vector3(cam_pos.x + (randf() - 0.5) * shake, 4.2 + (randf() - 0.5) * shake, cam_pos.z)
	camera.look_at_from_position(rp, Vector3(cam_look_x, 2.7, 0.0), Vector3.UP)
