# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node
## Wishsmith Arcade — Zero-Asset Procedural Godot 4.4 SFX Synthesizer (AudioStreamGenerator)

var _player: AudioStreamPlayer
var _gen: AudioStreamGenerator
var _phase: float = 0.0
var _freq: float = 440.0
var _slide: float = 0.0
var _wave: int = 0 # 0=sine, 1=square, 2=tri, 3=noise
var _time_left: float = 0.0
var _total_time: float = 0.12
var _vol: float = 0.25

func _ready() -> void:
	_player = AudioStreamPlayer.new()
	_gen = AudioStreamGenerator.new()
	_gen.mix_rate = 22050.0
	_gen.buffer_length = 0.08
	_player.stream = _gen
	add_child(_player)
	_player.play()

func play_sfx(kind: String) -> void:
	match kind:
		"jump":
			_trigger(260.0, 720.0, 0.14, 2, 0.26)
		"coin":
			_trigger(780.0, 460.0, 0.13, 1, 0.22)
		"putt":
			_trigger(190.0, -280.0, 0.10, 0, 0.28)
		"bank":
			_trigger(340.0, -140.0, 0.07, 1, 0.22)
		"stomp":
			_trigger(180.0, 620.0, 0.14, 1, 0.28)
		"bump":
			_trigger(140.0, -200.0, 0.11, 3, 0.26)
		"victory", "hole":
			_trigger(587.0, 680.0, 0.26, 1, 0.28)
		_:
			_trigger(440.0, 120.0, 0.10, 0, 0.20)

func _trigger(freq: float, slide: float, dur: float, wave: int, vol: float) -> void:
	_freq = freq
	_slide = slide
	_total_time = maxf(0.03, dur)
	_time_left = _total_time
	_wave = wave
	_vol = vol

func _process(_delta: float) -> void:
	if _player == null or not _player.playing:
		return
	var pb := _player.get_stream_playback() as AudioStreamGeneratorPlayback
	if pb == null:
		return
	var frames := pb.get_frames_available()
	var sr := _gen.mix_rate
	for _i in range(frames):
		if _time_left <= 0.0:
			pb.push_frame(Vector2.ZERO)
			continue
		var dt := 1.0 / sr
		_time_left -= dt
		var env := clampf(_time_left / _total_time, 0.0, 1.0)
		_freq = maxf(60.0, _freq + _slide * dt)
		_phase = fmod(_phase + _freq * dt, 1.0)
		var s := 0.0
		if _wave == 0:
			s = sin(_phase * TAU)
		elif _wave == 1:
			s = 1.0 if _phase < 0.5 else -1.0
		elif _wave == 2:
			s = 4.0 * absf(_phase - 0.5) - 1.0
		else:
			s = randf_range(-1.0, 1.0)
		var out := s * env * _vol
		pb.push_frame(Vector2(out, out))

func _exit_tree() -> void:
	if _player != null:
		_player.stop()
		_player.stream = null
		_player = null
	_gen = null
