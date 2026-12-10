// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
export const FEEL_SPEC_G08 = {
  genreId: 'G08',
  slug: 'ember_crypt_lockkey_3d',
  era: 1,
  isCalmHarmony: false,
  coopMode: 'multi_avatar',
  signatureTwist: 'Shield-Bash Domino & Shared Key',
  stageLen: 96,
  maxSpeed: 9.2,
  vector:{accelMs:135.78,decelMs:64.513,coyoteMs:122.476,inputBufferMs:120.783,jumpCutMultiplier:2.419,apexGravityScale:0.66,apexVyThreshold:1.757,hitStopMs:38.812,squashStretchAmp:0.203,cameraLeadSec:0.294,cameraDampHz:6.568,breadcrumbMagnetRadius:2.763,mercyAssistScale:1.19,comboPitchStep:1.236},
  crestStars: {
    goal: 'Unlock Ember Vault Gate',
    combo: 'Trigger 3 Shield-Bash Dominoes',
    relic: 'Open Hidden Torch Alcove Chest'
  },
  couchDropIn: {
    seats: '2-4',
    mode: 'multi_avatar',
    joinPrompt: 'Press South/A for Co-Op Knight + Shared-Key Chest Bursts'
  },
  simulateTick(state, inp = {}, ctrl = null, dt = 1 / 60) {
    const s = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.05) : 1 / 60;
    state.score = Number(state.score) || 0; state.twistScore = Number(state.twistScore) || 0;
    const g = state.g08 || (state.g08 = {
      t: 0, cyc: 0, ringPhase: 'idle', telegraphWarnSec: 0.55, cd: 0, dominoChain: 0, dWin: 0,
      dominoTotal: 0, sharedKeys: 0, chestsOpened: 0, coopChestBursts: 0,
      telegraphsCleared: 0, mercySaves: 0, hazardHits: 0, done: false, vaultOpen: false, alcoveOpen: false
    });
    g.t += s; g.cd = Math.max(0, g.cd - s); g.dWin = Math.max(0, g.dWin - s);
    if (g.dWin <= 0) g.dominoChain = 0;
    g.cyc = (g.cyc + s) % 2.4;
    if (g.cyc < 1.6) { g.ringPhase = 'idle'; g.done = false; }
    else if (g.cyc < 2.15) g.ringPhase = 'telegraph';
    else {
      g.ringPhase = 'pulse';
      if (!g.done) {
        g.done = true;
        const ok = inp.jump || inp.act || (state.y || 0) > 0.22 || Math.abs(inp.mx || inp.moveX || 0) > 0.35;
        if (ok) { const dp = inp.persona === '10yo_speedrunner' ? 8 : 5; g.telegraphsCleared++; state.twistScore += dp; state.score += dp; }
        else if (inp.persona === '4yo_masher') { g.mercySaves++; g.telegraphsCleared++; state.score += 2; }
        else { g.hazardHits++; g.dominoChain = 0; ctrl?.recordFailure?.(); }
      }
    }
    if (inp.act && g.cd <= 0) {
      g.cd = 0.22; g.dominoChain = g.dWin > 0 ? Math.min(6, g.dominoChain + 1) : 1; g.dWin = 1.35; g.dominoTotal++;
      ctrl?.triggerImpact?.(this.vector.hitStopMs); ctrl?.triggerComboEvent?.(g.t);
      const opt = inp.persona === '10yo_speedrunner' || (g.ringPhase === 'telegraph' && g.cyc >= 1.93);
      const pts = (8 + Math.min(g.dominoChain, 4) * 3) * (opt ? 2 : 1);
      state.twistScore += pts; state.score += pts;
      if (g.dominoTotal % 2 === 0 || g.dominoChain >= 3) g.sharedKeys++;
    }
    let coop = (ctrl?.getSeats?.() || []).filter((x) => x?.active).length;
    if (!coop && (inp.coopAssist || inp.seat2Act || (inp.activeSeats || 1) > 1)) coop = Math.max(1, Math.min(3, (inp.activeSeats || 2) - 1));
    if (g.sharedKeys >= 2) {
      g.sharedKeys -= 2; g.chestsOpened++;
      const pts = 16 + (coop > 0 ? 14 * coop : 0);
      if (coop > 0) { g.coopChestBursts++; ctrl?.triggerComboEvent?.(g.t); }
      state.twistScore += pts; state.score += pts;
      if (!g.alcoveOpen && g.chestsOpened >= 2) { g.alcoveOpen = true; ctrl?.awardHiddenRelic?.(); }
      if (!g.vaultOpen && (g.dominoTotal >= 3 || (state.z || 0) >= this.stageLen)) { g.vaultOpen = true; ctrl?.recordCheckpointClear?.(); }
    }
    return g;
  }
};
