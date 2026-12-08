// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// remix_mutators.mjs - zero-import remix preset engine (browser + node).
// VOCABULARY and PRESETS below are generated from remix_presets.json (same ids, same order).

export const VOCABULARY = [
  {
    "name": "gravity",
    "type": "number",
    "default": 1,
    "min": 0.1,
    "max": 3,
    "unit": "x",
    "doc": "Gravity multiplier relative to the kit native gravity."
  },
  {
    "name": "move_speed",
    "type": "number",
    "default": 1,
    "min": 0.25,
    "max": 3,
    "unit": "x",
    "doc": "Run / drive / swim speed multiplier."
  },
  {
    "name": "jump_power",
    "type": "number",
    "default": 1,
    "min": 0.3,
    "max": 2.5,
    "unit": "x",
    "doc": "Jump impulse multiplier."
  },
  {
    "name": "player_scale",
    "type": "number",
    "default": 1,
    "min": 0.3,
    "max": 3,
    "unit": "x",
    "doc": "Player model scale (hitbox follows)."
  },
  {
    "name": "critter_scale",
    "type": "number",
    "default": 1,
    "min": 0.3,
    "max": 4,
    "unit": "x",
    "doc": "Critter / NPC / enemy model scale."
  },
  {
    "name": "head_scale",
    "type": "number",
    "default": 1,
    "min": 0.5,
    "max": 4,
    "unit": "x",
    "doc": "Head bone / head mesh scale only."
  },
  {
    "name": "world_scale",
    "type": "number",
    "default": 1,
    "min": 0.5,
    "max": 2,
    "unit": "x",
    "doc": "Whole scene scale (props and decor)."
  },
  {
    "name": "bounce",
    "type": "number",
    "default": 1,
    "min": 0,
    "max": 3,
    "unit": "x",
    "doc": "Restitution of floors, pads and balls."
  },
  {
    "name": "wall_bounce",
    "type": "number",
    "default": 1,
    "min": 0,
    "max": 3,
    "unit": "x",
    "doc": "Restitution of walls and bumpers."
  },
  {
    "name": "friction",
    "type": "number",
    "default": 1,
    "min": 0,
    "max": 2,
    "unit": "x",
    "doc": "Ground friction multiplier (0 is icy)."
  },
  {
    "name": "coin_value",
    "type": "number",
    "default": 1,
    "min": 0.5,
    "max": 10,
    "unit": "x",
    "doc": "Score multiplier for coins and pickups."
  },
  {
    "name": "damage_mult",
    "type": "number",
    "default": 1,
    "min": 0.25,
    "max": 4,
    "unit": "x",
    "doc": "Damage dealt by the player (stomps, shots, bonks)."
  },
  {
    "name": "time_scale",
    "type": "number",
    "default": 1,
    "min": 0.25,
    "max": 2,
    "unit": "x",
    "doc": "Global simulation speed (dt multiplier)."
  },
  {
    "name": "round_time_mult",
    "type": "number",
    "default": 1,
    "min": 0.25,
    "max": 2,
    "unit": "x",
    "doc": "Round / level timer length multiplier."
  },
  {
    "name": "arena_scale",
    "type": "number",
    "default": 1,
    "min": 0.4,
    "max": 2.5,
    "unit": "x",
    "doc": "Playfield size multiplier (walls move, characters do not)."
  },
  {
    "name": "mirror_x",
    "type": "bool",
    "default": false,
    "doc": "Mirror the world left to right (camera flip)."
  },
  {
    "name": "control_flip_pulse_ms",
    "type": "number",
    "default": 0,
    "min": 0,
    "max": 1200,
    "unit": "ms",
    "doc": "Length of each short reversed-controls pulse. 0 means off. Kid-safe cap 1200."
  },
  {
    "name": "control_flip_gap_s",
    "type": "number",
    "default": 12,
    "min": 4,
    "max": 60,
    "unit": "s",
    "doc": "Seconds between reversed-controls pulses."
  },
  {
    "name": "light_mode",
    "type": "enum",
    "default": "normal",
    "values": [
      "normal",
      "disco",
      "night",
      "sunset",
      "neon"
    ],
    "doc": "Lighting rig preset."
  },
  {
    "name": "sky_tint",
    "type": "color",
    "default": "",
    "doc": "Sky tint as #rrggbb, or empty string for the kit sky."
  },
  {
    "name": "trail",
    "type": "enum",
    "default": "none",
    "values": [
      "none",
      "ghost",
      "sparkle",
      "rainbow"
    ],
    "doc": "Motion trail style behind characters."
  },
  {
    "name": "confetti",
    "type": "number",
    "default": 0,
    "min": 0,
    "max": 1,
    "unit": "density",
    "doc": "Ambient confetti density, 0 off to 1 everywhere."
  },
  {
    "name": "music_tempo_mult",
    "type": "number",
    "default": 1,
    "min": 0.5,
    "max": 2,
    "unit": "x",
    "doc": "Music tempo multiplier."
  }
];

