// MIT License - Wishsmith
// snow_sparkle_glint.gdshader - Godot 4.4+ spatial stylized alpine snow.
//
// Look: soft wrapped diffuse with a cool blue shadow tint, a faint cool rim, and
// view-dependent micro-facet glints that twinkle as the camera or light moves.
//
// How the glints work (all in fragment(), consumed in light()):
//   1. The surface position is cut into a 3D grid of cells (cell edge = glint_size).
//   2. Each cell hashes to a random "ice facet" normal (a random direction in the hemisphere
//      of N, blended toward N by 1 - facet_spread) and a
//      jittered centre point. Only glint_density of the cells carry a facet at all.
//   3. A round dot (radius 0.4 cells) around the centre masks where the cell sparkles.
//   4. In light(), the facet fires when its normal lines up with the half vector between
//      the light and the view: pow(max(dot(facet, H), 0), glint_sharpness). Moving the
//      camera changes H, so different cells fire -> classic snow sparkle.
//   5. Each facet also slowly drifts and its brightness pulses (twinkle_speed/depth), so
//      the field shimmers even when nothing moves.
//
// Lighting: the diffuse and glint terms are written in light(), so they react to every
// DirectionalLight3D / OmniLight3D / SpotLight3D and to their shadows (ATTENUATION).
// Tips:
//   * Lower WorldEnvironment ambient energy (0.2..0.5); ambient is added by the engine on
//     top of the shadow tint. Turn Glow on and raise glint_intensity for a bloomy sparkle.
//   * The shadow tint is a multiplier on the light colour: it is applied per light.
//   * Render quality: the cell grid is world space by default, so sparkles stay put while
//     objects move. Enable object_space_glints for moving objects (glints ride along).
shader_type spatial;
render_mode cull_back;

group_uniforms surface;
// Snow base colour (multiplied by the light in light()).
uniform vec4 snow_color : source_color = vec4(0.93, 0.96, 1.0, 1.0);
// Colour multiplier applied where the surface is turned away from, or shadowed from, the light.
uniform vec4 shadow_tint : source_color = vec4(0.42, 0.56, 0.86, 1.0);
// Wrapped diffuse: 0 = plain Lambert, 1 = very soft (light reaches well past the terminator).
uniform float wrap_amount : hint_range(0.0, 1.5) = 0.5;

group_uniforms glints;
uniform vec4 glint_color : source_color = vec4(0.9, 0.97, 1.0, 1.0);
// Fraction of grid cells that contain an ice facet (0 = no glints).
uniform float glint_density : hint_range(0.0, 1.0) = 0.55;
// Grid cell edge length in world units (object units when object_space_glints is on).
// Sparkle dot radius is 0.4 of this. Smaller = finer, more numerous sparkles.
uniform float glint_size : hint_range(0.005, 0.5) = 0.07;
// Peak brightness of a glint (HDR; values above 1 bloom when Glow is enabled).
uniform float glint_intensity : hint_range(0.0, 16.0) = 4.0;
// Exponent of the facet lobe. Higher = rarer, tighter, more precise sparkles.
uniform float glint_sharpness : hint_range(4.0, 512.0) = 50.0;
// How far facet normals tilt away from the surface normal: 0 = facets follow the surface
// (mirror-like glare), 1 = fully random crystal orientation (classic sparkle).
uniform float facet_spread : hint_range(0.0, 1.0) = 1.0;
// Distance (view space) over which glints fade out to avoid sub-pixel shimmer.
uniform float glint_fade_distance : hint_range(1.0, 200.0) = 35.0;
// Cells follow the object instead of the world.
uniform bool object_space_glints = false;

group_uniforms twinkle;
// Speed of the per-cell drift/pulse animation. 0 freezes it.
uniform float twinkle_speed : hint_range(0.0, 8.0) = 0.8;
// How strongly brightness pulses (0 = steady glints, 1 = each glint fully blinks).
uniform float twinkle_depth : hint_range(0.0, 1.0) = 0.6;

group_uniforms rim;
uniform vec4 rim_color : source_color = vec4(0.72, 0.86, 1.0, 1.0);
// Rim brightness (0 = off).
uniform float rim_brightness : hint_range(0.0, 3.0) = 0.45;
// Rim falloff exponent: higher = thinner rim.
uniform float rim_power : hint_range(0.5, 8.0) = 3.0;

