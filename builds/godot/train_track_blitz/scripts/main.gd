# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D
## MIT License - Wishsmith
## Express Critter Rail - generated Godot build. Same rail rules and numbers as the web build.
## P1 (WASD + Space) lays bridges and flips switches, P2 (Arrows + Enter) boosts / brakes the train.

const RECIPE_B64: String = "eyJpZCI6InRyYWluX3RyYWNrX2JsaXR6IiwidGl0bGUiOiJFeHByZXNzIENyaXR0ZXIgUmFpbCIsImdlbnJlIjoidHJhaW5fdHJhY2tfYmxpdHoiLCJ0aGVtZSI6eyJza3kiOiIjZmI5MjNjIiwiZ3JvdW5kIjoiI2I0NTMwOSIsImFjY2VudCI6IiNmZGUwNDcifSwicGFudHJ5X2Fzc2V0cyI6WyJ2ZWhpY2xlX3RyYWluX2xvY29tb3RpdmUiLCJsYW5kbWFya193b29kZW5fYnJpZGdlIiwiYW5pbV9kYWlyeV9jb3ciLCJhbmltX2tvYWxhX2N1dGUiLCJhbmltX2hlcm9fcmFjZXIiLCJhbmltX3BsYXRfc3ByaW5nX2JvdW5jZSIsInBsYXRfZ29hbF9mbGFncG9sZSIsInBsYXRfc3Rhcl9jb2luIl0sInBhcmFtcyI6eyJ0cmFpblNwZWVkIjo0LjYsImJvb3N0U3BlZWQiOjkuMiwiYnJha2VTcGVlZCI6MS42LCJhY2NlbCI6MTAsImhvcFNwZWVkIjo3LCJib29zdER1ciI6MS4zLCJicmFrZUR1ciI6Mi4yLCJzdGVhbU1heCI6MTAwLCJzdGVhbVJlZ2VuIjoxMSwiYm9vc3RDb3N0IjozNSwiYnJha2VDb3N0IjoyMiwiY2FiUmFuZ2UiOjksInAxU3BlZWQiOjkuNSwicDJTcGVlZCI6OC41LCJpbnRlcmFjdFJhbmdlIjo0LjIsImNvaW5SIjoxLjQsImxpdmVzIjozLCJjb3VudGRvd24iOjIuNSwiZGVyYWlsVGltZSI6Mi40LCJkZXJhaWxQZW5hbHR5IjoyMDAsImNsZWFyTGlmZSI6MSwiY2xlYXJEZWxheSI6My42LCJzY29yZUNvaW4iOjUwLCJzY29yZVBpY2t1cCI6MTUwLCJzY29yZURlbGl2ZXIiOjMwMCwic2NvcmVGbGlwIjoxMCwic2NvcmVCcmlkZ2UiOjYwLCJzY29yZUNsZWFyIjo1MDAsInNjb3JlVGltZSI6NSwic2NvcmVDbGVhbiI6MzAwLCJjb21ib1RpbWUiOjQsImNvbWJvU3RlcCI6MywiY29tYm9NYXgiOjUsImNhcGFjaXR5Ijo2LCJjaGFzbUhhbGYiOjMuMiwibGV2ZWxzIjpbeyJuYW1lIjoiU3VucmlzZSBTaWRpbmciLCJ0aW1lIjo1NSwic3BlZWRNdWwiOjEsImdvYWwiOjYsIm5vZGVzIjpbWzAsMl0sWzI0LDJdLFszNiwyXSxbNjAsLTJdLFs4NCwtMTRdLFs4NiwtMl0sWzExMCw0XV0sImVkZ2VzIjpbWzAsMSwwXSxbMSwyLDFdLFsyLDMsMF0sWzMsNCwwXSxbMyw1LDBdLFs1LDYsMF1dLCJ3YW50Ijp7IjMiOjF9LCJzdGF0aW9ucyI6W1swLDAuNTUsImNvdyJdLFsyLDAuNSwia29hbGEiXSxbMywwLjcsImNvdyJdLFs0LDAuNDUsImtvYWxhIl0sWzUsMC42LCJjb3ciXV0sImNvaW5zIjpbWzcuMiwyXSxbMTYuOCwyXSxbMTIsLTIuMl0sWzMwLDJdLFszMCw2XSxbNDMuMiwwLjhdLFs1Mi44LC0wLjhdLFs0Ny4zLC00LjFdLFs2OC40LC02LjJdLFs3Ni44LC0xMC40XSxbNjcuOCwtMl0sWzc4LjIsLTJdLFs3MywtNi4yXSxbOTMuMiwtMC4yXSxbMTAyLjgsMi4yXSxbOTcsNS4xXV0sInAxIjpbNCw1LjVdLCJwMiI6WzAuNSw1LjVdfSx7Im5hbWUiOiJTd2l0Y2hiYWNrIE1lc2EiLCJ0aW1lIjo3MCwic3BlZWRNdWwiOjEuMSwiZ29hbCI6MTMsIm5vZGVzIjpbWzAsMF0sWzIwLDBdLFszNCwwXSxbNTYsLTZdLFs3Niw2XSxbNzYsLTE2XSxbODgsNl0sWzEwMCwtMTZdLFsxMTgsLTJdLFsxMzYsLTJdLFsxNjAsLTE0XSxbMTYwLDJdLFsxNzQsMl0sWzE5NiwyXV0sImVkZ2VzIjpbWzAsMSwwXSxbMSwyLDFdLFsyLDMsMF0sWzMsNCwwXSxbMyw1LDBdLFs0LDYsMV0sWzYsOCwwXSxbNSw3LDBdLFs3LDgsMF0sWzgsOSwwXSxbOSwxMCwwXSxbOSwxMSwwXSxbMTEsMTIsMV0sWzEyLDEzLDBdXSwid2FudCI6eyIzIjoxLCI5IjoxfSwic3RhdGlvbnMiOltbMCwwLjUsImNvdyJdLFsyLDAuNSwia29hbGEiXSxbMywwLjUsImNvdyJdLFs0LDAuNSwia29hbGEiXSxbNywwLjUsImNvdyJdLFs4LDAuNSwia29hbGEiXSxbMTAsMC43LCJjb3ciXSxbMTEsMC41LCJrb2FsYSJdLFsxMywwLjYsImNvdyJdXSwiY29pbnMiOltbNiwwXSxbMTQsMF0sWzEwLC00LjJdLFsyNywwXSxbMjcsNF0sWzQwLjYsLTEuOF0sWzQ5LjQsLTQuMl0sWzQzLjksLTcuMV0sWzYyLC0yLjRdLFs3MCwyLjRdLFs2My44LDMuNl0sWzYyLC05XSxbNzAsLTEzXSxbNjQuMSwtMTQuOF0sWzgyLDZdLFs4MiwxMF0sWzk3LDMuNl0sWzEwOSwwLjRdLFsxMDEuOSwtMi4xXSxbODMuMiwtMTZdLFs5Mi44LC0xNl0sWzg4LC0xMS44XSxbMTA1LjQsLTExLjhdLFsxMTIuNiwtNi4yXSxbMTExLjYsLTEyLjNdLFsxMjMuNCwtMl0sWzEzMC42LC0yXSxbMTI3LDIuMl0sWzE0NC40LC02LjJdLFsxNTIuOCwtMTAuNF0sWzE0My4yLC0wLjhdLFsxNTIuOCwwLjhdLFsxNDcuMyw0LjFdLFsxNjcsMl0sWzE2NywtMl0sWzE4MC42LDJdLFsxODkuNCwyXSxbMTg1LDYuMl1dLCJwMSI6WzQsMy41XSwicDIiOlswLjUsMy41XX0seyJuYW1lIjoiQm9vbXRvd24gR29yZ2UiLCJ0aW1lIjo4MCwic3BlZWRNdWwiOjEuMiwiZ29hbCI6MTcsIm5vZGVzIjpbWzAsNF0sWzE4LDRdLFszMCw0XSxbNTAsMF0sWzcwLDBdLFs2NiwtMTJdLFs4MiwwXSxbMTA0LC02XSxbMTI0LDZdLFsxMjQsLTE0XSxbMTM2LDZdLFsxNDYsLTE0XSxbMTU4LC0yXSxbMTc4LC0yXSxbMjAwLC0xMl0sWzIwMCw0XSxbMjEyLDRdLFsyMzQsNF1dLCJlZGdlcyI6W1swLDEsMF0sWzEsMiwxXSxbMiwzLDBdLFszLDQsMF0sWzMsNSwwXSxbNCw2LDFdLFs2LDcsMF0sWzcsOCwwXSxbNyw5LDBdLFs4LDEwLDFdLFsxMCwxMiwwXSxbOSwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTMsMTUsMF0sWzE1LDE2LDFdLFsxNiwxNywwXV0sIndhbnQiOnsiMyI6MCwiNyI6MCwiMTMiOjF9LCJzdGF0aW9ucyI6W1swLDAuNSwia29hbGEiXSxbMiwwLjUsImNvdyJdLFszLDAuNSwiY293Il0sWzYsMC41LCJrb2FsYSJdLFs3LDAuNiwiY293Il0sWzEwLDAuNSwia29hbGEiXSxbMTIsMC41LCJjb3ciXSxbMTQsMC42LCJrb2FsYSJdLFsxNSwwLjUsImNvdyJdLFsxNywwLjUsImtvYWxhIl1dLCJjb2lucyI6W1s1LjQsNF0sWzEyLjYsNF0sWzksLTAuMl0sWzI0LDRdLFsyNCw4XSxbMzYsMi44XSxbNDQsMS4yXSxbMzkuMiwtMi4xXSxbNTYsMF0sWzY0LDBdLFs2MCw0LjJdLFs1NS42LC00LjJdLFs2MS4yLC04LjRdLFs3NiwwXSxbNzYsNF0sWzg4LjYsLTEuOF0sWzk3LjQsLTQuMl0sWzkxLjksLTcuMV0sWzExMCwtMi40XSxbMTE4LDIuNF0sWzExMS44LDMuNl0sWzExMCwtOC40XSxbMTE4LC0xMS42XSxbMTEyLjQsLTEzLjldLFsxMzAsNl0sWzEzMCwxMF0sWzE0Mi42LDMuNl0sWzE1MS40LDAuNF0sWzE0NS42LC0xLjldLFsxMzAuNiwtMTRdLFsxMzkuNCwtMTRdLFsxMzUsLTkuOF0sWzE0OS42LC0xMC40XSxbMTU0LjQsLTUuNl0sWzE1NSwtMTFdLFsxNjQsLTJdLFsxNzIsLTJdLFsxNjgsMi4yXSxbMTg1LjcsLTUuNV0sWzE5My40LC05XSxbMTg0LjYsLTAuMl0sWzE5My40LDIuMl0sWzE4Ny45LDUuMV0sWzIwNiw0XSxbMjA2LDBdLFsyMTguNiw0XSxbMjI3LjQsNF0sWzIyMyw4LjJdXSwicDEiOls0LDcuNV0sInAyIjpbMC41LDcuNV19LHsibmFtZSI6IkNhbnlvbiBFeHByZXNzIiwidGltZSI6ODgsInNwZWVkTXVsIjoxLjMsImdvYWwiOjIxLCJub2RlcyI6W1swLDBdLFsxNiwwXSxbMjcsMF0sWzQ0LC00XSxbNjIsLTRdLFs1OCw4XSxbNzIsLTRdLFs5Miw0XSxbMTEyLDRdLFsxMDQsLTEwXSxbMTI0LDRdLFsxMzQsNF0sWzE1MiwtNF0sWzE3MiwtNF0sWzE2OCw4XSxbMTg0LC00XSxbMjA0LDBdLFsyMTYsMF0sWzIzNiwtNl0sWzIzNiw2XSxbMjUyLDZdLFsyNzIsNl1dLCJlZGdlcyI6W1swLDEsMF0sWzEsMiwxXSxbMiwzLDBdLFszLDQsMF0sWzMsNSwwXSxbNCw2LDFdLFs2LDcsMF0sWzcsOCwwXSxbNyw5LDBdLFs4LDEwLDFdLFsxMCwxMSwwXSxbMTEsMTIsMF0sWzEyLDEzLDBdLFsxMywxNCwwXSxbMTMsMTUsMF0sWzE1LDE2LDFdLFsxNiwxNywwXSxbMTcsMTgsMF0sWzE3LDE5LDBdLFsxOSwyMCwxXSxbMjAsMjEsMF1dLCJ3YW50Ijp7IjMiOjAsIjciOjAsIjEzIjoxLCIxNyI6MX0sInN0YXRpb25zIjpbWzAsMC41LCJjb3ciXSxbMiwwLjUsImtvYWxhIl0sWzMsMC41LCJjb3ciXSxbNiwwLjUsImtvYWxhIl0sWzcsMC41LCJjb3ciXSxbMTAsMC41LCJrb2FsYSJdLFsxMSwwLjUsImNvdyJdLFsxMiwwLjUsImtvYWxhIl0sWzE0LDAuNSwiY293Il0sWzE2LDAuNSwia29hbGEiXSxbMTgsMC41LCJjb3ciXSxbMjAsMC41LCJrb2FsYSJdXSwiY29pbnMiOltbNC44LDBdLFsxMS4yLDBdLFs4LC00LjJdLFsyMS41LDBdLFsyMS41LDRdLFszMi4xLC0xLjJdLFszOC45LC0yLjhdLFszNC41LC02LjFdLFs0OS40LC00XSxbNTYuNiwtNF0sWzUzLDAuMl0sWzQ4LjksMC4yXSxbNTMuOCw0LjRdLFs2NywtNF0sWzY3LDBdLFs3OCwtMS42XSxbODYsMS42XSxbODMuNiwtMy45XSxbOTgsNF0sWzEwNiw0XSxbMTAyLDguMl0sWzk2LjIsLTAuOV0sWzEwMC40LC01LjhdLFsxMTgsNF0sWzExOCw4XSxbMTI3LDRdLFsxMzEsNF0sWzEyOSwtMC4yXSxbMTM5LjQsMS42XSxbMTQ2LjYsLTEuNl0sWzE0NC43LDMuOF0sWzE1OCwtNF0sWzE2NiwtNF0sWzE2MiwtOC4yXSxbMTcwLjYsMC4yXSxbMTY5LjIsNC40XSxbMTc1LjYsLTRdLFsxODAuNCwtNF0sWzE3OCwtOC4yXSxbMTk0LC0yXSxbMTkzLjIsMS45XSxbMjA3LjYsMF0sWzIxMi40LDBdLFsyMTAsLTQuMl0sWzIyMywtMi4xXSxbMjMwLC00LjJdLFsyMjIsMS44XSxbMjMwLDQuMl0sWzIyNy4yLC0xXSxbMjQ0LDZdLFsyNDQsMTBdLFsyNTgsNl0sWzI2Niw2XSxbMjYyLDEuOF1dLCJwMSI6WzQsMy41XSwicDIiOlswLjUsMy41XX1dfX0="

