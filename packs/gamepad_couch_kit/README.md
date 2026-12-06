# gamepad_couch_kit

Drop-in 1-4 player couch co-op **join / ready lobby** plus a polled **input mapper**, for both engines.
MIT licensed, zero dependencies.

| File | Engine | What it is |
| --- | --- | --- |
| `gamepad_lobby.mjs` | Web (ES module, zero imports) | Lobby overlay (DOM + injected CSS), pure input mapper, pure lobby state machine |
| `gamepad_lobby.gd` | Godot 4.4+ | `extends Node` lobby controller with signals, optional code-built overlay |

## How the lobby works

1. Each player presses their **action key** (or pad **A / Cross**) to **join**. The device takes the lowest free slot (P1..P4).
2. Press **action** again (or **Start**) to toggle **READY**. **action2** (B / Circle / second key) un-readies, or leaves when not ready.
3. When at least `minPlayers` (default 1) are joined and everyone joined is ready, a **3-2-1 countdown** runs, then the start event fires.
   Any join, leave or un-ready during the countdown cancels it.
4. Unplugging a pad drops its player (hot-plug is handled on both engines).

Axis convention for every engine: `x = +1` is right, `y = +1` is **down** (screen style). Keyboard diagonals are normalised.

## Keyboard schemes (conflict-free)

| Scheme | Move | Action (join / ready / jump) | Action 2 | Pause / Start |
| --- | --- | --- | --- | --- |
| P1 | W A S D | Space | E | Esc |
| P2 | Arrow keys | Enter | Right Shift | Backspace |
| P3 | I J K L | U | O | P |
| P4 | Numpad 8 4 5 6 **or** T F G H | Numpad 0 **or** R | Numpad + **or** Y | Numpad . **or** B |

P4 listens to both the numpad block and TFGH + R at the same time (Numpad 2 also works as down). No key appears in two schemes.
The scheme belongs to the *device*, not the slot: if a gamepad joins first it is P1 and the WASD keys join as P2. Read input by slot index.

Gamepads (standard mapping): left stick or D-pad to move, **A / Cross** = action, **B / Circle** or **X / Square** = action 2, **Start** = pause / ready toggle.
Radial dead zone defaults to 0.2 (web) and 0.25 (Godot) and is rescaled so output ramps from 0 at the edge of the zone.

## Glyphs

Controller family is guessed from the pad name (`gamepad.id` on the web, `Input.get_joy_name` in Godot):

| Family | Matches | action / action2 / start |
| --- | --- | --- |
| Xbox | xbox, xinput, microsoft, 045e, anything unknown | A / B / Menu |
| PlayStation | dualsense, dualshock, ps4, ps5, sony, 054c | Cross / Circle / Options |
| Switch | nintendo, switch, joy-con, pro controller, 057e | B / A / + (Switch bottom button is labelled B) |

On the web, glyphs are CSS circles and unicode symbols (no images, no SVG). Keyboard players see keycap chips.

## Web API (`gamepad_lobby.mjs`)

```js
import {
  createGamepadLobby, createInputMapper, createLobbyState,
  KEY_SCHEMES, PLAYER_COLORS, GLYPH_SETS, detectGlyphSet, glyphFor, applyDeadZone,
} from './gamepad_lobby.mjs';
```

Importing in node (no `window`, `document`, `navigator`) never throws. Only `mount()` and `attach()` require a DOM and throw a clear error without one.

### `createGamepadLobby(opts)` returns

| Member | Description |
| --- | --- |
| `mount(parentEl)` | Build overlay inside `parentEl` (position: absolute, `inset: 0`; use a positioned parent, or `document.body` for fixed full-screen). Starts the internal rAF loop and key/gamepad listeners. |
| `unmount()` | Remove overlay and listeners. Players are kept. |
| `update(dt)` | Optional. Call once per frame with seconds to drive the lobby from your own loop (this turns the internal loop off). |
| `getPlayers()` | `[{ index, id:'P1', name, color, deviceId, device, ready, glyphSet }]` for joined players. |
| `getInput(i)` | `{ x, y, action, action2, pause, actionPressed, action2Pressed, pausePressed }` for slot `i` (neutral if empty). Works after the lobby is closed. |
| `onReady(cb)` / `onStart(cb)` | Fire `cb({ players })` when all are ready and the countdown ends. Returns an `off()` function. |
| `onJoin(cb)` / `onLeave(cb)` | `cb({ index, device, player })` / `cb({ index, device, reason })`. |
| `onPlayerReady(cb)` / `onCountdown(cb)` / `onCancel(cb)` | Per-player ready toggles, `{ value }` ticks 3-2-1, countdown cancelled. |
| `isOpen()` / `open()` / `close()` | Show or hide the lobby. `open()` starts a new round: players stay but must ready up again. The lobby closes itself on start (`closeOnStart`). |
| `destroy()` | Unmount, drop every listener, clear state. Safe to call twice. |
| `mapper`, `state` | The underlying pure objects, handy for tests or custom UI. |

Options: `maxPlayers` (4), `minPlayers` (1), `countdownSeconds` (3), `deadZone` (0.2), `title`, `subtitle`, `joinText` (`'Press Space / A to join'`), `closeOnStart` (true), `startOpen` (true), `autoLoop` (true), `getGamepads`, `schemes`, `requireStandard` (false), `now`, plus `onJoin` / `onLeave` / `onReady` / `onStart` / `onPlayerReady` callbacks.

### `createInputMapper(opts)` (pure, no DOM)

