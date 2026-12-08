// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// party_cup.mjs - zero-dependency multi-game couch cup for Wishsmith arcade games.
//
//   import { createTournamentCup } from './party_cup.mjs';
//   const cup = createTournamentCup(
//     [{ id: 'train_track_blitz', title: 'Express Critter Rail' }, { id: 'fossil_dig_expedition', title: 'Dino Brush & Crane' }],
//     { seed: 'friday-night', players: ['Ann', { name: 'Bo', color: '#56B4E9' }] });
//   const round = cup.startRound();               // -> { index, game: { id, title, url }, status: 'active', ... }
//   cup.reportResult(round.index, [1, 0]);        // placements: best to worst (player indices)
//   location.hash = cup.toHash();                 // '#cup=...' shareable, validated on the way back in
//
// Nothing touches the DOM (or Audio) at import time. Audio is only reached through the playVoice
// callback; the default callback is guarded and silently does nothing when Audio does not exist.

export const CUP_VERSION = 1;
export const DEFAULT_ROUNDS = 4;
export const MAX_ROUNDS = 12;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const DEFAULT_POINTS = Object.freeze([4, 3, 2, 1]);
/** Colourblind-friendly defaults (Okabe-Ito subset). */
export const DEFAULT_COLORS = Object.freeze(['#E69F00', '#56B4E9', '#009E73', '#F0E442']);
/** Kokoro clip ids (all exist in the cheatsheet) used for the cheer triggers. */
export const DEFAULT_CHEERS = Object.freeze({
  start: 'guide_party_start',
  roundStart: 'guide_coop_join',
  lastRound: 'race_final_lap',
  roundWin: 'guide_celebrate',
  final: 'guide_party_win',
});
export const HASH_KEY = 'cup';
const MAX_HASH_LEN = 1500;
const MAX_NAME_LEN = 16;
const MAX_ID_LEN = 64;

// ------------------------------------------------------------------ small pure helpers
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toSeed32(s) {
  if (typeof s === 'number' && Number.isFinite(s)) return (Math.floor(Math.abs(s)) % 4294967296) >>> 0;
  if (typeof s === 'string' && s.length) return fnv1a(s);
  return ((Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0);
}

function shuffled(n, rng) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

const isInt = (v) => typeof v === 'number' && Number.isInteger(v);
const HEX6 = /^#[0-9a-fA-F]{6}$/;
const CLIP_RE = /^[a-z0-9_]{1,64}$/;

function escapeToken(s) {
  return encodeURIComponent(s).replace(/[~!*'()]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

function cleanName(raw, fallback) {
  let s = typeof raw === 'string' ? raw : '';
  s = s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  s = Array.from(s).slice(0, MAX_NAME_LEN).join('').trim();
  return s || fallback;
}

function normalizeGames(games) {
  const out = [];
  const seen = new Set();
  const list = Array.isArray(games) ? games : [];
  for (const g of list) {
    if (!g || typeof g !== 'object') continue;
    const id = typeof g.id === 'string' ? g.id.trim() : '';
    if (!id || id.length > MAX_ID_LEN || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      title: typeof g.title === 'string' && g.title.trim() ? g.title.trim().slice(0, 80) : id,
      url: typeof g.url === 'string' && g.url ? g.url : null,
    });
  }
  return out;
}

function normalizePlayers(spec) {
  let list;
  if (typeof spec === 'number' && Number.isFinite(spec)) {
    const n = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.floor(spec)));
    list = Array.from({ length: n }, () => null);
  } else if (Array.isArray(spec)) {
    list = spec.slice(0, MAX_PLAYERS);
    while (list.length < MIN_PLAYERS) list.push(null);
  } else {
    list = [null, null];
  }
  return list.map((p, i) => {
    const fallback = 'P' + (i + 1);
    let name = fallback;
    let color = DEFAULT_COLORS[i];
    if (typeof p === 'string') name = cleanName(p, fallback);
    else if (p && typeof p === 'object') {
      name = cleanName(p.name, fallback);
      if (typeof p.color === 'string' && HEX6.test(p.color)) color = p.color.toUpperCase();
    }
    return { name, color };
  });
}

function normalizePoints(spec, n) {
  let pts = null;
  if (Array.isArray(spec) && spec.length > 0 && spec.every((v) => isInt(v) && v >= 0 && v <= 99)) pts = spec.slice(0, n);
  else pts = DEFAULT_POINTS.slice(0, n);
  while (pts.length < n) pts.push(0);
  return pts;
}

/**
 * Normalise a placement list into tie groups. Accepts [2, 0, 1] or [2, [0, 1], 3] (nested = tie).
 * Returns null unless every player index 0..n-1 appears exactly once.
 */
function normalizePlacements(raw, n) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > n) return null;
  const groups = [];
  const seen = new Set();
  for (const item of raw) {
    const g = Array.isArray(item) ? item : [item];
    if (g.length === 0 || g.length > n) return null;
    const grp = [];
    for (const v of g) {
      if (!isInt(v) || v < 0 || v >= n || seen.has(v)) return null;
      seen.add(v);
      grp.push(v);
    }
    grp.sort((a, b) => a - b);
    groups.push(grp);
  }
  return seen.size === n ? groups : null;
}

