// The look: a deep-space vista with parallax stars, nebula light, a bright
// sun, shaded planets with real surface detail, and a ship you can recognise
// at a glance. Everything is drawn in world space through the camera; the
// HUD lives in hud.js.

import { COLORS, SUN, VIEW_W, VIEW_H } from './config.js';

export function makeCamera() {
  return { x: 0, y: 0, zoom: 1, shake: 0 };
}

export function updateCamera(cam, ship, dt) {
  // Ease the camera onto the ship; a little shake on boost sells the speed.
  const k = 1 - Math.exp(-4 * dt);
  cam.x += (ship.x - cam.x) * k;
  cam.y += (ship.y - cam.y) * k;
  cam.shake = Math.max(0, cam.shake - dt * 3);
}

export function worldToScreen(cam, x, y) {
  const s = cam.zoom;
  const jx = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 6 : 0;
  const jy = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 6 : 0;
  return {
    x: VIEW_W / 2 + (x - cam.x) * s + jx,
    y: VIEW_H / 2 + (y - cam.y) * s + jy,
  };
}

export function renderSpace(ctx, world, cam, ship, time) {
  paintBackdrop(ctx);
  paintNebulae(ctx, world, cam);
  paintStars(ctx, world, cam, time);
  paintSun(ctx, cam, time);
  for (const p of world.planets) paintPlanet(ctx, cam, p, time);
  paintBelt(ctx, world, cam, time);
  paintStation(ctx, world, cam, time);
  paintNodes(ctx, world, cam, time);
  paintTrail(ctx, cam, ship);
  paintShip(ctx, cam, ship, time);
}

function paintBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.spaceTop);
  g.addColorStop(0.55, COLORS.spaceMid);
  g.addColorStop(1, COLORS.spaceBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function paintNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const p = worldToScreen(cam, n.x, n.y);
    const r = n.r * cam.zoom * 0.55;
    if (p.x < -r || p.x > VIEW_W + r || p.y < -r || p.y > VIEW_H + r) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, withAlpha(n.c1, n.a));
    g.addColorStop(0.6, withAlpha(n.c2, n.a * 0.55));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintStars(ctx, world, cam, time) {
  for (const layer of world.starLayers) {
    for (const s of layer.stars) {
      // Parallax: far layers move with the camera only a little.
      const px = VIEW_W / 2 + (s.x - cam.x * layer.depth) * 0.12;
      const py = VIEW_H / 2 + (s.y - cam.y * layer.depth) * 0.12;
      if (px < -4 || px > VIEW_W + 4 || py < -4 || py > VIEW_H + 4) continue;
      const tw = 0.75 + 0.25 * Math.sin(time * s.tw + s.ph);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = s.warm ? '#ffe6c4' : '#cfe8ff';
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
      // The brightest stars get a cross flare.
      if (s.r > 2.2) {
        ctx.globalAlpha = s.a * tw * 0.5;
        ctx.fillRect(px - s.r * 4, py - 0.5, s.r * 8, 1);
        ctx.fillRect(px - 0.5, py - s.r * 4, 1, s.r * 8);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function paintSun(ctx, cam, time) {
  const p = worldToScreen(cam, SUN.x, SUN.y);
  const r = 420 * cam.zoom;
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, 'rgba(255, 240, 200, 0.85)');
  g.addColorStop(0.12, 'rgba(255, 200, 110, 0.35)');
  g.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6da';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
  ctx.fill();
}

function paintPlanet(ctx, cam, p, time) {
  const pos = worldToScreen(cam, p.x, p.y);
  const r = Math.max(2, p.r * cam.zoom);
  if (pos.x < -r - 80 || pos.x > VIEW_W + r + 80) return;
  if (pos.y < -r - 80 || pos.y > VIEW_H + r + 80) return;

  // Atmosphere halo.
  const halo = ctx.createRadialGradient(pos.x, pos.y, r * 0.85, pos.x, pos.y, r * 1.5);
  halo.addColorStop(0, withAlpha(p.glow, 0.28));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Rings first (behind the sphere), for the gas giant.
  if (p.rings) paintRings(ctx, pos, r);

  // Sphere: light falls from the sun's direction.
  const sunDir = Math.atan2(SUN.y - p.y, SUN.x - p.x);
  const lx = pos.x + Math.cos(sunDir) * r * 0.45;
  const ly = pos.y + Math.sin(sunDir) * r * 0.45;
  const sphere = ctx.createRadialGradient(lx, ly, r * 0.1, pos.x, pos.y, r * 1.05);
  sphere.addColorStop(0, lighten(p.surface, 0.55));
  sphere.addColorStop(0.45, p.surface);
  sphere.addColorStop(0.8, p.dark);
  sphere.addColorStop(1, '#05070f');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface detail, clipped to the disc: bands on gas giants, craters elsewhere.
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.clip();
  paintSurfaceDetail(ctx, pos, r, p, time);
  // Night side: a soft terminator shadow opposite the sun.
  const sh = ctx.createRadialGradient(
    pos.x - Math.cos(sunDir) * r * 0.7, pos.y - Math.sin(sunDir) * r * 0.7, r * 0.2,
    pos.x - Math.cos(sunDir) * r * 0.4, pos.y - Math.sin(sunDir) * r * 0.4, r * 1.2);
  sh.addColorStop(0, 'rgba(2,4,12,0.55)');
  sh.addColorStop(1, 'rgba(2,4,12,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(pos.x - r, pos.y - r, r * 2, r * 2);
  ctx.restore();

  // Rim light on the sun side.
  ctx.strokeStyle = withAlpha(p.glow, 0.5);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, sunDir - 1.1, sunDir + 1.1);
  ctx.stroke();

  paintPlanetLabel(ctx, pos, r, p, sunDir);
}

function paintRings(ctx, pos, r) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(-0.38);
  ctx.scale(1, 0.30);
  const rg = ctx.createRadialGradient(0, 0, r * 1.15, 0, 0, r * 2.05);
  rg.addColorStop(0, 'rgba(255, 220, 150, 0.05)');
  rg.addColorStop(0.45, 'rgba(255, 220, 150, 0.55)');
  rg.addColorStop(0.75, 'rgba(200, 160, 90, 0.35)');
  rg.addColorStop(1, 'rgba(255, 220, 150, 0.05)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.05, 0, Math.PI * 2);
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.restore();
}

function paintSurfaceDetail(ctx, pos, r, p, time) {
  for (const d of p.detail) {
    if (p.kind === 'gas') {
      ctx.fillStyle = d.shade === 'dark' ? 'rgba(90,55,20,0.28)' : 'rgba(255,235,190,0.22)';
      ctx.fillRect(pos.x - r, pos.y + d.band * r - r * 0.09, r * 2, r * 0.18);
    } else {
      const dx = pos.x + Math.cos(d.a) * d.d * r;
      const dy = pos.y + Math.sin(d.a) * d.d * r;
      ctx.fillStyle = d.shade === 'dark' ? 'rgba(0,0,0,0.30)' : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(1.5, d.r * r), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Cloud wisps on ocean and jungle worlds.
  if (p.kind === 'ocean' || p.kind === 'jungle') {
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    for (let i = 0; i < 4; i++) {
      const cy = pos.y - r * 0.6 + i * r * 0.42 + Math.sin(time * 0.2 + i) * 3;
      ctx.beginPath();
      ctx.ellipse(pos.x + Math.sin(i * 2.1) * r * 0.3, cy, r * 0.55, r * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintPlanetLabel(ctx, pos, r, p, sunDir) {
  // Name + range, always legible: flip below the planet when it nears the top bar.
  const above = pos.y - r - 26 >= 48;
  const nameY = above ? pos.y - r - 10 : pos.y + r + 18;
  const tickY = above ? pos.y - r - 26 : pos.y + r + 34;
  ctx.textAlign = 'center';
  if (p.scanned) {
    ctx.fillStyle = COLORS.green;
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText('SURVEYED', pos.x, tickY);
  }
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.fillText(p.name, pos.x, nameY);
}

function paintBelt(ctx, world, cam, time) {
  const belt = world.sites.find((s) => s.id === 'belt');
  const pos = worldToScreen(cam, belt.x, belt.y);
  const r = belt.r * cam.zoom;
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 190, 220, 0.24)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 9]);
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Tumbling rocks inside the belt ring.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + time * 0.02 * (i % 2 === 0 ? 1 : -1);
    const rr = r * (0.55 + ((i * 37) % 40) / 100);
    const x = pos.x + Math.cos(a) * rr;
    const y = pos.y + Math.sin(a) * rr * 0.72;
    ctx.fillStyle = i % 3 === 0 ? '#8a7f78' : '#5d564f';
    ctx.beginPath();
    ctx.arc(x, y, 2 + ((i * 13) % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The pulsing anomaly wreck.
  const ap = worldToScreen(cam, world.anomaly.x, world.anomaly.y);
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  ctx.fillStyle = `rgba(255, 212, 121, ${0.35 + pulse * 0.4})`;
  ctx.beginPath();
  ctx.arc(ap.x, ap.y, 7 + pulse * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 212, 121, 0.7)';
  ctx.beginPath();
  ctx.arc(ap.x, ap.y, 14 + pulse * 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ANOMALY', ap.x, ap.y - 26);
}

function paintStation(ctx, world, cam, time) {
  const st = world.sites.find((s) => s.id === 'relay');
  const pos = worldToScreen(cam, st.x, st.y);
  const r = Math.max(4, st.r * cam.zoom * 0.6);
  // Docking ring.
  ctx.strokeStyle = 'rgba(127, 227, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r + 26, time * 0.15, time * 0.15 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Hub + spokes + solar wings.
  ctx.fillStyle = '#23344f';
  ctx.strokeStyle = '#7fe3ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(pos.x + Math.cos(a) * r * 0.4, pos.y + Math.sin(a) * r * 0.4);
    ctx.lineTo(pos.x + Math.cos(a) * r, pos.y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#2c4a72';
  ctx.fillRect(pos.x - r * 1.5, pos.y - 4, r * 3, 8);
  // Blinking beacon.
  const blink = Math.sin(time * 3) > 0;
  ctx.fillStyle = blink ? '#ff5d47' : '#7a2a20';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - r * 0.55, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RELAY K-7', pos.x, pos.y - r - 34);
}

function paintNodes(ctx, world, cam, time) {
  for (const n of world.nodes) {
    if (n.taken) continue;
    const p = worldToScreen(cam, n.x, n.y);
    if (p.x < -20 || p.x > VIEW_W + 20 || p.y < -20 || p.y > VIEW_H + 20) continue;
    const bob = Math.sin(time * 2 + n.phase) * 2;
    const s = 7 + Math.sin(time * 3 + n.phase) * 1.5;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(time * 0.8 + n.phase);
    ctx.fillStyle = n.hue;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintTrail(ctx, cam, ship) {
  for (const p of ship.trail) {
    const s = worldToScreen(cam, p.x, p.y);
    const a = (p.life / p.max) * 0.55;
    ctx.fillStyle = `rgba(255, 170, 80, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.5 * (p.life / p.max) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function paintShip(ctx, cam, ship, time) {
  const pos = worldToScreen(cam, ship.x, ship.y);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(ship.angle);
  // Engine flame: flickers with thrust, stretches on boost.
  if (ship.flame > 0.05) {
    const fl = (26 + Math.random() * 14) * ship.flame * (ship.boosting ? 1.7 : 1);
    const fg = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
    fg.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    fg.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a long survey skiff with swept wings.
  ctx.fillStyle = '#c8d6e2';
  ctx.strokeStyle = '#5d7d99';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(6, -7);
  ctx.lineTo(-12, -16);
  ctx.lineTo(-20, -16);
  ctx.lineTo(-14, -6);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-14, 6);
  ctx.lineTo(-20, 16);
  ctx.lineTo(-12, 16);
  ctx.lineTo(6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Canopy glow.
  ctx.fillStyle = '#8fe8ff';
  ctx.beginPath();
  ctx.ellipse(10, 0, 7, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Survey dish on the spine.
  ctx.strokeStyle = '#9fb8cc';
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.lineTo(-6, -13);
  ctx.stroke();
  ctx.fillStyle = '#ffd479';
  ctx.beginPath();
  ctx.arc(-6, -14, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft ship glow so it reads against dark space.
  const g = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 46);
  g.addColorStop(0, 'rgba(127, 227, 255, 0.10)');
  g.addColorStop(1, 'rgba(127, 227, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 46, 0, Math.PI * 2);
  ctx.fill();
}

export function drawScanBeam(ctx, cam, ship, target, progress) {
  const a = worldToScreen(cam, ship.x, ship.y);
  const b = worldToScreen(cam, target.x, target.y);
  ctx.save();
  ctx.strokeStyle = `rgba(141, 255, 158, ${0.35 + progress * 0.5})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Sweeping scan ring around the target.
  const r = target.r * cam.zoom * (1.15 - progress * 0.15);
  ctx.strokeStyle = `rgba(141, 255, 158, ${0.5 + progress * 0.5})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.green;
  ctx.font = 'bold 13px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${target.name} ${Math.round(progress * 100)}%`, b.x, b.y + r + 24);
  ctx.restore();
}

function withAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function lighten(hex, amt) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (v) => Math.min(255, Math.round(v + (255 - v) * amt));
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}
