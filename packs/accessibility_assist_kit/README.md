# accessibility_assist_kit

Drop-in accessibility assists for Wishsmith games, one feature set for both targets:

| Assist | Web (`assist_kit.mjs`) | Godot 4.4 (`assist_kit.gd`) |
| --- | --- | --- |
| Okabe-Ito colorblind-safe palette (8 colours) + nearest-slot colour mapping | yes | yes |
| High-contrast HUD borders | yes (`data-hud="true"` elements) | yes (`get_hud_border_width()`) |
| Reduced motion / zero screenshake (web honours OS `prefers-reduced-motion` as default) | yes | yes |
| 0.7x assist time scale | `getTimeScale()` | `get_time_scale()` / `apply_time_scale()` |
| 1.25x large HUD | yes (CSS transform) | `get_hud_scale()` / `apply_hud_scale()` |
| Toggle UI | bottom-right bar, `H` | bottom-right panel, `F1` |
| Persistence | `localStorage` (guarded) | `ConfigFile` at `user://wishsmith_assist.cfg` |

MIT licensed. Zero dependencies. No DOM or scene access at import time.

## Palette

`getPalette()` / `get_accessible_palette()` return the same 8 colours in the same order:

| Index | Name | Hex |
| --- | --- | --- |
| 0 | Black | `#000000` |
| 1 | Orange | `#E69F00` |
| 2 | Sky blue | `#56B4E9` |
| 3 | Bluish green | `#009E73` |
| 4 | Yellow | `#F0E442` |
| 5 | Blue | `#0072B2` |
| 6 | Vermillion | `#D55E00` |
| 7 | Reddish purple | `#CC79A7` |

Colour mapping uses CIE76 distance in Lab space in both targets, so a theme colour lands on the same slot everywhere. The palette has no white or grey, so those map to a coloured slot unless you pass `keepNeutrals` (web) / `keep_neutrals` (Godot).

## Web usage

```js
import { attachAccessibilityAssist } from './assist_kit.mjs';

const assist = attachAccessibilityAssist({
  theme: { sky: '#7ec8ff', accent: '#ffb400' },   // optional: exposed as --assist-theme-<name>
});

// in the game loop
const dt = rawDt * assist.getTimeScale();            // 0.7 when slower-game is on
const shake = assist.isReducedMotion() ? 0 : baseShake;
const accent = assist.mapColor('#ffb400');           // nearest Okabe-Ito hex

const off = assist.subscribe((settings, changedKeys) => { /* react */ });
```

The bar sits at the bottom-right corner (a small `Assist [H]` button; the panel opens above it), so it stays clear of the HUD boxes `#hud-tl`, `#score-box` and `#hint-box` (`left: 180px; right: 196px`). Keys typed while focus is inside the bar (Tab, Space, Enter) are not forwarded to the game, and `Esc` closes the panel. The window-level hotkey is ignored while typing in an input.

High-contrast and large-HUD modes act on every element matching `[data-hud="true"]` (re-run `assist.refresh()` after adding HUD elements later). Large HUD scales with `transform: scale(1.25)` using a per-box origin (`#hud-tl` top-left, `#score-box` / `#sub-box` top-right, `#hint-box` top-center); original inline styles are restored when a mode is turned off or on `destroy()`.

### Options

| Option | Default | Meaning |
| --- | --- | --- |
| `storageKey` | `'wishsmith.assist.v1'` | localStorage key |
| `hotkey` | `'KeyH'` | `KeyboardEvent.code` that opens/closes the panel (`''` disables) |
| `hudSelector` | `'[data-hud="true"]'` | which elements count as HUD |
| `theme` | none | `{ name: colour }`; writes `--assist-theme-<name>` (mapped when colorblind mode is on) |
| `defaults` | all false | initial values when nothing is stored |
| `ui` | `true` | `false` = API only, no DOM bar |
| `open` | `false` | start with the panel open |
| `onChange` | none | `(settings, changedKeys) => void` |
| `mount` | `document.body` | parent for the bar |
| `document`, `window`, `storage` | globals | overrides, used for tests and stubs |

### API (returned handle, also at `window.__WISHSMITH_ASSIST__`)

