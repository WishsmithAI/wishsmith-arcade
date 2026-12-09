<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 01 — Micro Button Press & Release

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `01_micro_button_press` | `01_micro_button_press_calm` |
| Duration | `90–140ms` | `120ms ease-out, scale 0.98` |
| Easing Curve | `cubic-bezier(0.2, 0.0, 0.0, 1.0)` | `ease-out / linear` |
| Spring Preset | `stiffness: 520, damping: 32, mass: 0.8` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
