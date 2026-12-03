// Lantern Row — economy.js
// The money side of the game: the morning roll, the day clock, what a
// served customer pays, the ledger that remembers every day. Pure numbers:
// it reads and writes state, draws nothing, listens to nothing.

import {
  BASE_FOOTFALL,
  DAY_SECONDS,
  HAWKER_BOOST,
  WEATHER,
  WEATHER_KEYS,
} from './config.js';
import { dailyWages as wagesOf, isSeasonOver, plotPrice } from './state.js';

// Roll the morning: pick the weather, charge wages, open the ledger row.
export function startDay(state, rng) {
  const key = WEATHER_KEYS[Math.floor(rng() * WEATHER_KEYS.length)];
  state.weather = key;
  state.weatherLabel = WEATHER[key].label;
  state.dayClock = 0;
  const wages = wagesOf(state);
  if (wages > 0) {
    state.money -= wages;
    state.spentTotal += wages;
  }
  state.today = { earned: 0, spent: wages, served: 0, lost: 0 };
  return key;
}

// How many visitors today should bring, before the weather multiplies it.
export function footfallFor(state) {
  const built = state.plots.filter((p) => p !== null).length;
  const draw = built === 0 ? 2 : BASE_FOOTFALL + built * 3;
  return Math.round(draw * WEATHER[state.weather].footfall);
}

// Advance the day clock by dt seconds. Returns 'day-over' when the day ends.
export function tickDay(state, dt) {
  state.dayClock += dt;
  state.elapsed += dt;
  if (state.dayClock >= DAY_SECONDS) {
    closeDay(state);
    return 'day-over';
  }
  return 'playing';
}

// Close the books on the day: file the ledger row and open the next morning.
export function closeDay(state) {
  const row = {
    day: state.day,
    weather: state.weatherLabel,
    earned: state.today.earned,
    spent: state.today.spent,
    served: state.today.served,
    lost: state.today.lost,
  };
  state.ledger.push(row);
  state.day += 1;
  state.dayClock = 0;
  if (isSeasonOver(state)) {
    state.screen = 'profit';
    state.seasonOver = true;
    return;
  }
  state.customers.length = 0;
  startDay(state, Math.random);
}

// A customer just paid at plot `index`. The money lands at once and the
// coin animation flies separately; the ledger counts the same amount.
export function collectPayment(state, index) {
  const amount = plotPrice(state, index);
  state.money += amount;
  state.earnedTotal += amount;
  state.today.earned += amount;
  state.servedTotal += 1;
  state.today.served += 1;
  return amount;
}

// A customer gave up waiting and left. Nothing is charged; the loss is
// recorded so the player can see the bad day coming.
export function recordLostCustomer(state) {
  state.lostTotal += 1;
  state.today.lost += 1;
}

// How long one service takes at a plot, in seconds. A hawker hurries it.
export function serviceSeconds(state) {
  const base = 3.2;
  return state.staff > 0 ? base / HAWKER_BOOST : base;
}

// The day's progress as a fraction, for the sun strip on the screen.
export function dayProgress(state) {
  return Math.min(1, state.dayClock / DAY_SECONDS);
}
