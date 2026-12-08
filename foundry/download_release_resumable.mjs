// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Zero-dependency resumable GitHub Release asset downloader via HTTP Range chunks (`download_release_resumable.mjs`).
 * Refreshes signed 302 redirect URLs automatically so multi-hour slow-link downloads never lose progress or fail 403/timeout.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readSync, statSync, truncateSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const CHUNK_BYTES = 8 * 1024 * 1024;
const TAIL_REWIND_BYTES = 1024 * 1024;

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--') && i + 1 < argv.length) {
      out[argv[i].slice(2)] = argv[i + 1];
      i++;
    }
  }
  return out;
}

function sha256Streaming(filePath) {
  const hash = createHash('sha256');
  const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
  const fd = openSync(filePath, 'r');
  try {
    let n = 0;
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, n));
    }
  } finally {
    closeSync(fd);
  }
  return hash.digest('hex');
}

async function resolveSignedAssetUrl(apiAssetUrl, token) {
  if (!token) {
    const res = await fetch(apiAssetUrl, {
      method: 'HEAD',
      headers: { 'User-Agent': 'wishsmith-resumable-downloader/1.0' },
      redirect: 'follow',
      signal: AbortSignal.timeout(30000),
    });
    if (res.url) return res.url;
    return apiAssetUrl;
  }
  const res = await fetch(apiAssetUrl, {
    headers: {
      Accept: 'application/octet-stream',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'wishsmith-resumable-downloader/1.0',
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  const loc = res.headers.get('location');
  if (loc) return loc;
  if (res.ok && res.url) return res.url;
  throw new Error(`Failed to resolve redirect URL for asset (status=${res.status})`);
}

async function probeDirectUrlSize(url) {
  const res = await fetch(url, {
    headers: { Range: 'bytes=0-0', 'User-Agent': 'wishsmith-resumable-downloader/1.0' },
    redirect: 'follow',
    signal: AbortSignal.timeout(30000),
  });
  const cr = res.headers.get('content-range');
  const m = cr && cr.match(/\/(\d+)$/);
  if (m) return { size: Number(m[1]), assetUrl: url };
  const cl = res.headers.get('content-length');
  if (cl && Number(cl) > 1) return { size: Number(cl), assetUrl: url };
  throw new Error(`Could not probe Content-Range / Content-Length from ${url} (status=${res.status})`);
}

async function downloadResumable({ repo, tag, assetName, directUrl, destPath, expectedSha256 }) {
  let expectedSize = 0;
  let assetApiUrl = null;
  let token = null;
  if (directUrl) {
    const probed = await probeDirectUrlSize(directUrl);
    expectedSize = probed.size;
    assetApiUrl = probed.assetUrl;
  } else {
    const relRaw = execFileSync('gh', ['api', `repos/${repo}/releases/tags/${tag}`], { encoding: 'utf8', timeout: 30000 });
    const rel = JSON.parse(relRaw);
    const asset = (rel.assets || []).find((a) => a.name === assetName);
    if (!asset) throw new Error(`Asset "${assetName}" not found in ${repo}@${tag}`);
    expectedSize = Number(asset.size);
    assetApiUrl = asset.url;
    token = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', timeout: 10000 }).trim();
  }
  const absDest = resolve(destPath);
  mkdirSync(dirname(absDest), { recursive: true });

  let offset = 0;
  if (existsSync(absDest)) {
    const curSize = statSync(absDest).size;
    if (curSize === expectedSize) {
      const sha = sha256Streaming(absDest);
      if (!expectedSha256 || sha.toLowerCase() === expectedSha256.toLowerCase()) {
        console.log(`DOWNLOAD_RESUMABLE_OK ${sha} (already verified, ${expectedSize} bytes)`);
        return { ok: true, sha256: sha, bytes: expectedSize };
      }
      console.warn(`[resumable] Size matched ${curSize} but sha256 differed (${sha}); restarting.`);
      truncateSync(absDest, 0);
      offset = 0;
    } else if (curSize > expectedSize) {
      truncateSync(absDest, 0);
      offset = 0;
    } else if (curSize > 0) {
      offset = Math.max(0, curSize - TAIL_REWIND_BYTES);
      truncateSync(absDest, offset);
      console.log(`[resumable] Rewinding 1 MiB from ${curSize} -> resuming at byte ${offset} / ${expectedSize}`);
    }
  }

  let signedUrl = await resolveSignedAssetUrl(assetApiUrl, token);
  let chunksSinceRefresh = 0;
  let lastReportByte = offset;
  const startByte = offset;
  const tStart = Date.now();

  while (offset < expectedSize) {
    const end = Math.min(expectedSize - 1, offset + CHUNK_BYTES - 1);
    const wantLen = end - offset + 1;
    let chunkBuf = null;

    for (let attempt = 1; attempt <= 10; attempt++) {
      try {
        if (chunksSinceRefresh >= 3 || attempt > 1) {
          signedUrl = await resolveSignedAssetUrl(assetApiUrl, token);
          chunksSinceRefresh = 0;
        }
        const res = await fetch(signedUrl, {
          headers: { Range: `bytes=${offset}-${end}` },
          signal: AbortSignal.timeout(180000),
        });
        if (!res.ok && res.status !== 206) {
          throw new Error(`HTTP ${res.status}`);
        }
        const ab = await res.arrayBuffer();
        if (ab.byteLength !== wantLen) {
          throw new Error(`Short read: got ${ab.byteLength} != expected ${wantLen}`);
        }
        chunkBuf = Buffer.from(ab);
        break;
      } catch (err) {
        const backoffMs = Math.min(30000, 2000 * attempt);
        console.warn(`[resumable] Chunk ${offset}-${end} attempt ${attempt}/10 failed (${err.message}); retrying in ${backoffMs}ms`);
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }

    if (!chunkBuf) {
      throw new Error(`Aborted after 10 retries at byte offset ${offset}/${expectedSize}`);
    }

    appendFileSync(absDest, chunkBuf);
    offset += chunkBuf.length;
    chunksSinceRefresh++;

    if (offset - lastReportByte >= 32 * 1024 * 1024 || offset === expectedSize) {
      lastReportByte = offset;
      const elapsedS = Math.max(0.1, (Date.now() - tStart) / 1000);
      const bps = (offset - startByte) / elapsedS;
      const kbps = bps / 1024;
      const pct = ((offset / expectedSize) * 100).toFixed(1);
      const doneMb = (offset / (1024 * 1024)).toFixed(1);
      const totMb = (expectedSize / (1024 * 1024)).toFixed(1);
      const etaMin = bps > 1 ? ((expectedSize - offset) / bps / 60).toFixed(1) : '?';
      console.log(`PROGRESS ${pct}% (${doneMb}/${totMb} MB, ${kbps.toFixed(1)} KB/s, ETA ${etaMin}m)`);
    }
  }

  const finalSha = sha256Streaming(absDest);
  if (expectedSha256 && finalSha.toLowerCase() !== expectedSha256.toLowerCase()) {
    throw new Error(`Final SHA-256 mismatch: expected ${expectedSha256}, got ${finalSha}`);
  }
  console.log(`DOWNLOAD_RESUMABLE_OK ${finalSha}`);
  return { ok: true, sha256: finalSha, bytes: expectedSize };
}

const args = parseArgs(process.argv);
if (!args.dest || (!args.url && (!args.repo || !args.tag || !args.asset))) {
  console.error('Usage: node foundry/download_release_resumable.mjs (--url <https://...> | --repo <owner/repo> --tag <tag> --asset <name>) --dest <file> [--sha256 <hex>]');
  process.exit(2);
}

await downloadResumable({
  repo: args.repo || null,
  tag: args.tag || null,
  assetName: args.asset || null,
  directUrl: args.url || null,
  destPath: args.dest,
  expectedSha256: args.sha256 || null,
});
