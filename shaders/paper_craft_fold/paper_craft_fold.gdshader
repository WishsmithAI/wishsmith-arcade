// paper_craft_fold.gdshader
// Crisp origami / cardboard faceted look for Godot 4.4+ (spatial).
// MIT-licensed original work (Wishsmith studio pack, wave 11).
//
// What it does (no extra geometry, no textures):
//   * Flat per-face normal rebuilt from screen-space derivatives of the
//     view-space position, so every triangle reads as one paper facet.
//   * Crease lines: anti-aliased fold lines laid across object space (two
//     crossing pleat directions) with a width measured in screen pixels,
//     plus a soft darkening where the flat facet normal departs from the
//     mesh's smooth vertex normal (the corners of low-poly facets).
//   * Two-tone fold bands: a soft triangle-wave stripe across object space
//     plus a stable per-facet tint, blending paper_color and paper_color_b.
//   * Tactile grain: fine value-noise tooth plus stretched fibre streaks.
//   * Soft toon-ish light ramp written in a custom light() function.

shader_type spatial;
render_mode cull_back, depth_draw_opaque, specular_disabled;

group_uniforms paper;
uniform vec4 paper_color : source_color = vec4(0.93, 0.87, 0.74, 1.0);
uniform vec4 paper_color_b : source_color = vec4(0.82, 0.70, 0.52, 1.0);
uniform float facet_tint : hint_range(0.0, 1.0) = 0.35;
uniform float facet_contrast : hint_range(0.0, 2.0) = 1.15;
uniform float toon_softness : hint_range(0.01, 0.6) = 0.22;
uniform float paper_lift : hint_range(0.0, 0.5) = 0.06;

group_uniforms creases;
uniform vec4 crease_color : source_color = vec4(0.30, 0.20, 0.12, 1.0);
uniform float crease_width : hint_range(0.0, 8.0) = 1.6;
uniform float crease_strength : hint_range(0.0, 1.0) = 0.85;
uniform float fold_cross : hint_range(0.0, 1.0) = 0.6;
uniform float edge_darken : hint_range(0.0, 1.0) = 0.3;

group_uniforms fold_bands;
uniform float fold_band_scale : hint_range(0.0, 20.0) = 2.5;
uniform float fold_band_strength : hint_range(0.0, 1.0) = 0.45;
uniform vec3 fold_band_dir = vec3(0.4, 1.0, 0.2);
uniform float fold_band_offset = 0.0;

group_uniforms grain;
uniform float grain_scale : hint_range(1.0, 400.0) = 90.0;
uniform float grain_strength : hint_range(0.0, 1.0) = 0.22;
uniform float fiber_strength : hint_range(0.0, 1.0) = 0.35;

varying vec3 v_obj_pos;

float pcf_hash13(vec3 p) {
	p = fract(p * 0.1031);
	p += dot(p, p.zyx + 31.32);
	return fract((p.x + p.y) * p.z);
}

float pcf_vnoise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float n000 = pcf_hash13(i);
	float n100 = pcf_hash13(i + vec3(1.0, 0.0, 0.0));
	float n010 = pcf_hash13(i + vec3(0.0, 1.0, 0.0));
	float n110 = pcf_hash13(i + vec3(1.0, 1.0, 0.0));
	float n001 = pcf_hash13(i + vec3(0.0, 0.0, 1.0));
	float n101 = pcf_hash13(i + vec3(1.0, 0.0, 1.0));
	float n011 = pcf_hash13(i + vec3(0.0, 1.0, 1.0));
	float n111 = pcf_hash13(i + vec3(1.0, 1.0, 1.0));
	return mix(
		mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
		mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
		f.z);
}

// Anti-aliased crease at every integer value of `phase`.
// `px_width` is the full line width in screen pixels.
float pcf_fold_line(float phase, float px_width) {
	float fw = max(fwidth(phase), 0.00001);
	float dist_px = abs(fract(phase + 0.5) - 0.5) / fw;
	float line = 1.0 - smoothstep(px_width * 0.5, px_width * 0.5 + 1.0, dist_px);
	// fade out when pleats get smaller than ~2 pixels (distance / minification)
	return line * (1.0 - smoothstep(0.2, 0.5, fw));
}

