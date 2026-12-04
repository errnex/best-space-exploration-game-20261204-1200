// Vela Drift — the game loop. State, scanning, salvage, docking, missions and
// the discovery log live here; rendering lives in render.js, the HUD in hud.js.

import { VIEW_W, VIEW_H, MISSIONS, SHIP_TUNING } from './config.js';
import { buildWorld } from './world.js';
import { makeShip, updateShip, shipSpeed } from './ship.js';
import { makeInput } from './input.js';
import { makeCamera, updateCamera, renderSpace, drawScanBeam, worldToScreen } from './render.js';
import { drawHud } from './hud.js';
import { applyShot } from './shots.js';
import { ensureAudio, playScan, playPickup, playSurveyDone, playDock, playWarn } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');

const state = {
  world: buildWorld(seed),
  ship: makeShip(),
  cam: makeCamera(),
  input: makeInput(canvas),
  missionDefs: MISSIONS,
  missionProgress: Object.fromEntries(MISSIONS.map((m) => [m.id, 0])),
  missionsDone: 0,
  credits: 0,
  data: 0,
  scannedCount: 0,
  time: 0,
  log: [],
  banner: null,
  prompt: 'FLY TO A WORLD — PRESS E TO SCAN WHEN IN RANGE',
  scanTarget: null,
  scanProgress: 0,
  showMap: false,
  won: false,
  adrift: false,
  frozen: false,
  scanRange: SHIP_TUNING.scanRange,
  warnedLowFuel: false,
};

let lastNow = performance.now();
let statusTick = 0;
let framesDrawn = 0;

