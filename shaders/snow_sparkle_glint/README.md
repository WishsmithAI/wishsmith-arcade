# Snow Sparkle Glint (Godot 4.4+ and Three.js WebGL2)

Stylized alpine snow: a soft wrapped diffuse with a cool blue shadow tint, a faint icy rim and
view-dependent micro-facet glints that twinkle as the camera, the light or the clock moves.
MIT licensed, original code, zero dependencies.

| File | Purpose |
|------|---------|
| `snow_sparkle_glint.gdshader` | Godot `spatial` shader (diffuse + glints done in `light()`) |
| `snow_sparkle_glint.web.mjs` | Three.js ES module, zero imports, `THREE` is passed in |
| `demo_snippet.md` | Copy-paste minimal scenes for both engines |

## What it looks like

- Lit snow reads near-white with a gentle wrap, so the terminator is soft and snowy rather than
  hard-edged. Where the surface turns from the light (or sits in a cast shadow, in Godot) it
  slides to a cool blue `shadow_tint`.
- Thousands of tiny white-blue sparkle dots sit on the surface. A dot lights up only when its
  hidden ice facet mirrors the light into your eye, so walking or orbiting makes different
  sparkles fire and die. Each facet also drifts and pulses slowly, so a still frame shimmers.
- A cool rim light brightens snow banks and silhouettes on the lit side.

How a glint works: the surface position is cut into a 3D grid (cell edge `glint_size`). Each cell
hashes to a random facet normal and a jittered dot centre; `glint_density` of the cells hold a
facet. The facet fires with `pow(dot(facet, halfVector), glint_sharpness)` and is masked to a round
dot of radius 0.4 cells. Glints fade out with distance (`glint_fade_distance`) so far snow does not
shimmer at sub-pixel scale.

## Install

- Godot: put `snow_sparkle_glint.gdshader` anywhere under `res://`, for example
  `res://shaders/snow_sparkle_glint/`.
- Web: keep `snow_sparkle_glint.web.mjs` at `./shaders/snow_sparkle_glint/` and import it with a
  relative path. The module imports nothing; it only needs the `THREE` namespace you pass in.

## Uniforms (same names and defaults in Godot and Three.js)

| Uniform | Type / range | Default | What it does |
|---------|--------------|---------|--------------|
| `snow_color` | color | (0.93, 0.96, 1.0) | Base snow colour |
| `shadow_tint` | color | (0.42, 0.56, 0.86) | Light multiplier where the surface faces away from / is shadowed from the light |
| `wrap_amount` | 0..1.5 | 0.5 | Wrapped diffuse: 0 = Lambert, higher = softer terminator |
| `glint_color` | color | (0.9, 0.97, 1.0) | Colour of the sparkles |
| `glint_density` | 0..1 | 0.55 | Fraction of grid cells that hold an ice facet |
| `glint_size` | 0.005..0.5 | 0.07 | Grid cell edge in world units; dot radius is 0.4 of it |
| `glint_intensity` | 0..16 | 4.0 | Peak glint brightness (HDR; blooms with Glow) |
| `glint_sharpness` | 4..512 | 50.0 | Facet lobe exponent: higher = rarer, tighter sparkles |
| `facet_spread` | 0..1 | 1.0 | 0 = facets follow the surface (mirror glare), 1 = random crystal orientation |
| `glint_fade_distance` | 1..200 | 35.0 | Glints fade to nothing over the last half of this distance |
| `object_space_glints` | bool | false | Cell grid follows the object instead of the world |
| `twinkle_speed` | 0..8 | 0.8 | Speed of the per-facet drift and pulse; 0 freezes it |
| `twinkle_depth` | 0..1 | 0.6 | How strongly glints blink (0 = steady) |
| `rim_color` | color | (0.72, 0.86, 1.0) | Rim colour |
| `rim_brightness` | 0..3 | 0.45 | Rim strength (0 = off) |
| `rim_power` | 0.5..8 | 3.0 | Rim falloff exponent: higher = thinner |

