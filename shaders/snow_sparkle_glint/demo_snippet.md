# demo_snippet - Snow Sparkle Glint

Minimal copy-paste scenes. Paths are relative to your game folder.

## Godot 4.4+ (`main.gd` on a `Node3D`)

Shader assumed at `res://shaders/snow_sparkle_glint/snow_sparkle_glint.gdshader`.

```gdscript
extends Node3D

func _ready() -> void:
	var snow := ShaderMaterial.new()
	snow.shader = load("res://shaders/snow_sparkle_glint/snow_sparkle_glint.gdshader")
	snow.set_shader_parameter("glint_intensity", 5.0)
	snow.set_shader_parameter("twinkle_speed", 1.0)

	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(30, 30)
	ground.mesh = plane
	ground.material_override = snow
	add_child(ground)

	var drift := MeshInstance3D.new()
	drift.mesh = SphereMesh.new()
	drift.material_override = snow
	drift.position = Vector3(0, 0.5, 0)
	add_child(drift)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-35, 40, 0)
	sun.light_energy = 0.9
	sun.shadow_enabled = true
	add_child(sun)

	var cam := Camera3D.new()
	add_child(cam)
	cam.position = Vector3(1.0, 0.9, -2.2)
	cam.look_at(Vector3(0, 0.4, 0))
	cam.current = true

	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.55, 0.72, 0.95)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.3, 0.35, 0.45)
	env.ambient_light_energy = 0.4
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.glow_enabled = true
	we.environment = env
	add_child(we)
```

Orbit the camera (or move the sun) and different sparkles fire.

## Three.js (module script)

Files assumed at `./vendor/three.module.js` and `./shaders/snow_sparkle_glint/`.

```js
import * as THREE from './vendor/three.module.js';
import {
  createSnowSparkleMaterial,
  updateSnowSparkleMaterial,
  disposeSnowSparkleMaterial,
} from './shaders/snow_sparkle_glint/snow_sparkle_glint.web.mjs';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8cb8f2);
scene.fog = new THREE.Fog(0x8cb8f2, 12, 60);

const sun = new THREE.DirectionalLight(0xffffff, 0.9);
sun.position.set(4.7, 5.7, 6.2); // the material shades toward this position
scene.add(sun, sun.target);

const snow = createSnowSparkleMaterial(THREE, {
  lightIntensity: 0.9,
  ambientColor: 0x4d5973,
  ambientIntensity: 0.4,
  glintIntensity: 5,
});

const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), snow);
ground.rotation.x = -Math.PI / 2;
const drift = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), snow);
drift.position.set(0, 0.5, 0);
scene.add(ground, drift);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);
camera.position.set(1, 0.9, -2.2);
camera.lookAt(0, 0.4, 0);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  camera.position.set(Math.sin(t * 0.3) * 2.5, 0.9, -Math.cos(t * 0.3) * 2.5);
  camera.lookAt(0, 0.4, 0);
  sun.updateMatrixWorld();
  updateSnowSparkleMaterial(snow, t, sun); // clock + light direction/colour
  renderer.render(scene, camera);
});

// when finished: disposeSnowSparkleMaterial(snow);
```
