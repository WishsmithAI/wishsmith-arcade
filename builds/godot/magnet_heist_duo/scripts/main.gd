# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
# MIT License - Wishsmith
## Polaris Magnet Vault - North/South magnet co-op heist (Godot 4.4). Same 1/120 s magnet sim as the web build.
## P1 (knight, North +) and P2 (wizard, South -) toggle PULL/PUSH with Space / Enter.

const RECIPE_JSON: String = """{"id":"magnet_heist_duo","title":"Polaris Magnet Vault","genre":"magnet_heist_duo","theme":{"sky":"#312e81","ground":"#475569","accent":"#fbbf24"},"params":{"gravity":28,"moveSpeed":7,"accelGround":70,"accelAir":30,"friction":60,"airDrag":2,"overDrag":0.5,"jumpVel":11.6,"jumpCut":70,"fallMax":30,"coyote":0.1,"jumpBuffer":0.12,"playerW":0.8,"playerH":1.7,"crateSize":0.9,"crateMass":1.6,"keyMass":0.6,"crateFriction":14,"lives":3,"comboMax":8,"comboTime":3,"fallPenalty":4,"flingMin":3,"flingDist":4,"scoreFling":250,"scoreUnlock":300,"scoreVault":400,"scoreChest":1000,"scoreCoin":100,"scoreTimeBonus":4,"coinR":1,"keyReachX":1.8,"vaultRange":5.5,"vaultCharge":1,"clearDelay":3,"magnet":{"k":620,"soft":1.2,"cap":26,"range":11,"groundK":0.12,"damp":3,"dampRange":5,"vmax":18,"p1":{"body":0.9,"crate":1,"key":1.3},"p2":{"body":1,"crate":0.3,"key":0.2}},"stages":[{"name":"Lodestone Lobby","time":120,"width":66,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,22,4],[21,-4,16,4],[37,-4,26,6.6],[63,-4,3,16],[-8,-4,2,16],[42,5.6,3,0.5]],"doors":[[52,2.6,0.8,6,"key"],[58,2.6,0.9,6,"vault"]],"crates":[[28,0]],"keys":[[43.5,6.1,0]],"saws":[[46,3.2,49.5,3.2,3.6,0,0.6]],"coins":[[5,1.2],[8,1.2],[11,1.2],[18.5,3.4],[24,1.2],[31,1.2],[34,1.2],[39.5,4],[41.5,4],[46,5.2],[49,4.2],[55,4],[60,4]],"chest":[61.2,2.6],"cps":[[22.5,0],[38.5,2.6]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":61.2}},{"if":[["d0",">",0.5]],"do":{"go":56,"mode":"pull"}},{"if":[["ax",">",38.2],["kx0",">",44],["ky0","<",4.6]],"do":{"go":50.4,"mode":"pull"}},{"if":[["ax",">",38.2],["kt0","<",0.5],["kx0","<",37.8],["ky0","<",3.5]],"do":{"go":38.3,"mode":"pull"}},{"if":[["ax",">",38.2],["py","<",1.5]],"do":{"go":38.8,"mode":"pull"}},{"if":[["ax",">",38.2]],"do":{"go":44.8,"mode":"pull"}},{"if":[["ay","<",1],["ax",">",30],["px",">",38.2]],"do":{"go":38.2,"jump":true}},{"if":[["cx0","<",35.4],["ax",">","cx0"]],"do":{"goF":"cx0","off":-1,"hop":false,"mode":"pull"}},{"if":[["cx0","<",35.4],["ax",">",17]],"do":{"go":38,"hop":false,"mode":"pull"}},{"do":{"go":40,"jumpAt":15.8,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":61.2}},{"if":[["d0",">",0.5]],"do":{"go":56.2,"mode":"pull"}},{"if":[["ax",">",38.2],["px",">",38.2]],"do":{"follow":-4.5,"mode":"pull"}},{"if":[["ax",">",38.2]],"do":{"go":39.2,"mode":"pull"}},{"if":[["px",">",38.2],["ay","<",1.5]],"do":{"go":38,"mode":"pull"}},{"do":{"follow":-2,"mode":"push"}}]},{"name":"Chasm Crossing","time":140,"width":76,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,22,4],[27,-4,19,4],[46.8,-4,5.2,4],[58,-4,18,4],[76,-4,3,16],[-8,-4,2,16],[33,5,3,0.5]],"doors":[[46.4,0,0.8,6,"key"],[67,0,0.9,6,"vault"]],"crates":[[29,0],[44,0]],"keys":[[34.5,5.5,0]],"saws":[[30.5,0.6,35,0.6,3,0,0.6],[38,0.6,43,0.6,3.4,0.5,0.6]],"coins":[[5,1.2],[9,1.2],[13,1.2],[18,3.6],[21.5,4.4],[25,3.6],[29,1.2],[37,1.2],[41,1.2],[44,1.2],[49,1.2],[53,3.8],[57,4.4],[60,3.6],[64,1.2],[70,1.2]],"chest":[72.5,0],"cps":[[28,0],[47.6,0]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5]],"do":{"go":58.8,"mode":"pull"}},{"if":[["d0",">",0.5],["ax",">",46.8],["px","<",48.5]],"do":{"go":50.4,"mode":"pull"}},{"if":[["d0",">",0.5]],"do":{"go":59,"jumpAt":51.4,"jr":0.3,"mode":"pull"}},{"if":[["ax",">",27],["kt0","<",0.5],["kx0",">",36.8],["ky0","<",3]],"do":{"go":45.2,"mode":"pull"}},{"if":[["ax",">",27],["kt0","<",0.5]],"do":{"go":38.5,"mode":"pull"}},{"do":{"go":40,"jumpAt":15.6,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["d0",">",0.5],["ax",">",57.5]],"do":{"go":63,"mode":"pull"}},{"if":[["d0",">",0.5],["px",">",57.5]],"do":{"go":64,"jumpAt":51.4,"jr":0.3,"mode":"push"}},{"if":[["d0",">",0.5]],"do":{"follow":-2,"mode":"push"}},{"if":[["ax",">",27],["px",">",27]],"do":{"follow":-3.5,"mode":"push"}},{"if":[["ax","<",16.5],["px",">",28]],"do":{"go":40,"jumpAt":15.6,"jr":0.3,"mode":"push"}},{"do":{"follow":-2,"mode":"push"}}]},{"name":"Saw Gallery Heist","time":160,"width":80,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,16,4],[21,-4,11,4],[32,-4,4,6],[38,-4,4,8],[44,-4,6,10],[57,-4,19,10],[76,-4,3,22],[-8,-4,2,16],[45,9.6,3,0.5]],"doors":[[62,6,0.8,6,"key"],[68,6,0.9,6,"vault"]],"crates":[[24,0],[40,4]],"keys":[[46.5,10.1,0]],"saws":[[26,0.6,30.5,0.6,2.8,0,0.6],[32.7,2.6,35.3,2.6,2.2,0.2,0.6],[38.7,4.6,41.3,4.6,2.6,0.5,0.6],[59,6.6,61,6.6,2.4,0.3,0.6]],"coins":[[4,1.2],[8,1.2],[15.5,4.2],[24,3.2],[29,1.2],[34,3.4],[40,5.4],[46,7.4],[47.5,8.2],[53.5,9.6],[59,7.8],[64,7.2],[70,7.2],[73,7.2]],"chest":[72.5,6],"cps":[[22,0],[33,2],[45,6],[58,6]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5],["d0","<",0.5]],"do":{"go":58.8,"mode":"pull"}},{"if":[["ax",">",57.5]],"do":{"go":64.5,"mode":"pull"}},{"if":[["ax",">",44],["kt0","<",0.5],["kx0","<",48.2]],"do":{"go":49.2,"mode":"pull"}},{"if":[["ax",">",44],["px","<",46]],"do":{"go":49,"mode":"pull"}},{"if":[["ax",">",44]],"do":{"go":59,"jumpAt":49.5,"jr":0.3,"mode":"pull"}},{"if":[["ax",">",20]],"do":{"go":49,"edge":true,"mode":"pull"}},{"do":{"go":30,"jumpAt":9.5,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5],["d0",">",0.5]],"do":{"go":64.5,"mode":"pull"}},{"if":[["ax",">",57.5]],"do":{"follow":-4,"mode":"push"}},{"if":[["px",">",57.5],["ax",">",44]],"do":{"go":59,"jumpAt":49.5,"jr":0.3,"mode":"push"}},{"if":[["ax",">",44]],"do":{"follow":-2,"mode":"push"}},{"if":[["px",">",32],["ax",">",20]],"do":{"go":49,"edge":true,"mode":"push"}},{"if":[["ax","<",10.5],["px",">",21]],"do":{"go":30,"jumpAt":9.5,"jr":0.3,"mode":"push"}},{"do":{"follow":-2,"mode":"push"}}]}]}}"""
const DT: float = 1.0 / 120.0

class Rect extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var w: float = 1.0
	var h: float = 1.0
	var kind: String = ""
	var open: bool = false
	var prog: float = 0.0
	var charge: float = 0.0
	var near: bool = false

class Body extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var w: float = 0.9
	var h: float = 0.9
	var m: float = 1.0
	var vx: float = 0.0
	var vy: float = 0.0
	var ground: bool = false
	var wall: bool = false
	var ox: float = 0.0
	var oy: float = 0.0
	var idx: int = 0
	var mode: int = 1
	var stun: float = 0.0
	var inv: float = 0.0
	var coyote: float = 0.0
	var jump_buf: float = 0.0
	var jump_held: bool = false
	var face: int = 1
	var assist: float = 0.0
	var take_x: float = 0.0
	var was_ground: bool = true
	var ai_j: bool = false
	var ai_cool: float = 0.0
	var air: float = 0.0
	var door: int = 0
	var taken: bool = false

class Inp extends RefCounted:
	var dir: int = 0
	var jump: bool = false
	var toggle: bool = false

class Actor extends RefCounted:
	var root: Node3D
	var pivot: Node3D
	var fb: Node3D
	var mag: Node3D
	var aura: MeshInstance3D
	var light: OmniLight3D
	var label: Label3D
	var body: CharacterBody3D = null
	var label_txt: String = ""
	var anim: AnimationPlayer = null
	var clips: Dictionary = {}
	var cur: String = ""
	var has_glb: bool = false
	var sx: float = 1.0
	var sy: float = 1.0

# ---- params (recipe.params) ----
var P: Dictionary = {}
var M: Dictionary = {}
var stages: Array = []
var pv_gravity: float = 28.0
var pv_move: float = 7.0
var pv_acc_ground: float = 70.0
var pv_acc_air: float = 30.0
var pv_friction: float = 60.0
var pv_air_drag: float = 2.0
var pv_over_drag: float = 0.5
var pv_jump_vel: float = 11.6
var pv_jump_cut: float = 70.0
var pv_fall_max: float = 30.0
var pv_coyote: float = 0.1
var pv_jump_buffer: float = 0.12
var pv_pw: float = 0.8
var pv_ph: float = 1.7
var pv_crate_size: float = 0.9
var pv_crate_mass: float = 1.6
var pv_key_mass: float = 0.6
var pv_crate_friction: float = 14.0
var pv_lives: int = 3
var pv_combo_max: int = 8
var pv_combo_time: float = 3.0
var pv_fall_penalty: float = 4.0
var pv_fling_min: float = 3.0
var pv_fling_dist: float = 4.0
var pv_sc_fling: float = 250.0
var pv_sc_unlock: float = 300.0
var pv_sc_vault: float = 400.0
var pv_sc_chest: float = 1000.0
var pv_sc_coin: float = 100.0
var pv_sc_time: float = 4.0
var pv_coin_r: float = 1.0
var pv_key_reach: float = 1.8
var pv_vault_range: float = 5.5
var pv_vault_charge: float = 1.0
var pv_clear_delay: float = 3.0
var m_k: float = 620.0
var m_soft: float = 1.2
var m_cap: float = 26.0
var m_range: float = 11.0
var m_ground_k: float = 0.12
var m_damp: float = 3.0
var m_damp_range: float = 5.0
var m_vmax: float = 18.0
var g_body: Array = [0.9, 1.0]
var g_crate: Array = [1.0, 0.3]
var g_key: Array = [1.3, 0.2]
var ma_f: float = 0.0
var ma_ux: float = 0.0
var ma_uy: float = 0.0
var ma_d: float = 0.0

