// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const B=[[-7.5,-8.5],[7.5,-8.5],[-7.5,8.5],[7.5,8.5]],cl=(v,a,b)=>v<a?a:v>b?b:v,{abs,hypot,max,sign,round,exp}=Math;
export const FEEL_SPEC_G13={
genreId:'G13',slug:'turbo_mech_arena_sports_3d',era:1,isCalmHarmony:false,coopMode:'multi_avatar',
signatureTwist:'Pinball Dash & Magnet Pass',stageLen:96,maxSpeed:10.4,
vector:{accelMs:119.844,decelMs:62.851,coyoteMs:116.164,inputBufferMs:127.657,jumpCutMultiplier:2.387,apexGravityScale:0.501,apexVyThreshold:2.472,hitStopMs:39.403,squashStretchAmp:0.13,cameraLeadSec:0.239,cameraDampHz:11.212,breadcrumbMagnetRadius:1.7,mercyAssistScale:1.214,comboPitchStep:1.59},
crestStars:{goal:'Win Iron-Gear Cup Match',combo:'Score 2 Magnet-Pass Goals',relic:'Trigger 3 Bumper Pinball Chains'},
couchDropIn:{seats:'2-4',mode:'multi_avatar',joinPrompt:'Press South/A for Striker Mech Partner + Magnet Pass'},
simulateTick(s,inp,ctrl,dt){
const st=cl(+dt||1/60,1/120,0.05),i=inp||{},fast=i.persona==='10yo_speedrunner',add=n=>{s.twistScore+=n;s.score+=n;},hit=m=>{ctrl?.triggerImpact?.(m);ctrl?.triggerComboEvent?.(s.t);};
s.t=(s.t||0)+st;s.score=s.score||0;s.twistScore=s.twistScore||0;
if(s.ballX===undefined)Object.assign(s,{ballX:0,ballZ:-2,ballVx:2.4,ballVz:-6.2,dashCd:0,goalKickTimer:0,timeScale:1,camKick:0,pinballChain:0,bumperChains:0,goals:0,magnetGoals:0,passLock:0,passArmed:false});
if(s.goalKickTimer>0){
s.goalKickTimer=max(0,s.goalKickTimer-st);s.timeScale=0.28;s.camKick=s.goalKickTimer*1.35;
if(!s.goalKickTimer)Object.assign(s,{timeScale:1,camKick:0,ballX:0,ballZ:0,ballVx:0,ballVz:0,pinballChain:0,passArmed:false});
}else{s.timeScale=1;s.camKick=0;}
const sim=st*s.timeScale,p=(ctrl?.getSeats?.()||[]).find(x=>x?.active),coop=Boolean(p||i.coop||i.seat2Active||s.coopActive);
s.dashCd=max(0,s.dashCd-st);
if(i.act&&s.dashCd<=0&&!s.goalKickTimer){
const ax=+i.mx||(s.ballX-(s.x??0)),az=+i.mz||(s.ballZ-(s.z??6))||-1,al=hypot(ax,az)||1,imp=fast?23:18.6;
s.ballVx=cl(s.ballVx*0.45+ax/al*imp,-26,26);s.ballVz=cl(s.ballVz*0.45+az/al*imp,-26,26);s.dashCd=0.26;hit(48);add(fast?18:9);
}
const px=p?p.x:(s.ballX>=0?-5.2:5.2),pz=p?p.z:-11.5,pdx=px-s.ballX,pdz=pz-s.ballZ,pd=hypot(pdx,pdz)||1,lr=coop?14:8.5;
if(pd<lr&&hypot(s.ballVx,s.ballVz)>2.2&&!s.goalKickTimer){
const pull=(coop?9.8:4.2)*(1-pd/lr);s.ballVx+=pdx/pd*pull*sim;s.ballVz+=pdz/pd*pull*sim;s.passLock=cl(1-pd/lr,0,1);
if(pd<(coop?3.2:1.9)){s.passArmed=true;add(coop?12:5);}
}else s.passLock=max(0,s.passLock-st*3);
const dg=exp(-0.55*sim);s.ballX+=s.ballVx*sim;s.ballZ+=s.ballVz*sim;s.ballVx*=dg;s.ballVz*=dg;
if(abs(s.ballX)>14){s.ballX=sign(s.ballX)*14;s.ballVx*=-0.88;ctrl?.triggerImpact?.(24);}
if(s.ballZ>24||(s.ballZ<-24&&abs(s.ballX)>4.8)){s.ballZ=sign(s.ballZ)*24;s.ballVz*=-0.88;ctrl?.triggerImpact?.(24);}
for(const[bx,bz]of B){
const dx=s.ballX-bx,dz=s.ballZ-bz,d=hypot(dx,dz);
if(d<2.25&&d>1e-4){
const nx=dx/d,nz=dz/d,vn=s.ballVx*nx+s.ballVz*nz;
if(vn<0){
s.ballVx=cl((s.ballVx-2.24*vn*nx)*1.08,-26,26);s.ballVz=cl((s.ballVz-2.24*vn*nz)*1.08,-26,26);
s.ballX=bx+nx*2.28;s.ballZ=bz+nz*2.28;s.pinballChain++;hit(36);add(14+s.pinballChain*6);
if(s.pinballChain>=3){s.bumperChains++;s.pinballChain=0;if(s.bumperChains>=3)ctrl?.awardHiddenRelic?.();}
}}}
if(s.ballZ<=-22.5&&abs(s.ballX)<=4.8&&!s.goalKickTimer){
const ang=cl(abs(s.ballVx)/max(1.5,abs(s.ballVz)),0,1),crn=cl(abs(s.ballX)/4.2,0,1);
add(120+round((ang*70+crn*45)*(fast?1.25:1))+(s.passArmed?85:0));s.goals++;if(s.passArmed)s.magnetGoals++;
s.goalKickTimer=0.85;s.timeScale=0.28;s.camKick=1.15;hit(55);ctrl?.recordCheckpointClear?.();
}}};
