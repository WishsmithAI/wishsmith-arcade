// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const L=[[-8,6],[-2,6],[-2,-2],[5,-2],[5,-8]],P=[[-4,4],[0,2.5],[-2.5,-.5],[1.5,-1.5],[5,-1],[3,-5]],{hypot,min,max,round,atan2}=Math,cl=(v,a,b)=>v<a?a:v>b?b:v,ds=(a,b,c,e)=>hypot(a-c,b-e);
const pos=u=>{const t=cl(u,0,1)*4,i=min(3,t|0),f=t-i,[x,z]=L[i],[X,Z]=L[i+1];return[x+(X-x)*f,z+(Z-z)*f,atan2(Z-z,X-x)];};
export const FEEL_SPEC_G11={
genreId:'G11',slug:'bastion_lane_defense_3d',era:3,isCalmHarmony:false,coopMode:'costar_spark',
signatureTwist:'VAT Path Arrows & Turret-Synergy Beams',stageLen:96,maxSpeed:9.2,
crestStars:{goal:'Defend Bastion Ridge Wave',combo:'Link 3 Turret-Synergy Beams',relic:'Clear Wave with Zero Bastion Leaks'},
couchDropIn:{seats:'2-4',mode:'costar_spark',joinPrompt:'Press South/A for Co-Star Turret Overcharge Drone'},
vector:{accelMs:102.94,decelMs:65.391,coyoteMs:115.346,inputBufferMs:123.806,jumpCutMultiplier:2.533,apexGravityScale:0.636,apexVyThreshold:1.853,hitStopMs:34.59,squashStretchAmp:0.143,cameraLeadSec:0.377,cameraDampHz:10.497,breadcrumbMagnetRadius:2.842,mercyAssistScale:1.326,comboPitchStep:1.73},
simulateTick(s,i={},c=null,dt=1/60){
const h=dt>0&&dt<=.05?dt:1/60,sr=i.persona==='10yo_speedrunner',kd=i.persona==='4yo_masher';
s.time=(s.time||0)+h;s.score||=0;s.twistScore||=0;
s.towers||Object.assign(s,{towers:[],links:[],marchers:[],spawned:0,defeated:0,leaks:0,bastionHp:5,waveCleared:false,sc:.15,pc:0,dc:0,cx:-2,cz:2,vatDrawCalls:1});
const tw=s.towers,ms=s.marchers,add=n=>{s.twistScore+=n;s.score+=n;},ch=m=>{m&&c?.triggerImpact?.(m);const e=c?.triggerComboEvent?.(s.time);e&&(s.lastChimeHz=e.freqHz);};
let co=(c?.getSeats?.()||[]).filter(x=>x?.active).length;
if(!co&&(i.costarActive||i.seat2||i.activeSeats>1))co=cl((i.activeSeats||2)-1,1,3);
const rm=1+.35*co,sm=sr?2.2:1;s.costarSeats=co;s.droneRateMul=rm;s.droneOrbit=(s.time*2.4)%6.283;
s.cx=cl(s.cx+(i.mx||0)*9.2*h,-9,9);s.cz=cl(s.cz+(i.mz||0)*9.2*h,-9,9);
s.pathArrows=[0,.25,.5,.75].map(o=>{const u=(s.time*.28+o)%1,[x,z,yaw]=pos(u);return{x,z,yaw,phase:u};});
if(s.spawned<10&&(s.sc=max(0,s.sc-h))<=0){ms.push({id:s.spawned++,u:0,hp:28+(s.spawned%3)*6,vatFrame:0});s.sc=.85;}
if((s.pc=max(0,s.pc-h))<=0&&(i.act||i.action||i.south)){
s.pc=.32;let pk=-1,best=sr?-1:99;const r=kd&&ms[0]?pos(ms[0].u):[s.cx,s.cz];
P.forEach(([x,z],k)=>{if(!tw.some(t=>t.pad===k)){const v=sr?tw.filter(t=>ds(x,z,t.x,t.z)<=5).length:ds(x,z,r[0],r[1]);if(sr?v>best:v<best){best=v;pk=k;}}});
if(pk>=0){
kd&&(s.autoSnapSafe=true);const[px,pz]=P[pk];tw.push({pad:pk,x:px,z:pz,lvl:1,cd:0});s.cx=px;s.cz=pz;s.links=[];
tw.forEach((a,j)=>{for(let b=j+1;b<tw.length;b++)if(ds(a.x,a.z,tw[b].x,tw[b].z)<=5)s.links.push([j,b]);});
add(round((10+s.links.length*4)*sm*rm));ch(32);
}else{const t=tw[(s.time*3|0)%tw.length];t.lvl=min(3,t.lvl+1);add(round(9*sm*rm));ch(24);}
}
const ln=s.links.length,syn=1+ln*.55;s.linkCount=ln;s.synergyMult=syn;
if(co>0&&tw.length&&(s.dc=max(0,s.dc-h))<=0){s.dc=1.1;ch();}
for(const t of tw){
if((t.cd=max(0,t.cd-h*rm))>0||!ms.length)continue;let tg=null;
for(const m of ms){const[mx,mz]=pos(m.u);if(ds(mx,mz,t.x,t.z)<=6.8&&(!tg||m.u>tg.u))tg=m;}
if(tg){tg.hp-=(7+t.lvl*2.5)*syn;t.cd=.42;}
}
for(let k=ms.length-1;k>=0;k--){
const m=ms[k];m.u+=.068*h;m.vatFrame=(m.vatFrame+h*12)%16;
if(m.hp<=0||m.u>=1){ms.splice(k,1);if(m.hp<=0){s.defeated++;add(round((12+ln*3)*sm*rm));ch(20);}else{s.leaks++;s.bastionHp=max(0,s.bastionHp-1);c?.recordFailure?.();}}
}
if(!s.waveCleared&&s.spawned>9&&!ms.length){s.waveCleared=true;c?.recordCheckpointClear?.();if(!s.leaks)c?.awardHiddenRelic?.();}
return s;
}};
