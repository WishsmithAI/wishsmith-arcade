// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Clean-Room Zero-GPL Spanish (`ES` Latin-American `tu`) & English G2P + 15-Viseme OculusMapper
 * (`foundry/spanish_cleanroom_g2p.mjs`)
 *
 * Designed for `onnx-community/Kokoro-82M-v1.0-ONNX-timestamped` (`Apache-2.0`) and
 * `met4citizen/HeadTTS` (`MIT`) using pure rule-based IPA tokenization without native G2P dependencies.
 */
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkThirdPartyBrandTokens } from '../../wishsmith-forge/validators/spdx_gate_19.mjs';

export const OCULUS_15_VISEMES = Object.freeze([
  'sil', 'PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'I', 'O', 'U',
]);

const SPANISH_VOSOTROS_RX = /\b(?:vosotros|vosotras|vuestro|vuestra|vuestros|vuestras|estais|estáis|teneis|tenéis|podeis|podéis|quereis|queréis|sabeis|sabéis|haceis|hacéis|os)\b/i;

export function assertLatinAmericanTuRegister(text) {
  const m = String(text || '').match(SPANISH_VOSOTROS_RX);
  if (m) {
    throw new Error(`ES_REGISTER_VIOLATION: Peninsular 'vosotros' token '${m[0]}' disallowed (use Latin-American tu register)`);
  }
  const brand = checkThirdPartyBrandTokens(text);
  if (!brand.clean) {
    throw new Error(`BRAND_TOKEN_VIOLATION: ${brand.hits.join(', ')}`);
  }
  return true;
}

const IPA_TO_VISEME = Object.freeze({
  p: 'PP', b: 'PP', m: 'PP',
  f: 'FF', v: 'FF',
  θ: 'TH', ð: 'TH',
  t: 'DD', d: 'DD', l: 'DD',
  k: 'kk', ɡ: 'kk', g: 'kk', x: 'kk', ŋ: 'kk',
  tʃ: 'CH', dʒ: 'CH', ʃ: 'CH', ʒ: 'CH', ɲ: 'nn', ʎ: 'DD', j: 'I',
  s: 'SS', z: 'SS',
  n: 'nn',
  ɾ: 'RR', r: 'RR', ɹ: 'RR', w: 'U',
  a: 'aa', ɑ: 'aa', æ: 'aa', ʌ: 'aa', ə: 'E',
  e: 'E', ɛ: 'E',
  i: 'I', ɪ: 'I',
  o: 'O', ɔ: 'O',
  u: 'U', ʊ: 'U',
});

export function mapIpaSegmentToViseme(seg) {
  return IPA_TO_VISEME[seg] || 'E';
}

export function cleanroomSpanishToIpa(text) {
  assertLatinAmericanTuRegister(text);
  const words = String(text || '')
    .toLowerCase()
    .normalize('NFC')
    .match(/[a-záéíóúüñ0-9]+/gi) || [];

  const out = [];
  for (let wi = 0; wi < words.length; wi++) {
    const raw = words[wi];
    const clean = raw
      .replace(/á/g, 'ˈa').replace(/é/g, 'ˈe').replace(/í/g, 'ˈi')
      .replace(/ó/g, 'ˈo').replace(/ú/g, 'ˈu').replace(/ü/g, 'w');
    const ipaSegs = [];
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1] || '';
      const pair = ch + next;
      if (pair === 'ch') { ipaSegs.push('tʃ'); i++; continue; }
      if (pair === 'll') { ipaSegs.push('j'); i++; continue; }
      if (pair === 'rr') { ipaSegs.push('r'); i++; continue; }
      if (pair === 'qu' && (clean[i + 2] === 'e' || clean[i + 2] === 'i' || clean[i + 2] === 'ˈ')) {
        ipaSegs.push('k'); i++; continue;
      }
      if (pair === 'gu' && (clean[i + 2] === 'e' || clean[i + 2] === 'i')) {
        ipaSegs.push('ɡ'); i++; continue;
      }
      if (ch === 'ˈ') { continue; }
      if (ch === 'c') { ipaSegs.push((next === 'e' || next === 'i') ? 's' : 'k'); continue; } // Latin-American seseo
      if (ch === 'g') { ipaSegs.push((next === 'e' || next === 'i') ? 'x' : 'ɡ'); continue; }
      if (ch === 'h') continue;
      if (ch === 'j') { ipaSegs.push('x'); continue; }
      if (ch === 'ñ') { ipaSegs.push('ɲ'); continue; }
      if (ch === 'r') { ipaSegs.push(i === 0 ? 'r' : 'ɾ'); continue; }
      if (ch === 'v' || ch === 'b') { ipaSegs.push('b'); continue; }
      if (ch === 'z') { ipaSegs.push('s'); continue; } // Latin-American seseo
      if (ch === 'y') { ipaSegs.push(i === clean.length - 1 ? 'i' : 'j'); continue; }
      if (ch === 'x') { ipaSegs.push('k', 's'); continue; }
      ipaSegs.push(ch);
    }
    const ipaWord = ipaSegs.join('');
    out.push({
      word: raw,
      ipa: ipaWord,
      visemes: ipaSegs.map(mapIpaSegmentToViseme),
    });
  }
  return out;
}