# ---- sim state ----
var st: Dictionary = {}
var s_stage: int = 0
var s_score: int = 0
var s_combo: int = 1
var s_combo_t: float = 0.0
var s_lives: int = 3
var s_phase: String = "play"
var s_phase_t: float = 0.0
var s_time: float = 0.0
var s_total: float = 0.0
var s_time_left: float = 0.0
var s_cp: int = -1
var s_flings: int = 0
var s_unlocks: int = 0
var s_coins_got: int = 0
var plats: Array = []
var doors: Array = []
var solids: Array = []
var crates: Array = []
var keys_arr: Array = []
var saws: Array = []
var coins: Array = []
var chest_x: float = 0.0
var chest_y: float = 0.0
var chest_open: bool = false
var pl: Array = []
var links: Array = []
var events: Array = []
var ai_inp: Array = []
var ins: Array = []

# ---- view / input state ----
var sfx = null
var cam: Camera3D
var sun: DirectionalLight3D
var stage_root: Node3D
var actors: Array = []
var field_mesh: ImmediateMesh
var field_inst: MeshInstance3D
var hud_title: Label
var hud_sub: Label
var hud_score: Label
var hud_hint: Label
var toast_text: String = ""
var toast_t: float = 0.0
var ai_on: bool = true
var p1_auto: bool = false
var seen_p1: bool = false
var seen_p2: bool = false
var idle_t: float = 0.0
var acc: float = 0.0
var view_t: float = 0.0
var shake: float = 0.0
var cam_t: Vector3 = Vector3(10, 3, 0)
var cam_p: Vector3 = Vector3(10, 6, 20)
var prev_keys: Dictionary = {}
var pend_toggle: Array = [false, false]
var hin: Array = []
var bark_player: AudioStreamPlayer
var bark_at: Dictionary = {}
var particles: Array = []
var part_head: int = 0
var pops: Array = []
var pop_head: int = 0
var v_crates: Array = []
var v_keys: Array = []
var v_doors: Array = []
var v_saws: Array = []
var v_coins: Array = []
var v_chest: Node3D
var v_chest_lid: Node3D
var v_chest_anim: AnimationPlayer = null
var v_loot: Array = []
var loot_vel: Array = []
var loot_life: Array = []
var dbg: bool = false
var dbg_frames: int = 0
var bg_rings: Array = []
var mat_gold: StandardMaterial3D
var mat_steel: StandardMaterial3D
var mat_dark: StandardMaterial3D

const POLE_COLORS: Array = [Color(1.0, 0.32, 0.22), Color(0.25, 0.55, 1.0)]

func _pf(d: Dictionary, key: String, def: float) -> float:
	return float(d.get(key, def))

func _cache_params() -> void:
	pv_gravity = _pf(P, "gravity", 28.0)
	pv_move = _pf(P, "moveSpeed", 7.0)
	pv_acc_ground = _pf(P, "accelGround", 70.0)
	pv_acc_air = _pf(P, "accelAir", 30.0)
	pv_friction = _pf(P, "friction", 60.0)
	pv_air_drag = _pf(P, "airDrag", 2.0)
	pv_over_drag = _pf(P, "overDrag", 0.5)
	pv_jump_vel = _pf(P, "jumpVel", 11.6)
	pv_jump_cut = _pf(P, "jumpCut", 70.0)
	pv_fall_max = _pf(P, "fallMax", 30.0)
	pv_coyote = _pf(P, "coyote", 0.1)
	pv_jump_buffer = _pf(P, "jumpBuffer", 0.12)
	pv_pw = _pf(P, "playerW", 0.8)
	pv_ph = _pf(P, "playerH", 1.7)
	pv_crate_size = _pf(P, "crateSize", 0.9)
	pv_crate_mass = _pf(P, "crateMass", 1.6)
	pv_key_mass = _pf(P, "keyMass", 0.6)
	pv_crate_friction = _pf(P, "crateFriction", 14.0)
	pv_lives = int(_pf(P, "lives", 3.0))
	pv_combo_max = int(_pf(P, "comboMax", 8.0))
	pv_combo_time = _pf(P, "comboTime", 3.0)
	pv_fall_penalty = _pf(P, "fallPenalty", 4.0)
	pv_fling_min = _pf(P, "flingMin", 3.0)
	pv_fling_dist = _pf(P, "flingDist", 4.0)
	pv_sc_fling = _pf(P, "scoreFling", 250.0)
	pv_sc_unlock = _pf(P, "scoreUnlock", 300.0)
	pv_sc_vault = _pf(P, "scoreVault", 400.0)
	pv_sc_chest = _pf(P, "scoreChest", 1000.0)
	pv_sc_coin = _pf(P, "scoreCoin", 100.0)
	pv_sc_time = _pf(P, "scoreTimeBonus", 4.0)
	pv_coin_r = _pf(P, "coinR", 1.0)
	pv_key_reach = _pf(P, "keyReachX", 1.8)
	pv_vault_range = _pf(P, "vaultRange", 5.5)
	pv_vault_charge = _pf(P, "vaultCharge", 1.0)
	pv_clear_delay = _pf(P, "clearDelay", 3.0)
	M = P.get("magnet", {})
	m_k = _pf(M, "k", 620.0)
	m_soft = _pf(M, "soft", 1.2)
	m_cap = _pf(M, "cap", 26.0)
	m_range = _pf(M, "range", 11.0)
	m_ground_k = _pf(M, "groundK", 0.12)
	m_damp = _pf(M, "damp", 3.0)
	m_damp_range = _pf(M, "dampRange", 5.0)
	m_vmax = _pf(M, "vmax", 18.0)
	var p1: Dictionary = M.get("p1", {})
	var p2: Dictionary = M.get("p2", {})
	g_body = [_pf(p1, "body", 0.9), _pf(p2, "body", 1.0)]
	g_crate = [_pf(p1, "crate", 1.0), _pf(p2, "crate", 0.3)]
	g_key = [_pf(p1, "key", 1.3), _pf(p2, "key", 0.2)]

# ---- tiny helpers ----
func ev(type: String, a: Variant = 0, b: Variant = 0, c: Variant = 0) -> void:
	if events.size() < 96:
		events.append({"t": type, "a": a, "b": b, "c": c})

func approach(v: float, t: float, d: float) -> float:
	if v < t:
		return minf(t, v + d)
	return maxf(t, v - d)

func mk_body(x: float, y: float, w: float, h: float, m: float) -> Body:
	var b := Body.new()
	b.x = x
	b.y = y
	b.w = w
	b.h = h
	b.m = m
	b.ox = x
	b.oy = y
	return b

func mk_player(i: int, x: float, y: float) -> Body:
	var p: Body = mk_body(x, y, pv_pw, pv_ph, 1.0)
	p.idx = i
	p.take_x = x
	return p

func ovl(a: Body, r: Rect) -> bool:
	return a.x + a.w * 0.5 > r.x and a.x - a.w * 0.5 < r.x + r.w and a.y + a.h > r.y and a.y < r.y + r.h

func ovb(a: Body, b: Body) -> bool:
	return absf(a.x - b.x) < (a.w + b.w) * 0.5 and a.y + a.h > b.y and a.y < b.y + b.h

func rebuild_solids() -> void:
	solids = plats.duplicate()
	for d in doors:
		var dr: Rect = d
		if not dr.open:
			solids.append(dr)

func new_game() -> void:
	s_stage = 0
	s_score = 0
	s_combo = 1
	s_combo_t = 0.0
	s_lives = pv_lives
	s_phase = "play"
	s_phase_t = 0.0
	s_time = 0.0
	s_total = 0.0
	s_flings = 0
	s_unlocks = 0
	s_coins_got = 0
	load_stage(0)

func _arr_f(a: Array, i: int, def: float) -> float:
	if i < a.size():
		return float(a[i])
	return def

func load_stage(si: int) -> void:
	st = stages[si]
	s_stage = si
	s_phase = "play"
	s_phase_t = 0.0
	s_time = 0.0
	s_time_left = float(st.get("time", 120.0))
	s_cp = -1
	plats = []
	for a in st.get("plats", []):
		var pa: Array = a
		var r := Rect.new()
		r.x = _arr_f(pa, 0, 0.0)
		r.y = _arr_f(pa, 1, 0.0)
		r.w = _arr_f(pa, 2, 1.0)
		r.h = _arr_f(pa, 3, 1.0)
		plats.append(r)
	doors = []
	for a in st.get("doors", []):
		var da: Array = a
		var d := Rect.new()
		d.x = _arr_f(da, 0, 0.0)
		d.y = _arr_f(da, 1, 0.0)
		d.w = _arr_f(da, 2, 1.0)
		d.h = _arr_f(da, 3, 1.0)
		d.kind = str(da[4]) if da.size() > 4 else "key"
		doors.append(d)
	crates = []
	for a in st.get("crates", []):
		var ca: Array = a
		crates.append(mk_body(_arr_f(ca, 0, 0.0), _arr_f(ca, 1, 0.0), pv_crate_size, pv_crate_size, pv_crate_mass))
	keys_arr = []
	for a in st.get("keys", []):
		var ka: Array = a
		var kb: Body = mk_body(_arr_f(ka, 0, 0.0), _arr_f(ka, 1, 0.0), 0.5, 0.5, pv_key_mass)
		kb.door = int(_arr_f(ka, 2, 0.0))
		keys_arr.append(kb)
	saws = []
	for a in st.get("saws", []):
		var sa: Array = a
		saws.append({"ax": _arr_f(sa, 0, 0.0), "ay": _arr_f(sa, 1, 0.0), "bx": _arr_f(sa, 2, 0.0), "by": _arr_f(sa, 3, 0.0),
			"per": _arr_f(sa, 4, 3.0), "ph": _arr_f(sa, 5, 0.0), "r": _arr_f(sa, 6, 0.6), "x": _arr_f(sa, 0, 0.0), "y": _arr_f(sa, 1, 0.0), "ang": 0.0})
	coins = []
	for a in st.get("coins", []):
		var oa: Array = a
		coins.append({"x": _arr_f(oa, 0, 0.0), "y": _arr_f(oa, 1, 0.0), "taken": false})
	var cha: Array = st.get("chest", [0.0, 0.0])
	chest_x = _arr_f(cha, 0, 0.0)
	chest_y = _arr_f(cha, 1, 0.0)
	chest_open = false
	var sp: Array = st.get("spawn", [[2.0, 0.0], [0.5, 0.0]])
	var s0: Array = sp[0]
	var s1: Array = sp[1]
	pl = [mk_player(0, _arr_f(s0, 0, 2.0), _arr_f(s0, 1, 0.0)), mk_player(1, _arr_f(s1, 0, 0.5), _arr_f(s1, 1, 0.0))]
	links = []
	rebuild_solids()
	ev("stage", si)

