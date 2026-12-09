#!/usr/bin/env python3
# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
# SPDX-License-Identifier: MIT OR Apache-2.0
"""Clean-alpha 256x256 RGBA sprite processor for Wishsmith R2 playable packs.

CPU-only (0 MiB GPU VRAM) using Pillow, NumPy, and SciPy:
- Detects opaque studio/white/grey/black/gradient backgrounds via 4-corner alpha check.
- Runs 8-connected multi-seed border flood-fill using perceptual color distance +
  interpolated border gradient modeling so interior highlights/eyes stay intact.
- Applies morphological hole closing, 1.5px EDT edge feathering, and 2px nearest-interior
  foreground-color unmixing defringe to eliminate edge halos.
- Tight-crops to non-transparent bbox (alpha > 12), scales into 232x232 (LANCZOS),
  centers on a 256x256 RGBA canvas (12px guaranteed alpha==0 margin), optimizes PNG
  (<= 80,000 bytes, falling back to FASTOCTREE RGBA quantization if needed), and
  asserts all hard invariants by re-reading the saved PNG from disk.
"""

from __future__ import annotations

import argparse
import collections
import json
import os
import sys
import tempfile
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image
from scipy import ndimage

CANVAS_SIZE = 256
INNER_MAX_SIZE = 232
MAX_PNG_BYTES = 80_000
ALPHA_BBOX_THRESHOLD = 12
MIN_COVERAGE = 0.05
MAX_COVERAGE = 0.90

DEFAULT_SELF_TEST_SPRITES: Dict[str, str] = {
    "vehicle_airship_cozy": "builds/web/airship_sky_glider/sprites/vehicle_airship_cozy.png",
    "prop_flag_beacon": "builds/web/ember_ruins_dash/sprites/prop_flag_beacon.png",
    "voxel_brick": "builds/web/castle_fortress_voxel/sprites/voxel_brick.png",
    "medieval_castle_blue": "builds/web/castle_gate_breakout/sprites/medieval_castle_blue.png",
    "vehicle_kart_racer": "builds/web/corgi_cloud_kart/sprites/vehicle_kart_racer.png",
    "vehicle_kart_green": "builds/web/meadow_gp_kart/sprites/vehicle_kart_green.png",
    "vehicle_kart_purple": "builds/web/canyon_drift_kart/sprites/vehicle_kart_purple.png",
    "race_boost_pad": "builds/web/corgi_cloud_kart/sprites/race_boost_pad.png",
    "char_knight": "builds/web/asteroid_belt_shooter/sprites/char_knight.png",
    "char_mage": "builds/web/amber_temple_maze/sprites/char_mage.png",
    "plat_star_coin": "builds/web/astronaut_orbit_hop/sprites/plat_star_coin.png",
    "plat_spring_bumper": "builds/web/astronaut_orbit_hop/sprites/plat_spring_bumper.png",
    "platform_stone": "builds/web/ember_ruins_dash/sprites/platform_stone.png",
    "animal_clownfish": "builds/web/coral_garden_ecosystem/sprites/animal_clownfish.png",
    "animal_turtle": "builds/web/axolotl_lagoon_sanctuary/sprites/animal_turtle.png",
    "animal_fox": "builds/web/firefly_lantern_maze/sprites/animal_fox.png",
}


def perceptual_dist(rgb_a: np.ndarray, rgb_b: np.ndarray) -> np.ndarray:
    """Weighted sRGB perceptual distance approximating human luminance sensitivity."""
    diff = rgb_a.astype(np.float32) - rgb_b.astype(np.float32)
    r_mean = 0.5 * (rgb_a[..., 0].astype(np.float32) + rgb_b[..., 0].astype(np.float32))
    w_r = 2.0 + r_mean / 256.0
    w_g = 4.0
    w_b = 2.0 + (255.0 - r_mean) / 256.0
    return np.sqrt((w_r * diff[..., 0] ** 2 + w_g * diff[..., 1] ** 2 + w_b * diff[..., 2] ** 2) / 9.0)


