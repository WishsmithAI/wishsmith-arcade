// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Bit-exact GGUF v3 LoRA Un-Fuser (`split_qkv_gate_lora_gguf.mjs`):
 * Splits block-diagonal `blk.<L>.attn_qkv_gate.weight.lora_{a,b}` (`[2048,16]` & `[16,8192]`)
 * back into split `blk.<L>.attn_qkv.weight.lora_{a,b}` (`[2048,8]` & `[8,6144]`) and
 * `blk.<L>.attn_gate.weight.lora_{a,b}` (`[2048,8]` & `[8,2048]`) while verifying zero
 * off-diagonal weight leakage (`0.000000`). Keeps original cartridge unmodified.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const GGUF_MAGIC = Buffer.from('GGUF', 'ascii');
const GGML_TYPE_INFO = {
  0: { name: 'F32', elemBytes: 4 },
  1: { name: 'F16', elemBytes: 2 },
};

function readString(buf, state) {
  const len = Number(buf.readBigUInt64LE(state.off));
  state.off += 8;
  const s = buf.toString('utf8', state.off, state.off + len);
  state.off += len;
  return s;
}

function skipValue(buf, type, state) {
  switch (type) {
    case 0: case 1: case 7: state.off += 1; return null;
    case 2: case 3: state.off += 2; return null;
    case 4: { const v = buf.readUInt32LE(state.off); state.off += 4; return v; }
    case 5: { const v = buf.readInt32LE(state.off); state.off += 4; return v; }
    case 6: state.off += 4; return null;
    case 8: return readString(buf, state);
    case 9: {
      const arrType = buf.readUInt32LE(state.off);
      const arrLen = Number(buf.readBigUInt64LE(state.off + 4));
      state.off += 12;
      for (let i = 0; i < arrLen; i++) skipValue(buf, arrType, state);
      return null;
    }
    case 10: case 11: case 12: state.off += 8; return null;
    default: throw new Error(`Unsupported GGUF value type ${type} at offset ${state.off}`);
  }
}

function encodeString(str) {
  const sBuf = Buffer.from(str, 'utf8');
  const out = Buffer.allocUnsafe(8 + sBuf.length);
  out.writeBigUInt64LE(BigInt(sBuf.length), 0);
  sBuf.copy(out, 8);
  return out;
}

function alignUp(n, align) {
  return Math.ceil(n / align) * align;
}

function f16BitsToFloat(bits) {
  if ((bits & 0x7fff) === 0) return 0;
  const s = (bits & 0x8000) ? -1 : 1;
  const e = (bits >> 10) & 0x1f;
  const m = bits & 0x03ff;
  if (e === 0) return s * Math.pow(2, -14) * (m / 1024);
  if (e === 31) return m ? NaN : s * Infinity;
  return s * Math.pow(2, e - 15) * (1 + m / 1024);
}

