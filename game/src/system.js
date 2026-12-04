// The Kestrel Reach itself: seven worlds on slow orbits, two stations, three
// wrecks, an asteroid belt with a charted anomaly, and the twelve missions. No
// drawing and no browser in here: update() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the system
// knowing about screens or sound.
import { ANOMALY, ANOMALY_DEF, BELT, DOCK, FUEL, HULL, MISSIONS, SALVAGE, SCAN, STATIONS, WORLDS, WRECKS } from './config.js';

export const EV_NONE = 0;
export const EV_SCAN_DONE = 1;
export const EV_SALVAGE = 2;
export const EV_ANOMALY = 4;
export const EV_DOCK = 8;
export const EV_HIT = 16;
export const EV_RESCUE = 32;
export const EV_WRECKED = 64;
export const EV_MISSION = 128;
export const EV_COMPLETE = 256;

const STAR_RADIUS = 96;
const TWO_PI = Math.PI * 2;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function missionList() {
  return MISSIONS.map((m) => ({ id: m.id, label: m.label, done: false }));
}

export function createSystem(rng) {
  const state = {
    time: 0,
    credits: 120,
    fuel: FUEL.max,
    hull: HULL.max,
    planets: [],
    stations: [],
    wrecks: [],
    asteroids: [],
    anomaly: null,
    missions: missionList(),
    log: [],
    beam: { active: false, kind: '', x: 0, y: 0, progress: 0 },
    salvagedCount: 0,
    rescueTimer: 0,
    dockCooldown: 0,
    lastHitAt: -10,
    complete: false,
    totalSurvey: 0,
  };

  function buildBodies() {
    state.planets = WORLDS.map((def) => {
      const blotches = [];
      for (let i = 0; i < def.blotches; i += 1) {
        blotches.push({
          angle: rng.range(0, TWO_PI),
          dist: rng.range(0.1, 0.75),
          radius: rng.range(0.08, 0.3),
          shade: rng.next(),
        });
      }
      return {
        def,
        angle: rng.range(0, TWO_PI),
        orbitSpeed: 0.006 / Math.sqrt(def.orbit / 500),
        x: 0,
        y: 0,
        survey: 0,
        done: false,
        blotches,
      };
    });
    state.stations = STATIONS.map((def) => ({
      def,
      angle: def.angle,
      orbitSpeed: 0.006 / Math.sqrt(def.orbit / 500),
      x: 0,
      y: 0,
      visited: false,
      spin: rng.range(0, TWO_PI),
    }));
    state.wrecks = WRECKS.map((def) => ({
      def,
      angle: def.angle,
      orbitSpeed: 0.004 / Math.sqrt(def.orbit / 500),
      x: 0,
      y: 0,
      salvaged: false,
      spin: rng.range(0, TWO_PI),
    }));
    state.asteroids = [];
    for (let i = 0; i < BELT.count; i += 1) {
      const angle = rng.range(0, TWO_PI);
      const orbit = rng.range(BELT.inner, BELT.outer);
      const points = [];
      const n = rng.int(6, 9);
      for (let p = 0; p < n; p += 1) points.push(rng.range(0.7, 1.3));
      state.asteroids.push({
        angle,
        orbit,
        orbitSpeed: 0.005 / Math.sqrt(orbit / 500),
        x: 0,
        y: 0,
        radius: rng.range(7, 20),
        spin: rng.range(0, TWO_PI),
        spinSpeed: rng.range(-0.4, 0.4),
        points,
        shade: rng.range(0.35, 0.75),
      });
    }
    state.anomaly = {
      def: ANOMALY_DEF,
      angle: ANOMALY_DEF.angle,
      orbitSpeed: 0.005 / Math.sqrt(ANOMALY_DEF.orbit / 500),
      x: 0,
      y: 0,
      charted: false,
      pulse: 0,
    };
    placeBodies();
  }

  function placeBodies() {
    for (const p of state.planets) {
      p.x = Math.cos(p.angle) * p.def.orbit;
      p.y = Math.sin(p.angle) * p.def.orbit;
    }
    for (const s of state.stations) {
      s.x = Math.cos(s.angle) * s.def.orbit;
      s.y = Math.sin(s.angle) * s.def.orbit;
    }
    for (const w of state.wrecks) {
      w.x = Math.cos(w.angle) * w.def.orbit;
      w.y = Math.sin(w.angle) * w.def.orbit;
    }
    for (const a of state.asteroids) {
      a.x = Math.cos(a.angle) * a.orbit;
      a.y = Math.sin(a.angle) * a.orbit;
    }
    state.anomaly.x = Math.cos(state.anomaly.angle) * state.anomaly.def.orbit;
    state.anomaly.y = Math.sin(state.anomaly.angle) * state.anomaly.def.orbit;
  }

  function mission(id) {
    return state.missions.find((m) => m.id === id);
  }

  function completeMission(id, events) {
    const m = mission(id);
    if (m && !m.done) {
      m.done = true;
      return events | EV_MISSION;
    }
    return events;
  }

  function clock() {
    const total = Math.floor(state.time);
    const minutes = String(Math.floor(total / 60)).padStart(2, '0');
    const seconds = String(total % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  function pushLog(text) {
    state.log.push({ at: clock(), text });
    if (state.log.length > 6) state.log.shift();
  }

  function reset() {
    state.time = 0;
    state.credits = 120;
    state.fuel = FUEL.max;
    state.hull = HULL.max;
    state.missions = missionList();
    state.log = [];
    state.beam = { active: false, kind: '', x: 0, y: 0, progress: 0 };
    state.salvagedCount = 0;
    state.rescueTimer = 0;
    state.salvageTimer = 0;
    state.anomalyTimer = 0;
    state.dockCooldown = 0;
    state.lastHitAt = -10;
    state.complete = false;
    state.totalSurvey = 0;
    buildBodies();
    pushLog('Survey skiff Vela launched from Harbor Light.');
    pushLog('Seven worlds wait in the Kestrel Reach.');
  }

  function nearestPlanet(ship) {
    let best = null;
    let bestDist = Infinity;
    for (const p of state.planets) {
      const d = distance(ship.x, ship.y, p.x, p.y) - p.def.radius;
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return { planet: best, gap: bestDist };
  }

  function nearestStation(ship) {
    let best = null;
    let bestDist = Infinity;
    for (const s of state.stations) {
      const d = distance(ship.x, ship.y, s.x, s.y) - s.def.radius;
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return { station: best, gap: bestDist };
  }

  function nearestWreck(ship) {
    let best = null;
    let bestDist = Infinity;
    for (const w of state.wrecks) {
      if (w.salvaged) continue;
      const d = distance(ship.x, ship.y, w.x, w.y) - w.def.radius;
      if (d < bestDist) {
        bestDist = d;
        best = w;
      }
    }
    return { wreck: best, gap: bestDist };
  }

  /**
   * One fixed step. `ship` is the skiff's physics state, `held` is true while
   * the interact key is down, `speed` is the skiff's current speed.
   */
  function update(dt, ship, held, speed) {
    let events = EV_NONE;
    state.time += dt;
    if (state.dockCooldown > 0) state.dockCooldown -= dt;
    state.anomaly.pulse += dt;

    for (const p of state.planets) p.angle += p.orbitSpeed * dt;
    for (const s of state.stations) {
      s.angle += s.orbitSpeed * dt;
      s.spin += dt * 0.5;
    }
    for (const w of state.wrecks) {
      w.angle += w.orbitSpeed * dt;
      w.spin += dt * 0.15;
    }
    for (const a of state.asteroids) {
      a.angle += a.orbitSpeed * dt;
      a.spin += a.spinSpeed * dt;
    }
    state.anomaly.angle += state.anomaly.orbitSpeed * dt;
    placeBodies();

    // Fuel burns while the engines push.
    if (ship.thrusting && state.fuel > 0) {
      state.fuel = Math.max(0, state.fuel - FUEL.thrustDrain * dt);
    }

    // Scanning: hold the interact key near a world to raise its survey.
    state.beam.active = false;
    const near = nearestPlanet(ship);
    if (held && near.planet && !near.planet.done && near.gap <= SCAN.range && state.fuel > 0) {
      const p = near.planet;
      p.survey = Math.min(100, p.survey + SCAN.rate * dt);
      state.fuel = Math.max(0, state.fuel - FUEL.scanDrain * dt);
      state.beam = { active: true, kind: 'scan', x: p.x, y: p.y, progress: p.survey / 100 };
      if (p.survey >= 100) {
        p.done = true;
        state.credits += SCAN.reward;
        pushLog(`Surveyed ${p.def.name} — 100%. +${SCAN.reward} cr.`);
        events |= EV_SCAN_DONE;
        events = completeMission(`survey-${p.def.id}`, events);
      }
    }

    // Salvage: hold the key near a wreck to strip it.
    const wreckNear = nearestWreck(ship);
    if (held && wreckNear.wreck && wreckNear.gap <= SALVAGE.range) {
      const w = wreckNear.wreck;
      state.beam = { active: true, kind: 'salvage', x: w.x, y: w.y, progress: (state.salvageTimer ?? 0) / SALVAGE.seconds };
      state.salvageTimer = (state.salvageTimer ?? 0) + dt;
      if (state.salvageTimer >= SALVAGE.seconds) {
        w.salvaged = true;
        state.salvageTimer = 0;
        state.salvagedCount += 1;
        state.credits += SALVAGE.reward;
        pushLog(`Salvaged ${w.def.name}. +${SALVAGE.reward} cr.`);
        events |= EV_SALVAGE;
        if (state.salvagedCount >= 2) events = completeMission('salvage-two', events);
      }
    } else {
      state.salvageTimer = 0;
    }

    // The anomaly: hold the key in the belt to chart the Hollow Signal.
    const a = state.anomaly;
    const anomalyGap = distance(ship.x, ship.y, a.x, a.y) - a.def.radius;
    if (held && !a.charted && anomalyGap <= ANOMALY.range) {
      state.beam = { active: true, kind: 'anomaly', x: a.x, y: a.y, progress: (state.anomalyTimer ?? 0) / ANOMALY.seconds };
      state.anomalyTimer = (state.anomalyTimer ?? 0) + dt;
      if (state.anomalyTimer >= ANOMALY.seconds) {
        a.charted = true;
        state.anomalyTimer = 0;
        state.credits += ANOMALY.reward;
        pushLog(`Charted the Hollow Signal. +${ANOMALY.reward} cr.`);
        events |= EV_ANOMALY;
        events = completeMission('chart-anomaly', events);
      }
    } else {
      state.anomalyTimer = 0;
    }

    // Docking: slow and close to a station refuels and repairs the skiff.
    const stationNear = nearestStation(ship);
    if (stationNear.station && stationNear.gap <= DOCK.range && speed <= DOCK.maxSpeed && state.dockCooldown <= 0) {
      const s = stationNear.station;
      state.fuel = FUEL.max;
      state.hull = Math.min(HULL.max, state.hull + DOCK.repair);
      state.dockCooldown = 3;
      if (!s.visited) {
        s.visited = true;
        pushLog(`Docked at ${s.def.name}. Tanks full, hull patched.`);
        events |= EV_DOCK;
        events = completeMission(s.def.id === 'harbor' ? 'dock-harbor' : 'dock-wayfarer', events);
      }
    }

    // Collisions with asteroids: a glancing hit hurts, a hard hit hurts more.
    for (const ast of state.asteroids) {
      const dx = ship.x - ast.x;
      const dy = ship.y - ast.y;
      const d = Math.hypot(dx, dy);
      const min = ast.radius + 13;
      if (d > 0 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        const inward = -(ship.vx * nx + ship.vy * ny);
        if (inward > 0) {
          ship.vx += nx * inward * 1.6;
          ship.vy += ny * inward * 1.6;
        }
        ship.x = ast.x + nx * (min + 1);
        ship.y = ast.y + ny * (min + 1);
        if (state.time - state.lastHitAt > 0.6) {
          const damage = Math.min(18, Math.max(4, Math.round(inward * 0.09)));
          state.hull -= damage;
          state.lastHitAt = state.time;
          pushLog(`Hull strike in the belt. -${damage} hull.`);
          events |= EV_HIT;
        }
      }
    }

    // Planets are solid: bounce off, and take damage if the approach was fast.
    for (const p of state.planets) {
      const dx = ship.x - p.x;
      const dy = ship.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = p.def.radius + 13;
      if (d > 0 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        const inward = -(ship.vx * nx + ship.vy * ny);
        if (inward > 0) {
          ship.vx += nx * inward * 1.5;
          ship.vy += ny * inward * 1.5;
        }
        ship.x = p.x + nx * (min + 1);
        ship.y = p.y + ny * (min + 1);
        if (inward > 120 && state.time - state.lastHitAt > 0.6) {
          state.hull -= 6;
          state.lastHitAt = state.time;
          pushLog(`Clipped ${p.def.name}'s atmosphere. -6 hull.`);
          events |= EV_HIT;
        }
      }
    }

    // The star burns: drift too close and the hull cooks.
    const starDist = Math.hypot(ship.x, ship.y);
    if (starDist < STAR_RADIUS + 60) {
      const nx = ship.x / (starDist || 1);
      const ny = ship.y / (starDist || 1);
      ship.x = nx * (STAR_RADIUS + 60);
      ship.y = ny * (STAR_RADIUS + 60);
      ship.vx += nx * 40 * dt;
      ship.vy += ny * 40 * dt;
      state.hull -= 14 * dt;
      if (state.time - state.lastHitAt > 2) {
        state.lastHitAt = state.time;
        pushLog('Heat warning — too close to Kestrel.');
        events |= EV_HIT;
      }
    }

    // Out of fuel: drift, and after eight seconds a rescue tug drags the skiff
    // to the nearest station for a fee.
    if (state.fuel <= 0) {
      state.rescueTimer += dt;
      if (state.rescueTimer >= FUEL.rescueSeconds) {
        const s = nearestStation(ship).station;
        const fee = Math.min(state.credits, FUEL.rescueCost);
        state.credits -= fee;
        state.fuel = FUEL.rescueFuel;
        state.hull = Math.max(20, state.hull - 10);
        state.rescueTimer = 0;
        if (s) {
          ship.x = s.x + 120;
          ship.y = s.y + 60;
          ship.vx = 0;
          ship.vy = 0;
        }
        pushLog(`Rescue tug towed the Vela in. -${fee} cr.`);
        events |= EV_RESCUE;
      }
    } else {
      state.rescueTimer = 0;
    }

    // Hull gone: the skiff is rebuilt at the nearest station, poorer.
    if (state.hull <= 0) {
      const s = nearestStation(ship).station;
      state.credits = Math.max(0, state.credits - 100);
      state.hull = 50;
      state.fuel = 50;
      if (s) {
        ship.x = s.x + 120;
        ship.y = s.y + 60;
        ship.vx = 0;
        ship.vy = 0;
      }
      pushLog('Hull lost. Rebuilt at the nearest station. -100 cr.');
      events |= EV_WRECKED;
    }

    // Totals and the last two missions.
    state.totalSurvey = state.planets.reduce((sum, p) => sum + p.survey, 0) / state.planets.length;
    if (state.credits >= 600) events = completeMission('bank-credits', events);
    if (!state.complete && state.missions.every((m) => m.done)) {
      state.complete = true;
      pushLog('All twelve missions done. The Reach is surveyed.');
      events |= EV_COMPLETE;
    }
    return events;
  }

  function missionsDone() {
    return state.missions.filter((m) => m.done).length;
  }

  reset();
  return { state, reset, update, missionsDone, clock, pushLog, nearestPlanet, nearestStation, nearestWreck };
}
