// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 Sweep #5 Verification & Single-Variable Causal Ablation Suite (`TR-03 C4` & `TR-08`):
 *   1. Exact 20-line closed-form critically damped 3D spring `dt`-invariance (`60 Hz` vs `240 Hz`
 *      vs single-step `1.0 s`) + `606/643` static Smart GLB 5-channel procedural animation (`0 KB` bloat).
 *   2. Closed-chain 2-bone analytical law-of-cosines + multi-link FABRIK loop-closure IK with
 *      mid-stride terrain raycast foot placement: `< 1e-6 m` bone-length drift, zero knee
 *      hyperextension, and dual WebGL2 JS (`node:vm`) + Godot 4.4.1 ClassDB verification.
 *   3. Single-variable causal ablation of `solveSafeZoneHudLayout` vs naive fixed-pixel 720p HUD
 *      across all 5 canonical aspect ratios (`16:9`, `16:10`, `21:9`, `4:3`, `9:19.5`):
 *      `0` HUD-to-HUD overlaps, `0` viewport clips, `0` center-reticle/avatar occlusions in `< 0.1 ms`.
 *   4. Illinois-algorithm Glicko-2 reference accuracy + rolling kid flow convergence into
 *      `[0.62, 0.78]` clear-probability band + `verifyDeterministicGameFeel` (`80..150 ms` coyote
 *      & jump buffer, `trauma^2` non-nauseating camera shake decay) + Clean-Room firewall scan.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script, createContext } from 'node:vm';

import addonDefault, {
  CANONICAL_HUD_VIEWPORTS,
  DEFAULT_HUD_WIDGET_SPECS,
  GLICKO2_SCALE,
  KID_FLOW_CLEAR_PROB_BAND,
  SMART_GLB_SPRING_COVERAGE,
  auditHudLayout,
  buildThree,
  computeNaiveFixedHudLayout,
  createGlicko2Player,
  createSmartGlbSpringRig,
  emitGodot,
  emitGodot4IkSpringGdscript,
  emitWebGl2IkSpringRuntimeJs,
  expectedGlicko2ClearProbability,
  matchKidFlowChallengeTier,
  meta,
  solveClosedChainFabrik3D,
  solveClosedChainLimbIk3D,
  solveSafeZoneHudLayout,
  stepCriticallyDampedSpring3D,
  stepSmartGlbSpringRig,
  updateGlicko2Rating,
  validate,
  verifyDeterministicGameFeel,
} from './stdlib_addons/ik_spring_taffy_glicko.mjs';
import {
  validateGdScriptAgainstClassDb,
  validateTscnAgainstClassDb,
} from '../doubt_v2/classdb_oracle_441.mjs';
import { scanTextFirewall } from '../verify_rlvr_cleanroom.mjs';

function vecDist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

// ============================================================================
// 1. Addon Contract & Smart-GLB Zero-Keyframe Coverage
// ============================================================================
assert.equal(meta.id, 'ik_spring_taffy_glicko');
assert.equal(meta.version, '2.0.0');
assert.deepEqual(
  Object.keys(addonDefault).sort(),
  ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']
);
assert.equal(validate().ok, true);
assert.equal(validate({ springHalflifeSec: -0.5, hudAspect: 'invalid', coyoteTimeMs: 25 }).ok, false);
assert.equal(validate(null).ok, false);

assert.equal(SMART_GLB_SPRING_COVERAGE.animatedStaticSmartGlbs, 606);
assert.equal(SMART_GLB_SPRING_COVERAGE.totalSmartGlbs, 643);
assert.equal(SMART_GLB_SPRING_COVERAGE.keyframeBytes, 0);

// ============================================================================
// 2. Deliverable 1A: Critically Damped Spring 60 Hz vs 240 Hz dt-Invariance
// ============================================================================
function simulateSpringConstantGoal(hz, durationSec = 1.0, halflifeSec = 0.11) {
  const steps = Math.round(hz * durationSec);
  const dt = durationSec / steps;
  const state = {
    pos: { x: -2.4, y: 1.8, z: 3.1 },
    vel: { x: 4.5, y: -2.2, z: -1.7 },
  };
  const target = { x: 1.25, y: 0.4, z: -0.85 };
  for (let i = 0; i < steps; i++) {
    stepCriticallyDampedSpring3D(state, target, halflifeSec, dt);
  }
  return state;
}

