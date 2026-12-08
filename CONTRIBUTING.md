<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI) -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->

# Contributing & Security (`wishsmith-arcade`)

Thank you for contributing to **Wishsmith Arcade**!

## Quality & Privacy Bar
- **Dual-Target Build Quality:** Every submitted Arcade Genre Kit or JSON recipe MUST compile cleanly via `node ./scripts/compile_arcade.mjs` to both HTML5 Web and Godot 4.4.1 3D, include procedural audio (`ZzFX` + `sfxr.gd`) and `passport.json` (`wishsmith.passport_hook/1`), and pass `wishsmith check --tier full` on both engines.
- **COPPA-Minimal Guarantee:** Zero accounts, zero ads, zero telemetry, and zero external CDNs.
- **Security:** Report security issues via GitHub Security Advisories.

---

## 1. Developer Certificate of Origin (DCO v1.1) — Required

Every pull request commit MUST include a `Signed-off-by:` trailer certifying the **Developer Certificate of Origin v1.1** (`developercertificate.org`). Sign off automatically with:

```bash
git commit -s -m "feat: describe your contribution"
```

This adds:

```text
Signed-off-by: Your Full Name <your.email@example.com>
```

> **Developer Certificate of Origin — Version 1.1**
>
> By making a contribution to this project, I certify that:
>
> (a) The contribution was created in whole or in part by me and I have the right to submit it under the open source license indicated in the file; or
>
> (b) The contribution is based upon previous work that, to the best of my knowledge, is covered under an appropriate open source license and I have the right under that license to submit that work with modifications, whether created in whole or in part by me, under the same open source license (unless I am permitted to submit under a different license), as indicated in the file; or
>
> (c) The contribution was provided directly to me by some other person who certified (a), (b) or (c) and I have not modified it.
>
> (d) I understand and agree that this project and the contribution are public and that a record of the contribution (including all personal information I submit with it, including my sign-off) is maintained indefinitely and may be redistributed consistent with this project or the open source license(s) involved.

---

## 2. Inbound = Outbound Permissive Licensing

All accepted contributions are licensed under the repository's inbound = outbound permissive dual-licensing policy:
- **Source Code, Scripts & Tooling:** `MIT OR Apache-2.0`
- **Templates, Recipes, Procedural Demos & Assets:** `MIT OR CC0-1.0`

New source files should carry standard SPDX headers:

```js
// SPDX-FileCopyrightText: Copyright (c) 2026 <Your Name>
// SPDX-License-Identifier: MIT OR Apache-2.0
```

---

## 3. Clean-Room Zero-Copyleft & Zero-Proprietary-Scrape Attestation

By opening a pull request, you attest that your contribution:
1. Contains **zero copyleft or non-commercial licenses/headers** and zero third-party dependencies with viral, non-commercial, or acceptable-use-rider terms.
2. Contains **zero proprietary scraped datasets, zero copyrighted third-party game assets/brands, and zero proprietary frontier-model outputs**.
3. Contains **zero local machine user paths, secrets, or committed model weights / training shards** (`.gguf`, `.safetensors`, `.jsonl`).

Run the local contributor gate before pushing:

```bash
node ./scripts/verify_dco_and_cleanroom.mjs --self-test
```
