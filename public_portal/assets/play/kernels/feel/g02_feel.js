// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
export const FEEL_SPEC_G02={
  genreId:'G02',slug:'sunmeadow_cozy_village_3d',era:3,isCalmHarmony:false,coopMode:'costar_spark',
  signatureTwist:'Watering Wave & Harvest Chime',stageLen:96,maxSpeed:8.8,
  vector:{accelMs:104.199,decelMs:58.147,coyoteMs:117.873,inputBufferMs:131.959,jumpCutMultiplier:2.135,apexGravityScale:0.569,apexVyThreshold:2.159,hitStopMs:34.485,squashStretchAmp:0.051,cameraLeadSec:0.289,cameraDampHz:7.239,breadcrumbMagnetRadius:1.819,mercyAssistScale:1.402,comboPitchStep:1.243},
  crestStars:{goal:'Complete Golden-Hour Harvest',combo:'Chain 5 Clockwork Conveyor Harvests',relic:'Water Hidden Windmill Sun-Bloom'},
  couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Garden Watering Wisp'},
  simulateTick(s,inp={},ctrl=null,dt=1/60){
    const step=dt>0&&dt<=0.05?dt:1/60,spd=inp.persona==='10yo_speedrunner',M=Math;
    s.tick=(s.tick||0)+1;s.time=(s.time||0)+step;s.score=+s.score||0;s.twistScore=+s.twistScore||0;
    const f=s.g02||(s.g02={
      t:0,cur:0,wCd:0,bCd:0,bWin:0,wpCd:0,waves:0,hydrated:0,bQ:0,chain:0,bestChain:0,
      harvested:0,wisps:0,wAssists:0,goal:false,relic:false,
      plots:Array.from({length:9},(_,i)=>({h:i%3?0.2:0.5,g:i%2?0.25:0.45}))
    });
    f.t+=step;f.wCd=M.max(0,f.wCd-step);f.bCd=M.max(0,f.bCd-step);f.bWin=M.max(0,f.bWin-step);f.wpCd=M.max(0,f.wpCd-step);
    if(f.bWin<=0)f.chain=0;
    if((inp.act||inp.water)&&f.wCd<=0){
      const base=M.floor(M.abs((+s.x||0)*0.5+(+s.z||0)*0.25+f.cur))%9;
      for(let d=-1;d<=1;d++){
        const p=f.plots[(base+d+9)%9];p.h=1;p.g=cl(p.g+(spd?0.62:0.52),0,1);
      }
      f.waves++;f.hydrated+=3;f.cur=(base+3)%9;f.wCd=0.24;
      const pts=(spd?14:8)+6;s.twistScore+=pts;s.score+=pts;
      s.lastImpactMs=ctrl?.triggerImpact?.(26)?.frozenMs??26;
      if(!f.relic&&(inp.windmill||(+s.x||0)>=6||(+s.z||0)>=36||f.waves>=4)){
        f.relic=true;s.twistScore+=35;s.score+=35;ctrl?.awardHiddenRelic?.();
      }
    }
    for(let i=0;i<9;i++){
      const p=f.plots[i];
      if(p.h>0.05){p.g=cl(p.g+step*(0.42+0.58*p.h),0,1);p.h=M.max(0,p.h-step*0.08);}
      if(p.g>=1){p.g=0;p.h=0.25;f.bQ++;}
    }
    if(f.bQ>0&&f.bCd<=0){
      f.bQ--;f.harvested++;f.chain++;f.bWin=1.65;f.bCd=0.2;
      if(f.chain>f.bestChain)f.bestChain=f.chain;
      const ch=ctrl?.triggerComboEvent?.(f.t);
      s.combo=ch?.combo??f.chain;s.lastChimeHz=ch?.freqHz??369.99;
      const pts=M.round((spd?16:9)*(1+M.min(f.chain,8)*0.25));
      s.twistScore+=pts;s.score+=pts;
      const ms=f.chain>=5?34:22;s.lastImpactMs=ctrl?.triggerImpact?.(ms)?.frozenMs??ms;
    }
    const ss=(ctrl?.getSeats?.()||[]).filter(u=>u?.active);
    const aw=ss.length||cl(+(inp.coopSeats||inp.seat2Active||((inp.activeSeats||1)>1?inp.activeSeats-1:0)),0,3);
    f.wisps=aw;s.activeWisps=aw;
    if(aw>0&&f.wpCd<=0){
      const w=cl(aw,1,3);
      for(let k=0;k<w;k++){
        const p=f.plots[(f.wAssists+k)%9];p.h=1;p.g=cl(p.g+0.55,0,1);
        if(p.g>=1){p.g=0;p.h=0.25;f.bQ++;}
      }
      f.wAssists+=w;f.wpCd=0.38;const pts=w*7;s.twistScore+=pts;s.score+=pts;
      if(f.wAssists%2===0)s.lastChimeHz=ctrl?.triggerComboEvent?.(f.t)?.freqHz??s.lastChimeHz;
    }
    if(!f.goal&&(f.harvested>=12||(+s.z||0)>=96)){f.goal=true;ctrl?.recordCheckpointClear?.();}
    return f;
  }
};
