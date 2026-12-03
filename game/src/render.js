// Lantern Row — render.js
// Everything the player sees, drawn on one canvas: the title screen, the
// market plot with its buildable slots, the money/day strip, the visitor
// panel and the profit screen. It reads state and writes pixels only; every
// clickable rectangle it draws is registered in `hotspots` for input.js.

import {
  BUILDINGS,
  BUILDING_KEYS,
  GAME_SUBTITLE,
  GAME_TITLE,
  MAX_LEVEL,
  PLOT_COLS,
  PLOT_ROWS,
  SEASON_DAYS,
  seasonTitle,
  upgradeCost,
  levelPrice,
} from './config.js';
import { dailyWages, plotPrice, seasonProfit } from './state.js';
import { dayProgress } from './economy.js';
import { visitorList } from './customers.js';

export const W = 1280;
export const H = 720;

// Hotspots rebuilt on every draw: { x, y, w, h, action, arg }.
export const hotspots = [];

const SLOT_W = 284;
const SLOT_H = 128;
const SLOT_X0 = 36;
const SLOT_Y0 = 148;
const SLOT_DX = 304;
const SLOT_DY = 138;

export function slotRect(col, row) {
  return { x: SLOT_X0 + col * SLOT_DX, y: SLOT_Y0 + row * SLOT_DY, w: SLOT_W, h: SLOT_H };
}

export function plotScreenPos(state, index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  const r = slotRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h - 6 };
}

function spot(x, y, w, h, action, arg) {
  hotspots.push({ x, y, w, h, action, arg });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function money(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

export function draw(ctx, state) {
  hotspots.length = 0;
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'profit') drawProfit(ctx, state);
  else drawPlay(ctx, state);
}

// ---- title screen ---------------------------------------------------------

function drawTitle(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1035');
  g.addColorStop(0.6, '#3b1f4d');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawLanternRow(ctx, 90, 26);
  drawLanternRow(ctx, 640, 14);
  text(ctx, GAME_TITLE, W / 2, 250, 84, '#ffd166', 'center', '800');
  text(ctx, GAME_SUBTITLE, W / 2, 300, 30, '#f4ead8', 'center');
  text(ctx, 'Build a night market from one empty street.', W / 2, 360, 20, '#d8c9a3', 'center');
  text(ctx, '30 days. Four buildings. One crowded row.', W / 2, 392, 20, '#d8c9a3', 'center');
  roundRect(ctx, W / 2 - 190, 440, 380, 64, 12);
  ctx.fillStyle = '#e2574c';
  ctx.fill();
  spot(W / 2 - 190, 440, 380, 64, 'start');
  text(ctx, 'OPEN THE MARKET  ▶', W / 2, 480, 24, '#fff7e6', 'center', '800');
  text(ctx, 'Click a plot to build  •  1-4 pick a building  •  Space ends the day', W / 2, 560, 17, '#b8a888', 'center');
  text(ctx, 'Enter starts  •  Esc closes a panel', W / 2, 588, 17, '#b8a888', 'center');
}

function drawLanternRow(ctx, y, count) {
  for (let i = 0; i < count; i += 1) {
    const x = 30 + i * 48 + (i % 2) * 12;
    const hue = ['#e2574c', '#f2c14e', '#8e6cc8'][i % 3];
    ctx.strokeStyle = '#5b4a7a';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y - 18);
    ctx.stroke();
    ctx.fillStyle = hue;
    ctx.beginPath();
    ctx.ellipse(x, y, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - 3, y - 14, 6, 8);
  }
}

// ---- play screen ----------------------------------------------------------

