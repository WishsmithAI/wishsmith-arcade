# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Golden Harvest Convoy - generated Godot build. Same farm rules and numbers as the web build.
## P1 (WASD, Space = handbrake) drives the tractor and its trailing golden wagons; P2 (Arrows + Enter) rings bells, tosses hay, sells crates.
const RECIPE_B64: String = "eyJpZCI6ImJhcm5faGFydmVzdF90cmFjdG9yIiwidGl0bGUiOiJHb2xkZW4gSGFydmVzdCBDb252b3kiLCJnZW5yZSI6ImJhcm5faGFydmVzdF90cmFjdG9yIiwidGhlbWUiOnsic2t5IjoiI2Y3YjM1YSIsImdyb3VuZCI6IiNkOWE2M2YiLCJhY2NlbnQiOiIjYjgzMjFmIn0sInBhbnRyeV9hc3NldHMiOlsidmVoaWNsZV90cmFjdG9yX2Zhcm0iLCJodW1hbl9mYXJtZXJfc3VubnkiLCJhbmltX2RhaXJ5X2NvdyIsImFuaW1hbF9zaGVlcF9wYnIiLCJhbmltYWxfY2hpY2tlbiIsImxhbmRtYXJrX21hcmtldF9zdGFsbCIsImxhbmRtYXJrX3dvb2Rlbl9icmlkZ2UiLCJwbGF0X3N0YXJfY29pbiJdLCJwYXJhbXMiOnsibWF4U3BlZWQiOjcuMiwiY3J1aXNlIjozLCJyZXZlcnNlU3BlZWQiOjEuOCwibG93R2Vhck1heCI6NC41LCJsb3dHZWFyUHVsbCI6MS44LCJhY2NlbCI6OSwiYnJha2VGb3JjZSI6NiwiY29hc3RGb3JjZSI6MS4zLCJ0dXJuUmF0ZSI6MS45LCJiYWxlV2VpZ2h0IjowLjMsIndhZ29uQ2FwIjozLCJoaXRjaEJhY2siOjEuMywid2Fnb25IYWxmIjoxLjE1LCJwMlNwZWVkIjo4LjQsInJlYWNoIjozLjIsInRvc3NSYW5nZSI6NywiYmVsbENvb2xkb3duIjoxLCJhbmltYWxTcGVlZCI6My40LCJ3YW5kZXJTcGVlZCI6MC45LCJjb2luUiI6MS41LCJwYXJrUiI6NS41LCJzdGFsbFJlYWNoIjo0LjUsImxpdmVzIjozLCJjb3VudGRvd24iOjIuNSwic3BsYXNoR3JhY2UiOjIsInNwbGFzaFN0dW4iOjEuMSwiY2xlYXJEZWxheSI6My40LCJzY29yZUNvaW4iOjUwLCJzY29yZUJhbGUiOjYwLCJzY29yZUFuaW1hbCI6MTIwLCJzY29yZUNyYXRlIjoyMDAsInNjb3JlQ2xlYXIiOjUwMCwic2NvcmVUaW1lIjo1LCJzY29yZUZsYXdsZXNzIjozMDAsImNvbWJvVGltZSI6NCwiY29tYm9TdGVwIjozLCJjb21ib01heCI6NSwibGV2ZWxzIjpbeyJuYW1lIjoiU3VubnkgTWVhZG93IExhbmUiLCJ0aW1lIjoxMzAsInF1b3RhQmFsZXMiOjQsInF1b3RhQ3JhdGVzIjoyLCJ3YWdvbnMiOjIsInN0YXJ0IjpbLTI3LDYsMF0sInAyIjpbLTI0LDFdLCJwYXJrIjpbMjMsLTVdLCJzdGFsbCI6WzI2LjUsLTldLCJyaXZlcnMiOltbLTYsLTEuNSwtMjIsMjJdXSwiYnJpZGdlcyI6W1stNywtMC41LDQuMiw3LjhdXSwiY29pbnMiOltbLTIyLDZdLFstMTgsNl0sWy0xNCw2XSxbLTEwLjUsNl0sWy03LjUsNl0sWy01LDZdLFstMi41LDZdLFswLDZdLFszLDZdLFs2LjUsNS41XSxbMTAsNC4yXSxbMTMuNSwyLjJdLFsxNi41LC0wLjVdLFsxOS41LC0zXSxbMjIsLTVdXSwicGVucyI6W1swLC0yNSwtOSwtMjIuNSwtNi4yXSxbMSwtMTguNSwtMTMsLTE2LC0xMC40XSxbMiwtMTIsLTkuNSwtMTIsLTYuNV1dLCJhbmltYWxzIjpbWzAsLTI3LC0xNF0sWzAsLTIzLC0xNV0sWzEsLTIwLC0xNi41XSxbMSwtMTUsLTE1LjVdLFsyLC05LC0xM10sWzIsLTExLC0xNS41XV0sImhheSI6W1stMjQsM10sWy0xNSwyLjVdLFs3LDkuNV0sWzE3LDMuNV1dfSx7Im5hbWUiOiJUd2luIENyZWVrcyIsInRpbWUiOjE1MCwicXVvdGFCYWxlcyI6NSwicXVvdGFDcmF0ZXMiOjMsIndhZ29ucyI6Mywic3RhcnQiOlstMjgsLTEyLDBdLCJwMiI6Wy0yMiwtNl0sInBhcmsiOlsyNCwxMV0sInN0YWxsIjpbMjgsMTUuNV0sInJpdmVycyI6W1stMTQsLTkuNSwtMjIsMjJdLFstOS41LDM0LDEsNS41XV0sImJyaWRnZXMiOltbLTE1LC04LjUsLTEzLjgsLTEwLjJdLFs2LjIsOS44LDAsNi41XV0sImNvaW5zIjpbWy0yNCwtMTJdLFstMjAsLTEyXSxbLTE2LjUsLTEyXSxbLTEzLC0xMl0sWy0xMC41LC0xMl0sWy03LjUsLTEyXSxbLTQsLTEyXSxbMCwtMTJdLFs0LC0xMl0sWzYuNSwtMTFdLFs4LC04LjVdLFs4LC02XSxbOCwtMy41XSxbOCwtMV0sWzgsMS41XSxbOCwzLjVdLFs4LDZdLFs4LjYsOF0sWzExLDkuNV0sWzE0LDEwLjVdLFsxNy41LDExXSxbMjEsMTFdLFsyNCwxMV1dLCJwZW5zIjpbWzAsLTI2LC0yLC0yMy41LDAuNV0sWzEsLTIwLDQsLTE3LjUsNi41XSxbMiwtMjYsOSwtMjMuNSwxMS41XV0sImFuaW1hbHMiOltbMCwtMjcsLTZdLFswLC0yMiwtNF0sWzEsLTIzLDFdLFsxLC0xNywyXSxbMSwtMjIsOF0sWzIsLTI4LDVdLFsyLC0yMiwxMl0sWzIsLTE4LDEwXV0sImhheSI6W1stMjQsLThdLFstMTcsLTYuNV0sWy01LC04XSxbMTIsLThdLFsxMiw4XSxbMTksNl1dfSx7Im5hbWUiOiJIYXJ2ZXN0IEdvcmdlIiwidGltZSI6MTcwLCJxdW90YUJhbGVzIjo2LCJxdW90YUNyYXRlcyI6NCwid2Fnb25zIjozLCJzdGFydCI6Wy0yOSw4LDBdLCJwMiI6Wy0yNCwzXSwicGFyayI6WzI1LC0xMl0sInN0YWxsIjpbMjguNSwtMTZdLCJyaXZlcnMiOltbLTE3LC0xMywtMjIsMjJdLFstMTMsMzQsLTIsMl0sWzEyLDE2LjUsLTIyLC0yXV0sImJyaWRnZXMiOltbLTE4LC0xMiw2LjUsOS41XSxbMS41LDQuNSwtMywzXSxbMTEsMTcuNSwtMTIuNSwtOS41XV0sImNvaW5zIjpbWy0yNSw4XSxbLTIxLDhdLFstMTguNSw4XSxbLTE1LDhdLFstMTEuNSw4XSxbLTgsOF0sWy00LjUsOF0sWy0xLDhdLFsxLjUsNy42XSxbMyw2XSxbMywzLjVdLFszLDFdLFszLC0xLjVdLFszLC00XSxbMy42LC02LjVdLFs1LjUsLTldLFs4LC0xMC41XSxbMTAsLTExXSxbMTIuNSwtMTFdLFsxNC41LC0xMV0sWzE3LC0xMV0sWzIwLC0xMS41XSxbMjUsLTEyXV0sInBlbnMiOltbMCwtMjcsLTYsLTI0LjUsLTMuNV0sWzEsLTIyLC0xMiwtMTkuNSwtOS41XSxbMiwtMjcuNSwtMTUsLTI1LC0xMi41XV0sImFuaW1hbHMiOltbMCwtMjgsLTldLFswLC0yNCwtOF0sWzAsLTIxLC01XSxbMSwtMjQsLTE1XSxbMSwtMjAsLTE1LjVdLFsxLC0yMywtMThdLFsyLC0yOSwtMThdLFsyLC0yMSwtMTguNV0sWzIsLTE4LC0xNF1dLCJoYXkiOltbLTI0LDBdLFstMjEsM10sWy04LDEyXSxbLTcsNC41XSxbNywtNV0sWzIwLC03LjVdXX1dfX0="
const DT: float = 1.0 / 60.0
const QP: float = PI / 2.0
const KIND_NAMES: Array = ["COWS", "SHEEP", "CHICKENS"]
const ANIM_ID: Array = ["anim_dairy_cow", "animal_sheep_pbr", "animal_chicken"]
const ANIM_H: Array = [1.5, 1.0, 0.55]
const TIPS: Array = [
	"Pulling load: every hay bale makes the tractor slower to speed up AND slower to stop.",
	"A trailer is a lever around its hitch - it swings wide on corners, so straighten up before a bridge.",
	"Heavier loads need more time to stop - start braking (S) early, long before the bridge!",
	"Levers: a long drawbar swings the wagon around the hitch. Steer wide, then line up with the planks.",
	"Spread the weight: toss bales on every wagon - three small piles beat one tall heap."]
