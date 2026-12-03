// Lantern Row — main.js
// The game loop and the screen machine: title, play, profit. It wires the
// modules together — input asks, economy prices, customers move, render
// draws — and owns the frame loop and the spawn clock. Nothing else here.

import { BUILDINGS, DAY_SECONDS } from './config.js';
import {
  buildOn,
  hireHawker,
  newGame,
  sellPlot,
  upgradePlot,
} from './state.js';
import { closeDay, footfallFor, startDay, tickDay } from './economy.js';
import { spawnCoin, spawnCustomer, tickCoins, tickCustomers } from './customers.js';
import { draw, plotScreenPos, H, W } from './render.js';
import { attachInput } from './input.js';
import { playBad, playBell, playBuild, playClick, playCoin, unlockAudio } from './audio.js';
import { applyDemo } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

let state = newGame();
let spawnTimer = 0;
let lastTime = performance.now();

// A ?demo=market|build|profit query pre-stages a screenshot state. With no
// query the game opens on its title screen like any player would see it.
const demo = new URLSearchParams(window.location.search).get('demo');
if (demo) applyDemo(state, demo);
else startDay(state, Math.random);

function say(msg) {
  state.message = msg;
  state.messageAt = state.elapsed;
}

function startPlaying() {
  state = newGame();
  startDay(state, Math.random);
  state.screen = 'play';
  spawnTimer = 0;
  say('Day 1 — pick a building below, then click an empty plot.');
}

function endDayNow() {
  if (state.screen !== 'play') return;
  closeDay(state);
  if (state.screen === 'profit') {
    playBell();
    return;
  }
  playBell();
  say(`Day ${state.day} — ${state.weatherLabel}.`);
}

const actions = {
  onHotspot(action, arg) {
    unlockAudio();
    if (action === 'confirm') {
      if (state.screen === 'title') startPlaying();
      else if (state.screen === 'profit') startPlaying();
      return;
    }
    if (action === 'start') {
      startPlaying();
      return;
    }
    if (action === 'restart') {
      if (state.screen === 'profit') startPlaying();
      return;
    }
    if (action === 'escape') {
      state.inspected = -1;
      state.selected = null;
      return;
    }
    if (action === 'pause') {
      if (state.screen === 'play') state.paused = !state.paused;
      return;
    }
    if (state.screen !== 'play') return;
    if (action === 'select') {
      state.selected = state.selected === arg ? null : arg;
      state.inspected = -1;
      playClick();
      return;
    }
    if (action === 'plot') {
      const index = arg;
      const b = state.plots[index];
      if (b) {
        state.inspected = index;
        state.selected = null;
        playClick();
        return;
      }
      if (!state.selected) {
        say('Pick a building from the bar first (keys 1-4).');
        playBad();
        return;
      }
      if (buildOn(state, index, state.selected)) {
        playBuild();
        say(`${BUILDINGS[state.selected].name} built on plot ${index + 1}.`);
        state.selected = null;
      } else {
        playBad();
        say(`Not enough money for ${BUILDINGS[state.selected].name}.`);
      }
      return;
    }
    if (action === 'upgrade') {
      const index = arg;
      if (upgradePlot(state, index)) {
        playBuild();
        say('Upgraded — guests now pay more.');
      } else {
        playBad();
        say('Cannot upgrade: not enough money, or already max level.');
      }
      return;
    }
    if (action === 'sell') {
      const refund = sellPlot(state, arg);
      if (refund > 0) {
        playClick();
        say(`Sold for $${refund}.`);
      }
      return;
    }
    if (action === 'close-panel') {
      state.inspected = -1;
      return;
    }
    if (action === 'hire') {
      hireHawker(state);
      playClick();
      say(`Hawker hired — $${60} a day, queues move faster.`);
      return;
    }
    if (action === 'end-day') {
      endDayNow();
    }
  },
};

attachInput(canvas, actions);

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (state.screen === 'play' && !state.paused) {
    const result = tickDay(state, dt);
    if (result === 'day-over' && state.screen === 'profit') {
      playBell();
    }
    // Trickle visitors in across the day, up to the day's footfall.
    const target = footfallFor(state);
    spawnTimer -= dt;
    if (spawnTimer <= 0 && state.customers.length < target && state.plots.some((p) => p !== null)) {
      spawnTimer = DAY_SECONDS / Math.max(1, target);
      const c = spawnCustomer(
        state,
        (idx) => plotScreenPos(state, idx).x,
        (idx) => plotScreenPos(state, idx).y,
      );
      if (c) {
        // Walk to the front of the plot, then queue.
        c.destX = plotScreenPos(state, c.target).x;
        c.destY = 600;
      }
    }
    const events = tickCustomers(state, dt, (idx) => plotScreenPos(state, idx));
    for (const ev of events) {
      if (ev.kind === 'paid') {
        spawnCoin(state, ev.x, ev.y);
        playCoin();
      }
    }
    tickCoins(state, dt);
    if (state.message && state.elapsed - state.messageAt > 6) state.message = '';
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
