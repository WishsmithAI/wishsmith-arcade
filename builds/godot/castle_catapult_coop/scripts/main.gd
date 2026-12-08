# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# Bouncy Castle Siege - Godot target. P1 aims and charges the plush catapult, P2 slides a spring shield to bank shots.
# Same fixed-step (1/120 s) rules and params as the web build (params are shared through the recipe).
extends Node3D

const PARAMS_JSON: String = '{"gravity":15,"groundY":0,"ballR":0.32,"diceR":0.42,"vMin":7,"vMax":22,"diceSpeedMul":0.94,"angMin":8,"angMax":80,"angStart":45,"angRate":38,"chargeRate":1.05,"minPower":0.1,"previewPower":0.62,"reload":0.75,"armLen":1.1,"catY":1.25,"catX0":-12.5,"catXMin":-13.2,"catXMax":-9,"catSpeed":4.5,"ballGroundE":0.42,"diceGroundE":0.6,"groundFric":0.86,"maxGroundBounces":3,"settleVy":1.1,"wallE":0.5,"wallDiceE":0.72,"bumperE":1.1,"bumperMinV":9,"backWallX":14.2,"castleX":9.8,"maxAge":14,"shieldY":1.15,"shieldHalf":1.55,"shieldThick":0.24,"shieldMinX":-9,"shieldSpeed":8,"shieldAccel":45,"maxTilt":38,"tiltSpeed":1.8,"shieldE":0.88,"kickE":1.3,"kickMinV":11,"kickTime":0.24,"kickCd":0.6,"targetR":0.62,"pointsTarget":100,"pointsTrophy":300,"diceMul":2,"bankBonus":40,"assistBonus":75,"ammoBonus":50,"comboWindow":5,"comboMax":5,"clearPause":2.8,"introTime":2.2,"humanIdle":4,"aiDecideAt":3.5,"aiAngErr":3,"aiPowErr":0.04,"hintEvery":7,"goldColor":"#fbbf24","levels":[{"name":"Meadow Gate","ammo":9,"shieldX0":-3,"shieldMaxX":6,"targets":[[8.4,1.1],[10.6,2.9],[12.6,1.1],[10.8,5.3,1]],"walls":[],"bumpers":[]},{"name":"Tower Wall","ammo":10,"shieldX0":-3,"shieldMaxX":3,"targets":[[8.2,1.1],[10,2.6],[12.4,1.1],[10.2,4.7],[12.2,5.6,1]],"walls":[[4,5.2,0,3.6]],"bumpers":[[1,4.4,0.6]]},{"name":"Royal Keep","ammo":11,"shieldX0":-4,"shieldMaxX":0,"targets":[[8,1.1],[10.2,1.1],[12.4,2.4],[8.8,3.6],[11,4.4],[9,6.2],[12.2,6.3,1]],"walls":[[1.2,2.4,0,2.8],[6,7.2,0,4.4]],"bumpers":[[3.8,4.2,0.6],[10,7.6,0.6]]}],"hints":["Angle and power: 45 degrees flies farthest!","Steeper angle = higher arc. Lower angle = flatter, faster shot.","Double the launch speed and the shot flies four times as far!","Bounce rule: a ball leaves a surface at the same angle it arrived.","P2: tilt the spring shield to aim the bounce, then kick for extra spring!","Dice blocks bounce livelier and score double. Bank them off walls and bumpers!","Hit targets quickly to build a combo multiplier."],"theme_sky":"#8fd3ff","theme_ground":"#7ccf6a","theme_accent":"#7c3aed"}'
const GAME_ID: String = 'castle_catapult_coop'
const STEP: float = 1.0 / 120.0
const DEG: float = PI / 180.0

class Proj extends RefCounted:
	var id: int = 0; var x: float = 0.0; var y: float = 0.0; var vx: float = 0.0; var vy: float = 0.0; var kind: int = 0; var age: float = 0.0
	var gb: int = 0; var banks: int = 0; var hits: int = 0; var shield: bool = false; var alive: bool = true; var sx: float = 0.0

class Tgt extends RefCounted:
	var x: float = 0.0; var y: float = 0.0; var r: float = 0.6; var trophy: bool = false; var down: bool = false; var pop: float = 0.0
	var node: Node3D = null

class Bump extends RefCounted:
	var x: float = 0.0; var y: float = 0.0; var r: float = 0.6; var pop: float = 0.0; var node: Node3D = null

class Wall extends RefCounted:
	var x0: float = 0.0; var x1: float = 0.0; var y0: float = 0.0; var y1: float = 0.0

class Pv extends RefCounted:
	var no_shield: bool = false; var measure: bool = false; var hit: Dictionary = {}; var nh: float = 0.0; var min_d: float = 1e9
	var pts: PackedFloat32Array = PackedFloat32Array(); var has_sh: bool = false; var sh_x: float = 0.0; var sh_tilt: float = 0.0; var gb0: int = 99
	var end: Proj = null

var P: Dictionary = {}
# ---- cached params ----
var k_g: float = 15.0; var k_ball_r: float = 0.32; var k_dice_r: float = 0.42; var k_ball_ge: float = 0.42; var k_dice_ge: float = 0.6
var k_gfric: float = 0.86; var k_max_gb: int = 3; var k_settle: float = 1.1; var k_wall_e: float = 0.5; var k_wall_de: float = 0.72
var k_bump_e: float = 1.1; var k_bump_minv: float = 9.0; var k_sh_y: float = 1.15; var k_sh_half: float = 1.55; var k_sh_thick: float = 0.24
var k_max_tilt: float = 38.0; var k_sh_e: float = 0.88; var k_kick_e: float = 1.3; var k_kick_minv: float = 11.0; var k_max_age: float = 14.0
# ---- sim state ----
var phase: String = "intro"; var sim_time: float = 0.0; var intro_t: float = 0.0; var level_i: int = 0; var level_d: Dictionary = {}
var score: int = 0; var combo: int = 0; var combo_t: float = -99.0; var max_combo: int = 0; var ammo: int = 0; var shots: int = 0
var clear_t: float = 0.0; var end_t: float = 0.0; var targets: Array = []; var walls: Array = []; var bumpers: Array = []; var projs: Array = []
var planned: Dictionary = {}; var events: Array = []; var pid: int = 1; var rng_seed: int = 20241; var shot_ang: float = 45.0
var shot_pow: float = 0.5; var last_id: int = 0; var last_ang: float = 0.0; var last_pow: float = 0.0; var last_range: float = 0.0
var c_x: float = -12.5; var c_ang: float = 45.0; var c_power: float = 0.0; var c_dir: float = 1.0; var c_charging: bool = false; var c_cd: float = 0.4
var c_kind: int = 0; var c_last_power: float = 0.62; var c_recoil: float = 0.0; var sh_x: float = -3.0; var sh_vx: float = 0.0
var sh_tilt: float = 0.25; var sh_kick: float = 0.0; var sh_kcd: float = 0.0
# ---- input / ai ----
var clock: float = 0.0; var ai_on: bool = true; var ai_auto: bool = true; var seen1: bool = false; var seen2: bool = false; var last1: float = -99.0
var last2: float = -99.0; var prev_enter: bool = false; var prev_tab: bool = false; var prev_r: bool = false; var prev_restart: bool = false
var kick_q: bool = false; var in_a: Dictionary = {"mx": 0.0, "ang": 0.0, "charge": false}
var in_b: Dictionary = {"mx": 0.0, "tilt": 0.0, "kick": false}; var plan_ready: bool = false; var plan_ang: float = 45.0; var plan_pow: float = 0.6
var plan_busy: bool = false; var plan_scan: float = 0.0; var plan_best: float = -1e9; var plan_b_ang: float = 45.0; var plan_b_pow: float = 0.6
var level_show_until: float = 3.0; var last_hint_until: float = 0.0; var seen_last_id: int = 0
# ---- nodes ----
var built: bool = false; var headless: bool = false; var cam: Camera3D = null; var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null; var cat_root: Node3D = null; var arm_node: Node3D = null; var knight_fb: Node3D = null
var knight_glb: Node3D = null; var knight_ap: AnimationPlayer = null; var knight_cur: String = ""; var cannon_root: Node3D = null
var meter_fill: MeshInstance3D = null; var plank: Node3D = null; var spring_root: Node3D = null; var spring_fb: Node3D = null
var griffin_root: Node3D = null; var griffin_fb: Node3D = null; var castle_fb: Node3D = null; var level_root: Node3D = null
var proj_nodes: Array = []; var arc_dots: Array = []; var fx: Array = []; var star_tex: GradientTexture2D = null; var hud_tl: Label = null
var score_lbl: Label = null; var hint_lbl: Label = null; var sub_lbl: Label = null; var banner_lbl: Label = null; var hud_vs: Vector2 = Vector2.ZERO
var sfx: Node = null; var voice_player: AudioStreamPlayer = null; var voice_cache: Dictionary = {}; var sfx_idle: float = 0.0
var gltf_refs: Array = []; var templates: Dictionary = {}; var tried: Dictionary = {}