def compute_border_clusters(rgb: np.ndarray, strip_px: int = 8, max_clusters: int = 6) -> Tuple[np.ndarray, float]:
    """Sample border perimeter strips and extract representative background color clusters."""
    h, w, _ = rgb.shape
    s = max(2, min(strip_px, h // 16, w // 16))
    top = rgb[:s, :, :].reshape(-1, 3)
    bot = rgb[h - s :, :, :].reshape(-1, 3)
    left = rgb[s : h - s, :s, :].reshape(-1, 3)
    right = rgb[s : h - s, w - s :, :].reshape(-1, 3)
    border_px = np.concatenate([top, bot, left, right], axis=0).astype(np.float32)

    # Quantize to 16-level bins to seed deterministic clusters without randomness.
    q = (border_px // 16).astype(np.int32)
    keys = q[:, 0] * 256 + q[:, 1] * 16 + q[:, 2]
    uniq, counts = np.unique(keys, return_counts=True)
    order = np.argsort(-counts)

    centers: List[np.ndarray] = []
    for idx in order:
        if len(centers) >= max_clusters:
            break
        k = uniq[idx]
        mask = keys == k
        c = border_px[mask].mean(axis=0)
        if not centers or all(float(perceptual_dist(c, existing)) > 12.0 for existing in centers):
            centers.append(c)

    if not centers:
        centers.append(border_px.mean(axis=0))

    clusters = np.stack(centers, axis=0)
    # 1-pass refinement on border pixels.
    dists = np.stack([perceptual_dist(border_px, c) for c in clusters], axis=1)
    nearest = np.argmin(dists, axis=1)
    min_d = dists[np.arange(len(border_px)), nearest]
    refined = []
    for ci in range(len(clusters)):
        members = border_px[nearest == ci]
        if len(members) > 0:
            refined.append(members.mean(axis=0))
    clusters = np.stack(refined, axis=0) if refined else clusters
    spread = float(np.percentile(min_d, 95))
    return clusters, spread


def estimate_gradient_field(rgb: np.ndarray) -> np.ndarray:
    """Estimate smooth bilinear background field from the 4 border edges."""
    h, w, _ = rgb.shape
    s = max(2, min(6, h // 32, w // 32))
    top_row = np.median(rgb[:s, :, :], axis=0)        # (w, 3)
    bot_row = np.median(rgb[h - s :, :, :], axis=0)   # (w, 3)
    left_col = np.median(rgb[:, :s, :], axis=1)       # (h, 3)
    right_col = np.median(rgb[:, w - s :, :], axis=1) # (h, 3)

    ty = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None]
    tx = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :, None]
    vert = (1.0 - ty) * top_row[None, :, :] + ty * bot_row[None, :, :]
    horiz = (1.0 - tx) * left_col[:, None, :] + tx * right_col[:, None, :]

    # Blend vertical and horizontal interpolation using corner consistency weights.
    c_tl = np.median(rgb[:s, :s, :].reshape(-1, 3), axis=0)
    c_tr = np.median(rgb[:s, w - s :, :].reshape(-1, 3), axis=0)
    c_bl = np.median(rgb[h - s :, :s, :].reshape(-1, 3), axis=0)
    c_br = np.median(rgb[h - s :, w - s :, :].reshape(-1, 3), axis=0)
    bilinear = (
        (1.0 - tx) * (1.0 - ty) * c_tl
        + tx * (1.0 - ty) * c_tr
        + (1.0 - tx) * ty * c_bl
        + tx * ty * c_br
    )
    return 0.5 * vert + 0.3 * horiz + 0.2 * bilinear


def remove_opaque_background(rgba: np.ndarray) -> np.ndarray:
    """Remove opaque studio/gradient backgrounds cleanly with soft edge feather + 2px defringe."""
    h, w, _ = rgba.shape
    rgb = rgba[:, :, :3].astype(np.float32)

    clusters, spread = compute_border_clusters(rgb)
    bg_field = estimate_gradient_field(rgb)

    # Distance to nearest border cluster and to smooth bilinear background field.
    cluster_dists = np.min(
        np.stack([perceptual_dist(rgb, c[None, None, :]) for c in clusters], axis=0),
        axis=0,
    )
    field_dist = perceptual_dist(rgb, bg_field)

    # Adaptive perceptual threshold derived from perimeter color variation.
    base_thresh = max(24.0, min(46.0, spread * 1.45 + 16.0))
    field_thresh = max(26.0, min(48.0, spread * 1.5 + 18.0))

    # Candidate background map: close to border color clusters OR close to smooth bg field.
    bg_candidate = (cluster_dists <= base_thresh) | (field_dist <= field_thresh)

    # Compute local gradient magnitude to prevent smooth-step flood from leaking across edges.
    lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    gx = ndimage.sobel(lum, axis=1) / 4.0
    gy = ndimage.sobel(lum, axis=0) / 4.0
    grad_mag = np.hypot(gx, gy)

    # Secondary gentle-gradient candidate (for shaded studio backdrops like boost pad / turtle).
    soft_bg = (field_dist <= field_thresh * 1.45) & (grad_mag <= 18.0)
    flood_allow = bg_candidate | soft_bg

    # 8-connected multi-seed border flood-fill using SciPy label on allowed mask,
    # seeded strictly from perimeter pixels that belong to flood_allow (plus 4 corners).
    structure8 = np.ones((3, 3), dtype=np.int32)
    # Guarantee outer 1px border seeds that are within generous field distance are marked.
    border_mask = np.zeros((h, w), dtype=bool)
    border_mask[0, :] = True
    border_mask[h - 1, :] = True
    border_mask[:, 0] = True
    border_mask[:, w - 1] = True

    seed_mask = border_mask & (flood_allow | (field_dist <= field_thresh * 1.8))
    work_mask = flood_allow | seed_mask

    labeled, _ = ndimage.label(work_mask, structure=structure8)
    seed_labels = np.unique(labeled[seed_mask])
    seed_labels = seed_labels[seed_labels > 0]
    bg_mask = np.isin(labeled, seed_labels)

    # Fallback: if flood-fill was too conservative (left > 92% foreground), tighten with a
    # region-growing BFS that tolerates gradual backdrop drift while stopping at color edges.
    fg_frac = 1.0 - float(bg_mask.mean())
    if fg_frac > 0.90:
        bg_mask = _gradient_bfs_fallback(rgb, bg_field, base_thresh * 1.35)

    fg_mask = ~bg_mask

    # Morphological closing on tiny perimeter pinholes + fill ALL interior holes so white eyes,
    # teeth, windows, and specular highlights inside the sprite are NEVER punched out.
    fg_mask = ndimage.binary_closing(fg_mask, structure=np.ones((3, 3), dtype=bool), iterations=1)
    fg_mask = ndimage.binary_fill_holes(fg_mask)

    # Drop tiny disconnected dust/noise specks outside main subject.
    fg_labels, num_fg = ndimage.label(fg_mask, structure=structure8)
    if num_fg > 1:
        sizes = ndimage.sum(fg_mask, fg_labels, index=np.arange(1, num_fg + 1))
        max_sz = float(np.max(sizes)) if len(sizes) else 0.0
        min_keep = max(32.0, max_sz * 0.015)
        keep_ids = [i + 1 for i, sz in enumerate(sizes) if sz >= min_keep]
        if keep_ids:
            fg_mask = np.isin(fg_labels, keep_ids)

    # Re-close any holes after component pruning.
    fg_mask = ndimage.binary_fill_holes(fg_mask)

    # 1.5px soft edge feathering via Euclidean Distance Transform (EDT).
    dist_in = ndimage.distance_transform_edt(fg_mask)
    # Pixels at dist_in == 0 are outside (alpha=0); ramp smoothly over 1.5px into full opacity.
    alpha_f = np.clip((dist_in - 0.25) / 1.5, 0.0, 1.0)
    alpha_f[~fg_mask] = 0.0

    # 2px foreground-color unmixing defringe:
    # Replace RGB of boundary pixels (0 < dist_in <= 2.5) with nearest opaque interior pixel RGB.
    core_fg = dist_in >= 2.5
    if int(core_fg.sum()) < 16:
        core_fg = dist_in >= 1.5
    if int(core_fg.sum()) < 16:
        core_fg = fg_mask

    _, nearest_idx = ndimage.distance_transform_edt(~core_fg, return_distances=True, return_indices=True)
    out_rgb = rgb.copy()
    edge_band = fg_mask & (~core_fg)
    if np.any(edge_band):
        ny = nearest_idx[0][edge_band]
        nx = nearest_idx[1][edge_band]
        out_rgb[edge_band] = rgb[ny, nx]

    # Zero RGB on fully transparent pixels to avoid edge bleed and improve PNG compression.
    alpha_u8 = np.clip(np.round(alpha_f * 255.0), 0, 255).astype(np.uint8)
    out_rgb[alpha_u8 == 0] = 0.0

    out = np.empty((h, w, 4), dtype=np.uint8)
    out[:, :, :3] = np.clip(np.round(out_rgb), 0, 255).astype(np.uint8)
    out[:, :, 3] = alpha_u8
    return out


def _gradient_bfs_fallback(rgb: np.ndarray, bg_field: np.ndarray, max_field_dist: float) -> np.ndarray:
    """8-connected border BFS allowing smooth neighbor steps while respecting strong edges."""
    h, w, _ = rgb.shape
    visited = np.zeros((h, w), dtype=bool)
    queue: collections.deque[Tuple[int, int]] = collections.deque()

    for x in range(w):
        for y in (0, h - 1):
            if not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            if not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))

    neighbors = ((-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1))
    step_limit = 16.0
    field_dist = perceptual_dist(rgb, bg_field)

    while queue:
        cy, cx = queue.popleft()
        c_rgb = rgb[cy, cx]
        for dy, dx in neighbors:
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if field_dist[ny, nx] <= max_field_dist:
                    n_rgb = rgb[ny, nx]
                    diff = c_rgb - n_rgb
                    step = float(np.sqrt((2.0 * diff[0] ** 2 + 4.0 * diff[1] ** 2 + 3.0 * diff[2] ** 2) / 9.0))
                    if step <= step_limit:
                        visited[ny, nx] = True
                        queue.append((ny, nx))
    return visited


def has_opaque_corner(rgba: np.ndarray) -> bool:
    """Return True if any of the 4 image corners has alpha > 0."""
    h, w, _ = rgba.shape
    corners = (
        int(rgba[0, 0, 3]),
        int(rgba[0, w - 1, 3]),
        int(rgba[h - 1, 0, 3]),
        int(rgba[h - 1, w - 1, 3]),
    )
    return any(a > 0 for a in corners)


def tight_crop_and_center(rgba: np.ndarray) -> Image.Image:
    """Tight-crop to alpha > 12 bbox, scale into 232x232 (LANCZOS), center on 256x256 RGBA."""
    alpha = rgba[:, :, 3]
    ys, xs = np.where(alpha > ALPHA_BBOX_THRESHOLD)
    if len(ys) == 0 or len(xs) == 0:
        raise ValueError("Sprite foreground is empty after alpha matting (no pixels with alpha > 12).")

    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    cropped = rgba[y0:y1, x0:x1, :].copy()
    # Clean zero-alpha RGB noise.
    cropped[cropped[:, :, 3] == 0, :3] = 0

    ch, cw = cropped.shape[:2]
    scale = min(INNER_MAX_SIZE / float(cw), INNER_MAX_SIZE / float(ch))
    new_w = max(1, min(INNER_MAX_SIZE, int(round(cw * scale))))
    new_h = max(1, min(INNER_MAX_SIZE, int(round(ch * scale))))

    pil_crop = Image.fromarray(cropped, mode="RGBA")
    resized = pil_crop.resize((new_w, new_h), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
    ox = (CANVAS_SIZE - new_w) // 2
    oy = (CANVAS_SIZE - new_h) // 2
    canvas.paste(resized, (ox, oy), resized)

    # Guarantee 12px clean alpha==0 outer frame and zero RGB where alpha==0.
    arr = np.array(canvas, dtype=np.uint8)
    arr[arr[:, :, 3] == 0, :3] = 0
    return Image.fromarray(arr, mode="RGBA")


def save_optimized_png(im: Image.Image, out_path: Path) -> str:
    """Save RGBA PNG <= 80,000 bytes, falling back to FASTOCTREE RGBA quantization if needed."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_path, format="PNG", optimize=True, compress_level=9)
    if out_path.stat().st_size <= MAX_PNG_BYTES:
        return "rgba_png"

    for colors in (256, 192, 128, 96):
        q_im = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        q_im.save(out_path, format="PNG", optimize=True, compress_level=9)
        if out_path.stat().st_size <= MAX_PNG_BYTES:
            return f"fastoctree_{colors}"

    raise RuntimeError(f"Unable to compress sprite below {MAX_PNG_BYTES} bytes: {out_path} ({out_path.stat().st_size} B)")


def verify_output_sprite(asset_id: str, out_path: Path) -> Dict[str, object]:
    """Re-read saved PNG from disk and enforce all hard sprite assertions."""
    byte_size = out_path.stat().st_size
    if byte_size > MAX_PNG_BYTES:
        raise AssertionError(f"{asset_id}: file size {byte_size} exceeds {MAX_PNG_BYTES} bytes")

    with Image.open(out_path) as check_im:
        rgba = np.array(check_im.convert("RGBA"), dtype=np.uint8)

    h, w, _ = rgba.shape
    if w != CANVAS_SIZE or h != CANVAS_SIZE:
        raise AssertionError(f"{asset_id}: expected {CANVAS_SIZE}x{CANVAS_SIZE}, got {w}x{h}")

    corners = [
        int(rgba[0, 0, 3]),
        int(rgba[0, w - 1, 3]),
        int(rgba[h - 1, 0, 3]),
        int(rgba[h - 1, w - 1, 3]),
    ]
    if any(c != 0 for c in corners):
        raise AssertionError(f"{asset_id}: non-zero corner alpha detected: {corners}")

    alpha = rgba[:, :, 3]
    max_alpha = int(alpha.max())
    if max_alpha != 255:
        raise AssertionError(f"{asset_id}: max_alpha expected 255, got {max_alpha}")

    coverage = float((alpha > ALPHA_BBOX_THRESHOLD).mean())
    if not (MIN_COVERAGE <= coverage <= MAX_COVERAGE):
        raise AssertionError(
            f"{asset_id}: foreground coverage {coverage:.3f} outside [{MIN_COVERAGE}, {MAX_COVERAGE}]"
        )

    return {
        "asset_id": asset_id,
        "width": w,
        "height": h,
        "bytes": byte_size,
        "corner_alphas": corners,
        "max_alpha": max_alpha,
        "coverage_pct": round(coverage * 100.0, 2),
    }


def process_sprite(asset_id: str, src_path: Path, out_path: Path) -> Dict[str, object]:
    """Process one input PNG sprite into a clean-alpha 256x256 RGBA PNG."""
    if not src_path.is_file():
        raise FileNotFoundError(f"Missing source sprite for {asset_id}: {src_path}")

    with Image.open(src_path) as raw_im:
        rgba = np.array(raw_im.convert("RGBA"), dtype=np.uint8)

    matted = False
    if has_opaque_corner(rgba):
        rgba = remove_opaque_background(rgba)
        matted = True
    else:
        rgba = rgba.copy()
        rgba[rgba[:, :, 3] == 0, :3] = 0

    final_im = tight_crop_and_center(rgba)
    encoding = save_optimized_png(final_im, out_path)
    stats = verify_output_sprite(asset_id, out_path)
    stats["matted_opaque_bg"] = matted
    stats["encoding"] = encoding
    return stats


def run_batch(mapping: Dict[str, str], out_dir: Path) -> List[Dict[str, object]]:
    """Process a mapping of assetId -> srcPath into out_dir/<assetId>.png."""
    out_dir.mkdir(parents=True, exist_ok=True)
    results: List[Dict[str, object]] = []
    for asset_id, src_str in mapping.items():
        src_path = Path(src_str)
        out_path = out_dir / f"{asset_id}.png"
        results.append(process_sprite(asset_id, src_path, out_path))
    return results


def run_self_test() -> int:
    """Self-test across all 16 real Wishsmith Pantry sprites in a temporary directory."""
    repo_root = Path(__file__).resolve().parent.parent
    mapping = {aid: str(repo_root / rel) for aid, rel in DEFAULT_SELF_TEST_SPRITES.items()}
    with tempfile.TemporaryDirectory(prefix="wishsmith_sprite_alpha_test_") as tmp:
        results = run_batch(mapping, Path(tmp))
    matted_count = sum(1 for r in results if r["matted_opaque_bg"])
    total_bytes = sum(int(r["bytes"]) for r in results)
    summary = {
        "mode": "self-test",
        "status": "PASS",
        "sprite_count": len(results),
        "matted_opaque_count": matted_count,
        "already_transparent_count": len(results) - matted_count,
        "total_bytes": total_bytes,
        "max_sprite_bytes": max(int(r["bytes"]) for r in results),
        "sprites": results,
    }
    print(json.dumps(summary, indent=2))
    return 0


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Clean-alpha 256x256 RGBA sprite processor.")
    parser.add_argument("--in-json", type=str, help="Path to JSON file mapping assetId -> source PNG path.")
    parser.add_argument("--out-dir", type=str, help="Directory to write <assetId>.png outputs.")
    parser.add_argument("--self-test", action="store_true", help="Run self-test on all 16 curated sprites.")
    args = parser.parse_args(argv)

    if args.self_test:
        return run_self_test()

    if not args.in_json or not args.out_dir:
        parser.error("Provide --self-test OR both --in-json and --out-dir.")

    with open(args.in_json, "r", encoding="utf-8") as fh:
        mapping = json.load(fh)
    if not isinstance(mapping, dict) or not mapping:
        raise ValueError("--in-json must contain a non-empty JSON object mapping assetId -> srcPath.")

    results = run_batch(mapping, Path(args.out_dir))
    print(json.dumps({"status": "OK", "count": len(results), "sprites": results}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
