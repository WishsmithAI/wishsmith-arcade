// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const GPU_LOCK_PATH = join(tmpdir(), 'wishsmith_gpu.lock');
export const RUNTIME_ROOT = resolve(import.meta.dirname, '..', '..', '_foundry_runtime');

function isPidAlive(pid) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

export function getGpuHealth() {
  try {
    const out = execFileSync('nvidia-smi', [
      '--query-gpu=name,memory.total,memory.used,memory.free,temperature.gpu,utilization.gpu',
      '--format=csv,noheader,nounits',
    ], { encoding: 'utf8', timeout: 5000 }).trim();
    const parts = out.split(',').map((s) => s.trim());
    return {
      name: parts[0] || 'unknown',
      vram_total_mib: Number(parts[1] || 0),
      vram_used_mib: Number(parts[2] || 0),
      vram_free_mib: Number(parts[3] || 0),
      temp_c: Number(parts[4] || 0),
      util_pct: Number(parts[5] || 0),
    };
  } catch (err) {
    return { name: 'unavailable', vram_total_mib: 0, vram_used_mib: 0, vram_free_mib: 0, temp_c: 0, util_pct: 0, error: String(err.message) };
  }
}

export function getFreeDiskGb() {
  try {
    const psOut = execFileSync('powershell', [
      '-NoProfile', '-Command',
      '(Get-PSDrive C).Free / 1GB',
    ], { encoding: 'utf8', timeout: 5000 }).trim();
    const val = Number(psOut);
    return Number.isFinite(val) ? Number(val.toFixed(2)) : -1;
  } catch {
    return -1;
  }
}

export async function ensureThermalAndDiskSafety({ maxTempC = 82, minFreeGb = 10, cooldownMs = 20000 } = {}) {
  const diskGb = getFreeDiskGb();
  if (diskGb > 0 && diskGb < minFreeGb) {
    const tmpRuntime = join(RUNTIME_ROOT, 'tmp');
    if (existsSync(tmpRuntime)) {
      const { rmSync } = await import('node:fs');
      try { rmSync(tmpRuntime, { recursive: true, force: true }); } catch {}
      mkdirSync(tmpRuntime, { recursive: true });
    }
    const afterGb = getFreeDiskGb();
    if (afterGb > 0 && afterGb < 8) {
      throw new Error(`DISK_SAFETY_ABORT: C: free space ${afterGb} GB < 8 GB after pruning runtime tmp`);
    }
  }
  const gpu = getGpuHealth();
  if (gpu.temp_c > maxTempC) {
    console.warn(`[gpu_lease] GPU temp ${gpu.temp_c}C > ${maxTempC}C — cooling down ${cooldownMs}ms...`);
    await new Promise((r) => setTimeout(r, cooldownMs));
  }
  return { disk_free_gb: getFreeDiskGb(), gpu: getGpuHealth() };
}

export async function acquireGpuLease(mode, ownerTag = 'foundry', { timeoutMs = 120000 } = {}) {
  const validModes = new Set(['ModeA_LLM', 'ModeB_BlenderUniRig', 'ModeC_VulkanWebGL']);
  if (!validModes.has(mode)) {
    throw new Error(`Invalid GPU lease mode "${mode}". Must be ModeA_LLM | ModeB_BlenderUniRig | ModeC_VulkanWebGL`);
  }
  const deadline = Date.now() + timeoutMs;
  while (true) {
    if (existsSync(GPU_LOCK_PATH)) {
      try {
        const cur = JSON.parse(readFileSync(GPU_LOCK_PATH, 'utf8'));
        if (cur.pid && isPidAlive(cur.pid) && (Date.now() - cur.acquired_ms) < 900000) {
          if (Date.now() > deadline) {
            throw new Error(`Timed out waiting for wishsmith_gpu.lock held by pid=${cur.pid} (${cur.mode}:${cur.owner})`);
          }
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        unlinkSync(GPU_LOCK_PATH);
      } catch (err) {
        if (String(err.message).includes('Timed out')) throw err;
        try { unlinkSync(GPU_LOCK_PATH); } catch {}
      }
    }
    const payload = {
      pid: process.pid,
      mode,
      owner: ownerTag,
      acquired_ms: Date.now(),
      acquired_ts: new Date().toISOString(),
    };
    try {
      writeFileSync(GPU_LOCK_PATH, JSON.stringify(payload, null, 2), { flag: 'wx' });
      const safety = await ensureThermalAndDiskSafety();
      return {
        lease: payload,
        safety,
        release() {
          try {
            if (existsSync(GPU_LOCK_PATH)) {
              const cur = JSON.parse(readFileSync(GPU_LOCK_PATH, 'utf8'));
              if (cur.pid === process.pid) unlinkSync(GPU_LOCK_PATH);
            }
          } catch {}
        },
      };
    } catch (err) {
      if (err?.code === 'EEXIST') {
        await new Promise((r) => setTimeout(r, 150));
        continue;
      }
      throw err;
    }
  }
}

export function assertHardwareRtx5050Renderer(rendererString) {
  const s = String(rendererString || '');
  if (/swiftshader|llvmpipe|software/i.test(s)) {
    throw new Error(`HARDWARE_GPU_ASSERTION_FAILED: software renderer detected (${s})`);
  }
  if (!/RTX\s*5050|NVIDIA/i.test(s)) {
    throw new Error(`HARDWARE_GPU_ASSERTION_FAILED: expected NVIDIA GeForce RTX 5050, got "${s}"`);
  }
  return true;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('gpu_lease.mjs')) {
  if (process.argv.includes('--status')) {
    console.log(JSON.stringify({
      lock_exists: existsSync(GPU_LOCK_PATH),
      disk_free_gb: getFreeDiskGb(),
      gpu: getGpuHealth(),
    }, null, 2));
  }
}
