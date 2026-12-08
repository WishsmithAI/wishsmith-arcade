// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 Standard Library Addon (TR-08):
 *   1. Real-Time Modal Collision Foley Synthesizer (`ModalCollisionFoley`)
 *      - 5 physical material modal banks (`wood`, `metal`, `stone`, `glass`, `slime`),
 *        4-8 damped 2-pole digital resonators per bank scaled by Rapier/Godot
 *        collision `impulse_ns`, `mass_kg`, and `hardness`.
 *      - Self-contained <= 3,584 B WebAudio `AudioWorkletProcessor` emitter,
 *        deterministic headless `Float32Array` PCM synthesizer, and Godot 4
 *        `AudioStreamGenerator` GDScript emitter (zero audio sample files).
 *   2. Load-Time 2-Float Gray-Scott Reaction-Diffusion Biome Mask Generator (`GrayScottBiomeMask`)
 *      - Deterministic CPU `Float32Array` PDE solver across 4 biome presets
 *        (`coral_labyrinth`, `moss_spots`, `striated_dunes`, `mitosis_marsh`)
 *        plus WebGL2 GLSL `#version 300 es` and Godot 4 `.gdshader` emitters (zero PNGs).
 *
 * Grounded in modal percussion resonator physics (wustep/instruments@111c43bca3e47e0d44b01ef5a97b0f947a78c8d8, MIT)
 * and 2-float Gray-Scott reaction-diffusion shaders (vidar-game-lab, MIT).
 */

export const AUDIO_WORKLET_MAX_BYTES = 3584;

export const MATERIAL_MODAL_BANKS = Object.freeze({
  glass: Object.freeze([
    Object.freeze({ freq_hz: 2720, decay_s: 0.19, amp_weight: 0.32, inharmonicity: 1.0 }),
    Object.freeze({ freq_hz: 4030, decay_s: 0.15, amp_weight: 0.25, inharmonicity: 1.48 }),
    Object.freeze({ freq_hz: 5340, decay_s: 0.11, amp_weight: 0.18, inharmonicity: 1.96 }),
    Object.freeze({ freq_hz: 6620, decay_s: 0.085, amp_weight: 0.12, inharmonicity: 2.43 }),
    Object.freeze({ freq_hz: 7850, decay_s: 0.06, amp_weight: 0.08, inharmonicity: 2.89 }),
    Object.freeze({ freq_hz: 9100, decay_s: 0.045, amp_weight: 0.05, inharmonicity: 3.35 }),
  ]),
  metal: Object.freeze([
    Object.freeze({ freq_hz: 1120, decay_s: 0.56, amp_weight: 0.28, inharmonicity: 1.0 }),
    Object.freeze({ freq_hz: 2080, decay_s: 0.44, amp_weight: 0.24, inharmonicity: 1.86 }),
    Object.freeze({ freq_hz: 3260, decay_s: 0.34, amp_weight: 0.20, inharmonicity: 2.91 }),
    Object.freeze({ freq_hz: 4480, decay_s: 0.26, amp_weight: 0.14, inharmonicity: 4.00 }),
    Object.freeze({ freq_hz: 5690, decay_s: 0.19, amp_weight: 0.09, inharmonicity: 5.08 }),
    Object.freeze({ freq_hz: 6820, decay_s: 0.13, amp_weight: 0.05, inharmonicity: 6.09 }),
  ]),
  stone: Object.freeze([
    Object.freeze({ freq_hz: 760, decay_s: 0.14, amp_weight: 0.33, inharmonicity: 1.0 }),
    Object.freeze({ freq_hz: 1420, decay_s: 0.11, amp_weight: 0.26, inharmonicity: 1.87 }),
    Object.freeze({ freq_hz: 2190, decay_s: 0.085, amp_weight: 0.19, inharmonicity: 2.88 }),
    Object.freeze({ freq_hz: 2980, decay_s: 0.065, amp_weight: 0.13, inharmonicity: 3.92 }),
    Object.freeze({ freq_hz: 3860, decay_s: 0.050, amp_weight: 0.09, inharmonicity: 5.08 }),
  ]),
  wood: Object.freeze([
    Object.freeze({ freq_hz: 235, decay_s: 0.115, amp_weight: 0.44, inharmonicity: 1.0 }),
    Object.freeze({ freq_hz: 545, decay_s: 0.078, amp_weight: 0.27, inharmonicity: 2.32 }),
    Object.freeze({ freq_hz: 915, decay_s: 0.050, amp_weight: 0.15, inharmonicity: 3.89 }),
    Object.freeze({ freq_hz: 1370, decay_s: 0.032, amp_weight: 0.09, inharmonicity: 5.83 }),
    Object.freeze({ freq_hz: 1860, decay_s: 0.020, amp_weight: 0.05, inharmonicity: 7.91 }),
  ]),
  slime: Object.freeze([
    Object.freeze({ freq_hz: 82, decay_s: 0.24, amp_weight: 0.48, inharmonicity: 1.0 }),
    Object.freeze({ freq_hz: 140, decay_s: 0.18, amp_weight: 0.27, inharmonicity: 1.71 }),
    Object.freeze({ freq_hz: 215, decay_s: 0.13, amp_weight: 0.14, inharmonicity: 2.62 }),
    Object.freeze({ freq_hz: 305, decay_s: 0.085, amp_weight: 0.07, inharmonicity: 3.72 }),
    Object.freeze({ freq_hz: 415, decay_s: 0.055, amp_weight: 0.04, inharmonicity: 5.06 }),
  ]),
});

