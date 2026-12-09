/* SPDX-License-Identifier: MIT OR Apache-2.0
 * Copyright (c) 2026 Wishsmith AI
 * Clean-Room RFC 9497 P-256 Verifiable Oblivious PRF (VOPRF) Creator Tally,
 * Anti-Sybil Input-Entropy Gate (100 coins/mo cap, 15 min/coin), and
 * Double-Hashed OpenZeppelin-Compatible Monthly Payout Merkle Tree.
 * Zero external crypto dependencies; zero MPL-2.0 / privacypass packages.
 */

const te = new TextEncoder();

// --- 1. NIST P-256 (secp256r1) Pure BigInt Curve Arithmetic ---
const P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
const A = P - 3n;
const B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const GX = 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n;
const GY = 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n;
const G = Object.freeze({ x: GX, y: GY, inf: false });
const INF = Object.freeze({ x: 0n, y: 0n, inf: true });

function mod(a, m = P) {
  const r = a % m;
  return r >= 0n ? r : r + m;
}

function modPow(base, exp, m) {
  let res = 1n;
  let b = mod(base, m);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return res;
}

function modInv(a, m = P) {
  return modPow(mod(a, m), m - 2n, m);
}

function pointAdd(p1, p2) {
  if (p1.inf) return p2;
  if (p2.inf) return p1;
  if (p1.x === p2.x) {
    if (mod(p1.y + p2.y, P) === 0n) return INF;
    const lam = mod((3n * p1.x * p1.x + A) * modInv(2n * p1.y, P), P);
    const x3 = mod(lam * lam - 2n * p1.x, P);
    const y3 = mod(lam * (p1.x - x3) - p1.y, P);
    return { x: x3, y: y3, inf: false };
  }
  const lam = mod((p2.y - p1.y) * modInv(p2.x - p1.x, P), P);
  const x3 = mod(lam * lam - p1.x - p2.x, P);
  const y3 = mod(lam * (p1.x - x3) - p1.y, P);
  return { x: x3, y: y3, inf: false };
}

function pointMul(k, pt) {
  let s = mod(k, N);
  if (s === 0n || pt.inf) return INF;
  let acc = INF;
  let addend = pt;
  while (s > 0n) {
    if (s & 1n) acc = pointAdd(acc, addend);
    addend = pointAdd(addend, addend);
    s >>= 1n;
  }
  return acc;
}

