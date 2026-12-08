# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Meadow Kite Festival (kite_festival_duel) - generated Godot build. Same rules and numbers as the web build.
extends Node3D
const RECIPE_JSON: String = '{"id":"kite_festival_duel","title":"Meadow Kite Festival","genre":"kite_festival_duel","theme":{"sky":"#5cc8ff","ground":"#4caf50","accent":"#ffd23f"},"params":{"introTime":1.2,"clearTime":3.2,"laneZ":2.6,"laneBand":1.5,"startX":0,"runner":{"speed":6.6,"backMul":0.7,"accel":26,"laneSpeed":4.2,"groundMul":0.6,"reelStep":0.3},"kite":{"tether":9,"minTether":2.4,"reelRate":6.5,"payRate":3.2,"tetherK":34,"tetherDamp":4,"gravity":7,"drag":1.25,"liftK":0.55,"liftMax":17,"spill":0.15,"radius":0.65,"handY":1.4,"groundY":0.35,"stunTime":1.3,"boostAccel":14,"knock":3},"thermal":{"radius":3,"catchR":2.5,"topPad":3,"updraft":6,"score":120,"timeBonus":1.5,"cooldown":4.5,"boostTime":1.4},"butterfly":{"radius":1.7,"score":60,"timeBonus":0.5},"coin":{"radius":1.5,"score":25},"arch":{"halfW":3,"low":1,"high":5.8,"score":150,"size":6.4},"windmill":{"hubY":6.8,"radius":2.8,"depth":3.2,"zOff":2.6,"cooldown":1.6,"size":9.5},"combo":{"window":4,"step":0.25,"max":3},"finish":{"timeScore":8,"heartScore":60,"duelBonus":100},"ai":{"idleP2":1.8,"idleP1":4,"targetY":4.2,"runMul":0.92,"reactDelay":0.2},"levels":[{"name":"Gentle Breeze Meadow","length":120,"time":62,"hearts":5,"wind":{"base":4.6,"amp":0.8,"period":9,"swing":0,"swingPeriod":12},"windmills":[[44,0],[84,1]],"arches":[[24,0],[34,1],[62,1],[100,0]],"thermals":[[16,0,6.2],[38,1,6.6],[70,0,6.2],[96,1,6.6]],"butterflies":8,"coinFirst":8,"coinEvery":7,"coinHighEvery":3,"stars":[2000,3800,5600],"tip":"Moving air flowing over a kite wing makes lift. Run into the wind for extra lift!"},{"name":"Gusty Hilltop","length":150,"time":70,"hearts":5,"wind":{"base":4,"amp":2.2,"period":6.5,"swing":12,"swingPeriod":10},"windmills":[[34,1],[58,0],[88,1],[112,0],[132,1]],"arches":[[22,0],[46,1],[74,0],[100,1],[124,0]],"thermals":[[14,1,6.4],[42,0,6.8],[66,1,6.4],[96,0,6.8],[120,1,6.4]],"butterflies":10,"coinFirst":8,"coinEvery":7,"coinHighEvery":3,"stars":[2500,4800,7000],"tip":"Gusts are bursts of faster wind. Faster wind lifts the kite higher, calmer wind lets it sink."},{"name":"Thermal Valley Storm","length":180,"time":78,"hearts":4,"wind":{"base":3.8,"amp":3.1,"period":5,"swing":24,"swingPeriod":8},"windmills":[[30,0],[52,1],[76,0],[100,1],[122,0],[146,1],[160,0]],"arches":[[20,1],[44,0],[64,1],[88,0],[112,1],[136,0],[154,1]],"thermals":[[12,0,6.5],[38,1,7],[60,0,6.5],[84,1,7],[108,0,6.5],[132,1,7]],"butterflies":12,"coinFirst":8,"coinEvery":6,"coinHighEvery":3,"stars":[3500,6500,9500],"tip":"Sunny ground heats the air. Warm air is lighter, so it rises in a thermal and carries kites up."}]}}'
const BBOX: Dictionary = {
	"anim_hero_adventurer": Vector3(1.546, 2.016, 0.773),
	"anim_hero_gardener": Vector3(1.547, 2.459, 1.473),
	"anim_golf_windmill_spin": Vector3(2.987, 2.915, 2.981),
	"party_balloon_arch": Vector3(2.497, 2.5, 1.824),
	"animal_butterfly": Vector3(0.248, 0.35, 0.111),
	"animal_bunny": Vector3(0.808, 0.48, 0.605),
	"plat_star_coin": Vector3(0.8, 0.8, 0.539),
	"party_podium_winners": Vector3(0.524, 1.1, 1.003)
}
class Lane extends RefCounted:
	var x: float = 0.0; var z: float = 0.0; var vx: float = 0.0; var vz: float = 0.0
	var kx: float = 0.0; var ky: float = 3.0; var kz: float = 0.0; var kvx: float = 0.0; var kvy: float = 0.0; var kvz: float = 0.0
	var ln: float = 9.0; var reel: bool = false; var stun: float = 0.0; var boost: float = 0.0
	var grounded: bool = false; var done: bool = false; var score: int = 0; var last_kx: float = 0.0; var face: float = 1.0
class Item extends RefCounted:
	var x: float = 0.0; var y: float = 0.0; var z: float = 0.0; var ph: float = 0.0
	var lane: int = 0; var got: bool = false; var cd: float = 0.0
var P: Dictionary = {}; var TH: Dictionary = {}; var levels: Array = []
var KP: Dictionary = {}; var RP: Dictionary = {}; var TP: Dictionary = {}; var BP: Dictionary = {}; var CP: Dictionary = {}
var AP: Dictionary = {}; var WP: Dictionary = {}; var CB: Dictionary = {}; var FP: Dictionary = {}; var AIP: Dictionary = {}
var sky_col: Color = Color("#5cc8ff"); var ground_col: Color = Color("#4caf50"); var accent_col: Color = Color("#ffd23f")
var lane_off: float = 2.6; var lane_band: float = 1.5; var start_x: float = 0.0; var intro_t: float = 1.2; var clear_t: float = 3.2
var phase: String = "intro"; var phase_t: float = 0.0; var level: int = 0; var serial: int = 0
var score: int = 0; var start_score: int = 0; var combo: int = 0; var best_combo: int = 0; var combo_t: float = -99.0
var lt: float = 0.0; var time_left: float = 0.0; var hearts: int = 0; var bonus: int = 0; var stars: int = 0; var leader: int = -1
var wind_x: float = -4.0; var wind_z: float = 0.0; var wind_s: float = 4.0; var wind_gust: float = 0.0; var rng_seed: int = 1
var lanes: Array = []; var coins: Array = []; var flies: Array = []; var thermals: Array = []; var arches: Array = []; var mills: Array = []; var events: Array = []
var ui_t: float = 0.0; var ai_on: bool = true; var ai_both: bool = false; var ai_role: String = "p2"; var ai_acting: String = "none"
var last_p1: float = -1000000.0; var last_p2: float = -1000000.0; var ever_p1: bool = false; var ever_p2: bool = false
var prev_tab: bool = false; var prev_r: bool = false; var prev_act: bool = false; var headless: bool = false
var last_voice: float = -10.0; var built_serial: int = -1; var cam_x: float = 4.0; var hud_vs: Vector2 = Vector2.ZERO
var bodies: Array = []; var hero_vis: Array = []; var kite_nodes: Array = []; var tether_nodes: Array = []; var tail_nodes: Array = []; var kite_q: Array = []; var tails: Array = []
var cam: Camera3D = null; var key_light: DirectionalLight3D = null; var stage_root: Node3D = null
var coin_vis: Array = []; var fly_vis: Array = []; var thermal_vis: Array = []; var arch_vis: Array = []; var mill_vis: Array = []
var mill_zone: Array = []; var sock_vis: Array = []; var bunny_vis: Array = [];
var fx_nodes: Array = []; var fx_life: Array = []; var fx_size: Array = []; var fx_idx: int = 0
var sfx: Node = null; var voice_player: AudioStreamPlayer = null; var voice_cache: Dictionary = {}
var templates: Dictionary = {}; var gltf_keep: Array = []
var lbl_tl: Label = null; var lbl_score: Label = null; var lbl_sub: Label = null; var lbl_hint: Label = null; var lbl_banner: Label = null
func _f(d: Dictionary, key: String) -> float:
	return float(d.get(key, 0.0))
func _rnd() -> float:
	rng_seed = (rng_seed * 48271) % 2147483647
	return float(rng_seed) / 2147483647.0
