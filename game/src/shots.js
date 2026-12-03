// Lantern Row — shots.js
// Screenshot setups, used only through a ?demo= query: they pre-build a
// lively market so a still image shows the game at its best. A normal open
// of index.html (no query) starts the plain title screen; demo states never
// change how the game plays, they only skip the early quiet minutes.

import { buildOn, upgradePlot } from './state.js';
import { spawnCustomer } from './customers.js';
import { plotScreenPos } from './render.js';

// A busy mid-season market: six buildings, a crowd, coins in the air.
export function demoMarket(state) {
  state.screen = 'play';
  state.money = 1240;
  state.day = 6;
  const plan = [
    [0, 'noodle'], [1, 'lantern'], [2, 'tea'], [3, 'ringtoss'],
    [4, 'noodle'], [5, 'lantern'], [8, 'tea'], [9, 'ringtoss'],
  ];
  for (const [index, type] of plan) {
    state.money = 100000;
    buildOn(state, index, type);
  }
  upgradePlot(state, 2);
  state.money = 1240;
  state.staff = 1;
  state.today = { earned: 486, spent: 60, served: 14, lost: 2 };
  state.earnedTotal = 3120;
  state.spentTotal = 1880;
  state.servedTotal = 96;
  state.lostTotal = 9;
  state.weather = 'festival';
  state.weatherLabel = 'Lantern Festival';
  state.dayClock = 22;
  state.ledger = [
    { day: 1, weather: 'Clear night', earned: 214, spent: 120, served: 9, lost: 1 },
    { day: 2, weather: 'Rainy night', earned: 96, spent: 0, served: 4, lost: 3 },
    { day: 3, weather: 'Clear night', earned: 402, spent: 200, served: 15, lost: 0 },
    { day: 4, weather: 'Windy night', earned: 388, spent: 180, served: 13, lost: 2 },
    { day: 5, weather: 'Lantern Festival', earned: 912, spent: 350, served: 31, lost: 1 },
  ];
  for (let i = 0; i < 9; i += 1) {
    const c = spawnCustomer(state, (idx) => plotScreenPos(state, idx).x, (idx) => plotScreenPos(state, idx).y);
    if (!c) break;
    // Walk along the street in front of the plot, like a real visitor.
    const front = plotScreenPos(state, c.target);
    c.destX = front.x;
    c.destY = 600;
    c.x = 60 + i * 130;
    c.y = 596 + (i % 2) * 16;
    c.mode = i % 3 === 0 ? 'queue' : 'walk';
    if (c.mode === 'queue') {
      const b = state.plots[c.target];
      if (b && !b.queue.includes(c)) b.queue.push(c);
      c.x = front.x - 30 + (i % 3) * 26;
      c.y = 604;
    }
  }
  state.coins.push({ x: 500, y: 300, t: 0.3, dur: 0.7 });
  state.coins.push({ x: 820, y: 340, t: 0.15, dur: 0.7 });
  state.selected = 'tea';
  state.message = 'Festival night — the row is packed!';
  return state;
}

// The same market with the build menu's choice visible and one plot open.
export function demoBuild(state) {
  demoMarket(state);
  state.inspected = 2;
  state.message = 'Tea House, level 2 — upgrade it or sell it.';
  return state;
}

// The end-of-season profit screen, with a full ledger behind it.
export function demoProfit(state) {
  state.screen = 'profit';
  state.day = 31;
  state.money = 6840;
  state.earnedTotal = 18420;
  state.spentTotal = 11580;
  state.servedTotal = 612;
  state.lostTotal = 41;
  const weatherCycle = ['Clear night', 'Rainy night', 'Lantern Festival', 'Windy night'];
  state.ledger = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    weather: weatherCycle[i % 4],
    earned: 320 + ((i * 97) % 640),
    spent: i % 5 === 0 ? 350 : 60,
    served: 12 + ((i * 13) % 22),
    lost: i % 7 === 0 ? 3 : 1,
  }));
  return state;
}

export function applyDemo(state, name) {
  if (name === 'market') return demoMarket(state);
  if (name === 'build') return demoBuild(state);
  if (name === 'profit') return demoProfit(state);
  return state;
}
