# Wishsmith Arcade (`WishsmithAI/wishsmith-arcade` `v1.0.0`)

**Dual-Target Open-Source Game Arcade (`HTML5 Canvas` + `Godot 4.4.1 3D`)** — **20 Genre Technique Kits · 100 Verified Playable Games (200 Live-Tested Builds)** with Zero-Asset Procedural Audio (`ZzFX` + Godot `AudioStreamGenerator`), Agent Passport Co-Play Hooks (`wishsmith.passport_hook/1`), and **100.0% Live Multi-Engine QA** (`wishsmith check --tier full` on real Chrome CDP + real Godot 4.4.1).

**Play All 100 Games Instantly Online (GitHub Pages):** https://wishsmithai.github.io/wishsmith-arcade/

## 20 Verified Genre Technique Kits (`v1.0.0` — 200 / 200 PASS)

| # | Genre Kit | Games | Passport Hook Mode | Live QA (Web + Godot 4.4.1) |
|---|---|---:|---|---|
| 1 | `mini_golf` | 4 | `turn_based_tactical` | 8 / 8 PASS |
| 2 | `platformer_3d` | 4 | `dual_loop_realtime` (60 Hz) | 8 / 8 PASS |
| 3 | `party_minigame` | 4 | `dual_loop_realtime` (60 Hz) | 8 / 8 PASS |
| 4 | `kart_racer` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 5 | `cozy_animal_farm` | 5 | `world_builder` (rollback) | 10 / 10 PASS |
| 6 | `tower_defense` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 7 | `physics_bowling` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 8 | `maze_adventure` | 5 | `dual_loop_realtime` | 10 / 10 PASS |
| 9 | `fishing_pond` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 10 | `rhythm_beat` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 11 | `puzzle_sokoban` | 5 | `turn_based_tactical` (undo) | 10 / 10 PASS |
| 12 | `space_shooter` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 13 | `voxel_builder_mini` | 5 | `world_builder` (rollback) | 10 / 10 PASS |
| 14 | `soccer_brawl` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 15 | `glider_rings` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 16 | `homeschool_portal` | 8 | `turn_based_tactical` | 16 / 16 PASS |
| 17 | `breakout_paddle` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| 18 | `memory_match` | 5 | `turn_based_tactical` | 10 / 10 PASS |
| 19 | `snake_garden` | 5 | `dual_loop_realtime` | 10 / 10 PASS |
| 20 | `dodge_meteor` | 5 | `dual_loop_realtime` (60 Hz) | 10 / 10 PASS |
| **Total** | **20 Genre Kits** | **100 Games** | **100 `passport.json` Hooks** | **200 / 200 PASS (100%)** |

## Quickstart
```bash
# Recompile all 100 JSON recipes -> builds/web/*, builds/godot/*, passport.json & interactive site/index.html
node ./scripts/compile_arcade.mjs
```

## License & Safety
- **MIT License** ([`LICENSE`](./LICENSE)).
- **COPPA-Minimal Guarantee:** 100% static client-side HTML5 & offline Godot 4.4.1. Zero accounts, zero ads, zero tracking, zero external CDNs.
