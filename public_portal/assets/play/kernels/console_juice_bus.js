// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Shared PS1/PS2 Console Game-Feel & Combat-Juice Bus (< 6 KB pure MIT math).
const h1=(n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return(x-Math.floor(x))*2-1;};
const n1=(t)=>{const i=Math.floor(t),f=t-i,u=f*f*(3-2*f);return h1(i)*(1-u)+h1(i+1)*u;};
const cl=(v,a,b)=>v<a?a:v>b?b:v;

export function createActionFrameWindow({startupMs=50,activeMs=180,recoveryMs=110,cancelAfterMs=45}={}){
  let st='idle',ms=0;
  return{
    trigger(){if(st==='idle'||(st==='recovery'&&ms>=cancelAfterMs)){st='startup';ms=0;return true;}return false;},
    step(dt){
      if(st==='idle')return st;
      ms+=Math.max(0,dt)*1e3;
      if(st==='startup'&&ms>=startupMs){st='active';ms-=startupMs;}
      if(st==='active'&&ms>=activeMs){st='recovery';ms-=activeMs;}
      if(st==='recovery'&&ms>=recoveryMs){st='idle';ms=0;}
      return st;
    },
    getState:()=>st,isActive:()=>st==='active',
    canCancel:()=>st==='idle'||(st==='recovery'&&ms>=cancelAfterMs),
    reset(){st='idle';ms=0;}
  };
}

export function createConsoleJuiceBus({baseFov=52,maxBoostFovKick=9,maxShakeRad=0.055,calmMode=false}={}){
  let hs=0,tr=0,nt=0,fo=0,calm=Boolean(calmMode);
  const fl=new Map();
  const stepFl=(dm)=>{for(const[m,s]of fl){s.r-=dm;if(s.r<=0){if(m.emissive)m.emissive.setHex(s.h);if('emissiveIntensity'in m)m.emissiveIntensity=s.i;fl.delete(m);}}};
  return{
    setCalmMode(v){calm=Boolean(v);if(calm)tr=Math.min(tr,0.2);},
    triggerHitstop(ms=55){const c=cl(Number(ms)||55,40,75);hs=Math.max(hs,calm?Math.min(42,c):c);},
    consumeFrameDt(raw){
      const dt=cl(Number(raw)||0,0,0.05);stepFl(dt*1e3);
      if(hs>0){hs=Math.max(0,hs-dt*1e3);return{simDt:dt*0.04,frozen:true,hitstopRemainingMs:hs};}
      return{simDt:dt,frozen:false,hitstopRemainingMs:0};
    },
    addTrauma(a=0.35){tr=cl(tr+Number(a)*(calm?0.25:1),0,1);},
    sampleCameraRig(dt,br=0){
      const c=cl(dt,0,0.05);nt+=c*24;tr=Math.max(0,tr-c*1.85);
      const sq=tr*tr,tgt=cl(br,0,1)*(calm?maxBoostFovKick*0.35:maxBoostFovKick);
      fo+=(tgt-fo)*Math.min(1,c*9.5);
      return{shakePitch:maxShakeRad*sq*n1(nt),shakeYaw:maxShakeRad*sq*n1(nt+37.3),shakeRoll:maxShakeRad*1.25*sq*n1(nt+83.7),fovDeg:baseFov+fo,speedLinesAlpha:calm?0:cl((fo/Math.max(1,maxBoostFovKick))*0.65,0,0.65)};
    },
    triggerHitFlash(o,dur=60){
      const m=o?.material||o;if(!m||!m.emissive)return;
      if(!fl.has(m))fl.set(m,{h:m.emissive.getHex(),i:m.emissiveIntensity??1,r:dur});else fl.get(m).r=Math.max(fl.get(m).r,dur);
      m.emissive.setHex(0xffffff);if('emissiveIntensity'in m)m.emissiveIntensity=1.65;
    },
    triggerGamepadRumble({durationMs=95,weakMagnitude=0.35,strongMagnitude=0.55}={}){
      if(calm||typeof navigator==='undefined'||!navigator.getGamepads)return false;
      let ok=false;
      for(const g of navigator.getGamepads()||[]){const a=g?.vibrationActuator;if(a&&typeof a.playEffect==='function'){try{a.playEffect('dual-rumble',{startDelay:0,duration:cl(durationMs,20,400),weakMagnitude:cl(weakMagnitude,0,1),strongMagnitude:cl(strongMagnitude,0,1)});ok=true;}catch(_e){}}}
      return ok;
    },
    createPooledDebrisBurst(THREE,scene,maxN=96){
      const geo=new THREE.BoxGeometry(0.18,0.18,0.18),mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.72});
      const inst=new THREE.InstancedMesh(geo,mat,maxN);inst.frustumCulled=false;inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const d=new THREE.Object3D(),col=new THREE.Color(),pool=Array.from({length:maxN},()=>({x:0,y:-999,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,l:0,m:0.65}));
      let cur=0;for(let i=0;i<maxN;i++){d.position.set(0,-999,0);d.scale.set(1e-3,1e-3,1e-3);d.updateMatrix();inst.setMatrixAt(i,d.matrix);}
      scene.add(inst);
      return{
        spawn(pos,hex=0xf59e0b,cnt=12,spd=5.5){
          col.setHex(hex);
          for(let k=0;k<cnt;k++){const i=cur++%maxN,p=pool[i],a=(k/Math.max(1,cnt))*Math.PI*2+(i%7)*0.19,s=spd*(0.45+((i*37)%10)*0.07);p.x=pos.x;p.y=pos.y;p.z=pos.z;p.vx=Math.cos(a)*s;p.vy=s*0.75+1.8;p.vz=Math.sin(a)*s;p.l=p.m;inst.setColorAt(i,col);}
          if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
        },
        update(dt){
          for(let i=0;i<maxN;i++){const p=pool[i];if(p.l<=0)continue;p.l-=dt;p.vy-=14.5*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rx+=6.5*dt;p.ry+=5.2*dt;const s=p.l>0?Math.max(0.01,p.l/p.m):1e-3;d.position.set(p.x,p.l>0?p.y:-999,p.z);d.rotation.set(p.rx,p.ry,0);d.scale.set(s,s,s);d.updateMatrix();inst.setMatrixAt(i,d.matrix);}
          inst.instanceMatrix.needsUpdate=true;
        },
        dispose(){scene.remove(inst);geo.dispose();mat.dispose();}
      };
    },
    createRibbonTrail(THREE,scene,hex=0xe0f2fe,maxPts=20){
      const arr=new Float32Array(maxPts*6),geo=new THREE.BufferGeometry(),idx=[];
      geo.setAttribute('position',new THREE.BufferAttribute(arr,3));
      for(let i=0;i<maxPts-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
      geo.setIndex(idx);
      const mat=new THREE.MeshBasicMaterial({color:hex,transparent:true,opacity:0.48,side:THREE.DoubleSide,depthWrite:false});
      const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
      return{
        push(l,r){arr.copyWithin(6,0,(maxPts-1)*6);arr[0]=l.x;arr[1]=l.y;arr[2]=l.z;arr[3]=r.x;arr[4]=r.y;arr[5]=r.z;geo.attributes.position.needsUpdate=true;},
        dispose(){scene.remove(mesh);geo.dispose();mat.dispose();}
      };
    },
    dispose(){fl.clear();}
  };
}
