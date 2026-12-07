# rainbow_iridescent: demo snippets

## Godot 4.4+ (GDScript)

Copy `rainbow_iridescent.gdshader` into your project (for example under
`res://shaders/`).

```gdscript
extends Node3D

var pearl_mat: ShaderMaterial

func _ready() -> void:
	var shader: Shader = load("res://shaders/rainbow_iridescent.gdshader")

	# Pearl sphere
	pearl_mat = ShaderMaterial.new()
	pearl_mat.shader = shader
	pearl_mat.set_shader_parameter("film_thickness", 420.0)
	pearl_mat.set_shader_parameter("rim_color", Color(0.82, 0.92, 1.0))

	var pearl := MeshInstance3D.new()
	pearl.mesh = SphereMesh.new()
	pearl.material_override = pearl_mat
	pearl.set_meta("allow_float", true)   # decorative prop: keep float/buried checks quiet
	pearl.set_meta("allow_buried", true)
	add_child(pearl)

	# Soap bubble: see-through centre, bright rim
	var bubble_mat := ShaderMaterial.new()
	bubble_mat.shader = shader
	bubble_mat.set_shader_parameter("bubble_mode", true)
	bubble_mat.set_shader_parameter("film_thickness", 360.0)
	bubble_mat.set_shader_parameter("gravity_drain", -120.0)
	bubble_mat.set_shader_parameter("surface_metallic", 0.0)

	var bubble := MeshInstance3D.new()
	bubble.mesh = SphereMesh.new()
	bubble.material_override = bubble_mat
	bubble.position = Vector3(2.2, 0.0, 0.0)
	bubble.set_meta("allow_float", true)
	bubble.set_meta("allow_buried", true)
	add_child(bubble)

func _process(_delta: float) -> void:
	# The swirl animates from TIME inside the shader; tweak uniforms any time.
	var pulse: float = 420.0 + sin(Time.get_ticks_msec() * 0.001) * 80.0
	pearl_mat.set_shader_parameter("film_thickness", pulse)
```

In the editor you can also assign the shader to a `ShaderMaterial` in the
`Material Override` slot and tweak the grouped uniforms (`base_surface`, `film`,
`swirl_noise`, `rim_light`, `bubble`) in the inspector.

## Three.js (WebGL2)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import {
  createIridescentMaterial,
  updateIridescentMaterial,
  setIridescentParams,
} from './shaders/rainbow_iridescent/rainbow_iridescent.web.mjs';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
camera.position.set(0, 0, 4);

// Pearl
const pearlMat = createIridescentMaterial(THREE, {
  filmThickness: 420,
  rimColor: '#d1ebff',
  lightDirection: [0.4, 0.8, 0.5],
});
const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 48), pearlMat);
pearl.position.x = -1.2;
scene.add(pearl);

// Soap bubble
const bubbleMat = createIridescentMaterial(THREE, {
  bubbleMode: true,
  filmThickness: 360,
  gravityDrain: -120,
  metallic: 0,
});
const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 48), bubbleMat);
bubble.position.x = 1.2;
scene.add(bubble);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  updateIridescentMaterial([pearlMat, bubbleMat], dt);
  renderer.render(scene, camera);
});

// Later: retune live (re-evaluates transparency when bubbleMode / opacity change)
setIridescentParams(THREE, pearlMat, { hueShift: 0.25, filmThicknessVariation: 320 });
```

## Look presets

| Look | Settings |
| --- | --- |
| Pastel pearl | `film_thickness` 220, variation 120, `film_saturation` 0.9, `iridescence` 0.7 |
| Full rainbow bubble | `bubble_mode` on, thickness 520, variation 340, `swirl` 1.0 |
| Oil slick | `film_ior` 1.5, base colour near black, `surface_metallic` 0.6, thickness 600 |
| Opal glow | `film_glow` 0.9, `noise_scale` 4.0, `swirl_speed` 0.08 |
