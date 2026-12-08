# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
# MIT License - Wishsmith
extends Node
## music_themes_godot.gd - procedural chiptune/lofi themes for Godot 4.4 (zero audio files).
##
## Six looping themes (sunny_meadow, turbo_kart, cozy_puzzle, boss_bounce, lantern_night,
## parade_march) synthesized live into an AudioStreamGenerator. Same note data as
## music_themes.mjs (the theme table below is generated from it).
##
##   play_theme(name) / stop_theme(fade) / set_intensity(0..1) / set_volume(0..1)
##   list_themes() / get_theme_info(name) / get_beat_info() / signal beat(beat_index)
##
## Add as a child node (or Autoload) and call play_theme("sunny_meadow").
## Work per frame is bounded: it only fills the frames the generator asks for
## (capped at MAX_BLOCKS_PER_FRAME blocks of BLOCK samples) and runs at most MAX_VOICES voices.

signal beat(beat_index: int)
signal theme_changed(theme_name: String)

const MIX_RATE: int = 22050
const BUFFER_SECONDS: float = 0.12
const BLOCK: int = 32
const MAX_VOICES: int = 24
const MAX_BLOCKS_PER_FRAME: int = 48
const MAX_RELEASE_SEC: float = 0.5
const STEPS: int = 16
const NO_DEG: int = -9999

const THEME_ORDER: Array = ["sunny_meadow", "turbo_kart", "cozy_puzzle", "boss_bounce", "lantern_night", "parade_march"]
const VOICE_NAMES: Array = ["pad", "bass", "arp", "lead", "kick", "snare", "hat", "ohat"]
const VOICE_LAYER: Array = [0, 0, 2, 3, 1, 1, 1, 1]
const V_PAD: int = 0
const V_BASS: int = 1
const V_ARP: int = 2
const V_LEAD: int = 3
const V_KICK: int = 4
const V_SNARE: int = 5
const V_HAT: int = 6
const V_OHAT: int = 7

const SCALES: Dictionary = {
	"major": [0, 2, 4, 5, 7, 9, 11],
	"minor": [0, 2, 3, 5, 7, 8, 10],
	"dorian": [0, 2, 3, 5, 7, 9, 10],
	"mixolydian": [0, 2, 4, 5, 7, 9, 10],
	"harmonic_minor": [0, 2, 3, 5, 7, 8, 11],
	"minor_pent": [0, 3, 5, 7, 10],
	"major_pent": [0, 2, 4, 7, 9],
}

const CHORDS: Dictionary = {
	"maj": [0, 4, 7],
	"min": [0, 3, 7],
	"dim": [0, 3, 6],
	"sus2": [0, 2, 7],
	"sus4": [0, 5, 7],
	"dom7": [0, 4, 7, 10],
	"maj7": [0, 4, 7, 11],
	"min7": [0, 3, 7, 10],
	"min9": [0, 3, 7, 10, 14],
	"add9": [0, 4, 7, 14],
}

const NOTE_NAMES: Array = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]

# intensity fade windows [start, full] for layers 1 (drums), 2 (arp), 3 (lead); layer 0 (pad+bass) is always on
const LAYER_RANGES: Array = [[0.0, 0.0], [0.12, 0.32], [0.38, 0.58], [0.64, 0.84]]

