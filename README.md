# Wishsmith Arcade (`WishsmithAI/wishsmith-arcade` `v2.2.1`)

**Dual-Target Open-Source Game Arcade (`HTML5 Canvas` + `Godot 4.4.1 3D`)** — **20 Genre Technique Kits · 110 Verified Playable Games (220 Live-Tested Builds)** with Real Pantry 3D `.glb`s & Sprites (including Wave 7 Forged PBR Showcase), `WS_JUICE` screen-shake/popups/medals, Procedural Looping Music (`WS_MUSIC`) + `ZzFX` + Godot `AudioStreamGenerator`, URL-Shareable Remix Studio (`#r=`), Zero-Server P2P Room Links (`#room=`), Universal Agent Passport Hooks (`wishsmith.passport_hook/1`), and **100.0% Live Multi-Engine QA**.

**Play All 110 Games Instantly Online (GitHub Pages):** https://wishsmithai.github.io/wishsmith-arcade/

## What's New in `v2.2.1`
- **Wave 7 Forged PBR Showcase (`100 -> 110` Games / `220` Dual-Target Builds):** Added 10 showcase games starring Wishsmith Pantry Forged MIT PBR dinosaurs, otter, unicorn, corgi, pirate ship, submarine, airship, griffin, and steam train (`20/20` Wave 7 QA PASS, `110/110` real gameplay screenshots).
- **Provenance & Clean-Room CI (`package.json`, `licenses.yaml`, `scripts/provenance_check.mjs`):** Automated SPDX allowlist/denylist, build parity across all 220 builds, and zero-leak verification in GitHub Actions.
- **Netflix-Grade Visual Storefront (`site/index.html`):** Real headless Chrome CDP gameplay screenshots (`site/thumbs/*.png`) for all 110 games, instant genre filter pills, search, and **1-click Copy Embed `<iframe>`** for blogs/classrooms.
- **Real Pantry 3D `.glb`s in Godot 4.4.1 (`scripts/pantry_loader.gd`):** Every Godot 4.4.1 build bundles verified CC0/MIT `.glb` models from `WishsmithAI/wishsmith-pantry` with automatic world-AABB grounding and `StaticBody3D` plinth support.
- **Procedural Looping Soundtracks (`WS_MUSIC`) + Real Pantry Sprites (`scripts/arcade_runtime_kit.js`):** Toggleable procedural chiptune/lofi Web Audio soundtrack (`M` key), real Pantry cast sprites (`./sprites/*.png`), **URL-Shareable Remix Studio** (`#r=<base64>`), **Zero-Server P2P Room Links** (`#room=XXXX`), and the **Universal `window.__WISHSMITH_PASSPORT__`** bridge.

## 20 Verified Genre Technique Kits (`v2.2.1` — 110 Games / 220 Builds)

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
| **Total** | **20 Genre Kits** | **110 Games** | **110 `passport.json` Hooks** | **220 / 220 PASS (100%)** |

## Quickstart
```bash
# Recompile all 110 JSON recipes -> builds/web/*, builds/godot/*, passport.json & interactive site/index.html
npm run compile

# Verify provenance, SPDX allowlist, clean-room firewall, and 220-build parity
npm run provenance

# Capture real headless Chrome CDP gameplay screenshots into site/thumbs/
npm run screenshots
```

## License & Safety
- **MIT License** ([`LICENSE`](./LICENSE), [`package.json`](./package.json), [`licenses.yaml`](./licenses.yaml)).
- **COPPA-Minimal Guarantee:** 100% static client-side HTML5 & offline Godot 4.4.1. Zero accounts, zero ads, zero tracking, zero external runtime CDNs.
