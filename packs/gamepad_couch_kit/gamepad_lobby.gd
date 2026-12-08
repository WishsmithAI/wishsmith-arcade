# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
# gamepad_lobby.gd - drop-in 1-4 player couch co-op join/ready lobby for Godot 4.4.
# Add this script to a Node (or preload it and call .new()), then listen to the signals.
# No InputMap actions are required: it polls Input.* devices directly.
#
# Devices:  "kb:0".."kb:3" (keyboard schemes) and "joy:<id>" (joypads).
# Join:     press the device action key / pad A (Cross). Press again, or Start, to toggle READY.
#           action2 (B / Circle / second key) un-readies, or leaves when not ready.
# Start:    when >= min_players are joined and ALL joined players are ready, a countdown runs
#           and then `all_ready(players)` fires.
# Axes:     move vector is screen-style: +x right, +y DOWN (same as Input.get_vector).
extends Node

signal player_joined(index: int, device: Dictionary)
signal player_left(index: int)
signal player_ready(index: int, ready: bool)
signal all_ready(players: Array)
signal countdown_started(seconds: int)
signal countdown_tick(seconds_left: int)
signal countdown_cancelled()

const PHASE_LOBBY := 0
const PHASE_COUNTDOWN := 1
const PHASE_STARTED := 2

## Keyboard schemes (physical keys). P4 accepts BOTH the numpad block and TFGH + R.
const KEY_SCHEMES: Array = [
	{
		"id": "P1", "name": "WASD + Space",
		"up": [KEY_W], "down": [KEY_S], "left": [KEY_A], "right": [KEY_D],
		"action": [KEY_SPACE], "action2": [KEY_E], "start": [KEY_ESCAPE],
		"action_label": "Space", "action2_label": "E", "start_label": "Esc",
	},
	{
		"id": "P2", "name": "Arrows + Enter",
		"up": [KEY_UP], "down": [KEY_DOWN], "left": [KEY_LEFT], "right": [KEY_RIGHT],
		"action": [KEY_ENTER], "action2": [KEY_SHIFT], "start": [KEY_BACKSPACE],
		"action_label": "Enter", "action2_label": "Shift", "start_label": "Backspace",
	},
	{
		"id": "P3", "name": "IJKL + U",
		"up": [KEY_I], "down": [KEY_K], "left": [KEY_J], "right": [KEY_L],
		"action": [KEY_U], "action2": [KEY_O], "start": [KEY_P],
		"action_label": "U", "action2_label": "O", "start_label": "P",
	},
	{
		"id": "P4", "name": "Numpad 8456 + Num0 (or TFGH + R)",
		"up": [KEY_KP_8, KEY_T], "down": [KEY_KP_5, KEY_KP_2, KEY_G],
		"left": [KEY_KP_4, KEY_F], "right": [KEY_KP_6, KEY_H],
		"action": [KEY_KP_0, KEY_R], "action2": [KEY_KP_ADD, KEY_Y], "start": [KEY_KP_PERIOD, KEY_B],
		"action_label": "Num0 / R", "action2_label": "Num+ / Y", "start_label": "Num. / B",
	},
]

const PLAYER_COLORS: Array[Color] = [
	Color(1.0, 0.30, 0.43),
	Color(0.30, 0.67, 0.97),
	Color(0.32, 0.81, 0.40),
	Color(0.99, 0.77, 0.03),
]

## Face button labels per controller family. Switch bottom button is B, right button is A.
const GLYPH_LABELS: Dictionary = {
	"xbox": {"action": "A", "action2": "B", "start": "Menu"},
	"playstation": {"action": "Cross", "action2": "Circle", "start": "Options"},
	"switch": {"action": "B", "action2": "A", "start": "+"},
}

