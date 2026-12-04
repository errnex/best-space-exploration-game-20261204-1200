// The Kestrel Reach itself: starfield, nebulae, salvage shards, the anomaly.
// buildWorld is deterministic for a seed, so ?seed=N replays the same system.

import { PLANETS, SITES, WORLD, SALVAGE_NODES } from './config.js';
import { makeRng, rangeBetween } from './random.js';

const NEBULA_PAIRS = [
  ['#3b2a7a', '#7a3b8f'], ['#0e4d5e', '#1d7f8f'], ['#6e1f3d', '#a33b5e'],
  ['#1d3a6e', '#2a5fa3'], ['#4d2a6e', '#7a4d9e'],
];

export function buildWorld(seed) {
  const rng = makeRng(seed);

  // Three parallax star layers: depth, star count, size range, brightness.
  const starLayers = [
    { depth: 0.25, stars: scatterStars(rng, 170, 0.6, 1.4, 0.35) },
    { depth: 0.55, stars: scatterStars(rng, 130, 1.0, 2.0, 0.6) },
    { depth: 1.0, stars: scatterStars(rng, 90, 1.4, 2.8, 1.0) },
  ];

  // Soft nebula clouds, fixed in world space, drawn far behind everything.
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    const pair = NEBULA_PAIRS[i % NEBULA_PAIRS.length];
    nebulae.push({
      x: rangeBetween(rng, -3200, 3200), y: rangeBetween(rng, -2300, 2300),
      r: rangeBetween(rng, 500, 1100),
      c1: pair[0], c2: pair[1], a: rangeBetween(rng, 0.10, 0.20),
    });
  }

  // Drifting salvage shards: small, bright, worth flying to.
  const nodes = [];
  for (let i = 0; i < SALVAGE_NODES; i++) {
    let x = rangeBetween(rng, -3000, 3000);
    let y = rangeBetween(rng, -2100, 2100);
    // Keep the home base clear so the opening view stays clean.
    if (Math.hypot(x, y) < 320) { x += 700; y += 500; }
    nodes.push({
      x, y,
      vx: rangeBetween(rng, -6, 6), vy: rangeBetween(rng, -6, 6),
      value: 10 + Math.floor(rng() * 25),
      phase: rng() * Math.PI * 2,
      hue: rng() < 0.5 ? '#ffd479' : '#7fe3ff',
      taken: false,
    });
  }

  // The Belt anomaly: a pulsing wreck worth charting.
  const anomaly = { x: -900, y: 350, pulse: 0 };

  // Per-planet surface detail, seeded once so craters and bands never move.
  const planets = PLANETS.map((p) => {
    const detail = [];
    const count = p.kind === 'gas' ? 9 : 14;
    for (let i = 0; i < count; i++) {
      detail.push({
        a: rng() * Math.PI * 2,
        d: Math.sqrt(rng()) * 0.82,
        r: rangeBetween(rng, 0.05, 0.16),
        shade: rng() < 0.6 ? 'dark' : 'light',
        band: p.kind === 'gas' ? rangeBetween(rng, -0.9, 0.9) : 0,
      });
    }
    return { ...p, detail, scanned: false };
  });

  return {
    seed, rng, starLayers, nebulae, nodes, anomaly,
    planets,
    sites: SITES.map((s) => ({ ...s })),
    bounds: WORLD,
  };
}

function scatterStars(rng, count, minR, maxR, maxA) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rangeBetween(rng, -3400, 3400),
      y: rangeBetween(rng, -2400, 2400),
      r: rangeBetween(rng, minR, maxR),
      a: rangeBetween(rng, 0.25, maxA),
      tw: rangeBetween(rng, 0.5, 2.2),
      ph: rng() * Math.PI * 2,
      warm: rng() < 0.22,
    });
  }
  return stars;
}
