# music_themes - procedural looping music for Web Audio and Godot 4.4

Six original chiptune / lofi themes, synthesized live. **Zero audio files, zero imports, zero network.**
Square / triangle / saw / sine / noise voices with ADSR envelopes, a one-pole low-pass, and
kick / snare / hat built from oscillators + noise. Each theme has its own tempo, key and scale,
chord progression, bass line, arp pattern, lead melody, drum patterns, swing and instrument set,
and four intensity layers you can fade in and out while it plays.

| File | What it is |
| --- | --- |
| `music_themes.mjs` | Web module (ES module, no imports). Look-ahead scheduler on `AudioContext` time. |
| `music_themes_godot.gd` | Godot 4.4 `Node` using `AudioStreamGenerator` (22050 Hz, mixed in `_process`). |

Both files contain the same theme data (the Godot table is generated from the web module; event
counts and note sums match exactly, see "Verification").

## Themes

| name | title | bpm | key / scale | swing | vibe | recommended kit |
| --- | --- | --- | --- | --- | --- | --- |
| `sunny_meadow` | Sunny Meadow | 112 | G major | 0.10 | bright, bouncy picnic platformer | platformer, farm, collect-a-thon |
| `turbo_kart` | Turbo Kart | 156 | E minor | 0.00 | driving saw-lead racing anthem | kart racer, runner, dodge |
| `cozy_puzzle` | Cozy Puzzle | 78 | D dorian | 0.30 | lofi, warm, swung, rainy afternoon | puzzle, sokoban, memory, builders |
| `boss_bounce` | Boss Bounce | 138 | A harmonic minor | 0.06 | menacing but playful, staccato | boss fight, shooter, bumper arena |
| `lantern_night` | Lantern Night | 84 | A minor pentatonic | 0.12 | dreamy bells, quiet sky | night garden, fishing, stargazing |
| `parade_march` | Parade March | 120 | Bb major | 0.00 | brassy oom-pah strut | parade, conga line, rhythm follow-the-leader |

Every theme is 8 bars of 4/4 (one loop = 8 bars; the last bar carries a drum fill) and loops seamlessly.

### Intensity layers

`setIntensity(x)` / `set_intensity(x)` takes 0..1 and smoothly fades four layers:

| layer | content | fades in between |
| --- | --- | --- |
| 0 base | pad + bass | always on |
| 1 drums | kick, snare, hat | 0.12 - 0.32 |
| 2 arp | arpeggio | 0.38 - 0.58 |
| 3 lead | melody | 0.64 - 0.84 |

Layers that are fully faded out are not scheduled at all (saves CPU). Default intensity is 0.8.
Use it for game state: menu = 0.0, exploring = 0.5, chase / boss = 1.0.

## Web API (`music_themes.mjs`)

```js
import {
  playTheme, stopTheme, setIntensity, setVolume,
  listThemes, getThemeInfo, getBeatInfo, attach, renderThemeEvents,
} from './packs/music_themes/music_themes.mjs';
```

