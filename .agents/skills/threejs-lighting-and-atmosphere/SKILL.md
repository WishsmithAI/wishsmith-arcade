<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-lighting-and-atmosphere
description: Warm readable key/fill/rim illumination, crisp shadow cascades, and neuro-safe contrast across all 4 Console Eras.
license: MIT
offline_only: true
---

# Three.js Lighting, Shadows & 6-Parameter Atmosphere

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Warm readable key/fill/rim illumination, crisp shadow cascades, and neuro-safe contrast across all 4 Console Eras.

## Mandatory QA Checklist
1. Use at most 1 shadow-casting `DirectionalLight` (1024x1024 shadow map) plus 1 `HemisphereLight` for mobile-friendly fill.
2. Tighten shadow camera frustum (`left/right/top/bottom`) around active gameplay bounds to prevent shimmering.
3. Pair atmospheric fog (`FogExp2` or linear `Fog`) with sky dome gradients and avoid harsh strobing (> 3 Hz flash ban).
4. Ensure silhouette readability against floor and sky for color-vision accessibility.

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
