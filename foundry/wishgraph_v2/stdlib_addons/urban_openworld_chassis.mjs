// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive & genre chassis: urban_openworld_chassis (v2.0.0)
// Universal 250.5 m (334 x 0.75 m) snap-grid urban openworld district chassis with
// 750mm-snapped arterial/cross roads, midrise blocks, deterministic transit shuttle patrol,
// boulevard streetlight nodes, sector streaming, and dual-target WebGL2 + Godot 4.4.1 output.

export const VOXEL_GRID_M = 0.75; // 750 mm universal snap grid
export const SECTOR_STRIDE_M = 250.5; // 334 x 0.75 m seamless district sector stride

export const meta = {
  id: 'urban_openworld_chassis',
  version: '2.0.0',
  title: 'Urban Openworld 250.5m District Dual-Target Chassis',
  tags: ['urban_openworld', '250.5m', '750mm', 'transit', 'streaming', 'dual-target'],
};

export const schema = {
  sectorStrideM: {
    type: 'number',
    default: 250.5,
    min: 250.5,
    max: 250.5,
    doc: 'District sector streaming stride in meters (fixed 250.5m = 334 x 0.75m).',
  },
  gridSnapM: {
    type: 'number',
    default: 0.75,
    min: 0.75,
    max: 0.75,
    doc: 'Universal snap grid size in meters (fixed 0.75m / 750mm).',
  },
  arterialWidthM: {
    type: 'number',
    default: 12.0,
    min: 4.5,
    max: 30.0,
    doc: 'Width of the North-South arterial avenue in 750mm-snapped meters.',
  },
  crossRoadWidthM: {
    type: 'number',
    default: 9.0,
    min: 3.0,
    max: 24.0,
    doc: 'Width of the East-West cross street in 750mm-snapped meters.',
  },
  midriseBlockCount: {
    type: 'number',
    default: 4,
    min: 1,
    max: 16,
    doc: 'Number of 750mm-snapped midrise building blocks placed around the district.',
  },
  shuttleSpeedMps: {
    type: 'number',
    default: 9.0,
    min: 1.5,
    max: 30.0,
    doc: 'Deterministic patrol speed of the transit shuttle between stops (m/s).',
  },
  shuttlePauseSec: {
    type: 'number',
    default: 1.5,
    min: 0.0,
    max: 15.0,
    doc: 'Dwell pause duration at each transit stop in seconds.',
  },
  streetlightCount: {
    type: 'number',
    default: 8,
    min: 2,
    max: 32,
    doc: 'Number of 750mm-snapped boulevard streetlight nodes along the arterial avenue.',
  },
  transitColor: {
    type: 'color',
    default: '#38bdf8',
    doc: 'Hex color of the transit shuttle and active district beacons (#rrggbb).',
  },
  roadColor: {
    type: 'color',
    default: '#334155',
    doc: 'Hex color of arterial and cross road asphalt (#rrggbb).',
  },
};

export const autodoc = `# urban_openworld_chassis (v2.0.0)

Deterministic 250.5 m (\`334 x 0.75 m\`) district chassis for \`urban_openworld\`.
Provides 750 mm-snapped arterial & cross roads, quadrant midrise building blocks,
a deterministic ping-pong transit shuttle patrolling between avenue stops, boulevard
streetlight nodes, district beacons, and \`userData.dispatch(action)\` actions
(\`move_vector\`, \`board_transit\`, \`activate_beacon\`, \`stream_sector\`).

## Pure functions
- snap750mm(value) -> snapped coordinate on exact 0.75 m increments.
- createDefaultUrbanOpenworldBlueprint(id, title) -> canonical \`wishsmith.wishgraph/2\` blueprint.

## Dual-Target Usage
- Three.js / WebGL2: \`buildThree(THREE, params)\` with deterministic \`userData.update(dt, ctx)\` and \`userData.dispatch(action)\`.
- Godot 4.4.1: \`emitGodot(params)\` returning ClassDB-verified \`.tscn\` + typed \`.gd\` scripts.
`;

export function snap750mm(v) {
  const n = Number(v || 0);
  if (!Number.isFinite(n)) return 0;
  const s = Math.round(n / VOXEL_GRID_M) * VOXEL_GRID_M;
  return Object.is(s, -0) ? 0 : Number(s.toFixed(4));
}

