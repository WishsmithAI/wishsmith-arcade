shader_type canvas_item;
// crt_arcade_bezel - retro toybox arcade screen (MIT, original).
// Barrel curvature, phosphor RGB subpixel grille, vignette, gentle scanline
// pulse, and a rounded bezel mask with a soft glow.
//
// Use on a fullscreen ColorRect (reads the screen via hint_screen_texture)
// or on a TextureRect (set use_screen = false to sample the node's texture).

uniform sampler2D screen_tex : hint_screen_texture, repeat_disable, filter_linear;

uniform bool use_screen = true;
// Fraction of the screen the node covers (1,1 for a fullscreen overlay).
uniform vec2 screen_region = vec2(1.0, 1.0);
// Width / height of the node; keeps the bezel corners circular.
uniform float aspect = 1.7778;

uniform float curvature : hint_range(0.0, 0.5) = 0.12;

uniform float grille_strength : hint_range(0.0, 1.0) = 0.35;
// Number of RGB triads across the screen width.
uniform float grille_cells : hint_range(40.0, 1200.0) = 320.0;

uniform float scanline_density : hint_range(20.0, 1000.0) = 240.0;
uniform float scanline_strength : hint_range(0.0, 1.0) = 0.25;
uniform float scanline_pulse : hint_range(0.0, 1.0) = 0.30;
uniform float scanline_pulse_speed : hint_range(0.0, 8.0) = 1.4;
uniform float scanline_scroll : hint_range(-4.0, 4.0) = 0.35;

uniform float vignette : hint_range(0.0, 1.5) = 0.55;

uniform float bezel_radius : hint_range(0.0, 0.8) = 0.16;
uniform float bezel_inset : hint_range(0.0, 0.4) = 0.04;
uniform float bezel_softness : hint_range(0.001, 0.2) = 0.012;
uniform float bezel_glow : hint_range(0.0, 2.0) = 0.6;
uniform float bezel_glow_falloff : hint_range(1.0, 40.0) = 9.0;
uniform vec4 bezel_color : source_color = vec4(0.07, 0.06, 0.09, 1.0);
uniform float bezel_opacity : hint_range(0.0, 1.0) = 1.0;

uniform vec4 tint : source_color = vec4(1.0, 0.96, 0.90, 1.0);
uniform float brightness : hint_range(0.2, 2.5) = 1.15;

float tri_peak(float phase, float center) {
	float d = abs(phase - center);
	d = min(d, 1.0 - d);
	return clamp(1.0 - d * 3.0, 0.0, 1.0);
}

float rounded_box_sdf(vec2 p, vec2 half_size, float r) {
	vec2 q = abs(p) - half_size + vec2(r);
	return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

void fragment() {
	// Centered coordinates, -1..1, then barrel warp.
	vec2 c = UV * 2.0 - 1.0;
	vec2 warped = c * (1.0 + curvature * (c.yx * c.yx));
	vec2 uv2 = warped * 0.5 + 0.5;

	// Rounded bezel window in the warped space (units: half-height = 1).
	vec2 p = warped * vec2(aspect, 1.0);
	vec2 half_size = vec2(aspect, 1.0) - vec2(bezel_inset * 2.0);
	float r = min(bezel_radius * 2.0, min(half_size.x, half_size.y));
	float d = rounded_box_sdf(p, half_size, r);
	float screen_mask = 1.0 - smoothstep(-bezel_softness, bezel_softness, d);

	// Source sample (clamped so the warp never reads outside the image).
	vec2 suv = clamp(uv2, vec2(0.0), vec2(1.0));
	vec3 src;
	if (use_screen) {
		vec2 screen_sample = SCREEN_UV + (suv - UV) * screen_region;
		src = textureLod(screen_tex, screen_sample, 0.0).rgb;
	} else {
		src = texture(TEXTURE, suv).rgb;
	}

	// Phosphor RGB subpixel grille (brightness-normalised so peaks stay <= 1).
	float phase = fract(suv.x * grille_cells);
	vec3 peaks = vec3(tri_peak(phase, 1.0 / 6.0), tri_peak(phase, 0.5), tri_peak(phase, 5.0 / 6.0));
	vec3 grille = mix(vec3(1.0), peaks * 3.0, grille_strength) / (1.0 + 2.0 * grille_strength);
	vec3 col = src * grille;

	// Gentle scanline pulse.
	float line = 0.5 + 0.5 * sin((suv.y * scanline_density + TIME * scanline_scroll) * TAU);
	float pulse = 1.0 + scanline_pulse * sin(TIME * scanline_pulse_speed * TAU * 0.5);
	col *= 1.0 - clamp(scanline_strength * pulse, 0.0, 1.0) * (1.0 - line);

	// Vignette.
	float vig = 1.0 - vignette * dot(c, c) * 0.5;
	col *= clamp(vig, 0.0, 1.0);

	col *= tint.rgb * brightness;

	// Soft inner glow hugging the bezel edge, plus outer halo on the bezel.
	float inner = exp(-max(-d, 0.0) * bezel_glow_falloff * 2.0) * screen_mask;
	col += tint.rgb * inner * bezel_glow * 0.12;
	float halo = exp(-max(d, 0.0) * bezel_glow_falloff) * (1.0 - screen_mask);
	vec3 bezel = bezel_color.rgb + tint.rgb * halo * bezel_glow * 0.35;

	vec3 outc = mix(bezel, col, screen_mask);
	float a = mix(bezel_opacity * bezel_color.a, 1.0, screen_mask);
	COLOR = vec4(outc, a);
}