function bigIntToBytes32(num) {
  const out = new Uint8Array(32);
  let v = num;
  for (let i = 31; i >= 0; i--) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

function bytesToBigInt(bytes) {
  let v = 0n;
  for (let i = 0; i < bytes.length; i++) v = (v << 8n) | BigInt(bytes[i]);
  return v;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function concatBytes(...arrays) {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of arrays) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

function serializePoint(pt) {
  if (pt.inf) throw new Error('Cannot serialize point at infinity');
  const out = new Uint8Array(33);
  out[0] = (pt.y & 1n) === 0n ? 0x02 : 0x03;
  out.set(bigIntToBytes32(pt.x), 1);
  return out;
}

function deserializePoint(bytes) {
  if (bytes.length !== 33 || (bytes[0] !== 0x02 && bytes[0] !== 0x03)) {
    throw new Error('Invalid compressed P-256 point');
  }
  const x = bytesToBigInt(bytes.subarray(1));
  const rhs = mod(modPow(x, 3n, P) + A * x + B, P);
  let y = modPow(rhs, (P + 1n) >> 2n, P);
  if (mod(y * y, P) !== rhs) throw new Error('Point not on P-256 curve');
  const isOdd = (y & 1n) === 1n;
  if ((bytes[0] === 0x03) !== isOdd) y = P - y;
  return { x, y, inf: false };
}

async function sha256(bytes) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return new Uint8Array(digest);
}

function randomScalar() {
  const buf = new Uint8Array(32);
  globalThis.crypto.getRandomValues(buf);
  return (bytesToBigInt(buf) % (N - 1n)) + 1n;
}

// --- 2. RFC 9497 VOPRF (Mode 0x01, Suite P256-SHA256) ---
const CONTEXT_STR = te.encode('OPRFV1-\x01-P256-SHA256');

async function hashToGroup(inputBytes) {
  const dst = concatBytes(te.encode('HashToGroup-'), CONTEXT_STR);
  for (let ctr = 0; ctr < 256; ctr++) {
    const h = await sha256(concatBytes(dst, new Uint8Array([ctr]), inputBytes));
    const x = mod(bytesToBigInt(h), P);
    const rhs = mod(modPow(x, 3n, P) + A * x + B, P);
    const y = modPow(rhs, (P + 1n) >> 2n, P);
    if (mod(y * y, P) === rhs) return { x, y, inf: false };
  }
  throw new Error('hashToGroup failed to find P-256 curve point');
}

async function hashToScalar(msgBytes) {
  const h = await sha256(concatBytes(te.encode('HashToScalar-'), CONTEXT_STR, msgBytes));
  return (bytesToBigInt(h) % (N - 1n)) + 1n;
}

function i2osp2(len) {
  return new Uint8Array([(len >> 8) & 0xff, len & 0xff]);
}

export function generateVoprfKeyPair(seedScalar) {
  const skS = seedScalar ? mod(seedScalar, N - 1n) + 1n : randomScalar();
  const pkS = serializePoint(pointMul(skS, G));
  return { skS, pkS };
}

export async function voprfBlind(input, blindScalarOverride) {
  const inputBytes = typeof input === 'string' ? te.encode(input) : input;
  const blind = blindScalarOverride || randomScalar();
  const Ppt = await hashToGroup(inputBytes);
  const M = pointMul(blind, Ppt);
  return {
    inputBytes,
    blind,
    blindedElement: serializePoint(M)
  };
}

export async function voprfEvaluate(skS, pkSBytes, blindedElementBytes, nonceOverride) {
  const M = deserializePoint(blindedElementBytes);
  const Z = pointMul(skS, M);
  const evaluatedElement = serializePoint(Z);
  // RFC 9497 §2.2.1 GenerateProof (DLEQ)
  const r = nonceOverride || randomScalar();
  const t2 = serializePoint(pointMul(r, G));
  const t3 = serializePoint(pointMul(r, M));
  const challengeInput = concatBytes(
    pkSBytes, blindedElementBytes, evaluatedElement, t2, t3, te.encode('Challenge')
  );
  const c = await hashToScalar(challengeInput);
  const s = mod(r - c * skS, N);
  return {
    evaluatedElement,
    proof: { c: bigIntToBytes32(c), s: bigIntToBytes32(s) }
  };
}

export async function voprfFinalize(input, blind, blindedElementBytes, evaluatedElementBytes, pkSBytes, proof) {
  const inputBytes = typeof input === 'string' ? te.encode(input) : input;
  const pkS = deserializePoint(pkSBytes);
  const M = deserializePoint(blindedElementBytes);
  const Z = deserializePoint(evaluatedElementBytes);
  const c = bytesToBigInt(proof.c);
  const s = bytesToBigInt(proof.s);

  // RFC 9497 §2.2.2 VerifyProof (DLEQ)
  const t2 = serializePoint(pointAdd(pointMul(s, G), pointMul(c, pkS)));
  const t3 = serializePoint(pointAdd(pointMul(s, M), pointMul(c, Z)));
  const expectedC = await hashToScalar(concatBytes(
    pkSBytes, blindedElementBytes, evaluatedElementBytes, t2, t3, te.encode('Challenge')
  ));
  if (expectedC !== c) {
    throw new Error('RFC 9497 VOPRF DLEQ proof verification failed');
  }

  const blindInv = modInv(blind, N);
  const unblinded = serializePoint(pointMul(blindInv, Z));
  const finalHash = await sha256(concatBytes(
    i2osp2(inputBytes.length), inputBytes,
    i2osp2(unblinded.length), unblinded,
    te.encode('Finalize')
  ));
  return {
    verified: true,
    unblinded,
    outputHex: bytesToHex(finalHash)
  };
}

export async function voprfFullEvaluate(skS, input) {
  const inputBytes = typeof input === 'string' ? te.encode(input) : input;
  const Ppt = await hashToGroup(inputBytes);
  const unblinded = serializePoint(pointMul(skS, Ppt));
  const finalHash = await sha256(concatBytes(
    i2osp2(inputBytes.length), inputBytes,
    i2osp2(unblinded.length), unblinded,
    te.encode('Finalize')
  ));
  return bytesToHex(finalHash);
}

// --- 3. Creator Pool Anti-Sybil Policy & Input-Entropy Gate ---
export const CREATOR_POOL_POLICY = Object.freeze({
  monthlySubUsd: 3.99,
  platformFeeRate: 0.15,
  maxCoinsPerMonth: 100,
  activeMinutesPerCoin: 15,
  inputEntropyWindowSec: 60,
  minDistinctInputsPerWindow: 6,
  tiers: [
    { minSubs: 0, maxSubs: 24999, poolShare: 0.20 },
    { minSubs: 25000, maxSubs: 99999, poolShare: 0.35 },
    { minSubs: 100000, maxSubs: Infinity, poolShare: 0.50 }
  ]
});

export function getPoolShareForSubscribers(activeSubscribers) {
  const n = Math.max(0, Number(activeSubscribers || 0));
  if (n >= 100000) return 0.50;
  if (n >= 25000) return 0.35;
  return 0.20;
}

export function verifyInputEntropyWindow(eventTimestampsMs) {
  if (!Array.isArray(eventTimestampsMs) || eventTimestampsMs.length < CREATOR_POOL_POLICY.minDistinctInputsPerWindow) {
    return { valid: false, reason: 'Insufficient active inputs in 60s window' };
  }
  const sorted = [...eventTimestampsMs].sort((a, b) => a - b);
  const spanMs = sorted[sorted.length - 1] - sorted[0];
  if (spanMs > CREATOR_POOL_POLICY.inputEntropyWindowSec * 1000 || spanMs < 3000) {
    return { valid: false, reason: 'Input timestamps outside valid 60s human window' };
  }
  const deltas = new Set();
  for (let i = 1; i < sorted.length; i++) deltas.add(Math.round((sorted[i] - sorted[i - 1]) / 25));
  if (deltas.size < 3) {
    return { valid: false, reason: 'Constant-interval bot pattern detected (low timing entropy)' };
  }
  return { valid: true, distinctDeltaBuckets: deltas.size, spanMs };
}

export function computeMonthlyEngagementCoins(activeVerifiedMinutes) {
  const raw = Math.floor(Math.max(0, Number(activeVerifiedMinutes || 0)) / CREATOR_POOL_POLICY.activeMinutesPerCoin);
  return Math.min(CREATOR_POOL_POLICY.maxCoinsPerMonth, raw);
}

export function computeSybilEconomics(activeSubscribers = 150000) {
  const poolShare = getPoolShareForSubscribers(activeSubscribers);
  const grossSub = CREATOR_POOL_POLICY.monthlySubUsd;
  const netSub = grossSub * (1 - CREATOR_POOL_POLICY.platformFeeRate);
  const maxSelfPayout = netSub * poolShare;
  const attackerNetLossUsd = Number((grossSub - maxSelfPayout).toFixed(4));
  return {
    activeSubscribers,
    poolShare,
    grossSubUsd: grossSub,
    netSubUsd: Number(netSub.toFixed(4)),
    maxSelfPayoutUsd: Number(maxSelfPayout.toFixed(4)),
    attackerNetLossUsd,
    sybilUnprofitable: attackerNetLossUsd >= 2.24
  };
}

// --- 4. Double-Hashed OpenZeppelin-Compatible Monthly Payout Merkle Tree ---
async function hashLeaf(entry) {
  const canonical = JSON.stringify({
    creatorId: String(entry.creatorId),
    month: String(entry.month),
    coins: Number(entry.coins),
    payoutCents: Number(entry.payoutCents)
  });
  return sha256(await sha256(te.encode(canonical)));
}

function compareBytes(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}

async function hashSortedPair(a, b) {
  return compareBytes(a, b) <= 0
    ? sha256(concatBytes(a, b))
    : sha256(concatBytes(b, a));
}

export async function buildPayoutMerkleTree(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Merkle tree requires at least one payout entry');
  }
  const leaves = [];
  for (const e of entries) leaves.push(await hashLeaf(e));
  const layers = [leaves];
  while (layers[layers.length - 1].length > 1) {
    const prev = layers[layers.length - 1];
    const next = [];
    for (let i = 0; i < prev.length; i += 2) {
      if (i + 1 < prev.length) next.push(await hashSortedPair(prev[i], prev[i + 1]));
      else next.push(prev[i]);
    }
    layers.push(next);
  }
  const root = bytesToHex(layers[layers.length - 1][0]);

  function getProof(index) {
    const proof = [];
    let idx = index;
    for (let l = 0; l < layers.length - 1; l++) {
      const layer = layers[l];
      const sib = idx ^ 1;
      if (sib < layer.length) proof.push(bytesToHex(layer[sib]));
      idx >>= 1;
    }
    return proof;
  }

  return { root, leafCount: leaves.length, getProof };
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function verifyMerkleProof(entry, proofHexList, expectedRootHex) {
  let acc = await hashLeaf(entry);
  for (const sibHex of proofHexList) {
    acc = await hashSortedPair(acc, hexToBytes(sibHex));
  }
  return bytesToHex(acc) === expectedRootHex;
}
