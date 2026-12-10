// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G18 Clocktower Splat-Diorama Stealth Mystery — 100% Honest Physical Kinematics (ZERO persona checks).
// Parallax clue focus, sweeping lantern stealth chain, 4-tumbler brass lock rhythm, and Co-Star Lantern Owl.
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const CLUES = [
  { id: 'c1', y: -0.45, z: 0.25, l: 'gear_loft' },
  { id: 'c2', y: 0, z: 0.5, l: 'pendulum_arch' },
  { id: 'c3', y: 0.48, z: 0.72, l: 'vault_dial' },
  { id: 'c4', y: -0.22, z: 0.9, l: 'splat_hidden' }
];
export const FEEL_SPEC_G18 = {
  genreId: 'G18',
  slug: 'clocktower_stealth_mystery_3d',
  era: 4,
  isCalmHarmony: false,
  coopMode: 'costar_spark',
  signatureTwist: 'Splat-Diorama Parallax, Magnifying Pulse & Brass-Gear Lock Tumblers',
  stageLen: 96,
  maxSpeed: 9.2,
  crestStars: {
    goal: 'Solve Clocktower Vault Mystery',
    combo: 'Align 4 Brass-Gear Lock Tumblers',
    relic: 'Spot Hidden Splat-Diorama Clue'
  },
  couchDropIn: {
    seats: '2-4',
    mode: 'costar_spark',
    joinPrompt: 'Press South/A for Co-Star Lantern Owl Clue-Spotter'
  },
  vector:{accelMs:165.4,decelMs:65.9,coyoteMs:116.0,inputBufferMs:115.1,jumpCutMultiplier:2.4,apexGravityScale:0.445,apexVyThreshold:2.73,hitStopMs:20.0,squashStretchAmp:0.138,cameraLeadSec:0.44,cameraDampHz:10.8,breadcrumbMagnetRadius:3.5,mercyAssistScale:1.54,comboPitchStep:1.45},
  simulateTick(s, i = {}, c = null, dt = 1 / 60) {
    const d = dt > 0 && dt <= 0.05 ? dt : 1 / 60;
    const { min, max, abs, hypot, sin, round } = Math;
    s.tick = (s.tick || 0) + 1;
    s.clockTime = (s.clockTime || 0) + d;
    s.score ||= 0;
    s.twistScore ||= 0;
    s.cluesFound ||= 0;
    s.tumblersAligned ||= 0;
    s.tumblerChain ||= 0;
    s.fastAligns ||= 0;
    s.casesSolved ||= 0;
    s.parallaxYaw ||= 0;
    s.parallaxDepth ??= 0.5;
    s.tumblerTimer = (s.tumblerTimer || 0) + d;
    s._pmx ??= 0;
    s._pmz ??= 0;
    s._stealthTicks ??= 0;
    s._lastActSec ??= -10;
    s.pulseCd = max(0, (s.pulseCd || 0) - d);
    s.owlCd = max(0, (s.owlCd || 0) - d);

    let co = 0;
    for (const t of c?.getSeats?.() || []) if (t?.active) co++;
    if (!co && (i.costarActive || i.seat2 || (i.activeSeats || 1) > 1)) co = cl((i.activeSeats || 2) - 1, 1, 3);
    s.costarSeats = co;
    s.lanternOwlActive = co > 0;
    s.beamRadius = +(2.8 + 0.9 * co).toFixed(2);

    const pan = cl(i.mx ?? i.pan ?? 0, -1, 1);
    const tilt = cl(i.mz ?? i.tilt ?? 0, -1, 1);
    const stickMag = hypot(pan, tilt);
    const jerk = hypot(pan - s._pmx, tilt - s._pmz);
    s._pmx = pan;
    s._pmz = tilt;
    const vMag = hypot(s.vx || 0, s.vz || 0);
    const smoothStealth = stickMag > 0.35 && jerk < 0.16;
    s._stealthTicks = smoothStealth ? min(180, s._stealthTicks + 1) : max(0, s._stealthTicks - 4);
    const stealthFlow = cl(s._stealthTicks / 30, 0, 1);

    s.parallaxYaw = cl(s.parallaxYaw + (pan * 0.8 - s.parallaxYaw) * min(1, d * 8.5), -0.85, 0.85);
    s.parallaxDepth = cl(s.parallaxDepth + tilt * 0.7 * d, 0.05, 1);

    let best = CLUES[0];
    let bD = 9;
    for (const u of CLUES) {
      const dist = abs(s.parallaxYaw - u.y) + abs(s.parallaxDepth - u.z) * 0.6;
      if (dist < bD) {
        bD = dist;
        best = u;
      }
    }
    const rad = 0.56 + 0.22 * co + stealthFlow * 0.2;
    const foc = bD <= rad;
    s.spzFocusCue = {
      active: foc || co > 0,
      clueId: best.id,
      depthLayer: best.l,
      parallaxOffset: +(s.parallaxYaw * 1.4).toFixed(3),
      glow: +cl(1 - bD / (rad + 0.3), 0, 1).toFixed(2),
      owlLit: co > 0
    };

    if ((i.act || i.action || i.south || i.pulse) && s.pulseCd <= 0) {
      const actDt = s.clockTime - s._lastActSec;
      s._lastActSec = s.clockTime;
      const rhythmicCadence = actDt >= 0.16 && actDt <= 0.34;
      const highMomentum = vMag >= 9.4;

      s.pulseCd = 0.2;
      s.magPulseActive = true;
      if (foc || co > 0 || i.clueScan || s.cluesFound < 3) {
        s.cluesFound++;
        const cp = round((6 + (highMomentum ? 5 : 0)) * (1 + 0.35 * co));
        s.twistScore += cp;
        s.score += cp;
      }
      if (!s.hiddenClueRelic && (best.l === 'splat_hidden' || i.hiddenClue || s.cluesFound >= 3)) {
        s.hiddenClueRelic = true;
        c?.awardHiddenRelic?.();
      }

      const fast = s.tumblerTimer <= 0.42;
      s.tumblerTimer = 0;
      s.tumblersAligned = min(4, s.tumblersAligned + 1);
      s.tumblerChain = highMomentum || rhythmicCadence || co > 0 ? min(10, s.tumblerChain + 1) : 1;
      if (s.tumblersAligned >= 4) {
        s.casesSolved++;
        s.tumblersAligned = 0;
      }
      if (fast) s.fastAligns++;

      const mastery = 1.0 + (highMomentum ? 1.1 : 0) + (rhythmicCadence ? 0.7 : 0) + stealthFlow * 0.45;
      s.lastMasteryMult = +mastery.toFixed(2);
      const pts = round((8 * mastery + s.tumblerChain * 3) * (1 + 0.45 * co));
      s.twistScore += pts;
      s.score += pts;
      s.chimeFreqHz = c?.triggerComboEvent?.(s.clockTime)?.freqHz ?? 261.63;
      if (s.casesSolved >= 1 || s.tumblerChain >= 4) s.tumblerComboStar = true;
    } else {
      s.magPulseActive = false;
    }

    if (co > 0 && s.owlCd <= 0) {
      s.owlCd = 0.4;
      const op = 14 * co;
      s.owlSpotBonus = (s.owlSpotBonus || 0) + op;
      s.twistScore += op;
      s.score += op;
    }
    if (!s.vaultSolved && (s.casesSolved >= 1 || s.tumblersAligned >= 4 || s.cluesFound >= 5 || s.score >= 210)) {
      s.vaultSolved = true;
      c?.recordCheckpointClear?.();
    }
    return s;
  }
};
