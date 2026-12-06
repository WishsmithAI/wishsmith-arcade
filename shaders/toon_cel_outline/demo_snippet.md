# demo_snippet - Toon Cel + Outline

Minimal copy-paste scenes. Paths are relative to your game folder.

## Godot 4.4+ (`main.gd` on a `Node3D`)

Shader files assumed at `res://shaders/toon_cel_outline/`.

```gdscript
extends Node3D

func _ready() -> void:
	var toon_shader: Shader = load("res://shaders/toon_cel_outline/toon_cel_outline.gdshader")
	var hull_shader: Shader = load("res://shaders/toon_cel_outline/toon_cel_outline_hull.gdshader")

	var hull := ShaderMaterial.new()
	hull.shader = hull_shader
	hull.set_shader_parameter("outline_width", 3.0)

	var toon := ShaderMaterial.new()
	toon.shader = toon_shader
	toon.set_shader_parameter("albedo", Color(0.95, 0.5, 0.3))
	toon.next_pass = hull  # <- the outline pass

	var ball := MeshInstance3D.new()
	ball.mesh = SphereMesh.new()
	ball.material_override = toon
	ball.position = Vector3(0, 1, 0)
	add_child(ball)

	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(12, 12)
	ground.mesh = plane
	var ground_mat := ShaderMaterial.new()
	ground_mat.shader = toon_shader
	ground_mat.set_shader_parameter("albedo", Color(0.5, 0.8, 0.5))
	ground_mat.set_shader_parameter("rim_strength", 0.0)
	ground_mat.set_shader_parameter("spec_strength", 0.0)
	ground.material_override = ground_mat
	add_child(ground)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, 40, 0)
	sun.shadow_enabled = true
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0, 2.0, 4.0)
	cam.rotation_degrees = Vector3(-18, 0, 0)
	add_child(cam)

	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.6, 0.8, 1.0)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.2, 0.2, 0.25)
	we.environment = env
	add_child(we)
```

Apply to a loaded GLB (every mesh under a node):

```gdscript
func toonify(root: Node, toon: ShaderMaterial) -> void:
	for child in root.get_children():
		if child is MeshInstance3D:
			(child as MeshInstance3D).material_override = toon
		toonify(child, toon)
```

To keep each mesh's own texture, duplicate the material per mesh and set
`albedo_texture` from the original surface material's `albedo_texture`.

## Three.js WebGL2 (`index.html`)

Expects `./toybox_juice/vendor/three.module.js`, `./toybox_juice/vendor/GLTFLoader.js` and
`./shaders/toon_cel_outline/toon_cel_outline.web.mjs`.

```html
<canvas id="game-canvas" width="1280" height="720"></canvas>
<script type="module">
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import {
  createToonMaterial, createOutlineMesh, applyToonToObject, updateToon, disposeToon,
} from './shaders/toon_cel_outline/toon_cel_outline.web.mjs';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x99ccff);
const camera = new THREE.PerspectiveCamera(50, 1280 / 720, 0.1, 100);
camera.position.set(0, 2.5, 6);
camera.lookAt(0, 0.8, 0);

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(4, 6, 3);
scene.add(sun);

// 1) A hand-built toon mesh with an outline.
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(1, 32, 24),
  createToonMaterial(THREE, { color: 0xf08040, shadowTint: 0x6b619e })
);
ball.position.set(-1.5, 1, 0);
scene.add(ball);
createOutlineMesh(THREE, ball, { outlineWidth: 3, outlineColor: 0x0f0a1a });

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  createToonMaterial(THREE, { color: 0x88cc88, rimStrength: 0, specStrength: 0 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// 2) Toon-ify a loaded GLB (keeps its colour/texture, adds outlines). Animations keep working.
let mixer = null;
try {
  const gltf = await new GLTFLoader().loadAsync('./assets/anim_koala_cute.glb');
  gltf.scene.position.set(1.5, 0, 0);
  scene.add(gltf.scene);
  applyToonToObject(THREE, gltf.scene, { light: sun, outlineWidth: 2.5 });
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(gltf.scene);
    mixer.clipAction(gltf.animations[0]).play();
  }
} catch (e) { /* GLB missing: the procedural ball still renders */ }

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  if (mixer) mixer.update(dt);
  // push the sun direction/colour + time (outline wobble) into every toon material
  updateToon(scene, { light: sun, time: clock.elapsedTime });
  renderer.render(scene, camera);
});

// Cleanup when leaving the level:
// disposeToon(scene);
</script>
```

Turn on the hand-drawn wobble: `createOutlineMesh(THREE, mesh, { outlineWobble: 0.15 })` (needs
the `time` in `updateToon` each frame, as above). Remove the effect again with
`removeToonFromObject(THREE, root)`.
