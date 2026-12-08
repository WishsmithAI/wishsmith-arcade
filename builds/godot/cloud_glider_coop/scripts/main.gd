# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Sky-Raft Wind Riders (cloud_glider_coop) - generated Godot build. Same rules and numbers as the web build.
extends Node3D

const RECIPE_JSON: String = '{"id":"cloud_glider_coop","title":"Sky-Raft Wind Riders","genre":"cloud_glider_coop","theme":{"sky":"#0ea5e9","ground":"#15803d","accent":"#facc15"},"params":{"hoverY":16,"introTime":1.4,"clearTime":3.4,"gustFirst":4.5,"raft":{"maxSpeed":24,"cruise":7,"brakeSpeed":3,"accel":16,"decel":14,"yawRate":2,"boostMult":1.7,"boostTime":0.7,"boostCooldown":3.2,"radius":1.8},"ring":{"radius":6.4,"score":100,"timeBonus":1,"comboWindow":7,"comboStep":0.25,"comboMax":3,"gateScore":300,"timeScore":10},"coin":{"score":25,"radius":1.6,"offset":7.5,"time":0.25},"hook":{"range":14,"cooldown":1.6,"whiffCooldown":0.45,"reelSpeed":44,"maxPull":5,"multiBonus":50},"sail":{"rate":1.8,"catchTol":0.45,"stormFloor":0.22,"dodgeTol":0.3},"gust":{"telegraph":1.8,"duration":2.4,"jetBoost":0.4,"jetAccel":10,"jetScore":60,"catchNeed":1,"stormPush":30,"driftDecay":2.2,"dodgeScore":40,"jetTime":1.5,"dodgeTime":1},"windmill":{"radius":2.6,"penaltyTime":1.5,"bounce":9,"cooldown":1},"ai":{"idleP2":1.8,"idleP1":4,"reactDelay":0.35},"stages":[{"name":"Breezy Meadows","rings":7,"spacing":38,"amp":16,"freq":0.9,"phase":0,"time":12,"gustEvery":7,"stormEvery":3,"gustMult":0.8,"windmills":[],"wmOff":2.2,"coinsPerSeg":2},{"name":"Gusty Gorge","rings":8,"spacing":40,"amp":22,"freq":1.1,"phase":0.7,"time":13,"gustEvery":6,"stormEvery":3,"gustMult":1,"windmills":[3,6],"wmOff":2,"coinsPerSeg":2},{"name":"Turbine Alley","rings":9,"spacing":42,"amp":26,"freq":1.25,"phase":1.4,"time":14,"gustEvery":5,"stormEvery":2,"gustMult":1.2,"windmills":[2,4,6,8],"wmOff":2,"coinsPerSeg":3},{"name":"Thunderhead Run","rings":10,"spacing":44,"amp":30,"freq":1.4,"phase":2.1,"time":15,"gustEvery":4.2,"stormEvery":2,"gustMult":1.45,"windmills":[2,3,5,7,9],"wmOff":1.8,"coinsPerSeg":3}]}}'
const BBOX: Dictionary = {
	"vehicle_airship_cozy": Vector3(3.61, 2.4, 2.149),
	"prop_hot_air_balloon": Vector3(5.912, 3.6, 3.489),
	"anim_golf_windmill_spin": Vector3(2.987, 2.915, 2.981),
	"plat_floating_island": Vector3(1.424, 1.6, 1.527),
	"plat_star_coin": Vector3(0.8, 0.8, 0.539),
	"anim_hero_adventurer": Vector3(1.546, 2.016, 0.773),
	"anim_hero_racer": Vector3(1.548, 3.921, 1.261),
	"party_balloon_arch": Vector3(2.497, 2.5, 1.824)
}

var P: Dictionary = {}
var TH: Dictionary = {}
var stages: Array = []
var sky_col: Color = Color("#0ea5e9")
var ground_col: Color = Color("#15803d")
var accent_col: Color = Color("#facc15")

# cached params
var hover: float = 16.0
var intro_t: float = 1.4
var clear_t: float = 3.4
var gust_first: float = 4.5
var r_max: float = 24.0
var r_cruise: float = 7.0
var r_brake: float = 3.0
var r_accel: float = 16.0
var r_decel: float = 14.0
var r_yaw: float = 2.0
var r_bmult: float = 1.7
var r_btime: float = 0.7
var r_bcd: float = 3.2
var r_rad: float = 1.8
var rg_rad: float = 6.4
var rg_score: float = 100.0
var rg_tb: float = 1.0
var rg_cw: float = 7.0
var rg_cstep: float = 0.25
var rg_cmax: float = 3.0
var rg_gate: float = 300.0
var rg_ts: float = 10.0
var cn_score: float = 25.0
var cn_rad: float = 1.6
var cn_off: float = 7.5
var cn_time: float = 0.25
var hk_range: float = 14.0
var hk_cd: float = 1.6
var hk_wcd: float = 0.45
var hk_reel: float = 44.0
var hk_maxp: int = 5
var hk_multi: float = 50.0
var sl_rate: float = 1.8
var sl_catch: float = 0.45
var sl_floor: float = 0.22
var sl_dodge: float = 0.3
var gu_tel: float = 1.8
var gu_dur: float = 2.4
var gu_jetb: float = 0.4
var gu_jeta: float = 10.0
var gu_jets: float = 60.0
var gu_jett: float = 1.5
var gu_need: float = 1.0
var gu_push: float = 30.0
var gu_decay: float = 2.2
var gu_dods: float = 40.0
var gu_dodt: float = 1.0
var wm_rad: float = 2.6
var wm_pen: float = 1.5
var wm_bounce: float = 9.0
var wm_cd: float = 1.0
var ai_idle2: float = 1.8
var ai_idle1: float = 4.0
var ai_delay: float = 0.35

# sim state
var phase: String = "intro"
var phase_t: float = 0.0
var stage: int = 0
var score: int = 0
var stage_start_score: int = 0
var best_combo: int = 0
var combo: int = 0
var since_ring: float = 0.0
var ring_idx: int = 0
var prev_d: float = 0.0
var has_prev_d: bool = false
var time_left: float = 0.0
var trim: float = 0.0
var hook_cd_t: float = 0.0
var coins_got: int = 0
var coins_total: int = 0
var total_coins: int = 0
var stage_bonus: int = 0
var prev_boost: bool = false
var prev_hook: bool = false
var jet_caught: bool = false
var ra_x: float = 0.0
var ra_z: float = 0.0
var ra_yaw: float = 0.0
var ra_speed: float = 0.0
var ra_dx: float = 0.0
var ra_dz: float = 0.0
var boost_t: float = 0.0
var boost_cd: float = 0.0
var bump_cd: float = 0.0
var g_st: String = "idle"
var g_kind: String = "jet"
var g_side: int = 1
var g_t: float = 0.0
var g_timer: float = 0.0
var g_gi: int = 0
var g_caught_t: float = 0.0
var g_trimmax: float = 0.0
var g_caught: bool = false
var rings: Array = []
var coins: Array = []
var mills: Array = []
var events: Array = []

# runtime / presentation state
var ui_t: float = 0.0
var ai_on: bool = true
var ai_both: bool = false
var ai_role: String = "p2"
var ai_acting: String = "none"
var last_p1: float = -1000000.0
var last_p2: float = -1000000.0
var ever_p1: bool = false
var ever_p2: bool = false
var prev_tab: bool = false
var prev_r: bool = false
var dbg: bool = false
var headless: bool = false
var dbg_tick: int = 0
var last_voice: float = -10.0
var cam_shake: float = 0.0
var vis_time: float = 0.0
var rng_seed: int = 12345

var raft: CharacterBody3D = null
var raft_vis: Node3D = null
var sail_pivot: Node3D = null
var rider1: Node3D = null
var rider2: Node3D = null
var prop_nodes: Array = []
var cam: Camera3D = null
var key_light: DirectionalLight3D = null
var stage_root: Node3D = null
var ring_vis: Array = []
var coin_vis: Array = []
var mill_vis: Array = []
var balloon_nodes: Array = []
var fx_pool: Array = []
var fx_idx: int = 0
var streak_mesh: ImmediateMesh = null
var streak_seeds: Array = []
var hook_mesh: ImmediateMesh = null
var sfx: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var templates: Dictionary = {}
var gltf_keep: Array = []
var mats: Dictionary = {}
var lbl_tl: Label = null
var lbl_score: Label = null
var lbl_sub: Label = null
var lbl_hint: Label = null
var lbl_banner: Label = null

# ---------------------------------------------------------------- helpers
func _pf(sec: String, key: String, d: float) -> float:
	var sd: Variant = P.get(sec, {})
	if typeof(sd) == TYPE_DICTIONARY:
		var dd: Dictionary = sd
		return float(dd.get(key, d))
	return d

func _sf(key: String, d: float) -> float:
	var st: Dictionary = stages[stage]
	return float(st.get(key, d))