func resolve_x(b: Body) -> void:
	b.wall = false
	for s in solids:
		var r: Rect = s
		if not ovl(b, r):
			continue
		if b.vx > 0.0 or (b.vx == 0.0 and b.x < r.x + r.w * 0.5):
			b.x = r.x - b.w * 0.5
		else:
			b.x = r.x + r.w + b.w * 0.5
		b.vx = 0.0
		b.wall = true

func resolve_y(b: Body) -> void:
	for s in solids:
		var r: Rect = s
		if not ovl(b, r):
			continue
		if b.vy <= 0.0:
			b.y = r.y + r.h
			b.ground = true
		else:
			b.y = r.y - b.h
		b.vy = 0.0

func mag_acc(sx: float, sy: float, tx: float, ty: float, gain: float) -> float:
	var dx: float = sx - tx
	var dy: float = sy - ty
	var d2: float = dx * dx + dy * dy
	var d: float = sqrt(d2)
	if d > m_range or d < 0.001:
		ma_f = 0.0
		return 0.0
	var f: float = m_k / (d2 + m_soft * m_soft)
	if f > m_cap:
		f = m_cap
	f *= clampf((m_range - d) / (m_range * 0.35), 0.0, 1.0) * gain
	ma_f = f
	ma_ux = dx / d
	ma_uy = dy / d
	ma_d = d
	return f

func pull_on(t: Body, tcy: float, si: int, mode: int, gain: float, mass: float, dt: float, kind: String, idx: int) -> void:
	var src: Body = pl[si]
	var f: float = mag_acc(src.x, src.y + src.h * 0.55, t.x, tcy, gain)
	if f <= 0.01:
		return
	var a: float = f / mass * float(mode)
	if kind == "p":
		var tg: float = m_ground_k if t.ground else 1.0
		var sg: float = 1.0 if src.ground else m_ground_k
		a *= tg * sg
	t.vx += ma_ux * a * dt
	t.vy += ma_uy * a * dt
	if mode > 0 and ma_d < m_damp_range:
		var k: float = exp(-m_damp * (1.0 - ma_d / m_damp_range) * dt)
		t.vx *= k
		t.vy = t.vy * (k * 0.5 + 0.5)
	var sp: float = sqrt(t.vx * t.vx + t.vy * t.vy)
	if sp > m_vmax:
		t.vx *= m_vmax / sp
		t.vy *= m_vmax / sp
	if kind == "p" and not t.ground:
		t.assist += f / mass * dt
	if links.size() < 24:
		links.append({"s": si, "k": kind, "i": idx, "f": f / m_cap, "mode": mode, "x": t.x, "y": tcy})

func apply_magnets(dt: float) -> void:
	for si in range(2):
		var src: Body = pl[si]
		var o: Body = pl[1 - si]
		pull_on(o, o.y + o.h * 0.5, si, src.mode, float(g_body[si]), 1.0, dt, "p", 1 - si)
		for c in range(crates.size()):
			var cr: Body = crates[c]
			pull_on(cr, cr.y + cr.h * 0.5, si, src.mode, float(g_crate[si]), cr.m, dt, "c", c)
		for k in range(keys_arr.size()):
			var ky: Body = keys_arr[k]
			if not ky.taken:
				pull_on(ky, ky.y + ky.h * 0.5, si, src.mode, float(g_key[si]), ky.m, dt, "k", k)

func step_player(i: int, dt: float, inp: Inp) -> void:
	var p: Body = pl[i]
	p.stun = maxf(0.0, p.stun - dt)
	p.inv = maxf(0.0, p.inv - dt)
	var dir: int = 0 if p.stun > 0.0 else inp.dir
	if inp.toggle:
		p.mode = -p.mode
		ev("toggle", i, p.mode)
	if dir != 0:
		p.face = dir
	if dir != 0:
		if absf(p.vx) > pv_move and float(dir) * p.vx > 0.0:
			p.vx *= exp(-pv_over_drag * dt)
		else:
			p.vx = approach(p.vx, float(dir) * pv_move, (pv_acc_ground if p.ground else pv_acc_air) * dt)
	elif p.stun <= 0.0:
		p.vx = approach(p.vx, 0.0, (pv_friction if p.ground else pv_air_drag) * dt)
	if inp.jump and not p.jump_held and p.stun <= 0.0:
		p.jump_buf = pv_jump_buffer
	p.jump_held = inp.jump
	p.jump_buf -= dt
	p.coyote = pv_coyote if p.ground else p.coyote - dt
	if p.jump_buf > 0.0 and p.coyote > 0.0:
		p.vy = pv_jump_vel
		p.ground = false
		p.coyote = 0.0
		p.jump_buf = 0.0
		p.take_x = p.x
		ev("jump", i)
	if not inp.jump and p.vy > 3.5:
		p.vy -= pv_jump_cut * dt
	p.vy = maxf(-pv_fall_max, p.vy - pv_gravity * dt)

func integrate_player(i: int, dt: float) -> void:
	var p: Body = pl[i]
	p.x += p.vx * dt
	resolve_x(p)
	for c in crates:
		var cr: Body = c
		if not ovb(p, cr):
			continue
		var dr: int = 1
		if p.vx != 0.0:
			dr = 1 if p.vx > 0.0 else -1
		else:
			dr = 1 if p.x < cr.x else -1
		if dr > 0:
			cr.x = p.x + p.w * 0.5 + cr.w * 0.5
		else:
			cr.x = p.x - p.w * 0.5 - cr.w * 0.5
		cr.vx = p.vx * 0.9
		resolve_x(cr)
		if ovb(p, cr):
			if dr > 0:
				p.x = cr.x - cr.w * 0.5 - p.w * 0.5
			else:
				p.x = cr.x + cr.w * 0.5 + p.w * 0.5
			p.vx = 0.0
			p.wall = true
	var pb: float = p.y
	p.y += p.vy * dt
	p.was_ground = p.ground
	p.ground = false
	resolve_y(p)
	if not p.ground:
		if p.was_ground:
			p.take_x = p.x
			p.air = 0.0
		p.air += dt
	for c in crates:
		var cr2: Body = c
		if not ovb(p, cr2):
			continue
		if p.vy <= 0.0 and pb >= cr2.y + cr2.h - 0.3:
			p.y = cr2.y + cr2.h
			p.vy = 0.0
			p.ground = true
		elif p.vy > 0.0:
			p.y = cr2.y - p.h
			p.vy = 0.0
	if p.ground and not p.was_ground:
		ev("land", i)
		if p.assist >= pv_fling_min and p.air >= 0.45 and absf(p.x - p.take_x) >= pv_fling_dist:
			s_flings += 1
			add_score(pv_sc_fling, p.x, p.y + 2.2, "FLING!")
			ev("fling", i)
	if p.ground:
		p.assist = 0.0

func step_body(b: Body, dt: float) -> void:
	if b.y < -9.0:
		b.x = b.ox
		b.y = b.oy
		b.vx = 0.0
		b.vy = 0.0
		ev("respawnObj", b.x, b.y)
	b.vy = maxf(-pv_fall_max, b.vy - pv_gravity * dt)
	if b.ground:
		b.vx = approach(b.vx, 0.0, pv_crate_friction * dt)
	else:
		b.vx *= exp(-0.2 * dt)
	b.x += b.vx * dt
	resolve_x(b)
	var was_g: bool = b.ground
	b.y += b.vy * dt
	b.ground = false
	resolve_y(b)
	if b.ground and not was_g and b.vy == 0.0 and b.m > 1.0:
		ev("thud", b.x, b.y)

func step_crates(dt: float) -> void:
	for c in crates:
		step_body(c, dt)
	for k in keys_arr:
		var kb: Body = k
		if not kb.taken:
			step_body(kb, dt)
	for a in range(crates.size()):
		for b in range(a + 1, crates.size()):
			var ca: Body = crates[a]
			var cb: Body = crates[b]
			if not ovb(ca, cb):
				continue
			var ox: float = (ca.w + cb.w) * 0.5 - absf(ca.x - cb.x)
			var oy: float = minf(ca.y + ca.h, cb.y + cb.h) - maxf(ca.y, cb.y)
			if oy < ox:
				var top: Body = ca if ca.y > cb.y else cb
				var low: Body = cb if ca.y > cb.y else ca
				top.y = low.y + low.h
				if top.vy < 0.0:
					top.vy = 0.0
				top.ground = true
			else:
				var s: float = -1.0 if ca.x < cb.x else 1.0
				ca.x += s * ox * 0.5
				cb.x -= s * ox * 0.5
				var v: float = (ca.vx + cb.vx) * 0.5
				ca.vx = v
				cb.vx = v

func add_score(n: float, x: float, y: float, label: String) -> void:
	var v: int = roundi(n * float(s_combo))
	s_score += v
	ev("pop", label + " +" + str(v), x, y)

func bump_combo() -> void:
	s_combo = mini(pv_combo_max, s_combo + 1)
	s_combo_t = pv_combo_time

func respawn(p: Body, penalty: bool) -> void:
	var cps: Array = st.get("cps", [])
	var c: Array
	if s_cp >= 0 and s_cp < cps.size():
		c = cps[s_cp]
	else:
		var sp: Array = st.get("spawn", [[2.0, 0.0], [0.5, 0.0]])
		c = sp[p.idx]
	p.x = _arr_f(c, 0, 0.0) + (-0.5 if p.idx == 0 else 0.5)
	p.y = _arr_f(c, 1, 0.0) + 0.2
	p.vx = 0.0
	p.vy = 0.0
	p.stun = 0.35
	p.inv = 1.0
	p.assist = 0.0
	if penalty:
		s_time_left = maxf(1.0, s_time_left - pv_fall_penalty)
		s_score = maxi(0, s_score - 100)
		s_combo = 1
		ev("fall", p.idx)

func saw_pos(s: Dictionary, t: float) -> void:
	var u: float = 0.5 - 0.5 * cos(6.2831853 * (t / float(s["per"]) + float(s["ph"])))
	s["x"] = float(s["ax"]) + (float(s["bx"]) - float(s["ax"])) * u
	s["y"] = float(s["ay"]) + (float(s["by"]) - float(s["ay"])) * u
	s["ang"] = t * 9.0