@export var max_players: int = 4
@export var min_players: int = 1
@export var countdown_seconds: float = 3.0
@export var dead_zone: float = 0.25
@export var keyboard_enabled: bool = true
@export var joypads_enabled: bool = true
## While false the lobby ignores join/ready presses (input getters still work).
@export var lobby_open: bool = true
## Build the simple built-in overlay automatically in _ready().
@export var auto_overlay: bool = false
@export var title_text: String = "Couch Co-Op Lobby"

var _slots: Array = []
var _prev: Dictionary = {}
var _cur: Dictionary = {}
var _just: Dictionary = {}
var _phase: int = PHASE_LOBBY
var _count_left: float = 0.0
var _last_shown: int = 0

var _overlay: CanvasLayer = null
var _cards: Array = []
var _count_label: Label = null
var _foot_label: Label = null
var _status_text: String = ""
var _status_ttl: float = 0.0


func _ready() -> void:
	process_priority = -100
	_reset_slots()
	if not Input.joy_connection_changed.is_connected(_on_joy_connection_changed):
		Input.joy_connection_changed.connect(_on_joy_connection_changed)
	_poll_devices()
	if auto_overlay:
		build_overlay()


func _process(delta: float) -> void:
	_poll_devices()
	_drop_vanished_devices()
	if lobby_open and _phase != PHASE_STARTED:
		_handle_edges()
		_tick_countdown(delta)
	if _status_ttl > 0.0:
		_status_ttl -= delta
		if _status_ttl <= 0.0:
			_status_text = ""
	if _overlay != null:
		_refresh_overlay()


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

## Joined players, ordered by slot: [{index, id, name, color, device, device_id, ready, glyph_set}].
func get_players() -> Array:
	var out: Array = []
	for i in range(_slots.size()):
		var p: Dictionary = _slots[i]
		if not p.is_empty():
			out.append(p.duplicate(true))
	return out


func get_player(index: int) -> Dictionary:
	if index < 0 or index >= _slots.size():
		return {}
	var p: Dictionary = _slots[index]
	return p.duplicate(true)


func get_player_count() -> int:
	return get_players().size()


func is_player_joined(index: int) -> bool:
	return index >= 0 and index < _slots.size() and not (_slots[index] as Dictionary).is_empty()


func get_phase() -> int:
	return _phase


func is_started() -> bool:
	return _phase == PHASE_STARTED


## Movement stick / dpad / keys for a joined player's device. +y is down.
func get_move_vector(index: int) -> Vector2:
	var dev_id := _device_id_of(index)
	if dev_id == "":
		return Vector2.ZERO
	var st: Dictionary = _read_device(dev_id)
	return st["move"] as Vector2


func is_action_pressed(index: int) -> bool:
	var dev_id := _device_id_of(index)
	if dev_id == "":
		return false
	var st: Dictionary = _read_device(dev_id)
	return bool(st["action"])


func is_action_just_pressed(index: int) -> bool:
	return _just_flag(index, "action")


func is_action2_pressed(index: int) -> bool:
	var dev_id := _device_id_of(index)
	if dev_id == "":
		return false
	var st: Dictionary = _read_device(dev_id)
	return bool(st["action2"])


func is_action2_just_pressed(index: int) -> bool:
	return _just_flag(index, "action2")


func is_pause_just_pressed(index: int) -> bool:
	return _just_flag(index, "start")


## Join a device by id ("kb:0".."kb:3", "joy:<id>") from code. Returns the slot index or -1.
func join_device(device_id: String) -> int:
	if _phase == PHASE_STARTED or _slot_of_device(device_id) >= 0:
		return -1
	var dev := _make_device(device_id)
	if dev.is_empty():
		return -1
	var index := _first_free_slot()
	if index < 0:
		return -1
	var glyph: String = str(dev["glyph_set"])
	_slots[index] = {
		"index": index, "id": "P%d" % (index + 1), "name": "Player %d" % (index + 1),
		"color": PLAYER_COLORS[index], "device": dev, "device_id": device_id,
		"ready": false, "glyph_set": glyph,
	}
	player_joined.emit(index, dev.duplicate(true))
	_recheck()
	return index


