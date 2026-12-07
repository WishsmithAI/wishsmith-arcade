# rainbow_iridescent

View-angle thin-film rainbow pearl and soap-bubble iridescence with a soft
specular rim. One look, two engines:

| File | Target |
| --- | --- |
| `rainbow_iridescent.gdshader` | Godot 4.4+ `shader_type spatial;` (checked on 4.4.1 and 4.7.2) |
| `rainbow_iridescent.web.mjs` | Three.js WebGL2, zero-dependency ES module, named exports only |
| `demo_snippet.md` | Copy-paste integration for both |

Original MIT code. No textures, no imports, no network access: the swirling
film thickness comes from a small procedural noise inside the shader.

## How it works

A thin film of thickness `d` (nm) and refractive index `n` reflects light from
its top and bottom surface. The two reflections interfere according to the
optical path difference

```
OPD = 2 * n * d * cos(theta_t)        sin(theta_t) = sin(theta_view) / n
```

and each colour channel (650, 532, 450 nm) gets its own phase, which gives the
classic rainbow that slides across the surface as the view angle or the
thickness changes. The thickness itself wobbles with animated, domain-warped
value noise sampled in object space, so the colours swirl slowly like a real
bubble. A fresnel rim (`rim_power`) adds the soft pale edge glow.

## Parameters

The Godot uniform name is on the left, the Three.js option key on the right.
Both engines use the same units and defaults.

| Godot uniform | Web option | Default | Meaning |
| --- | --- | --- | --- |
| `base_color` | `baseColor` | pearl white | Surface colour under the film (alpha is multiplied into the final alpha) |
| `surface_roughness` | `roughness` | 0.14 | Highlight width |
| `surface_metallic` | `metallic` | 0.15 | Tints the highlight with the film colour |
| `surface_specular` | `specular` | 0.7 | Highlight strength |
| `film_thickness` | `filmThickness` | 420 | Centre film thickness in nm. 150 to 350 pastel, 400 to 800 full rainbow |
| `film_thickness_variation` | `filmThicknessVariation` | 260 | +/- nm swing driven by noise |
| `film_ior` | `filmIor` | 1.33 | 1.33 soap, 1.5 pearl or glass |
| `iridescence` | `iridescence` | 0.9 | How much film colour replaces the base colour |
| `film_saturation` | `filmSaturation` | 1.15 | Colour punch of the film |
| `hue_shift` | `hueShift` | 0 | Phase offset, one full cycle = 1 |
| `gravity_drain` | `gravityDrain` | 0 | nm per object-space unit of Y (thin film at the top, like a real bubble) |
| `noise_scale` | `noiseScale` | 2.2 | Size of the swirl pattern |
| `noise_strength` | `noiseStrength` | 0.85 | How much noise moves the thickness |
| `swirl` | `swirl` | 0.7 | Domain-warp amount (how twisty the pattern is) |
| `swirl_speed` | `swirlSpeed` | 0.18 | Animation speed |
| `rim_power` | `rimPower` | 3.0 | Fresnel exponent, higher = thinner rim |
| `rim_intensity` | `rimIntensity` | 0.75 | Rim brightness |
| `rim_color` | `rimColor` | pale blue | Rim tint |
| `film_glow` | `filmGlow` | 0.35 | Film colour added as emission so it survives dim lighting |
| `bubble_mode` | `bubbleMode` | false | See-through centre, stronger edge |
| `bubble_alpha_center` | `bubbleAlphaCenter` | 0.10 | Alpha facing the camera (bubble mode) |
| `bubble_alpha_edge` | `bubbleAlphaEdge` | 0.80 | Alpha at the silhouette (bubble mode) |
| `opacity` | `opacity` | 1.0 | Global alpha multiplier |

Web-only extras: `lightDirection` (world-space `[x, y, z]`), `lightColor`,
`ambientColor` (the Godot shader uses the scene lights instead), `baseAlpha`,
`side`, `depthWrite`, `time`.

## Web API (named exports only)

- `createIridescentMaterial(THREE, opts)` returns a `THREE.ShaderMaterial`
  (GLSL ES 3.00 / WebGL2). Pass the vendored `three.module.js` namespace.
- `updateIridescentMaterial(material, dt)` advances the swirl animation. It
  accepts one material or an array of them.
- `setIridescentParams(THREE, material, patch)` changes any option later and
  re-evaluates transparency and sidedness when `bubbleMode` or `opacity` change.
- `sampleThinFilm(thicknessNm, cosView, ior, hueShift, saturation)` CPU
  version of the film colour, useful for UI swatches.
- `IRIDESCENT_PARAMS`, `IRIDESCENT_DEFAULTS`, `IRIDESCENT_VERTEX`,
  `IRIDESCENT_FRAGMENT`, `IRIDESCENT_VERSION` for tooling.

The module imports nothing and does nothing at import time (no DOM access), so
it is safe to load in Node for tests. The fragment shader ends with the
standard tone-mapping and colour-space chunks, so it follows the renderer's
ACES Filmic and sRGB output settings.

Colour options accept a hex number, a CSS-style string, a `THREE.Color`, or a
linear `[r, g, b]` array.

## Notes and tips

- **Godot transparency:** the shader always writes `ALPHA`, so Godot puts it in
  the transparent pass even when `bubble_mode` is off. For a fully opaque pearl
  on a hot path, delete the `ALPHA` line (and `bubble_mode` block) in a copy.
- **Godot culling:** the shader uses `cull_back`. For a bubble seen from inside,
  change it to `cull_disabled`; Godot flips the normal on back faces for you.
- **Web bubbles:** `bubbleMode: true` sets `transparent = true`,
  `depthWrite = false` and `side = DoubleSide` (the back face normal is flipped
  with `gl_FrontFacing`). Override with the `side` / `depthWrite` options.
- **Object-space noise:** the swirl is anchored to the mesh, not the screen, so
  a bubble can spin and keep its pattern. Scale the mesh via the node
  transform rather than the geometry for matching Godot and Three.js looks.
- **Unit-radius meshes:** `gravity_drain` assumes object-space Y roughly in
  -1..1; scale it for bigger meshes.

## Verification record

- `node --check` on the module and a Node import test with a mock `THREE`
  (factory returns a `ShaderMaterial` with the expected uniforms, bubble mode
  flips transparency, `update` advances `uTime`).
- A real WebGL2 compile with the vendored three.js (r187) in headless Chrome:
  both the solid and bubble variants link with zero shader errors and
  `gl.getError() == 0`.
- Godot 4.4.1 and 4.7.2: shader loaded onto a `ShaderMaterial` on a
  `MeshInstance3D`, run headless and on a real Vulkan device, parameters
  changed at runtime. No shader errors, no script errors.
