// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const cl=(v,a,b)=>(v<a?a:v>b?b:v),F=Number.isFinite;
const sd=(x,z,ax,az,bx,bz)=>{const vx=bx-ax,vz=bz-az,t=cl(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1),0,1);return Math.hypot(x-ax-vx*t,z-az-vz*t);};
export const FEEL_SPEC_G04={
genreId:'G04',slug:'tether_duo_foundry_3d',era:2,isCalmHarmony:false,coopMode:'multi_avatar',
signatureTwist:'Elastic Tether Slingshot',stageLen:96,maxSpeed:9.8,
vector:{accelMs:122.188,decelMs:65.727,coyoteMs:116.698,inputBufferMs:136.393,jumpCutMultiplier:3.048,apexGravityScale:0.626,apexVyThreshold:1.948,hitStopMs:47.043,squashStretchAmp:0.181,cameraLeadSec:0.247,cameraDampHz:6.697,breadcrumbMagnetRadius:2.989,mercyAssistScale:1.25,comboPitchStep:1.649},
crestStars:{goal:'Unlock Paired Tether Vault',combo:'Land 4 Elastic Tether Slingshots',relic:'Clothesline 3 Floating Drones in One Swing'},
couchDropIn:{seats:'2-4',mode:'multi_avatar',joinPrompt:'Press South/A for Instant Hoverboard Tether Partner'},
simulateTick(st,inp={},ctrl=null,dt=1/60){
const s=dt>0&&dt<=0.05?dt:1/60,M=Math,sp=inp.persona==='10yo_speedrunner';
st.score=+st.score||0;st.twistScore=+st.twistScore||0;
const g=st.g04||(st.g04={t:0,p2x:2.4,p2z:1.2,vx:0,vz:0,ten:0,el:0,cd:0,bt:0,win:0,swD:0,slings:0,drones:0,mult:1,mode:'ai_hover',mask:0,vault:false,relic:false,impactMs:0});
g.t+=s;g.cd=M.max(0,g.cd-s);g.bt=M.max(0,g.bt-s);g.win=M.max(0,g.win-s);
if(g.win<=0){g.swD=0;g.mask=0;}
const px=+st.x||0,pz=+st.z||0,mx=+(inp.mx??inp.moveX)||0,mz=+(inp.mz??inp.moveZ)||0;
const ss=(ctrl?.getSeats?.()||[]).filter(u=>u?.active);
const hu=ss.length||((inp.seat2Active||inp.coopAssist||(inp.activeSeats||1)>1)?cl((inp.activeSeats||2)-1,1,3):0);
let sy=false;
if(ss.length){
const p=ss[0];g.mode='human_coop';g.p2x=F(p.x)?p.x:px+2.8;g.p2z=F(p.z)?p.z:pz+1.4;
g.vx=+p.vx||0;g.vz=+p.vz||0;sy=ss.some(u=>(u.assists||0)>0||M.hypot(u.vx||0,u.vz||0)>1.1);
}else if(hu){
const a=g.t*1.9+0.9;g.mode='human_coop';g.p2x=px+M.cos(a)*3.8;g.p2z=pz+M.sin(a)*2.6;sy=!!(inp.seat2Act||inp.coopAssist||inp.act);
}else{
g.mode='ai_hover';
const tx=px+M.sin(g.t*2.2)*3.4-mx*1.8,tz=pz+1.6+M.cos(g.t*1.7)*1.4-mz*1.5;
g.vx+=((tx-g.p2x)*14-g.vx*4.2)*s;g.vz+=((tz-g.p2z)*14-g.vz*4.2)*s;g.p2x+=g.vx*s;g.p2z+=g.vz*s;
}
const dx=g.p2x-px,dz=g.p2z-pz,d=M.hypot(dx,dz)||1e-3,tn=cl((d-1.8)/4.2,0,1.4);
g.ten=+tn.toFixed(3);g.el=cl(g.el+(tn*0.85+(inp.act?0.55:0)-0.25)*s,0,1);
const mu=hu?+(1.4+M.min(hu,3)*0.35+(sy&&tn>=0.35?0.55:0)).toFixed(2):1;
g.mult=mu;st.tetherTension=g.ten;
if((inp.act||inp.slingshot)&&g.cd<=0){
g.cd=0.24;g.bt=0.52;g.win=0.85;g.slings++;
const b=3.8+g.ten*4.6+g.el*2.2,ms=M.round(cl(34+g.ten*12,34,52)),pts=M.round((sp?16:9)*(1+g.ten*0.6)*mu);
if(F(st.vx))st.vx=cl(st.vx+(dx/d)*b*0.35,-14,14);
if(F(st.vz))st.vz=cl(st.vz+(dz/d)*b*0.35,-14,14);
g.impactMs=ctrl?.triggerImpact?.(ms)?.frozenMs??ms;
st.combo=ctrl?.triggerComboEvent?.(g.t)?.combo??((st.combo||0)+1);
st.twistScore+=pts;st.score+=pts;g.el*=0.35;
}
if(g.bt>0||(inp.act&&g.ten>=0.22)){
if(g.win<=0)g.win=0.75;
for(let i=0;i<3;i++){
const k=1<<i;if(g.mask&k)continue;
const ph=g.t*2.4+i*2.094;
if(sd(px+dx*(0.25+i*0.25)+M.cos(ph)*0.7,pz+dz*(0.25+i*0.25)+M.sin(ph)*0.7,px,pz,g.p2x,g.p2z)<=1.15){
g.mask|=k;g.swD++;g.drones++;g.impactMs=ctrl?.triggerImpact?.(44)?.frozenMs??44;
ctrl?.triggerComboEvent?.(g.t);const pts=M.round((sp?14:8)*mu);st.twistScore+=pts;st.score+=pts;
}
}
if(g.swD>=3&&!g.relic){g.relic=true;ctrl?.awardHiddenRelic?.();}
}
if(!g.vault&&(g.slings>=4||pz>=96)){g.vault=true;ctrl?.recordCheckpointClear?.();}
return g;
}
};