func step_world(dt: float) -> void:
	s_time += dt
	if s_combo_t > 0.0:
		s_combo_t -= dt
		if s_combo_t <= 0.0:
			s_combo = 1
	for sw in saws:
		saw_pos(sw, s_time)
		var sr: float = float(sw["r"])
		for i in range(2):
			var p: Body = pl[i]
			if p.inv > 0.0:
				continue
			var nx: float = clampf(float(sw["x"]), p.x - p.w * 0.5, p.x + p.w * 0.5)
			var ny: float = clampf(float(sw["y"]), p.y, p.y + p.h)
			var dx: float = float(sw["x"]) - nx
			var dy: float = float(sw["y"]) - ny
			if dx * dx + dy * dy < sr * sr:
				p.stun = 0.45
				p.inv = 1.3
				p.vx = (-1.0 if p.x < float(sw["x"]) else 1.0) * 8.0
				p.vy = 7.5
				p.ground = false
				p.assist = 0.0
				s_combo = 1
				s_score = maxi(0, s_score - 50)
				ev("hurt", i)
	for k in keys_arr:
		var ky: Body = k
		if ky.taken:
			continue
		if ky.door < 0 or ky.door >= doors.size():
			continue
		var d: Rect = doors[ky.door]
		if d.open:
			continue
		var kdx: float = ky.x - (d.x + d.w * 0.5)
		var kdy: float = (ky.y + 0.25) - (d.y + d.h * 0.5)
		if absf(kdx) < pv_key_reach and absf(kdy) < d.h * 0.5 + 0.5:
			ky.taken = true
			d.open = true
			s_unlocks += 1
			rebuild_solids()
			add_score(pv_sc_unlock, d.x, d.y + d.h + 0.5, "UNLOCKED!")
			bump_combo()
			ev("unlock", ky.door)
	var p2: Body = pl[1]
	for di in range(doors.size()):
		var vd: Rect = doors[di]
		if vd.kind != "vault" or vd.open:
			continue
		var vdx: float = (vd.x + vd.w * 0.5) - p2.x
		var vdy: float = (vd.y + vd.h * 0.5) - (p2.y + 0.8)
		var near: bool = sqrt(vdx * vdx + vdy * vdy) < pv_vault_range and p2.mode > 0
		if near:
			vd.charge = minf(pv_vault_charge, vd.charge + dt)
		else:
			vd.charge = maxf(0.0, vd.charge - dt * 0.7)
		vd.near = near
		if vd.charge >= pv_vault_charge:
			vd.open = true
			rebuild_solids()
			s_unlocks += 1
			add_score(pv_sc_vault, vd.x, vd.y + vd.h + 0.5, "VAULT OPEN!")
			bump_combo()
			ev("vault", di)
	if not chest_open:
		var vaults_open: bool = true
		for dd in doors:
			var dr: Rect = dd
			if dr.kind == "vault" and not dr.open:
				vaults_open = false
		if vaults_open:
			for i in range(2):
				var p: Body = pl[i]
				if absf(p.x - chest_x) < 1.5 and absf(p.y - chest_y) < 1.5:
					chest_open = true
					var bonus: int = roundi(s_time_left * pv_sc_time)
					s_score += bonus
					add_score(pv_sc_chest, chest_x, chest_y + 2.5, "LOOT!")
					ev("chest", i, bonus)
					s_phase = "won" if s_stage >= stages.size() - 1 else "clear"
					s_phase_t = 0.0
					ev(s_phase)
					break
	for c in range(coins.size()):
		var co: Dictionary = coins[c]
		if co["taken"]:
			continue
		for i in range(2):
			var p: Body = pl[i]
			var cdx: float = float(co["x"]) - p.x
			var cdy: float = float(co["y"]) - (p.y + p.h * 0.5)
			if cdx * cdx + cdy * cdy < pv_coin_r * pv_coin_r:
				co["taken"] = true
				s_coins_got += 1
				bump_combo()
				add_score(pv_sc_coin, float(co["x"]), float(co["y"]) + 0.6, "COIN")
				ev("coin", c, i)
				break
	var cps: Array = st.get("cps", [])
	for i in range(2):
		var p: Body = pl[i]
		if p.ground:
			for k in range(s_cp + 1, cps.size()):
				var cp: Array = cps[k]
				if p.x > _arr_f(cp, 0, 0.0) and absf(p.y - _arr_f(cp, 1, 0.0)) < 1.0:
					s_cp = k
					ev("cp", k)
		if p.y < -9.0:
			respawn(p, true)

func step_sim(dt: float, inputs: Array) -> void:
	links = []
	s_total += dt
	if s_phase == "clear":
		s_phase_t += dt
		if s_phase_t > pv_clear_delay:
			load_stage(s_stage + 1)
	elif s_phase == "timeout":
		s_phase_t += dt
		if s_phase_t > 2.0:
			if s_lives <= 0:
				s_phase = "lost"
				ev("lost")
			else:
				load_stage(s_stage)
	elif s_phase == "play":
		s_time_left -= dt
		if s_time_left <= 0.0:
			s_time_left = 0.0
			s_lives -= 1
			s_phase = "timeout"
			s_phase_t = 0.0
			ev("timeout", s_lives)
	var live: bool = s_phase != "lost"
	var idle := Inp.new()
	for i in range(2):
		step_player(i, dt, inputs[i] if live else idle)
	apply_magnets(dt)
	for i in range(2):
		integrate_player(i, dt)
	step_crates(dt)
	step_world(dt)

# ---- AI rule engine (stage ai1 = demo P1, ai2 = helper P2) ----
func fld(name: String, i: int) -> float:
	var me: Body = pl[i]
	var ot: Body = pl[1 - i]
	match name:
		"ax":
			return me.x
		"ay":
			return me.y
		"ag":
			return 1.0 if me.ground else 0.0
		"avx":
			return me.vx
		"px":
			return ot.x
		"py":
			return ot.y
		"pg":
			return 1.0 if ot.ground else 0.0
		"pvx":
			return ot.vx
		"t":
			return s_time
		"c":
			return 1.0 if chest_open else 0.0
		"am":
			return float(me.mode)
	var pre: String = name.rstrip("0123456789")
	var digits: String = name.substr(pre.length())
	if digits == "":
		return 0.0
	var idx: int = digits.to_int()
	if pre == "d":
		if idx < doors.size():
			var d: Rect = doors[idx]
			return 1.0 if d.open else 0.0
		return 0.0
	if pre == "cx" or pre == "cy":
		if idx < crates.size():
			var c: Body = crates[idx]
			return c.x if pre == "cx" else c.y
		return 0.0
	if pre == "kx" or pre == "ky" or pre == "kt":
		if idx < keys_arr.size():
			var k: Body = keys_arr[idx]
			if pre == "kx":
				return k.x
			if pre == "ky":
				return k.y
			return 1.0 if k.taken else 0.0
	return 0.0

func cond_ok(list: Array, i: int) -> bool:
	for c in list:
		var arr: Array = c
		var v: float = fld(str(arr[0]), i)
		var rv: float = 0.0
		if typeof(arr[2]) == TYPE_STRING:
			rv = fld(str(arr[2]), i)
		else:
			rv = float(arr[2])
		var op: String = str(arr[1])
		if op == ">":
			if not (v > rv):
				return false
		elif op == "<":
			if not (v < rv):
				return false
	return true

func ai_input(i: int, dt: float) -> Inp:
	var me: Body = pl[i]
	var ot: Body = pl[1 - i]
	var inp: Inp = ai_inp[i]
	inp.dir = 0
	inp.jump = false
	inp.toggle = false
	me.ai_cool -= dt
	var rules: Array = st.get("ai2" if i == 1 else "ai1", [])
	var act: Dictionary = {}
	var found: bool = false
	for r in rules:
		var rd: Dictionary = r
		if cond_ok(rd.get("if", []), i):
			act = rd.get("do", {})
			found = true
			break
	if not found:
		act = {"follow": -2.0} if i == 1 else {"go": me.x}
	var tx: float = me.x
	if act.has("go"):
		tx = float(act["go"])
	elif act.has("goF"):
		tx = fld(str(act["goF"]), i) + float(act.get("off", 0.0))
	elif act.has("follow"):
		tx = ot.x + float(act["follow"])
	var dx: float = tx - me.x
	if absf(dx) > 0.3:
		inp.dir = 1 if dx > 0.0 else -1
	if act.has("jumpAt") and me.ground and absf(me.x - float(act["jumpAt"])) < float(act.get("jr", 0.4)):
		me.ai_j = true
	if act.get("jump", false):
		me.ai_j = me.ground or me.vy > 0.5
	if inp.dir != 0 and me.ground and not me.ai_j:
		for sw in saws:
			var sdx: float = (float(sw["x"]) - me.x) * float(inp.dir)
			if sdx > -0.5 and sdx < 2.3 and absf(float(sw["y"]) - (me.y + 0.7)) < 1.7:
				me.ai_j = true
	if act.get("edge", false) and inp.dir != 0 and me.ground and not me.ai_j:
		var ex: float = me.x + float(inp.dir) * 0.55
		var ey: float = me.y - 0.25
		var sup: bool = false
		for q in solids:
			var r2: Rect = q
			if ex > r2.x and ex < r2.x + r2.w and ey > r2.y and ey < r2.y + r2.h:
				sup = true
				break
		if not sup:
			me.ai_j = true
	if me.ai_j:
		inp.jump = true
		if not me.ground and me.vy < 0.0:
			me.ai_j = false
	elif inp.dir != 0 and me.wall and me.ground and act.get("hop", true):
		me.ai_j = true
		inp.jump = true
	if act.has("mode"):
		var want: int = 1 if str(act["mode"]) == "pull" else -1
		if me.mode != want and me.ai_cool <= 0.0:
			inp.toggle = true
			me.ai_cool = 0.4
	return inp

# ---- lifecycle ----
func _ready() -> void:
	dbg = OS.has_environment("MH_DEBUG")
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {})
	stages = P.get("stages", [])
	_cache_params()
	ai_inp = [Inp.new(), Inp.new()]
	ins = [Inp.new(), Inp.new()]
	hin = [Inp.new(), Inp.new()]
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	_setup_env()
	_make_materials()
	_make_pools()
	stage_root = Node3D.new()
	stage_root.name = "StageRoot"
	add_child(stage_root)
	_build_actors()
	_build_hud()
	new_game()
	_process_events()
	_mark_visuals_grounding(self)

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

func _setup_env() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = Color("#0b1026")
	psm.sky_horizon_color = Color("#6d5bd0")
	psm.ground_horizon_color = Color("#6d5bd0")
	psm.ground_bottom_color = Color("#1a1740")
	sky.sky_material = psm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.8
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52.0, -28.0, 0.0)
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 70.0
	add_child(sun)
	cam = Camera3D.new()
	cam.fov = 38.0
	cam.current = true
	add_child(cam)
	cam.look_at_from_position(Vector3(10.0, 6.0, 20.0), Vector3(10.0, 3.0, 0.0), Vector3.UP)
	# distant floating polarity rings for parallax depth
	for k in range(7):
		var ring := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 2.6 + float(k % 3) * 1.4
		tm.outer_radius = tm.inner_radius + 0.7
		ring.mesh = tm
		var rm := StandardMaterial3D.new()
		rm.albedo_color = Color("#ef4444") if k % 2 == 1 else Color("#3b82f6")
		rm.emission_enabled = true
		rm.emission = rm.albedo_color * 0.35
		rm.metallic = 0.7
		rm.roughness = 0.4
		ring.material_override = rm
		ring.position = Vector3(-30.0 + float(k) * 16.0, 11.0 + float(k % 3) * 5.0, -32.0 - float(k % 4) * 6.0)
		ring.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		add_child(ring)
		bg_rings.append(ring)
	for k in range(12):
		var pil := MeshInstance3D.new()
		var bm := BoxMesh.new()
		var hh: float = 14.0 + float((k * 7) % 11) * 2.0
		bm.size = Vector3(5.0, hh, 5.0)
		pil.mesh = bm
		var pm := StandardMaterial3D.new()
		pm.albedo_color = Color("#343a82")
		pm.emission_enabled = true
		pm.emission = Color("#161a4a")
		pil.material_override = pm
		pil.position = Vector3(-26.0 + float(k) * 12.0, hh * 0.5 - 8.0, -46.0 - float(k % 3) * 6.0)
		add_child(pil)

func _make_materials() -> void:
	mat_gold = StandardMaterial3D.new()
	mat_gold.albedo_color = Color("#facc15")
	mat_gold.metallic = 0.9
	mat_gold.roughness = 0.3
	mat_gold.emission_enabled = true
	mat_gold.emission = Color("#6b4e00")
	mat_steel = StandardMaterial3D.new()
	mat_steel.albedo_color = Color("#94a3b8")
	mat_steel.metallic = 0.8
	mat_steel.roughness = 0.4
	mat_dark = StandardMaterial3D.new()
	mat_dark.albedo_color = Color("#334155")
	mat_dark.metallic = 0.85
	mat_dark.roughness = 0.4

func _unshaded_add() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.vertex_color_use_as_albedo = true
	m.no_depth_test = true
	return m

