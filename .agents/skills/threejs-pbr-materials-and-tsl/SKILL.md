<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-pbr-materials-and-tsl
description: Clean-room procedural PBR materials using MIT `tsl-textures` and CanvasTexture with zero external image generation.
license: MIT
offline_only: true
---

# Three.js PBR Materials & Offline tsl-textures

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Clean-room procedural PBR materials using MIT `tsl-textures` and CanvasTexture with zero external image generation.

## Mandatory QA Checklist
1. Remap all `threejs-image-generator` needs to procedural `tsl-textures` (wood, stone, fabric, terrain noise, brick, water caustics).
2. Reuse shared `MeshStandardMaterial` / `MeshLambertMaterial` instances across meshes to minimize shader program switches.
3. Use power-of-two texture dimensions (`<= 512x512` on mobile) with mipmaps enabled and keep live GPU textures `<= 40`.
4. Avoid JPEG alpha hacks and never embed Draco/unverified binary blobs.

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