func leave_player(index: int, reason: String = "left") -> bool:
	if _phase == PHASE_STARTED or not is_player_joined(index):
		return false
	_slots[index] = {}
	_set_status("P%d %s" % [index + 1, reason])
	player_left.emit(index)
	_recheck()
	return true


func set_player_ready(index: int, is_ready: bool) -> bool:
	if _phase == PHASE_STARTED or not is_player_joined(index):
		return false
	var p: Dictionary = _slots[index]
	if bool(p["ready"]) != is_ready:
		p["ready"] = is_ready
		player_ready.emit(index, is_ready)
	_recheck()
	return true


## Back to the lobby phase: joined players stay but must ready up again.
func open_lobby() -> void:
	_phase = PHASE_LOBBY
	_count_left = 0.0
	for i in range(_slots.size()):
		var p: Dictionary = _slots[i]
		if not p.is_empty():
			p["ready"] = false
	lobby_open = true
	_poll_devices()
	if _overlay != null:
		_overlay.visible = true


func close_lobby() -> void:
	lobby_open = false
	if _overlay != null:
		_overlay.visible = false


## Remove every player and return to the lobby phase.
func reset_lobby() -> void:
	_reset_slots()
	_phase = PHASE_LOBBY
	_count_left = 0.0


## Glyph family for a joined player's device: "xbox" | "playstation" | "switch" | "keyboard".
func get_glyph_set(index: int) -> String:
	if not is_player_joined(index):
		return "keyboard"
	var p: Dictionary = _slots[index]
	return str(p["glyph_set"])


## Label for a button of a player's device. which: "action" | "action2" | "start".
func get_button_label(index: int, which: String = "action") -> String:
	if not is_player_joined(index):
		return ""
	var p: Dictionary = _slots[index]
	var dev: Dictionary = p["device"]
	if str(dev["type"]) == "keyboard":
		var scheme: Dictionary = KEY_SCHEMES[int(dev["scheme"])]
		return str(scheme[which + "_label"])
	var set_name: String = str(p["glyph_set"])
	var labels: Dictionary = GLYPH_LABELS.get(set_name, GLYPH_LABELS["xbox"])
	return str(labels.get(which, "?"))


## Controller family from a joypad name. Unknown pads fall back to "xbox".
static func detect_glyph_set(joy_name: String) -> String:
	var n := joy_name.to_lower()
	if "xbox" in n or "xinput" in n or "microsoft" in n:
		return "xbox"
	if "ps5" in n or "ps4" in n or "ps3" in n or "dualsense" in n or "dualshock" in n or "playstation" in n or "sony" in n:
		return "playstation"
	if "nintendo" in n or "switch" in n or "joy-con" in n or "joycon" in n or "pro controller" in n:
		return "switch"
	return "xbox"