func _cache_params() -> void:
	hover = float(P.get("hoverY", 16.0))
	intro_t = float(P.get("introTime", 1.4))
	clear_t = float(P.get("clearTime", 3.4))
	gust_first = float(P.get("gustFirst", 4.5))
	r_max = _pf("raft", "maxSpeed", 24.0)
	r_cruise = _pf("raft", "cruise", 7.0)
	r_brake = _pf("raft", "brakeSpeed", 3.0)
	r_accel = _pf("raft", "accel", 16.0)
	r_decel = _pf("raft", "decel", 14.0)
	r_yaw = _pf("raft", "yawRate", 2.0)
	r_bmult = _pf("raft", "boostMult", 1.7)
	r_btime = _pf("raft", "boostTime", 0.7)
	r_bcd = _pf("raft", "boostCooldown", 3.2)
	r_rad = _pf("raft", "radius", 1.8)
	rg_rad = _pf("ring", "radius", 6.4)
	rg_score = _pf("ring", "score", 100.0)
	rg_tb = _pf("ring", "timeBonus", 1.0)
	rg_cw = _pf("ring", "comboWindow", 7.0)
	rg_cstep = _pf("ring", "comboStep", 0.25)
	rg_cmax = _pf("ring", "comboMax", 3.0)
	rg_gate = _pf("ring", "gateScore", 300.0)
	rg_ts = _pf("ring", "timeScore", 10.0)
	cn_score = _pf("coin", "score", 25.0)
	cn_rad = _pf("coin", "radius", 1.6)
	cn_off = _pf("coin", "offset", 7.5)
	cn_time = _pf("coin", "time", 0.25)
	hk_range = _pf("hook", "range", 14.0)
	hk_cd = _pf("hook", "cooldown", 1.6)
	hk_wcd = _pf("hook", "whiffCooldown", 0.45)
	hk_reel = _pf("hook", "reelSpeed", 44.0)
	hk_maxp = int(_pf("hook", "maxPull", 5.0))
	hk_multi = _pf("hook", "multiBonus", 50.0)
	sl_rate = _pf("sail", "rate", 1.8)
	sl_catch = _pf("sail", "catchTol", 0.45)
	sl_floor = _pf("sail", "stormFloor", 0.22)
	sl_dodge = _pf("sail", "dodgeTol", 0.3)
	gu_tel = _pf("gust", "telegraph", 1.8)
	gu_dur = _pf("gust", "duration", 2.4)
	gu_jetb = _pf("gust", "jetBoost", 0.4)
	gu_jeta = _pf("gust", "jetAccel", 10.0)
	gu_jets = _pf("gust", "jetScore", 60.0)
	gu_jett = _pf("gust", "jetTime", 1.5)
	gu_need = _pf("gust", "catchNeed", 1.0)
	gu_push = _pf("gust", "stormPush", 30.0)
	gu_decay = _pf("gust", "driftDecay", 2.2)
	gu_dods = _pf("gust", "dodgeScore", 40.0)
	gu_dodt = _pf("gust", "dodgeTime", 1.0)
	wm_rad = _pf("windmill", "radius", 2.6)
	wm_pen = _pf("windmill", "penaltyTime", 1.5)
	wm_bounce = _pf("windmill", "bounce", 9.0)
	wm_cd = _pf("windmill", "cooldown", 1.0)
	ai_idle2 = _pf("ai", "idleP2", 1.8)
	ai_idle1 = _pf("ai", "idleP1", 4.0)
	ai_delay = _pf("ai", "reactDelay", 0.35)

func _ev(type: String, data: Dictionary = {}) -> void:
	var e: Dictionary = data.duplicate()
	e["type"] = type
	events.append(e)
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
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

func _mat(col: Color, unshaded: bool = false, additive: bool = false, rough: float = 0.7) -> StandardMaterial3D:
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
	parent.add_child(mi)
	return mi

func _wrap(a: float) -> float:
	return wrapf(a, -PI, PI)

# ---------------------------------------------------------------- course + rules (port of the web sim)
func _build_course(si: int) -> void:
	var st: Dictionary = stages[si]
	var n_rings: int = int(st.get("rings", 7))
	var spacing: float = float(st.get("spacing", 38.0))
	var amp: float = float(st.get("amp", 16.0))
	var freq: float = float(st.get("freq", 0.9))
	var ph: float = float(st.get("phase", 0.0))
	var cps: int = int(st.get("coinsPerSeg", 2))
	var wm_off: float = float(st.get("wmOff", 2.0))
	rings = []
	coins = []
	mills = []
	for k in range(n_rings + 1):
		rings.append({"x": amp * sin(float(k) * freq + ph), "y": hover, "z": -float(k + 1) * spacing, "gate": k == n_rings, "nx": 0.0, "nz": -1.0})
	for k in range(n_rings + 1):
		var ax: float = 0.0
		var az: float = 0.0
		if k > 0:
			var pr: Dictionary = rings[k - 1]
			ax = float(pr["x"])
			az = float(pr["z"])
		var bd: Dictionary = {}
		if k == n_rings:
			bd = rings[k]
		else:
			bd = rings[k + 1]
		var ddx: float = float(bd["x"]) - ax
		var ddz: float = float(bd["z"]) - az
		var ll: float = sqrt(ddx * ddx + ddz * ddz)
		if ll < 0.001:
			ll = 1.0
		var rk: Dictionary = rings[k]
		rk["nx"] = ddx / ll
		rk["nz"] = ddz / ll
	for k in range(n_rings + 1):
		var pax: float = 0.0
		var paz: float = 0.0
		if k > 0:
			var pq: Dictionary = rings[k - 1]
			pax = float(pq["x"])
			paz = float(pq["z"])
		var pb: Dictionary = rings[k]
		var sx: float = float(pb["x"]) - pax
		var sz: float = float(pb["z"]) - paz
		var sl: float = sqrt(sx * sx + sz * sz)
		if sl < 0.001:
			sl = 1.0
		var tx: float = -sz / sl
		var tz: float = sx / sl
		for j in range(cps):
			var tt: float = float(j + 1) / float(cps + 1)
			var side: float = 1.0 if (j + k) % 2 == 0 else -1.0
			var wob: float = 0.85 if j % 2 == 0 else 1.1
			var off: float = cn_off * wob * side
			coins.append({"x": pax + sx * tt + tx * off, "y": hover + float((j % 3) - 1) * 1.5, "z": paz + sz * tt + tz * off, "got": false, "reel": false})
	var wl: Array = st.get("windmills", [])
	for j in range(wl.size()):
		var kk: int = int(wl[j])
		var qax: float = 0.0
		var qaz: float = 0.0
		if kk > 0:
			var qa: Dictionary = rings[kk - 1]
			qax = float(qa["x"])
			qaz = float(qa["z"])
		var qb: Dictionary = rings[kk]
		var ux: float = float(qb["x"]) - qax
		var uz: float = float(qb["z"]) - qaz
		var ul: float = sqrt(ux * ux + uz * uz)
		if ul < 0.001:
			ul = 1.0
		var woff: float = (1.0 if kk % 2 == 0 else -1.0) * wm_off
		mills.append({"x": qax + ux * 0.5 + (-uz / ul) * woff, "z": qaz + uz * 0.5 + (ux / ul) * woff})

func _ring_d(idx: int) -> float:
	var rg: Dictionary = rings[mini(idx, rings.size() - 1)]
	return (ra_x - float(rg["x"])) * float(rg["nx"]) + (ra_z - float(rg["z"])) * float(rg["nz"])

func _start_stage(i: int, retry: bool) -> void:
	var st: Dictionary = stages[i]
	stage = i
	_build_course(i)
	if retry:
		score = stage_start_score
	else:
		stage_start_score = score
	ra_x = 0.0
	ra_z = 0.0
	ra_yaw = 0.0
	ra_speed = 0.0
	ra_dx = 0.0
	ra_dz = 0.0
	boost_t = 0.0
	boost_cd = 0.0
	bump_cd = 0.0
	time_left = float(st.get("time", 12.0))
	combo = 0
	since_ring = 0.0
	ring_idx = 0
	trim = 0.0
	hook_cd_t = 0.0
	coins_got = 0
	coins_total = coins.size()
	stage_bonus = 0
	phase = "intro"
	phase_t = 0.0
	g_st = "idle"
	g_kind = "jet"
	g_side = 1
	g_t = 0.0
	g_timer = gust_first
	g_gi = 0
	g_caught_t = 0.0
	g_trimmax = 0.0
	g_caught = false
	prev_d = _ring_d(0)
	has_prev_d = true
	_ev("stage", {"stage": i, "name": String(st.get("name", "")), "retry": retry})

func _reset_game() -> void:
	score = 0
	stage_start_score = 0
	best_combo = 0
	total_coins = 0
	_start_stage(0, false)

func _glide(dt: float) -> void:
	var dv: float = r_cruise - ra_speed
	ra_speed += clampf(dv, -r_decel * dt, r_accel * dt)
	ra_x += -sin(ra_yaw) * ra_speed * dt
	ra_z += -cos(ra_yaw) * ra_speed * dt

