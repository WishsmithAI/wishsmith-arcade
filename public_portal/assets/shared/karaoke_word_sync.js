// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT
// Clean-Room Bilingual Karaoke Word-Sync & Phoneme Timing Highlighter (< 6 KB)
// Zero external dependencies · Strict CSP safe · EN / ES (tú) syllable-weighted alignment

(function (globalScope) {
  'use strict';

  const VOWEL_GROUP_RX = /[aeiouyáéíóúü]+/gi;
  const PUNCT_PAUSE_MS = { '.': 210, '!': 210, '?': 210, ',': 110, ';': 140, ':': 140, '—': 120 };

  function countSyllables(word) {
    const clean = String(word || '').toLowerCase().replace(/[^a-záéíóúüñ]/gi, '');
    if (!clean) return 1;
    const groups = clean.match(VOWEL_GROUP_RX);
    let count = groups ? groups.length : 1;
    if (clean.length > 3 && clean.endsWith('e') && !clean.endsWith('le') && !/[áéíóú]/.test(clean)) {
      count = Math.max(1, count - 1);
    }
    return Math.max(1, count);
  }

  function buildWordTimeline(text, opts) {
    const options = opts || {};
    const wordsPerMin = Math.max(70, Math.min(240, Number(options.wpm) || 128));
    const startMs = Math.max(0, Number(options.startMs) || 0);
    const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
      return { schema: 'wishsmith.karaoke_timeline/1', lang: options.lang || 'en', totalMs: 0, cues: [] };
    }

    const weights = tokens.map((tok) => {
      const syl = countSyllables(tok);
      const last = tok.slice(-1);
      const pause = PUNCT_PAUSE_MS[last] || 0;
      return { token: tok, syllables: syl, pauseMs: pause };
    });

    const baseMsPerWord = 60000 / wordsPerMin;
    const rawTotal = weights.reduce((acc, w) => acc + baseMsPerWord * (0.55 + w.syllables * 0.34) + w.pauseMs, 0);
    const targetDurationMs = Number(options.durationMs) > 0 ? Number(options.durationMs) : rawTotal;
    const scale = rawTotal > 0 ? targetDurationMs / rawTotal : 1;

    const cues = [];
    let cursor = startMs;
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i];
      const dur = Math.max(60, Math.round((baseMsPerWord * (0.55 + w.syllables * 0.34) + w.pauseMs) * scale));
      cues.push({
        index: i,
        word: w.token,
        syllables: w.syllables,
        startMs: Math.round(cursor),
        endMs: Math.round(cursor + dur),
      });
      cursor += dur;
    }

    return {
      schema: 'wishsmith.karaoke_timeline/1',
      lang: options.lang || 'en',
      totalMs: Math.round(cursor - startMs),
      cues,
    };
  }

  function findActiveCueIndex(timeline, elapsedMs) {
    const cues = timeline && Array.isArray(timeline.cues) ? timeline.cues : [];
    const t = Number(elapsedMs) || 0;
    if (cues.length === 0 || t < cues[0].startMs) return -1;
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].startMs && t < cues[i].endMs) return i;
    }
    return t >= cues[cues.length - 1].endMs ? cues.length - 1 : -1;
  }

  function mountKaraokeBar(container, timeline, opts) {
    if (!container || typeof container.ownerDocument === 'undefined') return null;
    const doc = container.ownerDocument;
    const options = opts || {};
    while (container.firstChild) container.removeChild(container.firstChild);
    container.setAttribute('data-wishsmith-karaoke', 'v1');
    container.setAttribute('aria-live', 'polite');

    const spans = [];
    const cues = timeline && Array.isArray(timeline.cues) ? timeline.cues : [];
    for (let i = 0; i < cues.length; i++) {
      const sp = doc.createElement('span');
      sp.className = 'ws-karaoke-word';
      sp.setAttribute('data-cue-index', String(i));
      sp.textContent = cues[i].word + (i + 1 < cues.length ? ' ' : '');
      container.appendChild(sp);
      spans.push(sp);
    }

    let lastIdx = -1;
    function setElapsedMs(ms) {
      const idx = findActiveCueIndex(timeline, ms);
      if (idx === lastIdx) return idx;
      for (let i = 0; i < spans.length; i++) {
        spans[i].classList.toggle('is-active', i === idx);
        spans[i].classList.toggle('is-spoken', idx >= 0 && i < idx);
      }
      lastIdx = idx;
      if (typeof options.onWordChange === 'function' && idx >= 0) {
        options.onWordChange(cues[idx], idx);
      }
      return idx;
    }

    return {
      timeline,
      setElapsedMs,
      reset() {
        lastIdx = -1;
        for (let i = 0; i < spans.length; i++) {
          spans[i].classList.remove('is-active', 'is-spoken');
        }
      },
    };
  }

  const api = Object.freeze({
    version: '1.0.0',
    countSyllables,
    buildWordTimeline,
    findActiveCueIndex,
    mountKaraokeBar,
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (globalScope) {
    globalScope.WishsmithKaraokeWordSync = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
