# arcade_remix_presets

24 kid-safe gameplay mutators ("remixes") for any Wishsmith arcade kit, plus a tiny pure-JS engine that applies them and shares them as a URL fragment: `#r=<base64url>`.

Files:

- `remix_presets.json` - the catalog (schema `wishsmith.remix_presets/1`), including the param `vocabulary`.
- `remix_mutators.mjs` - zero imports, no DOM, no Node APIs; runs in browsers and node. It embeds the same 24 presets as `PRESETS` (the JSON and the module are generated from one source; ids and order match).

## How presets work

A kit exposes a flat `params` object. Every numeric remix param is a **multiplier relative to the kit's own native value** (1 = unchanged), so one preset works in every kit. A kit honors the params it understands and ignores the rest. A preset is a list of ops:

`{ path, op, value }` with `op` one of `mul`, `add`, `set`, `min`, `max`, `toggle`. Ops run in order and each result is clamped to the vocabulary range. A missing param starts from its vocabulary default. Unknown paths are created (dotted paths like `fx.glow` create nested objects).

`visual` is an optional bag of render hints (light color, fov multiplier, bloom...). Keys ending in `_mult` multiply across presets; other keys are last-wins.

### Presets

| id | name | category | ops | conflicts |
| --- | --- | --- | --- | --- |
| `low_gravity` | Low Gravity | physics | gravity mul 0.4; jump_power mul 1.1 | `heavy_boots`, `moon_boots` |
| `tiny_giants` | Tiny Giants | scale | player_scale mul 0.5; critter_scale mul 2.2 | `giant_critters` |
| `hyper_bounce` | Hyper Bounce | physics | bounce mul 2.2; jump_power mul 1.15 | `bouncy_floor` |
| `disco_lighting` | Disco Lighting | visual | light_mode set disco; music_tempo_mult mul 1.1; confetti max 0.2 | `night_mode` |
| `mirror_arena` | Mirror Arena | rules | toggle mirror_x | `reverse_controls_lite` |
| `big_head_mode` | Big Head Mode | scale | head_scale mul 2.5; move_speed mul 0.95 | - |
| `moon_boots` | Moon Boots | physics | gravity mul 0.75; jump_power mul 1.5 | `heavy_boots`, `low_gravity` |
| `turbo_time` | Turbo Time | physics | time_scale mul 1.4; music_tempo_mult mul 1.3; move_speed mul 1.15 | `slow_mo_party`, `speedrun_clock` |
| `slow_mo_party` | Slow-Mo Party | physics | time_scale mul 0.6; music_tempo_mult mul 0.8; confetti max 0.4 | `chipmunk_tempo`, `speedrun_clock`, `turbo_time` |
| `giant_critters` | Giant Critters | scale | critter_scale mul 2.5 | `tiny_giants` |
| `bouncy_floor` | Bouncy Floor | physics | bounce mul 1.8; friction mul 0.8 | `hyper_bounce` |
| `rubber_walls` | Rubber Walls | physics | wall_bounce max 1.5; wall_bounce mul 1.3 | - |
| `double_coins` | Double Coins | rules | coin_value mul 2; confetti max 0.15 | - |
| `ghost_trails` | Ghost Trails | visual | trail set ghost | - |
| `rainbow_sky` | Rainbow Sky | visual | sky_tint set #ff7ad9 | `night_mode` |
| `chipmunk_tempo` | Chipmunk Tempo | audio | music_tempo_mult mul 1.5 | `slow_mo_party` |
| `speedrun_clock` | Speedrun Clock | rules | round_time_mult mul 0.6; move_speed mul 1.2; coin_value mul 1.5 | `slow_mo_party`, `turbo_time` |
| `glass_cannon` | Glass Cannon | rules | damage_mult mul 2.5; move_speed mul 1.25; player_scale mul 0.85 | - |
| `tiny_arena` | Tiny Arena | scale | arena_scale mul 0.6 | `big_arena` |
| `big_arena` | Big Arena | scale | arena_scale mul 1.6 | `tiny_arena` |
| `reverse_controls_lite` | Reverse Lite | rules | control_flip_pulse_ms max 700; control_flip_gap_s set 10 | `mirror_arena` |
| `confetti_everything` | Confetti Everything | visual | confetti set 1 | - |
| `night_mode` | Night Mode | visual | light_mode set night; sky_tint set #1e1b4b | `disco_lighting`, `rainbow_sky` |
| `heavy_boots` | Heavy Boots | physics | gravity mul 1.6; jump_power mul 0.9; move_speed mul 0.9; friction mul 1.1 | `low_gravity`, `moon_boots` |

