# Aurora Sky Dome

A dual-ribbon northern-lights sky: a vertical gradient (ground, horizon, zenith), two drifting
noise-curtain aurora ribbons in different colors and speeds, and a slowly rotating, twinkling
starfield that dims behind the bright aurora. One look, two targets, same math.

| File | Target |
| --- | --- |
| `aurora_sky_dome.gdshader` | Godot 4.4+ (`shader_type sky;`, for a `Sky` resource on an `Environment`) |
| `aurora_sky_dome.web.mjs` | Three.js, WebGL2 (zero-dependency ES module) |
| `demo_snippet.md` | Copy-paste integration for both |

Original MIT code, part of the Wishsmith Wave 11 shader packs.

## Godot (4.4.1 and 4.7.2 verified)

Use it as a Sky material, not on a mesh: create a `ShaderMaterial` with this shader, assign it to
`Sky.sky_material`, set `Environment.background_mode = BG_SKY` and `Environment.sky = sky`. No
sphere, no culling tricks. Because it is a real sky, ambient light and reflections can pick it up
(`Environment.ambient_light_source` / `reflected_light_source` set to Sky).

Uniforms (shader parameter name, default):

- `horizon_color`, `zenith_color`, `ground_color` - gradient colors (source colors, sRGB in the inspector)
- `gradient_power` (0.65) - lower pushes the zenith color down toward the horizon
- `ribbon_a_color` (green), `ribbon_b_color` (violet) - the two ribbons
- `intensity` (1.3) - aurora brightness; the sky is HDR, so values above 1 feed glow/bloom nicely
- `speed` (1.0) - aurora drift speed (ribbon B drifts at 0.7 of this); stars keep their own slow drift
- `ribbon_height` (0.34) - elevation of ribbon A's center (0 = horizon, 1 = zenith)
- `ribbon_gap` (0.20) - how much higher ribbon B sits
- `ribbon_width` (0.20) - vertical thickness of the curtains
- `star_density` (0.5), `star_brightness` (2.0), `twinkle_speed` (3.0)

## Three.js (WebGL2)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createAuroraSkyDome, update } from './aurora_sky_dome.web.mjs';

const dome = createAuroraSkyDome(THREE, { intensity: 1.3 });
scene.add(dome);
// per frame
update(dome, dt, camera);
```

`createAuroraSkyDome(THREE, opts)` returns a `THREE.Mesh`: a large `BackSide` sphere with a
`ShaderMaterial` (`depthWrite: false`, `depthTest: false`, `renderOrder: -1000`, no frustum
culling). three prepends the GLSL ES 3.00 header for WebGL2, so the shader source uses `varying` and
`gl_FragColor`. It includes three's tone-mapping and color-space chunks, so it matches the rest of
the scene under ACES Filmic with SRGB output.

Options (all optional): `horizon`, `zenith`, `ground`, `ribbonA`, `ribbonB` (hex string, number or
`THREE.Color`), `gradientPower`, `intensity`, `speed`, `height`, `gap`, `width`, `starDensity`,
`starBrightness`, `twinkleSpeed`, `radius` (400; keep `camera.far` above it), `widthSegments`,
`heightSegments`.

Live tuning: edit `dome.material.uniforms.uIntensity.value` and friends (`uSpeed`, `uHeight`, `uGap`,
`uWidth`, `uStarDensity`, `uStarBrightness`, `uTwinkle`, `uRibbonA`, `uRibbonB`, `uHorizon`,
`uZenith`, `uGround`, `uGradientPower`). `dome.userData.timeScale` slows or freezes the clock.

Exports: `createAuroraSkyDome`, `update(dome, dt, camera?)` (advances time; passing the camera
re-centers the dome on it), `disposeAuroraSkyDome`, `AURORA_DEFAULTS`, and the raw
`AURORA_VERTEX_SHADER` / `AURORA_FRAGMENT_SHADER` strings. The module has no imports and touches
no DOM at import time.

## Notes

- Aurora curtains are shaped from seamless azimuth noise, so there is no seam behind the camera.
  Looking straight up the curtain rays converge, which reads as a natural corona.
- The star hash is a cheap sine hash. It is fine on desktop and modern mobile GPUs; very old
  low-precision GPUs may show faint banding in the stars.
- Cost: roughly ten value-noise evaluations per pixel for the ribbons plus two star layers. It is
  all per-pixel work, so sphere resolution does not matter and setting `intensity` to zero does not
  skip the math; on low-end targets swap to a flat gradient material while the sky is off screen.