export const PRESETS = [
  {
    "id": "low_gravity",
    "name": "Low Gravity",
    "icon": "feather",
    "description": "Everything floats a little. Jump high and drift down like a dandelion seed!",
    "category": "physics",
    "tags": [
      "floaty",
      "jump",
      "easy",
      "classic"
    ],
    "ops": [
      {
        "path": "gravity",
        "op": "mul",
        "value": 0.4
      },
      {
        "path": "jump_power",
        "op": "mul",
        "value": 1.1
      }
    ],
    "visual": {
      "dust_float": true
    },
    "conflicts": [
      "heavy_boots",
      "moon_boots"
    ],
    "weight": 5
  },
  {
    "id": "tiny_giants",
    "name": "Tiny Giants",
    "icon": "mini_giant",
    "description": "You shrink to mouse size while the critters grow huge. Sneak around the big folks!",
    "category": "scale",
    "tags": [
      "scale",
      "funny",
      "critters"
    ],
    "ops": [
      {
        "path": "player_scale",
        "op": "mul",
        "value": 0.5
      },
      {
        "path": "critter_scale",
        "op": "mul",
        "value": 2.2
      }
    ],
    "visual": {
      "camera_dist_mult": 0.8
    },
    "conflicts": [
      "giant_critters"
    ],
    "weight": 4
  },
  {
    "id": "hyper_bounce",
    "name": "Hyper Bounce",
    "icon": "spring",
    "description": "Boing! Everything is extra springy, and jumps pop a little higher.",
    "category": "physics",
    "tags": [
      "bouncy",
      "chaos",
      "jump"
    ],
    "ops": [
      {
        "path": "bounce",
        "op": "mul",
        "value": 2.2
      },
      {
        "path": "jump_power",
        "op": "mul",
        "value": 1.15
      }
    ],
    "visual": {
      "squash_stretch_mult": 1.6
    },
    "conflicts": [
      "bouncy_floor"
    ],
    "weight": 5
  },
  {
    "id": "disco_lighting",
    "name": "Disco Lighting",
    "icon": "disco_ball",
    "description": "Colorful party lights spin around the arena and the music picks up the beat.",
    "category": "visual",
    "tags": [
      "party",
      "lights",
      "music"
    ],
    "ops": [
      {
        "path": "light_mode",
        "op": "set",
        "value": "disco"
      },
      {
        "path": "music_tempo_mult",
        "op": "mul",
        "value": 1.1
      },
      {
        "path": "confetti",
        "op": "max",
        "value": 0.2
      }
    ],
    "visual": {
      "light_color": "#ff4fd8",
      "light_cycle_hz": 0.6,
      "saturation_mult": 1.25,
      "bloom": 0.35
    },
    "conflicts": [
      "night_mode"
    ],
    "weight": 4
  },
  {
    "id": "mirror_arena",
    "name": "Mirror Arena",
    "icon": "mirror",
    "description": "The whole world is flipped left to right. Left is right and right is left, but only on screen!",
    "category": "rules",
    "tags": [
      "mirror",
      "puzzle",
      "brain"
    ],
    "ops": [
      {
        "path": "mirror_x",
        "op": "toggle",
        "value": true
      }
    ],
    "visual": {
      "mirror_camera": true
    },
    "conflicts": [
      "reverse_controls_lite"
    ],
    "weight": 3
  },
  {
    "id": "big_head_mode",
    "name": "Big Head Mode",
    "icon": "big_head",
    "description": "Heads get gigantic and silly. Everyone looks like a bobblehead!",
    "category": "scale",
    "tags": [
      "head",
      "funny",
      "scale"
    ],
    "ops": [
      {
        "path": "head_scale",
        "op": "mul",
        "value": 2.5
      },
      {
        "path": "move_speed",
        "op": "mul",
        "value": 0.95
      }
    ],
    "visual": {
      "head_bobble": 0.5
    },
    "conflicts": [],
    "weight": 5
  },
  {
    "id": "moon_boots",
    "name": "Moon Boots",
    "icon": "moon",
    "description": "Springy space boots! Light gravity and super jumps, like walking on the moon.",
    "category": "physics",
    "tags": [
      "space",
      "jump",
      "floaty"
    ],
    "ops": [
      {
        "path": "gravity",
        "op": "mul",
        "value": 0.75
      },
      {
        "path": "jump_power",
        "op": "mul",
        "value": 1.5
      }
    ],
    "visual": {
      "dust_float": true,
      "sky_tint_hint": "#0f172a"
    },
    "conflicts": [
      "heavy_boots",
      "low_gravity"
    ],
    "weight": 4
  },
  {
    "id": "turbo_time",
    "name": "Turbo Time",
    "icon": "rocket",
    "description": "The whole game runs faster, and the music zooms along with it!",
    "category": "physics",
    "tags": [
      "fast",
      "speed",
      "music"
    ],
    "ops": [
      {
        "path": "time_scale",
        "op": "mul",
        "value": 1.4
      },
      {
        "path": "music_tempo_mult",
        "op": "mul",
        "value": 1.3
      },
      {
        "path": "move_speed",
        "op": "mul",
        "value": 1.15
      }
    ],
    "visual": {
      "speed_lines": 0.6
    },
    "conflicts": [
      "slow_mo_party",
      "speedrun_clock"
    ],
    "weight": 4
  },
  {
    "id": "slow_mo_party",
    "name": "Slow-Mo Party",
    "icon": "snail",
    "description": "Time goes slow and dreamy with sparkly confetti. Perfect for tricky jumps.",
    "category": "physics",
    "tags": [
      "slow",
      "chill",
      "easy"
    ],
    "ops": [
      {
        "path": "time_scale",
        "op": "mul",
        "value": 0.6
      },
      {
        "path": "music_tempo_mult",
        "op": "mul",
        "value": 0.8
      },
      {
        "path": "confetti",
        "op": "max",
        "value": 0.4
      }
    ],
    "visual": {
      "saturation_mult": 1.1,
      "bloom": 0.2
    },
    "conflicts": [
      "chipmunk_tempo",
      "speedrun_clock",
      "turbo_time"
    ],
    "weight": 4
  },
  {
    "id": "giant_critters",
    "name": "Giant Critters",
    "icon": "big_critter",
    "description": "Every critter is enormous! Friendly giants are everywhere.",
    "category": "scale",
    "tags": [
      "critters",
      "scale",
      "funny"
    ],
    "ops": [
      {
        "path": "critter_scale",
        "op": "mul",
        "value": 2.5
      }
    ],
    "visual": {
      "camera_dist_mult": 1.15
    },
    "conflicts": [
      "tiny_giants"
    ],
    "weight": 4
  },
  {
    "id": "bouncy_floor",
    "name": "Bouncy Floor",
    "icon": "trampoline",
    "description": "The ground is a trampoline and a bit slippery. Every landing launches you again.",
    "category": "physics",
    "tags": [
      "bouncy",
      "floor",
      "slippery"
    ],
    "ops": [
      {
        "path": "bounce",
        "op": "mul",
        "value": 1.8
      },
      {
        "path": "friction",
        "op": "mul",
        "value": 0.8
      }
    ],
    "visual": {
      "floor_wobble": 0.3
    },
    "conflicts": [
      "hyper_bounce"
    ],
    "weight": 3
  },
  {
    "id": "rubber_walls",
    "name": "Rubber Walls",
    "icon": "rubber_wall",
    "description": "Walls and bumpers are super bouncy. Ricochets for everyone!",
    "category": "physics",
    "tags": [
      "walls",
      "ricochet",
      "chaos"
    ],
    "ops": [
      {
        "path": "wall_bounce",
        "op": "max",
        "value": 1.5
      },
      {
        "path": "wall_bounce",
        "op": "mul",
        "value": 1.3
      }
    ],
    "visual": {
      "wall_jiggle": 0.5
    },
    "conflicts": [],
    "weight": 3
  },
  {
    "id": "double_coins",
    "name": "Double Coins",
    "icon": "coin",
    "description": "Every coin is worth twice as much. Time to get rich!",
    "category": "rules",
    "tags": [
      "score",
      "coins",
      "reward"
    ],
    "ops": [
      {
        "path": "coin_value",
        "op": "mul",
        "value": 2
      },
      {
        "path": "confetti",
        "op": "max",
        "value": 0.15
      }
    ],
    "visual": {
      "coin_glow": 0.6
    },
    "conflicts": [],
    "weight": 5
  },
  {
    "id": "ghost_trails",
    "name": "Ghost Trails",
    "icon": "ghost",
    "description": "Friendly ghost copies follow everyone, fading out behind them.",
    "category": "visual",
    "tags": [
      "trail",
      "spooky",
      "cute"
    ],
    "ops": [
      {
        "path": "trail",
        "op": "set",
        "value": "ghost"
      }
    ],
    "visual": {
      "trail_alpha": 0.5,
      "trail_length": 12
    },
    "conflicts": [],
    "weight": 3
  },
  {
    "id": "rainbow_sky",
    "name": "Rainbow Sky",
    "icon": "rainbow",
    "description": "The sky blushes pink and slowly cycles through every color of the rainbow.",
    "category": "visual",
    "tags": [
      "sky",
      "colorful",
      "calm"
    ],
    "ops": [
      {
        "path": "sky_tint",
        "op": "set",
        "value": "#ff7ad9"
      }
    ],
    "visual": {
      "sky_gradient": "rainbow",
      "hue_cycle_speed": 0.15,
      "saturation_mult": 1.2
    },
    "conflicts": [
      "night_mode"
    ],
    "weight": 4
  },
  {
    "id": "chipmunk_tempo",
    "name": "Chipmunk Tempo",
    "icon": "chipmunk",
    "description": "The music goes squeaky fast! Dance as quickly as the beat.",
    "category": "audio",
    "tags": [
      "music",
      "fast",
      "silly"
    ],
    "ops": [
      {
        "path": "music_tempo_mult",
        "op": "mul",
        "value": 1.5
      }
    ],
    "visual": {
      "music_pitch_mult": 1.3
    },
    "conflicts": [
      "slow_mo_party"
    ],
    "weight": 3
  },
  {
    "id": "speedrun_clock",
    "name": "Speedrun Clock",
    "icon": "stopwatch",
    "description": "Less time on the clock, more speed in your feet, and bigger score for coins!",
    "category": "rules",
    "tags": [
      "timer",
      "fast",
      "challenge"
    ],
    "ops": [
      {
        "path": "round_time_mult",
        "op": "mul",
        "value": 0.6
      },
      {
        "path": "move_speed",
        "op": "mul",
        "value": 1.2
      },
      {
        "path": "coin_value",
        "op": "mul",
        "value": 1.5
      }
    ],
    "visual": {
      "show_big_timer": true
    },
    "conflicts": [
      "slow_mo_party",
      "turbo_time"
    ],
    "weight": 3
  },
  {
    "id": "glass_cannon",
    "name": "Glass Cannon",
    "icon": "cannon",
    "description": "You are small and zippy but hit extra hard. Make every bonk count!",
    "category": "rules",
    "tags": [
      "power",
      "small",
      "challenge"
    ],
    "ops": [
      {
        "path": "damage_mult",
        "op": "mul",
        "value": 2.5
      },
      {
        "path": "move_speed",
        "op": "mul",
        "value": 1.25
      },
      {
        "path": "player_scale",
        "op": "mul",
        "value": 0.85
      }
    ],
    "visual": {
      "hit_flash_mult": 1.5
    },
    "conflicts": [],
    "weight": 3
  },
  {
    "id": "tiny_arena",
    "name": "Tiny Arena",
    "icon": "small_box",
    "description": "The playfield shrinks so everyone is squished together. Bumper-car energy!",
    "category": "scale",
    "tags": [
      "arena",
      "close",
      "chaos"
    ],
    "ops": [
      {
        "path": "arena_scale",
        "op": "mul",
        "value": 0.6
      }
    ],
    "visual": {
      "camera_dist_mult": 0.85
    },
    "conflicts": [
      "big_arena"
    ],
    "weight": 3
  },
  {
    "id": "big_arena",
    "name": "Big Arena",
    "icon": "big_box",
    "description": "The playfield grows wide with lots of room to run, roam and explore.",
    "category": "scale",
    "tags": [
      "arena",
      "roomy",
      "explore"
    ],
    "ops": [
      {
        "path": "arena_scale",
        "op": "mul",
        "value": 1.6
      }
    ],
    "visual": {
      "camera_dist_mult": 1.25
    },
    "conflicts": [
      "tiny_arena"
    ],
    "weight": 3
  },
  {
    "id": "reverse_controls_lite",
    "name": "Reverse Lite",
    "icon": "swap_arrows",
    "description": "Every so often the controls swap for a short moment. A little flash warns you first!",
    "category": "rules",
    "tags": [
      "controls",
      "silly",
      "brain"
    ],
    "ops": [
      {
        "path": "control_flip_pulse_ms",
        "op": "max",
        "value": 700
      },
      {
        "path": "control_flip_gap_s",
        "op": "set",
        "value": 10
      }
    ],
    "visual": {
      "warn_flash": true,
      "warn_ms": 600
    },
    "conflicts": [
      "mirror_arena"
    ],
    "weight": 2
  },
  {
    "id": "confetti_everything",
    "name": "Confetti Everything",
    "icon": "confetti",
    "description": "Confetti pops on every jump, coin and landing. Every moment is a party!",
    "category": "visual",
    "tags": [
      "party",
      "particles",
      "celebrate"
    ],
    "ops": [
      {
        "path": "confetti",
        "op": "set",
        "value": 1
      }
    ],
    "visual": {
      "confetti_on_jump": true,
      "confetti_on_coin": true,
      "confetti_on_land": true
    },
    "conflicts": [],
    "weight": 4
  },
  {
    "id": "night_mode",
    "name": "Night Mode",
    "icon": "crescent",
    "description": "Lights out! A cozy dark world lit by glowing stars and lantern light.",
    "category": "visual",
    "tags": [
      "dark",
      "cozy",
      "lights"
    ],
    "ops": [
      {
        "path": "light_mode",
        "op": "set",
        "value": "night"
      },
      {
        "path": "sky_tint",
        "op": "set",
        "value": "#1e1b4b"
      }
    ],
    "visual": {
      "light_color": "#a5b4fc",
      "fog_density": 0.35,
      "lantern_glow": true,
      "fov_mult": 0.95
    },
    "conflicts": [
      "disco_lighting",
      "rainbow_sky"
    ],
    "weight": 3
  },
  {
    "id": "heavy_boots",
    "name": "Heavy Boots",
    "icon": "anvil",
    "description": "Stompy iron boots! Gravity pulls hard and every landing shakes the ground.",
    "category": "physics",
    "tags": [
      "heavy",
      "stomp",
      "challenge"
    ],
    "ops": [
      {
        "path": "gravity",
        "op": "mul",
        "value": 1.6
      },
      {
        "path": "jump_power",
        "op": "mul",
        "value": 0.9
      },
      {
        "path": "move_speed",
        "op": "mul",
        "value": 0.9
      },
      {
        "path": "friction",
        "op": "mul",
        "value": 1.1
      }
    ],
    "visual": {
      "shake_on_land": 0.4
    },
    "conflicts": [
      "low_gravity",
      "moon_boots"
    ],
    "weight": 3
  }
];