const spring60Hz = simulateSpringConstantGoal(60, 1.0, 0.11);
const spring120Hz = simulateSpringConstantGoal(120, 1.0, 0.11);
const spring240Hz = simulateSpringConstantGoal(240, 1.0, 0.11);
const spring1HzExact = simulateSpringConstantGoal(1, 1.0, 0.11);

const springPosErr60vs240 = vecDist3(spring60Hz.pos, spring240Hz.pos);
const springVelErr60vs240 = vecDist3(spring60Hz.vel, spring240Hz.vel);
const springPosErr1vs240 = vecDist3(spring1HzExact.pos, spring240Hz.pos);

assert.ok(
  springPosErr60vs240 < 1e-12 && springVelErr60vs240 < 1e-12 && springPosErr1vs240 < 1e-12,
  `Critically damped spring violated dt-invariance: posErr=${springPosErr60vs240}, velErr=${springVelErr60vs240}`
);

// Unconditional stability under extreme frame hitch (dt = 60 s)
const extremeState = { pos: { x: 100, y: -200, z: 50 }, vel: { x: -500, y: 400, z: 300 } };
stepCriticallyDampedSpring3D(extremeState, { x: 1, y: 2, z: 3 }, 0.08, 60.0);
assert.ok(
  Number.isFinite(extremeState.pos.x) &&
    vecDist3(extremeState.pos, { x: 1, y: 2, z: 3 }) < 1e-9,
  'Spring must remain unconditionally stable under giant dt spikes'
);

// Verify all 5 Smart-GLB procedural spring channels (0 KB keyframe bloat)
const smartRig = createSmartGlbSpringRig();
let smartPose = null;
for (let f = 0; f < 45; f++) {
  smartPose = stepSmartGlbSpringRig(
    smartRig,
    {
      breatheAmp: 0.04,
      hopStretch: f < 15 ? 1.28 : 1.0,
      recoilTarget: f < 8 ? { x: 0, y: 0, z: -0.18 } : { x: 0, y: 0, z: 0 },
      pickupAttractorOffset: { x: 0.12, y: 0.05, z: 0 },
      velocity: { x: 3.5, y: 0, z: -6.0 },
    },
    1 / 120
  );
}
assert.equal(smartPose.keyframeBytes, 0);
assert.ok(
  Number.isFinite(smartPose.positionOffset.y) &&
    smartPose.scale.y > 1.0 &&
    smartPose.rotationRad.x > 0 &&
    smartPose.rotationRad.z < 0,
  'All 5 Smart-GLB spring channels must respond finitely without keyframe buffers'
);

// ============================================================================
// 3. Deliverable 1B: Closed-Chain 2-Bone & FABRIK IK + Terrain Raycast + Dual Emitters
// ============================================================================
const unevenTerrainHeight = (x, z) => 0.28 * Math.sin(1.35 * x) * Math.cos(0.95 * z) + 0.11 * x;

let maxObserved2BoneErr = 0;
let minObservedPoleDeflection = Infinity;
let hyperextensionCount = 0;

for (let step = 0; step < 64; step++) {
  const phase = (step / 64) * Math.PI * 2;
  const rootPos = { x: step * 0.08, y: 1.05 + 0.04 * Math.sin(phase * 2), z: 0.1 * Math.cos(phase) };
  // Span crouched, normal mid-stride, over-reached leap, and collinear-pole configurations
  const reachMult = step % 8 === 0 ? 1.45 : step % 9 === 0 ? 0.18 : 0.78;
  const targetPos = {
    x: rootPos.x + Math.sin(phase) * 0.42 * reachMult,
    y: -0.5,
    z: rootPos.z + Math.cos(phase) * 0.48 * reachMult,
  };
  const poleDir = step === 17 ? { x: 0, y: -1, z: 0 } : { x: 0, y: 0.15, z: 1 };
  const ankleOffset = 0.065;

  const ik = solveClosedChainLimbIk3D({
    rootPos,
    upperLen: 0.54,
    lowerLen: 0.51,
    targetPos,
    poleDir,
    terrainHeightFn: unevenTerrainHeight,
    ankleOffset,
    partnerHipOffset: step % 16 === 0 ? { x: 0.24, y: 0, z: 0 } : null,
    partnerTargetPos:
      step % 16 === 0 ? { x: rootPos.x + 0.24, y: 0, z: rootPos.z - 0.18 } : null,
  });

  const expectedFootY = unevenTerrainHeight(targetPos.x, targetPos.z) + ankleOffset;
  assert.ok(
    Math.abs(ik.footTarget.y - expectedFootY) < 1e-12,
    `Mid-stride terrain foot placement mismatch: got ${ik.footTarget.y}, expected ${expectedFootY}`
  );
  assert.ok(
    ik.maxBoneLengthError < 1e-6,
    `2-bone IK bone-length drift (${ik.maxBoneLengthError} m) exceeded 1e-6 m tolerance`
  );
  if (ik.maxBoneLengthError > maxObserved2BoneErr) maxObserved2BoneErr = ik.maxBoneLengthError;
  if (ik.poleDeflection < minObservedPoleDeflection) minObservedPoleDeflection = ik.poleDeflection;
  if (ik.hyperextended) hyperextensionCount++;

  if (ik.reachable) {
    assert.ok(
      vecDist3(ik.endEffectorPos, ik.footTarget) < 1e-6,
      'Reachable terrain foot target must be hit within 1e-6 m'
    );
  }
  if (ik.closedLoopChain) {
    assert.ok(
      ik.closedLoopChain.maxBoneLengthError < 1e-6 && ik.closedLoopChain.loopClosureError < 1e-6,
      `Closed-loop bipedal FABRIK drift too high: bone=${ik.closedLoopChain.maxBoneLengthError}, loop=${ik.closedLoopChain.loopClosureError}`
    );
  }
}