func _step_gust(dt: float) -> void:
	var st: Dictionary = stages[stage]
	var rx: float = cos(ra_yaw)
	var rz: float = -sin(ra_yaw)
	jet_caught = false
	if g_st == "idle":
		g_timer -= dt
		if g_timer <= 0.0:
			g_st = "warn"
			g_t = 0.0
			var every: int = int(st.get("stormEvery", 3))
			g_kind = "storm" if (g_gi + 1) % every == 0 else "jet"
			g_side = 1 if ((g_gi * 3 + stage) % 5) % 2 == 0 else -1
			g_gi += 1
			_ev("gustwarn", {"kind": g_kind, "side": g_side})
	elif g_st == "warn":
		g_t += dt
		if g_t >= gu_tel:
			g_st = "active"
			g_t = 0.0
			g_caught_t = 0.0
			g_trimmax = 0.0
			_ev("gust", {"kind": g_kind, "side": g_side})
	else:
		g_t += dt
		if g_kind == "jet":
			g_caught = absf(trim - float(g_side) * 0.8) <= sl_catch
			if g_caught:
				g_caught_t += dt
				jet_caught = true
		else:
			var pm: float = sl_floor + (1.0 - sl_floor) * absf(trim)
			var acc: float = float(g_side) * gu_push * float(st.get("gustMult", 1.0)) * pm
			ra_dx += rx * acc * dt
			ra_dz += rz * acc * dt
			g_trimmax = maxf(g_trimmax, absf(trim))
		if g_t >= gu_dur:
			if g_kind == "jet" and g_caught_t >= gu_need:
				score += int(gu_jets)
				time_left += gu_jett
				_ev("catch", {"pts": int(gu_jets)})
			if g_kind == "storm" and g_trimmax <= sl_dodge:
				score += int(gu_dods)
				time_left += gu_dodt
				_ev("dodge", {"pts": int(gu_dods)})
			g_st = "idle"
			g_timer = float(st.get("gustEvery", 6.0))
			g_caught = false

func _hit_ring() -> void:
	var rg: Dictionary = rings[ring_idx]
	if combo > 0 and since_ring <= rg_cw:
		combo += 1
	else:
		combo = 1
	if combo > best_combo:
		best_combo = combo
	var mult: float = minf(rg_cmax, 1.0 + rg_cstep * float(combo - 1))
	var pts: int = roundi(rg_score * mult)
	var is_gate: bool = bool(rg["gate"])
	if is_gate:
		var bonus: int = int(rg_gate) + roundi(time_left * rg_ts)
		pts += bonus
		stage_bonus = bonus
	else:
		time_left += rg_tb
	score += pts
	since_ring = 0.0
	_ev("ring", {"x": float(rg["x"]), "y": float(rg["y"]), "z": float(rg["z"]), "idx": ring_idx, "combo": combo, "pts": pts, "gate": is_gate})
	if combo >= 3 and combo % 3 == 0:
		_ev("combo", {"combo": combo})
	ring_idx += 1
	if is_gate:
		phase = "clear"
		phase_t = 0.0
		_ev("clear", {"bonus": stage_bonus, "stage": stage})
	else:
		prev_d = _ring_d(ring_idx)
		has_prev_d = true

func _play(dt: float, a: Dictionary, b: Dictionary, pb: bool, ph: bool) -> void:
	time_left -= dt
	since_ring += dt
	var btrim: float = float(b["trim"])
	trim = clampf(trim + clampf(btrim, -1.0, 1.0) * sl_rate * dt, -1.0, 1.0)
	if bool(b["center"]):
		var stp: float = minf(absf(trim), sl_rate * 3.0 * dt)
		trim -= (1.0 if trim > 0.0 else -1.0) * stp
	_step_gust(dt)
	ra_yaw += clampf(float(a["yaw"]), -1.0, 1.0) * r_yaw * dt
	var thr: float = float(a["thrust"])
	var target: float = r_cruise
	if thr > 0.2:
		target = r_max
	elif thr < -0.2:
		target = r_brake
	if jet_caught:
		target = maxf(target, r_max) * (1.0 + gu_jetb)
	var dv: float = target - ra_speed
	var acc_up: float = r_accel
	if jet_caught:
		acc_up += gu_jeta
	ra_speed += clampf(dv, -r_decel * dt, acc_up * dt)
	if pb and boost_cd <= 0.0:
		boost_t = r_btime
		boost_cd = r_bcd
		_ev("boost")
	boost_t = maxf(0.0, boost_t - dt)
	boost_cd = maxf(0.0, boost_cd - dt)
	bump_cd = maxf(0.0, bump_cd - dt)
	var eff: float = ra_speed * (r_bmult if boost_t > 0.0 else 1.0)
	ra_x += (-sin(ra_yaw) * eff + ra_dx) * dt
	ra_z += (-cos(ra_yaw) * eff + ra_dz) * dt
	var dec: float = exp(-gu_decay * dt)
	ra_dx *= dec
	ra_dz *= dec
	# rings
	var rg: Dictionary = rings[ring_idx]
	var px: float = ra_x - float(rg["x"])
	var pz: float = ra_z - float(rg["z"])
	var nx: float = float(rg["nx"])
	var nz: float = float(rg["nz"])
	var d: float = px * nx + pz * nz
	if has_prev_d and ((prev_d < 0.0 and d >= 0.0) or (prev_d > 0.0 and d <= 0.0)):
		var lat: float = absf(-px * nz + pz * nx)
		if lat <= rg_rad + r_rad * 0.4:
			_hit_ring()
		else:
			combo = 0
			_ev("miss", {"idx": ring_idx})
			prev_d = d
	else:
		prev_d = d
	# grapple hook (P2)
	hook_cd_t = maxf(0.0, hook_cd_t - dt)
	if ph and hook_cd_t <= 0.0:
		var cand: Array = []
		for i in range(coins.size()):
			var c0: Dictionary = coins[i]
			if bool(c0["got"]) or bool(c0["reel"]):
				continue
			var cdx: float = float(c0["x"]) - ra_x
			var cdz: float = float(c0["z"]) - ra_z
			var dd: float = sqrt(cdx * cdx + cdz * cdz)
			if dd <= hk_range:
				cand.append([dd, i])
		cand.sort_custom(func(p: Array, q: Array) -> bool: return float(p[0]) < float(q[0]))
		var n: int = mini(hk_maxp, cand.size())
		for k in range(n):
			var cc: Array = cand[k]
			var tc: Dictionary = coins[int(cc[1])]
			tc["reel"] = true
		hook_cd_t = hk_cd if n > 0 else hk_wcd
		_ev("hook", {"n": n})
		if n >= 3:
			score += int(hk_multi)
			_ev("multihook", {"pts": int(hk_multi)})
	# coins
	for i in range(coins.size()):
		var c: Dictionary = coins[i]
		if bool(c["got"]):
			continue
		var cx: float = float(c["x"])
		var cy: float = float(c["y"])
		var cz: float = float(c["z"])
		var ex: float = ra_x - cx
		var ey: float = hover - cy
		var ez: float = ra_z - cz
		var dist: float = sqrt(ex * ex + ey * ey + ez * ez)
		if bool(c["reel"]) and dist > 0.001:
			var mv: float = minf(dist, hk_reel * dt)
			cx += ex / dist * mv
			cy += ey / dist * mv
			cz += ez / dist * mv
			c["x"] = cx
			c["y"] = cy
			c["z"] = cz
		if dist < cn_rad + r_rad:
			c["got"] = true
			coins_got += 1
			total_coins += 1
			score += int(cn_score)
			time_left += cn_time
			_ev("coin", {"x": cx, "y": cy, "z": cz, "reel": bool(c["reel"])})
	# windmills
	for i in range(mills.size()):
		var m: Dictionary = mills[i]
		var wx: float = ra_x - float(m["x"])
		var wz: float = ra_z - float(m["z"])
		var wd: float = sqrt(wx * wx + wz * wz)
		if wd < wm_rad + r_rad and bump_cd <= 0.0:
			if wd < 0.001:
				wx = 1.0
				wz = 0.0
				wd = 1.0
			var ax: float = wx / wd
			var az: float = wz / wd
			ra_dx = ax * wm_bounce
			ra_dz = az * wm_bounce
			ra_speed *= 0.4
			ra_x = float(m["x"]) + ax * (wm_rad + r_rad + 0.1)
			ra_z = float(m["z"]) + az * (wm_rad + r_rad + 0.1)
			time_left -= wm_pen
			combo = 0
			bump_cd = wm_cd
			_ev("bump", {"x": float(m["x"]), "z": float(m["z"]), "idx": i})
	if phase == "play" and time_left <= 0.0:
		time_left = 0.0
		phase = "lost"
		phase_t = 0.0
		_ev("lose")