func pf(k: String) -> float:
	return float(P.get(k, 0.0))

func _cache_params() -> void:
	k_g = pf("gravity"); k_ball_r = pf("ballR"); k_dice_r = pf("diceR"); k_ball_ge = pf("ballGroundE"); k_dice_ge = pf("diceGroundE")
	k_gfric = pf("groundFric"); k_max_gb = int(pf("maxGroundBounces")); k_settle = pf("settleVy"); k_wall_e = pf("wallE"); k_wall_de = pf("wallDiceE")
	k_bump_e = pf("bumperE"); k_bump_minv = pf("bumperMinV"); k_sh_y = pf("shieldY"); k_sh_half = pf("shieldHalf"); k_sh_thick = pf("shieldThick")
	k_max_tilt = pf("maxTilt"); k_sh_e = pf("shieldE"); k_kick_e = pf("kickE"); k_kick_minv = pf("kickMinV"); k_max_age = pf("maxAge")

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		P = parsed
	_cache_params(); sim_reset(); _build_env(); _build_world(); _build_actors(); _build_projectiles(); _build_level(); _build_hud(); _init_audio()
	_tag_tree(self); built = true; _layout_hud(); _voice("guide_coop_join")

# ====================================================================== sim (mirrors the web build)
func rnd() -> float:
	rng_seed = (rng_seed * 1664525 + 1013904223) & 0xFFFFFFFF
	return float(rng_seed) / 4294967296.0

func _ev(t: String, o: Dictionary) -> void:
	o["t"] = t; events.append(o)

func sim_reset() -> void:
	score = 0; combo = 0; combo_t = -99.0; max_combo = 0; sim_time = 0.0; intro_t = 0.0; phase = "intro"; last_id = 0; end_t = 0.0; load_level(0)

func sim_start() -> void:
	if phase == "intro":
		phase = "play"; _ev("start", {})

func load_level(i: int) -> void:
	var lv: Array = P.get("levels", []); level_i = i; level_d = lv[i]; ammo = int(level_d.get("ammo", 8)); shots = 0; projs.clear(); clear_t = 0.0
	targets.clear()
	for t in level_d.get("targets", []):
		var ta: Array = t; var tg := Tgt.new(); tg.x = float(ta[0]); tg.y = float(ta[1]); tg.trophy = ta.size() > 2
		tg.r = pf("targetR") * (1.25 if tg.trophy else 1.0); targets.append(tg)
	walls.clear()
	for w in level_d.get("walls", []):
		var wa: Array = w; var wl := Wall.new(); wl.x0 = float(wa[0]); wl.x1 = float(wa[1]); wl.y0 = float(wa[2]); wl.y1 = float(wa[3]); walls.append(wl)
	var bw := Wall.new(); bw.x0 = pf("backWallX"); bw.x1 = pf("backWallX") + 1.2; bw.y0 = -1.0; bw.y1 = 12.0; walls.append(bw); bumpers.clear()
	for b in level_d.get("bumpers", []):
		var ba: Array = b; var bp := Bump.new(); bp.x = float(ba[0]); bp.y = float(ba[1]); bp.r = float(ba[2]); bumpers.append(bp)
	c_x = pf("catX0"); c_ang = pf("angStart"); c_power = 0.0; c_dir = 1.0; c_charging = false; c_cd = 0.4; c_kind = 0; c_last_power = pf("previewPower")
	c_recoil = 0.0; sh_x = float(level_d.get("shieldX0", -3.0)); sh_vx = 0.0; sh_tilt = 0.25; sh_kick = 0.0; sh_kcd = 0.0; planned.clear()
	plan_ready = false; plan_busy = false

func new_proj(x: float, y: float, vx: float, vy: float, kind: int) -> Proj:
	var p := Proj.new(); p.id = pid; pid += 1; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.kind = kind; p.sx = x
	return p

func _bounce(p: Proj, nx: float, ny: float, e: float, svx: float) -> bool:
	var rx: float = p.vx - svx; var ry: float = p.vy; var vn: float = rx * nx + ry * ny
	if vn < 0.0:
		rx -= (1.0 + e) * vn * nx; ry -= (1.0 + e) * vn * ny; p.vx = rx + svx; p.vy = ry
		return true
	return false

func step_proj(p: Proj, dt: float, pv: Pv) -> void:
	var r: float = k_dice_r if p.kind == 1 else k_ball_r; p.vy -= k_g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt
	if p.y - r < 0.0:
		p.y = r
		if p.vy < 0.0:
			p.vy = -p.vy * (k_dice_ge if p.kind == 1 else k_ball_ge); p.vx *= k_gfric; p.gb += 1
			if pv == null:
				if p.gb == 1:
					last_id = p.id; last_ang = shot_ang; last_pow = shot_pow; last_range = p.x - p.sx
				_ev("ground", {"x": p.x, "y": p.y})
			if p.gb >= k_max_gb or absf(p.vy) < k_settle:
				p.alive = false
	var nx: float = 0.0; var ny: float = 0.0; var dx: float = 0.0; var dy: float = 0.0; var d: float = 0.0
	for w in walls:
		var wl: Wall = w as Wall; var cx: float = clampf(p.x, wl.x0, wl.x1); var cy: float = clampf(p.y, wl.y0, wl.y1); dx = p.x - cx; dy = p.y - cy
		var d2: float = dx * dx + dy * dy
		if d2 < r * r:
			if d2 > 1e-8:
				d = sqrt(d2); nx = dx / d; ny = dy / d; p.x = cx + nx * r; p.y = cy + ny * r
			else:
				var m: float = minf(minf(p.x - wl.x0, wl.x1 - p.x), minf(p.y - wl.y0, wl.y1 - p.y))
				if m == p.x - wl.x0:
					nx = -1.0; ny = 0.0; p.x = wl.x0 - r
				elif m == wl.x1 - p.x:
					nx = 1.0; ny = 0.0; p.x = wl.x1 + r
				elif m == p.y - wl.y0:
					nx = 0.0; ny = -1.0; p.y = wl.y0 - r
				else:
					nx = 0.0; ny = 1.0; p.y = wl.y1 + r
			if _bounce(p, nx, ny, k_wall_de if p.kind == 1 else k_wall_e, 0.0):
				p.banks += 1
				if pv == null:
					_ev("wall", {"x": p.x, "y": p.y})
	for b in bumpers:
		var bp: Bump = b as Bump; dx = p.x - bp.x; dy = p.y - bp.y; d = sqrt(dx * dx + dy * dy)
		if d < r + bp.r and d > 1e-6:
			nx = dx / d; ny = dy / d; p.x = bp.x + nx * (r + bp.r); p.y = bp.y + ny * (r + bp.r)
			if _bounce(p, nx, ny, k_bump_e, 0.0):
				var sp: float = sqrt(p.vx * p.vx + p.vy * p.vy)
				if sp < k_bump_minv and sp > 1e-6:
					p.vx *= k_bump_minv / sp; p.vy *= k_bump_minv / sp
				p.banks += 1
				if pv == null:
					bp.pop = 0.3; _ev("bumper", {"x": p.x, "y": p.y})
	var use_shield: bool = not (pv != null and pv.no_shield)
	if use_shield:
		var sx: float = sh_x; var stilt: float = sh_tilt; var svx: float = sh_vx; var kicking: bool = sh_kick > 0.0
		if pv != null and pv.has_sh:
			sx = pv.sh_x; stilt = pv.sh_tilt; svx = 0.0; kicking = true
		var hh: float = k_sh_half; var a: float = -stilt * k_max_tilt * DEG; var tx: float = cos(a); var ty: float = sin(a); var ax: float = sx - tx * hh
		var ay: float = k_sh_y - ty * hh; var s: float = clampf((p.x - ax) * tx + (p.y - ay) * ty, 0.0, 2.0 * hh); var cx2: float = ax + tx * s
		var cy2: float = ay + ty * s; dx = p.x - cx2; dy = p.y - cy2; d = sqrt(dx * dx + dy * dy)
		if d < r + k_sh_thick * 0.5:
			if d > 1e-6:
				nx = dx / d; ny = dy / d
			else:
				nx = -ty; ny = tx
			p.x = cx2 + nx * (r + k_sh_thick * 0.5); p.y = cy2 + ny * (r + k_sh_thick * 0.5)
			if _bounce(p, nx, ny, k_kick_e if kicking else k_sh_e, svx):
				if kicking:
					var vo: float = p.vx * nx + p.vy * ny
					if vo < k_kick_minv:
						p.vx += (k_kick_minv - vo) * nx; p.vy += (k_kick_minv - vo) * ny
				p.banks += 1; p.shield = true
				if pv == null:
					_ev("spring" if kicking else "shield", {"x": p.x, "y": p.y})
	for i in range(targets.size()):
		var t: Tgt = targets[i] as Tgt
		if t.down:
			continue
		dx = p.x - t.x; dy = p.y - t.y; d = sqrt(dx * dx + dy * dy)
		if pv != null and pv.measure:
			if d < pv.min_d:
				pv.min_d = d
			if d < r + t.r and not pv.hit.has(i):
				pv.hit[i] = 1; pv.nh += 1.0
				if t.trophy:
					pv.nh += 0.5
		elif pv == null and d < r + t.r:
			_hit_target(p, t)
	if p.x < -18.0 or p.x > 19.0 or p.y > 45.0 or p.age > k_max_age:
		p.alive = false