const groupsToPlain = (groups) => groups.map((g) => (g.length === 1 ? g[0] : g.slice()));

/** Chooses which game plays in which round (distinct games unless allowRepeats). */
function buildSchedule(games, rounds, seed, allowRepeats) {
  const rng = mulberry32(seed);
  const count = games.length;
  let order = shuffled(count, rng);
  if (!allowRepeats || rounds <= count) return order.slice(0, rounds).map((i) => games[i].id);
  const out = order.slice();
  while (out.length < rounds) {
    const p = shuffled(count, rng);
    if (count > 1 && p[0] === out[out.length - 1]) p.push(p.shift());
    out.push(...p);
  }
  return out.slice(0, rounds).map((i) => games[i].id);
}

// ------------------------------------------------------------------ scoring
function computeScores(st) {
  const n = st.players.length;
  const stats = st.players.map((p, i) => ({ index: i, name: p.name, color: p.color, points: 0, gold: 0, silver: 0, bronze: 0, roundPoints: [] }));
  const awarded = st.rounds.map(() => null);
  st.rounds.forEach((r, ri) => {
    if (!r.groups) {
      stats.forEach((s) => s.roundPoints.push(null));
      return;
    }
    const aw = new Array(n).fill(0);
    let pos = 0;
    for (const g of r.groups) {
      const pts = st.points[pos] || 0;
      for (const pi of g) {
        aw[pi] = pts;
        if (pos === 0) stats[pi].gold++;
        else if (pos === 1) stats[pi].silver++;
        else if (pos === 2) stats[pi].bronze++;
      }
      pos += g.length;
    }
    awarded[ri] = aw;
    aw.forEach((v, pi) => { stats[pi].points += v; stats[pi].roundPoints.push(v); });
  });
  const board = stats.map((s) => ({ ...s, roundPoints: s.roundPoints.slice() }));
  board.sort((a, b) => b.points - a.points || b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.index - b.index);
  let rank = 0;
  board.forEach((s, i) => {
    const prev = board[i - 1];
    const tied = prev && prev.points === s.points && prev.gold === s.gold && prev.silver === s.silver && prev.bronze === s.bronze;
    if (!tied) rank = i + 1;
    s.rank = rank;
  });
  return { stats, board, awarded };
}

// ------------------------------------------------------------------ hash codec
function hashBody(st) {
  const players = st.players.map((p) => escapeToken(p.name) + ':' + p.color.slice(1).toUpperCase()).join(',');
  const pts = st.points.join('.');
  const rounds = st.rounds.map((r) => escapeToken(r.gameId) + ':' + (r.groups ? r.groups.map((g) => g.join('')).join('-') : '')).join(',');
  const active = st.active >= 0 ? String(st.active) : 'x';
  return [CUP_VERSION, st.seed.toString(36), players, pts, rounds, active].join('~');
}

export function encodeCupState(st) {
  const body = hashBody(st);
  return body + '~' + fnv1a(body).toString(36);
}

/**
 * Validate and decode a cup hash. Accepts '#cup=<payload>', 'cup=<payload>', a URL containing it,
 * or the bare payload. Never throws. Returns { ok: true, state } or { ok: false, error }.
 * state = { seed, players: [{name,color}], points: [], rounds: [{ gameId, groups|null }], active }.
 * When a games list is supplied every round's game id must exist in it.
 */
