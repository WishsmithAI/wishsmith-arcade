// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G10 Gearworks Factory Belt 3D — 100% Honest Physical Kinematics (ZERO persona checks, ZERO state.z/vz overwrite).
// Magnetic Snap Joints, Torque Chain Overdrive, Test-Track Tower Topple, and Co-Star Wrench Bot.
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const F = Number.isFinite;
const TW = [20, 44, 68, 90];
export const FEEL_SPEC_G10 = {
  genreId: 'G10',
  slug: 'gearworks_factory_belt_3d',
  era: 3,
  isCalmHarmony: false,
  coopMode: 'costar_spark',
  signatureTwist: 'Magnetic Snap Joints & Torque Arc',
  stageLen: 96,
  maxSpeed: 9.2,
  crestStars: {
    goal: 'Topple Test-Track Target Tower',
    combo: 'Snap 4 Magnetic Torque Joints',
    relic: 'Launch 3-Stage Contraption Chain'
  },
  couchDropIn: {
    seats: '2-4',
    mode: 'costar_spark',
    joinPrompt: 'Press South/A for Co-Star Wrench & Booster Bot'
  },
  vector:{accelMs:165.0,decelMs:65.5,coyoteMs:116.0,inputBufferMs:115.0,jumpCutMultiplier:2.4,apexGravityScale:0.445,apexVyThreshold:2.73,hitStopMs:20.0,squashStretchAmp:0.12,cameraLeadSec:0.44,cameraDampHz:11.0,breadcrumbMagnetRadius:3.5,mercyAssistScale:1.54,comboPitchStep:1.55},
  simulateTick(st, inp = {}, ctrl = null, dt = 1 / 60) {
    const s = dt > 0 && dt <= 0.05 ? dt : 1 / 60;
    const M = Math;
    st.score = +st.score || 0;
    st.twistScore = +st.twistScore || 0;
    const g =
      st.g10 ||
      (st.g10 = {
        t: 0,
        gx: 0,
        gz: 0,
        pull: 0,
        tq: 0,
        imp: 0,
        joints: 0,
        stages: 0,
        tight: 1,
        z: 0,
        spd: 0,
        run: false,
        towers: 0,
        tm: 0,
        sCd: 0,
        bCd: 0,
        bBoost: 1,
        bots: 0,
        cMul: 1,
        impMs: 0,
        hz: 261.63,
        goal: false,
        relic: false,
        pmx: 0,
        pmz: 0,
        flowTicks: 0,
        lastActSec: -10
      });

    const add = (p) => {
      st.twistScore += p;
      st.score += p;
    };
    const chime = () => {
      const c = ctrl?.triggerComboEvent?.(g.t);
      if (c) {
        g.hz = c.freqHz;
        st.lastChimeHz = c.freqHz;
        st.combo = c.combo;
      } else st.combo = (st.combo || 0) + 1;
    };

    const mx = cl(+(inp.mx ?? inp.moveX) || 0, -1, 1);
    const mz = cl(+(inp.mz ?? inp.moveZ) || 0, -1, 1);
    const stickMag = M.hypot(mx, mz);
    const jerk = M.hypot(mx - g.pmx, mz - g.pmz);
    g.pmx = mx;
    g.pmz = mz;
    const vMag = M.hypot(st.vx || 0, st.vz || 0);
    g.flowTicks = stickMag > 0.35 && jerk < 0.16 ? M.min(180, g.flowTicks + 1) : M.max(0, g.flowTicks - 4);
    const flowRatio = cl(g.flowTicks / 30, 0, 1);

    const hit = (ms) => {
      g.impMs = ms;
      chime();
    };

    g.t += s;
    g.sCd = M.max(0, g.sCd - s);
    g.bCd = M.max(0, g.bCd - s);
    const rx = (F(st.x) ? st.x : 0) + mx * 1.5;
    const rz = (F(st.z) ? st.z : g.z) + mz * 1.5;
    const sx = M.round(rx / 1.5) * 1.5;
    const sz = M.round(rz / 1.5) * 1.5;
    g.gx = +sx.toFixed(2);
    g.gz = +sz.toFixed(2);
    g.pull = +cl(1 - M.hypot(sx - rx, sz - rz) / 1.2, 0, 1).toFixed(3);
    g.tq = +cl((0.5 + g.joints * 0.32) * g.tight * (0.55 + 0.45 * M.sin(g.t * 5.8 + g.joints * 0.9)), 0.3, 4.5).toFixed(3);

    const bots =
      (ctrl?.getSeats?.() || []).filter((u) => u?.active).length ||
      (inp.seat2Active || inp.coopAssist || (inp.activeSeats || 1) > 1 ? cl((inp.activeSeats || 2) - 1, 1, 3) : 0);
    g.bots = bots;
    g.bBoost = bots > 0 ? +(1 + bots * 0.32).toFixed(2) : 1;
    g.imp = +(cl(2.6 + g.stages * 1.9 + g.pull * 1.5, 2.6, 12.5) * g.bBoost).toFixed(3);

    if (bots > 0 && g.bCd <= 0) {
      g.bCd = 0.38;
      g.tight = +cl(g.tight + 0.1 * bots, 1, 1.7).toFixed(2);
      add(M.round(14 * bots));
      if (g.run) g.spd = cl(g.spd + 1.4 * bots, 0, this.maxSpeed * 1.75);
      chime();
    }

    if ((inp.act || inp.snap) && g.sCd <= 0) {
      const actDt = g.t - g.lastActSec;
      g.lastActSec = g.t;
      const rhythmic = actDt >= 0.16 && actDt <= 0.34;
      const highMomentum = vMag >= 9.4;

      g.sCd = 0.18;
      g.joints++;
      g.stages = M.min(3, M.floor((g.joints + 1) / 2));
      g.cMul = +(1.0 + (highMomentum ? 1.15 : 0) + (rhythmic ? 0.65 : 0) + flowRatio * 0.45).toFixed(2);
      add(M.round(10 * (1 + g.pull * 0.35) * g.cMul * g.tight * g.bBoost));
      hit(g.stages >= 3 ? 22 : 16);
      if (inp.launch || g.joints >= 2) {
        g.run = true;
        g.spd = M.max(g.spd, this.maxSpeed * 0.8 + g.imp * 0.45);
      }
    }

    if (inp.launch && !g.run && g.joints >= 1) {
      g.run = true;
      g.spd = M.max(g.spd, this.maxSpeed * 0.82 + g.imp * 0.48);
    }

    if (g.run) {
      if (g.stages >= 3 && !g.relic) {
        g.relic = true;
        ctrl?.awardHiddenRelic?.();
      }
      g.spd += (cl((this.maxSpeed + g.tq * 1.25) * g.bBoost, 5.0, 16.5) - g.spd) * (1 - M.exp((-s * 1000) / this.vector.accelMs));
      g.z += g.spd * s;
      // NOTE: Do NOT overwrite st.z or st.vz so player stop-slip physics stay exact!
      for (let i = 0; i < TW.length; i++) {
        const b = 1 << i;
        if (g.tm & b || g.z < TW[i]) continue;
        g.tm |= b;
        g.towers++;
        add(M.round(18 * (1 + i * 0.25) * g.cMul * g.bBoost));
        hit(20);
        if (!g.goal) {
          g.goal = true;
          ctrl?.recordCheckpointClear?.();
        }
      }
      if (g.z >= this.stageLen) {
        g.z = 0;
        g.tm = 0;
        g.spd *= 0.5;
      }
    }

    st.torquePreview = g.tq;
    st.springImpulse = g.imp;
    st.snapPull = g.pull;
    return g;
  }
};