varying vec3 v_cell_pos;
varying vec3 v_facet_view;
varying float v_glint;

// Dave Hoskins style hash: vec3 -> vec3 in [0,1). Identical in the web port.
vec3 ssg_hash33(vec3 p3) {
	p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
	p3 += dot(p3, p3.yxz + 33.33);
	return fract((p3.xxy + p3.yxx) * p3.zyx);
}

void vertex() {
	vec3 world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_cell_pos = object_space_glints ? VERTEX : world_pos;
}

void fragment() {
	ALBEDO = snow_color.rgb;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	METALLIC = 0.0;

	vec3 n_world = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);

	// The offset keeps flat surfaces at y = 0 from grazing the cell boundary (empty slices).
	vec3 p = v_cell_pos / max(glint_size, 0.0001) + vec3(0.37, 0.5, 0.61);
	vec3 cell = floor(p);
	vec3 local = fract(p);
	vec3 r1 = ssg_hash33(cell);
	vec3 r2 = ssg_hash33(cell + vec3(41.7, 13.3, 27.1));

	// Only some cells hold a facet; the dot sits at a jittered centre inside the cell.
	float has_facet = step(r1.x, glint_density);
	vec3 centre = vec3(0.4) + 0.2 * r2;
	float d = length(local - centre) / 0.4;
	float dot_mask = 1.0 - smoothstep(0.1, 1.0, d);

	// Per-cell animation: facet drift plus a pulsing brightness.
	float phase = r2.y * 6.2831853;
	float rate = 0.6 + 0.8 * r2.z;
	float a = TIME * twinkle_speed * rate + phase;
	vec3 drift = 0.5 * vec3(sin(a), sin(a * 1.3 + 2.0), cos(a * 0.7 + 4.0));
	float pulse = 0.5 + 0.5 * sin(a * 3.0 + phase);
	float tw = mix(1.0, pulse * pulse, twinkle_depth);

	vec3 rnd = normalize(r1.yzx * 2.0 - 1.0 + drift * min(twinkle_speed, 1.0));
	rnd -= 2.0 * min(dot(rnd, n_world), 0.0) * n_world;
	vec3 facet_world = normalize(mix(n_world, rnd, facet_spread));

	float dist = length(VERTEX);
	float fade = 1.0 - smoothstep(0.5 * glint_fade_distance, glint_fade_distance, dist);

	v_facet_view = normalize((VIEW_MATRIX * vec4(facet_world, 0.0)).xyz);
	v_glint = has_facet * dot_mask * tw * fade;
}

void light() {
	vec3 n = normalize(NORMAL);
	vec3 v = normalize(VIEW);
	float ndl = dot(n, LIGHT);
	float atten = clamp(ATTENUATION, 0.0, 1.0);

	// Wrapped diffuse, softened, then pushed toward the shadow tint where unlit.
	float wrapped = clamp((ndl + wrap_amount) / (1.0 + wrap_amount), 0.0, 1.0);
	float lit = smoothstep(0.0, 1.0, wrapped) * atten;
	vec3 ramp = mix(shadow_tint.rgb, vec3(1.0), lit);

	// LIGHT_COLOR already carries energy * PI.
	vec3 lc = LIGHT_COLOR / PI;
	DIFFUSE_LIGHT += ramp * lc;

	// Micro-facet glint: facet normal against the light/view half vector.
	vec3 h = normalize(LIGHT + v);
	vec3 f = normalize(v_facet_view);
	float lobe = pow(max(dot(f, h), 0.0), glint_sharpness);
	float facing = smoothstep(0.0, 0.1, dot(f, LIGHT)) * smoothstep(0.0, 0.1, dot(f, v));
	float reach = smoothstep(-0.15, 0.25, ndl);
	vec3 glint = glint_color.rgb * (lobe * facing * reach * atten * v_glint * glint_intensity);

	// Cool rim, strongest on the lit side.
	float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), rim_power);
	float rim_mask = smoothstep(-0.3, 0.5, ndl);
	vec3 rim = rim_color.rgb * (fres * rim_mask * rim_brightness);

	SPECULAR_LIGHT += (glint + rim) * lc;
}
