<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons) -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->

# Wishsmith Public Portal — Modular Homepage Drop-In Contract (`HOMEPAGE_DROPIN_CONTRACT.md`)

This contract governs future homepage redesigns on **`https://wishsmith.ai`** (Cloudflare Pages project `wishsmith-public-portal`) and **`https://packs.wishsmith.ai`** (zero-egress Cloudflare R2 bucket `wishsmith-public-packs`) so visual overhauls deploy cleanly in `< 10s` without touching DNS, email routing, cross-origin isolation headers, compliance routes, or signed prior-art disclosures.

## 5 Non-Negotiable Drop-In Rules

1. **Single-Folder Swap Surface (`/`):**
   - Future homepage visual overhauls (3D WebGL2 hero canvas, interactive sizzle previews, animated Peg-Pals/Shift-Mech showcases) edit **only** `public_portal/index.html` (or its builder section) and `public_portal/assets/home/*`.
   - Stream heavy `.glb`, `.mp4`, `.pack`, `.pck`, or `.wasm` binary media from `https://packs.wishsmith.ai/` with `crossorigin="anonymous"` (`mode: "cors"`) so the Cloudflare Pages bundle stays strictly under `5,000,000` bytes (`5 MB`).

2. **Self-Hosted Everything (`COEP: require-corp` & Strict CSP Safe):**
   - Keep `100%` of WOFF2 fonts, CSS, SVG icons, and JS self-hosted under `/assets/home/*` (or streamed from `https://packs.wishsmith.ai/` with CORS).
   - **Never** embed inline `<script>...</script>` tags in HTML (strict `Content-Security-Policy` enforces `script-src 'self' 'wasm-unsafe-eval'`), and **never** add third-party trackers, analytics, cookies, or external CDN fonts (`fonts.googleapis.com`, `unpkg.com`, `jsdelivr.net`). This preserves both `window.crossOriginIsolated === true` (`SharedArrayBuffer` on Safari and Chrome) and Amended COPPA compliance.

3. **Preserve Reserved Routes & Edge Files:**
   - Never delete or break:
     - `/play/` (`play/index.html` — Cross-Origin Isolated WebGL2 / Godot 4.4.1 WASM / `.wish` Virtual Console shell)
     - `/compliance/` (`compliance/index.html` — CA AB 2013 `3,868`-shard table, EU AI Act Art. 50 / C2PA 2.5, Amended COPPA `#room=` privacy pledge, DMCA agent `dmca@wishsmith.ai`)
     - `/disclosures/` (`disclosures/index.html` + `disclosures/PROVENANCE.json` — `TR-01..TR-09` `35 U.S.C. § 102(a)(1)` disclosures + `WSH1` `Ed25519 + ML-DSA-65` signatures)
     - `/.well-known/security.txt` (RFC 9116 disclosure manifest)
     - `_headers`, `_redirects`, `robots.txt`, `sitemap.xml`

4. **1-Line Florida Sunbiz `"LLC"` Legal Footer Flip:**
   - While `floridaSunbizActive` is `false`, all public pages display **`Wishsmith AI`** with `0` occurrences of `"Wishsmith AI LLC"`.
   - The moment the founder's Florida LLC posts as active on Sunbiz, edit `public_portal/site_config.json` to set `"entitySuffix": "LLC"` and `"floridaSunbizActive": true`, then run `npm run deploy:pages` to update every footer, compliance table, and disclosure header atomically.

5. **10-Second Atomic Redeploy & Instant Rollback:**
   - Run `npm run deploy:pages` inside `wishsmith-arcade`.
   - Every deploy automatically runs `build_public_pages.mjs` -> `audit_public_pages_bundle.mjs` (`< 5 MB`, `106`-rule SPDX gate `0` violations, zero private leaks) -> `wrangler pages deploy dist_public_pages --project-name wishsmith-public-portal --branch main` -> `verify_public_pages_live.mjs` (12 live verification gates).
   - Previous Cloudflare Pages deployments remain available for 1-click rollback in the Cloudflare dashboard.
