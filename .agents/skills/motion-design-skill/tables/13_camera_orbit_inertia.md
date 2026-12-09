<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 13 — Diorama Orbit Inertia & Snap

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `13_camera_orbit_inertia` | `13_camera_orbit_inertia_calm` |
| Duration | `300–450ms settle` | `420ms overdamped settle` |
| Easing Curve | `cubic-bezier(0.12, 0.8, 0.2, 1.0)` | `ease-out / linear` |
| Spring Preset | `stiffness: 200, damping: 28, mass: 1.2` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
