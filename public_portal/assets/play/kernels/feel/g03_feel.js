// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
export const FEEL_SPEC_G03 = {
  genreId:'G03', slug:'prism_arena_blaster_3d', era:1, isCalmHarmony:false, coopMode:'costar_spark',
  signatureTwist:'Graze Shield & Prism Homing', stageLen:96, maxSpeed:9.6,
  vector:{accelMs:106.942,decelMs:57.008,coyoteMs:114.379,inputBufferMs:121.833,jumpCutMultiplier:2.417,apexGravityScale:0.565,apexVyThreshold:1.748,hitStopMs:38.405,squashStretchAmp:0.165,cameraLeadSec:0.18,cameraDampHz:8.375,breadcrumbMagnetRadius:2.086,mercyAssistScale:1.32,comboPitchStep:1.499},
  crestStars:{ goal:'Clear Prism Vault Sector', combo:'Fire 3 Full-Charge Homing Arcs', relic:'Graze 5 Beams Without Damage' },
  couchDropIn:{ seats:'2-4', mode:'costar_spark', joinPrompt:'Press South/A for Co-Star Wingman Turret' },
  simulateTick(s, inp={}, ctrl=null, dt=1/60) {
    const step=dt>0&&dt<=0.05?dt:1/60, spd=inp.persona==='10yo_speedrunner', M=Math;
    s.tick=(s.tick||0)+1; s.time=(s.time||0)+step;
    s.score||=0; s.twistScore||=0; s.grazeCount||=0; s.damageTaken||=0;
    s.homingLocks||=0; s.homingArcsFired||=0; s.wingmanBolts||=0;
    s.grazeCharge=cl(s.grazeCharge||0,0,100);
    s.grazeCd=M.max(0,(s.grazeCd||0)-step); s.arcCd=M.max(0,(s.arcCd||0)-step); s.wingCd=M.max(0,(s.wingCd||0)-step);
    s.shieldActive=Boolean(s.shieldActive||s.grazeCharge>=100);
    if (inp.hit||inp.damaged) {
      if (s.shieldActive) { s.shieldActive=false; s.grazeCharge=25; s.lastImpactMs=ctrl?.triggerImpact?.(36)?.frozenMs??36; }
      else { s.damageTaken++; s.grazeCount=0; s.grazeCharge=M.max(0,s.grazeCharge-35); }
    }
    const mv=inp.graze||inp.dodge||inp.act||M.abs(inp.mx||0)>0.25||M.abs(inp.mz||0)>0.25||M.hypot(s.vx||0,s.vz||0)>2.2;
    if ((inp.graze||(mv&&M.abs(M.sin(s.time*3.1+(s.x||0)*0.45))<(spd?0.32:0.24)))&&s.grazeCd<=0) {
      const p=spd?14:8; s.grazeCharge=cl(s.grazeCharge+(spd?24:16),0,100);
      s.grazeCount++; s.grazeCd=0.28; s.twistScore+=p; s.score+=p;
      if (s.grazeCharge>=100) s.shieldActive=true;
      if (s.grazeCount>=5&&!s.damageTaken&&!s.relicEarned) { s.relicEarned=true; ctrl?.awardHiddenRelic?.(); }
    }
    if (inp.act||inp.lock||s.grazeCharge>=25) s.homingLocks=M.max(s.homingLocks,cl(1+M.floor(s.grazeCharge/25),1,4));
    if (inp.act&&s.arcCd<=0) {
      const b=cl(s.homingLocks||1,1,4), full=s.grazeCharge>=75||b>=4, p=(spd?16:9)*b+(full?20:0), ms=full?44:26;
      s.twistScore+=p; s.score+=p; s.lastImpactMs=ctrl?.triggerImpact?.(ms)?.frozenMs??ms;
      const ch=ctrl?.triggerComboEvent?.(s.time); s.lastChimeHz=ch?.freqHz??369.99; s.combo=ch?.combo??((s.combo||0)+1);
      if (full) { s.homingArcsFired++; s.grazeCharge=M.max(0,s.grazeCharge-60); s.shieldActive=s.grazeCharge>=100; s.arcCd=0.32; }
      else s.arcCd=0.16;
      s.homingLocks=0;
    }
    const wm=(ctrl?.getSeats?.()||[]).reduce((n,t)=>n+(t?.active?1:0),0)||+(inp.coopSeats||inp.seat2Active||0);
    s.activeWingmen=wm;
    if (wm>0&&s.wingCd<=0) {
      const b=cl(wm,1,3), p=b*6;
      s.wingmanBolts+=b; s.twistScore+=p; s.score+=p; s.grazeCharge=cl(s.grazeCharge+b*4,0,100); s.wingCd=0.45;
      if (s.wingmanBolts%3===0) s.lastChimeHz=ctrl?.triggerComboEvent?.(s.time)?.freqHz??s.lastChimeHz;
    }
    return s;
  }
};
