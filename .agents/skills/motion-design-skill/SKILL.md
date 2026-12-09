<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT -->
---
name: motion-design-skill
description: 22 pure-Markdown MIT timing, easing, spring, and calm-sensory motion design tables for Wishsmith Arcade.
license: MIT
offline_only: true
---

# Motion Design Skill (22 Pure-Markdown MIT Tables)

| # | Table | Duration | Easing | Calm Override |
| --- | --- | --- | --- | --- |
| 01 | [Micro Button Press & Release](./tables/01_micro_button_press.md) | `90–140ms` | `cubic-bezier(0.2, 0.0, 0.0, 1.0)` | `120ms ease-out, scale 0.98` |
| 02 | [HUD Score & Badge Pop](./tables/02_hud_badge_pop.md) | `180–240ms` | `cubic-bezier(0.34, 1.56, 0.64, 1.0)` | `200ms ease-out, zero overshoot` |
| 03 | [Modal & Pause Dialog Entrance](./tables/03_modal_entrance.md) | `220–280ms` | `cubic-bezier(0.16, 1.0, 0.3, 1.0)` | `240ms opacity fade only` |
| 04 | [Modal & Pause Dialog Exit](./tables/04_modal_exit.md) | `150–200ms` | `cubic-bezier(0.4, 0.0, 1.0, 1.0)` | `160ms opacity fade only` |
| 05 | [Side Drawer & AAC Dock Slide](./tables/05_drawer_slide.md) | `260–320ms` | `cubic-bezier(0.22, 1.0, 0.36, 1.0)` | `280ms linear-ease-out` |
| 06 | [3D Tabletop Card Flip](./tables/06_card_flip_3d.md) | `340–420ms` | `cubic-bezier(0.45, 0.05, 0.55, 0.95)` | `380ms ease-in-out` |
| 07 | [Stage & Warp-Hub Transition Wipe](./tables/07_stage_transition_wipe.md) | `380–520ms` | `cubic-bezier(0.65, 0.0, 0.35, 1.0)` | `450ms soft crossfade` |
| 08 | [Memory Card Save Toast](./tables/08_toast_notification.md) | `220ms in / 180ms out` | `cubic-bezier(0.2, 0.9, 0.3, 1.0)` | `240ms fade, no vertical bounce` |
| 09 | [Control Hint & Tooltip Reveal](./tables/09_tooltip_reveal.md) | `140–180ms (delay 120ms)` | `cubic-bezier(0.0, 0.0, 0.2, 1.0)` | `160ms opacity fade` |
| 10 | [Gameplay Hitstop & Impact Frame](./tables/10_hitstop_impact.md) | `35–65ms freeze` | `step-end (0 -> 1)` | `0ms (disabled in Calm Mode)` |
| 11 | [Jump Anticipation & Landing Squash](./tables/11_squash_and_stretch.md) | `110ms squash / 160ms recover` | `cubic-bezier(0.3, 1.35, 0.5, 1.0)` | `150ms gentle 6% scale ease` |
| 12 | [3D Chase Camera Crit-Damped Follow](./tables/12_camera_follow_damping.md) | `lambda = 8.0–12.0 s^-1` | `exponential decay `1 - exp(-lambda * dt)`` | `lambda = 5.5 s^-1 (extra smooth)` |
| 13 | [Diorama Orbit Inertia & Snap](./tables/13_camera_orbit_inertia.md) | `300–450ms settle` | `cubic-bezier(0.12, 0.8, 0.2, 1.0)` | `420ms overdamped settle` |
| 14 | [Collectible Arc & Magnet Pull](./tables/14_collectible_magnet.md) | `240–360ms` | `cubic-bezier(0.55, 0.0, 0.85, 0.35)` | `340ms gentle Bezier arc` |
| 15 | [Campaign & Craft Progress Fill](./tables/15_progress_bar_fill.md) | `280–400ms` | `cubic-bezier(0.25, 0.8, 0.25, 1.0)` | `360ms smooth linear-out` |
| 16 | [Bilingual AAC Tile Tap Feedback](./tables/16_aac_tile_selection.md) | `160–220ms` | `cubic-bezier(0.2, 0.0, 0.0, 1.0)` | `200ms soft border highlight` |
| 17 | [Gamepad & Keyboard Focus Ring](./tables/17_focus_ring_glide.md) | `120–160ms` | `cubic-bezier(0.2, 0.0, 0.0, 1.0)` | `140ms high-contrast outline` |
| 18 | [Era Shelf & Game Grid Stagger](./tables/18_list_stagger_cascade.md) | `200ms item / 28ms stagger` | `cubic-bezier(0.16, 1.0, 0.3, 1.0)` | `0ms stagger (instant fade)` |
| 19 | [Victory Overlay & Star Reveal](./tables/19_victory_fanfare_card.md) | `420–560ms` | `cubic-bezier(0.22, 1.25, 0.36, 1.0)` | `360ms warm glow fade` |
| 20 | [Mercy Assist Gentle Nudge](./tables/20_mercy_assist_prompt.md) | `300–380ms` | `cubic-bezier(0.25, 0.1, 0.25, 1.0)` | `350ms calm opacity fade` |
| 21 | [Calm -23 LUFS Audio Gain Ramp](./tables/21_audio_gain_envelope.md) | `18ms attack / 180ms release` | `exponentialRampToValueAtTime` | `30ms attack / 260ms release` |
| 22 | [Prefers-Reduced-Motion & Calm Override](./tables/22_reduced_motion_fallback.md) | `0–140ms opacity only` | `linear` | `always active when reduced-motion set` |
