# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Midnight Firefly Woods - Godot 4 target. Same rules, numbers and glade data as the web build.
## P1 (WASD + Space) and P2 (Arrows + Enter) carry lanterns, light campfire shrines and lead sleepy animals home.
const PARAMS_B64: String = "eyJ3b3JsZCI6eyJoeCI6MTIuNSwiaHoiOjd9LCJzcGVlZCI6My42LCJhY2NlbCI6MTQsInBsYXllcl9yIjowLjQ1LCJpbnRyb19hdXRvIjoyLjQsImNsZWFyX2RlbGF5Ijo0LjUsInJldHJ5X2RlbGF5Ijo0LCJ3aW5fZGVsYXkiOjE0LCJhaV9wcmVzcyI6MC42LCJhaV9mcmVlX2xvY2siOjYsImhpbnRfaG9sZCI6NywiaGludF9wZXJpb2QiOjksImdsb3ciOnsic3RhcnQiOjEsImRyYWluX2lkbGUiOjAuMDEsImRyYWluX21vdmUiOjAuMDE4LCJyZWNoYXJnZSI6MC4zLCJtaW5fcmFkaXVzIjoyLjIsIm1heF9yYWRpdXMiOjUuNiwiY29pbiI6MC4xMiwiaG9tZSI6MC4xOCwiY29zdCI6MC4xNSwiZmxhcmVfY29zdCI6MC4wNCwiZmxhcmVfdGltZSI6MC45LCJmbGFyZV9ib29zdCI6MC4zNX0sInNocmluZSI6eyJwcmVzc19yIjoxLjksImdsb3dfciI6NC4yLCJ0d2luX3IiOjMuMiwidHdpbl93aW5kb3ciOjEuMn0sImNyaXR0ZXIiOnsiZm9sbG93X2dhcCI6MS4xLCJsb3NlX2FmdGVyIjozLjUsIm1heF9mb2xsb3dlcnMiOjMsImhvbWVfciI6Mi4zLCJ3YWtlX3NjYWxlIjowLjkyfSwiY29tYm8iOnsid2luZG93Ijo4LCJjYXAiOjgsInN0ZXAiOjAuMjV9LCJzY29yZSI6eyJzaHJpbmUiOjE1MCwidHdpbiI6MzAwLCJjcml0dGVyIjoyNTAsImNvaW4iOjUwLCJjbGVhciI6NTAwLCJ0aW1lX3Blcl9zIjo0LCJnbG93X2JvbnVzIjozMDB9LCJjcml0dGVyX2tpbmRzIjp7Im93bCI6eyJzcGVlZCI6My4yLCJmbHkiOjAuNywiaCI6MC45fSwiZm94Ijp7InNwZWVkIjo0LjIsImZseSI6MCwiaCI6MC44NX0sInJlZF9wYW5kYSI6eyJzcGVlZCI6My40LCJmbHkiOjAsImgiOjAuOX0sInNwcml0ZSI6eyJzcGVlZCI6NCwiZmx5IjowLjksImgiOjAuOH19LCJjb250cm9scyI6IlAxIFdBU0QgKyBTUEFDRSB8IFAyIEFycm93cyArIEVOVEVSIHwgU1BBQ0UvRU5URVIgbGlnaHRzIGEgc2hyaW5lIG9yIGZsYXJlcyB5b3VyIGxhbnRlcm4gfCBUYWI6IEFJIGJ1ZGR5IHwgUjogcmVzdGFydCIsImZhY3RzIjp7ImxpZ2h0IjoiTGlnaHQgdHJhdmVscyBpbiBzdHJhaWdodCBsaW5lcywgc28gYSBsYW50ZXJuIG1ha2VzIGEgcm91bmQgcG9vbCBvZiBsaWdodCB0aGF0IGdldHMgZGltbWVyIGZhcnRoZXIgYXdheS4iLCJzaGFkb3ciOiJBIHNoYWRvdyBpcyB0aGUgZGFyayBwbGFjZSB3aGVyZSBhbiBvYmplY3QgYmxvY2tzIHRoZSBsaWdodC4gV2FsayBhcm91bmQgYSB0cmVlIHRvIHNlZSBpdCBtb3ZlISIsIm93bCI6Ik93bHMgaGF2ZSBodWdlIGV5ZXMgdGhhdCBnYXRoZXIgbG90cyBvZiBsaWdodCwgc28gdGhleSBjYW4gc2VlIHdlbGwgYXQgbmlnaHQuIFRoZXkgYXJlIG5vY3R1cm5hbCEiLCJmb3giOiJGb3hlcyBhcmUgbm9jdHVybmFsOiB0aGV5IGh1bnQsIHBsYXkgYW5kIGV4cGxvcmUgYWZ0ZXIgdGhlIHN1biBnb2VzIGRvd24uIiwicmVkX3BhbmRhIjoiUmVkIHBhbmRhcyBhcmUgbW9zdCBhY3RpdmUgYXQgZGF3biBhbmQgZHVzaywgd2hpY2ggc2NpZW50aXN0cyBjYWxsIGNyZXB1c2N1bGFyLiIsInNwcml0ZSI6IkZpcmVmbGllcyBtYWtlIHRoZWlyIG93biBsaWdodCB3aXRoIGEgY2hlbWljYWwgZ2xvdyBjYWxsZWQgYmlvbHVtaW5lc2NlbmNlLiBObyBiYXR0ZXJpZXMgbmVlZGVkISIsIm1vb24iOiJUaGUgbW9vbiBkb2VzIG5vdCBtYWtlIGl0cyBvd24gbGlnaHQuIEl0IHNoaW5lcyBieSByZWZsZWN0aW5nIHN1bmxpZ2h0LiIsImxvdyI6IllvdXIgZ2xvdyBpcyBsb3cuIFJlc3QgYnkgYSBsaXQgY2FtcGZpcmUgb3IgdGhlIHRyZWVob3VzZSB0byByZWNoYXJnZSB5b3VyIGxhbnRlcm4uIn0sImZhY3RzX2N5Y2xlIjpbImxpZ2h0Iiwic2hhZG93Iiwib3dsIiwiZm94IiwicmVkX3BhbmRhIiwic3ByaXRlIiwibW9vbiJdLCJnbGFkZXMiOlt7Im5hbWUiOiJNb3NzeSBIb2xsb3ciLCJ0aXAiOiJTdGFuZCBieSBhIGNhbXBmaXJlIGFuZCBwcmVzcyB5b3VyIGFjdGlvbiBrZXkgdG8gbGlnaHQgaXQsIHRoZW4gbGVhZCB0aGUgc2xlZXB5IGZyaWVuZHMgaG9tZSEiLCJzdGVtIjoibGlnaHQiLCJ0aW1lX2xpbWl0IjoxNDAsInRyZWVob3VzZSI6WzAsLTUuMl0sInAxIjpbLTIsNC44XSwicDIiOlsyLDQuOF0sInNocmluZXMiOlt7IngiOi02LjUsInoiOjEuNX0seyJ4Ijo2LjUsInoiOjEuOH1dLCJjcml0dGVycyI6W3siayI6Im93bCIsIngiOi05LjUsInoiOjMuNX0seyJrIjoiZm94IiwieCI6OSwieiI6NH0seyJrIjoicmVkX3BhbmRhIiwieCI6MCwieiI6MS42fV0sImNvaW5zIjpbeyJ4IjotNCwieiI6My4yfSx7IngiOjQsInoiOjMuNH0seyJ4IjotOCwieiI6LTMuNX0seyJ4Ijo4LCJ6IjotMy41fV0sInRyZWVzIjpbeyJ4IjotOSwieiI6LTIuNSwiciI6MC45fSx7IngiOjksInoiOi0yLjUsInIiOjAuOX0seyJ4IjotMy41LCJ6IjotMC41LCJyIjowLjh9LHsieCI6My44LCJ6IjotMC44LCJyIjowLjh9LHsieCI6LTExLCJ6Ijo1LjUsInIiOjAuN30seyJ4IjoxMSwieiI6LTUuNSwiciI6MC43fSx7IngiOjYsInoiOjUuNiwiciI6MC43fSx7IngiOi02LCJ6IjotNSwiciI6MC45fV19LHsibmFtZSI6IkZveCBCcm9vayIsInRpcCI6IlRoZSBwdXJwbGUgcmluZyBtYXJrcyBhIHR3aW4gY2FtcGZpcmUuIFN0YW5kIGNsb3NlIHRvZ2V0aGVyIGFuZCBwcmVzcyB5b3VyIGFjdGlvbiBrZXlzIGF0IHRoZSBzYW1lIHRpbWUhIiwic3RlbSI6InNoYWRvdyIsInRpbWVfbGltaXQiOjE2MCwidHJlZWhvdXNlIjpbMCwtNS4yXSwicDEiOlstMiw1XSwicDIiOlsyLDVdLCJzaHJpbmVzIjpbeyJ4IjotOCwieiI6Mi41fSx7IngiOjgsInoiOjIuNX0seyJ4IjowLCJ6IjoyLjIsInR3aW4iOnRydWV9XSwiY3JpdHRlcnMiOlt7ImsiOiJvd2wiLCJ4IjotMTAsInoiOi0zfSx7ImsiOiJmb3giLCJ4IjoxMC41LCJ6IjowfSx7ImsiOiJyZWRfcGFuZGEiLCJ4IjotNiwieiI6LTUuNn0seyJrIjoic3ByaXRlIiwieCI6NiwieiI6LTQuNn1dLCJjb2lucyI6W3sieCI6LTUsInoiOjV9LHsieCI6NSwieiI6NX0seyJ4IjotOSwieiI6LTAuNX0seyJ4Ijo5LCJ6Ijo1LjV9LHsieCI6MCwieiI6LTEuNH1dLCJ0cmVlcyI6W3sieCI6LTQuNiwieiI6MC4yLCJyIjoxfSx7IngiOjQuNiwieiI6MC4yLCJyIjoxfSx7IngiOi0xMC41LCJ6Ijo0LCJyIjowLjh9LHsieCI6MTAuNSwieiI6NC41LCJyIjowLjh9LHsieCI6LTgsInoiOi01LjUsInIiOjAuOX0seyJ4Ijo4LjUsInoiOi01LjgsInIiOjAuOX0seyJ4IjotMi41LCJ6IjotMi4yLCJyIjowLjd9LHsieCI6Mi44LCJ6IjotMi42LCJyIjowLjd9LHsieCI6MCwieiI6NS44LCJyIjowLjd9XX0seyJuYW1lIjoiT3dsIENhbm9weSIsInRpcCI6IlR3byB0d2luIGNhbXBmaXJlcyBhbmQgZml2ZSBzbGVlcHkgZnJpZW5kcy4gU2hhcmUgdGhlIHdvcmsgYW5kIGtlZXAgeW91ciBjaGltZSBjb21ibyBnb2luZyEiLCJzdGVtIjoib3dsIiwidGltZV9saW1pdCI6MTg1LCJ0cmVlaG91c2UiOlswLC01LjJdLCJwMSI6Wy0yLDUuMl0sInAyIjpbMiw1LjJdLCJzaHJpbmVzIjpbeyJ4IjotOSwieiI6My41fSx7IngiOjksInoiOjMuNX0seyJ4IjotNC4yLCJ6IjotMS4yLCJ0d2luIjp0cnVlfSx7IngiOjQuMiwieiI6LTEuMiwidHdpbiI6dHJ1ZX1dLCJjcml0dGVycyI6W3siayI6Im93bCIsIngiOi0xMSwieiI6LTIuNX0seyJrIjoiZm94IiwieCI6MTEsInoiOi0yfSx7ImsiOiJyZWRfcGFuZGEiLCJ4IjotOCwieiI6LTUuOH0seyJrIjoic3ByaXRlIiwieCI6Ny41LCJ6IjotNS44fSx7ImsiOiJzcHJpdGUiLCJ4IjowLCJ6IjoyLjR9XSwiY29pbnMiOlt7IngiOi02LCJ6Ijo1LjR9LHsieCI6NiwieiI6NS40fSx7IngiOi0xMSwieiI6MC41fSx7IngiOjExLCJ6IjoxfSx7IngiOjAsInoiOi0xLjZ9LHsieCI6LTIsInoiOjAuNX1dLCJ0cmVlcyI6W3sieCI6LTYuNSwieiI6MC44LCJyIjoxfSx7IngiOjYuNSwieiI6MC44LCJyIjoxfSx7IngiOi0xMS4yLCJ6Ijo1LjQsInIiOjAuOH0seyJ4IjoxMS4yLCJ6Ijo1LjYsInIiOjAuOH0seyJ4IjotNS41LCJ6IjotNC40LCJyIjowLjl9LHsieCI6NS4yLCJ6IjotNC40LCJyIjowLjl9LHsieCI6LTkuNSwieiI6LTEuNiwiciI6MC43fSx7IngiOjkuOCwieiI6LTEuMiwiciI6MC43fSx7IngiOjAsInoiOjAuMiwiciI6MC44fSx7IngiOi0yLjQsInoiOjMuNCwiciI6MC43fSx7IngiOjIuNiwieiI6My44LCJyIjowLjd9XX1dfQ=="
const GAME_TITLE: String = "Midnight Firefly Woods"
const THEME_SKY: String = "#1b1646"
const THEME_GROUND: String = "#2d4a2b"
const THEME_ACCENT: String = "#fbbf24"
const CRIT_COL: Dictionary = {"owl": "#b08968", "fox": "#ea7a2e", "red_panda": "#c2410c", "sprite": "#86efac"}
const CRIT_ASSET: Dictionary = {"owl": "animal_owl", "fox": "animal_fox", "red_panda": "anim_red_panda", "sprite": "creature_forest_sprite"}
const CRIT_H: Dictionary = {"owl": 0.9, "fox": 0.85, "red_panda": 0.9, "sprite": 0.8}
const SCALE_HZ: Array = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98]
var P: Dictionary = {}
var glades: Array = []
var W: Dictionary = {}
var GL: Dictionary = {}
var SH: Dictionary = {}
var CR: Dictionary = {}
var CB: Dictionary = {}
var SC: Dictionary = {}
var KINDS: Dictionary = {}
var FACTS: Dictionary = {}
var FCYC: Array = []
var phase: String = "intro"
var phase_t: float = 0.0
var clock: float = 0.0
var score: int = 0
var score_start: int = 0
var final_score: int = 0
var gi: int = 0
var tries: int = 0
var time_left: float = 0.0
var combo: int = 0
var combo_t: float = 0.0
var home_count: int = 0
var G: Dictionary = {}
var shrines: Array = []
var critters: Array = []
var coins: Array = []
var trees: Array = []
var house: Dictionary = {}
var pl: Array = []
var events: Array = []
var hint: String = ""
var hint_t: float = 0.0
var hint_idx: int = 0
var human_last: Array = [-99.0, -99.0]
var ai_on: bool = true
var ai_t: Array = [0.0, 0.0]
var ai_press_t: Array = [0.0, 0.0]
var ai_goal: Array = [{}, {}]
var prev_act: Array = [false, false]
var prev_tab: bool = false
var prev_r: bool = false
var cam: Camera3D = null
var glade_root: Node3D = null
var hud_title: Label = null
var hud_score: Label = null
var hud_hint: Label = null
var hud_sub: Label = null
var hud_banner: Label = null
var fireflies: Array = []
var fx_list: Array = []
var glow_tex: GradientTexture2D = null
var chime_player: AudioStreamPlayer = null
var chime_gen: AudioStreamGenerator = null
var chime_voices: Array = []
var sfx: Node = null
var shake: float = 0.0
var _tmpl: Dictionary = {}
var _gltf_keep: Array = []
var built_gi: int = -1
var built_tries: int = -1
func _color(hex: String, fallback: Color) -> Color:
	if Color.html_is_valid(hex): return Color.html(hex)
	return fallback
