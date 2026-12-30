// Hầm ngục, SO18-SO23 in docs/solo-rules.md. After Scoundrel by Zach Gage and Kurt Bieg.
import { deck, suit, pokerRank, red } from '../deck/cards.js';
import { fail } from './cards.js';

export const id = 'dungeon', name = 'Hầm ngục', undo = false, best = 'score';
export const HP = 20;
export const power = pokerRank; // 2..14, ace high
export const typeOf = (c) => (!red(c) ? 'monster' : suit(c) === 2 ? 'weapon' : 'potion');

function fill(s) { while (s.room.length < 4 && s.deck.length) s.room.push(s.deck.pop()); }
export function create(_mode, rng) {
  const s = { hp: HP, deck: deck(rng).filter((c) => !red(c) || pokerRank(c) <= 10), room: [], done: 0, ran: false, drank: false, weapon: null, slain: [], bonus: 0, said: null }; // SO18
  fill(s);
  return s;
}
export const canRun = (s) => !s.ran && !s.done && s.room.length === 4 && s.deck.length > 0;
export const canArm = (s, c) => s.weapon != null && (!s.slain.length || power(c) < power(s.slain.at(-1))); // SO21
export function act(state, a) {
  const s = structuredClone(state);
  if (status(s)) fail('Ván đã xong');
  if (a.kind === 'run') { // SO20
    if (!canRun(s)) fail('Không bỏ chạy được lúc này');
    s.deck.unshift(...s.room);
    s.room = [];
    s.ran = true;
    s.said = 'Bạn bỏ chạy, 4 lá về cuối hầm.';
    fill(s);
    return s;
  }
  const c = s.room[Number(a.i)];
  if (a.kind !== 'take' || c == null) fail('Chọn một lá trong phòng');
  s.bonus = 0;
  const t = typeOf(c), p = power(c);
  if (t === 'weapon') { s.weapon = c; s.slain = []; s.said = `Bạn cầm vũ khí ${p}.`; }
  else if (t === 'potion') { // SO22
    if (s.drank) s.said = 'Bình thứ hai trong phòng không có tác dụng.';
    else { const was = s.hp; s.hp = Math.min(HP, s.hp + p); s.said = `Bạn uống bình, thêm ${s.hp - was} máu.`; if (s.hp === HP) s.bonus = p; }
    s.drank = true;
  } else {
    const armed = !!a.armed;
    if (armed && !canArm(s, c)) fail('Vũ khí không đánh được con này');
    const hurt = armed ? Math.max(0, p - power(s.weapon)) : p;
    s.hp -= hurt;
    if (armed) s.slain.push(c);
    s.said = `Bạn hạ quái ${p}${armed ? ' bằng vũ khí' : ' tay không'}, ${hurt ? `mất ${hurt} máu` : 'không mất máu'}.`;
  }
  s.room.splice(Number(a.i), 1);
  s.done++;
  if (s.hp > 0 && (s.done === 3 && s.deck.length)) { Object.assign(s, { done: 0, ran: false, drank: false }); fill(s); }
  return s;
}
export const status = (s) => (s.hp <= 0 ? 'lost' : !s.deck.length && !s.room.length ? 'won' : null);
const monsters = (s) => [...s.deck, ...s.room].filter((c) => typeOf(c) === 'monster').reduce((n, c) => n + power(c), 0);
export const score = (s) => (s.hp <= 0 ? s.hp - monsters(s) : s.hp + (s.hp === HP ? s.bonus : 0)); // SO23
