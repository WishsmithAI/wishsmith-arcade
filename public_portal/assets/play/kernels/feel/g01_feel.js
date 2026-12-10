// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
export const FEEL_SPEC_G01 = {
  genreId:'G01', slug:'voxel_frontier_ps2', era:3, isCalmHarmony:false, coopMode:'costar_spark',
  signatureTwist:'Ore Shatter & Grapple Wisp', stageLen:96, maxSpeed:9.6,
  vector:{accelMs:94.591,decelMs:56.958,coyoteMs:126.88,inputBufferMs:129.682,jumpCutMultiplier:2.766,apexGravityScale:0.687,apexVyThreshold:1.737,hitStopMs:12.52,squashStretchAmp:0.204,cameraLeadSec:0.334,cameraDampHz:9.282,breadcrumbMagnetRadius:2.564,mercyAssistScale:1.207,comboPitchStep:1.281},
  crestStars:{ goal:'Awaken Biome Shrine Altar', combo:'Chain 3-Hit Ore Shatter Bursts', relic:'Grapple-Swing to Sky Crystal Vein' },
  couchDropIn:{ seats:'2-4', mode:'costar_spark', joinPrompt:'Press South/A for Co-Star Builder-Wisp Helper' },
  simulateTick(s, inp={}, ctrl=null, dt=1/60) {
    const h=dt>0&&dt<=0.05?dt:1/60, spd=inp.persona==='10yo_speedrunner', M=Math;
    const add=p=>{ s.twistScore+=p; s.score+=p; };
    const hit=ms=>{ s.lastImpactMs=ctrl?.triggerImpact?.(ms)?.frozenMs??ms; };
    const chime=()=>{ const c=ctrl?.triggerComboEvent?.(s.time); s.lastChimeHz=c?.freqHz??s.lastChimeHz??369.99; s.combo=c?.combo??((s.combo||0)+1); };
    s.tick=(s.tick||0)+1; s.time=(s.time||0)+h;
    s.score||=0; s.twistScore||=0; s.oreHits||=0; s.oreShatters||=0; s.oreShards||=0;
    s.shardsGathered||=0; s.helperBlocks||=0; s.swingLaunches||=0; s.momentumMult||=1;
    s.mineCd=M.max(0,(s.mineCd||0)-h); s.grappleCd=M.max(0,(s.grappleCd||0)-h); s.wispCd=M.max(0,(s.wispCd||0)-h);
    s.reachHighlight={ x:M.round((s.x||0)+(inp.mx>=0?1:-1)*1.4), y:M.round((s.y||0)+0.6), active:true, pulse:0.5+0.5*M.sin(s.time*10) };
    if ((inp.act||inp.mine)&&s.mineCd<=0) {
      s.oreHits++; s.mineCd=spd?0.12:0.16;
      if (s.oreHits>=3) { s.oreHits=0; s.oreShatters++; s.oreShards+=3; add(spd?28:16); hit(46); chime(); }
      else { add(spd?9:5); hit(18); }
    }
    const wg=Boolean(inp.grapple||inp.swing||(inp.jump&&inp.act));
    if (wg&&!s.grappleActive&&s.grappleCd<=0) { s.grappleActive=true; s.swingPhase=0; s.swingSpeed=M.max(s.vx||0,6.4); }
    if (s.grappleActive) {
      s.swingPhase=(s.swingPhase||0)+h*(spd?3.8:3.2);
      s.swingSpeed=cl((s.swingSpeed||6.4)+h*(spd?11.5:8.8),6.4,14.2);
      s.vx=s.swingSpeed; s.vy=M.sin(s.swingPhase*M.PI)*7.4;
      const opt=s.swingPhase>=0.55&&s.swingPhase<=0.95;
      if (!wg||s.swingPhase>=0.95) {
        s.grappleActive=false; s.grappleCd=0.28; s.swingLaunches++;
        const m=opt?(spd?2.1:1.45):1.15; s.momentumMult=m;
        s.vx=cl(s.swingSpeed*(m>1.8?1.24:1.1),0,16.5); add(M.round((spd?18:12)*m)); hit(opt?36:22); chime();
        if (opt&&((s.y||0)>=3.6||s.swingLaunches>=2)&&!s.relicEarned) { s.relicEarned=true; ctrl?.awardHiddenRelic?.(); }
      }
    } else if (s.momentumMult>1) s.momentumMult=M.max(1,s.momentumMult-h*0.85);
    const w=(ctrl?.getSeats?.()||[]).reduce((n,t)=>n+(t?.active?1:0),0)||+(inp.coopSeats||inp.seat2Active||0);
    s.activeWisps=w;
    if (w>0&&s.wispCd<=0) {
      const b=cl(w,1,3), g=M.min(s.oreShards,b*2)||b;
      s.helperBlocks+=b; s.oreShards=M.max(0,s.oreShards-g); s.shardsGathered+=g; add(b*7+g*3); s.wispCd=0.42;
      if (s.helperBlocks%3===0) chime();
    }
    if ((s.x||0)>=96&&!s.shrineAwakened) { s.shrineAwakened=true; ctrl?.recordCheckpointClear?.(); }
    return s;
  }
};