Conflicts are symmetric. When a remix lists clashing presets the first one listed wins and the later one is dropped (reported by `describeRemix` / `opts.report`).

### Param vocabulary

| name | type | default | range | meaning |
| --- | --- | --- | --- | --- |
| `gravity` | number | `1` | 0.1 .. 3 | Gravity multiplier relative to the kit native gravity. |
| `move_speed` | number | `1` | 0.25 .. 3 | Run / drive / swim speed multiplier. |
| `jump_power` | number | `1` | 0.3 .. 2.5 | Jump impulse multiplier. |
| `player_scale` | number | `1` | 0.3 .. 3 | Player model scale (hitbox follows). |
| `critter_scale` | number | `1` | 0.3 .. 4 | Critter / NPC / enemy model scale. |
| `head_scale` | number | `1` | 0.5 .. 4 | Head bone / head mesh scale only. |
| `world_scale` | number | `1` | 0.5 .. 2 | Whole scene scale (props and decor). |
| `bounce` | number | `1` | 0 .. 3 | Restitution of floors, pads and balls. |
| `wall_bounce` | number | `1` | 0 .. 3 | Restitution of walls and bumpers. |
| `friction` | number | `1` | 0 .. 2 | Ground friction multiplier (0 is icy). |
| `coin_value` | number | `1` | 0.5 .. 10 | Score multiplier for coins and pickups. |
| `damage_mult` | number | `1` | 0.25 .. 4 | Damage dealt by the player (stomps, shots, bonks). |
| `time_scale` | number | `1` | 0.25 .. 2 | Global simulation speed (dt multiplier). |
| `round_time_mult` | number | `1` | 0.25 .. 2 | Round / level timer length multiplier. |
| `arena_scale` | number | `1` | 0.4 .. 2.5 | Playfield size multiplier (walls move, characters do not). |
| `mirror_x` | bool | `false` | true/false | Mirror the world left to right (camera flip). |
| `control_flip_pulse_ms` | number | `0` | 0 .. 1200 | Length of each short reversed-controls pulse. 0 means off. Kid-safe cap 1200. |
| `control_flip_gap_s` | number | `12` | 4 .. 60 | Seconds between reversed-controls pulses. |
| `light_mode` | enum | `"normal"` | normal, disco, night, sunset, neon | Lighting rig preset. |
| `sky_tint` | color | `""` | #rrggbb or empty | Sky tint as #rrggbb, or empty string for the kit sky. |
| `trail` | enum | `"none"` | none, ghost, sparkle, rainbow | Motion trail style behind characters. |
| `confetti` | number | `0` | 0 .. 1 | Ambient confetti density, 0 off to 1 everywhere. |
| `music_tempo_mult` | number | `1` | 0.5 .. 2 | Music tempo multiplier. |

## API (`remix_mutators.mjs`)

| export | description |
| --- | --- |
| `applyRemixMutators(params, presetIdOrIds, opts?)` | Pure. Returns a NEW params object (inputs are never mutated). Unknown ids are ignored (or throw with `opts.strict`). `opts.overrides` applies `set` ops last; `opts.withVisual` adds a merged `visual` hints object; `opts.report` returns `{ params, applied, dropped, unknown, warnings, visual }`. |
| `applyRemixState(params, state, opts?)` | Applies `state.presets` then `state.params`. |
| `resolveRemix(ids)` | Deterministic conflict resolution: `{ applied, dropped, unknown, visual }`. |
| `listPresets()` / `getPreset(id)` / `getVocabulary()` | Deep copies of the catalog (callers cannot corrupt it). |
| `encodeRemixHash(state)` | Returns `'#r=<token>'`. Throws `RangeError` on an invalid state. |
| `decodeRemixHash(hashOrFragment)` | Never throws. Returns `{ ok:true, state }` or `{ ok:false, error }`. |
| `readRemixFromLocation(loc)` / `writeRemixToLocation(state, loc)` | Works on `window.location` or any object with `hash` (or `href`). Writing keeps other fragment params and removes `r=` for an empty state. |
| `randomRemix(seed, count)` | Seeded (mulberry32-style), weighted, conflict-free; returns `{ v:1, presets, seed }`. Count is clamped to 1..4. |
| `describeRemix(state)` | `{ ok, title, names, lines, dropped, text }` for a share card or toast. |
| `validateRemixState(state)` | `{ ok, state }` normalized copy, or `{ ok:false, error }`. |
| `base64urlEncodeAscii` / `base64urlDecodeAscii` | The self-contained codec (no atob, btoa or Buffer). |
| `PRESETS`, `PRESET_IDS`, `VOCABULARY`, `REMIX_VERSION`, limits | Frozen constants. |