func _lane_z(i: int) -> float:
	return -lane_off if i == 0 else lane_off
func _sub(key: String) -> Dictionary:
	var v: Variant = P.get(key, {})
	if typeof(v) == TYPE_DICTIONARY:
		return v as Dictionary
	return {}
func _cache_params() -> void:
	lane_off = float(P.get("laneZ", 2.6))
	lane_band = float(P.get("laneBand", 1.5))
	start_x = float(P.get("startX", 0.0))
	intro_t = float(P.get("introTime", 1.2))
	clear_t = float(P.get("clearTime", 3.2))
	KP = _sub("kite")
	RP = _sub("runner")
	TP = _sub("thermal")
	BP = _sub("butterfly")
	CP = _sub("coin")
	AP = _sub("arch")
	WP = _sub("windmill")
	CB = _sub("combo")
	FP = _sub("finish")
	AIP = _sub("ai")
func _ev(type: String, lane: int, pos: Vector3, pts: int) -> void:
	events.append({"type": type, "lane": lane, "pos": pos, "pts": pts})
	if events.size() > 64:
		events.remove_at(0)
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if kind == "character":
		body = CharacterBody3D.new()
	elif kind == "area":
		body = Area3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.position = Vector3(0.0, 0.92, 0.0) if kind == "character" else Vector3.ZERO
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body
func _mat(col: Color, unshaded: bool = false, additive: bool = false, rough: float = 0.75) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if unshaded:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if col.a < 0.999 or additive:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if additive:
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return m
func _mesh_node(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _tag_tree(n: Node) -> void:
	if n == null:
		return
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for c in n.get_children():
		_tag_tree(c)
func _make_lane(i: int) -> Lane:
	var ln := Lane.new()
	ln.x = start_x
	ln.z = _lane_z(i)
	ln.kx = start_x - 3.0
	ln.ky = 3.0
	ln.kz = ln.z
	ln.last_kx = ln.kx
	ln.ln = _f(KP, "tether")
	return ln
func _add_item(arr: Array, x: float, y: float, z: float, lane: int, ph: float = 0.0) -> void:
	var it := Item.new()
	it.x = x
	it.y = y
	it.z = z
	it.lane = lane
	it.ph = ph
	arr.append(it)
func _build_level(li: int) -> void:
	var L: Dictionary = levels[li]
	rng_seed = 1000 + li * 77
	level = li
	serial += 1
	lanes.clear()
	lanes.append(_make_lane(0))
	lanes.append(_make_lane(1))
	coins.clear()
	flies.clear()
	thermals.clear()
	arches.clear()
	mills.clear()
	var length: float = float(L.get("length", 120.0))
	var c_every: float = float(L.get("coinEvery", 7.0))
	var c_high: int = int(L.get("coinHighEvery", 3))
	for i in range(2):
		var k: int = 0
		var x: float = float(L.get("coinFirst", 8.0)) + float(i) * 3.0
		while x < length - 6.0:
			k += 1
			var high: bool = (k % c_high) == 0
			var cy: float = 1.2
			if high:
				cy = 3.0 + _rnd() * 3.4
			var cz: float = _lane_z(i) + (_rnd() - 0.5) * 1.6
			_add_item(coins, x, cy, cz, i)
			x += c_every
	var nf: int = int(L.get("butterflies", 8))
	for j in range(nf):
		var lane: int = j % 2
		var fy: float = 2.6 + _rnd() * 4.4
		var fz: float = _lane_z(lane) + (_rnd() - 0.5) * 2.0
		var fph: float = _rnd() * TAU
		_add_item(flies, 12.0 + (length - 26.0) * (float(j) + 0.5) / float(nf), fy, fz, lane, fph)
	for t in L.get("thermals", []):
		var ta: Array = t
		_add_item(thermals, float(ta[0]), float(ta[2]), _lane_z(int(ta[1])), int(ta[1]))
	for a in L.get("arches", []):
		var aa: Array = a
		_add_item(arches, float(aa[0]), 0.0, _lane_z(int(aa[1])), int(aa[1]))
	for m in L.get("windmills", []):
		var ma: Array = m
		var side: float = -1.0 if int(ma[1]) == 0 else 1.0
		_add_item(mills, float(ma[0]), 0.0, _lane_z(int(ma[1])) + side * _f(WP, "zOff"), int(ma[1]))
	time_left = float(L.get("time", 60.0))
	hearts = int(L.get("hearts", 5))
	lt = 0.0
	combo = 0
	combo_t = -99.0
	bonus = 0
	stars = 0
	leader = -1
	start_score = score
	phase = "intro"
	phase_t = 0.0
func _restart(full: bool) -> void:
	if full:
		score = 0
		_build_level(0)
	else:
		score = start_score
		_build_level(level)
func _fly_pos(f: Item, t: float) -> Vector3:
	return Vector3(f.x + sin(t * 0.9 + f.ph) * 1.8, f.y + sin(t * 1.3 + f.ph * 2.0) * 0.9, f.z + cos(t * 0.7 + f.ph) * 0.9)
func _compute_wind(t: float) -> void:
	var w: Dictionary = (levels[level] as Dictionary).get("wind", {}) as Dictionary
	var base: float = float(w.get("base", 4.0))
	var amp: float = float(w.get("amp", 1.0))
	var period: float = float(w.get("period", 8.0))
	var sp: float = maxf(0.3, base + amp * (0.6 * sin(t * TAU / period) + 0.4 * sin(t * TAU / (period * 0.37) + 1.1)))
	var th: float = deg_to_rad(float(w.get("swing", 0.0))) * sin(t * TAU / float(w.get("swingPeriod", 10.0)))
	wind_x = -sp * cos(th)
	wind_z = sp * sin(th)
	wind_s = sp
	wind_gust = (sp - base) / maxf(0.5, amp)
func _award(lane: int, base: float, type: String, pos: Vector3) -> void:
	if lt - combo_t > _f(CB, "window"):
		combo = 0
	combo += 1
	combo_t = lt
	if combo > best_combo:
		best_combo = combo
	var mult: float = minf(_f(CB, "max"), 1.0 + _f(CB, "step") * float(combo - 1))
	var pts: int = int(round(base * mult))
	score += pts
	var ln: Lane = lanes[lane]
	ln.score += pts
	_ev(type, lane, pos, pts)
func _step_kite(ln: Lane, dt: float) -> void:
	var up: float = 0.0
	for t in thermals:
		var th: Item = t
		if Vector2(ln.kx - th.x, ln.kz - th.z).length() < _f(TP, "radius") and ln.ky < th.y + _f(TP, "topPad"):
			up = _f(TP, "updraft")
	var rx: float = wind_x - ln.kvx
	var ry: float = up - ln.kvy
	var rz: float = wind_z - ln.kvz
	var sp: float = Vector2(rx, rz).length()
	var lift: float = minf(_f(KP, "liftMax"), _f(KP, "liftK") * sp * sp)
	if ln.reel:
		lift *= _f(KP, "spill")
	if ln.stun > 0.0:
		lift = 0.0
	var drag: float = _f(KP, "drag")
	var ax: float = drag * rx
	var ay: float = -_f(KP, "gravity") + drag * ry + lift
	var az: float = drag * rz
	if ln.boost > 0.0:
		ay += _f(KP, "boostAccel")
	if ln.stun > 0.0:
		ay -= 4.0
	var d: Vector3 = Vector3(ln.kx - ln.x, ln.ky - _f(KP, "handY"), ln.kz - ln.z)
	var dist: float = d.length()
	if dist > ln.ln and dist > 0.001:
		var n: Vector3 = d / dist
		var vr: float = maxf(0.0, ln.kvx * n.x + ln.kvy * n.y + ln.kvz * n.z)
		var fo: float = _f(KP, "tetherK") * (dist - ln.ln) + _f(KP, "tetherDamp") * vr
		ax -= n.x * fo
		ay -= n.y * fo
		az -= n.z * fo
	ln.kvx += ax * dt
	ln.kvy += ay * dt
	ln.kvz += az * dt
	ln.kx += ln.kvx * dt
	ln.ky += ln.kvy * dt
	ln.kz += ln.kvz * dt
	ln.grounded = false
	if ln.ky < _f(KP, "groundY"):
		ln.ky = _f(KP, "groundY")
		if ln.kvy < 0.0:
			ln.kvy = 0.0
		ln.kvx *= 0.92
		ln.kvz *= 0.92
		ln.grounded = true
func _play(dt: float, ins: Array) -> void:
	var L: Dictionary = levels[level]
	var length: float = float(L.get("length", 120.0))
	lt += dt
	time_left -= dt
	_compute_wind(lt)
	for i in range(2):
		var ln: Lane = lanes[i]
		var inp: Dictionary = ins[i]
		var dx: float = float(inp["dx"])
		var dz: float = float(inp["dz"])
		var reel: bool = bool(inp["reel"])
		if ln.done:
			ln.vx *= 0.9
			dx = 0.0
			dz = 0.0
			reel = false
		if dx == 0.0 and reel and not ln.done:
			dx = _f(RP, "reelStep")
		var mul: float = (_f(RP, "backMul") if dx < 0.0 else 1.0) * (_f(RP, "groundMul") if ln.grounded else 1.0)
		var tv: float = dx * _f(RP, "speed") * mul
		ln.vx += clampf(tv - ln.vx, -_f(RP, "accel") * dt, _f(RP, "accel") * dt)
		ln.vz = dz * _f(RP, "laneSpeed")
		ln.x = clampf(ln.x + ln.vx * dt, start_x - 3.0, length + 3.0)
		ln.z = clampf(ln.z + ln.vz * dt, _lane_z(i) - lane_band, _lane_z(i) + lane_band)
		if absf(ln.vx) > 0.3:
			ln.face = 1.0 if ln.vx > 0.0 else -1.0
		if not ln.done and ln.x >= length:
			ln.done = true
			_ev("finish", i, Vector3(ln.x, 1.2, ln.z), 0)
		ln.reel = reel
		var target: float = _f(KP, "minTether") if ln.reel else _f(KP, "tether")
		ln.ln += clampf(target - ln.ln, -_f(KP, "reelRate") * dt, _f(KP, "payRate") * dt)
		if ln.stun > 0.0:
			ln.stun -= dt
		if ln.boost > 0.0:
			ln.boost -= dt
		ln.last_kx = ln.kx
		_step_kite(ln, dt * 0.5)
		_step_kite(ln, dt * 0.5)
	for t in thermals:
		var tt: Item = t
		if tt.cd > 0.0:
			tt.cd -= dt
	for m in mills:
		var mm: Item = m
		if mm.cd > 0.0:
			mm.cd -= dt
	var kr: float = _f(KP, "radius")
	for i in range(2):
		var ln: Lane = lanes[i]
		for c in coins:
			var ci: Item = c
			if ci.got:
				continue
			var dr: float = Vector3(ln.x - ci.x, 1.0 - ci.y, ln.z - ci.z).length()
			var dk: float = Vector3(ln.kx - ci.x, ln.ky - ci.y, ln.kz - ci.z).length()
			if dr < _f(CP, "radius") or dk < _f(CP, "radius") + kr:
				ci.got = true
				_award(i, _f(CP, "score"), "coin", Vector3(ci.x, ci.y, ci.z))
		for f in flies:
			var fi: Item = f
			if fi.got:
				continue
			var fp: Vector3 = _fly_pos(fi, lt)
			if Vector3(ln.kx - fp.x, ln.ky - fp.y, ln.kz - fp.z).length() < _f(BP, "radius") + kr:
				fi.got = true
				_award(i, _f(BP, "score"), "butterfly", fp)
				time_left += _f(BP, "timeBonus")
		for t in thermals:
			var th: Item = t
			if th.cd > 0.0 or th.lane != i:
				continue
			if Vector3(ln.kx - th.x, ln.ky - th.y, ln.kz - th.z).length() < _f(TP, "catchR"):
				th.cd = _f(TP, "cooldown")
				ln.boost = _f(TP, "boostTime")
				time_left += _f(TP, "timeBonus")
				_award(i, _f(TP, "score"), "thermal", Vector3(th.x, th.y, th.z))
		for a in arches:
			var ar: Item = a
			if ar.got or ar.lane != i:
				continue
			if ln.last_kx < ar.x and ln.kx >= ar.x and absf(ln.kz - ar.z) < _f(AP, "halfW"):
				ar.got = true
				if ln.ky >= _f(AP, "low") and ln.ky <= _f(AP, "high"):
					_award(i, _f(AP, "score"), "arch", Vector3(ar.x, ln.ky, ar.z))
		for m in mills:
			var mi: Item = m
			if mi.cd > 0.0 or ln.stun > 0.0 or mi.lane != i:
				continue
			var mdx: float = ln.kx - mi.x
			var mdy: float = ln.ky - _f(WP, "hubY")
			var rr: float = _f(WP, "radius") + kr
			if mdx * mdx + mdy * mdy < rr * rr and absf(ln.kz - mi.z) < _f(WP, "depth"):
				mi.cd = _f(WP, "cooldown")
				ln.stun = _f(KP, "stunTime")
				ln.kvx -= _f(KP, "knock")
				ln.kvy -= 4.0
				hearts -= 1
				combo = 0
				_ev("hit", i, Vector3(ln.kx, ln.ky, ln.kz), 0)
	var l0: Lane = lanes[0]
	var l1: Lane = lanes[1]
	if l0.done and l1.done:
		bonus = int(round(maxf(0.0, time_left) * _f(FP, "timeScore"))) + hearts * int(_f(FP, "heartScore"))
		var dd: int = l0.score - l1.score
		leader = 0 if dd > 0 else (1 if dd < 0 else -1)
		bonus += int(_f(FP, "duelBonus"))
		score += bonus
		var gain: int = score - start_score
		var st: Array = L.get("stars", [1, 2, 3])
		stars = 3 if gain >= int(st[2]) else (2 if gain >= int(st[1]) else (1 if gain >= int(st[0]) else 0))
		phase = "won" if level >= levels.size() - 1 else "clear"
		phase_t = 0.0
		_ev("win" if phase == "won" else "clear", leader, Vector3(l0.x, 2.0, 0.0), bonus)
	elif time_left <= 0.0 or hearts <= 0:
		time_left = maxf(0.0, time_left)
		hearts = maxi(0, hearts)
		phase = "lost"
		phase_t = 0.0
		_ev("lose", -1, Vector3(l0.x, 2.0, 0.0), 0)
func _sim_step(dt: float, in1: Dictionary, in2: Dictionary) -> void:
	if phase == "intro":
		phase_t += dt
		if bool(in1["any"]) or bool(in2["any"]) or phase_t >= intro_t:
			phase = "play"
			phase_t = 0.0
			_ev("go", -1, Vector3.ZERO, 0)
	if phase == "play":
		_play(dt, [in1, in2])
	elif phase == "clear":
		phase_t += dt
		if phase_t >= clear_t:
			_build_level(level + 1)
	elif phase == "lost" or phase == "won":
		phase_t += dt
	elif phase == "intro":
		_compute_wind(lt)
func _ai(i: int) -> Dictionary:
	var inp: Dictionary = {"dx": 0.0, "dz": 0.0, "reel": false, "any": false}
	if lanes.size() < 2:
		return inp
	var ln: Lane = lanes[i]
	if ln.done:
		return inp
	inp["dx"] = _f(AIP, "runMul")
	var tz: float = _lane_z(i)
	var want_y: float = _f(AIP, "targetY")
	var danger: bool = false
	var safe_y: float = _f(WP, "hubY") - _f(WP, "radius") - _f(KP, "radius") - 0.4
	for m in mills:
		var mi: Item = m
		if mi.lane != i:
			continue
		if ln.kx > mi.x - 10.0 and ln.kx < mi.x + 3.5:
			danger = true
			tz = _lane_z(i) - (-1.0 if mi.z < 0.0 else 1.0) * lane_band
	if danger:
		want_y = minf(want_y, safe_y - 0.8)
		if ln.ky > safe_y - 0.2:
			inp["reel"] = true
	else:
		for t in thermals:
			var th: Item = t
			if th.lane == i and ln.kx > th.x - 9.0 and ln.kx < th.x + 1.0 and th.cd <= 0.0:
				want_y = th.y
		for a in arches:
			var ar: Item = a
			if ar.lane == i and not ar.got and ln.kx > ar.x - 9.0 and ln.kx < ar.x:
				want_y = minf(want_y, 5.0)
		var rl: bool = ln.ky > want_y + 0.9
		inp["reel"] = rl
		if not rl:
			var best: float = 99.0
			for c in coins:
				var ci: Item = c
				if not ci.got and ci.lane == i and ci.x > ln.x and ci.x - ln.x < best:
					best = ci.x - ln.x
					tz = ci.z
	inp["dz"] = clampf((tz - ln.z) * 2.5, -1.0, 1.0)
	return inp
func _axis_dead(v: float) -> float:
	return 0.0 if absf(v) < 0.2 else v
func _read_inputs() -> Dictionary:
	var left_p1: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var right_p1: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var up_p1: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var down_p1: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var dx1: float = (1.0 if right_p1 else 0.0) - (1.0 if left_p1 else 0.0)
	var dz1: float = (1.0 if down_p1 else 0.0) - (1.0 if up_p1 else 0.0)
	var reel1: bool = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not Input.is_key_pressed(KEY_ENTER)) or (Input.is_action_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER))
	var dx2: float = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	var dz2: float = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)
	var reel2: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var pads: Array = Input.get_connected_joypads()
	for pi in range(pads.size()):
		var dev: int = int(pads[pi])
		var ax: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X))
		var ay: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y))
		ax += (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT) else 0.0)
		ay += (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP) else 0.0)
		var a_btn: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		if dev % 2 == 0:
			dx1 += ax
			dz1 += ay
			reel1 = reel1 or a_btn
		else:
			dx2 += ax
			dz2 += ay
			reel2 = reel2 or a_btn
	dx1 = clampf(dx1, -1.0, 1.0)
	dz1 = clampf(dz1, -1.0, 1.0)
	dx2 = clampf(dx2, -1.0, 1.0)
	dz2 = clampf(dz2, -1.0, 1.0)
	var any1: bool = dx1 != 0.0 or dz1 != 0.0 or reel1
	var any2: bool = dx2 != 0.0 or dz2 != 0.0 or reel2
	if any1:
		last_p1 = ui_t
		ever_p1 = true
	if any2:
		last_p2 = ui_t
		ever_p2 = true
	return {"a": {"dx": dx1, "dz": dz1, "reel": reel1, "any": any1}, "b": {"dx": dx2, "dz": dz2, "reel": reel2, "any": any2}}