func _hit_target(p: Proj, t: Tgt) -> void:
	t.down = true; t.pop = 1.0; p.hits += 1
	if sim_time - combo_t <= pf("comboWindow") and combo > 0:
		combo += 1
	else:
		combo = 1
	combo_t = sim_time; max_combo = maxi(max_combo, combo); var mult: float = minf(pf("comboMax"), 1.0 + 0.5 * float(combo - 1))
	var base: float = pf("pointsTrophy") if t.trophy else pf("pointsTarget")
	var pts: int = int(round(base * mult * (pf("diceMul") if p.kind == 1 else 1.0)))
	pts += int(pf("bankBonus")) * mini(p.banks, 3) + (int(pf("assistBonus")) if p.shield else 0); score += pts
	_ev("hit", {"x": t.x, "y": t.y, "pts": pts, "combo": combo, "trophy": t.trophy}); p.vx *= 0.8

func fire_shot(pw: float) -> void:
	var a: float = c_ang * DEG; var v: float = (pf("vMin") + (pf("vMax") - pf("vMin")) * pw) * (pf("diceSpeedMul") if c_kind == 1 else 1.0)
	var p: Proj = new_proj(c_x + cos(a) * pf("armLen"), pf("catY") + sin(a) * pf("armLen"), cos(a) * v, sin(a) * v, c_kind); shot_ang = c_ang
	shot_pow = pw; projs.append(p); ammo -= 1; shots += 1; c_last_power = pw; c_power = 0.0; c_dir = 1.0; c_charging = false; c_cd = pf("reload")
	c_recoil = 1.0; c_kind = shots % 2; _ev("fire", {"kind": p.kind})

func run_preview(p: Proj, pv: Pv, max_steps: int, dt: float, every: int) -> Pv:
	var i: int = 0
	while i < max_steps and p.alive:
		step_proj(p, dt, pv)
		if every > 0 and i % every == 0:
			pv.pts.append(p.x); pv.pts.append(p.y)
		if p.gb >= pv.gb0:
			break
		i += 1
	pv.end = p
	return pv

func preview(ang: float, pw: float, kind: int, pv: Pv, max_steps: int, every: int) -> Pv:
	var a: float = ang * DEG; var v: float = (pf("vMin") + (pf("vMax") - pf("vMin")) * pw) * (pf("diceSpeedMul") if kind == 1 else 1.0)
	var p: Proj = new_proj(c_x + cos(a) * pf("armLen"), pf("catY") + sin(a) * pf("armLen"), cos(a) * v, sin(a) * v, kind)
	return run_preview(p, pv, max_steps, 1.0 / 60.0, every)

# Buddy brain 1: scans one launch angle per physics frame so the brute-force search never hitches.
func plan_begin() -> void:
	plan_busy = true; plan_ready = false; plan_scan = pf("angMin") + 4.0; plan_best = -1e9; plan_b_ang = c_ang; plan_b_pow = 0.6

func plan_tick() -> void:
	if not plan_busy:
		return
	var pw: float = 0.3
	while pw <= 1.001:
		var pv := Pv.new(); pv.no_shield = true; pv.measure = true; preview(plan_scan, pw, c_kind, pv, 330, 0)
		var sc: float = pv.nh * 100.0 - pv.min_d + rnd() * 0.6
		if sc > plan_best:
			plan_best = sc; plan_b_ang = plan_scan; plan_b_pow = pw
		pw += 0.05
	plan_scan += 3.0
	if plan_scan > pf("angMax") - 2.0:
		plan_busy = false; plan_ready = true; plan_ang = clampf(plan_b_ang + (rnd() - 0.5) * pf("aiAngErr"), pf("angMin"), pf("angMax"))
		plan_pow = clampf(plan_b_pow + (rnd() - 0.5) * pf("aiPowErr"), 0.12, 1.0)

func ai1() -> Dictionary:
	var inp: Dictionary = {"mx": 0.0, "ang": 0.0, "charge": false}
	if phase != "play":
		plan_ready = false; plan_busy = false
		return inp
	if not plan_ready and not plan_busy and c_cd <= 0.0 and ammo > 0 and not c_charging:
		plan_begin()
	if plan_busy:
		plan_tick()
	if not plan_ready:
		return inp
	var da: float = plan_ang - c_ang
	if absf(da) > 0.7:
		inp["ang"] = 1.0 if da > 0.0 else -1.0
	elif c_charging and c_power >= plan_pow:
		inp["charge"] = false; plan_ready = false
	else:
		inp["charge"] = true
	return inp

# Buddy brain 2: park the shield under the falling shot and choose the tilt that banks it into targets.
func ai2() -> Dictionary:
	var inp: Dictionary = {"mx": 0.0, "tilt": 0.0, "kick": false}; var bt: float = 1e9; var bp: Proj = null; var bx: float = 0.0
	var shx: float = float(level_d.get("shieldMaxX", 3.0))
	for pr in projs:
		var p: Proj = pr as Proj; var disc: float = p.vy * p.vy + 2.0 * k_g * (p.y - k_sh_y)
		if disc < 0.0:
			continue
		var t: float = (p.vy + sqrt(disc)) / k_g
		if t < 0.03:
			continue
		var x: float = p.x + p.vx * t
		if x > pf("shieldMinX") - 0.6 and x < shx + 0.6 and t < bt:
			bt = t; bp = p; bx = x
	var goal: float = float(level_d.get("shieldX0", -3.0)); var want_tilt: float = 0.3
	if bp != null:
		goal = clampf(bx, pf("shieldMinX"), shx)
		if not planned.has(bp.id):
			var best_t: float = 0.3; var best_s: float = -1e9; var tl: float = -0.5
			while tl <= 1.001:
				var q: Proj = new_proj(bp.x, bp.y, bp.vx, bp.vy, bp.kind); q.age = bp.age; var pv := Pv.new(); pv.measure = true; pv.has_sh = true; pv.sh_x = goal
				pv.sh_tilt = tl; run_preview(q, pv, 300, 1.0 / 60.0, 0); var sc: float = pv.nh * 100.0 - pv.min_d
				if sc > best_s:
					best_s = sc; best_t = tl
				tl += 0.25
			planned[bp.id] = best_t
		want_tilt = float(planned[bp.id]); inp["kick"] = bt < pf("kickTime") * 0.8 and absf(bx - sh_x) < k_sh_half
	inp["mx"] = clampf((goal - sh_x) * 2.5, -1.0, 1.0); inp["tilt"] = clampf((want_tilt - sh_tilt) * 4.0, -1.0, 1.0)
	return inp