# BEGIN THEME DATA (generated from music_themes.mjs - edit the .mjs and regenerate)
const THEMES: Dictionary = {
	"sunny_meadow": {
		"title": "Sunny Meadow",
		"vibe": "bright, bouncy, picnic-in-the-sun platformer",
		"kit": "platformer / farm / collect-a-thon",
		"bpm": 112,
		"root": 55,
		"scale": "major",
		"swing": 0.1,
		"bars": 8,
		"cpb": 1,
		"prog": [ [ 0, "maj7" ], [ 9, "min" ], [ 5, "maj" ], [ 7, "maj" ], [ 0, "maj" ], [ 4, "min" ], [ 5, "maj7" ], [ 7, "sus4" ] ],
		"pad": { "pats": [ "x... .... .... ...." ] },
		"bass": { "pats": [ "1--- ..5. 1--- ..3.", "1.1. ..5. 8.5. 3.5." ] },
		"arp": { "pats": [ "0.1. 2.1. 0.1. 2.3.", "2.1. 0.1. 2.3. 4.3." ] },
		"lead": [ "4--- 2-0- 2--- 4-7-", "5--- 7-9- 7--- 5-4-", "7--- 5-3- 5--- 3---", "6--- 4-2- 4-6- 8---", "7--- 9-7- 9--- b-9-", "b--- 9-7- 6--- 4-2-", "5-7- 8--- 7-5- 3---", "4--- 6-4- 2--- ...." ],
		"drums": { "kick": [ "x... .... x... ....", "x... ..x. x... ...." ], "snare": [ ".... x... .... x..." ], "hat": [ "x.x. x.x. x.x. x.x.", "x.xg x.x. x.xg x.x." ], "fill": { "snare": ".... x... x.x. xxxx" } },
		"inst": { "pad": { "wave": "triangle", "gain": 0.07, "a": 0.25, "d": 0.3, "s": 0.7, "r": 0.6, "oct": 0, "cut": 2600, "gate": 0.98 }, "bass": { "wave": "triangle", "gain": 0.34, "a": 0.005, "d": 0.12, "s": 0.6, "r": 0.08, "oct": -1, "gate": 0.9 }, "arp": { "wave": "pulse", "duty": 0.25, "gain": 0.1, "a": 0.003, "d": 0.08, "s": 0.25, "r": 0.05, "oct": 1, "cut": 4200, "fenv": 3000, "ftau": 0.06, "gate": 0.7 }, "lead": { "wave": "square", "gain": 0.13, "a": 0.012, "d": 0.1, "s": 0.7, "r": 0.09, "oct": 0, "cut": 6000, "vib": [ 5.5, 12, 0.25 ], "gate": 0.95 } },
		"kitv": { "kick": { "f0": 140, "f1": 50, "sw": 0.07, "len": 0.22, "g": 0.55 }, "snare": { "hp": 1800, "len": 0.14, "g": 0.34, "tone": 0.3, "tf": 200 }, "hat": { "hp": 7800, "len": 0.035, "olen": 0.18, "g": 0.14 } },
	},
	"turbo_kart": {
		"title": "Turbo Kart",
		"vibe": "driving, urgent, saw-lead racing anthem",
		"kit": "kart racer / runner / dodge",
		"bpm": 156,
		"root": 52,
		"scale": "minor",
		"swing": 0,
		"bars": 8,
		"cpb": 1,
		"prog": [ [ 0, "min" ], [ 8, "maj" ], [ 10, "maj" ], [ 7, "dom7" ], [ 0, "min" ], [ 3, "maj" ], [ 8, "maj" ], [ 10, "maj" ] ],
		"pad": { "pats": [ "..x. ..x. ..x. ..x." ], "len": 2 },
		"bass": { "pats": [ "1.8. 1.8. 1.8. 1.8.", "1.8. 1.8. 1.8. 5.4." ] },
		"arp": { "pats": [ "0.2. 4.2. 0.2. 4.2.", "0.1.2.1.0.1.2.1." ] },
		"lead": [ "7-.7 9-7- 4-.4 7-9-", "9-.9 7-5- 7-.7 9---", "a-.a 8-6- 8-.8 a-8-", "8-.8 b-8- 4-.4 8---", "9-b- e--b 9-7- 9---", "b-9- b-d- e--d b---", "9-b- d--9 b-9- 7-9-", "a-8- a-c- e--c a-8-" ],
		"drums": { "kick": [ "x... x... x... x...", "x... x... x... x..x" ], "snare": [ ".... x... .... x..." ], "hat": [ "..o. ..o. ..o. ..o.", "..o. x.x. ..o. x.xx" ], "fill": { "snare": ".... x... xxxx xxxX", "kick": "x... x... x... ...." } },
		"inst": { "pad": { "wave": "saw", "gain": 0.045, "a": 0.004, "d": 0.12, "s": 0.35, "r": 0.1, "oct": 0, "cut": 2200, "gate": 0.9 }, "bass": { "wave": "saw", "gain": 0.26, "a": 0.003, "d": 0.07, "s": 0.5, "r": 0.04, "oct": -1, "cut": 900, "fenv": 1500, "ftau": 0.05, "gate": 0.6 }, "arp": { "wave": "pulse", "duty": 0.125, "gain": 0.085, "a": 0.002, "d": 0.05, "s": 0.3, "r": 0.03, "oct": 1, "cut": 6000, "gate": 0.55 }, "lead": { "wave": "saw", "gain": 0.1, "a": 0.006, "d": 0.08, "s": 0.75, "r": 0.05, "oct": 0, "cut": 5200, "fenv": 2500, "ftau": 0.08, "vib": [ 6.5, 14, 0.2 ], "gate": 0.9 } },
		"kitv": { "kick": { "f0": 170, "f1": 46, "sw": 0.06, "len": 0.2, "g": 0.62 }, "snare": { "hp": 2200, "len": 0.13, "g": 0.36, "tone": 0.2, "tf": 220 }, "hat": { "hp": 8500, "len": 0.03, "olen": 0.12, "g": 0.13 } },
	},
	"cozy_puzzle": {
		"title": "Cozy Puzzle",
		"vibe": "lofi, warm, swung, rainy-afternoon thinking music",
		"kit": "puzzle / sokoban / memory / pantry builder",
		"bpm": 78,
		"root": 50,
		"scale": "dorian",
		"swing": 0.3,
		"bars": 8,
		"cpb": 1,
		"prog": [ [ 0, "min7" ], [ 5, "dom7" ], [ 10, "maj7" ], [ 3, "maj7" ], [ 0, "min7" ], [ 7, "min7" ], [ 5, "dom7" ], [ 10, "maj7" ] ],
		"pad": { "pats": [ "x... .... .... ...." ] },
		"bass": { "pats": [ "1--- ---- ..5- 3---", "1--- ..1. ---- 5.3." ] },
		"arp": { "pats": [ "0..2 ..1. 3..2 ..1.", "0..1 ..2. 3... 2.1." ] },
		"lead": [ "4--- ..2- 4--- 6-4-", "5--- ---- 3--- 2-3-", "a--- ..8- 6--- ....", "4--- 6-8- a--- 8-6-", "7--- ..9- 7--- 6-4-", "8--- a-8- 6--- 4---", "7--- 5-3- 5--- 7-9-", "8--- 6-4- 6--- ...." ],
		"drums": { "kick": [ "x... .... ..x. ....", "x... .... ..x. ..x." ], "snare": [ ".... x... .... x..g" ], "hat": [ "x.x. x.x. x.x. x.xg" ], "fill": { "snare": ".... x... .g.x .x.x" } },
		"inst": { "pad": { "wave": "sine", "gain": 0.08, "a": 0.35, "d": 0.4, "s": 0.7, "r": 0.9, "oct": 0, "cut": 1800, "detune": 7, "gate": 0.99 }, "bass": { "wave": "sine", "gain": 0.4, "a": 0.01, "d": 0.2, "s": 0.7, "r": 0.15, "oct": -1, "cut": 700, "gate": 0.95 }, "arp": { "wave": "triangle", "gain": 0.14, "a": 0.004, "d": 0.35, "s": 0.1, "r": 0.25, "oct": 1, "cut": 2200, "fenv": 1800, "ftau": 0.12, "gate": 1.4 }, "lead": { "wave": "triangle", "gain": 0.12, "a": 0.03, "d": 0.2, "s": 0.65, "r": 0.25, "oct": 0, "cut": 2600, "vib": [ 4.2, 9, 0.4 ], "gate": 0.97 } },
		"kitv": { "kick": { "f0": 105, "f1": 42, "sw": 0.09, "len": 0.3, "g": 0.6 }, "snare": { "hp": 900, "len": 0.2, "g": 0.2, "tone": 0.45, "tf": 170 }, "hat": { "hp": 6000, "len": 0.04, "olen": 0.15, "g": 0.08 } },
	},
	"boss_bounce": {
		"title": "Boss Bounce",
		"vibe": "menacing but playful, staccato harmonic-minor boss arena",
		"kit": "boss fight / shooter / bumper arena",
		"bpm": 138,
		"root": 45,
		"scale": "harmonic_minor",
		"swing": 0.06,
		"bars": 8,
		"cpb": 1,
		"prog": [ [ 0, "min" ], [ 0, "min" ], [ 8, "maj" ], [ 7, "dom7" ], [ 0, "min" ], [ 5, "min" ], [ 2, "dim" ], [ 7, "dom7" ] ],
		"pad": { "pats": [ "x... .... x... ...." ], "len": 3 },
		"bass": { "pats": [ "1..1 ..8. 1..1 ..5.", "1.1. 8.1. 1.1. 8.5." ] },
		"arp": { "pats": [ "0.1. 2.1. 0.1. 2.1.", "0.2. 1.2. 0.2. 3.2." ] },
		"lead": [ "7.7. 9.7. b.9. 7...", "4.7. 9.b. 9.7. 4...", "9.7. 5.7. 9.b. 9...", "6.8. a.8. 6.4. 6...", "7.9. b.d. c.b. 9...", "a.c. e.c. a.7. 5...", "8.a. c.a. 8.5. 3...", "6.8. a.c. d.c. 8..." ],
		"drums": { "kick": [ "x..x ..x. x..x ..x.", "x..x ..x. x.x. ..xx" ], "snare": [ ".... x... .... x...", ".... x... ..g. x..g" ], "hat": [ "x.xx x.xx x.xx x.xx", "xxxx xxxx xxxx xxXx" ], "fill": { "snare": "x.x. x.x. xxxx xxxX", "kick": "x..x ..x. x... ...." } },
		"inst": { "pad": { "wave": "saw", "gain": 0.045, "a": 0.01, "d": 0.15, "s": 0.4, "r": 0.12, "oct": 1, "cut": 1800, "gate": 0.85 }, "bass": { "wave": "square", "gain": 0.24, "a": 0.003, "d": 0.08, "s": 0.55, "r": 0.05, "oct": 0, "cut": 700, "fenv": 1400, "ftau": 0.04, "gate": 0.6 }, "arp": { "wave": "pulse", "duty": 0.125, "gain": 0.08, "a": 0.002, "d": 0.05, "s": 0.3, "r": 0.03, "oct": 2, "cut": 5200, "gate": 0.5 }, "lead": { "wave": "pulse", "duty": 0.25, "gain": 0.12, "a": 0.004, "d": 0.07, "s": 0.6, "r": 0.04, "oct": 1, "cut": 5600, "gate": 0.55 } },
		"kitv": { "kick": { "f0": 190, "f1": 40, "sw": 0.08, "len": 0.26, "g": 0.68 }, "snare": { "hp": 2600, "len": 0.15, "g": 0.4, "tone": 0.15, "tf": 240 }, "hat": { "hp": 9000, "len": 0.028, "olen": 0.1, "g": 0.12 } },
	},
	"lantern_night": {
		"title": "Lantern Night",
		"vibe": "dreamy, glowing, pentatonic bells under a quiet sky",
		"kit": "night garden / fishing / hide-and-seek / stargazing",
		"bpm": 84,
		"root": 57,
		"scale": "minor_pent",
		"swing": 0.12,
		"bars": 8,
		"cpb": 1,
		"prog": [ [ 0, "min7" ], [ 8, "maj7" ], [ 3, "maj" ], [ 10, "add9" ], [ 0, "min7" ], [ 5, "min7" ], [ 8, "maj7" ], [ 7, "sus4" ] ],
		"pad": { "pats": [ "x... .... .... ...." ] },
		"bass": { "pats": [ "1--- ---- ---- 5---", "1--- ---- 5--- ----" ] },
		"arp": { "pats": [ "0.1. 2.3. 4.3. 2.1.", "0.2. 1.3. 2.4. 3.1." ] },
		"lead": [ "3--- ---- 4--- 3-1-", "2--- ---- 1--- 0---", "3--- ..4- 5--- 4-3-", "2--- ---- 3--- 2-1-", "5--- ..7- 8--- 7-5-", "7--- ---- 5--- 3-2-", "5--- 3-1- 3--- 5-7-", "8--- ---- 7--- 5---" ],
		"drums": { "kick": [ "x... .... .... ....", "x... .... ..x. ...." ], "snare": [ ".... .... x... ...." ], "hat": [ "..x. ..x. ..x. ..xg" ], "fill": { "snare": ".... .... x... x.xx" } },
		"inst": { "pad": { "wave": "sine", "gain": 0.075, "a": 0.6, "d": 0.5, "s": 0.75, "r": 1.2, "oct": 0, "cut": 1600, "detune": 9, "gate": 0.99 }, "bass": { "wave": "sine", "gain": 0.36, "a": 0.02, "d": 0.3, "s": 0.75, "r": 0.3, "oct": -1, "cut": 600, "gate": 0.98 }, "arp": { "wave": "sine", "gain": 0.13, "a": 0.003, "d": 0.5, "s": 0.05, "r": 0.5, "oct": 1, "cut": 4000, "fenv": 2500, "ftau": 0.2, "gate": 1.6 }, "lead": { "wave": "triangle", "gain": 0.13, "a": 0.01, "d": 0.6, "s": 0.25, "r": 0.6, "oct": 0, "cut": 3500, "fenv": 1500, "ftau": 0.3, "vib": [ 4.8, 10, 0.5 ], "gate": 1.2 } },
		"kitv": { "kick": { "f0": 95, "f1": 40, "sw": 0.1, "len": 0.32, "g": 0.5 }, "snare": { "hp": 1200, "len": 0.1, "g": 0.16, "tone": 0.55, "tf": 330 }, "hat": { "hp": 6800, "len": 0.05, "olen": 0.2, "g": 0.07 } },
	},
	"parade_march": {
		"title": "Parade March",
		"vibe": "brassy oom-pah march, strutting and cheerful",
		"kit": "parade / conga line / party / rhythm follow-the-leader",
		"bpm": 120,
		"root": 58,
		"scale": "major",
		"swing": 0,
		"bars": 8,
		"cpb": 1,
		"prog": [ [ 0, "maj" ], [ 0, "maj" ], [ 5, "maj" ], [ 7, "dom7" ], [ 0, "maj" ], [ 9, "min" ], [ 5, "maj" ], [ 7, "dom7" ] ],
		"pad": { "pats": [ "..x. ..x. ..x. ..x." ], "len": 2 },
		"bass": { "pats": [ "1-.. 5-.. 1-.. 5-..", "1-.. 5-.. 1-.. 5-8." ] },
		"arp": { "pats": [ "0.2. 3.2. 0.2. 3.5.", "..0. ..2. ..3. ..2." ] },
		"lead": [ "0--2 4-.4 7--- 4-2-", "2-.4 7-.9 7--- 4---", "5--5 7-.7 9--- 7-5-", "6-.6 8-.8 a--- 8-6-", "7--7 9-.9 b--- 9-7-", "9--7 5-.5 7--- 9---", "7--5 3-.3 5--- 7-9-", "8-6- 4-2- 4--- ...." ],
		"drums": { "kick": [ "x... x... x... x..." ], "snare": [ "X.xg x.xg X.xg x.xx", "x.xx x.xg x.xx x.xx" ], "hat": [ "o... .... o... ....", "o... ..x. o... ..x." ], "fill": { "snare": "x.xx x.xx xxxx xxXX" } },
		"inst": { "pad": { "wave": "square", "gain": 0.045, "a": 0.004, "d": 0.08, "s": 0.35, "r": 0.06, "oct": 0, "cut": 2000, "gate": 0.8 }, "bass": { "wave": "triangle", "gain": 0.4, "a": 0.004, "d": 0.08, "s": 0.6, "r": 0.05, "oct": -1, "gate": 0.75 }, "arp": { "wave": "pulse", "duty": 0.25, "gain": 0.08, "a": 0.002, "d": 0.06, "s": 0.2, "r": 0.03, "oct": 1, "cut": 5200, "gate": 0.5 }, "lead": { "wave": "saw", "gain": 0.1, "a": 0.01, "d": 0.1, "s": 0.75, "r": 0.07, "oct": 0, "cut": 3600, "fenv": 1800, "ftau": 0.1, "vib": [ 5.2, 10, 0.3 ], "gate": 0.95 } },
		"kitv": { "kick": { "f0": 130, "f1": 52, "sw": 0.06, "len": 0.2, "g": 0.6 }, "snare": { "hp": 2000, "len": 0.1, "g": 0.3, "tone": 0.2, "tf": 230 }, "hat": { "hp": 7200, "len": 0.05, "olen": 0.3, "g": 0.12 } },
	},
}
# END THEME DATA

