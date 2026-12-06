# Changelog — Wishsmith Arcade

## v3.0.0 (2026-12-06)
- **Wave 10 Co-Op & STEM Worlds (`122 -> 130` Games / `260` Builds / `40` Kits):** Integrated 8 brand-new dual-target Three.js WebGL2 + Godot `4.4.1` / `4.7.2` flagships (`cloud_glider_coop`, `potion_alchemy_relay`, `laser_mirror_vault`, `train_track_blitz`, `bungee_rescue_crew`, `submarine_sonar_duo`, `music_loop_factory`, `fossil_dig_expedition`) starring Pantry `v2.2.0` Batch 7 rigged animals, vehicles & dinosaurs, ACES Filmic polish, 2P couch + AI partner co-op, and Kokoro voices (`20/20` Flagships verified on RTX 5050 Vulkan WebGL2 + Godot `4.4.1`/`4.7.2`).
- **8 Dual-Target Shaders (`4 -> 8`, `shaders/`):** Added `hologram_scanline`, `lava_magma_flow`, `snow_sparkle_glint`, and `portal_vortex_swirl` alongside the 4 Wave 8 shaders (`verify_wave10_extras.mjs` PASS across Node Three.js & Godot `4.4.1`).
- **6 Reusable Studio Packs (`3 -> 6`, `packs/`):** Added `splitscreen_camera_rig`, `accessibility_assist_kit`, and `tournament_party_mode` (`party_cup.mjs`).
- **Interactive Hub Upgrades (`site/remix_studio.js`, `site/party_hub.js`) & `godot_sfxr.gd` Clean Exit:** Added 24-preset Remix Studio `#r=` drawer, 4-Round Couch Party Cup, `#room=XXXX` P2P launcher, Live 4P Gamepad Tester, polished 5 classic kits, added `npm run studio-4b` (`local_gamecoder_studio.mjs`), added 20-flagship RTX 5050 FPS telemetry (`tools/perf_suite/arcade_perf_audit.mjs`), and added `_exit_tree()` cleanup in `scripts/godot_sfxr.gd`.

## v2.5.0 (2026-12-06)
- **1-Click Playable Public GitHub Pages Showcase (`site/index.html`):** Upgraded the Arcade Hub with an inline 16:9 playable stage modal across all 12 Featured Co-Op & Wave 8 Flagships (and all 122 games), live Xbox/Gamepad controller detection, Range-206 Pantry streaming status (`assets/pantry_pack_index.json`), procedural soundtracks for all 32 genres (`scripts/arcade_runtime_kit.js`), and Play Random Co-Op CTA.
- **Wave 9 Visual Polish & Range-206 Pantry Streaming (`tools/toybox_juice/`):** Added `pantry_range_stream.js` (real HTTP `206 Partial Content` streaming with offline-safe local default), `wave9_polish.js` (ACES Filmic tone mapping, rim fill light, pooled additive GLSL shockwave rings & starbursts), upright mushroom/trophy alignment in `physics_ball_sport`, and HUD clearances across all 6 Sprint 2 flagships (`test_range_206_stream.mjs` verified).
- **Wave 8 Hero Sizzle Reel & RTX 5050 `GameCoder-4B-v04` Proof (`tools/hero_capture/`, `tools/rtx5050_bench/`):** Captured fresh 15-second Wave 8 Hero Sizzle Reel MP4 + `< 6 MB` GIF (`site/media/wave8_sizzle_15s.gif`) + 6 `1280x720` flagship screenshots, and verified `WishsmithAI/wishsmith-gamecoder v0.4.0` (`1.933 GiB` Apache-2.0 GGUF) locally via Ollama on RTX 5050 Laptop (8 GB VRAM).

## v2.4.0 (2026-12-06)
- **Wave 8 Co-Op Expansion (`116 -> 122` Games / `244` Builds / `32` Kits):** Integrated 6 new dual-target co-op flagships (`gravity_flip_relay`, `stack_and_balance`, `rhythm_cooking_chaos`, `magnet_heist_duo`, `critter_band_parade`, `domino_rube_sandbox`) with full real Pantry GLB bundling (`<= 10` assets/game), Kokoro voices, Web HUD clearance, and Godot 4.4.1 / 4.7.2 verification.
- **4 Dual-Target Shaders (`shaders/`):** Added `toon_cel_outline`, `cozy_water_caustics`, `stylized_wind_foliage`, and `toybox_vfx_bursts` (Three.js `.web.mjs` + Godot 4 `.gdshader`).
- **3 Reusable Studio Packs (`packs/`):** Added `music_themes` (6 procedural looping themes, Web + Godot), `gamepad_couch_kit` (1–4P couch co-op lobby, Web + Godot), and `arcade_remix_presets` (24 pure `#r=` remix mutators), all verified via `scripts/verify_wave8_extras.mjs` and `scripts/gpu_gate.mjs --all-coop` (`12/12` RTX 5050 + Godot 4 PASS).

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
