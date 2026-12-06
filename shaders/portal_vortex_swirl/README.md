# Portal Vortex Swirl

A procedural magic portal disc for a quad, plane or disc mesh (UV based, no textures). MIT License - Wishsmith.

What it looks like:

- **Vortex** - the polar angle is twisted by an amount that grows toward the centre, and the inside spins faster than the rim.
- **Spiral arms** - `arm_count` arms shaped by the twist, filled with in-shader fbm noise that drifts inward over time.
- **Hot core** - a white-hot centre with a soft halo, blended from `inner_color` out to `outer_color`.
- **Chromatic rim ring** - a glowing ring at `ring_radius` whose red, green and blue copies sit at slightly different radii (`chromatic_split`), with a gentle breathing pulse and sparkle.
- **Soft edge** - alpha fades to zero toward the edge of the inscribed disc (`edge_fade`).
- Unshaded, transparent, additive (`blend_add`): it only brightens what is behind it, and `glow_intensity` above 1 feeds scene glow.

Files:

- `portal_vortex_swirl.gdshader` - Godot 4.4+ `shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never;`
- `portal_vortex_swirl.web.mjs` - Three.js (WebGL2) module, zero imports, `THREE` is passed in
- `demo_snippet.md` - copy-paste minimal scenes

## Uniforms

The Three.js material uses the same snake_case uniform names, defaults and units (plus `u_time`). The factory also accepts camelCase option names.

| Uniform | Three.js option | Range / default | Meaning |
|---------|-----------------|-----------------|---------|
| `inner_color` | `innerColor` | color / cyan (0.55, 0.95, 1.0) | Colour near the centre |
| `outer_color` | `outerColor` | color / violet (0.45, 0.1, 0.95) | Colour toward the rim |
| `ring_color` | `ringColor` | color / white | Tint of the rim ring (keep it near white so the R/G/B split stays visible) |
| `swirl_strength` | `swirlStrength` | 0..16 / 6 | Twist in radians at the very centre (0 = straight rays) |
| `swirl_speed` | `swirlSpeed` | -4..4 / 1 | Spin and inward flow speed; negative reverses, 0 freezes |
| `arm_count` (int) | `armCount` | 1..16 / 5 | Number of spiral arms |
| `arm_sharpness` | `armSharpness` | 0.5..8 / 2 | Higher means thinner arms |
| `noise_scale` | `noiseScale` | 0.5..12 / 3.5 | Size of the noise detail |
| `time_offset` | `timeOffset` | 0..100 s / 0 | Phase shift so portals do not pulse in sync |
| `ring_radius` | `ringRadius` | 0.1..1 / 0.8 | Ring radius (1 = quad edge) |
| `ring_width` | `ringWidth` | 0.005..0.5 / 0.07 | Half-width of the ring glow |
| `chromatic_split` | `chromaticSplit` | 0..0.1 / 0.018 | Radial offset between the R, G and B ring copies |
| `edge_fade` | `edgeFade` | 0..1 / 0.25 | Fraction of the radius used for the soft outer fade |
| `glow_intensity` | `glowIntensity` | 0..6 / 1.5 | Colour multiplier (above 1 is HDR) |
| `alpha` | `alpha` | 0..1 / 1 | Overall opacity |

Three.js only: `additive` (default `true`; `false` gives `NormalBlending`), `depthTest` (default `true`), `side` (default `THREE.DoubleSide`), and for the mesh helper `size`, `position`, `geometry`, `material`, `renderOrder`.

## Godot 4.4+

Put a 1x1 `QuadMesh` (or a `PlaneMesh` rotated to face the player) on a `MeshInstance3D`, assign a `ShaderMaterial` with this shader as `material_override`, and scale the node to size the portal. The disc is inscribed in the UV square, so the quad edge is `r = 1`. Animation reads the built-in `TIME`; use `time_offset` to desync several portals and `swirl_speed` to speed up or reverse. For a solid, non-additive look change `blend_add` to `blend_mix` in the `render_mode` line. Enable `glow` in the WorldEnvironment to make the HDR core bloom.

## Three.js

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createPortalVortexMaterial, updatePortalVortexMaterial } from './shaders/portal_vortex_swirl/portal_vortex_swirl.web.mjs';

const mat = createPortalVortexMaterial(THREE, { armCount: 6, swirlStrength: 8 });
const portal = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), mat);
scene.add(portal);
// each frame:
updatePortalVortexMaterial(mat, clock.getElapsedTime());
```

Set or tweak values later with `setPortalVortexParams(mat, { innerColor: 0xffaa33, glowIntensity: 2.5 })` or by writing `mat.uniforms.swirl_speed.value`. Cleanup: `mat.dispose()` (the material owns no textures); `disposePortalVortex(mesh)` also frees the geometry of a mesh made by `createPortalVortexMesh`.

## Performance notes

- One fragment pass, no texture reads: 3 octaves of value noise for the body, 1 more for ring sparkle, 3 trig calls. Cheap enough for a handful of full-screen-ish portals on mid-range GPUs.
- Cost scales with covered pixels; fragments outside the disc (`r >= 1`) exit early.
- The Three.js material has `depthWrite: false` and `toneMapped: false`; set `renderOrder` above opaque geometry so it draws last. It does not read scene depth, so it will not soft-intersect with the floor.
- Verified: Godot 4.4.1 and 4.7.2 (Forward+ Vulkan, Compatibility OpenGL, headless) with zero shader errors; Three.js r187 WebGL2 in Chrome.
