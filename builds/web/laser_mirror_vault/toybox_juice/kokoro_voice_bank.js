// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — Offline Kokoro-82M Voice Bank Player (MIT License)
 * Plays pre-rendered local Opus/Ogg voice lines with cooldown & headless safety.
 */

export class KokoroVoiceBank {
  constructor(baseUrl = './voices') {
    this.baseUrl = String(baseUrl || './voices').replace(/\/+$/, '');
    this.byId = new Map();
    this.byTag = new Map();
    this.clips = [];
    this.lastGlobalPlayMs = 0;
    this.lastClipPlayMs = new Map();
    this.lastTagIndex = new Map();
    this.currentAudio = null;
    this.ready = false;
  }

  async init() {
    if (typeof fetch !== 'function') return false;
    try {
      const res = await fetch(`${this.baseUrl}/voice_manifest.json`, { cache: 'no-cache' });
      if (!res || !res.ok) return false;
      const manifest = await res.json();
      const list = Array.isArray(manifest?.clips) ? manifest.clips : [];

      this.byId.clear();
      this.byTag.clear();
      this.clips = [];

      for (const clip of list) {
        if (!clip || !clip.id || !clip.file) continue;
        this.clips.push(clip);
        this.byId.set(clip.id, clip);
        if (clip.tag) {
          if (!this.byTag.has(clip.tag)) {
            this.byTag.set(clip.tag, []);
          }
          this.byTag.get(clip.tag).push(clip);
        }
      }
      this.ready = this.clips.length > 0;
      return this.ready;
    } catch {
      this.ready = false;
      return false;
    }
  }

  _resolveUrl(file) {
    const clean = String(file || '').replace(/^\/+/, '');
    if (clean.includes('/')) {
      return `${this.baseUrl}/${clean}`;
    }
    return `${this.baseUrl}/opus/${clean}`;
  }

  _playClip(clip, { cooldownMs = 1500, globalCooldownMs = null, volume = 0.85 } = {}) {
    if (!clip || !clip.file || typeof Audio !== 'function') return false;

    const now = Date.now();
    const minGlobal = globalCooldownMs !== null ? globalCooldownMs : Math.min(cooldownMs, 650);
    if (now - this.lastGlobalPlayMs < minGlobal) return false;

    const prevClipMs = this.lastClipPlayMs.get(clip.id) || 0;
    if (now - prevClipMs < cooldownMs) return false;

    this.lastGlobalPlayMs = now;
    this.lastClipPlayMs.set(clip.id, now);

    try {
      if (this.currentAudio && !this.currentAudio.paused) {
        this.currentAudio.pause();
      }
      const audio = new Audio(this._resolveUrl(clip.file));
      audio.preload = 'auto';
      audio.volume = Math.min(1, Math.max(0, Number(volume) || 0.85));
      audio.addEventListener('error', () => {});
      this.currentAudio = audio;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  playById(id, opts = {}) {
    const clip = this.byId.get(id);
    if (!clip) return false;
    return this._playClip(clip, opts);
  }

  playByTag(tag, opts = {}) {
    const list = this.byTag.get(tag);
    if (!list || list.length === 0) return false;
    const prevIdx = this.lastTagIndex.get(tag) ?? -1;
    const nextIdx = list.length === 1 ? 0 : (prevIdx + 1) % list.length;
    this.lastTagIndex.set(tag, nextIdx);
    return this._playClip(list[nextIdx], opts);
  }

  play(idOrTag, { cooldownMs = 1500 } = {}) {
    if (!idOrTag) return false;
    if (this.byId.has(idOrTag)) {
      return this.playById(idOrTag, { cooldownMs });
    }
    return this.playByTag(idOrTag, { cooldownMs });
  }
}
