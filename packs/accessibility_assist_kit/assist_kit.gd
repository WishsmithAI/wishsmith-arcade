# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
## assist_kit.gd - accessibility assist layer for Godot 4.4 (companion of assist_kit.mjs).
##
## Add as a CanvasLayer to your scene (or preload this script and call .new() then add_child):
##   var assist := preload("res://scripts/assist_kit.gd").new()
##   add_child(assist)
##   var dt_scaled: float = delta * assist.get_time_scale()
##   if assist.is_reduced_motion(): shake = 0.0
##
## F1 toggles a small toggle panel (bottom-right). Settings persist in a ConfigFile under user://.
## Engine.time_scale is only changed when you call apply_time_scale(); _exit_tree() restores it.
extends CanvasLayer

## Emitted after any setting changed (read the getters for new values).
signal settings_changed()
## Emitted with the specific key ("colorblind", "high_contrast", "reduced_motion", "slow_mo", "large_hud").
signal setting_changed(key: String, value: bool)

const SETTINGS_KEYS: Array[String] = ["colorblind", "high_contrast", "reduced_motion", "slow_mo", "large_hud"]
const TIME_SCALE_ASSIST: float = 0.7
const HUD_SCALE_LARGE: float = 1.25
const SECTION: String = "assist"
## Lab chroma below which keep_neutrals leaves a colour alone (Okabe-Ito has no white/grey).
const NEUTRAL_CHROMA: float = 8.0

## Okabe-Ito colorblind-safe palette, same order as assist_kit.mjs.
const OKABE_ITO: Array[Color] = [
	Color("000000"), Color("E69F00"), Color("56B4E9"), Color("009E73"),
	Color("F0E442"), Color("0072B2"), Color("D55E00"), Color("CC79A7"),
]

const LABELS: Dictionary = {
	"colorblind": "Colorblind palette",
	"high_contrast": "High-contrast HUD",
	"reduced_motion": "Reduced motion",
	"slow_mo": "Slower game (0.7x)",
	"large_hud": "Large HUD (1.25x)",
}

## Config file used for persistence. Change before add_child() if you want another path.
var settings_path: String = "user://wishsmith_assist.cfg"
## Set false to skip reading/writing the config file (tests).
var persist_enabled: bool = true
## Key that toggles the panel.
var toggle_keycode: Key = KEY_F1
## Panel layer index.
var panel_layer: int = 100

var _settings: Dictionary = {
	"colorblind": false,
	"high_contrast": false,
	"reduced_motion": false,
	"slow_mo": false,
	"large_hud": false,
}
var _config: ConfigFile = null
var _panel: PanelContainer = null
var _buttons: Dictionary = {}
var _palette_lab: Array[Vector3] = []
var _saved_time_scale: float = 1.0
var _time_scale_applied: bool = false


func _ready() -> void:
	layer = panel_layer
	process_mode = Node.PROCESS_MODE_ALWAYS
	_palette_lab.clear()
	for c: Color in OKABE_ITO:
		_palette_lab.append(_to_lab(c))
	_load_settings()
	_build_panel()
	_sync_buttons()


func _exit_tree() -> void:
	if _time_scale_applied:
		Engine.time_scale = _saved_time_scale
		_time_scale_applied = false
	for key: Variant in _buttons.keys():
		var b: Variant = _buttons[key]
		if b is CheckButton and is_instance_valid(b):
			var btn: CheckButton = b
			if btn.toggled.is_connected(_on_button_toggled):
				btn.toggled.disconnect(_on_button_toggled)
	_buttons.clear()
	_palette_lab.clear()
	_panel = null
	_config = null


# ------------------------------------------------------------------------------------------
# Public API
# ------------------------------------------------------------------------------------------

func is_reduced_motion() -> bool:
	return bool(_settings["reduced_motion"])


func is_high_contrast() -> bool:
	return bool(_settings["high_contrast"])


func is_colorblind_palette() -> bool:
	return bool(_settings["colorblind"])


func get_time_scale() -> float:
	return TIME_SCALE_ASSIST if bool(_settings["slow_mo"]) else 1.0