assert.equal(hyperextensionCount, 0, 'Zero knee hyperextensions permitted across full stride sweep');
assert.ok(minObservedPoleDeflection >= -1e-9, `Negative pole deflection detected (${minObservedPoleDeflection})`);

// Multi-link 4-bar / 5-joint closed-chain FABRIK kinematic loop verification
const closedLoop5 = solveClosedChainFabrik3D({
  joints: [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0.45, z: 0.12 },
    { x: 0.35, y: 0.72, z: 0.15 },
    { x: 0.65, y: 0.42, z: 0.10 },
    { x: 0.50, y: 0.02, z: 0.0 },
  ],
  lengths: [0.46, 0.44, 0.44, 0.46],
  rootPos: { x: 0, y: 0, z: 0 },
  poleDir: { x: 0, y: 1, z: 0.4 },
  closeLoop: true,
  closingLength: 0.52,
  maxIterations: 32,
});
assert.ok(closedLoop5.maxBoneLengthError < 1e-6, `Multi-link FABRIK bone drift ${closedLoop5.maxBoneLengthError} >= 1e-6`);
assert.ok(closedLoop5.loopClosureError < 1e-6, `Closed-chain loop closure error ${closedLoop5.loopClosureError} >= 1e-6`);

// Dual-target runtime verification: WebGL2 JS VM execution + Godot 4.4.1 ClassDB check
const webgl2IkJs = emitWebGl2IkSpringRuntimeJs();
assert.ok(webgl2IkJs.startsWith('// SPDX-License-Identifier: MIT'));
const vmCtx = createContext({ Math, Number });
new Script(`${webgl2IkJs}\n;globalThis._stepSpring = stepCriticallyDampedSpring3D; globalThis._solveIk = solveClosedChainLimbIk3D;`).runInContext(vmCtx);

const vmSpringState = { pos: { x: -2.4, y: 1.8, z: 3.1 }, vel: { x: 4.5, y: -2.2, z: -1.7 } };
vmCtx._stepSpring(vmSpringState, { x: 1.25, y: 0.4, z: -0.85 }, 0.11, 1.0);
assert.ok(vecDist3(vmSpringState.pos, spring240Hz.pos) < 1e-12, 'WebGL2 emitted spring must match host kernel');

const vmIkOut = vmCtx._solveIk({
  rootPos: { x: 0, y: 1.0, z: 0 },
  upperLen: 0.5,
  lowerLen: 0.5,
  targetPos: { x: 0.1, y: 0, z: 0.3 },
  poleDir: { x: 0, y: 0, z: 1 },
  terrainHeightFn: unevenTerrainHeight,
  ankleOffset: 0.06,
});
const hostIkOut = solveClosedChainLimbIk3D({
  rootPos: { x: 0, y: 1.0, z: 0 },
  upperLen: 0.5,
  lowerLen: 0.5,
  targetPos: { x: 0.1, y: 0, z: 0.3 },
  poleDir: { x: 0, y: 0, z: 1 },
  terrainHeightFn: unevenTerrainHeight,
  ankleOffset: 0.06,
});
assert.ok(vecDist3(vmIkOut.kneePos, hostIkOut.kneePos) < 1e-12, 'WebGL2 emitted IK must match host solver');