function drawPlay(ctx, state) {
  drawSky(ctx, state);
  drawBuildBar(ctx, state);
  drawPlots(ctx, state);
  drawStreet(ctx, state);
  drawHud(ctx, state);
  drawBottomBar(ctx, state);
  if (state.inspected >= 0) drawInspectPanel(ctx, state);
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241a3f');
  g.addColorStop(0.55, '#3a2450');
  g.addColorStop(1, '#1a1226');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 347) % W;
    const y = (i * 173) % 120 + 8;
    ctx.fillRect(x, y, 2, 2);
  }
  // Moon.
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.arc(1150, 70, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a3f';
  ctx.beginPath();
  ctx.arc(1140, 62, 22, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state) {
  // One clear strip holding money, time and stock.
  ctx.fillStyle = 'rgba(12, 8, 24, 0.85)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 56, W, 3);
  text(ctx, '🏮 ' + GAME_TITLE, 16, 36, 22, '#ffd166', 'left', '800');
  text(ctx, money(state.money), 300, 36, 24, state.money < 0 ? '#ff6b5e' : '#7ee081', 'left', '800');
  text(ctx, `Day ${state.day} / ${SEASON_DAYS}`, 520, 36, 20, '#f4ead8');
  // Day progress bar.
  ctx.fillStyle = '#3a2f5a';
  roundRect(ctx, 660, 20, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, 660, 20, 150 * dayProgress(state), 14, 7);
  ctx.fill();
  text(ctx, state.weatherLabel, 830, 36, 17, '#d8c9a3');
  text(ctx, `Staff ${state.staff} · −${money(dailyWages(state))}/day`, 990, 36, 17, '#d8c9a3');
  // End day button.
  roundRect(ctx, 1150, 10, 114, 36, 8);
  ctx.fillStyle = '#e2574c';
  ctx.fill();
  spot(1150, 10, 114, 36, 'end-day');
  text(ctx, 'END DAY ⏎', 1207, 34, 15, '#fff7e6', 'center', '800');
}

function drawBuildBar(ctx, state) {
  ctx.fillStyle = 'rgba(12, 8, 24, 0.6)';
  ctx.fillRect(0, 59, W, 76);
  text(ctx, 'BUILD:', 20, 106, 17, '#b8a888', 'left', '800');
  BUILDING_KEYS.forEach((key, i) => {
    const def = BUILDINGS[key];
    const x = 100 + i * 250;
    const y = 68;
    const selected = state.selected === key;
    roundRect(ctx, x, y, 236, 58, 10);
    ctx.fillStyle = selected ? '#5b3f8c' : '#2c2145';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : '#4a3a6b';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    spot(x, y, 236, 58, 'select', key);
    text(ctx, `${i + 1} · ${def.name}`, x + 12, y + 22, 16, '#f4ead8', 'left', '800');
    const afford = state.money >= def.cost;
    text(ctx, `${money(def.cost)}  ·  ${money(def.price)}/guest`, x + 12, y + 44, 14, afford ? '#7ee081' : '#ff6b5e');
  });
  // Staff hire.
  const hx = 1110;
  roundRect(ctx, hx, 68, 140, 58, 10);
  ctx.fillStyle = '#2c2145';
  ctx.fill();
  ctx.strokeStyle = '#4a3a6b';
  ctx.stroke();
  spot(hx, 68, 140, 58, 'hire');
  text(ctx, '＋ Hawker', hx + 70, 90, 15, '#f4ead8', 'center', '800');
  text(ctx, `${money(60)}/day · faster`, hx + 70, 112, 13, '#d8c9a3', 'center');
}

function drawPlots(ctx, state) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const index = row * PLOT_COLS + col;
      const r = slotRect(col, row);
      const b = state.plots[index];
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      if (b) {
        ctx.fillStyle = '#33254d';
        ctx.fill();
        drawBuilding(ctx, b, r);
      } else {
        ctx.fillStyle = state.selected ? 'rgba(255,209,102,0.16)' : 'rgba(255,255,255,0.06)';
        ctx.fill();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = state.selected ? '#ffd166' : '#6b5a8c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
        text(ctx, state.selected ? `＋ Build ${BUILDINGS[state.selected].short}` : 'Empty plot', r.x + r.w / 2, r.y + r.h / 2 + 5, 16, state.selected ? '#ffd166' : '#8a7aa8', 'center');
        text(ctx, `Plot ${index + 1}`, r.x + r.w / 2, r.y + r.h / 2 + 26, 12, '#6b5a8c', 'center');
      }
      spot(r.x, r.y, r.w, r.h, 'plot', index);
      // Queue dots.
      if (b && b.queue.length > 0) {
        for (let q = 0; q < Math.min(b.queue.length, 5); q += 1) {
          ctx.fillStyle = b.queue[q].skin;
          ctx.beginPath();
          ctx.arc(r.x + 18 + q * 16, r.y + r.h - 12, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        text(ctx, `queue ${b.queue.length}`, r.x + r.w - 8, r.y + r.h - 8, 11, '#d8c9a3', 'right');
      }
    }
  }
}

