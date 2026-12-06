// MIT License - Wishsmith
// cozy_water_caustics.gdshader  -  Godot 4.4.1, spatial
//
// Cozy stylized water for a flat plane (PlaneMesh / QuadMesh rotated flat / box top):
//   * gentle vertex bob  : sum of 3 sines on Y with an analytic normal (no normal map needed)
//   * soft depth tint    : shallow -> deep color from the real water column (depth texture)
//   * caustics           : two Voronoi web layers scrolling in different directions, blended
//                          into the classic caustic web. Drawn on the surface shimmer AND
//                          projected onto whatever lies under the water (seabed, rocks, pool
//                          floor) by rebuilding the world position from the depth texture.
//   * shore foam         : depth-texture compare (water column thickness), noise-broken
//   * fresnel sky tint   : grazing angles reflect a horizon -> zenith sky gradient
//   * cheap sun glint    : analytic sparkle from a sun direction uniform
//
// Requirements / notes
//   * Forward+ or Mobile renderer. The depth + screen textures are only read for the transparent
//     pass, so the water draws after opaque geometry (no extra setup).
//   * Compatibility renderer: set `compatibility_depth = true` (its depth range is -1..1).
//   * The plane should be flat on XZ and use uniform scale (the waves are evaluated in world XZ,
//     so several water tiles line up seamlessly).
//   * Needs something opaque below the surface to show caustics / foam. With nothing under it
//     (open sky behind) the shader simply shows deep color.
//
// render_mode choices
//   blend_mix               : normal alpha blend (alpha fades the shoreline into the scene)
//   depth_draw_opaque       : water never writes depth (it is a transparent surface), so seabed
//                             props and particles sort naturally; opaque parts still depth-test
//   cull_disabled           : the underside is visible when the camera dips below the surface
//   diffuse_lambert         : albedo is black; all body color is emitted, only specular is lit
//   specular_schlick_ggx    : cheapest specular, plays well with sky reflection probes

shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_lambert, specular_schlick_ggx;

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform sampler2D depth_texture : hint_depth_texture, repeat_disable, filter_nearest;

group_uniforms palette;
/** Color of the water column where it is very shallow. */
uniform vec3 shallow_color : source_color = vec3(0.50, 0.89, 0.83);
/** Color of the water column where it is deep. */
uniform vec3 deep_color : source_color = vec3(0.12, 0.43, 0.60);
/** Foam color along the shore. */
uniform vec3 foam_color : source_color = vec3(1.0, 1.0, 1.0);
/** Reflected sky color looking straight down (zenith). */
uniform vec3 sky_zenith : source_color = vec3(0.62, 0.85, 1.0);
/** Reflected sky color at grazing angles (horizon). */
uniform vec3 sky_horizon : source_color = vec3(0.92, 0.97, 1.0);
/** Color of the caustic light web. */
uniform vec3 caustic_color : source_color = vec3(0.92, 1.0, 1.0);
/** Sun glint color. */
uniform vec3 sun_color : source_color = vec3(1.0, 0.96, 0.84);
group_uniforms;

group_uniforms depth_tint;
/** How fast the water column turns from shallow to deep color (per world unit of depth). */
uniform float absorption : hint_range(0.05, 4.0) = 0.55;
/** Opacity of the water body where it is shallow (0 = see-through, 1 = solid color). */
uniform float shallow_opacity : hint_range(0.0, 1.0) = 0.30;
/** Opacity of the water body where it is deep. */
uniform float deep_opacity : hint_range(0.0, 1.0) = 0.88;
/** Brightness multiplier of the tinted body color (it is emitted, not lit). */
uniform float body_brightness : hint_range(0.2, 2.0) = 1.0;
/** Blur of the see-through scene with depth (mip bias per world unit). 0 = crisp. */
uniform float depth_blur : hint_range(0.0, 3.0) = 0.8;
/** Distance over which the water fades to transparent at the very edge of the shore. */
uniform float edge_fade : hint_range(0.001, 1.0) = 0.12;
/** Global alpha multiplier. */
uniform float surface_alpha : hint_range(0.0, 1.0) = 1.0;
group_uniforms;

group_uniforms bob_waves;
/** Overall time multiplier for every animated effect. */
uniform float time_scale : hint_range(0.0, 4.0) = 1.0;
/** Vertex bob amplitude in world units (sum of 3 sines). */
uniform float bob_height : hint_range(0.0, 0.5) = 0.06;
/** Bob speed multiplier. */
uniform float bob_speed : hint_range(0.0, 4.0) = 1.0;
/** Bob spatial frequency multiplier (higher = shorter waves). */
uniform float bob_frequency : hint_range(0.2, 4.0) = 1.0;
/** Strength of the extra per-pixel ripple normal. */
uniform float detail_ripple : hint_range(0.0, 1.0) = 0.45;
/** How strongly the see-through scene is bent by the waves. */
uniform float refraction_strength : hint_range(0.0, 0.3) = 0.05;
group_uniforms;

