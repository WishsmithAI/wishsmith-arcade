#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade Passport Fleet Exporter.
 * Validates Web and Godot passport.json parity across every game in
 * arcade_catalog.json and exports 1 canonical flagship passport per
 * unique Genre Kit into arcade_passport_bundle.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const PASSPORT_SCHEMA = 'wishsmith.passport_hook/1';
const BUNDLE_SCHEMA = 'wishsmith.arcade_passport_bundle/1';
const VALID_MODES = new Set([
  'dual_loop_realtime',
  'turn_based_tactical',
  'world_builder',
]);

// Preferred canonical flagship slugs for multi-game kits when present.
const PREFERRED_CANONICAL_SLUGS = new Set([
  'meadow_gp_kart',
]);

const ABS_HOME_PATH_PATTERNS = [
  /[A-Za-z]:\\Users\\/i,
  /\/Users\/[^/\s"']+/i,
  /\/home\/[^/\s"']+/i,
];

function readJson(filePath, label) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing ${label}: ${filePath}`);
  }
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid JSON in ${label}: ${err.message}`);
  }
}

function validatePassport(passport, expectedGameId, expectedGenre, label) {
  if (!passport || typeof passport !== 'object') {
    throw new Error(`${label}: passport must be a JSON object`);
  }
  if (passport.schema !== PASSPORT_SCHEMA) {
    throw new Error(
      `${label}: invalid schema "${passport.schema}" (expected "${PASSPORT_SCHEMA}")`
    );
  }
  if (passport.game_id !== expectedGameId) {
    throw new Error(
      `${label}: game_id "${passport.game_id}" does not match "${expectedGameId}"`
    );
  }
  if (passport.genre !== expectedGenre) {
    throw new Error(
      `${label}: genre "${passport.genre}" does not match "${expectedGenre}"`
    );
  }
  if (!VALID_MODES.has(passport.mode)) {
    throw new Error(`${label}: invalid mode "${passport.mode}"`);
  }
  if (
    !Array.isArray(passport.allowed_actions) ||
    passport.allowed_actions.length === 0 ||
    passport.allowed_actions.some((a) => typeof a !== 'string' || a.trim().length === 0)
  ) {
    throw new Error(`${label}: allowed_actions must be a non-empty array of strings`);
  }
}

function assertNoLocalPaths(serialized, label) {
  for (const rx of ABS_HOME_PATH_PATTERNS) {
    if (rx.test(serialized)) {
      throw new Error(`Local path leak detected (${rx}) in ${label}`);
    }
  }
}

function pickCanonicalEntry(kit, entries) {
  const sorted = [...entries].sort((a, b) => a.game.id.localeCompare(b.game.id));
  const exactMatch = sorted.find((e) => e.game.id === kit);
  if (exactMatch) return exactMatch;
  const preferred = sorted.find((e) => PREFERRED_CANONICAL_SLUGS.has(e.game.id));
  if (preferred) return preferred;
  const withTagline = sorted.find(
    (e) => typeof e.game.tagline === 'string' && e.game.tagline.trim().length > 0
  );
  if (withTagline) return withTagline;
  return sorted[0];
}

function createModeCounter() {
  return {
    dual_loop_realtime: 0,
    turn_based_tactical: 0,
    world_builder: 0,
  };
}

function main() {
  const catalogPath = join(ROOT, 'arcade_catalog.json');
  const catalog = readJson(catalogPath, 'arcade_catalog.json');

  if (!catalog || typeof catalog !== 'object' || !Array.isArray(catalog.games)) {
    throw new Error('arcade_catalog.json must contain a games array');
  }
  if (typeof catalog.version !== 'string' || catalog.version.trim().length === 0) {
    throw new Error('arcade_catalog.json must contain a non-empty version string');
  }

  const games = catalog.games;
  if (games.length === 0) {
    throw new Error('arcade_catalog.json contains 0 games');
  }

  const byModeCounts = createModeCounter();
  const gamesByKit = new Map();
  const seenGameIds = new Set();

  for (const game of games) {
    if (!game?.id || !game?.genre) {
      throw new Error(`Invalid game entry in arcade_catalog.json: ${JSON.stringify(game)}`);
    }
    if (seenGameIds.has(game.id)) {
      throw new Error(`Duplicate game id in arcade_catalog.json: ${game.id}`);
    }
    seenGameIds.add(game.id);

    const webRel = `builds/web/${game.id}/passport.json`;
    const godotRel = `builds/godot/${game.id}/passport.json`;
    const webPassport = readJson(join(ROOT, webRel), webRel);
    const godotPassport = readJson(join(ROOT, godotRel), godotRel);

    validatePassport(webPassport, game.id, game.genre, webRel);
    validatePassport(godotPassport, game.id, game.genre, godotRel);

    if (webPassport.mode !== godotPassport.mode) {
      throw new Error(
        `Web vs Godot mode mismatch for ${game.id}: "${webPassport.mode}" !== "${godotPassport.mode}"`
      );
    }
    if (webPassport.game_id !== godotPassport.game_id) {
      throw new Error(
        `Web vs Godot game_id mismatch for ${game.id}: "${webPassport.game_id}" !== "${godotPassport.game_id}"`
      );
    }
    if (game.passport) {
      validatePassport(game.passport, game.id, game.genre, `arcade_catalog.json[${game.id}].passport`);
      if (game.passport.mode !== webPassport.mode) {
        throw new Error(
          `Catalog vs Web mode mismatch for ${game.id}: "${game.passport.mode}" !== "${webPassport.mode}"`
        );
      }
    }

    byModeCounts[webPassport.mode] += 1;

    if (!gamesByKit.has(game.genre)) {
      gamesByKit.set(game.genre, []);
    }
    gamesByKit.get(game.genre).push({
      game,
      webRel,
      godotRel,
      passport: webPassport,
    });
  }

  if (Array.isArray(catalog.kits)) {
    for (const kit of catalog.kits) {
      if (!gamesByKit.has(kit)) {
        throw new Error(`Catalog kit "${kit}" has no matching games in arcade_catalog.json`);
      }
    }
  }

  const uniqueKits = [...gamesByKit.keys()].sort((a, b) => a.localeCompare(b));
  const canonicalByModeCounts = createModeCounter();
  const canonicalPerKit = [];

  for (const kit of uniqueKits) {
    const entries = gamesByKit.get(kit);
    const chosen = pickCanonicalEntry(kit, entries);
    const mode = chosen.passport.mode;
    canonicalByModeCounts[mode] += 1;

    canonicalPerKit.push({
      kit,
      game_id: chosen.game.id,
      title: chosen.game.title || chosen.game.id,
      genre: chosen.game.genre,
      mode,
      games_in_kit: entries.length,
      web_passport_path: chosen.webRel,
      godot_passport_path: chosen.godotRel,
      passport: chosen.passport,
    });
  }

  const bundle = {
    schema: BUNDLE_SCHEMA,
    version: catalog.version,
    total_kits: canonicalPerKit.length,
    total_games: games.length,
    by_mode_counts: byModeCounts,
    canonical_by_mode_counts: canonicalByModeCounts,
    canonical_per_kit: canonicalPerKit,
  };

  const serialized = JSON.stringify(bundle, null, 2) + '\n';
  assertNoLocalPaths(serialized, 'arcade_passport_bundle.json');

  const outPath = join(ROOT, 'arcade_passport_bundle.json');
  writeFileSync(outPath, serialized, 'utf8');

  console.log(`PASSPORT_BUNDLE_OK kits=${bundle.total_kits} games=${bundle.total_games}`);
}

main();
