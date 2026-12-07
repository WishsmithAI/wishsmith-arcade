# crt_arcade_bezel demo snippets

## Godot 4.4+ (GDScript)

```gdscript
extends Node

func _ready() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 100            # above the game
	add_child(layer)

	var rect := ColorRect.new()
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/crt_arcade_bezel/crt_arcade_bezel.gdshader")
	var vs: Vector2 = get_viewport().get_visible_rect().size
	mat.set_shader_parameter("aspect", maxf(vs.x, 1.0) / maxf(vs.y, 1.0))
	mat.set_shader_parameter("curvature", 0.14)
	mat.set_shader_parameter("grille_strength", 0.4)
	mat.set_shader_parameter("scanline_pulse", 0.3)
	mat.set_shader_parameter("tint", Color(0.85, 1.0, 0.85))   # green phosphor
	rect.material = mat
	layer.add_child(rect)
```

TextureRect variant (no screen read):

```gdscript
mat.set_shader_parameter("use_screen", false)
$TextureRect.material = mat
```

## Three.js (WebGL2)

```js
import * as THREE from './toybox_juice/vendor/three.module.js';
import { createCrtBezelMaterial, createCrtPostQuad, update } from './shaders/crt_arcade_bezel/crt_arcade_bezel.web.mjs';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(1280, 720, false);

const target = new THREE.WebGLRenderTarget(1280, 720, { type: THREE.HalfFloatType });
const crt = createCrtBezelMaterial(THREE, {
  map: target.texture,
  aspect: 1280 / 720,
  curvature: 0.14,
  grilleStrength: 0.4,
  tint: 0xd9ffd9,
});
const post = createCrtPostQuad(THREE, crt);

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);          // your game scene and camera
  renderer.setRenderTarget(null);
  update(crt, dt);
  post.render(renderer);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

Notes: three.js leaves tone mapping and sRGB output off while drawing into a render target, so the target holds linear colour and the CRT pass converts to sRGB on the way out (`srgbOutput: true`, the default). Pass `srgbOutput: false` if a later pass handles that.
