# tournament_party_mode

A zero-dependency, headless couch-cup engine for Wishsmith arcade games: a 4-round multi-game bracket
for 2-4 players with per-round placement points, a live leaderboard, a gold/silver/bronze trophy tally,
a final podium, shareable `#cup=` URL state and Kokoro cheer triggers.

MIT licensed. Pure ES module (`party_cup.mjs`), no imports, no DOM or Audio access at import time.
It does not draw anything: your lobby/results screens read `getState()` and call the methods below.

## How a cup works

1. `createTournamentCup(games, opts)` picks `rounds` (default 4) **distinct** games with a seeded shuffle
   (same `seed` -> same schedule on every machine). With fewer games than rounds the cup shortens to the
   number of games, unless `allowRepeats: true` is set (then games repeat but never back to back).
2. `startRound()` activates the next round and cheers. Play the mini-game, then
   `reportResult(roundIndex, placements)` with the finishing order, best first.
3. Points per place come from `points` (default `4/3/2/1`, trimmed to the player count, so 2 players
   play for `4/3`). Ties are written as a nested array, e.g. `[[0, 1], 2, 3]`: tied players each get the
   points of the best place they share, and the next place is skipped (1-1-3 style).
4. Every round also hands out trophies: 1st = gold, 2nd = silver, 3rd = bronze. The tally and the leaderboard
   are recomputed from the recorded results, so a corrected result (`allowRevise: true`) re-scores the cup.
5. After the last result `isComplete()` is true and `getPodium()` returns the final top three.
   Ranking: points, then gold, then silver, then bronze trophies; fully equal players share a rank.

## API

| Export | What it does |
| --- | --- |
| `createTournamentCup(games, opts)` | Build a cup. `games` is `[{ id, title?, url? }]` (at least one valid game, otherwise a `TypeError`). |
| `createCupFromHash(hash, games, opts)` | Build a cup and load a shared hash. Returns `{ ok, cup?, error? }`, never throws on a bad hash. |
| `parseCupHash(hash, games?)` | Validate and decode a hash without creating a cup. Returns `{ ok: true, state }` or `{ ok: false, error }`. Never throws. |
| `encodeCupState(state)` | Low-level encoder used by `toHash()` (rarely needed). |
| `DEFAULT_CHEERS`, `DEFAULT_POINTS`, `DEFAULT_COLORS`, `CUP_VERSION` | Constants. |

Cup instance:

| Method | Returns |
| --- | --- |
| `getState()` | Fresh snapshot: `phase` (`lobby`/`playing`/`complete`), `seed`, `players`, `points`, `rounds[]` (game, `status`, `placements`, `awarded`), `leaderboard[]`, `trophies[]`, `podium[]`, `activeRound`, `nextRound`, `roundsPlayed`, `roundsTotal`, `lastCheer`. Mutating it never affects the cup. |
| `startRound()` | The active round snapshot (starts the next one if none is active), or `null` when the cup is complete. |
| `reportResult(roundIndex, placements)` | `{ ok: true, round, awarded, complete }` or `{ ok: false, error, message }`. Errors: `bad_round`, `not_active`, `already_reported`, `bad_placements`. |
| `nextRound()` | Starts the following round once the active one has its result; `null` while a result is pending or when the cup is complete. |
| `isComplete()` | `true` after every round has a result. |
| `getPodium()` | `[]` until the cup is complete, then up to 3 entries `{ rank, place, player, name, color, points, trophies }`. |
| `getLeaderboard()` / `getTrophies()` / `getRound(i)` / `getGames()` | Live views. |
| `toHash()` | `'#cup=...'` string of the whole cup (schedule, players, results, active round). |
| `fromHash(hash)` | Load a shared cup into this instance: `{ ok: true }` or `{ ok: false, error }`. A rejected hash leaves the cup untouched. Round games must exist in this cup's `games`. |
| `reset(opts?)` | Back to the lobby with the constructor's players/points (same schedule, or `reset({ seed })` for a new one). |
| `subscribe(cb)` | `cb(type, state)` for `roundStart`, `roundResult`, `complete`, `reset`, `hashLoaded`. Returns an unsubscribe function. A throwing listener is ignored. |
| `cheer(kind)` | Fire a cheer manually (`start`, `roundStart`, `lastRound`, `roundWin`, `final`). Returns the clip id or `null`. |
| `dispose()` | Drop all listeners. |

Options: `seed` (number or string), `rounds`, `players` (a count, names, or `{ name, color }` objects; 2-4),
`points`, `allowRepeats`, `allowRevise`, `playVoice`, `cheers`, `voiceBase`.

## Cheers (Kokoro clips)

| Trigger | Clip id |
| --- | --- |
| first round starts | `guide_party_start` |
| middle round starts | `guide_coop_join` |
| last round starts | `race_final_lap` |
| a round result is recorded | `guide_celebrate` |
| the cup completes | `guide_party_win` |

All five exist in `AVAILABLE_ASSETS_CHEATSHEET.json`. Override with `cheers: { start: 'guide_follow' }`
(ids must be lowercase `a-z0-9_`), or silence with `cheers: false`. Voices are played through
`opts.playVoice(id)`. The default plays `./voices/opus/<id>.ogg` through `new Audio(...)`, only when `Audio`
exists, and swallows every error and rejected `play()` promise. Pass `playVoice: null` for silence.
Loading a hash never cheers.

## URL sharing

`toHash()` produces something like
`#cup=1~11u01m5~Ann:E69F00,Bo:56B4E9~4.3~train_track_blitz:1-0,fossil_dig_expedition:,...~1~x7q2k`:
version, seed, players (URL-escaped name + colour), points, rounds (game id + finishing order), active
round and a checksum. The parser rejects a wrong version, a bad checksum, truncated or edited payloads,
unknown games, impossible placements, out-of-order results and anything longer than 1500 characters.
Garbage in never throws.

## Usage

```js
import { createTournamentCup, createCupFromHash } from './party_cup.mjs';

const games = [
  { id: 'train_track_blitz', title: 'Express Critter Rail', url: '../../kits/train_track_blitz/' },
  { id: 'fossil_dig_expedition', title: 'Dino Brush & Crane' },
  { id: 'music_loop_factory', title: 'Toybox Beat Machine' },
  { id: 'bungee_rescue_crew', title: 'Canyon Bungee Rescue' },
  { id: 'submarine_sonar_duo', title: 'Reef Explorer Sub' },
];

// restore a shared cup if the page was opened from one, otherwise start fresh
const shared = createCupFromHash(location.hash, games);
const cup = shared.ok ? shared.cup : createTournamentCup(games, {
  seed: 'saturday',
  players: ['Ann', { name: 'Bo', color: '#56B4E9' }, 'Cy'],
});

cup.subscribe((type, state) => {
  history.replaceState(null, '', cup.toHash());         // keep the URL shareable
  renderLeaderboard(state.leaderboard);                  // your UI
  if (type === 'complete') showPodium(state.podium);
});

const round = cup.startRound();                          // { index: 0, game: { id, title, url }, ... }
// ... launch round.game.url, play the mini-game, collect the finishing order ...
const res = cup.reportResult(round.index, [2, 0, 1]);    // player 2 won, then 0, then 1
if (res.ok && !res.complete) cup.nextRound();
```
