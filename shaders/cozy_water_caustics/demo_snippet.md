# cozy_water_caustics - demo snippets

Copy-paste minimal scenes. Paths are relative to the folder that holds the shader files.

## Godot 4.4+ (GDScript)

Put `cozy_water_caustics.gdshader` in your project (for example `res://shaders/`), then attach this to a `Node3D`:

```gdscript
extends Node3D

func _ready() -> void:
	# Seabed (anything opaque under the water gets caustics + foam automatically)
	var seabed := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(30.0, 1.0, 30.0)
	seabed.mesh = box
	seabed.position = Vector3(0.0, -1.5, 0.0)
	var sand := StandardMaterial3D.new()
	sand.albedo_color = Color(0.85, 0.78, 0.6)
	seabed.material_override = sand
	add_child(seabed)

	# Water plane
	var water := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(24.0, 24.0)
	plane.subdivide_width = 64
	plane.subdivide_depth = 64
	water.mesh = plane
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/cozy_water_caustics.gdshader")
	mat.set_shader_parameter("shallow_color", Color(0.5, 0.89, 0.83))
	mat.set_shader_parameter("deep_color", Color(0.12, 0.43, 0.6))
	mat.set_shader_parameter("sun_direction", Vector3(0.4, 0.8, 0.3))
	mat.set_shader_parameter("bob_height", 0.06)
	water.material_override = mat
	add_child(water)

	# Camera + light
	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 6.0, 10.0)
	add_child(cam)
	cam.look_at(Vector3.ZERO)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50.0, 30.0, 0.0)
	add_child(sun)
```

Compatibility renderer: also call `mat.set_shader_parameter("compatibility_depth", true)`.

## Three.js (WebGL2)

Assumes an import map (or bundler) that resolves `three`. The module itself imports nothing.

```html
<script type="module">
import * as THREE from 'three';
import {
  createWaterMesh,
  createCausticsFloorMesh,
  setWaterPalette,
  updateWater,
} from './cozy_water_caustics.web.mjs';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfe6ff');
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.2, 200);
camera.position.set(0, 7, 12);
camera.lookAt(0, 0, 0);

// Grass bank around the pond
const bank = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#7ab05a' })
);
bank.position.y = -0.2;
scene.add(bank);

// Pond: use the SAME shape on the floor and the water so outline and caustics line up
const pond = { shape: 'circle', shapeHalfExtents: [7, 6] };
const floor = createCausticsFloorMesh(THREE, { size: 40, position: [0, -1.5, 0], waterLevel: 0, ...pond });
const water = createWaterMesh(THREE, { size: 40, position: [0, 0, 0], palette: 'cozyPond', ...pond });
scene.add(floor, water);

setWaterPalette(scene, 'tropical'); // optional: swap palette at any time

renderer.setAnimationLoop((ms) => {
  updateWater(scene, ms / 1000); // drives the water and the floor together
  renderer.render(scene, camera);
});
</script>
```