var P: Dictionary = {}
var TH: Dictionary = {}
var ASSET_IDS: Array = []
var LV: Array = []

# ---- sim state (mirrors the web build) ----
var lvl: int = 0
var L: Dictionary = {}
var Ln: Array = []
var Le: Array = []
var Lo: Array = []
var Lw: Array = []
var Ls: Array = []
var Lsb: Array = []
var Lc: Array = []
var Li: Array = []
var L_goal: int = 0
var L_mul: float = 1.0
var L_time: float = 0.0
var L_name: String = ""
var L_bx0: float = 0.0
var L_bx1: float = 0.0
var L_bz0: float = 0.0
var L_bz1: float = 0.0
var phase: String = "ready"
var score: int = 0
var lives: int = 3
var time_left: float = 0.0
var ready_t: float = 0.0
var clear_t: float = 0.0
var derail_t: float = 0.0
var ai_cd1: float = 0.0
var ai_cd2: float = 0.0
var reason: String = ""
var stars: int = 0
var lvl_start_score: int = 0
var delivered: int = 0
var last_clear: Dictionary = {"n": 0, "tb": 0, "cl": 0, "st": 0}
var p1x: float = 0.0
var p1z: float = 0.0
var p1mv: int = 0
var p1fx: float = 1.0
var p1fz: float = 0.0
var p2x: float = 0.0
var p2z: float = 0.0
var p2mv: int = 0
var p2fx: float = 1.0
var p2fz: float = 0.0
var sw: Array = []
var bridged: Array = []
var st_st: Array = []
var coin_on: Array = []
var pass_list: Array = []
var hist: Array = []
var speed: float = 0.0
var train_e: int = 0
var train_s: float = 0.0
var steam: float = 100.0
var boost_t: float = 0.0
var brake_t: float = 0.0
var combo: int = 0
var combo_t: float = 0.0
var lvl_derails: int = 0
var respawn_e: int = 0
var events: Array = []
var sim_time: float = 0.0

func _f(k: String) -> float:
	return float(P[k])

func _i(k: String) -> int:
	return int(P[k])

func _ev(t: String, a: int = -1, b: int = 0) -> void:
	events.append({"t": t, "a": a, "b": b})

func _mult() -> int:
	return mini(_i("comboMax"), 1 + int(floor(float(combo) / _f("comboStep"))))

func _bump() -> void:
	var m0: int = _mult()
	combo += 1
	combo_t = _f("comboTime")
	if _mult() > m0:
		_ev("combo", _mult())

func _load_params() -> void:
	var txt: String = Marshalls.base64_to_utf8(RECIPE_B64)
	var parsed: Variant = JSON.parse_string(txt)
	var rec: Dictionary = {}
	if parsed is Dictionary:
		rec = parsed
	P = rec.get("params", {})
	TH = rec.get("theme", {})
	ASSET_IDS = rec.get("pantry_assets", [])
	LV = []
	var lvs: Array = P.get("levels", [])
	for d in lvs:
		LV.append(_build_level(d))

func _build_level(d: Dictionary) -> Dictionary:
	var nodes: Array = []
	var outs: Array = []
	var want: Array = []
	var dn: Array = d["nodes"]
	for n in dn:
		var na: Array = n
		nodes.append(Vector2(float(na[0]), float(na[1])))
		outs.append([])
		want.append(0)
	var edges: Array = []
	var stbye: Array = []
	var de: Array = d["edges"]
	for i in range(de.size()):
		var ea: Array = de[i]
		var a: Vector2 = nodes[int(ea[0])]
		var b: Vector2 = nodes[int(ea[1])]
		var ln: float = a.distance_to(b)
		edges.append({"a": int(ea[0]), "b": int(ea[1]), "gap": int(ea[2]), "len": ln, "ux": (b.x - a.x) / ln, "uz": (b.y - a.y) / ln})
		var oa: Array = outs[int(ea[0])]
		oa.append(i)
		stbye.append([])
	var dw: Dictionary = d.get("want", {})
	for k in dw.keys():
		want[int(str(k))] = int(dw[k])
	var stations: Array = []
	var ds: Array = d.get("stations", [])
	for i in range(ds.size()):
		var sa: Array = ds[i]
		stations.append({"e": int(sa[0]), "u": float(sa[1]), "kind": str(sa[2])})
		var sl: Array = stbye[int(sa[0])]
		sl.append(i)
	var coins: Array = []
	var dc: Array = d.get("coins", [])
	for c in dc:
		var ca: Array = c
		coins.append(Vector2(float(ca[0]), float(ca[1])))
	var inter: Array = []
	for i in range(nodes.size()):
		var oo: Array = outs[i]
		if oo.size() > 1:
			var nv: Vector2 = nodes[i]
			inter.append({"k": 0, "node": i, "e": -1, "x": nv.x, "z": nv.y})
	for i in range(edges.size()):
		var e: Dictionary = edges[i]
		if int(e["gap"]) == 1:
			var an: Vector2 = nodes[int(e["a"])]
			var el: float = float(e["len"])
			inter.append({"k": 1, "node": -1, "e": i, "x": an.x + float(e["ux"]) * el * 0.5, "z": an.y + float(e["uz"]) * el * 0.5})
	var x0: float = 1e9
	var x1: float = -1e9
	var z0: float = 1e9
	var z1: float = -1e9
	for n in nodes:
		var nv2: Vector2 = n
		x0 = minf(x0, nv2.x)
		x1 = maxf(x1, nv2.x)
		z0 = minf(z0, nv2.y)
		z1 = maxf(z1, nv2.y)
	var p1a: Array = d["p1"]
	var p2a: Array = d["p2"]
	return {"name": str(d["name"]), "time": float(d["time"]), "mul": float(d.get("speedMul", 1.0)), "goal": int(d["goal"]), "nodes": nodes, "edges": edges, "outs": outs, "want": want, "stations": stations, "stbye": stbye, "coins": coins, "inter": inter, "p1": Vector2(float(p1a[0]), float(p1a[1])), "p2": Vector2(float(p2a[0]), float(p2a[1])), "bx0": x0 - 6.0, "bx1": x1 + 10.0, "bz0": z0 - 7.0, "bz1": z1 + 9.0}

func _start_level(i: int) -> void:
	lvl = i
	L = LV[i]
	Ln = L["nodes"]
	Le = L["edges"]
	Lo = L["outs"]
	Lw = L["want"]
	Ls = L["stations"]
	Lsb = L["stbye"]
	Lc = L["coins"]
	Li = L["inter"]
	L_goal = int(L["goal"])
	L_mul = float(L["mul"])
	L_time = float(L["time"])
	L_name = str(L["name"])
	L_bx0 = float(L["bx0"])
	L_bx1 = float(L["bx1"])
	L_bz0 = float(L["bz0"])
	L_bz1 = float(L["bz1"])
	sw = []
	for k in range(Ln.size()):
		sw.append(0)
	bridged = []
	for k in range(Le.size()):
		bridged.append(0)
	st_st = []
	for k in range(Ls.size()):
		st_st.append(0)
	coin_on = []
	for k in range(Lc.size()):
		coin_on.append(1)
	pass_list = []
	hist = []
	time_left = L_time
	speed = 0.0
	train_e = 0
	train_s = 0.0
	phase = "ready"
	ready_t = _f("countdown")
	steam = _f("steamMax")
	boost_t = 0.0
	brake_t = 0.0
	combo = 0
	combo_t = 0.0
	lvl_derails = 0
	derail_t = 0.0
	lvl_start_score = score
	respawn_e = 0
	var pa: Vector2 = L["p1"]
	var pb: Vector2 = L["p2"]
	p1x = pa.x
	p1z = pa.y
	p2x = pb.x
	p2z = pb.y
	_ev("level", i)
	if is_inside_tree():
		_build_world()

func _reset_all() -> void:
	t_in1 = 0.0
	t_in2 = 0.0
	score = 0
	lives = _i("lives")
	stars = 0
	delivered = 0
	sim_time = 0.0
	_start_level(0)

func _train_pos() -> Dictionary:
	var E: Dictionary = Le[train_e]
	var a: Vector2 = Ln[int(E["a"])]
	var ux: float = float(E["ux"])
	var uz: float = float(E["uz"])
	return {"x": a.x + ux * train_s, "z": a.y + uz * train_s, "ux": ux, "uz": uz}

func _dist(ax: float, az: float, bx: float, bz: float) -> float:
	return Vector2(ax, az).distance_to(Vector2(bx, bz))

func _interact() -> void:
	var best: int = -1
	var bd: float = 1e9
	for i in range(Li.size()):
		var it: Dictionary = Li[i]
		if int(it["k"]) == 1 and int(bridged[int(it["e"])]) == 1:
			continue
		var d: float = _dist(p1x, p1z, float(it["x"]), float(it["z"]))
		if d <= _f("interactRange") and d < bd:
			bd = d
			best = i
	if best < 0:
		_ev("nothing")
		return
	var sel: Dictionary = Li[best]
	if int(sel["k"]) == 0:
		var nd: int = int(sel["node"])
		var oo: Array = Lo[nd]
		sw[nd] = (int(sw[nd]) + 1) % oo.size()
		score += _i("scoreFlip")
		_ev("flip", nd)
	else:
		bridged[int(sel["e"])] = 1
		score += _i("scoreBridge")
		_ev("lay", int(sel["e"]))

func _derail(why: String) -> void:
	phase = "derail"
	derail_t = 0.0
	reason = why
	lives -= 1
	lvl_derails += 1
	combo = 0
	combo_t = 0.0
	score = maxi(0, score - _i("derailPenalty"))
	speed = 0.0
	boost_t = 0.0
	brake_t = 0.0
	if why == "NO BRIDGE":
		respawn_e = train_e
	else:
		var c: int = train_e
		var h: Array = hist.duplicate()
		var ec: Dictionary = Le[c]
		var oc: Array = Lo[int(ec["a"])]
		while oc.size() < 2 and h.size() > 0:
			c = int(h.pop_back())
			ec = Le[c]
			oc = Lo[int(ec["a"])]
		ec = Le[c]
		oc = Lo[int(ec["a"])]
		if oc.size() >= 2 and h.size() > 0:
			c = int(h.pop_back())
		respawn_e = c
		hist = h
	_ev("derail")

func _arrive(n: int) -> void:
	if n == L_goal:
		_clear_level()
		return
	var o: Array = Lo[n]
	if o.size() == 0:
		_derail("END OF LINE")
		return
	var ne: int = 0
	if o.size() == 1:
		ne = int(o[0])
	else:
		ne = int(o[int(sw[n]) % o.size()])
	var E: Dictionary = Le[ne]
	if int(E["gap"]) == 1 and int(bridged[ne]) == 0:
		_derail("NO BRIDGE")
		return
	hist.append(train_e)
	train_e = ne
	train_s = 0.0

func _pass_station(i: int) -> void:
	if int(st_st[i]) != 0:
		return
	if speed > _f("hopSpeed"):
		st_st[i] = 2
		_ev("miss", i)
		return
	if pass_list.size() >= _i("capacity"):
		st_st[i] = 2
		_ev("full", i)
		return
	st_st[i] = 1
	pass_list.append(i)
	_bump()
	score += _i("scorePickup") * _mult()
	_ev("pickup", i)

func _advance(d: float) -> void:
	var E: Dictionary = Le[train_e]
	var s0: float = train_s
	train_s += d
	var sl: Array = Lsb[train_e]
	for k in sl:
		var si: int = int(k)
		var st: Dictionary = Ls[si]
		var us: float = float(st["u"]) * float(E["len"])
		if us > s0 and us <= train_s:
			_pass_station(si)

func _clear_level() -> void:
	var n: int = pass_list.size()
	phase = "clear"
	clear_t = 0.0
	delivered += n
	var tb: int = int(floor(time_left)) * _i("scoreTime")
	var cl: int = _i("scoreClean") if lvl_derails == 0 else 0
	score += n * _i("scoreDeliver") + _i("scoreClear") + tb + cl
	var st: int = 1 + (1 if lvl_derails == 0 else 0) + (1 if time_left >= L_time * 0.3 else 0)
	stars += st
	last_clear = {"n": n, "tb": tb, "cl": cl, "st": st}
	speed = 0.0
	_ev("clear", n, st)

func _next_level() -> void:
	if lvl + 1 >= LV.size():
		phase = "win"
		_ev("win")
		return
	lives = mini(_i("lives"), lives + _i("clearLife"))
	pass_list = []
	_start_level(lvl + 1)