group_uniforms caustics;
/** Caustic cell density in cells per world unit. */
uniform float caustic_scale : hint_range(0.1, 6.0) = 0.9;
/** Caustic animation speed. */
uniform float caustic_speed : hint_range(0.0, 3.0) = 0.35;
/** Scroll direction of layer 1 (cells per second, world XZ). */
uniform vec2 caustic_dir_a = vec2(0.9, 0.3);
/** Scroll direction of layer 2 (different direction so the web crosses itself). */
uniform vec2 caustic_dir_b = vec2(-0.55, 0.8);
/** Layer 2 scale relative to layer 1. */
uniform float caustic_layer_ratio : hint_range(0.5, 2.5) = 1.3;
/** Contrast of the web (higher = thinner, sharper lines). */
uniform float caustic_sharpness : hint_range(0.5, 4.0) = 1.6;
/** Strength of the caustics projected onto the seabed / submerged objects. */
uniform float caustic_strength : hint_range(0.0, 3.0) = 1.0;
/** Strength of the caustic shimmer drawn on the water surface itself. */
uniform float surface_caustic : hint_range(0.0, 1.0) = 0.16;
/** Caustics fade with depth: higher = only visible near the surface. */
uniform float caustic_depth_falloff : hint_range(0.0, 3.0) = 0.35;
/** Use a cheap sine layer instead of the second Voronoi layer (about 2x faster). */
uniform bool cheap_second_layer = false;
group_uniforms;

group_uniforms foam;
/** Foam band width in world units of water depth. */
uniform float foam_width : hint_range(0.02, 3.0) = 0.55;
/** How much noise breaks up the foam band (0 = solid band). */
uniform float foam_breakup : hint_range(0.0, 1.0) = 0.6;
/** Foam threshold. Higher = thinner foam. */
uniform float foam_cutoff : hint_range(0.0, 1.0) = 0.28;
/** Softness of the foam edge. */
uniform float foam_softness : hint_range(0.01, 0.6) = 0.18;
/** Foam noise density. */
uniform float foam_noise_scale : hint_range(0.2, 10.0) = 2.2;
/** Speed of the foam breathing in and out. */
uniform float foam_pulse_speed : hint_range(0.0, 6.0) = 1.4;
/** Foam opacity. */
uniform float foam_opacity : hint_range(0.0, 1.0) = 0.95;
group_uniforms;

group_uniforms sky_and_sun;
/** Fresnel exponent (higher = sky tint only at very grazing angles). */
uniform float fresnel_power : hint_range(0.5, 8.0) = 3.0;
/** Strength of the sky tint at grazing angles. */
uniform float fresnel_strength : hint_range(0.0, 1.0) = 0.7;
/** Direction pointing TOWARD the sun, in world space. Need not be normalized. */
uniform vec3 sun_direction = vec3(0.4, 0.8, 0.3);
/** Glint tightness (higher = smaller glints). */
uniform float glint_power : hint_range(8.0, 800.0) = 220.0;
/** Glint brightness. */
uniform float glint_strength : hint_range(0.0, 4.0) = 1.4;
/** 0 = smooth highlight, 1 = fully sparkling highlight. */
uniform float glint_sparkle : hint_range(0.0, 1.0) = 0.6;
/** Specular roughness of the built-in light response. */
uniform float water_roughness : hint_range(0.0, 1.0) = 0.12;
group_uniforms;

group_uniforms compatibility;
/** Enable when the project uses the Compatibility renderer (depth range -1..1). */
uniform bool compatibility_depth = false;
group_uniforms;

varying vec3 v_world;
varying vec2 v_slope;

// ----------------------------------------------------------------------------------------
// helpers
// ----------------------------------------------------------------------------------------

vec2 cw_hash22(vec2 p) {
	p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
	return fract(sin(p) * 43758.5453);
}