func get_hud_scale() -> float:
	return HUD_SCALE_LARGE if bool(_settings["large_hud"]) else 1.0


## 0.0 when reduced motion is on (use to multiply screenshake), else 1.0.
func get_shake_scale() -> float:
	return 0.0 if bool(_settings["reduced_motion"]) else 1.0


## Border width for HUD panels: 3 in high-contrast mode, else 0.
func get_hud_border_width() -> int:
	return 3 if bool(_settings["high_contrast"]) else 0


## The 8 Okabe-Ito colours (a copy).
func get_accessible_palette() -> Array:
	var out: Array = []
	for c: Color in OKABE_ITO:
		out.append(c)
	return out


## Nearest palette index (CIE76 in Lab) or -1. Black is slot 0; pass include_black=false to skip it.
func nearest_palette_index(c: Color, include_black: bool = true) -> int:
	if _palette_lab.is_empty():
		for p: Color in OKABE_ITO:
			_palette_lab.append(_to_lab(p))
	var lab: Vector3 = _to_lab(c)
	var best: int = -1
	var best_d: float = INF
	var start: int = 0 if include_black else 1
	for i in range(start, _palette_lab.size()):
		var d: float = lab.distance_to(_palette_lab[i])
		if d < best_d:
			best_d = d
			best = i
	return best


## Nearest Okabe-Ito colour (alpha preserved). Pure: ignores the colorblind toggle.
## keep_neutrals=true returns white/grey colours unchanged.
func map_color(c: Color, include_black: bool = true, keep_neutrals: bool = false) -> Color:
	if keep_neutrals:
		var lab: Vector3 = _to_lab(c)
		if Vector2(lab.y, lab.z).length() < NEUTRAL_CHROMA:
			return c
	var idx: int = nearest_palette_index(c, include_black)
	if idx < 0:
		return c
	var m: Color = OKABE_ITO[idx]
	m.a = c.a
	return m


## Like map_color() but returns c unchanged unless the colorblind palette toggle is on.
func theme_color(c: Color) -> Color:
	return map_color(c) if bool(_settings["colorblind"]) else c


func get_setting(key: String) -> bool:
	return bool(_settings.get(key, false))


func get_settings() -> Dictionary:
	return _settings.duplicate()


func set_setting(key: String, value: bool) -> void:
	if not _settings.has(key):
		return
	var changed: bool = bool(_settings[key]) != value
	_settings[key] = value
	_save_settings()
	if changed:
		_sync_buttons()
		if key == "slow_mo" and _time_scale_applied:
			Engine.time_scale = get_time_scale()
		setting_changed.emit(key, value)
		settings_changed.emit()


## Writes the assist time scale into Engine.time_scale (remembers the previous value).
func apply_time_scale() -> void:
	if not _time_scale_applied:
		_saved_time_scale = Engine.time_scale
		_time_scale_applied = true
	Engine.time_scale = get_time_scale()


## Puts Engine.time_scale back to what it was before apply_time_scale().
func restore_time_scale() -> void:
	if _time_scale_applied:
		Engine.time_scale = _saved_time_scale
		_time_scale_applied = false


## Scales a HUD Control around its top-left corner by get_hud_scale().
func apply_hud_scale(ctrl: Control) -> void:
	if ctrl == null or not is_instance_valid(ctrl):
		return
	ctrl.pivot_offset = Vector2.ZERO
	ctrl.scale = Vector2.ONE * get_hud_scale()


func is_panel_visible() -> bool:
	return _panel != null and _panel.visible


func set_panel_visible(v: bool) -> void:
	if _panel == null:
		return
	_panel.visible = v
	if v:
		var first: Variant = _buttons.get(SETTINGS_KEYS[0], null)
		if first is Control and is_instance_valid(first):
			var fc: Control = first
			fc.grab_focus()
	else:
		var owner_ctrl: Control = _panel.get_viewport().gui_get_focus_owner() if _panel.is_inside_tree() else null
		if owner_ctrl != null:
			owner_ctrl.release_focus()


