// Lantern Row — state.js
// The whole game state in one plain object, plus the small functions that
// create it and change it in ways the economy can price. No drawing here,
// no input here: state is data, and the other modules read it.

import {
  BUILDINGS,
  HAWKER_WAGE,
  MAX_LEVEL,
  PLOT_COLS,
  PLOT_ROWS,
  SEASON_DAYS,
  START_MONEY,
  levelPrice,
  upgradeCost,
} from './config.js';

export function newGame() {
  return {
    screen: 'title', // title | play | profit
    money: START_MONEY,
    day: 1,
    dayClock: 0, // seconds into the current day
    weather: 'clear',
    weatherLabel: 'Clear night',
    plots: Array.from({ length: PLOT_COLS * PLOT_ROWS }, () => null),
    customers: [],
    coins: [],
    staff: 0, // hawkers hired
    ledger: [], // one row per finished day: { day, earned, spent, weather }
    earnedTotal: 0,
    spentTotal: 0,
    servedTotal: 0,
    lostTotal: 0,
    selected: null, // building key the player is about to place
    inspected: -1, // plot index whose panel is open
    message: '',
    messageAt: 0,
    paused: false,
    elapsed: 0,
    seasonOver: false,
  };
}

export function plotAt(state, col, row) {
  return state.plots[row * PLOT_COLS + col];
}

export function emptyPlotCount(state) {
  return state.plots.filter((p) => p === null).length;
}

export function buildingCount(state) {
  return state.plots.filter((p) => p !== null).length;
}

// The price of the plot's building right now, with its level applied.
export function plotPrice(state, index) {
  const b = state.plots[index];
  if (!b) return 0;
  return levelPrice(b.type, b.level);
}

export function canAfford(state, amount) {
  return state.money >= amount;
}

// Place a building of `type` on an empty plot. Returns true when it built.
export function buildOn(state, index, type) {
  const def = BUILDINGS[type];
  if (!def) return false;
  if (state.plots[index] !== null) return false;
  if (state.money < def.cost) return false;
  state.money -= def.cost;
  state.spentTotal += def.cost;
  state.plots[index] = { type, level: 1, queue: [], serving: 0 };
  return true;
}

// Raise a building one level. Returns true when it upgraded.
export function upgradePlot(state, index) {
  const b = state.plots[index];
  if (!b || b.level >= MAX_LEVEL) return false;
  const cost = upgradeCost(b.type, b.level + 1);
  if (state.money < cost) return false;
  state.money -= cost;
  state.spentTotal += cost;
  b.level += 1;
  return true;
}

// Sell a building back for half what its levels cost in total.
export function sellPlot(state, index) {
  const b = state.plots[index];
  if (!b) return 0;
  let invested = BUILDINGS[b.type].cost;
  for (let lv = 2; lv <= b.level; lv += 1) invested += upgradeCost(b.type, lv);
  const refund = Math.floor(invested / 2);
  state.money += refund;
  state.plots[index] = null;
  if (state.inspected === index) state.inspected = -1;
  return refund;
}

// Hire one hawker. The wage is charged every morning, not up front.
export function hireHawker(state) {
  state.staff += 1;
  return true;
}

export function fireHawker(state) {
  if (state.staff <= 0) return false;
  state.staff -= 1;
  return true;
}

// Daily wages for the staff on the books.
export function dailyWages(state) {
  return state.staff * HAWKER_WAGE;
}

export function seasonProfit(state) {
  return state.earnedTotal - state.spentTotal;
}

export function isSeasonOver(state) {
  return state.day > SEASON_DAYS;
}
