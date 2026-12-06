// MIT License - Wishsmith
// lava_magma_flow.gdshader  (Godot 4.4+)
//
// Glowing magma fissures running over a dark cooled crust. No textures needed.
//   * TWO procedural fractal value-noise layers scroll in different directions; the 0.5
//     contour of each noise field is thresholded into thin bright veins (ridged noise), so
//     the veins crawl, merge and split as the layers slide over each other.
//   * Vein heat is mapped from magma_cool (edges) to magma_hot (core) and written to
//     EMISSION with an HDR strength, so it blooms and reacts to ACES tone mapping and glow.
//   * A soft glow halo bleeds heat into the crust beside each vein, and a slow pulse
//     modulates the temperature over time.
//   * The crust is dark, rough and mottled; veins also lower roughness (molten = glossy).
//   * Gentle vertex heat ripple: three travelling sines in model space push the surface
//     along its normal (or world-up style Y, see ripple_up_mix). Crests heat up a little.
//
// Mapping: mapping_mode 0 uses UV (good for meshes with clean UVs, spheres, rocks),
// mapping_mode 1 uses world XZ (good for ground planes and terrain, tiles seamlessly).

shader_type spatial;
render_mode cull_back, depth_draw_opaque;

// ---------------------------------------------------------------- crust
group_uniforms crust;
// Cooled rock colour (sRGB in the inspector, linear inside the shader).
uniform vec4 crust_color : source_color = vec4(0.106, 0.071, 0.063, 1.0);
// 0 = flat crust colour, 1 = strongly mottled (static detail noise).
uniform float crust_variation : hint_range(0.0, 1.0) = 0.6;
// Crust roughness. Veins automatically get glossier than this.
uniform float roughness : hint_range(0.0, 1.0) = 0.85;

// ---------------------------------------------------------------- magma
group_uniforms magma;
// Colour at the vein edge / low heat.
uniform vec4 magma_cool : source_color = vec4(0.91, 0.188, 0.039, 1.0);
// Colour at the vein core / full heat.
uniform vec4 magma_hot : source_color = vec4(1.0, 0.824, 0.29, 1.0);
// HDR multiplier on EMISSION. 2-5 blooms nicely under ACES + glow.
uniform float emission_strength : hint_range(0.0, 16.0) = 2.4;
// Brightness of the second noise layer relative to the first.
uniform float layer_b_strength : hint_range(0.0, 1.0) = 0.8;
// Heat that leaks into the crust next to a vein (soft glow halo).
uniform float halo_strength : hint_range(0.0, 1.0) = 0.35;
// How strongly the temperature breathes (0 = steady, 1 = deep pulsing).
uniform float pulse_strength : hint_range(0.0, 1.0) = 0.3;
uniform float pulse_speed : hint_range(0.0, 4.0) = 0.6;

// ---------------------------------------------------------------- flow
group_uniforms flow;
// 0 = UV, 1 = world XZ.
uniform int mapping_mode : hint_enum("UV", "World XZ") = 0;
// Scroll speed of each layer in noise cells per second.
uniform float flow_speed_a : hint_range(0.0, 2.0) = 0.06;
uniform float flow_speed_b : hint_range(0.0, 2.0) = 0.045;
// Scroll directions (they do not need to be normalised).
uniform vec2 flow_direction_a = vec2(1.0, 0.3);
uniform vec2 flow_direction_b = vec2(-0.45, 1.0);
// Added to TIME so several meshes can be out of phase.
uniform float time_offset = 0.0;

// ---------------------------------------------------------------- veins
group_uniforms veins;
// Noise cells per UV unit (or per metre in World XZ mode). Bigger = finer veins.
uniform float vein_scale : hint_range(0.1, 40.0) = 4.0;
// Thickness of the glowing band around the noise contour.
uniform float vein_width : hint_range(0.005, 0.5) = 0.045;
// 0 = soft, smoky edges. 1 = hard, crisp cracks.
uniform float vein_sharpness : hint_range(0.0, 1.0) = 0.65;

// ---------------------------------------------------------------- ripple
group_uniforms ripple;
// Vertex displacement in model units. Keep it gentle (0.01-0.05 for 1 m meshes).
uniform float ripple_amplitude : hint_range(0.0, 1.0) = 0.02;
// Spatial frequency in model space (radians per model unit).
uniform float ripple_frequency : hint_range(0.0, 30.0) = 3.0;
uniform float ripple_speed : hint_range(0.0, 8.0) = 1.0;
// 0 = push along the surface normal, 1 = push along model +Y (heightfield style).
uniform float ripple_up_mix : hint_range(0.0, 1.0) = 0.0;
// Extra heat added on ripple crests.
uniform float ripple_heat : hint_range(0.0, 1.0) = 0.25;