// ---------------------------------------------------------------------------
// Helpers (zero imports, no DOM, no Node APIs)
// ---------------------------------------------------------------------------

export const REMIX_VERSION = 1;
export const MAX_PRESETS_PER_REMIX = 8;
export const MAX_HASH_CHARS = 1024;
export const MAX_INPUT_CHARS = 4096;
export const PRESET_IDS = PRESETS.map((p) => p.id);

const PRESET_INDEX = Object.create(null);
for (let i = 0; i < PRESETS.length; i++) PRESET_INDEX[PRESETS[i].id] = i;
const VOCAB_INDEX = Object.create(null);
for (let i = 0; i < VOCABULARY.length; i++) VOCAB_INDEX[VOCABULARY[i].name] = i;

function isBadKey(k) {
  return k === '__proto__' || k === 'constructor' || k === 'prototype';
}
function hasOwn(o, k) {
  return Object.prototype.hasOwnProperty.call(o, k);
}
function isPlainObject(v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}
function isFiniteNumber(v) {
  return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity;
}

function deepClone(v, depth) {
  const d = depth || 0;
  if (d > 32) throw new RangeError('remix: params nested too deeply');
  if (Array.isArray(v)) {
    const out = new Array(v.length);
    for (let i = 0; i < v.length; i++) out[i] = deepClone(v[i], d + 1);
    return out;
  }
  if (isPlainObject(v)) {
    const out = {};
    const keys = Object.keys(v);
    for (let i = 0; i < keys.length; i++) {
      if (isBadKey(keys[i])) continue;
      out[keys[i]] = deepClone(v[keys[i]], d + 1);
    }
    return out;
  }
  return v;
}

