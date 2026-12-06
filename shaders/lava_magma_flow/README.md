# lava_magma_flow

Glowing magma fissures crawling over a dark cooled crust, with a gentle heat ripple in the geometry. Fully procedural (no textures). Same look in two engines:

| File | Engine |
|---|---|
| `lava_magma_flow.gdshader` | Godot 4.4+ (`shader_type spatial;`, Forward+ / Mobile / Compatibility) |
| `lava_magma_flow.web.mjs` | Three.js (WebGL2, `ShaderMaterial`, zero imports, `THREE` passed in) |

License: MIT (Wishsmith).

## What it looks like

- **Dual-scrolling veins**: two fractal value-noise layers (different scale, rotation and scroll direction) are thresholded around their 0.5 contour into thin bright cracks. As the layers slide over each other the cracks drift, merge and split.
- **Emission-driven**: vein heat is mapped from `magma_cool` (edges) to `magma_hot` (core) and written as HDR emission, so it blooms and reacts to ACES tone mapping and Godot glow. Raise `emission_strength` for white-hot cores.
- **Dark crust**: mottled, rough, nearly black rock; veins make it glossier and swallow the albedo. A soft glow halo bleeds heat into the crust beside each crack, and a slow pulse makes the temperature breathe.
- **Vertex heat ripple**: three travelling sines in model space push vertices along the normal (or up). Crests run slightly hotter.

## Uniforms (identical names and defaults in both engines)

Colours are sRGB in the inspector / options and linear inside the shader.

| Uniform | Default | Meaning |
|---|---|---|
| `crust_color` | `#1b1210` | Cooled rock colour |
| `crust_variation` | 0.6 | Strength of the static crust mottling |
| `roughness` | 0.85 | Crust roughness (veins are glossier) |
| `magma_cool` | `#e8300a` | Vein edge / low heat colour |
| `magma_hot` | `#ffd24a` | Vein core / full heat colour |
| `emission_strength` | 2.4 | HDR emission multiplier (2-5 is typical) |
| `layer_b_strength` | 0.8 | Brightness of the second layer vs the first |
| `halo_strength` | 0.35 | Heat glow leaking into the crust |
| `pulse_strength` / `pulse_speed` | 0.3 / 0.6 | Temperature breathing amount / rate |
| `mapping_mode` | 0 | 0 = UV, 1 = world XZ (seamless ground, terrain) |
| `flow_speed_a` / `flow_speed_b` | 0.06 / 0.045 | Layer scroll speed (noise cells per second per `vein_scale`) |
| `flow_direction_a` / `flow_direction_b` | (1, 0.3) / (-0.45, 1) | Layer scroll directions |
| `time_offset` | 0 | Phase offset so meshes do not animate in lockstep |
| `vein_scale` | 4.0 | Noise cells per UV unit (or per metre in world mode) |
| `vein_width` | 0.045 | Thickness of the glowing band |
| `vein_sharpness` | 0.65 | 0 = smoky soft edges, 1 = crisp cracks |
| `ripple_amplitude` | 0.02 | Vertex displacement in model units |
| `ripple_frequency` | 3.0 | Ripple spatial frequency (model space) |
| `ripple_speed` | 1.0 | Ripple animation speed |
| `ripple_up_mix` | 0.0 | 0 = along normal, 1 = along model +Y |
| `ripple_heat` | 0.25 | Extra heat on ripple crests |

Web-only extras (Godot lights the crust through the engine): `light_direction` (0.4, 0.8, 0.35), `light_color`, `ambient_color`, plus the `u_time` clock.

## Godot 4.4+

1. Assign a `ShaderMaterial` with `lava_magma_flow.gdshader` as `material_override` (or surface material) on any mesh. Planes and ground tiles want subdivision (48-128) so the ripple is smooth.
2. Use a `WorldEnvironment` with `tonemap_mode = TONE_MAPPER_ACES` and glow enabled for the full look.
3. Meshes with clean UVs: leave `mapping_mode = 0`. Ground and terrain: `mapping_mode = 1` and `vein_scale` around 0.5-1.0.
4. Uses Godot `TIME`; set `time_offset` per instance to desynchronise.

## Three.js (WebGL2)

```js
import * as THREE from 'three';
import { createMagmaMaterial, updateMagmaMaterial } from './lava_magma_flow.web.mjs';
```

| Export | Purpose |
|---|---|
| `createMagmaMaterial(THREE, opts = {})` | Returns a `THREE.ShaderMaterial`. Options: camelCase (`crustColor`, `magmaHot`, `flowSpeedA` ...) or the exact Godot uniform name. |
| `updateMagmaMaterial(material, timeSeconds)` | Per-frame clock update. |
| `setMagmaParams(material, params)` | Change options at runtime; returns how many were applied. |
| `disposeMagmaMaterial(material)` | Free the GPU program when finished (the material owns no textures). |
| `MAGMA_DEFAULTS` | Default option values keyed by uniform name. |

The material outputs linear HDR colour and includes three's tone-mapping and colour-space chunks, so set `renderer.toneMapping = THREE.ACESFilmicToneMapping` for the same bloom-to-white behaviour. It is not a lit three material: the crust uses a built-in directional light (`light_direction`, `light_color`, `ambient_color`). Fog and shadows are not applied. For `mapping_mode: 1` the geometry must be in world units.

## Performance notes

- Per fragment: 3 fbm evaluations of 3 octaves (two vein layers plus crust mottling) plus 1 noise tap for the pulse, 10 value-noise evaluations (40 hashes) in total and no texture fetches. Cheap on desktop; on mobile lower `vein_scale` or cut the octave loop count from 3 to 2 in both files.
- Vertex cost is three `sin` calls. Set `ripple_amplitude = 0` to make it effectively free.
- The hash is sine-free, so it is stable on mobile GPUs at large coordinates; `time_offset` and long play sessions stay precise because scrolling is added in noise space.
- One material instance per look; reuse it across meshes and call `updateMagmaMaterial` once per frame.
