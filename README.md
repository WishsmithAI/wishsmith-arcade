# Wishsmith Arcade (`WishsmithAI/wishsmith-arcade`)

**Dual-Target Open-Source Game Arcade (`HTML5 Canvas` + `Godot 4.4.1 3D`)** — **20 Genre Technique Kits · 60 Verified Playable Games (120 Live-Tested Builds)** with Zero-Asset Procedural Audio (`ZzFX` + Godot `AudioStreamGenerator`), Agent Passport Co-Play Hooks (`wishsmith.passport_hook/1`), and 100% Live Multi-Engine QA (`wishsmith check --tier full`).

**Play Instantly Online (GitHub Pages):** https://wishsmithai.github.io/wishsmith-arcade/

## 20 Verified Genre Technique Kits (`v0.5.0` — 120 / 120 PASS)

| Wave | Genre Kit | Games | Passport Hook Mode | Live QA (Web + Godot 4.4.1) |
|---|---|---:|---|---|
| Wave 1 | `mini_golf` | 2 | `turn_based_tactical` | 4 / 4 PASS |
| Wave 1 | `platformer_3d` | 2 | `dual_loop_realtime` (60 Hz) | 4 / 4 PASS |
| Wave 1 | `party_minigame` | 2 | `dual_loop_realtime` (60 Hz) | 4 / 4 PASS |
| Wave 2 | `kart_racer` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| Wave 2 | `cozy_animal_farm` | 3 | `world_builder` (rollback) | 6 / 6 PASS |
| Wave 2 | `tower_defense` | 3 | `turn_based_tactical` | 6 / 6 PASS |
| Wave 2 | `physics_bowling` | 3 | `turn_based_tactical` | 6 / 6 PASS |
| Wave 3 | `maze_adventure` | 3 | `dual_loop_realtime` | 6 / 6 PASS |
| Wave 3 | `fishing_pond` | 3 | `turn_based_tactical` | 6 / 6 PASS |
| Wave 3 | `rhythm_beat` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| Wave 3 | `puzzle_sokoban` | 3 | `turn_based_tactical` (undo) | 6 / 6 PASS |
| Wave 4 | `space_shooter` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| Wave 4 | `voxel_builder_mini` | 3 | `world_builder` (rollback) | 6 / 6 PASS |
| Wave 4 | `soccer_brawl` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| Wave 4 | `glider_rings` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| Wave 4–5 | `homeschool_portal` | 6 | `turn_based_tactical` | 12 / 12 PASS |
| Wave 5 | `breakout_paddle` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| Wave 5 | `memory_match` | 3 | `turn_based_tactical` | 6 / 6 PASS |
| Wave 5 | `snake_garden` | 3 | `dual_loop_realtime` | 6 / 6 PASS |
| Wave 5 | `dodge_meteor` | 3 | `dual_loop_realtime` (60 Hz) | 6 / 6 PASS |
| **Total** | **20 Genre Kits** | **60 Games** | **60 `passport.json` Hooks** | **120 / 120 PASS (100%)** |

## Quickstart
```bash
# Recompile all 60 JSON recipes -> builds/web/*, builds/godot/*, passport.json & interactive site/index.html
node ./scripts/compile_arcade.mjs
```

## License & Safety
- **MIT License** ([`LICENSE`](./LICENSE)).
- **COPPA-Minimal Guarantee:** 100% static client-side HTML5 & offline Godot 4.4.1. Zero accounts, zero ads, zero tracking, zero external CDNs.
