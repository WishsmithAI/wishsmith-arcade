// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// daily_seed.mjs - UTC date-deterministic daily challenge generator. MIT, original code, zero dependencies.
//
// Same date string + same game list -> identical challenge on every machine.
// No DOM / window access at import time; localStorage is only touched inside
// recordDailyStreak / readDailyStreak, always inside try/catch, and can be replaced
// by any object with getItem/setItem (see createMemoryStorage) for Node tests.
//
// The integer pipeline (fnv1a32 -> mulberry32Int -> modulo picks) is mirrored
// number for number by daily_seed.gd, so the web and Godot builds agree.

export const DATE_MIN_YEAR = 1970;
export const DATE_MAX_YEAR = 9999;
export const STREAK_STORAGE_KEY = 'wishsmith.daily_streak.v1';
export const MAX_STORED_DAYS = 60;

// Order matters: the mutator index is an index into this list (same order in daily_seed.gd).
export const DAILY_MUTATORS = Object.freeze([
  Object.freeze({ id: 'double_speed', label: 'Double Speed' }),
  Object.freeze({ id: 'low_gravity', label: 'Moon Bounce' }),
  Object.freeze({ id: 'big_heads', label: 'Big Heads' }),
  Object.freeze({ id: 'tiny_world', label: 'Tiny World' }),
  Object.freeze({ id: 'mirror_controls', label: 'Mirror Controls' }),
  Object.freeze({ id: 'bonus_coins', label: 'Coin Shower' }),
  Object.freeze({ id: 'one_life', label: 'One Life' }),
  Object.freeze({ id: 'fog_of_war', label: 'Foggy Morning' }),
  Object.freeze({ id: 'bouncy_floor', label: 'Bouncy Floor' }),
  Object.freeze({ id: 'night_mode', label: 'Night Mode' }),
  Object.freeze({ id: 'slippery_floor', label: 'Slippery Floor' }),
  Object.freeze({ id: 'sprinkle_party', label: 'Sprinkle Party' }),
]);

// Same table in daily_seed.gd. max is inclusive.
export const SCORE_BANDS = Object.freeze([
  Object.freeze({ id: 'bronze', label: 'Bronze', min: 100, max: 299 }),
  Object.freeze({ id: 'silver', label: 'Silver', min: 300, max: 699 }),
  Object.freeze({ id: 'gold', label: 'Gold', min: 700, max: 1499 }),
  Object.freeze({ id: 'platinum', label: 'Platinum', min: 1500, max: 3000 }),
]);

// ---------------------------------------------------------------- hashing / PRNG

