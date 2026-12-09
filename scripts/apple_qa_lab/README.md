<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->

# Wishsmith AI — M6 Mac mini + iPad 10th Gen 24/7 Apple QA Lab

Turnkey Dec 10 morning setup for continuous iOS 26 (4 GB A14 iPad), macOS Safari 26 WebGPU, and 2 GB Fire TV / Leanback emulator validation on a 16 GB Apple Silicon M6 Mac mini.

## 3-Step Morning Quickstart

1. **Connect Hardware (USB-C 20Gbps):**
   - Plug the ZeroneTeck 20Gbps USB-C cable between the M6 Mac mini Thunderbolt/USB-C port and the 10th-Gen iPad (4 GB A14).
   - Unlock the iPad, tap **Trust This Computer**, and enable **Settings -> Apps -> Safari -> Advanced -> Web Inspector** + **Remote Automation**.

2. **Attach StoreKit 2 Local Config (Optional Xcode UI Run):**
   - In Xcode 26 (`mobile_shell/ios/App/App.xcworkspace`), open **Product -> Scheme -> Edit Scheme -> Run -> Options -> StoreKit Configuration** and select `scripts/apple_qa_lab/WishsmithArcade.storekit` (`ai.wishsmith.pass.monthly` \$3.99 & `ai.wishsmith.pass.annual` \$29.99, Family Sharing enabled).

3. **Run 1-Command Bootstrap & 24/7 QA Daemon:**
   ```bash
   bash scripts/apple_qa_lab/bootstrap_m6_mac_mini.sh
   ```
   - For a single sequential pass instead of the 24/7 loop:
     ```bash
     bash scripts/apple_qa_lab/bootstrap_m6_mac_mini.sh --once
     ```
   - For cross-platform CI/Windows self-test:
     ```bash
     node scripts/apple_qa_lab/apple_24x7_qa_daemon.mjs --self-test
     ```

## Sequential `<= 11.5 GB` Unified Memory Guard

The daemon strictly isolates all 3 stages so Xcode, Safari, and the Android emulator **never** run concurrently on the 16 GB M6 Mac mini:
- **Stage A:** USB-C iPad 10th Gen (4 GB A14) 100-cycle `G01..G20` soak, Airplane-Mode 8-game check, orientation rotation, virtual twin-sticks, `-23 LUFS` Calm audio, StoreKit 2 Family Pass (`3.1.1 / 3.1.3(b)`), asserting `jetsam_terminations === 0`.
- **Stage B:** macOS Safari 26 Desktop WebGPU & subgroup-free WGSL (`dot4I8Packed` / `f16`) gate (starts only after Stage A closes).
- **Stage C:** Metal-accelerated 2 GB Fire TV Stick / Leanback emulator soak (`@bbc/tv-lrud-spatial` D-pad nav, `KEYCODE_BACK` shield, automatic `<= 2 GB` Era IV `.spz -> .glb` LOD step-down; starts only after Safari closes).