State shape: `{ v: 1, presets: [ids], seed?: uint32, params?: { vocabularyName: value } }`.

## URL format

```
#r=<token>          (extra fragment params may follow, joined with &)
token   = base64url (RFC 4648 section 5 alphabet A-Z a-z 0-9 - _), no padding, ASCII payload only
payload = compact JSON, fixed key order: {"v":1,"p":[ids],"s":seed,"o":{overrides}}   (s and o optional)
```

Limits and validation (all enforced on decode, which never evals anything):

- total hash <= 1024 characters; input to the decoder <= 4096 characters
- `v` must be 1; at most 8 presets, no duplicates, every id must exist in the catalog
- `s` is an integer 0..4294967295; `o` keys must be vocabulary names with in-range, correctly typed values (colors are `#rrggbb`)
- unknown payload keys are rejected; the token must be canonical (decode then re-encode must reproduce it byte for byte), so each state has exactly one valid link

### Worked example

State: `{"v":1,"presets":["low_gravity","disco_lighting"],"seed":42}`

Payload JSON: `{"v":1,"p":["low_gravity","disco_lighting"],"s":42}`

Link fragment (computed by the real encoder, verified by decoding):

```
#r=eyJ2IjoxLCJwIjpbImxvd19ncmF2aXR5IiwiZGlzY29fbGlnaHRpbmciXSwicyI6NDJ9
```

Decoding that fragment returns the same state. With params applied (`{ gravity: 1, jump_power: 1 }`) the result is `{"gravity":0.4,"jump_power":1.1,"light_mode":"disco","music_tempo_mult":1.1,"confetti":0.2}`. A second example with overrides:

```
#r=eyJ2IjoxLCJwIjpbInRpbnlfZ2lhbnRzIl0sIm8iOnsiZ3Jhdml0eSI6MC44LCJza3lfdGludCI6IiNmZjdhZDkifX0
```
=> `{"v":1,"presets":["tiny_giants"],"params":{"gravity":0.8,"sky_tint":"#ff7ad9"}}`

## Integration snippet for kits

```js
import {
  applyRemixMutators, readRemixFromLocation, writeRemixToLocation,
  randomRemix, describeRemix,
} from '../../packs/arcade_remix_presets/remix_mutators.mjs';

const baseParams = { gravity: 1, move_speed: 1, jump_power: 1 };   // kit native multipliers

// 1) read a shared link (if any) and build the final params
const read = readRemixFromLocation(window.location);
const state = read.ok ? read.state : { v: 1, presets: [] };
const { params, visual, dropped } = applyRemixMutators(baseParams, state.presets, {
  overrides: state.params, withVisual: true, report: true,
});

// 2) honor what you understand, ignore the rest
const g = BASE_GRAVITY * params.gravity;
const speed = BASE_SPEED * params.move_speed;
if (params.mirror_x) camera.scale.x = -1;

// 3) "Remix!" button: roll a random remix, show it, and make it shareable
const roll = randomRemix(Date.now(), 2);
showToast(describeRemix(roll).title);
writeRemixToLocation(roll, window.location);
```

Kid-safety notes for kit authors: honor `control_flip_pulse_ms` only as short pulses and show the `warn_flash` hint first; keep `time_scale` changes off timers that gate safety popups; never make a remix the only way to finish a level.
