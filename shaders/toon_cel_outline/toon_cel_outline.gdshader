// MIT License - Wishsmith
// toon_cel_outline.gdshader - Godot 4.4+ spatial toon / cel shader.
//
// 3-band stylized ramp driven by light(), so it reacts to DirectionalLight3D /
// OmniLight3D / SpotLight3D and to their shadows (ATTENUATION includes shadow).
// Adds a hard specular dot and a rim light. Optional albedo texture.
//
// Outline: this file is the SURFACE pass only. The inverted-hull outline lives in
// the companion file toon_cel_outline_hull.gdshader - assign it as a ShaderMaterial
// on this material's `next_pass` slot (see README.md).
//
// Tips:
//   * Lower the WorldEnvironment ambient energy (0.2..0.5); ambient light is added
//     on top of the ramp by the engine and washes out the shadow band otherwise.
//   * band_threshold_1 < band_threshold_2. The three bands are:
//       x < t1 : shadow band  (shadow_tint)
//       t1..t2 : mid band     (mid_level)
//       x > t2 : lit band     (full light)
//     where x = max(dot(N, L), 0) * ATTENUATION (so cast shadows fall in band 1).
shader_type spatial;
render_mode cull_back;

group_uniforms surface;
uniform vec4 albedo : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform sampler2D albedo_texture : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform vec2 uv_scale = vec2(1.0, 1.0);
uniform vec2 uv_offset = vec2(0.0, 0.0);
uniform vec4 emission_color : source_color = vec4(0.0, 0.0, 0.0, 1.0);
uniform float emission_energy : hint_range(0.0, 8.0) = 0.0;

group_uniforms toon_ramp;
// Where the shadow->mid and mid->lit transitions happen (in lit-amount space 0..1).
uniform float band_threshold_1 : hint_range(0.0, 1.0) = 0.12;
uniform float band_threshold_2 : hint_range(0.0, 1.0) = 0.62;
// Edge softness of the band steps. 0.0 = razor sharp, 0.05 = slightly feathered.
uniform float band_smoothness : hint_range(0.0, 0.25) = 0.015;
// How bright the middle band is, between shadow tint (0) and full light (1).
uniform float mid_level : hint_range(0.0, 1.0) = 0.55;
// Multiplier applied to light in the shadow band. Cool purple reads nicely.
uniform vec4 shadow_tint : source_color = vec4(0.42, 0.38, 0.62, 1.0);

group_uniforms specular_dot;
uniform vec4 spec_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);
// Size of the highlight dot (0 = none, 0.1 = big blob).
uniform float spec_size : hint_range(0.0, 0.5) = 0.04;
uniform float spec_smoothness : hint_range(0.0, 0.1) = 0.01;
uniform float spec_strength : hint_range(0.0, 2.0) = 0.6;

group_uniforms rim_light;
uniform vec4 rim_color : source_color = vec4(0.85, 0.92, 1.0, 1.0);
// Fresnel threshold: lower = thicker rim band.
uniform float rim_amount : hint_range(0.0, 1.0) = 0.62;
uniform float rim_smoothness : hint_range(0.0, 0.5) = 0.05;
uniform float rim_strength : hint_range(0.0, 2.0) = 0.7;
// 0 = rim everywhere, 1 = rim only on the lit side facing the light.
uniform float rim_light_bias : hint_range(0.0, 1.0) = 0.7;

void fragment() {
	vec2 uv = UV * uv_scale + uv_offset;
	vec4 tex = texture(albedo_texture, uv);
	vec4 base = albedo * tex;
	ALBEDO = base.rgb;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	METALLIC = 0.0;
	EMISSION = emission_color.rgb * emission_energy;
}

void light() {
	vec3 n = normalize(NORMAL);
	float ndl = dot(n, LIGHT);
	float atten = clamp(ATTENUATION, 0.0, 1.0);

	// 3-band ramp. Shadows (atten -> 0) push x into the shadow band.
	float x = clamp(ndl, 0.0, 1.0) * atten;
	float s1 = smoothstep(band_threshold_1 - band_smoothness, band_threshold_1 + band_smoothness, x);
	float s2 = smoothstep(band_threshold_2 - band_smoothness, band_threshold_2 + band_smoothness, x);
	float level = mid_level * s1 + (1.0 - mid_level) * s2;
	vec3 ramp = mix(shadow_tint.rgb, vec3(1.0), level);

	// LIGHT_COLOR already carries energy * PI, so divide by PI like the docs do.
	vec3 lc = LIGHT_COLOR / PI;
	DIFFUSE_LIGHT += ramp * lc;

	// Hard specular dot (lit side only).
	vec3 h = normalize(LIGHT + VIEW);
	float nh = dot(n, h);
	float sp = smoothstep(1.0 - spec_size - spec_smoothness, 1.0 - spec_size + spec_smoothness, nh);
	sp *= step(0.0, ndl) * atten * step(0.0001, spec_size);

	// Rim light.
	float fres = 1.0 - clamp(dot(n, VIEW), 0.0, 1.0);
	float lit_mask = mix(1.0, smoothstep(-0.25, 0.35, ndl), rim_light_bias);
	float rim = smoothstep(rim_amount - rim_smoothness, rim_amount + rim_smoothness, fres) * lit_mask;

	SPECULAR_LIGHT += (spec_color.rgb * sp * spec_strength + rim_color.rgb * rim * rim_strength) * lc;
}
