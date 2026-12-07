# Photo Mode Studio

A drop-in photo mode for Wishsmith games, in two flavours that behave the same way:
freeze the game, orbit a camera around a focus point, then save a postcard PNG.
Original MIT code, zero dependencies.

Files:

- `photo_mode.mjs` - Three.js (WebGL) version, plain ES module.
- `photo_mode.gd` - Godot 4.4.1+ version (`extends Node`), also verified on 4.7.2.

## Web (Three.js)

Copy `photo_mode.mjs` next to your `game.js` and attach it after the scene exists:

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { attachPhotoMode } from './photo_mode.mjs';

const photo = attachPhotoMode(THREE, renderer, scene, camera, {
  focus: { x: 0, y: 1, z: 0 },       // or getFocus: () => player.position
  caption: 'Greetings from the arcade',
  onToggle: (active) => { /* optional: mute music, hide extra UI */ },
});

function frame(dt) {
  if (!photo.isActive()) update(dt);  // the host decides what "paused" means
  renderer.render(scene, camera);
}
```

While photo mode is active, skip your camera-follow code so it does not fight the orbit.
When photo mode closes the camera goes back to where it was (`restoreCamera: false` disables that).

Controls (active only in photo mode, except `P`):

| Input | Action |
| --- | --- |
| `P` | toggle photo mode (ignored while typing in the caption box) |
| drag | orbit; right/middle drag or Shift+drag pans; two-finger pinch zooms |
| wheel, `+` / `-` | zoom |
| arrow keys | orbit; Shift+arrows pan |
| `F` / `G` | next filter / next sticker (Shift = previous) |
| `C` | save postcard |
| `Esc` | leave photo mode |

The toolbar is plain DOM, created lazily on first activation and removed by `dispose()`. It is
anchored near the top centre, so the bottom-right corner (14px / 14px) stays free for host buttons.

Returned API: `{ toggle, isActive, setFilter, setSticker, snapshot, dispose }` plus
`setFrame`, `setCorner`, `setCaption`, `getState`.

- Filters: `none warm cool mono dreamy vivid vintage` (CSS filter on the canvas preview and the
  export; a per-pixel fallback runs when the 2D context has no `filter` support).
- Stickers (drawn procedurally): `none star heart crown sparkle moon flower`, placed in one of four
  corners or at `stickerPos: { x, y }` (0..1 inside the photo).
- Frames: `postcard polaroid film none`.
- `snapshot()` returns a promise for `{ blob, plan, filename, downloaded }` (or `null`), and starts the
  `.png` download unless `download: false`. Exports are capped at `exportMaxWidth` (default 1920).
- Options: `onToggle`, `onSnapshot`, `onError`, `toolbarTop`, `filenamePrefix`, `autoRender`,
  `window` / `document` (inject for tests).

Pure helpers you can unit-test in Node: `composePostcardPlan`, `filterToCss`, `sanitizeCaption`,
`postcardFilename`, `orbitFromCamera`, `orbitToPosition`, `applyOrbitDelta`, `panOrbit`,
`toolbarLayout`, `applyFilterPixels`, `FILTER_NAMES`, `STICKER_NAMES`, `FRAME_NAMES`.

Importing the module never touches `window` or `document`, so `node --check` and `import` work in Node.

## Godot 4.4.1+

Copy `photo_mode.gd` into your project and add it to the scene:

```gdscript
var photo: Node = load("res://photo_mode.gd").new()
photo.focus_point = Vector3(0.0, 1.0, 0.0)
add_child(photo)
```

- `P` toggles (rebind through `toggle_key`). While active the tree is paused (`pause_tree`), the
  node itself keeps running, and the current `Camera3D` (or `camera_path`) orbits `focus_point`.
- Mouse: left drag orbits, right/middle (or Shift) drag pans, wheel zooms. Keys: arrows orbit,
  Shift+arrows pan, `+` / `-` zoom, Enter or `C` saves, `Esc` leaves.
- `save_snapshot()` writes `user://photos/photo_<time>.png` and returns the path, or `""` when no
  image is available (headless runs have no viewport texture, so it returns `""` and emits
  `snapshot_failed`). `write_png(image, stem)` saves any `Image` the same way.
- Signals: `photo_mode_toggled(active)`, `snapshot_saved(path)`, `snapshot_failed(reason)`.
- `_exit_tree()` restores the camera and pause state and frees the hint overlay, so exit shows no
  ObjectDB leak warnings. The hint label sits at the top left, away from the bottom-right corner.

Your own game scripts that must keep ticking during photo mode can set
`process_mode = Node.PROCESS_MODE_ALWAYS`; everything else pauses.

## Tests that were run

- `node --check photo_mode.mjs`, plus a Node import test with mock renderer/scene/camera, a stub DOM
  (toolbar create/remove, keyboard, pointer, wheel, snapshot + download) and the pure helpers.
- Godot 4.4.1 and 4.7.2 headless: `--check-only` on the script, and a scratch scene that toggles by
  key event, orbits, zooms, pans, saves, leaves, re-enters and quits while active. No script errors
  and no leak warnings.
