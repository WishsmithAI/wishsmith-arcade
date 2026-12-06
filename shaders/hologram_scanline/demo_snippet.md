# hologram_scanline - demo snippets

All paths are relative to your project / web root. Copy the folder `shaders/hologram_scanline/` into it first.

## Godot 4.4+ (one script, no scene setup)

Attach to a `Node3D`. A capsule "person" and a sphere get the hologram; Space re-tints them.

```gdscript
extends Node3D

const HOLO_SHADER := preload("res://shaders/hologram_scanline/hologram_scanline.gdshader")

var _mat: ShaderMaterial

func _ready() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.02, 0.03, 0.06)
	e.glow_enabled = true
	env.environment = e
	add_child(env)

	var cam := Camera3D.new()
	add_child(cam)
	cam.position = Vector3(0.0, 1.2, 5.0)
	cam.look_at(Vector3(0.0, 1.0, 0.0))
	cam.current = true

	_mat = ShaderMaterial.new()
	_mat.shader = HOLO_SHADER
	# Capsule is 2.0 tall, centered at y = 0 locally: sweep the pulse from -1.0 up 2.0 units.
	_mat.set_shader_parameter("pulse_base_y", -1.0)
	_mat.set_shader_parameter("pulse_height", 2.0)

	var body := MeshInstance3D.new()
	body.mesh = CapsuleMesh.new()
	body.material_override = _mat
	body.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.position = Vector3(1.2, 1.0, 0.0)
	add_child(body)

	var ball := MeshInstance3D.new()
	ball.mesh = SphereMesh.new()
	ball.material_override = _mat
	ball.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ball.position = Vector3(-1.2, 1.0, 0.0)
	add_child(ball)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and (event as InputEventKey).keycode == KEY_SPACE:
		_mat.set_shader_parameter("tint_color", Color.from_hsv(randf(), 0.7, 1.0))
		_mat.set_shader_parameter("rim_color", Color.from_hsv(randf(), 0.35, 1.0))
		_mat.set_shader_parameter("pulse_color", Color(1.0, 1.0, 1.0))
```

To hologram-ify an imported model, loop its `MeshInstance3D` nodes and set `material_override = _mat` (use `pulse_base_y` / `pulse_height` matching the model's local vertical extent).

## Three.js (WebGL2)

```html
<canvas id="c" width="960" height="540"></canvas>
<script type="module">
import * as THREE from './vendor/three.module.js';
import { createHologramMaterial, updateHologramMaterial } from './shaders/hologram_scanline/hologram_scanline.web.mjs';

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 50);
camera.position.set(0, 1.2, 5);
camera.lookAt(0, 1, 0);

// Capsule is 2.0 tall centered on y = 0 locally.
const mat = createHologramMaterial(THREE, { pulseBaseY: -1, pulseHeight: 2 });
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1, 8, 16), mat);
body.position.set(1.2, 1, 0);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), mat);
ball.position.set(-1.2, 1, 0);
scene.add(body, ball);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  updateHologramMaterial(mat, clock.getElapsedTime());
  body.rotation.y += 0.01;
  renderer.render(scene, camera);
});
</script>
```