| function | description |
| --- | --- |
| `playTheme(name, opts?)` | Start a theme (crossfades from the current one). Returns `true` if accepted, `false` for an unknown name. `opts`: `{ intensity, volume, fadeIn = 0.35, crossfade = 0.6 }`. Calling it again with the playing theme only applies `opts`. |
| `stopTheme(fadeSeconds = 0.8)` | Fade out and stop. |
| `setIntensity(x)` | 0..1, smooth layer fades. |
| `setVolume(x)` | 0..1 master volume (before the soft limiter). Default 0.8. |
| `listThemes()` | `['sunny_meadow', 'turbo_kart', 'cozy_puzzle', 'boss_bounce', 'lantern_night', 'parade_march']` |
| `getThemeInfo(name)` | `{ name, title, bpm, key, scale, vibe, kit, swing, bars, beatsPerBar, secondsPerBeat, loopSeconds, layers }` or `null`. |
| `getBeatInfo()` | `{ playing, audible, theme, bpm, time, beat, bar, beatInBar, step, phase, barPhase, loopPhase, intensity, volume }` (see beat-sync). |
| `attach(audioContext?, destination?)` | Optional. Hand over your own `AudioContext` (and an output node); with no argument it creates one. Returns `true` if audio is available. |
| `renderThemeEvents(name, bars?)` | Pure, deterministic. Returns the sorted note events for `bars` bars (default one loop): `{ t, beat, bar, step, voice, layer, midi, freq, dur, vel }`. `voice` is `pad bass arp lead kick snare hat ohat`; drums have `midi: null`. No audio needed, good for tests and for pre-computing visual cues. |
| `isAudioActive()`, `getThemeData(name)`, `validateThemes()` | Extras: audio available?, plain-data copy of a theme, list of data problems (empty when OK). |

Behaviour notes:

- The `AudioContext` is created lazily on the first `playTheme` / `attach` call and resumed automatically.
  Browsers still need a user gesture: the module installs one-shot `pointerdown` / `keydown` / `touchstart` / `click`
  listeners that resume the context, so call `playTheme` from (or before) your first input.
- Scheduling is a 25 ms timer that schedules ~120 ms ahead on `AudioContext` time (about 1.5 s ahead when the tab is hidden,
  so background throttling does not stutter the music).
- Output goes through a master gain and a `DynamicsCompressor` configured as a soft limiter.
- Nothing throws. Without an `AudioContext` (Node, tests, locked-down browsers) `playTheme` still returns `true`,
  stays silent, and runs a wall-clock beat clock so `getBeatInfo()` keeps working; `listThemes` / `getThemeInfo` /
  `renderThemeEvents` always work.

```js
// minimal game loop usage
window.addEventListener('pointerdown', () => playTheme('sunny_meadow', { intensity: 0.4 }), { once: true });
// later
setIntensity(playerIsChased ? 1.0 : 0.4);
playTheme('boss_bounce');   // crossfades
stopTheme(1.5);
```

## Godot API (`music_themes_godot.gd`)

`extends Node`. Add it as a child, or as an Autoload, and call it.

| member | description |
| --- | --- |
| `play_theme(theme_name: String) -> bool` | Start a theme (short fade-out of the old one, fade-in of the new). `false` for unknown names. |
| `stop_theme(fade_seconds: float = 0.8)` | Fade out and stop the generator. |
| `set_intensity(v: float)` / `get_intensity()` | 0..1 layer fades. |
| `set_volume(v: float)` | 0..1 master volume. |
| `list_themes() -> Array` | Theme names. |
| `get_theme_info(name) -> Dictionary` | `name, title, bpm, key, scale, vibe, kit, swing, bars, loop_seconds`. |
| `get_beat_info() -> Dictionary` | `playing, theme, bpm, beat, bar, beat_in_bar, phase, bar_phase, intensity`. |
| `signal beat(beat_index: int)` | Emitted once per quarter note, timed to what is actually being *heard* (generator buffer latency is subtracted). `beat_index` counts from 0 at theme start. |
| `signal theme_changed(theme_name: String)` | A theme just started. |
| `is_playing()`, `current_theme()` | State. |
| `render_theme_events(name, bars = 0) -> Array` | Same note-event model as the web module (Dictionaries with `t, voice, midi, dur, vel, bar, step`). |
| `get_stats() -> Dictionary` | Diagnostics: frames pushed, active voices, mixer microseconds per `_process`. |

Performance: the mixer runs only when the generator asks for frames, capped at 48 blocks of 32 samples per
`_process`, with at most 24 simultaneous voices (oldest quiet voice is stolen). Measured on a desktop CPU the
heaviest theme costs roughly 3% of one core. Pad/arp release tails are capped at 0.5 s in Godot to keep voice counts down.
Note that the Godot version does not apply the slight pad detune that the web version uses.