# --- runtime state -----------------------------------------------------------------
var _player: AudioStreamPlayer
var _gen: AudioStreamGenerator
var _pb: AudioStreamGeneratorPlayback
var _capacity: int = 0

var _active: bool = false
var _cur_name: String = ""
var _pending: String = ""
var _bpm: float = 120.0
var _beat_samples: float = 11025.0
var _volume: float = 0.8
var _vol_s: float = 0.8
var _intensity: float = 0.8
var _lt: PackedFloat32Array = PackedFloat32Array([1.0, 0.0, 0.0, 0.0])
var _lg: PackedFloat32Array = PackedFloat32Array([1.0, 0.0, 0.0, 0.0])
var _fade: float = 0.0
var _fade_target: float = 0.0
var _fade_step: float = 0.01

# event table for one loop (sample positions)
var _ev_count: int = 0
var _ev_idx: int = 0
var _ev_t: PackedInt32Array = PackedInt32Array()
var _ev_voice: PackedInt32Array = PackedInt32Array()
var _ev_freq: PackedFloat32Array = PackedFloat32Array()
var _ev_dur: PackedInt32Array = PackedInt32Array()
var _ev_vel: PackedFloat32Array = PackedFloat32Array()
var _loop_len: int = 1
var _loop_pos: int = 0
var _vp: Array = []          # per-voice-kind instrument params (Dictionaries)
var _kit: Dictionary = {}