func _sim_step(dt: float, c1: Dictionary, c2: Dictionary) -> void:
	sim_time += dt
	if ai_cd1 > 0.0:
		ai_cd1 -= dt
	if ai_cd2 > 0.0:
		ai_cd2 -= dt
	_move_players(dt, c1, c2)
	var a1: bool = bool(c1["act"])
	var a2: bool = bool(c2["act"])
	if phase == "win" or phase == "lose":
		if a1 or a2:
			if phase == "win":
				_reset_all()
			else:
				lives = _i("lives")
				score = lvl_start_score
				_start_level(lvl)
		return
	if a1:
		_interact()
	if phase == "ready":
		ready_t -= dt
		if ready_t <= 0.0:
			phase = "play"
			_ev("go")
		return
	if phase == "clear":
		clear_t += dt
		if clear_t >= _f("clearDelay"):
			_next_level()
		return
	time_left -= dt
	if time_left <= 0.0:
		time_left = 0.0
		reason = "TIME UP"
		phase = "lose"
		_ev("lose")
		return
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	steam = minf(_f("steamMax"), steam + _f("steamRegen") * dt)
	if boost_t > 0.0:
		boost_t -= dt
	if brake_t > 0.0:
		brake_t -= dt
	if phase == "derail":
		derail_t += dt
		if derail_t >= _f("derailTime"):
			if lives <= 0:
				phase = "lose"
				_ev("lose")
				return
			phase = "play"
			train_e = respawn_e
			train_s = 0.0
			speed = 0.0
			_ev("respawn")
	else:
		var tp: Dictionary = _train_pos()
		if a2:
			if _dist(p2x, p2z, float(tp["x"]), float(tp["z"])) > _f("cabRange"):
				_ev("toofar")
			elif bool(c2["brake"]):
				if steam >= _f("brakeCost"):
					steam -= _f("brakeCost")
					brake_t = _f("brakeDur")
					boost_t = 0.0
					_ev("brake")
				else:
					_ev("nosteam")
			elif steam >= _f("boostCost"):
				steam -= _f("boostCost")
				boost_t = _f("boostDur")
				brake_t = 0.0
				_ev("boost")
			else:
				_ev("nosteam")
		var base: float = _f("trainSpeed") * L_mul
		var tgt: float = base
		if brake_t > 0.0:
			tgt = _f("brakeSpeed")
		elif boost_t > 0.0:
			tgt = _f("boostSpeed") * L_mul
		var da: float = _f("accel") * dt
		speed += maxf(-da, minf(da, tgt - speed))
		var rem: float = speed * dt
		var g: int = 0
		while g < 8 and rem > 0.0 and phase == "play":
			var ce: Dictionary = Le[train_e]
			var seg: float = float(ce["len"]) - train_s
			if rem < seg:
				_advance(rem)
				rem = 0.0
			else:
				_advance(seg)
				rem -= seg
				_arrive(int(ce["b"]))
			g += 1
	if phase == "play" or phase == "derail":
		var tp2: Dictionary = _train_pos()
		for i in range(Lc.size()):
			if int(coin_on[i]) == 0:
				continue
			var c: Vector2 = Lc[i]
			var who: int = -1
			if _dist(p1x, p1z, c.x, c.y) < _f("coinR"):
				who = 1
			elif _dist(p2x, p2z, c.x, c.y) < _f("coinR"):
				who = 2
			elif phase == "play" and _dist(float(tp2["x"]), float(tp2["z"]), c.x, c.y) < _f("coinR") + 0.4:
				who = 0
			if who >= 0:
				coin_on[i] = 0
				_bump()
				score += _i("scoreCoin") * _mult()
				_ev("coin", i, who)

# first pending need (flip switch / lay bridge) along the wanted route + distance to next waiting station
func _look_ahead(max_d: float) -> Dictionary:
	var e: int = train_e
	var d_start: float = -train_s
	var st_d: float = 1e9
	var g: int = 0
	while g < 40 and d_start < max_d:
		g += 1
		var E: Dictionary = Le[e]
		var sl: Array = Lsb[e]
		for k in sl:
			var si: int = int(k)
			if int(st_st[si]) == 0:
				var st: Dictionary = Ls[si]
				var dd: float = d_start + float(E["len"]) * float(st["u"])
				if dd >= 0.0 and dd < st_d:
					st_d = dd
		var d_end: float = d_start + float(E["len"])
		var n: int = int(E["b"])
		if n == L_goal:
			break
		var o: Array = Lo[n]
		if o.size() == 0:
			break
		var ne: int = 0
		if o.size() > 1:
			var w: int = int(Lw[n])
			if int(sw[n]) != w:
				var nv: Vector2 = Ln[n]
				return {"need": {"k": 0, "x": nv.x, "z": nv.y, "dist": d_end, "id": n}, "stD": st_d}
			ne = int(o[w])
		else:
			ne = int(o[0])
		var NE: Dictionary = Le[ne]
		if int(NE["gap"]) == 1 and int(bridged[ne]) == 0:
			var a: Vector2 = Ln[int(NE["a"])]
			var nl: float = float(NE["len"])
			return {"need": {"k": 1, "x": a.x + float(NE["ux"]) * nl * 0.5, "z": a.y + float(NE["uz"]) * nl * 0.5, "dist": d_end, "id": ne}, "stD": st_d}
		e = ne
		d_start = d_end
	return {"need": null, "stD": st_d}

func _steer(c: Dictionary, px: float, pz: float, tx: float, tz: float, stop: float) -> void:
	var d: float = _dist(px, pz, tx, tz)
	if d > stop:
		c["x"] = (tx - px) / d
		c["z"] = (tz - pz) / d

