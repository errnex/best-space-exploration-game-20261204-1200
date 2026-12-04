// Deterministic screenshot setups (?shot=cover|survey|map|belt&seed=N).
// A shot freezes the ship and pre-fills the log, missions and resources so the
// screenshot shows the game mid-survey, exactly as a player would see it.
// Figures are set AFTER the discoveries, then salvage/data progress is derived
// from them, so every number on screen agrees with every other.

import { SHIP_TUNING } from './config.js';

function fillLog(state, entries) {
  // entries: [clock, message, hot?] — the clock is the mission time shown.
  state.log = entries.map(([t, msg, hot]) => ({ t, msg, hot: Boolean(hot) }));
}

function markSurveyed(state, planetId) {
  const p = state.world.planets.find((w) => w.id === planetId);
  if (!p || p.scanned) return;
  p.scanned = true;
  state.scannedCount++;
}

function deriveProgress(state) {
  state.missionProgress['salvage-300'] = Math.min(300, state.credits);
  state.missionProgress['salvage-800'] = Math.min(800, state.credits);
  state.missionProgress['data-500'] = Math.min(500, state.data);
  for (const p of state.world.planets) {
    if (p.scanned) state.missionProgress[`scan-${p.id}`] = 1;
  }
  // Recompute the mission tally after the preset filled progress in.
  state.missionsDone = state.missionDefs.filter((m) => {
    return state.missionProgress[m.id] >= m.target;
  }).length;
  // Park the camera exactly on the ship so the first frame is the composition.
  state.cam.x = state.ship.x;
  state.cam.y = state.ship.y;
  state.cam.zoom = 1;
  state.scanRange = SHIP_TUNING.scanRange;
}

export function applyShot(state, name) {
  const ship = state.ship;
  const world = state.world;
  state.frozen = true; // physics paused: the composition never drifts mid-shot
  state.showMap = false;
  state.scanTarget = null;
  state.scanProgress = 0;

  if (name === 'cover') {
    // Deep space vista: gas giant Ostrum with rings filling the right of frame.
    markSurveyed(state, 'theros');
    markSurveyed(state, 'mirell');
    markSurveyed(state, 'vey');
    markSurveyed(state, 'karst');
    ship.x = 2390; ship.y = -1670; ship.vx = 26; ship.vy = 8; ship.angle = -0.30;
    ship.fuel = 78;
    state.credits = 512;
    state.data = 460;
    state.time = 284;
    fillLog(state, [
      ['T+04:12', 'Surveyed THEROS — basalt plains, helium-3 vents +140 data'],
      ['T+06:48', 'Surveyed MIRELL — kelp reefs, biomass +110 data'],
      ['T+08:03', 'Salvage +35 cr — drifting shard recovered'],
      ['T+10:37', 'Surveyed VEY — cryo vents under the glaciers +90 data'],
      ['T+12:51', 'Surveyed KARST — buried ruins, relic alloy +180 data', true],
    ]);
    state.banner = {
      text: 'OSTRUM AHEAD — RINGED GIANT',
      sub: 'Scan range 340 — close in and press E',
      until: 9999, good: false,
    };
    state.prompt = 'FLY TO OSTRUM — PRESS E TO SCAN WHEN IN RANGE';
  } else if (name === 'survey') {
    // Mid-scan on the lava world: beam live, ring at 62%.
    const theros = world.planets.find((p) => p.id === 'theros');
    markSurveyed(state, 'mirell');
    markSurveyed(state, 'vey');
    ship.x = theros.x - 330; ship.y = theros.y + 40;
    ship.vx = 0; ship.vy = 0; ship.angle = -0.12;
    ship.fuel = 64;
    state.credits = 268;
    state.data = 250;
    state.time = 173;
    state.scanTarget = theros;
    state.scanProgress = 0.62;
    fillLog(state, [
      ['T+04:12', 'Surveyed MIRELL — kelp reefs, biomass +110 data'],
      ['T+06:48', 'Surveyed VEY — cryo vents under the glaciers +90 data'],
      ['T+08:03', 'Salvage +25 cr — drifting shard recovered'],
      ['T+10:37', 'Approach THEROS — helium-3 vents detected', true],
      ['T+12:51', 'Scanning THEROS — hold position, 62%…', true],
    ]);
    state.prompt = 'SCANNING THEROS — HOLD POSITION';
  } else if (name === 'map') {
    // Full system map open over the scene, most of the Reach charted.
    for (const id of ['theros', 'mirell', 'karst', 'vey', 'ostrum', 'pell']) {
      markSurveyed(state, id);
    }
    state.missionProgress['scan-belt'] = 1;
    state.missionProgress['dock-relay'] = 1;
    ship.x = 300; ship.y = -250; ship.vx = 0; ship.vy = 0; ship.angle = -0.6;
    ship.fuel = 82;
    state.credits = 731;
    state.data = 1000; // 880 from six worlds + 120 for charting the Belt
    state.time = 402;
    fillLog(state, [
      ['T+04:12', 'Surveyed OSTRUM — storm bands, hydrogen +160 data'],
      ['T+06:48', 'Surveyed PELL — spore seas, samples +200 data'],
      ['T+08:03', 'Charted SHATTERED BELT — anomaly wreck logged'],
      ['T+10:37', 'Docked RELAY K-7 — tanks refuelled'],
      ['T+12:51', 'One world left: HALD, far south. Plot a course.', true],
    ]);
    state.showMap = true;
  } else if (name === 'belt') {
    // In the asteroid belt: shards everywhere, anomaly pulsing, log full.
    markSurveyed(state, 'theros');
    markSurveyed(state, 'mirell');
    markSurveyed(state, 'karst');
    markSurveyed(state, 'vey');
    state.missionProgress['scan-belt'] = 1;
    state.missionProgress['dock-relay'] = 1;
    ship.x = -1020; ship.y = 260; ship.vx = 40; ship.vy = -12; ship.angle = 0.15;
    ship.fuel = 47;
    ship.boosting = false;
    state.credits = 610;
    state.data = 640; // 520 from four worlds + 120 for charting the Belt
    state.time = 356;
    fillLog(state, [
      ['T+04:12', 'Salvage +35 cr — drifting shard recovered'],
      ['T+06:48', 'Salvage +30 cr — drifting shard recovered'],
      ['T+08:03', 'Anomaly detected — wreck signature in the Belt', true],
      ['T+10:37', 'Salvage +40 cr — drifting shard recovered'],
      ['T+12:51', 'Charted SHATTERED BELT — anomaly wreck logged', true],
    ]);
    state.banner = {
      text: 'SHATTERED BELT CHARTED',
      sub: 'Anomaly wreck logged · +120 survey data',
      until: 9999, good: true,
    };
    state.prompt = 'SALVAGE NEARBY — FLY THROUGH THE SHARDS TO COLLECT';
  }

  deriveProgress(state);
}
