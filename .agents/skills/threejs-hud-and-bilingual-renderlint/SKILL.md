<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-hud-and-bilingual-renderlint
description: Zero text-box overflow across `EN` and `ES-419 (tú)` HUDs at `960x540` and `1280x720`.
license: MIT
offline_only: true
---

# Three.js HUD Layout & Bilingual EN/ES Renderlint QA

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Zero text-box overflow across `EN` and `ES-419 (tú)` HUDs at `960x540` and `1280x720`.

## Mandatory QA Checklist
1. Assert `scrollWidth <= clientWidth + 2` and `scrollHeight <= clientHeight + 2` on every visible HUD container and button in both `EN` and `ES`.
2. Allow Spanish (`ES-419 tú`) labels +25% horizontal expansion via `flex-wrap: wrap`, `min-width: 0`, and `white-space: normal`.
3. Maintain >= 4.5:1 WCAG AA contrast on HUD badges and >= 44x44 CSS px touch targets on mobile/tablet controls.
4. Verify bilingual toggle updates HUD strings without clipping or pushing the 16:9 WebGL canvas off-screen.

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
