// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// coop_camera.mjs - zero-dependency co-op camera rig for Three.js.
//
// One shared camera tracks the midpoint of two players and zooms to frame both
// (with padding). When the players drift farther apart than `splitDistance` the
// rig animates into a vertical split screen (two cameras, two scissor/viewport
// halves, a thin divider) and animates back once they come closer than
// `mergeDistance` (hysteresis: mergeDistance < splitDistance).
//
// The rig owns the rendering: call rig.update(dt, p1, p2) then rig.render()
// every frame INSTEAD of renderer.render(scene, camera).
//
// The transition is seamless: both half-cameras start as the two halves of the
// merged picture (via camera.setViewOffset) and glide onto their own player.
//
// Usage:
//   import * as THREE from './three.module.js';
//   import { createCoopCameraRig } from './coop_camera.mjs';
//   const rig = createCoopCameraRig(THREE, renderer, scene, { splitDistance: 22 });
//   rig.setTargets(player1Mesh, player2Mesh);       // Object3D, {x,y,z} or [x,y,z]
//   function frame(dt) { rig.update(dt); rig.render(); }

const DEFAULTS = {
	height: 14,            // initial camera height above the focus point (world units)
	pitch: 55,             // degrees the camera looks down (0 = horizon, 90 = top-down)
	yaw: 0,                // degrees the camera is rotated around the focus (0 = camera on +Z)
	fov: 50,               // vertical field of view, degrees
	near: 0.1,
	far: 400,
	minZoom: 9,            // closest camera distance from the focus point
	maxZoom: 32,           // farthest camera distance from the focus point
	padding: 3,            // world units of margin kept around both players
	smoothing: 6,          // focus follow rate (1/s); higher = snappier
	zoomSmoothing: 2.5,    // zoom-in rate (1/s)
	zoomOutSmoothing: 6,   // zoom-out rate (1/s), faster so nobody leaves the frame
	splitDistance: 22,     // players farther apart than this -> split screen
	mergeDistance: 16,     // players closer than this -> merge again (< splitDistance)
	splitOnOverflow: true, // also split when framing both would need more than maxZoom
	splitZoom: null,       // camera distance in split halves (null = initial distance)
	splitTransition: 0.45, // seconds for the split / merge animation
	holdTime: 0.15,        // seconds a split/merge condition must hold before it fires
	separation: 'xz',      // which axes measure player distance: 'xz' | 'xy' | 'xyz'
	dividerWidth: 4,       // divider thickness in CSS pixels when fully split
	dividerColor: 0x0d1117,
	bounds: null,          // { minX, maxX, minY, maxY, minZ, maxZ } (any subset) clamps the focus point
	mode: 'auto',          // 'auto' | 'merged' | 'split'
	viewportWidth: 0,      // 0 = read from renderer.getSize()
	viewportHeight: 0,
	autoResize: false,     // true: window resize also calls renderer.setSize + rig.resize
	onSplitChange: null,   // (isSplit:boolean) => void
};