export function validate(raw) {
  const errors = [];
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) {
    errors.push('params must be a plain object');
  }
  const params = {};
  for (const [k, rule] of Object.entries(schema)) {
    const val = src[k];
    if (val === undefined) {
      params[k] = rule.default;
      continue;
    }
    if (rule.type === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        errors.push(`${k} must be a finite number`);
        params[k] = rule.default;
      } else if (val < rule.min || val > rule.max) {
        errors.push(`${k} out of range [${rule.min}, ${rule.max}]`);
        params[k] = Math.min(rule.max, Math.max(rule.min, val));
      } else {
        params[k] = val;
      }
    } else if (rule.type === 'color') {
      if (typeof val !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(val)) {
        errors.push(`${k} must be #rrggbb`);
        params[k] = rule.default;
      } else {
        params[k] = val.toLowerCase();
      }
    } else {
      params[k] = rule.default;
    }
  }
  return { ok: errors.length === 0, errors, params };
}

function sampleShuttleZ(elapsedSec, stopAz, stopBz, speedMps, pauseSec) {
  const dist = Math.abs(stopBz - stopAz);
  const travelSec = dist / Math.max(0.1, speedMps);
  const legSec = travelSec + Math.max(0, pauseSec);
  const cycleSec = legSec * 2;
  if (cycleSec <= 0) return { z: stopAz, atStop: 'A', headingZ: 1 };
  const t = (((Number(elapsedSec) || 0) % cycleSec) + cycleSec) % cycleSec;
  if (t < travelSec) {
    const u = t / travelSec;
    const smooth = u * u * (3 - 2 * u);
    return { z: snap750mm(stopAz + (stopBz - stopAz) * smooth), rawZ: Number((stopAz + (stopBz - stopAz) * smooth).toFixed(4)), atStop: null, headingZ: 1 };
  }
  if (t < legSec) {
    return { z: stopBz, rawZ: stopBz, atStop: 'B', headingZ: 0 };
  }
  const tBack = t - legSec;
  if (tBack < travelSec) {
    const u = tBack / travelSec;
    const smooth = u * u * (3 - 2 * u);
    return { z: snap750mm(stopBz + (stopAz - stopBz) * smooth), rawZ: Number((stopBz + (stopAz - stopBz) * smooth).toFixed(4)), atStop: null, headingZ: -1 };
  }
  return { z: stopAz, rawZ: stopAz, atStop: 'A', headingZ: 0 };
}