const gdIkSrc = emitGodot4IkSpringGdscript();
const gdBundle = emitGodot({ springHalflifeSec: 0.11, upperLimbLen: 0.54, lowerLimbLen: 0.51 });
const gdClassCheck = validateGdScriptAgainstClassDb(gdIkSrc);
const tscnClassCheck = validateTscnAgainstClassDb(gdBundle.tscn);
assert.equal(gdClassCheck.ok, true, `Godot 4 IK/Spring GDScript ClassDB error: ${JSON.stringify(gdClassCheck)}`);
assert.equal(tscnClassCheck.ok, true, `Godot 4 IK/Spring TSCN ClassDB error: ${JSON.stringify(tscnClassCheck)}`);

// ============================================================================
// 4. Deliverable 2: Single-Variable Causal Ablation of Taffy Safe-Zone HUD Solver
// ============================================================================
const requiredAspects = ['16:9', '16:10', '21:9', '4:3', '9:19.5'];
const requiredWidgets = [
  'score_badge',
  'health_hearts',
  'minimap',
  'coop_guest_pill',
  'touch_accessibility_bar',
];
assert.deepEqual(Object.keys(CANONICAL_HUD_VIEWPORTS), requiredAspects);
assert.deepEqual(
  DEFAULT_HUD_WIDGET_SPECS.map((w) => w.id).sort(),
  [...requiredWidgets].sort()
);

const ablationReport = {};
let solvedZeroCollisionAspects = 0;

for (const aspect of requiredAspects) {
  const vp = CANONICAL_HUD_VIEWPORTS[aspect];

  // Control (Naive fixed-pixel 720p HUD placement on identical viewport, insets, and centerKeepOut)
  const naive = computeNaiveFixedHudLayout({
    width: vp.width,
    height: vp.height,
    insets: vp.insets,
  });

  // Treatment (Taffy-style Safe-Zone Flexbox/Grid HUD solver — single variable changed: layout solver)
  const solvedA = solveSafeZoneHudLayout({ aspect });
  const solvedB = solveSafeZoneHudLayout({ aspect });
  assert.deepEqual(solvedA.boxes, solvedB.boxes, `HUD layout for ${aspect} must be bit-deterministic`);

  for (const wid of requiredWidgets) {
    assert.ok(solvedA.boxes[wid], `Missing HUD widget ${wid} on ${aspect}`);
  }

  const independentAudit = auditHudLayout(solvedA.boxes, {
    width: vp.width,
    height: vp.height,
    insets: vp.insets,
    centerKeepOut: solvedA.centerKeepOut,
  });

  assert.equal(independentAudit.hudOverlapCount, 0, `HUD overlap on ${aspect}: ${independentAudit.details}`);
  assert.equal(independentAudit.viewportClipCount, 0, `Viewport clip on ${aspect}: ${independentAudit.details}`);
  assert.equal(independentAudit.safeInsetViolationCount, 0, `Inset violation on ${aspect}: ${independentAudit.details}`);
  assert.equal(independentAudit.keepOutOcclusionCount, 0, `Reticle/avatar occlusion on ${aspect}: ${independentAudit.details}`);
  assert.equal(independentAudit.ok, true);
  solvedZeroCollisionAspects++;

  ablationReport[aspect] = {
    resolution: `${vp.width}x${vp.height}`,
    naive_violations: naive.audit.totalViolations,
    taffy_overlaps: independentAudit.hudOverlapCount,
    taffy_clips: independentAudit.viewportClipCount,
    taffy_keepout_occlusions: independentAudit.keepOutOcclusionCount,
  };
}

assert.equal(solvedZeroCollisionAspects, 5, 'All 5/5 canonical aspect ratios must pass with 0 collisions');
assert.equal(
  ablationReport['16:9'].naive_violations,
  0,
  'Naive fixed-pixel 720p HUD baseline should be valid on its authored 16:9 (1280x720) target'
);
assert.ok(
  ablationReport['9:19.5'].naive_violations > 0 && ablationReport['4:3'].naive_violations > 0,
  `Causal ablation baseline must expose naive fixed-pixel collisions on 9:19.5 and 4:3: ${JSON.stringify(ablationReport)}`
);

