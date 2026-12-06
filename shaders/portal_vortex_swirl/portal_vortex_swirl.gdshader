// MIT License - Wishsmith
// Portal Vortex Swirl - a procedural magic portal disc (no textures).
//
// Look:    a swirling vortex whose twist grows toward the centre, spiral arms
//          made from in-shader fbm noise that drifts inward, a hot glowing core,
//          a chromatic rim ring (the R, G and B channels sit at slightly
//          different radii), and a soft alpha fade at the disc edge.
// Mesh:    UV based. Put it on a QuadMesh (or PlaneMesh / any disc or quad with
//          UV 0..1). The disc is inscribed in the UV square: radius 1.0 is the
//          middle of each quad edge, so scale the MeshInstance3D to size the portal.
//          Face the quad toward the player (QuadMesh faces +Z by default).
// Blend:   blend_add, unshaded, cull_disabled, depth_draw_never. Output colour is
//          ALBEDO * ALPHA, so the portal only ever brightens what is behind it.
//          For a "solid" blended portal change `blend_add` to `blend_mix` (the
//          alpha already follows the pattern coverage).
// Time:    animation comes from TIME. `time_offset` shifts the phase so several
//          portals do not pulse in sync. `swirl_speed` = 0 freezes the animation.

shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never;

group_uniforms colors;
uniform vec4 inner_color : source_color = vec4(0.55, 0.95, 1.0, 1.0);   // colour near the centre
uniform vec4 outer_color : source_color = vec4(0.45, 0.1, 0.95, 1.0);   // colour toward the rim
uniform vec4 ring_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);      // tint of the rim ring

group_uniforms vortex;
uniform float swirl_strength : hint_range(0.0, 16.0) = 6.0;   // twist in radians at the very centre
uniform float swirl_speed : hint_range(-4.0, 4.0) = 1.0;      // spin + inward flow speed (negative reverses)
uniform int arm_count : hint_range(1, 16) = 5;                // number of spiral arms
uniform float arm_sharpness : hint_range(0.5, 8.0) = 2.0;     // higher = thinner arms
uniform float noise_scale : hint_range(0.5, 12.0) = 3.5;      // size of the noise detail inside the arms
uniform float time_offset : hint_range(0.0, 100.0) = 0.0;     // phase shift in seconds

group_uniforms rim;
uniform float ring_radius : hint_range(0.1, 1.0) = 0.8;       // 1.0 = quad edge
uniform float ring_width : hint_range(0.005, 0.5) = 0.07;     // half-width of the ring glow
uniform float chromatic_split : hint_range(0.0, 0.1) = 0.018; // radial offset between R, G, B ring copies

group_uniforms finish;
uniform float edge_fade : hint_range(0.0, 1.0) = 0.25;        // fraction of the radius used for the soft edge
uniform float glow_intensity : hint_range(0.0, 6.0) = 1.5;    // colour multiplier (above 1 = HDR, feeds glow)
uniform float alpha : hint_range(0.0, 1.0) = 1.0;             // overall opacity

const float PV_TAU = 6.28318530718;

float pv_hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float pv_vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = pv_hash21(i);
	float b = pv_hash21(i + vec2(1.0, 0.0));
	float c = pv_hash21(i + vec2(0.0, 1.0));
	float d = pv_hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float pv_fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 3; i++) {
		v += a * pv_vnoise(p);
		p = p * 2.03 + vec2(17.1, 9.2);
		a *= 0.5;
	}
	return v / 0.875;
}

vec2 pv_rot(vec2 p, float a) {
	float c = cos(a);
	float s = sin(a);
	return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

// Returns vec4(rgb colour, alpha). `uv` is the mesh UV (0..1), `t` is seconds.
vec4 pv_portal(vec2 uv, float t) {
	vec2 p = (uv - vec2(0.5)) * 2.0;
	float r = length(p);
	if (r >= 1.0) {
		return vec4(0.0);
	}
	float inv = 1.0 - r;
	float tt = t * swirl_speed;

	// Swirl: the angle offset grows toward the centre, and the inside spins faster.
	float twist = swirl_strength * pow(inv, 1.6) + tt * (0.4 + 1.2 * inv);
	vec2 q = pv_rot(p, twist);

	// Spiral arms (integer arm count keeps the atan seam invisible).
	float ang = atan(q.y, q.x);
	float arms = pow(0.5 + 0.5 * cos(ang * float(arm_count)), arm_sharpness);

	// Noise drifts inward: sampling radius grows with time.
	vec2 dir = q / max(r, 0.0001);
	float flow_r = r + tt * 0.18;
	vec2 np = q + dir * (flow_r - r) * smoothstep(0.0, 0.25, r);
	float n = pv_fbm(np * noise_scale);
	float body = clamp(arms * (0.45 + 1.1 * n), 0.0, 1.2);
	body *= smoothstep(0.0, 0.18, r) * 0.85 + 0.15;

	// Colour: inner -> outer gradient, hot white-ish core.
	vec3 ic = inner_color.rgb;
	vec3 oc = outer_color.rgb;
	vec3 base = mix(ic, oc, pow(clamp(r, 0.0, 1.0), 0.8));
	vec3 col = base * (0.18 + 1.25 * body);
	float core = exp(-r * r * 38.0);
	float halo = exp(-r * 3.2) * 0.55;
	col += mix(ic, vec3(1.0), core) * (core * 1.1 + halo);

	// Chromatic rim ring: per-channel radial offsets, a gentle breathing pulse and noisy sparkle.
	float rr = ring_radius * (1.0 + 0.012 * sin(t * 2.6));
	float sparkle = 0.75 + 0.5 * pv_vnoise(q * 6.0 + vec2(tt, -tt));
	vec3 ring = vec3(0.0);
	for (int c = 0; c < 3; c++) {
		float off = (float(c) - 1.0) * chromatic_split;
		float d = abs(r - (rr + off)) / ring_width;
		float k = 1.0 - smoothstep(0.0, 1.0, d);
		ring[c] = pow(k, 1.5) * sparkle;
	}
	col += ring * ring_color.rgb * 1.3;

	// Soft edge + coverage alpha.
	float edge = 1.0 - smoothstep(1.0 - max(edge_fade, 0.001), 1.0, r);
	float cover = clamp((body + core + halo + max(ring.r, max(ring.g, ring.b))) * 3.0, 0.0, 1.0);
	return vec4(col * glow_intensity, alpha * edge * cover);
}

void fragment() {
	vec4 res = pv_portal(UV, TIME + time_offset);
	ALBEDO = res.rgb;
	ALPHA = clamp(res.a, 0.0, 1.0);
}
