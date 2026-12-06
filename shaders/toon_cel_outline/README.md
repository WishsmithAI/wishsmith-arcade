# Toon Cel + Outline (Godot 4.4+ and Three.js WebGL2)

Crisp 3-band toon ramp, hard specular dot, rim light and an inverted-hull outline with
constant screen-space width. MIT licensed, original code, zero dependencies.

| File | Purpose |
|------|---------|
| `toon_cel_outline.gdshader` | Godot `spatial` toon surface shader (ramp done in `light()`) |
| `toon_cel_outline_hull.gdshader` | Godot inverted-hull outline pass (use as `next_pass`) |
| `toon_cel_outline.web.mjs` | Three.js ES module, zero imports, `THREE` is passed in |
| `demo_snippet.md` | Copy-paste minimal scenes for both engines |

Why two Godot files: one `.gdshader` is exactly one shader, and the outline needs its own
`cull_front` pass. Chain it through the toon material's `next_pass`.

## Install

Copy this folder next to your project content:

- Godot: put the two `.gdshader` files anywhere under `res://` (for example
  `res://shaders/toon_cel_outline/`).
- Web: keep `toon_cel_outline.web.mjs` at `./shaders/toon_cel_outline/` and import it with a
  relative path. It needs the vendored `three.module.js` only through the `THREE` argument
  you pass in (the module itself imports nothing).

## Godot 4.4+ usage

1. Create a `ShaderMaterial` with `toon_cel_outline.gdshader` (the surface).
2. Create a second `ShaderMaterial` with `toon_cel_outline_hull.gdshader` (the outline).
3. Set the first material's **Next Pass** to the second one.
4. Assign the first material to a `MeshInstance3D` (`material_override`, or a surface material).

```gdscript
var toon := ShaderMaterial.new()
toon.shader = load("res://shaders/toon_cel_outline/toon_cel_outline.gdshader")
var hull := ShaderMaterial.new()
hull.shader = load("res://shaders/toon_cel_outline/toon_cel_outline_hull.gdshader")
toon.next_pass = hull
mesh_instance.material_override = toon
```

Works with Forward+, Mobile and Compatibility renderers (verified compiling and rendering
on Forward+ and Compatibility). Shadows from any `DirectionalLight3D`/`OmniLight3D`/
`SpotLight3D` (with `shadow_enabled`) drop into the shadow band automatically because the
ramp is computed from `dot(N, L) * ATTENUATION` inside `light()`.

### Godot parameters - `toon_cel_outline.gdshader`

| Uniform | Type / range | Default | What it does |
|---------|--------------|---------|--------------|
| `albedo` | color | white | Base tint (multiplied with the texture) |
| `albedo_texture` | sampler2D (white default) | white | Optional albedo texture |
| `uv_scale` / `uv_offset` | vec2 | (1,1) / (0,0) | Texture tiling / scroll |
| `emission_color` / `emission_energy` | color / 0..8 | black / 0 | Unlit glow |
| `band_threshold_1` | 0..1 | 0.12 | Shadow -> mid band boundary |
| `band_threshold_2` | 0..1 | 0.62 | Mid -> lit band boundary |
| `band_smoothness` | 0..0.25 | 0.015 | Feather of the band edges (0 = razor) |
| `mid_level` | 0..1 | 0.55 | Brightness of the middle band |
| `shadow_tint` | color | (0.42, 0.38, 0.62) | Colour multiplier in the shadow band |
| `spec_color` | color | white | Specular dot colour |
| `spec_size` | 0..0.5 | 0.04 | Highlight dot size (0 disables) |
| `spec_smoothness` | 0..0.1 | 0.01 | Highlight edge softness |
| `spec_strength` | 0..2 | 0.6 | Highlight intensity |
| `rim_color` | color | (0.85, 0.92, 1.0) | Rim colour |
| `rim_amount` | 0..1 | 0.62 | Fresnel threshold (lower = thicker rim) |
| `rim_smoothness` | 0..0.5 | 0.05 | Rim edge softness |
| `rim_strength` | 0..2 | 0.7 | Rim intensity (0 disables) |
| `rim_light_bias` | 0..1 | 0.7 | 0 = rim all around, 1 = only on the light-facing side |

