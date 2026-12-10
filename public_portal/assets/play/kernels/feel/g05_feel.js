// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
export const FEEL_SPEC_G05={
  genreId:'G05',slug:'starling_sanctuary_pets_3d',era:2,isCalmHarmony:false,coopMode:'costar_spark',
  signatureTwist:'Pet Follow-Train & Trampoline',stageLen:96,maxSpeed:9.2,
  vector:{accelMs:183.54,decelMs:63.866,coyoteMs:130.647,inputBufferMs:134.598,jumpCutMultiplier:2.2,apexGravityScale:0.67,apexVyThreshold:2.259,hitStopMs:46.145,squashStretchAmp:0.169,cameraLeadSec:0.328,cameraDampHz:7.212,breadcrumbMagnetRadius:3.002,mercyAssistScale:1.253,comboPitchStep:1.824},
  crestStars:{goal:'Befriend 4 Isle Starlings',combo:'Trigger 5-Pet Happiness Musical Cascade',relic:'Discover Secret Tidepool Starling'},
  couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Treat-Toss Companion'},
  simulateTick(s,inp={},ctrl=null,dt=1/60){
    const d=dt>0&&dt<=0.05?dt:1/60,M=Math,spd=inp.persona==='10yo_speedrunner',mash=inp.persona==='4yo_masher',v=this.vector;
    const pts=p=>{s.twistScore+=p;s.score+=p;},hap=h=>{s.visitorHappiness=cl(s.visitorHappiness+h,0,100);};
    const chime=f=>{const c=ctrl?.triggerComboEvent?.(s.time);s.lastChimeHz=c?.freqHz??f;s.combo=c?.combo??((s.combo||0)+1);};
    const grow=()=>{const n=cl(1+M.floor(s.treats/2),1,6);if(n>s.trainLen){s.trainLen=n;s.starlingsBefriended=M.max(s.starlingsBefriended,n-1);s.chirps+=n;}else s.chirps++;};
    s.tick=(s.tick||0)+1;s.time=(s.time||0)+d;s.score||=0;s.twistScore||=0;s.treats||=0;
    s.trainLen=cl(s.trainLen||1,1,6);s.chirps||=0;s.trampolineBounces||=0;s.musicalCascades||=0;
    s.costarTreatsTossed||=0;s.starlingsBefriended||=0;s.visitorHappiness=cl(s.visitorHappiness||0,0,100);
    s.tCd=M.max(0,(s.tCd||0)-d);s.bCd=M.max(0,(s.bCd||0)-d);s.cCd=M.max(0,(s.cCd||0)-d);s.mCd=M.max(0,(s.mCd||0)-d);
    s.petHopPhase=((s.petHopPhase||0)+d*(3.8+s.trainLen*0.45))%(M.PI*2);
    s.squashY=1+((s.squashY||1)-1)*M.max(0,1-d*11);s.stretchX=1/M.max(0.65,s.squashY);
    const mv=inp.act||inp.jump||M.abs(inp.mx||inp.moveX||0)>0.2||M.abs(inp.mz||0)>0.2||M.hypot(s.vx||0,s.vz||0)>1.5;
    if((inp.treat||inp.act||(mv&&M.sin(s.time*4.2+(s.z||0)*0.3)>(mash?0.45:0.62)))&&s.tCd<=0){s.treats+=spd?2:1;s.tCd=spd?0.2:0.28;grow();pts((spd?10:6)+s.trainLen*2);hap(10+s.trainLen*2);}
    const seats=(ctrl?.getSeats?.()||[]).reduce((n,t)=>n+(t?.active?1:0),0)||(inp.costarToss?1:cl(+(inp.coopSeats||inp.seat2Active||0),0,3));
    s.costarSeats=seats;
    if(seats>0&&s.cCd<=0){const t=cl(seats,1,3);s.costarTreatsTossed+=t;s.treats+=t;s.cCd=0.4;grow();pts(t*(7+s.trainLen));hap(t*14);}
    if((inp.trampoline||inp.jump||(inp.act&&s.tick%4===0))&&s.bCd<=0){
      s.trampolineBounces++;s.bCd=spd?0.24:0.34;s.squashY=1+v.squashStretchAmp*(1+s.trainLen*0.12);s.stretchX=1/s.squashY;
      s.bounceArcVy=+(7.6+s.trainLen*0.55).toFixed(2);s.lastImpactMs=ctrl?.triggerImpact?.(v.hitStopMs)?.frozenMs??v.hitStopMs;
      chime(+(392*(1+s.trainLen*0.08)).toFixed(2));pts((spd?16:9)+s.trainLen*4);hap(16+s.trainLen*3);
    }
    if(s.visitorHappiness>=100&&s.mCd<=0){
      s.musicalCascades++;s.mCd=0.5;s.visitorHappiness=seats>0?30:15;pts(M.round((18+s.trainLen*6)*(1+seats*0.5)*(spd?1.25:1)));
      chime(s.lastChimeHz??523.25);if(s.trainLen>=5)s.fivePetCascade=true;
    }
    if(!s.goalCleared&&s.starlingsBefriended>=4){s.goalCleared=true;ctrl?.recordCheckpointClear?.();}
    if(!s.relicEarned&&(inp.tidepool||(s.trampolineBounces>=3&&s.trainLen>=4))){s.relicEarned=true;ctrl?.awardHiddenRelic?.();}
    return s;
  }
};
