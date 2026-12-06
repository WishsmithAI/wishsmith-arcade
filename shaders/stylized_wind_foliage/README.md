# stylized_wind_foliage

Wind and sunlit translucency for trees, bushes, grass and leaf cards. One look, two engines:

| File | Target |
| --- | --- |
| `stylized_wind_foliage.gdshader` | Godot 4.4+ `shader_type spatial;` (compiled on Forward+ and Compatibility) |
| `stylized_wind_foliage.web.mjs` | Three.js WebGL2, zero imports (pass `THREE` in) |
| `demo_snippet.md` | Copy-paste scenes for both |

What you get:

- **Height-weighted bend.** The mask is the vertex height in model space, `COLOR.r`, `UV.y` (or a custom `windMask` attribute in Three.js). Roots stay put, tips move most. `bend_start` keeps a trunk stiff.
- **Primary sway + secondary flutter.** Slow whole-plant lean with a lazy sideways drift, plus a fast small flutter that is strongest at the tips.
- **Travelling gust wave.** A sharp-crested wave with direction, speed (m/s), wavelength (m) and strength moves across *world* space, so the whole field visibly rolls. Crests also brighten and flutter harder.
- **Per-instance phase.** Every instance gets a random phase from its origin, so `MultiMeshInstance3D` / `InstancedMesh` fields never sway in lockstep.
- **Sunlit translucency.** Wrap diffuse plus a back-lighting term: a leaf with the sun behind it glows yellow-green toward the camera.
- **Double sided + alpha scissor** for leaf cards.
- **Swaying shadows.** Godot gets this for free (the shadow pass runs `vertex()`); Three.js gets matching depth/distance materials via `attachFoliageShadows`.

Amplitudes are a *fraction of the reference height* (`bend_height`, scaled by the instance Y scale). Grass and trees therefore share sensible numbers: `sway_amplitude = 0.05` on a 6 m tree moves the crown 30 cm.

## Parameter table

Godot uniform names are snake_case; the Three.js option is the camelCase key. Both engines use the same formulas and defaults.

| Godot uniform | Three.js option | Default | Meaning |
| --- | --- | --- | --- |
| `mask_mode` | `maskMode` | `0` / `'height'` | Bend mask source. Godot: 0 height, 1 `COLOR.r`, 2 `UV.y`. Three: `'height'`, `'color'`, `'uv'`, `'attribute'` (reads the `windMask` attribute) |
| `mask_invert` | `maskInvert` | off | Flip the mask (Godot imports often have `UV.y = 0` at the top) |
| `bend_height` | `bendHeight` | 2.0 | Model-space height that counts as fully bendy (also the amplitude reference) |
| `height_offset` | `heightOffset` | 0.0 | Added to the vertex Y before dividing by the bend height. Use when the mesh origin is not at the plant root (root height = minus this value) |
| `bend_start` | `bendStart` | 0.0 | Fraction of the height that stays stiff (trunk) |
| `bend_power` | `bendPower` | 1.6 | Bend curve. 1 linear, 2 quadratic (tips move much more) |
| `droop` | `droop` | 0.7 | Tip drop while bending so blades keep their length. 0 = stretch |
| `wind_direction` | `windDirection` | (1, 0.25) | XZ plane, world space. Three accepts `[x, z]`, `{x, z}` or an angle in radians |
| `wind_strength` | `windStrength` | 1.0 | Master multiplier for all motion |
| `phase_random` | `phaseRandom` | 1.0 | Per-instance phase spread (0 = all instances in sync) |
| `lean` | `lean` | 0.04 | Constant downwind lean (fraction of height) |
| `sway_amplitude` | `swayAmplitude` | 0.05 | Primary sway size (fraction of height) |
| `sway_speed` | `swaySpeed` | 1.1 | Primary sway angular speed (rad/s) |
| `sway_phase_scale` | `swayPhaseScale` | 0.25 | Sway phase change per world meter along the wind (lull waves in forests) |
| `flutter_amplitude` | `flutterAmplitude` | 0.012 | Secondary flutter size (fraction of height) |
| `flutter_speed` | `flutterSpeed` | 7.5 | Flutter angular speed (rad/s) |
| `flutter_scale` | `flutterScale` | 4.0 | Spatial frequency of flutter across a mesh |
| `gust_direction` | `gustDirection` | (1, 0.25) | Gust travel direction, XZ, world space |
| `gust_speed` | `gustSpeed` | 4.5 | Gust travel speed in m/s |
| `gust_wavelength` | `gustWavelength` | 22.0 | Meters between gust crests |
| `gust_strength` | `gustStrength` | 0.22 | Gust push (fraction of height) |
| `gust_sharpness` | `gustSharpness` | 2.5 | Higher = narrower, punchier crests |
| `gust_flutter_boost` | `gustFlutterBoost` | 2.5 | Extra flutter inside a gust |
| `gust_tint` | `gustTint` | 0.3 | How much a crest brightens the foliage (also makes the wave readable) |
| `gust_color` | `gustColor` | pale yellow | Crest brighten color |
| `gradient_amount` | `gradientAmount` | 0.0 | Blend of the root-to-tip gradient (use 1.0 for grass) |
| `base_tint` / `tip_tint` | `baseTint` / `tipTint` | dark / light green | Gradient colors (multiplied into albedo) |
| `tint_variation` | `tintVariation` | 0.12 | Random per-instance brightness variation |
| `wrap_amount` | `wrap` | 0.35 | Wrap diffuse: softens the terminator |
| `sss_color` | `sssColor` | yellow-green | Color of light shining through the leaf |
| `sss_strength` | `sssStrength` | 1.4 | Translucency intensity |
| `sss_power` | `sssPower` | 3.0 | Sharpness of the view-aligned glow |
| `sss_distortion` | `sssDistortion` | 0.35 | How much the surface normal bends the transmitted light |
| `sss_tip_bias` | `sssTipBias` | 0.0 | 1 = only the thin tips glow |
| `albedo`, `albedo_texture`, `use_texture_alpha`, `alpha_scissor_threshold`, `roughness`, `specular_strength` | `color`, `map`, `alphaMap`, `alphaTest`, `roughness` (Standard material props) | | Surface (Godot has its own uniforms; Three uses the normal material fields) |
| `time_scale`, `time_offset` | the `timeSeconds` you pass to `updateWind` | 1.0 / 0.0 | Wind clock |

