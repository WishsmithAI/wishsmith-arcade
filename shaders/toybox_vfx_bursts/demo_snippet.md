# Toybox VFX Bursts - demo snippets

All paths are relative to your project / web root. Copy the folder `shaders/toybox_vfx_bursts/` into it first.

## Godot 4.4+ (one script, no scene setup)

Attach to a `Node3D`. Press 1 to 4 to fire each effect at the origin, Space for a goal combo.

```gdscript
extends Node3D

const BURST_SHADER := preload("res://shaders/toybox_vfx_bursts/toybox_vfx_bursts.gdshader")

func _ready() -> void:
	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 1.0, 7.0)
	add_child(cam)
	cam.current = true

func burst(pos: Vector3, mode: int, size: float, duration: float,
		color_a: Color, color_b: Color = Color(1.0, 1.0, 0.9), flat: bool = false) -> void:
	var mat := ShaderMaterial.new()
	mat.shader = BURST_SHADER
	mat.set_shader_parameter("mode", mode)
	mat.set_shader_parameter("color_a", color_a)
	mat.set_shader_parameter("color_b", color_b)
	mat.set_shader_parameter("billboard", not flat)
	mat.set_shader_parameter("progress", 0.0)
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE
	var mi := MeshInstance3D.new()
	mi.mesh = quad
	mi.material_override = mat
	mi.scale = Vector3.ONE * size
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	mi.global_position = pos
	if flat:
		mi.rotation_degrees.x = -90.0
	var tw := create_tween()
	tw.tween_property(mat, "shader_parameter/progress", 1.0, duration)
	tw.tween_callback(mi.queue_free)

func _unhandled_input(event: InputEvent) -> void:
	if not (event is InputEventKey and event.pressed):
		return
	match (event as InputEventKey).keycode:
		KEY_1:
			burst(Vector3.ZERO, 0, 4.0, 0.8, Color(1.0, 0.62, 0.12))
		KEY_2:
			burst(Vector3.ZERO, 1, 3.0, 0.5, Color(0.2, 0.85, 1.0), Color.WHITE, true)
		KEY_3:
			burst(Vector3.ZERO, 2, 2.5, 0.35, Color(1.0, 0.82, 0.3))
		KEY_4:
			burst(Vector3.ZERO, 3, 1.6, 0.5, Color(1.0, 0.8, 0.2))
		KEY_SPACE:
			burst(Vector3.ZERO, 0, 5.5, 0.9, Color(1.0, 0.7, 0.15))
			burst(Vector3.ZERO, 1, 6.5, 0.8, Color(1.0, 0.85, 0.3))
			burst(Vector3.ZERO, 2, 3.0, 0.45, Color(1.0, 0.95, 0.6))
```

Always-playing preview in the editor: add a `MeshInstance3D` with a 1x1 `QuadMesh`, a `ShaderMaterial` using
`toybox_vfx_bursts.gdshader`, then tick `auto_play` and pick a `mode`.

## Three.js WebGL2 (one HTML file)

Save as `bursts_demo.html` next to a `toybox_juice/vendor/three.module.js` and `shaders/toybox_vfx_bursts/` folder.
Click or press 1 to 4 / Space.

```html
<!doctype html>
<html>
<body style="margin:0;background:#12141f">
<canvas id="c" width="1280" height="720"></canvas>
<script type="module">
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createBurstSystem, squashFlashObject } from './shaders/toybox_vfx_bursts/toybox_vfx_bursts.web.mjs';

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1280 / 720, 0.1, 100);
camera.position.set(0, 1.5, 8);
camera.lookAt(0, 0.5, 0);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0x25304a }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor, new THREE.HemisphereLight(0xffffff, 0x334466, 1.2));

const toy = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xff8844, emissive: 0x000000 }));
toy.position.set(0, 0.5, 0);
scene.add(toy);

const bursts = createBurstSystem(THREE, scene, { poolSize: 32 });
const at = new THREE.Vector3(0, 0.8, 0);
let hitT = 1;

function fire(code) {
  if (code === 'Digit1') bursts.spawn('starburst', at, { size: 4 });
  if (code === 'Digit2') bursts.spawnJump(toy.position);
  if (code === 'Digit3') { bursts.spawnHit(at); hitT = 0; }
  if (code === 'Digit4') bursts.spawnCoin(at);
  if (code === 'Space') bursts.spawnGoal(at);
}
addEventListener('keydown', (e) => fire(e.code));
addEventListener('pointerdown', () => fire('Space'));

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  bursts.update(dt);
  if (hitT < 1) { hitT = Math.min(1, hitT + dt / 0.45); squashFlashObject(toy, hitT); }
  renderer.render(scene, camera);
});
</script>
</body>
</html>
```

Single mesh with auto-play (no pool): 

```js
import { createBurstMesh } from './shaders/toybox_vfx_bursts/toybox_vfx_bursts.web.mjs';
const aura = createBurstMesh(THREE, { kind: 'coin_sparkle', autoPlay: true, loop: true, duration: 1.2, size: 2 });
aura.position.set(0, 1, 0);
scene.add(aura);
// each frame: aura.material.userData.tick(dt);
```
