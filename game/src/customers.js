// Lantern Row — customers.js
// The people in the market: who spawns, where they walk, how they queue at
// a building, pay, and leave. Customers are plain objects with a position
// and a mood; this module moves them and reports what happened.

import { BUILDINGS, COIN_FLIGHT_SECONDS, PATIENCE_SECONDS } from './config.js';
import { collectPayment, recordLostCustomer, serviceSeconds } from './economy.js';

const SKINS = ['#e8b04b', '#7fb069', '#e2574c', '#8e6cc8', '#4ea8de', '#f2a541'];
const NAMES = [
  'Mai', 'An', 'Binh', 'Chi', 'Dung', 'Hoa', 'Khanh', 'Lan',
  'Minh', 'Ngoc', 'Phuc', 'Quynh', 'Son', 'Thao', 'Tuan', 'Vy',
];

let nextId = 1;

export function makeCustomer(spawnX, spawnY, targetPlot) {
  const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
  const name = NAMES[Math.floor(Math.random() * NAMES.length)];
  return {
    id: nextId++,
    name,
    skin,
    x: spawnX,
    y: spawnY,
    target: targetPlot,
    mode: 'walk', // walk | queue | served | leave | gone
    wait: 0,
    serve: 0,
    speed: 55 + Math.random() * 35,
    paid: 0,
  };
}

// Pick a plot with a building on it that still has a free seat.
export function pickPlot(state) {
  const open = [];
  state.plots.forEach((b, i) => {
    if (!b) return;
    if (b.queue.length + b.serving < BUILDINGS[b.type].seats) open.push(i);
  });
  if (open.length === 0) return -1;
  return open[Math.floor(Math.random() * open.length)];
}

// Spawn one customer at a street end, aimed at an open plot. Returns the
// customer or null when no building has room.
export function spawnCustomer(state, plotX, plotY) {
  const plot = pickPlot(state);
  if (plot < 0) return null;
  const fromLeft = Math.random() < 0.5;
  const c = makeCustomer(fromLeft ? -30 : 1310, 640 + Math.random() * 20, plot);
  c.destX = plotX(plot);
  c.destY = plotY(plot);
  state.customers.push(c);
  return c;
}

// Move every customer one step. `plotPos` gives a plot's screen position.
// Returns a list of events: { kind: 'paid', amount, x, y } for coin flights.
export function tickCustomers(state, dt, plotPos) {
  const events = [];
  for (const c of state.customers) {
    if (c.mode === 'walk') {
      const dx = c.destX - c.x;
      const dy = c.destY - c.y;
      const dist = Math.hypot(dx, dy);
      const step = c.speed * dt;
      if (dist <= step) {
        c.x = c.destX;
        c.y = c.destY;
        joinQueue(state, c);
      } else {
        c.x += (dx / dist) * step;
        c.y += (dy / dist) * step;
      }
    } else if (c.mode === 'queue') {
      c.wait += dt;
      const b = state.plots[c.target];
      if (!b) {
        leaveCustomer(state, c, 'leave');
      } else if (b.serving < BUILDINGS[b.type].seats && b.queue[0] === c) {
        b.queue.shift();
        b.serving += 1;
        c.mode = 'served';
        c.serve = serviceSeconds(state);
      } else if (c.wait > PATIENCE_SECONDS) {
        const qi = b.queue.indexOf(c);
        if (qi >= 0) b.queue.splice(qi, 1);
        recordLostCustomer(state);
        leaveCustomer(state, c, 'leave');
      }
    } else if (c.mode === 'served') {
      c.serve -= dt;
      if (c.serve <= 0) {
        const b = state.plots[c.target];
        if (b) b.serving = Math.max(0, b.serving - 1);
        const amount = collectPayment(state, c.target);
        c.paid = amount;
        const pos = plotPos(c.target);
        events.push({ kind: 'paid', amount, x: pos.x, y: pos.y - 30 });
        leaveCustomer(state, c, 'leave');
      }
    } else if (c.mode === 'leave') {
      const targetX = c.x < 640 ? -40 : 1320;
      const dx = targetX - c.x;
      const step = c.speed * 1.4 * dt;
      c.x += Math.sign(dx) * Math.min(Math.abs(dx), step);
      if (c.x < -35 || c.x > 1315) c.mode = 'gone';
    }
  }
  state.customers = state.customers.filter((c) => c.mode !== 'gone');
  return events;
}

function joinQueue(state, c) {
  const b = state.plots[c.target];
  if (!b) {
    leaveCustomer(state, c, 'leave');
    return;
  }
  b.queue.push(c);
  c.mode = 'queue';
  c.wait = 0;
}

function leaveCustomer(state, c, mode) {
  c.mode = mode;
}

// A coin that flies from a paying customer up to the money strip.
export function spawnCoin(state, x, y) {
  state.coins.push({ x, y, t: 0, dur: COIN_FLIGHT_SECONDS });
}

export function tickCoins(state, dt) {
  for (const coin of state.coins) coin.t += dt;
  state.coins = state.coins.filter((c) => c.t < c.dur);
}

// The customer view: who is in the market right now, in plain words.
export function visitorList(state) {
  return state.customers
    .filter((c) => c.mode === 'walk' || c.mode === 'queue' || c.mode === 'served')
    .map((c) => {
      const b = state.plots[c.target];
      const where = b ? BUILDINGS[b.type].short : 'the street';
      const doing =
        c.mode === 'walk' ? 'walking to' : c.mode === 'queue' ? 'queuing at' : 'being served at';
      return `${c.name} — ${doing} ${where}`;
    });
}
