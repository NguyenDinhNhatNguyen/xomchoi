// Thư tay, TT1-TT8 in docs/deck-rules.md. Our own 16-card set; draw one, play one, keep the other.
export const id = 'letter';
export const name = 'Thư tay';
export const MIN = 2, MAX = 5;
const STAKE = 20;
// value: [name, copies, what it does]
export const CARDS = {
  1: ['Mõ làng', 5, 'Đoán lá của một người (từ 2 đến 8). Đúng thì người đó bị loại.'],
  2: ['Bà mối', 2, 'Hai người khác đổi lá cho nhau.'],
  3: ['Thầy đồ', 2, 'Xem lá của một người. Sau đó được đổi lá của mình với lá trên cùng chồng bài.'],
  4: ['Võ sĩ', 2, 'So lá với một người. Lá nhỏ hơn bị loại. Bằng nhau thì không sao.'],
  5: ['Lính canh', 2, 'Tới lượt sau của bạn, không ai chọn được bạn.'],
  6: ['Quan án', 1, 'Những người khác chuyền lá đang cầm sang người kế tiếp.'],
  7: ['Hoàng tử', 1, 'Đang cầm mà bị Mõ làng đoán trúng thì không bị loại, chỉ bỏ lá này và rút lá mới.'],
  8: ['Mật thư', 1, 'Đánh ra thì bị loại. Cầm tới cuối ván là lá lớn nhất.'],
};
const NEEDS = { 1: 1, 2: 2, 3: 1, 4: 1 }; // how many other players a card must choose

function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const inGame = (g) => g.seats.filter((u) => !g.out.includes(u));
export const choosable = (g, u) => inGame(g).filter((x) => x !== u && !g.safe.includes(x));

export function create(seats, opts = {}, rng = Math.random) {
  const deck = shuffle(Object.entries(CARDS).flatMap(([v, [, n]]) => Array(n).fill(Number(v))), rng);
  const aside = deck.pop(); // TT1: one card is set aside unseen
  const g = { seats: [...seats], deck, aside, hands: Object.fromEntries(seats.map((u) => [u, [deck.pop()]])), played: Object.fromEntries(seats.map((u) => [u, []])), out: [], safe: [], turn: 0, phase: 'play', peek: null, over: false, last: null };
  draw(g, seats[0]);
  return g;
}
function draw(g, u) { if (g.deck.length) g.hands[u].push(g.deck.pop()); else if (g.aside != null) { g.hands[u].push(g.aside); g.aside = null; } }
export const waitingOn = (g) => (g.over ? [] : [g.seats[g.turn]]);

function knockOut(g, u) { g.out.push(u); g.played[u].push(...g.hands[u]); g.hands[u] = []; }

function nextTurn(g) {
  if (inGame(g).length <= 1 || !g.deck.length) { g.over = true; return; } // TT7
  do g.turn = (g.turn + 1) % g.seats.length; while (g.out.includes(g.seats[g.turn]));
  const u = g.seats[g.turn];
  g.safe = g.safe.filter((x) => x !== u); // TT5: protection lasts until your own next turn
  g.phase = 'play';
  draw(g, u);
}