export const GRAY_SCOTT_BIOME_PRESETS = Object.freeze({
  coral_labyrinth: Object.freeze({
    id: 'coral_labyrinth',
    Du: 0.16,
    Dv: 0.08,
    F: 0.037,
    k: 0.060,
    anisoX: 0.20,
    anisoZ: 0.20,
    paletteLow: '#0f2942',
    paletteHigh: '#38bdf8',
  }),
  moss_spots: Object.freeze({
    id: 'moss_spots',
    Du: 0.16,
    Dv: 0.08,
    F: 0.030,
    k: 0.062,
    anisoX: 0.20,
    anisoZ: 0.20,
    paletteLow: '#1e293b',
    paletteHigh: '#4ade80',
  }),
  striated_dunes: Object.freeze({
    id: 'striated_dunes',
    Du: 0.16,
    Dv: 0.08,
    F: 0.042,
    k: 0.059,
    anisoX: 0.27,
    anisoZ: 0.13,
    paletteLow: '#78350f',
    paletteHigh: '#fbbf24',
  }),
  mitosis_marsh: Object.freeze({
    id: 'mitosis_marsh',
    Du: 0.16,
    Dv: 0.08,
    F: 0.028,
    k: 0.056,
    anisoX: 0.20,
    anisoZ: 0.20,
    paletteLow: '#134e4a',
    paletteHigh: '#2dd4bf',
  }),
});

function clampNum(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
}

export function scaleModalParameters(
  materialName = 'wood',
  { impulse_ns = 6.0, mass_kg = 2.0, hardness = 0.7, sampleRate = 22050 } = {}
) {
  const key = Object.prototype.hasOwnProperty.call(MATERIAL_MODAL_BANKS, materialName)
    ? materialName
    : 'wood';
  const bank = MATERIAL_MODAL_BANKS[key];
  const sr = clampNum(sampleRate, 8000, 96000, 22050);
  const imp = clampNum(impulse_ns, 0.05, 1000, 6.0);
  const mass = clampNum(mass_kg, 0.05, 500, 2.0);
  const hard = clampNum(hardness, 0.05, 1.0, 0.7);

  // Heavier bodies shift modal pitch down and ring slightly longer; harder impacts produce sharper contact impulses
  const pitchScale = Math.pow(2.0 / mass, 0.20) * (0.90 + 0.20 * hard);
  const decayScale = Math.pow(mass / 2.0, 0.12) * (0.85 + 0.25 * hard);
  const overallDrive = Math.tanh(imp / 10.0) * 0.55;
  const nyquistGuardHz = sr * 0.455;
  const contactSamples = Math.max(1, Math.round(1 + (1.0 - hard) * (1.0 - hard) * (sr * 0.0022)));

  const modes = [];
  for (let i = 0; i < bank.length; i++) {
    const m = bank[i];
    const stretch = 1.0 + (m.inharmonicity - 1.0) * 0.035 * hard;
    const freqHz = Math.min(nyquistGuardHz, Math.max(35, m.freq_hz * pitchScale * stretch));
    const decaySec = Math.max(0.010, m.decay_s * decayScale);
    const omega = (2.0 * Math.PI * freqHz) / sr;
    const r = Math.min(0.99985, Math.exp(-6.907755 / (decaySec * sr)));
    const a1 = 2.0 * r * Math.cos(omega);
    const a2 = r * r;
    const brightness = Math.pow(0.55 + 0.45 * hard, i * 0.42);
    const gain = (overallDrive * m.amp_weight * brightness) / Math.sqrt(contactSamples);
    modes.push({
      freq_hz: freqHz,
      decay_s: decaySec,
      r,
      omega,
      a1,
      a2,
      gain,
    });
  }

  return {
    material: key,
    sampleRate: sr,
    impulse_ns: imp,
    mass_kg: mass,
    hardness: hard,
    contactSamples,
    modes,
  };
}

/**
 * Deterministic headless PCM synthesizer using 2-pole digital resonators:
 *   y[n] = 2 * r * cos(omega) * y[n-1] - r^2 * y[n-2] + g * x[n]
 * Returns a mono Float32Array guaranteed free of NaN/Infinity with peak strictly < 0 dBFS (< 1.0).
 */