func _ai_p1() -> Dictionary:
	var c: Dictionary = {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	var la: Dictionary = _look_ahead(140.0)
	var tp: Dictionary = _train_pos()
	if la["need"] != null:
		var nd: Dictionary = la["need"]
		_steer(c, p1x, p1z, float(nd["x"]), float(nd["z"]), 0.5)
		var d: float = _dist(p1x, p1z, float(nd["x"]), float(nd["z"]))
		if d <= _f("interactRange") * 0.7 and ai_cd1 <= 0.0 and phase != "clear":
			c["act"] = true
			ai_cd1 = 0.3
	else:
		_steer(c, p1x, p1z, float(tp["x"]) + float(tp["ux"]) * 9.0, float(tp["z"]) + float(tp["uz"]) * 9.0 + 2.5, 1.0)
	return c

func _ai_p2() -> Dictionary:
	var c: Dictionary = {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	var tp: Dictionary = _train_pos()
	var la: Dictionary = _look_ahead(70.0)
	var tx: float = float(tp["x"]) - 1.5
	var tz: float = float(tp["z"]) + 3.4
	var bd: float = 1e9
	for i in range(Lc.size()):
		if int(coin_on[i]) == 0:
			continue
		var k: Vector2 = Lc[i]
		var dt2: float = _dist(k.x, k.y, float(tp["x"]), float(tp["z"]))
		var dp: float = _dist(k.x, k.y, p2x, p2z)
		if dt2 <= _f("cabRange") * 0.8 and dp < bd:
			bd = dp
			tx = k.x
			tz = k.y
	_steer(c, p2x, p2z, tx, tz, 0.5)
	if phase == "play" and ai_cd2 <= 0.0 and _dist(p2x, p2z, float(tp["x"]), float(tp["z"])) <= _f("cabRange") * 0.9:
		var nd: Variant = la["need"]
		if nd != null and brake_t <= 0.0 and steam >= _f("brakeCost"):
			var ndd: Dictionary = nd
			var t_t: float = float(ndd["dist"]) / maxf(speed, 2.0)
			var t_p: float = maxf(0.0, _dist(p1x, p1z, float(ndd["x"]), float(ndd["z"])) - _f("interactRange") * 0.7) / _f("p1Speed")
			if t_t < 6.0 and t_p + 0.9 > t_t:
				c["act"] = true
				c["brake"] = true
				ai_cd2 = 0.6
		if not bool(c["act"]):
			var far_ok: bool = true
			if nd != null:
				var nd2: Dictionary = nd
				far_ok = float(nd2["dist"]) > 34.0
			if far_ok and float(la["stD"]) > 20.0 and boost_t <= 0.0 and brake_t <= 0.0 and steam >= _f("boostCost") + 5.0:
				c["act"] = true
				ai_cd2 = 0.6
	return c


# ---------------------------------------------------------------------------
# scene, entities, input, visuals
# ---------------------------------------------------------------------------
var cam: Camera3D = null
var key_light: DirectionalLight3D = null
var rim_light: DirectionalLight3D = null
var floor_body: StaticBody3D = null
var floor_shape: CollisionShape3D = null
var floor_mesh: MeshInstance3D = null
var world_root: Node3D = null
var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null
var hero1: Dictionary = {}
var hero2: Dictionary = {}
var train_root: Node3D = null
var tilt: Node3D = null
var loco_v: Dictionary = {}
var train_yaw: float = 0.0
var _tpl: Dictionary = {}
var _gltf_keep: Array = []
var _mats: Dictionary = {}
var _glow_tex: GradientTexture2D = null
var rails_by_edge: Array = []
var gap_nodes: Array = []
var bridge_nodes: Array = []
var bridge_t: Array = []
var sw_objs: Array = []
var crit_list: Array = []
var coin_list: Array = []
var goal_pos: Vector3 = Vector3.ZERO
var fx_pool: Array = []
var puffs: Array = []
var pops: Array = []
var puff_t: float = 0.0
var shake: float = 0.0
var cam_x: float = 0.0
var cam_z: float = 0.0
var cam_d: float = 24.0
var t_anim: float = 0.0
var ai_on: bool = true
var t_in1: float = 0.0
var t_in2: float = 0.0
var prev_sp: bool = false
var prev_en: bool = false
var prev_tab: bool = false
var prev_r: bool = false
var pad_prev: Dictionary = {}
var banner_t: float = 0.0
var banner_text: String = ""
var banner_sub: String = ""
var hud_root: Control = null
var lbl_tl: Label = null
var lbl_score: Label = null
var lbl_hint: Label = null
var lbl_sub: Label = null
var lbl_banner: Label = null
var map_ctl: Control = null
var sfxr: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var last_voice: float = -10.0
var seat_list: Array = [Vector2(-4.05, -0.35), Vector2(-4.05, 0.35), Vector2(-3.5, -0.35), Vector2(-3.5, 0.35), Vector2(-2.95, -0.35), Vector2(-2.95, 0.35)]

func _ready() -> void:
	_load_params()
	_setup_scene()
	_load_templates()
	_make_players()
	_make_train()
	_make_hud()
	_make_audio()
	_reset_all()

# ---- helpers ----
func _make_body(kind: String, shape: Shape3D, pos: Vector3, parent: Node) -> Node3D:
	var body: Node3D = null
	if kind == "char":
		body = CharacterBody3D.new()
	elif kind == "area":
		body = Area3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	parent.add_child(body)
	return body

func _mat(color: Color, emis: float = 0.0, rough: float = 0.8, metal: float = 0.0) -> StandardMaterial3D:
	var key: String = "%s_%s_%s_%s" % [color.to_html(), str(emis), str(rough), str(metal)]
	if _mats.has(key):
		return _mats[key]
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

func _box(parent: Node, size: Vector3, color: Color, pos: Vector3, rz: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	bm.material = _mat(color)
	mi.mesh = bm
	mi.position = pos
	mi.rotation.z = rz
	parent.add_child(mi)
	return mi

func _cyl(parent: Node, r: float, h: float, color: Color, pos: Vector3, rz: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = r
	cm.bottom_radius = r
	cm.height = h
	cm.radial_segments = 14
	cm.material = _mat(color)
	mi.mesh = cm
	mi.position = pos
	mi.rotation.z = rz
	parent.add_child(mi)
	return mi

func _sph(parent: Node, r: float, color: Color, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = r
	sm.height = r * 2.0
	sm.radial_segments = 12
	sm.rings = 8
	sm.material = _mat(color)
	mi.mesh = sm
	mi.position = pos
	parent.add_child(mi)
	return mi

func _yaw_of(ux: float, uz: float) -> float:
	return atan2(-uz, ux)

func _lerp_ang(a: float, b: float, k: float) -> float:
	var d: float = b - a
	while d > PI:
		d -= TAU
	while d < -PI:
		d += TAU
	return a + d * k

func _col(h: String) -> Color:
	return Color.from_string(h, Color(1, 1, 1, 1))

# ---- scene setup ----
func _setup_scene() -> void:
	var sky_c: Color = _col(str(TH.get("sky", "#fb923c")))
	var we := WorldEnvironment.new()
	var env := Environment.new()
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = Color(0.29, 0.23, 0.57)
	psm.sky_horizon_color = sky_c.lerp(Color(1.0, 0.8, 0.55), 0.35)
	psm.ground_horizon_color = psm.sky_horizon_color
	psm.ground_bottom_color = Color(0.45, 0.2, 0.1)
	psm.sun_angle_max = 25.0
	sky.sky_material = psm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.3
	env.fog_enabled = true
	env.fog_light_color = psm.sky_horizon_color
	env.fog_density = 0.002
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.84, 0.63)
	key_light.light_energy = 1.0
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 90.0
	add_child(key_light)
	key_light.rotation_degrees = Vector3(-52.0, 40.0, 0.0)
	rim_light = DirectionalLight3D.new()
	rim_light.light_color = Color(1.0, 0.54, 0.24)
	rim_light.light_energy = 0.7
	add_child(rim_light)
	rim_light.rotation_degrees = Vector3(-22.0, -150.0, 0.0)
	cam = Camera3D.new()
	cam.fov = 42.0
	cam.far = 800.0
	add_child(cam)
	cam.position = Vector3(0.0, 14.0, 24.0)
	cam.look_at(Vector3(0.0, 1.0, 0.0))
	cam.current = true
	var fb := BoxShape3D.new()
	fb.size = Vector3(200.0, 1.0, 100.0)
	floor_body = _make_body("static", fb, Vector3(0.0, -0.5, 0.0), self) as StaticBody3D
	floor_shape = floor_body.get_child(0) as CollisionShape3D
	floor_mesh = MeshInstance3D.new()
	var rm := PlaneMesh.new()
	rm.size = Vector2(300.0, 150.0)
	rm.material = _mat(Color(0.16, 0.64, 0.79), 0.9, 0.3, 0.1)
	floor_mesh.mesh = rm
	floor_mesh.position = Vector3(0.0, -4.7, 0.0)
	floor_body.add_child(floor_mesh)
	_glow_tex = GradientTexture2D.new()
	var gr := Gradient.new()
	gr.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0)])
	gr.offsets = PackedFloat32Array([0.0, 1.0])
	_glow_tex.gradient = gr
	_glow_tex.fill = GradientTexture2D.FILL_RADIAL
	_glow_tex.fill_from = Vector2(0.5, 0.5)
	_glow_tex.fill_to = Vector2(1.0, 0.5)
	_glow_tex.width = 64
	_glow_tex.height = 64

# ---- GLB templates (GLTFDocument/GLTFState held in _gltf_keep, freed in _exit_tree) ----
func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_find_meshes(c, out)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null

# imported pantry GLBs carry StaticBody3D colliders: keep them (shape stays set) but switch them off so they never push the players
func _strip_physics(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = true
	for c in n.get_children():
		_strip_physics(c)

func _rel_xform(n: Node3D, root: Node3D) -> Transform3D:
	var xf: Transform3D = Transform3D.IDENTITY
	var cur: Node = n
	while cur != null and cur != root:
		if cur is Node3D:
			xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf

func _load_templates() -> void:
	for idv in ASSET_IDS:
		var id: String = str(idv)
		var path: String = "res://assets/%s.glb" % id
		if not FileAccess.file_exists(path):
			continue
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		_gltf_keep.append(doc)
		_gltf_keep.append(state)
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			continue
		var n: Node = doc.generate_scene(state)
		if n == null:
			continue
		if not (n is Node3D):
			n.free()
			continue
		var root: Node3D = n as Node3D
		_strip_physics(root)
		var meshes: Array = []
		_find_meshes(root, meshes)
		var mn: Vector3 = Vector3(1e9, 1e9, 1e9)
		var mx: Vector3 = Vector3(-1e9, -1e9, -1e9)
		for m in meshes:
			var mi: MeshInstance3D = m
			var bb: AABB = mi.get_aabb()
			var xf: Transform3D = _rel_xform(mi, root)
			for ix in range(2):
				for iy in range(2):
					for iz in range(2):
						var corner: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
						mn = Vector3(minf(mn.x, corner.x), minf(mn.y, corner.y), minf(mn.z, corner.z))
						mx = Vector3(maxf(mx.x, corner.x), maxf(mx.y, corner.y), maxf(mx.z, corner.z))
		if meshes.size() == 0 or mx.y <= mn.y:
			root.free()
			continue
		var ap: AnimationPlayer = _find_ap(root)
		if ap != null:
			for an in ap.get_animation_list():
				var anim: Animation = ap.get_animation(an)
				if anim != null:
					anim.loop_mode = Animation.LOOP_NONE if str(an).to_lower().find("activate") >= 0 else Animation.LOOP_LINEAR
		_tpl[id] = {"node": root, "min": mn, "max": mx}

func _play(h: Dictionary, names: Array, spd: float = 1.0) -> void:
	var apv: Variant = h.get("ap", null)
	if apv == null:
		return
	var ap: AnimationPlayer = apv
	var found: String = ""
	var list: PackedStringArray = ap.get_animation_list()
	for nm in names:
		var want: String = str(nm)
		for an in list:
			if str(an).to_lower() == want:
				found = str(an)
				break
		if found == "":
			for an in list:
				if str(an).to_lower().find(want) >= 0:
					found = str(an)
					break
		if found != "":
			break
	if found == "":
		return
	ap.speed_scale = spd
	if str(h.get("cur", "")) != found:
		ap.play(found, 0.15)
		h["cur"] = found

func _visual(id: String, h: float, yaw: float, proc_kind: String, sy: float = 1.0, w: float = 0.0, tint: Color = Color(1, 1, 1, 1), tinted: bool = false) -> Dictionary:
	var root := Node3D.new()
	var d: Dictionary = {"root": root, "ap": null, "cur": ""}
	if _tpl.has(id):
		var T: Dictionary = _tpl[id]
		var model: Node3D = (T["node"] as Node3D).duplicate() as Node3D
		var mn: Vector3 = T["min"]
		var mx: Vector3 = T["max"]
		var s: float = 1.0
		if h > 0.0:
			s = h / maxf(0.01, mx.y - mn.y)
		elif w > 0.0:
			s = w / maxf(0.01, mx.x - mn.x)
		var wrap := Node3D.new()
		wrap.rotation.y = yaw
		root.add_child(wrap)
		wrap.add_child(model)
		model.scale = Vector3(s, s * sy, s)
		model.position = Vector3(-(mn.x + mx.x) * 0.5 * s, -mn.y * s * sy, -(mn.z + mx.z) * 0.5 * s)
		if tinted:
			var ms: Array = []
			_find_meshes(model, ms)
			for m in ms:
				var mi: MeshInstance3D = m
				if mi.mesh == null:
					continue
				for si in range(mi.mesh.get_surface_count()):
					var om: Material = mi.get_active_material(si)
					if om is StandardMaterial3D:
						var dm: StandardMaterial3D = (om as StandardMaterial3D).duplicate() as StandardMaterial3D
						dm.albedo_color = tint
						mi.set_surface_override_material(si, dm)
		d["ap"] = _find_ap(model)
		_play(d, ["idle"])
	else:
		root.add_child(_proc_for(proc_kind, tint))
	return d

func _proc_for(kind: String, tint: Color) -> Node3D:
	var g := Node3D.new()
	var wood: Color = Color(0.73, 0.51, 0.29)
	var dark: Color = Color(0.17, 0.15, 0.13)
	var red: Color = Color(0.76, 0.2, 0.12)
	if kind == "loco":
		_cyl(g, 0.5, 1.7, red, Vector3(0.35, 1.1, 0.0), PI / 2.0)
		_box(g, Vector3(0.9, 1.2, 1.15), red, Vector3(-0.75, 1.15, 0.0))
		_box(g, Vector3(1.05, 0.12, 1.3), dark, Vector3(-0.75, 1.8, 0.0))
	elif kind == "cow":
		var wh: Color = Color(0.96, 0.94, 0.9)
		_box(g, Vector3(0.9, 0.5, 0.45), wh, Vector3(0.0, 0.55, 0.0))
		_box(g, Vector3(0.32, 0.32, 0.34), wh, Vector3(0.55, 0.78, 0.0))
		_box(g, Vector3(0.28, 0.22, 0.38), Color(0.95, 0.7, 0.7), Vector3(0.74, 0.7, 0.0))
		_box(g, Vector3(0.3, 0.25, 0.47), Color(0.1, 0.1, 0.12), Vector3(-0.15, 0.62, 0.0))
		for lx in [-0.3, 0.3]:
			for lz in [-0.15, 0.15]:
				_box(g, Vector3(0.1, 0.35, 0.1), wh, Vector3(float(lx), 0.17, float(lz)))
	elif kind == "koala":
		var gc: Color = Color(0.55, 0.56, 0.6)
		_sph(g, 0.34, gc, Vector3(0.0, 0.42, 0.0))
		_sph(g, 0.26, gc, Vector3(0.1, 0.85, 0.0))
		_sph(g, 0.13, Color(0.79, 0.81, 0.84), Vector3(0.08, 1.0, -0.2))
		_sph(g, 0.13, Color(0.79, 0.81, 0.84), Vector3(0.08, 1.0, 0.2))
	elif kind == "hero":
		var cap := MeshInstance3D.new()
		var cm := CapsuleMesh.new()
		cm.radius = 0.3
		cm.height = 1.3
		cm.material = _mat(tint, 0.0, 0.55)
		cap.mesh = cm
		cap.position = Vector3(0.0, 0.75, 0.0)
		g.add_child(cap)
		_sph(g, 0.28, Color(0.95, 0.79, 0.63), Vector3(0.0, 1.5, 0.0))
		_box(g, Vector3(0.5, 0.14, 0.5), tint, Vector3(0.0, 1.75, 0.0))
	elif kind == "pad":
		_cyl(g, 0.6, 0.22, dark, Vector3(0.0, 0.11, 0.0))
		_cyl(g, 0.5, 0.1, Color(0.98, 0.8, 0.08), Vector3(0.0, 0.6, 0.0))
		_cyl(g, 0.12, 0.4, Color(0.88, 0.11, 0.28), Vector3(0.0, 0.35, 0.0))
	elif kind == "flag":
		_cyl(g, 0.07, 3.2, Color(0.8, 0.84, 0.87), Vector3(0.0, 1.6, 0.0))
		_box(g, Vector3(1.3, 0.8, 0.05), Color(0.94, 0.27, 0.27), Vector3(0.7, 2.8, 0.0))
		_box(g, Vector3(1.6, 0.22, 1.0), wood, Vector3(0.0, 0.11, 0.0))
	elif kind == "coin":
		var cn := _cyl(g, 0.38, 0.1, _col(str(TH.get("accent", "#fde047"))), Vector3.ZERO)
		cn.rotation.x = PI / 2.0
	elif kind == "bridge":
		_box(g, Vector3(2.0, 0.14, 2.0), wood, Vector3.ZERO)
		_box(g, Vector3(2.0, 0.35, 0.1), Color(0.48, 0.29, 0.13), Vector3(0.0, 0.3, 1.0))
		_box(g, Vector3(2.0, 0.35, 0.1), Color(0.48, 0.29, 0.13), Vector3(0.0, 0.3, -1.0))
	return g

func _proc_chassis() -> Node3D:
	var g := Node3D.new()
	var dark: Color = Color(0.17, 0.15, 0.13)
	_box(g, Vector3(4.6, 0.4, 1.5), dark, Vector3(0.2, 0.5, 0.0))
	_cyl(g, 0.2, 0.9, dark, Vector3(1.55, 1.15, 0.0))
	_cyl(g, 0.3, 0.2, dark, Vector3(1.55, 1.65, 0.0))
	_box(g, Vector3(0.9, 0.35, 1.5), Color(0.76, 0.2, 0.12), Vector3(2.65, 0.35, 0.0), -0.35)
	for wx in [-1.4, -0.4, 0.6, 1.6]:
		_cyl(g, 0.36, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.36, 0.78), PI / 2.0)
		_cyl(g, 0.36, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.36, -0.78), PI / 2.0)
	return g

func _proc_tender() -> Node3D:
	var g := Node3D.new()
	var dark: Color = Color(0.17, 0.15, 0.13)
	_box(g, Vector3(1.7, 0.7, 1.15), dark, Vector3(0.0, 0.7, 0.0))
	_box(g, Vector3(1.5, 0.15, 1.0), Color(0.08, 0.08, 0.1), Vector3(0.0, 1.1, 0.0))
	for wx in [-0.5, 0.5]:
		_cyl(g, 0.28, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.3, 0.6), PI / 2.0)
		_cyl(g, 0.28, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.3, -0.6), PI / 2.0)
	g.scale = Vector3(1.25, 1.25, 1.25)
	return g

# ---- persistent entities ----
func _make_players() -> void:
	var cap := CapsuleShape3D.new()
	cap.radius = 0.4
	cap.height = 1.6
	p1_body = _make_body("char", cap, Vector3.ZERO, self) as CharacterBody3D
	(p1_body.get_child(0) as CollisionShape3D).position.y = 0.8
	var cap2 := CapsuleShape3D.new()
	cap2.radius = 0.4
	cap2.height = 1.6
	p2_body = _make_body("char", cap2, Vector3.ZERO, self) as CharacterBody3D
	(p2_body.get_child(0) as CollisionShape3D).position.y = 0.8
	hero1 = _make_hero(p1_body, Color(0.22, 0.88, 1.0), Color(0.5, 0.91, 1.0), "P1")
	hero2 = _make_hero(p2_body, Color(1.0, 0.42, 0.84), Color(1.0, 0.63, 0.88), "P2")

func _make_hero(body: Node3D, ring_col: Color, tint: Color, label: String) -> Dictionary:
	var v: Dictionary = _visual("anim_hero_racer", 1.6, PI / 2.0, "hero", 1.0, 0.0, tint, true)
	var vr: Node3D = v["root"]
	body.add_child(vr)
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.78
	tm.outer_radius = 0.9
	tm.material = _add_mat(ring_col, null)
	ring.mesh = tm
	ring.position = Vector3(0.0, 0.06, 0.0)
	body.add_child(ring)
	var lb := Label3D.new()
	lb.text = label
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lb.no_depth_test = true
	lb.font_size = 56
	lb.pixel_size = 0.012
	lb.outline_size = 12
	lb.modulate = ring_col
	lb.position = Vector3(0.0, 2.5, 0.0)
	body.add_child(lb)
	v["yaw"] = 0.0
	v["y"] = 0.0
	return v

func _add_mat(color: Color, tex: Texture2D) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = color
	if tex != null:
		m.albedo_texture = tex
		m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	return m

func _make_train() -> void:
	if has_node("TrainRoot"):
		var old_root: Node = get_node("TrainRoot")
		remove_child(old_root)
		old_root.free()
	train_root = Node3D.new()
	train_root.name = "TrainRoot"
	add_child(train_root)
	tilt = Node3D.new()
	train_root.add_child(tilt)
	loco_v = _visual("vehicle_train_locomotive", 2.3, 0.0, "loco")
	var lr: Node3D = loco_v["root"]
	lr.position = Vector3(0.2, 0.7, 0.0)
	tilt.add_child(lr)
	tilt.add_child(_proc_chassis())
	var td: Node3D = _proc_tender()
	td.position = Vector3(-3.5, 0.0, 0.0)
	tilt.add_child(td)