export function createDefaultUrbanOpenworldBlueprint(
  id = 'urban_openworld_district_01',
  title = 'Metro Grid 250.5m Urban Openworld'
) {
  return {
    schema: 'wishsmith.wishgraph/2',
    id,
    title,
    genre: 'urban_openworld',
    grid_snap_m: VOXEL_GRID_M,
    sector_stride_m: SECTOR_STRIDE_M,
    theme: { sky: '#0f172a', ground: '#1e293b', accent: '#38bdf8' },
    entities: [
      { id: 'DistrictFloor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [250.5, 0.5, 250.5], color: '#1e293b' },
      { id: 'ArterialRoad', kind: 'arena_floor', pos: [0, -0.22, 0], size: [12.0, 0.45, 250.5], color: '#334155' },
      { id: 'CrossRoad', kind: 'arena_floor', pos: [0, -0.22, 0], size: [250.5, 0.45, 9.0], color: '#334155' },
      { id: 'Player', kind: 'player_walker', pos: [0, 0.75, 4.5], size: [0.75, 1.5, 0.75], color: '#38bdf8' },
      { id: 'TransitStop_South', kind: 'teleporter_pad', pos: [3.75, 0.375, 6.0], size: [2.25, 0.3, 3.0], color: '#06b6d4' },
      { id: 'TransitStop_North', kind: 'teleporter_pad', pos: [3.75, 0.375, -9.0], size: [2.25, 0.3, 3.0], color: '#06b6d4' },
      { id: 'TransitShuttle', kind: 'companion_npc', pos: [3.0, 1.125, -9.0], size: [2.25, 2.25, 4.5], color: '#38bdf8' },
      { id: 'Beacon_NorthPlaza', kind: 'beacon_pillar', pos: [-7.5, 2.25, -7.5], size: [1.5, 4.5, 1.5], color: '#818cf8' },
      { id: 'Beacon_SouthPlaza', kind: 'beacon_pillar', pos: [7.5, 2.25, 7.5], size: [1.5, 4.5, 1.5], color: '#818cf8' },
      { id: 'DistrictGoal', kind: 'goal_pedestal', pos: [0, 0.375, -1.5], size: [2.25, 0.75, 2.25], color: '#4ade80' },
      { id: 'TransitToken_1', kind: 'collectible_orb', pos: [0, 0.75, 1.5], size: [0.75, 0.75, 0.75], color: '#facc15' },
      { id: 'TransitToken_2', kind: 'collectible_orb', pos: [0, 0.75, -4.5], size: [0.75, 0.75, 0.75], color: '#facc15' },
      { id: 'Midrise_NW', kind: 'prop_crate', pos: [-15.0, 9.0, -15.0], size: [12.0, 18.0, 12.0], color: '#475569' },
      { id: 'Midrise_NE', kind: 'prop_crate', pos: [15.0, 10.5, -15.0], size: [12.0, 21.0, 12.0], color: '#64748b' },
      { id: 'Midrise_SW', kind: 'prop_crate', pos: [-15.0, 7.5, 15.0], size: [12.0, 15.0, 12.0], color: '#475569' },
      { id: 'Midrise_SE', kind: 'prop_crate', pos: [15.0, 12.0, 15.0], size: [12.0, 24.0, 12.0], color: '#64748b' },
      { id: 'Streetlight_W1', kind: 'beacon_pillar', pos: [-6.75, 2.25, -6.0], size: [0.75, 4.5, 0.75], color: '#fde047' },
      { id: 'Streetlight_E1', kind: 'beacon_pillar', pos: [6.75, 2.25, -6.0], size: [0.75, 4.5, 0.75], color: '#fde047' },
      { id: 'Streetlight_W2', kind: 'beacon_pillar', pos: [-6.75, 2.25, 6.0], size: [0.75, 4.5, 0.75], color: '#fde047' },
      { id: 'Streetlight_E2', kind: 'beacon_pillar', pos: [6.75, 2.25, 6.0], size: [0.75, 4.5, 0.75], color: '#fde047' },
    ],
    relations: [
      {
        type: 'patrol_between',
        subject: 'TransitShuttle',
        target: 'TransitStop_North',
        a: [3.0, 1.125, -9.0],
        b: [3.0, 1.125, 6.0],
        speed: 6.0,
      },
      { type: 'snap_grid_750mm', subject: 'Beacon_NorthPlaza', target: 'DistrictFloor', cell_x: -10, cell_z: -10, y: 2.25 },
      { type: 'snap_grid_750mm', subject: 'Beacon_SouthPlaza', target: 'DistrictFloor', cell_x: 10, cell_z: 10, y: 2.25 },
      { type: 'snap_grid_750mm', subject: 'Streetlight_W1', target: 'DistrictFloor', cell_x: -9, cell_z: -8, y: 2.25 },
      { type: 'snap_grid_750mm', subject: 'Streetlight_E1', target: 'DistrictFloor', cell_x: 9, cell_z: -8, y: 2.25 },
    ],
    objectives: ['traverse_arterial_grid', 'board_transit_shuttle', 'activate_district_beacon'],
  };
}

export function buildThree(THREE, rawParams) {
  const { params } = validate(rawParams);
  const root = new THREE.Group();
  root.name = 'UrbanOpenworldChassis';

  const roadHex = parseInt(params.roadColor.slice(1), 16);
  const transitHex = parseInt(params.transitColor.slice(1), 16);
  const arterialW = snap750mm(params.arterialWidthM);
  const crossW = snap750mm(params.crossRoadWidthM);

  // 1. 750mm-snapped arterial & cross roads spanning the 250.5 m district sector
  const arterialRoad = new THREE.Mesh(
    new THREE.BoxGeometry(arterialW, 0.15, SECTOR_STRIDE_M),
    new THREE.MeshStandardMaterial({ color: roadHex })
  );
  arterialRoad.name = 'ArterialRoad';
  arterialRoad.position.set(0, 0.075, 0);
  root.add(arterialRoad);

  const crossRoad = new THREE.Mesh(
    new THREE.BoxGeometry(SECTOR_STRIDE_M, 0.15, crossW),
    new THREE.MeshStandardMaterial({ color: roadHex })
  );
  crossRoad.name = 'CrossRoad';
  crossRoad.position.set(0, 0.075, 0);
  root.add(crossRoad);

  // 2. Quadrant midrise blocks snapped strictly to 750 mm increments
  const blockCount = Math.max(1, Math.round(params.midriseBlockCount));
  const baseOffsetX = snap750mm(arterialW * 0.5 + 12.0);
  const baseOffsetZ = snap750mm(crossW * 0.5 + 13.5);
  const heights = [18.0, 24.0, 15.0, 21.0];
  for (let i = 0; i < blockCount; i++) {
    const quad = i % 4;
    const ring = Math.floor(i / 4);
    const sx = quad % 2 === 0 ? -1 : 1;
    const sz = quad < 2 ? -1 : 1;
    const h = heights[quad];
    const bx = snap750mm(sx * (baseOffsetX + ring * 21.0));
    const bz = snap750mm(sz * (baseOffsetZ + ring * 21.0));
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(13.5, h, 13.5),
      new THREE.MeshStandardMaterial({ color: quad % 2 === 0 ? 0x475569 : 0x64748b })
    );
    block.name = `MidriseBlock_${i}`;
    block.position.set(bx, Number((h * 0.5).toFixed(4)), bz);
    root.add(block);
  }

  // 3. Deterministic transit stops & patrolling shuttle
  const laneX = snap750mm(Math.max(2.25, arterialW * 0.25));
  const stopAz = snap750mm(-45.0);
  const stopBz = snap750mm(45.0);

  const stopA = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.75, 4.5),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4 })
  );
  stopA.name = 'TransitStop_A';
  stopA.position.set(laneX, 0.375, stopAz);
  root.add(stopA);

  const stopB = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.75, 4.5),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4 })
  );
  stopB.name = 'TransitStop_B';
  stopB.position.set(laneX, 0.375, stopBz);
  root.add(stopB);

  const shuttle = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 2.25, 6.0),
    new THREE.MeshStandardMaterial({ color: transitHex })
  );
  shuttle.name = 'TransitShuttle';
  shuttle.position.set(laneX, 1.125, stopAz);
  root.add(shuttle);

  // 4. Boulevard streetlight nodes snapped to 750 mm along arterial curbs
  const lightCount = Math.max(2, Math.round(params.streetlightCount));
  const curbX = snap750mm(arterialW * 0.5 + 1.5);
  const halfPairs = Math.ceil(lightCount / 2);
  for (let i = 0; i < lightCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const pairIdx = Math.floor(i / 2);
    const span = 90.0;
    const zRaw = halfPairs <= 1 ? 0 : -span * 0.5 + (pairIdx / (halfPairs - 1)) * span;
    const lz = snap750mm(zRaw);
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 4.5, 0.75),
      new THREE.MeshStandardMaterial({ color: 0xfde047 })
    );
    lamp.name = `Streetlight_${i}`;
    lamp.position.set(side * curbX, 2.25, lz);
    root.add(lamp);
  }

  // 5. District beacons
  const beaconSpecs = [
    { id: 'beacon_north', pos: [snap750mm(-curbX - 1.5), 2.25, snap750mm(-22.5)] },
    { id: 'beacon_south', pos: [snap750mm(curbX + 1.5), 2.25, snap750mm(22.5)] },
  ];
  const beaconMeshes = new Map();
  for (const b of beaconSpecs) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 4.5, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x818cf8 })
    );
    mesh.name = `DistrictBeacon_${b.id}`;
    mesh.position.set(b.pos[0], b.pos[1], b.pos[2]);
    root.add(mesh);
    beaconMeshes.set(b.id, mesh);
  }

  const state = {
    elapsedSec: 0,
    sectorStrideM: SECTOR_STRIDE_M,
    gridSnapM: VOXEL_GRID_M,
    sectorX: 0,
    sectorZ: 0,
    sectorKey: '0,0',
    sectorOrigin: [0, 0, 0],
    loadedSectors: ['0,0'],
    streamCount: 0,
    playerPos: [laneX, 0.75, snap750mm(stopAz + 1.5)],
    aboardTransit: false,
    shuttlePos: [laneX, 1.125, stopAz],
    shuttleAtStop: 'A',
    shuttleHeadingZ: 1,
    activatedBeacons: [],
    activeBeaconCount: 0,
    score: 0,
  };

  function streamToSector(sx, sz) {
    const ix = Math.round(Number(sx) || 0);
    const iz = Math.round(Number(sz) || 0);
    const ox = Number((ix * SECTOR_STRIDE_M).toFixed(4));
    const oz = Number((iz * SECTOR_STRIDE_M).toFixed(4));
    const key = `${ix},${iz}`;
    state.sectorX = ix;
    state.sectorZ = iz;
    state.sectorKey = key;
    state.sectorOrigin = [ox, 0, oz];
    if (!state.loadedSectors.includes(key)) {
      state.loadedSectors.push(key);
    }
    state.streamCount += 1;
    root.position.set(ox, 0, oz);
    return {
      ok: true,
      sectorX: ix,
      sectorZ: iz,
      sectorKey: key,
      sectorOrigin: [...state.sectorOrigin],
      strideM: SECTOR_STRIDE_M,
      loadedSectors: [...state.loadedSectors],
    };
  }

  function dispatch(action = {}) {
    if (!action || typeof action !== 'object') {
      return { ok: false, reason: 'invalid_action' };
    }
    if (action.type === 'move_vector') {
      const dx = Math.max(-1, Math.min(1, Number(action.x || 0)));
      const dz = Math.max(-1, Math.min(1, Number(action.z || 0)));
      const stepM = Number.isFinite(action.stepM) && action.stepM > 0 ? action.stepM : VOXEL_GRID_M;
      state.aboardTransit = false;
      state.playerPos = [
        snap750mm(state.playerPos[0] + dx * stepM),
        0.75,
        snap750mm(state.playerPos[2] + dz * stepM),
      ];
      const nextSx = Math.round(state.playerPos[0] / SECTOR_STRIDE_M);
      const nextSz = Math.round(state.playerPos[2] / SECTOR_STRIDE_M);
      if (nextSx !== state.sectorX || nextSz !== state.sectorZ) {
        streamToSector(nextSx, nextSz);
      }
      return {
        ok: true,
        playerPos: [...state.playerPos],
        sectorKey: state.sectorKey,
      };
    }
    if (action.type === 'board_transit') {
      if (action.alight === true || action.board === false) {
        state.aboardTransit = false;
        state.playerPos = [snap750mm(state.shuttlePos[0] + 2.25), 0.75, snap750mm(state.shuttlePos[2])];
        return { ok: true, aboardTransit: false, playerPos: [...state.playerPos] };
      }
      const localShuttleX = state.sectorOrigin[0] + state.shuttlePos[0];
      const localShuttleZ = state.sectorOrigin[2] + state.shuttlePos[2];
      const dist = Math.hypot(state.playerPos[0] - localShuttleX, state.playerPos[2] - localShuttleZ);
      if (!action.force && dist > 9.0) {
        return { ok: false, reason: 'shuttle_out_of_range', distanceM: Number(dist.toFixed(3)) };
      }
      state.aboardTransit = true;
      state.playerPos = [localShuttleX, 1.125, snap750mm(localShuttleZ)];
      state.score += 50;
      return {
        ok: true,
        aboardTransit: true,
        shuttlePos: [...state.shuttlePos],
        playerPos: [...state.playerPos],
      };
    }
    if (action.type === 'activate_beacon') {
      const requestedId = typeof action.beaconId === 'string' ? action.beaconId : null;
      let target = null;
      if (requestedId) {
        target = beaconSpecs.find((b) => b.id === requestedId) || null;
        if (!target) return { ok: false, reason: 'unknown_beacon' };
      } else {
        target = beaconSpecs.find((b) => !state.activatedBeacons.includes(b.id)) || beaconSpecs[0];
      }
      const alreadyActive = state.activatedBeacons.includes(target.id);
      if (!alreadyActive) {
        state.activatedBeacons.push(target.id);
        state.activeBeaconCount = state.activatedBeacons.length;
        state.score += 200;
        const m = beaconMeshes.get(target.id);
        if (m && m.material) m.material.color = transitHex;
      }
      return {
        ok: true,
        beaconId: target.id,
        alreadyActive,
        activeBeaconCount: state.activeBeaconCount,
        activatedBeacons: [...state.activatedBeacons],
      };
    }
    if (action.type === 'stream_sector') {
      if (
        (action.sectorX !== undefined && !Number.isFinite(Number(action.sectorX))) ||
        (action.sectorZ !== undefined && !Number.isFinite(Number(action.sectorZ)))
      ) {
        return { ok: false, reason: 'invalid_sector_coords' };
      }
      const sx = action.sectorX !== undefined
        ? Number(action.sectorX)
        : Math.round(Number(action.x || 0) / SECTOR_STRIDE_M);
      const sz = action.sectorZ !== undefined
        ? Number(action.sectorZ)
        : Math.round(Number(action.z || 0) / SECTOR_STRIDE_M);
      return streamToSector(sx, sz);
    }
    return { ok: false, reason: 'unknown_action' };
  }

  function update(dt, ctx = {}) {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    state.elapsedSec = Number((state.elapsedSec + step).toFixed(6));
    const pose = sampleShuttleZ(
      state.elapsedSec,
      stopAz,
      stopBz,
      params.shuttleSpeedMps,
      params.shuttlePauseSec
    );
    shuttle.position.set(laneX, 1.125, pose.rawZ ?? pose.z);
    state.shuttlePos = [laneX, 1.125, pose.rawZ ?? pose.z];
    state.shuttleAtStop = pose.atStop;
    state.shuttleHeadingZ = pose.headingZ;

    if (Array.isArray(ctx.playerPos) && ctx.playerPos.length === 3 && !state.aboardTransit) {
      state.playerPos = [snap750mm(ctx.playerPos[0]), Number(ctx.playerPos[1]), snap750mm(ctx.playerPos[2])];
    } else if (state.aboardTransit) {
      state.playerPos = [
        state.sectorOrigin[0] + laneX,
        1.125,
        snap750mm(state.sectorOrigin[2] + (pose.rawZ ?? pose.z)),
      ];
    }

    return {
      ...state,
      sectorOrigin: [...state.sectorOrigin],
      loadedSectors: [...state.loadedSectors],
      playerPos: [...state.playerPos],
      shuttlePos: [...state.shuttlePos],
      activatedBeacons: [...state.activatedBeacons],
    };
  }

  root.userData.wishgraph = { id: meta.id, version: meta.version, params };
  root.userData.shuttle = shuttle;
  root.userData.state = state;
  root.userData.update = update;
  root.userData.dispatch = dispatch;
  return root;
}

