// MIT License - Wishsmith
// Hologram Scanline - sci-fi / sonar hologram look, fully procedural (no textures).
//
// Layers (all added together, then scaled by flicker and intensity):
//   1. Body fill   - a dim tint wash over the whole surface.
//   2. Scanlines   - horizontal bands in WORLD-space Y that scroll over time, so the lines stay
//                    coherent (a fixed grid in the world) while the mesh moves through them.
//   3. Fresnel rim - bright edge glow where the surface turns away from the camera.
//   4. Pulse wave  - a bright sonar-style band that sweeps up the model in OBJECT-space Y,
//                    pauses for pulse_gap seconds, then repeats. It boosts scanlines and rim as it passes.
//   5. Flicker     - subtle shimmer plus rare stutter dips, driven by TIME (shared by every instance
//                    unless you change time_offset per material).
//
// Setup: assign to a MeshInstance3D (material_override or surface material). Works on skinned meshes.
// Blend: blend_add. Output colour = ALBEDO * ALPHA is ADDED to the frame, so overlapping surfaces only
// brighten. Back faces are drawn too (cull_disabled), which gives the classic see-through hologram.
// Switch cull_disabled to cull_back below if you want a cleaner single-layer look.
// depth_draw_never keeps the hologram from hiding things behind it.
//
// Pulse range: pulse_base_y / pulse_height are in the mesh's own (object-space) units, e.g. a 1.8 tall
// character standing on y = 0 wants pulse_base_y = 0.0 and pulse_height = 1.8. Node scale does not matter.

shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

group_uniforms colors;
uniform vec3 tint_color : source_color = vec3(0.1, 0.7, 1.0);       // body wash + scanline colour
uniform vec3 rim_color : source_color = vec3(0.55, 0.95, 1.0);      // fresnel edge glow
uniform vec3 pulse_color : source_color = vec3(0.7, 1.0, 1.0);     // sweeping pulse band

group_uniforms fresnel;
uniform float rim_power : hint_range(0.5, 8.0) = 3.0;               // higher = thinner rim
uniform float rim_strength : hint_range(0.0, 4.0) = 1.6;
uniform float fill_amount : hint_range(0.0, 2.0) = 0.35;            // body wash brightness

group_uniforms scanlines;
uniform float scan_density : hint_range(0.5, 120.0) = 22.0;         // lines per world unit (meter)
uniform float scan_speed : hint_range(-8.0, 8.0) = 0.6;             // world units per second, + = scrolls up
uniform float scan_sharpness : hint_range(1.0, 32.0) = 6.0;         // higher = thinner, crisper lines
uniform float scan_strength : hint_range(0.0, 1.0) = 0.75;          // 0 = no lines, 1 = fully gated by lines

group_uniforms pulse;
uniform float pulse_speed : hint_range(0.05, 20.0) = 1.4;           // object units per second
uniform float pulse_width : hint_range(0.01, 2.0) = 0.18;           // object units, size of the bright band
uniform float pulse_intensity : hint_range(0.0, 4.0) = 0.8;         // 0 disables the pulse
uniform float pulse_gap : hint_range(0.0, 10.0) = 1.2;              // pause between sweeps, seconds
uniform float pulse_base_y : hint_range(-10.0, 10.0) = 0.0;         // object-space Y where the sweep starts
uniform float pulse_height : hint_range(0.05, 20.0) = 2.0;          // object-space distance swept

group_uniforms flicker;
uniform float flicker_amount : hint_range(0.0, 1.0) = 0.12;         // 0 = steady
uniform float flicker_rate : hint_range(1.0, 60.0) = 14.0;          // stutter steps per second

group_uniforms output;
uniform float alpha : hint_range(0.0, 1.0) = 0.85;                  // overall opacity (additive weight)
uniform float intensity : hint_range(0.0, 8.0) = 1.4;               // HDR multiplier (nice with glow)
uniform float time_offset : hint_range(0.0, 100.0) = 0.0;           // desync several holograms

varying vec3 v_world;
varying float v_local_y;

float hash11(float p) {
	p = fract(p * 0.1031);
	p *= p + 33.33;
	p *= p + p;
	return fract(p);
}

float flicker_factor(float t) {
	float id = floor(t * flicker_rate);
	float h = hash11(id);
	float h2 = hash11(id + 17.0);
	float dip = step(0.82, h) * (0.45 + 0.55 * h2);
	float shimmer = 0.5 + 0.5 * sin(t * 47.0 + sin(t * 11.0) * 2.0);
	return clamp(1.0 - flicker_amount * (0.4 * shimmer + 0.9 * dip), 0.0, 1.0);
}

float pulse_band(float local_y, float t) {
	float travel = pulse_height + 2.0 * pulse_width;
	float cycle = travel / pulse_speed + pulse_gap;
	float ph = mod(t, cycle);
	float head = ph * pulse_speed - pulse_width;
	float d = local_y - pulse_base_y - head;
	// sharp leading edge, long soft trailing tail
	float w = pulse_width * mix(2.0, 0.5, step(0.0, d));
	return exp(-(d * d) / (w * w));
}

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_local_y = VERTEX.y;
}

void fragment() {
	float t = TIME + time_offset;
	float ndv = abs(dot(normalize(NORMAL), normalize(VIEW)));
	float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), rim_power);

	float phase = (v_world.y - t * scan_speed) * scan_density;
	float lines = pow(0.5 + 0.5 * cos(6.28318530718 * phase), scan_sharpness);

	float pulse = pulse_band(v_local_y, t) * pulse_intensity;

	float body = fill_amount * mix(1.0 - scan_strength, 1.0, lines);
	vec3 col = tint_color * body;
	col += tint_color * lines * scan_strength * 0.55;
	col += rim_color * fres * rim_strength;
	col += pulse_color * pulse * (0.3 + 0.7 * lines + 0.6 * fres);

	ALBEDO = col * intensity * flicker_factor(t);
	ALPHA = clamp(alpha, 0.0, 1.0);
}