export function synthesizeModalCollisionPcm(event = {}, sampleRate = 22050) {
  const sr = clampNum(sampleRate, 8000, 96000, 22050);
  const spec = scaleModalParameters(event?.material || 'wood', {
    impulse_ns: event?.impulse_ns,
    mass_kg: event?.mass_kg,
    hardness: event?.hardness,
    sampleRate: sr,
  });

  const maxDecay = Math.max(...spec.modes.map((m) => m.decay_s));
  const durationSec = clampNum(event?.duration_s, 0.08, 1.5, Math.min(0.65, Math.max(0.18, maxDecay * 1.25)));
  const totalSamples = Math.max(256, Math.round(durationSec * sr));
  const out = new Float32Array(totalSamples);

  const numModes = spec.modes.length;
  const y1 = new Float64Array(numModes);
  const y2 = new Float64Array(numModes);
  const contactN = spec.contactSamples;

  let lcg = (0x9e3779b9 ^ Math.round(spec.impulse_ns * 131) ^ Math.round(spec.hardness * 997)) >>> 0;
  let peakAbs = 0;

  for (let n = 0; n < totalSamples; n++) {
    let x = 0;
    if (n < contactN) {
      const halfSine = Math.sin((Math.PI * (n + 0.5)) / contactN);
      lcg = (Math.imul(lcg, 1664525) + 1013904223) >>> 0;
      const microNoise = ((lcg >>> 8) / 8388608.0 - 1.0) * 0.04 * spec.hardness;
      x = halfSine * (1.0 + microNoise);
    }

    let sample = 0;
    for (let m = 0; m < numModes; m++) {
      const md = spec.modes[m];
      const yn = md.a1 * y1[m] - md.a2 * y2[m] + md.gain * x;
      y2[m] = y1[m];
      y1[m] = yn;
      sample += yn;
    }

    // Smooth headroom ceiling strictly below 0 dBFS (< 0.92 linear = -0.72 dBFS)
    const limited = Math.abs(sample) > 0.75 ? 0.92 * Math.tanh(sample / 0.92) : sample;
    out[n] = Number.isFinite(limited) ? limited : 0;
    const absVal = Math.abs(out[n]);
    if (absVal > peakAbs) peakAbs = absVal;
  }

  if (peakAbs >= 0.96) {
    const norm = 0.90 / peakAbs;
    for (let n = 0; n < totalSamples; n++) {
      out[n] *= norm;
    }
  }

  return out;
}

/**
 * Computes exact DFT magnitude-weighted spectral centroid (Hz) for headless material verification.
 */
export function computeSpectralCentroidHz(pcmBuffer, sampleRate = 22050) {
  if (!(pcmBuffer instanceof Float32Array) || pcmBuffer.length === 0) return 0;
  const N = Math.min(2048, pcmBuffer.length);
  const half = N >>> 1;
  let weightedFreqSum = 0;
  let magSum = 0;
  const twoPiOverN = (2.0 * Math.PI) / N;

  for (let k = 1; k < half; k++) {
    let re = 0;
    let im = 0;
    const wk = twoPiOverN * k;
    for (let n = 0; n < N; n++) {
      // Hann window suppresses spectral leakage across materials
      const win = 0.5 * (1.0 - Math.cos(twoPiOverN * n));
      const s = pcmBuffer[n] * win;
      const ang = wk * n;
      re += s * Math.cos(ang);
      im -= s * Math.sin(ang);
    }
    const pwr = re * re + im * im;
    const freqHz = (k * sampleRate) / N;
    weightedFreqSum += freqHz * pwr;
    magSum += pwr;
  }

  return magSum > 1e-12 ? weightedFreqSum / magSum : 0;
}

/**
 * Emits a self-contained <= 3,584 B WebAudio AudioWorkletProcessor JS source string
 * implementing 5-material 2-pole modal collision synthesis with zero external audio samples.
 */
