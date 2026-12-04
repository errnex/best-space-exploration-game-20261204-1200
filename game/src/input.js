// Keyboard and pointer input. Held keys steer, thrust, brake and interact; the
// one-shot presses (start, pause, map) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MAP = 4;

const TURN_LEFT = new Set(['ArrowLeft', 'KeyA']);
const TURN_RIGHT = new Set(['ArrowRight', 'KeyD']);
const THRUST = new Set(['ArrowUp', 'KeyW']);
const BRAKE = new Set(['ArrowDown', 'KeyS']);
const INTERACT = new Set(['KeyE']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MAP = new Set(['KeyM']);

export function createInput(target) {
  const held = new Set();
  let actions = 0;

  function press(code) {
    if (CONFIRM.has(code)) {
      actions |= ACTION_CONFIRM;
      return true;
    }
    if (PAUSE.has(code)) {
      actions |= ACTION_PAUSE;
      return true;
    }
    if (MAP.has(code)) {
      actions |= ACTION_MAP;
      return true;
    }
    return false;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (THRUST.has(event.code) || TURN_LEFT.has(event.code) || TURN_RIGHT.has(event.code) || BRAKE.has(event.code) || INTERACT.has(event.code)) event.preventDefault();
      return;
    }
    if (press(event.code)) {
      event.preventDefault();
      return;
    }
    if (TURN_LEFT.has(event.code) || TURN_RIGHT.has(event.code) || THRUST.has(event.code) || BRAKE.has(event.code) || INTERACT.has(event.code)) {
      held.add(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.clear();
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  function hasAny(codes) {
    for (const code of codes) if (held.has(code)) return true;
    return false;
  }

  return {
    /** -1 to turn left, 1 to turn right, 0 for neither or both. */
    steer() {
      return (hasAny(TURN_RIGHT) ? 1 : 0) - (hasAny(TURN_LEFT) ? 1 : 0);
    },
    thrust() {
      return hasAny(THRUST);
    },
    brake() {
      return hasAny(BRAKE);
    },
    interactHeld() {
      return hasAny(INTERACT);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
