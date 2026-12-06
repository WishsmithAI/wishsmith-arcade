# Toybox VFX Bursts

Additive, fully procedural hit effects for goals, jumps, coin pickups and punchy impacts.
One billboard quad, four looks, zero textures. MIT License - Wishsmith.

| Mode | Name | Look | Good for |
|------|------|------|----------|
| 0 | starburst | spinning rays + hot core, rays grow with an out-expo curve | goals, big wins |
| 1 | shockwave ring | thin expanding ring with halo, echo ring and soft fill | jump landings, bumps, ground slams |
| 2 | squash flash | squashing/stretching blob + anamorphic streak | hits, stomps, bonks |
| 3 | coin sparkle | rotating 4-point star + 6 twinkling dots | coins, pickups, stars |

Files:

- `toybox_vfx_bursts.gdshader` - Godot 4.4+ `shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never;`
- `toybox_vfx_bursts.web.mjs` - Three.js (WebGL2) module, zero imports, `THREE` is passed in
- `demo_snippet.md` - copy-paste minimal scenes

## Parameters

Godot uniform names on the left, Three.js option names (`opts` of `createBurstMaterial` / `spawn`) on the right.

| Godot uniform | Three.js option | Range / default | Meaning |
|---------------|-----------------|-----------------|---------|
| `mode` (int) | `kind` / `mode` | 0..3 / `'starburst'` | 0 starburst, 1 ring, 2 squash flash, 3 coin sparkle |
| `progress` | `progress` | 0..1 / 0 | Animation time. Drive it from a Tween, AnimationPlayer or `update(dt)`. |
| `auto_play` | `autoPlay` | bool / off | Animate from `TIME` instead of `progress` (use for previews and looping auras). |
| `auto_loop` | `loop` | bool / on | Loop when `auto_play` is on; off holds at the end (invisible). |
| `auto_duration` | `duration` | 0.05..10 s / 0.7 | Seconds per cycle for `auto_play`. In Three.js `duration` is also the pooled burst lifetime. |
| `auto_offset` | `autoOffset` | seconds / 0 | Phase shift for `auto_play` so several bursts do not pulse in sync. |
| `ease_mode` (int) | `ease` | 0..4 / 0 | 0 out_expo, 1 out_cubic, 2 out_back, 3 out_elastic, 4 linear. Shapes growth (not the fade). |
| `fade_power` | `fadePower` | 0.25..4 / 1.5 | Fade-out curve: alpha multiplier is `(1 - progress) ^ fade_power`. |
| `intensity` | `intensity` | 0..8 / 2 | Color multiplier. Values above 1 are HDR (pairs well with glow). |
| `color_a` | `colorA` (or `color`) | color | Body / outer color. Three.js takes a hex number, css string or `THREE.Color`. |
| `color_b` | `colorB` | color | Hot core color (usually near white). |
| `ray_count` (int) | `rayCount` | 3..32 / 12 | Starburst rays. |
| `ring_thickness` | `ringThickness` | 0.01..0.5 / 0.14 | Ring width in quad units (quad edge = 1). Thins as the ring expands. |
| `softness` | `softness` | 0..1 / 0.35 | 0 crisp cartoon edges, 1 airy glow. |
| `spin` | `spin` | -4..4 / 0.25 | Turns over the burst (starburst rays, sparkle star). |
| `billboard` | `billboard` | bool / on | Face the camera. Off keeps the node orientation (flat ground rings). |
| - | `size` | world units | Quad size. In Godot, scale the `MeshInstance3D` instead. |
| - | `depthTest` | bool / on | `false` draws the burst over everything. In Godot add `depth_test_disabled` to `render_mode`. |

Effect fits inside the quad: `size` is the full diameter at the end of the burst.

### Billboard trick (documented in the shader)

Godot: in `vertex()` the shader rebuilds `MODELVIEW_MATRIX` as
`VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3])`
(camera rotation, node position) and multiplies the node scale back in from the lengths of the model basis vectors.
Three.js: the vertex shader takes the node origin in view space and offsets the quad corners along view X/Y,
so no CPU `lookAt` is needed and pooled meshes stay cheap.

## Godot 4.4+

Put the quad on a `MeshInstance3D` (1x1 `QuadMesh`, any size - scale the node), assign a `ShaderMaterial` with this shader.

**Preview / loop in the editor:** tick `auto_play`, set `auto_duration`. `TIME` is global, so
`auto_play` is meant for ambient loops and previews. For one-shot gameplay hits, drive `progress` yourself.

**AnimationPlayer:** key the material parameter track `shader_parameter/progress` from 0 to 1 (use `Cubic`/`Linear`
interpolation; the shader already applies the out-expo growth, so keep the track linear).

**Tween + `queue_free` (self-cleaning burst):**