export function emitModalFoleyAudioWorkletSource() {
  return `// SPDX-License-Identifier: MIT
const BANKS={
glass:[[2720,.19,.32],[4030,.15,.25],[5340,.11,.18],[6620,.085,.12],[7850,.06,.08],[9100,.045,.05]],
metal:[[1120,.56,.28],[2080,.44,.24],[3260,.34,.2],[4480,.26,.14],[5690,.19,.09],[6820,.13,.05]],
stone:[[760,.14,.33],[1420,.11,.26],[2190,.085,.19],[2980,.065,.13],[3860,.05,.09]],
wood:[[235,.115,.44],[545,.078,.27],[915,.05,.15],[1370,.032,.09],[1860,.02,.05]],
slime:[[82,.24,.48],[140,.18,.27],[215,.13,.14],[305,.085,.07],[415,.055,.04]]
};
class ModalFoleyWorkletProcessor extends AudioWorkletProcessor{
constructor(){
super();
this.voices=[];
this.port.onmessage=(ev)=>this.trigger(ev&&ev.data||{});
}
trigger(d){
const sr=typeof sampleRate==="number"&&sampleRate>0?sampleRate:44100;
const b=BANKS[d.material]||BANKS.wood;
const imp=Math.min(1e3,Math.max(.05,+d.impulse_ns||6));
const mass=Math.min(500,Math.max(.05,+d.mass_kg||2));
const hard=Math.min(1,Math.max(.05,+d.hardness||.7));
const pScale=Math.pow(2/mass,.2)*(.9+.2*hard);
const dScale=Math.pow(mass/2,.12)*(.85+.25*hard);
const drive=Math.tanh(imp/10)*.55;
const cLen=Math.max(1,Math.round(1+(1-hard)*(1-hard)*sr*.0022));
const modes=[];
for(let i=0;i<b.length;i++){
const f=Math.min(sr*.455,Math.max(35,b[i][0]*pScale));
const dec=Math.max(.01,b[i][1]*dScale);
const r=Math.min(.99985,Math.exp(-6.9078/(dec*sr)));
const w=6.2831853*f/sr;
const br=Math.pow(.55+.45*hard,i*.42);
modes.push({a1:2*r*Math.cos(w),a2:r*r,g:drive*b[i][2]*br/Math.sqrt(cLen),y1:0,y2:0});
}
if(this.voices.length>=12)this.voices.shift();
this.voices.push({n:0,cLen,ttl:Math.round(sr*.75),modes});
}
process(_in,outputs){
const out=outputs[0];
if(!out||!out[0])return true;
const ch0=out[0];
for(let i=0;i<ch0.length;i++){
let s=0;
for(let v=this.voices.length-1;v>=0;v--){
const vc=this.voices[v];
const x=vc.n<vc.cLen?Math.sin(3.14159265*(vc.n+.5)/vc.cLen):0;
let vs=0;
for(let m=0;m<vc.modes.length;m++){
const md=vc.modes[m];
const yn=md.a1*md.y1-md.a2*md.y2+md.g*x;
md.y2=md.y1;md.y1=yn;vs+=yn;
}
vc.n++;s+=vs;
if(vc.n>=vc.ttl)this.voices.splice(v,1);
}
const lim=Math.abs(s)>.75?.92*Math.tanh(s/.92):s;
ch0[i]=Number.isFinite(lim)?lim:0;
for(let c=1;c<out.length;c++)out[c][i]=ch0[i];
}
return true;
}
}
registerProcessor("wishsmith-modal-foley",ModalFoleyWorkletProcessor);
`;
}

/**
 * Emits a Godot 4.4.1 ClassDB-valid AudioStreamGenerator script matching WebAudio 2-pole resonators.
 */
export function emitGodot4ModalFoleyGdscript() {
  return `# SPDX-License-Identifier: MIT
extends AudioStreamPlayer3D

@export var mix_rate_hz: float = 22050.0
@export var buffer_length_sec: float = 0.12

var _playback: AudioStreamGeneratorPlayback = null
var _voices: Array = []

const MODAL_BANKS: Dictionary = {
	"glass": [[2720.0, 0.19, 0.32], [4030.0, 0.15, 0.25], [5340.0, 0.11, 0.18], [6620.0, 0.085, 0.12], [7850.0, 0.06, 0.08], [9100.0, 0.045, 0.05]],
	"metal": [[1120.0, 0.56, 0.28], [2080.0, 0.44, 0.24], [3260.0, 0.34, 0.20], [4480.0, 0.26, 0.14], [5690.0, 0.19, 0.09], [6820.0, 0.13, 0.05]],
	"stone": [[760.0, 0.14, 0.33], [1420.0, 0.11, 0.26], [2190.0, 0.085, 0.19], [2980.0, 0.065, 0.13], [3860.0, 0.05, 0.09]],
	"wood": [[235.0, 0.115, 0.44], [545.0, 0.078, 0.27], [915.0, 0.05, 0.15], [1370.0, 0.032, 0.09], [1860.0, 0.02, 0.05]],
	"slime": [[82.0, 0.24, 0.48], [140.0, 0.18, 0.27], [215.0, 0.13, 0.14], [305.0, 0.085, 0.07], [415.0, 0.055, 0.04]]
}

func _ready() -> void:
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = mix_rate_hz
	gen.buffer_length = buffer_length_sec
	stream = gen
	play()
	_playback = get_stream_playback() as AudioStreamGeneratorPlayback

func trigger_collision(material_key: String, impulse_ns: float = 6.0, mass_kg: float = 2.0, hardness: float = 0.7) -> void:
	var bank: Array = MODAL_BANKS.get(material_key, MODAL_BANKS["wood"])
	var imp: float = clampf(impulse_ns, 0.05, 1000.0)
	var mass: float = clampf(mass_kg, 0.05, 500.0)
	var hard: float = clampf(hardness, 0.05, 1.0)
	var p_scale: float = pow(2.0 / mass, 0.20) * (0.90 + 0.20 * hard)
	var d_scale: float = pow(mass / 2.0, 0.12) * (0.85 + 0.25 * hard)
	var drive: float = tanh(imp / 10.0) * 0.55
	var c_len: int = maxi(1, int(roundf(1.0 + (1.0 - hard) * (1.0 - hard) * mix_rate_hz * 0.0022)))
	var modes: Array = []
	for i in range(bank.size()):
		var row: Array = bank[i]
		var f: float = minf(mix_rate_hz * 0.455, maxf(35.0, float(row[0]) * p_scale))
		var dec: float = maxf(0.01, float(row[1]) * d_scale)
		var r: float = minf(0.99985, exp(-6.9078 / (dec * mix_rate_hz)))
		var w: float = TAU * f / mix_rate_hz
		var br: float = pow(0.55 + 0.45 * hard, float(i) * 0.42)
		modes.append({
			"a1": 2.0 * r * cos(w),
			"a2": r * r,
			"g": drive * float(row[2]) * br / sqrt(float(c_len)),
			"y1": 0.0,
			"y2": 0.0
		})
	if _voices.size() >= 12:
		_voices.pop_front()
	_voices.append({"n": 0, "c_len": c_len, "ttl": int(mix_rate_hz * 0.75), "modes": modes})

func _process(_delta: float) -> void:
	if _playback == null:
		return
	var avail: int = _playback.get_frames_available()
	for _frame in range(avail):
		var s: float = 0.0
		var v_idx: int = _voices.size() - 1
		while v_idx >= 0:
			var vc: Dictionary = _voices[v_idx]
			var n: int = int(vc["n"])
			var c_len: int = int(vc["c_len"])
			var x: float = sin(PI * (float(n) + 0.5) / float(c_len)) if n < c_len else 0.0
			var modes: Array = vc["modes"]
			var vs: float = 0.0
			for m in range(modes.size()):
				var md: Dictionary = modes[m]
				var yn: float = float(md["a1"]) * float(md["y1"]) - float(md["a2"]) * float(md["y2"]) + float(md["g"]) * x
				md["y2"] = md["y1"]
				md["y1"] = yn
				vs += yn
			vc["n"] = n + 1
			s += vs
			if n + 1 >= int(vc["ttl"]):
				_voices.remove_at(v_idx)
			v_idx -= 1
		var lim: float = 0.92 * tanh(s / 0.92) if absf(s) > 0.75 else s
		_playback.push_frame(Vector2(lim, lim))
`;
}