/** FNV-1a, 32 bit, over UTF-16 code units. Returns an unsigned integer. */
export function fnv1a32(str) {
  const s = String(str);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** mulberry32 returning raw unsigned 32 bit integers. */
export function mulberry32Int(seed) {
  let a = seed >>> 0;
  return function nextUint32() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/** mulberry32: returns a function producing floats in [0, 1). */
export function mulberry32(seed) {
  const next = mulberry32Int(seed);
  return function nextFloat() {
    return next() / 4294967296;
  };
}

// ---------------------------------------------------------------- dates (pure integer math, no Date)

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInMonth(y, m) {
  if (m === 2) return isLeap(y) ? 29 : 28;
  return m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31;
}

/** True for a real calendar date written YYYY-MM-DD (years 1970..9999). */
export function isValidDateStr(s) {
  if (typeof s !== 'string' || s.length !== 10) return false;
  if (s[4] !== '-' || s[7] !== '-') return false;
  for (let i = 0; i < 10; i++) {
    if (i === 4 || i === 7) continue;
    const c = s.charCodeAt(i);
    if (c < 48 || c > 57) return false;
  }
  const y = Number(s.slice(0, 4));
  const m = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  if (y < DATE_MIN_YEAR || y > DATE_MAX_YEAR) return false;
  if (m < 1 || m > 12) return false;
  return d >= 1 && d <= daysInMonth(y, m);
}

/** Today's UTC date as YYYY-MM-DD. nowMs is injectable for tests. */
export function todayUtc(nowMs) {
  const t = Number.isFinite(nowMs) ? nowMs : Date.now();
  return new Date(t).toISOString().slice(0, 10);
}

/** Valid input is returned unchanged, anything else becomes today's UTC date. */
export function normalizeDateStr(dateStr) {
  return isValidDateStr(dateStr) ? dateStr : todayUtc();
}

/** Days since 1970-01-01 for a valid date string (civil-from-days algorithm). */
export function dayNumber(dateStr) {
  const y0 = Number(dateStr.slice(0, 4));
  const m = Number(dateStr.slice(5, 7));
  const d = Number(dateStr.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

// ---------------------------------------------------------------- daily plan

/** Seed for a (valid) date string. */
export function dailySeed(dateStr) {
  return fnv1a32('wishsmith-daily:' + dateStr);
}

/**
 * Numbers only, shared with daily_seed.gd. dateStr must already be valid.
 * Draw order from the mulberry32 stream: game, mutator, band, target offset, play seed.
 */
export function getDailyPlan(dateStr, gameCount) {
  const seed = dailySeed(dateStr);
  const next = mulberry32Int(seed);
  const n = Number.isFinite(gameCount) && gameCount > 0 ? Math.floor(gameCount) : 0;
  const r1 = next();
  const r2 = next();
  const r3 = next();
  const r4 = next();
  const r5 = next();
  const band = SCORE_BANDS[r3 % SCORE_BANDS.length];
  return {
    date: dateStr,
    seed,
    game_index: n > 0 ? r1 % n : -1,
    mutator_index: r2 % DAILY_MUTATORS.length,
    band_index: r3 % SCORE_BANDS.length,
    target_score: band.min + (r4 % (band.max - band.min + 1)),
    play_seed: r5,
  };
}

function gameId(g) {
  if (typeof g === 'string') return g;
  if (g && typeof g === 'object') {
    const v = g.id ?? g.slug ?? g.game_id ?? g.name;
    if (typeof v === 'string') return v;
  }
  return String(g);
}

/**
 * Pure for a valid dateStr: same games + same date -> deep-equal result.
 * An invalid or missing dateStr falls back to today's UTC date.
 * games: array of ids or objects with id/slug/game_id/name (order is part of the input).
 */
export function getDailyChallenge(games, dateStr) {
  const date = normalizeDateStr(dateStr);
  const list = Array.isArray(games) ? games : [];
  const plan = getDailyPlan(date, list.length);
  const mutator = DAILY_MUTATORS[plan.mutator_index];
  const band = SCORE_BANDS[plan.band_index];
  const picked = plan.game_index >= 0 ? list[plan.game_index] : null;
  return {
    schema: 'wishsmith.daily_challenge/1',
    date,
    seed: plan.seed,
    play_seed: plan.play_seed,
    game_index: plan.game_index,
    game_id: picked === null ? null : gameId(picked),
    game: picked,
    mutator: { index: plan.mutator_index, id: mutator.id, label: mutator.label },
    band: { index: plan.band_index, id: band.id, label: band.label, min: band.min, max: band.max },
    target_score: plan.target_score,
  };
}

// ---------------------------------------------------------------- streak

/** Tiny in-memory storage with the localStorage subset used here (for Node tests). */
export function createMemoryStorage(initial) {
  const m = new Map(initial ? Object.entries(initial) : []);
  return {
    getItem(k) {
      return m.has(k) ? m.get(k) : null;
    },
    setItem(k, v) {
      m.set(k, String(v));
    },
    removeItem(k) {
      m.delete(k);
    },
    dump() {
      return Object.fromEntries(m);
    },
  };
}

function pickStorage(storage) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') return storage;
  try {
    const ls = globalThis.localStorage;
    if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') return ls;
  } catch (e) {
    /* storage blocked */
  }
  return null;
}

function emptyState() {
  return { streak: 0, best_streak: 0, last_date: null, total_days: 0, days: {} };
}

function sanitizeState(raw) {
  const st = emptyState();
  if (!raw || typeof raw !== 'object') return st;
  const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  st.streak = num(raw.streak);
  st.best_streak = Math.max(num(raw.best_streak), st.streak);
  st.last_date = isValidDateStr(raw.last_date) ? raw.last_date : null;
  st.total_days = num(raw.total_days);
  if (raw.days && typeof raw.days === 'object') {
    for (const k of Object.keys(raw.days)) {
      if (isValidDateStr(k) && Number.isFinite(raw.days[k])) st.days[k] = Math.max(0, Math.floor(raw.days[k]));
    }
  }
  if (st.last_date === null) st.streak = 0;
  return st;
}

function loadState(store) {
  if (!store) return emptyState();
  try {
    const txt = store.getItem(STREAK_STORAGE_KEY);
    return txt ? sanitizeState(JSON.parse(txt)) : emptyState();
  } catch (e) {
    return emptyState();
  }
}

function saveState(store, st) {
  if (!store) return false;
  try {
    const keys = Object.keys(st.days).sort();
    while (keys.length > MAX_STORED_DAYS) delete st.days[keys.shift()];
    store.setItem(STREAK_STORAGE_KEY, JSON.stringify(st));
    return true;
  } catch (e) {
    return false;
  }
}

/** Read-only view of the stored streak (never throws, works without storage). */
export function readDailyStreak(storage) {
  try {
    const st = loadState(pickStorage(storage));
    return { streak: st.streak, best_streak: st.best_streak, last_date: st.last_date, total_days: st.total_days };
  } catch (e) {
    return { streak: 0, best_streak: 0, last_date: null, total_days: 0 };
  }
}

/**
 * Record a score for a day. Keeps the best score per day and a consecutive-day streak:
 *  - first record, or a gap of 2+ days since the last day played: streak restarts at 1
 *  - the day after the last day played: streak + 1
 *  - the same day again: streak unchanged, only the day's best score can rise
 *  - an earlier day (backfill): stored as that day's best, streak untouched
 * storage is optional (any getItem/setItem object); otherwise localStorage when available.
 * Never throws; persisted:false means nothing could be stored.
 */
export function recordDailyStreak(score, dateStr, storage) {
  const date = normalizeDateStr(dateStr);
  const s = Number(score);
  const clean = Number.isFinite(s) && s > 0 ? Math.floor(s) : 0;
  try {
    const store = pickStorage(storage);
    const st = loadState(store);
    const known = Object.prototype.hasOwnProperty.call(st.days, date);
    const prevBest = known ? st.days[date] : 0;
    const best = Math.max(prevBest, clean);
    let newDay = false;
    if (!known) {
      newDay = true;
      st.total_days += 1;
    }
    st.days[date] = best;
    if (st.last_date === null) {
      st.streak = 1;
      st.last_date = date;
    } else {
      const gap = dayNumber(date) - dayNumber(st.last_date);
      if (gap === 0) {
        if (st.streak < 1) st.streak = 1;
      } else if (gap === 1) {
        st.streak += 1;
        st.last_date = date;
      } else if (gap > 1) {
        st.streak = 1;
        st.last_date = date;
      }
    }
    if (st.streak > st.best_streak) st.best_streak = st.streak;
    const persisted = saveState(store, st);
    return {
      date,
      score: clean,
      best_for_day: best,
      new_best_for_day: clean > prevBest,
      new_day: newDay,
      streak: st.streak,
      best_streak: st.best_streak,
      total_days: st.total_days,
      persisted,
    };
  } catch (e) {
    return {
      date,
      score: clean,
      best_for_day: clean,
      new_best_for_day: clean > 0,
      new_day: false,
      streak: 0,
      best_streak: 0,
      total_days: 0,
      persisted: false,
    };
  }
}
