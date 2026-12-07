# paper_craft_fold

Crisp origami / cardboard faceted look, as one dual-target shader pack.
MIT, original work. No textures, no extra geometry, no dependencies.

| File | Target |
| --- | --- |
| `paper_craft_fold.gdshader` | Godot 4.4+ `shader_type spatial;` (checked on 4.4.1 and 4.7.2) |
| `paper_craft_fold.web.mjs` | Three.js, WebGL2 / GLSL ES 3.00, zero-dep ES module |
| `demo_snippet.md` | copy-paste integration for both engines |

## What you get

- **Flat facets.** The surface normal is rebuilt per pixel from screen-space
  derivatives of the view-space position, so every triangle shades as one flat
  paper face, whatever the mesh normals say.
- **Crease lines.** Anti-aliased fold lines run across object space in two
  crossing (diagonal) pleat directions. Line width is measured in screen
  pixels, and lines fade out once pleats shrink below about two pixels.
  Where the flat facet normal departs from the mesh's smooth vertex normal
  (the corners of low-poly facets) the paper is darkened a little extra.
- **Two-tone fold bands.** A soft triangle-wave stripe plus a stable per-facet
  tint blend `paper_color` and `paper_color_b`.
- **Paper grain.** Fine value-noise tooth plus stretched fibre streaks, fixed
  to object space so the grain sticks to the model.
- **Soft toon-ish light.** A smooth stepped ramp. In Godot it lives in a
  custom `light()` function; on the web it uses one built-in directional light
  plus an ambient colour, so no scene lights are needed.

## Uniforms

Godot names are snake_case; web options are camelCase and the web uniforms are
the same names with a `u` prefix (`creaseWidth` -> `uCreaseWidth`).

| Godot | Web option | Meaning |
| --- | --- | --- |
| `paper_color` | `paperColor` | base paper colour |
| `paper_color_b` | `paperColorB` | second tone for fold bands and facet tint |
| `facet_tint` | `facetTint` | per-facet tone variation (0..1) |
| `facet_contrast` | `facetContrast` | light/shade contrast between facets (0..2) |
| `toon_softness` | `toonSoftness` | softness of the light ramp edge |
| `paper_lift` | `paperLift` | self-lit floor so shadows never go black |
| `crease_color` | `creaseColor` | crease line colour |
| `crease_width` | `creaseWidth` | crease line width in screen pixels |
| `crease_strength` | `creaseStrength` | crease opacity (0..1) |
| `fold_cross` | `foldCross` | strength of the second, diagonal pleat set |
| `edge_darken` | `edgeDarken` | extra darkening at facet corners on smooth-normal meshes |
| `fold_band_scale` | `foldBandScale` | pleats per object-space unit (0 turns folds off) |
| `fold_band_strength` | `foldBandStrength` | how strongly bands push toward `paper_color_b` |
| `fold_band_dir` | `foldBandDir` | pleat direction in object space |
| `fold_band_offset` | `foldBandOffset` | slides the pleats along that direction |
| `grain_scale` | `grainScale` | grain frequency per object-space unit |
| `grain_strength` | `grainStrength` | fine tooth amount |
| `fiber_strength` | `fiberStrength` | fibre streak amount |

Web-only options: `lightDir` (world-space direction pointing toward the
light), `lightColor`, `ambientColor`, `bandDrift` (pleat offset units per
second, used by `update`), `side`, `toneMapped`.

## Web API

```js
createPaperCraftMaterial(THREE, opts?) -> THREE.ShaderMaterial
updatePaperCraftMaterial(material, dt)   // also exported as `update`
setPaperCraftOptions(THREE, material, opts)
PAPER_CRAFT_DEFAULTS, PAPER_CRAFT_VERTEX, PAPER_CRAFT_FRAGMENT
```

Pass the namespace from the vendored `three.module.js`. Colours accept a hex
number, a CSS string, a `THREE.Color`, or an `[r, g, b]` array. The material
includes the stock tone-mapping and colour-space chunks, so it follows the
renderer's tone mapping and output colour space (ACES Filmic plus sRGB output
works as expected).

## Honest limits

- Fold lines are procedural (object-space pleats), not extracted from mesh
  edges. Pixel shaders cannot see triangle borders without extra vertex data,
  and derivative tricks do not survive 2x2 quad helper extrapolation, so the
  pack does not pretend to outline arbitrary mesh edges. The flat facet
  shading itself already makes real mesh edges read as folds.
- `edge_darken` only does something on meshes that carry smooth vertex
  normals. On hard-edged meshes (for example a box) the facet normal equals
  the vertex normal and the term is zero.
- The facet id used for tint and fibre direction is derived from the
  object-space normal, so two facets with the same orientation share a tone.
- Web materials do not respond to Three.js scene lights, shadows or fog, and
  do not support instancing or skinning as written; the vertex stage uses the
  plain `position` attribute.
- Derivative functions need WebGL2 (Three.js r163 and newer is WebGL2-only).
  A mesh normal attribute is only needed for `edgeDarken`.
- Verified: the web shader linked without diagnostics on a real WebGL2
  context with the vendored Three.js r187 build; the Godot shader compiled on
  headless 4.4.1 and 4.7.2 and rendered on a real Vulkan device.