void vertex() {
	v_obj_pos = VERTEX;
}

void fragment() {
	// ---- flat facet normal from derivatives (view space) ----
	vec3 dpx = dFdx(VERTEX);
	vec3 dpy = dFdy(VERTEX);
	vec3 face_n = normalize(cross(dpx, dpy));
	face_n = faceforward(face_n, VERTEX, face_n); // always toward the viewer

	// ---- object-space facet id (view independent) ----
	vec3 odx = dFdx(v_obj_pos);
	vec3 ody = dFdy(v_obj_pos);
	vec3 obj_n = abs(normalize(cross(odx, ody)));
	float facet_id = pcf_hash13(floor(obj_n * 7.0 + 0.5) + vec3(3.7, 1.3, 9.1));

	// ---- fold geometry: two crossing pleat directions in object space ----
	vec3 bdir = normalize(fold_band_dir + vec3(0.0001));
	vec3 up_ref = abs(bdir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
	vec3 bdir2 = normalize(cross(bdir, up_ref) * 1.2 + bdir * 0.8); // diagonal pleats
	float bphase = dot(v_obj_pos, bdir) * fold_band_scale + fold_band_offset;
	float bphase2 = dot(v_obj_pos, bdir2) * fold_band_scale;
	float has_folds = step(0.0001, fold_band_scale);

	// ---- crease lines (pixel-width controlled) + facet corner darkening ----
	float line1 = pcf_fold_line(bphase, crease_width);
	float line2 = pcf_fold_line(bphase2, crease_width) * fold_cross;
	float crease = max(line1, line2) * has_folds * crease_strength;
	float dev = 1.0 - abs(dot(face_n, normalize(NORMAL)));
	float corner = smoothstep(0.01, 0.12, dev) * edge_darken;

	// ---- two-tone fold bands ----
	float tri = abs(fract(bphase) - 0.5) * 2.0;
	float band = smoothstep(0.30, 0.70, tri);
	float tone = clamp(band * fold_band_strength + (facet_id - 0.5) * facet_tint, 0.0, 1.0);
	vec3 base = mix(paper_color.rgb, paper_color_b.rgb, tone);

	// ---- paper grain + fibres ----
	vec3 gp = v_obj_pos * grain_scale;
	float tooth = pcf_vnoise(gp) * 0.65 + pcf_vnoise(gp * 2.3 + 11.0) * 0.35;
	float ang = facet_id * 6.2831853;
	float ca = cos(ang);
	float sa = sin(ang);
	vec3 fp = vec3(gp.x * ca - gp.z * sa, gp.y, gp.x * sa + gp.z * ca);
	float fiber = pcf_vnoise(vec3(fp.x * 0.08, fp.y * 0.08, fp.z * 1.6));
	fiber = smoothstep(0.45, 0.85, fiber);
	float grain = (tooth - 0.5) * grain_strength + (fiber - 0.35) * fiber_strength * 0.5;
	base *= 1.0 + grain;

	// ---- crease darkening ----
	base *= 1.0 - corner;
	base = mix(base, crease_color.rgb, crease);

	ALBEDO = clamp(base, vec3(0.0), vec3(1.0));
	ROUGHNESS = 1.0;
	METALLIC = 0.0;
	SPECULAR = 0.0;
	NORMAL = face_n;
	EMISSION = ALBEDO * paper_lift;
}

void light() {
	float ndl = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
	float soft = smoothstep(0.5 - toon_softness, 0.5 + toon_softness, ndl);
	float ramp = mix(ndl, soft, 0.6);
	float shade = clamp(0.5 + (ramp - 0.5) * facet_contrast, 0.0, 1.5);
	DIFFUSE_LIGHT += shade * ATTENUATION * LIGHT_COLOR / PI;
}
