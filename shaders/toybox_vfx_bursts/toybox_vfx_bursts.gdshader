// MIT License - Wishsmith
// Toybox VFX Bursts - procedural additive hit effects (no textures).
//
// Modes:   0 starburst | 1 shockwave ring | 2 squash flash | 3 coin sparkle
// Drive:   set `progress` 0..1 from a Tween / AnimationPlayer / script,
//          or tick `auto_play` to animate from TIME (best for looping previews).
// Mesh:    put it on a 1x1 QuadMesh (or any quad with UV 0..1). The quad edge is
//          the effect boundary; scale the MeshInstance3D to set the burst size.
//
// Billboarding: in vertex() the MODELVIEW_MATRIX is rebuilt as
//   VIEW_MATRIX * mat4(INV_VIEW_MATRIX.x, INV_VIEW_MATRIX.y, INV_VIEW_MATRIX.z, MODEL_MATRIX.w)
// i.e. the rotation part of the model-view matrix is replaced by the camera's
// own rotation (so the quad always faces the camera) while the node origin is
// kept. The node scale is then re-applied from the lengths of the model basis
// vectors, so scaling the MeshInstance3D still resizes the burst.
// Turn `billboard` off to keep the node's own orientation (e.g. a flat ground
// shockwave: rotate the quad -90 degrees on X).
//
// Blend: blend_add. Output color = ALBEDO * ALPHA, so overlapping bursts only
// ever brighten the frame. `intensity` above 1.0 gives HDR values (nice with glow).

shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

group_uniforms burst;
uniform int mode : hint_enum("Starburst", "Shockwave Ring", "Squash Flash", "Coin Sparkle") = 0;
uniform float progress : hint_range(0.0, 1.0) = 0.0;
uniform int ease_mode : hint_enum("Out Expo", "Out Cubic", "Out Back", "Out Elastic", "Linear") = 0;
uniform float fade_power : hint_range(0.25, 4.0) = 1.5;
uniform float intensity : hint_range(0.0, 8.0) = 2.0;
uniform bool billboard = true;

group_uniforms colors;
uniform vec4 color_a : source_color = vec4(1.0, 0.62, 0.12, 1.0);   // outer / body
uniform vec4 color_b : source_color = vec4(1.0, 0.97, 0.8, 1.0);    // hot core

group_uniforms shape;
uniform int ray_count : hint_range(3, 32) = 12;                // starburst rays
uniform float ring_thickness : hint_range(0.01, 0.5) = 0.14;   // ring width (quad units, 0..1)
uniform float softness : hint_range(0.0, 1.0) = 0.35;          // 0 crisp cartoon, 1 airy glow
uniform float spin : hint_range(-4.0, 4.0) = 0.25;             // turns per burst

group_uniforms animation;
uniform bool auto_play = false;                        // animate from TIME instead of progress
uniform bool auto_loop = true;
uniform float auto_duration : hint_range(0.05, 10.0) = 0.7;    // seconds per burst
uniform float auto_offset = 0.0;                               // seconds, shift the phase per instance

// ---- easing -----------------------------------------------------------------
float ease_out_expo(float x) {
	return x >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * x);
}

float ease_out_cubic(float x) {
	float f = 1.0 - x;
	return 1.0 - f * f * f;
}

float ease_out_back(float x) {
	float c1 = 1.70158;
	float c3 = c1 + 1.0;
	float f = x - 1.0;
	return 1.0 + c3 * f * f * f + c1 * f * f;
}

float ease_out_elastic(float x) {
	if (x <= 0.0) {
		return 0.0;
	}
	if (x >= 1.0) {
		return 1.0;
	}
	float c4 = TAU / 3.0;
	return pow(2.0, -10.0 * x) * sin((x * 10.0 - 0.75) * c4) + 1.0;
}

float apply_ease(int m, float x) {
	if (m == 0) {
		return ease_out_expo(x);
	} else if (m == 1) {
		return ease_out_cubic(x);
	} else if (m == 2) {
		return ease_out_back(x);
	} else if (m == 3) {
		return ease_out_elastic(x);
	}
	return x;
}

