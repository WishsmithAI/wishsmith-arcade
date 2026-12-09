<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-instancing-and-lod
description: Hard mobile/WebGL2 budget enforcement: `calls <= 150`, `triangles <= 300,000`, `textures <= 40` at 60 FPS.
license: MIT
offline_only: true
---

# Three.js Instancing, Batching & Mobile Render Budget

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Hard mobile/WebGL2 budget enforcement: `calls <= 150`, `triangles <= 300,000`, `textures <= 40` at 60 FPS.

## Mandatory QA Checklist
1. Batch repeated foliage, crates, coins, particles, and voxel chunks using `InstancedMesh` or merged static `BufferGeometry`.
2. Assert `renderer.info.render.calls <= 150`, `renderer.info.render.triangles <= 300000`, and `renderer.info.memory.textures <= 40`.
3. Source hero and modular 3D props strictly from `wishsmith-pantry` (never `threejs-3d-generator` cloud APIs).
4. Pre-allocate temporary `Vector3`, `Matrix4`, and `Quaternion` scratch objects outside `requestAnimationFrame` to prevent GC stutters.

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