export function parseCupHash(input, games) {
  const fail = (error) => ({ ok: false, error });
  try {
    if (typeof input !== 'string') return fail('not_a_string');
    if (input.length === 0 || input.length > MAX_HASH_LEN) return fail('bad_length');
    let payload;
    const m = /(?:^|[#?&])cup=([^&#\s]*)/.exec(input);
    if (m) payload = m[1];
    else if (/^[0-9]/.test(input) && !/[=&#?\s]/.test(input)) payload = input;
    else return fail('no_cup_payload');
    const parts = payload.split('~');
    if (parts.length !== 7) return fail('bad_section_count');
    if (parts[0] !== String(CUP_VERSION)) return fail('unsupported_version');
    if (!/^[0-9a-z]{1,7}$/.test(parts[6])) return fail('bad_checksum_format');
    if (fnv1a(parts.slice(0, 6).join('~')).toString(36) !== parts[6]) return fail('checksum_mismatch');
    if (!/^[0-9a-z]{1,7}$/.test(parts[1])) return fail('bad_seed');
    const seed = parseInt(parts[1], 36);
    if (!Number.isFinite(seed) || seed < 0 || seed > 4294967295) return fail('bad_seed');

    const pl = parts[2].split(',');
    if (pl.length < MIN_PLAYERS || pl.length > MAX_PLAYERS) return fail('bad_player_count');
    const players = [];
    for (const item of pl) {
      const kv = item.split(':');
      if (kv.length !== 2 || !/^[0-9A-Fa-f]{6}$/.test(kv[1])) return fail('bad_player');
      let name;
      try { name = decodeURIComponent(kv[0]); } catch (e) { return fail('bad_player_name'); }
      const clean = cleanName(name, '');
      if (!clean || clean !== name) return fail('bad_player_name');
      players.push({ name: clean, color: '#' + kv[1].toUpperCase() });
    }
    const n = players.length;

    const ptsRaw = parts[3].split('.');
    if (ptsRaw.length !== n) return fail('bad_points');
    const points = [];
    for (const p of ptsRaw) {
      if (!/^\d{1,2}$/.test(p)) return fail('bad_points');
      points.push(parseInt(p, 10));
    }

    const byId = new Map();
    const known = games === undefined ? null : normalizeGames(games);
    if (known) for (const g of known) byId.set(g.id, g);
    const rr = parts[4].split(',');
    if (rr.length < 1 || rr.length > MAX_ROUNDS) return fail('bad_round_count');
    const rounds = [];
    const usedIds = new Set();
    for (const item of rr) {
      const kv = item.split(':');
      if (kv.length !== 2) return fail('bad_round');
      let gameId;
      try { gameId = decodeURIComponent(kv[0]); } catch (e) { return fail('bad_game_id'); }
      if (!gameId || gameId.length > MAX_ID_LEN || gameId !== gameId.trim()) return fail('bad_game_id');
      if (known && !byId.has(gameId)) return fail('unknown_game');
      usedIds.add(gameId);
      let groups = null;
      if (kv[1] !== '') {
        groups = [];
        const seen = new Set();
        for (const gs of kv[1].split('-')) {
          if (!/^\d{1,4}$/.test(gs)) return fail('bad_placements');
          const grp = [];
          for (const ch of gs) {
            const v = ch.charCodeAt(0) - 48;
            if (v < 0 || v >= n || seen.has(v)) return fail('bad_placements');
            seen.add(v);
            grp.push(v);
          }
          groups.push(grp);
        }
        if (seen.size !== n) return fail('bad_placements');
      }
      rounds.push({ gameId, groups });
    }
    // reported rounds must form a prefix, and the active round (if any) is the first unreported one
    let done = 0;
    while (done < rounds.length && rounds[done].groups) done++;
    for (let i = done; i < rounds.length; i++) if (rounds[i].groups) return fail('rounds_out_of_order');
    let active = -1;
    if (parts[5] !== 'x') {
      if (!/^\d{1,2}$/.test(parts[5])) return fail('bad_active');
      active = parseInt(parts[5], 10);
      if (active !== done || active >= rounds.length) return fail('bad_active');
    }
    return { ok: true, state: { seed, players, points, rounds, active } };
  } catch (e) {
    return fail('parse_error');
  }
}

// ------------------------------------------------------------------ voice
function makeDefaultPlayVoice(base) {
  return function playVoice(id) {
    try {
      if (typeof Audio === 'undefined') return;
      const a = new Audio(base + id + '.ogg');
      a.volume = 0.8;
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) { /* audio is optional */ }
  };
}

// ------------------------------------------------------------------ the cup
/**
 * @param {Array<{id:string,title?:string,url?:string}>} games at least one valid game
 * @param {object} [opts] seed, rounds (default 4), players (2-4 names/objects or a count), points,
 *   allowRepeats, allowRevise, playVoice (fn|null|false), cheers (object|false), voiceBase
 */
export function createTournamentCup(games, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const pool = normalizeGames(games);
  if (pool.length === 0) throw new TypeError('createTournamentCup needs at least one game: { id, title, url? }');
  const gamesById = new Map(pool.map((g) => [g.id, g]));

  const players = normalizePlayers(o.players);
  const n = players.length;
  const points = normalizePoints(o.points, n);
  const allowRepeats = o.allowRepeats === true;
  const allowRevise = o.allowRevise === true;
  const wantRounds = Math.max(1, Math.min(MAX_ROUNDS, isInt(o.rounds) ? o.rounds : DEFAULT_ROUNDS));
  const roundCount = allowRepeats ? wantRounds : Math.min(wantRounds, pool.length);

  const cheerMap = { ...DEFAULT_CHEERS };
  const cheersOn = o.cheers !== false;
  if (o.cheers && typeof o.cheers === 'object') {
    for (const k of Object.keys(DEFAULT_CHEERS)) if (typeof o.cheers[k] === 'string' && CLIP_RE.test(o.cheers[k])) cheerMap[k] = o.cheers[k];
  }
  let voiceFn = null;
  if (typeof o.playVoice === 'function') voiceFn = o.playVoice;
  else if (o.playVoice !== null && o.playVoice !== false) voiceFn = makeDefaultPlayVoice(typeof o.voiceBase === 'string' ? o.voiceBase : './voices/opus/');

  const listeners = new Set();
  let lastCheer = null;
  let st = null;

  function freshState(seed) {
    return {
      seed,
      players: players.map((p) => ({ ...p })),
      points: points.slice(),
      rounds: buildSchedule(pool, roundCount, seed, allowRepeats).map((gameId) => ({ gameId, groups: null })),
      active: -1,
    };
  }
  st = freshState(toSeed32(o.seed));

  function emit(type) {
    if (listeners.size === 0) return;
    const snap = getState();
    for (const cb of Array.from(listeners)) {
      try { cb(type, snap); } catch (e) { /* a broken listener must not break the cup */ }
    }
  }

  function cheer(kind) {
    if (!cheersOn || !voiceFn) return null;
    const id = cheerMap[kind];
    if (!id) return null;
    lastCheer = id;
    try { voiceFn(id); } catch (e) { /* ignore */ }
    return id;
  }

  const doneCount = () => st.rounds.filter((r) => r.groups).length;
  const isComplete = () => st.rounds.every((r) => r.groups);
  const phaseOf = () => (isComplete() ? 'complete' : (st.active >= 0 || doneCount() > 0 ? 'playing' : 'lobby'));

  function roundSnap(i, sc) {
    const r = st.rounds[i];
    const g = gamesById.get(r.gameId) || { id: r.gameId, title: r.gameId, url: null };
    const status = r.groups ? 'done' : (i === st.active ? 'active' : 'pending');
    return {
      index: i,
      game: { id: g.id, title: g.title, url: g.url },
      status,
      placements: r.groups ? groupsToPlain(r.groups) : null,
      awarded: sc.awarded[i] ? sc.awarded[i].slice() : null,
    };
  }

  function podiumOf(sc) {
    if (!isComplete()) return [];
    const kinds = ['gold', 'silver', 'bronze'];
    return sc.board.slice(0, Math.min(3, st.players.length)).map((s, i) => ({
      rank: s.rank,
      place: kinds[i],
      player: s.index,
      name: s.name,
      color: s.color,
      points: s.points,
      trophies: { gold: s.gold, silver: s.silver, bronze: s.bronze },
    }));
  }

  function getState() {
    const sc = computeScores(st);
    const nextPending = st.rounds.findIndex((r) => !r.groups);
    return {
      v: CUP_VERSION,
      seed: st.seed,
      phase: phaseOf(),
      complete: isComplete(),
      activeRound: st.active,
      nextRound: st.active >= 0 ? st.active : nextPending,
      roundsPlayed: doneCount(),
      roundsTotal: st.rounds.length,
      players: st.players.map((p, i) => ({ index: i, name: p.name, color: p.color })),
      points: st.points.slice(),
      rounds: st.rounds.map((_, i) => roundSnap(i, sc)),
      leaderboard: sc.board.map((s) => ({ ...s, roundPoints: s.roundPoints.slice() })),
      trophies: sc.stats.map((s) => ({ index: s.index, name: s.name, gold: s.gold, silver: s.silver, bronze: s.bronze })),
      podium: podiumOf(sc),
      lastCheer,
    };
  }

  function startRound() {
    if (isComplete()) return null;
    if (st.active >= 0) return roundSnap(st.active, computeScores(st));
    const idx = st.rounds.findIndex((r) => !r.groups);
    if (idx < 0) return null;
    st.active = idx;
    const total = st.rounds.length;
    if (idx === 0) cheer('start');
    else if (idx === total - 1) cheer('lastRound');
    else cheer('roundStart');
    emit('roundStart');
    return roundSnap(idx, computeScores(st));
  }

  function nextRound() {
    if (isComplete()) return null;
    if (st.active >= 0) return null; // the active round still needs its result
    return startRound();
  }

  function reportResult(roundIndex, placements) {
    const bad = (error, message) => ({ ok: false, error, message });
    try {
      if (!isInt(roundIndex) || roundIndex < 0 || roundIndex >= st.rounds.length) return bad('bad_round', 'roundIndex out of range');
      const r = st.rounds[roundIndex];
      if (r.groups && !allowRevise) return bad('already_reported', 'round ' + roundIndex + ' already has a result');
      if (!r.groups && roundIndex !== st.active) return bad('not_active', 'call startRound() for round ' + roundIndex + ' first');
      const groups = normalizePlacements(placements, st.players.length);
      if (!groups) return bad('bad_placements', 'placements must list every player index 0..' + (st.players.length - 1) + ' exactly once (nested arrays are ties)');
      const wasActive = roundIndex === st.active;
      r.groups = groups;
      if (wasActive) st.active = -1;
      const complete = isComplete();
      cheer(complete ? 'final' : 'roundWin');
      const sc = computeScores(st);
      emit(complete ? 'complete' : 'roundResult');
      return { ok: true, round: roundSnap(roundIndex, sc), awarded: sc.awarded[roundIndex].slice(), complete };
    } catch (e) {
      return bad('error', 'unexpected failure');
    }
  }

  function toHash() { return '#' + HASH_KEY + '=' + encodeCupState(st); }

  function fromHash(hash) {
    const res = parseCupHash(hash, pool);
    if (!res.ok) return { ok: false, error: res.error };
    st = res.state;
    lastCheer = null;
    emit('hashLoaded');
    return { ok: true };
  }

  function reset(resetOpts) {
    const seedIn = resetOpts && typeof resetOpts === 'object' && resetOpts.seed !== undefined ? resetOpts.seed : null;
    st = freshState(seedIn === null ? st.seed : toSeed32(seedIn));
    lastCheer = null;
    emit('reset');
    return getState();
  }

  function subscribe(cb) {
    if (typeof cb !== 'function') return () => {};
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  }

  return {
    getState,
    getRound: (i) => (isInt(i) && i >= 0 && i < st.rounds.length ? roundSnap(i, computeScores(st)) : null),
    getGames: () => pool.map((g) => ({ ...g })),
    getLeaderboard: () => computeScores(st).board.map((s) => ({ ...s, roundPoints: s.roundPoints.slice() })),
    getTrophies: () => computeScores(st).stats.map((s) => ({ index: s.index, name: s.name, gold: s.gold, silver: s.silver, bronze: s.bronze })),
    getPodium: () => podiumOf(computeScores(st)),
    startRound,
    nextRound,
    reportResult,
    isComplete,
    toHash,
    fromHash,
    reset,
    subscribe,
    cheer,
    dispose: () => { listeners.clear(); },
  };
}

/** Build a cup from a shared hash. Returns { ok, cup?, error? }. Never throws on bad hashes. */
export function createCupFromHash(hash, games, opts = {}) {
  let cup;
  try { cup = createTournamentCup(games, opts); } catch (e) { return { ok: false, error: 'bad_games' }; }
  const res = cup.fromHash(hash);
  return res.ok ? { ok: true, cup } : { ok: false, error: res.error };
}

export default createTournamentCup;
