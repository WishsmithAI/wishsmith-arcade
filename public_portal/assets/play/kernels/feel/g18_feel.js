// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
const CLUES=[{id:'c1',y:-0.45,z:0.25,l:'gear_loft'},{id:'c2',y:0,z:0.5,l:'pendulum_arch'},{id:'c3',y:0.48,z:0.72,l:'vault_dial'},{id:'c4',y:-0.22,z:0.9,l:'splat_hidden'}];
export const FEEL_SPEC_G18={
genreId:'G18',slug:'clocktower_stealth_mystery_3d',era:4,isCalmHarmony:false,coopMode:'costar_spark',
signatureTwist:'Splat-Diorama Parallax, Magnifying Pulse & Brass-Gear Lock Tumblers',
stageLen:96,maxSpeed:9.2,
crestStars:{goal:'Solve Clocktower Vault Mystery',combo:'Align 4 Brass-Gear Lock Tumblers',relic:'Spot Hidden Splat-Diorama Clue'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Lantern Owl Clue-Spotter'},
vector:{accelMs:75.163,decelMs:65.798,coyoteMs:119.77,inputBufferMs:131.374,jumpCutMultiplier:2.477,apexGravityScale:0.476,apexVyThreshold:2.61,hitStopMs:27.489,squashStretchAmp:0.093,cameraLeadSec:0.295,cameraDampHz:8.903,breadcrumbMagnetRadius:3.467,mercyAssistScale:1.197,comboPitchStep:1.48},
simulateTick(s,i={},c=null,dt=1/60){
const d=dt>0&&dt<=0.05?dt:1/60,{min,max,abs,sin,round}=Math,spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
s.tick=(s.tick||0)+1;s.clockTime=(s.clockTime||0)+d;s.score||=0;s.twistScore||=0;
s.cluesFound||=0;s.tumblersAligned||=0;s.tumblerChain||=0;s.fastAligns||=0;s.casesSolved||=0;
s.parallaxYaw||=0;s.parallaxDepth??=0.5;s.tumblerTimer=(s.tumblerTimer||0)+d;
s.pulseCd=max(0,(s.pulseCd||0)-d);s.owlCd=max(0,(s.owlCd||0)-d);
let co=0;for(const t of(c?.getSeats?.()||[]))if(t?.active)co++;
if(!co&&(i.costarActive||i.seat2||(i.activeSeats||1)>1))co=cl((i.activeSeats||2)-1,1,3);
s.costarSeats=co;s.lanternOwlActive=co>0;s.beamRadius=+(2.8+0.9*co+(kid?0.6:0)).toFixed(2);
const pan=cl(i.mx??i.pan??0,-1,1),tilt=cl(i.mz??i.tilt??0,-1,1);
s.parallaxYaw=cl(s.parallaxYaw+(pan*0.8-s.parallaxYaw)*min(1,d*8.5),-0.85,0.85);
s.parallaxDepth=cl(s.parallaxDepth+tilt*0.7*d,0.05,1);
let best=CLUES[0],bD=9;
for(const u of CLUES){const dist=abs(s.parallaxYaw-u.y)+abs(s.parallaxDepth-u.z)*0.6;if(dist<bD){bD=dist;best=u;}}
const rad=0.48+0.2*co+(kid?0.25:0),foc=bD<=rad;
s.spzFocusCue={active:foc||co>0||kid,clueId:best.id,depthLayer:best.l,parallaxOffset:+(s.parallaxYaw*1.4).toFixed(3),glow:+cl(1-bD/(rad+0.3),0,1).toFixed(2),owlLit:co>0};
const err=kid?0.8:(spd?abs(sin(s.clockTime*4.2))*0.25:abs(sin(s.clockTime*3.14+s.tumblersAligned*0.75))*0.65);
const win=kid?0.9:(spd?0.38:0.58);
if((i.act||i.action||i.south||i.pulse)&&s.pulseCd<=0){
s.pulseCd=0.22;s.magPulseActive=true;
if(foc||co>0||i.clueScan||kid){
s.cluesFound++;const cp=round((spd?12:8)*(1+0.3*co));s.twistScore+=cp;s.score+=cp;
}
if(!s.hiddenClueRelic&&(best.l==='splat_hidden'||i.hiddenClue||s.cluesFound>=3)){s.hiddenClueRelic=true;c?.awardHiddenRelic?.();}
if(err<=win||i.tumblerSnap||kid){
const fast=s.tumblerTimer<=0.75;s.tumblerTimer=0;s.tumblersAligned=min(4,s.tumblersAligned+1);s.tumblerChain++;
if(s.tumblersAligned>=4){s.casesSolved++;s.tumblersAligned=0;}
const m=fast?(spd?3.2:2.2):(spd?2.6:1.5);if(fast)s.fastAligns++;s.lastMasteryMult=m;
const pts=round((spd?18:12)*m*(1+0.35*co)+s.tumblerChain*3);s.twistScore+=pts;s.score+=pts;
s.chimeFreqHz=c?.triggerComboEvent?.(s.clockTime)?.freqHz??261.63;c?.triggerImpact?.(46);
if(s.casesSolved>=1||s.tumblerChain>=4)s.tumblerComboStar=true;
}else if(!kid){s.tumblerChain=0;s.lastMasteryMult=1;c?.recordFailure?.();}
}else s.magPulseActive=false;
if(co>0&&s.owlCd<=0){s.owlCd=0.4;const op=8*co;s.owlSpotBonus=(s.owlSpotBonus||0)+op;s.twistScore+=op;s.score+=op;}
if(!s.vaultSolved&&(s.casesSolved>=1||s.tumblersAligned>=4||s.cluesFound>=5||s.score>=210)){s.vaultSolved=true;c?.recordCheckpointClear?.();}
return s;
}
};