var P: Dictionary = {}; var TH: Dictionary = {}; var ASSET_IDS: Array = []; var LV: Array = []
# ---- sim state (mirrors the web build) ----
var lvl: int = 0; var L: Dictionary = {}; var phase: String = "intro"; var sim_t: float = 0.0; var score: int = 0; var lives: int = 3
var time_left: float = 0.0; var ready_t: float = 0.0; var clear_t: float = 0.0; var combo: int = 0; var combo_t: float = 0.0; var events: Array = []
var t_in1: float = 0.0; var t_in2: float = 0.0; var crates: int = 0; var splashes: int = 0; var lvl_start_score: int = 0; var reason: String = ""
var last_tb: int = 0; var last_fl: int = 0; var tx: float = 0.0; var tz: float = 0.0; var th: float = 0.0; var tv: float = 0.0; var tstun: float = 0.0
var tgrace: float = 0.0; var tsafe_t: float = 0.0; var safe_x: float = 0.0; var safe_z: float = 0.0; var safe_h: float = 0.0; var W: Array = []
var px: float = 0.0; var pz: float = 0.0; var pfx: float = 1.0; var pfz: float = 0.0; var pmv: int = 0; var phold: int = 0; var coin_on: Array = []
var animals: Array = []; var pen_s: Array = []; var ai_pick: int = 0; var ai_cd: float = 0.0; var splash_x: float = 0.0; var splash_z: float = 0.0
var rng_seed: int = 1; var ai_on: bool = true; var low_gear: bool = false; var last_splash_t: float = -99.0
# ---- scene state ----
var cam: Camera3D = null; var key_light: DirectionalLight3D = null; var p1_body: CharacterBody3D = null; var p2_body: CharacterBody3D = null
var trac_v: Dictionary = {}; var farm_v: Dictionary = {}; var held_bale: Node3D = null; var held_crate: Node3D = null; var wagon_nodes: Array = []
var world_root: Node3D = null; var coin_nodes: Array = []; var animal_v: Array = []; var bell_nodes: Array = []; var ring_mats: Array = []
var park_mat: StandardMaterial3D = null; var water_mats: Array = []; var _tpl: Dictionary = {}; var _gltf_keep: Array = []; var _mats: Dictionary = {}
var fx_list: Array = []; var pop_list: Array = []; var flyers: Array = []; var hud_root: Control = null; var lbl_tl: Label = null; var lbl_score: Label = null
var lbl_hint: Label = null; var lbl_sub: Label = null; var lbl_banner: Label = null; var bg_boxes: Array = []; var sfx: Node = null
var voice_player: AudioStreamPlayer = null; var voice_cache: Dictionary = {}; var last_voice: float = -10.0; var t_anim: float = 0.0; var shake: float = 0.0
var tip_i: int = 0; var tip_t: float = 0.0; var banner_t: float = 0.0; var banner_text: String = ""; var banner_sub: String = ""; var prev_sp: bool = false
var prev_en: bool = false; var prev_tab: bool = false; var prev_r: bool = false; var pad_prev: Dictionary = {}
func _f(k: String) -> float: return float(P.get(k, 0.0))
func _ready() -> void: _load_params(); _setup_scene(); _load_templates(); _make_actors(); _make_hud(); _make_audio(); _reset_all()
func _load_params() -> void:
	var txt: String = Marshalls.base64_to_raw(RECIPE_B64).get_string_from_utf8(); var data: Variant = JSON.parse_string(txt)
	if data is Dictionary: P = (data as Dictionary).get("params", {}); TH = (data as Dictionary).get("theme", {}); ASSET_IDS = (data as Dictionary).get("pantry_assets", [])
	for d in P.get("levels", []): LV.append(_build_level(d as Dictionary))
func _pts(a: Array) -> Array:
	var out: Array = []
	for q in a: out.append(Vector2(float((q as Array)[0]), float((q as Array)[1])))
	return out
func _build_level(d: Dictionary) -> Dictionary:
	var st: Array = d["start"]
	var Lv: Dictionary = {"name": str(d["name"]), "time": float(d["time"]), "qb": int(d["quotaBales"]), "qc": int(d["quotaCrates"]), "nw": int(d["wagons"]),
		"sx": float(st[0]), "sz": float(st[1]), "sh": float(st[2]), "p2": Vector2(float((d["p2"] as Array)[0]), float((d["p2"] as Array)[1])),
		"park": Vector2(float((d["park"] as Array)[0]), float((d["park"] as Array)[1])), "stall": Vector2(float((d["stall"] as Array)[0]), float((d["stall"] as Array)[1])),
		"rivers": d["rivers"], "bridges": d["bridges"], "coins": _pts(d["coins"]), "hay": _pts(d["hay"]), "pens": [], "animals": []}
	for p in d["pens"]:
		var pa: Array = p; (Lv["pens"] as Array).append({"k": int(pa[0]), "x": float(pa[1]), "z": float(pa[2]), "bx": float(pa[3]), "bz": float(pa[4])})
	for a in d["animals"]:
		var aa: Array = a; (Lv["animals"] as Array).append({"k": int(aa[0]), "hx": float(aa[1]), "hz": float(aa[2])})
	var path: Array = [Vector2(float(st[0]), float(st[1]))]; path.append_array(Lv["coins"]); path.append(Lv["park"]); Lv["path"] = path
	return Lv
# ---------------------------------------------------------------------------
# simulation core
# ---------------------------------------------------------------------------
func _rnd() -> float:
	rng_seed = (rng_seed * 1664525 + 1013904223) % 4294967296
	return float(rng_seed) / 4294967296.0
func _ev(t: String, a: int = -1, b: int = 0) -> void: events.append({"t": t, "a": a, "b": b})
func _dist(ax: float, az: float, bx: float, bz: float) -> float: return sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz))
func _in_rect(r: Array, x: float, z: float) -> bool: return x >= float(r[0]) and x <= float(r[1]) and z >= float(r[2]) and z <= float(r[3])
func _in_water(x: float, z: float) -> bool:
	var wet: bool = false
	for r in L["rivers"]:
		if _in_rect(r as Array, x, z): wet = true
	if not wet: return false
	for b in L["bridges"]:
		if _in_rect(b as Array, x, z): return false
	return true
func _near_river(x: float, z: float, m: float) -> bool:
	for r in L["rivers"]:
		var ra: Array = r
		if x >= float(ra[0]) - m and x <= float(ra[1]) + m and z >= float(ra[2]) - m and z <= float(ra[3]) + m: return true
	return false
func _line_clear(ax: float, az: float, bx: float, bz: float) -> bool:
	var n: int = maxi(1, int(ceil(_dist(ax, az, bx, bz) / 0.7)))
	for i in range(n + 1):
		var u: float = float(i) / float(n)
		if _in_water(ax + (bx - ax) * u, az + (bz - az) * u): return false
	return true
func _mult() -> int: return mini(int(_f("comboMax")), 1 + int(floor(float(combo) / _f("comboStep"))))
func _bump() -> void:
	var m0: int = _mult(); combo += 1; combo_t = _f("comboTime")
	if _mult() > m0: _ev("combo", _mult())
func _gain(base: float) -> int:
	_bump(); var v: int = int(base) * _mult(); score += v
	return v
func _bales() -> int:
	var n: int = 0
	for w in W: n += int((w as Dictionary)["load"])
	return n
func _load_mass() -> float: return 1.0 + float(_bales()) * _f("baleWeight")
func _stop_dist() -> float:
	var v: float = absf(tv)
	return v * v / (2.0 * (_f("brakeForce") * (_f("lowGearPull") if low_gear else 1.0) / _load_mass()))
func _place_wagons() -> void:
	var c: float = cos(th); var s: float = sin(th); var qx: float = tx - c * _f("hitchBack"); var qz: float = tz - s * _f("hitchBack")
	var wh: float = _f("wagonHalf")
	for wv in W:
		var w: Dictionary = wv; w["x"] = qx - c * wh; w["z"] = qz - s * wh; w["h"] = th; qx = float(w["x"]) - c * (wh + 0.25); qz = float(w["z"]) - s * (wh + 0.25)
func _start_level(i: int) -> void:
	lvl = i; L = LV[i]; rng_seed = 777 + i * 31; phase = "intro"; ready_t = _f("countdown"); time_left = float(L["time"]); combo = 0; combo_t = 0.0; crates = 0
	splashes = 0; lives = int(_f("lives")); lvl_start_score = score; reason = ""; tx = float(L["sx"]); tz = float(L["sz"]); th = float(L["sh"]); tv = 0.0
	tstun = 0.0; tgrace = 0.0; tsafe_t = 0.0; safe_x = tx; safe_z = tz; safe_h = th; W = []
	for k in range(int(L["nw"])): W.append({"x": 0.0, "z": 0.0, "h": 0.0, "load": 0})
	_place_wagons(); var p2s: Vector2 = L["p2"]; px = p2s.x; pz = p2s.y; pfx = 1.0; pfz = 0.0; pmv = 0; phold = 0; coin_on = []
	for c in L["coins"]: coin_on.append(true)
	animals = []; var ai: int = 0
	for a in L["animals"]:
		var ad: Dictionary = a
		animals.append({"k": int(ad["k"]), "x": float(ad["hx"]), "z": float(ad["hz"]), "hx": float(ad["hx"]), "hz": float(ad["hz"]), "st": 0, "tx": float(ad["hx"]), "tz": float(ad["hz"]), "wt": _rnd() * 2.0, "slot": ai, "fx": 1.0, "fz": 0.0})
		ai += 1
	pen_s = []
	for q in L["pens"]: pen_s.append({"ready": 0, "count": 0, "cd": 0.0})
	ai_pick = 0; ai_cd = 0.0; low_gear = false; events.clear(); _ev("level")
func _reset_all() -> void: t_in1 = 0.0; t_in2 = 0.0; score = 0; sim_t = 0.0; _start_level(0)
func _lose(why: String) -> void: phase = "lose"; reason = why; _ev("lose")
func _splash() -> void:
	splash_x = tx; splash_z = tz; lives -= 1; splashes += 1; combo = 0; var drop: int = int(ceil(float(_bales()) / 2.0)); var lost: int = drop
	var k: int = W.size() - 1
	while k >= 0 and drop > 0:
		var w: Dictionary = W[k]; var t: int = mini(drop, int(w["load"])); w["load"] = int(w["load"]) - t; drop -= t; k -= 1
	_ev("splash", lost); tx = safe_x; tz = safe_z; th = safe_h; tv = 0.0; tstun = _f("splashStun"); tgrace = _f("splashGrace"); _place_wagons()
	if lives <= 0: _lose("OUT OF TRIES")
