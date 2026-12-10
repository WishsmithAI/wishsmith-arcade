// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
const TAU=Math.PI*2,RELAYS=['solar','habitat','waterwheel'],HZ=[261.63,293.66,329.63,392,440,523.25];
const cl=(v,a,b)=>v<a?a:v>b?b:v;
export const FEEL_SPEC_G14={
genreId:'G14',slug:'solaris_colony_builder_3d',era:4,isCalmHarmony:true,coopMode:'costar_spark',
signatureTwist:'Calm Solar Chimes, Orbital Damping & Harmonic Light-Bridges',stageLen:96,maxSpeed:9.2,
audioHarmony:{targetLufs:-23.0,scale:'solar_pentatonic',screenShake:0,rumble:0},
vector:{accelMs:169.593,decelMs:64.171,coyoteMs:112.309,inputBufferMs:137.192,jumpCutMultiplier:2.346,apexGravityScale:0.437,apexVyThreshold:2.629,hitStopMs:0,squashStretchAmp:0.08,cameraLeadSec:0.205,cameraDampHz:6.2,breadcrumbMagnetRadius:3.683,mercyAssistScale:1.459,comboPitchStep:1.212},
crestStars:{
goal:'Illuminate Solar Sanctuary Garden',
combo:'Link 4 Harmonic Light-Bridges',
relic:'Awaken Golden Waterwheel Relay'
},
couchDropIn:{
seats:'2-4',mode:'costar_spark',
joinPrompt:'Press South/A for Co-Star Solar Chime Wisp'
},
simulateTick(s,inp={},ctrl=null,dt=1/60){
const d=dt>0&&dt<=0.05?dt:1/60,i=inp||{},spd=i.persona==='10yo_speedrunner',kid=i.persona==='4yo_masher';
s.score=+s.score||0;s.twistScore=+s.twistScore||0;
const g=s.g14||(s.g14={
t:0,cur:0,cad:0,wPhase:0,chimeBlooms:0,lightBridges:0,wispBridges:0,resonance:0,
camYaw:0,camPitch:0.42,camDist:14,tYaw:0,tPitch:0.42,tDist:14,
nodes:Array.from({length:9},(_,k)=>({kind:RELAYS[k%3],bloom:0,linked:false})),
gardenLit:false,comboLinked:false,relicAwakened:false
});
g.t+=d;g.cad=Math.max(0,g.cad-d);
const seats=ctrl?.getSeats?.();
let wisps=Array.isArray(seats)?seats.filter(u=>u?.active&&u.seat!==1).length:0;
if(!wisps&&(i.costarActive||i.seat2Active||i.coop||(i.activeSeats||1)>1))wisps=cl((i.activeSeats||2)-1,1,3);
s.costarWisps=wisps;
const chime=(pts)=>{
s.twistScore+=pts;s.score+=pts;
const ev=ctrl?.triggerComboEvent?.(g.t);
s.chimeFreqHz=ev?.freqHz??HZ[(g.chimeBlooms+g.lightBridges)%HZ.length];
s.targetLufs=-23.0;s.screenShake=0;s.rumble=0;
};
const link=(idx,w)=>{
const a=g.nodes[idx],b=g.nodes[(idx+1)%9];
if(a.bloom>=0.6&&b.bloom>=0.6&&!a.linked){
a.linked=true;g.lightBridges++;if(w)g.wispBridges++;
chime(w?12:spd?18:10);
}
};
if((i.act||i.action||i.south||i.place)&&g.cad<=0){
g.nodes[g.cur].bloom=1;g.chimeBlooms++;g.cad=0.18;g.tYaw+=TAU/9;
chime(spd?16:kid?10:8);link(g.cur,false);link((g.cur+8)%9,false);g.cur=(g.cur+1)%9;
}
if(wisps>0){
g.wPhase+=d*(0.95+0.35*wisps);
if(g.wPhase>=1){
g.wPhase-=1;const wIdx=(g.cur+g.wispBridges)%9;
g.nodes[wIdx].bloom=1;g.nodes[(wIdx+1)%9].bloom=Math.max(g.nodes[(wIdx+1)%9].bloom,0.75);
g.chimeBlooms++;chime(7*wisps);link(wIdx,true);
}
}
let lit=0,triad=0;
for(let k=0;k<9;k++){
const n=g.nodes[k];
if(n.bloom>0){
n.bloom=cl(n.bloom+d*0.12,0.65,1);lit+=n.bloom;
triad|=n.kind==='solar'?1:n.kind==='habitat'?2:4;
}
}
g.resonance=Math.round((lit/9)*1e3)/1e3;
g.tYaw+=(+i.mx||0.18)*d*0.65;
g.tPitch=cl(g.tPitch+(+i.mz||0)*d*0.25,0.28,0.72);
g.tDist=cl(14.5-g.resonance*2.2,11.5,15);
const a=1-Math.exp(-5.4*d);
g.camYaw+=(g.tYaw-g.camYaw)*a;g.camPitch+=(g.tPitch-g.camPitch)*a;g.camDist+=(g.tDist-g.camDist)*a;
if(g.lightBridges>=4&&!g.comboLinked){g.comboLinked=true;chime(24);}
if(triad===7&&g.lightBridges>=2&&!g.relicAwakened){g.relicAwakened=true;chime(32);ctrl?.awardHiddenRelic?.();}
if(!g.gardenLit&&(g.chimeBlooms>=8||(g.comboLinked&&g.relicAwakened)||(+s.z||0)>=96)){g.gardenLit=true;ctrl?.recordCheckpointClear?.();}
return g;
}
};
