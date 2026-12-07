// rainbow_iridescent.gdshader
// View-angle thin-film rainbow pearl / soap-bubble iridescence with a soft rim.
// Original MIT code (Wishsmith shader pack). Godot 4.4+ spatial shader.
//
// Model: a thin transparent film of thickness d (nanometres) and refractive
// index n. For a view angle theta the optical path difference is
//   OPD = 2 * n * d * cos(theta_t),  sin(theta_t) = sin(theta) / n
// and each colour channel interferes at its own wavelength:
//   R_c = 0.5 - 0.5 * cos(2 * PI * (OPD / lambda_c + hue_shift))
// Thickness wobbles with an animated, domain-warped value noise in object
// space, so the rainbow swirls across the surface like a living soap film.
//
// Tip: with bubble_mode = true the surface is see-through in the middle and
// opaque-ish near the silhouette. The shader always writes ALPHA, so Godot
// places it in the transparent pass even when bubble_mode is off.

shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

group_uniforms base_surface;
uniform vec4 base_color : source_color = vec4(0.93, 0.91, 0.96, 1.0);
uniform float surface_roughness : hint_range(0.0, 1.0) = 0.14;
uniform float surface_metallic : hint_range(0.0, 1.0) = 0.15;
uniform float surface_specular : hint_range(0.0, 1.0) = 0.7;

group_uniforms film;
uniform float film_thickness : hint_range(0.0, 1500.0) = 420.0;            // centre thickness in nm
uniform float film_thickness_variation : hint_range(0.0, 1000.0) = 260.0;  // +/- nm swing from noise
uniform float film_ior : hint_range(1.0, 2.5) = 1.33;                      // 1.33 soap, 1.5 pearl
uniform float iridescence : hint_range(0.0, 1.0) = 0.9;                    // film vs base colour mix
uniform float film_saturation : hint_range(0.0, 2.0) = 1.15;
uniform float hue_shift : hint_range(0.0, 1.0) = 0.0;                      // phase offset, one full cycle = 1
uniform float gravity_drain : hint_range(-400.0, 400.0) = 0.0;             // nm per object-space unit of Y

group_uniforms swirl_noise;
uniform float noise_scale : hint_range(0.1, 12.0) = 2.2;
uniform float noise_strength : hint_range(0.0, 1.0) = 0.85;
uniform float swirl : hint_range(0.0, 2.0) = 0.7;                          // domain-warp amount
uniform float swirl_speed : hint_range(0.0, 2.0) = 0.18;

group_uniforms rim_light;
uniform float rim_power : hint_range(0.5, 10.0) = 3.0;
uniform float rim_intensity : hint_range(0.0, 3.0) = 0.75;
uniform vec4 rim_color : source_color = vec4(0.82, 0.92, 1.0, 1.0);
uniform float film_glow : hint_range(0.0, 2.0) = 0.35;                     // film colour added as emission

group_uniforms bubble;
uniform bool bubble_mode = false;
uniform float bubble_alpha_center : hint_range(0.0, 1.0) = 0.10;
uniform float bubble_alpha_edge : hint_range(0.0, 1.0) = 0.80;
uniform float opacity : hint_range(0.0, 1.0) = 1.0;

varying vec3 obj_pos;

float hash31(vec3 p) {
	p = fract(p * vec3(0.1031, 0.1030, 0.0973));
	p += dot(p, p.yxz + 33.33);
	return fract((p.x + p.y) * p.z);
}

float value_noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float n000 = hash31(i);
	float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
	float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
	float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
	float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
	float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
	float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
	float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
	return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
			mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}

// Two-octave noise with a swirling domain warp. Returns roughly 0..1.
float film_noise(vec3 p, float t) {
	vec3 w = vec3(
			value_noise(p + vec3(0.0, t, 0.0)),
			value_noise(p.zxy + vec3(5.2, 0.0, t)),
			value_noise(p.yzx + vec3(t, 9.1, 0.0)));
	p += (w - 0.5) * 2.0 * swirl;
	float n = value_noise(p) * 0.65 + value_noise(p * 2.07 + vec3(3.3, 1.7, t * 0.5)) * 0.35;
	return clamp(n, 0.0, 1.0);
}

// Thin-film interference colour for thickness d (nm) at cos(view angle) = ndv.
vec3 thin_film(float ndv, float d) {
	float n = max(film_ior, 1.0);
	float sin_i2 = 1.0 - ndv * ndv;
	float cos_t = sqrt(max(1.0 - sin_i2 / (n * n), 0.0));
	float opd = 2.0 * n * d * cos_t;
	const vec3 LAMBDA = vec3(650.0, 532.0, 450.0); // R, G, B wavelengths in nm
	vec3 phase = vec3(opd) / LAMBDA + vec3(hue_shift);
	vec3 c = 0.5 - 0.5 * cos(6.28318530718 * phase);
	float lum = dot(c, vec3(0.299, 0.587, 0.114));
	c = mix(vec3(lum), c, film_saturation);
	return clamp(c, 0.0, 1.0);
}

void vertex() {
	obj_pos = VERTEX;
}

void fragment() {
	vec3 n = normalize(NORMAL);
	vec3 v = normalize(VIEW);
	float ndv = clamp(dot(n, v), 0.0, 1.0);
	float fres = pow(1.0 - ndv, rim_power);

	float t = TIME * swirl_speed;
	float noise = film_noise(obj_pos * noise_scale, t);
	float d = film_thickness
			+ film_thickness_variation * (noise * 2.0 - 1.0) * noise_strength
			+ gravity_drain * obj_pos.y;
	d = max(d, 0.0);

	vec3 film = thin_film(ndv, d);
	float film_mix = iridescence * (0.4 + 0.6 * smoothstep(0.0, 0.85, 1.0 - ndv));
	vec3 albedo = mix(base_color.rgb, film, film_mix);

	// Soft rim: power falloff, eased in so the centre of the surface stays clean.
	float rim = fres * rim_intensity * smoothstep(0.05, 0.5, 1.0 - ndv);

	ALBEDO = albedo;
	ROUGHNESS = surface_roughness;
	METALLIC = surface_metallic;
	SPECULAR = surface_specular;
	EMISSION = film * film_glow * (0.35 + 0.65 * fres) * iridescence + rim_color.rgb * rim;

	float a = opacity;
	if (bubble_mode) {
		float film_lum = dot(film, vec3(0.299, 0.587, 0.114));
		a = clamp(mix(bubble_alpha_center, bubble_alpha_edge, clamp(fres * 1.4, 0.0, 1.0)) + film_lum * 0.12 * iridescence, 0.0, 1.0) * opacity;
	}
	ALPHA = a * base_color.a;
}