varying vec3 v_world;
varying float v_lift;

// ---------------------------------------------------------------- noise
float lm_hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

float lm_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = lm_hash(i);
	float b = lm_hash(i + vec2(1.0, 0.0));
	float c = lm_hash(i + vec2(0.0, 1.0));
	float d = lm_hash(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// 3 octave fractal value noise, normalised to roughly 0..1 (centred near 0.5).
float lm_fbm(vec2 p) {
	mat2 rot = mat2(vec2(1.6, 1.2), vec2(-1.2, 1.6));
	float amp = 0.5;
	float sum = 0.0;
	for (int i = 0; i < 3; i++) {
		sum += amp * lm_noise(p);
		p = rot * p + vec2(17.1, 9.3);
		amp *= 0.5;
	}
	return sum / 0.875;
}

// Distance (0 = on the contour) of a noise field from its 0.5 level set.
float lm_contour(float n) {
	return abs(n - 0.5) * 2.0;
}

float lm_vein(float d, float width, float sharp) {
	float soft = mix(0.9, 0.05, sharp) * width;
	return 1.0 - smoothstep(max(width - soft, 0.0), width + soft, d);
}

// ---------------------------------------------------------------- vertex
void vertex() {
	float t = TIME * ripple_speed + time_offset;
	vec3 p = VERTEX * ripple_frequency;
	float w = sin(p.x + p.z * 0.63 + t) * 0.5
			+ sin(p.y * 1.31 - p.x * 0.47 + t * 1.37 + 1.7) * 0.3
			+ sin(p.z * 1.73 + p.y * 0.81 - t * 0.83 + 4.1) * 0.2;
	vec3 dir = mix(NORMAL, vec3(0.0, 1.0, 0.0), ripple_up_mix);
	VERTEX += dir * (w * ripple_amplitude);
	v_lift = clamp(w * 0.5 + 0.5, 0.0, 1.0);
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

// ---------------------------------------------------------------- fragment
void fragment() {
	float t = TIME + time_offset;
	vec2 base = (mapping_mode == 1) ? v_world.xz : UV;
	vec2 p = base * vein_scale;

	// Two layers, different directions, scales and orientations.
	vec2 pa = p + normalize(flow_direction_a + vec2(0.0001)) * (t * flow_speed_a * vein_scale);
	mat2 rb = mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8));
	vec2 pb = (rb * p) * 1.37 + normalize(flow_direction_b + vec2(0.0001)) * (t * flow_speed_b * vein_scale) + vec2(31.7, 12.9);

	float da = lm_contour(lm_fbm(pa));
	float db = lm_contour(lm_fbm(pb));
	float va = lm_vein(da, vein_width, vein_sharpness);
	float vb = lm_vein(db, vein_width, vein_sharpness) * layer_b_strength;
	float vein = 1.0 - (1.0 - va) * (1.0 - vb);

	// Soft halo around the veins (wider band, no sharpening).
	float ha = 1.0 - smoothstep(0.0, vein_width * 4.0, da);
	float hb = 1.0 - smoothstep(0.0, vein_width * 4.0, db);
	float halo = max(ha, hb * layer_b_strength);

	// Slow pulsing temperature.
	float pn = lm_noise(p * 0.6 + vec2(t * pulse_speed * 0.3, -t * pulse_speed * 0.2));
	float pulse = mix(1.0, 0.55 + 0.9 * pn, pulse_strength);

	float heat = clamp(vein * pulse + v_lift * ripple_heat * vein, 0.0, 1.0);
	vec3 lava = mix(magma_cool.rgb, magma_hot.rgb, smoothstep(0.4, 1.0, heat));

	// Crust: static mottling, darkened to near black where it is molten.
	float mott = lm_fbm(p * 3.1 + vec2(7.7, 3.3));
	vec3 crust = crust_color.rgb * mix(1.0, 0.45 + 1.1 * mott, crust_variation);
	ALBEDO = mix(crust, lava * 0.04, heat);
	ROUGHNESS = mix(roughness, 0.3, heat);
	SPECULAR = mix(0.3, 0.6, heat);
	METALLIC = 0.0;

	vec3 glow = lava * heat;
	glow += magma_cool.rgb * halo * halo * halo_strength * 0.35 * pulse;
	EMISSION = glow * emission_strength;
}
