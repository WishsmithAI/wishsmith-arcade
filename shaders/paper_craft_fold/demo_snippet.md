# paper_craft_fold demo snippets

## Godot 4.4+ (GDScript)

Copy `paper_craft_fold.gdshader` into your project, then:

```gdscript
extends Node3D

func _ready() -> void:
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/paper_craft_fold/paper_craft_fold.gdshader")
	mat.set_shader_parameter("paper_color", Color(0.93, 0.87, 0.74))
	mat.set_shader_parameter("paper_color_b", Color(0.82, 0.70, 0.52))
	mat.set_shader_parameter("crease_color", Color(0.30, 0.20, 0.12))
	mat.set_shader_parameter("crease_width", 1.6)      # pixels
	mat.set_shader_parameter("grain_scale", 90.0)
	mat.set_shader_parameter("grain_strength", 0.22)
	mat.set_shader_parameter("facet_contrast", 1.15)

	var mi := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radial_segments = 7   # low-poly meshes show the facets best
	mesh.rings = 4
	mi.mesh = mesh
	mi.material_override = mat
	add_child(mi)
```

Tip: the shader writes its own `light()` ramp, so it needs a
`DirectionalLight3D` (or any light) in the scene, and picks up ambient light
from the `Environment`.

## Three.js (WebGL2)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import {
  createPaperCraftMaterial,
  updatePaperCraftMaterial,
} from './shaders/paper_craft_fold/paper_craft_fold.web.mjs';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const paper = createPaperCraftMaterial(THREE, {
  paperColor: '#eddfbd',
  paperColorB: '#d1b284',
  creaseColor: '#4d331f',
  creaseWidth: 1.6,          // pixels
  grainScale: 90,
  grainStrength: 0.22,
  facetContrast: 1.15,
  lightDir: [0.5, 0.85, 0.6], // world space, pointing toward the light
});

const fox = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), paper);
scene.add(fox);

// frame loop (only needed if you use bandDrift)
function tick(dt) {
  updatePaperCraftMaterial(paper, dt);
}
```

Swap it onto a loaded model:

```js
gltf.scene.traverse((o) => { if (o.isMesh) o.material = paper; });
```

Live tweaking:

```js
paper.uniforms.uCreaseWidth.value = 2.5;
paper.uniforms.uFoldBandScale.value = 4.0;
// or several at once
import { setPaperCraftOptions } from './shaders/paper_craft_fold/paper_craft_fold.web.mjs';
setPaperCraftOptions(THREE, paper, { creaseStrength: 1, bandDrift: 0.2 });
```
