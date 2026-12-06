# Portal Vortex Swirl - demo snippets

All paths are relative to your project or web root. Copy the folder `shaders/portal_vortex_swirl/` into it first.

## Godot 4.4+ (one script on a Node3D, no scene setup)

```gdscript
extends Node3D

const PORTAL_SHADER := preload("res://shaders/portal_vortex_swirl/portal_vortex_swirl.gdshader")

func _ready() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.04, 0.05, 0.09)
	e.glow_enabled = true
	env.environment = e
	add_child(env)

	var cam := Camera3D.new()
	add_child(cam)
	cam.position = Vector3(0.0, 1.5, 6.0)
	cam.look_at(Vector3(0.0, 1.5, 0.0))
	cam.current = true

	spawn_portal(Vector3(0.0, 1.5, 0.0), 3.0)
	spawn_portal(Vector3(-3.5, 1.2, 0.0), 2.0, Color(1.0, 0.6, 0.1), Color(0.9, 0.1, 0.2))

func spawn_portal(pos: Vector3, size: float, inner: Color = Color(0.55, 0.95, 1.0),
		outer: Color = Color(0.45, 0.1, 0.95)) -> MeshInstance3D:
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE
	var mat := ShaderMaterial.new()
	mat.shader = PORTAL_SHADER
	mat.set_shader_parameter("inner_color", inner)
	mat.set_shader_parameter("outer_color", outer)
	mat.set_shader_parameter("swirl_strength", 6.0)
	mat.set_shader_parameter("arm_count", 5)
	mat.set_shader_parameter("time_offset", randf() * 10.0)
	var mi := MeshInstance3D.new()
	mi.mesh = quad
	mi.material_override = mat
	mi.scale = Vector3.ONE * size
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	mi.position = pos
	return mi
```

Open it: tween `shader_parameter/alpha` from 0 to 1 (and `swirl_strength` from 16 to 6) for a portal-opening effect.

## Three.js (WebGL2)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import {
  createPortalVortexMesh,
  updatePortalVortexMaterial,
  setPortalVortexParams,
} from './shaders/portal_vortex_swirl/portal_vortex_swirl.web.mjs';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(1280, 720);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d16);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.1, 100);
camera.position.set(0, 1.5, 6);

const portal = createPortalVortexMesh(THREE, { size: 3, position: [0, 1.5, 0] });
const portal2 = createPortalVortexMesh(THREE, {
  size: 2, position: [-3.5, 1.2, 0],
  innerColor: 0xffa019, outerColor: 0xe61a33, armCount: 3, chromaticSplit: 0.04,
});
scene.add(portal, portal2);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  updatePortalVortexMaterial(portal.material, t);
  updatePortalVortexMaterial(portal2.material, t);
  renderer.render(scene, camera);
});

// later: setPortalVortexParams(portal.material, { glowIntensity: 2.5, swirlSpeed: -1 });
```
