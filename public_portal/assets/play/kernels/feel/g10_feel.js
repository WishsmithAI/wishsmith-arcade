// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v),F=Number.isFinite,TW=[20,44,68,90];
export const FEEL_SPEC_G10={
genreId:'G10',slug:'gearworks_factory_belt_3d',era:3,isCalmHarmony:false,coopMode:'costar_spark',
signatureTwist:'Magnetic Snap Joints & Torque Arc',stageLen:96,maxSpeed:9.2,
vector:{accelMs:60.113,decelMs:41.6,coyoteMs:124.032,inputBufferMs:128.615,jumpCutMultiplier:2.844,apexGravityScale:0.491,apexVyThreshold:2.805,hitStopMs:25.775,squashStretchAmp:0.07,cameraLeadSec:0.274,cameraDampHz:11.462,breadcrumbMagnetRadius:2.201,mercyAssistScale:1.261,comboPitchStep:1.643},
crestStars:{goal:'Topple Test-Track Target Tower',combo:'Snap 4 Magnetic Torque Joints',relic:'Launch 3-Stage Contraption Chain'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Wrench & Booster Bot'},
simulateTick(st,inp={},ctrl=null,dt=1/60){
const s=dt>0&&dt<=0.05?dt:1/60,M=Math,sp=inp.persona==='10yo_speedrunner',kid=inp.persona==='4yo_masher';
st.score=+st.score||0;st.twistScore=+st.twistScore||0;
const g=st.g10||(st.g10={t:0,gx:0,gz:0,pull:0,tq:0,imp:0,joints:0,stages:0,tight:1,z:0,spd:0,run:false,towers:0,tm:0,sCd:0,bCd:0,bBoost:1,bots:0,cMul:1,impMs:0,hz:261.63,goal:false,relic:false});
const add=(p)=>{st.twistScore+=p;st.score+=p;};
const chime=()=>{const c=ctrl?.triggerComboEvent?.(g.t);if(c){g.hz=c.freqHz;st.lastChimeHz=c.freqHz;st.combo=c.combo;}else st.combo=(st.combo||0)+1;};
const hit=(ms)=>{g.impMs=ctrl?.triggerImpact?.(ms)?.frozenMs??ms;chime();};
const mul=()=>(g.cMul=sp&&g.stages>=2?2.2:g.stages>=2?1.45:1);
g.t+=s;g.sCd=M.max(0,g.sCd-s);g.bCd=M.max(0,g.bCd-s);
const rx=(F(st.x)?st.x:0)+(+(inp.mx??inp.moveX)||0)*1.5,rz=(F(st.z)?st.z:g.z)+(+(inp.mz??inp.moveZ)||0)*1.5;
const sx=M.round(rx/1.5)*1.5,sz=M.round(rz/1.5)*1.5;
g.gx=+sx.toFixed(2);g.gz=+sz.toFixed(2);
g.pull=+cl(1-M.hypot(sx-rx,sz-rz)/1.06,0,1).toFixed(3);
g.tq=+cl((0.45+g.joints*0.28)*g.tight*(0.55+0.45*M.sin(g.t*5.4+g.joints*0.9)),0.3,4.2).toFixed(3);
const bots=(ctrl?.getSeats?.()||[]).filter(u=>u?.active).length||((inp.seat2Active||inp.coopAssist||(inp.activeSeats||1)>1)?cl((inp.activeSeats||2)-1,1,3):0);
g.bots=bots;g.bBoost=bots>0?+(1+bots*0.18).toFixed(2):1;
g.imp=+(cl(2.4+g.stages*1.75+g.pull*1.4,2.4,11.5)*g.bBoost).toFixed(3);
if(bots>0&&g.bCd<=0){
g.bCd=0.42;g.tight=+cl(g.tight+0.08*bots,1,1.6).toFixed(2);add(M.round((sp?8:6)*bots));
if(g.run)g.spd=cl(g.spd+1.25*bots,0,this.maxSpeed*1.65);
chime();
}
if((inp.act||inp.snap)&&g.sCd<=0){
g.sCd=kid?0.18:0.22;g.joints++;g.stages=M.min(3,M.floor((g.joints+1)/2));
add(M.round((sp?12:8)*(1+g.pull*0.35)*mul()*g.tight));hit(g.stages>=3?36:24);
if(inp.launch||g.joints>=3){g.run=true;g.spd=M.max(g.spd,this.maxSpeed*0.72+g.imp*0.42);}
}
if(inp.launch&&!g.run&&g.joints>=1){g.run=true;g.spd=M.max(g.spd,this.maxSpeed*0.75+g.imp*0.45);}
if(g.run){
if(g.stages>=3&&!g.relic){g.relic=true;ctrl?.awardHiddenRelic?.();}
g.spd+=(cl((this.maxSpeed+g.tq*1.15)*g.bBoost,4.5,15.5)-g.spd)*(1-M.exp((-s*1000)/this.vector.accelMs));
g.z+=g.spd*s;if(F(st.z))st.z=g.z;if(F(st.vz))st.vz=g.spd;
for(let i=0;i<TW.length;i++){
const b=1<<i;if(g.tm&b||g.z<TW[i])continue;
g.tm|=b;g.towers++;add(M.round((sp?24:16)*(1+i*0.2)*mul()*g.bBoost));hit(g.stages>=3?48:38);
if(!g.goal){g.goal=true;ctrl?.recordCheckpointClear?.();}
}
if(g.z>=this.stageLen){g.z=0;g.tm=0;g.spd*=0.5;}
}
st.torquePreview=g.tq;st.springImpulse=g.imp;st.snapPull=g.pull;
return g;
}
};
