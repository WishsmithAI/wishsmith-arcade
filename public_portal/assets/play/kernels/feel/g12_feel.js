// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const T = Object.freeze([['none',0,1,0,0,0],['blue',.45,1.2,.55,14,22],['gold',.95,1.34,.85,26,32],['turbo',1.45,1.48,1.15,42,42]]);
export const FEEL_SPEC_G12 = {
  genreId:'G12', slug:'sunset_circuit_kart_3d', era:1, isCalmHarmony:false, coopMode:'multi_avatar',
  signatureTwist:'3-Tier Drift Spark & Slipstream', stageLen:96, maxSpeed:9.2,
  vector:{accelMs:156.663,decelMs:64.188,coyoteMs:94.604,inputBufferMs:133.39,jumpCutMultiplier:2.246,apexGravityScale:0.45,apexVyThreshold:2.735,hitStopMs:14.211,squashStretchAmp:0.215,cameraLeadSec:0.279,cameraDampHz:11.434,breadcrumbMagnetRadius:1.973,mercyAssistScale:1.34,comboPitchStep:1.807},
  crestStars:{ goal:'Finish 3-Lap Sunset Circuit', combo:'Chain 3 Gold Drift Boosts', relic:'Find Cliffside Shortcut Star' },
  couchDropIn:{ seats:'2-4', mode:'multi_avatar', joinPrompt:'Press South/A for Instant Rubber-Band Split-Kart' },
  simulateTick(s, inp = {}, ctrl = null, dt = 1 / 60) {
    const h = Number.isFinite(dt) && dt > 0 ? dt : 1 / 60, sr = inp.persona === '10yo_speedrunner', ms = inp.persona === '4yo_masher';
    s.time = (s.time || 0) + h; s.score ||= 0; s.twistScore ||= 0; s.driftCharge ||= 0; s.driftTier ||= 0; s.driftTierName ||= 'none'; s.goldChain ||= 0;
    s.boostTimer = Math.max(0, (s.boostTimer || 0) - h); s.boostMul = s.boostTimer > 0 ? (s.boostMul || 1) : 1;
    const cs = ctrl?.getSeats ? ctrl.getSeats().filter((x) => x?.active).length : 0;
    const ex = Math.min(3, Math.max(cs, Number.isFinite(inp.activeSeats) ? Math.max(0, inp.activeSeats - 1) : 0));
    const sb = ex > 0 ? +(1 + ex * 0.08).toFixed(2) : 1; s.activeCoopSeats = ex; s.seatBonus = sb;
    const slip = Boolean(sr && (inp.slipstream ?? inp.behindGhost ?? ((s.time % 6) >= 1.2 && (s.time % 6) <= 3.6)) && !inp.offTrack);
    const sMul = slip ? 1.22 : 1, sCmb = slip ? 1.5 : 1; s.slipstreamActive = slip; s.slipstreamTimer = slip ? (s.slipstreamTimer || 0) + h : 0;
    const pop = (t, pts) => {
      ctrl?.triggerImpact?.(t[5]); const ch = ctrl?.triggerComboEvent?.(s.time); if (ch) s.lastChimeHz = ch.freqHz;
      const p = Math.round(pts * sCmb * sb); s.twistScore += p; s.score += p;
    };
    if (inp.act || inp.drift) {
      s.driftCharge += h;
      const nt = s.driftCharge >= 1.45 ? 3 : s.driftCharge >= 0.95 ? 2 : s.driftCharge >= 0.45 ? 1 : 0;
      if (nt > s.driftTier) { s.driftTier = nt; s.driftTierName = T[nt][0]; pop(T[nt], nt * (sr ? 8 : 5)); }
      else { const p = Math.round((sr ? 2 : 1) * sb); s.twistScore += p; s.score += p; }
    } else if (s.driftTier > 0) {
      const t = T[s.driftTier]; s.boostMul = t[2]; s.boostTimer = t[3];
      s.goldChain = s.driftTier >= 2 ? s.goldChain + 1 : 0; pop(t, t[4] * (sr ? 1.25 : 1));
      s.driftCharge = 0; s.driftTier = 0; s.driftTierName = 'none';
    } else s.driftCharge = 0;
    const off = inp.offTrack ? (ms ? 0.82 : 0.74) : 1; s.offTrackRetention = off;
    const tgt = this.maxSpeed * s.boostMul * sMul * off * sb, pv = Number.isFinite(s.speed) ? s.speed : this.maxSpeed * 0.65;
    s.speed = pv + (tgt - pv) * (1 - Math.exp((-h * 1000) / Math.max(16, tgt >= pv ? this.vector.accelMs : this.vector.decelMs)));
    s.distance = (s.distance || 0) + s.speed * h;
    if (inp.shortcutRelic) ctrl?.awardHiddenRelic?.();
    if (s.distance >= this.stageLen * 3) ctrl?.recordCheckpointClear?.();
    return { driftTier:s.driftTier, driftTierName:s.driftTierName, boostMul:s.boostMul, slipstreamActive:slip, offTrackRetention:off, seatBonus:sb, speed:s.speed };
  }
};