func _sim_step(dt: float, a: Dictionary, b: Dictionary) -> void:
	phase_t += dt
	var pb: bool = bool(a["boost"]) and not prev_boost
	prev_boost = bool(a["boost"])
	var ph: bool = bool(b["hook"]) and not prev_hook
	prev_hook = bool(b["hook"])
	if phase == "intro":
		trim = clampf(trim + clampf(float(b["trim"]), -1.0, 1.0) * sl_rate * dt, -1.0, 1.0)
		if phase_t >= intro_t or absf(float(a["thrust"])) > 0.1 or absf(float(a["yaw"])) > 0.1 or pb:
			phase = "play"
			phase_t = 0.0
			_ev("go")
	elif phase == "play":
		_play(dt, a, b, pb, ph)
	elif phase == "clear":
		_glide(dt)
		if phase_t >= clear_t:
			if stage + 1 < stages.size():
				_start_stage(stage + 1, false)
			else:
				phase = "won"
				phase_t = 0.0
				_ev("win")
	else:
		_glide(dt)
		if phase_t > 0.8 and (pb or ph):
			if phase == "lost":
				_start_stage(stage, true)
			else:
				_reset_game()

# ---------------------------------------------------------------- AI buddy
func _ai_pilot() -> Dictionary:
	var rg: Dictionary = rings[mini(ring_idx, rings.size() - 1)]
	var rgx: float = float(rg["x"])
	var rgz: float = float(rg["z"])
	var dist: float = sqrt((rgx - ra_x) * (rgx - ra_x) + (rgz - ra_z) * (rgz - ra_z))
	var fly: float = dist / maxf(ra_speed, 8.0)
	var tx: float = rgx - ra_dx * fly * 0.4
	var tz: float = rgz - ra_dz * fly * 0.4
	var want: float = atan2(-(tx - ra_x), -(tz - ra_z))
	var err: float = _wrap(want - ra_yaw)
	var yaw_in: float = clampf(err * 3.0, -1.0, 1.0)
	var fx: float = -sin(ra_yaw)
	var fz: float = -cos(ra_yaw)
	var rx: float = cos(ra_yaw)
	var rz: float = -sin(ra_yaw)
	var avoid: float = 0.0
	var near: bool = false
	for i in range(mills.size()):
		var m: Dictionary = mills[i]
		var wx: float = float(m["x"]) - ra_x
		var wz: float = float(m["z"]) - ra_z
		var ahead: float = wx * fx + wz * fz
		var lat: float = wx * rx + wz * rz
		if ahead > -2.0 and ahead < 20.0 and absf(lat) < wm_rad + r_rad + 3.0:
			avoid = 1.0 if lat >= 0.0 else -1.0
			near = true
	if near:
		yaw_in = avoid
	var thrust: float = 0.0 if absf(err) > 1.3 else 1.0
	var boost: bool = (not near) and absf(err) < 0.15 and dist > 34.0 and boost_cd <= 0.0 and phase == "play"
	return {"yaw": yaw_in, "thrust": thrust, "boost": boost}

func _ai_crew() -> Dictionary:
	var tv: float = 0.0
	if g_st == "active" or (g_st == "warn" and g_t >= ai_delay):
		if g_kind == "jet":
			tv = float(g_side) * 0.8
	var diff: float = tv - trim
	var tr: float = 0.0 if absf(diff) < 0.06 else clampf(diff * 4.0, -1.0, 1.0)
	var hook: bool = false
	if hook_cd_t <= 0.0 and phase == "play":
		for i in range(coins.size()):
			var c: Dictionary = coins[i]
			if bool(c["got"]) or bool(c["reel"]):
				continue
			var cdx: float = float(c["x"]) - ra_x
			var cdz: float = float(c["z"]) - ra_z
			if sqrt(cdx * cdx + cdz * cdz) <= hk_range * 0.85:
				hook = true
				break
	return {"trim": tr, "center": false, "hook": hook}

# ---------------------------------------------------------------- input
func _axis_dead(v: float) -> float:
	return 0.0 if absf(v) < 0.18 else v

func _read_inputs() -> Dictionary:
	var yaw: float = 0.0
	var thr: float = 0.0
	var boost: bool = false
	var tr: float = 0.0
	var center: bool = false
	var hook: bool = false
	var left_p1: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var right_p1: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var up_p1: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var down_p1: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	if left_p1:
		yaw += 1.0
	if right_p1:
		yaw -= 1.0
	if up_p1:
		thr += 1.0
	if down_p1:
		thr -= 1.0
	boost = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not Input.is_key_pressed(KEY_ENTER)) or (Input.is_action_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER))
	if Input.is_key_pressed(KEY_RIGHT):
		tr += 1.0
	if Input.is_key_pressed(KEY_LEFT):
		tr -= 1.0
	center = Input.is_key_pressed(KEY_UP) or Input.is_key_pressed(KEY_DOWN)
	hook = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var pads: Array = Input.get_connected_joypads()
	for pi in range(pads.size()):
		var dev: int = int(pads[pi])
		var ax: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X))
		var ay: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y))
		var dx: float = (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT) else 0.0)
		var dy: float = (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP) else 0.0)
		var a_btn: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		if dev % 2 == 0:
			yaw -= ax + dx
			thr -= ay + dy
			if a_btn:
				boost = true
		else:
			tr += ax + dx
			if absf(ay + dy) > 0.6:
				center = true
			if a_btn:
				hook = true
	var p1: bool = yaw != 0.0 or thr != 0.0 or boost
	var p2: bool = tr != 0.0 or center or hook
	if p1:
		last_p1 = ui_t
		ever_p1 = true
	if p2:
		last_p2 = ui_t
		ever_p2 = true
	return {"yaw": yaw, "thrust": thr, "boost": boost, "trim": tr, "center": center, "hook": hook}

# ---------------------------------------------------------------- audio
func _sfx(kind: String) -> void:
	if sfx == null or not sfx.has_method("play_sfx"):
		return
	var map: Dictionary = {"ring": "bank", "coin": "coin", "boost": "jump", "hook": "putt", "bump": "bump", "gust": "stomp", "catch": "victory", "win": "victory", "lose": "bump", "miss": "stomp"}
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

# ---------------------------------------------------------------- GLB models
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

# Some pantry props tag the mesh node with a physics body; the importer then keeps only the collider.
# Rebuild visible MeshInstance3D nodes from the parsed glTF meshes so the model still renders.
func _recover_meshes(root: Node3D, gst: GLTFState) -> void:
	var gms: Array = gst.get_meshes()
	for gm in gms:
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

# Imported props carry their own static colliders; switch them off so scenery never drags the raft (the sim owns the rules).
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

# Returns a holder Node3D whose origin sits at the model base (or center) and whose size is size meters, or null.
func _make_model(id: String, size: float, centered: bool, rot_y: float, rot_z: float = 0.0) -> Node3D:
	var tpl: Node3D = _get_template(id)
	if tpl == null:
		return null
	var inst: Node3D = tpl.duplicate() as Node3D
	if inst == null:
		return null
	_quiet_colliders(inst)
	# fit: measured size first, cheatsheet bbox as the fallback
	var bb: Vector3 = BBOX.get(id, Vector3.ONE)
	var acc: Array = [1000000.0, 1000000.0, 1000000.0, -1000000.0, -1000000.0, -1000000.0]
	_collect_bounds(inst, Transform3D(Basis(Vector3(0.0, 0.0, 1.0), rot_z), Vector3.ZERO), acc)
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
	fix.rotation.z = rot_z
	fix.position = Vector3(-cx * sc, -cy * sc, -cz * sc)
	fix.add_child(inst)
	var holder := Node3D.new()
	holder.rotation.y = rot_y
	holder.add_child(fix)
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
	var names: PackedStringArray = ap.get_animation_list()
	for nm in names:
		var low: String = String(nm).to_lower()
		if low == want or low.ends_with("/" + want) or low.ends_with("|" + want):
			if ap.current_animation != String(nm):
				var an: Animation = ap.get_animation(nm)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
				ap.play(nm)
			return

