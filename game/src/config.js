// Lantern Row — config.js
// Every tunable number of the night-market tycoon lives here: building types,
// prices, wages, the season length and the weather that shifts demand.
// One file, one job: balance. Nothing here touches the canvas or the DOM.

export const GAME_TITLE = 'Lantern Row';
export const GAME_SUBTITLE = 'a night-market tycoon';
export const SEASON_DAYS = 30;
export const START_MONEY = 500;
export const DAY_SECONDS = 45;
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;

// A building type: what it costs, what one served customer pays, how many
// customers it can serve at once, and the colour/silhouette it draws with.
export const BUILDINGS = {
  noodle: {
    key: 'noodle',
    name: 'Noodle Stall',
    short: 'Noodles',
    cost: 120,
    price: 18,
    seats: 2,
    color: '#e2574c',
    roof: '#f2a541',
    blurb: 'Steaming bowls. Cheap, fast, always busy.',
  },
  lantern: {
    key: 'lantern',
    name: 'Lantern Shop',
    short: 'Lanterns',
    cost: 200,
    price: 30,
    seats: 2,
    color: '#f2c14e',
    roof: '#c0392b',
    blurb: 'Paper lanterns that glow all down the row.',
  },
  ringtoss: {
    key: 'ringtoss',
    name: 'Ring Toss Booth',
    short: 'Ring Toss',
    cost: 180,
    price: 25,
    seats: 3,
    color: '#7fb069',
    roof: '#4e7a51',
    blurb: 'Three rings for a prize. Loud, proud, profitable.',
  },
  tea: {
    key: 'tea',
    name: 'Tea House',
    short: 'Tea House',
    cost: 350,
    price: 55,
    seats: 3,
    color: '#8e6cc8',
    roof: '#5b3f8c',
    blurb: 'Slow tea, high prices, patient customers.',
  },
};

export const BUILDING_KEYS = ['noodle', 'lantern', 'ringtoss', 'tea'];

// Upgrading a building to the next level costs its base cost times the level
// it is going to, and multiplies what each customer pays by 1.5 per level.
export const MAX_LEVEL = 3;
export function upgradeCost(type, level) {
  return BUILDINGS[type].cost * level;
}
export function levelPrice(type, level) {
  return Math.round(BUILDINGS[type].price * Math.pow(1.5, level - 1));
}

// Staff: one hawker walks the row and hurries every queue along.
export const HAWKER_WAGE = 60;
export const HAWKER_BOOST = 1.35;

// Weather rolls each morning and multiplies the day's footfall.
export const WEATHER = {
  clear: { label: 'Clear night', footfall: 1.0, tint: null },
  festival: { label: 'Lantern Festival', footfall: 1.8, tint: '#ffd166' },
  rain: { label: 'Rainy night', footfall: 0.55, tint: '#7fa8c9' },
  windy: { label: 'Windy night', footfall: 0.85, tint: '#b8c4cc' },
};
export const WEATHER_KEYS = ['clear', 'clear', 'festival', 'rain', 'windy', 'clear'];

// How many visitors the row draws on a plain clear day, before upgrades.
export const BASE_FOOTFALL = 14;
// A customer waits this long (seconds) in a queue before giving up and leaving.
export const PATIENCE_SECONDS = 9;
// Coins fly from a paying customer to the money strip for this long.
export const COIN_FLIGHT_SECONDS = 0.7;

// End-of-season titles, by final profit.
export function seasonTitle(profit) {
  if (profit >= 8000) return 'Market Legend';
  if (profit >= 5000) return 'Row Master';
  if (profit >= 2500) return 'Stall Baron';
  if (profit >= 1000) return 'Night Trader';
  if (profit >= 0) return 'Break-Even Keeper';
  return 'Rainy-Day Dreamer';
}