func sim_step(dt: float, a_mx: float, a_ang: float, a_charge: bool, b_mx: float, b_tilt: float, b_kick: bool) -> void:
	sim_time += dt
	if phase == "intro":
		intro_t += dt
		if intro_t >= pf("introTime"):
			sim_start()
		return
	if combo > 0 and sim_time - combo_t > pf("comboWindow"):
		combo = 0
	if phase == "play":
		c_x = clampf(c_x + (a_mx + a_ang * 0.45) * pf("catSpeed") * dt, pf("catXMin"), pf("catXMax"))
		c_ang = clampf(c_ang + a_ang * pf("angRate") * dt, pf("angMin"), pf("angMax")); c_cd -= dt
		if c_charging:
			if a_charge:
				c_power += c_dir * pf("chargeRate") * dt
				if c_power >= 1.0:
					c_power = 1.0; c_dir = -1.0
				if c_power <= 0.0:
					c_power = 0.0; c_dir = 1.0
			elif c_power >= pf("minPower"):
				fire_shot(c_power)
			else:
				c_charging = false; c_power = 0.0; c_dir = 1.0
		elif a_charge and c_cd <= 0.0 and ammo > 0:
			c_charging = true; c_power = 0.0; c_dir = 1.0
		var dv: float = b_mx * pf("shieldSpeed") - sh_vx; var ma: float = pf("shieldAccel") * dt; sh_vx += clampf(dv, -ma, ma)
		var want_x: float = sh_x + sh_vx * dt; var nx: float = clampf(want_x, pf("shieldMinX"), float(level_d.get("shieldMaxX", 3.0)))
		if nx != want_x:
			sh_vx = 0.0
		sh_x = nx; sh_tilt = clampf(sh_tilt + b_tilt * pf("tiltSpeed") * dt, -1.0, 1.0); sh_kcd -= dt
		if b_kick and sh_kcd <= 0.0:
			sh_kick = pf("kickTime"); sh_kcd = pf("kickCd"); _ev("kick", {"x": sh_x})
	if c_recoil > 0.0:
		c_recoil = maxf(0.0, c_recoil - dt * 4.0)
	if sh_kick > 0.0:
		sh_kick -= dt
	for pr in projs:
		step_proj(pr as Proj, dt, null)
	var i: int = projs.size() - 1
	while i >= 0:
		var p: Proj = projs[i] as Proj
		if not p.alive:
			if p.hits == 0:
				combo = 0; _ev("miss", {"x": p.x, "y": p.y})
			planned.erase(p.id); projs.remove_at(i)
		i -= 1
	for tt in targets:
		var tg: Tgt = tt as Tgt
		if tg.pop > 0.0:
			tg.pop = maxf(0.0, tg.pop - dt * 2.5)
	for bb in bumpers:
		var bm: Bump = bb as Bump
		if bm.pop > 0.0:
			bm.pop -= dt
	if phase == "play":
		if targets_left() == 0:
			var bonus: int = ammo * int(pf("ammoBonus")); score += bonus; phase = "clear"; clear_t = pf("clearPause"); _ev("clear", {"bonus": bonus})
		elif ammo <= 0 and projs.size() == 0 and not c_charging:
			phase = "lost"; end_t = sim_time; _ev("lost", {})
	elif phase == "clear":
		clear_t -= dt
		if clear_t <= 0.0:
			if level_i + 1 < P.get("levels", []).size():
				load_level(level_i + 1); phase = "play"; _ev("level", {})
			else:
				phase = "won"; end_t = sim_time; _ev("won", {})

func targets_left() -> int:
	var n: int = 0
	for t in targets:
		if not (t as Tgt).down:
			n += 1
	return n

# ====================================================================== helpers
func _mat(color: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = color; m.roughness = rough
	return m

func _mi(mesh: Mesh, color: Color, pos: Vector3, parent: Node = null) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = _mat(color); mi.position = pos; mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	if parent == null:
		add_child(mi)
	else:
		parent.add_child(mi)
	return mi

func _box(size: Vector3, color: Color, pos: Vector3, parent: Node = null) -> MeshInstance3D:
	var bm := BoxMesh.new(); bm.size = size
	return _mi(bm, color, pos, parent)

func _sphere(r: float, color: Color, pos: Vector3, parent: Node = null) -> MeshInstance3D:
	var sm := SphereMesh.new(); sm.radius = r; sm.height = r * 2.0; sm.radial_segments = 20; sm.rings = 10
	return _mi(sm, color, pos, parent)

func _cyl(r: float, h: float, color: Color, pos: Vector3, parent: Node = null) -> MeshInstance3D:
	var cm := CylinderMesh.new(); cm.top_radius = r; cm.bottom_radius = r; cm.height = h; cm.radial_segments = 24
	return _mi(cm, color, pos, parent)

func _body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if kind == "static":
		body = StaticBody3D.new()
	elif kind == "character":
		body = CharacterBody3D.new()
	else:
		body = Area3D.new()
	var cs := CollisionShape3D.new(); cs.shape = shape; body.add_child(cs); body.position = pos; add_child(body)
	return body

func _tag_tree(n: Node) -> void:
	if n is MeshInstance3D:
		if not n.has_meta("allow_float"):
			n.set_meta("allow_float", true)
		if not n.has_meta("allow_buried"):
			n.set_meta("allow_buried", true)
	for c in n.get_children():
		_tag_tree(c)

func _theme(k: String, dflt: String) -> Color:
	return Color.html(String(P.get(k, dflt)))

# ====================================================================== environment + world
func _build_env() -> void:
	var sky_col: Color = _theme("theme_sky", "#8fd3ff")
	var env := Environment.new(); var sky := Sky.new(); var psm := ProceduralSkyMaterial.new(); psm.sky_top_color = sky_col.darkened(0.1)
	psm.sky_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.5); psm.ground_bottom_color = Color(0.35, 0.55, 0.3)
	psm.ground_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.5); sky.sky_material = psm; env.background_mode = Environment.BG_SKY; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color(0.78, 0.86, 1.0); env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.12; env.glow_enabled = true; env.glow_intensity = 0.3
	var we := WorldEnvironment.new(); we.environment = env; add_child(we); var key := DirectionalLight3D.new(); key.light_color = Color(1.0, 0.94, 0.81)
	key.light_energy = 1.2; key.shadow_enabled = true; key.rotation_degrees = Vector3(-52.0, -28.0, 0.0); add_child(key)
	var rim := DirectionalLight3D.new(); rim.light_color = Color(1.0, 0.7, 0.48); rim.light_energy = 0.6
	rim.rotation_degrees = Vector3(-18.0, 150.0, 0.0); add_child(rim); cam = Camera3D.new(); cam.fov = 42.0; cam.position = Vector3(0.0, 7.4, 27.0)
	add_child(cam); cam.look_at(Vector3(0.0, 4.6, 0.0), Vector3.UP); cam.current = true