export class ModalCollisionFoley {
  constructor({ sampleRate = 22050 } = {}) {
    this.sampleRate = clampNum(sampleRate, 8000, 96000, 22050);
  }

  static listMaterials() {
    return Object.keys(MATERIAL_MODAL_BANKS);
  }

  scaleEvent(event = {}) {
    return scaleModalParameters(event?.material || 'wood', {
      impulse_ns: event?.impulse_ns,
      mass_kg: event?.mass_kg,
      hardness: event?.hardness,
      sampleRate: this.sampleRate,
    });
  }

  synthesizePcm(event = {}) {
    return synthesizeModalCollisionPcm(event, this.sampleRate);
  }

  emitAudioWorkletSource() {
    return emitModalFoleyAudioWorkletSource();
  }

  emitGodot4Gdscript() {
    return emitGodot4ModalFoleyGdscript();
  }
}

// ============================================================================
// DELIVERABLE 2B: Load-Time 2-Float Gray-Scott Reaction-Diffusion Biome Mask
// ============================================================================

export class GrayScottBiomeMask {
  constructor({ width = 48, height = 48, preset = 'coral_labyrinth', seed = 1337 } = {}) {
    this.width = Math.max(16, Math.min(512, Math.round(Number(width) || 48)));
    this.height = Math.max(16, Math.min(512, Math.round(Number(height) || 48)));
    this.presetId = Object.prototype.hasOwnProperty.call(GRAY_SCOTT_BIOME_PRESETS, preset)
      ? preset
      : 'coral_labyrinth';
    this.params = GRAY_SCOTT_BIOME_PRESETS[this.presetId];
    this.seed = (Number(seed) || 1337) >>> 0;

    const total = this.width * this.height;
    this.u = new Float32Array(total);
    this.v = new Float32Array(total);
    this._uNext = new Float32Array(total);
    this._vNext = new Float32Array(total);
    this.stepsRun = 0;
    this.reset(this.seed);
  }

  static listPresets() {
    return Object.keys(GRAY_SCOTT_BIOME_PRESETS);
  }

  reset(seed = this.seed) {
    this.seed = (Number(seed) || 1337) >>> 0;
    this.u.fill(1.0);
    this.v.fill(0.0);
    this.stepsRun = 0;

    let s = (this.seed ^ 0x6d2b79f5) >>> 0;
    const nextRand = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296.0;
    };