function deepFreeze(v) {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v);
    const keys = Object.keys(v);
    for (let i = 0; i < keys.length; i++) deepFreeze(v[keys[i]]);
  }
  return v;
}
deepFreeze(VOCABULARY);
deepFreeze(PRESETS);
deepFreeze(PRESET_IDS);

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function round6(n) {
  return Math.round(n * 1e6) / 1e6;
}

function clampNumber(n, spec) {
  let x = n;
  if (spec && typeof spec.min === 'number' && x < spec.min) x = spec.min;
  if (spec && typeof spec.max === 'number' && x > spec.max) x = spec.max;
  return x;
}

/** True when `value` is acceptable for the vocabulary entry (no clamping). */
function valueFits(spec, value) {
  if (spec.type === 'number') return isFiniteNumber(value) && value >= spec.min && value <= spec.max;
  if (spec.type === 'bool') return typeof value === 'boolean';
  if (spec.type === 'enum') return typeof value === 'string' && spec.values.indexOf(value) >= 0;
  if (spec.type === 'color') return typeof value === 'string' && (value === '' || HEX_COLOR.test(value));
  return false;
}

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32 style, written from scratch)
// ---------------------------------------------------------------------------

function normalizeSeed(seed) {
  let n = typeof seed === 'number' && isFiniteNumber(seed) ? Math.floor(seed) : 0;
  n = n % 4294967296;
  if (n < 0) n += 4294967296;
  return n >>> 0;
}