func _build_world() -> void:
	var ground: Color = _theme("theme_ground", "#7ccf6a")
	var gshape := BoxShape3D.new(); gshape.size = Vector3(80.0, 1.0, 24.0)
	var floor_body: CollisionObject3D = _body("static", gshape, Vector3(0.0, -0.5, 2.0)); var gm := BoxMesh.new(); gm.size = Vector3(80.0, 1.0, 24.0)
	var fmi := _mi(gm, ground, Vector3.ZERO, floor_body); fmi.set_meta("allow_float", true)
	for i in range(12):
		_box(Vector3(80.0, 0.02, 1.1), ground.lerp(Color(1, 1, 1), 0.12), Vector3(0.0, 0.01, -8.0 + float(i) * 2.2))
	_box(Vector3(34.0, 0.04, 2.6), Color("d9c7a0"), Vector3(0.0, 0.03, 0.0))
	for h in range(5):
		var hill := _sphere(1.0, ground.lerp(Color("2a9d6f"), 0.35), Vector3(-30.0 + float(h) * 15.0, -5.0, -30.0 - float(h % 2) * 6.0))
		hill.scale = Vector3(11.0, 9.0, 8.0)
	for c in range(6):
		for j in range(4):
			var cb := _sphere(1.0, Color(1, 1, 1), Vector3(-34.0 + float(c) * 13.0 + float(j) * 1.3 - 2.0, 13.0 + float(c % 3) * 2.4 + float(j % 2) * 0.5, -26.0))
			cb.scale = Vector3(1.5, 1.1, 1.0)
	var gold: Color = _theme("goldColor", "#fbbf24")
	var accent: Color = _theme("theme_accent", "#7c3aed")
	for f in range(2):
		var px: float = 6.5 if f == 1 else -7.0; _cyl(0.07, 6.0, Color("e5e7eb"), Vector3(px, 3.0, -2.2))
		_box(Vector3(1.1, 0.7, 0.05), gold if f == 1 else accent, Vector3(px + 0.55, 5.4, -2.2))
	# backdrop castle + rampart
	var cx: float = pf("castleX"); castle_fb = Node3D.new(); castle_fb.position = Vector3(cx, 0.0, -4.2); add_child(castle_fb)
	_box(Vector3(7.4, 6.0, 2.6), Color("d8d4e8"), Vector3(0.0, 3.0, 0.0), castle_fb)
	for t in range(2):
		var tx: float = -3.9 if t == 0 else 3.9; _cyl(0.55, 8.0, Color("e4e0f2"), Vector3(tx, 4.0, 0.2), castle_fb); var cone := CylinderMesh.new()
		cone.top_radius = 0.0; cone.bottom_radius = 1.5; cone.height = 1.8; _mi(cone, accent, Vector3(tx, 8.9, 0.2), castle_fb)
	_box(Vector3(1.6, 2.2, 0.15), Color("6d28d9"), Vector3(0.0, 1.1, 1.35), castle_fb)
	_box(Vector3(1.2, 11.2, 3.2), Color("9d8cd6"), Vector3(pf("backWallX") + 0.6, 4.6, -0.2))
	_box(Vector3(1.5, 0.35, 3.5), gold, Vector3(pf("backWallX") + 0.6, 10.3, -0.2))
	var castle_glb: Node3D = _attach_glb(self, "landmark_castle_keep", 0.0, 8.2, Vector3(cx, 0.0, -4.2))
	if castle_glb != null:
		castle_fb.visible = false
	var arch_a: Node3D = _attach_glb(self, "golf_castle_arch", 2.9, 0.0, Vector3(-6.5, 0.0, -3.0))
	var arch_b: Node3D = _attach_glb(self, "golf_castle_arch", 2.9, 0.0, Vector3(2.5, 0.0, -3.6))
	if arch_a == null and arch_b == null:
		_cyl(0.3, 2.4, Color("c4b5fd"), Vector3(-6.5, 1.2, -3.0))

# ====================================================================== GLB handling
func _load_template(id: String) -> Node3D:
	if templates.has(id):
		return templates[id] as Node3D
	if tried.has(id):
		return null
	tried[id] = true; var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new(); var state := GLTFState.new(); gltf_refs.append(doc); gltf_refs.append(state)
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		return null
	var n: Node = doc.generate_scene(state)
	if n is Node3D:
		_strip_bodies(n)
		if _count_meshes(n) == 0:
			for gm in state.get_meshes():
				var gmesh: GLTFMesh = gm as GLTFMesh
				if gmesh != null and gmesh.mesh != null:
					var vis := MeshInstance3D.new(); vis.mesh = gmesh.mesh.get_mesh(); n.add_child(vis)
		templates[id] = n
		return n as Node3D
	if n != null:
		n.free()
	return null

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
		var bb: AABB = (n as MeshInstance3D).get_aabb()
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = cur * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz))); var mn: Vector3 = acc[0]
					var mx: Vector3 = acc[1]; acc[0] = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z))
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

# Fit a Pantry GLB to height h (or width w when h == 0), stand it on y = 0 and parent it. Returns null when missing.
func _attach_glb(parent: Node, id: String, h: float, w: float, pos: Vector3) -> Node3D:
	var tpl: Node3D = _load_template(id)
	if tpl == null:
		return null
	var model: Node3D = tpl.duplicate() as Node3D; var acc: Array = [Vector3(1e9, 1e9, 1e9), Vector3(-1e9, -1e9, -1e9)]
	_collect_aabb(model, Transform3D.IDENTITY, acc); var mn: Vector3 = acc[0]; var mx: Vector3 = acc[1]
	if mx.y <= mn.y:
		model.free()
		return null
	var sc: float = h / (mx.y - mn.y)
	if h <= 0.0:
		sc = w / maxf(mx.x - mn.x, 0.01)
	model.scale = Vector3(sc, sc, sc); model.position = Vector3(-(mn.x + mx.x) * 0.5 * sc, -mn.y * sc, -(mn.z + mx.z) * 0.5 * sc)
	var holder := Node3D.new(); holder.position = pos; holder.add_child(model); parent.add_child(holder); _tag_tree(holder)
	return holder

func _clip_for(ap: AnimationPlayer, want: String) -> String:
	for n in ap.get_animation_list():
		if String(n).to_lower().find(want) >= 0:
			return String(n)
	return ""

func _play_knight(names: Array) -> void:
	if knight_ap == null:
		return
	for nm in names:
		var cn: String = _clip_for(knight_ap, String(nm))
		if cn != "":
			if knight_cur != cn:
				knight_cur = cn; knight_ap.play(cn, 0.15)
			return

# ====================================================================== actors
func _build_actors() -> void:
	var gold: Color = _theme("goldColor", "#fbbf24")
	var accent: Color = _theme("theme_accent", "#7c3aed")
	# catapult (visual) + P1 knight (CharacterBody3D)
	cat_root = Node3D.new(); add_child(cat_root); _box(Vector3(1.8, 0.35, 1.0), Color("92400e"), Vector3(0.0, 0.45, 0.0), cat_root)
	_box(Vector3(0.3, 1.0, 0.8), Color("92400e"), Vector3(0.0, 0.95, 0.0), cat_root)
	for wx in [-0.6, 0.6]:
		var wh := _cyl(0.32, 0.12, Color("7c2d12"), Vector3(float(wx), 0.3, 0.55), cat_root); wh.rotation.x = PI / 2.0
	arm_node = Node3D.new(); arm_node.position = Vector3(0.0, pf("catY") - 0.35, 0.0); cat_root.add_child(arm_node)
	_box(Vector3(1.9, 0.14, 0.26), Color("d97706"), Vector3(0.3, 0.0, 0.0), arm_node)
	var cup := _sphere(0.3, Color("fb7185"), Vector3(pf("armLen"), 0.05, 0.0), arm_node); cup.scale = Vector3(1.0, 0.75, 1.0)
	_box(Vector3(0.32, 0.32, 0.4), accent, Vector3(-0.62, 0.0, 0.0), arm_node); var cap := CapsuleShape3D.new(); cap.radius = 0.35; cap.height = 1.8
	p1_body = _body("character", cap, Vector3(pf("catX0") - 1.5, 0.9, 0.1)) as CharacterBody3D; knight_fb = Node3D.new()
	knight_fb.position = Vector3(0.0, -0.9, 0.0); p1_body.add_child(knight_fb); _cyl(0.38, 1.2, Color("94a3b8"), Vector3(0.0, 0.6, 0.0), knight_fb)
	_sphere(0.34, Color("f1f5f9"), Vector3(0.0, 1.45, 0.0), knight_fb); _box(Vector3(0.12, 0.32, 0.12), accent, Vector3(0.0, 1.78, 0.0), knight_fb)
	knight_glb = _attach_glb(p1_body, "anim_hero_knight", 1.9, 0.0, Vector3(0.0, -0.9, 0.0))
	if knight_glb != null:
		knight_fb.visible = false; knight_ap = _find_ap(knight_glb)
		if knight_ap != null:
			for an_name in knight_ap.get_animation_list():
				var an: Animation = knight_ap.get_animation(an_name)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
			_play_knight(["idle"])
	meter_fill = _box(Vector3(0.34, 1.0, 0.12), Color("22c55e"), Vector3(-15.0, 1.0, 0.4))
	_box(Vector3(0.5, 3.1, 0.12), Color("312e81"), Vector3(-15.0, 1.9, 0.3))
	# confetti cannon (decor)
	cannon_root = Node3D.new(); cannon_root.position = Vector3(-15.2, 0.0, -0.6); add_child(cannon_root); var cfb := Node3D.new()
	cannon_root.add_child(cfb); _cyl(0.45, 1.1, accent, Vector3(0.0, 0.55, 0.0), cfb); _cyl(0.55, 0.12, gold, Vector3(0.0, 1.15, 0.0), cfb)
	var cg: Node3D = _attach_glb(cannon_root, "party_cannon_confetti", 1.6, 0.0, Vector3.ZERO)
	if cg != null:
		cfb.visible = false
	# P2 spring shield (CharacterBody3D) + spring pad + griffin rider
	var bs := BoxShape3D.new(); bs.size = Vector3(pf("shieldHalf") * 2.0, pf("shieldThick"), 0.9)
	p2_body = _body("character", bs, Vector3(sh_x, pf("shieldY"), 0.0)) as CharacterBody3D; p2_body.collision_layer = 2; p2_body.collision_mask = 0
	plank = Node3D.new(); p2_body.add_child(plank); _box(Vector3(pf("shieldHalf") * 2.0, pf("shieldThick"), 0.9), accent, Vector3.ZERO, plank)
	_box(Vector3(pf("shieldHalf") * 2.0 + 0.1, pf("shieldThick") + 0.04, 0.06), gold, Vector3(0.0, 0.0, 0.46), plank)
	for sx in [-1.0, 1.0]:
		var cap2 := _sphere(0.22, gold, Vector3(float(sx) * pf("shieldHalf"), 0.0, 0.0), plank); cap2.scale = Vector3(1.0, 1.0, 2.0)
	spring_root = Node3D.new(); spring_root.position = Vector3(0.0, -pf("shieldY"), 0.0); p2_body.add_child(spring_root); spring_fb = Node3D.new()
	spring_root.add_child(spring_fb); _cyl(0.45, 0.8, Color("f43f5e"), Vector3(0.0, 0.5, 0.0), spring_fb)
	var spr: Node3D = _attach_glb(spring_root, "anim_plat_spring_bounce", pf("shieldY") - 0.1, 0.0, Vector3.ZERO)
	if spr != null:
		spring_fb.visible = false
	griffin_root = Node3D.new(); griffin_root.position = Vector3(0.0, pf("shieldThick") * 0.5, 0.0); plank.add_child(griffin_root)
	griffin_fb = Node3D.new(); griffin_root.add_child(griffin_fb); var gb := _sphere(0.38, Color("fbbf24"), Vector3(0.0, 0.4, 0.0), griffin_fb)
	gb.scale = Vector3(1.0, 0.9, 0.9); var grf: Node3D = _attach_glb(griffin_root, "creature_griffin_cub", 0.95, 0.0, Vector3.ZERO)
	if grf != null:
		griffin_fb.visible = false

