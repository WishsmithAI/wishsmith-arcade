# Aurora Sky Dome - demo snippets

## Godot 4.4+ (GDScript, `extends Node3D`)

```gdscript
func _setup_aurora_sky() -> void:
	var shader: Shader = load("res://shaders/aurora_sky_dome/aurora_sky_dome.gdshader")
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("intensity", 1.5)
	mat.set_shader_parameter("ribbon_a_color", Color(0.15, 1.0, 0.55))
	mat.set_shader_parameter("ribbon_b_color", Color(0.75, 0.30, 1.0))

	var sky := Sky.new()
	sky.sky_material = mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.glow_enabled = true

	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
```

Re-use an existing WorldEnvironment by setting `environment.sky = sky` and
`environment.background_mode = Environment.BG_SKY`. Tune live with
`mat.set_shader_parameter("speed", 0.5)` and so on.

## Three.js (WebGL2, vendored three.module.js)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createAuroraSkyDome, update } from './aurora_sky_dome.web.mjs';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000); // far above dome radius (400)

const dome = createAuroraSkyDome(THREE, {
  ribbonA: '#2fff8c',
  ribbonB: '#b347ff',
  intensity: 1.4,
  starDensity: 0.6,
});
scene.add(dome);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dome, dt, camera); // advances the clock and re-centers the dome on the camera
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

Live tweak: `dome.material.uniforms.uIntensity.value = 2.0;` and
`dome.material.uniforms.uRibbonA.value.set('#44ffd0');`.
