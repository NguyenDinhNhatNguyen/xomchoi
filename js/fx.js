// Sounds made in code with Web Audio (no audio files), vibration and confetti.
const KEY = 'choichung-mute';
let ctx = null;

export const isMuted = () => localStorage.getItem(KEY) === '1';
export const setMuted = (m) => localStorage.setItem(KEY, m ? '1' : '0');

// Browsers only allow audio after a user gesture, so open the context on the first tap.
addEventListener('pointerdown', () => { ctx ??= new AudioContext(); ctx.resume(); }, { once: true });

// Each sound: list of [frequency Hz, start s, length s, wave].
const SOUNDS = {
  card: [[660, 0, 0.06, 'triangle']],
  turn: [[523, 0, 0.1, 'sine'], [784, 0.11, 0.16, 'sine']],
  alert: [[880, 0, 0.08, 'square'], [880, 0.12, 0.08, 'square']],
  boom: [[110, 0, 0.4, 'sawtooth'], [70, 0.05, 0.5, 'square']],
  save: [[523, 0, 0.08, 'triangle'], [659, 0.09, 0.08, 'triangle'], [784, 0.18, 0.14, 'triangle']],
  night: [[392, 0, 0.3, 'sine'], [294, 0.3, 0.5, 'sine']],
  day: [[440, 0, 0.15, 'sine'], [554, 0.15, 0.15, 'sine'], [659, 0.3, 0.3, 'sine']],
  win: [[523, 0, 0.12, 'square'], [659, 0.12, 0.12, 'square'], [784, 0.24, 0.12, 'square'], [1047, 0.36, 0.3, 'square']],
  lose: [[392, 0, 0.2, 'triangle'], [330, 0.2, 0.2, 'triangle'], [262, 0.4, 0.4, 'triangle']],
  join: [[660, 0, 0.08, 'sine'], [990, 0.08, 0.12, 'sine']],
  dice: [[220, 0, 0.04, 'square'], [260, 0.06, 0.04, 'square'], [200, 0.12, 0.04, 'square'], [300, 0.19, 0.05, 'square']],
  slap: [[140, 0, 0.12, 'sawtooth'], [90, 0.02, 0.15, 'square']],
  tick: [[1200, 0, 0.03, 'square']],
  flip: [[500, 0, 0.05, 'triangle'], [750, 0.05, 0.05, 'triangle']],
  bell: [[1046, 0, 0.25, 'sine'], [1568, 0, 0.18, 'sine']],
};

export function sound(name) {
  window.fxLog?.push(name); // test hook for browser checks
  if (isMuted() || !ctx || !SOUNDS[name]) return;
  const t0 = ctx.currentTime;
  for (const [f, at, len, type] of SOUNDS[name]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.15, t0 + at);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + at + len);
    o.connect(g).connect(ctx.destination);
    o.start(t0 + at); o.stop(t0 + at + len);
  }
}

export function buzz() {
  // Browsers block vibration before the first tap and log an error.
  if (!isMuted() && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(80);
}

export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#f0b429', '#2f9e6e', '#c2414b', '#4c8cf5', '#f1eef7'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.5 + 's';
    document.body.append(p);
    setTimeout(() => p.remove(), 2600);
  }
}

// A short one-shot animation on the game area for some cues (see .game.fx-* in app.css).
const FX = { boom: 'shake', slap: 'flash', dice: 'roll', turn: 'pulse', win: 'glow' };
function animate(c) {
  const el = document.querySelector('.game');
  if (!FX[c] || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.classList.remove('fx-' + FX[c]);
  void el.offsetWidth; // restart the animation if it is already running
  el.classList.add('fx-' + FX[c]);
  setTimeout(() => el.classList.remove('fx-' + FX[c]), 700);
}

// Play the cues a game computed; the turn cue also vibrates, a win also throws confetti.
export function play(cues) {
  for (const c of cues) {
    sound(c);
    animate(c);
    if (c === 'turn' || c === 'boom' || c === 'slap') buzz();
    if (c === 'win') confetti();
  }
}
