# hologram_scanline

Sci-fi / sonar hologram for any mesh: Fresnel rim glow, horizontal scanlines that scroll through world space, a periodic pulse wave that sweeps up the model, and a subtle flicker. Fully procedural, no textures. Same look in two engines:

| File | Engine |
|---|---|
| `hologram_scanline.gdshader` | Godot 4.4+ (`shader_type spatial;`, Forward+ / Mobile / Compatibility) |
| `hologram_scanline.web.mjs` | Three.js (WebGL2, `ShaderMaterial`, zero imports, `THREE` passed in) |

## MIT

Original code, MIT License - Wishsmith.

## What it looks like

- **Body wash**: a dim tint fill so the silhouette reads as translucent light.
- **Scanlines**: thin bright bands, a fixed grid in WORLD-space Y that scrolls slowly. Because they live in the world, a walking character slides through the lines instead of dragging them along.
- **Fresnel rim**: edges that turn away from the camera glow in `rim_color`.
- **Pulse wave**: a bright band that sweeps up the model in OBJECT-space Y (sharp leading edge, soft trailing tail), pauses for `pulse_gap` seconds, repeats. It also brightens the scanlines and rim as it passes.
- **Flicker**: a gentle shimmer plus rare stutter dips.
- Blend is additive, so overlapping holograms only brighten. Back faces are drawn too, which gives the see-through look.

## Uniforms

Names, defaults and units are identical in the `.gdshader` and in the web factory (colours are sRGB, like `source_color`).

| Uniform | Default | Range | Meaning |
|---|---|---|---|
| `tint_color` | (0.1, 0.7, 1.0) | color | body wash and scanline colour |
| `rim_color` | (0.55, 0.95, 1.0) | color | Fresnel edge glow |
| `pulse_color` | (0.7, 1.0, 1.0) | color | sweeping pulse band |
| `rim_power` | 3.0 | 0.5 - 8 | higher = thinner rim |
| `rim_strength` | 1.6 | 0 - 4 | rim brightness |
| `fill_amount` | 0.35 | 0 - 2 | body wash brightness |
| `scan_density` | 22 | 0.5 - 120 | lines per world unit |
| `scan_speed` | 0.6 | -8 - 8 | world units per second (positive scrolls up) |
| `scan_sharpness` | 6 | 1 - 32 | higher = thinner, crisper lines |
| `scan_strength` | 0.75 | 0 - 1 | 0 = no lines |
| `pulse_speed` | 1.4 | 0.05 - 20 | object units per second |
| `pulse_width` | 0.18 | 0.01 - 2 | object units, size of the bright band |
| `pulse_intensity` | 0.8 | 0 - 4 | 0 disables the pulse |
| `pulse_gap` | 1.2 | 0 - 10 | seconds of pause between sweeps |
| `pulse_base_y` | 0.0 | -10 - 10 | object-space Y where the sweep starts |
| `pulse_height` | 2.0 | 0.05 - 20 | object-space distance swept |
| `flicker_amount` | 0.12 | 0 - 1 | 0 = steady |
| `flicker_rate` | 14 | 1 - 60 | stutter steps per second |
| `alpha` | 0.85 | 0 - 1 | overall opacity (additive weight) |
| `intensity` | 1.4 | 0 - 8 | HDR multiplier, nice with glow |
| `time_offset` | 0.0 | 0 - 100 | seconds added to the clock, desyncs several holograms |

Set `pulse_base_y` and `pulse_height` to the mesh's own vertical extent in its local space (a 1.8 tall character standing on y = 0: base 0.0, height 1.8). Node scale does not matter, the pulse is measured in object units. The web factory also takes `time` (seconds), which `updateHologramMaterial` sets every frame; Godot uses its built-in `TIME`.

## Godot 4.4+

1. Create a `ShaderMaterial`, load `hologram_scanline.gdshader`.
2. Assign it to `MeshInstance3D.material_override` (or a surface material). Skinned meshes work.
3. Tune uniforms with `material.set_shader_parameter("rim_power", 4.0)`.
4. Enable glow in your `WorldEnvironment` for the neon bloom; raise `intensity` above 1.

`render_mode`: `unshaded, blend_add, cull_disabled, depth_draw_never`. Swap `cull_disabled` for `cull_back` for a cleaner single layer. Additive meshes do not cast shadows meaningfully; set `cast_shadow` off on the MeshInstance3D.

## Three.js

```js
import * as THREE from './vendor/three.module.js';
import { createHologramMaterial, updateHologramMaterial } from './hologram_scanline.web.mjs';

const mat = createHologramMaterial(THREE, { tintColor: 0x1ab3ff, rimPower: 3 });
mesh.material = mat;
// per frame:
updateHologramMaterial(mat, clock.getElapsedTime());
```

Options accept snake_case or camelCase uniform names. Colours may be hex numbers, css strings, `THREE.Color`, or `[r, g, b]` in sRGB 0..1. Extra options: `side` (default `THREE.DoubleSide`), `depthTest`, `toneMapped`, `name`.

Helpers: `setHologramParams(material, { alpha: 0.5 })`, `applyHologramToObject(THREE, root, opts)` (swaps every mesh under a root onto one shared material, returns `{ material, restore() }`), and `HOLOGRAM_DEFAULTS`.

Supports `SkinnedMesh` and `InstancedMesh`. Scene lights and fog are not used. The material is `transparent`, additive, `depthWrite: false`. Set `mesh.renderOrder` a bit above opaque scenery if it sorts oddly. Dispose with `material.dispose()` (it owns no textures or geometry).

## Performance notes

- One cheap fragment shader: a handful of `sin`/`cos`/`exp`/`pow`, no texture reads, no depth or screen texture, no loops.
- Additive overdraw is the real cost: double-sided meshes draw every surface twice. Use `cull_back` / `THREE.FrontSide` on big or many holograms.
- No sorting needed between holograms (additive is order independent), but keep them away from alpha-blended glass if order matters.
- Share one material across many meshes; use `time_offset` only when you need desync (that costs one material per variant).
- The flicker clock is global time, so all holograms stutter together unless `time_offset` differs.