## Builds a simple overlay (CanvasLayer + ColorRect + Label nodes) in code and returns it.
func build_overlay(parent: Node = null) -> CanvasLayer:
	if _overlay != null:
		return _overlay
	var layer := CanvasLayer.new()
	layer.name = "LobbyOverlay"
	layer.layer = 100

	var bg := ColorRect.new()
	bg.color = Color(0.04, 0.05, 0.11, 0.93)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	layer.add_child(bg)

	var vbox := VBoxContainer.new()
	vbox.set_anchors_preset(Control.PRESET_FULL_RECT)
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 18)
	layer.add_child(vbox)

	var title := Label.new()
	title.text = title_text
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 44)
	vbox.add_child(title)

	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 16)
	vbox.add_child(row)

	_cards = []
	for i in range(max_players):
		var card := ColorRect.new()
		card.custom_minimum_size = Vector2(250, 280)
		card.color = Color(0.15, 0.16, 0.25)
		row.add_child(card)
		var inner := VBoxContainer.new()
		inner.set_anchors_preset(Control.PRESET_FULL_RECT)
		inner.offset_left = 10.0
		inner.offset_top = 10.0
		inner.offset_right = -10.0
		inner.offset_bottom = -10.0
		inner.alignment = BoxContainer.ALIGNMENT_CENTER
		card.add_child(inner)
		var head := Label.new()
		head.text = "P%d" % (i + 1)
		head.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		head.add_theme_font_size_override("font_size", 38)
		head.add_theme_color_override("font_color", PLAYER_COLORS[i])
		inner.add_child(head)
		var dev_label := Label.new()
		dev_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		dev_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		dev_label.add_theme_font_size_override("font_size", 15)
		inner.add_child(dev_label)
		var state_label := Label.new()
		state_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		state_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		state_label.add_theme_font_size_override("font_size", 22)
		inner.add_child(state_label)
		var hint_label := Label.new()
		hint_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		hint_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		hint_label.add_theme_font_size_override("font_size", 16)
		inner.add_child(hint_label)
		_cards.append({"rect": card, "dev": dev_label, "state": state_label, "hint": hint_label})

	_foot_label = Label.new()
	_foot_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_foot_label.add_theme_font_size_override("font_size", 16)
	vbox.add_child(_foot_label)

	_count_label = Label.new()
	_count_label.set_anchors_preset(Control.PRESET_FULL_RECT)
	_count_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_count_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_count_label.add_theme_font_size_override("font_size", 220)
	_count_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.6))
	_count_label.add_theme_constant_override("outline_size", 16)
	_count_label.visible = false
	layer.add_child(_count_label)

	var host: Node = parent if parent != null else self
	host.add_child(layer)
	layer.visible = lobby_open
	_overlay = layer
	_refresh_overlay()
	return layer


# ---------------------------------------------------------------------------
# Devices
# ---------------------------------------------------------------------------

func _reset_slots() -> void:
	_slots = []
	for i in range(clampi(max_players, 1, 4)):
		_slots.append({})


func _device_ids() -> Array:
	var ids: Array = []
	if keyboard_enabled:
		for i in range(KEY_SCHEMES.size()):
			ids.append("kb:%d" % i)
	if joypads_enabled:
		for jid: int in Input.get_connected_joypads():
			ids.append("joy:%d" % jid)
	return ids


func _make_device(device_id: String) -> Dictionary:
	if device_id.begins_with("kb:"):
		var si := int(device_id.substr(3))
		if si < 0 or si >= KEY_SCHEMES.size():
			return {}
		var scheme: Dictionary = KEY_SCHEMES[si]
		return {
			"type": "keyboard", "id": device_id, "scheme": si, "joy_id": -1,
			"name": "Keyboard " + str(scheme["name"]), "glyph_set": "keyboard",
		}
	if device_id.begins_with("joy:"):
		var jid := int(device_id.substr(4))
		var jname := Input.get_joy_name(jid)
		return {
			"type": "joypad", "id": device_id, "scheme": -1, "joy_id": jid,
			"name": jname if jname != "" else "Controller %d" % jid,
			"glyph_set": detect_glyph_set(jname),
		}
	return {}


func _any_key(keys: Array) -> bool:
	for k: int in keys:
		if Input.is_physical_key_pressed(k as Key):
			return true
	return false


