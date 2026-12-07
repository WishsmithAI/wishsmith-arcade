// Aurora Sky Dome - dual-ribbon northern lights, vertical gradient, drifting twinkling stars.
// Original MIT code (Wishsmith Wave 11 shader pack). Godot 4.4+ `sky` shader for a Sky resource
// used by Environment (WorldEnvironment). The web twin lives in aurora_sky_dome.web.mjs and
// keeps the same math and uniform meaning.
shader_type sky;

// ---- sky gradient -------------------------------------------------------
uniform vec3 horizon_color : source_color = vec3(0.10, 0.16, 0.30);
uniform vec3 zenith_color : source_color = vec3(0.01, 0.02, 0.09);
uniform vec3 ground_color : source_color = vec3(0.01, 0.02, 0.04);
uniform float gradient_power : hint_range(0.2, 4.0) = 0.65;

// ---- aurora ribbons -----------------------------------------------------
uniform vec3 ribbon_a_color : source_color = vec3(0.12, 1.00, 0.55);
uniform vec3 ribbon_b_color : source_color = vec3(0.70, 0.28, 1.00);
uniform float intensity : hint_range(0.0, 4.0) = 1.3;
uniform float speed : hint_range(0.0, 4.0) = 1.0;
uniform float ribbon_height : hint_range(0.05, 0.9) = 0.34;
uniform float ribbon_gap : hint_range(0.0, 0.6) = 0.20;
uniform float ribbon_width : hint_range(0.04, 0.6) = 0.20;

// ---- stars --------------------------------------------------------------
uniform float star_density : hint_range(0.0, 1.0) = 0.5;
uniform float star_brightness : hint_range(0.0, 4.0) = 2.0;
uniform float twinkle_speed : hint_range(0.0, 10.0) = 3.0;

float hash13(vec3 p) {
	return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float vnoise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	vec3 u = f * f * (3.0 - 2.0 * f);
	float n000 = hash13(i);
	float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
	float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
	float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
	float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
	float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
	float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
	float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
	return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
			mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}

float fbm3(vec3 p) {
	float a = 0.5;
	float s = 0.0;
	for (int i = 0; i < 3; i++) {
		s += a * vnoise(p);
		p = p * 2.03 + vec3(7.1, 3.7, 1.3);
		a *= 0.5;
	}
	return s / 0.875;
}

// One noise-curtain ribbon. `circ` is the unit azimuth circle (seamless around the dome),
// `e` is the elevation (dir.y). Returns brightness 0..~1.2.
float ribbon(vec2 circ, float e, float t, float seed, float center, float width) {
	float wob = fbm3(vec3(circ * 1.6, t * 0.18 + seed)) - 0.5;
	float fold = sin(dot(circ, vec2(1.7, 0.9)) * 2.2 + t * 0.35 + seed * 3.0);
	float c = center + wob * 0.42 + fold * 0.035;
	float u = e - c;
	float lower = exp(-(u * u) / (width * width * 0.09));
	float upper = exp(-pow(max(u, 0.0) / (width * 1.05), 1.4));
	float prof = u < 0.0 ? lower : upper;
	// vertical streaks (the "curtain" rays), drifting sideways over time
	float rays = vnoise(vec3(circ * 11.0, t * 0.55 + seed * 5.0));
	rays = 0.35 + 0.95 * rays * rays;
	float shimmer = 0.8 + 0.2 * sin(t * 1.7 + seed * 11.0 + dot(circ, vec2(5.0, 3.0)));
	return prof * rays * shimmer;
}

float star_layer(vec3 d, float scale, float density, float t, float tw_speed, float seed) {
	vec3 p = d * scale;
	vec3 id = floor(p);
	vec3 f = fract(p) - 0.5;
	float h = hash13(id + seed);
	vec3 off = (vec3(hash13(id + 1.7 + seed), hash13(id + 3.1 + seed), hash13(id + 5.3 + seed)) - 0.5) * 0.7;
	float present = step(1.0 - density * 0.30, h);
	float dist = length(f - off);
	float size = mix(0.05, 0.15, hash13(id + 9.1 + seed));
	float core = smoothstep(size, 0.0, dist);
	float tw = 0.62 + 0.38 * sin(t * tw_speed + h * 61.0);
	return present * core * core * tw * (0.5 + hash13(id + 13.7));
}

void sky() {
	vec3 d = normalize(EYEDIR);
	float e = d.y;
	float t = TIME * speed;

	// vertical gradient: ground -> horizon -> zenith
	float up = clamp(e, 0.0, 1.0);
	vec3 col = mix(horizon_color, zenith_color, pow(up, gradient_power));
	col = mix(col, ground_color, smoothstep(0.0, -0.35, e));

	// aurora ribbons
	vec2 circ = d.xz / max(length(d.xz), 0.0001);
	float fade = smoothstep(0.0, 0.12, e);
	float a = ribbon(circ, e, t, 0.0, ribbon_height, ribbon_width) * fade;
	float b = ribbon(circ.yx * vec2(-1.0, 1.0), e, t * 0.7 + 3.0, 1.0, ribbon_height + ribbon_gap, ribbon_width * 1.15) * fade;
	vec3 tint_a = mix(ribbon_a_color, ribbon_a_color.gbr * 0.6 + vec3(0.1), smoothstep(0.0, 0.5, e - ribbon_height));
	vec3 tint_b = mix(ribbon_b_color, ribbon_b_color.brg * 0.7 + vec3(0.1), smoothstep(0.0, 0.5, e - ribbon_height - ribbon_gap));
	vec3 aur = (tint_a * a + tint_b * b) * intensity;
	col += aur;

	// drifting twinkling stars (slow rotation about the vertical axis)
	float ang = TIME * 0.02;
	float cs = cos(ang);
	float sn = sin(ang);
	vec3 sd = vec3(d.x * cs - d.z * sn, d.y, d.x * sn + d.z * cs);
	float st = star_layer(sd, 38.0, star_density, TIME, twinkle_speed, 0.0)
			+ 0.7 * star_layer(sd, 71.0, star_density, TIME, twinkle_speed * 1.3, 17.0);
	float star_fade = smoothstep(0.0, 0.25, e) * (1.0 - clamp((a + b) * intensity * 0.7, 0.0, 0.9));
	col += vec3(0.85, 0.92, 1.0) * st * star_brightness * star_fade;

	COLOR = col;
}
