// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>v<a?a:v>b?b:v;
export const FEEL_SPEC_G17={
genreId:'G17',slug:'portal_vault_sokoban_3d',era:4,isCalmHarmony:false,coopMode:'costar_spark',
signatureTwist:'Momentum Cyan-Amber Portals, Trajectory Preview & Co-Star Cube-Guide',
stageLen:96,maxSpeed:9.4,
crestStars:{goal:'Unlock Quantum Portal Vault',combo:'Chain 3 Momentum Portal Launches',relic:'Solve Chamber with Zero Undo Needed'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Cube-Guide & Portal Spark'},
vector:{accelMs:165.753,decelMs:67.301,coyoteMs:113.716,inputBufferMs:136.141,jumpCutMultiplier:2.345,apexGravityScale:0.54,apexVyThreshold:3.06,hitStopMs:12.943,squashStretchAmp:0.143,cameraLeadSec:0.269,cameraDampHz:8.355,breadcrumbMagnetRadius:3.035,mercyAssistScale:1.163,comboPitchStep:1.27},
simulateTick(s,i={},c=null,dt=1/60){
const d=dt>0&&dt<=0.05?dt:1/60,{max,min,abs,sin,round}=Math,spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
s.tick=(s.tick||0)+1;s.vaultTime=(s.vaultTime||0)+d;
s.score||=0;s.twistScore||=0;s.moves||=0;s.undoCount||=0;s.cubesLocked||=0;s.portalChain||=0;s.parMoves=6;
s.velIn??=7.2;s.launchSpeed??=7.2;s.cubeOffset??=1.4;s.squashY??=1;s.stretchX??=1;s.angleErr??=14;
s.cT=max(0,(s.cT||0)-d);s.lCd=max(0,(s.lCd||0)-d);s.nCd=max(0,(s.nCd||0)-d);
s.lastPortal||='amber';s.zeroUndoEligible??=true;if(s.cT<=0&&s.portalChain>0)s.portalChain=0;
let co=0;for(const t of(c?.getSeats?.()||[]))if(t?.active)co++;
if(!co&&(i.costarActive||i.seat2||(i.activeSeats||1)>1))co=cl((i.activeSeats||2)-1,1,3);
s.costarSeats=co;s.costarGuideActive=co>0;
s.squashY+=(1-s.squashY)*min(1,d*12);s.stretchX+=(1-s.stretchX)*min(1,d*12);
const mv=min(1,abs(cl(i.mx??0,-1,1))+abs(cl(i.mz??0,-1,1)));
if(mv>0.1)s.cubeOffset=max(0,s.cubeOffset-d*(2.6+(kid?1.1:0))*mv);
if(co>0){s.angleErr=max(0,s.angleErr*(1-min(0.85,d*(3.2+co*1.4))));s.cubeOffset=max(0,s.cubeOffset-d*(1.1+0.55*co));
if(s.nCd<=0){s.nCd=0.55;const p=5*co;s.twistScore+=p;s.score+=p;s.costarNudgeBonus=(s.costarNudgeBonus||0)+p;}}else s.angleErr=abs(sin(s.vaultTime*1.7+s.moves))*(kid?6:16);
const nxt=s.lastPortal==='cyan'?'amber':'cyan',aln=s.angleErr<=(kid?12:8.5)+co*3.5;
s.trajectoryPreview={color:nxt,laserAligned:aln,exitAngleDeg:round(s.angleErr*10)/10,cubeSnapDist:round(s.cubeOffset*100)/100,predictedArcLen:round(s.launchSpeed*14.5)/10,valid:aln||kid};
if(i.undo||i.west){s.cubeOffset=max(0,s.lSnap??0.6);s.angleErr=0;
if(kid){s.undoForgiven=true;s.twistScore+=4;s.score+=4;}else{s.undoCount++;s.zeroUndoEligible=false;s.portalChain=0;s.undoForgiven=false;}}
if((i.act||i.action||i.south||i.launch)&&s.lCd<=0){
s.lSnap=s.cubeOffset;s.lCd=0.24;s.moves++;s.lastPortal=nxt;
s.portalChain=s.cT>0?s.portalChain+1:1;s.cT=2.4;
s.launchSpeed=cl(max(s.velIn,s.launchSpeed*0.92+(mv>0.1?1.8:0.9))*1.18+2.4+co*0.6,6.8,16.5);
s.velIn=s.launchSpeed*0.96;s.squashY=1.22;s.stretchX=0.86;c?.triggerImpact?.(38);
const m=spd&&s.moves<=6&&s.portalChain>=2?2.1:aln?1.35:1;s.masteryMult=m;
const p=round((spd?15:kid?10:12)*m*(1+0.25*co)+s.portalChain*3);s.twistScore+=p;s.score+=p;
s.chimeFreqHz=c?.triggerComboEvent?.(s.vaultTime)?.freqHz??261.63;
if(s.portalChain>=3)s.momentumChainStar=true;
if(s.cubeOffset<=(kid?1.1:0.55)+co*0.35||aln){s.cubesLocked++;s.cubeOffset=1.4;}
}
if(!s.vaultUnlocked&&(s.cubesLocked>=3||s.score>=220||i.vaultUnlock)){s.vaultUnlocked=true;c?.recordCheckpointClear?.();
if(s.zeroUndoEligible&&!s.undoCount&&!s.zeroUndoRelic){s.zeroUndoRelic=true;c?.awardHiddenRelic?.();}}
return s;
}};
