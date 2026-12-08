# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Clean-room 16-bit chunked RoaringBitmap (hi16 -> sorted ArrayContainer or 65536-bit
# PackedInt32Array[2048] BitmapContainer) with 64-bit-safe SWAR popcount32 & bitwise-AND synergy.

const BITMAP_PROMOTE_THRESHOLD: int = 16
const WORDS_PER_CHUNK: int = 2048

var chunks: Dictionary = {}

static func popcount32(x_in: int) -> int:
	var x: int = x_in & 0xFFFFFFFF
	x = x - ((x >> 1) & 0x55555555)
	x = (x & 0x33333333) + ((x >> 2) & 0x33333333)
	x = (x + (x >> 4)) & 0x0F0F0F0F
	return ((x * 0x01010101) & 0xFFFFFFFF) >> 24

func add_value(val32: int) -> void:
	var u: int = val32 & 0xFFFFFFFF
	var hi: int = (u >> 16) & 0xFFFF
	var lo: int = u & 0xFFFF
	if not chunks.has(hi):
		chunks[hi] = {
			"dense": false,
			"arr": [],
			"bits": PackedInt32Array()
		}
	var c: Dictionary = chunks[hi]
	if bool(c["dense"]):
		var bits: PackedInt32Array = c["bits"]
		var w_idx: int = lo >> 5
		bits[w_idx] = int(bits[w_idx]) | (1 << (lo & 31))
		return

	var arr: Array = c["arr"]
	var pos: int = arr.bsearch(lo)
	if pos < arr.size() and int(arr[pos]) == lo:
		return
	arr.insert(pos, lo)
	if arr.size() >= BITMAP_PROMOTE_THRESHOLD:
		var dense_bits: PackedInt32Array = PackedInt32Array()
		dense_bits.resize(WORDS_PER_CHUNK)
		dense_bits.fill(0)
		for item in arr:
			var v: int = int(item)
			var wi: int = v >> 5
			dense_bits[wi] = int(dense_bits[wi]) | (1 << (v & 31))
		c["dense"] = true
		c["bits"] = dense_bits
		c["arr"] = []

func chunk_count() -> int:
	return chunks.size()

func cardinality() -> int:
	var total: int = 0
	for hi in chunks.keys():
		var c: Dictionary = chunks[hi]
		if bool(c["dense"]):
			var bits: PackedInt32Array = c["bits"]
			for w in range(WORDS_PER_CHUNK):
				var word: int = int(bits[w]) & 0xFFFFFFFF
				if word != 0:
					total += popcount32(word)
		else:
			var arr: Array = c["arr"]
			total += arr.size()
	return total

func bitwise_and_cardinality(other: RefCounted) -> int:
	var other_chunks: Dictionary = other.get("chunks")
	var matches: int = 0
	for hi in chunks.keys():
		if not other_chunks.has(hi):
			continue
		var ca: Dictionary = chunks[hi]
		var cb: Dictionary = other_chunks[hi]
		var da: bool = bool(ca["dense"])
		var db: bool = bool(cb["dense"])
		if da and db:
			var ba: PackedInt32Array = ca["bits"]
			var bb: PackedInt32Array = cb["bits"]
			for w in range(WORDS_PER_CHUNK):
				var inter: int = (int(ba[w]) & int(bb[w])) & 0xFFFFFFFF
				if inter != 0:
					matches += popcount32(inter)
		elif (not da) and (not db):
			var aa: Array = ca["arr"]
			var ab: Array = cb["arr"]
			var i: int = 0
			var j: int = 0
			while i < aa.size() and j < ab.size():
				var va: int = int(aa[i])
				var vb: int = int(ab[j])
				if va == vb:
					matches += 1
					i += 1
					j += 1
				elif va < vb:
					i += 1
				else:
					j += 1
		else:
			var dense_c: Dictionary = ca if da else cb
			var sparse_c: Dictionary = cb if da else ca
			var d_bits: PackedInt32Array = dense_c["bits"]
			var s_arr: Array = sparse_c["arr"]
			for item in s_arr:
				var lo: int = int(item)
				var mask: int = 1 << (lo & 31)
				if (int(d_bits[lo >> 5]) & mask) != 0:
					matches += 1
	return matches
