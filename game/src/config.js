// Vela Drift — every tuning number, colour and piece of fiction in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The Kestrel Reach is 7,000 world units across; the star sits at its centre. */
export const SYSTEM_RADIUS = 3500;

export const SHIP = {
  turn: 3.6,
  thrust: 300,
  brake: 3.2,
  drag: 0.22,
  maxSpeed: 360,
  radius: 13,
};

export const FUEL = {
  max: 100,
  thrustDrain: 5,
  scanDrain: 1.5,
  rescueSeconds: 8,
  rescueCost: 50,
  rescueFuel: 50,
};

export const HULL = { max: 100 };

export const SCAN = { range: 170, rate: 14, reward: 25 };

export const SALVAGE = { range: 120, seconds: 2.5, reward: 60 };

export const ANOMALY = { range: 150, seconds: 5, reward: 100 };

export const DOCK = { range: 90, maxSpeed: 80, repair: 30 };

/** Seven worlds, nearest the star first. Orbit and radius are world units. */
export const WORLDS = [
  { id: 'cinder', name: 'Cinder', kind: 'Scorched rock', orbit: 520, radius: 34, day: '#ff9a3c', night: '#2a1210', land: '#7a3b1e', bands: 0, blotches: 7 },
  { id: 'veyla', name: 'Veyla', kind: 'Dune world', orbit: 900, radius: 46, day: '#f2c14e', night: '#241a08', land: '#a97e2c', bands: 2, blotches: 9 },
  { id: 'mirell', name: 'Mirell', kind: 'Ocean world', orbit: 1280, radius: 52, day: '#4fc3f7', night: '#06121f', land: '#1d6f5c', bands: 0, blotches: 6 },
  { id: 'halcyon', name: 'Halcyon', kind: 'Garden world', orbit: 1650, radius: 58, day: '#7ee2a0', night: '#0a1f14', land: '#2f7d4f', bands: 0, blotches: 8 },
  { id: 'rook', name: 'Rook', kind: 'Ringed giant', orbit: 2150, radius: 112, day: '#f7d774', night: '#241a05', land: '#c98f3d', bands: 5, blotches: 10, rings: true },
  { id: 'sable', name: 'Sable', kind: 'Ice world', orbit: 2700, radius: 44, day: '#cfe8ff', night: '#0d1622', land: '#8fb4d6', bands: 1, blotches: 7 },
  { id: 'wraith', name: 'Wraith', kind: 'Frozen dwarf', orbit: 3300, radius: 26, day: '#c9b8ff', night: '#120e22', land: '#6f5da8', bands: 0, blotches: 5 },
];

export const STATIONS = [
  { id: 'harbor', name: 'Harbor Light', orbit: 1860, angle: 0.6, radius: 26 },
  { id: 'wayfarer', name: 'Wayfarer Rest', orbit: 2920, angle: 3.8, radius: 26 },
];

export const WRECKS = [
  { id: 'folly', name: "Kestrel's Folly", orbit: 1080, angle: 2.4, radius: 18 },
  { id: 'silence', name: 'The Long Silence', orbit: 1980, angle: 5.1, radius: 18 },
  { id: 'courier', name: 'Courier Nine', orbit: 3050, angle: 1.2, radius: 18 },
];

export const ANOMALY_DEF = { name: 'The Hollow Signal', orbit: 2450, angle: 4.4, radius: 22 };

/** The asteroid belt sits between Rook and Sable. */
export const BELT = { inner: 2350, outer: 2570, count: 90 };

/** The twelve missions. Survey seven worlds, dock twice, salvage twice, chart the
 *  anomaly, and bank enough credits to fund the survey. */
export const MISSIONS = [
  { id: 'survey-cinder', label: 'Survey Cinder' },
  { id: 'survey-veyla', label: 'Survey Veyla' },
  { id: 'survey-mirell', label: 'Survey Mirell' },
  { id: 'survey-halcyon', label: 'Survey Halcyon' },
  { id: 'survey-rook', label: 'Survey Rook' },
  { id: 'survey-sable', label: 'Survey Sable' },
  { id: 'survey-wraith', label: 'Survey Wraith' },
  { id: 'dock-harbor', label: 'Dock at Harbor Light' },
  { id: 'dock-wayfarer', label: 'Dock at Wayfarer Rest' },
  { id: 'salvage-two', label: 'Salvage two wrecks' },
  { id: 'chart-anomaly', label: 'Chart the Hollow Signal' },
  { id: 'bank-credits', label: 'Bank 600 credits' },
];

export const PALETTE = {
  backdrop: '#05070f',
  panel: 'rgba(8, 14, 28, 0.78)',
  panelEdge: 'rgba(126, 180, 255, 0.35)',
  text: '#e8f0ff',
  muted: '#93a5c4',
  dim: '#5d6f8f',
  gold: '#f2c94c',
  green: '#7ee2a0',
  red: '#ff6b5e',
  cyan: '#4fc3f7',
  magenta: '#e08cff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey percentage is kept between visits (this browser only). */
export const BEST_KEY = 'vela-drift.best-survey';
