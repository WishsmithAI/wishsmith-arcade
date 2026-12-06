# splitscreen_camera_rig

Drop-in co-op camera for two players, in two flavours:

| File | Target | What it does |
|------|--------|--------------|
| `coop_camera.mjs` | Three.js (WebGL) | Zero-dependency ES module. Midpoint tracking, smooth auto-zoom, and an animated vertical split screen rendered with two cameras and scissor/viewport halves. |
| `coop_camera.gd` | Godot 4.4+ | `extends Node`. Same behaviour; perspective or orthographic framing; split screen built from two `SubViewport`s that share the main `World3D`, faded in and out. |

## MIT

MIT License - Wishsmith. Original code, no dependencies, no network access.

## How it behaves

1. **Together:** one camera follows the midpoint of the two players and zooms (smoothly) so that both stay in frame with `padding` world units of margin. Zooming out is faster than zooming in so nobody slips off screen.
2. **Apart:** when the players are farther apart than `splitDistance` (or framing both would need more than the maximum zoom) the screen splits down the middle. Each half follows one player; a thin divider grows in.
3. **Back together:** once they are closer than `mergeDistance` the split animates away. `mergeDistance` is always smaller than `splitDistance` (hysteresis), plus a short `holdTime` debounce, so the view never flickers at the threshold.

In the Three.js version the transition is seamless: both half cameras start as the two halves of the merged picture (using `camera.setViewOffset`) and glide onto their own player.

---

## Three.js (`coop_camera.mjs`)

```js
import * as THREE from './vendor/three.module.js';
import { createCoopCameraRig } from './coop_camera.mjs';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(innerWidth, innerHeight);

const rig = createCoopCameraRig(THREE, renderer, scene, {
  pitch: 55, fov: 50, minZoom: 9, maxZoom: 32,
  splitDistance: 22, mergeDistance: 16,
  bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 },
  onSplitChange: (isSplit) => console.log('split:', isSplit),
});
rig.setTargets(player1.mesh, player2.mesh);   // Object3D, {x,y,z} or [x,y,z]

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  rig.resize(innerWidth, innerHeight);
});

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  // ... move the players ...
  rig.update(dt);          // or rig.update(dt, p1.position, p2.position)
  rig.render();            // replaces renderer.render(scene, camera)
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// when the level is torn down:
rig.dispose();
```

Use `rig.isSplit()` to switch HUD layout, and `rig.camera` (the merged camera) for raycasting while merged. While split, per-player cameras are `rig.camera1` and `rig.camera2`.

### `createCoopCameraRig(THREE, renderer, scene, opts)` options

| Option | Default | Meaning |
|--------|---------|---------|
| `height` | `14` | Initial camera height above the focus point (sets the starting distance). |
| `pitch` | `55` | Degrees the camera looks down (5 to 89). |
| `yaw` | `0` | Degrees of rotation around the focus (0 puts the camera on +Z). |
| `fov` | `50` | Vertical field of view, degrees. |
| `near`, `far` | `0.1`, `400` | Clip planes. |
| `minZoom`, `maxZoom` | `9`, `32` | Camera distance limits from the focus point. |
| `padding` | `3` | World units kept around both players. |
| `smoothing` | `6` | Focus follow rate (per second). |
| `zoomSmoothing` | `2.5` | Zoom-in rate (per second). |
| `zoomOutSmoothing` | `6` | Zoom-out rate (per second). |
| `splitDistance` | `22` | Player separation that triggers the split. |
| `mergeDistance` | `16` | Player separation that ends the split (kept below `splitDistance`). |
| `splitOnOverflow` | `true` | Also split when both players cannot fit within `maxZoom`. |
| `splitZoom` | `null` | Camera distance used by each half (`null` = initial distance). |
| `splitTransition` | `0.45` | Seconds for the split / merge animation. |
| `holdTime` | `0.15` | Seconds a condition must hold before it fires. |
| `separation` | `'xz'` | Axes used to measure distance: `'xz'`, `'xy'` (side scroller) or `'xyz'`. |
| `dividerWidth` | `4` | Divider thickness in CSS pixels when fully split. |
| `dividerColor` | `0x0d1117` | Divider colour (anything `THREE.Color` accepts). |
| `bounds` | `null` | `{ minX, maxX, minY, maxY, minZ, maxZ }` (any subset) clamping the focus point. |
| `mode` | `'auto'` | `'auto'`, `'merged'` (never split) or `'split'` (always split). |
| `viewportWidth`, `viewportHeight` | `0` | Fixed size in CSS pixels; `0` reads `renderer.getSize()` each frame. |
| `autoResize` | `false` | If true, a window resize listener calls `renderer.setSize` and `rig.resize` (removed on `dispose`). |
| `onSplitChange` | `null` | `(isSplit) => void`, fired when the rig decides to split or merge. |

### Returned object

| Member | Description |
|--------|-------------|
| `camera` | Main (merged) `PerspectiveCamera`. |
| `camera1`, `camera2` | Per-player cameras used while split. |
| `update(dt, p1Pos?, p2Pos?)` | Advance the rig. Positions are optional when `setTargets` was used. A missing second player gives single-player framing. `dt` is clamped to 0.25 s and NaN-safe. |
| `render()` | Draws the frame: one full-screen view, or two scissored halves plus divider. Saves and restores viewport, scissor, scissor test, clear colour/alpha and `autoClear`. |
| `setTargets(a, b)` | Targets as `Object3D`, `{x,y,z}` or `[x,y,z]`. |
| `resize(w, h, applyToRenderer = false)` | Fix the view size (CSS pixels). Call with no arguments to go back to reading the renderer size. |
| `setOptions(patch)` | Change any option at runtime (`pitch`, `splitDistance`, `bounds`, ...). |
| `setMode(mode)` | Shortcut for `mode`: `'auto'`, `'merged'`, `'split'`. |
| `snap()` | Jump to the ideal framing with no smoothing (after a teleport or respawn). |
| `isSplit()` | `true` while split or animating towards split. |
| `getSplitAmount()` | `0` (merged) to `1` (fully split). |
| `getState()` | Plain object: `split`, `splitAmount`, `separation`, `requiredZoom`, `zoom`, `focus`, `focus1`, `focus2`, `p1`, `p2`, `width`, `height`. |
| `dispose()` | Removes listeners, clears view offsets and drops references. Safe to call twice; later calls are no-ops. The rig owns no GPU resources. |

