// Drawing only: the system's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. The scene is a
// cinematic pseudo-3D view: a parallax starfield over a painted nebula, the
// star Kestrel glowing at the centre, and each world drawn as a shaded sphere
// with a day side, a night side and a rim of light, Rook wearing its rings.
// The HUD lives in hud.js; this file paints the world, the ship and the
// title, pause and complete panels.
import { PALETTE, FONT, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_COMPLETE = 'complete';

const TWO_PI = Math.PI * 2;
const STAR_X = 0;
const STAR_Y = 0;

/** Nebula cloud colours, painted once into an offscreen canvas at boot. */
const NEBULA_CLOUDS = [
  { x: 0.16, y: 0.24, r: 0.42, color: 'rgba(88, 44, 160, 0.34)' },
  { x: 0.84, y: 0.18, r: 0.36, color: 'rgba(16, 110, 140, 0.30)' },
  { x: 0.72, y: 0.82, r: 0.44, color: 'rgba(150, 52, 110, 0.26)' },
  { x: 0.24, y: 0.78, r: 0.34, color: 'rgba(28, 92, 120, 0.28)' },
  { x: 0.5, y: 0.5, r: 0.55, color: 'rgba(60, 40, 130, 0.16)' },
];

function paintNebula(canvas, rng) {
  const c = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const base = c.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#070a18');
  base.addColorStop(0.55, '#05070f');
  base.addColorStop(1, '#0a0716');
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (const cloud of NEBULA_CLOUDS) {
    const g = c.createRadialGradient(cloud.x * w, cloud.y * h, 0, cloud.x * w, cloud.y * h, cloud.r * w);
    g.addColorStop(0, cloud.color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  // Dust lanes: faint dark streaks across the clouds.
  c.globalAlpha = 0.12;
  for (let i = 0; i < 7; i += 1) {
    const y = rng.range(0, h);
    const grad = c.createLinearGradient(0, y - 26, 0, y + 26);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, '#000');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(0, y - 26, w, 52);
  }
  c.globalAlpha = 1;
}

function makeStarLayer(rng, count, sizeMin, sizeMax) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng.range(0, 2560),
      y: rng.range(0, 1440),
      r: rng.range(sizeMin, sizeMax),
      twinkle: rng.range(0, TWO_PI),
      warm: rng.next() > 0.72,
    });
  }
  return stars;
}

