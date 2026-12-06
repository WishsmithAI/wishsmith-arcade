// MIT License - Wishsmith
// toon_cel_outline_hull.gdshader - Godot 4.4+ inverted-hull outline pass.
//
// Companion of toon_cel_outline.gdshader. Use it as the `next_pass` of the toon
// material (BaseMaterial.next_pass = ShaderMaterial using THIS shader). It draws the
// mesh again with front faces culled, pushing every vertex outward along its normal
// in CLIP space, so the line keeps a constant width in screen pixels at any distance.
//
// Hard-edged meshes (split normals, e.g. cubes) tear open in the hull. Either bake
// smoothed normals into vertex COLOR (rgb = normal * 0.5 + 0.5) and enable
// `normals_in_vertex_color`, or just use smooth-shaded meshes.
shader_type spatial;
render_mode unshaded, cull_front, depth_draw_opaque;

uniform vec4 outline_color : source_color = vec4(0.06, 0.04, 0.10, 1.0);
// Width in screen pixels (of the viewport this is rendered into).
uniform float outline_width : hint_range(0.0, 16.0) = 2.5;
uniform bool normals_in_vertex_color = false;

void vertex() {
	vec3 n = NORMAL;
	if (normals_in_vertex_color) {
		n = normalize(COLOR.rgb * 2.0 - 1.0);
	}
	vec4 clip = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.0));
	vec3 n_view = normalize(MODELVIEW_NORMAL_MATRIX * n);
	vec2 ndc_dir = (PROJECTION_MATRIX * vec4(n_view, 0.0)).xy;
	// Direction in pixel space so the line width is isotropic on non-square viewports.
	vec2 pix_dir = ndc_dir * VIEWPORT_SIZE;
	float len = length(pix_dir);
	if (len > 0.00001) {
		pix_dir /= len;
		clip.xy += pix_dir * (outline_width * 2.0 / VIEWPORT_SIZE) * clip.w;
	}
	POSITION = clip;
}

void fragment() {
	ALBEDO = outline_color.rgb;
}