function hexToGdColor(hex, fallbackHex = '38bdf8') {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  const n = parseInt(m ? m[1] : fallbackHex, 16);
  return `Color(${(((n >> 16) & 255) / 255).toFixed(3)}, ${(((n >> 8) & 255) / 255).toFixed(3)}, ${((n & 255) / 255).toFixed(3)}, 1)`;
}

export function emitGodot(rawParams) {
  const { params } = validate(rawParams);
  const roadCol = hexToGdColor(params.roadColor, '334155');
  const transitCol = hexToGdColor(params.transitColor, '38bdf8');
  const arterialW = snap750mm(params.arterialWidthM);
  const crossW = snap750mm(params.crossRoadWidthM);
  const laneX = snap750mm(Math.max(2.25, arterialW * 0.25));
  const curbX = snap750mm(arterialW * 0.5 + 1.5);
  const blockX = snap750mm(arterialW * 0.5 + 12.0);
  const blockZ = snap750mm(crossW * 0.5 + 13.5);

  const tscn = `[gd_scene load_steps=14 format=3]

[ext_resource type="Script" path="res://urban_openworld_chassis.gd" id="1_uoc"]

[sub_resource type="StandardMaterial3D" id="Mat_Road"]
albedo_color = ${roadCol}

[sub_resource type="StandardMaterial3D" id="Mat_Transit"]
albedo_color = ${transitCol}

[sub_resource type="BoxMesh" id="Mesh_Arterial"]
size = Vector3(${arterialW.toFixed(2)}, 0.15, ${SECTOR_STRIDE_M.toFixed(1)})
material = SubResource("Mat_Road")

[sub_resource type="BoxShape3D" id="Shape_Arterial"]
size = Vector3(${arterialW.toFixed(2)}, 0.15, ${SECTOR_STRIDE_M.toFixed(1)})

[sub_resource type="BoxMesh" id="Mesh_CrossRoad"]
size = Vector3(${SECTOR_STRIDE_M.toFixed(1)}, 0.15, ${crossW.toFixed(2)})
material = SubResource("Mat_Road")

[sub_resource type="BoxShape3D" id="Shape_CrossRoad"]
size = Vector3(${SECTOR_STRIDE_M.toFixed(1)}, 0.15, ${crossW.toFixed(2)})

[sub_resource type="BoxMesh" id="Mesh_Midrise"]
size = Vector3(13.5, 18.0, 13.5)

[sub_resource type="BoxShape3D" id="Shape_Midrise"]
size = Vector3(13.5, 18.0, 13.5)

[sub_resource type="BoxMesh" id="Mesh_Shuttle"]
size = Vector3(2.25, 2.25, 6.0)
material = SubResource("Mat_Transit")

[sub_resource type="BoxShape3D" id="Shape_Shuttle"]
size = Vector3(2.25, 2.25, 6.0)

[sub_resource type="BoxMesh" id="Mesh_Beacon"]
size = Vector3(1.5, 4.5, 1.5)
material = SubResource("Mat_Transit")

[sub_resource type="BoxShape3D" id="Shape_Beacon"]
size = Vector3(1.5, 4.5, 1.5)

[sub_resource type="BoxMesh" id="Mesh_Streetlight"]
size = Vector3(0.75, 4.5, 0.75)

[node name="UrbanOpenworldChassis" type="Node3D"]
script = ExtResource("1_uoc")
arterial_width_m = ${arterialW.toFixed(2)}
cross_road_width_m = ${crossW.toFixed(2)}
shuttle_speed_mps = ${params.shuttleSpeedMps.toFixed(2)}
shuttle_pause_sec = ${params.shuttlePauseSec.toFixed(2)}

[node name="ArterialRoad" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.075, 0)

[node name="Mesh" type="MeshInstance3D" parent="ArterialRoad"]
mesh = SubResource("Mesh_Arterial")

[node name="Col" type="CollisionShape3D" parent="ArterialRoad"]
shape = SubResource("Shape_Arterial")

[node name="CrossRoad" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.075, 0)

[node name="Mesh" type="MeshInstance3D" parent="CrossRoad"]
mesh = SubResource("Mesh_CrossRoad")

[node name="Col" type="CollisionShape3D" parent="CrossRoad"]
shape = SubResource("Shape_CrossRoad")

[node name="MidriseBlockNW" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${(-blockX).toFixed(2)}, 9.0, ${(-blockZ).toFixed(2)})

[node name="Mesh" type="MeshInstance3D" parent="MidriseBlockNW"]
mesh = SubResource("Mesh_Midrise")

[node name="Col" type="CollisionShape3D" parent="MidriseBlockNW"]
shape = SubResource("Shape_Midrise")

[node name="MidriseBlockSE" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${blockX.toFixed(2)}, 9.0, ${blockZ.toFixed(2)})

[node name="Mesh" type="MeshInstance3D" parent="MidriseBlockSE"]
mesh = SubResource("Mesh_Midrise")

[node name="Col" type="CollisionShape3D" parent="MidriseBlockSE"]
shape = SubResource("Shape_Midrise")

[node name="TransitShuttle" type="AnimatableBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${laneX.toFixed(2)}, 1.125, -45.0)
sync_to_physics = true

[node name="Mesh" type="MeshInstance3D" parent="TransitShuttle"]
mesh = SubResource("Mesh_Shuttle")

[node name="Col" type="CollisionShape3D" parent="TransitShuttle"]
shape = SubResource("Shape_Shuttle")

[node name="DistrictBeacon" type="Area3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${(-curbX - 1.5).toFixed(2)}, 2.25, -22.5)

[node name="Mesh" type="MeshInstance3D" parent="DistrictBeacon"]
mesh = SubResource("Mesh_Beacon")

[node name="Col" type="CollisionShape3D" parent="DistrictBeacon"]
shape = SubResource("Shape_Beacon")

[node name="StreetlightWest" type="Node3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${(-curbX).toFixed(2)}, 2.25, -15.0)

[node name="Pole" type="MeshInstance3D" parent="StreetlightWest"]
mesh = SubResource("Mesh_Streetlight")

[node name="Lamp" type="OmniLight3D" parent="StreetlightWest"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2.25, 0)
omni_range = 14.0

[node name="StreetlightEast" type="Node3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${curbX.toFixed(2)}, 2.25, 15.0)

[node name="Pole" type="MeshInstance3D" parent="StreetlightEast"]
mesh = SubResource("Mesh_Streetlight")

[node name="Lamp" type="OmniLight3D" parent="StreetlightEast"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2.25, 0)
omni_range = 14.0
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
extends Node3D

const SNAP_GRID_M: float = 0.75
const SECTOR_STRIDE_M: float = 250.5
const STOP_A_Z: float = -45.0
const STOP_B_Z: float = 45.0

@export var arterial_width_m: float = ${arterialW.toFixed(2)}
@export var cross_road_width_m: float = ${crossW.toFixed(2)}
@export var shuttle_speed_mps: float = ${params.shuttleSpeedMps.toFixed(2)}
@export var shuttle_pause_sec: float = ${params.shuttlePauseSec.toFixed(2)}

var elapsed_sec: float = 0.0
var sector_x: int = 0
var sector_z: int = 0
var aboard_transit: bool = false
var active_beacons: int = 0
var player_pos: Vector3 = Vector3(${laneX.toFixed(2)}, 0.75, -43.5)

@onready var shuttle: AnimatableBody3D = $TransitShuttle

func snap_750mm(v: float) -> float:
	return roundf(v / SNAP_GRID_M) * SNAP_GRID_M

func sample_shuttle_z(t_val: float) -> float:
	var dist: float = absf(STOP_B_Z - STOP_A_Z)
	var travel_sec: float = dist / maxf(0.1, shuttle_speed_mps)
	var leg_sec: float = travel_sec + maxf(0.0, shuttle_pause_sec)
	var cycle_sec: float = leg_sec * 2.0
	if cycle_sec <= 0.0:
		return STOP_A_Z
	var t: float = fposmod(t_val, cycle_sec)
	if t < travel_sec:
		var u: float = t / travel_sec
		var s: float = u * u * (3.0 - 2.0 * u)
		return lerpf(STOP_A_Z, STOP_B_Z, s)
	if t < leg_sec:
		return STOP_B_Z
	var t_back: float = t - leg_sec
	if t_back < travel_sec:
		var u2: float = t_back / travel_sec
		var s2: float = u2 * u2 * (3.0 - 2.0 * u2)
		return lerpf(STOP_B_Z, STOP_A_Z, s2)
	return STOP_A_Z

func dispatch_action(act: Dictionary) -> Dictionary:
	var atype: String = String(act.get("type", ""))
	if atype == "move_vector":
		var dx: float = clampf(float(act.get("x", 0.0)), -1.0, 1.0)
		var dz: float = clampf(float(act.get("z", 0.0)), -1.0, 1.0)
		aboard_transit = false
		player_pos.x = snap_750mm(player_pos.x + dx * SNAP_GRID_M)
		player_pos.z = snap_750mm(player_pos.z + dz * SNAP_GRID_M)
		return {"ok": true, "x": player_pos.x, "z": player_pos.z}
	elif atype == "board_transit":
		aboard_transit = true
		return {"ok": true, "aboard_transit": aboard_transit}
	elif atype == "activate_beacon":
		active_beacons += 1
		return {"ok": true, "active_beacons": active_beacons}
	elif atype == "stream_sector":
		sector_x = int(act.get("sectorX", 0))
		sector_z = int(act.get("sectorZ", 0))
		position = Vector3(float(sector_x) * SECTOR_STRIDE_M, 0.0, float(sector_z) * SECTOR_STRIDE_M)
		return {"ok": true, "sector_x": sector_x, "sector_z": sector_z}
	return {"ok": false}

func _physics_process(delta: float) -> void:
	elapsed_sec += delta
	var sz: float = sample_shuttle_z(elapsed_sec)
	if shuttle != null:
		shuttle.position = Vector3(${laneX.toFixed(2)}, 1.125, sz)
	if aboard_transit:
		player_pos = position + Vector3(${laneX.toFixed(2)}, 1.125, snap_750mm(sz))
`;

  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