Notes: pixel ratio is handled by the renderer (all sizes are CSS pixels). The rig draws the divider by clearing a thin scissor strip, so it needs no extra scene objects. Do not call `renderer.render` yourself in the same frame.

---

## Godot 4.4+ (`coop_camera.gd`)

```gdscript
extends Node3D

const CoopCamera := preload("res://scripts/coop_camera.gd")
var rig: Node

func _ready() -> void:
    rig = CoopCamera.new()
    rig.pitch_degrees = 55.0
    rig.split_distance = 22.0
    rig.merge_distance = 16.0
    add_child(rig)
    rig.set_targets($Player1, $Player2)
    rig.split_changed.connect(_on_split_changed)

func _on_split_changed(is_split: bool) -> void:
    $Hud/SplitLabel.visible = is_split
```

Or add the script to a `Node` in the editor and fill in `target_a_path` / `target_b_path`. Set `projection_kind` to `ORTHOGRAPHIC` for side-on or isometric framing (zoom then changes `Camera3D.size`).

The rig creates a `Camera3D` (made current), and a `CanvasLayer` holding two half-width `SubViewportContainer`s. Each contains a `SubViewport` whose `world_3d` is the main viewport's world, with its own `Camera3D`. The viewports only render while the split is visible. Your own `WorldEnvironment` and lights apply to all views. All nodes are created in code; `_exit_tree()` releases them and nulls every reference.

### Exports

| Group | Property | Default | Meaning |
|-------|----------|---------|---------|
| Targets | `target_a_path`, `target_b_path` | empty | Node paths of the two `Node3D` targets. |
| Targets | `auto_update` | `true` | Rig updates itself in `_process`; turn off and call `update_rig(delta)` yourself. |
| Camera | `projection_kind` | `PERSPECTIVE` | `PERSPECTIVE` or `ORTHOGRAPHIC`. |
| Camera | `pitch_degrees`, `yaw_degrees`, `fov_degrees` | `55`, `0`, `50` | View angle and vertical field of view. |
| Camera | `near_clip`, `far_clip` | `0.1`, `400` | Clip planes. |
| Camera | `ortho_camera_distance` | `60` | Camera offset in orthographic mode (does not change framing). |
| Camera | `create_main_camera` | `true` | If false, call `set_main_camera(cam)` to adopt your own. |
| Zoom | `min_distance`, `max_distance` | `9`, `32` | Perspective distance limits. |
| Zoom | `single_distance` | `14` | Perspective distance of each half while split. |
| Zoom | `min_ortho_size`, `max_ortho_size`, `single_ortho_size` | `10`, `40`, `16` | Orthographic size limits and split size. |
| Zoom | `padding` | `3` | World units of margin around both players. |
| Zoom | `follow_smoothing`, `zoom_in_smoothing`, `zoom_out_smoothing` | `6`, `2.5`, `6` | Exponential smoothing rates (per second). |
| Split | `enable_split` | `true` | Build and use the split screen. |
| Split | `split_mode` | `AUTO` | `AUTO`, `ALWAYS_MERGED`, `ALWAYS_SPLIT`. |
| Split | `split_distance`, `merge_distance` | `22`, `16` | Hysteresis thresholds (merge is clamped under split). |
| Split | `split_on_overflow` | `true` | Also split when framing needs more than the maximum zoom. |
| Split | `split_fade_time`, `hold_time` | `0.45`, `0.15` | Fade duration and debounce, seconds. |
| Split | `separation_on_xz` | `true` | Measure distance on XZ (false = XY for side scrollers). |
| Split | `divider_width`, `divider_color` | `4`, near black | Divider look. |
| Split | `canvas_layer_index` | `5` | Layer of the split overlay (put your HUD above it). |
| Bounds | `bounds_enabled`, `bounds_rect` | `false`, 100x100 | Clamp the focus point to a rectangle on the XZ plane. |

### Methods and signals

| Member | Description |
|--------|-------------|
| `signal split_changed(is_split: bool)` | Fired when the rig decides to split or merge. |
| `set_targets(a: Node3D, b: Node3D)` | Set the two targets (either may be `null`). |
| `set_main_camera(cam: Camera3D)` | Adopt your own shared camera. |
| `get_main_camera()`, `get_camera_a()`, `get_camera_b()` | Access the cameras. |
| `update_rig(delta: float)` | Manual update when `auto_update` is off. |
| `snap()` | Jump to ideal framing instantly. |
| `is_split()` / `get_split_amount()` | Split state / fade amount `0..1`. |
| `get_player_distance()` | Last measured separation. |
| `set_split_mode(mode)` | Change the split mode. |
| `get_state() -> Dictionary` | Debug snapshot (`split`, `split_amount`, `separation`, `required_zoom`, `zoom`, `focus`, ...). |

Tips: pick `split_distance` so that both players still fit inside `max_distance` / `maxZoom` at your aspect ratio (or leave `split_on_overflow` on and let the rig decide). Keep your HUD on a `CanvasLayer` with a higher `layer` than `canvas_layer_index`.