float cw_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = cw_hash22(i).x;
	float b = cw_hash22(i + vec2(1.0, 0.0)).x;
	float c = cw_hash22(i + vec2(0.0, 1.0)).x;
	float d = cw_hash22(i + vec2(1.0, 1.0)).x;
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Voronoi F2 - F1 : ~0 on cell borders, so (1 - smoothstep) draws the bright web.
float cw_web(vec2 p, float t) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	float d1 = 8.0;
	float d2 = 8.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 g = vec2(float(x), float(y));
			vec2 o = cw_hash22(i + g);
			o = 0.5 + 0.5 * sin(t + 6.2831853 * o);
			float d = length(g + o - f);
			if (d < d1) {
				d2 = d1;
				d1 = d;
			} else if (d < d2) {
				d2 = d;
			}
		}
	}
	return d2 - d1;
}

// Two layers, two directions, two scales -> multiplied + averaged -> caustic web in 0..1.
float cw_caustics(vec2 xz, float t) {
	vec2 p1 = xz * caustic_scale + caustic_dir_a * t;
	vec2 p2 = (mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8)) * xz) * caustic_scale * caustic_layer_ratio + caustic_dir_b * t;
	float a = 1.0 - smoothstep(0.0, 0.22, cw_web(p1, t * 0.9));
	float b;
	if (cheap_second_layer) {
		vec2 q = p2 + 0.35 * vec2(sin(p2.y * 1.7 + t), sin(p2.x * 1.9 - t * 1.2));
		float s = abs(sin(q.x * 3.14159) * sin(q.y * 3.14159));
		b = 1.0 - smoothstep(0.0, 0.35, s);
	} else {
		b = 1.0 - smoothstep(0.0, 0.22, cw_web(p2, t * 1.1 + 3.0));
	}
	float c = mix(0.5 * (a + b), sqrt(a * b), 0.6);
	return pow(clamp(c, 0.0, 1.0), caustic_sharpness);
}

// One sine wave: accumulates height in r and the two horizontal slopes in g (d/dx) and b (d/dz).
void cw_wave(vec2 p, float t, vec2 k, float amp, float w, float phase, inout vec3 r) {
	float s = k.x * p.x + k.y * p.y + w * t + phase;
	r.x += amp * sin(s);
	r.y += amp * k.x * cos(s);
	r.z += amp * k.y * cos(s);
}

// Gentle bob: three sines with different headings. Returns (height, dh/dx, dh/dz).
vec3 cw_bob(vec2 p, float t) {
	float f = bob_frequency;
	float s = bob_speed;
	vec3 r = vec3(0.0);
	cw_wave(p, t, vec2(0.85, 0.35) * f, bob_height * 0.55, 1.10 * s, 0.0, r);
	cw_wave(p, t, vec2(-0.40, 0.95) * f * 1.7, bob_height * 0.30, 1.55 * s, 1.7, r);
	cw_wave(p, t, vec2(0.60, -0.80) * f * 2.9, bob_height * 0.15, 2.10 * s, 4.1, r);
	return r;
}

vec3 cw_view_pos(vec2 uv, float raw, mat4 inv_proj) {
	float z = compatibility_depth ? raw * 2.0 - 1.0 : raw;
	vec3 ndc = vec3(uv * 2.0 - 1.0, z);
	vec4 v = inv_proj * vec4(ndc, 1.0);
	return v.xyz / v.w;
}

// ----------------------------------------------------------------------------------------
// vertex: bob + analytic normal
// ----------------------------------------------------------------------------------------

void vertex() {
	float t = TIME * time_scale;
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 w = cw_bob(wp.xz, t);
	VERTEX.y += w.x;
	NORMAL = normalize(vec3(-w.y, 1.0, -w.z));
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_slope = w.yz;
}

// ----------------------------------------------------------------------------------------
// fragment
// ----------------------------------------------------------------------------------------