func _f(d: Dictionary, key: String) -> float:
	return float(d[key])
func _ready() -> void:
	var raw: String = Marshalls.base64_to_utf8(PARAMS_B64)
	var parsed: Variant = JSON.parse_string(raw)
	if parsed is Dictionary: P = parsed
	glades = P["glades"] as Array
	W = P["world"] as Dictionary
	GL = P["glow"] as Dictionary
	SH = P["shrine"] as Dictionary
	CR = P["critter"] as Dictionary
	CB = P["combo"] as Dictionary
	SC = P["score"] as Dictionary
	KINDS = P["critter_kinds"] as Dictionary
	FACTS = P["facts"] as Dictionary
	FCYC = P["facts_cycle"] as Array
	if DisplayServer.get_name() != "headless" and not OS.has_feature("movie"):
		if ResourceLoader.exists("res://scripts/sfxr.gd"):
			var sfx_script: Variant = load("res://scripts/sfxr.gd")
			if sfx_script != null:
				sfx = sfx_script.new()
				add_child(sfx)
		chime_player = AudioStreamPlayer.new()
		chime_gen = AudioStreamGenerator.new()
		chime_gen.mix_rate = 22050.0
		chime_gen.buffer_length = 0.2
		chime_player.stream = chime_gen
		add_child(chime_player)
		chime_player.play()
	glow_tex = GradientTexture2D.new()
	var grad := Gradient.new()
	grad.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0.45), Color(1, 1, 1, 0.0)])
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	glow_tex.gradient = grad
	glow_tex.fill = GradientTexture2D.FILL_RADIAL
	glow_tex.fill_from = Vector2(0.5, 0.5)
	glow_tex.fill_to = Vector2(1.0, 0.5)
	glow_tex.width = 128
	glow_tex.height = 128
	_setup_environment()
	_build_decor()
	_build_hud()
	for s in range(2): pl.append(_make_player(s))
	_reset_game()
func _exit_tree() -> void:
	for k in _tmpl.keys():
		var n: Variant = _tmpl[k]
		if n is Node and is_instance_valid(n as Node) and (n as Node).get_parent() == null: (n as Node).free()
	_tmpl.clear()
	_gltf_keep.clear()
	chime_voices.clear()
	if chime_player != null and is_instance_valid(chime_player):
		chime_player.stop()
		chime_player.stream = null
		OS.delay_msec(120)
	chime_player = null
	chime_gen = null
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"): sfx.call("_exit_tree")
	if sfx != null and is_instance_valid(sfx):
		if sfx.get_parent() != null: sfx.get_parent().remove_child(sfx)
		sfx.free()
	sfx = null
	glow_tex = null