# voice pool (parallel packed arrays)
var _v_stage: PackedInt32Array = PackedInt32Array()
var _v_wave: PackedInt32Array = PackedInt32Array()
var _v_layer: PackedInt32Array = PackedInt32Array()
var _v_mode: PackedInt32Array = PackedInt32Array()
var _v_sq: PackedInt32Array = PackedInt32Array()
var _v_gate: PackedInt32Array = PackedInt32Array()
var _v_phase: PackedFloat32Array = PackedFloat32Array()
var _v_inc: PackedFloat32Array = PackedFloat32Array()
var _v_duty: PackedFloat32Array = PackedFloat32Array()
var _v_env: PackedFloat32Array = PackedFloat32Array()
var _v_gain: PackedFloat32Array = PackedFloat32Array()
var _v_a: PackedFloat32Array = PackedFloat32Array()
var _v_d: PackedFloat32Array = PackedFloat32Array()
var _v_s: PackedFloat32Array = PackedFloat32Array()
var _v_r: PackedFloat32Array = PackedFloat32Array()
var _v_rdec: PackedFloat32Array = PackedFloat32Array()
var _v_lp: PackedFloat32Array = PackedFloat32Array()
var _v_lpa: PackedFloat32Array = PackedFloat32Array()
var _v_lpx: PackedFloat32Array = PackedFloat32Array()
var _v_lpd: PackedFloat32Array = PackedFloat32Array()
var _v_slide: PackedFloat32Array = PackedFloat32Array()
var _v_incmin: PackedFloat32Array = PackedFloat32Array()
var _v_vibr: PackedFloat32Array = PackedFloat32Array()
var _v_vibc: PackedFloat32Array = PackedFloat32Array()
var _v_vibd: PackedFloat32Array = PackedFloat32Array()
var _v_age: PackedFloat32Array = PackedFloat32Array()

var _osc: PackedFloat32Array = PackedFloat32Array()
var _blk: PackedFloat32Array = PackedFloat32Array()
var _out: PackedVector2Array = PackedVector2Array()
var _rng: int = 12345

# beat tracking / stats
var _frames_pushed: int = 0
var _played: int = 0
var _last_beat: int = -1
var _total_frames_pushed: int = 0
var _total_blocks: int = 0
var _mix_usec_last: int = 0
var _mix_usec_max: int = 0


func _ready() -> void:
	_player = AudioStreamPlayer.new()
	_gen = AudioStreamGenerator.new()
	_gen.mix_rate = float(MIX_RATE)
	_gen.buffer_length = BUFFER_SECONDS
	_player.stream = _gen
	_player.name = "MusicThemesPlayer"
	add_child(_player)
	_capacity = int(BUFFER_SECONDS * float(MIX_RATE))
	_init_pool()
	set_process(false)


func _init_pool() -> void:
	_v_stage.resize(MAX_VOICES)
	_v_wave.resize(MAX_VOICES)
	_v_layer.resize(MAX_VOICES)
	_v_mode.resize(MAX_VOICES)
	_v_sq.resize(MAX_VOICES)
	_v_gate.resize(MAX_VOICES)
	_v_phase.resize(MAX_VOICES)
	_v_inc.resize(MAX_VOICES)
	_v_duty.resize(MAX_VOICES)
	_v_env.resize(MAX_VOICES)
	_v_gain.resize(MAX_VOICES)
	_v_a.resize(MAX_VOICES)
	_v_d.resize(MAX_VOICES)
	_v_s.resize(MAX_VOICES)
	_v_r.resize(MAX_VOICES)
	_v_rdec.resize(MAX_VOICES)
	_v_lp.resize(MAX_VOICES)
	_v_lpa.resize(MAX_VOICES)
	_v_lpx.resize(MAX_VOICES)
	_v_lpd.resize(MAX_VOICES)
	_v_slide.resize(MAX_VOICES)
	_v_incmin.resize(MAX_VOICES)
	_v_vibr.resize(MAX_VOICES)
	_v_vibc.resize(MAX_VOICES)
	_v_vibd.resize(MAX_VOICES)
	_v_age.resize(MAX_VOICES)
	_osc.resize(BLOCK)
	_blk.resize(BLOCK)
	_clear_voices()


func _clear_voices() -> void:
	for i in range(MAX_VOICES):
		_v_stage[i] = 0
		_v_env[i] = 0.0


# --- public API ---------------------------------------------------------------------

func list_themes() -> Array:
	return THEME_ORDER.duplicate()


func get_theme_info(theme_name: String) -> Dictionary:
	if not THEMES.has(theme_name):
		return {}
	var td: Dictionary = THEMES[theme_name]
	var bpm: float = float(td["bpm"])
	var bars: int = int(td["bars"])
	return {
		"name": theme_name,
		"title": str(td["title"]),
		"bpm": bpm,
		"key": str(NOTE_NAMES[int(td["root"]) % 12]),
		"scale": str(td["scale"]),
		"vibe": str(td["vibe"]),
		"kit": str(td["kit"]),
		"swing": float(td["swing"]),
		"bars": bars,
		"loop_seconds": float(bars * STEPS) * 60.0 / bpm / 4.0,
	}