function makeRng(seed) {
  let a = normalizeSeed(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Catalog access
// ---------------------------------------------------------------------------

export function listPresets() {
  return PRESETS.map((p) => deepClone(p));
}

export function getPreset(id) {
  if (typeof id !== 'string' || !hasOwn(PRESET_INDEX, id)) return null;
  return deepClone(PRESETS[PRESET_INDEX[id]]);
}

export function getVocabulary() {
  return VOCABULARY.map((v) => deepClone(v));
}

// ---------------------------------------------------------------------------
// Resolve + apply
// ---------------------------------------------------------------------------

function toIdList(presetId) {
  if (presetId === undefined || presetId === null) return [];
  if (Array.isArray(presetId)) return presetId.slice();
  return [presetId];
}

/**
 * Deterministic conflict resolution. Ids are walked in the order given; the
 * first id of a conflicting pair wins and the later one is dropped.
 * Duplicates are ignored. Unknown ids are reported, never applied.
 */
export function resolveRemix(presetIds) {
  const list = toIdList(presetIds);
  const applied = [];
  const dropped = [];
  const unknown = [];
  const seen = Object.create(null);
  for (let i = 0; i < list.length; i++) {
    const id = list[i];
    if (typeof id !== 'string' || !hasOwn(PRESET_INDEX, id)) {
      unknown.push(String(id));
      continue;
    }
    if (seen[id]) continue;
    seen[id] = true;
    const preset = PRESETS[PRESET_INDEX[id]];
    let clash = null;
    for (let j = 0; j < applied.length; j++) {
      const other = PRESETS[PRESET_INDEX[applied[j]]];
      if (preset.conflicts.indexOf(applied[j]) >= 0 || other.conflicts.indexOf(id) >= 0) {
        clash = applied[j];
        break;
      }
    }
    if (clash !== null) dropped.push({ id, reason: 'conflict', with: clash });
    else applied.push(id);
  }
  const visual = {};
  for (let i = 0; i < applied.length; i++) {
    const hints = PRESETS[PRESET_INDEX[applied[i]]].visual;
    const keys = Object.keys(hints);
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const val = hints[key];
      const isMult = key.length > 5 && key.slice(-5) === '_mult';
      if (isMult && typeof val === 'number' && typeof visual[key] === 'number') visual[key] = round6(visual[key] * val);
      else visual[key] = val;
    }
  }
  return { applied, dropped, unknown, visual };
}

function getPath(obj, parts) {
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    if (cur === null || typeof cur !== 'object' || !hasOwn(cur, parts[i])) return undefined;
    cur = cur[parts[i]];
  }
  return cur;
}

function setPath(obj, parts, value) {
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (!hasOwn(cur, k) || cur[k] === null || typeof cur[k] !== 'object' || Array.isArray(cur[k])) cur[k] = {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = value;
}

function splitPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 96) return null;
  const parts = path.split('.');
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].length === 0 || isBadKey(parts[i])) return null;
  }
  return parts;
}

