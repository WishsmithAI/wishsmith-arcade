# Daily Challenge Seed

A reusable studio pack that turns a UTC date into one shared daily challenge:
a game pick, a mutator, a target score band, a target score and a play seed.
Everybody who plays on the same date with the same game list gets the same
challenge. MIT licensed, original code, zero dependencies.

| File | Target |
| --- | --- |
| `daily_seed.mjs` | Web / Node (ES module, no DOM access at import time) |
| `daily_seed.gd` | Godot 4.4.1+ (`extends Node`, verified on 4.4.1 and 4.7.2) |

Both files use the same hash (FNV-1a 32 bit over `wishsmith-daily:<date>`) and
the same `mulberry32` stream, drawn in the order game, mutator, band, target
offset, play seed. The Godot version masks every step to 32 bits explicitly, so
the numbers match the JavaScript ones exactly.

## Web usage

```js
import {
  getDailyChallenge, recordDailyStreak, readDailyStreak, mulberry32,
} from './daily_seed.mjs';

const games = ['orbital_planet_slingshot', 'coral_garden_ecosystem', 'kite_festival_duel'];
const today = getDailyChallenge(games, '2026-01-15');   // omit or pass junk for today (UTC)
// {
//   date, seed, play_seed, game_index, game_id, game,
//   mutator: { index, id, label },
//   band: { index, id, label, min, max },
//   target_score
// }

const rng = mulberry32(today.play_seed);   // seed your level layout with this
const x = rng();                           // float in [0, 1)

// when the run ends:
const r = recordDailyStreak(score, today.date);
// { date, score, best_for_day, new_best_for_day, new_day, streak, best_streak, total_days, persisted }
```

`getDailyChallenge(games, dateStr)` is pure for a valid date: same inputs, same
output. `games` can be ids or objects with `id` / `slug` / `game_id` / `name`;
the order of the list is part of the input. A missing or invalid `dateStr`
(anything that is not a real `YYYY-MM-DD` date from 1970 to 9999) falls back to
today's UTC date.

### Streak rules

- First record, or 2+ days since the last day played: streak restarts at 1.
- The day after the last day played: streak + 1.
- The same day again: streak unchanged, only that day's best score can rise.
- An earlier day (backfill): saved as that day's best, streak untouched.

`recordDailyStreak(score, dateStr, storage)` uses `localStorage` inside
`try/catch`. Pass any object with `getItem` / `setItem` as `storage` (see
`createMemoryStorage()`) for tests or for a custom backend. With no storage at
all it still returns a result (`persisted: false`) and never throws.
`readDailyStreak(storage)` is the read-only counterpart.

### Mutators and bands

`DAILY_MUTATORS` (12 entries) and `SCORE_BANDS` (bronze, silver, gold,
platinum) are exported frozen. A mutator is only a label and an id: your game
decides what `low_gravity` or `mirror_controls` means.

## Godot usage

```gdscript
var ds: Node = preload("res://daily_seed.gd").new()
add_child(ds)

var date: String = ds.today_utc()
var plan: Dictionary = ds.get_daily_plan(date, games.size())
# plan: date, seed, game_index, mutator_index, band_index, target_score, play_seed

var seed_number: int = ds.get_daily_seed(date)
var mutator_id: String = ds.get_mutator_id(date)

ds.seed_rng(plan["play_seed"])
var roll: float = ds.next_float()          # same stream as the JS mulberry32
```

`get_daily_seed(date_str)`, `get_mutator_index(date_str)`, `get_mutator_id(date_str)`
and `get_game_index(date_str, count)` are the main entry points. The node is idle
and `_exit_tree()` resets its state, so it exits clean.

## Verifying parity

`signature(date_str, game_count)` in the Godot node prints one line of numbers.
Compare it with the same fields from `getDailyPlan` in the JS module for any
list of dates; the studio audit does exactly that.