func _tractor_step(dt: float, c: Dictionary) -> void:
	if tstun > 0.0:
		tstun -= dt; tv = 0.0
		return
	if tgrace > 0.0: tgrace -= dt
	var thr: float = -float(c["z"]); var load_m: float = _load_mass(); var pull: float = _f("lowGearPull") if low_gear else 1.0; var vt: float = _f("cruise")
	var force: float = _f("coastForce")
	if thr > 0.0: vt = _f("lowGearMax") if low_gear else _f("maxSpeed")
	if thr < 0.0: vt = -_f("reverseSpeed"); force = _f("brakeForce") * pull
	if tv < vt: tv = minf(vt, tv + (force if tv < 0.0 else _f("accel") * pull) / load_m * dt)
	else: tv = maxf(vt, tv - force / load_m * dt)
	th += float(c["x"]) * _f("turnRate") * minf(1.0, 0.3 + absf(tv) / 4.0) * (-1.0 if tv < 0.0 else 1.0) * dt; tx = clampf(tx + cos(th) * tv * dt, -31.5, 31.5)
	tz = clampf(tz + sin(th) * tv * dt, -18.5, 18.5); var qx: float = tx - cos(th) * _f("hitchBack"); var qz: float = tz - sin(th) * _f("hitchBack")
	var wh: float = _f("wagonHalf")
	for wv in W:
		var w: Dictionary = wv; var dx: float = qx - float(w["x"]); var dz: float = qz - float(w["z"]); var l: float = sqrt(dx * dx + dz * dz)
		if l < 0.0001: l = 0.0001
		dx /= l; dz /= l; w["x"] = qx - dx * wh; w["z"] = qz - dz * wh; w["h"] = atan2(dz, dx); qx = float(w["x"]) - dx * (wh + 0.25)
		qz = float(w["z"]) - dz * (wh + 0.25)
	if tgrace <= 0.0:
		var wet: bool = _in_water(tx, tz)
		for wv in W:
			if _in_water(float((wv as Dictionary)["x"]), float((wv as Dictionary)["z"])): wet = true
		if wet:
			_splash()
			return
		tsafe_t += dt
		if tsafe_t > 0.25 and not _near_river(tx, tz, 1.6): tsafe_t = 0.0; safe_x = tx; safe_z = tz; safe_h = th
func _move_p2(dt: float, c: Dictionary) -> void:
	var cx: float = float(c["x"]); var cz: float = float(c["z"]); var l: float = sqrt(cx * cx + cz * cz); pmv = 1 if l > 0.05 else 0
	if l < 0.05: return
	var m: float = maxf(1.0, l); pfx = cx / l; pfz = cz / l; var nx: float = clampf(px + cx / m * _f("p2Speed") * dt, -31.5, 31.5)
	if not _in_water(nx, pz): px = nx
	var nz: float = clampf(pz + cz / m * _f("p2Speed") * dt, -18.5, 18.5)
	if not _in_water(px, nz): pz = nz
func _interact() -> void:
	var reach: float = _f("reach")
	if phold == 0:
		for i in range(L["pens"].size()):
			var q: Dictionary = L["pens"][i]; var ps: Dictionary = pen_s[i]
			if _dist(px, pz, float(q["bx"]), float(q["bz"])) <= reach and float(ps["cd"]) <= 0.0:
				ps["cd"] = _f("bellCooldown"); var n: int = 0
				for av in animals:
					var a: Dictionary = av
					if int(a["st"]) == 0 and int(a["k"]) == int(q["k"]):
						a["st"] = 1; var sl: int = int(a["slot"]); a["tx"] = float(q["x"]) + float((sl % 3) - 1) * 0.9
						a["tz"] = float(q["z"]) + (float(floori(float(sl) / 3.0) % 2) - 0.5) * 0.9; n += 1
				_ev("bell", i, n)
				return
		for i in range(L["pens"].size()):
			var q2: Dictionary = L["pens"][i]
			if int((pen_s[i] as Dictionary)["ready"]) > 0 and _dist(px, pz, float(q2["x"]), float(q2["z"])) <= reach + 1.0:
				(pen_s[i] as Dictionary)["ready"] = int((pen_s[i] as Dictionary)["ready"]) - 1; phold = 2; _ev("crate", i)
				return
		for i in range(L["hay"].size()):
			var h: Vector2 = L["hay"][i]
			if _dist(px, pz, h.x, h.y) <= reach:
				phold = 1; _ev("pick", i)
				return
		_ev("nothing")
	elif phold == 1:
		var bi: int = -1; var bd: float = 1e9; var near: bool = false
		for i in range(W.size()):
			var w: Dictionary = W[i]; var d: float = _dist(px, pz, float(w["x"]), float(w["z"]))
			if d <= _f("tossRange"):
				near = true
				if int(w["load"]) < int(_f("wagonCap")) and d < bd: bd = d; bi = i
		if bi >= 0: (W[bi] as Dictionary)["load"] = int((W[bi] as Dictionary)["load"]) + 1; phold = 0; var v: int = _gain(_f("scoreBale")); _ev("toss", bi, v)
		else: _ev("full" if near else "nowagon")
	else:
		var st: Vector2 = L["stall"]
		if _dist(px, pz, st.x, st.y) <= _f("stallReach"): phold = 0; crates += 1; var v2: int = _gain(_f("scoreCrate")); _ev("deliver", crates, v2)
		else: _ev("nostall")
func _animals_step(dt: float) -> void:
	for av in animals:
		var a: Dictionary = av; var st: int = int(a["st"])
		if st == 2: continue
		if st == 0:
			a["wt"] = float(a["wt"]) - dt
			if float(a["wt"]) <= 0.0: a["tx"] = float(a["hx"]) + (_rnd() - 0.5) * 7.0; a["tz"] = float(a["hz"]) + (_rnd() - 0.5) * 5.0; a["wt"] = 2.0 + _rnd() * 3.0
		var dx: float = float(a["tx"]) - float(a["x"]); var dz: float = float(a["tz"]) - float(a["z"]); var d: float = sqrt(dx * dx + dz * dz)
		var sp: float = _f("animalSpeed") if st == 1 else _f("wanderSpeed")
		if d > 0.12:
			var m: float = minf(d, sp * dt); a["x"] = float(a["x"]) + dx / d * m; a["z"] = float(a["z"]) + dz / d * m; a["fx"] = dx / d; a["fz"] = dz / d
		if st == 1 and d < 0.4:
			a["st"] = 2; var pi: int = 0
			for i in range(L["pens"].size()):
				if int((L["pens"][i] as Dictionary)["k"]) == int(a["k"]): pi = i
			(pen_s[pi] as Dictionary)["count"] = int((pen_s[pi] as Dictionary)["count"]) + 1
			(pen_s[pi] as Dictionary)["ready"] = int((pen_s[pi] as Dictionary)["ready"]) + 1; var v: int = _gain(_f("scoreAnimal")); _ev("penned", pi, v)
	for ps in pen_s:
		if float((ps as Dictionary)["cd"]) > 0.0: (ps as Dictionary)["cd"] = float((ps as Dictionary)["cd"]) - dt
func _clear_level() -> void:
	last_tb = int(floor(time_left)) * int(_f("scoreTime")); last_fl = int(_f("scoreFlawless")) if splashes == 0 else 0
	score += int(_f("scoreClear")) + last_tb + last_fl; phase = "clear"; clear_t = _f("clearDelay"); _ev("clear")
func _sim_step(dt: float, c1: Dictionary, c2: Dictionary) -> void:
	sim_t += dt
	if phase == "intro":
		var any_in: bool = absf(float(c1["x"])) > 0.01 or absf(float(c1["z"])) > 0.01 or bool(c1["act"]) or absf(float(c2["x"])) > 0.01 or absf(float(c2["z"])) > 0.01 or bool(c2["act"])
		ready_t -= dt
		if any_in or ready_t <= 0.0: phase = "play"; tv = _f("cruise"); _ev("go")
	if phase == "clear":
		clear_t -= dt
		if clear_t <= 0.0:
			if lvl + 1 < LV.size(): _start_level(lvl + 1)
			else: phase = "win"; _ev("win")
		return
	if phase == "win":
		if bool(c1["act"]) or bool(c2["act"]): _reset_all()
		return
	if phase == "lose":
		if bool(c1["act"]) or bool(c2["act"]): score = lvl_start_score; _start_level(lvl)
		return
	if phase != "play": return
	time_left -= dt
	if time_left <= 0.0:
		time_left = 0.0; _lose("TIME UP")
		return
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0: combo = 0
	if bool(c1["act"]): low_gear = not low_gear; _ev("gear", 1 if low_gear else 0)
	_tractor_step(dt, c1)
	if phase != "play": return
	_move_p2(dt, c2)
	if bool(c2["act"]): _interact()
	var coins: Array = L["coins"]
	for i in range(coins.size()):
		if not bool(coin_on[i]): continue
		var q: Vector2 = coins[i]
		if _dist(tx, tz, q.x, q.y) <= _f("coinR") or _dist(px, pz, q.x, q.y) <= _f("coinR"): coin_on[i] = false; var v: int = _gain(_f("scoreCoin")); _ev("coin", i, v)
	_animals_step(dt); var pk: Vector2 = L["park"]
	if _dist(tx, tz, pk.x, pk.y) <= _f("parkR") and _bales() >= int(L["qb"]) and crates >= int(L["qc"]): _clear_level()
