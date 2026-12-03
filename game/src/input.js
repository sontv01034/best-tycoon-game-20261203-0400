// Lantern Row — input.js
// Keyboard and mouse, translated into game actions. It reads the hotspots
// render.js registered this frame and asks main.js to act on them; it keeps
// no game state of its own beyond the canvas scale for pointer math.

import { BUILDING_KEYS } from './config.js';
import { hotspots } from './render.js';

export function attachInput(canvas, actions) {
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const hit = [...hotspots].reverse().find((h) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h);
    if (hit) actions.onHotspot(hit.action, hit.arg);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') actions.onHotspot('confirm');
    else if (ev.key === 'Escape') actions.onHotspot('escape');
    else if (ev.key === ' ') {
      ev.preventDefault();
      actions.onHotspot('end-day');
    } else if (ev.key === 'r' || ev.key === 'R') actions.onHotspot('restart');
    else if (ev.key === 'p' || ev.key === 'P') actions.onHotspot('pause');
    else if (ev.key >= '1' && ev.key <= '4') {
      const key = BUILDING_KEYS[Number(ev.key) - 1];
      if (key) actions.onHotspot('select', key);
    }
  });
}
