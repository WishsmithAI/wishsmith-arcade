<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 22 — Prefers-Reduced-Motion & Calm Override

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `22_reduced_motion_fallback` | `22_reduced_motion_fallback_calm` |
| Duration | `0–140ms opacity only` | `always active when reduced-motion set` |
| Easing Curve | `linear` | `ease-out / linear` |
| Spring Preset | `disabled (zero translation/scale)` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
