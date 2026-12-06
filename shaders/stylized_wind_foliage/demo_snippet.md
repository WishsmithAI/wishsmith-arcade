# stylized_wind_foliage - demo snippets

Minimal copy-paste scenes. All paths are relative to your project / page.

## 1. Godot 4.4+: meadow + swaying tree (`main.gd`)

Setup: copy `stylized_wind_foliage.gdshader` to `res://shaders/stylized_wind_foliage/`, create an empty `Node3D` scene, attach this script. Press `G` in the running scene for a big gust.

```gdscript
extends Node3D

const SHADER := preload("res://shaders/stylized_wind_foliage/stylized_wind_foliage.gdshader")

var grass_mat: ShaderMaterial
var cam: Camera3D
var orbit := 0.0


func _make_mat(params: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = SHADER
	for key: String in params:
		m.set_shader_parameter(key, params[key])
	return m


func _ready() -> void:
	# --- sky, sun (shadows sway because the shadow pass runs vertex()), camera
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color(0.6, 0.8, 0.95)
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color(0.55, 0.65, 0.75)
	env.environment.ambient_light_energy = 0.6
	add_child(env)

	var sun := DirectionalLight3D.new()
	sun.shadow_enabled = true
	sun.light_energy = 1.4
	sun.rotation_degrees = Vector3(-22.0, 150.0, 0.0) # low sun behind the foliage: translucency shows
	add_child(sun)

	cam = Camera3D.new()
	add_child(cam)
	cam.current = true

	# --- ground
	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(60.0, 60.0)
	ground.mesh = plane
	var ground_mat := StandardMaterial3D.new()
	ground_mat.albedo_color = Color(0.25, 0.42, 0.16)
	ground.material_override = ground_mat
	add_child(ground)

	# --- grass: a 1 unit tall tapered-able blade strip, many instances
	grass_mat = _make_mat({
		"mask_mode": 0, "bend_height": 1.0, "bend_power": 1.7,
		"lean": 0.08, "sway_amplitude": 0.09, "sway_speed": 1.7,
		"gust_strength": 0.4, "gust_wavelength": 18.0, "gust_speed": 5.0,
		"gradient_amount": 1.0, "tint_variation": 0.2,
		"sss_strength": 1.8, "sss_tip_bias": 0.75,
	})
	var blade := PlaneMesh.new()
	blade.orientation = PlaneMesh.FACE_Z
	blade.size = Vector2(0.07, 1.0)
	blade.subdivide_depth = 3
	blade.center_offset = Vector3(0.0, 0.5, 0.0)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = blade
	mm.instance_count = 30000
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	for i in mm.instance_count:
		var rot := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(1.0, rng.randf_range(0.5, 1.0), 1.0))
		var pos := Vector3(rng.randf_range(-18.0, 18.0), 0.0, rng.randf_range(-18.0, 18.0))
		mm.set_instance_transform(i, Transform3D(rot, pos))
	var meadow := MultiMeshInstance3D.new()
	meadow.multimesh = mm
	meadow.material_override = grass_mat
	meadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(meadow)

	# --- tree: trunk + canopy share one bend scale (0 at the root, 1 at the top of the crown)
	var tree_params := {"mask_mode": 0, "bend_height": 4.8, "bend_start": 0.3, "bend_power": 1.8,
		"lean": 0.008, "sway_amplitude": 0.02, "sway_speed": 0.8, "flutter_amplitude": 0.006,
		"gust_strength": 0.08, "gust_wavelength": 30.0}
	var trunk_params := tree_params.duplicate()
	trunk_params["height_offset"] = 1.5 # trunk mesh is centered: its root is 1.5 below the origin
	trunk_params["albedo"] = Color(0.4, 0.27, 0.15)
	trunk_params["sss_strength"] = 0.0
	var trunk := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.height = 3.0
	cyl.top_radius = 0.12
	cyl.bottom_radius = 0.22
	trunk.mesh = cyl
	trunk.position = Vector3(2.0, 1.5, -2.0)
	trunk.material_override = _make_mat(trunk_params)
	add_child(trunk)

	var crown_params := tree_params.duplicate()
	crown_params["height_offset"] = 3.5 # crown center sits 3.5 above the tree root
	crown_params["albedo"] = Color(0.35, 0.7, 0.2)
	var crown := MeshInstance3D.new()
	var ball := SphereMesh.new()
	ball.radius = 1.4
	ball.height = 2.8
	ball.radial_segments = 24
	ball.rings = 16
	crown.mesh = ball
	crown.position = Vector3(2.0, 3.5, -2.0)
	crown.material_override = _make_mat(crown_params)
	add_child(crown)


func _process(delta: float) -> void:
	orbit += delta * 0.12
	var p := Vector3(sin(orbit) * 10.0, 2.2, cos(orbit) * 10.0)
	cam.look_at_from_position(p, Vector3(0.0, 1.2, 0.0))


func _unhandled_key_input(event: InputEvent) -> void:
	var k := event as InputEventKey
	if k != null and k.pressed and not k.echo and k.keycode == KEY_G:
		gust_burst()


func gust_burst() -> void:
	var setter := func(v: float) -> void: grass_mat.set_shader_parameter("gust_strength", v)
	var tw := create_tween()
	tw.tween_method(setter, 0.4, 1.0, 0.6).set_trans(Tween.TRANS_SINE)
	tw.tween_method(setter, 1.0, 0.4, 2.2).set_trans(Tween.TRANS_SINE)
```