Colours are sRGB in both targets (Godot `source_color`; Three.js hex numbers, CSS strings or
`THREE.Color`). The Three.js uniforms hold `THREE.Color` for colours (alpha is not used).

Three.js extras: `light_dir` (vec3, pointing TOWARD the light, world space), `light_color`
(colour already multiplied by intensity), `ambient_color` (flat ambient, multiplied by the snow
colour) and `time` (seconds).

## Godot 4.4+ usage

Create a `ShaderMaterial` with `snow_sparkle_glint.gdshader` and assign it as `material_override`
(or a surface material) on a `MeshInstance3D`.

```gdscript
var snow := ShaderMaterial.new()
snow.shader = load("res://shaders/snow_sparkle_glint/snow_sparkle_glint.gdshader")
snow.set_shader_parameter("glint_intensity", 5.0)
ground.material_override = snow
```

Lighting is real: the shader works in `light()`, so it reacts to every `DirectionalLight3D`,
`OmniLight3D` and `SpotLight3D` and to their shadows (`ATTENUATION`). Tips:

- Keep ambient light low (energy 0.2 to 0.5); the engine adds it on top of the shadow tint.
- Enable Glow in the `Environment` and raise `glint_intensity` for bloomy sparkles.
- The shadow tint is a multiplier applied per light, so several lights add several tints.
- Use `object_space_glints = true` on moving or rotating objects so sparkles travel with them.
- Verified compiling and rendering on Forward+ (Vulkan) and Compatibility (OpenGL 3.3) in 4.4.1
  and 4.7.2. The shader sends data from `fragment()` to `light()` through `varying`s.

## Three.js usage

```js
import * as THREE from './vendor/three.module.js';
import { createSnowSparkleMaterial, updateSnowSparkleMaterial } from './shaders/snow_sparkle_glint/snow_sparkle_glint.web.mjs';

const snow = createSnowSparkleMaterial(THREE, { glintIntensity: 5, lightIntensity: 1 });
mesh.material = snow;

// every frame: clock + the one directional light (colour and direction are copied)
updateSnowSparkleMaterial(snow, clock.getElapsedTime(), sunLight);
```

`opts` are the camelCase uniform names (`snowColor`, `shadowTint`, `wrapAmount`, `glintColor`,
`glintDensity`, `glintSize`, `glintIntensity`, `glintSharpness`, `facetSpread`,
`glintFadeDistance`, `objectSpaceGlints`, `twinkleSpeed`, `twinkleDepth`, `rimColor`,
`rimBrightness`, `rimPower`) plus `lightDir`, `lightColor`, `lightIntensity`, `ambientColor`,
`ambientIntensity`, `fog`, `side`, `name`. Every key is optional.

`updateSnowSparkleMaterial(material, timeSeconds, light)`: `light` may be a `THREE.DirectionalLight`
(direction = position minus target, colour times intensity), a `THREE.Vector3` or `[x, y, z]`
pointing TOWARD the light, or omitted to keep the current light. Call
`disposeSnowSparkleMaterial(material)` (just `material.dispose()`) when you are done; the material
owns no textures, and one instance can be shared by many meshes.

Differences from the Godot version: one directional light only, no shadow maps (cast shadows do
not tint), no skinning, morph targets or instancing, flat `ambient_color` instead of engine
ambient. Fog (`scene.fog`) is supported. Tone mapping and sRGB output follow the renderer settings.

## Performance notes

- One cell hash pair (two `vec3` hashes) per pixel plus a handful of `sin` calls; no textures, no
  loops, no extra passes. Cheaper than a texture-based glitter on most GPUs.
- The glint is evaluated per light in Godot (inside `light()`); keep the number of lights on snow
  small, or fade it by lowering `glint_fade_distance`.
- Very small `glint_size` on a distant, high-resolution screen causes shimmer; the distance fade
  hides it. If sparkles look too sparse or dense, change `glint_sharpness` first, then
  `glint_density`.
- World-space cells use large coordinates on huge maps; if sparkles start to look noisy past a few
  kilometres from the origin, switch on `object_space_glints` or recentre the world.

## MIT

Original code, MIT licensed.
