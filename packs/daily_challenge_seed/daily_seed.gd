# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## daily_seed.gd - UTC date-deterministic daily challenge numbers. MIT, original code.
##
## Mirrors daily_seed.mjs number for number: FNV-1a hash of "wishsmith-daily:<date>",
## then a mulberry32 stream drawn in the order game, mutator, band, target offset, play seed.
## All 32 bit arithmetic is masked explicitly, so results do not depend on 64 bit overflow.
##
## Usage:
##   var ds := preload("res://daily_seed.gd").new()
##   add_child(ds)
##   var plan: Dictionary = ds.get_daily_plan("2026-01-15", games.size())
##   var mutator_id: String = ds.get_mutator_id("2026-01-15")

const MASK32: int = 0xFFFFFFFF
const MIN_YEAR: int = 1970
const MAX_YEAR: int = 9999
const SEED_PREFIX: String = "wishsmith-daily:"

const MUTATOR_IDS: Array = [
	"double_speed", "low_gravity", "big_heads", "tiny_world", "mirror_controls", "bonus_coins",
	"one_life", "fog_of_war", "bouncy_floor", "night_mode", "slippery_floor", "sprinkle_party",
]
const BAND_IDS: Array = ["bronze", "silver", "gold", "platinum"]
const BAND_MIN: Array = [100, 300, 700, 1500]
const BAND_MAX: Array = [299, 699, 1499, 3000]

var _state: int = 0


# ---------------------------------------------------------------- 32 bit helpers

func _mul32(a: int, b: int) -> int:
	var al: int = a & 0xFFFF
	var ah: int = (a >> 16) & 0xFFFF
	return ((al * b) + (((ah * b) & 0xFFFF) << 16)) & MASK32


func fnv1a32(text: String) -> int:
	var h: int = 0x811C9DC5
	for i in range(text.length()):
		h = _mul32((h ^ text.unicode_at(i)) & MASK32, 0x01000193)
	return h & MASK32


func seed_rng(seed_value: int) -> void:
	_state = seed_value & MASK32


## mulberry32, raw unsigned 32 bit output.
func next_u32() -> int:
	_state = (_state + 0x6D2B79F5) & MASK32
	var a: int = _state
	var t: int = _mul32((a ^ (a >> 15)) & MASK32, (1 | a) & MASK32)
	t = ((t + _mul32((t ^ (t >> 7)) & MASK32, (61 | t) & MASK32)) & MASK32) ^ t
	return (t ^ (t >> 14)) & MASK32


## Float in [0, 1), same as the mulberry32 export in the JS module.
func next_float() -> float:
	return float(next_u32()) / 4294967296.0


# ---------------------------------------------------------------- dates

func _is_leap(y: int) -> bool:
	return (y % 4 == 0 and y % 100 != 0) or y % 400 == 0


func _days_in_month(y: int, m: int) -> int:
	if m == 2:
		return 29 if _is_leap(y) else 28
	if m == 4 or m == 6 or m == 9 or m == 11:
		return 30
	return 31


func _is_digits(s: String) -> bool:
	for i in range(s.length()):
		var c: int = s.unicode_at(i)
		if c < 48 or c > 57:
			return false
	return s.length() > 0


func is_valid_date(date_str: String) -> bool:
	if date_str.length() != 10 or date_str[4] != "-" or date_str[7] != "-":
		return false
	var ys: String = date_str.substr(0, 4)
	var ms: String = date_str.substr(5, 2)
	var ds: String = date_str.substr(8, 2)
	if not (_is_digits(ys) and _is_digits(ms) and _is_digits(ds)):
		return false
	var y: int = int(ys)
	var m: int = int(ms)
	var d: int = int(ds)
	if y < MIN_YEAR or y > MAX_YEAR or m < 1 or m > 12:
		return false
	return d >= 1 and d <= _days_in_month(y, m)


func today_utc() -> String:
	return Time.get_date_string_from_system(true)


func normalize_date(date_str: String) -> String:
	return date_str if is_valid_date(date_str) else today_utc()


# ---------------------------------------------------------------- public API

func get_daily_seed(date_str: String) -> int:
	return fnv1a32(SEED_PREFIX + normalize_date(date_str))


## Same fields and values as getDailyPlan in the JS module (game_index is -1 when game_count <= 0).
func get_daily_plan(date_str: String, game_count: int) -> Dictionary:
	var date: String = normalize_date(date_str)
	var seed_value: int = fnv1a32(SEED_PREFIX + date)
	seed_rng(seed_value)
	var r1: int = next_u32()
	var r2: int = next_u32()
	var r3: int = next_u32()
	var r4: int = next_u32()
	var r5: int = next_u32()
	var band_i: int = r3 % BAND_IDS.size()
	var lo: int = BAND_MIN[band_i]
	var hi: int = BAND_MAX[band_i]
	return {
		"date": date,
		"seed": seed_value,
		"game_index": (r1 % game_count) if game_count > 0 else -1,
		"mutator_index": r2 % MUTATOR_IDS.size(),
		"band_index": band_i,
		"target_score": lo + (r4 % (hi - lo + 1)),
		"play_seed": r5,
	}


func get_mutator_index(date_str: String) -> int:
	return int(get_daily_plan(date_str, 0)["mutator_index"])


func get_mutator_id(date_str: String) -> String:
	return String(MUTATOR_IDS[get_mutator_index(date_str)])


func get_game_index(date_str: String, game_count: int) -> int:
	return int(get_daily_plan(date_str, game_count)["game_index"])


## One line of numbers used to compare against the JS module.
func signature(date_str: String, game_count: int) -> String:
	var p: Dictionary = get_daily_plan(date_str, game_count)
	return "%s|%d|%d|%d|%d|%d|%d" % [p["date"], p["seed"], p["game_index"], p["mutator_index"], p["band_index"], p["target_score"], p["play_seed"]]


func _exit_tree() -> void:
	_state = 0
