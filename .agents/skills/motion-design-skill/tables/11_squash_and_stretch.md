<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 11 — Jump Anticipation & Landing Squash

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `11_squash_and_stretch` | `11_squash_and_stretch_calm` |
| Duration | `110ms squash / 160ms recover` | `150ms gentle 6% scale ease` |
| Easing Curve | `cubic-bezier(0.3, 1.35, 0.5, 1.0)` | `ease-out / linear` |
| Spring Preset | `stiffness: 380, damping: 18, mass: 1.0` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