export function createCoopCameraRig(THREE, renderer, scene, opts = {}) {
	const o = Object.assign({}, DEFAULTS, opts || {});
	o.bounds = o.bounds ? Object.assign({}, o.bounds) : null;

	const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
	const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
	const lerp = (a, b, t) => a + (b - a) * t;
	const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
	const RAD = Math.PI / 180;

	const camera = new THREE.PerspectiveCamera(o.fov, 16 / 9, o.near, o.far);
	const cam1 = new THREE.PerspectiveCamera(o.fov, 8 / 9, o.near, o.far);
	const cam2 = new THREE.PerspectiveCamera(o.fov, 8 / 9, o.near, o.far);
	const vpSave = new THREE.Vector4();
	const scSave = new THREE.Vector4();
	const clrSave = new THREE.Color();
	const sizeTmp = new THREE.Vector2();
	const posTmp = new THREE.Vector3();
	const divColor = new THREE.Color(o.dividerColor);

	// view axes (recomputed by computeAxes)
	const DIR = { x: 0, y: 0, z: 1 };   // focus -> camera
	const FWD = { x: 0, y: 0, z: -1 };  // camera -> focus
	const RIGHT = { x: 1, y: 0, z: 0 };
	const UP = { x: 0, y: 1, z: 0 };

	function computeAxes() {
		const p = clamp(num(o.pitch, 55), 5, 89) * RAD;
		const y = num(o.yaw, 0) * RAD;
		DIR.x = Math.sin(y) * Math.cos(p); DIR.y = Math.sin(p); DIR.z = Math.cos(y) * Math.cos(p);
		FWD.x = -DIR.x; FWD.y = -DIR.y; FWD.z = -DIR.z;
		RIGHT.x = Math.cos(y); RIGHT.y = 0; RIGHT.z = -Math.sin(y);
		// UP = RIGHT x FWD
		UP.x = RIGHT.y * FWD.z - RIGHT.z * FWD.y;
		UP.y = RIGHT.z * FWD.x - RIGHT.x * FWD.z;
		UP.z = RIGHT.x * FWD.y - RIGHT.y * FWD.x;
	}
	computeAxes();

	function baseDistance() {
		return clamp(num(o.height, 14) / Math.sin(clamp(num(o.pitch, 55), 5, 89) * RAD), o.minZoom, o.maxZoom);
	}
	function singleZoom() {
		return clamp(o.splitZoom == null ? baseDistance() : num(o.splitZoom, baseDistance()), o.minZoom, o.maxZoom);
	}

	// ---- state -------------------------------------------------------------
	let disposed = false;
	let t1 = null;
	let t2 = null;
	const P1 = { x: 0, y: 0, z: 0 };
	const P2 = { x: 0, y: 0, z: 0 };
	let has1 = false;
	let has2 = false;
	const FM = { x: 0, y: 0, z: 0 };   // smoothed merged focus
	const F1 = { x: 0, y: 0, z: 0 };   // smoothed player-1 focus
	const F2 = { x: 0, y: 0, z: 0 };   // smoothed player-2 focus
	let distM = baseDistance();        // merged camera distance
	let started = false;
	let splitTarget = false;
	let splitAmt = 0;
	let holdT = 0;
	let separationNow = 0;
	let requiredNow = 0;
	let W = num(o.viewportWidth, 0);
	let H = num(o.viewportHeight, 0);
	let manualSize = W > 0 && H > 0;
	let resizeHandler = null;

	function syncSize() {
		if (manualSize && W > 0 && H > 0) return;
		let w = 0;
		let h = 0;
		try {
			if (renderer && typeof renderer.getSize === 'function') {
				renderer.getSize(sizeTmp);
				w = sizeTmp.x; h = sizeTmp.y;
			}
		} catch (e) { /* keep fallback */ }
		W = w > 0 ? w : (W > 0 ? W : 1280);
		H = h > 0 ? h : (H > 0 ? H : 720);
	}
	syncSize();

	function readPos(t, out) {
		if (!t) return false;
		let x;
		let y;
		let z;
		if (typeof t.getWorldPosition === 'function') {
			t.getWorldPosition(posTmp);
			x = posTmp.x; y = posTmp.y; z = posTmp.z;
		} else if (t.position && typeof t.position.x === 'number') {
			x = t.position.x; y = t.position.y; z = t.position.z;
		} else if (Array.isArray(t)) {
			x = t[0]; y = t[1]; z = t[2];
		} else {
			x = t.x; y = t.y; z = t.z;
		}
		if (!isFinite(x) || !isFinite(z)) return false;
		out.x = x; out.y = isFinite(y) ? y : 0; out.z = z;
		return true;
	}

	function clampFocus(p, out) {
		const b = o.bounds;
		out.x = p.x; out.y = p.y; out.z = p.z;
		if (!b) return out;
		if (typeof b.minX === 'number') out.x = Math.max(out.x, b.minX);
		if (typeof b.maxX === 'number') out.x = Math.min(out.x, b.maxX);
		if (typeof b.minY === 'number') out.y = Math.max(out.y, b.minY);
		if (typeof b.maxY === 'number') out.y = Math.min(out.y, b.maxY);
		if (typeof b.minZ === 'number') out.z = Math.max(out.z, b.minZ);
		if (typeof b.maxZ === 'number') out.z = Math.min(out.z, b.maxZ);
		return out;
	}

	// Camera distance needed so that point p fits (with padding) when looking at focus f.
	function needZoom(f, p, aspect) {
		const vx = p.x - f.x;
		const vy = p.y - f.y;
		const vz = p.z - f.z;
		const xr = vx * RIGHT.x + vy * RIGHT.y + vz * RIGHT.z;
		const yu = vx * UP.x + vy * UP.y + vz * UP.z;
		const dep = vx * FWD.x + vy * FWD.y + vz * FWD.z;
		const tv = Math.tan(num(o.fov, 50) * RAD * 0.5);
		const th = tv * Math.max(aspect, 0.1);
		const need = Math.max((Math.abs(xr) + o.padding) / th, (Math.abs(yu) + o.padding) / tv) - dep;
		return need;
	}
	function needBoth(f, aspect) {
		return Math.max(needZoom(f, P1, aspect), needZoom(f, P2, aspect));
	}

	function placeCamera(cam, f, dist) {
		cam.position.set(f.x + DIR.x * dist, f.y + DIR.y * dist, f.z + DIR.z * dist);
		cam.up.set(0, 1, 0);
		cam.lookAt(f.x, f.y, f.z);
	}

	function separation() {
		const dx = P1.x - P2.x;
		const dy = P1.y - P2.y;
		const dz = P1.z - P2.z;
		if (o.separation === 'xy') return Math.hypot(dx, dy);
		if (o.separation === 'xyz') return Math.hypot(dx, dy, dz);
		return Math.hypot(dx, dz);
	}

	function setSplitTarget(v) {
		if (v === splitTarget) return;
		splitTarget = v;
		holdT = 0;
		if (typeof o.onSplitChange === 'function') {
			try { o.onSplitChange(v); } catch (e) { /* user callback must not break the rig */ }
		}
	}

	// ---- public API --------------------------------------------------------
	const mid = { x: 0, y: 0, z: 0 };
	const tmpFocus = { x: 0, y: 0, z: 0 };

	function snap() {
		if (disposed) return;
		syncSize();
		mid.x = (P1.x + P2.x) / 2; mid.y = (P1.y + P2.y) / 2; mid.z = (P1.z + P2.z) / 2;
		clampFocus(mid, FM);
		clampFocus(P1, F1);
		clampFocus(P2, F2);
		const need = needBoth(FM, W / H);
		distM = clamp(need, o.minZoom, o.maxZoom);
		started = true;
		placeCamera(camera, FM, distM);
	}

	function setTargets(a, b) {
		t1 = a || null;
		t2 = b || null;
		started = false;
		return api;
	}

	function update(dt, p1Pos, p2Pos) {
		if (disposed) return;
		dt = clamp(num(dt, 0), 0, 0.25);
		syncSize();
		const aspect = W / H;

		const r1 = readPos(p1Pos != null ? p1Pos : t1, P1);
		const r2 = readPos(p2Pos != null ? p2Pos : t2, P2);
		if (r1) has1 = true;
		if (r2) has2 = true;
		if (has1 && !has2) { P2.x = P1.x; P2.y = P1.y; P2.z = P1.z; }
		if (has2 && !has1) { P1.x = P2.x; P1.y = P2.y; P1.z = P2.z; }
		if (has1 || has2) {
			if (!started) snap();

			separationNow = separation();
			mid.x = (P1.x + P2.x) / 2; mid.y = (P1.y + P2.y) / 2; mid.z = (P1.z + P2.z) / 2;
			requiredNow = needBoth(mid, aspect);

			// split / merge decision with hysteresis and a short hold timer
			const mergeD = Math.min(num(o.mergeDistance, 16), num(o.splitDistance, 22) * 0.95);
			let want = splitTarget;
			if (o.mode === 'split') want = true;
			else if (o.mode === 'merged') want = false;
			else if (!splitTarget) {
				if (separationNow > o.splitDistance || (o.splitOnOverflow && requiredNow > o.maxZoom)) want = true;
			} else if (separationNow < mergeD && (!o.splitOnOverflow || requiredNow <= o.maxZoom * 0.92)) {
				want = false;
			}
			if (want !== splitTarget) {
				holdT += dt;
				if (holdT >= o.holdTime || o.mode !== 'auto') setSplitTarget(want);
			} else {
				holdT = 0;
			}

			// smoothed focus points
			const kF = 1 - Math.exp(-Math.max(o.smoothing, 0) * dt);
			clampFocus(mid, tmpFocus);
			FM.x += (tmpFocus.x - FM.x) * kF; FM.y += (tmpFocus.y - FM.y) * kF; FM.z += (tmpFocus.z - FM.z) * kF;
			clampFocus(P1, tmpFocus);
			F1.x += (tmpFocus.x - F1.x) * kF; F1.y += (tmpFocus.y - F1.y) * kF; F1.z += (tmpFocus.z - F1.z) * kF;
			clampFocus(P2, tmpFocus);
			F2.x += (tmpFocus.x - F2.x) * kF; F2.y += (tmpFocus.y - F2.y) * kF; F2.z += (tmpFocus.z - F2.z) * kF;

			// smoothed auto-zoom for the merged view
			const goal = clamp(needBoth(FM, aspect), o.minZoom, o.maxZoom);
			const rate = goal > distM ? o.zoomOutSmoothing : o.zoomSmoothing;
			distM += (goal - distM) * (1 - Math.exp(-Math.max(rate, 0) * dt));
		}

		// animate the split amount
		const goalS = splitTarget ? 1 : 0;
		const step = dt / Math.max(num(o.splitTransition, 0.45), 0.001);
		if (splitAmt < goalS) splitAmt = Math.min(goalS, splitAmt + step);
		else if (splitAmt > goalS) splitAmt = Math.max(goalS, splitAmt - step);

		// place cameras (main = merged; halves blend from merged to their own player)
		placeCamera(camera, FM, distM);
		if (splitAmt > 0.0005) {
			const e = ease(splitAmt);
			const sz = singleZoom();
			tmpFocus.x = lerp(FM.x, F1.x, e); tmpFocus.y = lerp(FM.y, F1.y, e); tmpFocus.z = lerp(FM.z, F1.z, e);
			placeCamera(cam1, tmpFocus, lerp(distM, sz, e));
			tmpFocus.x = lerp(FM.x, F2.x, e); tmpFocus.y = lerp(FM.y, F2.y, e); tmpFocus.z = lerp(FM.z, F2.z, e);
			placeCamera(cam2, tmpFocus, lerp(distM, sz, e));
		}
	}

	function drawHalf(cam, x, w, isRight, e) {
		const fullW = lerp(W, w, e);
		cam.fov = o.fov;
		cam.near = o.near;
		cam.far = o.far;
		cam.aspect = fullW / H;
		cam.setViewOffset(fullW, H, isRight ? fullW - w : 0, 0, w, H);
		renderer.setViewport(x, 0, w, H);
		renderer.setScissor(x, 0, w, H);
		renderer.setScissorTest(true);
		renderer.render(scene, cam);
	}

	function render() {
		if (disposed || !renderer || !scene) return;
		syncSize();
		const prevAuto = renderer.autoClear;
		const prevScissorTest = renderer.getScissorTest();
		const prevAlpha = renderer.getClearAlpha();
		renderer.getViewport(vpSave);
		renderer.getScissor(scSave);
		renderer.getClearColor(clrSave);
		try {
			renderer.autoClear = true;
			if (splitAmt <= 0.0005) {
				camera.fov = o.fov;
				camera.near = o.near;
				camera.far = o.far;
				camera.aspect = W / H;
				camera.updateProjectionMatrix();
				renderer.setScissorTest(false);
				renderer.setViewport(0, 0, W, H);
				renderer.render(scene, camera);
			} else {
				const e = ease(splitAmt);
				const wL = Math.floor(W / 2);
				const wR = W - wL;
				drawHalf(cam1, 0, wL, false, e);
				drawHalf(cam2, wL, wR, true, e);
				const dw = Math.round(num(o.dividerWidth, 4) * e);
				if (dw >= 1) {
					const dx = wL - Math.floor(dw / 2);
					renderer.setClearColor(divColor, 1);
					renderer.setViewport(dx, 0, dw, H);
					renderer.setScissor(dx, 0, dw, H);
					renderer.setScissorTest(true);
					renderer.clear(true, false, false);
				}
			}
		} finally {
			renderer.setClearColor(clrSave, prevAlpha);
			renderer.setScissorTest(prevScissorTest);
			renderer.setScissor(scSave.x, scSave.y, scSave.z, scSave.w);
			renderer.setViewport(vpSave.x, vpSave.y, vpSave.z, vpSave.w);
			renderer.autoClear = prevAuto;
			cam1.clearViewOffset();
			cam2.clearViewOffset();
		}
	}

	function resize(w, h, applyToRenderer = false) {
		if (disposed) return api;
		if (typeof w === 'number' && typeof h === 'number' && w > 0 && h > 0) {
			W = w; H = h; manualSize = true;
			if (applyToRenderer && renderer && typeof renderer.setSize === 'function') renderer.setSize(w, h);
		} else {
			manualSize = false;
			syncSize();
		}
		camera.aspect = W / H;
		camera.updateProjectionMatrix();
		return api;
	}

	function setOptions(patch) {
		if (disposed || !patch) return api;
		Object.assign(o, patch);
		if (patch.bounds !== undefined) o.bounds = patch.bounds ? Object.assign({}, patch.bounds) : null;
		if (patch.dividerColor !== undefined) divColor.set(o.dividerColor);
		if (patch.pitch !== undefined || patch.yaw !== undefined) computeAxes();
		return api;
	}

	function setMode(mode) {
		return setOptions({ mode: mode === 'split' || mode === 'merged' ? mode : 'auto' });
	}

	function isSplit() { return !disposed && splitTarget; }

	function getState() {
		if (disposed) return { disposed: true };
		return {
			disposed: false,
			split: splitTarget,
			splitAmount: splitAmt,
			mode: o.mode,
			separation: separationNow,
			requiredZoom: requiredNow,
			zoom: distM,
			focus: { x: FM.x, y: FM.y, z: FM.z },
			focus1: { x: F1.x, y: F1.y, z: F1.z },
			focus2: { x: F2.x, y: F2.y, z: F2.z },
			p1: { x: P1.x, y: P1.y, z: P1.z },
			p2: { x: P2.x, y: P2.y, z: P2.z },
			width: W,
			height: H,
		};
	}

	function dispose() {
		if (disposed) return;
		disposed = true;
		if (resizeHandler && typeof window !== 'undefined' && window.removeEventListener) {
			window.removeEventListener('resize', resizeHandler);
		}
		resizeHandler = null;
		camera.clearViewOffset();
		cam1.clearViewOffset();
		cam2.clearViewOffset();
		t1 = null;
		t2 = null;
		o.onSplitChange = null;
		api.camera = null;
		api.camera1 = null;
		api.camera2 = null;
		renderer = null;
		scene = null;
	}

	const api = {
		camera,
		camera1: cam1,
		camera2: cam2,
		update,
		render,
		resize,
		setTargets,
		setOptions,
		setMode,
		snap,
		isSplit,
		getSplitAmount: () => splitAmt,
		getState,
		dispose,
	};

	if (o.autoResize && typeof window !== 'undefined' && window.addEventListener) {
		resizeHandler = () => {
			const w = window.innerWidth;
			const h = window.innerHeight;
			if (renderer && renderer.setSize) renderer.setSize(w, h);
			resize(w, h);
		};
		window.addEventListener('resize', resizeHandler);
	}

	return api;
}