void fragment() {
	float t = TIME * time_scale;
	vec3 wp = v_world;

	// -- normal: analytic bob slope + a little high frequency ripple (world space) ----------
	vec3 rip = vec3(0.0);
	cw_wave(wp.xz, t, vec2(4.7, 2.1), 0.012, 2.3, 0.7, rip);
	cw_wave(wp.xz, t, vec2(-2.9, 5.3), 0.010, 2.9, 2.2, rip);
	vec3 wn = normalize(vec3(-(v_slope.x + rip.y * detail_ripple), 1.0, -(v_slope.y + rip.z * detail_ripple)));
	bool under = !FRONT_FACING;
	if (under) {
		wn = -wn;
	}
	vec3 vn = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	NORMAL = vn;
	ROUGHNESS = water_roughness;
	SPECULAR = 0.5;
	METALLIC = 0.0;
	ALBEDO = vec3(0.0);

	vec3 sun = normalize(sun_direction);
	vec3 view_w = normalize((INV_VIEW_MATRIX * vec4(VIEW, 0.0)).xyz); // surface -> camera

	if (under) {
		// seen from below: flat deep tint with a little sky window, no depth tricks
		float up_d = clamp(dot(view_w, vec3(0.0, -1.0, 0.0)), 0.0, 1.0);
		vec3 ucol = mix(deep_color, sky_horizon, pow(up_d, 3.0) * 0.5) * body_brightness;
		ucol += caustic_color * cw_caustics(wp.xz, t * caustic_speed) * surface_caustic;
		EMISSION = ucol;
		ALPHA = 0.55 * surface_alpha;
	} else {
		// -- scene depth -> water column --------------------------------------------------
		vec3 flat_up_v = (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
		vec2 refr = (vn - flat_up_v).xy * refraction_strength;
		float surf_lin = -VERTEX.z;

		float raw0 = texture(depth_texture, SCREEN_UV).r;
		vec3 vpos0 = cw_view_pos(SCREEN_UV, raw0, INV_PROJECTION_MATRIX);

		vec2 uv_r = clamp(SCREEN_UV + refr, vec2(0.001), vec2(0.999));
		float raw_r = texture(depth_texture, uv_r).r;
		vec3 vpos_r = cw_view_pos(uv_r, raw_r, INV_PROJECTION_MATRIX);
		if (-vpos_r.z < surf_lin) {
			// refracted ray hit something in FRONT of the water: do not smear it in
			uv_r = SCREEN_UV;
			vpos_r = vpos0;
		}

		vec3 floor_w = (INV_VIEW_MATRIX * vec4(vpos_r, 1.0)).xyz;
		float column = max(wp.y - floor_w.y, 0.0);
		float column_view = max(-vpos0.z - surf_lin, 0.0);
		float depth01 = 1.0 - exp(-column * absorption);

		// -- see-through color + caustics on the floor ---------------------------------------
		float lod = clamp(column * depth_blur, 0.0, 5.0);
		vec3 under_col = textureLod(screen_texture, uv_r, lod).rgb;
		float c_floor = cw_caustics(floor_w.xz, t * caustic_speed);
		float c_fade = exp(-column * caustic_depth_falloff) * smoothstep(0.0, 0.08, column);
		under_col += caustic_color * c_floor * caustic_strength * c_fade;

		// -- body tint ---------------------------------------------------------------------------
		vec3 body = mix(shallow_color, deep_color, depth01) * body_brightness;
		float body_op = mix(shallow_opacity, deep_opacity, depth01);
		vec3 col = mix(under_col, body, body_op);

		// -- surface shimmer ----------------------------------------------------------------------
		float c_surf = cw_caustics(wp.xz, t * caustic_speed + 7.3);
		col += caustic_color * c_surf * surface_caustic * (1.0 - 0.5 * depth01);

		// -- fresnel sky tint --------------------------------------------------------------------
		float fres = pow(1.0 - clamp(dot(wn, view_w), 0.0, 1.0), fresnel_power);
		vec3 sky = mix(sky_zenith, sky_horizon, fres);
		col = mix(col, sky, fres * fresnel_strength);

		// -- sun glint ---------------------------------------------------------------------------------
		vec3 refl = reflect(-view_w, wn);
		float glint = pow(max(dot(refl, sun), 0.0), glint_power);
		float spark = smoothstep(0.35, 0.8, cw_noise(wp.xz * 9.0 + vec2(t * 1.3, -t * 0.9)));
		glint *= mix(1.0, spark * 1.6, glint_sparkle);
		col += sun_color * glint * glint_strength;

		// -- shore foam (depth texture compare) -----------------------------------------------
		float pulse = 0.5 + 0.5 * sin(t * foam_pulse_speed + wp.x * 0.6 + wp.z * 0.45);
		float width = foam_width * (1.0 + 0.3 * pulse);
		float foam_line = 1.0 - clamp(column_view / width, 0.0, 1.0);
		float fn = 0.6 * cw_noise(wp.xz * foam_noise_scale + vec2(t * 0.15, -t * 0.10))
				+ 0.4 * cw_noise(wp.xz * foam_noise_scale * 2.3 + vec2(-t * 0.20, t * 0.12));
		float fval = foam_line - (1.0 - fn) * foam_breakup;
		float foam = smoothstep(foam_cutoff, foam_cutoff + foam_softness, fval) * foam_opacity;
		col = mix(col, foam_color, foam);

		float edge = smoothstep(0.0, edge_fade, column_view);
		float alpha = max(edge, foam);
		alpha = max(alpha, clamp(glint * glint_strength, 0.0, 1.0));

		EMISSION = col;
		ALPHA = clamp(alpha, 0.0, 1.0) * surface_alpha;
	}
}