`keyDown(code)`, `keyUp(code)`, `releaseAll()`, `getDevices()`, `read(deviceId)` -> `{x,y,action,action2,pause}`, `poll()` -> `{ devices, states, pressed }` (edge-triggered `pressed` flags), `getPressed(deviceId)`, `isBoundKey(code)`, `prime()`, `attach(target?)` -> `detach()`.
Device ids: `kb:P1`..`kb:P4`, `pad:<gamepad.index>`. Inject `getGamepads` to feed fake pads in tests. A key tapped and released between two polls still registers as pressed.

### `createLobbyState(opts)` (pure state machine, no DOM, no timers)

`press(deviceId, 'action'|'pause'|'action2', device?)`, `join`, `leave`, `setReady`, `toggleReady`, `tick(dt)`, `getPlayers`, `getPhase()` (`lobby|countdown|started`), `getCountdown()`, `allReady()`, `reopen()`, `reset()`, `on(event, cb)` with events `join leave ready countdown cancel start`.

## Godot API (`gamepad_lobby.gd`)

```gdscript
signal player_joined(index: int, device: Dictionary)   # device: {type, id, scheme, joy_id, name, glyph_set}
signal player_left(index: int)
signal player_ready(index: int, ready: bool)
signal all_ready(players: Array)                         # fires when the countdown ends
signal countdown_started(seconds: int)
signal countdown_tick(seconds_left: int)
signal countdown_cancelled()
```

| Method | Description |
| --- | --- |
| `get_players() -> Array` | `[{index, id, name, color, device, device_id, ready, glyph_set}]` |
| `get_move_vector(index) -> Vector2` | Stick / D-pad / keys, dead-zoned, `+y` down |
| `is_action_pressed(index)`, `is_action_just_pressed(index)` | Action button |
| `is_action2_pressed(index)`, `is_action2_just_pressed(index)`, `is_pause_just_pressed(index)` | Second button, Start |
| `join_device(device_id) -> int`, `leave_player(index)`, `set_player_ready(index, is_ready)` | Drive the lobby from code (`"kb:0"`..`"kb:3"`, `"joy:<id>"`) |
| `open_lobby()`, `close_lobby()`, `reset_lobby()` | Round control; `open_lobby()` un-readies everyone |
| `get_glyph_set(index)`, `get_button_label(index, "action"/"action2"/"start")` | e.g. `"Cross"`, `"A"`, `"Space"` |
| `build_overlay(parent := null) -> CanvasLayer` | Simple overlay made from `ColorRect` and `Label` nodes in code (also via `auto_overlay`) |
| `static detect_glyph_set(joy_name) -> String` | `"xbox"`, `"playstation"`, `"switch"` |

Exports: `max_players`, `min_players`, `countdown_seconds`, `dead_zone`, `keyboard_enabled`, `joypads_enabled`, `lobby_open`, `auto_overlay`, `title_text`.
Uses `Input.get_connected_joypads()`, `Input.joy_connection_changed`, `Input.get_joy_axis`, `Input.is_joy_button_pressed`, `Input.get_joy_name` and `Input.is_physical_key_pressed`. No InputMap entries are needed. The node runs at `process_priority = -100` so its "just pressed" flags are fresh before your own `_process`.

## Integration snippets

Web (relative paths only):

```html
<div id="stage" style="position:relative;width:1280px;height:720px"><canvas id="game-canvas" width="1280" height="720"></canvas></div>
<script type="module">
  import { createGamepadLobby } from './packs/gamepad_couch_kit/gamepad_lobby.mjs';

  const lobby = createGamepadLobby({ title: 'Toybox Co-Op' });
  lobby.mount(document.getElementById('stage'));
  lobby.onJoin(({ index }) => console.log('P' + (index + 1) + ' joined'));
  lobby.onReady(({ players }) => startGame(players));      // players.length is 1..4

  function frame() {
    for (const p of lobby.getPlayers()) {
      const inp = lobby.getInput(p.index);                   // { x, y, action, action2, pause }
      movePlayer(p.index, inp.x, inp.y, inp.action);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
</script>
```

Polled input only (no overlay, works in node tests too):

```js
import { createInputMapper } from './packs/gamepad_couch_kit/gamepad_lobby.mjs';
const mapper = createInputMapper({ deadZone: 0.25 });
const detach = mapper.attach();            // browser: wires keydown/keyup/blur on window
const { states } = mapper.poll();          // states['kb:P1'], states['pad:0'], ...
```

Godot:

```gdscript
extends Node3D

const Lobby = preload("res://scripts/gamepad_lobby.gd")
var lobby: Node

func _ready() -> void:
	lobby = Lobby.new()
	add_child(lobby)
	lobby.build_overlay()
	lobby.all_ready.connect(_on_all_ready)

func _on_all_ready(players: Array) -> void:
	for p in players:
		spawn_player(p["index"], p["color"])

func _physics_process(_delta: float) -> void:
	for p in lobby.get_players():
		var move: Vector2 = lobby.get_move_vector(p["index"])
		if lobby.is_action_just_pressed(p["index"]):
			jump(p["index"])
```

Copy the kit folder next to your game (the snippets assume `packs/gamepad_couch_kit/` for web and `res://scripts/gamepad_lobby.gd` for Godot) and adjust the relative path to taste.

## Notes

- Browsers only report a gamepad after its first button press; the footer shows "No controller detected" until then, and a toast confirms `gamepadconnected`.
- While the lobby is open, the keys in the schemes call `preventDefault()` so arrows and Space do not scroll the page. Key events from inputs and textareas are ignored.
- The overlay respects `prefers-reduced-motion`.