func _sfx(kind: String) -> void:
	if sfx == null or not sfx.has_method("play_sfx"):
		return
	var map: Dictionary = {"coin": "coin", "butterfly": "jump", "thermal": "victory", "arch": "bank", "hit": "bump", "go": "jump", "clear": "victory", "win": "victory", "lose": "bump", "miss": "stomp"}
	sfx.call("play_sfx", String(map.get(kind, "coin")))
func _voice(id: String, force: bool = false) -> void:
	if not force and ui_t - last_voice < 3.0:
		return
	var path: String = "res://voices/godot_vorbis/" + id + ".ogg"
	if headless or voice_player == null or not FileAccess.file_exists(path):
		return
	last_voice = ui_t
	if not voice_cache.has(id):
		voice_cache[id] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	var stream: Variant = voice_cache[id]
	if stream is AudioStream:
		voice_player.stream = stream as AudioStream
		voice_player.play()
func _get_template(id: String) -> Node3D:
	if templates.has(id):
		return templates[id] as Node3D
	var tpl: Node3D = null
	var path: String = "res://assets/" + id + ".glb"
	if FileAccess.file_exists(path):
		var doc := GLTFDocument.new()
		var gst := GLTFState.new()
		gltf_keep.append(doc)
		gltf_keep.append(gst)
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), gst)
		if err == OK:
			var n: Node = doc.generate_scene(gst)
			if n is Node3D:
				tpl = n as Node3D
				if not _has_mesh(tpl):
					_recover_meshes(tpl, gst)
			elif n != null:
				n.free()
	templates[id] = tpl
	return tpl