export function createRenderer(canvas, rng) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const nebula = document.createElement('canvas');
  nebula.width = VIEW.width;
  nebula.height = VIEW.height;
  paintNebula(nebula, rng);
  const layers = [
    { parallax: 0.08, tile: 2560, stars: makeStarLayer(rng, 110, 0.6, 1.1) },
    { parallax: 0.2, tile: 2560, stars: makeStarLayer(rng, 70, 1.0, 1.8) },
    { parallax: 0.45, tile: 2560, stars: makeStarLayer(rng, 34, 1.5, 2.6) },
  ];
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight = 600) {
    const key = `${weight}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function logicalTransform() {
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  function worldTransform(cam, zoom) {
    context.setTransform(
      view.scale * zoom, 0, 0, view.scale * zoom,
      view.x + view.scale * (VIEW.width / 2 - cam.x * zoom),
      view.y + view.scale * (VIEW.height / 2 - cam.y * zoom),
    );
  }

  function drawBackground(cam, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    logicalTransform();
    // The nebula drifts a touch against the camera: a slow parallax wash.
    const ox = -((cam.x * 0.03) % 90);
    const oy = -((cam.y * 0.03) % 90);
    context.drawImage(nebula, ox - 45, oy - 45, VIEW.width + 90, VIEW.height + 90);
    for (const layer of layers) {
      for (const star of layer.stars) {
        const tile = layer.tile;
        let sx = (star.x - cam.x * layer.parallax) % tile;
        if (sx < 0) sx += tile;
        let sy = (star.y - cam.y * layer.parallax) % (tile * 0.5625);
        if (sy < 0) sy += tile * 0.5625;
        sx = (sx / tile) * VIEW.width;
        sy = (sy / (tile * 0.5625)) * VIEW.height;
        const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
        context.globalAlpha = tw;
        context.fillStyle = star.warm ? '#ffe9c4' : '#dfeaff';
        context.beginPath();
        context.arc(sx, sy, star.r, 0, TWO_PI);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function drawStarGlow(time) {
    const pulse = 1 + 0.03 * Math.sin(time * 0.8);
    const glow = context.createRadialGradient(STAR_X, STAR_Y, 0, STAR_X, STAR_Y, 260 * pulse);
    glow.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    glow.addColorStop(0.18, 'rgba(255, 190, 90, 0.5)');
    glow.addColorStop(0.5, 'rgba(255, 130, 50, 0.14)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(STAR_X, STAR_Y, 260 * pulse, 0, TWO_PI);
    context.fill();
    const core = context.createRadialGradient(STAR_X, STAR_Y, 0, STAR_X, STAR_Y, 96);
    core.addColorStop(0, '#fff7dd');
    core.addColorStop(0.55, '#ffd97a');
    core.addColorStop(1, '#ff9a3c');
    context.fillStyle = core;
    context.beginPath();
    context.arc(STAR_X, STAR_Y, 96, 0, TWO_PI);
    context.fill();
  }

  function drawOrbits(system) {
    context.strokeStyle = 'rgba(140, 170, 220, 0.14)';
    context.lineWidth = 1;
    for (const p of system.planets) {
      context.beginPath();
      context.arc(STAR_X, STAR_Y, p.def.orbit, 0, TWO_PI);
      context.stroke();
    }
  }

  function drawRingBack(p) {
    context.save();
    context.translate(p.x, p.y);
    context.rotate(-0.32);
    context.scale(1, 0.3);
    context.strokeStyle = 'rgba(220, 190, 130, 0.5)';
    context.lineWidth = 26;
    context.beginPath();
    context.arc(0, 0, p.def.radius * 1.55, Math.PI, TWO_PI);
    context.stroke();
    context.strokeStyle = 'rgba(240, 220, 170, 0.35)';
    context.lineWidth = 10;
    context.beginPath();
    context.arc(0, 0, p.def.radius * 1.85, Math.PI, TWO_PI);
    context.stroke();
    context.restore();
  }

  function drawRingFront(p) {
    context.save();
    context.translate(p.x, p.y);
    context.rotate(-0.32);
    context.scale(1, 0.3);
    context.strokeStyle = 'rgba(220, 190, 130, 0.55)';
    context.lineWidth = 26;
    context.beginPath();
    context.arc(0, 0, p.def.radius * 1.55, 0, Math.PI);
    context.stroke();
    context.strokeStyle = 'rgba(240, 220, 170, 0.4)';
    context.lineWidth = 10;
    context.beginPath();
    context.arc(0, 0, p.def.radius * 1.85, 0, Math.PI);
    context.stroke();
    context.restore();
  }

  function drawPlanet(p, labels) {
    const r = p.def.radius;
    const toStar = Math.atan2(STAR_Y - p.y, STAR_X - p.x);
    const lx = Math.cos(toStar);
    const ly = Math.sin(toStar);
    if (p.def.rings) drawRingBack(p);

    // Atmosphere halo.
    const halo = context.createRadialGradient(p.x, p.y, r * 0.9, p.x, p.y, r * 1.7);
    halo.addColorStop(0, p.def.day + '2e');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(p.x, p.y, r * 1.7, 0, TWO_PI);
    context.fill();

    // The sphere: light pools on the star side, night swallows the far side.
    const shade = context.createRadialGradient(
      p.x + lx * r * 0.55, p.y + ly * r * 0.55, r * 0.1,
      p.x, p.y, r * 1.12,
    );
    shade.addColorStop(0, p.def.day);
    shade.addColorStop(0.55, p.def.land);
    shade.addColorStop(1, p.def.night);
    context.fillStyle = shade;
    context.beginPath();
    context.arc(p.x, p.y, r, 0, TWO_PI);
    context.fill();

    // Surface detail, clipped to the disc: bands for giants, blotches for the rest.
    context.save();
    context.beginPath();
    context.arc(p.x, p.y, r, 0, TWO_PI);
    context.clip();
    if (p.def.bands > 0) {
      for (let b = 0; b < p.def.bands; b += 1) {
        const y = p.y - r + ((b + 0.5) / p.def.bands) * 2 * r;
        context.fillStyle = b % 2 === 0 ? 'rgba(255, 240, 200, 0.16)' : 'rgba(90, 50, 10, 0.18)';
        context.fillRect(p.x - r, y - r / p.def.bands / 2, r * 2, r / p.def.bands);
      }
    }
    for (const blotch of p.blotches) {
      const bx = p.x + Math.cos(blotch.angle) * blotch.dist * r;
      const by = p.y + Math.sin(blotch.angle) * blotch.dist * r;
      context.fillStyle = blotch.shade > 0.5 ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.22)';
      context.beginPath();
      context.arc(bx, by, blotch.radius * r, 0, TWO_PI);
      context.fill();
    }
    // Night falls over the far side.
    const night = context.createRadialGradient(
      p.x - lx * r * 0.9, p.y - ly * r * 0.9, r * 0.1,
      p.x - lx * r * 0.4, p.y - ly * r * 0.4, r * 1.3,
    );
    night.addColorStop(0, 'rgba(2, 4, 12, 0.72)');
    night.addColorStop(1, 'rgba(2, 4, 12, 0)');
    context.fillStyle = night;
    context.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    context.restore();

    // Rim light on the day edge.
    context.strokeStyle = 'rgba(255, 240, 210, 0.75)';
    context.lineWidth = 2.2;
    context.beginPath();
    context.arc(p.x, p.y, r - 1, toStar - 1.15, toStar + 1.15);
    context.stroke();

    // Survey progress ring while a world is being mapped.
    if (p.survey > 0 && !p.done) {
      context.strokeStyle = PALETTE.cyan;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(p.x, p.y, r + 9, -Math.PI / 2, -Math.PI / 2 + (p.survey / 100) * TWO_PI);
      context.stroke();
    }
    if (p.done) {
      context.strokeStyle = PALETTE.green;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, r + 9, 0, TWO_PI);
      context.stroke();
    }
    if (p.def.rings) drawRingFront(p);
  }

  function drawStation(s, labels) {
    context.save();
    context.translate(s.x, s.y);
    context.rotate(s.spin);
    context.strokeStyle = '#bcd2f5';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, s.def.radius, 0, TWO_PI);
    context.stroke();
    context.strokeStyle = 'rgba(188, 210, 245, 0.6)';
    context.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TWO_PI;
      context.beginPath();
      context.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      context.lineTo(Math.cos(a) * s.def.radius, Math.sin(a) * s.def.radius);
      context.stroke();
    }
    context.fillStyle = '#e8f0ff';
    context.beginPath();
    context.arc(0, 0, 7, 0, TWO_PI);
    context.fill();
    context.restore();
    const blink = 0.5 + 0.5 * Math.sin(s.spin * 4);
    context.fillStyle = `rgba(126, 226, 160, ${0.4 + blink * 0.6})`;
    context.beginPath();
    context.arc(s.x + s.def.radius, s.y, 3, 0, TWO_PI);
    context.fill();
  }

  function drawWreck(w, labels) {
    context.save();
    context.translate(w.x, w.y);
    context.rotate(w.spin);
    context.strokeStyle = w.salvaged ? 'rgba(120, 130, 150, 0.5)' : '#e8a34c';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(-16, -6);
    context.lineTo(4, -12);
    context.lineTo(16, 2);
    context.lineTo(-2, 10);
    context.closePath();
    context.stroke();
    context.beginPath();
    context.moveTo(-20, 12);
    context.lineTo(-6, 16);
    context.lineTo(2, 8);
    context.closePath();
    context.stroke();
    context.restore();
    if (!w.salvaged) {
      const blink = 0.5 + 0.5 * Math.sin(w.spin * 6);
      context.fillStyle = `rgba(232, 163, 76, ${0.4 + blink * 0.6})`;
      context.beginPath();
      context.arc(w.x, w.y - 20, 3, 0, TWO_PI);
      context.fill();
    }
  }

  function drawAnomaly(a, labels) {
    const pulse = 0.5 + 0.5 * Math.sin(a.pulse * 2.2);
    context.save();
    context.translate(a.x, a.y);
    for (let i = 0; i < 3; i += 1) {
      const rr = a.def.radius + 14 + i * 16 + pulse * 10;
      context.strokeStyle = `rgba(224, 140, 255, ${0.5 - i * 0.14})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, rr, 0, TWO_PI);
      context.stroke();
    }
    context.rotate(a.pulse * 0.6);
    context.strokeStyle = a.charted ? PALETTE.green : PALETTE.magenta;
    context.lineWidth = 2.5;
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * TWO_PI;
      context.beginPath();
      context.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
      context.lineTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
      context.stroke();
    }
    context.fillStyle = a.charted ? PALETTE.green : '#f2d8ff';
    context.beginPath();
    context.arc(0, 0, 6, 0, TWO_PI);
    context.fill();
    context.restore();
  }

  function drawAsteroids(asteroids, cam, zoom) {
    const halfW = VIEW.width / 2 / zoom + 60;
    const halfH = VIEW.height / 2 / zoom + 60;
    for (const a of asteroids) {
      if (Math.abs(a.x - cam.x) > halfW || Math.abs(a.y - cam.y) > halfH) continue;
      context.save();
      context.translate(a.x, a.y);
      context.rotate(a.spin);
      const grey = Math.round(90 + a.shade * 90);
      context.fillStyle = `rgb(${grey}, ${grey - 8}, ${grey - 22})`;
      context.beginPath();
      for (let i = 0; i < a.points.length; i += 1) {
        const ang = (i / a.points.length) * TWO_PI;
        const rr = a.radius * a.points[i];
        if (i === 0) context.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else context.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      context.lineWidth = 1.5;
      context.stroke();
      context.restore();
    }
  }

  function drawBeam(state, ship, time) {
    const beam = state.beam;
    if (!beam.active) return;
    const pulse = 0.6 + 0.4 * Math.sin(time * 9);
    const grad = context.createLinearGradient(ship.x, ship.y, beam.x, beam.y);
    grad.addColorStop(0, `rgba(79, 195, 247, ${0.85 * pulse})`);
    grad.addColorStop(1, `rgba(79, 195, 247, ${0.15 * pulse})`);
    context.strokeStyle = grad;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(ship.x, ship.y);
    context.lineTo(beam.x, beam.y);
    context.stroke();
    const ringR = 26 + (1 - beam.progress) * 60 + Math.sin(time * 5) * 4;
    context.strokeStyle = `rgba(79, 195, 247, ${0.7 * pulse})`;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(beam.x, beam.y, ringR, 0, TWO_PI);
    context.stroke();
  }

  function drawShip(ship, time) {
    // Engine trail, fading behind the skiff.
    for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
      const t = ship.trail[i];
      context.fillStyle = `rgba(255, 160, 60, ${t.life * 0.35})`;
      context.beginPath();
      context.arc(t.x, t.y, 2 + t.life * 2, 0, TWO_PI);
      context.fill();
    }
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 15 + 5 * Math.sin(time * 41) + 3 * Math.sin(time * 67);
      const flame = context.createLinearGradient(-12, 0, -12 - flicker, 0);
      flame.addColorStop(0, 'rgba(255, 230, 150, 0.95)');
      flame.addColorStop(0.5, 'rgba(255, 140, 50, 0.7)');
      flame.addColorStop(1, 'rgba(255, 90, 30, 0)');
      context.fillStyle = flame;
      context.beginPath();
      context.moveTo(-12, -5);
      context.lineTo(-12 - flicker, 0);
      context.lineTo(-12, 5);
      context.closePath();
      context.fill();
    }
    const hull = context.createLinearGradient(-16, 0, 20, 0);
    hull.addColorStop(0, '#5a7292');
    hull.addColorStop(0.6, '#c7d6ea');
    hull.addColorStop(1, '#eef4ff');
    context.fillStyle = hull;
    context.beginPath();
    context.moveTo(21, 0);
    context.lineTo(-4, -8);
    context.lineTo(-15, -15);
    context.lineTo(-10, -4);
    context.lineTo(-13, 0);
    context.lineTo(-10, 4);
    context.lineTo(-15, 15);
    context.lineTo(-4, 8);
    context.closePath();
    context.fill();
    context.strokeStyle = '#0b1220';
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = '#7ee2ff';
    context.beginPath();
    context.ellipse(7, 0, 5.5, 3.2, 0, 0, TWO_PI);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(14, -3);
    context.lineTo(-8, -3);
    context.stroke();
    context.restore();
  }

  function drawPanel(title, lines, prompt, dy = 0) {
    const width = 780;
    const lineHeight = 30;
    const height = 150 + lines.length * lineHeight;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2 + dy;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
    text(title, VIEW.width / 2, y + 62, 40, PALETTE.text, 'center', 800);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], VIEW.width / 2, y + 112 + i * lineHeight, 19, PALETTE.muted, 'center', 600);
    }
    text(prompt, VIEW.width / 2, y + height - 30, 20, PALETTE.gold, 'center', 700);
  }

  function drawTitle(state, best) {
    drawPanel(
      'VELA DRIFT',
      [
        'Survey the Kestrel Reach — seven worlds, twelve missions, one skiff.',
        'Fly with W A S D or the arrow keys. Hold E to scan, salvage and chart.',
        'Dock at stations to refuel. Mind the belt: it bites back.',
        best > 0 ? `Best survey so far: ${best}% of the Reach` : 'No survey yet. The Reach is waiting.',
      ],
      'Press Space or click to launch',
      -80,
    );
    text('A COMPLETE SPACE EXPLORATION GAME — PLAYS OFFLINE, NO NETWORK NEEDED', VIEW.width / 2, VIEW.height - 26, 12, PALETTE.dim, 'center', 600);
  }

  function drawComplete(state) {
    const minutes = Math.floor(state.time / 60);
    const seconds = Math.floor(state.time % 60);
    drawPanel(
      'SURVEY COMPLETE',
      [
        `All twelve missions done in ${minutes}:${String(seconds).padStart(2, '0')}.`,
        `${state.credits} credits banked. ${Math.floor(state.totalSurvey)}% of the Reach surveyed.`,
        'The Kestrel Reach is charted — thanks to the skiff Vela.',
        '',
      ],
      'Press Space to fly again',
    );
  }

  function drawWorld(state, ship, cam, zoom, time, labels) {
    worldTransform(cam, zoom);
    drawStarGlow(time);
    drawOrbits(state);
    drawAsteroids(state.asteroids, cam, zoom);
    // World-space labels stay off: at map zoom they would shrink to nothing,
    // and the map draws its own screen-space labels instead (drawMapLabels).
    for (const w of state.wrecks) drawWreck(w, false);
    for (const s of state.stations) drawStation(s, false);
    drawAnomaly(state.anomaly, false);
    for (const p of state.planets) drawPlanet(p, false);
    drawBeam(state, ship, time);
    drawShip(ship, time);
  }

  /** Map labels in screen space, so they stay readable at any map zoom.
   *  A label sits above its world when the world is above the star and below
   *  it otherwise, and a short layout pass nudges apart any two that would
   *  still print over each other. */
  function drawMapLabels(state, cam, zoom) {
    const toScreen = (wx, wy) => [
      VIEW.width / 2 + (wx - cam.x) * zoom,
      VIEW.height / 2 + (wy - cam.y) * zoom,
    ];
    const [kx, ky] = toScreen(STAR_X, STAR_Y);
    const entries = [{ x: kx, nameY: ky + 30, subY: ky + 30, name: 'KESTREL', sub: '', color: 'rgba(255, 220, 160, 0.95)', subColor: PALETTE.muted }];
    const addEntry = (wx, wy, r, name, sub, color, subColor) => {
      const [x, y] = toScreen(wx, wy);
      const below = y > ky;
      const nameY = below ? y + r * zoom + 24 : y - r * zoom - 12;
      const subY = below ? y + r * zoom + 42 : y + r * zoom + 20;
      entries.push({ x, nameY, subY, name, sub, color, subColor });
    };
    for (const p of state.planets) {
      addEntry(p.x, p.y, p.def.radius, p.def.name.toUpperCase(),
        p.done ? 'SURVEYED 100%' : `SURVEY ${Math.floor(p.survey)}% — ${p.def.kind}`,
        'rgba(232, 240, 255, 0.95)', p.done ? PALETTE.green : PALETTE.muted);
    }
    for (const s of state.stations) {
      addEntry(s.x, s.y, s.def.radius, s.def.name.toUpperCase(),
        s.visited ? 'DOCKED BEFORE' : 'DOCK TO REFUEL',
        'rgba(232, 240, 255, 0.95)', PALETTE.muted);
    }
    for (const w of state.wrecks) {
      addEntry(w.x, w.y, w.def.radius, w.def.name.toUpperCase(),
        w.salvaged ? 'SALVAGED' : 'WRECK — SALVAGEABLE',
        'rgba(232, 240, 255, 0.95)', w.salvaged ? PALETTE.green : PALETTE.gold);
    }
    addEntry(state.anomaly.x, state.anomaly.y, state.anomaly.def.radius + 56, state.anomaly.def.name.toUpperCase(),
      state.anomaly.charted ? 'CHARTED' : 'UNRESOLVED SIGNAL',
      'rgba(232, 240, 255, 0.95)', state.anomaly.charted ? PALETTE.green : PALETTE.muted);

    // Measure each label, then lay them out top to bottom, nudging apart any
    // two whose boxes would overlap.
    for (const e of entries) {
      context.font = `700 13px ${FONT}`;
      const nameW = context.measureText(e.name).width;
      context.font = `600 11px ${FONT}`;
      const subW = e.sub ? context.measureText(e.sub).width : 0;
      e.width = Math.max(nameW, subW) + 10;
    }
    entries.sort((a, b) => a.nameY - b.nameY);
    const placed = [];
    for (const e of entries) {
      let shift = 0;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const top = e.nameY - 14 + shift;
        const bottom = (e.sub ? e.subY : e.nameY) + shift;
        const left = e.x - e.width / 2;
        const right = e.x + e.width / 2;
        const hit = placed.some((p) => top < p.bottom + 4 && bottom > p.top - 4 && left < p.right + 6 && right > p.left - 6);
        if (!hit) break;
        shift += 24;
      }
      e.shift = shift;
      placed.push({
        top: e.nameY - 14 + shift,
        bottom: (e.sub ? e.subY : e.nameY) + shift,
        left: e.x - e.width / 2,
        right: e.x + e.width / 2,
      });
    }
    for (const e of entries) {
      text(e.name, e.x, e.nameY + e.shift, 13, e.color, 'center', 700);
      if (e.sub) text(e.sub, e.x, e.subY + e.shift, 11, e.subColor, 'center', 600);
    }
  }

  /** Paint one frame: background, world, then the screen's panel on top. */
  function draw(state, ship, screen, cam, zoom, time, best, labels) {
    drawBackground(cam, time);
    if (screen === SCREEN_TITLE) {
      drawWorld(state, ship, cam, zoom, time, false);
      logicalTransform();
      drawTitle(state, best);
      return;
    }
    drawWorld(state, ship, cam, zoom, time, labels);
    logicalTransform();
    if (labels) drawMapLabels(state, cam, zoom);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The Reach will wait for you.'], 'Press P or Space to resume');
    } else if (screen === SCREEN_COMPLETE) {
      drawComplete(state);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