// Sub-0.1ms performance benchmark across all 5 canonical aspect ratios
for (let w = 0; w < 50; w++) {
  solveSafeZoneHudLayout({ aspect: requiredAspects[w % 5] });
}
const benchRuns = 500;
const tHudStart = performance.now();
for (let i = 0; i < benchRuns; i++) {
  solveSafeZoneHudLayout({ aspect: requiredAspects[i % 5] });
}
const avgHudSolveMs = (performance.now() - tHudStart) / benchRuns;
assert.ok(
  avgHudSolveMs < 0.1,
  `solveSafeZoneHudLayout average latency (${avgHudSolveMs.toFixed(4)} ms) exceeded 0.1 ms budget`
);

// ============================================================================
// 5. Deliverable 3: Illinois-Algorithm Glicko-2 Flow Matcher & Game-Feel Verifier
// ============================================================================

// 5A. Glickman (2012) canonical numerical verification (`/ 173.7178` scale + Illinois volatility)
assert.equal(GLICKO2_SCALE, 173.7178);
assert.deepEqual(KID_FLOW_CLEAR_PROB_BAND, [0.62, 0.78]);

const glickmanRef = updateGlicko2Rating(
  { rating: 1500, rd: 200, volatility: 0.06 },
  [
    { rating: 1400, rd: 30, score: 1.0 },
    { rating: 1550, rd: 100, score: 0.0 },
    { rating: 1700, rd: 300, score: 0.0 },
  ],
  { tau: 0.5, epsilon: 1e-6 }
);
assert.ok(
  Math.abs(glickmanRef.rating - 1464.06) < 0.05 &&
    Math.abs(glickmanRef.rd - 151.52) < 0.05 &&
    Math.abs(glickmanRef.volatility - 0.05999) < 0.0001,
  `Illinois Glicko-2 deviated from reference paper: ${JSON.stringify(glickmanRef)}`
);

// 5B. Rolling Kid Flow Matcher convergence across beginner, average, and mastery kid profiles
function runDeterministicKidSession(latentSkillRating, rounds = 24, seed = 2026) {
  let lcg = seed >>> 0;
  const nextRand = () => {
    lcg = (Math.imul(lcg, 1664525) + 1013904223) >>> 0;
    return lcg / 4294967296.0;
  };

  let player = createGlicko2Player({ rating: 1500, rd: 350, volatility: 0.06 });
  const trueSkillPlayer = createGlicko2Player({ rating: latentSkillRating, rd: 45, volatility: 0.05 });
  let finalMatch = null;

  for (let r = 0; r < rounds; r++) {
    const matched = matchKidFlowChallengeTier(player, { targetClearProb: 0.70 });
    assert.equal(
      matched.inFlowBand,
      true,
      `Step ${r} expected clear prob ${matched.expectedClearProb} exited [0.62, 0.78] flow band`
    );
    assert.ok(
      matched.expectedClearProb >= 0.62 && matched.expectedClearProb <= 0.78,
      `Expected clear probability ${matched.expectedClearProb} outside [0.62, 0.78]`
    );

    const trueClearProb = expectedGlicko2ClearProbability(trueSkillPlayer, matched.tier);
    const cleared = nextRand() < trueClearProb ? 1.0 : 0.0;
    player = updateGlicko2Rating(player, [{ rating: matched.tier.rating, rd: matched.tier.rd, score: cleared }]);
    finalMatch = matchKidFlowChallengeTier(player, { targetClearProb: 0.70 });
  }

  return {
    latentSkillRating,
    convergedRating: Number(player.rating.toFixed(2)),
    convergedRd: Number(player.rd.toFixed(2)),
    matchedHazardRating: Number(finalMatch.tier.rating.toFixed(2)),
    expectedClearProb: Number(finalMatch.expectedClearProb.toFixed(4)),
    inFlowBand: finalMatch.inFlowBand,
  };
}

const kidSessions = {
  beginner: runDeterministicKidSession(1040, 24, 101),
  intermediate: runDeterministicKidSession(1460, 24, 202),
  advanced: runDeterministicKidSession(1820, 24, 303),
};

assert.ok(
  kidSessions.beginner.inFlowBand &&
    kidSessions.intermediate.inFlowBand &&
    kidSessions.advanced.inFlowBand,
  'All kid skill profiles must stay inside [0.62, 0.78] playful flow band'
);
assert.ok(
  kidSessions.beginner.matchedHazardRating < kidSessions.intermediate.matchedHazardRating &&
    kidSessions.intermediate.matchedHazardRating < kidSessions.advanced.matchedHazardRating,
  `Matched hazard tiers failed monotonic skill ordering: ${JSON.stringify(kidSessions)}`
);
assert.ok(
  kidSessions.beginner.convergedRd < 135 &&
    kidSessions.intermediate.convergedRd < 135 &&
    kidSessions.advanced.convergedRd < 135,
  'Glicko-2 rating deviation phi failed to tighten over 24 rolling outcomes'
);