func _has_mesh(n: Node) -> bool:
	if n is MeshInstance3D:
		return true
	for ch in n.get_children():
		if _has_mesh(ch):
			return true
	return false
func _recover_meshes(root: Node3D, gst: GLTFState) -> void:
	for gm in gst.get_meshes():
		var g: GLTFMesh = gm as GLTFMesh
		if g == null or g.mesh == null:
			continue
		var am: ArrayMesh = g.mesh.get_mesh()
		if am == null:
			continue
		var mi := MeshInstance3D.new()
		mi.name = "RecoveredMesh"
		mi.mesh = am
		root.add_child(mi)
func _quiet_colliders(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for ch in n.get_children():
		_quiet_colliders(ch)
func _collect_bounds(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n as MeshInstance3D
		if mi.mesh != null:
			var bb: AABB = mi.mesh.get_aabb()
			for ix in range(2):
				for iy in range(2):
					for iz in range(2):
						var c: Vector3 = cur * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
						acc[0] = minf(float(acc[0]), c.x)
						acc[1] = minf(float(acc[1]), c.y)
						acc[2] = minf(float(acc[2]), c.z)
						acc[3] = maxf(float(acc[3]), c.x)
						acc[4] = maxf(float(acc[4]), c.y)
						acc[5] = maxf(float(acc[5]), c.z)
	for ch in n.get_children():
		_collect_bounds(ch, cur, acc)
func _make_model(id: String, size: float, centered: bool, rot_y: float) -> Node3D:
	var tpl: Node3D = _get_template(id)
	if tpl == null:
		return null
	var inst: Node3D = tpl.duplicate() as Node3D
	if inst == null:
		return null
	_quiet_colliders(inst)
	var bb: Vector3 = BBOX.get(id, Vector3.ONE)
	var acc: Array = [1000000.0, 1000000.0, 1000000.0, -1000000.0, -1000000.0, -1000000.0]
	_collect_bounds(inst, Transform3D.IDENTITY, acc)
	if float(acc[0]) > 100000.0:
		acc = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
	var max_dim: float = maxf(float(acc[3]) - float(acc[0]), maxf(float(acc[4]) - float(acc[1]), float(acc[5]) - float(acc[2])))
	if max_dim < 0.05:
		max_dim = maxf(bb.x, maxf(bb.y, bb.z))
	var sc: float = size / max_dim
	var cx: float = (float(acc[0]) + float(acc[3])) * 0.5
	var cz: float = (float(acc[2]) + float(acc[5])) * 0.5
	var cy: float = float(acc[1])
	if centered:
		cy = (float(acc[1]) + float(acc[4])) * 0.5
	inst.scale = Vector3.ONE * sc
	var fix := Node3D.new()
	fix.position = Vector3(-cx * sc, -cy * sc, -cz * sc)
	fix.add_child(inst)
	var holder := Node3D.new()
	holder.rotation.y = rot_y
	holder.add_child(fix)
	_tag_tree(holder)
	return holder
func _find_anim(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for ch in n.get_children():
		var f: AnimationPlayer = _find_anim(ch)
		if f != null:
			return f
	return null
func _play_anim(root: Node, want: String) -> void:
	if root == null:
		return
	var ap: AnimationPlayer = _find_anim(root)
	if ap == null:
		return
	for nm in ap.get_animation_list():
		var low: String = String(nm).to_lower()
		if low == want or low.ends_with("/" + want) or low.ends_with("|" + want):
			if ap.current_animation != String(nm):
				var an: Animation = ap.get_animation(nm)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
				ap.play(nm)
			return
func _spawn(id: String, size: float, centered: bool, rot_y: float, fb: String, clip: String, parent: Node) -> Node3D:
	var holder: Node3D = _make_model(id, size, centered, rot_y)
	var root := Node3D.new()
	parent.add_child(root)
	if holder != null:
		root.add_child(holder)
		root.set_meta("model", true)
		_play_anim(holder, clip)
	else:
		_build_fallback(root, fb)
	return root
func _prim(root: Node3D, kind: String, size: Vector3, col: Color, pos: Vector3) -> MeshInstance3D:
	var mesh: Mesh = null
	if kind == "box":
		var bx := BoxMesh.new()
		bx.size = size
		mesh = bx
	elif kind == "cyl":
		var cy := CylinderMesh.new()
		cy.top_radius = size.x
		cy.bottom_radius = size.y
		cy.height = size.z
		mesh = cy
	else:
		var sp := SphereMesh.new()
		sp.radius = size.x
		sp.height = size.x * 2.0
		mesh = sp
	return _mesh_node(mesh, _mat(col), pos, root)
func _build_fallback(root: Node3D, fb: String) -> void:
	var cols: Array = [Color("#ff5d73"), Color("#ffd23f"), Color("#4dd0e1"), Color("#7bd88f"), Color("#b58cff")]
	if fb == "hero":
		_prim(root, "sph", Vector3(0.38, 0.0, 0.0), Color("#3b82f6"), Vector3(0.0, 0.8, 0.0)).scale = Vector3(1.0, 2.0, 1.0)
		_prim(root, "sph", Vector3(0.3, 0.0, 0.0), Color("#ffd9b0"), Vector3(0.0, 1.65, 0.0))
	elif fb == "coin":
		_prim(root, "cyl", Vector3(0.42, 0.42, 0.1), accent_col, Vector3.ZERO).rotation.x = PI * 0.5
	elif fb == "butterfly":
		for sx in [-1.0, 1.0]:
			_prim(root, "sph", Vector3(0.22, 0.0, 0.0), Color("#ff7ac8"), Vector3(float(sx) * 0.2, 0.0, 0.0)).scale = Vector3(1.0, 1.0, 0.2)
	elif fb == "bunny":
		_prim(root, "sph", Vector3(0.38, 0.0, 0.0), Color("#f4efe6"), Vector3(0.0, 0.38, 0.0))
		_prim(root, "sph", Vector3(0.22, 0.0, 0.0), Color("#f4efe6"), Vector3(0.3, 0.65, 0.0))
	elif fb == "mill":
		var hub: float = _f(WP, "hubY")
		_prim(root, "cyl", Vector3(0.9, 1.5, hub), Color("#f7efe0"), Vector3(0.0, hub * 0.5, 0.0))
		var bl := Node3D.new()
		bl.name = "Blades"
		bl.position = Vector3(0.0, hub, 1.0)
		root.add_child(bl)
		for i in range(4):
			var ang: float = float(i) * PI * 0.5
			_prim(bl, "box", Vector3(0.5, _f(WP, "radius"), 0.1), Color.WHITE, Vector3(cos(ang), sin(ang), 0.0) * _f(WP, "radius") * 0.5).rotation.z = ang + PI * 0.5
	elif fb == "arch":
		for i in range(9):
			var a: float = PI * float(i) / 8.0
			_prim(root, "sph", Vector3(0.46, 0.0, 0.0), cols[i % 5], Vector3(cos(a) * 3.0, 5.6 + sin(a), 0.0))
		for i in range(12):
			_prim(root, "sph", Vector3(0.46, 0.0, 0.0), cols[i % 5], Vector3(-3.0 if i < 6 else 3.0, 0.5 + float(i % 6) * 0.95, 0.0))
	elif fb == "podium":
		for i in range(3):
			var h: float = [0.9, 0.6, 0.45][i]
			_prim(root, "box", Vector3(1.2, h, 1.4), [accent_col, Color("#cfd8dc"), Color("#d9985f")][i], Vector3((float(i) - 1.0) * 1.3, h * 0.5, 0.0))
func _setup_world() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = sky_col.darkened(0.3)
	sm.sky_horizon_color = sky_col.lerp(Color.WHITE, 0.7)
	sm.ground_horizon_color = sky_col.lerp(Color.WHITE, 0.7)
	sm.ground_bottom_color = ground_col
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.fog_enabled = true
	env.fog_light_color = sky_col.lerp(Color.WHITE, 0.7)
	env.fog_density = 0.002
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.94, 0.78)
	key_light.light_energy = 1.6
	key_light.rotation_degrees = Vector3(-55.0, 28.0, 0.0)
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 90.0
	add_child(key_light)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.77, 0.54)
	rim.light_energy = 0.6
	rim.rotation_degrees = Vector3(-20.0, 160.0, 0.0)
	add_child(rim)
	cam = Camera3D.new()
	cam.fov = 48.0
	cam.far = 900.0
	cam.position = Vector3(cam_x, 7.6, 22.5)
	add_child(cam)
	cam.look_at(Vector3(cam_x, 3.6, 0.0), Vector3.UP)
	cam.current = true
	var fshape := BoxShape3D.new()
	fshape.size = Vector3(900.0, 1.0, 240.0)
	var fl: CollisionObject3D = _make_body("static", fshape, Vector3(150.0, -0.5, -10.0))
	fl.name = "MeadowFloor"
	var pm := PlaneMesh.new()
	pm.size = Vector2(900.0, 240.0)
	_mesh_node(pm, _mat(ground_col, false, false, 1.0), Vector3(0.0, 0.5, 0.0), fl)
	for i in range(2):
		var lp := PlaneMesh.new()
		lp.size = Vector2(900.0, 3.6)
		_mesh_node(lp, _mat(ground_col.lerp(Color("#fff3b0"), 0.3), false, false, 1.0), Vector3(0.0, 0.52, _lane_z(i) + 10.0), fl)
	rng_seed = 31
	for i in range(12):
		var hm: MeshInstance3D = _prim(self, "sph", Vector3(1.0, 0.0, 0.0), ground_col.lerp(Color("#2f7d4a"), 0.25 + _rnd() * 0.3), Vector3(-40.0 + float(i) * 38.0 + _rnd() * 10.0, -4.0, -95.0 - _rnd() * 25.0))
		hm.scale = Vector3(34.0 + _rnd() * 20.0, 12.0 + _rnd() * 10.0, 22.0)
	for i in range(30):
		var tg := Node3D.new()
		tg.position = Vector3(-20.0 + float(i) * 7.5 + _rnd() * 3.0, 0.0, -16.0 - _rnd() * 22.0)
		_prim(tg, "cyl", Vector3(0.3, 0.42, 2.2), Color("#8a5a2b"), Vector3(0.0, 1.1, 0.0))
		_prim(tg, "cyl", Vector3(0.0, 1.7, 3.8), ground_col.lerp(Color("#1f6b35"), 0.5), Vector3(0.0, 4.0, 0.0))
		tg.scale = Vector3.ONE * (0.9 + _rnd() * 0.9)
		add_child(tg)
func _build_players() -> void:
	var cols: Array = [Color("#3b82f6"), Color("#f97316")]
	var ids: Array = ["anim_hero_adventurer", "anim_hero_gardener"]
	for i in range(2):
		var cap := CapsuleShape3D.new()
		cap.radius = 0.4
		cap.height = 1.8
		var body: CharacterBody3D = _make_body("character", cap, Vector3(start_x, 0.0, _lane_z(i))) as CharacterBody3D
		body.name = "Runner" + str(i + 1)
		body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
		body.collision_layer = 2
		body.collision_mask = 1
		bodies.append(body)
		var vis: Node3D = _spawn(str(ids[i]), 2.2, false, PI * 0.5, "hero", "idle", body)
		hero_vis.append(vis)
		var kn := MeshInstance3D.new()
		kn.mesh = _kite_mesh(cols[i], accent_col)
		var km := _mat(Color.WHITE)
		km.vertex_color_use_as_albedo = true
		km.cull_mode = BaseMaterial3D.CULL_DISABLED
		kn.material_override = km
		kn.scale = Vector3.ONE * 1.5
		add_child(kn)
		kite_nodes.append(kn)
		kite_q.append(Quaternion.IDENTITY)
		var tn := MeshInstance3D.new()
		tn.mesh = ImmediateMesh.new()
		tn.material_override = _mat(Color.WHITE, true)
		add_child(tn)
		tether_nodes.append(tn)
		var tl := MeshInstance3D.new()
		tl.mesh = ImmediateMesh.new()
		var tm: StandardMaterial3D = _mat(Color("#ff5d73") if i == 0 else Color("#ffd23f"), true)
		tm.cull_mode = BaseMaterial3D.CULL_DISABLED
		tl.material_override = tm
		add_child(tl)
		tail_nodes.append(tl)
		var pts: Array = []
		for n in range(9):
			pts.append(Vector3(start_x - 3.0, 3.0, _lane_z(i)))
		tails.append(pts)
	_tag_tree(self)
	for i in range(18):
		var fx := MeshInstance3D.new()
		var sp := SphereMesh.new()
		sp.radius = 0.5
		sp.height = 1.0
		fx.mesh = sp
		fx.material_override = _mat(Color(1.0, 0.9, 0.4, 0.8), true, true)
		fx.visible = false
		fx.set_meta("allow_float", true)
		fx.set_meta("allow_buried", true)
		add_child(fx)
		fx_nodes.append(fx)
		fx_life.append(0.0)
		fx_size.append(1.0)
func _kite_mesh(c1: Color, c2: Color) -> ArrayMesh:
	var pts: Array = [Vector3(0.0, 0.95, 0.0), Vector3(-0.62, 0.2, 0.0), Vector3(0.0, -0.85, 0.0), Vector3(0.62, 0.2, 0.0)]
	var cen: Vector3 = Vector3(0.0, 0.15, 0.0)
	var verts := PackedVector3Array()
	var cols := PackedColorArray()
	for q in range(4):
		var cc: Color = c2 if q % 2 == 1 else c1
		verts.append(pts[q])
		verts.append(pts[(q + 1) % 4])
		verts.append(cen)
		for v in range(3):
			cols.append(cc)
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_COLOR] = cols
	var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return am
