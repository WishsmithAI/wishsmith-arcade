// MIT License - Wishsmith
// stylized_wind_foliage.gdshader  (Godot 4.4+)
//
// Vertex wind for trees, bushes, grass and leaves:
//   * height-weighted bend (model-space height, COLOR.r or UV.y as the sway mask)
//   * primary slow sway + secondary fast flutter
//   * a travelling GUST WAVE across world space that visibly rolls over the field
//   * per-instance random phase from the instance origin (MultiMeshInstance3D safe)
//   * sunlit subsurface translucency + wrap diffuse in light() (back-lit leaves glow)
//   * double sided (cull_disabled) with alpha scissor for leaf cards
//
// The vertex() function also runs in the shadow pass, so shadows sway with the foliage.
// Wind offsets are computed in WORLD space and converted back to model space, so
// rotated / scaled instances all lean the same way.

shader_type spatial;
render_mode cull_disabled;

// ---------------------------------------------------------------- surface
group_uniforms surface;
uniform vec4 albedo : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform sampler2D albedo_texture : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform bool use_texture_alpha = false;
uniform float alpha_scissor_threshold : hint_range(0.0, 1.0) = 0.5;
uniform float roughness : hint_range(0.0, 1.0) = 0.85;
uniform float specular_strength : hint_range(0.0, 1.0) = 0.12;

group_uniforms surface.gradient;
uniform float gradient_amount : hint_range(0.0, 1.0) = 0.0;
uniform vec4 base_tint : source_color = vec4(0.22, 0.42, 0.12, 1.0);
uniform vec4 tip_tint : source_color = vec4(0.78, 0.95, 0.38, 1.0);
uniform float tint_variation : hint_range(0.0, 1.0) = 0.12;

// ---------------------------------------------------------------- bend mask
group_uniforms bend_mask;
// 0 = model-space height (VERTEX.y / bend_height), 1 = COLOR.r, 2 = UV.y
uniform int mask_mode : hint_enum("Height (model Y)", "Vertex color R", "UV Y") = 0;
// Flip the mask (UV.y is 0 at the top of a texture in most imports).
uniform bool mask_invert = false;
// Height in model units that counts as "fully bendy" (mask_mode 0 only).
uniform float bend_height : hint_range(0.05, 600.0) = 2.0;
// Added to VERTEX.y before dividing by bend_height. Use it when the mesh origin is not at
// the plant root (root height = -height_offset), e.g. a canopy sphere centered on its origin.
uniform float height_offset : hint_range(-600.0, 600.0) = 0.0;
// Fraction of the height that stays stiff (trunk). 0.4 = lower 40 percent does not move.
uniform float bend_start : hint_range(0.0, 0.95) = 0.0;
// Curve of the bend. 1 = linear, 2 = quadratic (tips move much more than the middle).
uniform float bend_power : hint_range(0.2, 4.0) = 1.6;
// How much the tip drops while it bends so blades keep their length (0 = stretch).
uniform float droop : hint_range(0.0, 1.0) = 0.7;

// ---------------------------------------------------------------- wind
group_uniforms wind;
uniform vec2 wind_direction = vec2(1.0, 0.25); // XZ plane, world space
uniform float wind_strength : hint_range(0.0, 4.0) = 1.0; // master multiplier
uniform float time_scale : hint_range(0.0, 4.0) = 1.0;
uniform float time_offset = 0.0;
uniform float phase_random : hint_range(0.0, 1.0) = 1.0; // per-instance phase spread

group_uniforms wind.sway;
// Amplitudes are a fraction of the reference height, so trees and grass share settings.
uniform float lean : hint_range(0.0, 0.5) = 0.04;
uniform float sway_amplitude : hint_range(0.0, 0.5) = 0.05;
uniform float sway_speed : hint_range(0.0, 8.0) = 1.1;
uniform float sway_phase_scale : hint_range(0.0, 2.0) = 0.25; // phase change per world meter

group_uniforms wind.flutter;
uniform float flutter_amplitude : hint_range(0.0, 0.2) = 0.012;
uniform float flutter_speed : hint_range(0.0, 30.0) = 7.5;
uniform float flutter_scale : hint_range(0.0, 20.0) = 4.0; // spatial frequency over the mesh

