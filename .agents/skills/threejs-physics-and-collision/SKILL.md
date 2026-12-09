<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
---
name: threejs-physics-and-collision
description: Deterministic 60 Hz / 120 Hz accumulator stepping, BVH/Rapier collision, coyote time, and jump buffering.
license: MIT
offline_only: true
---

# Three.js Fixed-Timestep Physics & Forgiving Game Feel

> **Clean-Room Offline Skill:** Zero cloud generator APIs, zero telemetry, zero external CDN dependencies.

## Focus
Deterministic 60 Hz / 120 Hz accumulator stepping, BVH/Rapier collision, coyote time, and jump buffering.

## Mandatory QA Checklist
1. Run physics inside a clamped fixed-timestep accumulator (`dt = Math.min(rawDt, 0.05)`) decoupled from display refresh rate.
2. Include 110 ms coyote-time ledge forgiveness, 120 ms jump input buffering, and clear ground drop-shadows in 3D platformers.
3. Validate zero-softlock reachability and Mercy Assist recovery after 3 consecutive stage failures.
4. Support keyboard, mouse/touch, and standard USB/Bluetooth Gamepad API polling with deadzone clamping (`0.15`).

## Remapped Offline Replacements
- `threejs-3d-generator` -> **`wishsmith-pantry`**
- `threejs-image-generator` -> **`tsl-textures`**
- `threejs-audio-generator` -> **Faust / `ZzFXM`**