func _clear_stage() -> void:
	if stage_root != null and is_instance_valid(stage_root):
		remove_child(stage_root)
		stage_root.free()
	stage_root = Node3D.new()
	stage_root.name = "Stage"
	add_child(stage_root)
	coin_vis.clear()
	fly_vis.clear()
	thermal_vis.clear()
	arch_vis.clear()
	mill_vis.clear()
	mill_zone.clear()
	sock_vis.clear()
	bunny_vis.clear()
func _build_stage() -> void:
	_clear_stage()
	built_serial = serial
	var L: Dictionary = levels[level]
	var length: float = float(L.get("length", 120.0))
	for c in coins:
		var ci: Item = c
		var o: Node3D = _spawn("plat_star_coin", 0.95, true, 0.0, "coin", "idle", stage_root)
		o.position = Vector3(ci.x, ci.y, ci.z)
		coin_vis.append(o)
	for f in flies:
		var o2: Node3D = _spawn("animal_butterfly", 0.9, true, 0.0, "butterfly", "flutter", stage_root)
		fly_vis.append(o2)
	for t in thermals:
		var th: Item = t
		var tg := Node3D.new()
		tg.position = Vector3(th.x, 0.0, th.z)
		stage_root.add_child(tg)
		var tor := TorusMesh.new()
		tor.inner_radius = _f(TP, "catchR") - 0.57
		tor.outer_radius = _f(TP, "catchR") - 0.13
		var tmi: MeshInstance3D = _mesh_node(tor, _mat(accent_col, true, true), Vector3(0.0, th.y, 0.0), tg)
		tmi.rotation.x = PI * 0.5
		tmi.name = "Ring"
		var h: float = th.y + _f(TP, "topPad")
		var col := CylinderMesh.new()
		col.top_radius = _f(TP, "radius")
		col.bottom_radius = _f(TP, "radius")
		col.height = h
		var cmi: MeshInstance3D = _mesh_node(col, _mat(Color(accent_col.r, accent_col.g, accent_col.b, 0.1), true, true), Vector3(0.0, h * 0.5, 0.0), tg)
		cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		cmi.name = "Column"
		thermal_vis.append(tg)
	for a in arches:
		var ar: Item = a
		var ao: Node3D = _spawn("party_balloon_arch", _f(AP, "size"), false, 0.0, "arch", "idle", stage_root)
		ao.position = Vector3(ar.x, 0.0, ar.z - 3.2)
		arch_vis.append(ao)
	for m in mills:
		var mi: Item = m
		var mo: Node3D = _spawn("anim_golf_windmill_spin", _f(WP, "size"), false, 0.0, "mill", "idle", stage_root)
		mo.position = Vector3(mi.x, 0.0, mi.z)
		mill_vis.append(mo)
		var zr := TorusMesh.new()
		zr.inner_radius = _f(WP, "radius") - 0.14
		zr.outer_radius = _f(WP, "radius")
		var zm: MeshInstance3D = _mesh_node(zr, _mat(Color("#ff5a36"), true, true), Vector3(mi.x, _f(WP, "hubY"), mi.z + 0.4), stage_root)
		zm.rotation.x = PI * 0.5
		mill_zone.append(zm)
	var sx: float = 6.0
	while sx < length + 30.0:
		var sg := Node3D.new()
		sg.position = Vector3(sx, 0.0, -9.0)
		stage_root.add_child(sg)
		var pole := CylinderMesh.new()
		pole.top_radius = 0.07
		pole.bottom_radius = 0.09
		pole.height = 4.2
		_mesh_node(pole, _mat(Color.WHITE), Vector3(0.0, 2.1, 0.0), sg)
		var arm := Node3D.new()
		arm.name = "Arm"
		arm.position = Vector3(0.0, 4.1, 0.0)
		sg.add_child(arm)
		var parent: Node3D = arm
		for n in range(5):
			var piv := Node3D.new()
			piv.position = Vector3(0.0 if n == 0 else 0.62, 0.0, 0.0)
			parent.add_child(piv)
			var bx := BoxMesh.new()
			bx.size = Vector3(0.62, 0.22, 0.04)
			var sm: StandardMaterial3D = _mat(Color.WHITE if n % 2 == 1 else Color("#ff5d73"))
			sm.cull_mode = BaseMaterial3D.CULL_DISABLED
			_mesh_node(bx, sm, Vector3(0.31, 0.0, 0.0), piv)
			parent = piv
		sock_vis.append(sg)
		sx += 30.0
	for i in range(9):
		var bo: Node3D = _spawn("animal_bunny", 0.85, false, 0.0, "bunny", "hop", stage_root)
		bo.position = Vector3(10.0 + float(i) * (length / 8.0), 0.0, 9.5 if i % 2 == 1 else -11.0)
		bo.set_meta("ph", float(i) * 1.3)
		bunny_vis.append(bo)
	var fin := Node3D.new()
	fin.position = Vector3(length, 0.0, 0.0)
	stage_root.add_child(fin)
	var fl := PlaneMesh.new()
	fl.size = Vector2(1.2, 14.0)
	var fmat: StandardMaterial3D = _mat(Color.WHITE, true)
	_mesh_node(fl, fmat, Vector3(0.0, 0.04, 0.0), fin)
	for pz in [-6.0, 6.0]:
		var pc := CylinderMesh.new()
		pc.top_radius = 0.12
		pc.bottom_radius = 0.12
		pc.height = 7.0
		_mesh_node(pc, _mat(Color.WHITE), Vector3(0.0, 3.5, float(pz)), fin)
	var bn := BoxMesh.new()
	bn.size = Vector3(0.2, 1.2, 12.0)
	_mesh_node(bn, _mat(accent_col), Vector3(0.0, 6.8, 0.0), fin)
	var pod: Node3D = _spawn("party_podium_winners", 3.4, false, 0.0, "podium", "idle", stage_root)
	pod.position = Vector3(length + 8.0, 0.0, -1.0)
	_tag_tree(stage_root)