group_uniforms wind.gust;
uniform vec2 gust_direction = vec2(1.0, 0.25); // XZ plane, world space
uniform float gust_speed : hint_range(0.0, 30.0) = 4.5;        // meters per second
uniform float gust_wavelength : hint_range(1.0, 200.0) = 22.0; // meters between crests
uniform float gust_strength : hint_range(0.0, 1.0) = 0.22;     // fraction of height
uniform float gust_sharpness : hint_range(0.5, 8.0) = 2.5;     // higher = narrower crests
uniform float gust_flutter_boost : hint_range(0.0, 6.0) = 2.5; // extra flutter in a gust
uniform float gust_tint : hint_range(0.0, 1.0) = 0.3;          // brightening on the crest
uniform vec4 gust_color : source_color = vec4(1.0, 0.95, 0.6, 1.0);

// ---------------------------------------------------------------- lighting
group_uniforms translucency;
uniform float wrap_amount : hint_range(0.0, 1.0) = 0.35;
uniform vec4 sss_color : source_color = vec4(0.55, 0.95, 0.2, 1.0);
uniform float sss_strength : hint_range(0.0, 6.0) = 1.4;
uniform float sss_power : hint_range(0.5, 16.0) = 3.0;
uniform float sss_distortion : hint_range(0.0, 1.0) = 0.35;
// 0 = uniform, 1 = only the tips are thin enough to glow (good for grass).
uniform float sss_tip_bias : hint_range(0.0, 1.0) = 0.0;

varying float v_mask;
varying float v_gust;
varying float v_rand;

const float TAU_C = 6.28318530718;

float hash12(vec2 p) {
	return fract(sin(dot(p, vec2(12.37, 78.91))) * 14375.3167);
}

vec2 safe_dir(vec2 d) {
	float l = length(d);
	return (l < 0.0001) ? vec2(1.0, 0.0) : d / l;
}

// Returns the world-space displacement of one vertex. gust_out is 0..1 (crest strength).
vec3 wind_offset(float t, vec3 pivot, vec3 wpos, vec3 lpos, float mask, float h_vertex, float ref_h, float rnd, out float gust_out) {
	vec2 wd = safe_dir(wind_direction);
	vec2 gd = safe_dir(gust_direction);
	vec2 wperp = vec2(-wd.y, wd.x);
	vec2 gperp = vec2(-gd.y, gd.x);
	float ph = rnd * TAU_C * phase_random;

	// primary sway: slow lean along the wind plus a lazy sideways drift
	float along_phase = dot(wpos.xz, wd) * sway_phase_scale;
	float s1 = sin(t * sway_speed + ph + along_phase);
	float s2 = sin(t * sway_speed * 0.73 + ph * 1.9 + 1.3);
	float prim_along = lean + s1 * sway_amplitude;
	float prim_across = s2 * sway_amplitude * 0.45;

	// travelling gust wave: crests march along gust_direction at gust_speed
	float wl = max(gust_wavelength, 0.01);
	float gx = dot(wpos.xz, gd);
	float gz = dot(wpos.xz, gperp);
	float lateral = 0.5 + 0.5 * sin(gz / (wl * 1.7) + t * 0.31);
	float gphase = (gx - t * gust_speed) / wl + lateral * 0.35;
	float crest = pow(0.5 + 0.5 * sin(TAU_C * gphase), max(gust_sharpness, 0.01));
	float envelope = 0.6 + 0.4 * sin(TAU_C * (gx - t * gust_speed) / (wl * 3.1) + 0.8);
	float gust = crest * (0.7 + 0.3 * lateral) * envelope;
	gust_out = clamp(gust, 0.0, 1.0);
	float swirl = sin(TAU_C * gphase * 1.0 + ph) * 0.2;

	vec2 off = wd * prim_along + wperp * prim_across;
	off += gd * (gust * gust_strength) + gperp * (gust * gust_strength * swirl);
	off *= mask * ref_h;

	// secondary flutter: fast, small, mostly at the tips, stronger inside a gust
	float fp = t * flutter_speed + (lpos.x + lpos.z * 1.3 + lpos.y * 0.7) * flutter_scale + ph * 3.1;
	float f1 = sin(fp);
	float f2 = sin(fp * 1.37 + 2.1);
	float fl = flutter_amplitude * (1.0 + gust * gust_flutter_boost) * mask * ref_h;
	vec2 foff = (wd * f1 + wperp * f2) * fl;

	float d = length(off);
	float hv = max(h_vertex, 0.05 * ref_h);
	float drop = min(d * d / (2.0 * hv), d * 0.9) * droop;

	vec3 result = vec3(off.x + foff.x, f2 * fl * 0.5 - drop, off.y + foff.y);
	return result * wind_strength;
}

