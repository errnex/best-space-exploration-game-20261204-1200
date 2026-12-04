// Vela Drift — configuration: the Kestrel Reach system, its worlds, missions and tuning.
// All numbers are game units unless noted. One world unit is roughly one metre of space.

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

export const SUN = { x: -2600, y: -1900 }; // light source: shades every planet from here

// The seven worlds of the Kestrel Reach, plus the two sites worth reaching.
export const PLANETS = [
  {
    id: 'theros', name: 'THEROS', kind: 'lava', x: -1500, y: -900, r: 150,
    surface: '#c1440e', dark: '#5e1d05', glow: '#ff7a2a',
    blurb: 'basalt plains, helium-3 vents', resource: 'HELIUM-3', yield: 140,
  },
  {
    id: 'mirell', name: 'MIRELL', kind: 'ocean', x: 1250, y: -1150, r: 170,
    surface: '#1d7fb8', dark: '#0a3550', glow: '#5fc4ff',
    blurb: 'planet-wide ocean, kelp reefs', resource: 'KELP BIOMASS', yield: 110,
  },
  {
    id: 'karst', name: 'KARST', kind: 'desert', x: 2100, y: 350, r: 130,
    surface: '#d9a441', dark: '#7a4d12', glow: '#ffcf6e',
    blurb: 'dune seas, buried ruins', resource: 'RELIC ALLOY', yield: 180,
  },
  {
    id: 'vey', name: 'VEY', kind: 'ice', x: -400, y: 1250, r: 120,
    surface: '#bfe6f2', dark: '#4d7d94', glow: '#cfeeff',
    blurb: 'glacier fields, cryo vents', resource: 'CRYO ICE', yield: 90,
  },
  {
    id: 'ostrum', name: 'OSTRUM', kind: 'gas', x: 2650, y: -1750, r: 260,
    surface: '#d8b06a', dark: '#7a5a28', glow: '#ffe1a1',
    blurb: 'storm bands, ring shepherds', resource: 'HYDROGEN', yield: 160,
    rings: true,
  },
  {
    id: 'pell', name: 'PELL', kind: 'jungle', x: -2350, y: 900, r: 105,
    surface: '#3fae5a', dark: '#14532a', glow: '#9dffb0',
    blurb: 'canopy continents, spore seas', resource: 'SPORE SAMPLES', yield: 200,
  },
  {
    id: 'hald', name: 'HALD', kind: 'rock', x: 700, y: 1750, r: 95,
    surface: '#9a8f88', dark: '#453c38', glow: '#d8c9c0',
    blurb: 'cratered highlands, iron veins', resource: 'IRON ORE', yield: 80,
  },
];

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

export const WORLD = { w: 6400, h: 4600, cx: 0, cy: 0 }; // playable bounds, centred on Relay K-7

// Missions: 7 world surveys + 5 career goals = 12. id, label, target count.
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
  thrust: 420,       // acceleration, units / s^2
  boostMult: 2.1,    // Space boost multiplier
  drag: 0.35,        // velocity damping per second
  maxSpeed: 520,
  turnRate: 3.4,     // radians per second toward mouse aim
  fuelMax: 100,
  fuelBurn: 1.6,     // per second at full thrust
  fuelBoostBurn: 4.5,
  scanRange: 340,    // from planet edge
  scanTime: 1.4,     // seconds to complete a scan
  pickupRange: 46,
  dockRange: 130,
};

export const SALVAGE_NODES = 26; // drifting resource shards scattered through the Reach
export const START_CREDITS = 0;
export const START_DATA = 0;