# ---- AI buddy ----
func _ai_p1() -> Dictionary:
	var c: Dictionary = {"x": 0.0, "z": 0.0, "act": false}; var coins: Array = L["coins"]
	while ai_pick < coins.size() and _dist(tx, tz, (coins[ai_pick] as Vector2).x, (coins[ai_pick] as Vector2).y) <= _f("coinR"): ai_pick += 1
	var pk: Vector2 = L["park"]; var gx: float = pk.x; var gz: float = pk.y
	if ai_pick < coins.size(): gx = (coins[ai_pick] as Vector2).x; gz = (coins[ai_pick] as Vector2).y
	c["x"] = clampf(angle_difference(th, atan2(gz - tz, gx - tx)) * 2.4, -1.0, 1.0)
	if ai_pick >= coins.size() and _dist(tx, tz, pk.x, pk.y) < _f("parkR") + 1.5: c["z"] = 1.0 if tv > 0.5 else 0.0
	return c
func _nav_to(gx: float, gz: float) -> Vector2:
	if _line_clear(px, pz, gx, gz): return Vector2(gx, gz)
	var path: Array = L["path"]; var bi: int = -1; var bd: float = 1e9; var bj: int = -1; var bd2: float = 1e9
	for i in range(path.size()):
		var n: Vector2 = path[i]; var d: float = _dist(px, pz, n.x, n.y)
		if d < bd and _line_clear(px, pz, n.x, n.y): bd = d; bi = i
		var d2: float = _dist(gx, gz, n.x, n.y)
		if d2 < bd2 and _line_clear(gx, gz, n.x, n.y): bd2 = d2; bj = i
	if bi < 0 or bj < 0 or bi == bj: return Vector2(gx, gz)
	return path[bi + (1 if bj > bi else -1)]
func _ai_p2() -> Dictionary:
	var c: Dictionary = {"x": 0.0, "z": 0.0, "act": false}; var gx: float = tx; var gz: float = tz; var reach: float = 1.5; var act: bool = false
	var ready_n: int = 0
	for ps in pen_s: ready_n += int((ps as Dictionary)["ready"])
	var hb: int = 1 if phold == 1 else 0; var need_b: int = int(L["qb"]) - _bales() - hb; var cap: int = W.size() * int(_f("wagonCap")) - _bales() - hb
	if phold == 2:
		var st: Vector2 = L["stall"]; gx = st.x; gz = st.y; reach = _f("stallReach") - 0.8; act = true
	elif phold == 1:
		var bd: float = 1e9
		for wv in W:
			var w: Dictionary = wv; var d: float = _dist(px, pz, float(w["x"]), float(w["z"]))
			if int(w["load"]) < int(_f("wagonCap")) and d < bd: bd = d; gx = float(w["x"]); gz = float(w["z"]); reach = _f("tossRange") - 1.5; act = true
	elif need_b > 0 and cap > 0:
		var bd3: float = 1e9
		for h in L["hay"]:
			var hv: Vector2 = h; var d3: float = _dist(px, pz, hv.x, hv.y) + _dist(hv.x, hv.y, tx, tz) * 0.6
			if d3 < bd3: bd3 = d3; gx = hv.x; gz = hv.y
		reach = _f("reach") - 0.8; act = true
	elif crates + ready_n + (1 if phold == 2 else 0) < int(L["qc"]) or ready_n > 0:
		var pi: int = -1; var bd4: float = 1e9; var pens: Array = L["pens"]
		for i in range(pens.size()):
			if int((pen_s[i] as Dictionary)["ready"]) > 0:
				var d4: float = _dist(px, pz, float((pens[i] as Dictionary)["x"]), float((pens[i] as Dictionary)["z"]))
				if d4 < bd4: bd4 = d4; pi = i
		if pi >= 0: gx = float((pens[pi] as Dictionary)["x"]); gz = float((pens[pi] as Dictionary)["z"]); reach = _f("reach") - 0.2; act = true
		else:
			for i in range(pens.size()):
				if float((pen_s[i] as Dictionary)["cd"]) > 0.0: continue
				var n: int = 0
				for av in animals:
					if int((av as Dictionary)["st"]) == 0 and int((av as Dictionary)["k"]) == int((pens[i] as Dictionary)["k"]): n += 1
				if n > 0:
					var d5: float = _dist(px, pz, float((pens[i] as Dictionary)["bx"]), float((pens[i] as Dictionary)["bz"]))
					if d5 < bd4: bd4 = d5; pi = i
			if pi >= 0: gx = float((pens[pi] as Dictionary)["bx"]); gz = float((pens[pi] as Dictionary)["bz"]); reach = _f("reach") - 0.8; act = true
	var nv: Vector2 = _nav_to(gx, gz); var dd: float = _dist(px, pz, gx, gz); ai_cd = maxf(0.0, ai_cd - DT)
	if act and dd <= reach:
		if ai_cd <= 0.0: c["act"] = true; ai_cd = 0.45
		return c
	if dd > reach * 0.8 or not act:
		var dx: float = nv.x - px; var dz: float = nv.y - pz; var l: float = sqrt(dx * dx + dz * dz)
		if l > 0.3: c["x"] = dx / l; c["z"] = dz / l
	return c
## ---------------------------------------------------------------------------
# scene, models, visuals
## ---------------------------------------------------------------------------
func _col(h: String) -> Color: return Color.html(h)