# ---------------------------------------------------------------- world construction
func _setup_world() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = sky_col.darkened(0.38)
	sm.sky_horizon_color = sky_col.lerp(Color.WHITE, 0.62)
	sm.ground_horizon_color = sky_col.lerp(Color.WHITE, 0.62)
	sm.ground_bottom_color = ground_col
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.fog_enabled = true
	env.fog_light_color = sky_col.lerp(Color.WHITE, 0.62)
	env.fog_density = 0.0009
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.89, 0.69)
	key_light.light_energy = 1.7
	key_light.rotation_degrees = Vector3(-52.0, -38.0, 0.0)
	key_light.shadow_enabled = true
	key_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	key_light.directional_shadow_max_distance = 140.0
	add_child(key_light)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.69, 0.44)
	rim.light_energy = 0.7
	rim.rotation_degrees = Vector3(-18.0, 150.0, 0.0)
	add_child(rim)
	cam = Camera3D.new()
	cam.fov = 62.0
	cam.far = 2400.0
	cam.position = Vector3(0.0, hover + 8.0, 16.0)
	add_child(cam)
	cam.look_at(Vector3(0.0, hover, -10.0), Vector3.UP)
	cam.current = true
	# grounded floor far below the course: top surface at y = 0
	var fshape := BoxShape3D.new()
	fshape.size = Vector3(3000.0, 1.0, 3000.0)
	var fl: CollisionObject3D = _make_body("static", fshape, Vector3(0.0, -0.5, 0.0))
	fl.name = "CloudMeadowFloor"
	var pm := PlaneMesh.new()
	pm.size = Vector2(3000.0, 3000.0)
	_mesh_node(pm, _mat(ground_col, false, false, 1.0), Vector3(0.0, 0.5, 0.0), fl)
	# patchwork fields and cloud puffs (deterministic)
	rng_seed = 7
	for _i in range(34):
		var fm := PlaneMesh.new()
		fm.size = Vector2(30.0 + _rnd() * 60.0, 30.0 + _rnd() * 60.0)
		var lc: Color = ground_col.lightened(_rnd() * 0.35 - 0.1)
		_mesh_node(fm, _mat(lc, false, false, 1.0), Vector3((_rnd() - 0.5) * 700.0, 0.52, 100.0 - _rnd() * 900.0), fl)
	rng_seed = 11
	var cloud_mat: StandardMaterial3D = _mat(Color(1.0, 1.0, 1.0, 0.92), false, false, 1.0)
	cloud_mat.emission_enabled = true
	cloud_mat.emission = Color(0.75, 0.85, 0.94)
	cloud_mat.emission_energy_multiplier = 0.55
	for _i in range(60):
		var cx: float = (_rnd() - 0.5) * 520.0
		var cz: float = 120.0 - _rnd() * 900.0
		var cy: float = 3.0 + _rnd() * 3.0
		var nn: int = 3 + int(_rnd() * 3.0)
		for j in range(nn):
			var sph := SphereMesh.new()
			var sc: float = 5.0 + _rnd() * 8.0
			sph.radius = 1.0
			sph.height = 2.0
			var mi: MeshInstance3D = _mesh_node(sph, cloud_mat, Vector3(cx + (float(j) - float(nn) * 0.5) * 7.0, cy + _rnd() * 2.0, cz + _rnd() * 5.0), self)
			mi.scale = Vector3(sc * 1.4, sc * 0.7, sc)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _rnd() -> float:
	rng_seed = (rng_seed * 48271) % 2147483647
	return float(rng_seed) / 2147483647.0

func _build_raft() -> void:
	var sh := SphereShape3D.new()
	sh.radius = r_rad
	raft = _make_body("character", sh, Vector3(0.0, hover, 0.0)) as CharacterBody3D
	raft.name = "SkyRaft"
	raft.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	raft.collision_layer = 2
	raft.collision_mask = 1
	raft_vis = Node3D.new()
	raft.add_child(raft_vis)
	var body_model: Node3D = _make_model("vehicle_airship_cozy", 7.0, true, PI * 0.5)
	if body_model != null:
		raft_vis.add_child(body_model)
		_play_anim(body_model, "fly")
	else:
		var hull := BoxMesh.new()
		hull.size = Vector3(1.8, 0.8, 4.6)
		_mesh_node(hull, _mat(Color("#8a5a2b"), false, false, 0.8), Vector3.ZERO, raft_vis)
		var bal := SphereMesh.new()
		bal.radius = 1.0
		bal.height = 2.0
		var bm: MeshInstance3D = _mesh_node(bal, _mat(accent_col, false, false, 0.5), Vector3(0.0, 2.4, 0.0), raft_vis)
		bm.scale = Vector3(1.7, 1.2, 2.6)
	for sx in [-1.0, 1.0]:
		var disc := CylinderMesh.new()
		disc.top_radius = 0.9
		disc.bottom_radius = 0.9
		disc.height = 0.06
		var pn: MeshInstance3D = _mesh_node(disc, _mat(Color(1.0, 1.0, 1.0, 0.35), true), Vector3(float(sx) * 2.0, 0.2, 0.2), raft_vis)
		pn.rotation.x = PI * 0.5
		prop_nodes.append(pn)
	var mast := CylinderMesh.new()
	mast.top_radius = 0.07
	mast.bottom_radius = 0.07
	mast.height = 3.4
	_mesh_node(mast, _mat(Color("#5a3a1a"), false, false, 0.9), Vector3(0.0, 2.4, 0.4), raft_vis)
	sail_pivot = Node3D.new()
	sail_pivot.position = Vector3(0.0, 2.5, 0.4)
	raft_vis.add_child(sail_pivot)
	var sail := BoxMesh.new()
	sail.size = Vector3(0.06, 1.8, 1.8)
	var sail_mat: StandardMaterial3D = _mat(Color("#ffe9a8"), false, false, 0.6)
	sail_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_mesh_node(sail, sail_mat, Vector3(0.0, 0.0, 0.9), sail_pivot)
	rider1 = _make_model("anim_hero_adventurer", 1.7, false, 0.0)
	if rider1 == null:
		rider1 = Node3D.new()
		var cap := CapsuleMesh.new()
		cap.radius = 0.35
		cap.height = 1.4
		_mesh_node(cap, _mat(Color("#3b82f6")), Vector3(0.0, 0.7, 0.0), rider1)
	rider1.position = Vector3(0.0, 0.5, -1.0)
	raft_vis.add_child(rider1)
	rider2 = _make_model("anim_hero_racer", 1.7, false, PI)
	if rider2 == null:
		rider2 = Node3D.new()
		var cap2 := CapsuleMesh.new()
		cap2.radius = 0.35
		cap2.height = 1.4
		_mesh_node(cap2, _mat(Color("#ef4444")), Vector3(0.0, 0.7, 0.0), rider2)
	rider2.position = Vector3(0.0, 0.5, 1.3)
	raft_vis.add_child(rider2)
	_play_anim(rider1, "idle")
	_play_anim(rider2, "idle")

func _build_scenery() -> void:
	for i in range(9):
		var side: float = 1.0 if i % 2 == 0 else -1.0
		var holder := Node3D.new()
		var model: Node3D = _make_model("prop_hot_air_balloon", 15.0 * (1.0 + float(i % 3) * 0.25), false, 0.0, PI * 0.5)
		if model != null:
			holder.add_child(model)
		else:
			var sph := SphereMesh.new()
			sph.radius = 5.0
			sph.height = 10.0
			var col: Color = Color("#ef4444") if i % 2 == 1 else Color("#facc15")
			_mesh_node(sph, _mat(col), Vector3(0.0, 8.0, 0.0), holder)
			var bk := BoxMesh.new()
			bk.size = Vector3(2.0, 1.4, 2.0)
			_mesh_node(bk, _mat(Color("#8a5a2b")), Vector3(0.0, 1.0, 0.0), holder)
		var base: Vector3 = Vector3(side * float(70 + (i * 13) % 60), float(26 + (i % 4) * 9), -40.0 - float(i) * 62.0)
		holder.position = base
		add_child(holder)
		balloon_nodes.append({"node": holder, "base": base, "ph": float(i) * 1.3})
	# additive starburst + shockwave pool
	for _i in range(16):
		var fl := SphereMesh.new()
		fl.radius = 1.0
		fl.height = 2.0
		var fmat: StandardMaterial3D = _mat(Color(1.0, 1.0, 1.0, 0.0), true, true)
		var fnode: MeshInstance3D = _mesh_node(fl, fmat, Vector3.ZERO, self)
		fnode.visible = false
		var tr := TorusMesh.new()
		tr.inner_radius = 0.84
		tr.outer_radius = 1.0
		var rmat: StandardMaterial3D = _mat(Color(1.0, 1.0, 1.0, 0.0), true, true)
		var rnode: MeshInstance3D = _mesh_node(tr, rmat, Vector3.ZERO, self)
		rnode.visible = false
		fx_pool.append({"flash": fnode, "ring": rnode, "fmat": fmat, "rmat": rmat, "life": 0.0, "size": 1.0, "col": Color.WHITE})
	# wind streaks + hook line
	streak_mesh = ImmediateMesh.new()
	var smi := MeshInstance3D.new()
	smi.mesh = streak_mesh
	smi.material_override = _mat(Color(1.0, 1.0, 1.0, 0.45), true, true)
	smi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(smi)
	rng_seed = 99
	for _i in range(120):
		streak_seeds.append([(_rnd() - 0.5) * 120.0, hover + (_rnd() - 0.5) * 28.0, -_rnd() * 120.0, 0])
	hook_mesh = ImmediateMesh.new()
	var hmi := MeshInstance3D.new()
	hmi.mesh = hook_mesh
	hmi.material_override = _mat(Color(1.0, 0.95, 0.66, 0.9), true)
	hmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(hmi)
	if has_node("StageRoot"):
		stage_root = get_node("StageRoot") as Node3D
	else:
		stage_root = Node3D.new()
		stage_root.name = "StageRoot"
		add_child(stage_root)

