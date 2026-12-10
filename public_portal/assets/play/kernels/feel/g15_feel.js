// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const MICRO_SEC=20,MICRO_GOAL=48,CHALICE=24,TAU=Math.PI*2;
const die=(s)=>{s.rng=((s.rng||0x9e3779b1)*1664525+1013904223)>>>0;return(s.rng%6)+1;};
export const FEEL_SPEC_G15={
genreId:'G15',slug:'runic_tabletop_deck_3d',era:2,isCalmHarmony:false,coopMode:'multi_avatar',
signatureTwist:'3D Dice Shake Impulse & 20s Simultaneous Party Micro-Rounds',
stageLen:96,maxSpeed:9.4,
vector:{accelMs:177.446,decelMs:63.976,coyoteMs:118.722,inputBufferMs:124.452,jumpCutMultiplier:2.958,apexGravityScale:0.502,apexVyThreshold:1.676,hitStopMs:30.927,squashStretchAmp:0.222,cameraLeadSec:0.183,cameraDampHz:7.743,breadcrumbMagnetRadius:2.08,mercyAssistScale:1.149,comboPitchStep:1.28},
crestStars:{goal:'Claim Runic Island Chalice',combo:'Win 3 Fast 20s Party Micro-Rounds',relic:'Land Double-Six Golden Rune Slam'},
couchDropIn:{seats:'2-4',mode:'multi_avatar',joinPrompt:'Press South/A for Simultaneous 2-4P Dice & Party Micro-Round'},
simulateTick(s,inp={},ctrl=null,dt=1/60){
const d=dt>0&&dt<=0.05?dt:1/60,i=inp||{},spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
const act=Boolean(i.act||i.action||i.south),add=(n)=>{s.twistScore+=n;s.score+=n;};
s.t=(s.t||0)+d;s.score||=0;s.twistScore||=0;s.tile||=0;s.hops||=0;
s.phase||='board_hop';s.microTimer||=0;s.microScore||=0;s.microWins||=0;
s.runeCombo||=0;s.timedStreak||=0;s.goldenSlams||=0;s.synergyBonus||=0;
s.diceAir=Math.max(0,(s.diceAir||0)-d);s.rollCd=Math.max(0,(s.rollCd||0)-d);
s.actCd=Math.max(0,(s.actCd||0)-d);s.shakeImpulse=Math.max(0,(s.shakeImpulse||0)-d*4);
s.runePulse=Math.round((0.5+0.5*Math.sin(s.t*TAU*1.25))*1e3)/1e3;
const seats=ctrl?.getSeats?.();
let extra=Array.isArray(seats)?seats.filter((st)=>st?.active&&st.seat!==1).length:0;
if(!extra&&(i.coop||i.seat2Active||(i.activeSeats||1)>1))extra=Math.max(1,Math.min(3,(i.activeSeats||2)-1));
s.couchSeats=1+extra;const syn=1+0.3*extra;
if(s.phase==='board_hop'){
if(s.diceRolling&&s.diceAir<=0){
s.diceRolling=false;let d1=die(s),d2=die(s);
if(s.timedSlam&&s.timedStreak>=2){d1=6;d2=6;s.timedStreak=0;}
const dbl6=d1===6&&d2===6,sum=d1+d2;s.lastRoll=[d1,d2];s.tile+=sum;s.hops++;
const pts=Math.round((sum*4+(dbl6?36:0)+(kid?6:0))*(spd&&s.timedSlam?2:1)*syn);
add(pts);if(extra)s.synergyBonus+=Math.round(pts*0.25);
ctrl?.triggerImpact?.(dbl6?56:44);ctrl?.triggerComboEvent?.(s.t);
if(dbl6){s.goldenSlams++;ctrl?.awardHiddenRelic?.();}
if(s.tile>=CHALICE&&!s.chaliceClaimed){s.chaliceClaimed=true;ctrl?.recordCheckpointClear?.();}
s.phase='micro_round';s.microTimer=MICRO_SEC;s.microScore=0;
}else if(!s.diceRolling&&act&&s.rollCd<=0){
s.diceRolling=true;s.diceAir=0.22;s.rollCd=0.3;s.shakeImpulse=1;
s.timedSlam=s.runePulse>=0.72;s.timedStreak=s.timedSlam?s.timedStreak+1:0;
ctrl?.triggerImpact?.(24);
}return s;}
s.microTimer=Math.max(0,s.microTimer-d);
if(act&&s.actCd<=0){
s.actCd=0.16;const timed=s.runePulse>=0.72,mult=(spd&&timed?2:1)*syn;
const pts=Math.round((kid?9:spd?10:8)*mult);
s.runeCombo=timed||kid?s.runeCombo+1:0;s.microScore+=pts;add(pts);
if(extra)s.synergyBonus+=Math.round(pts*0.25);
if(timed||extra)ctrl?.triggerImpact?.(36);ctrl?.triggerComboEvent?.(s.t);
}
if(s.microTimer<=0||s.microScore>=MICRO_GOAL){
if(s.microScore>=MICRO_GOAL){
s.microWins++;add(Math.round(28*syn));ctrl?.triggerImpact?.(46);
if(s.microWins>=3&&!s.microStar){s.microStar=true;ctrl?.recordCheckpointClear?.();}
}s.phase='board_hop';s.rollCd=0.12;
}return s;}};