```gdscript
extends Node3D

const BURST_SHADER := preload("res://shaders/toybox_vfx_bursts/toybox_vfx_bursts.gdshader")

## Spawns a self-cleaning burst. mode: 0 starburst, 1 ring, 2 squash flash, 3 coin sparkle.
func spawn_burst(pos: Vector3, mode: int = 0, size: float = 2.0, duration: float = 0.6,
		color_a: Color = Color(1.0, 0.62, 0.12), color_b: Color = Color(1.0, 0.97, 0.8)) -> MeshInstance3D:
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE
	var mat := ShaderMaterial.new()
	mat.shader = BURST_SHADER
	mat.set_shader_parameter("mode", mode)
	mat.set_shader_parameter("color_a", color_a)
	mat.set_shader_parameter("color_b", color_b)
	mat.set_shader_parameter("progress", 0.0)
	var mi := MeshInstance3D.new()
	mi.mesh = quad
	mi.material_override = mat
	mi.scale = Vector3.ONE * size
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	mi.global_position = pos
	var tw := create_tween()
	tw.tween_property(mat, "shader_parameter/progress", 1.0, duration)
	tw.tween_callback(mi.queue_free)
	return mi
```

Call sites:

```gdscript
spawn_burst(goal.global_position + Vector3.UP, 0, 5.0, 0.9)                 # goal starburst
spawn_burst(player.global_position, 1, 2.2, 0.4)                            # jump / landing ring
spawn_burst(coin.global_position, 3, 1.4, 0.5, Color(1.0, 0.8, 0.2))        # coin sparkle
spawn_burst(enemy.global_position + Vector3.UP, 2, 2.4, 0.3)                # hit flash
```

Tips:

- Each burst needs its own `ShaderMaterial` (the Tween writes `progress`), as above. For heavy use, keep a small pool of
  nodes and reset `progress` to 0 instead of creating nodes.
- Flat ground shockwave: set `billboard` to false and rotate the quad -90 degrees on X.
- Stack bursts (starburst + ring + flash) with a few frames of delay for a goal celebration.
- The shader outputs `ALBEDO * ALPHA` with `blend_add`; bursts never darken the scene, and `intensity` > 1 feeds glow.
- Verified on Godot 4.4.1 (Forward+ and Compatibility).

## Three.js (WebGL2)

`THREE` is always passed in. In a Wishsmith web build the module sits next to the other helpers:

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createBurstSystem, squashFlashObject } from './shaders/toybox_vfx_bursts/toybox_vfx_bursts.web.mjs';

const bursts = createBurstSystem(THREE, scene, { poolSize: 32 });

bursts.spawnGoal(goalPos);                      // starburst + two rings + flash + sparkles
bursts.spawnJump(player.position);              // flat ground ring + puff flash
bursts.spawnCoin(coin.position);                // sparkle + small ring
bursts.spawnHit(enemy.position);                // squash flash + red-orange starburst
bursts.spawn('ring', pos, { size: 3, colorA: 0xff66cc, duration: 0.5 }); // custom

function frame(dt) {
  bursts.update(dt);                            // advances every active burst, hides finished ones
}
```

API:

| Function | Returns | Notes |
|----------|---------|-------|
| `createBurstMaterial(THREE, opts)` | `ShaderMaterial` | Additive, transparent, `depthWrite: false`, `DoubleSide`. `userData.setProgress(t)`, `setKind(k)`, `tick(dt)` (advances `uTime` for `autoPlay`). |
| `createBurstMesh(THREE, opts)` | `Mesh` | Billboarded in the vertex shader. `opts.size`, `opts.position`, `opts.geometry` (share one PlaneGeometry), `opts.material`. |
| `createBurstSystem(THREE, scene, opts)` | `{ spawn, spawnGoal, spawnJump, spawnCoin, spawnHit, update, clear, activeCount, poolSize, dispose }` | Pool of `poolSize` meshes (default 32) created once. `spawn(kind, position, opts)` takes `'starburst' \| 'ring' \| 'squash_flash' \| 'coin_sparkle'` and a Vector3, `{x,y,z}` or `[x,y,z]`; extra options: `delay`, `duration`, `flat`, `ox/oy/oz`. When the pool is full the oldest burst is recycled. Presets accept `{ scale, intensity, colorA, colorB }`. |
| `squashFlashObject(object3d, t, opts)` | the object | `t` 0..1. Damped squash/stretch around the object's first-seen scale plus a white emissive flash; restores exactly at `t = 0` / `t >= 1`. `opts`: `amount` 0.35, `flash` 1.5, `wobble` 2.5, `cloneMaterials` true. |
| `ease(name, t)` | number | `out_expo`, `out_cubic`, `out_back`, `out_elastic`, `linear` (`EASINGS` lists them). |

`squashFlashObject` example (drive `t` from a timer when the player lands or gets hit):

```js
let hitT = 1;
function onHit() { hitT = 0; bursts.spawnHit(mesh.position); }
function frame(dt) {
  if (hitT < 1) { hitT = Math.min(1, hitT + dt / 0.45); squashFlashObject(mesh, hitT); }
}
```

Notes:

- Colors are treated as linear `THREE.Color` values and passed through three's `colorspace_fragment` chunk, so they match the rest of a color-managed scene.
- Bursts are `renderOrder` 10 and test depth but never write it. Pass `depthTest: false` (material/mesh) for always-on-top.
- Pooled bursts are driven by `update(dt)`; for a single mesh with `autoPlay: true`, call `material.userData.tick(dt)` each frame.
- Verified: constructed and pooled headlessly in Node against the real Three.js module, and rendered in a WebGL2 context (shader compiles, all four modes draw).