func _clear_stage_visuals() -> void:
	if stage_root == null:
		return
	for ch in stage_root.get_children():
		stage_root.remove_child(ch)
		ch.free()
	ring_vis = []
	coin_vis = []
	mill_vis = []

func _island_under(x: float, z: float, top_y: float, size: float) -> void:
	var holder := Node3D.new()
	var model: Node3D = _make_model("plat_floating_island", size, false, 0.0)
	if model != null:
		holder.add_child(model)
	else:
		var cone := CylinderMesh.new()
		cone.top_radius = size * 0.5
		cone.bottom_radius = 0.2
		cone.height = size * 0.6
		_mesh_node(cone, _mat(Color("#7a6a55")), Vector3(0.0, size * 0.3, 0.0), holder)
		var cap := CylinderMesh.new()
		cap.top_radius = size * 0.5
		cap.bottom_radius = size * 0.5
		cap.height = 0.5
		_mesh_node(cap, _mat(ground_col), Vector3(0.0, size * 0.6, 0.0), holder)
	holder.position = Vector3(x, top_y - size, z)
	stage_root.add_child(holder)

func _build_stage_visuals() -> void:
	_clear_stage_visuals()
	for i in range(rings.size()):
		var rg: Dictionary = rings[i]
		var holder := Node3D.new()
		holder.position = Vector3(float(rg["x"]), float(rg["y"]), float(rg["z"]))
		holder.rotation.y = atan2(float(rg["nx"]), float(rg["nz"]))
		var m1: StandardMaterial3D = _mat(Color(0.4, 0.88, 1.0, 0.8), true, true)
		m1.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
		var m2: StandardMaterial3D = _mat(Color(0.4, 0.88, 1.0, 0.16), true, true)
		var m3: StandardMaterial3D = _mat(Color(0.4, 0.88, 1.0, 0.06), true, true)
		m3.cull_mode = BaseMaterial3D.CULL_DISABLED
		var t1 := TorusMesh.new()
		t1.inner_radius = rg_rad - 0.5
		t1.outer_radius = rg_rad + 0.5
		var n1: MeshInstance3D = _mesh_node(t1, m1, Vector3.ZERO, holder)
		n1.rotation.x = PI * 0.5
		var t2 := TorusMesh.new()
		t2.inner_radius = rg_rad - 1.3
		t2.outer_radius = rg_rad + 1.3
		var n2: MeshInstance3D = _mesh_node(t2, m2, Vector3.ZERO, holder)
		n2.rotation.x = PI * 0.5
		var dsk := CylinderMesh.new()
		dsk.top_radius = rg_rad
		dsk.bottom_radius = rg_rad
		dsk.height = 0.04
		var n3: MeshInstance3D = _mesh_node(dsk, m3, Vector3.ZERO, holder)
		n3.rotation.x = PI * 0.5
		stage_root.add_child(holder)
		ring_vis.append({"node": holder, "m1": m1, "m2": m2, "m3": m3, "fade": 1.0})
		var is_gate: bool = bool(rg["gate"])
		_island_under(float(rg["x"]), float(rg["z"]), float(rg["y"]) - rg_rad - 1.2, 15.0 if is_gate else 9.0)
		if is_gate:
			var arch: Node3D = _make_model("party_balloon_arch", rg_rad * 2.2, false, 0.0)
			if arch == null:
				arch = Node3D.new()
				var at := TorusMesh.new()
				at.inner_radius = rg_rad * 1.05 - 0.7
				at.outer_radius = rg_rad * 1.05 + 0.7
				var an: MeshInstance3D = _mesh_node(at, _mat(accent_col), Vector3(0.0, rg_rad, 0.0), arch)
				an.rotation.x = PI * 0.5
			arch.position = Vector3(float(rg["x"]), float(rg["y"]) - rg_rad - 1.1, float(rg["z"]))
			arch.rotation.y = atan2(float(rg["nx"]), float(rg["nz"]))
			stage_root.add_child(arch)
	for i in range(coins.size()):
		var holder2 := Node3D.new()
		var cm: Node3D = _make_model("plat_star_coin", 2.4, true, 0.0)
		if cm != null:
			holder2.add_child(cm)
		else:
			var cyl := CylinderMesh.new()
			cyl.top_radius = 0.8
			cyl.bottom_radius = 0.8
			cyl.height = 0.2
			var cn: MeshInstance3D = _mesh_node(cyl, _mat(Color("#facc15"), false, false, 0.3), Vector3.ZERO, holder2)
			cn.rotation.x = PI * 0.5
		stage_root.add_child(holder2)
		coin_vis.append(holder2)
	for i in range(mills.size()):
		var mm: Dictionary = mills[i]
		var top_y: float = hover - 3.1
		_island_under(float(mm["x"]), float(mm["z"]), top_y, 10.0)
		var wnode: Node3D = _make_model("anim_golf_windmill_spin", 6.2, false, 0.0)
		var wbody: Node3D = null
		if wnode == null:
			wnode = Node3D.new()
			var tw := CylinderMesh.new()
			tw.top_radius = 1.4
			tw.bottom_radius = 2.0
			tw.height = 5.0
			_mesh_node(tw, _mat(Color("#f3f4f6")), Vector3(0.0, 2.5, 0.0), wnode)
			var bl := BoxMesh.new()
			bl.size = Vector3(6.0, 0.5, 0.2)
			wbody = _mesh_node(bl, _mat(Color("#ef4444")), Vector3(0.0, 4.5, 1.3), wnode)
		else:
			_play_anim(wnode, "idle")
		wnode.position = Vector3(float(mm["x"]), top_y, float(mm["z"]))
		stage_root.add_child(wnode)
		mill_vis.append({"node": wnode, "blade": wbody, "bump_t": 0.0})
		# physical obstacle body (own layer so it never drags the raft; rules live in the sim)
		var cs := CylinderShape3D.new()
		cs.radius = wm_rad
		cs.height = 6.0
		var wb: CollisionObject3D = _make_body("static", cs, Vector3(float(mm["x"]), hover, float(mm["z"])))
		wb.collision_layer = 4
		wb.collision_mask = 0
		remove_child(wb)
		stage_root.add_child(wb)

# ---------------------------------------------------------------- VFX
func _burst(pos: Vector3, col: Color, size: float) -> void:
	if fx_pool.is_empty():
		return
	var e: Dictionary = fx_pool[fx_idx % fx_pool.size()]
	fx_idx += 1
	var fnode: MeshInstance3D = e["flash"]
	var rnode: MeshInstance3D = e["ring"]
	fnode.position = pos
	rnode.position = pos
	fnode.visible = true
	rnode.visible = true
	e["life"] = 0.7
	e["size"] = size
	e["col"] = col

func _update_fx(dt: float) -> void:
	for i in range(fx_pool.size()):
		var e: Dictionary = fx_pool[i]
		var life: float = float(e["life"])
		if life <= 0.0:
			continue
		life -= dt
		e["life"] = life
		var k: float = clampf(life / 0.7, 0.0, 1.0)
		var sz: float = float(e["size"])
		var col: Color = e["col"]
		var fnode: MeshInstance3D = e["flash"]
		var rnode: MeshInstance3D = e["ring"]
		var fm: StandardMaterial3D = e["fmat"]
		var rm: StandardMaterial3D = e["rmat"]
		fnode.scale = Vector3.ONE * sz * (1.6 - k * 0.8) * 0.16
		fm.albedo_color = Color(col.r, col.g, col.b, k * 0.55)
		rnode.scale = Vector3.ONE * sz * (0.4 + (1.0 - k) * 2.4)
		rm.albedo_color = Color(col.r, col.g, col.b, k * 0.8)
		if life <= 0.0:
			fnode.visible = false
			rnode.visible = false

func _update_streaks(dt: float) -> void:
	if streak_mesh == null:
		return
	var fx: float = -sin(ra_yaw)
	var fz: float = -cos(ra_yaw)
	var spd: float = maxf(8.0, ra_speed * (r_bmult if boost_t > 0.0 else 1.0))
	var wx: float = 0.0
	var wz: float = 0.0
	if g_st == "active":
		var wmag: float = 26.0 if g_kind == "storm" else 8.0
		wx = cos(ra_yaw) * float(g_side) * wmag
		wz = -sin(ra_yaw) * float(g_side) * wmag
	var slen: float = 1.2 + spd * 0.16
	streak_mesh.clear_surfaces()
	streak_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
	for i in range(streak_seeds.size()):
		var q: Array = streak_seeds[i]
		q[0] = float(q[0]) + wx * dt
		q[2] = float(q[2]) + wz * dt
		var dx: float = float(q[0]) - ra_x
		var dz: float = float(q[2]) - ra_z
		if absf(dx) > 70.0 or absf(dz) > 70.0 or int(q[3]) == 0:
			var a: float = (_rnd() - 0.5) * 2.2
			var d: float = 20.0 + _rnd() * 55.0
			q[0] = ra_x + fx * d * cos(a) - fz * d * sin(a)
			q[2] = ra_z + fz * d * cos(a) + fx * d * sin(a)
			q[1] = hover + (_rnd() - 0.5) * 28.0
			q[3] = 1
		var p0 := Vector3(float(q[0]), float(q[1]), float(q[2]))
		streak_mesh.surface_add_vertex(p0)
		streak_mesh.surface_add_vertex(p0 - Vector3(fx * slen, 0.0, fz * slen))
	streak_mesh.surface_end()

