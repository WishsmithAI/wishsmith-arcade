# cozy_water_caustics

Soft, toy-box water for ponds, pools, harbors and puddles. Same look in two engines:

| File | Engine |
|---|---|
| `cozy_water_caustics.gdshader` | Godot 4.4+ (`shader_type spatial;`, Forward+ / Mobile / Compatibility) |
| `cozy_water_caustics.web.mjs` | Three.js (WebGL2, `ShaderMaterial`, zero imports, `THREE` passed in) |

License: MIT (Wishsmith).

## What you get

- **Dual-scrolling caustics**: two Voronoi web layers at different scales, rotations and scroll directions, multiplied and averaged into the classic crossing caustic web. Drawn as a shimmer on the surface and projected onto the seabed.
- **Soft depth tint**: shallow-to-deep color gradient (real water depth in Godot, shore distance field in Three.js).
- **Shore foam**: noise-broken, breathing foam band along the shoreline.
- **Gentle vertex bob**: sum of three sines on Y with an analytic normal (no normal map, no texture).
- **Fresnel sky tint** (horizon to zenith) and a **cheap sparkling sun glint**.
- No textures required. Everything is procedural.

## Godot 4.4+

1. Add a flat `PlaneMesh` (subdivide width/depth to 48-128) or a `MeshInstance3D` with a flat top.
2. Create a `ShaderMaterial` and load `cozy_water_caustics.gdshader`, assign it as the surface material (or `material_override`).
3. Make sure something opaque sits under the water: seabed, rocks, pool floor. Caustics and foam appear on them automatically because the shader rebuilds the world position from the depth texture.
4. Set `sun_direction` to the direction pointing TOWARD your sun (world space) so the glint matches your `DirectionalLight3D`.

`render_mode` choices (already in the file):

| Mode | Why |
|---|---|
| `blend_mix` | Alpha blend; alpha fades the water into the scene at the shoreline. |
| `depth_draw_opaque` | Water is a transparent surface and never writes depth, so submerged props and particles sort correctly. |
| `cull_disabled` | The underside stays visible if the camera dips below the surface (it gets a flat deep tint). |
| `diffuse_lambert` | Albedo is black; body color is emitted, only specular is lit. Cheapest diffuse. |
| `specular_schlick_ggx` | Cheapest specular; works with sky reflection probes. |

Notes:
- Compatibility renderer: tick `compatibility_depth` (its depth range is -1..1).
- Use a uniform scale and keep the plane flat on XZ. Waves are evaluated in world XZ so neighbouring tiles line up.
- Looking at open sky behind the water with no geometry under it shows the deep color.
- The shader reads `hint_screen_texture` and `hint_depth_texture`, so it draws in the transparent pass automatically.

## Three.js (WebGL2)

```js
import * as THREE from 'three';
import { createWaterMesh, createCausticsFloorMesh, updateWater } from './cozy_water_caustics.web.mjs';
```

Exports:

| Function | Purpose |
|---|---|
| `createWaterMaterial(THREE, opts)` | Transparent `ShaderMaterial` (DoubleSide, no depth write, `time` uniform `uTime`). |
| `createWaterMesh(THREE, opts)` | Flat plane (`size`, `segments`, `position`) + water material. |
| `createCausticsFloorMaterial(THREE, opts)` | Seabed / pool floor material that receives the same caustic web, depth tint and shore mask. |
| `createCausticsFloorMesh(THREE, opts)` | Convenience horizontal plane for the floor material. |
| `createShoreDistanceTexture(THREE, opts)` | Bake a shore mask from `distanceAt(x, z)`; returns `{ texture, rect, maxDistance }`. |
| `updateWater(target, timeSeconds)` | Per-frame update. `target` = material, mesh, or a group; returns how many materials were driven. |
| `setWaterPalette(target, palette)` | Preset name (`cozyPond`, `tropical`, `mintLagoon`, `sunsetBay`, `twilight`, `swampy`) or an object with `shallow, deep, foam, skyTop, skyHorizon, sun, caustic`. |
| `setWaterParams(target, params)` | Change any option below at runtime. |
| `setWaterDepthTexture(target, depthTexture, o)` | Optional depth-buffer shoreline (see below). |
| `disposeWaterMaterial`, `disposeWaterMesh`, `disposeWater` | Free GPU resources. |
| `WATER_DEFAULTS`, `WATER_PALETTES`, `CAUSTICS_GLSL`, `SHORE_GLSL` | Data and GLSL chunks for custom shaders. |