void vertex() {
	mat3 m3 = mat3(MODEL_MATRIX[0].xyz, MODEL_MATRIX[1].xyz, MODEL_MATRIX[2].xyz);
	vec3 pivot = MODEL_MATRIX[3].xyz; // instance origin: per-instance phase for MultiMesh
	vec3 wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float scale_y = length(m3[1]);

	float raw = (VERTEX.y + height_offset) / max(bend_height, 0.0001);
	if (mask_mode == 1) {
		raw = COLOR.r;
	} else if (mask_mode == 2) {
		raw = UV.y;
	}
	if (mask_invert) {
		raw = 1.0 - raw;
	}
	raw = clamp(raw, 0.0, 1.0);
	float m = clamp((raw - bend_start) / max(1.0 - bend_start, 0.0001), 0.0, 1.0);
	m = pow(m, max(bend_power, 0.05));

	float rnd = hash12(pivot.xz + pivot.y * 0.37);
	float t = TIME * time_scale + time_offset;
	float gust_val;
	float ref_h = bend_height * scale_y;
	vec3 w_off = wind_offset(t, pivot, wpos, VERTEX, m, raw * ref_h, ref_h, rnd, gust_val);

	VERTEX += inverse(m3) * w_off;

	v_mask = raw;
	v_gust = gust_val * m * clamp(wind_strength, 0.0, 1.0);
	v_rand = rnd;
}

void fragment() {
	vec4 tex = texture(albedo_texture, UV);
	vec3 tint = mix(vec3(1.0), mix(base_tint.rgb, tip_tint.rgb, v_mask), gradient_amount);
	float shade = 1.0 + (v_rand - 0.5) * 2.0 * tint_variation;
	vec3 col = albedo.rgb * tex.rgb * tint * shade;
	col = mix(col, col * gust_color.rgb * 1.4, clamp(v_gust * gust_tint, 0.0, 1.0));
	ALBEDO = col;
	ROUGHNESS = roughness;
	SPECULAR = 0.35;
	// cull_disabled: the engine flips NORMAL on back faces, so lighting is two-sided.
	float a = albedo.a;
	if (use_texture_alpha) {
		a *= tex.a;
	}
	ALPHA = a;
	ALPHA_SCISSOR_THRESHOLD = alpha_scissor_threshold;
}

void light() {
	vec3 n = normalize(NORMAL);
	vec3 l = normalize(LIGHT);
	float ndl = dot(n, l);
	vec3 radiance = LIGHT_COLOR * ATTENUATION / PI;

	// wrap diffuse: soft terminator so shaded sides never go dead black
	float wrapped = clamp((ndl + wrap_amount) / (1.0 + wrap_amount), 0.0, 1.0);
	DIFFUSE_LIGHT += radiance * wrapped;

	// translucency: light coming from behind the leaf bleeds through toward the camera
	vec3 h = normalize(l + n * sss_distortion);
	float vdh = pow(clamp(dot(normalize(VIEW), -h), 0.0, 1.0), sss_power);
	float behind = 1.0 - smoothstep(-0.25, 0.35, ndl);
	float thin = mix(1.0, 0.25 + 0.75 * v_mask, sss_tip_bias);
	DIFFUSE_LIGHT += radiance * sss_color.rgb * (vdh * behind * sss_strength * thin);

	// small blinn highlight, only on the lit side
	vec3 hs = normalize(l + normalize(VIEW));
	float shin = mix(96.0, 6.0, ROUGHNESS);
	SPECULAR_LIGHT += radiance * pow(max(dot(n, hs), 0.0), shin) * specular_strength * step(0.0, ndl) * ndl;
}
