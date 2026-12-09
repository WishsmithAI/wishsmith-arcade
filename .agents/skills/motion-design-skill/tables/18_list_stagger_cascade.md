<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 18 — Era Shelf & Game Grid Stagger

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `18_list_stagger_cascade` | `18_list_stagger_cascade_calm` |
| Duration | `200ms item / 28ms stagger` | `0ms stagger (instant fade)` |
| Easing Curve | `cubic-bezier(0.16, 1.0, 0.3, 1.0)` | `ease-out / linear` |
| Spring Preset | `stiffness: 340, damping: 28, mass: 0.9` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
