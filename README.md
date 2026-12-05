# Wishsmith Arcade (`WishsmithAI/wishsmith-arcade`)

**Dual-Target Open-Source Game Arcade (`HTML5 Canvas` + `Godot 4.4.1 3D`)** with Zero-Asset Procedural Audio (`ZzFX` + Godot `AudioStreamGenerator`), Agent Passport Co-Play Hooks (`wishsmith.passport_hook/1`), and Live Multi-Engine QA (`wishsmith check --tier full`).

## Wave 1 (`v0.1.0`) — 3 Genre Technique Kits · 6 Verified Playable Games (12 Builds)

| Game | Genre Kit | Procedural Audio | Agent Passport Hook | Targets |
|---|---|---|---|---|
| **Windmill Meadow Mini-Golf** | `mini_golf` | ZzFX + GDScript SFXR | `turn_based_tactical` | HTML5 + Godot 4.4.1 |
| **Glacier Bank-Shot Golf** | `mini_golf` | ZzFX + GDScript SFXR | `turn_based_tactical` | HTML5 + Godot 4.4.1 |
| **Sunbeam Sky Hop** | `platformer_3d` | ZzFX + GDScript SFXR | `dual_loop_realtime` (60 Hz) | HTML5 + Godot 4.4.1 |
| **Ember Ruins Dash** | `platformer_3d` | ZzFX + GDScript SFXR | `dual_loop_realtime` (60 Hz) | HTML5 + Godot 4.4.1 |
| **Barnyard Bash 4-Round Party** | `party_minigame` | ZzFX + GDScript SFXR | `dual_loop_realtime` (60 Hz) | HTML5 + Godot 4.4.1 |
| **Starlight Crown Party Medley** | `party_minigame` | ZzFX + GDScript SFXR | `dual_loop_realtime` (60 Hz) | HTML5 + Godot 4.4.1 |

## Quickstart
```bash
# Recompile all JSON recipes -> builds/web/*, builds/godot/*, passport.json & site/index.html
node ./scripts/compile_arcade.mjs
```

Open [`site/index.html`](./site/index.html) in any browser for instant zero-install offline play!

## License
MIT License ([`LICENSE`](./LICENSE)). Zero tracking, zero accounts, zero external CDNs, COPPA-minimal.