func _mat(color: Color, emis: float = 0.0, rough: float = 0.8, metal: float = 0.0) -> StandardMaterial3D:
	var key: String = "%s_%s_%s_%s" % [color.to_html(), str(emis), str(rough), str(metal)]
	if _mats.has(key): return _mats[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	m.metallic = metal
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = emis
	_mats[key] = m
	return m

func _mi(parent: Node, mesh: Mesh, color: Color, pos: Vector3, emis: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = _mat(color, emis, 0.7, 0.0)
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi

func _box(parent: Node, size: Vector3, color: Color, pos: Vector3, emis: float = 0.0) -> MeshInstance3D:
	var bm := BoxMesh.new()
	bm.size = size
	return _mi(parent, bm, color, pos, emis)

func _cyl(parent: Node, r: float, h: float, color: Color, pos: Vector3, rx: float = 0.0, emis: float = 0.0) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = r
	cm.bottom_radius = r
	cm.height = h
	cm.radial_segments = 14
	cm.rings = 1
	var mi: MeshInstance3D = _mi(parent, cm, color, pos, emis)
	mi.rotation.x = rx
	return mi

func _sph(parent: Node, r: float, color: Color, pos: Vector3) -> MeshInstance3D:
	var sm := SphereMesh.new()
	sm.radius = r
	sm.height = r * 2.0
	sm.radial_segments = 12
	sm.rings = 6
	return _mi(parent, sm, color, pos)

func _ring(parent: Node, r: float, color: Color, pos: Vector3) -> MeshInstance3D:
	var tm := TorusMesh.new()
	tm.inner_radius = r - 0.16
	tm.outer_radius = r
	tm.rings = 24
	tm.ring_segments = 6
	var mi: MeshInstance3D = _mi(parent, tm, color, pos)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = Color(color.r, color.g, color.b, 0.5)
	mi.material_override = m
	mi.scale = Vector3(1.0, 0.1, 1.0)
	ring_mats.append(m)
	return mi

func _label(parent: Node, text: String, pos: Vector3, color: Color, px_size: float = 0.012) -> Label3D:
	var lb := Label3D.new()
	lb.text = text
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lb.no_depth_test = true
	lb.font_size = 48
	lb.pixel_size = px_size
	lb.outline_size = 12
	lb.modulate = color
	lb.position = pos
	parent.add_child(lb)
	return lb

func _setup_scene() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = _col(str(TH.get("sky", "#f7b35a")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.72, 0.78, 0.95)
	env.ambient_light_energy = 0.7
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.82, 0.55)
	key_light.light_energy = 1.2
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 110.0
	add_child(key_light)
	key_light.rotation_degrees = Vector3(-52.0, 35.0, 0.0)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.6, 0.3)
	rim.light_energy = 0.6
	add_child(rim)
	rim.rotation_degrees = Vector3(-20.0, -150.0, 0.0)
	cam = Camera3D.new()
	cam.fov = 42.0
	cam.far = 600.0
	add_child(cam)
	cam.position = Vector3(0.0, 50.0, 33.0)
	cam.look_at(Vector3(0.0, 0.0, 1.5))
	cam.current = true
	var fb := StaticBody3D.new()
	var fs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(220.0, 1.0, 150.0)
	fs.shape = bs
	fb.add_child(fs)
	fb.position = Vector3(0.0, -0.5, 0.0)
	add_child(fb)
	var pm := PlaneMesh.new()
	pm.size = Vector2(220.0, 150.0)
	_mi(fb, pm, _col(str(TH.get("ground", "#d9a63f"))), Vector3(0.0, 0.5, 0.0))

## ---- GLB templates (GLTFDocument/GLTFState held in _gltf_keep, freed in _exit_tree) ----
func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D: out.append(n)
	for c in n.get_children(): _find_meshes(c, out)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer: return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null: return r
	return null

## imported pantry GLBs may carry physics bodies: switch them off so they never push the players; give shapeless ones a disabled stub shape
func _strip_physics(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
		var ok: bool = false
		for c in n.get_children():
			if c is CollisionShape3D and (c as CollisionShape3D).shape != null: ok = true
		if not ok:
			var cs := CollisionShape3D.new()
			cs.shape = BoxShape3D.new()
			n.add_child(cs)
	if n is CollisionShape3D: (n as CollisionShape3D).disabled = true
	for c in n.get_children(): _strip_physics(c)

func _bounds(root: Node3D, rz: float) -> Array:
	var meshes: Array = []
	_find_meshes(root, meshes)
	var mn: Vector3 = Vector3(1e9, 1e9, 1e9)
	var mx: Vector3 = Vector3(-1e9, -1e9, -1e9)
	var rot: Basis = Basis(Vector3(0.0, 0.0, 1.0), rz)
	for m in meshes:
		var mi: MeshInstance3D = m
		var bb: AABB = mi.get_aabb()
		var xf: Transform3D = Transform3D.IDENTITY
		var cur: Node = mi
		while cur != null and cur != root:
			if cur is Node3D: xf = (cur as Node3D).transform * xf
			cur = cur.get_parent()
		for k in range(8):
			var corner: Vector3 = rot * (xf * (bb.position + Vector3(bb.size.x * float(k & 1), bb.size.y * float((k >> 1) & 1), bb.size.z * float((k >> 2) & 1))))
			mn = Vector3(minf(mn.x, corner.x), minf(mn.y, corner.y), minf(mn.z, corner.z))
			mx = Vector3(maxf(mx.x, corner.x), maxf(mx.y, corner.y), maxf(mx.z, corner.z))
	return [mn, mx, meshes.size()]

func _load_templates() -> void:
	for idv in ASSET_IDS:
		var id: String = str(idv)
		var path: String = "res://assets/%s.glb" % id
		if not FileAccess.file_exists(path): continue
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		_gltf_keep.append(doc)
		_gltf_keep.append(state)
		if doc.append_from_file(ProjectSettings.globalize_path(path), state) != OK: continue
		var n: Node = doc.generate_scene(state)
		if n == null: continue
		if not (n is Node3D):
			n.free()
			continue
		var root: Node3D = n as Node3D
		_strip_physics(root)
		var bd: Array = _bounds(root, 0.0)
		if int(bd[2]) == 0 or (bd[1] as Vector3).y <= (bd[0] as Vector3).y:
			root.free()
			continue
		_tpl[id] = {"node": root}

# model holder: root (positioned by the game) > inner (procedural bob) > wrap (yaw) > model or procedural fallback
func _visual(id: String, h: float, yaw: float, rz: float, proc: Node3D, sy: float = 1.0, w: float = 0.0, dz: float = 0.0) -> Dictionary:
	var root := Node3D.new()
	var inner := Node3D.new()
	root.add_child(inner)
	var d: Dictionary = {"root": root, "inner": inner, "ap": null, "cur": "", "ph": randf() * 6.0}
	if _tpl.has(id):
		var model: Node3D = ((_tpl[id] as Dictionary)["node"] as Node3D).duplicate() as Node3D
		var bd: Array = _bounds(model, rz)
		var mn: Vector3 = bd[0]
		var mx: Vector3 = bd[1]
		var s: float = 1.0
		if h > 0.0: s = h / maxf(0.01, mx.y - mn.y)
		elif w > 0.0: s = w / maxf(0.01, mx.x - mn.x)
		var szz: float = dz / maxf(0.01, (mx.z - mn.z) * s) if dz > 0.0 else 1.0
		var wr := Node3D.new()
		wr.rotation.y = yaw
		inner.add_child(wr)
		wr.add_child(model)
		model.rotation.z = rz
		model.scale = Vector3(s, s * sy, s * szz)
		model.position = Vector3(-(mn.x + mx.x) * 0.5 * s, -mn.y * s * sy, -(mn.z + mx.z) * 0.5 * s * szz)
		var ms: Array = []
		_find_meshes(model, ms)
		for m in ms:
			(m as MeshInstance3D).set_meta("allow_float", true)
			(m as MeshInstance3D).set_meta("allow_buried", true)
		d["ap"] = _find_ap(model)
		_play(d, ["idle"])
		if proc != null: proc.free()
	elif proc != null: inner.add_child(proc)
	return d

func _play(d: Dictionary, names: Array) -> void:
	var apv: Variant = d.get("ap", null)
	if apv == null: return
	var ap: AnimationPlayer = apv
	var found: String = ""
	for nm in names:
		for an in ap.get_animation_list():
			if str(an).to_lower().find(str(nm)) >= 0 and found == "": found = str(an)
	if found == "": return
	if str(d["cur"]) != found:
		var anim: Animation = ap.get_animation(found)
		if anim != null: anim.loop_mode = Animation.LOOP_LINEAR
		ap.play(found, 0.15)
		d["cur"] = found

func _lively(d: Dictionary, moving: bool, amp: float) -> void:
	if str(d["cur"]) != "": return
	var inner: Node3D = d["inner"]
	var w: float = 11.0 if moving else 2.2
	var ph: float = float(d["ph"])
	inner.position.y = absf(sin(t_anim * w + ph)) * (0.16 if moving else 0.03) * amp
	inner.rotation.z = sin(t_anim * w + ph) * (0.07 if moving else 0.015) * amp
	inner.scale.y = 1.0 + sin(t_anim * w * 2.0 + ph) * (0.035 if moving else 0.01)

## ---- procedural fallbacks (visible on frame 1) ----
func _proc_tractor() -> Node3D:
	var g := Node3D.new()
	var red: Color = _col(str(TH.get("accent", "#b8321f")))
	var dark: Color = Color(0.17, 0.15, 0.13)
	_box(g, Vector3(1.7, 0.7, 1.0), red, Vector3(0.0, 0.75, 0.0))
	_box(g, Vector3(0.8, 0.8, 0.9), red, Vector3(-0.35, 1.45, 0.0))
	_box(g, Vector3(0.9, 0.08, 1.05), dark, Vector3(-0.35, 1.9, 0.0))
	_cyl(g, 0.62, 0.32, dark, Vector3(-0.55, 0.62, 0.62), PI / 2.0)
	_cyl(g, 0.62, 0.32, dark, Vector3(-0.55, 0.62, -0.62), PI / 2.0)
	_cyl(g, 0.38, 0.32, dark, Vector3(0.65, 0.38, 0.5), PI / 2.0)
	_cyl(g, 0.38, 0.32, dark, Vector3(0.65, 0.38, -0.5), PI / 2.0)
	return g

func _proc_wagon() -> Node3D:
	var g := Node3D.new()
	var wood: Color = Color(0.54, 0.35, 0.16)
	var wood2: Color = Color(0.78, 0.58, 0.34)
	_box(g, Vector3(2.1, 0.22, 1.5), wood, Vector3(0.0, 0.5, 0.0))
	_box(g, Vector3(2.1, 0.5, 0.1), wood2, Vector3(0.0, 0.85, 0.7))
	_box(g, Vector3(2.1, 0.5, 0.1), wood2, Vector3(0.0, 0.85, -0.7))
	_box(g, Vector3(0.1, 0.5, 1.5), wood2, Vector3(-1.0, 0.85, 0.0))
	_box(g, Vector3(0.6, 0.08, 0.14), Color(0.17, 0.15, 0.13), Vector3(1.4, 0.45, 0.0))
	for sx in [-0.7, 0.7]:
		for sz in [-0.8, 0.8]: _cyl(g, 0.34, 0.2, Color(0.17, 0.15, 0.13), Vector3(float(sx), 0.34, float(sz)), PI / 2.0)
	return g

func _proc_animal(k: int) -> Node3D:
	var g := Node3D.new()
	var wh: Color = Color(0.96, 0.94, 0.9)
	var dk: Color = Color(0.17, 0.15, 0.13)
	if k == 0:
		_box(g, Vector3(1.3, 0.8, 0.7), wh, Vector3(0.0, 0.9, 0.0))
		_box(g, Vector3(0.4, 0.4, 0.45), wh, Vector3(0.8, 1.15, 0.0))
		_box(g, Vector3(0.4, 0.3, 0.3), dk, Vector3(0.2, 1.0, 0.36))
		for lx in [-0.5, 0.5]:
			for lz in [-0.25, 0.25]: _box(g, Vector3(0.14, 0.55, 0.14), dk, Vector3(float(lx), 0.3, float(lz)))
	elif k == 1:
		_box(g, Vector3(0.95, 0.55, 0.6), Color(0.95, 0.94, 0.9), Vector3(0.0, 0.6, 0.0))
		_box(g, Vector3(0.3, 0.3, 0.3), dk, Vector3(0.6, 0.7, 0.0))
		for lx in [-0.3, 0.3]: _box(g, Vector3(0.1, 0.3, 0.4), dk, Vector3(float(lx), 0.15, 0.0))
	else:
		_sph(g, 0.24, wh, Vector3(0.0, 0.32, 0.0))
		_sph(g, 0.13, wh, Vector3(0.2, 0.52, 0.0))
		_box(g, Vector3(0.1, 0.06, 0.08), Color(0.95, 0.6, 0.18), Vector3(0.34, 0.5, 0.0))
	return g

func _proc_farmer() -> Node3D:
	var g := Node3D.new()
	_cyl(g, 0.3, 0.9, Color(0.23, 0.44, 0.75), Vector3(0.0, 0.75, 0.0))
	_sph(g, 0.26, Color(0.95, 0.77, 0.6), Vector3(0.0, 1.45, 0.0))
	_cyl(g, 0.45, 0.06, Color(0.94, 0.81, 0.42), Vector3(0.0, 1.65, 0.0))
	return g

func _proc_stall() -> Node3D:
	var g := Node3D.new()
	_box(g, Vector3(2.4, 0.9, 1.2), Color(0.78, 0.58, 0.34), Vector3(0.0, 0.45, 0.0))
	_box(g, Vector3(2.6, 0.1, 1.6), _col(str(TH.get("accent", "#b8321f"))), Vector3(0.0, 2.05, 0.3))
	for sx in [-1.1, 1.1]: _box(g, Vector3(0.12, 2.0, 0.12), Color(0.54, 0.35, 0.16), Vector3(float(sx), 1.0, 0.5))
	return g

func _proc_coin() -> Node3D:
	var g := Node3D.new()
	_cyl(g, 0.38, 0.1, Color(1.0, 0.78, 0.24), Vector3.ZERO, PI / 2.0, 0.4)
	return g

func _bale_node() -> Node3D:
	var g := Node3D.new()
	_box(g, Vector3(0.62, 0.42, 0.46), Color(0.94, 0.75, 0.23), Vector3(0.0, 0.21, 0.0))
	return g

func _make_actors() -> void:
	var s1 := BoxShape3D.new()
	s1.size = Vector3(1.4, 1.2, 2.2)
	p1_body = _body(s1, "Player1", 2)
	p1_body.add_to_group("player")
	trac_v = _visual("vehicle_tractor_farm", 2.0, QP, 0.0, _proc_tractor())
	p1_body.add_child(trac_v["root"])
	var s2 := CapsuleShape3D.new()
	s2.radius = 0.4
	s2.height = 1.2
	p2_body = _body(s2, "Player2", 4)
	p2_body.add_to_group("player2")
	farm_v = _visual("human_farmer_sunny", 1.7, QP, QP, _proc_farmer())
	p2_body.add_child(farm_v["root"])
	held_bale = _bale_node()
	held_crate = _box(p2_body, Vector3(0.6, 0.45, 0.45), Color(0.72, 0.48, 0.23), Vector3(0.0, 2.1, 0.0))
	held_bale.position = Vector3(0.0, 2.1, 0.0)
	p2_body.add_child(held_bale)
	_label(p2_body, "P2", Vector3(0.0, 3.0, 0.0), Color(1.0, 0.7, 0.9))
	_label(p1_body, "P1", Vector3(0.0, 3.4, 0.0), Color(0.6, 0.9, 1.0))
	for i in range(3):
		var wn := Node3D.new()
		wn.add_child(_proc_wagon())
		var bs: Array = []
		for k in range(3):
			var b: Node3D = _bale_node()
			b.position = Vector3(-0.55 + float(k) * 0.55, 0.62, 0.0)
			b.scale = Vector3(0.9, 1.3, 2.4)
			wn.add_child(b)
			bs.append(b)
		wn.set_meta("bales", bs)
		add_child(wn)
		wagon_nodes.append(wn)

func _body(shape: Shape3D, nm: String, layer: int) -> CharacterBody3D:
	var b := CharacterBody3D.new()
	b.name = nm
	b.collision_layer = layer
	b.collision_mask = 1
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.position.y = 0.6
	b.add_child(cs)
	add_child(b)
	return b

## ---------------------------------------------------------------------------
# world (rebuilt per route)
## ---------------------------------------------------------------------------
func _build_world() -> void:
	if world_root != null:
		remove_child(world_root)
		world_root.free()
	world_root = Node3D.new()
	add_child(world_root)
	coin_nodes = []
	animal_v = []
	bell_nodes = []
	ring_mats = []
	var g: Node3D = world_root
	var wood: Color = Color(0.54, 0.35, 0.16)
	var wood2: Color = Color(0.78, 0.58, 0.34)
	var hay: Color = Color(0.94, 0.75, 0.23)
	for rv in L["rivers"]:
		var r: Array = rv
		var x0: float = maxf(float(r[0]), -38.0)
		var x1: float = minf(float(r[1]), 38.0)
		var z0: float = maxf(float(r[2]), -26.0)
		var z1: float = minf(float(r[3]), 26.0)
		var pm := PlaneMesh.new()
		pm.size = Vector2(x1 - x0, z1 - z0)
		_mi(g, pm, Color(0.23, 0.6, 0.84), Vector3((x0 + x1) / 2.0, 0.03, (z0 + z1) / 2.0), 0.35)
		_box(g, Vector3(x1 - x0 + 0.5, 0.06, z1 - z0 + 0.5), wood, Vector3((x0 + x1) / 2.0, -0.05, (z0 + z1) / 2.0))
	for bv in L["bridges"]:
		var b: Array = bv
		var lx: bool = (float(b[1]) - float(b[0])) >= (float(b[3]) - float(b[2]))
		var ln: float = (float(b[1]) - float(b[0])) if lx else (float(b[3]) - float(b[2]))
		var wd: float = (float(b[3]) - float(b[2])) if lx else (float(b[1]) - float(b[0]))
		var bg := Node3D.new()
		bg.position = Vector3((float(b[0]) + float(b[1])) / 2.0, 0.0, (float(b[2]) + float(b[3])) / 2.0)
		bg.rotation.y = 0.0 if lx else QP
		g.add_child(bg)
		var nt: int = maxi(2, int(round(ln / 0.6)))
		for k in range(nt): _box(bg, Vector3(ln / float(nt) * 0.9, 0.16, wd), wood if k % 2 == 1 else wood2, Vector3(-ln / 2.0 + (float(k) + 0.5) * ln / float(nt), 0.3, 0.0))
		for sd in [-1.0, 1.0]:
			_box(bg, Vector3(ln, 0.1, 0.1), wood2, Vector3(0.0, 1.1, float(sd) * (wd / 2.0 - 0.05)))
			for k in range(4): _box(bg, Vector3(0.14, 0.9, 0.14), wood, Vector3(-ln / 2.0 + float(k) * ln / 3.0, 0.7, float(sd) * (wd / 2.0 - 0.05)))
		var tn: int = maxi(1, int(round(ln / 2.6)))
		for k in range(tn):
			var bvis: Dictionary = _visual("landmark_wooden_bridge", 0.0, 0.0, 0.0, null, 0.4, ln / float(tn), wd * 0.96)
			(bvis["root"] as Node3D).position = Vector3(-ln / 2.0 + (float(k) + 0.5) * ln / float(tn), 0.34, 0.0)
			bg.add_child(bvis["root"])
	var path: Array = L["path"]
	for i in range(path.size() - 1):
		var a: Vector2 = path[i]
		var b2: Vector2 = path[i + 1]
		if _line_clear(a.x, a.y, b2.x, b2.y):
			var seg: MeshInstance3D = _box(g, Vector3(a.distance_to(b2), 0.03, 3.4), Color(0.79, 0.59, 0.29), Vector3((a.x + b2.x) / 2.0, 0.035, (a.y + b2.y) / 2.0))
			seg.rotation.y = -atan2(b2.y - a.y, b2.x - a.x)
	var pens: Array = L["pens"]
	for i in range(pens.size()):
		var q: Dictionary = pens[i]
		var qx: float = float(q["x"])
		var qz: float = float(q["z"])
		_box(g, Vector3(5.8, 0.05, 4.0), Color(0.79, 0.57, 0.16), Vector3(qx, 0.03, qz))
		for sd in [-1.0, 1.0]:
			_box(g, Vector3(6.2, 0.08, 0.08), wood2, Vector3(qx, 0.7, qz + float(sd) * 2.2))
			_box(g, Vector3(0.08, 0.08, 4.4), wood2, Vector3(qx + float(sd) * 3.1, 0.7, qz))
			for k in range(5): _box(g, Vector3(0.14, 0.95, 0.14), wood, Vector3(qx - 3.1 + float(k) * 1.55, 0.47, qz + float(sd) * 2.2))
		_label(g, str(KIND_NAMES[int(q["k"])]), Vector3(qx, 2.5, qz + 2.3), Color(1.0, 0.9, 0.5))
		var bp := Vector3(float(q["bx"]), 0.0, float(q["bz"]))
		_cyl(g, 0.1, 2.0, wood, bp + Vector3(0.0, 1.0, 0.0))
		var bell := Node3D.new()
		bell.position = bp + Vector3(0.0, 1.9, 0.0)
		g.add_child(bell)
		_sph(bell, 0.28, Color(1.0, 0.78, 0.24), Vector3(0.0, -0.25, 0.0))
		bell_nodes.append({"n": bell, "sw": 0.0})
		_ring(g, _f("reach"), Color(1.0, 0.82, 0.3), bp + Vector3(0.0, 0.09, 0.0))
	for hv in L["hay"]:
		var hp: Vector2 = hv
		_cyl(g, 0.55, 0.95, hay, Vector3(hp.x - 0.5, 0.55, hp.y), PI / 2.0)
		_cyl(g, 0.55, 0.95, hay, Vector3(hp.x + 0.5, 0.55, hp.y), PI / 2.0)
		_cyl(g, 0.55, 0.95, hay, Vector3(hp.x, 1.4, hp.y), PI / 2.0)
		_label(g, "HAY", Vector3(hp.x, 2.7, hp.y), Color(1.0, 0.9, 0.5))
		_ring(g, _f("reach"), Color(1.0, 0.9, 0.4), Vector3(hp.x, 0.09, hp.y))
	var st: Vector2 = L["stall"]
	var pk: Vector2 = L["park"]
	var sv: Dictionary = _visual("landmark_market_stall", 2.4, 0.0, 0.0, _proc_stall())
	(sv["root"] as Node3D).position = Vector3(st.x, 0.0, st.y)
	g.add_child(sv["root"])
	_label(g, "MARKET", Vector3(st.x, 3.6, st.y), Color(1.0, 0.95, 0.7))
	var pr: MeshInstance3D = _ring(g, _f("parkR"), Color(1.0, 0.42, 0.24), Vector3(pk.x, 0.09, pk.y))
	park_mat = pr.material_override as StandardMaterial3D
	_ring(g, _f("stallReach") - 0.5, Color(1.0, 0.9, 0.4), Vector3(st.x, 0.09, st.y))
	for c in L["coins"]:
		var cp: Vector2 = c
		var cv: Dictionary = _visual("plat_star_coin", 0.9, 0.0, 0.0, _proc_coin())
		(cv["root"] as Node3D).position = Vector3(cp.x, 1.0, cp.y)
		g.add_child(cv["root"])
		coin_nodes.append(cv["root"])
	for a in L["animals"]:
		var ad: Dictionary = a
		var k2: int = int(ad["k"])
		var av: Dictionary = _visual(str(ANIM_ID[k2]), float(ANIM_H[k2]), QP, 0.0, _proc_animal(k2))
		g.add_child(av["root"])
		animal_v.append(av)
	_box(g, Vector3(8.0, 4.4, 6.0), _col(str(TH.get("accent", "#b8321f"))), Vector3(-24.0, 2.2, -26.0))
	_cyl(g, 1.3, 6.0, Color(0.85, 0.82, 0.77), Vector3(-18.5, 3.0, -27.0))

## ---------------------------------------------------------------------------
# per-frame visuals
## ---------------------------------------------------------------------------
func _deck_at(x: float, z: float) -> float:
	for b in L["bridges"]:
		if _in_rect(b as Array, x, z): return 0.4
	return 0.0

func _yaw_of(fx: float, fz: float) -> float: return atan2(-fz, fx)

func _update_visuals(dt: float) -> void:
	t_anim += dt
	var tr: Node3D = trac_v["root"]
	tr.rotation.y = -th
	tr.position.y = lerpf(tr.position.y, _deck_at(tx, tz), minf(1.0, dt * 10.0))
	_lively(trac_v, absf(tv) > 0.3, 0.5)
	for i in range(wagon_nodes.size()):
		var wn: Node3D = wagon_nodes[i]
		wn.visible = i < W.size()
		if i >= W.size(): continue
		var w: Dictionary = W[i]
		wn.position = Vector3(float(w["x"]), _deck_at(float(w["x"]), float(w["z"])), float(w["z"]))
		wn.rotation.y = -float(w["h"])
		var bs: Array = wn.get_meta("bales")
		for k in range(3): (bs[k] as Node3D).visible = k < int(w["load"])
	var fr: Node3D = farm_v["root"]
	fr.rotation.y = lerp_angle(fr.rotation.y, _yaw_of(pfx, pfz), minf(1.0, dt * 14.0))
	fr.position.y = _deck_at(px, pz)
	_lively(farm_v, pmv == 1, 1.0)
	held_bale.visible = phold == 1
	held_crate.visible = phold == 2
	for i in range(animals.size()):
		var a: Dictionary = animals[i]
		var av: Dictionary = animal_v[i]
		var ar: Node3D = av["root"]
		var mv: bool = int(a["st"]) == 1 or (int(a["st"]) == 0 and _dist(float(a["x"]), float(a["z"]), float(a["tx"]), float(a["tz"])) > 0.2)
		ar.position = Vector3(float(a["x"]), 0.0, float(a["z"]))
		ar.rotation.y = lerp_angle(ar.rotation.y, _yaw_of(float(a["fx"]), float(a["fz"])), minf(1.0, dt * 8.0))
		_play(av, ["walk"] if mv else ["idle"])
		_lively(av, mv, 1.4 if int(a["st"]) == 1 else 0.8)
	for i in range(coin_nodes.size()):
		var cn: Node3D = coin_nodes[i]
		cn.visible = bool(coin_on[i])
		cn.rotation.y = t_anim * 3.0 + float(i)
		cn.position.y = 1.0 + sin(t_anim * 3.0 + float(i)) * 0.12
	for bn in bell_nodes:
		var bd: Dictionary = bn
		bd["sw"] = float(bd["sw"]) * exp(-2.2 * dt)
		(bd["n"] as Node3D).rotation.z = sin(t_anim * 22.0) * float(bd["sw"])
	for m in ring_mats:
		var rm: StandardMaterial3D = m
		rm.albedo_color.a = 0.4 + sin(t_anim * 4.0) * 0.2
	_update_fx(dt)
	shake = maxf(0.0, shake - dt * 2.0)
	cam.position = Vector3((randf() - 0.5) * shake * 0.8, 50.0 + (randf() - 0.5) * shake * 0.8, 33.0)

func _burst(x: float, y: float, z: float, color: Color, size: float, n: int = 9) -> void:
	for i in range(n):
		var a: float = float(i) / float(n) * TAU + randf()
		var sp: float = 2.5 + randf() * 3.5
		var sm := SphereMesh.new()
		sm.radius = 0.14 * size
		sm.height = 0.28 * size
		sm.radial_segments = 6
		sm.rings = 3
		var mi: MeshInstance3D = _mi(self, sm, color, Vector3(x, y, z), 1.5)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fx_list.append({"n": mi, "v": Vector3(cos(a) * sp, 2.0 + randf() * 3.5, sin(a) * sp), "t": 0.0, "max": 0.7 + randf() * 0.4})

func _pop(x: float, y: float, z: float, text: String, color: Color) -> void:
	var lb: Label3D = _label(self, text, Vector3(x, y, z), color, 0.016)
	lb.render_priority = 5
	pop_list.append({"n": lb, "t": 1.3, "y": y})

func _update_fx(dt: float) -> void:
	for i in range(fx_list.size() - 1, -1, -1):
		var f: Dictionary = fx_list[i]
		var n: MeshInstance3D = f["n"]
		f["t"] = float(f["t"]) + dt
		var v: Vector3 = f["v"]
		v.y -= 9.0 * dt
		f["v"] = v
		n.position = Vector3(n.position.x + v.x * dt, maxf(0.1, n.position.y + v.y * dt), n.position.z + v.z * dt)
		if float(f["t"]) >= float(f["max"]):
			n.queue_free()
			fx_list.remove_at(i)
	for i in range(pop_list.size() - 1, -1, -1):
		var p: Dictionary = pop_list[i]
		var lb: Label3D = p["n"]
		p["t"] = float(p["t"]) - dt
		lb.position.y = float(p["y"]) + (1.3 - float(p["t"])) * 1.4
		lb.modulate.a = clampf(float(p["t"]) * 2.0, 0.0, 1.0)
		if float(p["t"]) <= 0.0:
			lb.queue_free()
			pop_list.remove_at(i)

func _banner_set(text: String, sub: String, t: float) -> void:
	banner_text = text
	banner_sub = sub
	banner_t = t

func _sfx(kind: String) -> void:
	if sfx != null and is_instance_valid(sfx) and sfx.has_method("play_sfx"): sfx.call("play_sfx", kind)

func _say(clip: String) -> void:
	var now: float = Time.get_ticks_msec() / 1000.0
	if now - last_voice < 2.6 or voice_player == null: return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not voice_cache.has(clip):
		voice_cache[clip] = null
		if FileAccess.file_exists(path): voice_cache[clip] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	var s: Variant = voice_cache[clip]
	if s != null:
		last_voice = now
		voice_player.stream = s as AudioStream
		voice_player.play()

func _on_event(e: Dictionary) -> void:
	var a: int = int(e["a"])
	var b: int = int(e["b"])
	var tp: Vector3 = Vector3(tx, 0.0, tz)
	var pp: Vector3 = Vector3(px, 0.0, pz)
	var pens: Array = L.get("pens", [])
	match str(e["t"]):
		"level":
			_build_world()
			_banner_set("ROUTE %d - %s" % [lvl + 1, str(L["name"]).to_upper()], "Press any key to roll out", 99.0)
			_say("guide_coop_join" if lvl == 0 else "guide_follow")
		"go":
			_banner_set("HARVEST TIME!", "", 1.1)
			_sfx("victory")
			_say("race_go")
		"gear":
			_sfx("jump")
			_pop(tp.x, 3.2, tp.z, "LOW GEAR: slower, stronger pull" if a == 1 else "HIGH GEAR: faster", Color(1.0, 0.89, 0.48))
		"coin":
			var c: Vector2 = (L["coins"] as Array)[a]
			_burst(c.x, 1.0, c.y, Color(1.0, 0.82, 0.3), 0.9, 7)
			_sfx("coin")
			_pop(c.x, 1.8, c.y, "+%d" % b, Color(1.0, 0.82, 0.3))
		"bell":
			var q: Dictionary = pens[a]
			(bell_nodes[a] as Dictionary)["sw"] = 0.9
			_sfx("bank")
			_pop(float(q["bx"]), 2.6, float(q["bz"]), ("%s coming x%d" % [KIND_NAMES[int(q["k"])], b]) if b > 0 else "Nobody left to call", Color(1.0, 0.89, 0.48))
		"penned":
			var q2: Dictionary = pens[a]
			_burst(float(q2["x"]), 1.2, float(q2["z"]), Color(1.0, 0.94, 0.63), 1.2)
			_sfx("coin")
			_pop(float(q2["x"]), 2.2, float(q2["z"]), "+%d penned!" % b, Color(0.66, 1.0, 0.69))
		"crate":
			_sfx("bank")
			_pop(pp.x, 2.8, pp.z, "CRATE!", Color(1.0, 0.85, 0.63))
		"pick":
			_sfx("bank")
			_pop(pp.x, 2.8, pp.z, "BALE!", Color(1.0, 0.89, 0.48))
		"toss":
			var w: Dictionary = W[a]
			_burst(float(w["x"]), 1.2, float(w["z"]), Color(1.0, 0.82, 0.3), 0.9, 6)
			_sfx("stomp")
			_pop(float(w["x"]), 2.2, float(w["z"]), "+%d" % b, Color(1.0, 0.89, 0.48))
		"full": _pop(pp.x, 2.8, pp.z, "Wagons are full!", Color(1.0, 0.6, 0.48))
		"nowagon": _pop(pp.x, 2.8, pp.z, "Get closer to a wagon!", Color(1.0, 0.6, 0.48))
		"nostall": _pop(pp.x, 2.8, pp.z, "Carry it to the market stall!", Color(1.0, 0.6, 0.48))
		"nothing": _pop(pp.x, 2.8, pp.z, "Stand by a bell, pen or hay", Color(1.0, 0.85, 0.63))
		"deliver":
			var st: Vector2 = L["stall"]
			_burst(st.x, 1.8, st.y, Color(1.0, 0.42, 0.24), 1.6, 12)
			_sfx("victory")
			_pop(st.x, 3.0, st.y, "SOLD! +%d" % b, Color(1.0, 0.82, 0.3))
			_say("guide_celebrate")
		"combo": _pop(tp.x, 3.4, tp.z, "COMBO x%d!" % a, Color(0.6, 0.9, 1.0))
		"splash":
			_burst(splash_x, 0.6, splash_z, Color(0.43, 0.78, 1.0), 2.2, 14)
			shake = 1.0
			last_splash_t = sim_t
			_sfx("bump")
			_say("race_bump")
			_pop(splash_x, 2.4, splash_z, "SPLASH! -%d bales" % a, Color(1.0, 0.6, 0.48))
			_banner_set("SPLASH!", "Tries left: %d  -  line up straight before the bridge" % lives, 1.6)
		"clear":
			_burst(tp.x, 2.0, tp.z, Color(1.0, 0.82, 0.3), 2.4, 14)
			_sfx("victory")
			_say("race_win_player")
			_banner_set("ROUTE CLEAR!", "Time bonus +%d%s" % [last_tb, ("  |  flawless +%d" % last_fl) if last_fl > 0 else ""], 99.0)
		"win":
			_sfx("victory")
			_say("guide_party_win")
			_banner_set("HARVEST HEROES!", "Final score %d  |  Space / Enter / R to play again" % score, 999.0)
		"lose":
			_sfx("bump")
			_say("race_behind")
			_banner_set("TIME UP!" if reason == "TIME UP" else "OUT OF TRIES!", "Space / Enter = retry this route   |   R = restart", 999.0)


## ---------------------------------------------------------------------------
## hud, audio, input, main loop
## ---------------------------------------------------------------------------
func _hud_box(fs: int, col: Color, align: int) -> Label:
	var bg := ColorRect.new()
	bg.color = Color(0.2, 0.09, 0.03, 0.74)
	hud_root.add_child(bg)
	bg_boxes.append(bg)
	var lb := Label.new()
	lb.position = Vector2(8.0, 3.0)
	lb.horizontal_alignment = align
	lb.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lb.clip_text = true
	lb.add_theme_font_size_override("font_size", fs)
	lb.add_theme_color_override("font_color", col)
	bg.add_child(lb)
	return lb

func _make_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	hud_root = Control.new()
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(hud_root)
	lbl_tl = _hud_box(13, Color(1.0, 0.89, 0.66), HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _hud_box(22, Color(1.0, 0.82, 0.3), HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _hud_box(13, Color(1.0, 0.89, 0.48), HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _hud_box(13, Color(1.0, 0.96, 0.88), HORIZONTAL_ALIGNMENT_CENTER)
	lbl_banner = Label.new()
	lbl_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_banner.add_theme_font_size_override("font_size", 40)
	lbl_banner.add_theme_color_override("font_color", Color(1.0, 0.82, 0.3))
	lbl_banner.add_theme_color_override("font_outline_color", Color(0.3, 0.1, 0.05))
	lbl_banner.add_theme_constant_override("outline_size", 10)
	lbl_banner.visible = false
	hud_root.add_child(lbl_banner)
	_layout_hud()

func _place(i: int, pos: Vector2, size: Vector2) -> void:
	var bg: ColorRect = bg_boxes[i]
	bg.position = pos
	bg.size = size
	var lb: Label = bg.get_child(0) as Label
	lb.size = size - Vector2(16.0, 6.0)

func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_root.size = vs
	_place(0, Vector2(12.0, 8.0), Vector2(156.0, 84.0))
	_place(1, Vector2(vs.x - 12.0 - 176.0, 8.0), Vector2(176.0, 84.0))
	_place(2, Vector2(180.0, 8.0), Vector2(vs.x - 180.0 - 196.0, 56.0))
	_place(3, Vector2(180.0, vs.y - 8.0 - 38.0), Vector2(vs.x - 180.0 - 240.0, 38.0))
	lbl_banner.position = Vector2(vs.x * 0.5 - 400.0, 170.0)
	lbl_banner.size = Vector2(800.0, 120.0)

func _hint_line() -> String:
	if phase == "intro": return "Golden hour on the farm! P1 drives the convoy, P2 runs the barnyard. Press any key to roll out."
	if phase == "clear": return "Route complete - the market is buzzing!"
	if phase == "win": return "All three farm routes delivered. Fantastic teamwork!"
	if phase == "lose":
		return "Sunset came too soon. Try again - toss bales while the tractor rolls!" if reason == "TIME UP" else "Too many splashes! Heavy wagons are hard to steer - slow down early."
	if sim_t - last_splash_t < 6.0: return "Splash! The trailer swung wide. Heavier loads need more time to stop - brake early and line up straight."
	if phold == 1: return "P2: stand near a wagon and press Enter to toss the bale on board."
	if phold == 2: return "P2: carry the crate to the MARKET stall and press Enter to sell it."
	if _bales() >= 3 and _stop_dist() > 7.0: return "Heavier loads need more time to stop - stopping needs %d m with this load. Brake early!" % int(_stop_dist())
	tip_t += DT
	if tip_t > 7.0:
		tip_t = 0.0
		tip_i = (tip_i + 1) % TIPS.size()
	return str(TIPS[tip_i])

func _update_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	if hud_root.size != vs: _layout_hud()
	var r: Dictionary = _ai_roles()
	lbl_tl.text = "GOLDEN HARVEST\nRoute %d of %d\nTries %d" % [lvl + 1, LV.size(), lives]
	var ai_txt: String = (" | AI " + ("P1 " if bool(r["r1"]) else "") + ("P2" if bool(r["r2"]) else "")) if ai_on else ""
	lbl_score.text = "%d\n%s%s" % [score, ("COMBO x%d (%d)" % [_mult(), combo]) if combo > 1 else "no combo", ai_txt]
	lbl_hint.text = _hint_line() + "\nP1 WASD (Space = gear)  |  P2 Arrows + Enter  |  Tab = AI buddy  |  R = reset"
	lbl_sub.text = "Bales %d/%d  |  Crates %d/%d  |  Load x%.1f  |  Gear %s  |  Stop %d m  |  Time %d" % [_bales(), int(L["qb"]), crates, int(L["qc"]), _load_mass(), "LOW" if low_gear else "HIGH", int(_stop_dist()), int(ceil(time_left))]
	var bt: String = ""
	if phase == "intro": bt = "ROUTE %d - %s\nRolling out in %d  -  or press any key" % [lvl + 1, str(L["name"]).to_upper(), int(ceil(maxf(0.0, ready_t)))]
	elif banner_t > 0.0 and banner_text != "": bt = banner_text + "\n" + banner_sub
	lbl_banner.text = bt
	lbl_banner.visible = bt != ""

func _make_audio() -> void:
	# the dummy audio driver of headless runs leaks playback objects at exit, so skip audio there
	if DisplayServer.get_name() == "headless": return
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Variant = load("res://scripts/sfxr.gd")
		if scr != null and scr is GDScript:
			var inst: Variant = (scr as GDScript).new()
			if inst is Node:
				sfx = inst as Node
				add_child(sfx)

func _axis(neg: bool, pos: bool) -> float: return (1.0 if pos else 0.0) - (1.0 if neg else 0.0)

func _read_human() -> Dictionary:
	var k1l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var k1r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var k1u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var k1d: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var c1: Dictionary = {"x": _axis(k1l, k1r), "z": _axis(k1u, k1d), "act": false}
	var c2: Dictionary = {"x": _axis(Input.is_key_pressed(KEY_LEFT), Input.is_key_pressed(KEY_RIGHT)), "z": _axis(Input.is_key_pressed(KEY_UP), Input.is_key_pressed(KEY_DOWN)), "act": false}
	var enter_key: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var sp: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump") or (Input.is_action_pressed("ui_accept") and not enter_key)
	if sp and not prev_sp: c1["act"] = true
	prev_sp = sp
	if enter_key and not prev_en: c2["act"] = true
	prev_en = enter_key
	for d in Input.get_connected_joypads():
		var dev: int = int(d)
		var tg: Dictionary = c1 if dev % 2 == 0 else c2
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var az: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.2: ax = 0.0
		if absf(az) < 0.2: az = 0.0
		ax += _axis(Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT), Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT))
		az += _axis(Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP), Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN))
		tg["x"] = clampf(float(tg["x"]) + ax, -1.0, 1.0)
		tg["z"] = clampf(float(tg["z"]) + az, -1.0, 1.0)
		var pr: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A) or Input.is_joy_button_pressed(dev, JOY_BUTTON_B)
		if pr and not bool(pad_prev.get(dev, false)): tg["act"] = true
		pad_prev[dev] = pr
	if absf(float(c1["x"])) > 0.01 or absf(float(c1["z"])) > 0.01 or bool(c1["act"]): t_in1 = sim_t
	if absf(float(c2["x"])) > 0.01 or absf(float(c2["z"])) > 0.01 or bool(c2["act"]): t_in2 = sim_t
	return {"c1": c1, "c2": c2}

