// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — Spring Physics & Feel Primitives (MIT License)
 * Inspired by pixiv/three-vrm spring dynamics, implemented cleanly from scratch.
 */

const MAX_STEP = 1 / 60;

function clampDt(dt) {
  if (!Number.isFinite(dt) || dt <= 0) return 0;
  return dt > 0.05 ? 0.05 : dt;
}

export class SpringScalar {
  constructor({ value = 0, stiffness = 180, damping = 18 } = {}) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  setTarget(t) { this.target = t; return this; }
  impulse(v) { this.velocity += v; return this; }

  reset(v = 0) {
    this.value = v;
    this.target = v;
    this.velocity = 0;
    return this;
  }

  step(dt) {
    let rem = clampDt(dt);
    while (rem > 0) {
      const h = rem > MAX_STEP ? MAX_STEP : rem;
      const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity += force * h;
      this.value += this.velocity * h;
      rem -= h;
    }
    return this.value;
  }
}

export class SpringVec3 {
  constructor({ x = 0, y = 0, z = 0, stiffness = 180, damping = 18 } = {}) {
    this.sx = new SpringScalar({ value: x, stiffness, damping });
    this.sy = new SpringScalar({ value: y, stiffness, damping });
    this.sz = new SpringScalar({ value: z, stiffness, damping });
  }

  get x() { return this.sx.value; }
  get y() { return this.sy.value; }
  get z() { return this.sz.value; }

  setTarget(x, y, z) {
    this.sx.setTarget(x); this.sy.setTarget(y); this.sz.setTarget(z);
    return this;
  }

  impulse(ix, iy, iz) {
    this.sx.impulse(ix); this.sy.impulse(iy); this.sz.impulse(iz);
    return this;
  }

  reset(x = 0, y = 0, z = 0) {
    this.sx.reset(x); this.sy.reset(y); this.sz.reset(z);
    return this;
  }

  step(dt) {
    return { x: this.sx.step(dt), y: this.sy.step(dt), z: this.sz.step(dt) };
  }
}

export class SpringSquashStretch {
  constructor(object3d, { stiffness = 260, damping = 18 } = {}) {
    this.object3d = object3d;
    this.spring = new SpringVec3({ x: 1, y: 1, z: 1, stiffness, damping });
    this.spring.setTarget(1, 1, 1);
  }

  squash(sx = 1.25, sy = 0.72, sz = 1.25) {
    this.spring.sx.value = sx;
    this.spring.sy.value = sy;
    this.spring.sz.value = sz;
    this.spring.setTarget(1, 1, 1);
    return this;
  }

  kick(impulseY = 4.5) {
    const side = -impulseY * 0.42;
    this.spring.impulse(side, impulseY, side);
    return this;
  }

  step(dt) {
    const s = this.spring.step(dt);
    const x = Math.max(0.18, s.x);
    const y = Math.max(0.18, s.y);
    const z = Math.max(0.18, s.z);
    if (this.object3d && this.object3d.scale) this.object3d.scale.set(x, y, z);
    return { x, y, z };
  }
}

export class CameraShake {
  constructor({ decay = 2.4, maxOffset = 0.42, maxRoll = 0.045 } = {}) {
    this.trauma = 0;
    this.decay = decay;
    this.maxOffset = maxOffset;
    this.maxRoll = maxRoll;
    this._t = 0;
  }

  addTrauma(amount = 0.35) {
    if (Number.isFinite(amount)) this.trauma = Math.min(1, Math.max(0, this.trauma + amount));
    return this;
  }

  step(dt) {
    const h = clampDt(dt);
    this._t += h;
    if (this.trauma <= 0.0001) {
      this.trauma = 0;
      return { ox: 0, oy: 0, oz: 0, rotZ: 0 };
    }
    const power = this.trauma * this.trauma;
    const t = this._t;
    const ox = (Math.sin(t * 47.3) + 0.5 * Math.cos(t * 73.1)) * 0.67 * this.maxOffset * power;
    const oy = (Math.cos(t * 53.7) + 0.5 * Math.sin(t * 89.2)) * 0.67 * this.maxOffset * power;
    const oz = Math.sin(t * 41.9) * 0.4 * this.maxOffset * power;
    const rotZ = Math.sin(t * 38.4) * this.maxRoll * power;
    this.trauma = Math.max(0, this.trauma - this.decay * h);
    return { ox, oy, oz, rotZ };
  }
}

export class HitStop {
  constructor() {
    this.remaining = 0;
  }

  trigger(sec = 0.045) {
    const clamped = Math.min(0.08, Math.max(0, Number(sec) || 0));
    if (clamped > this.remaining) this.remaining = clamped;
    return this;
  }

  step(rawDt) {
    const dt = clampDt(rawDt);
    if (this.remaining > 0) {
      this.remaining = Math.max(0, this.remaining - dt);
      return 0;
    }
    return dt;
  }
}

export class SpringRigController {
  constructor(root, { stiffness = 150, damping = 13, bobAmp = 0.055 } = {}) {
    this.root = root;
    this.bobAmp = bobAmp;
    this.phase = 0;
    this.tiltSpring = new SpringVec3({ stiffness, damping });
    this.bobSpring = new SpringScalar({ stiffness: stiffness * 1.3, damping });
    this.secondaryBones = [];
    if (root) this.attachRig(root);
  }

  attachRig(model) {
    this.secondaryBones.length = 0;
    if (!model || typeof model.traverse !== 'function') return this;
    const tagRe = /(head|neck|ear|tail|antenna|crest|cape|wing|spine)/i;
    model.traverse((node) => {
      if (node.isBone && tagRe.test(node.name || '')) {
        this.secondaryBones.push({
          bone: node,
          baseRotZ: node.rotation.z,
          baseRotX: node.rotation.x,
          phaseOffset: this.secondaryBones.length * 0.85,
        });
      }
    });
    return this;
  }

  impulse(tiltX = 0, tiltZ = 0, bob = 0) {
    this.tiltSpring.impulse(tiltX, 0, tiltZ);
    this.bobSpring.impulse(bob);
    return this;
  }

  update(dt, isMoving = false) {
    const h = clampDt(dt);
    const moving = Boolean(isMoving);
    this.phase += h * (moving ? 11.5 : 3.2);
    const targetBob = moving ? Math.abs(Math.sin(this.phase)) * this.bobAmp : Math.sin(this.phase) * (this.bobAmp * 0.25);
    const targetPitch = moving ? 0.08 : 0;
    const targetRoll = moving ? Math.sin(this.phase) * 0.075 : Math.cos(this.phase * 0.7) * 0.018;
    this.bobSpring.setTarget(targetBob);
    this.tiltSpring.setTarget(targetPitch, 0, targetRoll);
    const bobY = this.bobSpring.step(h);
    const tilt = this.tiltSpring.step(h);
    if (this.root) {
      this.root.position.y = bobY;
      this.root.rotation.x = tilt.x;
      this.root.rotation.z = tilt.z;
    }
    for (let i = 0; i < this.secondaryBones.length; i++) {
      const entry = this.secondaryBones[i];
      const sway = Math.sin(this.phase + entry.phaseOffset) * (moving ? 0.08 : 0.025);
      entry.bone.rotation.z = entry.baseRotZ + sway;
      entry.bone.rotation.x = entry.baseRotX + tilt.x * 0.35;
    }
    return { bobY, tiltX: tilt.x, tiltZ: tilt.z };
  }
}