function applyOp(target, op, warnings, source) {
  const parts = splitPath(op.path);
  if (!parts) {
    warnings.push(source + ': bad path ' + String(op.path));
    return;
  }
  const spec = parts.length === 1 && hasOwn(VOCAB_INDEX, parts[0]) ? VOCABULARY[VOCAB_INDEX[parts[0]]] : null;
  let cur = getPath(target, parts);
  const kind = op.op;
  const val = op.value;

  if (kind === 'toggle') {
    const base = typeof cur === 'boolean' ? cur : spec && spec.type === 'bool' ? spec.default : !!cur;
    setPath(target, parts, !base);
    return;
  }

  if (kind === 'set') {
    if (spec) {
      if (spec.type === 'number') {
        if (!isFiniteNumber(val)) return void warnings.push(source + ': ' + op.path + ' set needs a finite number');
        setPath(target, parts, clampNumber(val, spec));
      } else if (!valueFits(spec, val)) {
        return void warnings.push(source + ': ' + op.path + ' set value not allowed');
      } else {
        setPath(target, parts, val);
      }
    } else {
      if (typeof val === 'number' && !isFiniteNumber(val)) return void warnings.push(source + ': non-finite value');
      setPath(target, parts, deepClone(val));
    }
    return;
  }

  if (kind === 'mul' || kind === 'add' || kind === 'min' || kind === 'max') {
    if (!isFiniteNumber(val)) return void warnings.push(source + ': ' + op.path + ' ' + kind + ' needs a finite number');
    if (spec && spec.type !== 'number') return void warnings.push(source + ': ' + op.path + ' is not numeric');
    if (cur !== undefined && !isFiniteNumber(cur)) {
      if (spec) cur = undefined; // damaged base value -> fall back to the default
      else return void warnings.push(source + ': ' + op.path + ' base is not numeric');
    }
    let base = cur;
    if (base === undefined) base = spec ? spec.default : kind === 'mul' ? 1 : kind === 'add' ? 0 : val;
    let out;
    if (kind === 'mul') out = base * val;
    else if (kind === 'add') out = base + val;
    else if (kind === 'min') out = Math.min(base, val);
    else out = Math.max(base, val);
    if (!isFiniteNumber(out)) return void warnings.push(source + ': ' + op.path + ' result not finite');
    if (spec) out = clampNumber(out, spec);
    setPath(target, parts, round6(out));
    return;
  }
  warnings.push(source + ': unknown op ' + String(kind));
}

function applyOverrides(target, overrides, warnings) {
  if (!isPlainObject(overrides)) return;
  const keys = Object.keys(overrides);
  for (let i = 0; i < keys.length; i++) {
    applyOp(target, { path: keys[i], op: 'set', value: overrides[keys[i]] }, warnings, 'override');
  }
}

/**
 * Pure: returns a NEW params object, never mutates `params` or any preset.
 * presetId: one id or an array of ids (conflicts resolved, first wins).
 * opts: { overrides?: {path: value}, withVisual?: bool, report?: bool, strict?: bool }
 * With opts.report the return value is { params, applied, dropped, unknown, warnings, visual }.
 */
export function applyRemixMutators(params, presetId, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const base = isPlainObject(params) ? deepClone(params) : {};
  const resolved = resolveRemix(presetId);
  if (o.strict && resolved.unknown.length) {
    throw new RangeError('remix: unknown preset id(s): ' + resolved.unknown.join(', '));
  }
  const warnings = [];
  for (let i = 0; i < resolved.applied.length; i++) {
    const preset = PRESETS[PRESET_INDEX[resolved.applied[i]]];
    for (let k = 0; k < preset.ops.length; k++) applyOp(base, preset.ops[k], warnings, preset.id);
  }
  applyOverrides(base, o.overrides, warnings);
  if (o.withVisual) base.visual = Object.assign({}, isPlainObject(base.visual) ? base.visual : {}, resolved.visual);
  if (o.report) {
    return {
      params: base,
      applied: resolved.applied,
      dropped: resolved.dropped,
      unknown: resolved.unknown,
      warnings,
      visual: deepClone(resolved.visual),
    };
  }
  return base;
}

/** Convenience: apply a full remix state ({ presets, seed?, params? }). */
export function applyRemixState(params, state, opts) {
  const v = validateRemixState(state);
  if (!v.ok) throw new RangeError('remix: ' + v.error);
  const merged = Object.assign({}, opts && typeof opts === 'object' ? opts : {});
  merged.overrides = Object.assign({}, v.state.params || {}, merged.overrides || {});
  return applyRemixMutators(params, v.state.presets, merged);
}

// ---------------------------------------------------------------------------
// State validation
// ---------------------------------------------------------------------------

/**
 * Strict validation. Returns { ok:true, state } with a freshly built, normalized
 * state, or { ok:false, error }. Unknown ids / keys / bad values are rejected.
 */
export function validateRemixState(state) {
  if (!isPlainObject(state)) return { ok: false, error: 'state must be an object' };
  const keys = Object.keys(state);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (k !== 'v' && k !== 'presets' && k !== 'seed' && k !== 'params') return { ok: false, error: 'unknown state key: ' + k.slice(0, 24) };
  }
  if (state.v !== REMIX_VERSION) return { ok: false, error: 'unsupported version' };
  if (!Array.isArray(state.presets)) return { ok: false, error: 'presets must be an array' };
  if (state.presets.length > MAX_PRESETS_PER_REMIX) return { ok: false, error: 'too many presets' };
  const ids = [];
  const seen = Object.create(null);
  for (let i = 0; i < state.presets.length; i++) {
    const id = state.presets[i];
    if (typeof id !== 'string' || !hasOwn(PRESET_INDEX, id)) return { ok: false, error: 'unknown preset id' };
    if (seen[id]) return { ok: false, error: 'duplicate preset id' };
    seen[id] = true;
    ids.push(id);
  }
  const out = { v: REMIX_VERSION, presets: ids };
  if (state.seed !== undefined) {
    const s = state.seed;
    if (typeof s !== 'number' || !isFiniteNumber(s) || Math.floor(s) !== s || s < 0 || s > 4294967295) {
      return { ok: false, error: 'seed must be an integer 0..4294967295' };
    }
    out.seed = s;
  }
  if (state.params !== undefined) {
    if (!isPlainObject(state.params)) return { ok: false, error: 'params must be an object' };
    const pk = Object.keys(state.params);
    const clean = {};
    for (let i = 0; i < VOCABULARY.length; i++) {
      const spec = VOCABULARY[i];
      if (hasOwn(state.params, spec.name)) {
        const val = state.params[spec.name];
        if (!valueFits(spec, val)) return { ok: false, error: 'bad value for ' + spec.name };
        clean[spec.name] = val;
      }
    }
    for (let i = 0; i < pk.length; i++) {
      if (!hasOwn(VOCAB_INDEX, pk[i])) return { ok: false, error: 'unknown param: ' + pk[i].slice(0, 32) };
    }
    if (Object.keys(clean).length) out.params = clean;
  }
  return { ok: true, state: out };
}