export function apply(g, u, act) {
  if (g.over || u !== g.seats[g.turn]) throw new Error('Chưa tới lượt bạn');
  if (g.phase === 'tutor') {
    if (act?.kind === 'swap' && g.deck.length) { g.deck.unshift(g.hands[u][0]); g.hands[u][0] = g.deck.pop(); }
    else if (act?.kind !== 'keep' && act?.kind !== 'swap') throw new Error('Giữ hoặc đổi lá');
    nextTurn(g);
    return { g, text: act.kind === 'swap' ? 'đổi lá với chồng bài' : null };
  }
  const i = Number(act?.i), v = g.hands[u][i];
  if (act?.kind !== 'play' || v == null) throw new Error('Chọn một lá để đánh');
  const others = choosable(g, u), t = act.target, t2 = act.target2;
  const need = NEEDS[v] ?? 0, can = others.length >= need;
  if (need && can && (!others.includes(t) || (need === 2 && (!others.includes(t2) || t2 === t)))) throw new Error('Chọn người hợp lệ');
  if (v === 1 && can && !(Number.isInteger(act.guess) && act.guess >= 2 && act.guess <= 8)) throw new Error('Đoán một số từ 2 đến 8');
  g.hands[u].splice(i, 1);
  g.played[u].push(v);
  g.peek = null;
  let text = `đánh ${CARDS[v][0]}`;
  const keep = g.hands[u];
  if (v === 8) { knockOut(g, u); text += ' và bị loại'; }
  else if (need && !can) text += ', không có ai để chọn';
  else if (v === 1) {
    const hit = g.hands[t][0] === act.guess;
    if (hit && g.hands[t][0] === 7) { g.played[t].push(7); g.hands[t] = []; draw(g, t); text += `, đoán trúng Hoàng tử của người kia nhưng Hoàng tử được thay lá`; }
    else if (hit) { knockOut(g, t); text += `, đoán trúng ${CARDS[act.guess][0]}`; }
    else text += `, đoán sai`;
  } else if (v === 2) { [g.hands[t], g.hands[t2]] = [g.hands[t2], g.hands[t]]; text += ', ghép đổi lá hai người'; }
  else if (v === 3) { g.peek = { by: u, u: t, v: g.hands[t][0] }; if (g.deck.length) { g.phase = 'tutor'; return { g, text }; } }
  else if (v === 4) {
    const a = keep[0], b = g.hands[t][0];
    g.peek = { by: u, u: t, v: b, duel: a };
    if (a < b) { knockOut(g, u); text += ', thua và bị loại'; } else if (b < a) { knockOut(g, t); text += ', thắng'; } else text += ', hòa';
  } else if (v === 5) { g.safe.push(u); }
  else if (v === 6) {
    const ring = choosable(g, u);
    if (ring.length > 1) { const cards = ring.map((x) => g.hands[x]); ring.forEach((x, k) => { g.hands[x] = cards[(k - 1 + ring.length) % ring.length]; }); }
  }
  g.last = { u, v, t: t ?? null };
  nextTurn(g);
  return { g, text };
}

// TT8: on timeout the machine plays the lower card at the first player it can choose, guessing 2.
export function timeout(g) {
  const u = g.seats[g.turn];
  if (g.phase === 'tutor') return apply(g, u, { kind: 'keep' });
  const h = g.hands[u], i = h[0] === 8 ? 1 : h[1] === 8 ? 0 : h[0] <= h[1] ? 0 : 1;
  const o = choosable(g, u);
  return apply(g, u, { kind: 'play', i, target: o[0], target2: o[1], guess: 2 });
}

// TT7: last one in, or the highest card when the deck runs out; ties go to the bigger played total.
export function winners(g) {
  const left = inGame(g);
  if (left.length === 1) return left;
  const key = (u) => [g.hands[u][0] ?? 0, g.played[u].reduce((a, b) => a + b, 0)];
  const best = left.map(key).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
  return left.filter((u) => key(u)[0] === best[0] && key(u)[1] === best[1]);
}

export function end(g) {
  if (!g.over) return null;
  const w = winners(g), share = Math.floor(STAKE / w.length), transfers = [];
  for (const u of g.seats) if (!w.includes(u)) w.forEach((x, i) => transfers.push([u, x, share + (i === 0 ? STAKE - share * w.length : 0)]));
  return { winner: w[0], transfers, text: inGame(g).length === 1 ? 'người cuối cùng còn lại' : `giữ ${CARDS[g.hands[w[0]][0]][0]}` };
}

export function view(g, u) {
  return {
    hand: u && g.hands[u] ? [...g.hands[u]] : null, played: g.played, out: g.out, safe: g.safe, deck: g.deck.length,
    turn: g.seats[g.turn], phase: g.phase, last: g.last,
    peek: u && g.peek?.by === u ? g.peek : null,
    totals: g.over ? Object.fromEntries(g.seats.map((x) => [x, g.out.includes(x) ? 'bị loại' : CARDS[g.hands[x][0]][0]])) : null,
  };
}