Colors accept hex strings, numbers, `THREE.Color`, or `[r, g, b]` arrays (sRGB 0..1). Use the SAME caustic, shape and palette options for the water and the floor so the web and the pond outline line up.

### Shoreline without a depth buffer

The Three.js build needs no extra render target. Choose a shoreline source with `shape`:

| `shape` | Meaning |
|---|---|
| `'none'` (default) | No shore. Uniform depth tint, no foam, hard plane edge. |
| `'box'` | Analytic rectangle. `shapeCenter` `[x, z]`, `shapeHalfExtents` `[hx, hz]`. |
| `'circle'` | Analytic ellipse with the same two options. |
| `'map'` | A baked distance mask: pass `shoreMap` from `createShoreDistanceTexture`. Any outline, one tiny texture. |

`shapeMode`: `'pond'` (default) = water is inside the shape, foam rings the inside edge, water outside is clipped. `'island'` = the shape is land (foam rings an island; water inside is clipped).

### Optional depth-texture variant

For exact intersections with moving objects, render the scene without the water into a `WebGLRenderTarget` that has a `DepthTexture`, then:

```js
water.visible = false;
renderer.setRenderTarget(rt);          // rt.depthTexture = new THREE.DepthTexture(w, h)
renderer.render(scene, camera);
renderer.setRenderTarget(null);
water.visible = true;
setWaterDepthTexture(water, rt.depthTexture, { camera, width: w, height: h });
renderer.render(scene, camera);
```

Width/height are the drawing buffer size in pixels (`renderer.getDrawingBufferSize`). Perspective cameras only. Foam, depth tint and edge fade then use true view-space thickness (the shape is ignored). Pass `null` as the texture to go back. Costs one extra scene pass.

## Parameters

`Godot uniform` / `Three.js option` and defaults (Godot / Three.js). A dash means the parameter exists in only one engine.