// ---------------------------------------------------------------------------
// base64url (pure JS, ASCII payloads only)
// ---------------------------------------------------------------------------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_REV = (function () {
  const t = {};
  for (let i = 0; i < B64.length; i++) t[B64.charAt(i)] = i;
  return t;
})();

/** Encode an ASCII string (char codes 0..127) to unpadded base64url. */
export function base64urlEncodeAscii(str) {
  let out = '';
  const n = str.length;
  for (let i = 0; i < n; i += 3) {
    const b0 = str.charCodeAt(i);
    const has1 = i + 1 < n;
    const has2 = i + 2 < n;
    const b1 = has1 ? str.charCodeAt(i + 1) : 0;
    const b2 = has2 ? str.charCodeAt(i + 2) : 0;
    if (b0 > 127 || b1 > 127 || b2 > 127) throw new RangeError('remix: payload must be ASCII');
    out += B64.charAt(b0 >> 2);
    out += B64.charAt(((b0 & 3) << 4) | (b1 >> 4));
    if (has1) out += B64.charAt(((b1 & 15) << 2) | (b2 >> 6));
    if (has2) out += B64.charAt(b2 & 63);
  }
  return out;
}

/** Decode unpadded base64url to an ASCII string, or null when invalid / non-canonical / non-ASCII. */
export function base64urlDecodeAscii(text) {
  if (typeof text !== 'string' || text.length === 0 || text.length % 4 === 1) return null;
  let out = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c0 = B64_REV[text.charAt(i)];
    const c1 = B64_REV[text.charAt(i + 1)];
    if (c0 === undefined || c1 === undefined) return null;
    const hasC2 = i + 2 < n;
    const hasC3 = i + 3 < n;
    const c2 = hasC2 ? B64_REV[text.charAt(i + 2)] : 0;
    const c3 = hasC3 ? B64_REV[text.charAt(i + 3)] : 0;
    if (c2 === undefined || c3 === undefined) return null;
    const b0 = (c0 << 2) | (c1 >> 4);
    const b1 = ((c1 & 15) << 4) | (c2 >> 2);
    const b2 = ((c2 & 3) << 6) | c3;
    if (b0 > 127) return null;
    out += String.fromCharCode(b0);
    if (hasC2) {
      if (b1 > 127) return null;
      out += String.fromCharCode(b1);
    }
    if (hasC3) {
      if (b2 > 127) return null;
      out += String.fromCharCode(b2);
    }
    i += 4;
  }
  if (base64urlEncodeAscii(out) !== text) return null; // reject non-canonical trailing bits
  return out;
}

// ---------------------------------------------------------------------------
// URL hash:  #r=<base64url of compact JSON {"v":1,"p":[ids],"s":seed,"o":{overrides}}>
// ---------------------------------------------------------------------------

function buildPayload(state) {
  let json = '{"v":1,"p":' + JSON.stringify(state.presets);
  if (state.seed !== undefined) json += ',"s":' + String(state.seed);
  if (state.params) {
    const parts = [];
    for (let i = 0; i < VOCABULARY.length; i++) {
      const name = VOCABULARY[i].name;
      if (hasOwn(state.params, name)) parts.push(JSON.stringify(name) + ':' + JSON.stringify(state.params[name]));
    }
    json += ',"o":{' + parts.join(',') + '}';
  }
  return json + '}';
}

/** Encode a state to '#r=<token>'. Throws RangeError on an invalid state. */
export function encodeRemixHash(state) {
  const v = validateRemixState(state);
  if (!v.ok) throw new RangeError('remix: ' + v.error);
  const token = base64urlEncodeAscii(buildPayload(v.state));
  if (token.length + 3 > MAX_HASH_CHARS) throw new RangeError('remix: encoded state too long');
  return '#r=' + token;
}

function findFragmentToken(input) {
  const hashAt = input.indexOf('#');
  const frag = hashAt >= 0 ? input.slice(hashAt + 1) : input;
  const pairs = frag.split('&');
  const rest = [];
  let token = null;
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    if (p.length >= 2 && p.charAt(0) === 'r' && p.charAt(1) === '=' && token === null) token = p.slice(2);
    else if (p.length) rest.push(p);
  }
  return { token, rest };
}

/**
 * Accepts '#r=...', 'r=...', or any string with a '#...r=...' fragment.
 * Never throws. Returns { ok:true, state } or { ok:false, error }.
 */