    // Seed deterministic organic nucleation patches across the torus domain
    const patchCount = 7;
    for (let p = 0; p < patchCount; p++) {
      const cx = Math.floor(nextRand() * this.width);
      const cy = Math.floor(nextRand() * this.height);
      const rx = 2 + Math.floor(nextRand() * 3);
      const ry = 2 + Math.floor(nextRand() * 3);
      for (let dy = -ry; dy <= ry; dy++) {
        const y = (cy + dy + this.height) % this.height;
        for (let dx = -rx; dx <= rx; dx++) {
          const x = (cx + dx + this.width) % this.width;
          const idx = y * this.width + x;
          this.u[idx] = 0.50 + (nextRand() - 0.5) * 0.04;
          this.v[idx] = 0.25 + (nextRand() - 0.5) * 0.04;
        }
      }
    }
  }

  /**
   * Advances the 2-float Gray-Scott reaction-diffusion PDE on a periodic domain:
   *   du/dt = Du * lap(u) - u * v^2 + F * (1 - u)
   *   dv/dt = Dv * lap(v) + u * v^2 - (F + k) * v
   */
  step(iterations = 240, dt = 1.0) {
    const iters = Math.max(1, Math.min(4000, Math.round(Number(iterations) || 1)));
    const hDt = clampNum(dt, 0.05, 1.05, 1.0);
    const W = this.width;
    const H = this.height;
    const { Du, Dv, F, k, anisoX, anisoZ } = this.params;
    const wx = anisoX;
    const wz = anisoZ;
    const wd = 0.05;
    const centerW = -(2.0 * wx + 2.0 * wz + 4.0 * wd);

    for (let stepIdx = 0; stepIdx < iters; stepIdx++) {
      const u = this.u;
      const v = this.v;
      const uOut = this._uNext;
      const vOut = this._vNext;

      for (let y = 0; y < H; y++) {
        const ym = y === 0 ? H - 1 : y - 1;
        const yp = y === H - 1 ? 0 : y + 1;
        const row = y * W;
        const rowM = ym * W;
        const rowP = yp * W;

        for (let x = 0; x < W; x++) {
          const xm = x === 0 ? W - 1 : x - 1;
          const xp = x === W - 1 ? 0 : x + 1;
          const idx = row + x;

          const uc = u[idx];
          const vc = v[idx];

          const lapU =
            centerW * uc +
            wx * (u[row + xm] + u[row + xp]) +
            wz * (u[rowM + x] + u[rowP + x]) +
            wd * (u[rowM + xm] + u[rowM + xp] + u[rowP + xm] + u[rowP + xp]);

          const lapV =
            centerW * vc +
            wx * (v[row + xm] + v[row + xp]) +
            wz * (v[rowM + x] + v[rowP + x]) +
            wd * (v[rowM + xm] + v[rowM + xp] + v[rowP + xm] + v[rowP + xp]);

          const uvv = uc * vc * vc;
          const nextU = uc + hDt * (Du * lapU - uvv + F * (1.0 - uc));
          const nextV = vc + hDt * (Dv * lapV + uvv - (F + k) * vc);

          uOut[idx] = nextU < 0.0 ? 0.0 : nextU > 1.0 ? 1.0 : nextU;
          vOut[idx] = nextV < 0.0 ? 0.0 : nextV > 1.0 ? 1.0 : nextV;
        }
      }

      this.u = uOut;
      this.v = vOut;
      this._uNext = u;
      this._vNext = v;
      this.stepsRun++;
    }
    return this;
  }

  /**
   * Extracts a normalized [0, 1] procedural biome splat mask with zero PNG dependencies.
   */
  toBiomeMaskFloat32() {
    const n = this.v.length;
    const mask = new Float32Array(n);
    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < n; i++) {
      const val = this.v[i];
      if (val < minV) minV = val;
      if (val > maxV) maxV = val;
    }
    const span = maxV - minV;
    if (span <= 1e-8) {
      return mask;
    }
    for (let i = 0; i < n; i++) {
      mask[i] = (this.v[i] - minV) / span;
    }
    return mask;
  }

  stats() {
    const n = this.v.length;
    let sumV = 0;
    let minV = Infinity;
    let maxV = -Infinity;
    let nonFinite = 0;
    for (let i = 0; i < n; i++) {
      const val = this.v[i];
      const uVal = this.u[i];
      if (!Number.isFinite(val) || !Number.isFinite(uVal)) {
        nonFinite++;
        continue;
      }
      sumV += val;
      if (val < minV) minV = val;
      if (val > maxV) maxV = val;
    }
    const meanV = sumV / Math.max(1, n);
    let varAcc = 0;
    for (let i = 0; i < n; i++) {
      const d = this.v[i] - meanV;
      varAcc += d * d;
    }
    const varianceV = varAcc / Math.max(1, n);
    return {
      preset: this.presetId,
      width: this.width,
      height: this.height,
      stepsRun: this.stepsRun,
      nonFinite,
      minV,
      maxV,
      meanV,
      varianceV,
      stdDevV: Math.sqrt(varianceV),
    };
  }
}

export function generateGrayScottBiomeMask({
  preset = 'coral_labyrinth',
  width = 48,
  height = 48,
  steps = 260,
  seed = 1337,
} = {}) {
  const solver = new GrayScottBiomeMask({ width, height, preset, seed });
  solver.step(steps, 1.0);
  return {
    preset: solver.presetId,
    width: solver.width,
    height: solver.height,
    u: solver.u,
    v: solver.v,
    mask: solver.toBiomeMaskFloat32(),
    stats: solver.stats(),
  };
}

/**
 * Emits a WebGL2 GLSL ES 3.00 fragment shader for 2-float RG32F/RG16F Gray-Scott
 * load-time reaction-diffusion stepping (uPassMode == 0) & procedural terrain splatting (uPassMode == 1).
 */
