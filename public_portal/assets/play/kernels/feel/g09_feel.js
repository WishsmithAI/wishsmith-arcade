// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
export const FEEL_SPEC_G09={
  genreId:'G09',slug:'starfall_horde_survivor_3d',era:3,isCalmHarmony:false,coopMode:'multi_avatar',
  signatureTwist:'Barricade Pulse & Shard Vacuum',stageLen:96,maxSpeed:9.6,
  vector:{accelMs:125.346,decelMs:63.884,coyoteMs:95.227,inputBufferMs:129.375,jumpCutMultiplier:2.789,apexGravityScale:0.665,apexVyThreshold:2.087,hitStopMs:38.506,squashStretchAmp:0.134,cameraLeadSec:0.287,cameraDampHz:7.515,breadcrumbMagnetRadius:2.29,mercyAssistScale:1.424,comboPitchStep:1.577},
  crestStars:{goal:'Survive Starfall Clockwork Wave',combo:'Trigger 4 Shard-Magnet Vacuum Sweeps',relic:'Knock Back 10 Clockwork Golems in 1 Pulse'},
  couchDropIn:{seats:'2-4',mode:'multi_avatar',joinPrompt:'Press South/A for 2-4P Barricade & Nova Squadmate'},
  simulateTick(st,inp={},ctrl=null,dt=1/60){
    const s=dt>0&&dt<=.05?dt:1/60,M=Math,v=this.vector,spd=inp.persona==='10yo_speedrunner',mash=inp.persona==='4yo_masher';
    st.score||=0;st.twistScore||=0;
    const g=st.g09||(st.g09={
      t:0,wave:1,wSec:0,sp:0,golems:4,hp:100,pCd:0,vCd:0,sCd:0,cWin:0,chain:0,
      repairs:0,pulses:0,knockbacks:0,maxPush:0,shards:2,collected:0,
      sweeps:0,sweepArc:0,sweepMul:1,squad:0,synergies:0,mercy:0,goal:false,combo:false,relic:false
    });
    const add=p=>{st.twistScore+=p;st.score+=p;};
    g.t+=s;g.wSec+=s;g.sp+=s;g.pCd=M.max(0,g.pCd-s);g.vCd=M.max(0,g.vCd-s);g.sCd=M.max(0,g.sCd-s);
    g.cWin=M.max(0,g.cWin-s);g.sweepArc=M.max(0,+(g.sweepArc-s*2.2).toFixed(3));
    if(!g.cWin)g.chain=0;
    const sc=(ctrl?.getSeats?.()||[]).filter(x=>x?.active).length;
    g.squad=M.min(3,sc||(inp.seat2Act||inp.coopAssist||(inp.activeSeats||1)>1?M.max(1,(inp.activeSeats||2)-1):0));
    if(g.sp>=.45){g.sp-=.45;g.golems=M.min(16,g.golems+1+(g.wSec>6?1:0));}
    const wv=M.hypot(inp.mx||inp.moveX||0,inp.mz||inp.moveY||0)>.25||!!inp.jump;
    if(g.golems>7&&!wv&&g.pCd>0){
      if(mash){g.mercy++;g.golems=M.max(2,g.golems-2);st.score+=2;}
      else g.hp=M.max(0,g.hp-s*16);
    }
    if(g.hp<=0){g.hp=50;g.chain=0;g.golems=M.max(3,g.golems-5);ctrl?.recordFailure?.();}
    if(inp.act&&!g.pCd){
      g.pCd=spd?.24:.3;g.pulses++;g.repairs++;g.hp=M.min(100,g.hp+16+g.squad*8);
      const pushed=M.min(g.golems,5+g.squad*2+(spd?3:1)+(g.golems>=10?4:0));
      g.golems-=pushed;g.knockbacks+=pushed;g.maxPush=M.max(g.maxPush,pushed);
      g.shards+=pushed*2+2;g.chain=g.cWin?M.min(8,g.chain+1):1;g.cWin=1.6;
      ctrl?.triggerImpact?.(v.hitStopMs);ctrl?.triggerComboEvent?.(g.t);
      add(M.round((10+pushed*2+g.squad*4)*(spd?1.5:1)));
      if(!g.relic&&g.maxPush>=10){g.relic=true;ctrl?.awardHiddenRelic?.();}
    }
    if((g.shards>=(spd?4:6)||(inp.vacuum&&g.shards>=3))&&!g.vCd){
      const pull=M.min(g.shards,M.round(v.breadcrumbMagnetRadius*3)+g.squad*2);
      g.shards-=pull;g.collected+=pull;g.sweeps++;g.vCd=.55;g.sweepArc=1;
      g.sweepMul=spd?2.1:(g.cWin&&g.chain>=2?1.4:1);
      ctrl?.triggerComboEvent?.(g.t);add(M.round((8+pull*2)*g.sweepMul));
      if(g.sweeps>=4)g.combo=true;
    }
    if(g.squad>0&&!g.sCd){
      g.sCd=.52;g.synergies+=g.squad;g.hp=M.min(100,g.hp+g.squad*6);
      const sq=M.min(g.golems,g.squad*2);g.golems-=sq;g.knockbacks+=sq;g.shards+=g.squad*2+sq;
      ctrl?.triggerImpact?.(26);ctrl?.triggerComboEvent?.(g.t);add(g.squad*9+sq*2);
    }
    if(!g.goal&&(g.wSec>=12||g.pulses>=4||(st.z||0)>=this.stageLen)){g.goal=true;g.wave++;ctrl?.recordCheckpointClear?.();}
    return g;
  }
};
