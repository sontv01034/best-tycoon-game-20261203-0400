// Lantern Row — audio.js
// Tiny synthesized sounds, made with the Web Audio API and nothing else:
// a coin chime, a build thud, a click, a day bell. No audio files, no
// network. The game runs silent until the player first interacts, which is
// when browsers allow sound; `unlock` is called from the first click or key.

let ctx = null;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function blip(freq, dur, type, gain) {
  const c = ensure();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export function playCoin() {
  blip(1320, 0.12, 'sine', 0.12);
  setTimeout(() => blip(1760, 0.14, 'sine', 0.1), 60);
}

export function playBuild() {
  blip(220, 0.16, 'triangle', 0.16);
  setTimeout(() => blip(330, 0.12, 'triangle', 0.12), 70);
}

export function playClick() {
  blip(660, 0.06, 'square', 0.05);
}

export function playBell() {
  blip(880, 0.3, 'sine', 0.12);
  setTimeout(() => blip(1174, 0.35, 'sine', 0.1), 180);
}

export function playBad() {
  blip(180, 0.25, 'sawtooth', 0.07);
}
