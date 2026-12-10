// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v);
export const FEEL_SPEC_G19={
genreId:'G19',slug:'skybridge_ace_wing_ps2',era:2,isCalmHarmony:false,coopMode:'costar_spark',
signatureTwist:'Auto-Level Assist, Thermal Ring Tunnels & Co-Star Ring-Magnet Drone',
stageLen:96,maxSpeed:9.8,
crestStars:{goal:'Complete Sortie & Runway Touchdown',combo:'Chain 5 Thermal Ring Boost Tunnels',relic:'Ace Canyon Low-Altitude Pass'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Flare & Ring-Magnet Drone'},
vector:{accelMs:141.086,decelMs:54.232,coyoteMs:126.434,inputBufferMs:110.106,jumpCutMultiplier:2.772,apexGravityScale:0.481,apexVyThreshold:2.916,hitStopMs:37.593,squashStretchAmp:0.186,cameraLeadSec:0.31,cameraDampHz:7.994,breadcrumbMagnetRadius:3.743,mercyAssistScale:1.469,comboPitchStep:1.325},
simulateTick(s,i={},c=null,dt=1/60){
const d=dt>0&&dt<=0.05?dt:1/60,{min,max,abs,sin,round}=Math,spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
s.tick=(s.tick||0)+1;s.flightTime=(s.flightTime||0)+d;s.score||=0;s.twistScore||=0;s.flightDist||=0;
s.bankRad||=0;s.pitchRad||=0;s.yawRad||=0;s.altitude??=18;s.airspeed??=8.4;
s.thermalChain||=0;s.boostStack||=0;s.ringsCleared||=0;s.aceRings||=0;s.stallRec||=0;s.cSec||=0;
s.bT=max(0,(s.bT||0)-d);s.rCd=max(0,(s.rCd||0)-d);s.fCd=max(0,(s.fCd||0)-d);
let co=0;for(const t of(c?.getSeats?.()||[]))if(t?.active)co++;
if(!co&&(i.costarActive||i.seat2||(i.activeSeats||1)>1))co=cl((i.activeSeats||2)-1,1,3);
s.costarSeats=co;s.ringCaptureRadius=+(2.45+0.95*co+(kid?0.55:0)).toFixed(2);
const rI=cl(i.mx??i.roll??0,-1,1),pI=cl(i.mz??i.pitch??0,-1,1),lv=kid?5.6:3.2;
s.bankRad=cl(s.bankRad+(rI*0.85-s.bankRad)*min(1,d*(abs(rI)>0.08?6.5:lv)),-0.9,0.9);
s.yawRad+=sin(s.bankRad)*1.45*d;
s.pitchRad=cl(s.pitchRad+(pI*0.52-s.pitchRad)*min(1,d*(abs(pI)>0.08?5.4:lv)),-0.58,0.58);
s.autoLevelAssist=abs(rI)<=0.08||kid;
if(s.bT<=0&&s.boostStack>0)s.boostStack--;
const tgt=cl(8.6+(i.act?1.2:0)+(s.bT>0?s.boostStack*0.85:0)-sin(s.pitchRad)*1.4,5.4,14.5);
s.airspeed+=(tgt-s.airspeed)*min(1,d*4.5);s.altitude+=sin(s.pitchRad)*s.airspeed*d;
if(s.airspeed<6.2||s.altitude<(kid?11.5:5.5)){
s.stallRec++;s.softStallActive=true;s.bankRad*=0.72;
s.pitchRad=cl(s.pitchRad+(0.18-s.pitchRad)*min(1,d*6.8),-0.1,0.35);
s.airspeed=max(s.airspeed+d*4.2,kid?7.8:6.8);s.altitude=max(s.altitude+d*3.8,kid?9:5.2);
}else s.softStallActive=false;
s.flightDist+=s.airspeed*d;
const rE=abs(sin(s.flightDist*0.24+s.bankRad*0.9))*(spd?0.42:kid?1.35:1.05);
if((i.ringPass||i.act||i.south||rE<=s.ringCaptureRadius*0.22)&&s.rCd<=0&&rE<=s.ringCaptureRadius){
s.rCd=0.28;s.ringsCleared++;s.thermalChain=s.bT>0?s.thermalChain+1:1;
s.boostStack=cl(s.boostStack+1,1,5);s.bT=2.1;
const ace=rE<=0.45&&(spd||abs(s.bankRad)<0.35),m=ace?(spd?2.2:1.55):1,p=round((spd?14:9)*m*(1+0.3*co)+s.boostStack*2);
if(ace)s.aceRings++;s.twistScore+=p;s.score+=p;s.lastAceMult=m;
s.chimeFreqHz=c?.triggerComboEvent?.(s.flightTime)?.freqHz??261.63;
c?.triggerImpact?.(32);if(s.thermalChain>=5)s.thermalChainStar=true;
}
if(co>0&&s.fCd<=0){s.fCd=0.45;s.costarFlareActive=true;const p=6*co;s.twistScore+=p;s.score+=p;s.costarDroneBonus=(s.costarDroneBonus||0)+p;}
else if(!co)s.costarFlareActive=false;
if((s.altitude>=5&&s.altitude<=12.5&&s.airspeed>=9.4)||i.canyonPass){s.cSec+=d;if(!s.canyonRelic&&s.cSec>=1.2){s.canyonRelic=true;c?.awardHiddenRelic?.();}}
if(!s.sortieComplete&&(s.flightDist>=96||s.ringsCleared>=8)){s.sortieComplete=true;c?.recordCheckpointClear?.();}
return s;
}};