func is_playing() -> bool:
	return _active


func current_theme() -> String:
	return _cur_name if _active else ""


func play_theme(theme_name: String) -> bool:
	if not THEMES.has(theme_name):
		push_warning("music_themes: unknown theme '%s'" % theme_name)
		return false
	if _player == null:
		return false
	if _active:
		if _cur_name == theme_name and _pending == "":
			return true
		_pending = theme_name
		_begin_fade(0.0, 0.25)
		return true
	_start_theme(theme_name)
	return true


func stop_theme(fade_seconds: float = 0.8) -> void:
	if not _active:
		return
	_pending = ""
	if fade_seconds <= 0.0:
		_finish_stop()
		return
	_begin_fade(0.0, fade_seconds)


func set_intensity(v: float) -> void:
	_intensity = clampf(v, 0.0, 1.0)
	_update_layer_targets()


func set_volume(v: float) -> void:
	_volume = clampf(v, 0.0, 1.0)


func get_intensity() -> float:
	return _intensity


func get_beat_info() -> Dictionary:
	if not _active:
		return {"playing": false, "theme": "", "bpm": 0.0, "beat": 0, "bar": 0, "beat_in_bar": 0, "phase": 0.0, "bar_phase": 0.0, "intensity": _intensity}
	var bf: float = float(_played) / _beat_samples
	var b: int = int(floorf(bf))
	return {
		"playing": true,
		"theme": _cur_name,
		"bpm": _bpm,
		"beat": b,
		"bar": int(float(b) / 4.0),
		"beat_in_bar": b % 4,
		"phase": bf - float(b),
		"bar_phase": fmod(bf, 4.0) / 4.0,
		"intensity": _intensity,
	}


## Diagnostics: frames pushed to the generator, mixer time per _process call, active voices.
func get_stats() -> Dictionary:
	var act: int = 0
	for i in range(MAX_VOICES):
		if _v_stage[i] != 0:
			act += 1
	return {
		"frames_pushed": _total_frames_pushed,
		"blocks": _total_blocks,
		"active_voices": act,
		"mix_usec_last": _mix_usec_last,
		"mix_usec_max": _mix_usec_max,
	}


## Pure note-event list (same data model as renderThemeEvents in the web module).
## Each event: {t, voice (String), midi, dur, vel, bar, step}. Useful for tests / beat visuals.
func render_theme_events(theme_name: String, bars: int = 0) -> Array:
	if not THEMES.has(theme_name):
		return []
	var td: Dictionary = THEMES[theme_name]
	var n: int = bars if bars > 0 else int(td["bars"])
	var raw: Array = _gen_events(td, n)
	var res: Array = []
	for e in raw:
		var ed: Dictionary = e
		var d: Dictionary = ed.duplicate()
		d["voice"] = VOICE_NAMES[int(ed["voice"])]
		res.append(d)
	return res


# --- theme loading --------------------------------------------------------------------

func _start_theme(theme_name: String) -> void:
	_load_theme(theme_name)
	_active = true
	_fade = 0.0
	_begin_fade(1.0, 0.3)
	_player.play()
	_pb = _player.get_stream_playback() as AudioStreamGeneratorPlayback
	set_process(true)
	theme_changed.emit(theme_name)


func _begin_fade(target: float, seconds: float) -> void:
	_fade_target = target
	var blocks: float = maxf(1.0, seconds * float(MIX_RATE) / float(BLOCK))
	_fade_step = 1.0 / blocks


func _finish_stop() -> void:
	if _pending != "":
		var nxt: String = _pending
		_pending = ""
		_load_theme(nxt)
		_fade = 0.0
		_begin_fade(1.0, 0.3)
		theme_changed.emit(nxt)
		return
	_active = false
	_cur_name = ""
	_fade = 0.0
	_pb = null
	if _player != null:
		_player.stop()
	_clear_voices()
	set_process(false)


func _load_theme(theme_name: String) -> void:
	var td: Dictionary = THEMES[theme_name]
	_cur_name = theme_name
	_bpm = float(td["bpm"])
	_beat_samples = 60.0 / _bpm * float(MIX_RATE)
	_kit = td["kitv"]
	_build_voice_params(td)
	_clear_voices()
	_pack_events(td)
	_loop_pos = 0
	_ev_idx = 0
	_frames_pushed = 0
	_played = 0
	_last_beat = -1
	_update_layer_targets()
	for l in range(4):
		_lg[l] = _lt[l]


func _update_layer_targets() -> void:
	for l in range(4):
		if l == 0:
			_lt[0] = 1.0
			continue
		var rg: Array = LAYER_RANGES[l]
		var lo: float = float(rg[0])
		var hi: float = float(rg[1])
		var u: float = clampf((_intensity - lo) / (hi - lo), 0.0, 1.0)
		_lt[l] = u * u * (3.0 - 2.0 * u)


func _lp_coef(fc: float) -> float:
	return minf(1.0, 1.0 - exp(-TAU * fc / float(MIX_RATE)))


func _wave_id(w: String) -> int:
	match w:
		"square", "pulse":
			return 0
		"triangle":
			return 1
		"saw":
			return 2
		"sine":
			return 3
	return 0


func _build_voice_params(td: Dictionary) -> void:
	_vp.clear()
	var inst: Dictionary = td["inst"]
	var sr: float = float(MIX_RATE)
	for vn in ["pad", "bass", "arp", "lead"]:
		var ip: Dictionary = inst[vn]
		var p: Dictionary = {}
		p["wave"] = _wave_id(str(ip["wave"]))
		p["duty"] = float(ip["duty"]) if ip.has("duty") else 0.5
		p["gain"] = float(ip["gain"])
		p["a"] = maxf(float(BLOCK), float(ip["a"]) * sr)
		p["d"] = maxf(float(BLOCK), float(ip["d"]) * sr)
		p["s"] = float(ip["s"])
		p["r"] = maxf(float(BLOCK), minf(float(ip["r"]), MAX_RELEASE_SEC) * sr)
		var cut: float = float(ip["cut"]) if ip.has("cut") else 20000.0
		var base_a: float = 1.0
		var ex: float = 0.0
		var dec: float = 1.0
		if cut < 15000.0:
			base_a = _lp_coef(cut)
			if ip.has("fenv"):
				ex = _lp_coef(cut + float(ip["fenv"])) - base_a
				var tau: float = float(ip["ftau"]) if ip.has("ftau") else 0.08
				dec = exp(-float(BLOCK) / (maxf(0.005, tau) * sr))
		p["lpa"] = base_a
		p["lpx"] = ex
		p["lpd"] = dec
		if ip.has("vib"):
			var vb: Array = ip["vib"]
			p["vibr"] = float(vb[0])
			p["vibc"] = float(vb[1])
			p["vibd"] = float(vb[2]) * sr
		else:
			p["vibr"] = 0.0
			p["vibc"] = 0.0
			p["vibd"] = 0.0
		_vp.append(p)


