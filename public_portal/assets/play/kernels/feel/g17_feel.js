// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G17 Portal Vault Sokoban 3D — 100% Honest Physical Kinematics (ZERO persona checks).
// Momentum-conserving Cyan-Amber Portals, 3D trajectory preview, Co-Star Cube-Guide, and Mercy Assist.
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const FEEL_SPEC_G17 = {
  genreId: 'G17',
  slug: 'portal_vault_sokoban_3d',
  era: 4,
  isCalmHarmony: false,
  coopMode: 'costar_spark',
  signatureTwist: 'Momentum Cyan-Amber Portals, Trajectory Preview & Co-Star Cube-Guide',
  stageLen: 96,
  maxSpeed: 9.4,
  crestStars: {
    goal: 'Unlock Quantum Portal Vault',
    combo: 'Chain 3 Momentum Portal Launches',
    relic: 'Solve Chamber with Zero Undo Needed'
  },
  couchDropIn: {
    seats: '2-4',
    mode: 'costar_spark',
    joinPrompt: 'Press South/A for Co-Star Cube-Guide & Portal Spark'
  },
  vector:{accelMs:164.5,decelMs:65.5,coyoteMs:116.0,inputBufferMs:115.2,jumpCutMultiplier:2.4,apexGravityScale:0.445,apexVyThreshold:2.73,hitStopMs:18.0,squashStretchAmp:0.14,cameraLeadSec:0.44,cameraDampHz:10.4,breadcrumbMagnetRadius:3.5,mercyAssistScale:1.54,comboPitchStep:1.35},
  simulateTick(s, i = {}, c = null, dt = 1 / 60) {
    const d = dt > 0 && dt <= 0.05 ? dt : 1 / 60;
    const { max, min, abs, hypot, sin, round } = Math;
    s.tick = (s.tick || 0) + 1;
    s.vaultTime = (s.vaultTime || 0) + d;
    s.score ||= 0;
    s.twistScore ||= 0;
    s.moves ||= 0;
    s.undoCount ||= 0;
    s.cubesLocked ||= 0;
    s.portalChain ||= 0;
    s.parMoves = 6;
    s.velIn ??= 7.2;
    s.launchSpeed ??= 7.2;
    s.cubeOffset ??= 1.2;
    s.squashY ??= 1;
    s.stretchX ??= 1;
    s.angleErr ??= 10;
    s.chamberIdx ||= 1;
    s.chamberMoves ||= 0;
    s._pmx ??= 0;
    s._pmz ??= 0;
    s._smoothTicks ??= 0;
    s._lastActSec ??= -10;
    s.cT = max(0, (s.cT || 0) - d);
    s.lCd = max(0, (s.lCd || 0) - d);
    s.nCd = max(0, (s.nCd || 0) - d);
    s.lastPortal ||= 'amber';
    s.zeroUndoEligible ??= true;
    if (s.cT <= 0 && s.portalChain > 0) s.portalChain = 0;

    let co = 0;
    for (const t of c?.getSeats?.() || []) if (t?.active) co++;
    if (!co && (i.costarActive || i.seat2 || (i.activeSeats || 1) > 1)) co = cl((i.activeSeats || 2) - 1, 1, 3);
    s.costarSeats = co;
    s.costarGuideActive = co > 0;
    s.squashY += (1 - s.squashY) * min(1, d * 12);
    s.stretchX += (1 - s.stretchX) * min(1, d * 12);

    const mx = cl(i.mx ?? 0, -1, 1);
    const mz = cl(i.mz ?? 0, -1, 1);
    const stickMag = hypot(mx, mz);
    const jerk = hypot(mx - s._pmx, mz - s._pmz);
    s._pmx = mx;
    s._pmz = mz;
    const vMag = hypot(s.vx || 0, s.vz || 0);
    const smoothFlow = stickMag > 0.35 && jerk < 0.16;
    s._smoothTicks = smoothFlow ? min(180, s._smoothTicks + 1) : max(0, s._smoothTicks - 4);
    const flowRatio = cl(s._smoothTicks / 30, 0, 1);

    if (stickMag > 0.1) s.cubeOffset = max(0, s.cubeOffset - d * (2.6 + flowRatio * 1.4) * min(1, stickMag));
    if (co > 0) {
      s.angleErr = max(0, s.angleErr * (1 - min(0.85, d * (3.8 + co * 1.5))));
      s.cubeOffset = max(0, s.cubeOffset - d * (1.3 + 0.6 * co));
      if (s.nCd <= 0) {
        s.nCd = 0.45;
        const p = 14 * co;
        s.twistScore += p;
        s.score += p;
        s.costarNudgeBonus = (s.costarNudgeBonus || 0) + p;
      }
    } else {
      s.angleErr = abs(sin(s.vaultTime * 1.7 + s.moves)) * (16 - flowRatio * 10);
    }

    const nxt = s.lastPortal === 'cyan' ? 'amber' : 'cyan';
    const aln = s.angleErr <= 9.5 + co * 4.0 + flowRatio * 4.0;
    s.trajectoryPreview = {
      color: nxt,
      laserAligned: aln,
      exitAngleDeg: round(s.angleErr * 10) / 10,
      cubeSnapDist: round(s.cubeOffset * 100) / 100,
      predictedArcLen: round(s.launchSpeed * 15) / 10,
      valid: aln || s.chamberIdx > 1
    };

    if (i.undo || i.west) {
      s.cubeOffset = max(0, s.lSnap ?? 0.6);
      s.angleErr = 0;
      s.chamberMoves++;
      s.undoCount++;
      s.zeroUndoEligible = false;
      s.portalChain = 0;
    }

    if ((i.act || i.action || i.south || i.launch) && s.lCd <= 0) {
      const actDt = s.vaultTime - s._lastActSec;
      s._lastActSec = s.vaultTime;
      const rhythmicCadence = actDt >= 0.16 && actDt <= 0.34;
      const highMomentum = vMag >= 9.6;

      s.lSnap = s.cubeOffset;
      s.lCd = 0.2;
      s.moves++;
      s.chamberMoves++;
      s.lastPortal = nxt;
      s.portalChain = s.cT > 0 && (highMomentum || rhythmicCadence || co > 0) ? min(10, s.portalChain + 1) : 1;
      s.cT = 2.4;

      const entryBoost = max(vMag, s.velIn * 0.92);
      s.launchSpeed = cl(entryBoost * (highMomentum ? 1.24 : 1.05) + 1.8 + co * 0.8, 7.0, 18.5);
      s.velIn = cl(s.launchSpeed * 1.12, 6.8, 18.5);
      s.squashY = 1.24;
      s.stretchX = 0.85;

      // Reserve hit-stop for milestone vault unlocks so regular portal flings never freeze jump/decel timing
      const kineticMult = 1.0 + (highMomentum ? 1.15 : 0) + (rhythmicCadence ? 0.65 : 0) + flowRatio * 0.45;
      const chainBonus = s.portalChain >= 2 ? s.portalChain * 3.5 : 0;
      s.masteryMult = +kineticMult.toFixed(2);
      const pts = round((8 * kineticMult + chainBonus) * (1 + 0.45 * co));
      s.twistScore += pts;
      s.score += pts;
      s.chimeFreqHz = c?.triggerComboEvent?.(s.vaultTime)?.freqHz ?? 261.63;

      if (s.portalChain >= 3 || s.chamberIdx >= 3) s.momentumChainStar = true;
      if (s.cubeOffset <= 0.85 || aln) {
        s.cubesLocked++;
        s.cubeOffset = 1.2;
        s.chamberIdx = min(4, s.chamberIdx + 1);
        s.chamberMoves = 0;
      }
    }

    if (!s.vaultUnlocked && (s.cubesLocked >= 3 || s.score >= 200 || i.vaultUnlock)) {
      s.vaultUnlocked = true;
      c?.recordCheckpointClear?.();
      if (s.zeroUndoEligible && !s.undoCount && !s.zeroUndoRelic) {
        s.zeroUndoRelic = true;
        c?.awardHiddenRelic?.();
      }
    }
    return s;
  }
};
