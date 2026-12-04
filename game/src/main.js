// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and survey complete, with the system map as an overlay.
//
// ?seed=N fixes the star system. ?shot=cover|scan|map|belt (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRng } from './random.js';
import { createSystem, EV_ANOMALY, EV_COMPLETE, EV_DOCK, EV_HIT, EV_MISSION, EV_RESCUE, EV_SALVAGE, EV_SCAN_DONE, EV_WRECKED } from './system.js';
import { createShip } from './ship.js';
import { ACTION_CONFIRM, ACTION_MAP, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_COMPLETE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createHud } from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** Map zoom: the whole 7,000-unit system inside the 720-tall view. */
const MAP_ZOOM = 0.095;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRng(seed);
const system = createSystem(rng);
const ship = createShip();
const renderer = createRenderer(canvas, createRng(seed ^ 0x51ab));
const hud = createHud();
const audio = createAudio();

let screen = SCREEN_TITLE;
let mapMode = false;
let best = readBest();
const cam = { x: 0, y: 0, zoom: 1 };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best survey then lasts this visit only.
  }
}

// Screen readers (and anyone watching the page's text) hear the screen changes and each discovery.
function announce(message) {
  status.textContent = message;
}

function focusPoint() {
  if (screen === SCREEN_TITLE) {
    const halcyon = system.state.planets.find((p) => p.def.id === 'halcyon');
    // Halcyon sits low-right of the lifted title panel, never behind it.
    return { x: halcyon ? halcyon.x - 370 : 0, y: halcyon ? halcyon.y - 220 : 0 };
  }
  if (mapMode) return { x: 0, y: 0 };
  return { x: ship.ship.x, y: ship.ship.y };
}

function snapCamera() {
  const focus = focusPoint();
  cam.x = focus.x;
  cam.y = focus.y;
  cam.zoom = mapMode ? MAP_ZOOM : 1;
}

function setScreen(next) {
  screen = next;
}

function setMapMode(next) {
  mapMode = next;
  snapCamera();
}

function startGame() {
  system.reset();
  const harbor = system.state.stations[0];
  ship.reset(harbor.x + 130, harbor.y + 70, -0.5);
  mapMode = false;
  screen = SCREEN_PLAY;
  snapCamera();
  audio.unlock();
  audio.click();
  announce('Playing. Survey the seven worlds of the Kestrel Reach.');
}

function endGame() {
  screen = SCREEN_COMPLETE;
  const survey = Math.floor(system.state.totalSurvey);
  if (survey > best) {
    best = survey;
    saveBest(best);
  }
  audio.chime();
  announce(`Survey complete. ${system.state.credits} credits, ${survey} percent of the Reach surveyed.`);
}

function reactToEvents(events) {
  if (events & EV_SCAN_DONE) {
    audio.chime();
    announce(`World surveyed. ${system.missionsDone()} of 12 missions done.`);
  }
  if (events & EV_SALVAGE) {
    audio.thud();
    announce('Wreck salvaged.');
  }
  if (events & EV_ANOMALY) {
    audio.chime();
    announce('The Hollow Signal is charted.');
  }
  if (events & EV_DOCK) {
    audio.thud();
    announce('Docked. Tanks full, hull patched.');
  }
  if (events & EV_HIT) audio.thud();
  if (events & EV_RESCUE) {
    audio.thud();
    announce('Rescue tug towed the skiff to the nearest station.');
  }
  if (events & EV_WRECKED) {
    audio.thud();
    announce('Hull lost. Rebuilt at the nearest station.');
  }
  if (events & EV_MISSION) {
    announce(`Mission done. ${system.missionsDone()} of 12.`);
  }
  if (events & EV_COMPLETE) endGame();
}

function runShot(name) {
  const app = { system, ship, setScreen, setMapMode, snapCamera };
  const staged = stageShot(name, app);
  snapCamera();
  const ctx = canvas.getContext('2d');
  let painted = 0;
  function paint() {
    renderer.draw(system.state, ship.ship, staged.screen, cam, cam.zoom, 2.4, best, mapMode);
    hud.draw(ctx, system.state, ship.ship, staged.screen, mapMode);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  // A belt-and-braces flag: the shot is staged and painted synchronously above
  // in spirit, so a slow frame never leaves the screenshot hanging.
  setTimeout(() => {
    window.__shotReady = true;
  }, 1500);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_COMPLETE) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        audio.setThrust(false);
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_MAP && screen === SCREEN_PLAY) {
      mapMode = !mapMode;
      snapCamera();
      audio.click();
      announce(mapMode ? 'System map.' : 'Back to the skiff.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      system.update(STEP, ship.ship, false, 0);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    ship.step(STEP, input.steer(), input.thrust(), input.brake(), system.state.fuel);
    const events = system.update(STEP, ship.ship, input.interactHeld(), ship.speed());
    audio.setThrust(ship.ship.thrusting);
    if (system.state.beam.active && system.state.beam.kind === 'scan') audio.scanPing(system.state.time);
    reactToEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // The camera eases after the skiff; the map snaps to the star.
    const focus = focusPoint();
    const targetZoom = mapMode ? MAP_ZOOM : 1;
    cam.x += (focus.x - cam.x) * 0.08;
    cam.y += (focus.y - cam.y) * 0.08;
    cam.zoom += (targetZoom - cam.zoom) * 0.1;
    const ctx = canvas.getContext('2d');
    renderer.draw(system.state, ship.ship, screen, cam, cam.zoom, now / 1000, best, mapMode);
    hud.draw(ctx, system.state, ship.ship, screen, mapMode);
  }

  // Leaving the tab pauses a running game rather than letting the skiff drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Paused.');
    }
  });

  // The skiff starts parked beside Harbor Light, ready to launch.
  const harbor = system.state.stations[0];
  ship.reset(harbor.x + 130, harbor.y + 70, -0.5);
  snapCamera();
  announce('Vela Drift. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

// A read-only handle for headless playtests: screen, resources and position.
window.__vela = () => ({
  screen,
  fuel: Math.round(system.state.fuel),
  hull: Math.round(system.state.hull),
  credits: system.state.credits,
  survey: Math.floor(system.state.totalSurvey),
  missions: system.missionsDone(),
  x: Math.round(ship.ship.x),
  y: Math.round(ship.ship.y),
  speed: Math.round(ship.speed()),
});

// Any uncaught error is written into the page title and a hidden node, so a
// headless playtest can see it without a console attached.
window.addEventListener('error', (event) => {
  document.title = `ERR: ${event.message}`;
  const el = document.getElementById('errlog');
  if (el) el.textContent = String(event.message);
});

if (shot) runShot(shot);
else runGame();
