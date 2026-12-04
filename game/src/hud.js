// The HUD: mission card, resource figures, discovery log, minimap, fuel and
// speed. Drawn on the same canvas so every screenshot carries the whole game
// at a glance.

import { COLORS, VIEW_W, VIEW_H, MISSIONS } from './config.js';
import { worldToScreen } from './render.js';

const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export function drawHud(ctx, state, cam, time) {
  paintTopBar(ctx, state);
  paintMissionCard(ctx, state);
  paintMinimap(ctx, state, cam);
  paintGauges(ctx, state);
  paintLog(ctx, state);
  paintPrompt(ctx, state);
  paintBanner(ctx, state, time);
  if (state.showMap) paintSystemMap(ctx, state);
  if (state.won) paintEndCard(ctx, state, true);
  if (state.adrift) paintEndCard(ctx, state, false);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function paintTopBar(ctx, state) {
  panel(ctx, 0, 0, VIEW_W, 44);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('VELA DRIFT', 16, 28);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('KESTREL REACH SURVEY', 150, 28);

  const stat = (label, value, x) => {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(label, x - 8, 18);
    ctx.fillStyle = COLORS.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(value, x - 8, 36);
  };
  stat('SALVAGE', `${state.credits} cr`, 560);
  stat('SURVEY DATA', `${state.data}`, 720);
  stat('WORLDS', `${state.scannedCount}/7`, 860);
  stat('TIME', fmtTime(state.time), 990);
  ctx.fillStyle = state.missionsDone === 12 ? COLORS.green : COLORS.gold;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${state.missionsDone}/12 MISSIONS`, VIEW_W - 16, 28);
}

function paintMissionCard(ctx, state) {
  const x = 16, y = 60, w = 252;
  const h = 34 + MISSIONS.length * 21 + 10;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('MISSION CARD', x + 12, y + 22);
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = 'right';
  ctx.fillText(`${state.missionsDone}/12`, x + w - 12, y + 22);
  MISSIONS.forEach((m, i) => {
    const done = state.missionProgress[m.id] >= m.target;
    const yy = y + 44 + i * 21;
    ctx.fillStyle = done ? COLORS.green : COLORS.text;
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(done ? '✓' : '·', x + 12, yy);
    ctx.fillStyle = done ? COLORS.textDim : COLORS.text;
    ctx.fillText(m.label, x + 30, yy);
    if (!done && m.target > 1) {
      ctx.fillStyle = COLORS.textDim;
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.min(state.missionProgress[m.id], m.target)}/${m.target}`, x + w - 12, yy);
    }
  });
}

