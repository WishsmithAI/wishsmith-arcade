<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 02 — HUD Score & Badge Pop

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `02_hud_badge_pop` | `02_hud_badge_pop_calm` |
| Duration | `180–240ms` | `200ms ease-out, zero overshoot` |
| Easing Curve | `cubic-bezier(0.34, 1.56, 0.64, 1.0)` | `ease-out / linear` |
| Spring Preset | `stiffness: 420, damping: 22, mass: 1.0` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