func _ai_roles() -> Dictionary:
	if not ai_on: return {"r1": false, "r2": false}
	return {"r1": sim_t - t_in1 > 4.0, "r2": sim_t - t_in2 > 4.0}

func _physics_process(delta: float) -> void:
	var dt: float = clampf(delta, 0.0001, 0.05)
	var hum: Dictionary = _read_human()
	var r: Dictionary = _ai_roles()
	var c1: Dictionary = hum["c1"]
	var c2: Dictionary = hum["c2"]
	var alive: bool = phase != "win" and phase != "lose" and phase != "clear"
	if bool(r["r1"]): c1 = _ai_p1() if alive else {"x": 0.0, "z": 0.0, "act": false}
	if bool(r["r2"]): c2 = _ai_p2() if alive else {"x": 0.0, "z": 0.0, "act": false}
	_sim_step(dt, c1, c2)
	_drive_body(p1_body, tx, tz, dt)
	_drive_body(p2_body, px, pz, dt)
	tx = p1_body.position.x
	tz = p1_body.position.z
	px = p2_body.position.x
	pz = p2_body.position.z

func _drive_body(body: CharacterBody3D, gx: float, gz: float, dt: float) -> void:
	var dx: float = gx - body.position.x
	var dz: float = gz - body.position.z
	if absf(dx) + absf(dz) > 3.0:
		body.position = Vector3(gx, body.position.y, gz)
		return
	body.velocity = Vector3(dx / dt, -2.0, dz / dt)
	body.move_and_slide()