# ---- HUD ----
func _hud_box(pos: Vector2, size: Vector2, fs: int, col: Color, align: int) -> Label:
	var bg := ColorRect.new()
	bg.color = Color(0.125, 0.047, 0.157, 0.74)
	bg.position = pos
	bg.size = size
	hud_root.add_child(bg)
	var lb := Label.new()
	lb.position = Vector2(8.0, 3.0)
	lb.size = size - Vector2(16.0, 6.0)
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
	hud_root.size = Vector2(1280.0, 720.0)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(hud_root)
	lbl_tl = _hud_box(Vector2(12.0, 8.0), Vector2(156.0, 84.0), 13, Color(1.0, 0.9, 0.7), HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _hud_box(Vector2(1092.0, 8.0), Vector2(176.0, 84.0), 22, Color(0.99, 0.88, 0.28), HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _hud_box(Vector2(180.0, 8.0), Vector2(904.0, 46.0), 13, Color(1.0, 0.94, 0.55), HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _hud_box(Vector2(180.0, 58.0), Vector2(904.0, 34.0), 13, Color(1.0, 0.97, 0.93), HORIZONTAL_ALIGNMENT_CENTER)
	map_ctl = Control.new()
	map_ctl.position = Vector2(12.0, 626.0)
	map_ctl.size = Vector2(1256.0, 84.0)
	map_ctl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	map_ctl.draw.connect(_draw_map)
	hud_root.add_child(map_ctl)
	lbl_banner = Label.new()
	lbl_banner.position = Vector2(240.0, 180.0)
	lbl_banner.size = Vector2(800.0, 120.0)
	lbl_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_banner.add_theme_font_size_override("font_size", 40)
	lbl_banner.add_theme_color_override("font_color", Color(0.99, 0.88, 0.28))
	lbl_banner.add_theme_color_override("font_outline_color", Color(0.3, 0.1, 0.05))
	lbl_banner.add_theme_constant_override("outline_size", 10)
	hud_root.add_child(lbl_banner)

func _make_audio() -> void:
	# the dummy audio driver of headless runs leaks playback objects at exit, so skip audio there
	if DisplayServer.get_name() == "headless":
		return
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Variant = load("res://scripts/sfxr.gd")
		if scr != null and scr is GDScript:
			var inst: Variant = (scr as GDScript).new()
			if inst is Node:
				sfxr = inst as Node
				add_child(sfxr)

func _sfx(kind: String) -> void:
	if sfxr != null and sfxr.has_method("play_sfx"):
		sfxr.call("play_sfx", kind)

func _say(clip: String) -> void:
	var now: float = Time.get_ticks_msec() / 1000.0
	if now - last_voice < 2.6 or voice_player == null:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not voice_cache.has(clip):
		if FileAccess.file_exists(path):
			var st: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
			voice_cache[clip] = st
		else:
			voice_cache[clip] = null
	var s: Variant = voice_cache[clip]
	if s != null:
		last_voice = now
		voice_player.stream = s as AudioStream
		voice_player.play()

# ---- world build (per level) ----
func _in_chasm(x: float, z: float) -> bool:
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		if int(E["gap"]) == 0:
			continue
		var a: Vector2 = Ln[int(E["a"])]
		var ux: float = float(E["ux"])
		var uz: float = float(E["uz"])
		var rx: float = x - a.x
		var rz: float = z - a.y
		var al: float = rx * ux + rz * uz
		var la: float = -rx * uz + rz * ux
		if al > 0.8 and al < float(E["len"]) - 0.8 and absf(la) < _f("chasmHalf"):
			return true
	return false

func _over_chasm(x: float, z: float) -> bool:
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		if int(E["gap"]) == 0:
			continue
		var a: Vector2 = Ln[int(E["a"])]
		var ux: float = float(E["ux"])
		var uz: float = float(E["uz"])
		var rx: float = x - a.x
		var rz: float = z - a.y
		var al: float = rx * ux + rz * uz
		var la: float = -rx * uz + rz * ux
		if al > 0.2 and al < float(E["len"]) - 0.2 and absf(la) < _f("chasmHalf") + 1.2:
			return true
	return false

func _pt_on(e: int, u: float, lat: float) -> Vector2:
	var E: Dictionary = Le[e]
	var a: Vector2 = Ln[int(E["a"])]
	var ln: float = float(E["len"])
	var ux: float = float(E["ux"])
	var uz: float = float(E["uz"])
	return Vector2(a.x + ux * ln * u - uz * lat, a.y + uz * ln * u + ux * lat)

func _tile_mesh(t: float, depth: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var h: float = t * 0.5
	var faces: Array = [
		[Vector3(0, 1, 0), Vector3(-h, 0, -h), Vector3(h, 0, -h), Vector3(h, 0, h), Vector3(-h, 0, h)],
		[Vector3(0, 0, 1), Vector3(-h, 0, h), Vector3(h, 0, h), Vector3(h, -depth, h), Vector3(-h, -depth, h)],
		[Vector3(0, 0, -1), Vector3(h, 0, -h), Vector3(-h, 0, -h), Vector3(-h, -depth, -h), Vector3(h, -depth, -h)],
		[Vector3(1, 0, 0), Vector3(h, 0, h), Vector3(h, 0, -h), Vector3(h, -depth, -h), Vector3(h, -depth, h)],
		[Vector3(-1, 0, 0), Vector3(-h, 0, -h), Vector3(-h, 0, h), Vector3(-h, -depth, h), Vector3(-h, -depth, -h)]]
	for f in faces:
		var fa: Array = f
		var nrm: Vector3 = fa[0]
		var order: Array = [1, 2, 3, 1, 3, 4]
		for oi in order:
			var v: Vector3 = fa[int(oi)]
			var k: float = 0.28 + 0.72 * minf(1.0, (v.y + depth) / depth)
			st.set_normal(nrm)
			st.set_color(Color(k, k * 0.96, k * 0.92, 1.0))
			st.add_vertex(v)
	return st.commit()

func _ties(parent: Node, ln: float, color: Color, spacing: float) -> void:
	var n: int = maxi(1, int(floor(ln / spacing)))
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	var bm := BoxMesh.new()
	bm.size = Vector3(0.3, 0.1, 1.7)
	bm.material = _mat(color)
	mm.mesh = bm
	mm.instance_count = n
	for i in range(n):
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3((float(i) + 0.5) * ln / float(n), 0.05, 0.0)))
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	parent.add_child(mmi)

func _build_world() -> void:
	if world_root != null:
		remove_child(world_root)
		world_root.queue_free()
	world_root = Node3D.new()
	add_child(world_root)
	rails_by_edge = []
	gap_nodes = []
	bridge_nodes = []
	bridge_t = []
	sw_objs = []
	crit_list = []
	coin_list = []
	var steel: Color = Color(0.81, 0.84, 0.87)
	var wood: Color = Color(0.48, 0.29, 0.13)
	var wood2: Color = Color(0.73, 0.51, 0.29)
	var accent: Color = _col(str(TH.get("accent", "#fde047")))
	var tile: float = 2.0
	var x0: float = floorf((L_bx0 - 18.0) / tile) * tile
	var x1: float = L_bx1 + 40.0
	var z0: float = floorf((L_bz0 - 16.0) / tile) * tile
	var z1: float = L_bz1 + 26.0
	# collider floor + river
	var fbox: BoxShape3D = floor_shape.shape as BoxShape3D
	fbox.size = Vector3(x1 - x0 + 4.0, 1.0, z1 - z0 + 4.0)
	floor_body.position = Vector3((x0 + x1) * 0.5, -0.5, (z0 + z1) * 0.5)
	var rmesh: PlaneMesh = floor_mesh.mesh as PlaneMesh
	rmesh.size = Vector2(x1 - x0 + 40.0, z1 - z0 + 40.0)
	# canyon-holed ground tiles
	var pts: Array = []
	var gx: float = x0 + 1.0
	while gx < x1:
		var gz: float = z0 + 1.0
		while gz < z1:
			if not _in_chasm(gx, gz):
				pts.append(Vector2(gx, gz))
			gz += tile
		gx += tile
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var tm: ArrayMesh = _tile_mesh(tile, 5.0)
	var tmat := StandardMaterial3D.new()
	tmat.vertex_color_use_as_albedo = true
	tmat.roughness = 0.95
	tm.surface_set_material(0, tmat)
	mm.mesh = tm
	mm.instance_count = pts.size()
	var gcol: Color = _col(str(TH.get("ground", "#b45309")))
	for i in range(pts.size()):
		var pv: Vector2 = pts[i]
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(pv.x, 0.0, pv.y)))
		var hsh: float = float((int(floor(pv.x)) * 73 + int(floor(pv.y)) * 131) & 15) / 15.0
		mm.set_instance_color(i, gcol * (0.93 + hsh * 0.14))
	var tiles := MultiMeshInstance3D.new()
	tiles.multimesh = mm
	world_root.add_child(tiles)
	# rails, ties, bridges, beacons
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		var a: Vector2 = Ln[int(E["a"])]
		var ln: float = float(E["len"])
		var g := Node3D.new()
		g.position = Vector3(a.x, 0.0, a.y)
		g.rotation.y = _yaw_of(float(E["ux"]), float(E["uz"]))
		world_root.add_child(g)
		var rails: Array = []
		gap_nodes.append(null)
		bridge_nodes.append(null)
		bridge_t.append(0.0)
		if int(E["gap"]) == 0:
			_box(g, Vector3(ln, 0.06, 2.0), Color(0.54, 0.35, 0.17), Vector3(ln * 0.5, 0.03, 0.0))
			_ties(g, ln, wood, 0.9)
			for rz in [-0.6, 0.6]:
				rails.append(_box(g, Vector3(ln, 0.12, 0.12), steel, Vector3(ln * 0.5, 0.16, float(rz))))
		else:
			var bg := Node3D.new()
			var nseg: int = maxi(2, int(round(ln / 2.2)))
			var sw_len: float = ln / float(nseg)
			_box(bg, Vector3(ln, 0.12, 2.0), wood2, Vector3(ln * 0.5, 0.0, 0.0))
			_ties(bg, ln, wood2, 0.9)
			for rz in [-0.6, 0.6]:
				_box(bg, Vector3(ln, 0.12, 0.12), steel, Vector3(ln * 0.5, 0.16, float(rz)))
			for k in range(nseg):
				var bv: Dictionary = _visual("landmark_wooden_bridge", 0.0, 0.0, "bridge", 0.55, sw_len * 0.95)
				var br: Node3D = bv["root"]
				br.position = Vector3((float(k) + 0.5) * sw_len, 0.05, 0.0)
				bg.add_child(br)
			bg.visible = false
			g.add_child(bg)
			bridge_nodes[i] = bg
			var gg := Node3D.new()
			var gm := MeshInstance3D.new()
			var pm := PlaneMesh.new()
			pm.size = Vector2(ln, 1.8)
			pm.material = _add_mat(Color(accent.r, accent.g, accent.b, 0.22), null)
			gm.mesh = pm
			gm.position = Vector3(ln * 0.5, 0.2, 0.0)
			gg.add_child(gm)
			_cyl(gg, 0.08, 2.6, accent, Vector3(ln * 0.5, 1.3, 2.4))
			var sign_n := _box(gg, Vector3(1.1, 0.75, 0.1), accent, Vector3(ln * 0.5, 2.8, 2.4))
			var rg := MeshInstance3D.new()
			var tm2 := TorusMesh.new()
			tm2.inner_radius = 0.93
			tm2.outer_radius = 1.0
			tm2.material = _add_mat(Color(accent.r, accent.g, accent.b, 0.7), null)
			rg.mesh = tm2
			rg.position = Vector3(ln * 0.5, 0.25, 0.0)
			var rr: float = _f("interactRange")
			rg.scale = Vector3(rr, 1.0, rr)
			gg.add_child(rg)
			gg.set_meta("sign", sign_n)
			gg.set_meta("ring", rg)
			g.add_child(gg)
			gap_nodes[i] = gg
		rails_by_edge.append(rails)
	# switches, buffer stops
	for i in range(Ln.size()):
		var n: Vector2 = Ln[i]
		var oo: Array = Lo[i]
		sw_objs.append(null)
		if oo.size() > 1:
			var e0: Dictionary = Le[int(oo[0])]
			var padv: Dictionary = _visual("anim_plat_spring_bounce", 0.8, 0.0, "pad")
			var pr: Node3D = padv["root"]
			pr.position = Vector3(n.x, 0.0, n.y + (-2.3 if float(e0["uz"]) > 0.0 else 2.3))
			world_root.add_child(pr)
			var arrow := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.0
			cm.bottom_radius = 0.4
			cm.height = 1.3
			cm.material = _mat(Color(0.49, 1.0, 0.42), 0.9)
			arrow.mesh = cm
			arrow.rotation.z = -PI / 2.0
			var arrow_root := Node3D.new()
			arrow_root.add_child(arrow)
			world_root.add_child(arrow_root)
			var ring := MeshInstance3D.new()
			var tm3 := TorusMesh.new()
			tm3.inner_radius = 0.93
			tm3.outer_radius = 1.0
			tm3.material = _add_mat(Color(0.49, 1.0, 0.42, 0.5), null)
			ring.mesh = tm3
			ring.position = Vector3(n.x, 0.22, n.y)
			var rr2: float = _f("interactRange")
			ring.scale = Vector3(rr2, 1.0, rr2)
			world_root.add_child(ring)
			sw_objs[i] = {"pad": padv, "arrow": arrow_root, "ring": ring}
		elif oo.size() == 0 and i != L_goal:
			var ein: Dictionary = {}
			for ee in Le:
				var ed: Dictionary = ee
				if int(ed["b"]) == i:
					ein = ed
			var bs := Node3D.new()
			bs.position = Vector3(n.x, 0.0, n.y)
			bs.rotation.y = _yaw_of(float(ein["ux"]), float(ein["uz"]))
			world_root.add_child(bs)
			_box(bs, Vector3(0.4, 1.0, 2.0), Color(0.76, 0.2, 0.12), Vector3(0.4, 0.5, 0.0))
			_box(bs, Vector3(0.42, 0.25, 2.02), Color(0.96, 0.94, 0.9), Vector3(0.4, 0.75, 0.0))
	# goal
	var gn: Vector2 = Ln[L_goal]
	var ge: Dictionary = {}
	for ee2 in Le:
		var ed2: Dictionary = ee2
		if int(ed2["b"]) == L_goal:
			ge = ed2
	var gux: float = float(ge["ux"])
	var guz: float = float(ge["uz"])
	var fv: Dictionary = _visual("plat_goal_flagpole", 4.6, 0.0, "flag")
	var fr: Node3D = fv["root"]
	fr.position = Vector3(gn.x + gux * 3.0, 0.0, gn.y + guz * 3.0 - 3.4)
	world_root.add_child(fr)
	var pg := Node3D.new()
	pg.position = Vector3(gn.x + gux * 7.0, 0.0, gn.y + guz * 7.0 + 3.6)
	world_root.add_child(pg)
	_cyl(pg, 0.09, 5.2, steel, Vector3(0.0, 2.6, 0.0))
	_box(pg, Vector3(2.2, 1.3, 0.06), Color(0.13, 0.77, 0.37), Vector3(1.15, 4.4, 0.0))
	_box(pg, Vector3(0.7, 0.65, 0.07), Color(0.96, 0.94, 0.9), Vector3(0.55, 4.7, 0.0))
	_box(pg, Vector3(0.7, 0.65, 0.07), Color(0.96, 0.94, 0.9), Vector3(1.65, 4.1, 0.0))
	_box(world_root, Vector3(7.0, 0.3, 4.0), wood2, Vector3(gn.x + gux * 4.5, 0.15, gn.y + guz * 4.5 + 0.5))
	goal_pos = Vector3(gn.x + gux * 4.5, 0.0, gn.y + guz * 4.5 + 2.2)
	# stations + critters
	for i in range(Ls.size()):
		var s: Dictionary = Ls[i]
		var E2: Dictionary = Le[int(s["e"])]
		var side: float = -1.0 if float(E2["ux"]) >= 0.0 else 1.0
		var p: Vector2 = _pt_on(int(s["e"]), float(s["u"]), 2.6 * side)
		_box(world_root, Vector3(2.6, 0.3, 1.9), wood2, Vector3(p.x, 0.15, p.y))
		_cyl(world_root, 0.06, 1.8, wood, Vector3(p.x - 1.0, 0.9, p.y - 0.7 * side))
		_box(world_root, Vector3(0.7, 0.45, 0.06), accent, Vector3(p.x - 1.0, 1.8, p.y - 0.7 * side))
		var kind: String = str(s["kind"])
		var cv: Dictionary = {}
		if kind == "cow":
			cv = _visual("anim_dairy_cow", 1.25, 0.0, "cow")
		else:
			cv = _visual("anim_koala_cute", 0.95, PI / 2.0, "koala")
		var cr: Node3D = cv["root"]
		cr.position = Vector3(p.x, 0.3, p.y)
		cr.rotation.y = _yaw_of(0.0, side)
		world_root.add_child(cr)
		crit_list.append({"v": cv, "st": 0, "t": 0.0, "x": p.x, "z": p.y, "slot": 0, "sx": p.x, "sy": 0.3, "sz": p.y, "k": 0})
	# coins
	for i in range(Lc.size()):
		var c: Vector2 = Lc[i]
		var kv: Dictionary = _visual("plat_star_coin", 0.85, 0.0, "coin")
		var kr: Node3D = kv["root"]
		kr.position = Vector3(c.x, 1.0, c.y)
		world_root.add_child(kr)
		coin_list.append(kv)
	# decor
	var rnd := RandomNumberGenerator.new()
	rnd.seed = 7 + lvl * 101
	var mesa_cols: Array = [Color(0.76, 0.25, 0.05), Color(0.71, 0.33, 0.04), Color(0.6, 0.2, 0.07), Color(0.85, 0.47, 0.02)]
	for i in range(34):
		var w: float = 8.0 + rnd.randf() * 18.0
		var h: float = 7.0 + rnd.randf() * 20.0
		var d: float = 8.0 + rnd.randf() * 14.0
		var mx: float = L_bx0 - 10.0 + rnd.randf() * (L_bx1 - L_bx0 + 60.0)
		var mz: float = L_bz0 - 24.0 - rnd.randf() * 40.0
		_box(world_root, Vector3(w, h, d), mesa_cols[i % 4], Vector3(mx, h * 0.5 - 1.0, mz))
	for i in range(70):
		var rx: float = L_bx0 + rnd.randf() * (L_bx1 - L_bx0)
		var rz2: float = (L_bz0 - 2.0 - rnd.randf() * 12.0) if rnd.randf() < 0.55 else (L_bz1 + 3.0 + rnd.randf() * 14.0)
		if _in_chasm(rx, rz2):
			continue
		if rnd.randf() < 0.5:
			var cg := Node3D.new()
			cg.position = Vector3(rx, 0.0, rz2)
			world_root.add_child(cg)
			var gc: Color = Color(0.25, 0.49, 0.23)
			_cyl(cg, 0.28, 2.2, gc, Vector3(0.0, 1.1, 0.0))
			_cyl(cg, 0.18, 0.9, gc, Vector3(0.5, 1.4, 0.0))
			_cyl(cg, 0.18, 0.7, gc, Vector3(-0.45, 1.0, 0.0))
		else:
			_sph(world_root, 0.4 + rnd.randf() * 0.5, Color(0.55, 0.29, 0.11), Vector3(rx, 0.3, rz2))
	if p1_body != null:
		p1_body.position = Vector3(p1x, 0.0, p1z)
		p2_body.position = Vector3(p2x, 0.0, p2z)

