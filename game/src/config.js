// Vela Drift — tuning and the Kestrel Reach system.
// Distances are world units; one unit is about a metre of space.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const COLORS = {
  spaceTop: '#04050d',
  spaceMid: '#0a0e24',
  spaceBot: '#101a33',
  panel: 'rgba(6, 12, 26, 0.78)',
  panelEdge: 'rgba(120, 200, 255, 0.35)',
  accent: '#7fe3ff',
  accentDim: '#4aa8c8',
  gold: '#ffd479',
  green: '#8dff9e',
  red: '#ff7d6b',
  text: '#dcefff',
  textDim: '#8fb0c9',
};

// The light source: every planet is shaded from this direction.
export const SUN = { x: -2600, y: -1900 };

function world(id, name, kind, x, y, r, surface, dark, glow, blurb, resource, yieldAmt, rings) {
  return {
    id, name, kind, x, y, r,
    surface, dark, glow, blurb, resource, yield: yieldAmt,
    rings: Boolean(rings),
  };
}

// The seven worlds of the Reach, in survey order.
export const PLANETS = [
  world('theros', 'THEROS', 'lava', -1500, -900, 150,
    '#c1440e', '#5e1d05', '#ff7a2a',
    'basalt plains, helium-3 vents', 'HELIUM-3', 140),
  world('mirell', 'MIRELL', 'ocean', 1250, -1150, 170,
    '#1d7fb8', '#0a3550', '#5fc4ff',
    'planet-wide ocean, kelp reefs', 'KELP BIOMASS', 110),
  world('karst', 'KARST', 'desert', 2100, 350, 130,
    '#d9a441', '#7a4d12', '#ffcf6e',
    'dune seas, buried ruins', 'RELIC ALLOY', 180),
  world('vey', 'VEY', 'ice', -400, 1250, 120,
    '#bfe6f2', '#4d7d94', '#cfeeff',
    'glacier fields, cryo vents', 'CRYO ICE', 90),
  world('ostrum', 'OSTRUM', 'gas', 2650, -1750, 260,
    '#d8b06a', '#7a5a28', '#ffe1a1',
    'storm bands, ring shepherds', 'HYDROGEN', 160, true),
  world('pell', 'PELL', 'jungle', -2350, 900, 105,
    '#3fae5a', '#14532a', '#9dffb0',
    'canopy continents, spore seas', 'SPORE SAMPLES', 200),
  world('hald', 'HALD', 'rock', 700, 1750, 95,
    '#9a8f88', '#453c38', '#d8c9c0',
    'cratered highlands, iron veins', 'IRON ORE', 80),
];

// The two sites worth reaching besides the worlds.
export const SITES = [
  {
    id: 'relay', name: 'RELAY K-7', kind: 'station', x: 0, y: 0, r: 60,
    blurb: 'home base — refuel and repair here',
  },
  {
    id: 'belt', name: 'SHATTERED BELT', kind: 'belt', x: -900, y: 350, r: 320,
    blurb: 'asteroid field — rich salvage, rough flying',
  },
];

// Playable bounds, centred on Relay K-7.
export const WORLD = { w: 6400, h: 4600, cx: 0, cy: 0 };

// 12 missions: one survey per world, plus five career goals.
export const MISSIONS = [
  { id: 'scan-theros', label: 'Survey THEROS', target: 1 },
  { id: 'scan-mirell', label: 'Survey MIRELL', target: 1 },
  { id: 'scan-karst', label: 'Survey KARST', target: 1 },
  { id: 'scan-vey', label: 'Survey VEY', target: 1 },
  { id: 'scan-ostrum', label: 'Survey OSTRUM', target: 1 },
  { id: 'scan-pell', label: 'Survey PELL', target: 1 },
  { id: 'scan-hald', label: 'Survey HALD', target: 1 },
  { id: 'salvage-300', label: 'Collect 300 salvage', target: 300 },
  { id: 'salvage-800', label: 'Collect 800 salvage', target: 800 },
  { id: 'scan-belt', label: 'Chart the SHATTERED BELT', target: 1 },
  { id: 'dock-relay', label: 'Dock at RELAY K-7', target: 1 },
  { id: 'data-500', label: 'Bank 500 survey data', target: 500 },
];

export const SHIP_TUNING = {
  thrust: 420,        // acceleration in units / s^2
  boostMult: 2.1,     // Space boost multiplier
  drag: 0.35,         // velocity damping per second
  maxSpeed: 520,
  turnRate: 3.4,      // radians per second toward the mouse aim
  fuelMax: 100,
  fuelBurn: 1.6,      // per second at full thrust
  fuelBoostBurn: 4.5,
  scanRange: 340,     // from a planet's edge
  scanTime: 1.4,      // seconds to finish a scan
  pickupRange: 46,
  dockRange: 130,
};

// Drifting resource shards scattered through the Reach.
export const SALVAGE_NODES = 26;