| Member | Returns / does |
| --- | --- |
| `getSettings()` | copy of `{ colorblind, highContrast, reducedMotion, slowMo, largeHud }` |
| `set(key, bool)` or `set({ ... })` | update, persist, apply, notify; returns settings |
| `subscribe(fn)` | `fn(settings, changedKeys)` on change; returns an unsubscribe function |
| `getTimeScale()` | `0.7` when slowMo is on, else `1` |
| `isReducedMotion()` | reduced motion on (defaults to the OS preference until the player sets it) |
| `getPalette()` | the 8 hex strings above |
| `mapColor(color, { includeBlack, keepNeutrals })` | nearest palette colour; hex string in, hex string out (number in, number out); accepts `#rgb`, `#rrggbb`, `rgb()`, `[r,g,b]` 0-255, `{r,g,b}` 0-1 or a THREE.Color |
| `destroy()` | remove UI, listeners, CSS variables, HUD styles and the global handle (idempotent) |
| `getPaletteSlots()`, `nearestSlot(color)` | palette with ids/names; `{ index, id, name, hex, distance }` |
| `themeColor(color)` | `mapColor` only while colorblind mode is on |
| `mapTheme(obj)` | map every value of a theme object (respects the toggle) |
| `getShakeScale()`, `getHudScale()`, `isHighContrast()`, `isColorblind()` | convenience getters |
| `refresh()`, `reset()`, `setPanelOpen(bool)`, `isPanelOpen()` | housekeeping |

CSS variables written on `<html>`: `--assist-pal-0` to `--assist-pal-7`, `--assist-black`, `--assist-orange`, `--assist-sky`, `--assist-green`, `--assist-yellow`, `--assist-blue`, `--assist-vermillion`, `--assist-purple`, `--assist-hud-scale`, `--assist-time-scale`, `--assist-motion` (0 or 1), `--assist-hud-border`. Root classes: `wsa-cb` (palette on), `wsa-reduced` (also disables CSS animations); HUD class: `wsa-hc`.

Storage is wrapped in try/catch with an in-memory fallback, so the kit works when `localStorage` is blocked or absent.

## Godot usage

Copy `assist_kit.gd` into your project (for example `res://scripts/`).

```gdscript
extends Node3D

var assist: CanvasLayer

func _ready() -> void:
	assist = preload("res://scripts/assist_kit.gd").new()
	add_child(assist)
	assist.settings_changed.connect(_on_assist_changed)
	assist.apply_time_scale()          # opt in: writes Engine.time_scale (restored in _exit_tree)

func _physics_process(delta: float) -> void:
	var dt: float = delta * assist.get_time_scale()   # alternative to Engine.time_scale
	if assist.is_reduced_motion():
		camera_shake = 0.0

func _on_assist_changed() -> void:
	hud_root.scale = Vector2.ONE * assist.get_hud_scale()
	sky_color = assist.theme_color(base_sky)
```

F1 toggles the panel. The script has no `class_name`, so use `preload(...)` as above. Settings are stored with `ConfigFile` in `user://wishsmith_assist.cfg`; set `assist.settings_path` (or `persist_enabled = false`) before `add_child()`. OS reduced-motion detection is not available in Godot, so it defaults to off.

### API

| Member | Description |
| --- | --- |
| `signal settings_changed()` | any setting changed |
| `signal setting_changed(key, value)` | which one; keys: `colorblind`, `high_contrast`, `reduced_motion`, `slow_mo`, `large_hud` |
| `is_reduced_motion() -> bool` | |
| `get_time_scale() -> float` | `0.7` or `1.0` |
| `get_accessible_palette() -> Array` | 8 `Color`s, Okabe-Ito order |
| `is_high_contrast() -> bool` | |
| `get_hud_scale() -> float` | `1.25` or `1.0` |
| `map_color(c, include_black = true, keep_neutrals = false) -> Color` | nearest palette colour, alpha kept; ignores the toggle |
| `theme_color(c) -> Color` | `map_color` only while the colorblind toggle is on |
| `nearest_palette_index(c, include_black = true) -> int` | slot 0-7 |
| `get_setting(key)`, `set_setting(key, bool)`, `get_settings()` | read/write (writes persist) |
| `apply_time_scale()` / `restore_time_scale()` | set / restore `Engine.time_scale`; nothing touches the engine unless you call this |
| `apply_hud_scale(control)` | scales a Control about its top-left by `get_hud_scale()` |
| `get_hud_border_width() -> int` | `3` in high-contrast mode else `0` |
| `get_shake_scale() -> float` | `0.0` when reduced motion is on |
| `is_colorblind_palette() -> bool` | |
| `toggle_panel()`, `set_panel_visible(bool)`, `is_panel_visible()` | panel control |
| `reset_settings()` | all five settings to false |

`_exit_tree()` restores `Engine.time_scale` if you applied it, disconnects the panel buttons and drops all references; the panel nodes are children, so nothing leaks at exit.

## Verification notes

- `node --check assist_kit.mjs`; exercised under a minimal stub DOM (settings, persistence, hotkey, HUD restyle, destroy, blocked/absent storage, OS reduced-motion default, no-DOM mode).
- `assist_kit.gd` ran headless on Godot 4.4.1 and 4.7.2 with no script errors or exit leaks; colour mapping results matched the web module.