func toggle_panel() -> void:
	set_panel_visible(not is_panel_visible())


## Resets every setting to false (and saves).
func reset_settings() -> void:
	for key: String in SETTINGS_KEYS:
		set_setting(key, false)


# ------------------------------------------------------------------------------------------
# Input
# ------------------------------------------------------------------------------------------

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var k: InputEventKey = event
		if k.pressed and not k.echo and k.keycode == toggle_keycode:
			toggle_panel()
			get_viewport().set_input_as_handled()


# ------------------------------------------------------------------------------------------
# Panel
# ------------------------------------------------------------------------------------------

func _build_panel() -> void:
	_panel = PanelContainer.new()
	_panel.name = "AssistPanel"
	_panel.visible = false
	_panel.anchor_left = 1.0
	_panel.anchor_right = 1.0
	_panel.anchor_top = 1.0
	_panel.anchor_bottom = 1.0
	_panel.offset_left = -252.0
	_panel.offset_right = -12.0
	_panel.offset_top = -216.0
	_panel.offset_bottom = -12.0
	_panel.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_panel.grow_vertical = Control.GROW_DIRECTION_BEGIN
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.04, 0.06, 0.09, 0.94)
	sb.border_color = Color(1, 1, 1)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(8)
	_panel.add_theme_stylebox_override("panel", sb)
	add_child(_panel)

	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 4)
	_panel.add_child(box)

	var title := Label.new()
	title.text = "ASSIST OPTIONS (F1)"
	title.add_theme_color_override("font_color", OKABE_ITO[4])
	box.add_child(title)

	for key: String in SETTINGS_KEYS:
		var b := CheckButton.new()
		b.text = String(LABELS[key])
		b.focus_mode = Control.FOCUS_ALL
		b.button_pressed = bool(_settings[key])
		b.toggled.connect(_on_button_toggled.bind(key))
		box.add_child(b)
		_buttons[key] = b


func _on_button_toggled(pressed: bool, key: String) -> void:
	set_setting(key, pressed)


func _sync_buttons() -> void:
	for key: Variant in _buttons.keys():
		var b: Variant = _buttons[key]
		if b is CheckButton and is_instance_valid(b):
			var btn: CheckButton = b
			btn.set_pressed_no_signal(bool(_settings[String(key)]))


# ------------------------------------------------------------------------------------------
# Persistence
# ------------------------------------------------------------------------------------------

func _load_settings() -> void:
	if not persist_enabled:
		return
	_config = ConfigFile.new()
	var err: int = _config.load(settings_path)
	if err != OK:
		return
	for key: String in SETTINGS_KEYS:
		var v: Variant = _config.get_value(SECTION, key, _settings[key])
		if typeof(v) == TYPE_BOOL:
			_settings[key] = v


func _save_settings() -> void:
	if not persist_enabled:
		return
	if _config == null:
		_config = ConfigFile.new()
	for key: String in SETTINGS_KEYS:
		_config.set_value(SECTION, key, bool(_settings[key]))
	_config.save(settings_path)


# ------------------------------------------------------------------------------------------
# Colour maths (sRGB -> Lab, D65), identical to assist_kit.mjs
# ------------------------------------------------------------------------------------------

static func _srgb_to_linear(v: float) -> float:
	if v <= 0.04045:
		return v / 12.92
	return pow((v + 0.055) / 1.055, 2.4)


static func _lab_f(t: float) -> float:
	if t > 0.008856:
		return pow(t, 1.0 / 3.0)
	return 7.787 * t + 16.0 / 116.0


static func _to_lab(c: Color) -> Vector3:
	var r: float = _srgb_to_linear(c.r)
	var g: float = _srgb_to_linear(c.g)
	var b: float = _srgb_to_linear(c.b)
	var x: float = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
	var y: float = r * 0.2126729 + g * 0.7151522 + b * 0.072175
	var z: float = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883
	var fx: float = _lab_f(x)
	var fy: float = _lab_f(y)
	var fz: float = _lab_f(z)
	return Vector3(116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz))
