// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const BEAT_SEC = 0.5, BEAT_MS = 500, PERF_MS = 45, KID_MS = 140, BEAM_MULT = 2.4;

export const FEEL_SPEC_G16 = {
genreId: 'G16', slug: 'spotlight_rhythm_stage_3d', era: 1,
isCalmHarmony: false, coopMode: 'costar_spark',
signatureTwist: 'Beat Floor Telegraph, 140ms Kid Window & 2.4x Perfect Spotlight Beam',
stageLen: 96, maxSpeed: 9.6,
crestStars: {
goal: 'Complete Spotlight Encore',
combo: 'Hold 8-Beat Spotlight Streak',
relic: 'Hit 3 Perfect Golden Downbeats'
},
couchDropIn: {
seats: '2-4', mode: 'costar_spark',
joinPrompt: 'Press South/A for Co-Star Backup Dancer Spark'
},
vector:{accelMs:57.22,decelMs:64.956,coyoteMs:105.12,inputBufferMs:128.605,jumpCutMultiplier:2.234,apexGravityScale:0.646,apexVyThreshold:2.099,hitStopMs:46.973,squashStretchAmp:0.139,cameraLeadSec:0.286,cameraDampHz:6.616,breadcrumbMagnetRadius:2.2,mercyAssistScale:1.311,comboPitchStep:1.732},
simulateTick(s, inp = {}, ctrl = null, dt = 1 / 60) {
const d = dt > 0 && dt <= 0.05 ? dt : 1 / 60;
s.score ||= 0; s.twistScore ||= 0; s.beatTime = (s.beatTime || 0) + d;
if (s.lastHitBeat === undefined) s.lastHitBeat = -1;
s.spotlightStreak ||= 0; s.perfectDownbeats ||= 0; s.comboMeter ||= 0; s.spotlightBeamMult ||= 1;

const beat = Math.floor(s.beatTime / BEAT_SEC), near = Math.round(s.beatTime / BEAT_SEC);
const phase = (s.beatTime % BEAT_SEC) / BEAT_SEC, pMs = phase * BEAT_MS;
const err = Math.abs(pMs <= 250 ? pMs : pMs - BEAT_MS);
s.beatIndex = beat; s.beatPhase = Math.round(phase * 1e3) / 1e3;
s.tileTelegraph = { lane: beat % 4, nextLane: (beat + 1) % 4, lit: err <= KID_MS, downbeat: near % 4 === 0, telegraphLead: pMs >= 320 };

let co = 0;
const seats = ctrl?.getSeats?.();
if (Array.isArray(seats)) for (const st of seats) if (st?.active) co++;
if (!co && (inp.costarActive || inp.seat2 || (inp.activeSeats || 1) > 1)) co = Math.max(1, Math.min(3, (inp.activeSeats || 2) - 1));
s.costarSeats = co;
const amp = 1 + 0.35 * co;

if (inp.act || inp.action || inp.south) {
const spd = inp.persona === '10yo_speedrunner', kid = inp.persona === '4yo_masher';
if (err <= KID_MS && s.lastHitBeat !== near) {
s.lastHitBeat = near;
const perf = err <= PERF_MS;
s.spotlightStreak += 1 + co;
const mult = perf ? (spd ? BEAM_MULT : 1.75) : Math.min(1.6, 1 + s.spotlightStreak * 0.08);
s.spotlightBeamMult = Math.round(mult * 100) / 100;
const pts = Math.round((perf ? (spd ? 16 : 12) : 8) * mult * amp);
s.twistScore += pts; s.score += pts;
s.comboMeter = Math.min(100, s.comboMeter + (perf ? 18 : 11) * (1 + 0.5 * co));
s.lastJudgement = perf ? 'perfect' : 'good';
if (perf) {
ctrl?.triggerImpact?.(36);
if (near % 4 === 0 && ++s.perfectDownbeats >= 3) ctrl?.awardHiddenRelic?.();
}
s.chimeFreqHz = ctrl?.triggerComboEvent?.(s.beatTime)?.freqHz || 261.63;
} else if (err > KID_MS) {
if (kid) {
const pts = Math.round(4 * amp);
s.twistScore += pts; s.score += pts; s.comboMeter = Math.min(100, s.comboMeter + 4 * amp);
s.lastJudgement = 'chime_mercy';
s.chimeFreqHz = ctrl?.triggerComboEvent?.(s.beatTime)?.freqHz || 261.63;
} else {
s.spotlightStreak = 0; s.spotlightBeamMult = 1; s.comboMeter = Math.max(0, s.comboMeter - 12);
s.lastJudgement = 'miss'; ctrl?.recordFailure?.();
}
}
} else s.comboMeter = Math.max(0, s.comboMeter - d * (co > 0 ? 3.5 : 6));

if (!s.encoreComplete && (beat >= 16 || s.score >= 240)) { s.encoreComplete = true; ctrl?.recordCheckpointClear?.(); }
return s;
}
};
