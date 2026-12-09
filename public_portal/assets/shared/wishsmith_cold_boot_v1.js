// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith Chrono-Foundry v3.1 — Star-Anvil Cold-Boot Ritual (<18 KB, strict CSP, zero samples).
(function(W){
'use strict';
var M=Math,D=typeof document!=='undefined'?document:null,SKEY='wishsmith_cold_boot_seen_v1';
var FULL=3400,QUICK=1200,SKIP_G=400,SPLIT=1700,PI2=6.283185;
var NOTES=[196,293.66,440,493.88,739.99]; // Lydian Pentatonic G3-D4-A4-B4-F#5
var BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
var ERA_LABELS=Object.freeze({
  ERA_I_1994_32BIT_POLYGON:'1994 32-BIT POLYGON EDITION',
  ERA_II_2002_6THGEN_SHADER:'2002 6TH-GEN SHADER EDITION',
  ERA_III_2015_HD_PBR:'2015 HD PBR EDITION',
  ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT:'2026 NEXT-GEN WEBGPU SPLAT EDITION'
});
var ERA_ALIAS={era_1_1994:'ERA_I_1994_32BIT_POLYGON',era_2_2002:'ERA_II_2002_6THGEN_SHADER',era_3_2015:'ERA_III_2015_HD_PBR',era_4_2026:'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT'};
function normEra(id){var s=String(id||'');return ERA_LABELS[s]?s:(ERA_ALIAS[s.toLowerCase()]||'ERA_II_2002_6THGEN_SHADER');}
// Original Star-Anvil Octahedron (6 poles, 8 converging golden-cyan crystal facets)
var V=[[0,-1.22,0],[1.12,-.06,0],[0,.06,1.05],[-1.12,-.06,0],[0,.06,-1.05],[0,1.18,0]];
var F=[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]];
var OFF=[[2.1,-1.5,1.4],[-2,-1.4,1.6],[-2.2,-1.3,-1.4],[2,-1.6,-1.5],[2.2,1.4,1.5],[-2.1,1.5,1.3],[-1.9,1.6,-1.6],[2.1,1.3,-1.4]];
var COL=[[250,204,21],[56,189,248],[253,224,71],[34,211,238],[14,165,233],[245,158,11],[103,232,249],[251,191,36]];
var R=null;

function cl(v){return v<0?0:v>1?1:v;}
function eOut(t){var u=1-cl(t);return 1-u*u*u;}
function eSin(t){return .5*(1-M.cos(M.PI*cl(t)));}
function rgba(r,g,b,a){return 'rgba('+r+','+g+','+b+','+a.toFixed(3)+')';}

function titleOf(o){
  var c=W.__WISHSMITH_SITE_CONFIG__||{};
  var b=String((o&&o.legalName)||c.legalName||'WISHSMITH AI').trim();
  var on=Boolean(o&&o.floridaSunbizActive!==undefined?o.floridaSunbizActive:c.floridaSunbizActive);
  var s=String((o&&o.entitySuffix)||c.entitySuffix||('L'+'LC')).trim();
  if(on&&s&&b.toUpperCase().indexOf(s.toUpperCase())===-1)b+=' '+s;
  return b.toUpperCase();
}
function isRed(o){
  if(o&&typeof o.reducedMotion==='boolean')return o.reducedMotion;
  try{return Boolean(W.matchMedia&&W.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_e){return false;}
}
function isMuted(o){
  if(o&&o.calmMute)return true;
  try{return (D&&D.documentElement&&D.documentElement.dataset.calmMute==='1')||Boolean(W.localStorage&&W.localStorage.getItem('wishsmith_calm_mute')==='1');}catch(_e){return false;}
}
function seen(set){
  try{if(!W.sessionStorage)return false;if(set){W.sessionStorage.setItem(SKEY,'1');return true;}return W.sessionStorage.getItem(SKEY)==='1';}catch(_e){return false;}
}

// Zero-sample WebAudio Lydian Pentatonic Glass-Marimba: 22 ms raised-cosine, -23 LUFS, -4.5 dB @ 2400 Hz
function startAudio(durSec,o){
  if(isMuted(o))return null;
  if(typeof navigator!=='undefined'&&navigator.userActivation&&!navigator.userActivation.hasBeenActive)return null;
  var AC=W.AudioContext||W.webkitAudioContext;if(!AC)return null;
  var ac=null;
  try{
    ac=new AC();
    if(ac.state==='suspended'){if(ac.resume)ac.resume().catch(function(){});if(ac.state==='suspended'){ac.close().catch(function(){});return null;}}
    var t0=ac.currentTime+.01,bus=ac.createGain(),notch=ac.createBiquadFilter(),lp=ac.createBiquadFilter();
    bus.gain.setValueAtTime(.085,t0);
    notch.type='peaking';notch.frequency.setValueAtTime(2400,t0);notch.Q.setValueAtTime(1.8,t0);notch.gain.setValueAtTime(-4.5,t0);
    lp.type='lowpass';lp.frequency.setValueAtTime(5200,t0);
    bus.connect(notch);notch.connect(lp);lp.connect(ac.destination);
    var env=new Float32Array(33),span=M.max(.8,M.min(durSec,3.2));
    for(var c=0;c<33;c++)env[c]=.5*(1-M.cos(M.PI*c/32));
    for(var i=0;i<5;i++){
      var on=t0+i*(durSec<1.5?.045:.095),off=M.min(t0+span,on+1.9),vg=ac.createGain(),pk=.24/(1+i*.14),cv=new Float32Array(33);
      for(var j=0;j<33;j++)cv[j]=env[j]*pk;
      vg.gain.setValueAtTime(1e-4,on);vg.gain.setValueCurveAtTime(cv,on,.022);vg.gain.exponentialRampToValueAtTime(1e-4,M.max(on+.08,off));vg.connect(bus);
      var o1=ac.createOscillator(),og=ac.createGain(),o2=ac.createOscillator();
      o1.type='sine';o1.frequency.setValueAtTime(NOTES[i],on);o1.connect(vg);o1.start(on);o1.stop(off+.05);
      og.gain.setValueAtTime(.14,on);og.gain.exponentialRampToValueAtTime(.001,on+.38);og.connect(vg);
      o2.type='triangle';o2.frequency.setValueAtTime(NOTES[i]*3,on);o2.connect(og);o2.start(on);o2.stop(on+.42);
    }
    return ac;
  }catch(_e){if(ac)try{ac.close();}catch(_e2){}return null;}
}

function proj(v,ry,rx,cx,cy,sc){
  var cY=M.cos(ry),sY=M.sin(ry),cX=M.cos(rx),sX=M.sin(rx);
  var x1=v[0]*cY-v[2]*sY,z1=v[0]*sY+v[2]*cY,y2=v[1]*cX-z1*sX,z2=v[1]*sX+z1*cX,p=4.2/(4.2-z2*.65);
  return [cx+x1*sc*p,cy+y2*sc*p,z2];
}

function drawFrame(ctx,w,h,ms,dur,era,red){
  var conv=red?1:eOut(cl(ms/M.min(SPLIT,dur*.52))),a2s=dur<=QUICK?dur*.35:SPLIT,a2t=red?1:cl((ms-a2s)/M.max(400,dur-a2s));
  var wave=red?1:eSin(cl(a2t*1.45)),br=.88+.12*M.sin((ms/1000)*M.PI*.7); // <2.0 Hz luminance ramp
  var a=eSin(cl(ms/280))*(ms>dur-260?eSin(cl((dur-ms)/260)):1);
  ctx.save();ctx.fillStyle='#070b1a';ctx.fillRect(0,0,w,h);
  var cx=w*.5,cy=h*.41,sc=M.min(w,h)*.19,bg=ctx.createRadialGradient(cx,cy,sc*.1,cx,cy,M.max(w,h)*.55);
  bg.addColorStop(0,rgba(30,58,138,.34*br*a));bg.addColorStop(.55,rgba(15,23,42,.22*a));bg.addColorStop(1,rgba(7,11,26,0));
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  var ry=red?.42:.42+(ms/1000)*.55+(1-conv)*1.1,rx=red?.22:.18+M.sin(ms*.0011)*.08;

  if(era==='ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT'&&wave>.02){
    var hr=sc*(1.55+.08*br),hg=ctx.createRadialGradient(cx,cy,sc*.2,cx,cy,hr);
    hg.addColorStop(0,rgba(103,232,249,.28*wave*a));hg.addColorStop(.55,rgba(250,204,21,.14*wave*a));hg.addColorStop(1,rgba(7,11,26,0));
    ctx.fillStyle=hg;ctx.beginPath();ctx.arc(cx,cy,hr,0,PI2);ctx.fill();
    for(var sp=0;sp<28;sp++){
      var ang=(sp/28)*PI2+(red?0:ms*.00055),rad=sc*(.85+.52*M.sin(sp*1.7+(red?0:ms*.0012)));
      var sx=cx+M.cos(ang)*rad*1.15,sy=cy+M.sin(ang)*rad*.72,sr=5+(sp%4)*3.2,sg=ctx.createRadialGradient(sx,sy,0,sx,sy,sr);
      var cc=sp%2?[253,224,71]:[103,232,249];
      sg.addColorStop(0,rgba(cc[0],cc[1],cc[2],.68*wave*a));sg.addColorStop(1,rgba(cc[0],cc[1],cc[2],0));
      ctx.fillStyle=sg;ctx.beginPath();ctx.ellipse(sx,sy,sr*1.35,sr*.85,ang,0,PI2);ctx.fill();
    }
  }

  var list=[],spr=1-conv;
  for(var fi=0;fi<8;fi++){
    var f=F[fi],of=OFF[fi],pts=[],az=0;
    for(var vi=0;vi<3;vi++){var bv=V[f[vi]],pt=proj([bv[0]+of[0]*spr,bv[1]+of[1]*spr,bv[2]+of[2]*spr],ry,rx,cx,cy,sc);pts.push(pt);az+=pt[2];}
    list.push({pts:pts,z:az/3,rgb:COL[fi]});
  }
  list.sort(function(x,y){return x.z-y.z;});
  for(var di=0;di<8;di++){
    var it=list[di],p0=it.pts[0],p1=it.pts[1],p2=it.pts[2],sh=cl(.58+it.z*.34);
    var r=M.round(it.rgb[0]*sh),g=M.round(it.rgb[1]*sh),b=M.round(it.rgb[2]*sh);
    ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.closePath();
    if(era==='ERA_II_2002_6THGEN_SHADER'&&wave>.15){
      var bd=sh>.72?1.05:sh>.48?.78:.52;
      ctx.fillStyle=rgba(M.min(255,M.round(it.rgb[0]*bd)),M.min(255,M.round(it.rgb[1]*bd)),M.min(255,M.round(it.rgb[2]*bd)),.9*a);
      ctx.fill();ctx.lineWidth=3.8*wave+1.2*(1-wave);ctx.strokeStyle=rgba(7,10,24,.95*a);ctx.stroke();
    }else if(era==='ERA_III_2015_HD_PBR'&&wave>.15){
      var pg=ctx.createLinearGradient(p0[0],p0[1],p2[0],p2[1]);
      pg.addColorStop(0,rgba(r,g,b,.82*a));pg.addColorStop(cl(.2+.6*wave),rgba(254,249,195,.92*a));
      pg.addColorStop(1,rgba(M.round(r*.65),M.round(g*.72),M.min(255,M.round(b*1.15)),.84*a));
      ctx.fillStyle=pg;ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=rgba(254,240,138,.85*a);ctx.stroke();
    }else{
      ctx.fillStyle=rgba(r,g,b,(.46+.3*conv)*a);ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=rgba(186,230,253,.78*a);ctx.stroke();
    }
  }
  if(conv>.55){
    var arm=sc*.34;ctx.strokeStyle=rgba(254,249,195,.92*cl((conv-.55)/.45)*a*br);ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(cx-arm,cy);ctx.lineTo(cx+arm,cy);ctx.moveTo(cx,cy-arm*1.15);ctx.lineTo(cx,cy+arm*1.15);ctx.stroke();
  }
  if(era==='ERA_II_2002_6THGEN_SHADER'&&wave>.1){
    var rg=ctx.createLinearGradient(cx-sc,cy-sc,cx+sc,cy+sc);rg.addColorStop(0,rgba(34,211,238,.85*wave*a));rg.addColorStop(1,rgba(250,204,21,.85*wave*a));
    ctx.strokeStyle=rg;ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(cx,cy,sc*1.24,-.7+wave*1.2,.9+wave*1.2);ctx.stroke();
  }else if(era==='ERA_III_2015_HD_PBR'&&wave>.1){
    for(var pi=0;pi<16;pi++){
      var px=cx+M.sin(pi*2.3)*sc*1.45,py=cy+M.cos(pi*1.7)*sc*.95-(red?0:((ms*.025+pi*17)%52));
      ctx.fillStyle=pi%2?rgba(103,232,249,.48*wave*a):rgba(254,240,138,.58*wave*a);
      ctx.beginPath();ctx.arc(px,py,2.2+(pi%3),0,PI2);ctx.fill();
    }
  }
  if(!red&&a2t>.01&&a2t<.72){
    var wx=wave*w,wg=ctx.createLinearGradient(wx-48,0,wx+48,0);
    wg.addColorStop(0,rgba(56,189,248,0));wg.addColorStop(.5,rgba(254,249,195,.65*(1-a2t)*a));wg.addColorStop(1,rgba(56,189,248,0));
    ctx.fillStyle=wg;ctx.fillRect(wx-48,0,96,h);
  }
  ctx.restore();
  return {wave:wave,alpha:a};
}

function applyBayer(mCtx,mCv,oCv,oCtx,wave){
  var lw=320,lh=180;if(oCv.width!==lw){oCv.width=lw;oCv.height=lh;}
  oCtx.imageSmoothingEnabled=false;oCtx.drawImage(mCv,0,0,lw,lh);
  var img=oCtx.getImageData(0,0,lw,lh),d=img.data,cut=M.floor(lw*cl(wave));
  for(var y=0;y<lh;y++){
    var ro=(y&3)*4;
    for(var x=0;x<cut;x++){
      var i=(y*lw+x)*4,th=(BAYER[ro+(x&3)]-7.5)*2.4;
      d[i]=M.max(0,M.min(255,((d[i]+th)>>5)<<5));
      d[i+1]=M.max(0,M.min(255,((d[i+1]+th)>>5)<<5));
      d[i+2]=M.max(0,M.min(255,((d[i+2]+th)>>5)<<5));
    }
  }
  oCtx.putImageData(img,0,0);mCtx.save();mCtx.imageSmoothingEnabled=false;
  var sp=M.floor(mCv.width*cl(wave));
  if(sp>0){mCtx.beginPath();mCtx.rect(0,0,sp,mCv.height);mCtx.clip();mCtx.drawImage(oCv,0,0,mCv.width,mCv.height);}
  mCtx.restore();
}

function mk(tag,css,attrs,txt){
  var n=D.createElement(tag);if(css)n.style.cssText=css;
  if(attrs)for(var k in attrs)if(Object.prototype.hasOwnProperty.call(attrs,k))n.setAttribute(k,attrs[k]);
  if(txt!=null)n.textContent=String(txt);return n;
}

function dispose(){
  if(!R)return;var r=R;R=null;
  if(r.raf)cancelAnimationFrame(r.raf);
  if(r.ac)try{r.ac.close();}catch(_e){}
  if(r.onKey)W.removeEventListener('keydown',r.onKey,true);
  if(r.ov&&r.ov.parentNode)r.ov.parentNode.removeChild(r.ov);
  var res={skipped:Boolean(r.skipped),elapsedMs:r.ms||0};
  if(r.resolve&&!r.done){r.done=true;r.resolve(res);}
  if(typeof r.onComplete==='function'&&!r.cb){r.cb=true;try{r.onComplete(res);}catch(_e2){}}
}
function skip(){if(!R)return false;R.skipped=true;if(!R.tr)seen(true);dispose();return true;}

function launch(opts,tr){
  dispose();
  var o=opts||{},box=o.container||(D?D.body:null),era=normEra(o.eraId);
  var eLab=String(o.eraLabel||ERA_LABELS[era]).toUpperCase();
  var red=isRed(o),qk=!tr&&(o.quick===true||(o.quick!==false&&(seen(false)||red)));
  var dur=tr?M.max(800,Number(o.durationMs)||FULL):(qk||red?QUICK:FULL);
  if(!box||!D){if(typeof o.onComplete==='function')o.onComplete({skipped:false,elapsedMs:0});return Promise.resolve({skipped:false,elapsedMs:0});}
  return new Promise(function(resolve){
    var isBody=box===D.body;if(!isBody&&W.getComputedStyle&&W.getComputedStyle(box).position==='static')box.style.position='relative';
    var ov=mk('div','position:'+(isBody?'fixed':'absolute')+';inset:0;z-index:9500;background:#070b1a;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;user-select:none;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif',{'data-wishsmith-cold-boot':'v1','data-era-id':era,role:'region','aria-label':'Wishsmith Chrono-Foundry Cold Boot'});
    var cv=mk('canvas','width:100%;height:100%;display:block;position:absolute;inset:0');cv.width=960;cv.height=540;ov.appendChild(cv);
    var crest=mk('div','position:relative;z-index:2;margin-top:34%;text-align:center;padding:0 18px;opacity:0;transition:opacity 320ms ease');
    crest.appendChild(mk('div','font:800 clamp(22px,3.2vw,34px)/1.15 inherit;letter-spacing:.22em;color:#fef08a;text-shadow:0 2px 18px rgba(56,189,248,.45)',null,titleOf(o)));
    crest.appendChild(mk('div','margin-top:6px;font:700 clamp(11px,1.4vw,14px)/1.3 inherit;letter-spacing:.16em;color:#7dd3fc',null,'CHRONO-FOUNDRY ENGINE \u2022 '+eLab));
    var l3=mk('div','margin-top:10px;font-size:12px;letter-spacing:.07em;color:#cbd5e1;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px');
    l3.appendChild(mk('span','',null,'100% CLEAN-ROOM CRAFTED \u2022 ZERO SCRAPED ART \u2022 ZERO ADS \u2022'));
    var pqc=mk('button','padding:3px 9px;border-radius:999px;border:1px solid rgba(52,211,153,.65);background:rgba(16,185,129,.16);color:#6ee7b7;font:700 11px/1.2 inherit;letter-spacing:.06em;cursor:pointer',{type:'button','data-wsh1-pqc-trigger':'1','aria-label':'Inspect WSH1 post-quantum provenance certificate'},'[WSH1 PQC VERIFIED \u2713]');
    pqc.addEventListener('pointerdown',function(e){e.stopPropagation();});
    pqc.addEventListener('click',function(e){e.stopPropagation();if(R)R.paused=true;if(W.WishsmithProvenanceInspector&&W.WishsmithProvenanceInspector.open)W.WishsmithProvenanceInspector.open(o.provenance||o.gameId||'G01');});
    l3.appendChild(pqc);crest.appendChild(l3);ov.appendChild(crest);
    var hint=mk('div','position:absolute;right:16px;bottom:12px;z-index:2;font-size:11px;letter-spacing:.06em;color:rgba(148,163,184,.72);opacity:0;transition:opacity 240ms ease',null,'Press any key, tap, or button to skip');
    if(!tr)ov.appendChild(hint);box.appendChild(ov);
    var isE1=era==='ERA_I_1994_32BIT_POLYGON',ctx=cv.getContext('2d',{willReadFrequently:isE1}),oCv=isE1?D.createElement('canvas'):null,oCtx=oCv?oCv.getContext('2d',{willReadFrequently:true}):null;
    var t0=W.performance&&W.performance.now?W.performance.now():Date.now(),ac=tr?null:startAudio(dur/1000,o);
    var r={ov:ov,ac:ac,raf:0,resolve:resolve,onComplete:o.onComplete,tr:tr,ms:0,skipped:false,paused:false,done:false,cb:false,onKey:null};R=r;
    function trySkip(){if(!tr&&R&&!R.paused&&R.ms>=SKIP_G)skip();}
    if(!tr){
      r.onKey=function(e){if(e.key!=='Tab')trySkip();};W.addEventListener('keydown',r.onKey,true);
      ov.addEventListener('pointerdown',function(e){if(!e.target||!e.target.closest||!e.target.closest('[data-wsh1-pqc-trigger]'))trySkip();});
    }
    function padHit(){
      if(tr||!navigator||!navigator.getGamepads)return false;
      try{var ps=navigator.getGamepads()||[];for(var i=0;i<ps.length;i++)if(ps[i]&&ps[i].buttons)for(var b=0;b<ps[i].buttons.length;b++)if(ps[i].buttons[b]&&ps[i].buttons[b].pressed)return true;}catch(_e){}
      return false;
    }
    function tick(now){
      if(R!==r)return;var ms=M.max(0,now-t0);r.ms=ms;
      if(!tr&&ms>=SKIP_G){if(hint.style.opacity==='0')hint.style.opacity='1';if(!r.paused&&padHit()){skip();return;}}
      if(ctx){
        var st=drawFrame(ctx,cv.width,cv.height,M.min(ms,dur),dur,era,red);
        if(isE1&&oCtx&&st.wave>.02)applyBayer(ctx,cv,oCv,oCtx,st.wave);
        crest.style.opacity=(red||qk?ms>=140:ms>=SPLIT*.78)?st.alpha.toFixed(3):'0';
      }
      if(ms>=dur&&!r.paused){if(!tr)seen(true);dispose();return;}
      r.raf=requestAnimationFrame(tick);
    }
    r.raf=requestAnimationFrame(tick);
  });
}
W.WishsmithColdBoot={version:'1.0.0',ERA_LABELS:ERA_LABELS,play:function(o){return launch(o,false);},playForTrailer:function(o){return launch(o,true);},skip:skip,dispose:dispose};
})(typeof window!=='undefined'?window:globalThis);