export function cleanroomEnglishToIpa(text) {
  const brand = checkThirdPartyBrandTokens(text);
  if (!brand.clean) throw new Error(`BRAND_TOKEN_VIOLATION: ${brand.hits.join(', ')}`);
  const words = String(text || '').toLowerCase().match(/[a-z0-9']+/gi) || [];
  const out = [];
  for (const w of words) {
    const segs = [];
    for (let i = 0; i < w.length; i++) {
      const ch = w[i];
      const pair = w.slice(i, i + 2);
      if (pair === 'ch') { segs.push('tʃ'); i++; continue; }
      if (pair === 'sh') { segs.push('ʃ'); i++; continue; }
      if (pair === 'th') { segs.push('θ'); i++; continue; }
      if (pair === 'ng') { segs.push('ŋ'); i++; continue; }
      if (pair === 'ph') { segs.push('f'); i++; continue; }
      if (pair === 'oo') { segs.push('u'); i++; continue; }
      if (pair === 'ee') { segs.push('i'); i++; continue; }
      if (ch === '\'') continue;
      if (ch === 'c') { segs.push((w[i + 1] === 'e' || w[i + 1] === 'i') ? 's' : 'k'); continue; }
      if (ch === 'r') { segs.push('ɹ'); continue; }
      if (ch === 'j') { segs.push('dʒ'); continue; }
      if (ch === 'x') { segs.push('k', 's'); continue; }
      segs.push(ch);
    }
    out.push({ word: w, ipa: segs.join(''), visemes: segs.map(mapIpaSegmentToViseme) });
  }
  return out;
}

/**
 * Projects word timestamps (`[{ word, start_ms, end_ms }]`) into an Oculus 15-viseme timeline.
 */
export function buildOculus15VisemeTimeline(wordTimestamps, lang = 'en') {
  const timeline = [{ time_ms: 0, duration_ms: 40, viseme: 'sil', word: '' }];
  for (const wt of wordTimestamps) {
    const wordText = String(wt.word || '');
    const g2p = lang === 'es' ? cleanroomSpanishToIpa(wordText) : cleanroomEnglishToIpa(wordText);
    const visemes = g2p[0]?.visemes?.length ? g2p[0].visemes : ['E'];
    const totalMs = Math.max(40, Math.round((wt.end_ms || 0) - (wt.start_ms || 0)));
    const sliceMs = totalMs / visemes.length;
    for (let i = 0; i < visemes.length; i++) {
      timeline.push({
        time_ms: Math.round(wt.start_ms + i * sliceMs),
        duration_ms: Math.max(15, Math.round(sliceMs)),
        viseme: visemes[i],
        word: wordText,
      });
    }
  }
  timeline.push({
    time_ms: wordTimestamps.length ? Math.round(wordTimestamps[wordTimestamps.length - 1].end_ms + 20) : 60,
    duration_ms: 60,
    viseme: 'sil',
    word: '',
  });
  return timeline;
}

export function runSelfTest() {
  const es = cleanroomSpanishToIpa('Tu dinosaurio Tyrannosaurus cruza el puente rapido');
  assert.equal(es.length, 7);
  assert.throws(() => cleanroomSpanishToIpa('Vosotros teneis que pasar'), /ES_REGISTER_VIOLATION/);
  const vis = buildOculus15VisemeTimeline([
    { word: 'tu', start_ms: 50, end_ms: 210 },
    { word: 'robot', start_ms: 230, end_ms: 530 },
  ], 'es');
  assert.ok(vis.every((v) => OCULUS_15_VISEMES.includes(v.viseme)));
  console.log('SPANISH_CLEANROOM_G2P_SELFTEST_OK', JSON.stringify({
    words_es: es.length,
    viseme_events: vis.length,
    oculus_15_count: OCULUS_15_VISEMES.length,
  }));
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli && process.argv.includes('--self-test')) {
  runSelfTest();
}