func _make_pools() -> void:
	field_mesh = ImmediateMesh.new()
	field_inst = MeshInstance3D.new()
	field_inst.mesh = field_mesh
	field_inst.material_override = _unshaded_add()
	field_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	field_inst.extra_cull_margin = 200.0
	add_child(field_inst)
	var pm := _unshaded_add()
	pm.no_depth_test = false
	var sm := SphereMesh.new()
	sm.radius = 0.11
	sm.height = 0.22
	sm.radial_segments = 6
	sm.rings = 3
	sm.material = pm
	for i in range(14):
		var cp := CPUParticles3D.new()
		cp.emitting = false
		cp.one_shot = true
		cp.amount = 24
		cp.lifetime = 0.7
		cp.explosiveness = 1.0
		cp.mesh = sm
		cp.direction = Vector3(0, 1, 0)
		cp.spread = 180.0
		cp.initial_velocity_min = 2.0
		cp.initial_velocity_max = 7.0
		cp.gravity = Vector3(0, -9.0, 0)
		cp.color = Color(1, 1, 1)
		add_child(cp)
		particles.append(cp)
	for i in range(8):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.font_size = 64
		lb.pixel_size = 0.012
		lb.outline_size = 12
		lb.visible = false
		add_child(lb)
		pops.append({"n": lb, "life": 0.0, "vy": 0.0})
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)

# ---- GLB helpers ----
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
	var n: Node = doc.generate_scene(state)
	if n is Node3D:
		return n as Node3D
	return null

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

# Fit a loaded model into holder: scale to target height, feet on y=0, centred on x/z.
func _fit_model(model: Node3D, holder: Node3D, target_h: float) -> void:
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
	var sc: float = target_h / (mx.y - mn.y)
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

func _setup_clips(a: Actor, ap: AnimationPlayer) -> void:
	a.anim = ap
	for nm in ["idle", "walk", "run", "jump"]:
		var cn: String = _clip_for(ap, nm)
		if cn != "":
			a.clips[nm] = cn
			if nm != "jump":
				var an: Animation = ap.get_animation(cn)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
	if not a.clips.has("walk") and a.clips.has("run"):
		a.clips["walk"] = a.clips["run"]
	if not a.clips.has("run") and a.clips.has("walk"):
		a.clips["run"] = a.clips["walk"]
	if a.clips.has("idle"):
		ap.play(str(a.clips["idle"]))
		a.cur = "idle"

func _fallback_figure(kind: int) -> Node3D:
	var g := Node3D.new()
	var body := MeshInstance3D.new()
	var cm := CapsuleMesh.new()
	cm.radius = 0.34
	cm.height = 1.3
	body.mesh = cm
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#94a3b8") if kind == 0 else Color("#7c3aed")
	bmat.metallic = 0.6 if kind == 0 else 0.1
	bmat.roughness = 0.4
	body.material_override = bmat
	body.position = Vector3(0, 0.72, 0)
	g.add_child(body)
	var head := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.3
	sm.height = 0.6
	head.mesh = sm
	var hmat := StandardMaterial3D.new()
	hmat.albedo_color = Color("#fde2c4")
	head.material_override = hmat
	head.position = Vector3(0, 1.4, 0)
	g.add_child(head)
	for sx in [-1.0, 1.0]:
		var eye := MeshInstance3D.new()
		var em := SphereMesh.new()
		em.radius = 0.055
		em.height = 0.11
		eye.mesh = em
		var emat := StandardMaterial3D.new()
		emat.albedo_color = Color("#111827")
		eye.material_override = emat
		eye.position = Vector3(0.1 * float(sx), 1.44, 0.26)
		g.add_child(eye)
	var hat := MeshInstance3D.new()
	var hm := CylinderMesh.new()
	if kind == 0:
		hm.top_radius = 0.02
		hm.bottom_radius = 0.34
		hm.height = 0.35
	else:
		hm.top_radius = 0.0
		hm.bottom_radius = 0.36
		hm.height = 0.8
	hat.mesh = hm
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color("#dc2626") if kind == 0 else Color("#4c1d95")
	hat.material_override = tmat
	hat.position = Vector3(0, 1.85 if kind == 0 else 1.95, 0)
	g.add_child(hat)
	return g

func _build_actors() -> void:
	for kind in range(2):
		var a := Actor.new()
		a.root = Node3D.new()
		a.root.name = "Player%d" % (kind + 1)
		add_child(a.root)
		a.pivot = Node3D.new()
		a.root.add_child(a.pivot)
		a.fb = _fallback_figure(kind)
		a.pivot.add_child(a.fb)
		var model: Node3D = _load_glb("anim_hero_knight" if kind == 0 else "anim_hero_wizard")
		if model != null:
			var holder := Node3D.new()
			a.pivot.add_child(holder)
			_fit_model(model, holder, 1.75)
			a.pivot.remove_child(a.fb)
			a.fb.queue_free()
			a.has_glb = true
			var ap: AnimationPlayer = _find_anim_player(model)
			if ap != null:
				_setup_clips(a, ap)
		# horseshoe magnet hovering above the head
		a.mag = Node3D.new()
		a.mag.position = Vector3(0, 2.45, 0)
		a.root.add_child(a.mag)
		var horse := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 0.22
		tm.outer_radius = 0.38
		horse.mesh = tm
		horse.material_override = mat_steel
		horse.rotation_degrees = Vector3(90, 0, 0)
		a.mag.add_child(horse)
		for side in [-1.0, 1.0]:
			var tip := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(0.18, 0.2, 0.18)
			tip.mesh = bm
			var tmat := StandardMaterial3D.new()
			tmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			if side < 0.0:
				tmat.albedo_color = Color("#ff4d3a") if kind == 0 else Color("#3b82f6")
			else:
				tmat.albedo_color = Color("#f1f5f9")
			tip.material_override = tmat
			tip.position = Vector3(0.3 * float(side), -0.12, 0)
			a.mag.add_child(tip)
		a.aura = MeshInstance3D.new()
		var am := SphereMesh.new()
		am.radius = 0.9
		am.height = 1.8
		a.aura.mesh = am
		var amat := StandardMaterial3D.new()
		amat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		amat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		amat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		var pc: Color = POLE_COLORS[kind]
		amat.albedo_color = Color(pc.r, pc.g, pc.b, 0.22)
		a.aura.material_override = amat
		a.aura.position = Vector3(0, 0.95, 0)
		a.aura.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		a.root.add_child(a.aura)
		a.light = OmniLight3D.new()
		a.light.light_color = pc
		a.light.omni_range = 6.0
		a.light.light_energy = 1.2
		a.light.position = Vector3(0, 1.2, 1.0)
		a.root.add_child(a.light)
		a.label = Label3D.new()
		a.label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		a.label.no_depth_test = true
		a.label.font_size = 48
		a.label.pixel_size = 0.01
		a.label.outline_size = 10
		a.label.position = Vector3(0, 3.2 if kind == 0 else 3.8, 0)
		a.root.add_child(a.label)
		actors.append(a)
		# collision body: kept collision-free (mask 0), the magnet sim owns the position
		var cb := CharacterBody3D.new()
		cb.name = "Body%d" % (kind + 1)
		cb.collision_layer = 2
		cb.collision_mask = 0
		cb.position = Vector3(0, 0.85, 0)
		_add_shape(cb, _capsule(0.4, pv_ph))
		a.root.add_child(cb)
		a.body = cb

func _capsule(radius: float, height: float) -> CapsuleShape3D:
	var s := CapsuleShape3D.new()
	s.radius = radius
	s.height = height
	return s

func _add_shape(body: Node, shape: Shape3D) -> void:
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)

func _box_shape(sz: Vector3) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = sz
	return b

