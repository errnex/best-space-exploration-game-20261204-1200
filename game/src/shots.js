// The four deterministic screenshot scenes behind ?shot=cover|scan|map|belt.
// Each one stages a state a real game can reach — a title screen over the
// system, a mid-scan moment, the full system map, and the belt with its
// anomaly — from the same seeded system, so the same seed always gives the
// same frame.
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function planetById(system, id) {
  return system.state.planets.find((p) => p.def.id === id);
}

function seedLog(system, entries) {
  // The log keeps its own clock: stage the entries at plausible mission times.
  for (const [time, text] of entries) {
    system.state.time = time;
    system.pushLog(text);
  }
}

/**
 * Set `app` to the named scene. `app` is the live game object from main.js:
 * its system, ship, screen setter, map setter and camera snap.
 */
export function stageShot(name, app) {
  const system = app.system;
  const ship = app.ship;
  system.reset();
  const halcyon = planetById(system, 'halcyon');
  const mirell = planetById(system, 'mirell');

  if (name === 'scan') {
    // Mid-survey of the ocean world: beam on, ring two-thirds full, the HUD
    // showing real progress, credits and a log that reads like a played game.
    app.setScreen(SCREEN_PLAY);
    mirell.survey = 62;
    ship.reset(mirell.x - 150, mirell.y - 90, 0.5);
    system.state.credits = 240;
    system.state.fuel = 68;
    system.state.time = 312;
    system.state.missions.find((m) => m.id === 'survey-cinder').done = true;
    system.state.missions.find((m) => m.id === 'survey-veyla').done = true;
    system.state.missions.find((m) => m.id === 'dock-harbor').done = true;
    planetById(system, 'cinder').survey = 100;
    planetById(system, 'cinder').done = true;
    planetById(system, 'veyla').survey = 100;
    planetById(system, 'veyla').done = true;
    system.state.stations[0].visited = true;
    system.state.beam = { active: true, kind: 'scan', x: mirell.x, y: mirell.y, progress: 0.62 };
    system.state.totalSurvey = 37;
    seedLog(system, [
      [96, 'Surveyed Cinder — 100%. +25 cr.'],
      [158, 'Docked at Harbor Light. Tanks full, hull patched.'],
      [241, 'Surveyed Veyla — 100%. +25 cr.'],
      [312, 'Scanning Mirell — hold steady, Vela.'],
    ]);
    system.state.time = 312;
    app.snapCamera();
    return { screen: SCREEN_PLAY };
  }

  if (name === 'map') {
    // The full system map: every orbit, world, station, wreck and the anomaly
    // labelled, the skiff's trail home from Halcyon.
    app.setScreen(SCREEN_PLAY);
    app.setMapMode(true);
    ship.reset(halcyon.x + 200, halcyon.y + 120, -0.9);
    system.state.credits = 385;
    system.state.fuel = 81;
    system.state.time = 540;
    system.state.missions.find((m) => m.id === 'survey-cinder').done = true;
    system.state.missions.find((m) => m.id === 'survey-veyla').done = true;
    system.state.missions.find((m) => m.id === 'survey-mirell').done = true;
    planetById(system, 'cinder').survey = 100;
    planetById(system, 'cinder').done = true;
    planetById(system, 'veyla').survey = 100;
    planetById(system, 'veyla').done = true;
    planetById(system, 'mirell').survey = 100;
    planetById(system, 'mirell').done = true;
    system.state.totalSurvey = 43;
    seedLog(system, [
      [120, 'Surveyed Cinder — 100%. +25 cr.'],
      [260, 'Surveyed Veyla — 100%. +25 cr.'],
      [480, 'Surveyed Mirell — 100%. +25 cr.'],
      [540, 'Opening the system map. Rook next.'],
    ]);
    system.state.time = 540;
    app.snapCamera();
    return { screen: SCREEN_PLAY };
  }

  if (name === 'belt') {
    // Deep in the belt: the skiff charting the Hollow Signal among the rocks,
    // the ringed giant looming behind, hull freshly scarred.
    app.setScreen(SCREEN_PLAY);
    const a = system.state.anomaly;
    ship.reset(a.x - 130, a.y + 70, 0.35);
    system.state.credits = 410;
    system.state.fuel = 54;
    system.state.hull = 71;
    system.state.time = 812;
    for (const id of ['survey-cinder', 'survey-veyla', 'survey-mirell', 'survey-halcyon', 'survey-rook']) {
      system.state.missions.find((m) => m.id === id).done = true;
    }
    for (const p of system.state.planets) {
      if (['cinder', 'veyla', 'mirell', 'halcyon', 'rook'].includes(p.def.id)) {
        p.survey = 100;
        p.done = true;
      }
    }
    system.state.missions.find((m) => m.id === 'dock-harbor').done = true;
    system.state.missions.find((m) => m.id === 'salvage-two').done = true;
    system.state.salvagedCount = 2;
    system.state.wrecks[0].salvaged = true;
    system.state.wrecks[1].salvaged = true;
    system.state.beam = { active: true, kind: 'anomaly', x: a.x, y: a.y, progress: 0.62 };
    system.state.totalSurvey = 71;
    seedLog(system, [
      [402, 'Salvaged The Long Silence. +60 cr.'],
      [611, 'Hull strike in the belt. -9 hull.'],
      [745, 'Surveyed Rook — 100%. +25 cr.'],
      [812, 'Charting the Hollow Signal… hold steady.'],
    ]);
    system.state.time = 812;
    app.snapCamera();
    return { screen: SCREEN_PLAY };
  }

  // Cover: the title screen over the garden world, the ringed giant and the
  // star all in frame, the skiff drifting home low-right of the panel.
  app.setScreen(SCREEN_TITLE);
  app.setMapMode(false);
  ship.reset(halcyon.x - 80, halcyon.y + 40, -0.5);
  app.snapCamera();
  return { screen: SCREEN_TITLE };
}
