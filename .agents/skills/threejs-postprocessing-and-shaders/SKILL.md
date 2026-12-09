<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-postprocessing-and-shaders
description: Clean-room Era I–IV stylization (`codedgar/three-psx` vertex snap/dither, PBR, splat glow) + offline Faust/`ZzFXM` audio.
license: MIT
offline_only: true
---

# Three.js Era Shaders, Bayer Dither & Offline Audio Hookup

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Clean-room Era I–IV stylization (`codedgar/three-psx` vertex snap/dither, PBR, splat glow) + offline Faust/`ZzFXM` audio.

## Mandatory QA Checklist
1. Keep post-processing passes `<= 2` on mobile; prefer lightweight vertex/fragment shader uniforms over heavy full-screen passes.
2. Remap all `threejs-audio-generator` needs strictly to offline Faust WebAudio DSP or MIT `ZzFX` / `ZzFXM` at `-23 LUFS` / `-1 dBFS`.
3. Respect Calm Sensory Mode toggles: disable screen shake, dampen saturation spikes, and cap audio peaks cleanly.
4. Preserve zero-telemetry isolation: zero external fonts, analytics, or shader CDN fetches.

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
