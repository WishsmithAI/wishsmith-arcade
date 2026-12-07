# Ghost Replay Recorder

A reusable studio pack that records a player's run at a fixed 30 Hz, replays it
as a translucent "ghost", and packs it into a short `#ghost=<base64url>` link
fragment so a friend can race your run. MIT licensed, original code, zero
dependencies.

| File | Target |
| --- | --- |
| `ghost_replay.mjs` | Web / Node (ES module, no DOM at import time, no Buffer) |
| `ghost_replay.gd` | Godot 4.4.1+ (`extends Node`, verified on 4.4.1 and 4.7.2) |

## Web usage

```js
import {
  createGhostRecorder, createGhostPlayer,
  encodeGhostHash, decodeGhostHash,
} from './ghost_replay.mjs';

const rec = createGhostRecorder({ maxSeconds: 60 });
rec.start();

// every render frame, with whatever dt you have (variable dt is fine):
rec.tick(dt, player.position, player.rotation.y, player.speed);
//        pos: {x,y,z} or [x,y,z]   rot: yaw radians OR quaternion {x,y,z,w}   scalar: optional

// finished the lap:
rec.stop();
location.hash = encodeGhostHash(rec.getFrames(), { prefix: true }); // "#ghost=..."

// next visit: race the stored ghost
const frames = decodeGhostHash(location.hash);   // [] if absent or garbage
if (frames.length) {
  const ghost = createGhostPlayer(frames);
  // in the render loop:
  const s = ghost.update(dt);                    // {x,y,z,ry[,s]}
  ghostMesh.position.set(s.x, s.y, s.z);
  ghostMesh.rotation.y = s.ry;
  ghostMesh.material.transparent = true;
  ghostMesh.material.opacity = 0.4;
}
```

Recorder API: `start()`, `stop()`, `reset()`, `tick(dt, pos, rot, scalar)`,
`getFrames()`, `loadFrames(list)`, `frameCount()`, `duration()`,
`isRecording()`, `isFull()`, `sampleAt(t[, out])`, `encode(opts)`.
Options: `maxSeconds` (default 120), `maxFrames`, `maxDt` (default 0.25 s,
larger gaps are clamped), `onLimit(frameCount)` called once when the cap stops a
recording. Sampling is true fixed-step: whatever the `dt` pattern, frame `i`
is the state at time `i / 30` s, linearly interpolated between ticks (yaw along
the shortest arc). Non-finite inputs are replaced with the previous value.
Quaternion input is reduced to yaw about +Y.

`sampleGhostFrames(frames, t, out)` is the standalone cursor used by both
`recorder.sampleAt` and `createGhostPlayer(frames, { loop })` (`update(dt)`,
`seek(t)`, `done()`, `duration()`).

## Hash format (`#ghost=<base64url>`)

Payload is base64url (alphabet `A-Z a-z 0-9 - _`, no padding). Decoding also
tolerates `+`, `/` and trailing `=`. `decodeGhostHash` accepts the full
`#ghost=...` fragment, `ghost=...` inside a larger fragment or query
(`#a=1&ghost=...&b=2`), or the bare payload.

Binary layout (all integers are varints: 7 bits per byte, low group first,
high bit = continuation, at most 5 bytes):

```
byte 0     format version (1)
byte 1     flags: bit0 = per-frame scalar present (all other bits must be 0)
byte 2     stride (1..8): stored frames are every stride-th source frame
varint     count of stored frames (>= 1)
per frame  zigzag(dx) zigzag(dy) zigzag(dz) zigzag(dyaw) [zigzag(dscalar)]
2 bytes    Fletcher-16 checksum of everything before it (low byte first)
```

Quantization: position 0.01 unit steps, yaw 1/1024 of a turn (about 0.35
degrees), scalar 0.01 steps. Each delta is taken against the previously
quantized value (closed loop), so errors never accumulate. Yaw deltas wrap to
[-512, 511]. Absolute quantized magnitude is limited to +-4,194,304 steps
(about +-41,943 units). The first frame is a delta from zero.