function clockStamp() {
  const m = Math.floor(state.time / 60);
  const s = Math.floor(state.time % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function addLog(msg, hot = false) {
  state.log.push({ t: clockStamp(), msg, hot });
  if (state.log.length > 40) state.log.shift();
}

function setBanner(text, sub, good, secs = 3.2) {
  state.banner = { text, sub, good, until: state.time + secs };
}

function refreshMissions() {
  let done = 0;
  for (const m of MISSIONS) {
    if (state.missionProgress[m.id] >= m.target) done++;
  }
  if (done > state.missionsDone) {
    state.missionsDone = done;
    if (done === MISSIONS.length && !state.won) {
      state.won = true;
      setBanner('SURVEY COMPLETE', 'All 12 missions done — the Reach is charted', true, 6);
      playSurveyDone();
    }
  } else {
    state.missionsDone = done;
  }
}

function nearestScannable() {
  let best = null;
  let bestD = Infinity;
  for (const p of state.world.planets) {
    if (p.scanned) continue;
    const d = Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, dist: bestD };
}

function runScan(dt) {
  const { planet, dist } = nearestScannable();
  const want = state.input.scanKey || state.input.clickedScan;
  if (!planet || dist > state.scanRange || !want || state.won || state.adrift) {
    state.scanTarget = null;
    state.scanProgress = 0;
    return;
  }
  if (state.scanTarget !== planet) {
    state.scanTarget = planet;
    state.scanProgress = 0;
    playScan();
  }
  state.scanProgress += dt / SHIP_TUNING.scanTime;
  if (state.scanProgress < 1) return;
  planet.scanned = true;
  state.scannedCount++;
  state.data += planet.yield;
  state.missionProgress[`scan-${planet.id}`] = 1;
  state.missionProgress['data-500'] = Math.min(500, state.data);
  addLog(`Surveyed ${planet.name} — ${planet.blurb} +${planet.yield} data`, true);
  setBanner(`${planet.name} SURVEYED`, `${planet.blurb} · +${planet.yield} survey data`, true);
  playSurveyDone();
  state.scanTarget = null;
  state.scanProgress = 0;
  refreshMissions();
}

function collectSalvage() {
  for (const n of state.world.nodes) {
    if (n.taken) continue;
    const d = Math.hypot(state.ship.x - n.x, state.ship.y - n.y);
    if (d < SHIP_TUNING.pickupRange) {
      n.taken = true;
      state.credits += n.value;
      state.missionProgress['salvage-300'] = Math.min(300, state.credits);
      state.missionProgress['salvage-800'] = Math.min(800, state.credits);
      addLog(`Salvage +${n.value} cr — drifting shard recovered`);
      playPickup();
      refreshMissions();
    }
    n.x += n.vx * 0.016;
    n.y += n.vy * 0.016;
  }
}

function refuelAtRelay(dt) {
  const relay = state.world.sites.find((s) => s.id === 'relay');
  const d = Math.hypot(state.ship.x - relay.x, state.ship.y - relay.y);
  if (d >= SHIP_TUNING.dockRange) return false;
  if (state.ship.fuel < SHIP_TUNING.fuelMax) {
    state.ship.fuel = Math.min(SHIP_TUNING.fuelMax, state.ship.fuel + 26 * dt);
    state.prompt = 'DOCKED AT RELAY K-7 — REFUELLING…';
    if (state.missionProgress['dock-relay'] === 0) {
      state.missionProgress['dock-relay'] = 1;
      addLog('Docked RELAY K-7 — tanks refuelled', true);
      playDock();
      refreshMissions();
    }
  } else {
    state.prompt = 'DOCKED AT RELAY K-7 — TANKS FULL';
  }
  return true;
}

function chartBelt() {
  const belt = state.world.sites.find((s) => s.id === 'belt');
  const d = Math.hypot(state.ship.x - belt.x, state.ship.y - belt.y);
  if (d >= belt.r || state.missionProgress['scan-belt'] !== 0) return;
  state.missionProgress['scan-belt'] = 1;
  state.data += 120;
  state.missionProgress['data-500'] = Math.min(500, state.data);
  addLog('Charted SHATTERED BELT — anomaly wreck logged', true);
  setBanner('SHATTERED BELT CHARTED', 'Anomaly wreck logged · +120 survey data', true);
  playSurveyDone();
  refreshMissions();
}

function refreshPrompt() {
  if (state.won || state.adrift || state.showMap) return;
  if (state.scanTarget) {
    state.prompt = `SCANNING ${state.scanTarget.name} — HOLD POSITION`;
    return;
  }
  const { planet, dist } = nearestScannable();
  if (planet && dist <= state.scanRange) {
    state.prompt = `PRESS E TO SCAN ${planet.name} — ${planet.blurb.toUpperCase()}`;
  } else if (planet) {
    state.prompt = `FLY TO ${planet.name} — ${Math.round(dist)}u AWAY · FUEL ${Math.round(state.ship.fuel)}%`;
  } else {
    state.prompt = 'ALL WORLDS SURVEYED — COLLECT SALVAGE OR DOCK AT RELAY K-7';
  }
}

function handleClick() {
  const input = state.input;
  if (!input.clicked) return;
  const rect = canvas.getBoundingClientRect();
  const sx = (input.clicked.x - rect.left) * (VIEW_W / rect.width);
  const sy = (input.clicked.y - rect.top) * (VIEW_H / rect.height);
  for (const p of state.world.planets) {
    const sp = worldToScreen(state.cam, p.x, p.y);
    if (Math.hypot(sx - sp.x, sy - sp.y) < Math.max(30, p.r * state.cam.zoom)) {
      input.clickedScan = true;
      break;
    }
  }
  input.clicked = null;
}

function keepOutOfPlanets() {
  // Planets are solid: slide along the surface instead of flying through one.
  // (Skipped in frozen screenshot setups so the composition never moves.)
  if (state.frozen) return;
  for (const p of state.world.planets) {
    const dx = state.ship.x - p.x;
    const dy = state.ship.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = p.r + 24;
    if (d < min && d > 0.01) {
      const nx = dx / d, ny = dy / d;
      state.ship.x = p.x + nx * min;
      state.ship.y = p.y + ny * min;
      const radial = state.ship.vx * nx + state.ship.vy * ny;
      if (radial < 0) {
        state.ship.vx -= radial * nx;
        state.ship.vy -= radial * ny;
      }
    }
  }
}

function update(dt) {
  state.time += dt;
  const input = state.input;

  if (input.mapKey) {
    state.showMap = !state.showMap;
    input.mapKey = false;
  }
  if (input.restartKey) {
    input.restartKey = false;
    restart();
    return;
  }
  if (state.won || state.adrift) {
    updateCamera(state.cam, state.ship, dt);
    return;
  }

  handleClick();

  if (!state.frozen) updateShip(state.ship, input, dt);
  input.clickedScan = false;
  keepOutOfPlanets();

  if (!state.frozen) {
    runScan(dt);
    collectSalvage();
    const docked = refuelAtRelay(dt);
    if (!docked) refreshPrompt();
    chartBelt();
  }

  // Fuel is the clock that matters: dry tanks mean a rescue, not a crash.
  if (state.ship.fuel <= 0 && shipSpeed(state.ship) < 12 && !state.adrift) {
    state.adrift = true;
    addLog('Fuel exhausted — rescue beacon sent to Relay K-7');
    playWarn();
  }
  if (state.ship.fuel < 20 && !state.warnedLowFuel) {
    state.warnedLowFuel = true;
    setBanner('LOW FUEL', 'Dock at RELAY K-7 to refuel', false);
    playWarn();
  }
  if (state.ship.fuel > 30) state.warnedLowFuel = false;

  updateCamera(state.cam, state.ship, dt);
}

function restart() {
  const fresh = buildWorld(seed);
  state.world = fresh;
  state.ship = makeShip();
  state.cam.x = state.ship.x;
  state.cam.y = state.ship.y;
  state.missionProgress = Object.fromEntries(MISSIONS.map((m) => [m.id, 0]));
  state.missionsDone = 0;
  state.credits = 0;
  state.data = 0;
  state.scannedCount = 0;
  state.time = 0;
  state.log = [];
  state.banner = null;
  state.prompt = 'FLY TO A WORLD — PRESS E TO SCAN WHEN IN RANGE';
  state.scanTarget = null;
  state.scanProgress = 0;
  state.showMap = false;
  state.won = false;
  state.adrift = false;
  state.frozen = false;
  state.warnedLowFuel = false;
  if (shotName) applyShot(state, shotName);
  addLog('SSV Halcyon launched from Relay K-7 — survey the Reach');
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  update(dt);
  renderSpace(ctx, state.world, state.cam, state.ship, state.time);
  if (state.scanTarget) {
    drawScanBeam(ctx, state.cam, state.ship, state.scanTarget, state.scanProgress);
  }
  drawHud(ctx, state, state.cam, state.time);
  framesDrawn++;
  // A read-only ready flag for automated screenshots; the game never reads it.
  if (framesDrawn === 3) window.__shotReady = true;
  statusTick++;
  if (statusTick % 30 === 0) {
    statusEl.textContent =
      `ready worlds=${state.scannedCount}/7 credits=${state.credits} data=${state.data} ` +
      `missions=${state.missionsDone}/12 fuel=${Math.round(state.ship.fuel)} t=${state.time.toFixed(1)}`;
  }
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
canvas.addEventListener('pointerdown', ensureAudio);
window.addEventListener('keydown', ensureAudio);

fitCanvas();
addLog('SSV Halcyon launched from Relay K-7 — survey the Reach');
if (shotName) applyShot(state, shotName);
// A read-only handle for automated play-testing; the game never reads it.
window.__vela = state;
requestAnimationFrame(frame);
