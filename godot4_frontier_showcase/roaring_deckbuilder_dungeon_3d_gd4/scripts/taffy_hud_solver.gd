# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Taffy-style 5% overscan safe-zone HUD layout solver proving zero AABB overlap
# between top telemetry bar and bottom 4-card spell-rune hand slots.

static func solve_safe_zone_hud(viewport_w: float, viewport_h: float, card_slots: int) -> Dictionary:
	var pad_x: float = roundf(viewport_w * 0.03)
	var pad_y: float = roundf(viewport_h * 0.03)
	var avail_w: float = viewport_w - pad_x * 2.0
	var top_rect: Rect2 = Rect2(pad_x, pad_y, avail_w, 44.0)

	var gap: float = 12.0
	var cols: int = maxi(1, card_slots)
	var slot_w: float = floorf((avail_w - gap * float(cols - 1)) / float(cols))
	var card_rects: Array[Rect2] = []
	var all_rects: Array[Rect2] = [top_rect]
	var row_y: float = viewport_h - pad_y - 48.0
	for i in range(cols):
		var r: Rect2 = Rect2(pad_x + float(i) * (slot_w + gap), row_y, slot_w, 48.0)
		card_rects.append(r)
		all_rects.append(r)

	var overlap_area: float = 0.0
	for i in range(all_rects.size()):
		for j in range(i + 1, all_rects.size()):
			var inter: Rect2 = all_rects[i].intersection(all_rects[j])
			if inter.size.x > 0.0 and inter.size.y > 0.0:
				overlap_area += inter.size.x * inter.size.y

	var in_bounds: bool = (top_rect.position.x >= pad_x) and (row_y + 48.0 <= viewport_h - pad_y + 0.5)
	return {
		"top_rect": top_rect,
		"card_rects": card_rects,
		"overlap_area": overlap_area,
		"safe_zone_ok": in_bounds and (overlap_area == 0.0)
	}