func _burst(pos: Vector3, col: Color, size: float) -> void:
	var i: int = fx_idx % fx_nodes.size()
	fx_idx += 1
	var n: MeshInstance3D = fx_nodes[i]
	n.position = pos
	n.visible = true
	n.scale = Vector3.ONE * size * 0.4
	var m: StandardMaterial3D = n.material_override as StandardMaterial3D
	m.albedo_color = Color(col.r, col.g, col.b, 0.85)
	fx_life[i] = 0.6
	fx_size[i] = size
func _update_fx(dt: float) -> void:
	for i in range(fx_nodes.size()):
		var life: float = float(fx_life[i])
		if life <= 0.0:
			continue
		life -= dt
		fx_life[i] = life
		var n: MeshInstance3D = fx_nodes[i]
		var k: float = maxf(0.0, life / 0.6)
		n.scale = Vector3.ONE * float(fx_size[i]) * (0.4 + (1.0 - k) * 1.2)
		var m: StandardMaterial3D = n.material_override as StandardMaterial3D
		m.albedo_color.a = k * 0.85
		if life <= 0.0:
			n.visible = false
const EVFX: Dictionary = {
	"coin": ["#ffd23f", 1.6, "coin", ""], "butterfly": ["#ff8ad8", 2.2, "butterfly", ""], "thermal": ["accent", 4.2, "thermal", "guide_celebrate"],
	"arch": ["lane", 3.4, "arch", ""], "hit": ["#ff5a36", 3.6, "hit", "race_bump"], "go": ["", 0.0, "go", "race_go"],
	"finish": ["#ffffff", 3.6, "coin", ""], "lose": ["", 0.0, "lose", ""], "archmiss": ["", 0.0, "miss", ""]
}
func _handle_events() -> void:
	var evs: Array = events
	events = []
	for e in evs:
		var ed: Dictionary = e
		var type: String = String(ed["type"])
		var pos: Vector3 = ed["pos"]
		if EVFX.has(type):
			var d: Array = EVFX[type]
			if float(d[1]) > 0.0:
				var cs: String = String(d[0])
				var col: Color = accent_col if cs == "accent" else (Color("#fdba74") if int(ed["lane"]) == 1 else Color("#93c5fd")) if cs == "lane" else Color(cs)
				_burst(Vector3(pos.x, 1.6, pos.z) if type == "finish" else pos, col, float(d[1]))
			_sfx(String(d[2]))
			if String(d[3]) != "":
				_voice(String(d[3]))
		elif type == "clear" or type == "win":
			var n: int = 14 if type == "win" else 8
			_sfx(type)
			_voice("guide_party_win" if type == "win" else "guide_celebrate", type == "win")
			var pc: Array = [Color("#ffd23f"), Color("#ff7ac8"), Color("#7bd88f"), Color("#93c5fd")]
			for i in range(n):
				_burst(Vector3(pos.x - float(n) + float(i) * 2.0, 2.0 + float(i % 4) * 1.2, 2.5 if i % 2 == 1 else -2.5), pc[i % 4], 3.2)