func _process(delta: float) -> void:
	var tab: bool = Input.is_key_pressed(KEY_TAB)
	if tab and not prev_tab:
		ai_on = not ai_on
		_pop(tx, 3.2, tz, "AI BUDDY ON" if ai_on else "AI BUDDY OFF", Color(0.58, 0.77, 0.99))
	prev_tab = tab
	var rk: bool = Input.is_key_pressed(KEY_R)
	if rk and not prev_r: _reset_all()
	prev_r = rk
	var evs: Array = events.duplicate()
	events.clear()
	for e in evs: _on_event(e as Dictionary)
	if banner_t > 0.0 and banner_t < 90.0: banner_t -= delta
	_update_visuals(delta)
	_update_hud()

func _exit_tree() -> void:
	if voice_player != null and is_instance_valid(voice_player):
		voice_player.stop()
		voice_player.stream = null
	if sfx != null and is_instance_valid(sfx):
		if sfx.has_method("_exit_tree"): sfx.call("_exit_tree")
		sfx.set_process(false)
		if sfx.get_parent() != null: sfx.get_parent().remove_child(sfx)
		sfx.free()
	sfx = null
	voice_cache.clear()
	for id in _tpl.keys():
		var nd: Node = (_tpl[id] as Dictionary)["node"]
		if nd != null and is_instance_valid(nd) and nd.get_parent() == null: nd.free()
	_tpl.clear()
	_gltf_keep.clear()
	_mats.clear()
	fx_list.clear()
	pop_list.clear()
	animal_v.clear()
	coin_nodes.clear()
	bell_nodes.clear()
	ring_mats.clear()
	wagon_nodes.clear()
	bg_boxes.clear()
	trac_v.clear()
	farm_v.clear()
	pad_prev.clear()
	events.clear()
	LV.clear()
	park_mat = null