export function emitWebGl2GrayScottShader(preset = 'coral_labyrinth') {
  const p = GRAY_SCOTT_BIOME_PRESETS[preset] || GRAY_SCOTT_BIOME_PRESETS.coral_labyrinth;
  const centerW = -(2.0 * p.anisoX + 2.0 * p.anisoZ + 0.2);
  return `#version 300 es
// SPDX-License-Identifier: MIT
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uStateTex;
uniform vec2 uTexelSize;
uniform int uPassMode;
uniform float uDt;
uniform float uDu;
uniform float uDv;
uniform float uFeed;
uniform float uKill;

const float DEF_DU = ${p.Du.toFixed(4)};
const float DEF_DV = ${p.Dv.toFixed(4)};
const float DEF_F = ${p.F.toFixed(4)};
const float DEF_K = ${p.k.toFixed(4)};
const float WX = ${p.anisoX.toFixed(4)};
const float WZ = ${p.anisoZ.toFixed(4)};
const float CENTER_W = ${centerW.toFixed(4)};

void main() {
  vec2 uv = fract(vUv);
  vec2 c = texture(uStateTex, uv).rg;
  if (uPassMode == 0) {
    vec2 dx = vec2(uTexelSize.x, 0.0);
    vec2 dz = vec2(0.0, uTexelSize.y);
    vec2 lap = CENTER_W * c
      + WX * (texture(uStateTex, fract(uv - dx)).rg + texture(uStateTex, fract(uv + dx)).rg)
      + WZ * (texture(uStateTex, fract(uv - dz)).rg + texture(uStateTex, fract(uv + dz)).rg)
      + 0.05 * (
        texture(uStateTex, fract(uv - dx - dz)).rg +
        texture(uStateTex, fract(uv + dx - dz)).rg +
        texture(uStateTex, fract(uv - dx + dz)).rg +
        texture(uStateTex, fract(uv + dx + dz)).rg
      );
    float du = uDu > 0.0 ? uDu : DEF_DU;
    float dv = uDv > 0.0 ? uDv : DEF_DV;
    float f = uFeed > 0.0 ? uFeed : DEF_F;
    float k = uKill > 0.0 ? uKill : DEF_K;
    float dt = uDt > 0.0 ? uDt : 1.0;
    float uvv = c.r * c.g * c.g;
    float nextU = clamp(c.r + dt * (du * lap.r - uvv + f * (1.0 - c.r)), 0.0, 1.0);
    float nextV = clamp(c.g + dt * (dv * lap.g + uvv - (f + k) * c.g), 0.0, 1.0);
    fragColor = vec4(nextU, nextV, 0.0, 1.0);
  } else {
    float mask = smoothstep(0.08, 0.36, c.g);
    vec3 lowBiome = vec3(0.11, 0.19, 0.26);
    vec3 highBiome = vec3(0.24, 0.72, 0.56);
    fragColor = vec4(mix(lowBiome, highBiome, mask), mask);
  }
}
`;
}

/**
 * Emits a Godot 4 `.gdshader` matching the 2-float Gray-Scott PDE & procedural biome splat mask.
 */
export function emitGodot4GrayScottGdshader(preset = 'coral_labyrinth') {
  const p = GRAY_SCOTT_BIOME_PRESETS[preset] || GRAY_SCOTT_BIOME_PRESETS.coral_labyrinth;
  const centerW = -(2.0 * p.anisoX + 2.0 * p.anisoZ + 0.2);
  return `// SPDX-License-Identifier: MIT
shader_type canvas_item;

uniform sampler2D state_tex : repeat_enable, filter_linear;
uniform vec2 texel_size = vec2(0.015625, 0.015625);
uniform int pass_mode = 0;
uniform float dt = 1.0;
uniform float diff_u = ${p.Du.toFixed(4)};
uniform float diff_v = ${p.Dv.toFixed(4)};
uniform float feed_rate = ${p.F.toFixed(4)};
uniform float kill_rate = ${p.k.toFixed(4)};

const float WX = ${p.anisoX.toFixed(4)};
const float WZ = ${p.anisoZ.toFixed(4)};
const float CENTER_W = ${centerW.toFixed(4)};

void fragment() {
	vec2 uv = fract(UV);
	vec2 c = texture(state_tex, uv).rg;
	if (pass_mode == 0) {
		vec2 dx = vec2(texel_size.x, 0.0);
		vec2 dz = vec2(0.0, texel_size.y);
		vec2 lap = CENTER_W * c
			+ WX * (texture(state_tex, fract(uv - dx)).rg + texture(state_tex, fract(uv + dx)).rg)
			+ WZ * (texture(state_tex, fract(uv - dz)).rg + texture(state_tex, fract(uv + dz)).rg)
			+ 0.05 * (
				texture(state_tex, fract(uv - dx - dz)).rg +
				texture(state_tex, fract(uv + dx - dz)).rg +
				texture(state_tex, fract(uv - dx + dz)).rg +
				texture(state_tex, fract(uv + dx + dz)).rg
			);
		float uvv = c.r * c.g * c.g;
		float next_u = clamp(c.r + dt * (diff_u * lap.r - uvv + feed_rate * (1.0 - c.r)), 0.0, 1.0);
		float next_v = clamp(c.g + dt * (diff_v * lap.g + uvv - (feed_rate + kill_rate) * c.g), 0.0, 1.0);
		COLOR = vec4(next_u, next_v, 0.0, 1.0);
	} else {
		float biome_mask = smoothstep(0.08, 0.36, c.g);
		vec3 low_col = vec3(0.11, 0.19, 0.26);
		vec3 high_col = vec3(0.24, 0.72, 0.56);
		COLOR = vec4(mix(low_col, high_col, biome_mask), biome_mask);
	}
}
`;
}