Stride above 1 is used only when the full-rate stream would exceed
`maxChars`: the encoder thins to every 2nd, 3rd, 4th frame, and the decoder
interpolates back to 30 Hz (decoded length is `(count - 1) * stride + 1`).
If even stride 4 does not fit, the tail of the run is dropped.

### Size

| Content | Bytes / second | base64url chars / second |
| --- | --- | --- |
| Position + yaw, fast circling path (about 10 units/s) | about 120 | about 160 |
| Same plus a scalar | about 150 | about 200 |

A 20 s run is about 3.2 KB of URL text; a 60 s run about 9.6 KB. Slow or
straight movement is smaller (most deltas fit one byte). Default caps:
encode `maxChars` 8000 (about 50 s at full rate, then thinning kicks in);
decode `maxChars` 65536 and `maxFrames` 5400 (180 s). Both are options.

### Round-trip tolerance contract

For every frame `i` of a decoded stream produced at stride 1:

- `abs(x' - x) <= 0.005`, same for `y` and `z` (`POS_TOLERANCE`)
- shortest angular distance of `ry` <= `PI / 1024` radians (`YAW_TOLERANCE`)
- `abs(s' - s) <= 0.005` when the scalar flag is set (`SCALAR_TOLERANCE`)
- values are clamped to the magnitude limit above; NaN/Infinity encode as 0
- `ry` decodes into [-PI, PI); `encode(decode(h)) === h` (stable)
- the same input always yields the same string (deterministic)

Frames thinned by stride are interpolated, so their error is the error of a
linear fit at 30/stride Hz, not the tolerance above. Scalars are included only
if every frame has a finite `s`.

### Failure behaviour

`decodeGhostHash` never throws. It returns `[]` for non-strings, empty input,
bad characters, wrong length, checksum mismatch (about 1 in 65,000 random
strings would pass it; corruption of a single character is always rejected in
our tests), unknown version or flags, overlong varints, trailing bytes,
frame counts that cannot fit in the data, and anything over the caps.
`encodeGhostHash` returns `''` for empty or invalid frame lists.

## Godot usage

```gdscript
var ghost := preload("res://ghost_replay.gd").new()
add_child(ghost)

ghost.start_recording(player)                       # player: Node3D
# optional per-frame scalar:  ghost.start_recording(player, Callable(self, "_speed"))
...
ghost.stop()                                        # emits recording_stopped(frame_count)
ghost.save_to_file("user://best_run.bin")           # returns false on any failure
...
ghost.load_from_file("user://best_run.bin")         # returns false, keeps old frames, on failure
ghost.start_replay(ghost_mesh, false)               # ghost_mesh: Node3D; emits replay_finished
```

- Frames are stored in two parallel arrays: `PackedVector3Array` positions and
  `PackedFloat32Array` yaws (plus an optional scalar array). Read them with
  `get_positions()` / `get_yaws()`, replace with `set_frames()`.
- `sample_at(t)` returns `Vector4(x, y, z, yaw)` interpolated at 30 Hz spacing;
  `sample_extra_at(t)` returns the scalar. Use these to drive your own mesh.
- `max_seconds` (default 120) caps recording; `loop_replay` loops playback.
- The node does not process while idle. `_exit_tree()` drops all references to
  the target and ghost nodes. Verified headless with no script errors and no
  ObjectDB or resource-leak warnings on Godot 4.4.1 and 4.7.2.
- File format (little endian): magic `0x47485354`, version, frame count, flags,
  then per frame `x y z yaw [scalar]` as 32-bit floats. Loading checks the
  magic, version, count cap and exact file length.

The Godot file format is independent of the web hash; convert by passing
`get_positions()` / `get_yaws()` into frame objects for `encodeGhostHash` if
you need to share a run across targets.
