<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 15 — Campaign & Craft Progress Fill

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `15_progress_bar_fill` | `15_progress_bar_fill_calm` |
| Duration | `280–400ms` | `360ms smooth linear-out` |
| Easing Curve | `cubic-bezier(0.25, 0.8, 0.25, 1.0)` | `ease-out / linear` |
| Spring Preset | `stiffness: 260, damping: 30, mass: 1.0` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
