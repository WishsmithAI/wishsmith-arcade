# Wishsmith Arcade (`WishsmithAI/wishsmith-arcade` `v2.4.0`)

![Wishsmith Arcade 15-Second Hero Demo](site/media/hero_demo_15s.gif)

**Dual-Target Open-Source Game Arcade (`HTML5 WebGL2 3D / Canvas` + `Godot 4.4.1` / opt-in `4.7.2`)** — **32 Genre Technique Kits · 122 Verified Playable Games (244 Live-Tested Builds)** starring Batch 7 dual-physics upright rigged animated GLBs from `WishsmithAI/wishsmith-pantry v2.1.1`, `tools/toybox_juice` (Three.js critically damped springs + Godot `Juicee`/`WiggleBone`), 4 Dual-Target Shaders (`shaders/`), 3 Reusable Studio Packs (`packs/`), Apache-2.0 Kokoro Opus/Vorbis character voices, `WS_JUICE` + `WS_MUSIC`, URL-Shareable Remix Studio (`#r=`), Zero-Server P2P Room Links (`#room=`), Universal Agent Passport Hooks (`wishsmith.passport_hook/1`), and **RTX 5050 Hardware GPU + Godot 4 QA**.

**Play All 122 Games Instantly Online (GitHub Pages):** https://wishsmithai.github.io/wishsmith-arcade/

## What's New in `v2.4.0` — Wave 8 Co-Op Kits, Dual-Target Shaders & Packs
- **6 New Wave 8 Co-Op Flagships (`116 -> 122` Games / `244` Builds / `32` Kits):** Integrated & verified on Web RTX 5050 Vulkan WebGL2 + Godot `4.4.1` / `4.7.2` with full real Pantry GLB bundling (`<= 10` GLBs/game) & Kokoro voices:
  - `gravity_flip_relay` — **Upside-Down Barn Relay** (floor-to-ceiling gravity flipping, paired pressure pads & laser gates)
  - `stack_and_balance` — **Critter Totem Wobble** (wobbling spring seesaw totem stacking against gusts)
  - `rhythm_cooking_chaos` — **Chef Cow Beat Kitchen** (tempo-locked chop & plate catch rhythm co-op)
  - `magnet_heist_duo` — **Polaris Magnet Vault** (North/South attract/repel physics co-op puzzle)
  - `critter_band_parade` — **Parade Groove March** (conga-line critter recruiting & synchronized beat hurdles)
  - `domino_rube_sandbox` — **Toybox Domino Chain Lab** (collaborative domino/ramp/spinner contraption sandbox & prize wheel)
- **4 Dual-Target Shaders (`shaders/`) & 3 Studio Packs (`packs/`):** `toon_cel_outline`, `cozy_water_caustics`, `stylized_wind_foliage`, and `toybox_vfx_bursts` (Three.js + Godot `.gdshader`), plus `music_themes` (6 themes, Web + Godot), `gamepad_couch_kit` (1–4P couch lobby, Web + Godot), and `arcade_remix_presets` (24 `#r=` mutators) verified via `npm run verify-extras`.

## What's New in `v2.3.0` — Toybox Life Blitz & 6 Couch-Co-Op Verb Flagships
- **6 Brand-New Asymmetric & Couch-Co-Op Verbs (`110 -> 116` Games / `232` Dual-Target Builds):** Full dual-target WebGL2 Three.js + Godot 4.4.1 (and opt-in 4.7.2) flagships with P1 keyboard/gamepad (`WASD + Space`), P2 keyboard/gamepad (`Arrows + Enter`), and toggleable P2 AI co-op buddies (`Tab`):
  - `chained_players` — **Tethered Tower Tumble** (elastic rope physics, tension launch & summit rescue)
  - `shared_body` — **Turbo Turtle Mech** (driver WASD + independent turret gunner coop rings & fire hazards)
  - `one_input_many_players` — **Four-Button Barnyard Bonanza** (4-player 1-button sweeper beam & knockout ring party)
  - `physics_ball_sport` — **Dino-Koala Mega Bounce Cup** (huge bouncy ball physics, dash tackle & goal bursts)
  - `seek_and_scan` — **Lantern Meadow Treasure Hunt** (warm/cold harmonic sonar + 2P triangulation beams)
  - `familiar_p2` — **Frog & Wizard Sky-Builder** (P1 platformer + P2 airborne wizard spawning spring pads & safety clouds)
