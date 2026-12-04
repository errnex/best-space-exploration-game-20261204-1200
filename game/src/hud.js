// The heads-up display, drawn in the fixed 1280x720 logical space on top of
// the world: a resource bar across the top, the twelve-mission list down the
// left, a live minimap up the right, fuel and speed gauges at the bottom
// left, the discovery log at the bottom right, and a prompt bar telling the
// player what to do next. Everything is on screen at once.
import { FUEL, HULL, PALETTE, FONT, VIEW } from './config.js';

const TWO_PI = Math.PI * 2;
const SYSTEM_SPAN = 7000;

function panel(context, x, y, w, h) {
  context.fillStyle = PALETTE.panel;
  context.fillRect(x, y, w, h);
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function bar(context, x, y, w, h, frac, color, back) {
  context.fillStyle = back;
  context.fillRect(x, y, w, h);
  context.fillStyle = color;
  context.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

export function createHud() {
  const fonts = new Map();

  function text(context, value, x, y, size, color, align, weight = 600) {
    const key = `${weight}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawTopBar(context, state) {
    const y = 0;
    const h = 46;
    context.fillStyle = 'rgba(6, 10, 20, 0.85)';
    context.fillRect(0, y, VIEW.width, h);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, y + h - 1, VIEW.width, 1);
    text(context, 'VELA DRIFT', 18, 30, 19, PALETTE.text, 'left', 800);
    text(context, 'KESTREL REACH', 138, 30, 12, PALETTE.dim, 'left', 700);
    let x = 330;
    text(context, `CR ${state.credits}`, x, 30, 17, PALETTE.gold, 'left', 800);
    x += 118;
    text(context, `SURVEY ${Math.floor(state.totalSurvey)}%`, x, 30, 17, PALETTE.cyan, 'left', 800);
    x += 138;
    text(context, 'FUEL', x, 30, 12, PALETTE.muted, 'left', 700);
    bar(context, x + 44, 17, 90, 13, state.fuel / FUEL.max, state.fuel < 20 ? PALETTE.red : PALETTE.gold, 'rgba(255,255,255,0.12)');
    text(context, `${Math.floor(state.fuel)}`, x + 142, 30, 14, PALETTE.text, 'left', 700);
    x += 192;
    text(context, 'HULL', x, 30, 12, PALETTE.muted, 'left', 700);
    bar(context, x + 44, 17, 90, 13, state.hull / HULL.max, state.hull < 30 ? PALETTE.red : PALETTE.green, 'rgba(255,255,255,0.12)');
    text(context, `${Math.floor(state.hull)}`, x + 142, 30, 14, PALETTE.text, 'left', 700);
    x += 192;
    const total = Math.floor(state.time);
    const clock = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    text(context, `T+ ${clock}`, x, 30, 16, PALETTE.text, 'left', 700);
    const done = state.missions.filter((m) => m.done).length;
    text(context, `MISSIONS ${done}/12`, VIEW.width - 18, 30, 16, done === 12 ? PALETTE.green : PALETTE.text, 'right', 800);
  }

  function drawMissionList(context, state) {
    const x = 16;
    const y = 58;
    const w = 252;
    const h = 34 + state.missions.length * 21;
    panel(context, x, y, w, h);
    text(context, 'MISSIONS — 12 TO COMPLETE', x + 12, y + 22, 12, PALETTE.muted, 'left', 700);
    for (let i = 0; i < state.missions.length; i += 1) {
      const m = state.missions[i];
      const rowY = y + 46 + i * 21;
      text(context, m.done ? '✓' : '○', x + 14, rowY, 14, m.done ? PALETTE.green : PALETTE.dim, 'left', 700);
      let label = m.label;
      if (m.id === 'salvage-two' && !m.done) label += `  (${state.salvagedCount}/2)`;
      if (m.id === 'bank-credits' && !m.done) label += `  (${Math.min(state.credits, 600)}/600)`;
      text(context, label, x + 34, rowY, 13, m.done ? PALETTE.dim : PALETTE.text, 'left', 600);
    }
  }

  function drawMinimap(context, state, ship) {
    const x = VIEW.width - 176;
    const y = 58;
    const w = 160;
    const h = 160;
    panel(context, x, y, w, h);
    text(context, 'SYSTEM MAP  (M)', x + 10, y + 18, 11, PALETTE.muted, 'left', 700);
    const cx = x + w / 2;
    const cy = y + 14 + (h - 14) / 2;
    const scale = (w - 28) / SYSTEM_SPAN;
    const plot = (wx, wy) => [cx + wx * scale, cy + wy * scale];
    context.strokeStyle = 'rgba(140, 170, 220, 0.18)';
    context.lineWidth = 1;
    for (const p of state.planets) {
      context.beginPath();
      context.arc(cx, cy, p.def.orbit * scale, 0, TWO_PI);
      context.stroke();
    }
    let px;
    let py;
    [px, py] = plot(0, 0);
    context.fillStyle = '#ffd97a';
    context.beginPath();
    context.arc(px, py, 4, 0, TWO_PI);
    context.fill();
    for (const p of state.planets) {
      [px, py] = plot(p.x, p.y);
      context.fillStyle = p.def.day;
      context.beginPath();
      context.arc(px, py, p.done ? 3.5 : 2.5, 0, TWO_PI);
      context.fill();
    }
    for (const s of state.stations) {
      [px, py] = plot(s.x, s.y);
      context.fillStyle = '#e8f0ff';
      context.fillRect(px - 2.5, py - 2.5, 5, 5);
    }
    for (const wr of state.wrecks) {
      if (wr.salvaged) continue;
      [px, py] = plot(wr.x, wr.y);
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.moveTo(px, py - 3.5);
      context.lineTo(px + 3.5, py + 3);
      context.lineTo(px - 3.5, py + 3);
      context.closePath();
      context.fill();
    }
    if (!state.anomaly.charted) {
      [px, py] = plot(state.anomaly.x, state.anomaly.y);
      context.fillStyle = PALETTE.magenta;
      context.beginPath();
      context.moveTo(px, py - 4);
      context.lineTo(px + 4, py);
      context.lineTo(px, py + 4);
      context.lineTo(px - 4, py);
      context.closePath();
      context.fill();
    }
    [px, py] = plot(ship.x, ship.y);
    context.save();
    context.translate(px, py);
    context.rotate(ship.angle);
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.moveTo(6, 0);
    context.lineTo(-4, -4);
    context.lineTo(-4, 4);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawGauges(context, state, ship) {
    const x = 16;
    const y = VIEW.height - 108;
    const w = 250;
    const h = 92;
    panel(context, x, y, w, h);
    text(context, 'SKIFF VELA', x + 12, y + 21, 12, PALETTE.muted, 'left', 700);
    const speed = Math.hypot(ship.vx, ship.vy);
    text(context, 'FUEL', x + 12, y + 44, 12, PALETTE.muted, 'left', 700);
    bar(context, x + 62, y + 33, 130, 12, state.fuel / FUEL.max, state.fuel < 20 ? PALETTE.red : PALETTE.gold, 'rgba(255,255,255,0.12)');
    text(context, `${Math.floor(state.fuel)} / 100`, x + 200, y + 44, 12, PALETTE.text, 'left', 700);
    text(context, 'SPEED', x + 12, y + 66, 12, PALETTE.muted, 'left', 700);
    bar(context, x + 62, y + 55, 130, 12, speed / 360, PALETTE.cyan, 'rgba(255,255,255,0.12)');
    text(context, `${Math.floor(speed)}`, x + 200, y + 66, 12, PALETTE.text, 'left', 700);
    if (state.fuel <= 0) {
      const left = Math.max(0, Math.ceil(8 - state.rescueTimer));
      text(context, `OUT OF FUEL — RESCUE TUG IN ${left}s`, x + 12, y + 86, 12, PALETTE.red, 'left', 800);
    } else if (state.fuel < 20) {
      text(context, 'FUEL LOW — DOCK AT A STATION', x + 12, y + 86, 12, PALETTE.red, 'left', 800);
    } else {
      text(context, 'THRUST W · BRAKE S · SCAN E', x + 12, y + 86, 11, PALETTE.dim, 'left', 600);
    }
  }

  function drawLog(context, state) {
    const w = 372;
    const x = VIEW.width - w - 16;
    const y = VIEW.height - 124;
    const h = 108;
    panel(context, x, y, w, h);
    text(context, 'DISCOVERY LOG', x + 12, y + 21, 12, PALETTE.muted, 'left', 700);
    const lines = state.log.slice(-4);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      text(context, line.at, x + 12, y + 44 + i * 19, 12, PALETTE.dim, 'left', 600);
      text(context, line.text, x + 56, y + 44 + i * 19, 12, i === lines.length - 1 ? PALETTE.text : PALETTE.muted, 'left', 600);
    }
  }

  function drawPrompt(context, state, ship, screen) {
    if (screen !== 'play') return;
    const near = state.planets
      .map((p) => ({ p, gap: Math.hypot(ship.x - p.x, ship.y - p.y) - p.def.radius }))
      .sort((a, b) => a.gap - b.gap)[0];
    const nearStation = state.stations
      .map((s) => ({ s, gap: Math.hypot(ship.x - s.x, ship.y - s.y) - s.def.radius }))
      .sort((a, b) => a.gap - b.gap)[0];
    const nearWreck = state.wrecks
      .filter((w) => !w.salvaged)
      .map((w) => ({ w, gap: Math.hypot(ship.x - w.x, ship.y - w.y) - w.def.radius }))
      .sort((a, b) => a.gap - b.gap)[0];
    const anomalyGap = Math.hypot(ship.x - state.anomaly.x, ship.y - state.anomaly.y) - state.anomaly.def.radius;

    let prompt = 'W A S D fly · E scan / salvage · M system map · P pause';
    if (state.beam.active && state.beam.kind === 'scan' && near && !near.p.done) {
      prompt = `Scanning ${near.p.def.name} — ${Math.floor(near.p.survey)}%  (hold E)`;
    } else if (state.beam.active && state.beam.kind === 'salvage') {
      prompt = 'Salvaging wreck… hold E';
    } else if (state.beam.active && state.beam.kind === 'anomaly') {
      prompt = 'Charting the Hollow Signal… hold E';
    } else if (near && near.gap <= 170 && !near.p.done) {
      prompt = `Hold E to scan ${near.p.def.name}  (${Math.floor(near.p.survey)}% surveyed)`;
    } else if (nearWreck && nearWreck.gap <= 120) {
      prompt = `Hold E to salvage ${nearWreck.w.def.name}  (+60 cr)`;
    } else if (!state.anomaly.charted && anomalyGap <= 150) {
      prompt = 'Hold E to chart the Hollow Signal  (+100 cr)';
    } else if (nearStation && nearStation.gap <= 90) {
      const speed = Math.hypot(ship.vx, ship.vy);
      prompt = speed <= 80
        ? `Docked at ${nearStation.s.def.name} — tanks full`
        : `Slow below 80 to dock at ${nearStation.s.def.name} (S to brake)`;
    } else if (near && near.p.done) {
      prompt = `${near.p.def.name} surveyed. Pick a new world on the map (M).`;
    }
    const width = Math.min(760, 40 + prompt.length * 8.4);
    const x = (VIEW.width - width) / 2;
    const y = VIEW.height - 40;
    context.fillStyle = 'rgba(6, 10, 20, 0.8)';
    context.fillRect(x, y, width, 28);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width - 1, 27);
    text(context, prompt, VIEW.width / 2, y + 19, 14, PALETTE.text, 'center', 600);
  }

  function drawMapBanner(context) {
    const width = 560;
    const x = (VIEW.width - width) / 2;
    const y = 58;
    context.fillStyle = 'rgba(6, 10, 20, 0.85)';
    context.fillRect(x, y, width, 34);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width - 1, 33);
    text(context, 'SYSTEM MAP — THE WHOLE KESTREL REACH  (M to return to the skiff)', VIEW.width / 2, y + 22, 13, PALETTE.text, 'center', 700);
  }

  /** Draw every HUD element for a play frame. */
  function draw(context, state, ship, screen, mapMode) {
    if (screen === 'title' || screen === 'complete') return;
    drawTopBar(context, state);
    if (mapMode) {
      drawMapBanner(context);
      return;
    }
    drawMissionList(context, state);
    drawMinimap(context, state, ship);
    drawGauges(context, state, ship);
    drawLog(context, state);
    drawPrompt(context, state, ship, screen);
  }

  return { draw };
}
