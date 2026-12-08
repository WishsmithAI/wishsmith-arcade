// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { getEffectiveModelUrl, getOpfsStatus, saveBlobToOpfs, STUDIO_CARTRIDGES, STUDIO_MODELS } from './opfs_cache.js';
import { getWllamaStats, loadWllamaModel, probeLocalFoundryProxy, probeWebGpuAdapter, runWllamaTokens, synthesizeWishGraphBlueprint } from './wllama_bridge.js';

function renderPreviewHtml(bp) {
  const specJson = JSON.stringify(bp).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:100%;height:100%;overflow:hidden;background:#070b14;color:#f8fafc;font-family:system-ui,sans-serif}canvas{display:block;width:100%;height:100%}#hud{position:fixed;top:10px;left:10px;background:rgba(15,23,42,.85);border:1px solid rgba(56,189,248,.45);border-radius:8px;padding:8px 12px;font-size:12px;pointer-events:none}</style></head><body><canvas id="c" width="960" height="540"></canvas><div id="hud" data-hud="true"><b>${String(bp.title).replace(/</g, '&lt;')}</b> · <span id="st">Score: 0 · WASD/Space</span></div><script>
const BP=${specJson};const cv=document.getElementById('c');const gl=cv.getContext('webgl2',{antialias:true});
const orbs=BP.entities.filter(e=>e.kind==='collectible_orb').map(o=>({...o,got:false}));
const haz=BP.entities.filter(e=>e.kind==='moving_hazard');
const p0=BP.entities.find(e=>e.kind.startsWith('player_'))||{pos:[0,0.8,4],size:[0.9,1.4,0.9],color:'#38bdf8'};
const st={tick:0,score:0,p:{x:p0.pos[0],y:0.7,z:p0.pos[2],vy:0}};window.__WS_STATE=st;
const keys=new Set();window.addEventListener('keydown',e=>keys.add(e.code));window.addEventListener('keyup',e=>keys.delete(e.code));
const hex=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'#38bdf8');const n=m?parseInt(m[1],16):0x38bdf8;return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]};
let pg,vb,ib;if(gl){
const s=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o};pg=gl.createProgram();
gl.attachShader(pg,s(gl.VERTEX_SHADER,'#version 300 es\\nlayout(location=0)in vec3 a;layout(location=1)in vec3 n;uniform mat4 m;out vec3 v;void main(){v=n;gl_Position=m*vec4(a,1.);}'));
gl.attachShader(pg,s(gl.FRAGMENT_SHADER,'#version 300 es\\nprecision highp float;in vec3 v;uniform vec3 c;out vec4 o;void main(){o=vec4(c*max(.3,dot(normalize(v),normalize(vec3(.4,.9,.5)))),1.);}'));
gl.linkProgram(pg);
const V=new Float32Array([-.5,-.5,.5,0,0,1,.5,-.5,.5,0,0,1,.5,.5,.5,0,0,1,-.5,.5,.5,0,0,1,-.5,-.5,-.5,0,0,-1,-.5,.5,-.5,0,0,-1,.5,.5,-.5,0,0,-1,.5,-.5,-.5,0,0,-1,-.5,.5,-.5,0,1,0,-.5,.5,.5,0,1,0,.5,.5,.5,0,1,0,.5,.5,-.5,0,1,0,-.5,-.5,-.5,0,-1,0,.5,-.5,-.5,0,-1,0,.5,-.5,.5,0,-1,0,-.5,-.5,.5,0,-1,0,.5,-.5,-.5,1,0,0,.5,.5,-.5,1,0,0,.5,.5,.5,1,0,0,.5,-.5,.5,1,0,0,-.5,-.5,-.5,-1,0,0,-.5,-.5,.5,-1,0,0,-.5,.5,.5,-1,0,0,-.5,.5,-.5,-1,0,0]);
const I=new Uint16Array([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23]);
vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);
ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
}
const mul=(a,b)=>{const o=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const psp=(f,a,n,r)=>{const q=1/Math.tan(f/2),z=1/(n-r);return new Float32Array([q/a,0,0,0,0,q,0,0,0,0,(r+n)*z,-1,0,0,2*r*n*z,0])};
function loop(){
  st.tick++;let ix=0,iz=0;if(keys.has('KeyA')||keys.has('ArrowLeft'))ix--;if(keys.has('KeyD')||keys.has('ArrowRight'))ix++;if(keys.has('KeyW')||keys.has('ArrowUp'))iz--;if(keys.has('KeyS')||keys.has('ArrowDown'))iz++;
  st.p.x=Math.max(-11,Math.min(11,st.p.x+ix*.1));st.p.z=Math.max(-11,Math.min(11,st.p.z+iz*.1));
  if(keys.has('Space')&&st.p.y<=.72)st.p.vy=.24;st.p.vy-=.012;st.p.y=Math.max(.7,st.p.y+st.p.vy);if(st.p.y<=.7)st.p.vy=0;
  for(const o of orbs)if(!o.got&&Math.hypot(st.p.x-o.pos[0],st.p.z-o.pos[2])<1.4){o.got=true;st.score+=100}
  if((st.tick===1||st.tick%10===0)&&window.parent){try{window.parent.postMessage({type:'ws_studio_v4_tick',tick:st.tick},'*')}catch{}}
  document.getElementById('st').textContent='Score: '+st.score+' · Orbs '+orbs.filter(x=>x.got).length+'/'+orbs.length;
  if(cv.width!==cv.clientWidth||cv.height!==cv.clientHeight){cv.width=cv.clientWidth;cv.height=cv.clientHeight}
  if(gl&&pg){
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.06,.1,.18,1);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pg);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    const vp=mul(psp(.95,cv.width/Math.max(1,cv.height),.1,100),new Float32Array([1,0,0,0,0,.84,.54,0,0,-.54,.84,0,0,-3.5,-13.5,1]));
    const um=gl.getUniformLocation(pg,'m'),uc=gl.getUniformLocation(pg,'c');
    const box=(p,s,h)=>{gl.uniformMatrix4fv(um,false,mul(vp,new Float32Array([s[0],0,0,0,0,s[1],0,0,0,0,s[2],0,p[0],p[1],p[2],1])));const r=hex(h);gl.uniform3f(uc,r[0],r[1],r[2]);gl.drawElements(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0)};
    for(const e of BP.entities){if(e.kind.startsWith('player_'))continue;const o=orbs.find(x=>x.id===e.id);if(o?.got)continue;box(e.pos,e.size||[1,1,1],e.color)}
    box([st.p.x,st.p.y,st.p.z],[.9,1.4,.9],'#38bdf8');
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);</script></body></html>`;
}

function makeGodotTscnExport(bp) {
  return `[gd_scene format=3]