vec2 rot2(vec2 p, float a) {
	float c = cos(a);
	float s = sin(a);
	return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

// Every effect returns vec2(mask 0..1, heat 0..1). heat picks color_a -> color_b.

vec2 fx_starburst(vec2 p, float t, float e, float fade) {
	float r = length(p);
	float a = atan(p.y, p.x) + spin * TAU * t;
	float n = float(ray_count);
	float sharp = mix(14.0, 1.5, softness);
	float rays = pow(0.5 + 0.5 * cos(a * n), sharp);
	float rays_short = pow(0.5 + 0.5 * cos(a * n * 2.0 + PI), sharp * 1.6) * 0.55;
	float len = mix(0.15, 0.97, e);
	float taper = clamp(1.0 - r / len, 0.0, 1.0);
	float taper_s = clamp(1.0 - r / (len * 0.55), 0.0, 1.0);
	float core = exp(-r * r * mix(70.0, 14.0, e)) * (1.0 - t);
	float m = max(rays * taper, rays_short * taper_s) + core;
	float heat = clamp(core * 1.3 + (1.0 - clamp(r / len, 0.0, 1.0)) * 0.45, 0.0, 1.0);
	return vec2(clamp(m, 0.0, 1.0) * fade, heat);
}

vec2 fx_ring(vec2 p, float t, float e, float fade) {
	float r = length(p);
	float big = mix(0.08, 0.9, e);
	float hw = max(ring_thickness * mix(1.0, 0.3, t) * 0.5, 0.004);
	float d = abs(r - big);
	float edge = mix(0.004, hw, softness);
	float ring = 1.0 - smoothstep(hw - edge, hw, d);
	float halo = exp(-d * d / (hw * hw * 6.0 + 0.0001)) * 0.45;
	float d2 = abs(r - big * 0.72);
	float echo = (1.0 - smoothstep(hw * 0.2, hw * 0.8, d2)) * 0.45 * (1.0 - e);
	float fill = (1.0 - smoothstep(0.0, big, r)) * 0.2 * (1.0 - e);
	float m = ring + halo + echo + fill;
	float heat = clamp(1.0 - d / hw, 0.0, 1.0) * 0.85 + fill;
	return vec2(clamp(m, 0.0, 1.0) * fade, clamp(heat, 0.0, 1.0));
}

vec2 fx_squash_flash(vec2 p, float t, float e, float fade) {
	// damped squash and stretch: wide + short first, then tall + thin, settling
	float osc = exp(-6.0 * t) * cos(t * 18.0);
	float sx = 1.0 + 0.6 * osc;
	float sy = 1.0 - 0.5 * osc;
	vec2 q = vec2(p.x / sx, p.y / sy);
	float rq = length(q);
	float disc_r = mix(0.3, 0.66, e);
	float disc = 1.0 - smoothstep(disc_r * (1.0 - 0.85 * softness) - 0.01, disc_r, rq);
	float core = exp(-rq * rq * mix(34.0, 9.0, t));
	float streak = exp(-abs(p.y) * mix(36.0, 90.0, t)) * (1.0 - smoothstep(0.0, 1.0, abs(p.x))) * (1.0 - t);
	float m = disc * 0.75 + core + streak * 0.8;
	float heat = clamp(core + streak * 0.6 + disc * 0.3, 0.0, 1.0);
	return vec2(clamp(m, 0.0, 1.0) * fade, heat);
}

vec2 fx_coin_sparkle(vec2 p, float t, float e, float fade) {
	float r = length(p);
	vec2 pr = rot2(p, spin * TAU * t + 0.0);
	float pulse = (1.0 - t) * smoothstep(0.0, 0.12, t);
	float len = mix(0.2, 0.95, e);
	float wid = mix(70.0, 20.0, softness);
	float hz = exp(-abs(pr.y) * wid) * (1.0 - smoothstep(0.0, len, abs(pr.x)));
	float vt = exp(-abs(pr.x) * wid) * (1.0 - smoothstep(0.0, len, abs(pr.y)));
	vec2 pd = rot2(pr, PI * 0.25);
	float wid2 = wid * 1.7;
	float hz2 = exp(-abs(pd.y) * wid2) * (1.0 - smoothstep(0.0, len * 0.5, abs(pd.x)));
	float vt2 = exp(-abs(pd.x) * wid2) * (1.0 - smoothstep(0.0, len * 0.5, abs(pd.y)));
	float star = max(max(hz, vt), max(hz2, vt2) * 0.6);
	float core = exp(-r * r * mix(120.0, 40.0, softness));
	float dots = 0.0;
	for (int i = 0; i < 6; i++) {
		float fi = float(i);
		float h = fract(sin(fi * 12.9898 + 4.1) * 43758.5453);
		float ang = TAU * (fi / 6.0 + h * 0.2) + spin * TAU * t * 0.5;
		float rad = (0.3 + 0.5 * h) * e;
		vec2 c = vec2(cos(ang), sin(ang)) * rad;
		float tw = 0.5 + 0.5 * sin(t * TAU * (2.0 + h * 3.0) + fi * 1.7);
		vec2 dv = p - c;
		dots += exp(-dot(dv, dv) * mix(900.0, 250.0, softness)) * tw * (1.0 - t);
	}
	float m = (star + core) * pulse + dots * 0.9;
	float heat = clamp(core * pulse + star * pulse * 0.4 + dots * 0.5, 0.0, 1.0);
	return vec2(clamp(m, 0.0, 1.0) * mix(1.0, fade, 0.5), heat);
}

// ---- billboard --------------------------------------------------------------
void vertex() {
	if (billboard) {
		// camera-facing quad, node origin kept, node scale re-applied
		mat4 bb = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
		bb = bb * mat4(
				vec4(length(MODEL_MATRIX[0].xyz), 0.0, 0.0, 0.0),
				vec4(0.0, length(MODEL_MATRIX[1].xyz), 0.0, 0.0),
				vec4(0.0, 0.0, length(MODEL_MATRIX[2].xyz), 0.0),
				vec4(0.0, 0.0, 0.0, 1.0));
		MODELVIEW_MATRIX = bb;
	}
}

void fragment() {
	float t = clamp(progress, 0.0, 1.0);
	if (auto_play) {
		float x = (TIME + auto_offset) / max(auto_duration, 0.001);
		t = auto_loop ? fract(x) : clamp(x, 0.0, 1.0);
	}
	float e = apply_ease(ease_mode, t);
	float fade = pow(1.0 - t, fade_power);
	vec2 p = vec2(UV.x * 2.0 - 1.0, 1.0 - UV.y * 2.0);

	vec2 res;
	if (mode == 0) {
		res = fx_starburst(p, t, e, fade);
	} else if (mode == 1) {
		res = fx_ring(p, t, e, fade);
	} else if (mode == 2) {
		res = fx_squash_flash(p, t, e, fade);
	} else {
		res = fx_coin_sparkle(p, t, e, fade);
	}

	// soft rectangular edge so the quad border never shows
	float edge = 1.0 - smoothstep(0.88, 1.0, max(abs(p.x), abs(p.y)));
	float m = res.x * edge;
	if (m < 0.003) {
		discard;
	}
	vec3 col = mix(color_a.rgb, color_b.rgb, res.y);
	ALBEDO = col * intensity;
	ALPHA = clamp(m, 0.0, 1.0);
}