func _update_hook_lines() -> void:
	if hook_mesh == null:
		return
	hook_mesh.clear_surfaces()
	var n: int = 0
	var started: bool = false
	for i in range(coins.size()):
		var c: Dictionary = coins[i]
		if bool(c["reel"]) and not bool(c["got"]) and n < 6:
			if not started:
				hook_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
				started = true
			hook_mesh.surface_add_vertex(Vector3(ra_x, hover - 0.5, ra_z))
			hook_mesh.surface_add_vertex(Vector3(float(c["x"]), float(c["y"]), float(c["z"])))
			n += 1
	if started:
		hook_mesh.surface_end()

# ---------------------------------------------------------------- events
func _handle_events() -> void:
	var evs: Array = events.duplicate()
	events.clear()
	for i in range(evs.size()):
		var e: Dictionary = evs[i]
		var t: String = String(e["type"])
		var rpos: Vector3 = Vector3(ra_x, hover, ra_z)
		if dbg and (t == "clear" or t == "win" or t == "lose" or t == "bump" or t == "miss"):
			print("CGC event ", t, " t=%.1f stage=%d score=%d left=%.1f" % [ui_t, stage + 1, score, time_left])
		if t == "stage":
			_build_stage_visuals()
			if int(e["stage"]) == 0 and not bool(e["retry"]):
				_voice("guide_coop_join")
			else:
				_voice("race_go")
		elif t == "go":
			_sfx("boost")
		elif t == "ring":
			var gate: bool = bool(e["gate"])
			_burst(Vector3(float(e["x"]), float(e["y"]), float(e["z"])), Color("#facc15") if gate else Color("#7df9ff"), 16.0 if gate else 11.0)
			_sfx("ring")
			cam_shake = 0.25
			if ring_idx == rings.size() - 1:
				_voice("race_final_lap")
		elif t == "combo":
			_burst(rpos + Vector3(0.0, 2.0, 0.0), Color("#ff9bf0"), 14.0)
			_voice("guide_celebrate")
		elif t == "miss":
			_sfx("miss")
		elif t == "coin":
			_burst(Vector3(float(e["x"]), float(e["y"]), float(e["z"])), Color("#fde047"), 5.0)
			_sfx("coin")
		elif t == "hook":
			_sfx("hook")
			if int(e["n"]) >= 3:
				_voice("guide_fetch")
		elif t == "multihook":
			_burst(rpos + Vector3(0.0, 1.0, 0.0), Color("#fde047"), 12.0)
		elif t == "boost":
			_sfx("boost")
			_voice("race_boost")
			cam_shake = 0.2
		elif t == "bump":
			_burst(rpos, Color("#ff6b6b"), 9.0)
			_sfx("bump")
			cam_shake = 0.7
			_voice("race_bump")
			var bi: int = int(e["idx"])
			if bi < mill_vis.size():
				var mv: Dictionary = mill_vis[bi]
				mv["bump_t"] = 0.9
				_play_anim(mv["node"] as Node, "activate")
		elif t == "gustwarn":
			_sfx("gust")
		elif t == "catch" or t == "dodge":
			_burst(rpos + Vector3(0.0, 2.5, 0.0), Color("#9be8ff"), 12.0)
			_sfx("catch")
		elif t == "clear":
			_sfx("win")
			_voice("guide_celebrate")
		elif t == "win":
			_sfx("win")
			_burst(rpos + Vector3(0.0, 2.0, 0.0), Color("#facc15"), 20.0)
			_voice("guide_party_win", true)
		elif t == "lose":
			_sfx("lose")
			_voice("race_win_ai", true)

# ---------------------------------------------------------------- HUD
func _side_name(sd: int) -> String:
	return "RIGHT" if sd > 0 else "LEFT"

func _trim_bar(t: float) -> String:
	var pos: int = roundi((t + 1.0) * 5.0)
	var s: String = "["
	for i in range(11):
		if i == pos:
			s += "#"
		elif i == 5:
			s += "|"
		else:
			s += "-"
	return s + "]"