Three.js presets (`opts.preset`): `grass`, `tree`, `bush`, `flower`. Explicit options override the preset. `FOLIAGE_PARAMS` and `FOLIAGE_PRESETS` are exported for tooling or debug UIs.

## Godot 4.4+

1. Copy `stylized_wind_foliage.gdshader` into your project, for example `res://shaders/stylized_wind_foliage/`.
2. Create a `ShaderMaterial`, assign the shader, and use it as the material (or `material_override`) of the foliage mesh.
3. Pick the mask: a tree mesh usually works with `mask_mode = 0` and `bend_height` set to the tree height; grass authored 1 unit tall works with `bend_height = 1.0`.
4. For fields, put the blade mesh in a `MultiMeshInstance3D`. The instance origin seeds the phase; instance scale scales the sway.
5. Drive it from script with `set_shader_parameter(...)`, or tween `gust_strength` for a gust event. Share one `ShaderMaterial` resource between nodes to change the whole level's wind at once.

`demo_snippet.md` has a complete `main.gd`.

## Three.js (WebGL2)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import * as Foliage from './stylized_wind_foliage.web.mjs';

const mat  = Foliage.createFoliageMaterial(THREE, { preset: 'tree', map: leafTex, color: 0x6fbf3a, bendHeight: 4 });
const mesh = new THREE.Mesh(leafGeo, mat);
Foliage.attachFoliageShadows(mesh);          // swaying shadows

const meadow = Foliage.createGrassBlades(THREE, { count: 40000, area: { width: 40, depth: 40 }, castShadow: true });
scene.add(mesh, meadow);