export function splitQkvGateLoraGguf(inputPath, outputPath) {
  const buf = readFileSync(inputPath);
  assert.ok(buf.subarray(0, 4).equals(GGUF_MAGIC), `Not a GGUF file: ${inputPath}`);
  const version = buf.readUInt32LE(4);
  assert.equal(version, 3, `Expected GGUF v3, got v${version}`);
  const nTensors = Number(buf.readBigUInt64LE(8));
  const nKv = Number(buf.readBigUInt64LE(16));

  const state = { off: 24 };
  let alignment = 32;
  for (let i = 0; i < nKv; i++) {
    const k = readString(buf, state);
    const vtype = buf.readUInt32LE(state.off);
    state.off += 4;
    const val = skipValue(buf, vtype, state);
    if (k === 'general.alignment' && typeof val === 'number' && val > 0) alignment = val;
  }
  const kvRaw = buf.subarray(24, state.off);

  const inTensors = [];
  for (let i = 0; i < nTensors; i++) {
    const name = readString(buf, state);
    const nDims = buf.readUInt32LE(state.off);
    state.off += 4;
    const dims = [];
    for (let d = 0; d < nDims; d++) {
      dims.push(Number(buf.readBigUInt64LE(state.off)));
      state.off += 8;
    }
    const ggmlType = buf.readUInt32LE(state.off);
    const offset = Number(buf.readBigUInt64LE(state.off + 4));
    state.off += 12;
    inTensors.push({ name, nDims, dims, ggmlType, offset });
  }
  const inDataStart = alignUp(state.off, alignment);

  const byName = new Map(inTensors.map((t) => [t.name, t]));
  const outTensors = [];
  let layersSplit = 0;
  let maxOffdiagAbs = 0;

  for (const t of inTensors) {
    const m = t.name.match(/^(blk\.\d+\.)attn_qkv_gate\.weight\.(lora_a|lora_b)$/);
    if (!m) {
      const ti = GGML_TYPE_INFO[t.ggmlType];
      assert.ok(ti, `Unsupported tensor type ${t.ggmlType} on ${t.name}`);
      const nElems = t.dims.reduce((a, b) => a * b, 1);
      const data = buf.subarray(inDataStart + t.offset, inDataStart + t.offset + nElems * ti.elemBytes);
      outTensors.push({ name: t.name, nDims: t.nDims, dims: t.dims, ggmlType: t.ggmlType, data });
      continue;
    }

    const prefix = m[1];
    const kind = m[2];
    const ti = GGML_TYPE_INFO[t.ggmlType];
    assert.ok(ti, `Unsupported tensor type ${t.ggmlType} on ${t.name}`);
    const elemBytes = ti.elemBytes;
    const raw = buf.subarray(inDataStart + t.offset, inDataStart + t.offset + t.dims[0] * t.dims[1] * elemBytes);

    if (kind === 'lora_a') {
      // [ne0=2048, ne1=16] -> rows 0..7 to attn_qkv, rows 8..15 to attn_gate
      const [ne0, ne1] = t.dims;
      assert.equal(ne1 % 2, 0, `Expected even rank in ${t.name}, got ${ne1}`);
      const rHalf = ne1 / 2;
      const halfBytes = ne0 * rHalf * elemBytes;
      outTensors.push({
        name: `${prefix}attn_qkv.weight.lora_a`,
        nDims: 2,
        dims: [ne0, rHalf],
        ggmlType: t.ggmlType,
        data: Buffer.from(raw.subarray(0, halfBytes)),
      });
      outTensors.push({
        name: `${prefix}attn_gate.weight.lora_a`,
        nDims: 2,
        dims: [ne0, rHalf],
        ggmlType: t.ggmlType,
        data: Buffer.from(raw.subarray(halfBytes, halfBytes * 2)),
      });
      layersSplit++;
    } else {
      // lora_b: [ne0=16, ne1=8192] -> QKV rows 0..6143 (cols 0..7) & Gate rows 6144..8191 (cols 8..15)
      const [ne0, ne1] = t.dims;
      assert.equal(ne0 % 2, 0, `Expected even rank in ${t.name}, got ${ne0}`);
      const rHalf = ne0 / 2;
      const qkvRows = Math.round((ne1 * 3) / 4); // 6144 for 8192
      const gateRows = ne1 - qkvRows;          // 2048 for 8192
      const rowStride = ne0 * elemBytes;
      const halfRowBytes = rHalf * elemBytes;

      // Verify off-diagonal blocks are identically 0
      for (let r = 0; r < ne1; r++) {
        const offStartCol = r < qkvRows ? rHalf : 0;
        for (let c = 0; c < rHalf; c++) {
          const bytePos = r * rowStride + (offStartCol + c) * elemBytes;
          const v = t.ggmlType === 1
            ? Math.abs(f16BitsToFloat(raw.readUInt16LE(bytePos)))
            : Math.abs(raw.readFloatLE(bytePos));
          if (v > maxOffdiagAbs) maxOffdiagAbs = v;
        }
      }
      assert.ok(maxOffdiagAbs === 0, `Non-zero off-diagonal element (${maxOffdiagAbs}) in ${t.name}`);

      const qkvBuf = Buffer.allocUnsafe(qkvRows * halfRowBytes);
      for (let r = 0; r < qkvRows; r++) {
        raw.copy(qkvBuf, r * halfRowBytes, r * rowStride, r * rowStride + halfRowBytes);
      }
      const gateBuf = Buffer.allocUnsafe(gateRows * halfRowBytes);
      for (let r = 0; r < gateRows; r++) {
        const srcRow = qkvRows + r;
        raw.copy(gateBuf, r * halfRowBytes, srcRow * rowStride + halfRowBytes, srcRow * rowStride + rowStride);
      }

      outTensors.push({ name: `${prefix}attn_qkv.weight.lora_b`, nDims: 2, dims: [rHalf, qkvRows], ggmlType: t.ggmlType, data: qkvBuf });
      outTensors.push({ name: `${prefix}attn_gate.weight.lora_b`, nDims: 2, dims: [rHalf, gateRows], ggmlType: t.ggmlType, data: gateBuf });
    }
  }

  // Recompute relative offsets and serialize GGUF v3
  let curRelOff = 0;
  const infoChunks = [];
  for (const t of outTensors) {
    t.outOffset = curRelOff;
    curRelOff = alignUp(curRelOff + t.data.length, alignment);
    const nameBuf = encodeString(t.name);
    const metaBuf = Buffer.allocUnsafe(4 + 8 * t.nDims + 12);
    metaBuf.writeUInt32LE(t.nDims, 0);
    for (let d = 0; d < t.nDims; d++) metaBuf.writeBigUInt64LE(BigInt(t.dims[d]), 4 + 8 * d);
    metaBuf.writeUInt32LE(t.ggmlType, 4 + 8 * t.nDims);
    metaBuf.writeBigUInt64LE(BigInt(t.outOffset), 4 + 8 * t.nDims + 4);
    infoChunks.push(nameBuf, metaBuf);
  }

  const headerBuf = Buffer.allocUnsafe(24);
  GGUF_MAGIC.copy(headerBuf, 0);
  headerBuf.writeUInt32LE(3, 4);
  headerBuf.writeBigUInt64LE(BigInt(outTensors.length), 8);
  headerBuf.writeBigUInt64LE(BigInt(nKv), 16);

  const metaTotal = headerBuf.length + kvRaw.length + infoChunks.reduce((s, c) => s + c.length, 0);
  const outDataStart = alignUp(metaTotal, alignment);
  const totalOutBytes = outDataStart + curRelOff;
  const outBuf = Buffer.alloc(totalOutBytes, 0);

  let pos = 0;
  headerBuf.copy(outBuf, pos); pos += headerBuf.length;
  kvRaw.copy(outBuf, pos); pos += kvRaw.length;
  for (const c of infoChunks) { c.copy(outBuf, pos); pos += c.length; }
  for (const t of outTensors) { t.data.copy(outBuf, outDataStart + t.outOffset); }

  const absOut = resolve(outputPath);
  mkdirSync(dirname(absOut), { recursive: true });
  writeFileSync(absOut, outBuf);
  return {
    ok: true,
    input_path: resolve(inputPath),
    output_path: absOut,
    in_tensors: inTensors.length,
    out_tensors: outTensors.length,
    layers_split: layersSplit,
    max_offdiag_err: maxOffdiagAbs,
    bytes: outBuf.length,
  };
}

if (process.argv[1]?.endsWith('split_qkv_gate_lora_gguf.mjs')) {
  const inIdx = process.argv.indexOf('--in');
  const outIdx = process.argv.indexOf('--out');
  const inPath = inIdx !== -1 ? process.argv[inIdx + 1] : null;
  const outPath = outIdx !== -1 ? process.argv[outIdx + 1] : null;
  if (!inPath || !outPath || !existsSync(inPath)) {
    console.error('Usage: node foundry/split_qkv_gate_lora_gguf.mjs --in <lora.gguf> --out <split.gguf>');
    process.exit(2);
  }
  console.log('SPLIT_QKV_GATE_LORA_OK', JSON.stringify(splitQkvGateLoraGguf(inPath, outPath)));
}