func _make_label(anchor_l: float, anchor_t: float, anchor_r: float, anchor_b: float, off: Vector4, size_px: int, align: int) -> Label:
	var lb := Label.new()
	lb.anchor_left = anchor_l
	lb.anchor_top = anchor_t
	lb.anchor_right = anchor_r
	lb.anchor_bottom = anchor_b
	lb.offset_left = off.x
	lb.offset_top = off.y
	lb.offset_right = off.z
	lb.offset_bottom = off.w
	lb.horizontal_alignment = align as HorizontalAlignment
	lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lb.add_theme_font_size_override("font_size", size_px)
	lb.add_theme_color_override("font_outline_color", Color(0.0, 0.05, 0.12, 1.0))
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
	lbl_tl = _make_label(0.0, 0.0, 0.0, 0.0, Vector4(12.0, 10.0, 230.0, 90.0), 15, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _make_label(1.0, 0.0, 1.0, 0.0, Vector4(-240.0, 10.0, -12.0, 90.0), 20, HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _make_label(0.5, 0.0, 0.5, 0.0, Vector4(-330.0, 10.0, 330.0, 90.0), 18, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _make_label(0.0, 1.0, 0.0, 1.0, Vector4(12.0, -112.0, 420.0, -10.0), 16, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_banner = _make_label(0.5, 0.0, 0.5, 0.0, Vector4(-380.0, 130.0, 380.0, 330.0), 40, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_banner.add_theme_color_override("font_color", Color("#fde047"))
	for lb in [lbl_tl, lbl_score, lbl_hint, lbl_sub, lbl_banner]:
		layer.add_child(lb)

func _update_hud() -> void:
	if lbl_tl == null:
		return
	var st: Dictionary = stages[stage]
	var n_rings: int = int(st.get("rings", 7))
	var mult: float = minf(rg_cmax, 1.0 + rg_cstep * float(maxi(0, combo - 1)))
	var ring_txt: String = "FINISH GATE!" if ring_idx >= n_rings else "Ring " + str(ring_idx) + "/" + str(n_rings)
	lbl_tl.text = "WIND RIDERS\nStage " + str(stage + 1) + "/" + str(stages.size()) + "\n" + String(st.get("name", "")) + "\n" + ring_txt
	lbl_score.text = "SCORE " + str(score) + "\nCOMBO x" + str(combo) + " (" + ("%.2f" % mult) + "x)"
	var boost_txt: String = "ready" if boost_cd <= 0.0 else ("%.1f" % boost_cd) + "s"
	var hook_txt: String = "ready" if hook_cd_t <= 0.0 else ("%.1f" % hook_cd_t) + "s"
	var ai_txt: String = "AI buddy: OFF"
	if ai_on:
		ai_txt = "AI buddy: ON (" + ("P1 pilot" if ai_role == "p1" else "P2 crew") + ")"
	lbl_sub.text = "TIME " + ("%.1f" % time_left) + "s  COINS " + str(coins_got) + "/" + str(coins_total) + "\nSAIL " + _trim_bar(trim) + "\nBOOST " + boost_txt + "  HOOK " + hook_txt + "\n" + ai_txt + " [Tab]"
	var hint: String = "P1: W/S thrust, A/D yaw, Space boost  |  P2: Left/Right sail, Up/Down furl, Enter grapple"
	if phase == "play":
		if g_st == "warn":
			if g_kind == "jet":
				hint = "JETSTREAM from the " + _side_name(-g_side) + "! Trim the sail " + _side_name(g_side) + " to catch it"
			else:
				hint = "STORM GUST pushing " + _side_name(g_side) + "! Furl the sail to the middle"
		elif g_st == "active":
			if g_kind == "jet":
				hint = "Riding the jetstream!" if g_caught else "Trim the sail " + _side_name(g_side) + " to catch the jet!"
			else:
				hint = "Storm gust! Keep the sail furled"
	lbl_hint.text = hint
	var b: String = ""
	if phase == "intro":
		b = "STAGE " + str(stage + 1) + ": " + String(st.get("name", "")) + "\nGet ready!"
	elif phase == "clear":
		b = "STAGE CLEAR!\nBonus +" + str(stage_bonus)
	elif phase == "lost":
		b = "TIME UP - raft grounded!\nSpace / Enter: retry stage   R: restart run"
	elif phase == "won":
		b = "ALL SKIES CLEARED!\nFinal score " + str(score) + " - Space / Enter: fly again"
	lbl_banner.text = b
	lbl_banner.visible = b != ""

# ---------------------------------------------------------------- lifecycle
func _ready() -> void:
	dbg = OS.has_environment("CGC_DEBUG")
	headless = DisplayServer.get_name() == "headless"
	ai_both = OS.has_environment("CGC_AI_BOTH")
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		var root_d: Dictionary = parsed
		var p_var: Variant = root_d.get("params", {})
		if typeof(p_var) == TYPE_DICTIONARY:
			P = p_var
		var th_var: Variant = root_d.get("theme", {})
		if typeof(th_var) == TYPE_DICTIONARY:
			TH = th_var
	var st_var: Variant = P.get("stages", [])
	if typeof(st_var) == TYPE_ARRAY:
		stages = st_var
	if stages.is_empty():
		stages = [{"name": "Open Sky", "rings": 6, "spacing": 38.0, "amp": 14.0, "freq": 0.9, "phase": 0.0, "time": 14.0, "gustEvery": 7.0, "stormEvery": 3, "gustMult": 0.8, "windmills": [], "wmOff": 2.0, "coinsPerSeg": 2}]
	sky_col = Color(String(TH.get("sky", "#0ea5e9")))
	ground_col = Color(String(TH.get("ground", "#15803d")))
	accent_col = Color(String(TH.get("accent", "#facc15")))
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
	_build_raft()
	_build_scenery()
	_build_hud()
	_reset_game()
	_handle_events()
	if dbg:
		var loaded: int = 0
		for k in templates.keys():
			if templates[k] != null:
				loaded += 1
		print("CGC ready stages=", stages.size(), " rings=", rings.size(), " coins=", coins.size(), " glb_loaded=", loaded)

func _physics_process(delta: float) -> void:
	ui_t += delta
	var inp: Dictionary = _read_inputs()
	var a: Dictionary = {"yaw": inp["yaw"], "thrust": inp["thrust"], "boost": inp["boost"]}
	var b: Dictionary = {"trim": inp["trim"], "center": inp["center"], "hook": inp["hook"]}
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab:
		ai_on = not ai_on
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r:
		_reset_game()
	prev_r = r_now
	ai_role = "p1" if (ever_p2 and not ever_p1 and ui_t > 3.0) else "p2"
	ai_acting = "none"
	if ai_on:
		if ai_both:
			a = _ai_pilot()
			b = _ai_crew()
			ai_acting = "both"
		elif ai_role == "p2" and ui_t - last_p2 > ai_idle2:
			b = _ai_crew()
			ai_acting = "p2"
		elif ai_role == "p1" and ui_t - last_p1 > ai_idle1:
			a = _ai_pilot()
			ai_acting = "p1"
	_sim_step(delta, a, b)
	_handle_events()
	# the raft is a CharacterBody3D that flies (no gravity); sim position is the target
	var target: Vector3 = Vector3(ra_x, raft.global_position.y, ra_z)
	var dd: float = maxf(delta, 0.0001)
	raft.velocity = (target - raft.global_position) / dd
	raft.move_and_slide()
	raft.global_position.y = hover + sin(ui_t * 2.4) * 0.35
	if dbg:
		dbg_tick += 1
		if dbg_tick % 120 == 0:
			print("CGC t=%.1f phase=%s stage=%d ring=%d score=%d time=%.1f pos=(%.1f,%.1f) coins=%d/%d combo=%d" % [ui_t, phase, stage + 1, ring_idx, score, time_left, ra_x, ra_z, coins_got, coins_total, combo])

func _process(delta: float) -> void:
	vis_time += delta
	if raft == null or cam == null:
		return
	raft.rotation.y = ra_yaw
	var steer: float = (1.0 if Input.is_key_pressed(KEY_A) else 0.0) - (1.0 if Input.is_key_pressed(KEY_D) else 0.0)
	var storm_lean: float = 0.0
	if g_st == "active" and g_kind == "storm":
		storm_lean = -float(g_side) * 0.25
	raft_vis.rotation.z = lerpf(raft_vis.rotation.z, -steer * 0.35 + storm_lean, minf(1.0, delta * 5.0))
	raft_vis.rotation.x = lerpf(raft_vis.rotation.x, -0.08 if ra_speed > 14.0 else 0.0, minf(1.0, delta * 3.0))
	if sail_pivot != null:
		sail_pivot.rotation.y = lerpf(sail_pivot.rotation.y, -trim * 1.15, minf(1.0, delta * 8.0))
	for i in range(prop_nodes.size()):
		var pn: Node3D = prop_nodes[i]
		pn.rotation.y += delta * (14.0 + ra_speed)
	_play_anim(rider1, "run" if boost_t > 0.0 else "idle")
	_play_anim(rider2, "jump" if hook_cd_t > hk_cd - 0.6 else "idle")
	for i in range(ring_vis.size()):
		var v: Dictionary = ring_vis[i]
		var rg: Dictionary = rings[i]
		var is_next: bool = i == ring_idx
		var passed: bool = i < ring_idx
		var fade: float = float(v["fade"])
		if passed:
			fade = maxf(0.0, fade - delta * 2.4)
			v["fade"] = fade
		var node: Node3D = v["node"]
		node.visible = fade > 0.01
		var pulse: float = 1.0 + (sin(vis_time * 6.0) * 0.04 if is_next else 0.0)
		node.scale = Vector3.ONE * pulse * ((1.0 + (1.0 - fade) * 0.25) if passed else 1.0)
		var col: Color = Color("#66e0ff")
		if bool(rg["gate"]):
			col = Color("#facc15")
		elif is_next:
			col = Color("#fff27a")
		var fk: float = fade if passed else 1.0
		var m1: StandardMaterial3D = v["m1"]
		var m2: StandardMaterial3D = v["m2"]
		var m3: StandardMaterial3D = v["m3"]
		m1.albedo_color = Color(col.r, col.g, col.b, (1.0 if is_next else 0.5) * fk)
		m2.albedo_color = Color(col.r, col.g, col.b, (0.3 if is_next else 0.1) * fk)
		m3.albedo_color = Color(col.r, col.g, col.b, (0.12 if is_next else 0.03) * fk)
	for i in range(coin_vis.size()):
		var c: Dictionary = coins[i]
		var cv: Node3D = coin_vis[i]
		cv.visible = not bool(c["got"])
		if not bool(c["got"]):
			cv.position = Vector3(float(c["x"]), float(c["y"]) + sin(vis_time * 3.0 + float(i)) * 0.3, float(c["z"]))
			cv.rotation.y = vis_time * 2.6 + float(i)
	for i in range(mill_vis.size()):
		var mv: Dictionary = mill_vis[i]
		var bt: float = float(mv["bump_t"])
		if bt > 0.0:
			bt -= delta
			mv["bump_t"] = bt
			if bt <= 0.0:
				_play_anim(mv["node"] as Node, "idle")
		var blade: Node3D = mv["blade"] as Node3D
		if blade != null:
			blade.rotation.z += delta * 3.0
	for i in range(balloon_nodes.size()):
		var bn: Dictionary = balloon_nodes[i]
		var base: Vector3 = bn["base"]
		var ph: float = float(bn["ph"])
		var bnode: Node3D = bn["node"]
		bnode.position = Vector3(base.x + sin(vis_time * 0.2 + ph) * 6.0, base.y + sin(vis_time * 0.5 + ph) * 2.5, base.z)
	var fwd: Vector3 = Vector3(-sin(ra_yaw), 0.0, -cos(ra_yaw))
	var back: float = 12.0 + ra_speed * 0.08 + (3.0 if boost_t > 0.0 else 0.0)
	var want_pos: Vector3 = Vector3(ra_x - fwd.x * back, hover + 5.5 + ra_speed * 0.03, ra_z - fwd.z * back)
	cam.position = cam.position.lerp(want_pos, 1.0 - exp(-4.5 * delta))
	cam_shake = maxf(0.0, cam_shake - delta * 1.6)
	var look_at_p: Vector3 = Vector3(ra_x + fwd.x * 14.0, hover + 0.5, ra_z + fwd.z * 14.0)
	var shake_v: Vector3 = Vector3(sin(vis_time * 83.0), sin(vis_time * 71.0), sin(vis_time * 59.0)) * cam_shake * 0.5
	cam.look_at(look_at_p + shake_v, Vector3.UP)
	var want_fov: float = 62.0 + minf(10.0, ra_speed * 0.2) + (6.0 if boost_t > 0.0 else 0.0)
	cam.fov = lerpf(cam.fov, want_fov, minf(1.0, delta * 4.0))
	if key_light != null:
		key_light.position = Vector3(ra_x, 60.0, ra_z)
	_update_fx(delta)
	_update_streaks(delta)
	_update_hook_lines()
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
	fx_pool.clear()
	ring_vis.clear()
	coin_vis.clear()
	mill_vis.clear()
	balloon_nodes.clear()
	prop_nodes.clear()
	streak_seeds.clear()
	streak_mesh = null
	hook_mesh = null
	events.clear()
	rings.clear()
	coins.clear()
	mills.clear()
	mats.clear()
	raft = null
	cam = null
