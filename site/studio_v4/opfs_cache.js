// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * OPFS Resumable GGUF & Cartridge Cache Manager (`opfs_cache.js`) for Wishsmith V4 WebGPU Studio.
 */
export const STUDIO_MODELS = [
  {
    id: 'qwen35-0.8b-q4km',
    label: 'Qwen3.5-0.8B Q4_K_M (Fast In-Browser WebGPU · 508 MiB)',
    filename: 'Qwen3.5-0.8B-Q4_K_M.gguf',
    bytes: 532517120,
    hfUrl: 'https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF/resolve/main/Qwen3.5-0.8B-Q4_K_M.gguf',
  },
  {
    id: 'wishsmith-qwen35-2b-v1.3-Q4_K_M',
    label: 'Wishsmith Engine v1.3 Flywheel (Qwen3.5-2B Q4_K_M · 1.22 GiB)',
    filename: 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf',
    bytes: 1285206016,
    sha256: 'c3cd532cb92a91d5e0b6861bc017adc257bddbb3d681c8df5f9acfa73b18a65d',
    releaseTag: 'wishsmith-engine-v1.3-flywheel',
    hfUrl: 'https://huggingface.co/WishsmithAI/wishsmith-engine-v1.3-GGUF/resolve/main/wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf',
  },
  {
    id: 'wishsmith-qwen35-2b-v1.3-Q3_K_M',
    label: 'Wishsmith Engine v1.3 Compact (Qwen3.5-2B Q3_K_M · 1.03 GiB)',
    filename: 'wishsmith-qwen35-2b-v1.3-Q3_K_M.gguf',
    bytes: 1110336512,
    releaseTag: 'wishsmith-engine-v1.3-flywheel',
  },
];

export function getEffectiveModelUrl(modelId = 'qwen35-0.8b-q4km') {
  const params = new URLSearchParams(window.location.search);
  const override = params.get('modelUrl');
  if (override) return override;
  const entry = STUDIO_MODELS.find((m) => m.id === modelId) || STUDIO_MODELS[0];
  return entry?.hfUrl || STUDIO_MODELS[0].hfUrl;
}

export const STUDIO_CARTRIDGES = [
  'debugger_search_replace',
  'godot4_pro',
  'passport_director',
  'recipe_remix',
  'saboteur_challenge',
  'web_unity',
];

export async function getOpfsStatus() {
  try {
    if (!navigator.storage?.getDirectory) return { supported: false, files: [] };
    const root = await navigator.storage.getDirectory();
    const files = [];
    const scanDir = async (dir, prefix = '') => {
      for await (const [name, handle] of dir.entries()) {
        if (handle.kind === 'file') {
          const f = await handle.getFile();
          files.push({ name: prefix + name, size: f.size });
        } else if (handle.kind === 'directory') {
          await scanDir(handle, prefix + name + '/');
        }
      }
    };
    await scanDir(root);
    const est = navigator.storage.estimate ? await navigator.storage.estimate() : {};
    return {
      supported: true,
      quota_gb: est.quota ? Number((est.quota / 1e9).toFixed(2)) : null,
      usage_mb: est.usage ? Number((est.usage / 1e6).toFixed(2)) : 0,
      files,
    };
  } catch (err) {
    return { supported: false, error: String(err.message), files: [] };
  }
}

export async function saveBlobToOpfs(filename, blobOrBuffer) {
  const root = await navigator.storage.getDirectory();
  const handle = await root.getFileHandle(filename, { create: true });
  const writable = await handle.createWritable();
  await writable.write(blobOrBuffer);
  await writable.close();
  return filename;
}
