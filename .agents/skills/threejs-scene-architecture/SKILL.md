<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-scene-architecture
description: Deterministic scene-graph hierarchy, 16:9 responsive camera framing, strict geometry/material/texture disposal on level transitions.
license: MIT
offline_only: true
---

# Three.js Scene Architecture & Zero-Leak Lifecycle

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Deterministic scene-graph hierarchy, 16:9 responsive camera framing, strict geometry/material/texture disposal on level transitions.

## Mandatory QA Checklist
1. Always dispose every BufferGeometry, Material, Texture, and RenderTarget on stage unload (`geometries_delta === 0`, `textures_delta === 0`).
2. Use right-handed Y-up meters (1 unit = 1m) and explicit `near >= 0.1`, `far <= 2000` to avoid depth-buffer fighting on mobile WebGL2.
3. Clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))` and handle `webglcontextlost` gracefully.
4. Keep all assets 100% local/offline; never import remote CDNs or external generator APIs.

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