# --- event generation (port of genEvents in music_themes.mjs) ---------------------------

func _strip(s: String) -> String:
	return s.replace(" ", "")


func _degree_of_char(c: String) -> int:
	if c >= "0" and c <= "9":
		return c.unicode_at(0) - 48
	if c >= "a" and c <= "h":
		return 10 + c.unicode_at(0) - 97
	if c == "Z":
		return -1
	if c == "Y":
		return -2
	if c == "X":
		return -3
	return NO_DEG


func _parse_notes(pat_in: String) -> Array:
	var pat: String = _strip(pat_in)
	var out: Array = []
	var n: int = pat.length()
	for s in range(n):
		var c: String = pat[s]
		if c == "." or c == "-":
			continue
		var ln: int = 1
		while s + ln < n and pat[s + ln] == "-":
			ln += 1
		out.append({"step": s, "sym": c, "len": ln})
	return out


func _add_ev(evs: Array, b: int, s: int, voice: int, midi: int, dur_steps: float, vel: float, gate: float, step_dur: float, swing: float) -> void:
	var t: float = float(b * STEPS + s) * step_dur
	if s % 2 == 1:
		t += swing * step_dur
	evs.append({
		"t": t,
		"voice": voice,
		"midi": midi,
		"dur": dur_steps * step_dur * gate,
		"vel": vel,
		"bar": b,
		"step": s,
	})


func _chord_at(td: Dictionary, b: int, s: int) -> Array:
	var cpb: int = int(td["cpb"])
	var loop_bars: int = int(td["bars"])
	var idx: int = (b % loop_bars) * cpb + int(floorf(float(s * cpb) / float(STEPS)))
	var prog: Array = td["prog"]
	var ch: Array = prog[idx]
	var iv: Array = CHORDS[str(ch[1])]
	return [int(ch[0]), iv]


func _gen_events(td: Dictionary, bars: int) -> Array:
	var bpm: float = float(td["bpm"])
	var step_dur: float = 60.0 / bpm / 4.0
	var swing: float = float(td["swing"])
	var root: int = int(td["root"])
	var loop_bars: int = int(td["bars"])
	var cpb: int = int(td["cpb"])
	var scale: Array = SCALES[str(td["scale"])]
	var sn: int = scale.size()
	var inst: Dictionary = td["inst"]
	var drums: Dictionary = td["drums"]
	var pad: Dictionary = td["pad"]
	var bass: Dictionary = td["bass"]
	var arp: Dictionary = td["arp"]
	var lead: Array = td["lead"]
	var pad_i: Dictionary = inst["pad"]
	var bass_i: Dictionary = inst["bass"]
	var arp_i: Dictionary = inst["arp"]
	var lead_i: Dictionary = inst["lead"]
	var evs: Array = []

	for b in range(bars):
		var lb: int = b % loop_bars
		var last: bool = lb == loop_bars - 1

		# pad
		var pad_pats: Array = pad["pats"]
		var ppat: String = _strip(str(pad_pats[lb % pad_pats.size()]))
		var hits: Array = []
		for s in range(STEPS):
			if ppat[s] == "x":
				hits.append(s)
		for hi in range(hits.size()):
			var hs: int = int(hits[hi])
			var nxt: int = int(hits[hi + 1]) if hi + 1 < hits.size() else STEPS
			var slot_end: int = (int(floorf(float(hs * cpb) / float(STEPS))) + 1) * int(float(STEPS) / float(cpb))
			var plen: int = mini(nxt, slot_end) - hs
			if pad.has("len") and int(pad["len"]) > 0:
				plen = mini(plen, int(pad["len"]))
			var pc: Array = _chord_at(td, b, hs)
			var piv: Array = pc[1]
			var pbase: int = root + 12 * int(pad_i["oct"]) + int(pc[0])
			for k in piv:
				_add_ev(evs, b, hs, V_PAD, pbase + int(k), float(plen), 0.85, float(pad_i["gate"]), step_dur, swing)

		# bass
		var bass_pats: Array = bass["pats"]
		for nt in _parse_notes(str(bass_pats[lb % bass_pats.size()])):
			var nd: Dictionary = nt
			var bc: Array = _chord_at(td, b, int(nd["step"]))
			var biv: Array = bc[1]
			var bbase: int = root + 12 * int(bass_i["oct"]) + int(bc[0])
			var off: int = -9999
			match str(nd["sym"]):
				"1":
					off = 0
				"3":
					off = int(biv[1])
				"5":
					off = int(biv[2])
				"7":
					off = int(biv[3]) if biv.size() > 3 else 10
				"8":
					off = 12
				"2":
					off = 2
				"4":
					off = 5
				"6":
					off = 9
				"L":
					off = -12
				"v":
					off = int(biv[2]) - 12
			if off == -9999:
				continue
			_add_ev(evs, b, int(nd["step"]), V_BASS, bbase + off, float(nd["len"]), _step_vel(int(nd["step"])), float(bass_i["gate"]), step_dur, swing)

		# arp
		var arp_pats: Array = arp["pats"]
		for nt in _parse_notes(str(arp_pats[lb % arp_pats.size()])):
			var ad: Dictionary = nt
			var idx: int = _degree_of_char(str(ad["sym"]))
			if idx == NO_DEG:
				continue
			var ac: Array = _chord_at(td, b, int(ad["step"]))
			var aiv: Array = ac[1]
			var m: int = aiv.size()
			var abase: int = root + 12 * int(arp_i["oct"]) + int(ac[0])
			var amidi: int = abase + int(aiv[posmod(idx, m)]) + 12 * int(floorf(float(idx) / float(m)))
			_add_ev(evs, b, int(ad["step"]), V_ARP, amidi, float(ad["len"]), _step_vel(int(ad["step"])), float(arp_i["gate"]), step_dur, swing)

		# lead
		for nt in _parse_notes(str(lead[lb])):
			var ld: Dictionary = nt
			var dg: int = _degree_of_char(str(ld["sym"]))
			if dg == NO_DEG:
				continue
			var lmidi: int = root + 12 * int(lead_i["oct"]) + 12 * int(floorf(float(dg) / float(sn))) + int(scale[posmod(dg, sn)])
			_add_ev(evs, b, int(ld["step"]), V_LEAD, lmidi, float(ld["len"]), _step_vel(int(ld["step"])), float(lead_i["gate"]), step_dur, swing)

		# drums
		for key in ["kick", "snare", "hat"]:
			var pats: Array = drums[key]
			var dpat: String = _strip(str(pats[lb % pats.size()]))
			if last and drums.has("fill"):
				var fill: Dictionary = drums["fill"]
				if fill.has(key):
					dpat = _strip(str(fill[key]))
			for s in range(STEPS):
				var c: String = dpat[s]
				var vel: float = -1.0
				match c:
					"x":
						vel = 0.8
					"X":
						vel = 1.0
					"g":
						vel = 0.4
					"o":
						vel = 0.8
				if vel < 0.0:
					continue
				var vid: int = V_KICK
				if key == "snare":
					vid = V_SNARE
				elif key == "hat":
					vid = V_OHAT if c == "o" else V_HAT
				_add_ev(evs, b, s, vid, -1, 1.0, vel, 1.0, step_dur, swing)

	evs.sort_custom(func(x: Dictionary, y: Dictionary) -> bool: return float(x["t"]) < float(y["t"]))
	return evs