export function decodeRemixHash(hashOrUrlFragment) {
  if (typeof hashOrUrlFragment !== 'string') return { ok: false, error: 'input must be a string' };
  if (hashOrUrlFragment.length > MAX_INPUT_CHARS) return { ok: false, error: 'input too long' };
  const found = findFragmentToken(hashOrUrlFragment);
  if (found.token === null) return { ok: false, error: 'no r= parameter' };
  if (found.token.length === 0 || found.token.length + 3 > MAX_HASH_CHARS) return { ok: false, error: 'bad token length' };
  const json = base64urlDecodeAscii(found.token);
  if (json === null) return { ok: false, error: 'token is not canonical base64url' };
  let raw;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return { ok: false, error: 'payload is not valid JSON' };
  }
  if (!isPlainObject(raw)) return { ok: false, error: 'payload must be an object' };
  const keys = Object.keys(raw);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] !== 'v' && keys[i] !== 'p' && keys[i] !== 's' && keys[i] !== 'o') return { ok: false, error: 'unknown payload key' };
  }
  const candidate = { v: raw.v, presets: raw.p };
  if (hasOwn(raw, 's')) candidate.seed = raw.s;
  if (hasOwn(raw, 'o')) candidate.params = raw.o;
  const v = validateRemixState(candidate);
  if (!v.ok) return v;
  // canonical form check: the token must be exactly what our encoder emits
  if (base64urlEncodeAscii(buildPayload(v.state)) !== found.token) return { ok: false, error: 'non-canonical payload' };
  return { ok: true, state: v.state };
}

function readHashString(locationLike) {
  if (!locationLike || typeof locationLike !== 'object') return '';
  if (typeof locationLike.hash === 'string') return locationLike.hash;
  if (typeof locationLike.href === 'string') {
    const at = locationLike.href.indexOf('#');
    return at >= 0 ? locationLike.href.slice(at) : '';
  }
  return '';
}

/** Read a remix from window.location (or any object with .hash / .href). */
export function readRemixFromLocation(locationLike) {
  const h = readHashString(locationLike);
  if (!h) return { ok: false, error: 'no r= parameter' };
  return decodeRemixHash(h);
}

/**
 * Write a remix into locationLike.hash, keeping other fragment parameters.
 * An empty state (no presets, seed or params) removes r=. Never throws.
 * Returns { ok:true, hash } or { ok:false, error }.
 */
export function writeRemixToLocation(state, locationLike) {
  if (!locationLike || typeof locationLike !== 'object') return { ok: false, error: 'location required' };
  const v = validateRemixState(state);
  if (!v.ok) return v;
  const current = readHashString(locationLike);
  const found = findFragmentToken(current);
  const empty = v.state.presets.length === 0 && v.state.seed === undefined && !v.state.params;
  const pairs = found.rest.slice();
  if (!empty) {
    let enc;
    try {
      enc = encodeRemixHash(v.state);
    } catch (e) {
      return { ok: false, error: String(e && e.message ? e.message : e) };
    }
    pairs.push(enc.slice(1));
  }
  const hash = pairs.length ? '#' + pairs.join('&') : '';
  locationLike.hash = hash;
  return { ok: true, hash };
}

// ---------------------------------------------------------------------------
// Random remix + description
// ---------------------------------------------------------------------------

/** Deterministic: same (seed, count) always yields the same state. Conflict-free. */
export function randomRemix(seed, count) {
  const s = normalizeSeed(seed);
  let want = typeof count === 'number' && isFiniteNumber(count) ? Math.floor(count) : 2;
  if (want < 1) want = 1;
  if (want > 4) want = 4;
  const rng = makeRng(s);
  const chosen = [];
  while (chosen.length < want) {
    const pool = [];
    let total = 0;
    for (let i = 0; i < PRESETS.length; i++) {
      const p = PRESETS[i];
      if (chosen.indexOf(p.id) >= 0) continue;
      let clash = false;
      for (let j = 0; j < chosen.length; j++) {
        if (p.conflicts.indexOf(chosen[j]) >= 0 || PRESETS[PRESET_INDEX[chosen[j]]].conflicts.indexOf(p.id) >= 0) clash = true;
      }
      if (clash) continue;
      pool.push(p);
      total += p.weight;
    }
    if (!pool.length) break;
    let roll = rng() * total;
    let pick = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].weight;
      if (roll < 0) {
        pick = pool[i];
        break;
      }
    }
    chosen.push(pick.id);
  }
  return { v: REMIX_VERSION, presets: chosen, seed: s };
}

/** Human readable summary of a state. Returns { ok, title, names, lines, dropped, text }. */
export function describeRemix(state) {
  const v = validateRemixState(state);
  if (!v.ok) return { ok: false, error: v.error };
  const resolved = resolveRemix(v.state.presets);
  const names = [];
  const lines = [];
  for (let i = 0; i < resolved.applied.length; i++) {
    const p = PRESETS[PRESET_INDEX[resolved.applied[i]]];
    names.push(p.name);
    lines.push(p.name + ': ' + p.description);
  }
  const dropped = resolved.dropped.map((d) => ({
    id: d.id,
    with: d.with,
    note: PRESETS[PRESET_INDEX[d.id]].name + ' skipped (clashes with ' + PRESETS[PRESET_INDEX[d.with]].name + ')',
  }));
  const title = names.length ? names.join(' + ') : 'Classic (no remix)';
  let text = title;
  for (let i = 0; i < lines.length; i++) text += '\n- ' + lines[i];
  for (let i = 0; i < dropped.length; i++) text += '\n- ' + dropped[i].note;
  if (v.state.seed !== undefined) text += '\nSeed: ' + v.state.seed;
  return { ok: true, title, names, lines, dropped, text };
}