# ---------------------------------------------------------------------------
# input, players, loop
# ---------------------------------------------------------------------------
func _move_players(_dt: float, c1: Dictionary, c2: Dictionary) -> void:
	_move_one(p1_body, c1, _f("p1Speed"), 1)
	_move_one(p2_body, c2, _f("p2Speed"), 2)

func _move_one(body: CharacterBody3D, c: Dictionary, spd: float, which: int) -> void:
	if body == null:
		return
	var cx: float = float(c["x"])
	var cz: float = float(c["z"])
	var l: float = sqrt(cx * cx + cz * cz)
	if l > 1.0:
		cx /= l
		cz /= l
	var mv: int = 1 if l > 0.1 else 0
	body.velocity = Vector3(cx * spd, -2.0, cz * spd)
	body.move_and_slide()
	var nx: float = clampf(body.position.x, L_bx0, L_bx1)
	var nz: float = clampf(body.position.z, L_bz0, L_bz1)
	body.position = Vector3(nx, body.position.y, nz)
	if which == 1:
		p1x = nx
		p1z = nz
		p1mv = mv
		if mv == 1:
			p1fx = cx
			p1fz = cz
	else:
		p2x = nx
		p2z = nz
		p2mv = mv
		if mv == 1:
			p2fx = cx
			p2fz = cz

func _axis(neg: bool, pos: bool) -> float:
	return (1.0 if pos else 0.0) - (1.0 if neg else 0.0)

func _read_human() -> Dictionary:
	var k1l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var k1r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var k1u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var k1d: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var c1: Dictionary = {"x": _axis(k1l, k1r), "z": _axis(k1u, k1d), "act": false, "brake": false}
	var c2: Dictionary = {"x": _axis(Input.is_key_pressed(KEY_LEFT), Input.is_key_pressed(KEY_RIGHT)), "z": _axis(Input.is_key_pressed(KEY_UP), Input.is_key_pressed(KEY_DOWN)), "act": false, "brake": false}
	var enter_key: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var sp: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump") or (Input.is_action_pressed("ui_accept") and not enter_key)
	if sp and not prev_sp:
		c1["act"] = true
	prev_sp = sp
	if enter_key and not prev_en:
		c2["act"] = true
		c2["brake"] = Input.is_key_pressed(KEY_DOWN)
	prev_en = enter_key
	for d in Input.get_connected_joypads():
		var dev: int = int(d)
		var tg: Dictionary = c1 if dev % 2 == 0 else c2
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var az: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.18:
			ax = 0.0
		if absf(az) < 0.18:
			az = 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
			az -= 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			az += 1.0
		tg["x"] = float(tg["x"]) + ax
		tg["z"] = float(tg["z"]) + az
		var a: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		var b: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_B) or Input.is_joy_button_pressed(dev, JOY_BUTTON_X)
		var was: bool = bool(pad_prev.get(dev, false))
		if (a or b) and not was:
			tg["act"] = true
			if dev % 2 == 1 and (b or az > 0.5):
				tg["brake"] = true
		pad_prev[dev] = a or b
	if absf(float(c1["x"])) > 0.01 or absf(float(c1["z"])) > 0.01 or bool(c1["act"]):
		t_in1 = sim_time
	if absf(float(c2["x"])) > 0.01 or absf(float(c2["z"])) > 0.01 or bool(c2["act"]):
		t_in2 = sim_time
	return {"c1": c1, "c2": c2}

func _ai_roles() -> Dictionary:
	if not ai_on:
		return {"r1": false, "r2": false}
	return {"r1": sim_time - t_in1 > 4.0, "r2": sim_time - t_in2 > 4.0}

