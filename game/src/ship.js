// The survey ship: thrust, drift, boost and fuel. The ship flies where you
// point it and keeps its momentum — a route is a decision, not a teleport.

import { SHIP_TUNING } from './config.js';

export function makeShip() {
  return {
    x: 150, y: 190, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP_TUNING.fuelMax,
    thrusting: false, boosting: false,
    flame: 0, trail: [],
  };
}

export function updateShip(ship, input, dt) {
  const t = SHIP_TUNING;
  ship.thrusting = false;
  ship.boosting = false;

  // Aim: the ship turns toward the mouse; keys steer thrust along that aim.
  const aim = input.aimAngle(ship);
  let d = aim - ship.angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const turn = Math.max(-t.turnRate * dt, Math.min(t.turnRate * dt, d));
  ship.angle += turn;

  const wantThrust = input.thrust;
  const wantBoost = input.boost && ship.fuel > 0;
  if (wantThrust && ship.fuel > 0) {
    const power = t.thrust * (wantBoost ? t.boostMult : 1);
    ship.vx += Math.cos(ship.angle) * power * dt;
    ship.vy += Math.sin(ship.angle) * power * dt;
    const burn = wantBoost ? t.fuelBoostBurn : t.fuelBurn;
    ship.fuel = Math.max(0, ship.fuel - burn * dt);
    ship.thrusting = true;
    ship.boosting = wantBoost;
    ship.flame = Math.min(1, ship.flame + dt * 6);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }

  // Drag and the speed cap keep the drift readable, never dead.
  const drag = Math.exp(-t.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > t.maxSpeed) {
    ship.vx = (ship.vx / speed) * t.maxSpeed;
    ship.vy = (ship.vy / speed) * t.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Engine trail: short-lived exhaust puffs so the drift reads on screen.
  if (ship.thrusting) {
    const bx = ship.x - Math.cos(ship.angle) * 26;
    const by = ship.y - Math.sin(ship.angle) * 26;
    ship.trail.push({ x: bx, y: by, life: 0.5, max: 0.5 });
  }
  for (let i = ship.trail.length - 1; i >= 0; i--) {
    ship.trail[i].life -= dt;
    if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
