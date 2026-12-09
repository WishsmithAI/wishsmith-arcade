<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 10 — Gameplay Hitstop & Impact Frame

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `10_hitstop_impact` | `10_hitstop_impact_calm` |
| Duration | `35–65ms freeze` | `0ms (disabled in Calm Mode)` |
| Easing Curve | `step-end (0 -> 1)` | `ease-out / linear` |
| Spring Preset | `N/A (discrete simulation pause)` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
