// Keyboard + mouse, in one place. WASD / arrows thrust, mouse aims, Space boosts,
// E scans, M opens the system map, R restarts. Clicking a world also scans it.

export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    thrust: false, boost: false, scanKey: false, mapKey: false, restartKey: false,
    mouseX: 0, mouseY: 0, mouseDown: false, clicked: null,
    aimAngle(ship) {
      // Aim at the mouse when it has moved; otherwise hold the ship's heading.
      if (this.mouseX === 0 && this.mouseY === 0) return ship.angle;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return Math.atan2(this.mouseY - cy, this.mouseX - cx);
    },
  };

  const KEYMAP = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyS: 'thrustBack', ArrowDown: 'thrustBack',
    Space: 'boost', KeyE: 'scan', KeyM: 'map', KeyR: 'restart',
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const action = KEYMAP[e.code];
    if (!action) return;
    e.preventDefault();
    keys.add(e.code);
    if (action === 'thrust' || action === 'thrustBack') input.thrust = true;
    if (action === 'boost') input.boost = true;
    if (action === 'scan') input.scanKey = true;
    if (action === 'map') input.mapKey = true;
    if (action === 'restart') input.restartKey = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'KeyS' || e.code === 'ArrowDown') {
      input.thrust = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('KeyS') || keys.has('ArrowDown');
    }
    if (e.code === 'Space') input.boost = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    input.mouseX = e.clientX;
    input.mouseY = e.clientY;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    input.mouseX = e.clientX;
    input.mouseY = e.clientY;
    input.clicked = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  window.addEventListener('blur', () => {
    keys.clear();
    input.thrust = false;
    input.boost = false;
  });
  return input;
}
