// The survey skiff itself: a little dart with real drift. It turns, it pushes,
// it keeps its velocity when the engines cut, and it leaves a fading trail
// behind it so the drift is visible.
import { SHIP } from './config.js';

export function createShip() {
  const ship = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    braking: false,
    trail: [],
  };

  function reset(x, y, angle) {
    ship.x = x;
    ship.y = y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = angle;
    ship.thrusting = false;
    ship.braking = false;
    ship.trail = [];
  }

  /** steer is -1, 0 or 1; thrust and brake are held keys; fuel gates the engines. */
  function step(dt, steer, thrust, brake, fuel) {
    ship.angle += steer * SHIP.turn * dt;
    ship.thrusting = thrust && fuel > 0;
    ship.braking = brake;
    if (ship.thrusting) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    }
    const drag = ship.braking ? SHIP.brake : SHIP.drag;
    const keep = Math.exp(-drag * dt);
    ship.vx *= keep;
    ship.vy *= keep;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    if (ship.thrusting) {
      ship.trail.unshift({ x: ship.x, y: ship.y, life: 1 });
      if (ship.trail.length > 42) ship.trail.pop();
    }
    for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
      ship.trail[i].life -= dt * 1.4;
      if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
    }
  }

  function speed() {
    return Math.hypot(ship.vx, ship.vy);
  }

  return { ship, reset, step, speed };
}