func _read_device(device_id: String) -> Dictionary:
	var move := Vector2.ZERO
	var action := false
	var action2 := false
	var start := false
	if device_id.begins_with("kb:"):
		var si := int(device_id.substr(3))
		if si >= 0 and si < KEY_SCHEMES.size():
			var s: Dictionary = KEY_SCHEMES[si]
			move.x = (1.0 if _any_key(s["right"]) else 0.0) - (1.0 if _any_key(s["left"]) else 0.0)
			move.y = (1.0 if _any_key(s["down"]) else 0.0) - (1.0 if _any_key(s["up"]) else 0.0)
			if move.length_squared() > 1.0:
				move = move.normalized()
			action = _any_key(s["action"])
			action2 = _any_key(s["action2"])
			start = _any_key(s["start"])
	elif device_id.begins_with("joy:"):
		var jid := int(device_id.substr(4))
		var stick := Vector2(
			Input.get_joy_axis(jid, JOY_AXIS_LEFT_X),
			Input.get_joy_axis(jid, JOY_AXIS_LEFT_Y))
		move = _apply_dead_zone(stick)
		var dpad := Vector2.ZERO
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_RIGHT):
			dpad.x += 1.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_LEFT):
			dpad.x -= 1.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_DOWN):
			dpad.y += 1.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_UP):
			dpad.y -= 1.0
		if dpad != Vector2.ZERO:
			move = dpad.normalized()
		action = Input.is_joy_button_pressed(jid, JOY_BUTTON_A)
		action2 = Input.is_joy_button_pressed(jid, JOY_BUTTON_B) or Input.is_joy_button_pressed(jid, JOY_BUTTON_X)
		start = Input.is_joy_button_pressed(jid, JOY_BUTTON_START)
	return {"move": move, "action": action, "action2": action2, "start": start}


func _apply_dead_zone(v: Vector2) -> Vector2:
	var dz := clampf(dead_zone, 0.0, 0.95)
	var mag := v.length()
	if mag <= dz:
		return Vector2.ZERO
	var scaled := minf(1.0, (mag - dz) / (1.0 - dz))
	return v / mag * scaled


func _poll_devices() -> void:
	var new_cur: Dictionary = {}
	var new_just: Dictionary = {}
	for dev_id: String in _device_ids():
		var st: Dictionary = _read_device(dev_id)
		new_cur[dev_id] = st
		var pv: Dictionary = _prev.get(dev_id, {})
		new_just[dev_id] = {
			"action": bool(st["action"]) and not bool(pv.get("action", false)),
			"action2": bool(st["action2"]) and not bool(pv.get("action2", false)),
			"start": bool(st["start"]) and not bool(pv.get("start", false)),
		}
	_prev = new_cur
	_cur = new_cur
	_just = new_just


func _drop_vanished_devices() -> void:
	for i in range(_slots.size()):
		var p: Dictionary = _slots[i]
		if p.is_empty():
			continue
		if not _cur.has(str(p["device_id"])):
			leave_player(i, "disconnected")


func _on_joy_connection_changed(device: int, connected: bool) -> void:
	if connected:
		_set_status("Controller connected: %s" % Input.get_joy_name(device))
	else:
		_set_status("Controller %d disconnected" % device)
		var slot := _slot_of_device("joy:%d" % device)
		if slot >= 0:
			leave_player(slot, "disconnected")


func _device_id_of(index: int) -> String:
	if not is_player_joined(index):
		return ""
	var p: Dictionary = _slots[index]
	return str(p["device_id"])


func _just_flag(index: int, key: String) -> bool:
	var dev_id := _device_id_of(index)
	if dev_id == "" or not _just.has(dev_id):
		return false
	var j: Dictionary = _just[dev_id]
	return bool(j[key])


func _slot_of_device(device_id: String) -> int:
	for i in range(_slots.size()):
		var p: Dictionary = _slots[i]
		if not p.is_empty() and str(p["device_id"]) == device_id:
			return i
	return -1


func _first_free_slot() -> int:
	for i in range(_slots.size()):
		if (_slots[i] as Dictionary).is_empty():
			return i
	return -1


# ---------------------------------------------------------------------------
# Join / ready / countdown rules
# ---------------------------------------------------------------------------

func _handle_edges() -> void:
	for dev_id: String in _just.keys():
		var j: Dictionary = _just[dev_id]
		if bool(j["action"]):
			_press(dev_id, "action")
		elif bool(j["start"]):
			_press(dev_id, "start")
		elif bool(j["action2"]):
			_press(dev_id, "action2")


