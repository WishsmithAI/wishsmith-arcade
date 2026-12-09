<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
# Motion Table 21 — Calm -23 LUFS Audio Gain Ramp

| Parameter | Standard Arcade Value | Calm / Reduced-Motion Value |
| --- | --- | --- |
| Table ID | `21_audio_gain_envelope` | `21_audio_gain_envelope_calm` |
| Duration | `18ms attack / 180ms release` | `30ms attack / 260ms release` |
| Easing Curve | `exponentialRampToValueAtTime` | `ease-out / linear` |
| Spring Preset | `N/A (WebAudio AudioParam)` | `overdamped / disabled` |
| Max Flash Rate | `0 Hz (<= 3 Hz hard ceiling)` | `0 Hz` |