function paintMinimap(ctx, state, cam) {
  const x = VIEW_W - 216, y = 60, w = 200, h = 150;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SYSTEM MAP', x + 10, y + 18);
  const mapX = (wx) => x + 10 + ((wx + 3200) / 6400) * (w - 20);
  const mapY = (wy) => y + 26 + ((wy + 2300) / 4600) * (h - 36);
  for (const p of state.world.planets) {
    ctx.fillStyle = p.scanned ? COLORS.green : p.surface;
    ctx.beginPath();
    ctx.arc(mapX(p.x), mapY(p.y), p.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(mapX(-900), mapY(350), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(mapX(0) - 2, mapY(0) - 2, 4, 4);
  // Ship marker + view frame.
  const sx = mapX(state.ship.x), sy = mapY(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 5);
  ctx.lineTo(sx + 4, sy + 4);
  ctx.lineTo(sx - 4, sy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,239,255,0.35)';
  ctx.strokeRect(sx - 14, sy - 8, 28, 16);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('M — FULL MAP', x + 10, y + h - 8);
}

function gaugeBar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  if (valueText) {
    ctx.fillStyle = COLORS.text;
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w, y - 4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(220,239,255,0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function paintGauges(ctx, state) {
  const x = VIEW_W - 216, y = 222, w = 200, h = 92;
  panel(ctx, x, y, w, h);
  gaugeBar(ctx, x + 12, y + 26, w - 24, 12, state.ship.fuel / 100, '#ffb347', 'FUEL',
    `${Math.round(state.ship.fuel)}%`);
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  gaugeBar(ctx, x + 12, y + 56, w - 24, 12, Math.min(1, speed / 520), '#7fe3ff', 'SPEED',
    `${Math.round(speed)} u/s`);
  ctx.fillStyle = state.ship.fuel < 20 ? COLORS.red : COLORS.textDim;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(state.ship.fuel < 20 ? 'LOW FUEL — DOCK AT RELAY K-7' : 'SSV HALCYON · SURVEY SKIFF', x + 12, y + 84);
}

function paintLog(ctx, state) {
  const x = 16, y = VIEW_H - 148, w = 430, h = 132;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  const entries = state.log.slice(-5);
  entries.forEach((e, i) => {
    const yy = y + 42 + i * 20;
    ctx.fillStyle = COLORS.gold;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(e.t, x + 12, yy);
    ctx.fillStyle = e.hot ? COLORS.green : COLORS.text;
    ctx.fillText(e.msg, x + 62, yy);
  });
  if (entries.length === 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('No discoveries yet — fly to a world and press E to scan.', x + 12, y + 42);
  }
}

function paintPrompt(ctx, state) {
  const p = state.prompt;
  if (!p || state.showMap) return;
  ctx.font = `bold 14px ${FONT}`;
  const w = ctx.measureText(p).width + 32;
  const x = (VIEW_W - w) / 2, y = VIEW_H - 46;
  panel(ctx, x, y, w, 30);
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'center';
  ctx.fillText(p, VIEW_W / 2, y + 20);
}

function paintBanner(ctx, state, time) {
  if (!state.banner || time > state.banner.until) return;
  const a = Math.min(1, (state.banner.until - time) * 2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `bold 30px ${FONT}`;
  const w = ctx.measureText(state.banner.text).width + 60;
  const x = (VIEW_W - w) / 2, y = 150;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.82)';
  ctx.fillRect(x, y, w, 52);
  ctx.strokeStyle = state.banner.good ? COLORS.green : COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 0.5, y + 0.5, w, 52);
  ctx.fillStyle = state.banner.good ? COLORS.green : COLORS.gold;
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.text, VIEW_W / 2, y + 35);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  if (state.banner.sub) ctx.fillText(state.banner.sub, VIEW_W / 2, y + 74);
  ctx.restore();
}

function paintSystemMap(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.accent;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL REACH — SYSTEM MAP', VIEW_W / 2, 70);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('7 worlds · 2 sites · fly anywhere — fuel is the only limit (M to close)', VIEW_W / 2, 94);
  const mx = (wx) => 140 + ((wx + 3200) / 6400) * (VIEW_W - 280);
  const my = (wy) => 130 + ((wy + 2300) / 4600) * (VIEW_H - 260);
  // Route lines from Relay to every world.
  ctx.strokeStyle = 'rgba(127, 227, 255, 0.25)';
  ctx.setLineDash([5, 7]);
  for (const p of state.world.planets) {
    ctx.beginPath();
    ctx.moveTo(mx(0), my(0));
    ctx.lineTo(mx(p.x), my(p.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const p of state.world.planets) {
    ctx.fillStyle = p.surface;
    ctx.beginPath();
    ctx.arc(mx(p.x), my(p.y), 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.scanned ? COLORS.green : COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(p.name, mx(p.x), my(p.y) - 28);
    ctx.fillStyle = p.scanned ? COLORS.green : COLORS.textDim;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(p.scanned ? `SURVEYED · +${p.yield} ${p.resource}` : `${p.blurb}`, mx(p.x), my(p.y) + 36);
  }
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(mx(0) - 4, my(0) - 4, 8, 8);
  ctx.fillStyle = COLORS.text;
  ctx.fillText('RELAY K-7', mx(0), my(0) - 16);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(mx(-900), my(350), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText('SHATTERED BELT', mx(-900), my(350) - 16);
  const sx = mx(state.ship.x), sy = my(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 8);
  ctx.lineTo(sx + 6, sy + 6);
  ctx.lineTo(sx - 6, sy + 6);
  ctx.closePath();
  ctx.fill();
}

function paintEndCard(ctx, state, won) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560, h = 300, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? COLORS.green : COLORS.red;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'ADRIFT IN THE REACH', VIEW_W / 2, y + 56);
  ctx.fillStyle = COLORS.text;
  ctx.font = `14px ${FONT}`;
  ctx.fillText(
    won ? 'All 12 missions done. The Kestrel Reach is charted — every world, every site.'
        : 'Fuel tanks dry. A rescue tug is on its way from Relay K-7 — mind the gauge next time.',
    VIEW_W / 2, y + 92);
  const rows = [
    ['SALVAGE EARNED', `${state.credits} cr`],
    ['SURVEY DATA', `${state.data}`],
    ['WORLDS SURVEYED', `${state.scannedCount} / 7`],
    ['MISSIONS', `${state.missionsDone} / 12`],
    ['MISSION TIME', fmtTime(state.time)],
  ];
  rows.forEach((r, i) => {
    const yy = y + 132 + i * 28;
    ctx.fillStyle = COLORS.textDim;
    ctx.textAlign = 'left';
    ctx.fillText(r[0], x + 60, yy);
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'right';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(r[1], x + w - 60, yy);
    ctx.font = `14px ${FONT}`;
  });
  ctx.fillStyle = COLORS.gold;
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press R to fly again', VIEW_W / 2, y + h - 24);
}

export function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export { worldToScreen };
