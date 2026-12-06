# Changelog — Wishsmith Arcade

## v2.3.0 (2026-12-06)
- **Toybox Life Blitz (`110 -> 116` Games / `232` Builds):** Shipped all 6 Couch-Co-Op Verb Flagships (`chained_players`, `shared_body`, `one_input_many_players`, `physics_ball_sport`, `seek_and_scan`, `familiar_p2`) dual-target WebGL2 Three.js + Godot 4.4.1 (and opt-in Godot 4.7.2) with toggleable AI co-op helpers.
- **Toybox Juice & Live Rigged Batch 7 + Kokoro Voices (`tools/toybox_juice/`):** Wired offline MIT Three.js critically damped springs (`SpringScalar`, `SpringVec3`, `SpringSquashStretch`, `CameraShake`, `HitStop`, `SpringRigController`), Godot `JuiceeBridge` / `WiggleBoneBridge` / `Batch7Animator`, and 36 Apache-2.0 Kokoro Opus/Vorbis character voice clips (`assets/voices/`).
- **Hardware GPU Gate & 15s Hero Demo (`scripts/gpu_gate.mjs`, `tools/hero_capture/`):** Verified `6/6` Co-Op Flagships on Chrome ANGLE Vulkan WebGL2 (RTX 5050 `!= SwiftShader`), Godot `4.4.1`, and opt-in Godot `4.7.2`, and captured a 15-second Hero Demo MP4 (`1280x720` 30fps) & `< 6 MB` README/Hub GIF (`site/media/hero_demo_15s.gif`).

## v2.2.1 (2026-12-06)
- **Catalog & Release Sync (`110` Games / `220` Builds):** Synced `README.md`, `site/index.html`, and `arcade_catalog.json` to `110` playable games (`220` dual-target HTML5 + Godot 4.4.1 builds) across `20` Genre Kits.
- **Provenance & Clean-Room CI:** Added `package.json` (`MIT`), `licenses.yaml`, and `scripts/provenance_check.mjs` wired into `.github/workflows/ci.yml`.

## v2.2.0 (2026-12-06)
- **Wave 7 Forged PBR Showcase:** Added `10` new games starring Wishsmith Pantry Batches 2–4 forged MIT PBR dinosaurs, otter, unicorn, corgi, pirate ship, submarine, airship, griffin & steam train (`110` games / `220` builds, `20/20` Wave 7 QA PASS, `110/110` screenshots).

## v2.1.0 (2026-12-06)
- Added real Canvas Pantry sprites + `WS_JUICE` screen-shake/popups/medals in flagship kits, P2P Room Invite Modal (`#room=XXXX`), and freshly recaptured gameplay screenshots.

## v2.0.0 (2026-12-06)
- Added Netflix-grade `site/index.html` storefront with real Chrome CDP gameplay screenshots, `scripts/pantry_loader.gd` for Godot 4.4.1 `.glb` loading, `WS_MUSIC` procedural soundtracks, and `#r=` Remix Studio.

## v1.0.1 (2026-12-05)
- Added GitHub Actions CI workflow (`.github/workflows/ci.yml`), `CONTRIBUTING.md`, and `SECURITY.md`.

## v1.0.0 (2026-12-05)
- **20 Genre Technique Kits · 100 Verified Playable Games (200 / 200 Live Chrome CDP + Godot 4.4.1 PASS)**.
- Zero-asset procedural audio (`ZzFX` Web Audio + Godot `AudioStreamGenerator` SFX) across all 100 games.
- 100 `passport.json` (`wishsmith.passport_hook/1`) sidecars for real-time Agent Passport co-play.
- Live Netflix-style searchable GitHub Pages Arcade Hub (`https://wishsmithai.github.io/wishsmith-arcade/`).