### Godot parameters - `toon_cel_outline_hull.gdshader`

| Uniform | Type / range | Default | What it does |
|---------|--------------|---------|--------------|
| `outline_color` | color | near-black violet | Line colour |
| `outline_width` | 0..16 | 2.5 | Line width in screen pixels, constant with distance |
| `normals_in_vertex_color` | bool | false | Read smoothed normals from vertex `COLOR` (rgb = n * 0.5 + 0.5) for hard-edged meshes |

## Three.js (WebGL2) usage

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createToonMaterial, createOutlineMesh, applyToonToObject, updateToon } from './shaders/toon_cel_outline/toon_cel_outline.web.mjs';
```

| Export | Purpose |
|--------|---------|
| `createToonMaterial(THREE, opts)` | `ShaderMaterial` toon surface (supports `color`, `map`, vertex colours, skinning) |
| `createOutlineMaterial(THREE, opts)` | Standalone hull material (BackSide) |
| `createOutlineMesh(THREE, mesh, opts)` | Adds an inverted-hull child to a `Mesh`/`SkinnedMesh`; returns it (or `null`) |
| `applyToonToObject(THREE, root, opts)` | Swaps all materials under a GLB/Object3D (keeps colour/map/opacity/side/vertex colours) and adds outlines. Returns `{ toonMaterials, outlines, meshes }` |
| `removeToonFromObject(THREE, root)` | Restores the original materials, removes + disposes outlines |
| `updateToon(target, state)` | Per-frame helper. `target` = material, mesh or root. `state` = number (time), a `DirectionalLight`/`Vector3`/array, or `{ light, time, ambient, shadowTint, outlineColor, outlineWidth, wobble, intensityScale }` |
| `updateLight(material, light, opts)` | Writes the light uniforms of one toon material |
| `disposeToon(target)` | Disposes toon + outline materials and outline-owned geometry (not textures) |
| `disposeOutlineMesh(outline)` | Removes and disposes one outline mesh |
| `TOON_DEFAULTS` | Frozen default option object |

### Three.js options (`opts`) and uniforms

| Option | Uniform | Default | Notes |
|--------|---------|---------|-------|
| `color` | `uColor` | `0xffffff` | sRGB hex / `Color` |
| `map` | `uMap` | `null` | Enables `USE_TOON_MAP` define when set at creation |
| `opacity`, `transparent`, `alphaTest`, `side` | - | 1, false, 0, FrontSide | Copied from the source material by `applyToonToObject` |
| `band1` | `uBand1` | 0.12 | Same meaning as Godot `band_threshold_1` |
| `band2` | `uBand2` | 0.62 | `band_threshold_2` |
| `smoothness` | `uSmooth` | 0.015 | `band_smoothness` |
| `midLevel` | `uMidLevel` | 0.55 | `mid_level` |
| `shadowTint` | `uShadowTint` | `0x6b619e` | `shadow_tint` |
| `specColor` / `specSize` / `specSmooth` / `specStrength` | `uSpec*` | white / 0.04 / 0.01 / 0.6 | Specular dot |
| `rimColor` / `rimAmount` / `rimSmooth` / `rimStrength` / `rimLightBias` | `uRim*` | `0xd9ebff` / 0.62 / 0.05 / 0.7 / 0.7 | Rim light |
| `emissive` / `emissiveIntensity` | `uEmissive` | black / 0 | Unlit glow |
| `ambient` | `uAmbient` | black | Extra flat ambient, `updateToon(root, { ambient })` |
| `lightDir` | `uLightDir` | (0.4, 0.8, 0.45) | World-space direction **toward** the light |
| `lightColor` | `uLightColor` | white | Overwritten by `updateLight` |
| `outlineColor` | hull `uColor` | `0x0f0a1a` | Outline colour |
| `outlineWidth` | hull `uWidth` | 2.5 | CSS pixels; multiplied by `renderer.getPixelRatio()` automatically |
| `outlineWobble` | hull `uWobble` | 0 | 0..1 hand-drawn line boil, needs `updateToon(root, time)` each frame |
| `smoothNormals` | - | true | Builds angle-weighted welded normals so hard-edged meshes (boxes) keep a closed outline. Clones the geometry (the outline owns the clone) |
| `inverted` | hull `uNormalSign` + side | auto | `true`/`false` overrides the automatic inside-out-winding detection (see caveats) |
| `outline` (apply) | - | true | `false` = toon only |
| `outlineTransparent` (apply) | - | false | Outline see-through materials too |
| `noOutlineNames` (apply) | - | `[]` | Skip meshes whose name contains any of these strings |
| `onlyMesh` (apply) | - | none | `(mesh) => boolean` filter |
| `light` (apply) | - | none | `DirectionalLight` applied immediately |
| `keepOriginal` (apply) | - | true | Remember originals so `removeToonFromObject` can restore them |

Light conversion in `updateLight`: direction = `light.position - light.target.position`
(world), colour = `light.color * clamp(0.5 * light.intensity, 0, 1.5)`. Pass
`{ intensityScale }` through `updateToon` to change the 0.5 factor.

## Caveats (read these)

- **Three.js shadows are not received.** The web toon material reads one directional light
  direction/colour from its own uniforms; it does not sample three shadow maps (Godot does
  receive shadows). Cast shadows from toon meshes still work (the meshes keep `castShadow`).
- **Skinning:** `SkinnedMesh` is supported for both passes (the hull is a second
  `SkinnedMesh` sharing the original skeleton and bind matrix, added as a child). **Morph
  targets are ignored** by the hull and the toon pass. **`InstancedMesh`/`BatchedMesh` are
  not outlined** (`createOutlineMesh` returns `null`; they would also need instancing chunks).
- **Inside-out meshes:** some generated GLBs are wound inside-out and rendered double-sided.
  `createOutlineMesh` detects this from the mesh signed volume and then draws the hull with
  `FrontSide` and negated normals (`outline.userData.invertedWinding`). Pass `inverted: true|false`
  to force it. Open / single-layer meshes (planes, leaves) have no volume, so the hull is not
  meaningful on them. The hull also uses a small polygon offset so it never z-fights the surface.
- **Hull cost:** every outlined mesh is drawn twice. With `smoothNormals: true` each outline
  also holds a geometry clone (positions/normals/skin data), so skip it for huge meshes.
- Hard-edged meshes in Godot: bake smoothed normals into vertex colours and enable
  `normals_in_vertex_color`, otherwise the hull shows cracks at hard edges.
- The hull cannot draw lines on concave interior creases or flat-shaded silhouettes inside a
  single mesh (no inner edges); it is a silhouette outline only.
- Godot ambient light (WorldEnvironment) is added by the engine on top of the toon ramp.
  Keep ambient energy low (0.2..0.5) or the shadow band washes out. Every light (not only the
  sun) contributes at least the shadow-tint floor inside its range.
- Godot: `outline_width` is relative to the viewport the mesh is rendered into (so it follows
  `SubViewport` sizes). Two-sided / transparent materials are not special-cased.
- Web: output uses `<colorspace_fragment>` and `<tonemapping_fragment>`, so
  `renderer.outputColorSpace` and `toneMapping` are honoured. Fog is not applied.
- Web: GLSL is the default three prefix (WebGL2 / `#version 300 es` is injected by three for
  `ShaderMaterial`), no `glslVersion` option required.

## Verification notes

Verified with Godot 4.4.1 (Forward+ on Vulkan and Compatibility on OpenGL, real GPU,
screenshots inspected) and with the vendored three.js build in a real WebGL2 context
(toon material with map, outlines on a sphere/box and an animated `SkinnedMesh`, zero shader
errors) plus headless Node construction tests of every export.