func _step_vel(step: int) -> float:
	match step % 4:
		0:
			return 1.0
		2:
			return 0.85
	return 0.7


func _pack_events(td: Dictionary) -> void:
	var evs: Array = _gen_events(td, int(td["bars"]))
	var sr: float = float(MIX_RATE)
	_ev_count = evs.size()
	_ev_t.resize(_ev_count)
	_ev_voice.resize(_ev_count)
	_ev_freq.resize(_ev_count)
	_ev_dur.resize(_ev_count)
	_ev_vel.resize(_ev_count)
	for i in range(_ev_count):
		var e: Dictionary = evs[i]
		_ev_t[i] = int(float(e["t"]) * sr)
		_ev_voice[i] = int(e["voice"])
		var m: int = int(e["midi"])
		_ev_freq[i] = 440.0 * pow(2.0, float(m - 69) / 12.0) if m >= 0 else 0.0
		_ev_dur[i] = maxi(int(0.03 * sr), int(float(e["dur"]) * sr))
		_ev_vel[i] = float(e["vel"])
	var bars: int = int(td["bars"])
	_loop_len = maxi(BLOCK, int(round(float(bars * STEPS) * 60.0 / _bpm / 4.0 * sr)))


# --- voices --------------------------------------------------------------------------

func _alloc_voice() -> int:
	var best: int = 0
	var best_score: float = 99.0
	for i in range(MAX_VOICES):
		if _v_stage[i] == 0:
			return i
		var sc: float = float(_v_env[i])
		if _v_stage[i] != 4:
			sc += 1.0
		if sc < best_score:
			best_score = sc
			best = i
	return best


func _reset_voice(i: int) -> void:
	_v_stage[i] = 1
	_v_wave[i] = 0
	_v_mode[i] = 0
	_v_sq[i] = 0
	_v_phase[i] = 0.0
	_v_env[i] = 0.0
	_v_lp[i] = 0.0
	_v_lpa[i] = 1.0
	_v_lpx[i] = 0.0
	_v_lpd[i] = 1.0
	_v_slide[i] = 1.0
	_v_incmin[i] = 0.0
	_v_vibr[i] = 0.0
	_v_vibc[i] = 0.0
	_v_vibd[i] = 0.0
	_v_age[i] = 0.0
	_v_duty[i] = 0.5
	_v_s[i] = 0.0
	_v_rdec[i] = 0.0


func _trigger_event(i: int) -> void:
	var voice: int = _ev_voice[i]
	var layer: int = VOICE_LAYER[voice]
	if layer > 0 and _lt[layer] < 0.01:
		return
	var vel: float = _ev_vel[i]
	if voice <= V_LEAD:
		_note_on(voice, _ev_freq[i], _ev_dur[i], vel)
	else:
		_drum_on(voice, vel)


func _note_on(voice: int, freq: float, dur: int, vel: float) -> void:
	var p: Dictionary = _vp[voice]
	var i: int = _alloc_voice()
	_reset_voice(i)
	_v_wave[i] = int(p["wave"])
	_v_layer[i] = VOICE_LAYER[voice]
	_v_inc[i] = freq / float(MIX_RATE)
	_v_duty[i] = float(p["duty"])
	_v_gain[i] = float(p["gain"]) * vel
	_v_a[i] = float(p["a"])
	_v_d[i] = float(p["d"])
	_v_s[i] = float(p["s"])
	_v_r[i] = float(p["r"])
	_v_gate[i] = dur
	_v_lpa[i] = float(p["lpa"])
	_v_lpx[i] = float(p["lpx"])
	_v_lpd[i] = float(p["lpd"])
	_v_vibr[i] = float(p["vibr"])
	_v_vibc[i] = float(p["vibc"])
	_v_vibd[i] = float(p["vibd"])


func _drum_on(voice: int, vel: float) -> void:
	var sr: float = float(MIX_RATE)
	if voice == V_KICK:
		var k: Dictionary = _kit["kick"]
		var f0: float = float(k["f0"])
		var f1: float = float(k["f1"])
		var sw: float = float(k["sw"])
		var ln: float = float(k["len"])
		var i: int = _alloc_voice()
		_reset_voice(i)
		_v_wave[i] = 3
		_v_layer[i] = 1
		_v_inc[i] = f0 / sr
		_v_incmin[i] = f1 / sr
		_v_slide[i] = pow(f1 / f0, float(BLOCK) / (sw * sr))
		_v_gain[i] = float(k["g"]) * vel
		_v_a[i] = float(BLOCK)
		_v_d[i] = ln * sr
		_v_s[i] = 0.0
		_v_r[i] = float(BLOCK)
		_v_gate[i] = int(ln * sr)
		_v_sq[i] = 1
	elif voice == V_SNARE:
		var sn: Dictionary = _kit["snare"]
		var ln2: float = float(sn["len"])
		var i2: int = _alloc_voice()
		_reset_voice(i2)
		_v_wave[i2] = 4
		_v_layer[i2] = 1
		_v_mode[i2] = 1
		_v_lpa[i2] = _lp_coef(float(sn["hp"]))
		_v_gain[i2] = float(sn["g"]) * vel
		_v_a[i2] = float(BLOCK)
		_v_d[i2] = ln2 * sr
		_v_r[i2] = float(BLOCK)
		_v_gate[i2] = int(ln2 * sr)
		_v_sq[i2] = 1
		var i3: int = _alloc_voice()
		_reset_voice(i3)
		var tf: float = float(sn["tf"])
		_v_wave[i3] = 1
		_v_layer[i3] = 1
		_v_inc[i3] = tf / sr
		_v_incmin[i3] = tf * 0.55 / sr
		_v_slide[i3] = pow(0.55, float(BLOCK) / (ln2 * 0.7 * sr))
		_v_gain[i3] = float(sn["g"]) * float(sn["tone"]) * vel
		_v_a[i3] = float(BLOCK)
		_v_d[i3] = ln2 * 0.7 * sr
		_v_r[i3] = float(BLOCK)
		_v_gate[i3] = int(ln2 * 0.7 * sr)
		_v_sq[i3] = 1
	else:
		var h: Dictionary = _kit["hat"]
		var hl: float = float(h["olen"]) if voice == V_OHAT else float(h["len"])
		var i4: int = _alloc_voice()
		_reset_voice(i4)
		_v_wave[i4] = 4
		_v_layer[i4] = 1
		_v_mode[i4] = 1
		_v_lpa[i4] = _lp_coef(float(h["hp"]))
		_v_gain[i4] = float(h["g"]) * vel
		_v_a[i4] = float(BLOCK)
		_v_d[i4] = hl * sr
		_v_r[i4] = float(BLOCK)
		_v_gate[i4] = int(hl * sr)
		_v_sq[i4] = 1