# Helpers: materials, meshes, bodies
func _mat(c: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m
func _emit_mat(c: Color, energy: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = energy
	m.roughness = 0.4
	return m
func _glow_mat(c: Color, alpha: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(c.r, c.g, c.b, alpha)
	m.albedo_texture = glow_tex
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m
## Every procedural mesh is decorative or airborne or recessed for the grounding checks, so it carries both metas.
func _mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _tag(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for c in n.get_children(): _tag(c)
func _glow_disc(parent: Node, c: Color, alpha: float, diameter: float, y: float) -> MeshInstance3D:
	var q := QuadMesh.new()
	q.size = Vector2(1.0, 1.0)
	var mi: MeshInstance3D = _mesh(parent, q, _glow_mat(c, alpha), Vector3(0, y, 0))
	mi.rotation_degrees = Vector3(-90, 0, 0)
	mi.scale = Vector3(diameter, diameter, 1.0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi
func _cyl(parent: Node, r_top: float, r_bot: float, h: float, mat: Material, pos: Vector3) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = r_top
	cm.bottom_radius = r_bot
	cm.height = h
	cm.radial_segments = 10
	cm.rings = 1
	return _mesh(parent, cm, mat, pos)
func _cone(parent: Node, r: float, h: float, mat: Material, pos: Vector3, seg: int) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = 0.0
	cm.bottom_radius = r
	cm.height = h
	cm.radial_segments = seg
	return _mesh(parent, cm, mat, pos)
func _sphere(parent: Node, r: float, mat: Material, pos: Vector3) -> MeshInstance3D:
	var sm := SphereMesh.new()
	sm.radius = r
	sm.height = r * 2.0
	sm.radial_segments = 12
	sm.rings = 6
	return _mesh(parent, sm, mat, pos)
func _make_body(body_kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if body_kind == "character":
		var cb := CharacterBody3D.new()
		cb.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
		cb.collision_layer = 2
		cb.collision_mask = 1
		body = cb
	else:
		var sb := StaticBody3D.new()
		sb.collision_layer = 1
		sb.collision_mask = 0
		body = sb
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	return body
func _omni(parent: Node, c: Color, energy: float, rng_m: float, pos: Vector3) -> OmniLight3D:
	var l := OmniLight3D.new()
	l.light_color = c
	l.light_energy = energy
	l.omni_range = rng_m
	l.position = pos
	parent.add_child(l)
	return l
# GLB loading (templates cached unparented, freed in _exit_tree). Only anim_* GLBs have clips.
func _template(id: String) -> Node3D:
	if _tmpl.has(id): return _tmpl[id] as Node3D
	_tmpl[id] = null
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path): return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	_gltf_keep.append(doc)
	_gltf_keep.append(state)
	if doc.append_from_file(ProjectSettings.globalize_path(path), state) != OK: return null
	var scn: Node = doc.generate_scene(state)
	if scn == null: return null
	if not (scn is Node3D):
		scn.free()
		return null
	_disable_physics(scn)
	var probe: Array = []
	_collect_aabb(scn, Transform3D.IDENTITY, probe)
	if probe.is_empty():
		# pantry GLBs ship physics bodies and the importer can drop the visual mesh: rebuild it from the parsed meshes
		for gn in state.get_nodes():
			var g: GLTFNode = gn
			if g.mesh >= 0 and g.mesh < state.get_meshes().size():
				var mi := MeshInstance3D.new()
				mi.mesh = (state.get_meshes()[g.mesh] as GLTFMesh).mesh.get_mesh()
				mi.transform = g.xform
				scn.add_child(mi)
	_tmpl[id] = scn
	return scn as Node3D
func _disable_physics(n: Node) -> void:
	if n is CollisionObject3D:
		var co: CollisionObject3D = n as CollisionObject3D
		co.collision_layer = 0
		co.collision_mask = 0
	for c in n.get_children(): _disable_physics(c)
func _collect_aabb(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D: cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var bb: AABB = cur * (n as MeshInstance3D).get_aabb()
		if acc.is_empty(): acc.append(bb)
		else: acc[0] = (acc[0] as AABB).merge(bb)
	for c in n.get_children(): _collect_aabb(c, cur, acc)
func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer: return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null: return r
	return null
func _play_idle(ap: AnimationPlayer) -> void:
	if ap == null: return
	var pick: String = ""
	for a in ap.get_animation_list():
		var low: String = String(a).to_lower()
		if low == "idle" or (pick == "" and (low.contains("idle") or low.contains("flicker"))): pick = String(a)
	if pick == "" and ap.get_animation_list().size() > 0: pick = String(ap.get_animation_list()[0])
	if pick == "": return
	ap.get_animation(pick).loop_mode = Animation.LOOP_LINEAR
	ap.play(pick)
## Clones the cached GLB, scales to target height, grounds it at y = 0 under holder; returns false so the procedural fallback stays.
func _attach_glb(holder: Node3D, id: String, target_h: float) -> bool:
	var tmpl: Node3D = _template(id)
	if tmpl == null: return false
	var inst: Node3D = tmpl.duplicate() as Node3D
	if inst == null: return false
	var wrap := Node3D.new()
	wrap.add_child(inst)
	var acc: Array = []
	_collect_aabb(inst, Transform3D.IDENTITY, acc)
	if acc.is_empty():
		wrap.free()
		return false
	var bb: AABB = acc[0]
	if bb.size.y > 0.0001: inst.scale = Vector3.ONE * (target_h / bb.size.y)
	acc.clear()
	_collect_aabb(inst, Transform3D.IDENTITY, acc)
	var bb2: AABB = acc[0]
	inst.position = Vector3(-(bb2.position.x + bb2.size.x * 0.5), -bb2.position.y, -(bb2.position.z + bb2.size.z * 0.5))
	holder.add_child(wrap)
	_tag(wrap)
	_play_idle(_find_ap(inst))
	return true
# Environment, backdrop, HUD
func _setup_environment() -> void:
	if has_node("World"): return
	var we := WorldEnvironment.new()
	we.name = "World"
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	var skc: Color = _color(THEME_SKY, Color("#1b1646"))
	sky_mat.sky_top_color = skc.darkened(0.3)
	sky_mat.sky_horizon_color = skc.lerp(Color("#6d4aa8"), 0.55)
	sky_mat.ground_horizon_color = skc.lerp(Color("#6d4aa8"), 0.45)
	sky_mat.ground_bottom_color = skc.darkened(0.4)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#4b4fb0")
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.8
	env.fog_enabled = true
	env.fog_light_color = skc.lerp(Color("#3b2f7a"), 0.4)
	env.fog_density = 0.006
	we.environment = env
	add_child(we)
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("#a9b8ff")
	moon.light_energy = 0.6
	moon.shadow_enabled = true
	add_child(moon)
	moon.rotation_degrees = Vector3(-62, 30, 0)
	cam = Camera3D.new()
	cam.fov = 48.0
	cam.current = true
	cam.position = Vector3(0, 18.5, 12.5)
	add_child(cam)
	cam.look_at(Vector3(0, 0, -1.0))
	var floor_body := _make_body("static", _box_shape(90.0, 1.0, 60.0), Vector3(0, -0.5, 0))
	floor_body.name = "Floor"
	add_child(floor_body)
	var fm := BoxMesh.new()
	fm.size = Vector3(90.0, 1.0, 60.0)
	_mesh(floor_body, fm, _mat(_color(THEME_GROUND, Color("#2d4a2b")), 0.96), Vector3.ZERO)
func _box_shape(sx: float, sy: float, sz: float) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = Vector3(sx, sy, sz)
	return b
func _build_decor() -> void:
	var leaf: StandardMaterial3D = _mat(Color("#1f4d33"), 0.9)
	var bark: StandardMaterial3D = _mat(Color("#4a3322"), 0.95)
	for i in range(34):
		var rx: float = fposmod(sin(float(i) * 12.9898) * 43758.5, 1.0)
		var rz: float = fposmod(sin(float(i) * 78.233) * 24634.6, 1.0)
		var side: int = i % 3
		var x: float = (-17.0 - rx * 8.0) if side == 0 else ((17.0 + rx * 8.0) if side == 1 else (rx - 0.5) * 50.0)
		var z: float = (-11.0 - rz * 10.0) if side == 2 else (rz - 0.4) * 30.0
		var t := Node3D.new()
		t.position = Vector3(x, 0, z)
		t.scale = Vector3.ONE * (1.1 + rx * 0.9)
		add_child(t)
		_cyl(t, 0.3, 0.4, 2.2, bark, Vector3(0, 1.1, 0))
		_cone(t, 1.9, 4.0, leaf, Vector3(0, 3.6, 0), 9)
	for i3 in range(60):
		var ff := _sphere(self, 0.07, _emit_mat(Color("#fff08a"), 3.0), Vector3(0, 1.0, 0))
		ff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fireflies.append({"node": ff, "ax": (fposmod(sin(float(i3) * 4.1) * 999.0, 1.0) - 0.5) * 26.0, "az": (fposmod(sin(float(i3) * 7.7) * 777.0, 1.0) - 0.5) * 15.0, "ph": float(i3) * 0.7, "sp": 0.25 + float(i3 % 5) * 0.08, "ay": 0.6 + float(i3 % 7) * 0.3})
func _style(a: float) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.06, 0.05, 0.16, a)
	sb.border_color = Color(0.98, 0.75, 0.14, 0.85)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	return sb
func _mk_label(size: int, col: Color, align: int, wrap: bool) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_stylebox_override("normal", _style(0.84))
	l.horizontal_alignment = align as HorizontalAlignment
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.clip_text = not wrap
	if wrap: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l
func _build_hud() -> void:
	if has_node("HudLayer"): return
	var layer := CanvasLayer.new()
	layer.name = "HudLayer"
	add_child(layer)
	hud_title = _mk_label(15, Color("#fde68a"), HORIZONTAL_ALIGNMENT_LEFT, false)
	hud_score = _mk_label(15, Color("#fde68a"), HORIZONTAL_ALIGNMENT_RIGHT, false)
	hud_hint = _mk_label(14, Color("#c7d2fe"), HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_sub = _mk_label(14, Color("#fde68a"), HORIZONTAL_ALIGNMENT_CENTER, false)
	hud_banner = _mk_label(26, Color("#fff7ed"), HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_banner.visible = false
	for l in [hud_title, hud_score, hud_hint, hud_sub, hud_banner]: layer.add_child(l)
	_layout_hud()
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	var sx: float = vs.x / 1280.0
	var sy: float = vs.y / 720.0
	hud_title.position = Vector2(12 * sx, 8 * sy)
	hud_score.position = Vector2(vs.x - 188 * sx, 8 * sy)
	hud_score.size = Vector2(176 * sx, 58 * sy)
	hud_title.size = Vector2(160 * sx, 58 * sy)
	hud_hint.position = Vector2(180 * sx, 8 * sy)
	hud_hint.size = Vector2(vs.x - 376 * sx, 58 * sy)
	hud_sub.position = Vector2(180 * sx, vs.y - 48 * sy)
	hud_sub.size = Vector2(vs.x - 420 * sx, 40 * sy)
	hud_banner.position = Vector2(vs.x * 0.2, vs.y * 0.3)
	hud_banner.size = Vector2(vs.x * 0.6, vs.y * 0.26)

# Players, glade building
func _make_player(s: int) -> Dictionary:
	var col: Color = Color("#f59e0b") if s == 0 else Color("#2dd4bf")
	var shape := CapsuleShape3D.new()
	shape.radius = 0.45
	shape.height = 1.2
	var body: CharacterBody3D = _make_body("character", shape, Vector3(0, 0.6, 0)) as CharacterBody3D
	body.name = "Player%d" % (s + 1)
	add_child(body)
	var vis := Node3D.new()
	vis.position = Vector3(0, -0.6, 0)
	body.add_child(vis)
	_cyl(vis, 0.22, 0.42, 0.85, _mat(col, 0.7), Vector3(0, 0.45, 0))
	_sphere(vis, 0.27, _mat(Color("#f5d0b0"), 0.7), Vector3(0, 1.1, 0))
	_cone(vis, 0.3, 0.45, _mat(col, 0.7), Vector3(0, 1.38, 0), 10)
	var lantern := Node3D.new()
	lantern.position = Vector3(0.5, 0, 0.25)
	vis.add_child(lantern)
	var fb := Node3D.new()
	lantern.add_child(fb)
	_cyl(fb, 0.03, 0.03, 1.1, _mat(Color("#4a3322"), 0.9), Vector3(0, 0.55, 0))
	_sphere(fb, 0.16, _emit_mat(Color("#ffe08a"), 3.0), Vector3(0, 1.15, 0))
	var light: OmniLight3D = _omni(lantern, Color("#ffb45a") if s == 0 else Color("#ffc98a"), 2.0, 6.0, Vector3(0, 1.3, 0))
	if _attach_glb(lantern, "anim_cozy_lantern_sway", 1.3): fb.visible = false
	var disc: MeshInstance3D = _glow_disc(self, Color("#ffc266"), 0.4, 6.0, 0.05)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.5
	ring.outer_radius = 0.6
	_mesh(vis, ring, _emit_mat(col, 1.5), Vector3(0, 0.06, 0))
	return {"x": 0.0, "z": 0.0, "vx": 0.0, "vz": 0.0, "face": 0.0, "glow": 1.0, "flare": 0.0, "body": body, "vis": vis, "light": light, "disc": disc}
func _free_glade() -> void:
	if glade_root != null and is_instance_valid(glade_root):
		if glade_root.get_parent() != null: glade_root.get_parent().remove_child(glade_root)
		glade_root.free()
	glade_root = null
func _make_tree_node(r: float) -> Node3D:
	var t := Node3D.new()
	var sc: float = 1.0 + r * 0.45
	_cyl(t, 0.3 * r, 0.42 * r, 3.4 * sc * 0.55, _mat(Color("#4a3322"), 0.95), Vector3(0, 3.4 * sc * 0.275, 0))
	for k in range(3): _cone(t, (1.25 - float(k) * 0.3) * (0.8 + r * 0.55), 1.7 * sc, _mat(Color("#275c3a") if k % 2 == 0 else Color("#1f4d33"), 0.9), Vector3(0, 3.4 * sc * 0.42 + float(k) * 0.95 * sc + 0.4, 0), 9)
	return t
func _build_glade_visuals() -> void:
	_free_glade()
	glade_root = Node3D.new()
	glade_root.name = "Glade"
	add_child(glade_root)
	for tr in trees:
		var t: Dictionary = tr
		var node: Node3D = _make_tree_node(_f(t, "r"))
		node.position = Vector3(_f(t, "x"), 0, _f(t, "z"))
		glade_root.add_child(node)
		var cs := CylinderShape3D.new()
		cs.radius = _f(t, "r")
		cs.height = 3.0
		glade_root.add_child(_make_body("static", cs, Vector3(_f(t, "x"), 1.5, _f(t, "z"))))
	for sh in shrines:
		var s: Dictionary = sh
		var g := Node3D.new()
		g.position = Vector3(_f(s, "x"), 0, _f(s, "z"))
		glade_root.add_child(g)
		var rm := TorusMesh.new()
		rm.inner_radius = 0.55
		rm.outer_radius = 0.95
		_mesh(g, rm, _mat(Color("#6b7280"), 0.9), Vector3(0, 0.18, 0))
		_cyl(g, 0.1, 0.1, 0.9, _mat(Color("#5a3a22"), 0.9), Vector3(0, 0.2, 0)).rotation_degrees = Vector3(0, 0, 90)
		var wisp: MeshInstance3D = _sphere(g, 0.14, _emit_mat(Color("#c4b5fd") if bool(s["twin"]) else Color("#7dd3fc"), 2.5), Vector3(0, 1.5, 0))
		var fire := Node3D.new()
		fire.visible = false
		g.add_child(fire)
		var ffb := Node3D.new()
		fire.add_child(ffb)
		_cone(ffb, 0.28, 0.8, _emit_mat(Color("#ffa94d"), 3.0), Vector3(0, 0.6, 0), 8)
		if _attach_glb(fire, "prop_campfire_cozy", 0.95): ffb.visible = false
		var ring: MeshInstance3D = null
		if bool(s["twin"]):
			var tm := TorusMesh.new()
			tm.inner_radius = _f(SH, "twin_r") * 0.55
			tm.outer_radius = _f(SH, "twin_r") * 0.55 + 0.1
			ring = _mesh(g, tm, _emit_mat(Color("#c4b5fd"), 1.2), Vector3(0, 0.07, 0))
		s["node"] = g
		s["fire"] = fire
		s["wisp"] = wisp
		s["light"] = _omni(g, Color("#ff9a3c"), 0.0, _f(SH, "glow_r") * 1.4, Vector3(0, 1.3, 0))
		s["disc"] = _glow_disc(g, Color("#ffb347"), 0.0, _f(SH, "glow_r") * 2.0, 0.05)
		s["twin_ring"] = ring
		s["lit_at"] = -99.0
	for cr in critters:
		var c: Dictionary = cr
		var kd: String = String(c["k"])
		var cn := Node3D.new()
		cn.position = Vector3(_f(c, "x"), 0, _f(c, "z"))
		glade_root.add_child(cn)
		var inner := Node3D.new()
		cn.add_child(inner)
		var fb := Node3D.new()
		inner.add_child(fb)
		var cmat: StandardMaterial3D = _mat(_color(String(CRIT_COL.get(kd, "#ea7a2e")), Color("#ea7a2e")), 0.8)
		_sphere(fb, 0.34, cmat, Vector3(0, 0.38, 0)).scale = Vector3(1.0, 0.9, 1.2)
		_sphere(fb, 0.22, cmat, Vector3(0, 0.62, 0.3))
		if _attach_glb(inner, String(CRIT_ASSET.get(kd, "animal_fox")), float(CRIT_H.get(kd, 0.85))): fb.visible = false
		var mk_mat: StandardMaterial3D = _emit_mat(Color("#7dd3fc"), 2.5)
		c["node"] = cn
		c["inner"] = inner
		c["marker"] = _sphere(cn, 0.1, mk_mat, Vector3(0, 1.5, 0))
		c["mk_mat"] = mk_mat
		c["ph"] = float(glade_root.get_child_count()) * 0.9
		c["fly"] = float((KINDS.get(kd, {"fly": 0.0}) as Dictionary).get("fly", 0.0))
	for co in coins:
		var cd: Dictionary = co
		var n := Node3D.new()
		n.position = Vector3(_f(cd, "x"), 0.9, _f(cd, "z"))
		glade_root.add_child(n)
		var spin := Node3D.new()
		n.add_child(spin)
		var fb2 := Node3D.new()
		spin.add_child(fb2)
		_cyl(fb2, 0.34, 0.34, 0.1, _emit_mat(Color("#f5b73b"), 1.4), Vector3.ZERO).rotation_degrees = Vector3(90, 0, 0)
		if _attach_glb(spin, "plat_star_coin", 0.7): fb2.visible = false
		cd["node"] = n
		cd["spin"] = spin
	var hn := Node3D.new()
	hn.position = Vector3(_f(house, "x"), 0, _f(house, "z") - 0.2)
	glade_root.add_child(hn)
	var hfb := Node3D.new()
	hn.add_child(hfb)
	_cyl(hfb, 0.8, 1.1, 3.4, _mat(Color("#4a3322"), 0.95), Vector3(0, 1.7, 0))
	var hut := BoxMesh.new()
	hut.size = Vector3(2.4, 1.5, 2.2)
	_mesh(hfb, hut, _mat(Color("#8b5e3c"), 0.9), Vector3(0, 4.1, 0))
	_cone(hfb, 1.9, 1.2, _mat(Color("#9a3b3b"), 0.8), Vector3(0, 5.4, 0), 4)
	if _attach_glb(hn, "prop_treehouse_cozy", 5.4): hfb.visible = false
	house["light"] = _omni(hn, Color("#ffb45a"), 0.9, 10.0, Vector3(0, 3.6, 2.4))
	_glow_disc(hn, Color("#ffc66b"), 0.28, (_f(CR, "home_r") + 1.5) * 2.0, 0.05)
	_tag(glade_root)
	built_gi = gi
	built_tries = tries
# Rules (mirror of the web Game class)
func _reset_game() -> void:
	clock = 0.0
	events = []
	score = 0
	score_start = 0
	tries = 0
	phase = "intro"
	phase_t = 0.0
	human_last = [-99.0, -99.0]
	ai_t = [0.0, 0.0]
	ai_goal = [{}, {}]
	ai_press_t = [0.0, 0.0]
	combo = 0
	combo_t = 0.0
	final_score = 0
	hint = String(P["controls"])
	hint_t = 0.0
	hint_idx = 0
	_load_glade(0)
func _load_glade(i: int) -> void:
	gi = i
	G = glades[i] as Dictionary
	shrines = []
	for sv in (G["shrines"] as Array):
		var sd: Dictionary = sv
		shrines.append({"x": float(sd["x"]), "z": float(sd["z"]), "twin": bool(sd.get("twin", false)), "lit": false, "pend0": -99.0, "pend1": -99.0})
	critters = []
	for cv in (G["critters"] as Array):
		var cd: Dictionary = cv
		critters.append({"k": String(cd["k"]), "x": float(cd["x"]), "z": float(cd["z"]), "state": "idle", "leader": -1, "lit_t": 0.0, "slot": -1, "face": 0.0})
	coins = []
	for kv in (G.get("coins", []) as Array):
		var kd: Dictionary = kv
		coins.append({"x": float(kd["x"]), "z": float(kd["z"]), "got": false})
	trees = []
	for tv in (G.get("trees", []) as Array):
		var td: Dictionary = tv
		trees.append({"x": float(td["x"]), "z": float(td["z"]), "r": float(td["r"])})
	var th: Array = G["treehouse"] as Array
	house = {"x": float(th[0]), "z": float(th[1]), "r": 1.5}
	var starts: Array = [G["p1"], G["p2"]]
	for s in range(2):
		var p: Dictionary = pl[s]
		var st: Array = starts[s] as Array
		p["x"] = float(st[0])
		p["z"] = float(st[1])
		p["vx"] = 0.0
		p["vz"] = 0.0
		p["glow"] = _f(GL, "start")
		p["flare"] = 0.0
		(p["body"] as CharacterBody3D).position = Vector3(float(st[0]), 0.6, float(st[1]))
	time_left = float(G["time_limit"])
	home_count = 0
	combo = 0
	combo_t = 0.0
	score_start = score
	_build_glade_visuals()
func _set_phase(p: String) -> void:
	phase = p
	phase_t = 0.0
func _say(key: String) -> void:
	if FACTS.has(key):
		hint = String(FACTS[key])
		hint_t = _f(P, "hint_hold")
func _radius(p: Dictionary) -> float:
	return (_f(GL, "min_radius") + (_f(GL, "max_radius") - _f(GL, "min_radius")) * _f(p, "glow")) * (1.0 + _f(GL, "flare_boost") * _f(p, "flare"))
func _lit_count() -> int:
	var n: int = 0
	for sh in shrines:
		if bool((sh as Dictionary)["lit"]): n += 1
	return n
func _mult() -> float:
	return minf(_f(CB, "cap"), 1.0 + float(maxi(0, combo - 1)) * _f(CB, "step"))
func _award(base: float) -> int:
	if combo_t > 0.0: combo += 1
	else: combo = 1
	combo_t = _f(CB, "window")
	var gain: int = roundi(base * _mult())
	score += gain
	return gain
func _dist(ax: float, az: float, bx: float, bz: float) -> float:
	return Vector2(ax - bx, az - bz).length()
func _is_lit(x: float, z: float) -> bool:
	for s in range(2):
		var p: Dictionary = pl[s]
		if _dist(_f(p, "x"), _f(p, "z"), x, z) <= _radius(p) + 0.3: return true
	for sh in shrines:
		var d: Dictionary = sh
		if bool(d["lit"]) and _dist(_f(d, "x"), _f(d, "z"), x, z) <= _f(SH, "glow_r"): return true
	return _dist(_f(house, "x"), _f(house, "z"), x, z) <= _f(CR, "home_r") + 1.5
func _near_recharge(p: Dictionary) -> bool:
	for sh in shrines:
		var d: Dictionary = sh
		if bool(d["lit"]) and _dist(_f(d, "x"), _f(d, "z"), _f(p, "x"), _f(p, "z")) <= _f(SH, "press_r") + 1.2: return true
	return _dist(_f(house, "x"), _f(house, "z"), _f(p, "x"), _f(p, "z")) <= _f(CR, "home_r")
func _push_out(o: Dictionary, rr: float) -> void:
	for tr in trees:
		var t: Dictionary = tr
		var dx: float = _f(o, "x") - _f(t, "x")
		var dz: float = _f(o, "z") - _f(t, "z")
		var d: float = Vector2(dx, dz).length()
		var m: float = _f(t, "r") + rr
		if d < m:
			if d > 0.0001:
				o["x"] = _f(t, "x") + dx / d * m
				o["z"] = _f(t, "z") + dz / d * m
			else: o["x"] = _f(t, "x") + m
	var hx: float = _f(o, "x") - _f(house, "x")
	var hz: float = _f(o, "z") - _f(house, "z")
	var hd: float = Vector2(hx, hz).length()
	var hm: float = _f(house, "r") + rr
	if hd < hm and hd > 0.0001:
		o["x"] = _f(house, "x") + hx / hd * hm
		o["z"] = _f(house, "z") + hz / hd * hm
	o["x"] = clampf(_f(o, "x"), -_f(W, "hx"), _f(W, "hx"))
	o["z"] = clampf(_f(o, "z"), -_f(W, "hz"), _f(W, "hz"))
func _move_player(s: int, inp: Dictionary, dt: float) -> void:
	var p: Dictionary = pl[s]
	var mx: float = float(inp["mx"])
	var mz: float = float(inp["mz"])
	var ln: float = Vector2(mx, mz).length()
	if ln > 1.0:
		mx /= ln
		mz /= ln
	var k: float = minf(1.0, _f(P, "accel") * dt)
	p["vx"] = _f(p, "vx") + (mx * _f(P, "speed") - _f(p, "vx")) * k
	p["vz"] = _f(p, "vz") + (mz * _f(P, "speed") - _f(p, "vz")) * k
	var body: CharacterBody3D = p["body"] as CharacterBody3D
	body.velocity = Vector3(_f(p, "vx"), 0.0, _f(p, "vz"))
	body.move_and_slide()
	p["x"] = body.position.x
	p["z"] = body.position.z
	_push_out(p, _f(P, "player_r"))
	body.position = Vector3(_f(p, "x"), 0.6, _f(p, "z"))
	if Vector2(_f(p, "vx"), _f(p, "vz")).length() > 0.3: p["face"] = atan2(_f(p, "vx"), _f(p, "vz"))
func _sim(dt0: float, ins_in: Array) -> void:
	var dt: float = minf(dt0, 0.05)
	clock += dt
	events = []
	var ins: Array = [ins_in[0], ins_in[1]]
	var any: bool = false
	for s in range(2):
		if bool((ins[s] as Dictionary)["has"]):
			human_last[s] = clock
			any = true
	if ai_on and clock - float(human_last[1]) > _f(P, "ai_free_lock"): ins[1] = _ai_input(dt, 1)
	if phase == "intro":
		phase_t += dt
		if any or phase_t > _f(P, "intro_auto"):
			_set_phase("play")
			events.append({"t": "start"})
			hint = String(P["controls"])
			hint_t = _f(P, "hint_hold")
	_move_player(0, ins[0] as Dictionary, dt)
	_move_player(1, ins[1] as Dictionary, dt)
	if phase == "play": _play_step(dt, ins)
	elif phase == "clear":
		phase_t += dt
		if phase_t > _f(P, "clear_delay"):
			if gi + 1 < glades.size():
				_load_glade(gi + 1)
				_set_phase("play")
				hint = String(G["tip"])
				hint_t = _f(P, "hint_hold")
				events.append({"t": "start"})
			else:
				final_score = score
				_set_phase("win")
				events.append({"t": "win"})
	elif phase == "retry":
		phase_t += dt
		if phase_t > _f(P, "retry_delay"):
			score = score_start
			tries += 1
			_load_glade(gi)
			_set_phase("play")
			hint = String(G["tip"])
			hint_t = _f(P, "hint_hold")
			events.append({"t": "start"})
	elif phase == "win":
		phase_t += dt
		if phase_t > _f(P, "win_delay"): _reset_game()
func _play_step(dt: float, ins: Array) -> void:
	time_left -= dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0: combo = 0
	for s in range(2):
		var p: Dictionary = pl[s]
		var moving: bool = Vector2(_f(p, "vx"), _f(p, "vz")).length() > 0.5
		var g: float = _f(p, "glow")
		g -= (_f(GL, "drain_move") if moving else _f(GL, "drain_idle")) * dt
		if _near_recharge(p): g += _f(GL, "recharge") * dt
		p["glow"] = clampf(g, 0.0, 1.0)
		p["flare"] = maxf(0.0, _f(p, "flare") - dt / _f(GL, "flare_time"))
		if bool((ins[s] as Dictionary)["act"]): _do_action(s)
	_update_critters(dt)
	for i in range(coins.size()):
		var c: Dictionary = coins[i]
		if bool(c["got"]): continue
		for s2 in range(2):
			var p2: Dictionary = pl[s2]
			if _dist(_f(p2, "x"), _f(p2, "z"), _f(c, "x"), _f(c, "z")) < _f(P, "player_r") + 0.7:
				c["got"] = true
				var gain: int = _award(_f(SC, "coin"))
				for q in range(2): (pl[q] as Dictionary)["glow"] = minf(1.0, _f(pl[q] as Dictionary, "glow") + _f(GL, "coin") * 0.5)
				events.append({"t": "coin", "x": c["x"], "z": c["z"], "i": i, "gain": gain})
				break
	hint_t -= dt
	if hint_t <= 0.0:
		hint_idx = (hint_idx + 1) % (FCYC.size() + 1)
		if hint_idx == 0: hint = String(G["tip"])
		else: hint = String(FACTS.get(String(FCYC[hint_idx - 1]), G["tip"]))
		hint_t = _f(P, "hint_period")
	if _lit_count() == shrines.size() and home_count == critters.size():
		var avg: float = (_f(pl[0] as Dictionary, "glow") + _f(pl[1] as Dictionary, "glow")) / 2.0
		var bonus: int = roundi(_f(SC, "clear")) + roundi(maxf(0.0, time_left) * _f(SC, "time_per_s")) + roundi(avg * _f(SC, "glow_bonus"))
		score += bonus
		_set_phase("clear")
		events.append({"t": "clear", "bonus": bonus, "last": gi + 1 >= glades.size()})
		var stem: String = String(G.get("stem", ""))
		if FACTS.has(stem): hint = String(FACTS[stem])
		hint_t = _f(P, "hint_hold")
	elif time_left <= 0.0:
		time_left = 0.0
		_set_phase("retry")
		events.append({"t": "retry"})
		hint = "The moon went behind a cloud. Rest a moment, then try this glade again!"
		hint_t = 99.0
func _do_action(s: int) -> void:
	var p: Dictionary = pl[s]
	var cost: float = _f(GL, "cost")
	var best: int = -1
	var bd: float = 1000000.0
	for i in range(shrines.size()):
		var sh: Dictionary = shrines[i]
		if bool(sh["lit"]): continue
		var d: float = _dist(_f(sh, "x"), _f(sh, "z"), _f(p, "x"), _f(p, "z"))
		if d <= _f(SH, "press_r") and d < bd:
			best = i
			bd = d
	if best >= 0:
		var shr: Dictionary = shrines[best]
		if _f(p, "glow") < cost:
			events.append({"t": "dim", "s": s})
			_say("low")
			return
		if not bool(shr["twin"]):
			_light_shrine(best, [s])
			return
		shr["pend%d" % s] = clock
		var o: int = 1 - s
		var op: Dictionary = pl[o]
		if clock - _f(shr, "pend%d" % o) <= _f(SH, "twin_window") and _dist(_f(op, "x"), _f(op, "z"), _f(shr, "x"), _f(shr, "z")) <= _f(SH, "twin_r") and _f(op, "glow") >= cost: _light_shrine(best, [0, 1])
		else: events.append({"t": "twin_wait", "x": shr["x"], "z": shr["z"], "i": best})
	elif _f(p, "glow") > _f(GL, "flare_cost"):
		p["flare"] = 1.0
		p["glow"] = _f(p, "glow") - _f(GL, "flare_cost")
		events.append({"t": "flare", "s": s, "x": p["x"], "z": p["z"]})
func _light_shrine(i: int, who: Array) -> void:
	var sh: Dictionary = shrines[i]
	sh["lit"] = true
	sh["lit_at"] = clock
	for w in who:
		var pw: Dictionary = pl[int(w)]
		pw["glow"] = maxf(0.0, _f(pw, "glow") - _f(GL, "cost"))
	var gain: int = _award(_f(SC, "twin") if who.size() > 1 else _f(SC, "shrine"))
	events.append({"t": "shrine", "x": sh["x"], "z": sh["z"], "i": i, "n": _lit_count(), "gain": gain, "twin": who.size() > 1})
	_say("light")
func _followers(s: int) -> int:
	var n: int = 0
	for cr in critters:
		var c: Dictionary = cr
		if String(c["state"]) == "follow" and int(c["leader"]) == s: n += 1
	return n
func _home_spot(slot: int) -> Vector2:
	var n: int = maxi(2, critters.size())
	var a: float = PI * (0.12 + 0.76 * float(slot) / float(n - 1))
	return Vector2(_f(house, "x") + cos(a) * 2.9, _f(house, "z") + 1.6 + sin(a) * 1.5)
func _update_critters(dt: float) -> void:
	var rank: Array = [0, 0]
	var counts: Array = [_followers(0), _followers(1)]
	for i in range(critters.size()):
		var c: Dictionary = critters[i]
		var kind: Dictionary = KINDS.get(String(c["k"]), KINDS["fox"]) as Dictionary
		var st: String = String(c["state"])
		if st == "idle":
			for s in range(2):
				var p: Dictionary = pl[s]
				if int(counts[s]) >= int(CR["max_followers"]): continue
				if _dist(_f(p, "x"), _f(p, "z"), _f(c, "x"), _f(c, "z")) <= _radius(p) * _f(CR, "wake_scale"):
					c["state"] = "follow"
					c["leader"] = s
					c["lit_t"] = 0.0
					counts[s] = int(counts[s]) + 1
					events.append({"t": "wake", "x": c["x"], "z": c["z"], "k": c["k"], "i": i})
					_say(String(c["k"]))
					break
		elif st == "follow":
			var lead: int = int(c["leader"])
			var L: Dictionary = pl[lead]
			if _is_lit(_f(c, "x"), _f(c, "z")): c["lit_t"] = 0.0
			else: c["lit_t"] = _f(c, "lit_t") + dt
			if _f(c, "lit_t") > _f(CR, "lose_after"):
				c["state"] = "idle"
				c["leader"] = -1
				events.append({"t": "sleepy", "x": c["x"], "z": c["z"], "k": c["k"], "i": i})
				continue
			var gap: float = _f(CR, "follow_gap") * (1.0 + float(rank[lead]) * 0.85)
			rank[lead] = int(rank[lead]) + 1
			var dx: float = _f(L, "x") - _f(c, "x")
			var dz: float = _f(L, "z") - _f(c, "z")
			var d: float = Vector2(dx, dz).length()
			if d > gap:
				var sp: float = minf(_f(kind, "speed"), 1.5 + (d - gap) * 3.0)
				var stp: float = minf(sp * dt, d - gap)
				c["x"] = _f(c, "x") + dx / d * stp
				c["z"] = _f(c, "z") + dz / d * stp
				c["face"] = atan2(dx, dz)
			_push_out(c, 0.3)
			if _dist(_f(house, "x"), _f(house, "z"), _f(c, "x"), _f(c, "z")) < _f(CR, "home_r") or _dist(_f(house, "x"), _f(house, "z"), _f(L, "x"), _f(L, "z")) < _f(CR, "home_r"):
				c["state"] = "home"
				c["slot"] = home_count
				home_count += 1
				c["leader"] = -1
				var gain: int = _award(_f(SC, "critter"))
				for q in range(2): (pl[q] as Dictionary)["glow"] = minf(1.0, _f(pl[q] as Dictionary, "glow") + _f(GL, "home"))
				events.append({"t": "home", "x": c["x"], "z": c["z"], "k": c["k"], "i": i, "n": home_count, "gain": gain})
		elif st == "home":
			var hs: Vector2 = _home_spot(int(c["slot"]))
			var hdx: float = hs.x - _f(c, "x")
			var hdz: float = hs.y - _f(c, "z")
			var hd: float = Vector2(hdx, hdz).length()
			if hd > 0.05:
				var hstp: float = minf(_f(kind, "speed") * dt, hd)
				c["x"] = _f(c, "x") + hdx / hd * hstp
				c["z"] = _f(c, "z") + hdz / hd * hstp
				c["face"] = atan2(hdx, hdz)

# AI buddy (slot 1)
func _nearest(list: Array, want: String) -> Dictionary:
	var best: Dictionary = {}
	var bd: float = 1000000.0
	var p: Dictionary = pl[1]
	for i in range(list.size()):
		var o: Dictionary = list[i]
		if want == "lit" and not bool(o["lit"]): continue
		if want == "unlit" and bool(o["lit"]): continue
		if want == "unlit_ready":
			if bool(o["lit"]): continue
			if bool(o["twin"]) and _dist(_f(pl[0] as Dictionary, "x"), _f(pl[0] as Dictionary, "z"), _f(o, "x"), _f(o, "z")) > _f(SH, "twin_r") * 1.5: continue
		if want == "idle" and String(o["state"]) != "idle": continue
		if want == "coin" and bool(o["got"]): continue
		var d: float = _dist(_f(o, "x"), _f(o, "z"), _f(p, "x"), _f(p, "z"))
		if d < bd:
			bd = d
			best = {"x": o["x"], "z": o["z"], "i": i, "d": d}
	return best
func _pick_goal(s: int) -> Dictionary:
	var p: Dictionary = pl[s]
	var hx: float = _f(house, "x")
	var hz: float = _f(house, "z")
	if _f(p, "glow") < 0.22:
		var sh: Dictionary = _nearest(shrines, "lit")
		if not sh.is_empty() and float(sh["d"]) < _dist(hx, hz, _f(p, "x"), _f(p, "z")): return {"kind": "rest", "x": sh["x"], "z": sh["z"], "stop": 1.1, "i": -1}
		return {"kind": "rest", "x": hx, "z": hz + 2.2, "stop": 1.2, "i": -1}
	if _followers(s) > 0: return {"kind": "home", "x": hx, "z": hz + 1.2, "stop": 0.3, "i": -1}
	var un: Dictionary = _nearest(shrines, "unlit_ready")
	if not un.is_empty(): return {"kind": "shrine", "x": un["x"], "z": un["z"], "stop": 1.0, "i": un["i"]}
	var cr: Dictionary = _nearest(critters, "idle")
	if not cr.is_empty(): return {"kind": "critter", "x": cr["x"], "z": cr["z"], "stop": maxf(0.9, _radius(p) * 0.45), "i": -1}
	var co: Dictionary = _nearest(coins, "coin")
	if not co.is_empty(): return {"kind": "coin", "x": co["x"], "z": co["z"], "stop": 0.2, "i": -1}
	var tw: Dictionary = _nearest(shrines, "unlit")
	if not tw.is_empty(): return {"kind": "shrine", "x": tw["x"], "z": tw["z"], "stop": 1.0, "i": tw["i"]}
	return {"kind": "home", "x": hx, "z": hz + 2.4, "stop": 1.2, "i": -1}
func _ai_input(dt: float, s: int) -> Dictionary:
	var out: Dictionary = {"mx": 0.0, "mz": 0.0, "act": false, "has": false}
	if phase != "play": return out
	var p: Dictionary = pl[s]
	ai_t[s] = float(ai_t[s]) - dt
	ai_press_t[s] = float(ai_press_t[s]) - dt
	if float(ai_t[s]) <= 0.0 or (ai_goal[s] as Dictionary).is_empty():
		ai_t[s] = 0.3
		ai_goal[s] = _pick_goal(s)
	var goal: Dictionary = ai_goal[s] as Dictionary
	var gx: float = float(goal["x"])
	var gz: float = float(goal["z"])
	var dx: float = gx - _f(p, "x")
	var dz: float = gz - _f(p, "z")
	var d: float = Vector2(dx, dz).length()
	if d > float(goal["stop"]):
		dx /= d
		dz /= d
		var ax: float = dx
		var az: float = dz
		for tr in trees:
			var t: Dictionary = tr
			var ox: float = _f(t, "x") - _f(p, "x")
			var oz: float = _f(t, "z") - _f(p, "z")
			var od: float = Vector2(ox, oz).length()
			if od < _f(t, "r") + 1.5 and ox * dx + oz * dz > 0.0:
				var side: float = -1.0 if dx * oz - dz * ox >= 0.0 else 1.0
				ax += -dz * side * 1.4
				az += dx * side * 1.4
		var n: float = maxf(0.0001, Vector2(ax, az).length())
		out["mx"] = ax / n
		out["mz"] = az / n
	if String(goal["kind"]) == "shrine" and d <= _f(SH, "press_r") * 0.85 and float(ai_press_t[s]) <= 0.0:
		var idx: int = int(goal["i"])
		if idx >= 0 and idx < shrines.size():
			var shr: Dictionary = shrines[idx]
			var op: Dictionary = pl[1 - s]
			if not bool(shr["lit"]) and _f(p, "glow") >= _f(GL, "cost") and (not bool(shr["twin"]) or _dist(_f(op, "x"), _f(op, "z"), _f(shr, "x"), _f(shr, "z")) <= _f(SH, "twin_r")):
				out["act"] = true
				ai_press_t[s] = _f(P, "ai_press")
	return out
# Input (P1: WASD + Space, P2: arrows + Enter, gamepads, Tab = AI buddy, R = reset)
func _read_human(s: int) -> Dictionary:
	var ax: float = 0.0
	var ay: float = 0.0
	var act_now: bool = false
	if s == 0:
		var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
		var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
		var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
		var d: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
		ax = (1.0 if r else 0.0) - (1.0 if l else 0.0)
		ay = (1.0 if d else 0.0) - (1.0 if u else 0.0)
		act_now = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump")
	else:
		ax = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
		ay = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)
		act_now = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	for dev in Input.get_connected_joypads():
		if int(dev) % 2 != s: continue
		ax += Input.get_joy_axis(dev, JOY_AXIS_LEFT_X) if absf(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)) >= 0.2 else 0.0
		ay += Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y) if absf(Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)) >= 0.2 else 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_A): act_now = true
	ax = clampf(ax, -1.0, 1.0)
	ay = clampf(ay, -1.0, 1.0)
	var act_edge: bool = act_now and not bool(prev_act[s])
	prev_act[s] = act_now
	var has: bool = absf(ax) + absf(ay) > 0.01 or act_edge
	return {"mx": ax, "mz": ay, "act": act_edge, "has": has}
func _physics_process(delta: float) -> void:
	if pl.size() < 2: return
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab: ai_on = not ai_on
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r: _reset_game()
	prev_r = r_now
	_sim(delta, [_read_human(0), _read_human(1)])
	_handle_events()
# Events, chime audio, VFX
func _bell(freq: float, vol: float, delay: float) -> void:
	if chime_player == null: return
	if chime_voices.size() > 12: chime_voices.pop_front()
	chime_voices.append({"f": freq, "v": vol, "t": -delay})
func _sfx(kind_name: String) -> void:
	if is_instance_valid(sfx) and sfx.has_method("play_sfx"): sfx.call("play_sfx", kind_name)
func _burst(pos: Vector3, c: Color, size: float) -> void:
	var m := _glow_disc(self, c, 0.9, 1.0, 0.1)
	m.position = Vector3(pos.x, 0.12, pos.z)
	fx_list.append({"node": m, "t": 0.0, "size": size * 2.0})
func _chord(n: int, steps: Array, vol: float, gap: float) -> void:
	for k in range(steps.size()): _bell(float(SCALE_HZ[(n + int(steps[k])) % SCALE_HZ.size()]), vol, float(k) * gap)
func _handle_events() -> void:
	for ev in events:
		var e: Dictionary = ev
		var t: String = String(e["t"])
		if t == "shrine":
			_chord(int(e["n"]) + gi * 2, [0, 2, 4], 0.12, 0.12)
			_burst(Vector3(float(e["x"]), 0, float(e["z"])), Color("#ffb347"), 1.6 if bool(e["twin"]) else 1.2)
			shake = 0.15
		elif t == "home":
			_chord(int(e["n"]) + 2, [0, 3], 0.13, 0.14)
			_burst(Vector3(float(e["x"]), 0, float(e["z"])), Color("#ffe27a"), 1.2)
		elif t == "wake":
			_bell(440.0, 0.06, 0.0)
			_burst(Vector3(float(e["x"]), 0, float(e["z"])), Color("#7dd3fc"), 0.8)
		elif t == "coin":
			_sfx("coin")
			_bell(1046.5 + float(combo) * 40.0, 0.07, 0.0)
		elif t == "flare": _bell(880.0, 0.05, 0.0)
		elif t == "dim": _bell(220.0, 0.05, 0.0)
		elif t == "twin_wait": _bell(392.0, 0.07, 0.0)
		elif t == "clear" or t == "win":
			_chord(0, [0, 2, 4, 5, 7], 0.12, 0.16)
			_sfx("victory")
		elif t == "retry": _chord(0, [4, 3, 1, 0], 0.08, 0.24)
		elif t == "start": _chord(0, [0, 2], 0.1, 0.15)
func _fill_chime() -> void:
	if chime_player == null or not chime_player.playing: return
	var pb: AudioStreamGeneratorPlayback = chime_player.get_stream_playback() as AudioStreamGeneratorPlayback
	if pb == null: return
	var frames: int = pb.get_frames_available()
	var sr: float = chime_gen.mix_rate
	var dt: float = 1.0 / sr
	for _i in range(frames):
		var s: float = 0.0
		for v in chime_voices:
			var d: Dictionary = v
			var t: float = float(d["t"])
			if t >= 0.0:
				var f: float = float(d["f"])
				var env: float = exp(-t * 3.0)
				s += float(d["v"]) * env * (sin(TAU * f * t) + 0.28 * sin(TAU * f * 2.76 * t))
			d["t"] = t + dt
		pb.push_frame(Vector2(s, s))
	var keep: Array = []
	for v2 in chime_voices:
		if float((v2 as Dictionary)["t"]) < 1.8: keep.append(v2)
	chime_voices = keep
# Visual sync + HUD
func _fmt_time(t: float) -> String:
	var s: int = maxi(0, ceili(t))
	return "%d:%02d" % [s / 60, s % 60]
func _banner_text() -> String:
	if phase == "intro": return "%s\nPress any key to start" % GAME_TITLE
	if phase == "clear": return "Glade %d glows!\nAll fires lit, all friends home. Score %d" % [gi + 1, score]
	if phase == "retry": return "The moon is resting\nNo worries, the fireflies will help you try again."
	if phase == "win": return "The woods are glowing!\nEvery friend is safe in the treehouse. Final score %d\nPress R to play again" % final_score
	return ""
func _update_hud() -> void:
	_layout_hud()
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_banner.size = Vector2(vs.x * 0.6, vs.y * 0.26)
	hud_title.text = "GLADE %d/%d\n%s" % [gi + 1, glades.size(), String(G["name"])]
	var cmb: String = "Chime combo x%.2f" % _mult() if combo > 1 else "Chime combo"
	hud_score.text = "SCORE %d\n%s" % [score, cmb]
	hud_hint.text = hint
	hud_sub.text = "Fires %d/%d | Friends %d/%d | Moon %s | Glow P1 %d%% P2 %d%% | Buddy %s" % [_lit_count(), shrines.size(), home_count, critters.size(), _fmt_time(time_left), roundi(_f(pl[0] as Dictionary, "glow") * 100.0), roundi(_f(pl[1] as Dictionary, "glow") * 100.0), "ON" if ai_on else "off"]
	var bt: String = _banner_text()
	hud_banner.text = bt
	hud_banner.visible = bt != ""
func _process(delta: float) -> void:
	if pl.size() < 2 or cam == null: return
	var t: float = clock
	if built_gi != gi or built_tries != tries: _build_glade_visuals()
	for s in range(2):
		var p: Dictionary = pl[s]
		var vis: Node3D = p["vis"] as Node3D
		vis.rotation.y = _f(p, "face")
		var spd: float = Vector2(_f(p, "vx"), _f(p, "vz")).length()
		vis.position.y = -0.6 + absf(sin(t * 9.0 + float(s))) * 0.07 * minf(1.0, spd / 3.0)
		var rad: float = _radius(p)
		var disc: MeshInstance3D = p["disc"] as MeshInstance3D
		disc.position = Vector3(_f(p, "x"), 0.05, _f(p, "z"))
		disc.scale = Vector3(rad * 2.0, rad * 2.0, 1.0)
		var light: OmniLight3D = p["light"] as OmniLight3D
		light.light_energy = 1.2 + 2.2 * _f(p, "glow") + 1.5 * _f(p, "flare")
		light.omni_range = rad * 1.9 + 2.0
	for sh in shrines:
		var d: Dictionary = sh
		if not d.has("node"): continue
		var lit: bool = bool(d["lit"])
		var k: float = clampf((t - _f(d, "lit_at")) / 0.6, 0.0, 1.0) if lit else 0.0
		var fire: Node3D = d["fire"] as Node3D
		fire.visible = lit
		fire.scale = Vector3.ONE * (0.4 + 0.6 * k if lit else 0.01)
		var wisp: MeshInstance3D = d["wisp"] as MeshInstance3D
		wisp.visible = not lit
		wisp.position.y = 1.4 + sin(t * 2.0) * 0.15
		(d["light"] as OmniLight3D).light_energy = (1.8 + sin(t * 11.0) * 0.2) * k
		var dm: MeshInstance3D = d["disc"] as MeshInstance3D
		var dmat: StandardMaterial3D = dm.material_override as StandardMaterial3D
		dmat.albedo_color = Color(1.0, 0.7, 0.28, 0.34 * k)
		if d["twin_ring"] != null: (d["twin_ring"] as MeshInstance3D).visible = not lit
	for cr in critters:
		var c: Dictionary = cr
		if not c.has("node"): continue
		var node: Node3D = c["node"] as Node3D
		var inner: Node3D = c["inner"] as Node3D
		var st: String = String(c["state"])
		var moving: bool = st == "follow" or (st == "home" and Vector2(_f(c, "x") - node.position.x, _f(c, "z") - node.position.z).length() > 0.04)
		var ph: float = _f(c, "ph")
		var bob: float = absf(sin(t * 10.0 + ph)) * 0.16 if moving else sin(t * 2.0 + ph) * 0.03
		node.position = Vector3(_f(c, "x"), _f(c, "fly") * 0.55 + bob, _f(c, "z"))
		inner.rotation.y = lerp_angle(inner.rotation.y, _f(c, "face"), minf(1.0, delta * 8.0))
		inner.rotation.z = 0.12 if st == "idle" else sin(t * 10.0 + ph) * (0.1 if moving else 0.02)
		var mk: MeshInstance3D = c["marker"] as MeshInstance3D
		mk.position.y = 1.4 + sin(t * 3.0 + ph) * 0.1
		var mm: StandardMaterial3D = c["mk_mat"] as StandardMaterial3D
		var mc: Color = Color("#7dd3fc") if st == "idle" else (Color("#ffb347") if st == "follow" else Color("#ffe27a"))
		mm.albedo_color = mc
		mm.emission = mc
	for co in coins:
		var cd: Dictionary = co
		if not cd.has("node"): continue
		var cn: Node3D = cd["node"] as Node3D
		cn.visible = not bool(cd["got"])
		(cd["spin"] as Node3D).rotation.y = t * 2.2
		cn.position.y = 0.9 + sin(t * 2.4 + _f(cd, "x")) * 0.12
	if house.has("light"): (house["light"] as OmniLight3D).light_energy = 0.8 + 0.2 * float(home_count)
	for f in fireflies:
		var fd: Dictionary = f
		var a: float = t * _f(fd, "sp") + _f(fd, "ph")
		(fd["node"] as MeshInstance3D).position = Vector3(_f(fd, "ax") + sin(a * 1.3) * 1.6, _f(fd, "ay") + sin(a * 0.9) * 0.4, _f(fd, "az") + cos(a) * 1.4)
		(fd["node"] as MeshInstance3D).visible = sin(t * 2.2 + _f(fd, "ph") * 3.0) > -0.4
	var keep: Array = []
	for fxv in fx_list:
		var fe: Dictionary = fxv
		fe["t"] = _f(fe, "t") + delta / 0.8
		var fk: float = _f(fe, "t")
		var fnode: MeshInstance3D = fe["node"] as MeshInstance3D
		if fk >= 1.0:
			if fnode.get_parent() != null: fnode.get_parent().remove_child(fnode)
			fnode.free()
		else:
			var sc: float = _f(fe, "size") * (0.2 + fk * 1.7)
			fnode.scale = Vector3(sc, sc, 1.0)
			(fnode.material_override as StandardMaterial3D).albedo_color.a = (1.0 - fk) * 0.8
			keep.append(fe)
	fx_list = keep
	shake = maxf(0.0, shake - delta * 1.5)
	var mx: float = (_f(pl[0] as Dictionary, "x") + _f(pl[1] as Dictionary, "x")) * 0.5
	cam.position = Vector3(mx * 0.12 + sin(t * 0.25) * 0.2 + (randf() - 0.5) * shake, 18.5 + sin(t * 0.3) * 0.1, 12.5)
	cam.look_at(Vector3(mx * 0.1, 0.0, -1.0))
	_fill_chime()
	_update_hud()