```gdscript
# res://scripts/main.gd
var music: Node

func _ready() -> void:
	music = load("res://packs/music_themes/music_themes_godot.gd").new()
	add_child(music)
	music.beat.connect(_on_beat)
	music.set_intensity(0.5)
	music.play_theme("turbo_kart")

func _on_beat(i: int) -> void:
	$Mascot.scale = Vector2.ONE * 1.2        # pop on the beat; tween it back in _process
	if i % 4 == 0:
		pass                                  # downbeat: flash, camera bump...
```

## Integration snippets (relative paths only)

Web, next to a game page in `builds/web/<slug>/`:

```html
<script type="module">
  import { playTheme, setIntensity } from './music_themes.mjs';   // copy the file next to the page
  addEventListener('pointerdown', () => playTheme('cozy_puzzle', { intensity: 0.3 }), { once: true });
  window.__setMusicIntensity = setIntensity;
</script>
```

Godot, copy the script into the project (for example `res://scripts/music_themes_godot.gd`) and either:

```gdscript
# Autoload: Project Settings > Autoload > res://scripts/music_themes_godot.gd as "Music"
Music.play_theme("lantern_night")
Music.set_intensity(0.3)
```

## Tips for beat-sync

Web:

```js
import { getBeatInfo } from './music_themes.mjs';
function frame() {
  const b = getBeatInfo();
  if (b.playing) {
    const pulse = 1 - b.phase;                // 1 at the beat, fades to 0 before the next
    mascot.scale.setScalar(1 + 0.15 * pulse * pulse);
    if (b.beatInBar === 0) ring.visible = b.phase < 0.2;   // downbeat flash
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

- `phase` is 0..1 inside the current beat, `barPhase` 0..1 across the bar, `loopPhase` across the 8-bar loop,
  `beat` / `bar` are running counters since the theme started, `beatInBar` is 0..3, `step` is the 16th within the beat (0..3).
  `getBeatInfo` subtracts `AudioContext.outputLatency` where the browser provides it, so visuals line up with what you hear.
- For tap-on-the-beat gameplay (rhythm kits), judge hits against `time` and `bpm` from `getBeatInfo()`, allowing a tolerance window of about 80 ms,
  and use `phase < 0.15 || phase > 0.85` as a quick "on beat" test.
- For pre-planned cues (enemy telegraphs, lights), call `renderThemeEvents(name)` once and filter `voice === 'kick'` (or `'snare'` / `'lead'`);
  `event.t` is seconds from loop start and `event.beat` is the beat position, so you can schedule from `getBeatInfo().loopPhase`.
- In Godot connect `beat`, use `get_beat_info().phase` in `_process` for smooth pulses, and use `Tween`s that last about 0.8 of `60.0 / bpm`.
- Switching themes resets the beat counter. Call `setIntensity` instead of switching when you only want the mood to change; it never breaks the groove.
- Keep the music in tune with SFX: every theme root note is listed in `getThemeInfo(name).key` / `scale`, so you can pitch SFX to a scale degree.

## Verification (what was run)

- `node --check music_themes.mjs`.
- Node test: all themes have distinct tempos / leads, all patterns are well-formed (`validateThemes()` is empty), every theme has events in all four layers,
  rendering `2 * bars` repeats the first loop exactly shifted by `loopSeconds`, results are deterministic, no-audio mode never throws,
  and a fake `AudioContext` drives the scheduler end to end.
- Godot 4.4.1 headless: all themes started, mixed and switched for ~1800 frames with no script errors or warnings; the generator received
  frames, `beat` fired; JS and GDScript produce identical event counts and note sums for all six themes. Also runs clean on Godot 4.7.2.
- Not verifiable here: how it sounds on real speakers (levels were checked numerically: peaks about 0.7 with all layers on) and live browser autoplay behaviour.

License: MIT.