func _build_projectiles() -> void:
	var star := GradientTexture2D.new(); var grad := Gradient.new(); grad.set_color(0, Color(1, 1, 1, 1)); grad.set_color(1, Color(1, 1, 1, 0))
	star.gradient = grad; star.fill = GradientTexture2D.FILL_RADIAL; star.fill_from = Vector2(0.5, 0.5); star.fill_to = Vector2(1.0, 0.5)
	star.width = 64; star.height = 64; star_tex = star
	for i in range(8):
		var g := Node3D.new(); g.visible = false; add_child(g); var ball := _sphere(pf("ballR"), Color("fb7185"), Vector3.ZERO, g); var dice := Node3D.new()
		g.add_child(dice); _box(Vector3.ONE * pf("diceR") * 1.7, Color("f8fafc"), Vector3.ZERO, dice)
		_sphere(pf("diceR") * 0.16, Color("6d28d9"), Vector3(pf("diceR") * 0.74, 0.0, 0.0), dice)
		_sphere(pf("diceR") * 0.16, Color("6d28d9"), Vector3(0.0, pf("diceR") * 0.74, 0.0), dice)
		var dglb: Node3D = _attach_glb(g, "party_dice_block", pf("diceR") * 2.0, 0.0, Vector3(0.0, -pf("diceR"), 0.0))
		if dglb != null:
			dice.visible = false; dglb.visible = false
		proj_nodes.append({"g": g, "ball": ball, "dice": dice, "glb": dglb})
	for k in range(40):
		var dot := _sphere(0.1, Color("fde047"), Vector3(0.0, 0.0, 0.3)); dot.visible = false; arc_dots.append(dot)
	for f in range(60):
		var q := QuadMesh.new(); q.size = Vector2(1.0, 1.0); var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; sm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; sm.albedo_texture = star_tex
		sm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; var mi := MeshInstance3D.new(); mi.mesh = q; mi.material_override = sm; mi.visible = false
		mi.set_meta("allow_float", true); mi.set_meta("allow_buried", true); add_child(mi)
		fx.append({"n": mi, "m": sm, "life": 0.0, "max": 1.0, "vx": 0.0, "vy": 0.0, "size": 1.0, "col": Color.WHITE})

func _build_level() -> void:
	if level_root != null:
		level_root.queue_free()
	level_root = Node3D.new(); add_child(level_root)
	var gold: Color = _theme("goldColor", "#fbbf24")
	var accent: Color = _theme("theme_accent", "#7c3aed")
	for i in range(walls.size() - 1):
		var w: Wall = walls[i] as Wall; var ww: float = w.x1 - w.x0; var wh: float = w.y1 - w.y0
		_box(Vector3(ww, wh, 1.6), Color("c4b5fd"), Vector3((w.x0 + w.x1) * 0.5, wh * 0.5, 0.0), level_root)
		_box(Vector3(ww + 0.15, 0.2, 1.75), gold, Vector3((w.x0 + w.x1) * 0.5, wh + 0.1, 0.0), level_root)
		for k in range(3):
			_box(Vector3(ww / 4.5, 0.4, 1.3), Color("ddd6fe"), Vector3(w.x0 + (float(k) + 0.5) * ww / 3.0, wh + 0.45, 0.0), level_root)
	for b in bumpers:
		var bp: Bump = b as Bump; var g := Node3D.new(); g.position = Vector3(bp.x, bp.y, 0.0); level_root.add_child(g)
		var body := _cyl(bp.r, 0.9, accent, Vector3.ZERO, g); body.rotation.x = PI / 2.0; var ring := TorusMesh.new(); ring.inner_radius = bp.r - 0.08
		ring.outer_radius = bp.r + 0.08; var rmi := _mi(ring, gold, Vector3(0.0, 0.0, 0.46), g); rmi.rotation.x = PI / 2.0; bp.node = g
	for t in targets:
		var tg: Tgt = t as Tgt; var g2 := Node3D.new(); g2.position = Vector3(tg.x, tg.y, 0.2); level_root.add_child(g2); var fb := Node3D.new()
		g2.add_child(fb)
		if tg.trophy:
			_cyl(0.55, 0.16, gold, Vector3(0.0, -0.4, 0.0), fb); _cyl(0.2, 0.6, gold, Vector3(0.0, 0.05, 0.0), fb)
			_cyl(0.7, 0.7, Color("fde047"), Vector3(0.0, 0.65, 0.0), fb)
			var tgl: Node3D = _attach_glb(g2, "party_trophy_cup", 1.5, 0.0, Vector3(0.0, -0.7, 0.0))
			if tgl != null:
				fb.visible = false
		else:
			var cols: Array = [Color("f8fafc"), Color("a855f7"), Color("fbbf24")]
			for i in range(3):
				var d := _cyl(tg.r * (1.0 - float(i) * 0.3), 0.12, cols[i], Vector3(0.0, 0.0, 0.05 * float(i)), fb); d.rotation.x = PI / 2.0
		tg.node = g2

# ====================================================================== HUD
func _hud_label(color: Color) -> Label:
	var l := Label.new(); l.add_theme_font_size_override("font_size", 14); l.add_theme_color_override("font_color", Color("f5f3ff"))
	var sb := StyleBoxFlat.new(); sb.bg_color = Color(0.18, 0.06, 0.4, 0.72); sb.border_color = color; sb.set_border_width_all(2)
	sb.set_corner_radius_all(10); sb.content_margin_left = 10.0; sb.content_margin_right = 10.0; sb.content_margin_top = 4.0
	sb.content_margin_bottom = 4.0; l.add_theme_stylebox_override("normal", sb); l.clip_text = true; l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _build_hud() -> void:
	var layer := CanvasLayer.new(); add_child(layer)
	var gold: Color = _theme("goldColor", "#fbbf24")
	hud_tl = _hud_label(gold); score_lbl = _hud_label(gold); hint_lbl = _hud_label(gold); sub_lbl = _hud_label(gold)
	score_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; hint_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; layer.add_child(hud_tl)
	layer.add_child(score_lbl); layer.add_child(hint_lbl); layer.add_child(sub_lbl); banner_lbl = Label.new()
	banner_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; banner_lbl.add_theme_font_size_override("font_size", 40)
	banner_lbl.add_theme_color_override("font_color", Color("fde047")); banner_lbl.add_theme_color_override("font_outline_color", Color("3b0764"))
	banner_lbl.add_theme_constant_override("outline_size", 10); banner_lbl.visible = false; layer.add_child(banner_lbl)

