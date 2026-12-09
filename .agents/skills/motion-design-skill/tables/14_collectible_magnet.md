<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 14 — Collectible Arc & Magnet Pull

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `14_collectible_magnet` | `14_collectible_magnet_calm` |
| Duration | `240–360ms` | `340ms gentle Bezier arc` |
| Easing Curve | `cubic-bezier(0.55, 0.0, 0.85, 0.35)` | `ease-out / linear` |
| Spring Preset | `stiffness: 310, damping: 24, mass: 0.8` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
