<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 12 — 3D Chase Camera Crit-Damped Follow

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `12_camera_follow_damping` | `12_camera_follow_damping_calm` |
| Duration | `lambda = 8.0–12.0 s^-1` | `lambda = 5.5 s^-1 (extra smooth)` |
| Easing Curve | `exponential decay `1 - exp(-lambda * dt)`` | `ease-out / linear` |
| Spring Preset | `stiffness: 180, damping: 26, mass: 1.0` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
