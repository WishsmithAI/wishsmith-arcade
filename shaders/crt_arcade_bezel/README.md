# crt_arcade_bezel

Retro toybox arcade screen for Godot 4.4+ and Three.js (WebGL2). MIT, original code.

What it does, in one pass:

- barrel curvature (the picture bulges like a glass tube)
- phosphor RGB subpixel grille (brightness-normalised, so it never clips)
- vignette
- gentle scanline pulse (the line contrast breathes slowly, lines drift)
- rounded bezel mask with a soft inner glow and an outer halo on the bezel

## Files

| File | Purpose |
| --- | --- |
| `crt_arcade_bezel.gdshader` | `shader_type canvas_item;` Godot 4.x, verified on 4.4.1 and 4.7.2 |
| `crt_arcade_bezel.web.mjs` | zero-dependency ES module, GLSL ES 3.00 (WebGL2) |
| `demo_snippet.md` | copy-paste integration examples |

## Uniform meanings (same on both targets)

| Godot uniform | Web option / uniform | Meaning |
| --- | --- | --- |
| `curvature` (0..0.5) | `curvature` / `uCurvature` | barrel bulge, 0 = flat glass |
| `grille_strength` (0..1) | `grilleStrength` | depth of the RGB triad mask |
| `grille_cells` | `grilleCells` | RGB triads across the width |
| `scanline_density` | `scanlineDensity` | scanlines across the height |
| `scanline_strength` | `scanlineStrength` | scanline darkness |
| `scanline_pulse` | `scanlinePulse` | how much the strength breathes (0 = steady) |
| `scanline_pulse_speed` | `scanlinePulseSpeed` | breaths per second (roughly) |
| `scanline_scroll` | `scanlineScroll` | slow vertical drift of the lines |
| `vignette` | `vignette` | corner darkening |
| `bezel_radius` | `bezelRadius` | corner roundness of the screen window |
| `bezel_inset` | `bezelInset` | how far the window sits inside the frame |
| `bezel_softness` | `bezelSoftness` | edge feather |
| `bezel_glow`, `bezel_glow_falloff` | `bezelGlow`, `bezelGlowFalloff` | glow strength and reach |
| `bezel_color`, `bezel_opacity` | `bezelColor`, `bezelOpacity` | frame colour and alpha (below 1 gives a see-through frame) |
| `tint` | `tint` | phosphor colour (warm white by default; try green or amber) |
| `brightness` | `brightness` | gain after the grille and scanlines |
| `aspect` | `aspect` | width / height of the target, keeps corners circular |

Godot only: `use_screen` (true reads the screen via `hint_screen_texture`, false reads the node's own texture for a `TextureRect`) and `screen_region` (fraction of the screen the node covers; leave at 1,1 for a fullscreen overlay).

Web only: `map` (the source texture), `srgbOutput` (default true: the shader converts to sRGB itself, because a ShaderMaterial in GLSL3 mode does not get the renderer's output conversion; set false if you chain another pass).

## Godot 4.4+

Put a `ColorRect` (Full Rect anchors) on its own `CanvasLayer` above the game, assign a `ShaderMaterial` using `crt_arcade_bezel.gdshader`. The screen texture only contains what was drawn before the rect, so the CRT layer must sit above the content. Tune `aspect` to your window ratio. The bezel frame is drawn opaque by default; lower `bezel_opacity` to let the game show around it.

## Three.js (WebGL2)

```js
import { createCrtBezelMaterial, createCrtPostQuad, update } from './crt_arcade_bezel.web.mjs';
```

Render your scene into a `WebGLRenderTarget`, pass `target.texture` as `map`, then draw the post quad to the canvas each frame. Call `update(material, dt)` once per frame to advance the scanline clock. `createCrtPostQuad` returns `{ scene, camera, mesh, render(renderer), dispose() }`.

The module has no imports, never touches the DOM at import time, and only needs the `THREE` namespace you pass in (the vendored `three.module.js` namespace works).

## Performance

One texture fetch per pixel, a handful of `sin`/`exp` calls. Safe for integrated GPUs at 1080p.

## License

MIT, original work.
