// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const LYD=[261.63,293.66,329.63,369.99,392,440,493.88,523.25];
const AAC=[['look','mira'],['water','agua'],['play','juega'],['soft','suave'],['fox','zorro'],['light','luz'],['listen','escucha'],['calm','calma']];
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
export const FEEL_SPEC_G20={
genreId:'G20',slug:'calm_aac_discovery_island',era:4,isCalmHarmony:true,coopMode:'costar_spark',
signatureTwist:'Calm Oak-Marimba, Lantern Fox Joint-Attention & Co-Star Firefly Brush',
stageLen:96,maxSpeed:8.8,
crestStars:{goal:'Explore Sunlit Tidepool & Waterwheel',combo:'Compose 4-Note Oak-Marimba Harmony',relic:'Share Joint-Attention Smile with Lantern Fox'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Gentle Firefly Brush'},
vector:{accelMs:101.199,decelMs:65.592,coyoteMs:129.678,inputBufferMs:118.7,jumpCutMultiplier:1.709,apexGravityScale:0.63,apexVyThreshold:1.829,hitStopMs:0,squashStretchAmp:0.08,cameraLeadSec:0.28,cameraDampHz:6.2,breadcrumbMagnetRadius:2.545,mercyAssistScale:1.418,comboPitchStep:1.442},
simulateTick(s,inp,c=null,dt=1/60){
const i=inp||{},d=dt>0&&dt<=0.05?dt:1/60,{min,max,floor,hypot,sin}=Math,spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
const act=!!(i.act||i.action||i.south||i.marimba||i.tap),aac=!!(i.aac||i.aacWord||i.speak||i.east),add=(n)=>{s.twistScore+=n;s.score+=n;};
s.t=(s.t||0)+d;s.score||=0;s.twistScore||=0;s.lufsFloor=-23;s.hitStopMs=0;s.screenShake=0;s.rumble=0;s.failCount=0;
s.exploreDist||=0;s.waterwheelPhase||=0;s.waterwheelTurns||=0;s.tidepoolRipples||=0;
s.marimbaNotes||=0;s.harmonyChain||=0;s.aacWordsSpoken||=0;s.foxGazeLock||=0;s.fireflyTrails||=0;
s.nG=max(0,(s.nG||0)-d);s.aG=max(0,(s.aG||0)-d);s.bG=max(0,(s.bG||0)-d);
const mv=min(1,hypot(cl(i.mx??0,-1,1),cl(i.mz??0,-1,1))),pq=floor(s.waterwheelPhase*4);
s.waterwheelPhase+=(0.55+mv*1.15+(act?0.35:0))*d*0.45;s.waterwheelTurns=floor(s.waterwheelPhase);s.exploreDist+=(mv*5.8+0.65)*d;
const wr=floor(s.waterwheelPhase*4)>pq;if(wr)s.tidepoolRipples++;
if((act||wr)&&s.nG<=0){s.nG=act?0.22:0.48;const ev=c?.triggerComboEvent?.(s.t);s.marimbaNotes++;s.harmonyChain=ev?.combo??min(8,s.harmonyChain+1);s.lastNoteHz=ev?.freqHz??LYD[(s.marimbaNotes-1)%8];s.lufsFloor=min(-23,ev?.lufsFloor??-23);if(act)s.tidepoolRipples++;add(spd?12:kid?9:8);if(s.harmonyChain>=4||s.marimbaNotes>=4)s.harmonyStar=true;}
const gt=(act||aac||mv>0.12||i.foxSmile)?1:0.35;s.foxGazeLock=+cl(s.foxGazeLock+(gt-s.foxGazeLock)*min(1,d*(kid?3.2:2.4)),0,1).toFixed(3);
if((aac||(act&&s.foxGazeLock>=0.45))&&s.aG<=0){s.aG=0.34;const p=AAC[s.aacWordsSpoken%8];s.aacWordsSpoken++;s.aacLang=i.lang==='es'?'es':'en';s.lastAacPair={en:p[0],es:p[1]};add(spd?10:7);}
if(!s.foxSmileShared&&((s.foxGazeLock>=0.82&&s.aacWordsSpoken>=2)||i.foxSmile)){s.foxSmileShared=true;add(16);c?.awardHiddenRelic?.();}
let co=0;for(const st of(c?.getSeats?.()||[]))if(st?.active)co++;
if(!co&&(i.costarActive||i.seat2||(i.activeSeats||1)>1))co=cl((i.activeSeats||2)-1,1,3);
s.costarSeats=co;s.fireflyBrushActive=co>0;s.glowIntensity=+(co>0?0.55+0.2*sin(s.t*2.4):0.25).toFixed(3);
if(co>0&&s.bG<=0){s.bG=0.55;s.fireflyTrails+=co;const ev=c?.triggerComboEvent?.(s.t);s.lastFireflyHz=ev?.freqHz??LYD[s.fireflyTrails%8];s.lufsFloor=min(-23,ev?.lufsFloor??-23);const b=5*co;s.fireflyHarmonyBonus=(s.fireflyHarmonyBonus||0)+b;add(b);}
if(!s.gardenExplored&&(s.exploreDist>=24||s.waterwheelTurns>=2||s.tidepoolRipples>=4||i.tidepoolVisited)){s.gardenExplored=true;c?.recordCheckpointClear?.();}
return s;
}};