// every frame:
Foliage.updateWind([mesh, meadow], clock.elapsedTime);
```

| Export | Purpose |
| --- | --- |
| `createFoliageMaterial(THREE, opts)` | New `MeshStandardMaterial` (double sided, alpha test if a map is given) with wind + translucency. `opts.materialClass` swaps the class (Physical, Phong, Lambert, Toon) |
| `applyWindToMaterial(THREE, material, opts)` | Patch an existing lit material in place with `onBeforeCompile` (chains an existing hook). PBR, shadows, instancing and your maps stay. Calling it again on the same material just updates parameters. `opts.translucency = false` skips the light patch. `opts.windState` shares one wind between many materials |
| `createWindState(THREE, opts)` | Build the shared uniform set yourself |
| `createFoliageDepthMaterials(THREE, material)` | Returns `{ depth, distance }`, the swaying `MeshDepthMaterial` / `MeshDistanceMaterial` that already exist on a patched material (refreshes their alpha settings) |
| `attachFoliageShadows(target, { cast, receive })` | Sets `castShadow`, `receiveShadow`, `customDepthMaterial`, `customDistanceMaterial` on a mesh, group or array |
| `updateWind(target, timeSeconds)` | Call once per frame. Updates each shared wind state once |
| `setWindParams(target, params)` | Change any parameter from the table live |
| `setGust(target, { direction, speed, wavelength, strength, sharpness })` | Convenience wrapper for the gust group |
| `triggerGustBurst(target, { amount, duration })` | Smooth temporary extra gust on top of `gustStrength` |
| `createBladeGeometry(THREE, opts)` | Tapered, curved unit-height blade (`segments`, `width`, `curve`). `uv.y` runs 0 to 1 root to tip |
| `createGrassBlades(THREE, opts)` | Ready-made `InstancedMesh` meadow. Options: `count`, `area` (number or `{ width, depth }`), `center`, `height` `[min, max]`, `widthScale`, `seed`, `heightAt(x, z)`, `maskAt(x, z)` (0..1 density), `tilt`, `castShadow`, `receiveShadow`, `material` (wind options), `materialInstance`, `geometry` |
| `getFoliageInfo(material)` | Returns `{ state, patch, depthMaterial, distanceMaterial, ... }` (`patch` reports what was injected) |
| `disposeFoliageMaterial(material, { textures })`, `disposeFoliage(target, { geometry, textures })` | Dispose materials, their depth/distance materials, and optionally geometry and textures |

`target` for `updateWind`, `setWindParams`, `setGust`, `triggerGustBurst` and `attachFoliageShadows` can be a material, a mesh or group (traversed), a wind state, or an array of these.

### Patching a loaded GLB

```js
gltf.scene.traverse((o) => {
  if (o.isMesh && o.material.isMeshStandardMaterial) {
    Foliage.applyWindToMaterial(THREE, o.material, { preset: 'bush', bendHeight: 1.5 });
    Foliage.attachFoliageShadows(o);
  }
});
```

Materials that are shared between meshes only need to be patched once.

## Shadows: read this

**Godot.** Nothing to do. The shadow pass runs the same `vertex()`, so shadows sway with the foliage, and `ALPHA_SCISSOR_THRESHOLD` cuts leaf shapes out of the shadow. Because the shader is `cull_disabled`, both faces cast shadows; if you see acne on flat leaf cards raise the light's `shadow_normal_bias` a little.

**Three.js.** Three renders shadows with its *own* depth material, which knows nothing about wind. A tree that sways while its shadow stays frozen looks wrong, so every patched material creates a matching `MeshDepthMaterial` (directional and spot lights, RGBA packing) and `MeshDistanceMaterial` (point lights) that run the same wind code against the *same uniform objects*. They are only used when you assign them: call `attachFoliageShadows(mesh)` (or set `mesh.customDepthMaterial` and `mesh.customDistanceMaterial` yourself; these are Object3D properties, not material properties). Details:

- Alpha-tested leaf cards: the depth materials pick up `map`, `alphaMap` and `alphaTest` from the foliage material every frame (this is what Three itself does for custom depth materials), so leaf cutouts show in the shadow.
- Enable `renderer.shadowMap.enabled = true` and set `castShadow` on the light. Foliage double-sided shadows can show acne: nudge `light.shadow.bias` (about `-0.0005`) or `normalBias` (about `0.02`).
- Grass meadows usually should not cast shadows (60k blades in the shadow pass is expensive). `createGrassBlades` defaults to `castShadow: false` and `receiveShadow: true`. Large single trees and leaf clusters are worth shadowing.

## More caveats

- **Frustum culling.** Wind moves vertices outside the static bounding volume. `createGrassBlades` sets `frustumCulled = false`; do the same for your own big instanced fields, or pad the bounding sphere.
- **Three.js: lit materials only.** Wind works on any material with the standard vertex chunks, but translucency needs a lit material (`MeshStandardMaterial`, `MeshPhysicalMaterial`, `MeshPhongMaterial`, `MeshLambertMaterial`, `MeshToonMaterial`). `MeshBasicMaterial` gets wind only. Translucency is added per light for directional, point, spot and sun lights (not rect-area lights).
- **Three.js: cloning.** `material.clone()` does not carry the patch; call `applyWindToMaterial` on the clone (pass the same `windState` to share the wind).
- **Three.js: color mask.** `maskMode: 'color'` turns `vertexColors` on, which also multiplies albedo by the vertex color. Use `'attribute'` with a float attribute named `windMask` to avoid that.
- **Three.js: WebGL2 only.** The vertex code uses `inverse(mat3)` to convert the world-space wind back to model space (so rotated and scaled instances lean the same way).
- **Three.js: program cache.** `onBeforeCompile` sets `customProgramCacheKey`, so all foliage with the same translucency setting shares one program. Changing `translucency` after the first render needs `material.needsUpdate = true`.
- **Time.** Float precision in the shader degrades after a few hours of continuous `timeSeconds`; wrap the clock you pass in if your game runs that long.
- **Godot lighting.** The custom `light()` replaces the engine's default per-light shading for this material (wrap diffuse, translucency and a small blinn highlight). Ambient light, reflection probes and shadows still apply; the engine's SSS / transmittance path is not used. Godot normally flips `NORMAL` on back faces of `cull_disabled` materials, so both sides of a leaf card light; if one side looks wrong in your setup, negate `NORMAL` in `light()` when the view vector is behind the surface.
- **Godot mesh requirements.** `mask_mode` 1 needs vertex colors in the mesh (`COLOR.r`); mode 2 needs UVs. Meshes with no mask data should stay on mode 0.
- **Large scale differences.** `bend_height` is in *model* units. If your tree mesh is authored 600 units tall and scaled by 0.01, set `bend_height = 600`.

License: MIT.