| Godot uniform | Three.js option | Default | Meaning |
|---|---|---|---|
| `shallow_color` | `shallowColor` | `#80e3d4`-ish | Color of shallow water. |
| `deep_color` | `deepColor` | `#1e6e99`-ish | Color of deep water. |
| `foam_color` | `foamColor` | white | Foam color. |
| `sky_zenith` / `sky_horizon` | `skyTop` / `skyHorizon` | sky blues | Fresnel sky tint gradient. |
| `caustic_color` | `causticColor` | `#eaffff`-ish | Caustic light color. |
| `sun_color` / `sun_direction` | `sunColor` / `sunDirection` | warm white / `(0.4, 0.8, 0.3)` | Glint color and direction TOWARD the sun. |
| `time_scale` | `timeScale` | 1 | Global animation speed. |
| `bob_height` | `bobHeight` | 0.06 | Vertex bob amplitude (world units). |
| `bob_speed` | `bobSpeed` | 1 | Bob speed multiplier. |
| `bob_frequency` | `bobFrequency` | 1 | Bob spatial frequency (higher = shorter waves). |
| `detail_ripple` | `detailRipple` | 0.45 / 0.5 | Per-pixel ripple normal strength. |
| `caustic_scale` | `causticScale` | 0.9 | Caustic cells per world unit. |
| `caustic_speed` | `causticSpeed` | 0.35 | Caustic animation speed. |
| `caustic_dir_a` / `caustic_dir_b` | `causticDirA` / `causticDirB` | `(0.9, 0.3)` / `(-0.55, 0.8)` | Scroll direction of each layer (cells per second). |
| `caustic_layer_ratio` | `causticLayerRatio` | 1.3 | Layer 2 scale relative to layer 1. |
| `caustic_sharpness` | `causticSharpness` | 1.6 | Web line sharpness. |
| `caustic_strength` | `causticStrength` (floor) | 1.0 | Caustic strength on the seabed. |
| `surface_caustic` | `surfaceCaustic` | 0.16 / 0.18 | Caustic shimmer on the water surface. |
| `caustic_depth_falloff` | `causticDepthFalloff` (floor) | 0.35 | Caustics fade with depth. |
| `cheap_second_layer` | `quality: 'low'` | off / `'high'` | Cheap sine second layer (~2x faster). |
| `foam_width` | `foamWidth` | 0.55 / 0.7 | Foam band width (world units from shore). |
| `foam_breakup` | `foamBreakup` | 0.6 | Noise breakup of the foam. |
| `foam_cutoff` / `foam_softness` | `foamCutoff` / `foamSoftness` | 0.28 / 0.18 (JS 0.32 / 0.2) | Foam threshold and edge softness. |
| `foam_noise_scale` | `foamNoiseScale` | 2.2 | Foam noise density. |
| `foam_pulse_speed` | `foamPulseSpeed` | 1.4 | Foam breathing speed. |
| `foam_opacity` | `foamOpacity` | 0.95 | Foam opacity. |
| `fresnel_power` / `fresnel_strength` | `fresnelPower` / `fresnelStrength` | 3.0 / 0.7 | Sky tint at grazing angles. |
| `glint_power` / `glint_strength` / `glint_sparkle` | `glintPower` / `glintStrength` / `glintSparkle` | 220 / 1.4 / 0.6 | Sun glint tightness, brightness, sparkle. |
| `edge_fade` | `edgeFade` | 0.12 / 0.35 | Distance over which the water fades out at the shore. |
| `absorption` | `depthAbsorption` | 0.55 / 0.6 | Shallow-to-deep rate per world unit (Three.js: depth-texture mode only). |
| `shallow_opacity` / `deep_opacity` | `shallowAlpha` / `deepAlpha` | 0.30, 0.88 / 0.55, 0.92 | Body opacity. |
| `surface_alpha` | `opacity` | 1 | Global alpha. |
| `refraction_strength`, `depth_blur`, `body_brightness`, `water_roughness`, `compatibility_depth` | - | see shader | Godot only. |
| - | `depthBase` | 0.3 | Base shallow-to-deep mix with no shore (0 = shallow, 1 = deep). |
| - | `shoreGradient` | 3.0 | Distance from shore over which shallow becomes deep. |
| - | `shape`, `shapeMode`, `shapeCenter`, `shapeHalfExtents` | `'none'`, `'pond'`, `[0,0]`, `[8,8]` | Analytic shoreline. |
| - | `shoreMap`, `shoreMapRect`, `shoreMaxDistance` | - | Baked shoreline mask. |
| - | `palette` | - | Preset name or object applied at creation. |
| - | `fog` | false | Support `scene.fog` (water and floor). |

Floor-only options (Three.js): `baseColor`, `map` (a color texture), `mapRepeat`, `waterLevel` (world Y of the surface), `floorAbsorption`, `tintAmount`, `causticStrength`, `causticDepthFalloff`.

## Performance notes

- The caustic web is the main cost: each layer does a 3x3 Voronoi search (about 18 hash lookups per call). The water evaluates it twice in Godot (surface + seabed) and once in Three.js; the floor once.
- Cheap mode: `cheap_second_layer = true` (Godot) / `quality: 'low'` (Three.js) swaps the second Voronoi layer for a sine pattern, roughly halving caustic cost with a slightly softer web.
- Lower `caustic_scale`, or shrink the pond, to touch fewer pixels. Foam and glint are a few noise reads.
- Three.js: 64-96 segments are plenty for a 20-40 unit plane; the bob is low frequency. The water draws in the transparent pass, one draw call, and uses no render target unless you opt into the depth variant.
- Godot: `hint_screen_texture` forces a screen copy once per frame, shared by every transparent surface that reads it. Keep to one big water plane instead of many small ones when possible.
- On mobile GPUs, prefer `highp` hardware, keep fog off, and use `quality: 'low'`.