// ============================================================================
// Standard WishGraph v2 Addon Contract Exports
// ============================================================================

export const meta = {
  id: 'procedural_modal_foley_and_rd',
  version: '2.0.0',
  title: 'Modal Collision Foley Synthesizer & 2-Float Gray-Scott Biome Mask Addon',
  tags: ['audio_worklet', 'modal_foley', 'gray_scott', 'reaction_diffusion', 'zero_png', 'dual-target'],
};

export const schema = {
  defaultMaterial: {
    type: 'string',
    default: 'wood',
    enum: ['wood', 'metal', 'stone', 'glass', 'slime'],
    doc: 'Default physical collision modal bank.',
  },
  biomePreset: {
    type: 'string',
    default: 'coral_labyrinth',
    enum: ['coral_labyrinth', 'moss_spots', 'striated_dunes', 'mitosis_marsh'],
    doc: '2-float Gray-Scott reaction-diffusion load-time terrain splat preset.',
  },
  maskResolution: {
    type: 'number',
    default: 48,
    min: 16,
    max: 256,
    doc: 'Square grid resolution of the procedural Gray-Scott biome mask.',
  },
  rdSteps: {
    type: 'number',
    default: 240,
    min: 20,
    max: 1000,
    doc: 'Load-time Gray-Scott PDE integration iterations.',
  },
};

export const autodoc = `# procedural_modal_foley_and_rd (v2.0.0)

Zero-sample modal physical collision foley (\`wood\`, \`metal\`, \`stone\`, \`glass\`, \`slime\`)
via \`<= 3.5 KB\` WebAudio \`AudioWorkletProcessor\` + Godot 4 \`AudioStreamGenerator\`, paired with
load-time 2-float Gray-Scott reaction-diffusion biome splat masks (zero PNG textures).
`;

export function validate(raw) {
  const errors = [];
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) {
    errors.push('params must be a plain object');
  }
  const params = {
    defaultMaterial: schema.defaultMaterial.default,
    biomePreset: schema.biomePreset.default,
    maskResolution: schema.maskResolution.default,
    rdSteps: schema.rdSteps.default,
  };
  if (src.defaultMaterial !== undefined) {
    if (!schema.defaultMaterial.enum.includes(src.defaultMaterial)) {
      errors.push('defaultMaterial must be one of wood, metal, stone, glass, slime');
    } else {
      params.defaultMaterial = src.defaultMaterial;
    }
  }
  if (src.biomePreset !== undefined) {
    if (!schema.biomePreset.enum.includes(src.biomePreset)) {
      errors.push('biomePreset must be a valid Gray-Scott biome preset');
    } else {
      params.biomePreset = src.biomePreset;
    }
  }
  if (src.maskResolution !== undefined) {
    if (typeof src.maskResolution !== 'number' || !Number.isFinite(src.maskResolution) || src.maskResolution < 16 || src.maskResolution > 256) {
      errors.push('maskResolution out of range [16, 256]');
    } else {
      params.maskResolution = Math.round(src.maskResolution);
    }
  }
  if (src.rdSteps !== undefined) {
    if (typeof src.rdSteps !== 'number' || !Number.isFinite(src.rdSteps) || src.rdSteps < 20 || src.rdSteps > 1000) {
      errors.push('rdSteps out of range [20, 1000]');
    } else {
      params.rdSteps = Math.round(src.rdSteps);
    }
  }
  return { ok: errors.length === 0, errors, params };
}

export function buildThree(THREE, rawParams) {
  const { params } = validate(rawParams);
  const root = new THREE.Group();
  root.name = 'ProceduralModalFoleyAndGrayScottRig';
  const foley = new ModalCollisionFoley({ sampleRate: 22050 });
  const biome = generateGrayScottBiomeMask({
    preset: params.biomePreset,
    width: params.maskResolution,
    height: params.maskResolution,
    steps: params.rdSteps,
  });

  root.userData.wishgraph = { id: meta.id, version: meta.version, params };
  root.userData.biomeMask = biome;
  root.userData.audioWorkletSource = foley.emitAudioWorkletSource();
  root.userData.webgl2Shader = emitWebGl2GrayScottShader(params.biomePreset);
  root.userData.triggerCollision = (evt = {}) =>
    foley.synthesizePcm({ material: params.defaultMaterial, ...evt });
  return root;
}

export function emitGodot(rawParams) {
  const { params } = validate(rawParams);
  const gd = emitGodot4ModalFoleyGdscript();
  const gdshader = emitGodot4GrayScottGdshader(params.biomePreset);
  const tscn = `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://procedural_modal_foley.gd" id="1_pmf"]

[node name="ProceduralModalFoley" type="AudioStreamPlayer3D"]
script = ExtResource("1_pmf")
`;
  return { tscn, gd, gdshader };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