func _make_label(size_px: int, align: int) -> Label:
	var lb := Label.new()
	lb.horizontal_alignment = align as HorizontalAlignment
	lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lb.add_theme_font_size_override("font_size", size_px)
	lb.add_theme_color_override("font_outline_color", Color(0.0, 0.1, 0.2, 1.0))
	lb.add_theme_constant_override("outline_size", 6)
	return lb
func _build_hud() -> void:
	var layer: CanvasLayer = null
	if has_node("Hud"):
		layer = get_node("Hud") as CanvasLayer
	else:
		layer = CanvasLayer.new()
		layer.name = "Hud"
		add_child(layer)
	lbl_tl = _make_label(14, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _make_label(18, HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _make_label(17, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _make_label(14, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_banner = _make_label(40, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_banner.add_theme_color_override("font_color", Color("#fde047"))
	lbl_banner.visible = false
	for lb in [lbl_tl, lbl_score, lbl_hint, lbl_sub, lbl_banner]:
		layer.add_child(lb)
	_layout_hud()
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_vs = vs
	if lbl_tl == null:
		return
	lbl_tl.position = Vector2(12.0, 12.0)
	lbl_tl.size = Vector2(160.0, 80.0)
	lbl_score.position = Vector2(vs.x - 12.0 - 172.0, 12.0)
	lbl_score.size = Vector2(172.0, 80.0)
	lbl_hint.position = Vector2(180.0, 8.0)
	lbl_hint.size = Vector2(vs.x - 180.0 - 196.0, 80.0)
	lbl_sub.position = Vector2(180.0, vs.y - 8.0 - 72.0)
	lbl_sub.size = Vector2(vs.x - 180.0 - 240.0, 72.0)
	lbl_banner.position = Vector2(240.0, 150.0)
	lbl_banner.size = Vector2(vs.x - 480.0, 200.0)
func _hint_text() -> String:
	var L: Dictionary = levels[level]
	var ctx: String = String(L.get("tip", ""))
	if phase == "play":
		for i in range(2):
			var ln: Lane = lanes[i]
			for m in mills:
				var mi: Item = m
				if mi.lane == i and ln.kx > mi.x - 11.0 and ln.kx < mi.x + 3.0:
					ctx = "Windmill ahead! Hold reel to dive your kite low, or sidestep away from the blades."
			for t in thermals:
				var th: Item = t
				if th.lane == i and th.cd <= 0.0 and ln.kx > th.x - 10.0 and ln.kx < th.x:
					ctx = "Warm updraft ahead! Steer the kite into the golden ring."
		if wind_s < 2.2:
			ctx = "The wind is calm. Run into it: moving air lifts your kite!"
	return "Rising warm air lifts kites! " + ctx
func _update_hud() -> void:
	if lbl_tl == null:
		return
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	if vs != hud_vs:
		_layout_hud()
	var L: Dictionary = levels[level]
	var l0: Lane = lanes[0]
	var l1: Lane = lanes[1]
	var h_txt: String = ""
	for i in range(int(L.get("hearts", 5))):
		h_txt += "O" if i < hearts else "."
	lbl_tl.text = "KITE FESTIVAL\nLevel " + str(level + 1) + " of " + str(levels.size()) + "\nHearts " + h_txt + "\nTime " + ("%.1f" % maxf(0.0, time_left)) + "s"
	var mult: float = minf(_f(CB, "max"), 1.0 + _f(CB, "step") * float(maxi(0, combo - 1)))
	lbl_score.text = "TEAM " + str(score) + "\nCombo x" + str(combo) + " (" + ("%.2f" % mult) + "x)\nDuel P1 " + str(l0.score) + " : " + str(l1.score) + " P2"
	var gust: String = "steady"
	if wind_gust > 0.55:
		gust = "gusty"
	elif wind_gust < -0.55:
		gust = "calm"
	var ai_txt: String = "AI buddy OFF"
	if ai_on:
		ai_txt = "AI buddy ON (" + ("P1" if ai_role == "p1" else "P2") + " helper)"
	lbl_sub.text = "WIND <- " + ("%.1f" % wind_s) + " m/s (" + gust + ")   P1 " + ("REELING" if l0.reel else "flying") + "  P2 " + ("REELING" if l1.reel else "flying") + "\nP1: WASD run/lane, Space reel in  |  P2: Arrows run/lane, Enter reel in\n" + ai_txt + " [Tab]  |  R restart"
	lbl_hint.text = _hint_text()
	var b: String = ""
	if phase == "intro":
		b = "LEVEL " + str(level + 1) + "\n" + String(L.get("name", "")) + " - run and fly your kites!"
	elif phase == "play" and lt < 1.2:
		b = "GO!"
	elif phase == "clear":
		b = "LEVEL CLEAR!\nStars " + str(stars) + "/3  Bonus +" + str(bonus)
	elif phase == "lost":
		b = ("KITES TANGLED!" if hearts <= 0 else "TIME UP!") + "\nSpace / Enter: retry level   R: restart festival"
	elif phase == "won":
		b = "FESTIVAL CHAMPIONS!\nScore " + str(score) + "  Stars " + str(stars) + "/3 - Space / Enter: fly again"
	lbl_banner.text = b
	lbl_banner.visible = b != ""
func _ready() -> void:
	headless = DisplayServer.get_name() == "headless"
	ai_both = OS.has_environment("KFD_AI_BOTH")
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		var root_d: Dictionary = parsed
		var p_var: Variant = root_d.get("params", {})
		if typeof(p_var) == TYPE_DICTIONARY:
			P = p_var
		var th_var: Variant = root_d.get("theme", {})
		if typeof(th_var) == TYPE_DICTIONARY:
			TH = th_var
	var lv_var: Variant = P.get("levels", [])
	if typeof(lv_var) == TYPE_ARRAY:
		levels = lv_var
	if levels.is_empty():
		levels = [{"name": "Open Meadow", "length": 100.0, "time": 60.0, "hearts": 5, "wind": {"base": 4.5, "amp": 0.5, "period": 9.0, "swing": 0.0, "swingPeriod": 12.0}, "windmills": [], "arches": [], "thermals": [], "butterflies": 4, "coinFirst": 8.0, "coinEvery": 8.0, "coinHighEvery": 3, "stars": [500, 1000, 1500], "tip": "Moving air lifts kites."}]
	sky_col = Color(String(TH.get("sky", "#5cc8ff")))
	ground_col = Color(String(TH.get("ground", "#4caf50")))
	accent_col = Color(String(TH.get("accent", "#ffd23f")))
	_cache_params()
	if not headless and ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Variant = load("res://scripts/sfxr.gd")
		if scr is GDScript:
			var inst: Variant = (scr as GDScript).new()
			if inst is Node:
				sfx = inst as Node
				add_child(sfx)
	voice_player = AudioStreamPlayer.new()
	voice_player.volume_db = -3.0
	add_child(voice_player)
	_setup_world()
	_build_level(0)
	_build_players()
	_build_hud()
	_build_stage()
	_tag_tree(self)
	_update_hud()
func _physics_process(delta: float) -> void:
	ui_t += delta
	var inp: Dictionary = _read_inputs()
	var a: Dictionary = inp["a"]
	var b: Dictionary = inp["b"]
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab:
		ai_on = not ai_on
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r:
		_restart(true)
	prev_r = r_now
	var act_now: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_ENTER)
	if act_now and not prev_act and (phase == "lost" or phase == "won") and phase_t > 0.5:
		_restart(phase == "won")
	prev_act = act_now
	ai_role = "p1" if (ever_p2 and not ever_p1 and ui_t > 3.0) else "p2"
	ai_acting = "none"
	if ai_on:
		if ai_both:
			a = _ai(0)
			b = _ai(1)
			ai_acting = "both"
		elif ai_role == "p2" and ui_t - last_p2 > _f(AIP, "idleP2"):
			b = _ai(1)
			ai_acting = "p2"
		elif ai_role == "p1" and ui_t - last_p1 > _f(AIP, "idleP1"):
			a = _ai(0)
			ai_acting = "p1"
	_sim_step(delta, a, b)
	if built_serial != serial:
		_build_stage()
	_handle_events()
	var dd: float = maxf(delta, 0.0001)
	for i in range(2):
		var ln: Lane = lanes[i]
		var body: CharacterBody3D = bodies[i]
		body.velocity = (Vector3(ln.x, 0.0, ln.z) - body.global_position) / dd
		body.move_and_slide()
func _update_kite_visuals(dt: float) -> void:
	for i in range(2):
		var ln: Lane = lanes[i]
		var kn: MeshInstance3D = kite_nodes[i]
		kn.position = Vector3(ln.kx, ln.ky, ln.kz)
		var yv: Vector3 = Vector3(ln.kx - ln.x, ln.ky - _f(KP, "handY"), ln.kz - ln.z).normalized()
		var xv: Vector3 = yv.cross(Vector3(0.0, 0.0, 1.0))
		if xv.length_squared() < 0.001:
			xv = Vector3(1.0, 0.0, 0.0)
		xv = xv.normalized()
		var zv: Vector3 = xv.cross(yv).normalized()
		var q: Quaternion = Quaternion(Basis(xv, yv, zv).orthonormalized())
		var kq: Quaternion = kite_q[i]
		kq = kq.slerp(q, 1.0 - exp(-dt * 8.0))
		kite_q[i] = kq
		kn.quaternion = kq * Quaternion(Vector3(0.0, 0.0, 1.0), sin(ui_t * 2.6 + float(i)) * 0.16)
		var hand: Vector3 = Vector3(ln.x, _f(KP, "handY"), ln.z)
		var kp: Vector3 = Vector3(ln.kx, ln.ky, ln.kz)
		var sag: float = maxf(0.0, ln.ln - hand.distance_to(kp)) * 0.6
		var tm: ImmediateMesh = (tether_nodes[i] as MeshInstance3D).mesh as ImmediateMesh
		tm.clear_surfaces()
		tm.surface_begin(Mesh.PRIMITIVE_LINE_STRIP)
		for n in range(12):
			var u: float = float(n) / 11.0
			tm.surface_add_vertex(hand.lerp(kp, u) + Vector3(0.0, -sag * 4.0 * u * (1.0 - u), 0.0))
		tm.surface_end()
		var pts: Array = tails[i]
		pts[0] = kn.position + (kn.basis * Vector3(0.0, -0.9, 0.0))
		for n in range(1, pts.size()):
			var prev: Vector3 = pts[n - 1]
			var cur: Vector3 = pts[n]
			var f: float = 1.0 - exp(-dt * (9.0 - float(n) * 0.5))
			cur.x += (prev.x - cur.x) * f + wind_x * dt * 0.12
			cur.y += (prev.y - 0.5 - cur.y) * f
			cur.z += (prev.z - cur.z) * f + wind_z * dt * 0.12
			pts[n] = cur
		var tl: ImmediateMesh = (tail_nodes[i] as MeshInstance3D).mesh as ImmediateMesh
		tl.clear_surfaces()
		tl.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for n in range(pts.size()):
			var wd: float = 0.22 * (1.0 - float(n) / float(pts.size()))
			var pp: Vector3 = pts[n]
			tl.surface_add_vertex(pp + Vector3(0.0, wd, 0.0))
			tl.surface_add_vertex(pp - Vector3(0.0, wd, 0.0))
		tl.surface_end()
func _update_decor(dt: float) -> void:
	for i in range(coin_vis.size()):
		var o: Node3D = coin_vis[i]
		var ci: Item = coins[i]
		o.visible = not ci.got
		o.rotation.y = ui_t * 2.4 + float(i)
		o.position.y = ci.y + sin(ui_t * 3.0 + float(i)) * 0.12
	for i in range(fly_vis.size()):
		var o2: Node3D = fly_vis[i]
		var fi: Item = flies[i]
		o2.visible = not fi.got
		var p: Vector3 = _fly_pos(fi, lt)
		o2.rotation.y = PI * 0.5 if p.x >= o2.position.x else -PI * 0.5
		o2.position = p
		if not o2.has_meta("model"):
			for ch in o2.get_children():
				(ch as Node3D).scale.x = 0.4 + absf(sin(ui_t * 14.0 + float(i))) * 0.9
	for i in range(thermal_vis.size()):
		var tg: Node3D = thermal_vis[i]
		var th: Item = thermals[i]
		var on: bool = th.cd <= 0.0
		var ring: MeshInstance3D = tg.get_node("Ring") as MeshInstance3D
		ring.scale = Vector3.ONE * (1.0 + sin(ui_t * 4.0 + float(i)) * 0.04)
		ring.visible = on or int(ui_t * 6.0) % 2 == 0
		(tg.get_node("Column") as MeshInstance3D).visible = on
	for mo in mill_vis:
		var mn: Node3D = mo
		if not mn.has_meta("model") and mn.has_node("Blades"):
			(mn.get_node("Blades") as Node3D).rotation.z = ui_t * 2.4
	var ang: float = atan2(-wind_z, wind_x)
	var droop: float = maxf(0.0, 1.0 - wind_s / 6.5)
	for sg in sock_vis:
		var arm: Node3D = (sg as Node3D).get_node("Arm") as Node3D
		arm.rotation.y = ang
		var seg: Node3D = arm
		for n in range(5):
			seg = seg.get_child(0 if n == 0 else 1) as Node3D
			seg.rotation.z = -droop * 0.45 + sin(ui_t * 6.0 + float(n) * 0.9) * 0.1 * (0.4 + wind_s / 6.0)
	for bo in bunny_vis:
		var bn: Node3D = bo
		var ph: float = float(bn.get_meta("ph", 0.0))
		bn.position.y = 0.0 if bn.has_meta("model") else maxf(0.0, sin(ui_t * 3.0 + ph)) * 0.35
		bn.rotation.y = PI * 0.5 * sin(ui_t * 0.3 + ph)
func _process(delta: float) -> void:
	if cam == null or lanes.size() < 2 or bodies.size() < 2:
		return
	var l0: Lane = lanes[0]
	var l1: Lane = lanes[1]
	var mid: float = (l0.x + l1.x) * 0.5 + 4.0
	cam_x += (mid - cam_x) * (1.0 - exp(-delta * 3.0))
	cam.position = Vector3(cam_x, 7.6, 22.5)
	cam.look_at(Vector3(cam_x, 3.6, 0.0), Vector3.UP)
	key_light.position = Vector3(cam_x, 55.0, 20.0)
	for i in range(2):
		var ln: Lane = lanes[i]
		var hv: Node3D = hero_vis[i]
		var want: float = 0.0 if ln.face > 0.0 else PI
		hv.rotation.y = lerp_angle(hv.rotation.y, want, minf(1.0, delta * 10.0))
		var want_clip: String = "jump" if ln.done else ("run" if absf(ln.vx) > 0.6 else "idle")
		if hv.has_meta("model"):
			_play_anim(hv, want_clip)
		else:
			hv.position.y = absf(sin(ui_t * 12.0 + float(i))) * 0.12 * minf(1.0, absf(ln.vx) / 3.0)
	_update_kite_visuals(delta)
	_update_decor(delta)
	_update_fx(delta)
	_update_hud()
func _exit_tree() -> void:
	for k in templates.keys():
		var t: Variant = templates[k]
		if t != null and is_instance_valid(t):
			var tn: Node = t as Node
			if tn != null and tn.get_parent() == null:
				tn.free()
	templates.clear()
	gltf_keep.clear()
	voice_cache.clear()
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	if sfx != null and is_instance_valid(sfx):
		sfx.set_process(false)
		var pl: Variant = sfx.get("_player")
		if pl is AudioStreamPlayer:
			(pl as AudioStreamPlayer).stop()
			(pl as AudioStreamPlayer).stream = null
		if sfx.get_parent() != null:
			sfx.get_parent().remove_child(sfx)
		sfx.free()
	sfx = null
	for arr in [bodies, hero_vis, kite_nodes, tether_nodes, tail_nodes, kite_q, tails, coin_vis, fly_vis, thermal_vis, arch_vis, mill_vis, mill_zone, sock_vis, bunny_vis, fx_nodes, fx_life, fx_size, lanes, coins, flies, thermals, arches, mills, events]:
		(arr as Array).clear()
