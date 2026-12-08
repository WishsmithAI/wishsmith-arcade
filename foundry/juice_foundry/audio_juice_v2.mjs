// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * CC0 Leak-Free Audio & JUICE Foundry (`audio_juice_v2.mjs`) + Godot `_exit_tree()` DSP generator.
 */
export function buildGodotLeakFreeDspScript() {
  return `# SPDX-License-Identifier: Apache-2.0
# Leak-free procedural Godot 4.4.1 AudioStreamGenerator SFX helper with strict _exit_tree() teardown.
extends Node

var _player: AudioStreamPlayer = null
var _playback: AudioStreamGeneratorPlayback = null

func _ready() -> void:
	if DisplayServer.get_name() == "headless":
		return
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = 22050.0
	gen.buffer_length = 0.25
	_player = AudioStreamPlayer.new()
	_player.stream = gen
	_player.volume_db = -8.0
	add_child(_player)

func play_tone(freq: float = 523.25, dur: float = 0.14) -> void:
	if _player == null:
		return
	if not _player.playing:
		_player.play()
	_playback = _player.get_stream_playback() as AudioStreamGeneratorPlayback
	if _playback == null:
		return
	var frames: int = mini(_playback.get_frames_available(), int(22050.0 * dur))
	var phase: float = 0.0
	var inc: float = freq / 22050.0
	for i in range(frames):
		var env: float = 1.0 - float(i) / maxf(1.0, float(frames))
		var sample: float = sin(phase * TAU) * env * 0.35
		_playback.push_frame(Vector2(sample, sample))
		phase = fmod(phase + inc, 1.0)

func _exit_tree() -> void:
	_playback = null
	if is_instance_valid(_player):
		_player.stop()
		_player.stream = null
		_player.queue_free()
	_player = null
`;
}

export function createWebJuiceSynth() {
  let ctx = null;
  return {
    playChord(notes = [523.25, 659.25, 783.99]) {
      if (typeof window === 'undefined' || (!window.AudioContext && !window.webkitAudioContext)) return false;
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      for (const f of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      }
      return true;
    },
    dispose() {
      if (ctx && typeof ctx.close === 'function') { ctx.close().catch(() => {}); ctx = null; }
    },
  };
}