function drawBuilding(ctx, b, r) {
  const def = BUILDINGS[b.type];
  const cx = r.x + r.w / 2;
  const top = r.y + 18;
  ctx.fillStyle = def.color;
  if (b.type === 'noodle') {
    // Stall with striped awning and a steaming pot.
    roundRect(ctx, r.x + 30, top + 34, r.w - 60, 44, 6);
    ctx.fill();
    ctx.fillStyle = def.roof;
    ctx.beginPath();
    ctx.moveTo(r.x + 22, top + 36);
    ctx.lineTo(r.x + r.w - 22, top + 36);
    ctx.lineTo(r.x + r.w - 34, top + 12);
    ctx.lineTo(r.x + 34, top + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 20, top + 26);
    ctx.quadraticCurveTo(cx - 26, top + 8, cx - 18, top + 2);
    ctx.moveTo(cx + 10, top + 26);
    ctx.quadraticCurveTo(cx + 16, top + 8, cx + 8, top + 2);
    ctx.stroke();
    ctx.fillStyle = '#3a2f5a';
    ctx.beginPath();
    ctx.arc(cx, top + 30, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.type === 'lantern') {
    // Shop front with three hanging lanterns.
    roundRect(ctx, r.x + 30, top + 30, r.w - 60, 48, 6);
    ctx.fill();
    ctx.fillStyle = def.roof;
    ctx.beginPath();
    ctx.moveTo(r.x + 22, top + 32);
    ctx.lineTo(r.x + r.w - 22, top + 32);
    ctx.lineTo(r.x + r.w - 34, top + 10);
    ctx.lineTo(r.x + 34, top + 10);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      const lx = r.x + 70 + i * 72;
      ctx.strokeStyle = '#d8c9a3';
      ctx.beginPath();
      ctx.moveTo(lx, top + 32);
      ctx.lineTo(lx, top + 44);
      ctx.stroke();
      ctx.fillStyle = i === 1 ? '#fff3c4' : '#f2c14e';
      ctx.beginPath();
      ctx.ellipse(lx, top + 58, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.type === 'ringtoss') {
    // Booth with a counter and tossed rings on pegs.
    roundRect(ctx, r.x + 30, top + 40, r.w - 60, 38, 6);
    ctx.fill();
    ctx.fillStyle = def.roof;
    ctx.fillRect(r.x + 30, top + 40, r.w - 60, 8);
    for (let i = 0; i < 3; i += 1) {
      const px = r.x + 76 + i * 66;
      ctx.strokeStyle = '#d8c9a3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, top + 40);
      ctx.lineTo(px, top + 24);
      ctx.stroke();
      ctx.strokeStyle = ['#e2574c', '#f2c14e', '#4ea8de'][i];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, top + 24, 12, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  } else {
    // Tea house: two storeys, curved roof, warm windows.
    roundRect(ctx, r.x + 44, top + 30, r.w - 88, 48, 4);
    ctx.fill();
    ctx.fillStyle = def.roof;
    ctx.beginPath();
    ctx.moveTo(r.x + 30, top + 34);
    ctx.quadraticCurveTo(cx, top + 6, r.x + r.w - 30, top + 34);
    ctx.lineTo(r.x + r.w - 44, top + 34);
    ctx.quadraticCurveTo(cx, top + 16, r.x + 44, top + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(r.x + 66, top + 46, 22, 18);
    ctx.fillRect(cx + 22, top + 46, 22, 18);
  }
  // Level stars.
  for (let s = 0; s < b.level; s += 1) {
    text(ctx, '★', r.x + r.w - 20 - s * 18, r.y + 22, 16, '#ffd166', 'center');
  }
  // The name and price sit on a dark pill so they read over any art behind.
  pillText(ctx, def.name, cx, r.y + r.h - 30, 15, '#f4ead8', '800');
  pillText(ctx, `${money(levelPrice(b.type, b.level))}/guest · Lv${b.level}`, cx, r.y + r.h - 12, 12, '#d8c9a3', '600');
}

// A centred label with a dark pill behind it, so it reads over bright art.
function pillText(ctx, s, cx, baseline, size, color, weight) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  const w = ctx.measureText(s).width;
  ctx.fillStyle = 'rgba(12, 8, 24, 0.72)';
  roundRect(ctx, cx - w / 2 - 7, baseline - size - 2, w + 14, size + 7, 6);
  ctx.fill();
  text(ctx, s, cx, baseline, size, color, 'center', weight);
}

function drawStreet(ctx, state) {
  ctx.fillStyle = '#2a1f3d';
  ctx.fillRect(0, 560, W, 84);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 560, W, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let x = 20; x < W; x += 60) ctx.fillRect(x, 600, 30, 4);
  // Customers walking the street.
  for (const c of state.customers) {
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, c.y - 14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(c.x - 7, c.y - 6, 14, 16);
    ctx.fillStyle = '#1a1226';
    ctx.fillRect(c.x - 7, c.y + 10, 5, 8);
    ctx.fillRect(c.x + 2, c.y + 10, 5, 8);
    if (c.mode === 'queue') {
      text(ctx, `${Math.max(0, Math.ceil(9 - c.wait))}s`, c.x, c.y - 26, 11, '#ffd166', 'center');
    }
    if (c.mode === 'served') {
      ctx.fillStyle = '#7ee081';
      ctx.beginPath();
      ctx.arc(c.x + 10, c.y - 24, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Coins flying to the money strip.
  for (const coin of state.coins) {
    const p = coin.t / coin.dur;
    const x = coin.x + (300 - coin.x) * p;
    const y = coin.y + (36 - coin.y) * p - Math.sin(p * Math.PI) * 40;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    text(ctx, '$', x, y + 4, 11, '#b8860b', 'center', '800');
  }
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(12, 8, 24, 0.85)';
  ctx.fillRect(0, 644, W, 76);
  const visitors = visitorList(state);
  text(ctx, `VISITORS (${visitors.length})`, 16, 666, 14, '#b8a888', 'left', '800');
  if (visitors.length === 0) {
    text(ctx, 'No visitors yet — build something and they will come.', 16, 690, 13, '#8a7aa8');
  } else {
    text(ctx, '• ' + visitors[0], 16, 690, 13, '#d8c9a3');
    const second = visitors[1] || '';
    const suffix = visitors.length > 2 ? `  (+${visitors.length - 2} more)` : '';
    if (second) text(ctx, '• ' + second + suffix, 16, 708, 13, '#d8c9a3');
    else if (suffix) text(ctx, suffix.trim(), 16, 708, 13, '#8a7aa8');
  }
  const t = state.today || { earned: 0, spent: 0, served: 0 };
  text(ctx, `TODAY  earned ${money(t.earned)} · spent ${money(t.spent)} · served ${t.served}`, 720, 672, 14, '#f4ead8');
  text(ctx, `SEASON  earned ${money(state.earnedTotal)} · spent ${money(state.spentTotal)} · served ${state.servedTotal} · walked away ${state.lostTotal}`, 720, 696, 14, '#d8c9a3');
  if (state.message) {
    text(ctx, state.message, W / 2, 640 - 2, 15, '#ffd166', 'center', '800');
  }
}

// ---- inspect panel ----------------------------------------------------------

function drawInspectPanel(ctx, state) {
  const b = state.plots[state.inspected];
  if (!b) return;
  const def = BUILDINGS[b.type];
  const x = 880;
  const y = 150;
  const w = 360;
  const h = 250;
  ctx.fillStyle = 'rgba(8, 5, 16, 0.55)';
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#241a3f';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  text(ctx, def.name, x + 24, y + 36, 22, '#ffd166', 'left', '800');
  text(ctx, def.blurb, x + 24, y + 62, 14, '#d8c9a3');
  text(ctx, `Level ${b.level} of ${MAX_LEVEL} · ${money(plotPrice(state, state.inspected))} per guest · ${def.seats} seats`, x + 24, y + 90, 14, '#f4ead8');
  text(ctx, `Queue now: ${b.queue.length} · serving: ${b.serving}`, x + 24, y + 114, 14, '#f4ead8');
  if (b.level < MAX_LEVEL) {
    const cost = upgradeCost(b.type, b.level + 1);
    roundRect(ctx, x + 24, y + 136, 150, 40, 8);
    ctx.fillStyle = state.money >= cost ? '#7fb069' : '#5a4a6b';
    ctx.fill();
    spot(x + 24, y + 136, 150, 40, 'upgrade', state.inspected);
    text(ctx, `UPGRADE ${money(cost)}`, x + 99, y + 162, 14, '#fff7e6', 'center', '800');
  } else {
    text(ctx, 'Fully upgraded ★★★', x + 24, y + 162, 14, '#ffd166');
  }
  roundRect(ctx, x + 186, y + 136, 150, 40, 8);
  ctx.fillStyle = '#e2574c';
  ctx.fill();
  spot(x + 186, y + 136, 150, 40, 'sell', state.inspected);
  text(ctx, 'SELL (½ back)', x + 261, y + 162, 14, '#fff7e6', 'center', '800');
  roundRect(ctx, x + 24, y + 192, 312, 36, 8);
  ctx.fillStyle = '#3a2f5a';
  ctx.fill();
  spot(x + 24, y + 192, 312, 36, 'close-panel');
  text(ctx, 'CLOSE  (Esc)', x + 180, y + 216, 14, '#f4ead8', 'center', '800');
}

// ---- profit screen ----------------------------------------------------------

function drawProfit(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1035');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const profit = seasonProfit(state);
  text(ctx, 'SEASON OVER', W / 2, 90, 40, '#ffd166', 'center', '800');
  text(ctx, seasonTitle(profit), W / 2, 140, 30, '#f4ead8', 'center');
  text(ctx, `Final profit: ${money(profit)}`, W / 2, 190, 26, profit >= 0 ? '#7ee081' : '#ff6b5e', 'center', '800');
  text(ctx, `Earned ${money(state.earnedTotal)}  ·  Spent ${money(state.spentTotal)}  ·  Guests served ${state.servedTotal}  ·  Walked away ${state.lostTotal}`, W / 2, 226, 17, '#d8c9a3', 'center');
  // Ledger table.
  const x0 = 190;
  const y0 = 260;
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, x0, y0, 900, 330, 12);
  ctx.fill();
  text(ctx, 'DAY', x0 + 20, y0 + 30, 15, '#b8a888', 'left', '800');
  text(ctx, 'WEATHER', x0 + 120, y0 + 30, 15, '#b8a888', 'left', '800');
  text(ctx, 'EARNED', x0 + 420, y0 + 30, 15, '#b8a888', 'right', '800');
  text(ctx, 'SPENT', x0 + 560, y0 + 30, 15, '#b8a888', 'right', '800');
  text(ctx, 'SERVED', x0 + 700, y0 + 30, 15, '#b8a888', 'right', '800');
  text(ctx, 'NET', x0 + 860, y0 + 30, 15, '#b8a888', 'right', '800');
  const rows = state.ledger.slice(-10);
  rows.forEach((row, i) => {
    const y = y0 + 58 + i * 26;
    const net = row.earned - row.spent;
    text(ctx, String(row.day), x0 + 20, y, 15, '#f4ead8');
    text(ctx, row.weather, x0 + 120, y, 15, '#d8c9a3');
    text(ctx, money(row.earned), x0 + 420, y, 15, '#7ee081', 'right');
    text(ctx, money(row.spent), x0 + 560, y, 15, '#ff9a8a', 'right');
    text(ctx, String(row.served), x0 + 700, y, 15, '#f4ead8', 'right');
    text(ctx, money(net), x0 + 860, y, 15, net >= 0 ? '#7ee081' : '#ff6b5e', 'right');
  });
  if (state.ledger.length > 10) text(ctx, `…and ${state.ledger.length - 10} earlier days`, W / 2, y0 + 58 + 10 * 26 + 6, 14, '#8a7aa8', 'center');
  roundRect(ctx, W / 2 - 150, 630, 300, 52, 10);
  ctx.fillStyle = '#e2574c';
  ctx.fill();
  spot(W / 2 - 150, 630, 300, 52, 'restart');
  text(ctx, 'PLAY AGAIN  (R)', W / 2, 664, 20, '#fff7e6', 'center', '800');
}