func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0)); hud_vs = vs
	hud_tl.position = Vector2(8.0, 8.0); hud_tl.size = Vector2(164.0, 60.0); score_lbl.position = Vector2(vs.x - 188.0, 8.0)
	score_lbl.size = Vector2(180.0, 60.0); hint_lbl.position = Vector2(180.0, 8.0); hint_lbl.size = Vector2(vs.x - 180.0 - 196.0, 60.0)
	sub_lbl.position = Vector2(180.0, vs.y - 8.0 - 56.0); sub_lbl.size = Vector2(vs.x - 180.0 - 240.0, 56.0)
	banner_lbl.position = Vector2(vs.x * 0.5 - 420.0, vs.y * 0.28); banner_lbl.size = Vector2(840.0, 160.0)

func _hint_text() -> String:
	var hints: Array = P.get("hints", []); var txt: String = ""
	if hints.size() > 0:
		txt = String(hints[int(floor(clock / pf("hintEvery"))) % hints.size()])
	if last_id != 0 and last_id != seen_last_id:
		seen_last_id = last_id; last_hint_until = clock + 6.0
	if clock < last_hint_until and last_id != 0:
		txt = "Last shot: " + str(int(round(last_ang))) + " deg at " + str(int(round(last_pow * 100.0))) + "% power flew " + ("%.1f" % last_range) + " m. 45 degrees flies farthest!"
	return "STEM TIP\n" + txt

func _update_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	if vs != hud_vs:
		_layout_hud()
	var role: String = "AI off"
	if ai_on:
		if ai_role1() and ai_role2():
			role = "AI: P1+P2"
		elif ai_role1():
			role = "AI buddy: P1"
		elif ai_role2():
			role = "AI buddy: P2"
		else:
			role = "AI ready"
	var pw: int = int(round((c_power if c_charging else c_last_power) * 100.0))
	hud_tl.text = "SIEGE " + str(level_i + 1) + "/" + str(P.get("levels", []).size()) + "\nPlush left: " + str(ammo)
	score_lbl.text = "SCORE " + str(score) + "\n" + (("combo x" + str(combo)) if combo > 1 else ("targets left " + str(targets_left())))
	hint_lbl.text = _hint_text()
	sub_lbl.text = "P1 Angle " + str(int(round(c_ang))) + " deg (W/S, A/D move) | Space: hold = charge, release = fire\n" + ("Dice x2" if c_kind == 1 else "Plush") + " power " + str(pw) + "% | P2 Tilt " + str(int(round(sh_tilt * k_max_tilt))) + " deg (Up/Down), Enter: kick | " + role + " | Tab AI | R"
	var b: String = ""
	if phase == "intro":
		b = "BOUNCY CASTLE SIEGE\nP1 aim + charge, P2 slide the spring shield!"
	elif phase == "clear":
		b = "CASTLE CLEARED!\nScore " + str(score)
	elif phase == "won":
		b = "ROYAL VICTORY!\nFinal score " + str(score) + "\nPress R or Space to play again"
	elif phase == "lost":
		b = "OUT OF PLUSH!\nScore " + str(score) + "\nPress R or Space to retry"
	elif clock < level_show_until:
		b = "SIEGE " + str(level_i + 1) + ": " + String(level_d.get("name", "")) + "\nKnock down every target!"
	banner_lbl.text = b; banner_lbl.visible = b != ""

# ====================================================================== audio
func _init_audio() -> void:
	headless = DisplayServer.get_name() == "headless"
	if headless:
		return
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Script = load("res://scripts/sfxr.gd") as Script
		if scr != null:
			var inst: Variant = scr.new()
			if inst is Node:
				sfx = inst as Node; sfx.name = "Sfx"; add_child(sfx); sfx_idle = 0.5
	voice_player = AudioStreamPlayer.new(); voice_player.name = "Voice"; add_child(voice_player)

func _sfx(kind: String) -> void:
	if sfx != null and sfx.has_method("play_sfx"):
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer and not (spl as AudioStreamPlayer).playing:
			(spl as AudioStreamPlayer).play()
		sfx.call("play_sfx", kind); sfx_idle = 0.4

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
		voice_player.stream = s as AudioStream; voice_player.volume_db = -3.0; voice_player.play()

# ====================================================================== vfx
func burst(x: float, y: float, color: Color, n: int, speed: float, size: float) -> void:
	var made: int = 0
	for f in fx:
		if made >= n:
			break
		var it: Dictionary = f
		if float(it["life"]) > 0.0:
			continue
		var a: float = rnd() * TAU; var v: float = speed * (0.4 + rnd() * 0.8); it["life"] = 0.5 + rnd() * 0.5; it["max"] = it["life"]
		it["vx"] = cos(a) * v; it["vy"] = sin(a) * v + 2.0; it["size"] = size * (0.6 + rnd() * 0.8); it["col"] = color
		var node: MeshInstance3D = it["n"] as MeshInstance3D; node.position = Vector3(x, y, 0.8); node.visible = true; made += 1

func confetti(x: float, y: float) -> void:
	var cols: Array = [Color("fbbf24"), Color("a855f7"), Color("fb7185"), Color("38bdf8"), Color("4ade80")]
	for c in cols:
		burst(x, y, c as Color, 10, 11.0, 0.5)

func _update_fx(dt: float) -> void:
	for f in fx:
		var it: Dictionary = f; var life: float = float(it["life"])
		if life <= 0.0:
			continue
		life -= dt; it["life"] = life; var node: MeshInstance3D = it["n"] as MeshInstance3D; var vy: float = float(it["vy"]) - 9.0 * dt; it["vy"] = vy
		node.position += Vector3(float(it["vx"]) * dt, vy * dt, 0.0); var k: float = maxf(0.0, life / float(it["max"]))
		var sz: float = float(it["size"]) * (0.4 + k); node.scale = Vector3(sz, sz, sz); var col: Color = it["col"]
		(it["m"] as StandardMaterial3D).albedo_color = Color(col.r, col.g, col.b, k)
		if life <= 0.0:
			node.visible = false

# ====================================================================== input + ai
func _key(k: Key) -> bool:
	return Input.is_key_pressed(k)

func ai_role1() -> bool:
	return ai_on and (clock - last1 > pf("humanIdle"))

func ai_role2() -> bool:
	return ai_on and (clock - last2 > pf("humanIdle"))

func restart_game() -> void:
	sim_reset(); sim_start(); _build_level(); level_show_until = clock + 2.2; _voice("guide_party_start")

