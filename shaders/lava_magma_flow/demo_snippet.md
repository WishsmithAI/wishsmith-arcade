# lava_magma_flow - demo snippets

Copy-paste minimal scenes. Paths are relative to the folder that holds the shader files.

## Godot 4.4+ (GDScript)

Put `lava_magma_flow.gdshader` in your project (for example `res://shaders/`), then attach this to a `Node3D`:

```gdscript
extends Node3D

func _ready() -> void:
	var shader: Shader = load("res://shaders/lava_magma_flow.gdshader")

	# Environment: ACES + glow makes the veins bloom
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.02, 0.02, 0.03)
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.glow_enabled = true
	env.glow_hdr_threshold = 1.0
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50.0, 30.0, 0.0)
	add_child(sun)

	# Lava floor (world XZ mapping, subdivided so the ripple is smooth)
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(8.0, 8.0)
	plane.subdivide_width = 96
	plane.subdivide_depth = 96
	floor_mesh.mesh = plane
	var floor_mat := ShaderMaterial.new()
	floor_mat.shader = shader
	floor_mat.set_shader_parameter("mapping_mode", 1)
	floor_mat.set_shader_parameter("vein_scale", 0.7)
	floor_mesh.material_override = floor_mat
	add_child(floor_mesh)

	# A molten boulder (UV mapping)
	var rock := MeshInstance3D.new()
	var sphere := SphereMesh.new()
	sphere.radial_segments = 96
	sphere.rings = 48
	rock.mesh = sphere
	rock.position = Vector3(0.0, 1.0, 0.0)
	var rock_mat := ShaderMaterial.new()
	rock_mat.shader = shader
	rock_mat.set_shader_parameter("magma_hot", Color(1.0, 0.9, 0.5))
	rock_mat.set_shader_parameter("emission_strength", 3.0)
	rock_mat.set_shader_parameter("ripple_amplitude", 0.03)
	rock.material_override = rock_mat
	add_child(rock)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 3.0, 5.0)
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.5, 0.0))
	cam.current = true
```

## Three.js (WebGL2)

Assumes an import map (or bundler) that resolves `three`. The module itself imports nothing.

```html
<script type="module">
import * as THREE from 'three';
import { createMagmaMaterial, updateMagmaMaterial } from './lava_magma_flow.web.mjs';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#05050a');
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 3, 5);
camera.lookAt(0, 0.5, 0);

const floorMat = createMagmaMaterial(THREE, { mappingMode: 1, veinScale: 0.7 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8, 96, 96).rotateX(-Math.PI / 2), floorMat);
scene.add(floor);

const rockMat = createMagmaMaterial(THREE, { magmaHot: '#ffe680', emissionStrength: 3, rippleAmplitude: 0.03 });
const rock = new THREE.Mesh(new THREE.SphereGeometry(0.8, 96, 48), rockMat);
rock.position.y = 0.8;
scene.add(rock);

renderer.setAnimationLoop((ms) => {
  const t = ms / 1000;
  updateMagmaMaterial(floorMat, t);
  updateMagmaMaterial(rockMat, t);
  renderer.render(scene, camera);
});
</script>
```