- **Live Rigged Animations, Springs & Apache-2.0 Kokoro Voices (`tools/toybox_juice/`):** Offline MIT Three.js WebGL2 runtime + `SpringScalar`/`SpringVec3`/`SpringSquashStretch`/`HitStop`/`CameraShake`, Godot `JuiceeBridge`/`WiggleBoneBridge`/`Batch7Animator`, and 36 Kokoro voice lines (`assets/voices/opus/*.ogg` + `godot_vorbis/*.ogg`).
- **RTX 5050 Hardware GPU Gate (`scripts/gpu_gate.mjs`):** Verifies Chrome ANGLE Vulkan WebGL2 (`!= SwiftShader`, live input motion diff, zero console/404 errors), `wishsmith check --tier full` on Godot `4.4.1` (6/6 PASS) + opt-in Godot `4.7.2` (6/6 PASS), and captures the 15-second Hero Demo MP4 + GIF.
- **v2.2.1 Foundations Retained:** Provenance & clean-room CI (`package.json`, `licenses.yaml`, `scripts/provenance_check.mjs`), Netflix-style `site/index.html` with 1-click Copy Embed `<iframe>`, and offline COPPA-minimal bundles.

## 32 Verified Genre Technique Kits (`v2.4.0` — 122 Games / 244 Builds)

| # | Genre Kit | Games | Passport Hook Mode | Live QA (Web + Godot 4.4.1) |
|---|---|---:|---|---|
| 1 | `mini_golf` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 2 | `platformer_3d` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 3 | `party_minigame` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 4 | `kart_racer` | 6 | `dual_loop_realtime` (60 Hz) | 12 / 12 PASS |
| 5 | `cozy_animal_farm` | 6 | `world_builder` (rollback) | 12 / 12 PASS |
| 6 | `tower_defense` | 6 | `turn_based_tactical` | 12 / 12 PASS |
| 7 | `physics_bowling` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 8 | `maze_adventure` | 6 | `dual_loop_realtime` | 12 / 12 PASS |
| 9 | `fishing_pond` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 10 | `rhythm_beat` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 11 | `puzzle_sokoban` | 6 | `turn_based_tactical` (undo) | 12 / 12 PASS |
| 12 | `space_shooter` | 6 | `dual_loop_realtime` (60 Hz) | 12 / 12 PASS |
| 13 | `voxel_builder_mini` | 5 | `world_builder` (rollback) | 10 / 10 PASS |
| 14 | `soccer_brawl` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 15 | `glider_rings` | 6 | `dual_loop_realtime` (60 Hz) | 12 / 12 PASS |
| 16 | `homeschool_portal` | 8 | `turn_based_tactical` | 16 / 16 PASS |
| 17 | `breakout_paddle` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 18 | `memory_match` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 19 | `snake_garden` | 5 | `dual_loop_realtime` | 10 / 10 PASS |
| 20 | `dodge_meteor` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 21 | `chained_players` *(Co-Op)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 22 | `shared_body` *(Co-Op)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 23 | `one_input_many_players` *(Co-Op)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 24 | `physics_ball_sport` *(Co-Op)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 25 | `seek_and_scan` *(Co-Op)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 26 | `familiar_p2` *(Co-Op)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 27 | `gravity_flip_relay` *(Wave 8)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 28 | `stack_and_balance` *(Wave 8)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 29 | `rhythm_cooking_chaos` *(Wave 8)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 30 | `magnet_heist_duo` *(Wave 8)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 31 | `critter_band_parade` *(Wave 8)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| 32 | `domino_rube_sandbox` *(Wave 8)* | 1 | `dual_loop_realtime` (60 Hz) | RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 PASS |
| **Total** | **32 Genre Kits** | **122 Games** | **122 `passport.json` Hooks** | **244 / 244 PASS (100%)** |

## Quickstart
```bash
# Recompile all 122 JSON recipes -> builds/web/*, builds/godot/*, passport.json & interactive site/index.html
npm run compile

# Verify provenance, SPDX allowlist, clean-room firewall, and 244-build parity
npm run provenance

# Verify all 4 Dual-Target Shaders (Three.js + Godot .gdshader) & 3 Reusable Studio Packs
npm run verify-extras

# Run hardware RTX 5050 WebGL2 + Godot 4.4.1/4.7.2 gate on all 12 Toybox Co-Op & Wave 8 Flagships
npm run gpu-gate

# Capture real headless Chrome CDP gameplay screenshots into site/thumbs/
npm run screenshots
```

## License & Safety
- **MIT License** ([`LICENSE`](./LICENSE), [`package.json`](./package.json), [`licenses.yaml`](./licenses.yaml)).
- **COPPA-Minimal Guarantee:** 100% static client-side HTML5 & offline Godot 4.4.1. Zero accounts, zero ads, zero tracking, zero external runtime CDNs.