Change the whole level's wind later with `grass_mat.set_shader_parameter("wind_direction", Vector2(0.0, 1.0))` and `"gust_direction"`.

### Existing GLB foliage in Godot

Assign the `ShaderMaterial` through `material_override`, or per surface:

```gdscript
for mi in $Tree.find_children("*", "MeshInstance3D", true, false):
	(mi as MeshInstance3D).material_override = _make_mat({"mask_mode": 0, "bend_height": 6.0, "bend_start": 0.4})
```

For leaf cards with a texture: set `albedo_texture`, `use_texture_alpha = true` and `alpha_scissor_threshold = 0.5`.

## 2. Three.js WebGL2 (`index.html`)

Next to this page: `./toybox_juice/vendor/three.module.js` (with its `three.core.js`) and `./stylized_wind_foliage.web.mjs`. Press `G` for a gust burst.

```html
<!doctype html>
<html>
<body style="margin:0;background:#101820">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<script type="module">
import * as THREE from './toybox_juice/vendor/three.module.js';
import * as Foliage from './stylized_wind_foliage.web.mjs';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ad0f0);
const camera = new THREE.PerspectiveCamera(55, 1280 / 720, 0.1, 200);

// low sun behind the foliage so the translucency is visible from the camera
const sun = new THREE.DirectionalLight(0xfff0d0, 3.2);
sun.position.set(-20, 12, -25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
sun.shadow.bias = -0.0005;
scene.add(sun, new THREE.HemisphereLight(0xbfe0ff, 0x4a6a30, 0.6));

const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x4a7a2a }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 1) meadow: one InstancedMesh, ready to use
const meadow = Foliage.createGrassBlades(THREE, {
  count: 40000, area: { width: 36, depth: 36 }, height: [0.5, 1.0], seed: 3,
});
scene.add(meadow);

// 2) tree: trunk + crown cards, trunk shares the same bend scale (4.8 high)
const treeOpts = { preset: 'tree', bendHeight: 4.8, bendStart: 0.3 };
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 0.22, 3, 10).translate(0, 1.5, 0),
  Foliage.applyWindToMaterial(THREE, new THREE.MeshStandardMaterial({ color: 0x6b4a2a }), { ...treeOpts, translucency: false }),
);
const crown = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.4, 3).translate(0, 3.5, 0),
  Foliage.createFoliageMaterial(THREE, { ...treeOpts, color: 0x59b333 }),
);
const tree = new THREE.Group();
tree.add(trunk, crown);
tree.position.set(2, 0, -2);
Foliage.attachFoliageShadows(tree);   // depth/distance materials sway too
scene.add(tree);

const things = [meadow, tree];
addEventListener('keydown', (e) => {
  if (e.code === 'KeyG') Foliage.triggerGustBurst(things, { amount: 0.8, duration: 2.5 });
});

function frame(ms) {
  const t = ms / 1000;
  Foliage.updateWind(things, t);
  const a = t * 0.12;
  camera.position.set(Math.sin(a) * 10, 2.2, Math.cos(a) * 10);
  camera.lookAt(0, 1.2, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script>
</body>
</html>
```

### Patch a loaded GLB (keeps its PBR maps and shadows)

```js
gltf.scene.traverse((o) => {
  if (!o.isMesh) return;
  Foliage.applyWindToMaterial(THREE, o.material, { preset: 'bush', bendHeight: 1.5 });
  Foliage.attachFoliageShadows(o);
});
scene.add(gltf.scene);
// per frame: Foliage.updateWind(gltf.scene, t);
```

### Tune the gust at runtime

```js
Foliage.setGust(things, { direction: [0, 1], speed: 8, wavelength: 30, strength: 0.5 });
Foliage.setWindParams(things, { windStrength: 1.5, sssStrength: 2.0, gustTint: 0.5 });
```
