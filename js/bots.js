// Bots: room members kept under rooms/$code/bots and played by the host device.
import * as net from './net.js';
import { h, icon } from './ui.js';
import { paused } from './clock.js';

export const isBot = (u) => typeof u === 'string' && u.startsWith('bot_');
export const LEVELS = [['easy', 'Dễ'], ['medium', 'Vừa'], ['hard', 'Khó']];
const NAMES = ['Bình', 'An', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nam', 'Phúc', 'Quân'];

export function addBot(code, players, level) {
  const used = new Set(Object.values(players).map((p) => p.name));
  const n = NAMES.find((x) => !used.has(`${x} (bot)`)) ?? `Số ${Object.keys(players).length + 1}`;
  const id = `bot_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
  return net.set(`rooms/${code}/bots/${id}`, { name: `${n} (bot)`, level, joinedAt: Date.now(), online: true });
}
export const removeBot = (code, id) => net.remove(`rooms/${code}/bots/${id}`);

// Lobby control for the host: pick a level, add a bot.
export function botControls(ctx) {
  let level = 'medium';
  return h('div', { class: 'row' },
    h('select', { 'aria-label': 'Mức của bot', onchange: (e) => { level = e.target.value; } },
      LEVELS.map(([k, t]) => h('option', { value: k, selected: k === level }, `Bot ${t.toLowerCase()}`))),
    h('button', { class: 'bot-add', 'aria-label': 'Thêm bot', title: 'Thêm bot', onclick: () => addBot(ctx.code, ctx.players(), level) }, icon('botAdd')));
}

// Runs step() a short while after each poke, one bot move at a time, so bots look like people thinking.
export function botRunner(step) {
  let t = null;
  const run = { // while the room is paused the bot waits and checks again
    poke() { if (!t) t = setTimeout(() => { t = null; if (paused()) run.poke(); else step(); }, 1600 + Math.random() * 1000); }, // slow enough for people to follow each move and its callout
    now() { if (!t) { if (paused()) run.poke(); else step(); } },
    stop() { clearTimeout(t); t = null; },
  };
  return run;
}