func _mk_box(parent: Node, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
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

func _plain_mat(c: Color, metal: float = 0.0, rough: float = 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.metallic = metal
	m.roughness = rough
	return m

func _emissive_mat(c: Color, e: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = e
	return m

func build_stage_visuals() -> void:
	for c in stage_root.get_children():
		stage_root.remove_child(c)
		c.queue_free()
	v_crates = []
	v_keys = []
	v_doors = []
	v_saws = []
	v_coins = []
	v_loot = []
	loot_vel = []
	loot_life = []
	v_chest_anim = null
	var top_mat: StandardMaterial3D = _plain_mat(Color("#475569"), 0.15, 0.7)
	var side_mat: StandardMaterial3D = _plain_mat(Color("#4a5483"), 0.15, 0.8)
	var lip_mat: StandardMaterial3D = _emissive_mat(Color("#7dd3fc"), Color("#0b5a8a"))
	for p in plats:
		var r: Rect = p
		var body := StaticBody3D.new()
		body.position = Vector3(r.x + r.w * 0.5, r.y + r.h * 0.5, 0)
		var mi := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(r.w, r.h, 3.4)
		mi.mesh = bm
		mi.material_override = side_mat
		body.add_child(mi)
		_add_shape(body, _box_shape(Vector3(r.w, r.h, 3.4)))
		stage_root.add_child(body)
		# checker slab on the top face + glowing front lip
		var nx: int = maxi(1, int(r.w / 2.0))
		for k in range(nx):
			var tw: float = r.w / float(nx)
			var cm: StandardMaterial3D = top_mat if k % 2 == 0 else _plain_mat(Color("#56657c"), 0.15, 0.7)
			_mk_box(stage_root, Vector3(tw, 0.04, 3.4), Vector3(r.x + tw * (float(k) + 0.5), r.y + r.h + 0.02, 0), cm)
		_mk_box(stage_root, Vector3(r.w + 0.04, 0.22, 0.16), Vector3(r.x + r.w * 0.5, r.y + r.h - 0.11, 1.72), lip_mat)
	for i in range(crates.size()):
		var cb := _mk_box(stage_root, Vector3(0.9, 0.9, 0.9), Vector3.ZERO, mat_steel)
		for sgn in [-1.0, 1.0]:
			var stripe := _mk_box(cb, Vector3(0.14, 0.92, 0.92), Vector3(0.22 * float(sgn), 0, 0), _emissive_mat(Color("#ef4444") if sgn < 0.0 else Color("#3b82f6"), Color("#401010") if sgn < 0.0 else Color("#10204a")))
			stripe.name = "Stripe"
		v_crates.append(cb)
	for i in range(keys_arr.size()):
		var kg := Node3D.new()
		var ring := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 0.12
		tm.outer_radius = 0.22
		ring.mesh = tm
		ring.material_override = mat_gold
		ring.rotation_degrees = Vector3(90, 0, 0)
		ring.position = Vector3(-0.18, 0, 0)
		kg.add_child(ring)
		_mk_box(kg, Vector3(0.46, 0.07, 0.07), Vector3(0.12, 0, 0), mat_gold)
		_mk_box(kg, Vector3(0.07, 0.16, 0.07), Vector3(0.28, -0.1, 0), mat_gold)
		var kl := OmniLight3D.new()
		kl.light_color = Color("#ffd54a")
		kl.omni_range = 3.0
		kl.light_energy = 1.0
		kg.add_child(kl)
		stage_root.add_child(kg)
		v_keys.append(kg)
	for i in range(doors.size()):
		var d: Rect = doors[i]
		var g := Node3D.new()
		g.position = Vector3(d.x + d.w * 0.5, d.y + d.h * 0.5, 0)
		_mk_box(g, Vector3(d.w, d.h, 1.5), Vector3.ZERO, mat_dark)
		var wheel: Node3D = null
		var bar: MeshInstance3D = null
		if d.kind == "vault":
			wheel = Node3D.new()
			wheel.position = Vector3(0, 0, 0.82)
			var wr := MeshInstance3D.new()
			var wm := TorusMesh.new()
			wm.inner_radius = 0.52
			wm.outer_radius = 0.72
			wr.mesh = wm
			wr.material_override = mat_gold
			wr.rotation_degrees = Vector3(90, 0, 0)
			wheel.add_child(wr)
			for s in range(3):
				var spoke := _mk_box(wheel, Vector3(1.24, 0.08, 0.08), Vector3.ZERO, mat_gold)
				spoke.rotation_degrees = Vector3(0, 0, float(s) * 60.0)
			g.add_child(wheel)
			for b in range(5):
				_mk_box(g, Vector3(d.w + 0.2, 0.16, 0.5), Vector3(0, -d.h * 0.5 + 0.8 + float(b) * (d.h - 1.6) / 4.0, 0.3), _emissive_mat(Color("#ef4444"), Color("#7f1d1d")))
			var barm := StandardMaterial3D.new()
			barm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			barm.albedo_color = Color("#4ade80")
			bar = _mk_box(g, Vector3(2.3, 0.14, 0.12), Vector3(0, d.h * 0.5 + 0.5, 0.26), barm)
		else:
			var hm := StandardMaterial3D.new()
			hm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			hm.albedo_color = Color("#facc15")
			_mk_box(g, Vector3(0.3, 0.3, 0.1), Vector3(0, 0.2, 0.78), hm)
			_mk_box(g, Vector3(0.1, 0.4, 0.1), Vector3(0, -0.15, 0.78), hm)
		stage_root.add_child(g)
		v_doors.append({"g": g, "wheel": wheel, "bar": bar, "d": d})
	for i in range(saws.size()):
		var sw: Dictionary = saws[i]
		var sg := Node3D.new()
		var disk := MeshInstance3D.new()
		var cm2 := CylinderMesh.new()
		cm2.top_radius = float(sw["r"])
		cm2.bottom_radius = float(sw["r"])
		cm2.height = 0.16
		cm2.radial_segments = 14
		disk.mesh = cm2
		disk.material_override = _emissive_mat(Color("#d1d5db"), Color("#7f1d1d"))
		disk.rotation_degrees = Vector3(90, 0, 0)
		sg.add_child(disk)
		var disk2 := MeshInstance3D.new()
		var cm3 := CylinderMesh.new()
		cm3.top_radius = float(sw["r"]) * 1.18
		cm3.bottom_radius = float(sw["r"]) * 1.18
		cm3.height = 0.08
		cm3.radial_segments = 8
		disk2.mesh = cm3
		disk2.material_override = disk.material_override
		disk2.rotation_degrees = Vector3(90, 0, 0)
		sg.add_child(disk2)
		stage_root.add_child(sg)
		var rail_len: float = sqrt(pow(float(sw["bx"]) - float(sw["ax"]), 2.0) + pow(float(sw["by"]) - float(sw["ay"]), 2.0)) + 0.5
		var rail := _mk_box(stage_root, Vector3(rail_len, 0.08, 0.08), Vector3((float(sw["ax"]) + float(sw["bx"])) * 0.5, (float(sw["ay"]) + float(sw["by"])) * 0.5, -0.2), _plain_mat(Color("#7f1d1d")))
		rail.rotation = Vector3(0, 0, atan2(float(sw["by"]) - float(sw["ay"]), float(sw["bx"]) - float(sw["ax"])))
		v_saws.append({"g": sg, "disk": disk, "disk2": disk2})
	for i in range(coins.size()):
		var co: Dictionary = coins[i]
		var cg := Node3D.new()
		cg.position = Vector3(float(co["x"]), float(co["y"]), 0)
		stage_root.add_child(cg)
		var cglb: Node3D = _load_glb("plat_star_coin")
		if cglb != null:
			_fit_model(cglb, cg, 0.8)
		else:
			var cmi := MeshInstance3D.new()
			var ccm := CylinderMesh.new()
			ccm.top_radius = 0.34
			ccm.bottom_radius = 0.34
			ccm.height = 0.1
			cmi.mesh = ccm
			cmi.material_override = mat_gold
			cmi.rotation_degrees = Vector3(90, 0, 0)
			cg.add_child(cmi)
		v_coins.append(cg)
	# chest + arch + loot
	v_chest = Node3D.new()
	v_chest.position = Vector3(chest_x, chest_y, 0)
	stage_root.add_child(v_chest)
	var chest_model: Node3D = _load_glb("anim_party_treasure_chest")
	v_chest_lid = null
	if chest_model != null:
		_fit_model(chest_model, v_chest, 1.35)
		v_chest_anim = _find_anim_player(chest_model)
		if v_chest_anim != null:
			var idle_n: String = _clip_for(v_chest_anim, "idle")
			if idle_n != "":
				v_chest_anim.get_animation(idle_n).loop_mode = Animation.LOOP_LINEAR
				v_chest_anim.play(idle_n)
	else:
		_mk_box(v_chest, Vector3(1.1, 0.7, 0.8), Vector3(0, 0.35, 0), _plain_mat(Color("#92400e")))
		v_chest_lid = Node3D.new()
		v_chest_lid.position = Vector3(0, 0.7, -0.4)
		_mk_box(v_chest_lid, Vector3(1.14, 0.3, 0.84), Vector3(0, 0.15, 0.4), _plain_mat(Color("#b45309")))
		v_chest.add_child(v_chest_lid)
		_mk_box(v_chest, Vector3(0.18, 0.74, 0.86), Vector3(0, 0.37, 0), mat_gold)
	var cl := OmniLight3D.new()
	cl.light_color = Color("#ffd54a")
	cl.omni_range = 5.0
	cl.light_energy = 1.4
	cl.position = Vector3(0, 1.0, 1.0)
	v_chest.add_child(cl)
	var arch: Node3D = _load_glb("golf_castle_arch")
	if arch != null:
		var ah := Node3D.new()
		ah.position = Vector3(chest_x, chest_y, -1.7)
		stage_root.add_child(ah)
		_fit_model(arch, ah, 7.8)
	for i in range(8):
		var lg := Node3D.new()
		lg.visible = false
		stage_root.add_child(lg)
		var gift: Node3D = _load_glb("party_gift_box")
		if gift != null:
			_fit_model(gift, lg, 0.6)
		else:
			var lmat: StandardMaterial3D = _plain_mat([Color("#ef4444"), Color("#3b82f6"), Color("#facc15"), Color("#34d399")][i % 4], 0.0, 0.4)
			_mk_box(lg, Vector3(0.5, 0.5, 0.5), Vector3.ZERO, lmat)
		v_loot.append(lg)
		loot_vel.append(Vector2.ZERO)
		loot_life.append(0.0)

# ---- HUD ----
func _mk_label(pos: Vector2, size: Vector2, fsize: int, col: Color, align: int) -> Label:
	var l := Label.new()
	l.position = pos
	l.size = size
	l.add_theme_font_size_override("font_size", fsize)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	l.add_theme_constant_override("outline_size", 6)
	l.horizontal_alignment = align as HorizontalAlignment
	return l

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_title = _mk_label(Vector2(18, 10), Vector2(420, 60), 20, Color("#fde68a"), HORIZONTAL_ALIGNMENT_LEFT)
	hud_sub = _mk_label(Vector2(440, 14), Vector2(400, 40), 18, Color("#fef08a"), HORIZONTAL_ALIGNMENT_CENTER)
	hud_score = _mk_label(Vector2(860, 10), Vector2(402, 40), 26, Color("#fde047"), HORIZONTAL_ALIGNMENT_RIGHT)
	hud_hint = _mk_label(Vector2(10, 680), Vector2(1260, 30), 16, Color("#e2e8f0"), HORIZONTAL_ALIGNMENT_CENTER)
	cl.add_child(hud_title)
	cl.add_child(hud_sub)
	cl.add_child(hud_score)
	cl.add_child(hud_hint)

func toast(t: String, dur: float = 1.8) -> void:
	toast_text = t
	toast_t = dur

func update_hud() -> void:
	var hearts: String = ""
	for i in range(s_lives):
		hearts += "o"
	hud_title.text = "POLARIS MAGNET VAULT\nVault %d/%d %s  %ds  lives %s" % [s_stage + 1, stages.size(), str(st.get("name", "")), ceili(s_time_left), hearts]
	hud_score.text = "SCORE %d%s" % [s_score, ("  x%d" % s_combo) if s_combo > 1 else ""]
	var sub: String = ""
	if toast_t > 0.0:
		sub = toast_text
	elif s_phase == "won":
		sub = "ALL VAULTS CRACKED! Press R"
	elif s_phase == "lost":
		sub = "ALARM! Out of retries - press R"
	elif s_phase == "timeout":
		sub = "ALARM! Retrying vault..."
	else:
		var kt: int = 0
		var vo: bool = true
		for k in keys_arr:
			var kb: Body = k
			if kb.taken:
				kt += 1
		for d in doors:
			var dr: Rect = d
			if dr.kind == "vault" and not dr.open:
				vo = false
		sub = ("KEY %d/%d  " % [kt, keys_arr.size()] if keys_arr.size() > 0 else "") + ("VAULT OPEN - grab the loot!" if vo else "VAULT LOCKED")
	hud_sub.text = sub
	var m0: String = "PULL" if (pl[0] as Body).mode > 0 else "PUSH"
	var m1: String = "PULL" if (pl[1] as Body).mode > 0 else "PUSH"
	hud_hint.text = ("DEMO - press any P1 key | " if p1_auto else "") + "P1 A/D W SPACE:%s | P2 Arrows ENTER:%s | AI partner: %s (H) | R reset" % [m0, m1, "ON" if ai_on else "OFF"]

# ---- audio ----
func sfx_play(kind: String) -> void:
	if sfx:
		sfx.play_sfx(kind)

func _bark(clip: String) -> void:
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if bark_at.has(clip) and now - float(bark_at[clip]) < 3.0:
		return
	if bark_at.has("_any") and now - float(bark_at["_any"]) < 1.5:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var stream: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_at[clip] = now
	bark_at["_any"] = now
	bark_player.stream = stream
	bark_player.play()

# ---- particles / popups ----
func burst(x: float, y: float, col: Color, n: int, spd: float, life: float, grav: float) -> void:
	var cp: CPUParticles3D = particles[part_head]
	part_head = (part_head + 1) % particles.size()
	cp.position = Vector3(x, y, 0.4)
	cp.amount = n
	cp.lifetime = life
	cp.initial_velocity_min = spd * 0.35
	cp.initial_velocity_max = spd
	cp.gravity = Vector3(0, -grav, 0)
	cp.color = col
	cp.emitting = false
	cp.restart()
	cp.emitting = true

func popup(txt: String, x: float, y: float, col: Color) -> void:
	var p: Dictionary = pops[pop_head]
	pop_head = (pop_head + 1) % pops.size()
	var lb: Label3D = p["n"]
	lb.text = txt
	lb.modulate = col
	lb.position = Vector3(x, y, 1.2)
	lb.visible = true
	p["life"] = 1.3
	p["vy"] = 2.2

func update_pops(dt: float) -> void:
	for p in pops:
		var life: float = float(p["life"])
		if life <= 0.0:
			continue
		life -= dt
		p["life"] = life
		var lb: Label3D = p["n"]
		lb.position.y += float(p["vy"]) * dt
		p["vy"] = float(p["vy"]) * 0.97
		lb.modulate.a = minf(1.0, life * 2.2)
		if life <= 0.0:
			lb.visible = false

# ---- events -> juice ----
func _process_events() -> void:
	for e in events:
		var ed: Dictionary = e
		var t: String = str(ed["t"])
		match t:
			"jump":
				var pj: Body = pl[int(ed["a"])]
				sfx_play("jump")
				(actors[int(ed["a"])] as Actor).sx = 0.78
				(actors[int(ed["a"])] as Actor).sy = 1.3
				burst(pj.x, pj.y + 0.1, Color(0.7, 0.8, 1.0), 6, 3.0, 0.4, 6.0)
			"land":
				var pn: Body = pl[int(ed["a"])]
				sfx_play("bump")
				(actors[int(ed["a"])] as Actor).sx = 1.28
				(actors[int(ed["a"])] as Actor).sy = 0.74
				burst(pn.x, pn.y + 0.1, Color(0.8, 0.85, 1.0), 6, 3.4, 0.4, 5.0)
			"toggle":
				sfx_play("putt")
				var pt: Body = pl[int(ed["a"])]
				burst(pt.x, pt.y + 0.95, POLE_COLORS[int(ed["a"])], 14, 4.0, 0.5, 0.0)
			"pop":
				var txt: String = str(ed["a"])
				var col: Color = Color("#fef3c7")
				if txt.begins_with("FLING"):
					col = Color("#7dd3fc")
				elif txt.begins_with("LOOT"):
					col = Color("#fde047")
				popup(txt, float(ed["b"]), float(ed["c"]), col)
			"coin":
				var co: Dictionary = coins[int(ed["a"])]
				sfx_play("coin")
				burst(float(co["x"]), float(co["y"]), Color(1.0, 0.85, 0.2), 10, 5.0, 0.5, 6.0)
				if int(ed["a"]) < v_coins.size():
					(v_coins[int(ed["a"])] as Node3D).visible = false
			"fling":
				sfx_play("stomp")
				shake = minf(1.2, shake + 0.35)
				_bark("race_boost")
				toast("FLING! Magnets launched your buddy", 1.6)
				var pf: Body = pl[int(ed["a"])]
				burst(pf.x, pf.y + 1.0, Color(0.6, 0.9, 1.0), 18, 7.0, 0.6, 2.0)
			"unlock":
				var dk: Rect = doors[int(ed["a"])]
				sfx_play("bank")
				shake = minf(1.2, shake + 0.3)
				_bark("guide_fetch")
				burst(dk.x + dk.w * 0.5, dk.y + dk.h * 0.5, Color(1.0, 0.85, 0.2), 24, 7.0, 0.7, 5.0)
				toast("KEY DOOR UNLOCKED!", 1.6)
			"vault":
				var dv: Rect = doors[int(ed["a"])]
				sfx_play("bank")
				shake = minf(1.2, shake + 0.6)
				burst(dv.x + dv.w * 0.5, dv.y + dv.h * 0.5, Color(1.0, 0.5, 0.3), 40, 9.0, 0.9, 4.0)
				toast("VAULT DOOR OPEN!", 1.8)
			"chest":
				sfx_play("victory")
				shake = minf(1.2, shake + 0.5)
				_bark("guide_celebrate")
				burst(chest_x, chest_y + 1.2, Color(1.0, 0.85, 0.3), 60, 11.0, 1.6, 9.0)
				burst(chest_x, chest_y + 1.2, Color(0.4, 0.7, 1.0), 40, 9.0, 1.4, 9.0)
				if v_chest_anim != null:
					var an: String = _clip_for(v_chest_anim, "activate")
					if an != "":
						v_chest_anim.get_animation(an).loop_mode = Animation.LOOP_NONE
						v_chest_anim.play(an)
				for i in range(v_loot.size()):
					var lg: Node3D = v_loot[i]
					lg.visible = true
					lg.scale = Vector3.ONE
					lg.position = Vector3(chest_x, chest_y + 1.0, 0.4)
					loot_vel[i] = Vector2((float(i) - 3.5) * 1.6, 9.0 + float(i % 3) * 2.0)
					loot_life[i] = 2.4
				toast("LOOT CRACKED! +%d time bonus" % int(ed["b"]), 2.4)
			"clear":
				toast("VAULT CRACKED! Next heist loading...", 2.6)
			"won":
				sfx_play("victory")
				_bark("guide_party_win")
				burst((pl[0] as Body).x, (pl[0] as Body).y + 5.0, Color(1.0, 0.4, 0.6), 60, 11.0, 1.8, 9.0)
				burst((pl[1] as Body).x, (pl[1] as Body).y + 5.0, Color(0.4, 1.0, 0.7), 60, 11.0, 1.8, 9.0)
				toast("ALL VAULTS CRACKED! Master thieves!", 6.0)
			"hurt":
				var ph: Body = pl[int(ed["a"])]
				sfx_play("bump")
				shake = minf(1.2, shake + 0.55)
				burst(ph.x, ph.y + 1.0, Color(1.0, 0.3, 0.2), 16, 8.0, 0.5, 8.0)
			"fall":
				sfx_play("bump")
				shake = minf(1.2, shake + 0.25)
				toast("Splash! Back to checkpoint (-4s)", 1.5)
			"timeout":
				sfx_play("bump")
				shake = minf(1.2, shake + 0.7)
				toast("ALARM! Time is up - retry the vault", 2.2)
			"lost":
				toast("Out of retries - press R to try again", 6.0)
			"thud":
				sfx_play("stomp")
				burst(float(ed["a"]), float(ed["b"]) + 0.1, Color(0.7, 0.75, 0.9), 5, 2.5, 0.35, 4.0)
			"respawnObj":
				burst(float(ed["a"]), float(ed["b"]) + 0.5, Color(0.6, 0.8, 1.0), 12, 4.0, 0.5, 2.0)
			"cp":
				toast("Checkpoint!", 1.0)
			"stage":
				build_stage_visuals()
				if int(ed["a"]) > 0:
					toast("VAULT %d: %s" % [int(ed["a"]) + 1, str(st.get("name", ""))], 2.4)
				else:
					toast(str(st.get("name", "")) + " - crack the vault!", 3.2)
					_bark("guide_coop_join")
	events = []

# ---- input ----
func _key_edge(code: int) -> bool:
	var now: bool = Input.is_physical_key_pressed(code)
	var was: bool = bool(prev_keys.get(code, false))
	prev_keys[code] = now
	return now and not was

func _poll_input() -> void:
	var keys_l: Array = [[KEY_A, KEY_D, KEY_W], [KEY_LEFT, KEY_RIGHT, KEY_UP]]
	var pads: Array = Input.get_connected_joypads()
	for i in range(2):
		var kk: Array = keys_l[i]
		var dir: int = 0
		if Input.is_physical_key_pressed(int(kk[1])):
			dir += 1
		if Input.is_physical_key_pressed(int(kk[0])):
			dir -= 1
		var jump: bool = Input.is_physical_key_pressed(int(kk[2]))
		var used: bool = dir != 0 or jump
		if i == 0:
			if InputMap.has_action("move_left") and InputMap.has_action("move_right"):
				var ax: float = Input.get_axis("move_left", "move_right")
				if absf(ax) > 0.5:
					dir = 1 if ax > 0.0 else -1
					used = true
			if InputMap.has_action("jump") and Input.is_action_pressed("jump"):
				jump = true
				used = true
			if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward") and not Input.is_physical_key_pressed(KEY_W) and not Input.is_physical_key_pressed(KEY_UP):
				dir = 1
				used = true
		if i < pads.size():
			var pid: int = int(pads[i])
			var jx: float = Input.get_joy_axis(pid, JOY_AXIS_LEFT_X)
			var jy: float = Input.get_joy_axis(pid, JOY_AXIS_LEFT_Y)
			if absf(jx) > 0.3:
				dir = 1 if jx > 0.0 else -1
				used = true
			if Input.is_joy_button_pressed(pid, JOY_BUTTON_DPAD_LEFT):
				dir = -1
				used = true
			if Input.is_joy_button_pressed(pid, JOY_BUTTON_DPAD_RIGHT):
				dir = 1
				used = true
			if jy < -0.6 or Input.is_joy_button_pressed(pid, JOY_BUTTON_B) or Input.is_joy_button_pressed(pid, JOY_BUTTON_X) or Input.is_joy_button_pressed(pid, JOY_BUTTON_DPAD_UP):
				jump = true
				used = true
			var pa: bool = Input.is_joy_button_pressed(pid, JOY_BUTTON_A)
			var pk: int = 9000 + i
			var was: bool = bool(prev_keys.get(pk, false))
			prev_keys[pk] = pa
			if pa and not was:
				pend_toggle[i] = true
			if pa:
				used = true
		var hi: Inp = hin[i]
		hi.dir = dir
		hi.jump = jump
		if used:
			if i == 0:
				seen_p1 = true
				p1_auto = false
				idle_t = 0.0
			elif not seen_p2:
				seen_p2 = true
				if ai_on:
					ai_on = false
					toast("Player 2 joined - AI partner OFF (H)", 2.0)
	if _key_edge(KEY_SPACE):
		pend_toggle[0] = true
		seen_p1 = true
		p1_auto = false
		idle_t = 0.0
	if _key_edge(KEY_ENTER) or _key_edge(KEY_KP_ENTER):
		pend_toggle[1] = true
		if not seen_p2:
			seen_p2 = true
			if ai_on:
				ai_on = false
				toast("Player 2 joined - AI partner OFF (H)", 2.0)
	if _key_edge(KEY_H):
		ai_on = not ai_on
		toast("AI partner ON" if ai_on else "AI partner OFF - P2 is human", 1.6)
	if _key_edge(KEY_R):
		new_game()
		toast("Vault reset - good luck!", 1.4)
		idle_t = 0.0

func _compose_inputs(dt: float) -> void:
	var a0: Inp = null
	var a1: Inp = null
	if p1_auto:
		a0 = ai_input(0, dt)
	if ai_on:
		a1 = ai_input(1, dt)
	var o0: Inp = a0 if a0 != null else (hin[0] as Inp)
	var o1: Inp = a1 if a1 != null else (hin[1] as Inp)
	var i0: Inp = ins[0]
	var i1: Inp = ins[1]
	i0.dir = o0.dir
	i0.jump = o0.jump
	i0.toggle = o0.toggle or (a0 == null and bool(pend_toggle[0]))
	i1.dir = o1.dir
	i1.jump = o1.jump
	i1.toggle = o1.toggle or (a1 == null and bool(pend_toggle[1]))
	pend_toggle = [false, false]

# ---- frame loops ----
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	_poll_input()
	idle_t += dt
	if not seen_p1 and not p1_auto and idle_t > 6.0:
		p1_auto = true
		toast("DEMO: AI plays P1 - press any P1 key to join", 3.0)
	acc += dt
	var n: int = 0
	while acc >= DT and n < 12:
		_compose_inputs(DT)
		step_sim(DT, ins)
		acc -= DT
		n += 1
	if n >= 12:
		acc = 0.0
	_process_events()
	if toast_t > 0.0:
		toast_t -= dt
	_update_view(dt)
	update_hud()
	if dbg:
		dbg_frames += 1
		if dbg_frames % 60 == 0:
			var a: Body = pl[0]
			var b: Body = pl[1]
			print("MH t=%.1f stage=%d phase=%s score=%d p1=(%.1f,%.1f,m%d) p2=(%.1f,%.1f,m%d) flings=%d unlocks=%d ai=%s demo=%s" % [s_total, s_stage + 1, s_phase, s_score, a.x, a.y, a.mode, b.x, b.y, b.mode, s_flings, s_unlocks, str(ai_on), str(p1_auto)])

func _set_anim(a: Actor, nm: String, speed: float) -> void:
	if a.anim == null or not a.clips.has(nm):
		return
	if a.cur != nm:
		a.anim.play(str(a.clips[nm]), 0.15)
		a.cur = nm
	a.anim.speed_scale = speed

func _update_actor(i: int, dt: float) -> void:
	var p: Body = pl[i]
	var a: Actor = actors[i]
	a.root.position = Vector3(p.x, p.y, 0.0)
	if a.body != null:
		a.body.velocity = Vector3.ZERO
		a.body.move_and_slide()
	var want: float = PI * 0.5 if p.face > 0 else -PI * 0.5
	var dr: float = wrapf(want - a.pivot.rotation.y, -PI, PI)
	a.pivot.rotation.y += dr * minf(1.0, dt * 14.0)
	a.sx += (1.0 - a.sx) * minf(1.0, dt * 12.0)
	a.sy += (1.0 - a.sy) * minf(1.0, dt * 12.0)
	var stretch: float = 1.0
	if not p.ground:
		stretch = 1.0 + minf(0.22, absf(p.vy) * 0.018)
	var wsc: float = a.sx / sqrt(stretch * a.sy)
	a.pivot.scale = Vector3(wsc, a.sy * stretch, wsc)
	a.pivot.visible = not (p.inv > 0.0 and int(view_t * 18.0) % 2 == 0)
	var sp: float = absf(p.vx)
	if a.has_glb:
		if not p.ground:
			_set_anim(a, "jump", 1.0)
		elif sp > 5.2:
			_set_anim(a, "run", minf(1.6, sp / 6.0))
		elif sp > 0.8:
			_set_anim(a, "walk", maxf(0.6, sp / 4.0))
		else:
			_set_anim(a, "idle", 1.0)
	else:
		a.pivot.position.y = absf(sin(view_t * 14.0)) * 0.08 * minf(1.0, sp / 5.0) if p.ground else 0.0
		a.pivot.rotation.z = -p.vx * 0.015
	a.mag.position.y = 2.45 + sin(view_t * 3.0 + float(i)) * 0.07
	a.mag.rotation.y = view_t * 1.6
	a.mag.rotation.z = 0.0 if p.mode > 0 else PI
	var pulse: float = 1.0 + sin(view_t * 6.0 + float(i)) * 0.12 + (0.2 if links.size() > 0 else 0.0)
	a.aura.scale = Vector3(pulse, pulse, pulse)
	a.light.light_energy = 1.0 + (0.8 if p.mode > 0 else 0.3) * pulse
	var txt: String = ("P1 N+ " if i == 0 else "P2 S- ") + ("PULL" if p.mode > 0 else "PUSH")
	if txt != a.label_txt:
		a.label_txt = txt
		a.label.text = txt
		a.label.modulate = Color("#ff9b8a") if i == 0 else Color("#9cc2ff")

func _draw_field() -> void:
	field_mesh.clear_surfaces()
	var pts: PackedVector3Array = PackedVector3Array()
	var cols: PackedColorArray = PackedColorArray()
	for si in range(2):
		var p: Body = pl[si]
		var cx: float = p.x
		var cy: float = p.y + p.h * 0.55
		var col: Color = POLE_COLORS[si]
		var inv: float = 1.0 if p.mode > 0 else -1.0
		for j in range(6):
			var u: float = fposmod(view_t * 0.8 + float(j) / 6.0, 1.0)
			var rr: float = (0.5 + 2.1 * (1.0 - u)) if inv > 0.0 else (0.5 + 2.1 * u)
			var ph: float = float(j) * 1.0472 + view_t * (-0.7 if si == 1 else 0.7)
			var cs: float = cos(ph)
			var sn: float = sin(ph)
			var al: float = sin(3.1416 * u) * 0.9 + 0.1
			var lx: float = 0.0
			var ly: float = 0.0
			for k in range(13):
				var s: float = float(k) / 12.0 * 3.1416
				var qx: float = rr * sin(s)
				var qy: float = 0.45 * rr * sin(2.0 * s)
				var wx: float = cx + qx * cs - qy * sn
				var wy: float = cy + qx * sn + qy * cs
				if k > 0:
					pts.append(Vector3(lx, ly, 0.9))
					pts.append(Vector3(wx, wy, 0.9))
					var cc := Color(col.r * al, col.g * al, col.b * al, 1.0)
					cols.append(cc)
					cols.append(cc)
				lx = wx
				ly = wy
	for li in range(links.size()):
		var L: Dictionary = links[li]
		var src: Body = pl[int(L["s"])]
		var ax: float = src.x
		var ay: float = src.y + src.h * 0.55
		var colr: Color = POLE_COLORS[int(L["s"])]
		var ddx: float = float(L["x"]) - ax
		var ddy: float = float(L["y"]) - ay
		var d: float = sqrt(ddx * ddx + ddy * ddy) + 0.001
		var nx: float = -ddy / d
		var ny: float = ddx / d
		var f: float = float(L["f"])
		var md: float = float(L["mode"])
		var amp: float = 0.22 * d * sin(view_t * 3.0 + float(li)) * minf(1.0, f * 3.0 + 0.2)
		var lx2: float = ax
		var ly2: float = ay
		for k in range(1, 15):
			var u2: float = float(k) / 14.0
			var bow: float = sin(3.1416 * u2) * amp
			var wx2: float = ax + ddx * u2 + nx * bow
			var wy2: float = ay + ddy * u2 + ny * bow
			var fl: float = fposmod(u2 * 3.0 + md * view_t * 2.2, 1.0)
			var br: float = (0.2 + 0.8 * fl * fl) * minf(1.0, 0.35 + f * 1.6)
			var c2 := Color(minf(1.0, colr.r * br + 0.1 * br), minf(1.0, colr.g * br + 0.1 * br), minf(1.0, colr.b * br + 0.1 * br), 1.0)
			pts.append(Vector3(lx2, ly2, 0.9))
			pts.append(Vector3(wx2, wy2, 0.9))
			cols.append(c2)
			cols.append(c2)
			lx2 = wx2
			ly2 = wy2
	if pts.size() == 0:
		return
	field_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
	for rep in range(2):
		var off: Vector3 = Vector3(0.0, 0.0, 0.0) if rep == 0 else Vector3(0.03, 0.03, 0.0)
		for i in range(pts.size()):
			field_mesh.surface_set_color(cols[i])
			field_mesh.surface_add_vertex(pts[i] + off)
	field_mesh.surface_end()

func _update_view(dt: float) -> void:
	view_t += dt
	# world visuals
	for i in range(crates.size()):
		var c: Body = crates[i]
		(v_crates[i] as Node3D).position = Vector3(c.x, c.y + c.h * 0.5, 0.0)
	for i in range(keys_arr.size()):
		var k: Body = keys_arr[i]
		var kg: Node3D = v_keys[i]
		kg.visible = not k.taken
		kg.position = Vector3(k.x, k.y + 0.3, 0.0)
		kg.rotation = Vector3(0.0, view_t * 1.2, sin(view_t * 2.0 + float(i)) * 0.15 + k.vx * 0.04)
	for v in v_doors:
		var dv: Dictionary = v
		var d: Rect = dv["d"]
		d.prog += ((1.0 if d.open else 0.0) - d.prog) * minf(1.0, dt * 5.0)
		var e: float = 1.0 if d.prog > 0.995 else d.prog
		var hh: float = maxf(0.001, 1.0 - e)
		var g: Node3D = dv["g"]
		g.scale = Vector3(1.0, hh, 1.0)
		g.position = Vector3(d.x + d.w * 0.5, d.y + d.h - d.h * hh * 0.5, 0.0)
		g.visible = hh > 0.02
		if dv["wheel"] != null:
			var wh: Node3D = dv["wheel"]
			wh.rotation.z += dt * ((4.0 + d.charge * 14.0) if d.charge > 0.0 else 0.3)
			var fch: float = minf(1.0, d.charge / pv_vault_charge)
			var bar: MeshInstance3D = dv["bar"]
			bar.scale = Vector3(maxf(0.001, fch), 1.0, 1.0)
			bar.position.x = -1.15 * (1.0 - fch)
			bar.visible = fch > 0.01 and not d.open
	for i in range(saws.size()):
		var sw: Dictionary = saws[i]
		var sv: Dictionary = v_saws[i]
		(sv["g"] as Node3D).position = Vector3(float(sw["x"]), float(sw["y"]), 0.0)
		(sv["disk"] as Node3D).rotation.y = float(sw["ang"])
		(sv["disk2"] as Node3D).rotation.y = -float(sw["ang"]) * 0.7
	for i in range(coins.size()):
		var co: Dictionary = coins[i]
		if co["taken"]:
			continue
		var cg: Node3D = v_coins[i]
		cg.position.y = float(co["y"]) + sin(view_t * 3.0 + float(i)) * 0.12
		cg.rotation.y = view_t * 2.2 + float(i)
	v_chest.position.y = chest_y + (0.0 if chest_open else sin(view_t * 2.5) * 0.05)
	if v_chest_lid != null and chest_open:
		v_chest_lid.rotation.x = maxf(-1.9, v_chest_lid.rotation.x - dt * 5.0)
	for i in range(v_loot.size()):
		if float(loot_life[i]) <= 0.0:
			continue
		var lg: Node3D = v_loot[i]
		var lv: Vector2 = loot_vel[i]
		lv.y -= 22.0 * dt
		lg.position.x += lv.x * dt
		lg.position.y += lv.y * dt
		lg.rotation.y += 6.0 * dt
		if lg.position.y < chest_y + 0.3 and lv.y < 0.0:
			lv.y = absf(lv.y) * 0.45
			lv.x *= 0.7
		loot_vel[i] = lv
		var life: float = float(loot_life[i]) - dt
		loot_life[i] = life
		if life < 0.5:
			var sc: float = maxf(0.01, life * 2.0)
			lg.scale = Vector3(sc, sc, sc)
		if life <= 0.0:
			lg.visible = false
	_update_actor(0, dt)
	_update_actor(1, dt)
	_draw_field()
	update_pops(dt)
	for i in range(bg_rings.size()):
		var ring: MeshInstance3D = bg_rings[i]
		ring.rotation.y = view_t * 0.25 * (1.0 if i % 2 == 0 else -1.0) + float(i)
	# camera follow with zoom + shake
	var a: Body = pl[0]
	var b: Body = pl[1]
	var cx: float = (a.x + b.x) * 0.5
	var cy: float = (a.y + b.y) * 0.5
	var sep: float = maxf(absf(a.x - b.x), absf(a.y - b.y) * 1.6)
	var w: float = float(st.get("width", 70.0))
	var dist: float = clampf(15.5 + sep * 0.5, 17.5, 38.0)
	var tx: float = clampf(cx + float(a.face + b.face) * 0.8, 9.0, w - 9.0)
	var ty: float = maxf(3.2, cy + 2.2)
	cam_t.x += (tx - cam_t.x) * minf(1.0, dt * 3.2)
	cam_t.y += (ty - cam_t.y) * minf(1.0, dt * 3.2)
	cam_p.x += (cam_t.x - cam_p.x) * minf(1.0, dt * 5.0)
	cam_p.y += (cam_t.y + 2.6 - cam_p.y) * minf(1.0, dt * 3.5)
	cam_p.z += (dist - cam_p.z) * minf(1.0, dt * 2.2)
	shake = maxf(0.0, shake - dt * 2.6)
	var shx: float = sin(view_t * 61.0) * shake * 0.35
	var shy: float = cos(view_t * 53.0) * shake * 0.3
	cam.look_at_from_position(Vector3(cam_p.x + shx, cam_p.y + shy, cam_p.z), Vector3(cam_t.x + shx * 0.5, cam_t.y + 0.6 + shy * 0.5, 0.0), Vector3.UP)