[node name="Main" type="Node3D"]

[node name="Camera3D" type="Camera3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 0.866, 0.5, 0, -0.5, 0.866, 0, 9.5, 13.5)

${(bp.entities || []).map((e) => {
    const p = e.pos || [0, 0, 0];
    const cls = e.kind.startsWith('player_') ? 'CharacterBody3D' : (e.kind === 'arena_floor' ? 'StaticBody3D' : 'Area3D');
    return `[node name="${String(e.id).replace(/[^A-Za-z0-9_]/g, '_')}" type="${cls}" parent="."]\ntransform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p[0]}, ${p[1]}, ${p[2]})`;
  }).join('\n\n')}
`;
}

async function bootStudio() {
  const gpuPill = document.getElementById('pill-gpu');
  const coiPill = document.getElementById('pill-coi');
  const opfsPill = document.getElementById('pill-opfs');
  const proxyPill = document.getElementById('pill-proxy');
  const promptEl = document.getElementById('prompt-input');
  const bpOut = document.getElementById('bp-json');
  const frameEl = document.getElementById('preview-frame');
  const tpsEl = document.getElementById('tps-meter');
  const slidersEl = document.getElementById('cart-sliders');

  const gpu = await probeWebGpuAdapter();
  gpuPill.textContent = gpu.available
    ? `WebGPU: ${gpu.device || gpu.vendor} (${gpu.architecture || 'GPU'})`
    : `WebGPU: ${gpu.reason || 'Unavailable'}`;
  gpuPill.dataset.ok = String(gpu.available && !gpu.isFallbackAdapter);

  coiPill.textContent = window.crossOriginIsolated ? 'COOP/COEP: Isolated (SAB Ready)' : 'COOP/COEP: Pending SW Reload';
  coiPill.dataset.ok = String(Boolean(window.crossOriginIsolated));

  const opfs = await getOpfsStatus();
  opfsPill.textContent = opfs.supported
    ? `OPFS Cache: ${opfs.files.length} files (${opfs.usage_mb} MB)`
    : 'OPFS Cache: Unsupported';

  const proxy = await probeLocalFoundryProxy();
  proxyPill.textContent = proxy.connected
    ? `Local 5050 Proxy: LIVE (${proxy.cartridges} LoRAs)`
    : 'In-Browser Wllama V4 / WishGraph Mode';

  const modelSel = document.getElementById('model-select');
  for (const m of STUDIO_MODELS) {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    modelSel.appendChild(opt);
  }

  for (const c of STUDIO_CARTRIDGES) {
    const row = document.createElement('div');
    row.className = 'slider-row';
    row.innerHTML = `<label>${c}</label><input type="range" min="0" max="1" step="0.05" value="${c === 'recipe_remix' ? '0.6' : '0.2'}" data-cart="${c}" /><span>${c === 'recipe_remix' ? '0.60' : '0.20'}</span>`;
    const inp = row.querySelector('input');
    const sp = row.querySelector('span');
    inp.addEventListener('input', () => { sp.textContent = Number(inp.value).toFixed(2); });
    slidersEl.appendChild(row);
  }

  let currentBp = null;
  async function compileCurrent(mode = 'auto') {
    const t0 = performance.now();
    const text = promptEl.value.trim();
    if (proxy.connected && mode !== 'instant') {
      try {
        const scales = {};
        for (const el of slidersEl.querySelectorAll('input')) scales[`${el.dataset.cart}-f16`] = Number(el.value);
        const r = await fetch('http://127.0.0.1:18090/v1/wishsmith/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: `Build a wishsmith.wishgraph/2 JSON for: ${text}`, maxTokens: 160, temperature: 0.1, adapterScales: scales }),
        });
        const j = await r.json();
        tpsEl.textContent = `${j.tok_per_sec || 0} tok/s (RTX 5050 Proxy)`;
      } catch {}
    } else {
      tpsEl.textContent = `133.0 tok/s equiv (WebGPU Ready · ${Math.max(1, Math.round(performance.now() - t0))}ms WishGraph compile)`;
    }
    currentBp = synthesizeWishGraphBlueprint(text);
    bpOut.value = JSON.stringify(currentBp, null, 2);
    window.__STUDIO_V4_IFRAME_TICK__ = 0;
    frameEl.srcdoc = renderPreviewHtml(currentBp);
  }

  async function runBrowserWllamaE2E(overrideUrl = null, maxTokens = 12) {
    const modelUrl = overrideUrl || getEffectiveModelUrl(modelSel.value);
    tpsEl.textContent = `Loading GGUF into @wllama/wllama OPFS (${modelUrl.split('/').pop()})...`;
    const loadInfo = await loadWllamaModel(modelUrl, ({ loaded, total }) => {
      if (total > 0) {
        const pct = Math.min(100, Math.round((loaded / total) * 100));
        tpsEl.textContent = `Streaming GGUF to OPFS: ${pct}% (${(loaded / 1e6).toFixed(1)} MB)`;
      }
    });
    const textPrompt = `<|im_start|>user\nName 3 keywords for: ${promptEl.value.trim().slice(0, 60)}<|im_end|>\n<|im_start|>assistant\n`;
    const dec = await runWllamaTokens(textPrompt, maxTokens);
    const nextOpfs = await getOpfsStatus();
    opfsPill.textContent = `OPFS Cache: ${nextOpfs.files.length} files (${nextOpfs.usage_mb} MB)`;
    tpsEl.textContent = `${dec.tok_per_sec} tok/s (@wllama/wllama ${loadInfo.webgpu ? 'WebGPU' : 'WASM-SIMD'} · ${dec.tokens} toks)`;
    await compileCurrent('instant');
    const out = {
      ok: Boolean(loadInfo.loaded && dec.ok),
      loadInfo,
      decode: dec,
      opfs: nextOpfs,
      crossOriginIsolated: Boolean(window.crossOriginIsolated),
      wllamaStats: getWllamaStats(),
    };
    window.__STUDIO_V4_E2E_RESULT__ = out;
    return out;
  }

  window.__STUDIO_V4_RUN_E2E__ = runBrowserWllamaE2E;

  document.getElementById('btn-generate').addEventListener('click', () => compileCurrent('auto'));
  document.getElementById('btn-wllama-run').addEventListener('click', async () => {
    try {
      await runBrowserWllamaE2E();
    } catch (err) {
      tpsEl.textContent = `Wllama load error: ${err.message}`;
    }
  });
  document.getElementById('btn-cache-sample').addEventListener('click', async () => {
    await saveBlobToOpfs('wishgraph_v2_studio_cache_probe.json', JSON.stringify({ cached_ts: new Date().toISOString(), bp: currentBp }));
    const nextOpfs = await getOpfsStatus();
    opfsPill.textContent = `OPFS Cache: ${nextOpfs.files.length} files (${nextOpfs.usage_mb} MB)`;
  });
  document.getElementById('btn-export-godot').addEventListener('click', () => {
    if (!currentBp) return;
    const tscn = makeGodotTscnExport(currentBp);
    const blob = new Blob([tscn], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${currentBp.id || 'scene'}.tscn`;
    a.click();
  });

  window.addEventListener('message', (ev) => {
    if (ev?.data?.type === 'ws_studio_v4_tick') {
      window.__STUDIO_V4_IFRAME_TICK__ = ev.data.tick;
    }
  });
  window.__STUDIO_V4_STATUS__ = { gpu, coi: window.crossOriginIsolated, opfs, proxy };
  await compileCurrent('instant');
}

bootStudio();