func _press(device_id: String, kind: String) -> void:
	var slot := _slot_of_device(device_id)
	if kind == "action":
		if slot < 0:
			join_device(device_id)
		else:
			var p: Dictionary = _slots[slot]
			set_player_ready(slot, not bool(p["ready"]))
	elif kind == "start":
		if slot >= 0:
			var p2: Dictionary = _slots[slot]
			set_player_ready(slot, not bool(p2["ready"]))
	elif kind == "action2":
		if slot >= 0:
			var p3: Dictionary = _slots[slot]
			if bool(p3["ready"]):
				set_player_ready(slot, false)
			else:
				leave_player(slot, "left")


func _all_ready() -> bool:
	var joined := 0
	for i in range(_slots.size()):
		var p: Dictionary = _slots[i]
		if p.is_empty():
			continue
		joined += 1
		if not bool(p["ready"]):
			return false
	return joined >= min_players


func _recheck() -> void:
	if _phase == PHASE_STARTED:
		return
	var ready_now := _all_ready()
	if _phase == PHASE_COUNTDOWN and not ready_now:
		_phase = PHASE_LOBBY
		_count_left = 0.0
		countdown_cancelled.emit()
	elif _phase == PHASE_LOBBY and ready_now:
		_start_countdown()


func _start_countdown() -> void:
	_phase = PHASE_COUNTDOWN
	_count_left = maxf(0.0, countdown_seconds)
	_last_shown = ceili(_count_left)
	countdown_started.emit(_last_shown)
	if _count_left <= 0.0:
		_finish_start()


func _tick_countdown(delta: float) -> void:
	if _phase != PHASE_COUNTDOWN:
		return
	_count_left -= delta
	if _count_left <= 0.0:
		_finish_start()
		return
	var shown := ceili(_count_left)
	if shown != _last_shown:
		_last_shown = shown
		countdown_tick.emit(shown)


func _finish_start() -> void:
	_phase = PHASE_STARTED
	_count_left = 0.0
	var players := get_players()
	if lobby_open and _overlay != null:
		_overlay.visible = false
	lobby_open = false
	all_ready.emit(players)


func _set_status(text: String) -> void:
	_status_text = text
	_status_ttl = 4.0


# ---------------------------------------------------------------------------
# Overlay refresh
# ---------------------------------------------------------------------------

func _refresh_overlay() -> void:
	if _overlay == null:
		return
	_overlay.visible = lobby_open
	var next_free := _first_free_slot()
	for i in range(_cards.size()):
		var c: Dictionary = _cards[i]
		var rect: ColorRect = c["rect"]
		var dev_label: Label = c["dev"]
		var state_label: Label = c["state"]
		var hint_label: Label = c["hint"]
		if i >= _slots.size() or (_slots[i] as Dictionary).is_empty():
			rect.color = Color(0.15, 0.16, 0.25, 0.7 if i == next_free else 0.4)
			dev_label.text = ""
			if i == next_free:
				state_label.text = "Press Space / A to join"
				hint_label.text = "Enter / U / Num0 / R / Cross also work"
			else:
				state_label.text = "Waiting for player..."
				hint_label.text = ""
			continue
		var p: Dictionary = _slots[i]
		var col: Color = PLAYER_COLORS[i]
		var is_ready: bool = bool(p["ready"])
		var dev: Dictionary = p["device"]
		dev_label.text = str(dev["name"])
		if is_ready:
			rect.color = col.darkened(0.15)
			state_label.text = "READY!"
			hint_label.text = "%s to unready" % get_button_label(i, "action")
		else:
			rect.color = col.darkened(0.55)
			state_label.text = "NOT READY"
			hint_label.text = "%s to ready  /  %s to leave" % [get_button_label(i, "action"), get_button_label(i, "action2")]

	var pads := Input.get_connected_joypads().size()
	var foot := "Controllers: %d connected" % pads
	if _status_text != "":
		foot += "   -   " + _status_text
	if _foot_label != null:
		_foot_label.text = foot
	if _count_label != null:
		if _phase == PHASE_COUNTDOWN:
			_count_label.visible = true
			_count_label.text = str(maxi(1, ceili(_count_left)))
		else:
			_count_label.visible = false
