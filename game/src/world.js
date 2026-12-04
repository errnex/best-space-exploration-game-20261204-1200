// The Kestrel Reach itself: starfield, nebulae, salvage nodes and the anomaly.
// buildWorld is deterministic for a seed, so ?seed=N replays the same system.

import { PLANETS, SITES, WORLD, SALVAGE_NODES } from './config.js';
import { makeRng, range } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);

  // Three parallax star layers: depth, count, size, brightness.
  const starLayers = [
    { depth: 0.25, stars: makeStars(rng, 170, 0.6, 1.4, 0.35) },
    { depth: 0.55, stars: makeStars(rng, 130, 1.0, 2.0, 0.6) },
    { depth: 1.0, stars: makeStars(rng, 90, 1.4, 2.8, 1.0) },
  ];

  // Soft nebula clouds, fixed in world space, drawn far behind everything.
  const nebulae = [];
  const nebulaPalette = [
    ['#3b2a7a', '#7a3b8f'], ['#0e4d5e', '#1d7f8f'], ['#6e1f3d', '#a33b5e'],
    ['#1d3a6e', '#2a5fa3'], ['#4d2a6e', '#7a4d9e'],
  ];
  for (let i = 0; i < 9; i++) {
    const c = nebulaPalette[i % nebulaPalette.length];
    nebulae.push({
      x: range(rng, -3200, 3200), y: range(rng, -2300, 2300),
      r: range(rng, 500, 1100), c1: c[0], c2: c[1], a: range(rng, 0.10, 0.20),
    });
  }

  // Drifting salvage shards: small, bright, worth flying to.
  const nodes = [];
  for (let i = 0; i < SALVAGE_NODES; i++) {
    let x = range(rng, -3000, 3000);
    let y = range(rng, -2100, 2100);
    // Keep the home base clear so the opening view stays clean.
    if (Math.hypot(x, y) < 320) { x += 700; y += 500; }
    nodes.push({
      x, y, vx: range(rng, -6, 6), vy: range(rng, -6, 6),
      value: 10 + Math.floor(rng() * 25), phase: rng() * Math.PI * 2,
      hue: rng() < 0.5 ? '#ffd479' : '#7fe3ff', taken: false,
    });
  }

  // The Belt anomaly: a pulsing wreck worth charting.
  const anomaly = { x: -900, y: 350, pulse: 0 };

  // Per-planet surface detail, seeded once so craters and bands never move.
  const planets = PLANETS.map((p) => {
    const detail = [];
    const n = p.kind === 'gas' ? 9 : 14;
    for (let i = 0; i < n; i++) {
      detail.push({
        a: rng() * Math.PI * 2, d: Math.sqrt(rng()) * 0.82,
        r: range(rng, 0.05, 0.16), shade: rng() < 0.6 ? 'dark' : 'light',
        band: p.kind === 'gas' ? range(rng, -0.9, 0.9) : 0,
      });
    }
    return { ...p, detail, scanned: false };
  });

  return {
    seed, rng, starLayers, nebulae, nodes, anomaly,
    planets, sites: SITES.map((s) => ({ ...s })),
    bounds: WORLD,
  };
}

function makeStars(rng, count, minR, maxR, maxA) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: range(rng, -3400, 3400), y: range(rng, -2400, 2400),
      r: range(rng, minR, maxR), a: range(rng, 0.25, maxA),
      tw: range(rng, 0.5, 2.2), ph: rng() * Math.PI * 2,
      warm: rng() < 0.22,
    });
  }
  return stars;
}