func _poll_inputs() -> void:
	var l1: bool = _key(KEY_A) or (Input.is_action_pressed("move_left") and not _key(KEY_LEFT))
	var r1: bool = _key(KEY_D) or (Input.is_action_pressed("move_right") and not _key(KEY_RIGHT))
	var f1: bool = _key(KEY_W) or (Input.is_action_pressed("move_forward") and not _key(KEY_UP))
	var s1: bool = _key(KEY_S) or (Input.is_action_pressed("move_back") and not _key(KEY_DOWN))
	var ch: bool = _key(KEY_SPACE) or (Input.is_action_pressed("jump") and not _key(KEY_ENTER))
	var h1x: float = (1.0 if r1 else 0.0) - (1.0 if l1 else 0.0); var h1a: float = (1.0 if f1 else 0.0) - (1.0 if s1 else 0.0)
	var h2x: float = (1.0 if _key(KEY_RIGHT) else 0.0) - (1.0 if _key(KEY_LEFT) else 0.0)
	var h2t: float = (1.0 if _key(KEY_UP) else 0.0) - (1.0 if _key(KEY_DOWN) else 0.0)
	var enter: bool = _key(KEY_ENTER) or _key(KEY_KP_ENTER) or (Input.is_action_pressed("ui_accept") and not _key(KEY_SPACE)); var pad2_a: bool = false
	for dev in Input.get_connected_joypads():
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X); var ay: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.2:
			ax = 0.0
		if absf(ay) < 0.2:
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
				h1a = -ay
			if pa:
				ch = true
		else:
			if ax != 0.0:
				h2x = ax
			if ay != 0.0:
				h2t = -ay
			if pa:
				pad2_a = true
	var tab_now: bool = _key(KEY_TAB); var r_now: bool = _key(KEY_R); var enter_now: bool = enter or pad2_a
	if phase == "intro" and (h1x != 0.0 or h1a != 0.0 or ch or h2x != 0.0 or h2t != 0.0 or enter_now or tab_now or r_now):
		sim_start()
	if h1x != 0.0 or h1a != 0.0 or ch:
		seen1 = true; last1 = clock
	if h2x != 0.0 or h2t != 0.0 or enter_now:
		seen2 = true; last2 = clock
	if enter_now and not prev_enter:
		kick_q = true
	prev_enter = enter_now
	if tab_now and not prev_tab:
		ai_on = not ai_on; ai_auto = false
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	if r_now and not prev_r:
		restart_game()
	prev_r = r_now; var rs_now: bool = _key(KEY_SPACE) or _key(KEY_ENTER)
	if rs_now and not prev_restart and (phase == "won" or phase == "lost") and sim_time - end_t > 0.8:
		restart_game()
	prev_restart = rs_now
	if ai_auto and clock > pf("aiDecideAt"):
		ai_auto = false
		if seen1 and seen2:
			ai_on = false
	in_a = {"mx": h1x, "ang": h1a, "charge": ch}; in_b = {"mx": h2x, "tilt": h2t, "kick": false}
	if ai_role1():
		in_a = ai1()
	if ai_role2():
		in_b = ai2()

# ====================================================================== presentation
func _handle_events() -> void:
	for e in events:
		var ed: Dictionary = e; var t: String = String(ed["t"])
		if t == "fire":
			_sfx("jump"); burst(c_x + 1.0, pf("catY") + 0.6, Color.WHITE, 6, 4.0, 0.5)
		elif t == "hit":
			_sfx("coin"); burst(float(ed["x"]), float(ed["y"]), Color("fde047") if bool(ed["trophy"]) else Color("a855f7"), 12, 7.0, 0.7)
			if int(ed["combo"]) == 3:
				_voice("golf_nice_putt")
		elif t == "spring":
			_sfx("bump"); burst(float(ed["x"]), float(ed["y"]), Color("f43f5e"), 8, 6.0, 0.6)
		elif t == "shield":
			_sfx("bank")
		elif t == "bumper":
			_sfx("putt"); burst(float(ed["x"]), float(ed["y"]), Color("fbbf24"), 6, 5.0, 0.5)
		elif t == "wall":
			_sfx("stomp")
		elif t == "ground":
			burst(float(ed["x"]), 0.2, Color("d9c7a0"), 3, 3.0, 0.4)
		elif t == "clear":
			_sfx("victory"); _voice("guide_celebrate"); confetti(-15.2, 2.0); confetti(pf("castleX"), 6.0)
		elif t == "level":
			level_show_until = clock + 2.2; _build_level(); plan_ready = false; plan_busy = false
		elif t == "won":
			_sfx("victory"); _voice("guide_party_win"); confetti(-6.0, 4.0); confetti(6.0, 4.0)
		elif t == "lost":
			_sfx("bump")
		elif t == "start":
			_voice("guide_coop_join")
	events.clear()

func _update_visuals(dt: float) -> void:
	cat_root.position = Vector3(c_x, 0.0, 0.0); arm_node.rotation.z = c_ang * DEG - c_recoil * 0.9 - (c_power * 0.18 if c_charging else 0.0)
	var pw: float = c_power if c_charging else 0.0; var fh: float = maxf(0.001, pw * 2.9); meter_fill.scale = Vector3(1.0, fh, 1.0)
	meter_fill.position = Vector3(c_x - 2.7, 0.4 + fh * 0.5, 0.4)
	(meter_fill.material_override as StandardMaterial3D).albedo_color = Color.from_hsv(0.33 - pw * 0.25, 0.85, 0.9)
	plank.rotation.z = -sh_tilt * k_max_tilt * DEG; plank.position.y = 0.18 if sh_kick > 0.0 else 0.0; var sq: float = 0.65 if sh_kick > 0.0 else 1.0
	spring_root.scale.y += (sq - spring_root.scale.y) * minf(1.0, dt * 20.0)
	for t in targets:
		var tg: Tgt = t as Tgt
		if tg.node == null:
			continue
		if tg.down:
			tg.node.visible = tg.pop > 0.0; var s: float = (1.0 + (1.0 - tg.pop) * 0.8) * maxf(tg.pop, 0.001); tg.node.scale = Vector3(s, s, s)
		else:
			tg.node.position.y = tg.y + sin(clock * 2.0 + tg.x) * 0.08
			if tg.trophy:
				tg.node.rotation.y = clock * 1.5
	for b in bumpers:
		var bp: Bump = b as Bump
		if bp.node != null:
			var bs: float = 1.0 + maxf(0.0, bp.pop) * 0.6; bp.node.scale = Vector3(bs, bs, bs)
	for i in range(proj_nodes.size()):
		var pe: Dictionary = proj_nodes[i]; var g: Node3D = pe["g"] as Node3D
		if i >= projs.size():
			g.visible = false
			continue
		var p: Proj = projs[i] as Proj; g.visible = true; g.position = Vector3(p.x, p.y, 0.1); g.rotation.z -= p.vx * dt * 1.4
		(pe["ball"] as Node3D).visible = p.kind == 0
		var glb: Variant = pe["glb"]
		if glb != null:
			(glb as Node3D).visible = p.kind == 1
		else:
			(pe["dice"] as Node3D).visible = p.kind == 1
	var show_arc: bool = phase == "play" and ammo > 0; var pv: Pv = null
	if show_arc:
		pv = Pv.new(); pv.gb0 = 1; preview(c_ang, maxf(c_power, 0.05) if c_charging else c_last_power, c_kind, pv, 150, 3)
	for d in range(arc_dots.size()):
		var dot: MeshInstance3D = arc_dots[d] as MeshInstance3D
		if pv != null and d * 2 + 1 < pv.pts.size():
			dot.visible = true; dot.position = Vector3(pv.pts[d * 2], pv.pts[d * 2 + 1], 0.3)
		else:
			dot.visible = false
	_play_knight(["idle"])

func _move_bodies(delta: float) -> void:
	var d: float = maxf(delta, 0.0001); p1_body.velocity = Vector3((c_x - 1.5 - p1_body.position.x) / d, -1.0, 0.0); p1_body.move_and_slide()
	p1_body.position.z = 0.1; p2_body.velocity = Vector3((sh_x - p2_body.position.x) / d, 0.0, 0.0); p2_body.move_and_slide()

func _physics_process(delta: float) -> void:
	if not built:
		return
	clock += delta; _poll_inputs(); var n_sub: int = clampi(int(ceil(delta / STEP)), 1, 8); var h: float = delta / float(n_sub)
	for i in range(n_sub):
		var kick: bool = bool(in_b["kick"])
		if i == 0 and kick_q:
			kick = true
		sim_step(h, float(in_a["mx"]), float(in_a["ang"]), bool(in_a["charge"]), float(in_b["mx"]), float(in_b["tilt"]), kick)
	kick_q = false; _move_bodies(delta); _handle_events(); _update_visuals(delta); _update_fx(delta); _update_hud(); _tick_audio(delta)

func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"): sfx.call("_exit_tree")
	if voice_player != null:
		voice_player.stop(); voice_player.stream = null
	voice_cache.clear()
	for k in templates.keys():
		var t: Node = templates[k] as Node
		if t != null and is_instance_valid(t) and t.get_parent() == null:
			t.free()
	templates.clear(); tried.clear(); gltf_refs.clear(); fx.clear(); proj_nodes.clear(); arc_dots.clear(); targets.clear(); bumpers.clear()
	walls.clear(); projs.clear(); events.clear(); star_tex = null; sfx = null; voice_player = null; built = false