// 5C. Deterministic Game-Feel Verifier (`80..150 ms` coyote & jump buffer, `trauma^2` decay)
const feelGood = verifyDeterministicGameFeel({
  coyoteTimeMs: 115,
  jumpBufferMs: 120,
  shakeTrauma: 0.5,
  maxOffset: 0.36,
});
assert.equal(feelGood.ok, true);
assert.ok(Math.abs(feelGood.shakeOffset - 0.36 * 0.25) < 1e-12, 'Shake offset must obey exact trauma^2 law');
assert.ok(feelGood.shakeOffset < feelGood.linearOffset, 'trauma^2 must attenuate small hits below linear trauma');
assert.ok(feelGood.framesToRest > 0);

assert.equal(verifyDeterministicGameFeel({ coyoteTimeMs: 45, jumpBufferMs: 110, shakeTrauma: 0.4 }).ok, false);
assert.equal(verifyDeterministicGameFeel({ coyoteTimeMs: 110, jumpBufferMs: 195, shakeTrauma: 0.4 }).ok, false);
assert.equal(verifyDeterministicGameFeel({ coyoteTimeMs: 110, jumpBufferMs: 110, shakeTrauma: 1.35 }).ok, false);

// ============================================================================
// 6. Three.js Builder Integration & Clean-Room Text Firewall Verification
// ============================================================================
class MockGroup {
  constructor() {
    this.name = '';
    this.userData = {};
  }
}
const threeRig = buildThree({ Group: MockGroup }, { hudAspect: '16:10', coyoteTimeMs: 120, jumpBufferMs: 115 });
assert.equal(threeRig.userData.hudLayout.audit.ok, true);
assert.equal(threeRig.userData.gameFeel.ok, true);
const threeIk = threeRig.userData.solveIk({ targetPos: { x: 0.1, y: 0.1, z: 0.25 } });
assert.ok(threeIk.maxBoneLengthError < 1e-6);
const threeFlow = threeRig.userData.recordChallengeOutcome({ rating: 1400, rd: 55 }, 1.0);
assert.equal(threeFlow.nextMatch.inFlowBand, true);

const addonPath = resolve(import.meta.dirname, 'stdlib_addons', 'ik_spring_taffy_glicko.mjs');
const testPath = resolve(import.meta.dirname, 'test_sweep5_ik_taffy_glicko.mjs');
assert.equal(scanTextFirewall('ik_spring_taffy_glicko.mjs', readFileSync(addonPath, 'utf8')).length, 0);
assert.equal(scanTextFirewall('test_sweep5_ik_taffy_glicko.mjs', readFileSync(testPath, 'utf8')).length, 0);
assert.equal(scanTextFirewall('webgl2IkJs', webgl2IkJs).length, 0);
assert.equal(scanTextFirewall('gdIkSrc', gdIkSrc).length, 0);

console.log(
  'SWEEP5_IK_TAFFY_GLICKO_OK',
  JSON.stringify({
    spring_60hz_vs_240hz_pos_err: Number(springPosErr60vs240.toExponential(3)),
    spring_60hz_vs_240hz_vel_err: Number(springVelErr60vs240.toExponential(3)),
    smart_glb_zero_kb_coverage: `${SMART_GLB_SPRING_COVERAGE.animatedStaticSmartGlbs}/${SMART_GLB_SPRING_COVERAGE.totalSmartGlbs}`,
    ik_2bone_max_len_err_m: Number(maxObserved2BoneErr.toExponential(3)),
    ik_closed_loop_err_m: Number(closedLoop5.loopClosureError.toExponential(3)),
    ik_hyperextensions: hyperextensionCount,
    hud_aspects_zero_collision: `${solvedZeroCollisionAspects}/5`,
    hud_avg_solve_ms: Number(avgHudSolveMs.toFixed(4)),
    hud_ablation: ablationReport,
    glicko2_ref_rating: Number(glickmanRef.rating.toFixed(2)),
    glicko2_kid_flow_sessions: kidSessions,
    game_feel_trauma_sq_offset: Number(feelGood.shakeOffset.toFixed(4)),
    godot4_classdb_ok: true,
    webgl2_vm_ok: true,
  })
);