# --- audio pump ------------------------------------------------------------------------

func _process(_delta: float) -> void:
	if not _active or _pb == null:
		return
	var t0: int = Time.get_ticks_usec()
	var avail: int = _pb.get_frames_available()
	var blocks: int = mini(int(float(avail) / float(BLOCK)), MAX_BLOCKS_PER_FRAME)
	if blocks > 0:
		var n: int = blocks * BLOCK
		_out.resize(n)
		for b in range(blocks):
			_mix_block(b * BLOCK)
		_pb.push_buffer(_out)
		_frames_pushed += n
		_total_frames_pushed += n
		_total_blocks += blocks
	var queued: int = _capacity - _pb.get_frames_available()
	_played = maxi(0, _frames_pushed - queued)
	var cur_beat: int = int(floorf(float(_played) / _beat_samples))
	while _last_beat < cur_beat:
		_last_beat += 1
		beat.emit(_last_beat)
	if _fade <= 0.0 and _fade_target <= 0.0:
		_finish_stop()
	_mix_usec_last = Time.get_ticks_usec() - t0
	if _mix_usec_last > _mix_usec_max:
		_mix_usec_max = _mix_usec_last


func _mix_block(off: int) -> void:
	# transport: fire the events that start inside this block
	var limit: int = _loop_pos + BLOCK
	while _ev_idx < _ev_count and _ev_t[_ev_idx] < limit:
		_trigger_event(_ev_idx)
		_ev_idx += 1
	_loop_pos += BLOCK
	if _loop_pos >= _loop_len:
		_loop_pos -= _loop_len
		_ev_idx = 0

	# smooth layer gains, volume and fade
	for l in range(1, 4):
		_lg[l] += (_lt[l] - _lg[l]) * 0.01
	_vol_s += (_volume - _vol_s) * 0.05
	_fade = move_toward(_fade, _fade_target, _fade_step)

	_blk.fill(0.0)
	var rng: int = _rng
	for vi in range(MAX_VOICES):
		var st: int = _v_stage[vi]
		if st == 0:
			continue
		# envelope (block-rate, linear across the block)
		var e0: float = _v_env[vi]
		var env: float = e0
		var g_left: int = _v_gate[vi] - BLOCK
		_v_gate[vi] = g_left
		if g_left <= 0 and st < 4:
			st = 4
			_v_rdec[vi] = env / maxf(1.0, _v_r[vi])
		if st == 1:
			env += float(BLOCK) / _v_a[vi]
			if env >= 1.0:
				env = 1.0
				st = 2
		elif st == 2:
			env -= float(BLOCK) * (1.0 - _v_s[vi]) / _v_d[vi]
			if env <= _v_s[vi]:
				env = _v_s[vi]
				st = 3
		elif st == 4:
			env -= float(BLOCK) * _v_rdec[vi]
			if env <= 0.0:
				env = 0.0
				st = 0
		_v_stage[vi] = st
		_v_env[vi] = env
		var e1: float = env
		if _v_sq[vi] == 1:
			e0 = e0 * e0
			e1 = e1 * e1

		# pitch: slide + vibrato (block-rate)
		var inc: float = _v_inc[vi]
		var slide: float = _v_slide[vi]
		if slide != 1.0:
			inc = maxf(inc * slide, _v_incmin[vi])
			_v_inc[vi] = inc
		var age: float = _v_age[vi]
		var inc_eff: float = inc
		if _v_vibc[vi] > 0.0:
			var depth: float = clampf((age - _v_vibd[vi]) / 4410.0, 0.0, 1.0) * _v_vibc[vi] * 0.000578
			inc_eff = inc * (1.0 + depth * sin(TAU * _v_vibr[vi] * age / float(MIX_RATE)))
		_v_age[vi] = age + float(BLOCK)

		# oscillator
		var wave: int = _v_wave[vi]
		var ph: float = _v_phase[vi]
		if wave == 0:
			var duty: float = _v_duty[vi]
			for k in range(BLOCK):
				ph += inc_eff
				if ph >= 1.0:
					ph -= 1.0
				_osc[k] = 1.0 if ph < duty else -1.0
		elif wave == 1:
			for k in range(BLOCK):
				ph += inc_eff
				if ph >= 1.0:
					ph -= 1.0
				_osc[k] = 4.0 * absf(ph - 0.5) - 1.0
		elif wave == 2:
			for k in range(BLOCK):
				ph += inc_eff
				if ph >= 1.0:
					ph -= 1.0
				_osc[k] = 2.0 * ph - 1.0
		elif wave == 3:
			for k in range(BLOCK):
				ph += inc_eff
				if ph >= 1.0:
					ph -= 1.0
				_osc[k] = sin(ph * TAU)
		else:
			for k in range(BLOCK):
				rng = (rng * 1103515245 + 12345) & 0x7fffffff
				_osc[k] = float(rng) * 9.3132257e-10 - 1.0
		_v_phase[vi] = ph

		# filter + envelope + accumulate
		var lpx: float = _v_lpx[vi]
		var a_c: float = minf(1.0, _v_lpa[vi] + lpx)
		_v_lpx[vi] = lpx * _v_lpd[vi]
		var lp: float = _v_lp[vi]
		var hp_mode: bool = _v_mode[vi] == 1
		var gg: float = _v_gain[vi] * _lg[_v_layer[vi]]
		var de: float = (e1 - e0) / float(BLOCK)
		var e: float = e0
		for k in range(BLOCK):
			var x: float = _osc[k]
			lp += a_c * (x - lp)
			var y: float = (x - lp) if hp_mode else lp
			_blk[k] += y * e * gg
			e += de
		_v_lp[vi] = lp
	_rng = rng

	# master: volume * fade, soft clip
	var mv: float = _vol_s * _fade
	for k in range(BLOCK):
		var s: float = clampf(_blk[k] * mv, -1.5, 1.5)
		s = s - s * s * s * 0.148148
		_out[off + k] = Vector2(s, s)
