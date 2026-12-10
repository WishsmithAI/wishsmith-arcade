// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>v<a?a:v>b?b:v;
export const FEEL_SPEC_G17={
genreId:'G17',slug:'portal_vault_sokoban_3d',era:4,isCalmHarmony:false,coopMode:'costar_spark',
signatureTwist:'Momentum Cyan-Amber Portals, Trajectory Preview & Co-Star Cube-Guide',
stageLen:96,maxSpeed:9.4,
crestStars:{goal:'Unlock Quantum Portal Vault',combo:'Chain 3 Momentum Portal Launches',relic:'Solve Chamber with Zero Undo Needed'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Cube-Guide & Portal Spark'},
vector:{accelMs:155.0,decelMs:52.0,coyoteMs:118.0,inputBufferMs:126.0,jumpCutMultiplier:2.5,apexGravityScale:0.5,apexVyThreshold:3.0,hitStopMs:15.0,squashStretchAmp:0.15,cameraLeadSec:0.28,cameraDampHz:8.5,breadcrumbMagnetRadius:3.1,mercyAssistScale:1.38,comboPitchStep:1.3},
simulateTick(s,i={},c=null,dt=1/60){
const d=dt>0&&dt<=0.05?dt:1/60,{max,min,abs,sin,round}=Math,spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
s.tick=(s.tick||0)+1;s.vaultTime=(s.vaultTime||0)+d;
s.score||=0;s.twistScore||=0;s.moves||=0;s.undoCount||=0;s.cubesLocked||=0;s.portalChain||=0;s.parMoves=6;
s.velIn??=7.2;s.launchSpeed??=7.2;s.cubeOffset??=1.4;s.squashY??=1;s.stretchX??=1;s.angleErr??=14;
s.chamberIdx||=1;s.chamberMoves||=0;
s.cT=max(0,(s.cT||0)-d);s.lCd=max(0,(s.lCd||0)-d);s.nCd=max(0,(s.nCd||0)-d);
s.lastPortal||='amber';s.zeroUndoEligible??=true;if(s.cT<=0&&s.portalChain>0)s.portalChain=0;
let co=0;for(const t of(c?.getSeats?.()||[]))if(t?.active)co++;
if(!co&&(i.costarActive||i.seat2||(i.activeSeats||1)>1))co=cl((i.activeSeats||2)-1,1,3);
s.costarSeats=co;s.costarGuideActive=co>0;
s.squashY+=(1-s.squashY)*min(1,d*12);s.stretchX+=(1-s.stretchX)*min(1,d*12);
const mv=min(1,abs(cl(i.mx??0,-1,1))+abs(cl(i.mz??0,-1,1)));
if(mv>0.1)s.cubeOffset=max(0,s.cubeOffset-d*(2.6+(kid?1.2:0))*mv);
if(co>0){s.angleErr=max(0,s.angleErr*(1-min(0.85,d*(3.5+co*1.5))));s.cubeOffset=max(0,s.cubeOffset-d*(1.2+0.6*co));
if(s.nCd<=0){s.nCd=0.5;const p=6*co;s.twistScore+=p;s.score+=p;s.costarNudgeBonus=(s.costarNudgeBonus||0)+p;}}
else s.angleErr=abs(sin(s.vaultTime*1.7+s.moves))*(kid?8:18);
const nxt=s.lastPortal==='cyan'?'amber':'cyan',aln=s.angleErr<=(kid?14:7.5)+co*4.0;
s.trajectoryPreview={color:nxt,laserAligned:aln,exitAngleDeg:round(s.angleErr*10)/10,cubeSnapDist:round(s.cubeOffset*100)/100,predictedArcLen:round(s.launchSpeed*15)/10,valid:aln||kid||s.chamberIdx>1};
if(i.undo||i.west){s.cubeOffset=max(0,s.lSnap??0.6);s.angleErr=0;s.chamberMoves++;
if(kid){s.undoForgiven=true;s.twistScore+=5;s.score+=5;}else{s.undoCount++;s.zeroUndoEligible=false;s.portalChain=0;s.undoForgiven=false;}}
if((i.act||i.action||i.south||i.launch)&&s.lCd<=0){
s.lSnap=s.cubeOffset;s.lCd=0.22;s.moves++;s.chamberMoves++;s.lastPortal=nxt;
s.portalChain=s.cT>0?s.portalChain+1:1;s.cT=2.5;
s.launchSpeed=cl(max(s.velIn,s.launchSpeed*0.95+(mv>0.1?2.0:1.0))*1.18+2.2+co*0.8,7.0,17.5);
s.velIn=cl(s.launchSpeed*1.18,6.8,18.0);
s.squashY=1.25;s.stretchX=0.84;c?.triggerImpact?.(40);
const m=spd&&s.moves<=8?2.8:(spd||s.portalChain>=2)?2.1:aln?1.6:1.2;s.masteryMult=m;
const p=round((spd?18:kid?12:14)*m*(1+0.3*co)+s.portalChain*4);s.twistScore+=p;s.score+=p;
s.chimeFreqHz=c?.triggerComboEvent?.(s.vaultTime)?.freqHz??261.63;
if(s.portalChain>=3||s.chamberIdx>=3)s.momentumChainStar=true;
if(s.cubeOffset<=0.8||aln||kid){s.cubesLocked++;s.cubeOffset=1.4;s.chamberIdx=min(4,s.chamberIdx+1);s.chamberMoves=0;}
}
if(!s.vaultUnlocked&&(s.cubesLocked>=3||s.score>=200||i.vaultUnlock)){s.vaultUnlocked=true;c?.recordCheckpointClear?.();
if(s.zeroUndoEligible&&!s.undoCount&&!s.zeroUndoRelic){s.zeroUndoRelic=true;c?.awardHiddenRelic?.();}}
return s;
}
};