func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	var hum: Dictionary = _read_human()
	var r: Dictionary = _ai_roles()
	var c1: Dictionary = hum["c1"]
	var c2: Dictionary = hum["c2"]
	var alive: bool = phase != "win" and phase != "lose"
	if bool(r["r1"]):
		c1 = _ai_p1() if alive else {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	if bool(r["r2"]):
		c2 = _ai_p2() if alive else {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	_sim_step(dt, c1, c2)

func _process(delta: float) -> void:
	var tab: bool = Input.is_key_pressed(KEY_TAB)
	if tab and not prev_tab:
		ai_on = not ai_on
		_pop(Vector3(p1x, 3.0, p1z), "AI BUDDY ON" if ai_on else "AI BUDDY OFF", Color(0.58, 0.77, 0.99))
	prev_tab = tab
	var rk: bool = Input.is_key_pressed(KEY_R)
	if rk and not prev_r:
		_reset_all()
	prev_r = rk
	var evs: Array = events.duplicate()
	events.clear()
	for e in evs:
		_on_event(e)
	if banner_t > 0.0:
		banner_t -= delta
	_update_visuals(delta)
	_update_hud()
	if hud_root != null:
		var vs: Vector2 = get_viewport().get_visible_rect().size
		hud_root.scale = Vector2(vs.x / 1280.0, vs.y / 720.0)
	if map_ctl != null:
		map_ctl.queue_redraw()

# ---------------------------------------------------------------------------
# events + vfx
# ---------------------------------------------------------------------------
func _fx_get(kind: String) -> Dictionary:
	for f in fx_pool:
		var fd: Dictionary = f
		if not bool(fd["on"]) and str(fd["kind"]) == kind:
			return fd
	var mi := MeshInstance3D.new()
	var m: StandardMaterial3D = null
	if kind == "ring":
		var tm := TorusMesh.new()
		tm.inner_radius = 0.92
		tm.outer_radius = 1.0
		m = _add_mat(Color(1, 1, 1, 1), null)
		tm.material = m
		mi.mesh = tm
	else:
		var qm := QuadMesh.new()
		qm.size = Vector2(1.0, 1.0)
		m = _add_mat(Color(1, 1, 1, 1), _glow_tex)
		qm.material = m
		mi.mesh = qm
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	add_child(mi)
	var f2: Dictionary = {"kind": kind, "node": mi, "mat": m, "on": false, "t": 0.0, "life": 1.0, "size": 1.0, "v": Vector3.ZERO, "col": Color(1, 1, 1, 1)}
	fx_pool.append(f2)
	return f2

func _fx_start(f: Dictionary, pos: Vector3, col: Color, size: float, life: float, v: Vector3 = Vector3.ZERO) -> void:
	f["on"] = true
	f["t"] = 0.0
	f["life"] = life
	f["size"] = size
	f["v"] = v
	f["col"] = col
	var mi: MeshInstance3D = f["node"]
	mi.position = pos
	mi.visible = true

func _burst(pos: Vector3, col: Color, size: float) -> void:
	_fx_start(_fx_get("star"), pos + Vector3(0.0, 0.5, 0.0), col, 3.2 * size, 0.55)
	_fx_start(_fx_get("ring"), pos + Vector3(0.0, 0.1, 0.0), col, 4.5 * size, 0.6)
	for i in range(8):
		var a: float = float(i) / 8.0 * TAU + pos.x
		_fx_start(_fx_get("glow"), pos + Vector3(0.0, 0.6, 0.0), col, 0.5 * size, 0.7, Vector3(cos(a) * 4.0 * size, 3.5 * size, sin(a) * 4.0 * size))

func _fx_update(dt: float) -> void:
	for f in fx_pool:
		var fd: Dictionary = f
		if not bool(fd["on"]):
			continue
		fd["t"] = float(fd["t"]) + dt
		var life: float = float(fd["life"])
		var u: float = float(fd["t"]) / life
		var mi: MeshInstance3D = fd["node"]
		var m: StandardMaterial3D = fd["mat"]
		var col: Color = fd["col"]
		if u >= 1.0:
			fd["on"] = false
			mi.visible = false
			continue
		var kind: String = str(fd["kind"])
		var size: float = float(fd["size"])
		if kind == "ring":
			var rr: float = size * (1.0 - pow(1.0 - u, 2.0))
			mi.scale = Vector3(rr, 1.0, rr)
		elif kind == "star":
			var rs: float = size * (0.5 + u)
			mi.scale = Vector3(rs, rs, 1.0)
		else:
			var v: Vector3 = fd["v"]
			mi.position += v * dt
			v.y -= 9.0 * dt
			fd["v"] = v
			var gs: float = size * (1.0 - u * 0.6)
			mi.scale = Vector3(gs, gs, 1.0)
		m.albedo_color = Color(col.r, col.g, col.b, 1.0 - u)
	for p in puffs:
		var pd: Dictionary = p
		if not bool(pd["on"]):
			continue
		pd["t"] = float(pd["t"]) + dt
		var pu: float = float(pd["t"]) / 1.1
		var pn: MeshInstance3D = pd["node"]
		if pu >= 1.0:
			pd["on"] = false
			pn.visible = false
			continue
		pn.position += Vector3(-dt * 0.4, dt * 1.6, 0.0)
		var ps: float = (0.6 + pu * 1.8) * float(pd["big"])
		pn.scale = Vector3(ps, ps, 1.0)
		var pm: StandardMaterial3D = pd["mat"]
		pm.albedo_color = Color(1, 1, 1, 0.7 * (1.0 - pu))
	for q in pops:
		var qd: Dictionary = q
		if not bool(qd["on"]):
			continue
		qd["t"] = float(qd["t"]) + dt
		var ql: Label3D = qd["node"]
		if float(qd["t"]) > 1.3:
			qd["on"] = false
			ql.visible = false
			continue
		var base: Vector3 = qd["pos"]
		ql.position = base + Vector3(0.0, float(qd["t"]) * 1.6, 0.0)
		var qc: Color = qd["col"]
		ql.modulate = Color(qc.r, qc.g, qc.b, clampf(2.2 - float(qd["t"]) * 1.6, 0.0, 1.0))

func _emit_puff(pos: Vector3, big: bool) -> void:
	var slot: Dictionary = {}
	for p in puffs:
		var pd: Dictionary = p
		if not bool(pd["on"]):
			slot = pd
			break
	if slot.is_empty():
		if puffs.size() >= 36:
			return
		var mi := MeshInstance3D.new()
		var qm := QuadMesh.new()
		qm.size = Vector2(1.0, 1.0)
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		m.albedo_texture = _glow_tex
		qm.material = m
		mi.mesh = qm
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		add_child(mi)
		slot = {"node": mi, "mat": m, "on": false, "t": 0.0, "big": 1.0}
		puffs.append(slot)
	slot["on"] = true
	slot["t"] = 0.0
	slot["big"] = 1.6 if big else 1.0
	var pn: MeshInstance3D = slot["node"]
	pn.position = pos
	pn.visible = true

func _pop(pos: Vector3, text: String, col: Color) -> void:
	var slot: Dictionary = {}
	for q in pops:
		var qd: Dictionary = q
		if not bool(qd["on"]):
			slot = qd
			break
	if slot.is_empty():
		if pops.size() >= 12:
			return
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.font_size = 56
		lb.pixel_size = 0.012
		lb.outline_size = 12
		lb.visible = false
		add_child(lb)
		slot = {"node": lb, "on": false, "t": 0.0, "pos": Vector3.ZERO, "col": Color(1, 1, 1, 1)}
		pops.append(slot)
	slot["on"] = true
	slot["t"] = 0.0
	slot["pos"] = pos
	slot["col"] = col
	var ln: Label3D = slot["node"]
	ln.text = text
	ln.position = pos
	ln.visible = true

func _banner_set(text: String, sub: String, t: float) -> void:
	banner_text = text
	banner_sub = sub
	banner_t = t

func _on_event(e: Dictionary) -> void:
	var tp: Dictionary = _train_pos()
	var tpv: Vector3 = Vector3(float(tp["x"]), 0.0, float(tp["z"]))
	var a: int = int(e["a"])
	match str(e["t"]):
		"level":
			_banner_set("LEVEL %d - %s" % [lvl + 1, L_name.to_upper()], "Get ready...", _f("countdown"))
			_say("guide_coop_join" if lvl == 0 else "guide_follow")
		"go":
			_banner_set("GO!", "", 1.0)
			_sfx("jump")
			_say("race_go")
		"flip":
			var n: Vector2 = Ln[a]
			_burst(Vector3(n.x, 0.3, n.y), Color(0.49, 1.0, 0.42), 0.9)
			_sfx("stomp")
			_pop(Vector3(n.x, 1.6, n.y), "SWITCH!", Color(0.49, 1.0, 0.42))
			var so: Variant = sw_objs[a]
			if so != null:
				var sod: Dictionary = so
				var padv: Dictionary = sod["pad"]
				padv["cur"] = ""
				_play(padv, ["activate"])
		"lay":
			var E: Dictionary = Le[a]
			var an: Vector2 = Ln[int(E["a"])]
			var ln: float = float(E["len"])
			var bn: Node3D = bridge_nodes[a]
			bn.visible = true
			bridge_t[a] = 0.0
			for k in range(1, 4):
				_burst(Vector3(an.x + float(E["ux"]) * ln * float(k) / 4.0, 0.2, an.y + float(E["uz"]) * ln * float(k) / 4.0), Color(0.99, 0.88, 0.28), 0.8)
			_sfx("bank")
			_pop(Vector3(an.x + float(E["ux"]) * ln * 0.5, 1.8, an.y + float(E["uz"]) * ln * 0.5), "BRIDGE +%d" % _i("scoreBridge"), Color(0.99, 0.88, 0.28))
			_say("golf_nice_putt")
		"pickup":
			var c: Dictionary = crit_list[a]
			c["st"] = 1
			c["t"] = 0.0
			var cr: Node3D = (c["v"] as Dictionary)["root"]
			c["sx"] = cr.position.x
			c["sy"] = cr.position.y
			c["sz"] = cr.position.z
			c["slot"] = pass_list.find(a)
			_play(c["v"], ["jump", "wave", "idle"])
			var cx: float = float(c["x"])
			var cz: float = float(c["z"])
			_burst(Vector3(cx, 0.6, cz), Color(1, 1, 1), 0.8)
			_sfx("coin")
			var mm: int = _mult()
			_pop(Vector3(cx, 2.0, cz), "+%d%s" % [_i("scorePickup") * mm, (" x%d" % mm) if mm > 1 else ""], Color(1, 1, 1))
		"miss":
			_pop(tpv + Vector3(0.0, 3.0, 0.0), "TOO FAST!", Color(0.98, 0.44, 0.52))
			_sfx("bump")
		"full":
			_pop(tpv + Vector3(0.0, 3.0, 0.0), "TRAIN FULL", Color(0.98, 0.44, 0.52))
		"coin":
			var kv: Dictionary = coin_list[a]
			var kr: Node3D = kv["root"]
			_burst(Vector3(kr.position.x, 1.0, kr.position.z), Color(0.99, 0.88, 0.28), 0.45)
			_sfx("coin")
			_pop(Vector3(kr.position.x, 1.8, kr.position.z), "+%d" % (_i("scoreCoin") * _mult()), Color(0.99, 0.88, 0.28))
		"combo":
			_pop(tpv + Vector3(0.0, 3.8, 0.0), "COMBO x%d!" % a, Color(0.4, 0.91, 0.98))
			_fx_start(_fx_get("ring"), tpv + Vector3(0.0, 0.2, 0.0), Color(0.4, 0.91, 0.98), 6.0, 0.7)
			if a >= 3:
				_say("guide_celebrate")
		"boost":
			_burst(tpv + Vector3(0.0, 1.2, 0.0), Color(1, 1, 1), 1.1)
			for k in range(6):
				_emit_puff(tpv + Vector3(-float(tp["ux"]) * 1.5, 2.4, -float(tp["uz"]) * 1.5), true)
			_sfx("jump")
			_say("race_boost")
			_pop(tpv + Vector3(0.0, 3.4, 0.0), "STEAM BOOST!", Color(0.98, 0.57, 0.24))
		"brake":
			_burst(tpv + Vector3(0.0, 1.2, 0.0), Color(0.58, 0.77, 0.99), 0.9)
			_sfx("putt")
			_pop(tpv + Vector3(0.0, 3.4, 0.0), "WHISTLE - SLOW!", Color(0.58, 0.77, 0.99))
		"toofar":
			_pop(Vector3(p2x, 2.6, p2z), "TOO FAR FROM TRAIN", Color(0.98, 0.44, 0.52))
			_sfx("bump")
		"nosteam":
			_pop(Vector3(p2x, 2.6, p2z), "NO STEAM", Color(0.98, 0.44, 0.52))
			_sfx("bump")
		"nothing":
			_pop(Vector3(p1x, 2.6, p1z), "NOTHING HERE", Color(0.8, 0.84, 0.88))
			_sfx("bump")
		"derail":
			_burst(tpv + Vector3(0.0, 1.0, 0.0), Color(1.0, 0.35, 0.24), 2.0)
			shake = 1.0
			_sfx("bump")
			_say("race_bump")
			_banner_set("DERAILED!", reason + " - one life lost", _f("derailTime"))
		"respawn":
			_burst(tpv + Vector3(0.0, 1.0, 0.0), Color(0.49, 1.0, 0.42), 1.3)
			train_yaw = _yaw_of(float(tp["ux"]), float(tp["uz"]))
			_banner_set("", "", 0.0)
		"clear":
			var k2: int = 0
			for cc in crit_list:
				var cd: Dictionary = cc
				if int(cd["st"]) == 2:
					cd["st"] = 3
					cd["t"] = 0.0
					var rt: Node3D = (cd["v"] as Dictionary)["root"]
					cd["sx"] = rt.position.x
					cd["sy"] = rt.position.y
					cd["sz"] = rt.position.z
					cd["k"] = k2
					k2 += 1
			var cols: Array = [Color(0.99, 0.88, 0.28), Color(1.0, 0.42, 0.84), Color(0.22, 0.88, 1.0), Color(0.49, 1.0, 0.42), Color(0.98, 0.57, 0.24)]
			for i in range(5):
				_burst(Vector3(goal_pos.x - 2.0 + float(i), 0.5 + float(i % 2), goal_pos.z + float(i % 3) - 1.0), cols[i], 1.5)
			_sfx("victory")
			_say("race_win_player")
			var sub: String = "%d critters delivered  |  time bonus +%d" % [int(last_clear["n"]), int(last_clear["tb"])]
			if int(last_clear["cl"]) > 0:
				sub += "  |  clean run +%d" % int(last_clear["cl"])
			sub += "  |  %d stars" % int(last_clear["st"])
			_banner_set("LEVEL CLEAR!", sub, 99.0)
		"win":
			var cols2: Array = [Color(0.99, 0.88, 0.28), Color(1.0, 0.42, 0.84), Color(0.22, 0.88, 1.0), Color(0.49, 1.0, 0.42)]
			for i in range(8):
				_burst(Vector3(goal_pos.x - 4.0 + float(i), 1.0 + float(i % 3), goal_pos.z - 2.0 + float(i % 4)), cols2[i % 4], 1.8)
			_sfx("victory")
			_say("guide_party_win")
			_banner_set("YOU WIN!", "Final score %d  |  %d / %d stars  |  Space / Enter / R to play again" % [score, stars, LV.size() * 3], 999.0)
		"lose":
			_sfx("bump")
			_say("race_behind")
			_banner_set("TIME UP!" if reason == "TIME UP" else "OUT OF LIVES!", "Space / Enter = retry this level   |   R = restart", 999.0)
		_:
			pass

# ---------------------------------------------------------------------------
# per-frame visuals
# ---------------------------------------------------------------------------
func _seat_world(k: int) -> Vector3:
	var s: Vector2 = seat_list[k % seat_list.size()]
	return tilt.to_global(Vector3(s.x, 1.5, s.y))

func _update_visuals(dt: float) -> void:
	if world_root == null or tilt == null:
		return
	t_anim += dt
	var tp: Dictionary = _train_pos()
	var tx0: float = float(tp["x"])
	var tz0: float = float(tp["z"])
	var ux: float = float(tp["ux"])
	var uz: float = float(tp["uz"])
	train_yaw = _lerp_ang(train_yaw, _yaw_of(ux, uz), 1.0 - exp(-10.0 * dt))
	var px: float = tx0
	var pz: float = tz0
	var py: float = 0.0
	var roll: float = 0.0
	var pitch: float = 0.0
	if phase == "derail" or (phase == "lose" and reason != "TIME UP"):
		var u: float = minf(derail_t, 1.7)
		if reason == "NO BRIDGE":
			var fw: float = minf(u, 0.6) * 2.6
			px += ux * fw
			pz += uz * fw
			py = -u * u * 6.0
			pitch = -u * 0.8
			roll = u * 0.5
		else:
			roll = minf(u * 2.0, 1.0) * 1.25
			py = absf(sin(u * 7.0)) * 0.5 * exp(-u * 1.5)
		if phase == "derail" and int(floor(derail_t * 12.0)) != int(floor((derail_t - dt) * 12.0)):
			_emit_puff(Vector3(px, 1.2, pz), true)
	train_root.position = Vector3(px, py, pz)
	train_root.rotation.y = train_yaw
	tilt.rotation = Vector3(roll, 0.0, pitch)
	var lr: Node3D = loco_v["root"]
	lr.position.y = 0.7 + (absf(sin(t_anim * 16.0 * (speed / 5.0))) * 0.03 if speed > 0.5 else 0.0)
	_play(loco_v, ["chug", "idle"] if speed > 0.4 else ["idle"], maxf(0.6, speed / 4.0))
	puff_t += dt
	var rate: float = 0.05 if boost_t > 0.0 else 0.18
	if phase == "play" and puff_t > rate:
		puff_t = 0.0
		_emit_puff(Vector3(px + ux * 1.75, 2.6, pz + uz * 1.75), boost_t > 0.0)
	# heroes
	_update_hero(hero1, p1x, p1z, p1fx, p1fz, p1mv, dt)
	_update_hero(hero2, p2x, p2z, p2fx, p2fz, p2mv, dt)
	# world animation
	for i in range(coin_list.size()):
		var kv: Dictionary = coin_list[i]
		var kr: Node3D = kv["root"]
		kr.visible = int(coin_on[i]) == 1
		kr.rotation.y += dt * 2.6
		kr.position.y = 1.0 + sin(t_anim * 3.0 + float(i)) * 0.14
	for i in range(gap_nodes.size()):
		var gg: Variant = gap_nodes[i]
		if gg == null:
			continue
		var gn: Node3D = gg
		gn.visible = int(bridged[i]) == 0
		if gn.visible:
			var sg: Node3D = gn.get_meta("sign")
			var sc: float = 1.0 + sin(t_anim * 5.0) * 0.08
			sg.scale = Vector3(sc, sc, sc)
			sg.position.y = 2.8 + sin(t_anim * 3.0) * 0.15
			var rg: MeshInstance3D = gn.get_meta("ring")
			var rm: StandardMaterial3D = (rg.mesh as TorusMesh).material as StandardMaterial3D
			var ac: Color = rm.albedo_color
			rm.albedo_color = Color(ac.r, ac.g, ac.b, 0.45 + sin(t_anim * 4.0) * 0.3)
	for i in range(bridge_nodes.size()):
		var bv: Variant = bridge_nodes[i]
		if bv == null:
			continue
		var bn: Node3D = bv
		if not bn.visible:
			continue
		bridge_t[i] = float(bridge_t[i]) + dt
		var bu: float = minf(1.0, float(bridge_t[i]) / 0.5)
		var bk: float = 1.0 - pow(1.0 - bu, 3.0)
		bn.scale = Vector3(maxf(0.02, bk), 1.0, 1.0)
	for i in range(Ln.size()):
		var sov: Variant = sw_objs[i]
		if sov == null:
			continue
		var so: Dictionary = sov
		var oo: Array = Lo[i]
		var sel: int = int(sw[i]) % oo.size()
		var E: Dictionary = Le[int(oo[sel])]
		var n: Vector2 = Ln[i]
		var ar: Node3D = so["arrow"]
		ar.position = Vector3(n.x + float(E["ux"]) * 2.2, 1.1 + sin(t_anim * 5.0) * 0.12, n.y + float(E["uz"]) * 2.2)
		ar.rotation.y = _yaw_of(float(E["ux"]), float(E["uz"]))
		var pdv: Dictionary = so["pad"]
		var pap: Variant = pdv.get("ap", null)
		if pap != null and str(pdv.get("cur", "")).to_lower().find("activate") >= 0 and not (pap as AnimationPlayer).is_playing():
			pdv["cur"] = ""
			_play(pdv, ["idle"])
		var rmesh: MeshInstance3D = so["ring"]
		var rmat: StandardMaterial3D = (rmesh.mesh as TorusMesh).material as StandardMaterial3D
		var rc: Color = rmat.albedo_color
		rmat.albedo_color = Color(rc.r, rc.g, rc.b, 0.3 + sin(t_anim * 4.0 + float(i)) * 0.2)
		for k in range(oo.size()):
			var rl: Array = rails_by_edge[int(oo[k])]
			var mt: StandardMaterial3D = _mat(Color(0.81, 0.84, 0.87), 0.0, 0.35, 0.7) if k == sel else _mat(Color(0.42, 0.33, 0.27), 0.0, 0.8, 0.2)
			for r in rl:
				(r as MeshInstance3D).material_override = mt
	# critters
	for ci in range(crit_list.size()):
		var c: Dictionary = crit_list[ci]
		var cv: Dictionary = c["v"]
		var cr: Node3D = cv["root"]
		var stc: int = int(c["st"])
		if stc == 0:
			var near: bool = Vector2(float(c["x"]), float(c["z"])).distance_to(Vector2(tx0, tz0)) < 15.0
			_play(cv, ["wave", "jump", "idle"] if near else ["idle"])
		elif stc == 1:
			c["t"] = float(c["t"]) + dt
			var cu: float = minf(1.0, float(c["t"]) / 0.75)
			var ck: float = 1.0 - pow(1.0 - cu, 2.0)
			var sv: Vector3 = _seat_world(int(c["slot"]))
			cr.position = Vector3(float(c["sx"]) + (sv.x - float(c["sx"])) * ck, float(c["sy"]) + (sv.y - float(c["sy"])) * ck + sin(cu * PI) * 1.8, float(c["sz"]) + (sv.z - float(c["sz"])) * ck)
			cr.rotation.y = _lerp_ang(cr.rotation.y, train_yaw, 0.2)
			if cu >= 1.0:
				c["st"] = 2
				_play(cv, ["idle"])
		elif stc == 2:
			cr.position = _seat_world(int(c["slot"]))
			cr.rotation.y = train_yaw
		elif stc == 3:
			c["t"] = float(c["t"]) + dt
			var du: float = minf(1.0, float(c["t"]) / 0.9)
			var dk: float = 1.0 - pow(1.0 - du, 2.0)
			var kk: int = int(c["k"])
			var gx: float = goal_pos.x + float(kk % 3) * 1.3 - 1.3
			var gz: float = goal_pos.z + float(floori(float(kk) / 3.0)) * 1.2 - 0.4
			cr.position = Vector3(float(c["sx"]) + (gx - float(c["sx"])) * dk, float(c["sy"]) + (0.3 - float(c["sy"])) * dk + sin(du * PI) * 1.6, float(c["sz"]) + (gz - float(c["sz"])) * dk)
			if du >= 1.0:
				_play(cv, ["jump", "wave", "idle"])
				cr.position.y = 0.3 + absf(sin(t_anim * 6.0 + float(kk))) * 0.35
				cr.rotation.y += dt * 2.0
	# camera: frame train + both heroes
	var mnx: float = minf(tx0, minf(p1x, p2x))
	var mxx: float = maxf(tx0, maxf(p1x, p2x))
	var mnz: float = minf(tz0, minf(p1z, p2z))
	var mxz: float = maxf(tz0, maxf(p1z, p2z))
	var tx: float = (mnx + mxx) * 0.5 * 0.6 + tx0 * 0.4
	var tz: float = (mnz + mxz) * 0.5 * 0.6 + tz0 * 0.4
	var spread: float = maxf(mxx - mnx, (mxz - mnz) * 1.7)
	var dd: float = maxf(15.0, minf(44.0, 12.5 + spread * 0.62))
	var k3: float = 1.0 - exp(-3.2 * dt)
	cam_x += (tx - cam_x) * k3
	cam_z += (tz - cam_z) * k3
	cam_d += (dd - cam_d) * k3
	shake = maxf(0.0, shake - dt * 1.6)
	var sh: float = shake * shake * 0.5
	cam.position = Vector3(cam_x + (randf() - 0.5) * sh, cam_d * 0.52 + (randf() - 0.5) * sh, cam_z + cam_d * 0.85)
	cam.look_at(Vector3(cam_x, 1.2, cam_z - 3.0))
	_fx_update(dt)

func _update_hero(h: Dictionary, x: float, z: float, fx: float, fz: float, mv: int, dt: float) -> void:
	var hov: bool = _over_chasm(x, z)
	var target: float = 0.0
	if hov:
		target = 1.0 + sin(t_anim * 6.0) * 0.12
	h["y"] = float(h["y"]) + (target - float(h["y"])) * minf(1.0, dt * 12.0)
	h["yaw"] = _lerp_ang(float(h["yaw"]), _yaw_of(fx, fz), minf(1.0, dt * 14.0))
	var vr: Node3D = h["root"]
	vr.position.y = float(h["y"])
	vr.rotation.y = float(h["yaw"])
	if hov:
		_play(h, ["jump", "run", "walk"])
	elif mv == 1:
		_play(h, ["run", "walk"])
	else:
		_play(h, ["idle"])

# ---------------------------------------------------------------------------
# HUD + minimap
# ---------------------------------------------------------------------------
func _deadsel(n: int) -> bool:
	var o: Array = Lo[n]
	var e: int = int(o[int(sw[n]) % o.size()])
	for g in range(30):
		var E: Dictionary = Le[e]
		var b: int = int(E["b"])
		if b == L_goal:
			return false
		var ob: Array = Lo[b]
		if ob.size() == 0:
			return true
		if ob.size() > 1:
			return false
		e = int(ob[0])
	return false

func _update_hud() -> void:
	if lbl_tl == null:
		return
	var r: Dictionary = _ai_roles()
	var ai_txt: String = "AI off"
	if ai_on:
		if bool(r["r1"]) and bool(r["r2"]):
			ai_txt = "AI: P1+P2"
		elif bool(r["r1"]):
			ai_txt = "AI: P1"
		elif bool(r["r2"]):
			ai_txt = "AI: P2"
		else:
			ai_txt = "AI standby"
	lbl_tl.text = "CRITTER RAIL\nLV %d/%d  LIVES %d\n%s" % [lvl + 1, LV.size(), lives, ai_txt]
	var m: int = _mult()
	lbl_score.text = "%d\n%s" % [score, ("COMBO x%d (%d)" % [m, combo]) if combo > 0 else "no combo"]
	var filled: int = int(round(steam / _f("steamMax") * 10.0))
	var bar: String = "#".repeat(filled) + "-".repeat(10 - filled)
	lbl_sub.text = "TIME %d   ABOARD %d/%d   STEAM [%s]   %s" % [int(ceil(time_left)), pass_list.size(), _i("capacity"), bar, L_name]
	var line: String = "Run ahead on the rails: P1 Space flips switches and lays bridges, P2 stay by the train."
	if phase == "play":
		var la: Dictionary = _look_ahead(60.0)
		var nd: Variant = la["need"]
		if nd != null and int((nd as Dictionary)["k"]) == 1:
			line = "BRIDGE needed ahead - P1 stand on the glowing marker and press Space!"
		elif nd != null and int((nd as Dictionary)["k"]) == 0 and _deadsel(int((nd as Dictionary)["id"])):
			line = "This switch points to a DEAD END - P1 flip it with Space!"
		elif float(la["stD"]) < 24.0:
			line = "Critters ahead - P2 do not boost, keep speed under %d!" % int(_f("hopSpeed"))
		else:
			line = "Clear track: P2 Enter = steam boost, Down+Enter = brake whistle."
	elif phase == "derail":
		line = "Derailed! Fix the track, the train restarts at the last junction."
	elif phase == "clear":
		line = "Level complete!"
	elif phase == "win":
		line = "All canyons crossed - great teamwork!"
	elif phase == "lose":
		line = "Press Space or Enter to try this canyon again."
	lbl_hint.text = line + "\nP1 WASD+Space  |  P2 Arrows+Enter  |  Tab = AI buddy  |  R = reset"
	var bt: String = ""
	var bs: String = ""
	if phase == "ready":
		bt = "LEVEL %d - %s" % [lvl + 1, L_name.to_upper()]
		bs = "Starting in %d" % int(ceil(ready_t))
	elif banner_t > 0.0 and banner_text != "":
		bt = banner_text
		bs = banner_sub
	lbl_banner.text = (bt + "\n" + bs) if bt != "" else ""

func _mp(x: float, z: float) -> Vector2:
	var x0: float = L_bx0 + 6.0
	var x1: float = L_bx1 - 10.0
	var z0: float = L_bz0 + 7.0
	var z1: float = maxf(L_bz1 - 9.0, z0 + 8.0)
	return Vector2(16.0 + (x - x0) / (x1 - x0) * 1224.0, 14.0 + (z - z0) / (z1 - z0) * 56.0)

func _draw_map() -> void:
	if map_ctl == null or Le.size() == 0:
		return
	map_ctl.draw_rect(Rect2(Vector2.ZERO, Vector2(1256.0, 84.0)), Color(0.055, 0.03, 0.1, 0.72))
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		var a: Vector2 = Ln[int(E["a"])]
		var b: Vector2 = Ln[int(E["b"])]
		var pa: Vector2 = _mp(a.x, a.y)
		var pb: Vector2 = _mp(b.x, b.y)
		var col: Color = Color(0.99, 0.9, 0.54)
		var wd: float = 3.0
		var dashed: bool = false
		if int(E["gap"]) == 1:
			if int(bridged[i]) == 1:
				col = Color(0.85, 0.47, 0.02)
				wd = 5.0
			else:
				col = Color(0.97, 0.44, 0.44)
				dashed = true
		else:
			var oa: Array = Lo[int(E["a"])]
			if oa.size() > 1 and int(oa[int(sw[int(E["a"])]) % oa.size()]) != i:
				col = Color(0.49, 0.42, 0.32)
				wd = 2.0
		if dashed:
			map_ctl.draw_dashed_line(pa, pb, col, wd, 5.0)
		else:
			map_ctl.draw_line(pa, pb, col, wd)
	for i in range(Ln.size()):
		var n: Vector2 = Ln[i]
		var oo: Array = Lo[i]
		var pn: Vector2 = _mp(n.x, n.y)
		if oo.size() > 1:
			map_ctl.draw_circle(pn, 5.0, Color(0.49, 1.0, 0.42))
		elif oo.size() == 0:
			var rc: Color = Color(0.2, 0.83, 0.6) if i == L_goal else Color(0.94, 0.27, 0.27)
			map_ctl.draw_rect(Rect2(pn - Vector2(4.0, 4.0), Vector2(8.0, 8.0)), rc)
	for i in range(Ls.size()):
		var s: Dictionary = Ls[i]
		var p: Vector2 = _pt_on(int(s["e"]), float(s["u"]), 0.0)
		var pp: Vector2 = _mp(p.x, p.y)
		if int(st_st[i]) == 0:
			map_ctl.draw_circle(pp, 3.2, Color(1, 1, 1) if str(s["kind"]) == "cow" else Color(0.63, 0.66, 0.72))
		else:
			map_ctl.draw_arc(pp, 3.2, 0.0, TAU, 12, Color(0.58, 0.64, 0.72), 1.0)
	var tp: Dictionary = _train_pos()
	var tpm: Vector2 = _mp(float(tp["x"]), float(tp["z"]))
	map_ctl.draw_rect(Rect2(tpm - Vector2(5.0, 5.0), Vector2(10.0, 10.0)), Color(0.98, 0.57, 0.24))
	map_ctl.draw_circle(_mp(p1x, p1z), 4.5, Color(0.22, 0.88, 1.0))
	map_ctl.draw_circle(_mp(p2x, p2z), 4.5, Color(1.0, 0.42, 0.84))
	var la: Dictionary = _look_ahead(70.0)
	if la["need"] != null and phase != "clear":
		var nd: Dictionary = la["need"]
		map_ctl.draw_arc(_mp(float(nd["x"]), float(nd["z"])), 8.0 + sin(t_anim * 8.0) * 2.0, 0.0, TAU, 20, Color(0.99, 0.88, 0.28), 2.0)

# ---------------------------------------------------------------------------
func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	if sfxr != null and is_instance_valid(sfxr):
		sfxr.set_process(false)
		var sp: Variant = sfxr.get("_player")
		if sp != null and sp is AudioStreamPlayer:
			(sp as AudioStreamPlayer).stop()
			(sp as AudioStreamPlayer).stream = null
		remove_child(sfxr)
		sfxr.free()
	voice_cache.clear()
	for id in _tpl.keys():
		var T: Dictionary = _tpl[id]
		var nd: Node = T["node"]
		if nd != null and is_instance_valid(nd):
			if nd.get_parent() == null:
				nd.free()
	_tpl.clear()
	_gltf_keep.clear()
	_mats.clear()
	fx_pool.clear()
	puffs.clear()
	pops.clear()
	crit_list.clear()
	coin_list.clear()
	sw_objs.clear()
	rails_by_edge.clear()
	gap_nodes.clear()
	bridge_nodes.clear()
	hero1.clear()
	hero2.clear()
	loco_v.clear()
	pad_prev.clear()
	events.clear()
	LV.clear()
	_glow_tex = null
	sfxr = null
