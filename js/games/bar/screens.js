// Quán Nói Dối screens, plugged into the Góc Tiệc screen (fun/ui.js RENDER). Pictures are drawn SVG, no emoji.
import { h } from '../../ui.js';
import { showdown } from './showdown.js';
import { cardEl } from '../deck/ui.js';
import { JOKER } from '../deck/cards.js';
import { faceOf, isTrue } from '../fun/bluffdeck.js';
import { SLOTS } from '../fun/trap.js';
import { HAND_NAME, valid as bpValid, beats as bpBeats, bidText } from '../fun/bluffpoker.js';
import { CLAIM, blockers, nameOf } from '../fun/roles.js';
import { HAND_NAME as PK_NAME } from '../deck/poker.js';
import { MAX_STAKE } from '../fun/gunpoker.js';
import { pokerHelp } from '../deck/poker-help.js';

// Stake shown as drawn brass rounds, one per bullet.
const bullets = (n) => svg('bullets', `Mức đạn ${n}`, `<svg viewBox="0 0 ${n * 12} 30" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<g transform="translate(${i * 12} 0)"><path d="M2 12q4-10 8 0v15H2z" class="bl-tip"/><rect x="2" y="18" width="8" height="9" class="bl-case"/></g>`).join('')}</svg>`);

// Role cards for Mạo danh: one line drawing per role on a 40x40 grid.
const ROLE_ART = {
  chief: '<path d="M6 20 20 8l14 12"/><path d="M10 20v14h20V20"/><path class="ra" d="M17 34v-9h6v9"/>',
  thief: '<path class="ra" d="M5 17q15-7 30 0-2 9-10 7-5-4-10 0-8 2-10-7z"/><circle cx="14" cy="18" r="2.2"/><circle cx="26" cy="18" r="2.2"/>',
  merchant: '<path d="M20 7v26M11 33h18M8 13h24"/><path class="ra" d="M8 13 4 22h8zM32 13l-4 9h8z"/>',
  witch: '<path d="M7 32h26"/><path class="ra" d="M12 32 20 6l8 26"/><path d="M15 24h10"/>',
  healer: '<path d="M20 34V14"/><path class="ra" d="M20 23q-10-2-10-12 10 2 10 12zM20 18q10-2 10-12-10 2-10 12z"/>',
};
const COURT_ART = {
  chief: '<path d="M6 34h28M9 34V18h22v16M4 18 20 7l16 11z"/><circle class="ra" cx="20" cy="26" r="5"/><path class="ra" d="M18 24h4v4h-4z"/>',
  thief: '<path d="M10 24q0-14 10-14t10 14v3H10z"/><path class="ra" d="M20 10V3l7 3-7 3"/><path d="M10 27l-2 8h7l1-5h8l1 5h7l-2-8"/>',
  merchant: '<path d="M10 8h18v24H10z"/><path d="M10 8q-5 0-5 4h5M28 32q5 0 5-4h-5"/><path class="ra" d="M14 14h10M14 19h10M14 24h6"/>',
  witch: '<path class="ra" d="M31 5 17 21l3 3L35 9z"/><path d="M13 19l8 8M16 24 6 34"/><path d="M6 12q6-4 10 0"/>',
  healer: '<path d="M8 18h24q0 12-9 14h-6Q8 30 8 18z"/><path class="ra" d="M22 18 31 6M14 24h12M20 21v7"/>',
};
const COURT_POWER = { chief: 'Thu mỗi người 1 xu. Chặn xin trợ cấp.', thief: 'Được 2 xu, một người mất 1 xu.', merchant: 'Đổi bài.', witch: 'Trả 3 xu: ám sát một người.', healer: 'Xem trộm một lá. Chặn ám sát.' };
let court = false; // which role set the current game shows
const ROLE_POWER = { chief: 'Thu thuế 3 xu. Chặn xin trợ cấp.', thief: 'Trộm 2 xu. Chặn trộm.', merchant: 'Đổi bài. Chặn trộm.', witch: 'Trả 3 xu: yểm bùa một người.', healer: 'Chặn yểm bùa.' };
function roleCard(role, props = {}) {
  const art = h('span', { class: 'ra-art', 'aria-hidden': 'true' });
  art.innerHTML = `<svg viewBox="0 0 40 40">${(court ? COURT_ART : ROLE_ART)[role]}</svg>`; // fixed markup
  return h(props.onclick ? 'button' : 'span', { class: `rolecard r-${role}${props.up ? ' up' : ''}${props.sel ? ' sel' : ''}`, 'aria-pressed': props.sel ? 'true' : null, onclick: props.onclick ?? null, 'aria-label': nameOf(court, role) },
    art, h('strong', {}, nameOf(court, role)), props.small ? null : h('small', {}, (court ? COURT_POWER : ROLE_POWER)[role]));
}
const roleBack = () => h('span', { class: 'rolecard back', role: 'img', 'aria-label': 'Lá úp' });

const svg = (cls, label, markup) => { const s = h('span', { class: cls, role: 'img', 'aria-label': label }); s.innerHTML = markup; return s; }; // fixed markup, no user text

// Revolver cylinder seen from the back: 6 chambers in a ring, fired ones dark; a hit shows a red flash.
export function trapBox(left, out, spin) {
  const fired = SLOTS - left;
  let ch = '';
  for (let i = 0; i < SLOTS; i++) {
    const a = (i * Math.PI * 2) / SLOTS - Math.PI / 2;
    ch += `<circle cx="${(15 + 9 * Math.cos(a)).toFixed(1)}" cy="${(15 + 9 * Math.sin(a)).toFixed(1)}" r="3.6" class="${i < fired ? 'tb-open' : 'tb-shut'}"/>`;
  }
  const hit = out ? '<path class="tb-snap" d="M15 1v6M15 23v6M1 15h6M23 15h6M5 5l4 4M21 21l4 4M25 5l-4 4M5 25l4-4"/>' : '';
  return svg('trapbox' + (out ? ' out' : '') + (spin ? ' spin' : ''), out ? 'Đã trúng đạn' : `Khẩu súng còn ${left} ổ chưa bắn`,
    `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" class="tb-wood"/><circle cx="15" cy="15" r="2.4" class="tb-open"/>${ch}${hit}</svg>`);
}

// The Bài nói dối deck drawn with the normal card faces: K, Q, A in four suits, plus the Joker.
const RANK = { K: 10, Q: 9, A: 11 };
const face = (c) => (faceOf(c) === 'J' ? JOKER : RANK[faceOf(c)] * 4 + (c % 4));
const tableCard = (t) => RANK[t] * 4 + 3;

export function barScreens({ you, name, send, render, uid, done, die }) {
  let sel = [], bt = 1, br = 2, br2 = 3; // bt/br/br2: the Poker nói dối bid being built
  let aim = null, keep = []; // Mạo danh: the action waiting for a target, the cards chosen while swapping
  let drop = [], raiseTo = 2; // Poker đạn: cards picked to swap, the raise level being chosen

  const seatsRow = (v) => h('div', { class: 'bar-seats' }, Object.keys(v.traps).map((u) =>
    h('div', { class: 'bar-seat' + (u === v.turn ? ' turn' : '') + (v.out.includes(u) ? ' gone' : '') },
      h('strong', {}, you(u)), h('small', {}, v.out.includes(u) ? 'bị loại' : `${v.counts[u]} lá`), trapBox(v.traps[u], v.out.includes(u)))));

  function bluffdeck(v, me) {
    const my = me?.waiting && v.hand;
    sel = my ? sel.filter((c) => v.hand.includes(c)) : [];
    const toggle = (c) => { sel = sel.includes(c) ? sel.filter((x) => x !== c) : sel.length < 3 ? [...sel, c] : sel; render(); };
    const r = v.reveal;
    return [
      h('div', { class: 'box bar-table' },
        h('div', { class: 'bar-claim' }, h('small', {}, 'Lá bàn vòng này'), cardEl(tableCard(v.table)), h('small', {}, 'Joker tính là lá bàn')),
        h('div', { class: 'bar-pile' }, h('small', {}, `Giữa bàn: ${v.pile} lá úp`),
          h('div', { class: 'hand dhand small' }, Array.from({ length: Math.min(v.pile, 8) }, () => h('span', { class: 'dcard back', 'aria-hidden': 'true' }))),
          v.last ? h('p', {}, `${you(v.last.u)} vừa úp ${v.last.n} lá và nói là ${v.table}`) : h('p', { class: 'muted' }, 'Chưa ai úp bài vòng này'))),
      seatsRow(v),
      v.hand && h('div', { class: 'box' },
        h('p', { class: 'muted' }, !v.hand.length ? 'Bạn đã hết bài vòng này.' : my ? (v.must ? 'Không ai còn bài, bạn phải bắt.' : 'Chạm 1-3 lá để úp, hoặc bắt người vừa úp.') : 'Bài của bạn:'),
        h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(face(c), my && !v.must ? { sel: sel.includes(c), onclick: () => toggle(c) } : {}))),
        my && h('div', { class: 'row' },
          !v.must && h('button', { class: 'primary', disabled: !sel.length, onclick: () => { const ids = sel; sel = []; send({ kind: 'play', ids }); } }, sel.length ? `Úp ${sel.length} lá, nói là ${v.table}` : 'Chọn lá để úp'),
          v.last && h('button', { class: 'danger', onclick: () => send({ kind: 'call' }) }, `Bắt! ${name(v.last.u)} nói dối`))),
      r && h('div', { class: 'box' },
        h('p', { class: 'muted' }, `Lần bắt trước: lá bàn ${r.table}. ${you(r.caller)} bắt ${you(r.by)}. ${r.liar ? 'Có lá sai, bắt đúng.' : 'Toàn lá thật, bắt sai.'}`),
        h('div', { class: 'hand dhand small' }, r.cards.map((c) => cardEl(face(c)))),
        h('p', {}, `${you(r.loser)} bóp cò: ${r.caught ? 'trúng đạn, bị loại.' : `thoát, còn ${r.left} ổ.`}`)),
    ];
  }

  const RN = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] ?? String(r);
  const rankSelect = (label, value, set) => h('label', {}, label, h('select', { onchange: (e) => { set(Number(e.target.value)); render(); } },
    Array.from({ length: 13 }, (_, i) => i + 2).map((r) => h('option', { value: r, selected: r === value }, RN(r)))));

  function bluffpoker(v, me) {
    const my = me?.waiting && v.hand;
    const b = { type: bt, r: br, ...(bt === 2 || bt === 6 ? { r2: br2 } : {}) };
    const ok = bpValid(b) && bpBeats(b, v.bid);
    const r = v.reveal;
    return [
      h('div', { class: 'box bar-table' },
        h('div', { class: 'bar-pile' }, h('small', {}, `Cả bàn có ${v.total} lá úp`),
          v.bid ? h('h2', {}, `${you(v.bid.u)} hô: ${bidText(v.bid)}`) : h('p', { class: 'muted' }, 'Chưa ai hô vòng này'))),
      seatsRow(v),
      v.hand && h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Bài của bạn'), h('div', { class: 'hand dhand' }, v.hand.map((c) => cardEl(c)))),
      my && h('div', { class: 'box' },
        h('p', { class: 'muted' }, v.bid ? 'Hô một tay cao hơn có trong bài cả bàn gộp lại, hoặc bắt.' : 'Hô một tay mà bạn nghĩ có trong bài cả bàn gộp lại.'),
        h('div', { class: 'row' },
          h('label', {}, 'Loại tay', h('select', { onchange: (e) => { bt = Number(e.target.value); render(); } },
            HAND_NAME.map((t, i) => h('option', { value: i, selected: i === bt }, t)))),
          rankSelect(bt === 4 || bt === 8 ? 'Tới lá' : bt === 5 ? 'Lá cao' : bt === 6 ? 'Ba lá' : 'Lá', br, (x) => { br = x; }),
          (bt === 2 || bt === 6) && rankSelect(bt === 6 ? 'Đôi lá' : 'Đôi thứ hai', br2, (x) => { br2 = x; })),
        h('div', { class: 'row' },
          h('button', { class: 'primary', disabled: !ok, onclick: () => send({ kind: 'bid', ...b }) }, ok ? `Hô ${bidText(b)}` : bpValid(b) ? 'Phải cao hơn tay trước' : 'Tay này không hợp lệ'),
          v.bid && h('button', { class: 'danger', onclick: () => send({ kind: 'call' }) }, `Bắt! ${name(v.bid.u)} nói dối`))),
      r && h('div', { class: 'box' },
        h('p', { class: 'muted' }, `Lần bắt trước: ${you(r.bid.u)} hô ${bidText(r.bid)}. ${r.exists ? 'Có tay đó, bắt sai.' : 'Không có tay đó, bắt đúng.'}`),
        Object.entries(r.hands).map(([u, cs]) => h('div', { class: 'row' }, h('strong', {}, you(u)), h('div', { class: 'hand dhand small' }, cs.map((c) => cardEl(c))))),
        h('p', {}, `${you(r.loser)} bóp cò: ${r.caught ? 'trúng đạn, bị loại.' : `thoát, còn ${r.left} ổ.`}`)),
    ];
  }

  const actName = (k) => (court ? { steal: 'Ra trận', hex: 'Ám sát', peek: 'Xem trộm một lá' } : { steal: 'Trộm 2 xu', hex: 'Yểm bùa' })[k] ?? 'Trục xuất';
  const actLine = (p) => `${you(p.actor)} ${(court ? { aid: 'xin trợ cấp 2 xu', tax: 'nói là Quan thuế, thu mỗi người 1 xu', steal: `nói là Tướng quân, đánh ${you(p.target)}`, swap: 'nói là Sứ thần, đổi bài', hex: `nói là Thích khách, ám sát ${you(p.target)}`, peek: `nói là Thái y, xem trộm một lá của ${you(p.target)}` } : { aid: 'xin trợ cấp 2 xu', tax: 'nói là Trưởng làng, thu thuế 3 xu', steal: `nói là Kẻ trộm, trộm xu của ${you(p.target)}`, swap: 'nói là Thương nhân, đổi bài', hex: `nói là Phù thủy, yểm bùa ${you(p.target)}` })[p.kind]}`;

  function roles(v, me) {
    court = v.court;
    const my = me?.waiting, myCards = me ? v.cards[uid] : null;
    const live = Object.keys(v.cards).filter((u) => !v.out.includes(u));
    const others = live.filter((u) => u !== v.turn);
    if (v.phase !== 'act' || !my) aim = null;
    if (v.phase !== 'swap') keep = [];
    const p = v.pending;
    let panel = null;
    if (my && v.phase === 'act') {
      const c = v.coins[v.turn];
      if (aim) panel = [h('p', {}, `${actName(aim)}: chọn người`), h('div', { class: 'row' }, others.map((u) => h('button', { onclick: () => { const k = aim; aim = null; send({ kind: k, target: u }); } }, name(u))), h('button', { onclick: () => { aim = null; render(); } }, 'Thôi'))];
      else if (c >= 10) panel = [h('p', {}, 'Bạn có từ 10 xu, phải trục xuất một người.'), h('button', { class: 'primary', onclick: () => { aim = 'banish'; render(); } }, 'Trục xuất (7 xu)')];
      else {
        // each action says whose power it is and whether you really hold that role
        const have = (r) => myCards.some((x) => !x.up && x.role === r);
        const job = (title, what, role, on, off) => h('button', { class: 'va-act' + (role && have(role) ? ' real' : ''), disabled: !!off, onclick: on },
          h('strong', {}, title), h('span', {}, what), h('small', {}, off || (!role ? 'Ai cũng làm được' : have(role) ? 'Bạn có lá này, cứ làm' : 'Bạn không có lá này, làm là nói dối')));
        const pickWho = (k) => () => { aim = k; render(); };
        panel = [h('h3', {}, 'Tới lượt bạn: bấm một việc'), h('div', { class: 'va-acts' },
          job('Lấy 1 xu', 'Không ai cản được', null, () => send({ kind: 'income' })),
          job('Xin trợ cấp', `Lấy 2 xu, ${nameOf(court, 'chief')} được chặn`, null, () => send({ kind: 'aid' })),
          job(nameOf(court, 'chief'), court ? 'Thu mỗi người 1 xu' : 'Thu thuế 3 xu', 'chief', () => send({ kind: 'tax' })),
          job(nameOf(court, 'thief'), court ? 'Được 2 xu, một người mất 1 xu' : 'Trộm 2 xu của một người', 'thief', pickWho('steal')),
          court && job('Thái y', 'Xem trộm một lá của một người', 'healer', pickWho('peek')),
          job(nameOf(court, 'merchant'), 'Đổi bài với chồng giữa', 'merchant', () => send({ kind: 'swap' })),
          job(nameOf(court, 'witch'), 'Trả 3 xu, một người mất 1 lá', 'witch', pickWho('hex'), c < 3 && `Cần 3 xu, bạn có ${c}`),
          job('Trục xuất', 'Trả 7 xu, một người mất 1 lá', null, pickWho('banish'), c < 7 && `Cần 7 xu, bạn có ${c}`))];
      }
    } else if (my && v.phase === 'react') {
      const blocks = blockers(court, p.kind).filter(() => p.kind === 'aid' || p.target === uid);
      panel = [h('p', {}, actLine(p)), h('div', { class: 'row wrap' },
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Để yên'),
        CLAIM[p.kind] && h('button', { class: 'danger', onclick: () => send({ kind: 'challenge' }) }, `Bắt! Không phải ${nameOf(court, CLAIM[p.kind])}`),
        blocks.map((r) => h('button', { onclick: () => send({ kind: 'block', role: r }) }, `Chặn: tôi là ${nameOf(court, r)}`)))];
    } else if (my && v.phase === 'blockReact') {
      panel = [h('p', {}, `${you(v.block.by)} nói là ${nameOf(court, v.block.role)} và chặn lại.`), h('div', { class: 'row' },
        h('button', { onclick: () => send({ kind: 'pass' }) }, 'Để yên'),
        h('button', { class: 'danger', onclick: () => send({ kind: 'challenge' }) }, `Bắt! Không phải ${nameOf(court, v.block.role)}`))];
    } else if (my && v.phase === 'lose') {
      panel = [h('p', {}, 'Bạn phải mất 1 lá. Chạm lá muốn lật ngửa.')];
    } else if (my && v.phase === 'swap') {
      const n = (myCards ?? []).filter((c) => !c.up).length;
      panel = [h('p', {}, `Chọn ${n} lá để giữ, các lá còn lại trả về chồng.`),
        h('div', { class: 'rolecards' }, v.swapOpts.map((r, i) => roleCard(r, { sel: keep.includes(i), onclick: () => { keep = keep.includes(i) ? keep.filter((x) => x !== i) : keep.length < n ? [...keep, i] : keep; render(); } }))),
        h('button', { class: 'primary', disabled: keep.length !== n, onclick: () => { const k = keep; keep = []; send({ kind: 'swap', keep: k }); } }, 'Giữ các lá này')];
    }
    const status = !p ? `${you(v.turn)} đang chọn việc` : v.phase === 'blockReact' ? `${you(v.block.by)} chặn bằng ${nameOf(court, v.block.role)}. Chờ xem có ai bắt không.` : v.phase === 'lose' ? `${you(v.losing)} đang chọn lá để mất` : v.phase === 'swap' ? `${you(p.actor)} đang đổi bài` : `${actLine(p)}. Chờ xem có ai bắt hay chặn không.`;
    return [
      h('div', { class: 'box bar-table' }, h('div', { class: 'bar-pile' }, h('small', {}, `Chồng giữa: ${v.deck} lá`), h('p', {}, status))),
      myCards && h('div', { class: 'box' }, h('p', { class: 'muted' }, 'Lá của bạn'), h('div', { class: 'rolecards' }, myCards.map((c, i) =>
        roleCard(c.role, { up: c.up, onclick: my && v.phase === 'lose' && !c.up ? () => send({ kind: 'lose', i }) : null })))),
      // below the player's own cards, so nothing above moves when a turn begins
      panel && h('div', { class: 'box va-panel' }, panel),
      v.peek && h('p', { class: 'box' }, `Bạn đã xem trộm: ${you(v.peek.u)} có lá ${nameOf(court, v.peek.role)} (lúc đó).`),
      h('div', { class: 'bar-seats' }, Object.keys(v.cards).map((u) => h('div', { class: 'bar-seat' + (u === v.turn ? ' turn' : '') + (v.out.includes(u) ? ' gone' : '') },
        h('strong', {}, you(u)), h('small', {}, v.out.includes(u) ? 'bị loại' : `${v.coins[u]} xu`),
        h('div', { class: 'rolecards small' }, v.cards[u].map((c) => (c.up ? roleCard(c.role, { up: true, small: true }) : u === uid && c.role ? roleCard(c.role, { small: true }) : roleBack()))),
        v.traps && trapBox(v.traps[u], v.out.includes(u))))),
    ];
  }

  function gunpoker(v, me) {
    const my = me?.waiting && v.hand;
    if (v.phase !== 'draw' || !my) drop = [];
    raiseTo = Math.min(MAX_STAKE, Math.max(raiseTo, v.stake + 1));
    const r = v.reveal;
    const step = { bet1: 'Vòng cược 1', draw: 'Đổi bài', bet2: v.holdem ? 'Đã lật 3 lá, cược tiếp' : 'Vòng cược 2', bet3: 'Đã lật lá thứ tư, cược tiếp', bet4: 'Đã lật lá thứ năm, cược lần cuối' }[v.phase];
    const blank = () => h('span', { class: 'gp-slot', 'aria-hidden': 'true' });
    return [
      h('div', { class: 'box bar-table' },
        h('div', { class: 'bar-claim' }, h('small', {}, 'Mức đạn'), bullets(v.stake), h('strong', {}, `${v.stake} viên`)),
        h('div', { class: 'bar-pile' }, h('small', {}, step), h('p', {}, v.turn ? `${you(v.turn)} đang ${v.phase === 'draw' ? 'đổi bài' : 'cược'}` : ''),
          h('p', { class: 'muted' }, 'Ngửa bài: ai không có tay cao nhất thì bóp cò đúng bằng mức đạn.'))),
      v.holdem && h('div', { class: 'box gp-table' }, h('b', {}, 'Bài trên bàn'),
        h('div', { class: 'gp-board' }, Array.from({ length: 5 }, (_, i) => (i < v.board.length ? cardEl(v.board[i]) : blank())))),
      seatsRow({ ...v, turn: v.turn }),
      v.hand && h('div', { class: 'box' },
        h('p', { class: 'muted' }, my && v.phase === 'draw' ? 'Chạm các lá muốn đổi, rồi bấm Đổi.' : v.holdem ? 'Bài của bạn. Ghép với 5 lá trên bàn để được tay cao nhất.' : 'Bài của bạn'),
        h('div', { class: 'hand dhand' }, v.hand.map((c, i) => cardEl(c, my && v.phase === 'draw' ? { sel: drop.includes(i), onclick: () => { drop = drop.includes(i) ? drop.filter((x) => x !== i) : [...drop, i]; render(); } } : {}))),
        my && v.phase === 'draw' && h('button', { class: 'primary', onclick: () => { const d = drop; drop = []; send({ kind: 'draw', drop: d }); } }, drop.length ? `Đổi ${drop.length} lá` : 'Giữ nguyên bài'),
        my && v.phase !== 'draw' && h('div', { class: 'row wrap' },
          h('button', { class: 'primary', onclick: () => send({ kind: 'call' }) }, `Theo ${v.stake} viên`),
          v.stake < MAX_STAKE && h('label', {}, 'Tố lên', h('select', { onchange: (e) => { raiseTo = Number(e.target.value); render(); } },
            Array.from({ length: MAX_STAKE - v.stake }, (_, i) => v.stake + 1 + i).map((n) => h('option', { value: n, selected: n === raiseTo }, `${n} viên`)))),
          v.stake < MAX_STAKE && h('button', { onclick: () => send({ kind: 'raise', to: raiseTo }) }, `Tố ${raiseTo} viên`),
          h('button', { class: 'danger', onclick: () => send({ kind: 'fold' }) }, 'Bỏ bài (bóp cò 1 lần)'))),
      v.hand && pokerHelp({ hand: v.hand, board: v.board, shared: v.holdem ? 5 : 0, foes: Object.keys(v.counts).filter((u) => u !== uid && v.counts[u] && !v.out.includes(u) && !v.folded.includes(u)).length, cardEl }),
      r && h('div', { class: 'box' },
        h('p', { class: 'muted' }, `Vòng trước, mức đạn ${r.stake}. ${r.winners.map(you).join(', ')} an toàn.`),
        r.board?.length > 0 && h('div', { class: 'row' }, h('strong', {}, 'Trên bàn'), h('div', { class: 'hand dhand small' }, r.board.map((c) => cardEl(c)))),
        Object.entries(r.hands).map(([u, cs]) => h('div', { class: 'row' }, h('strong', {}, you(u)), h('small', {}, PK_NAME[r.type[u]]), h('div', { class: 'hand dhand small' }, cs.map((c) => cardEl(c))))),
        Object.entries(r.opened).map(([u, o]) => h('p', {}, `${you(u)} bóp cò ${o.opens} lần: ${o.caught ? 'trúng đạn, bị loại.' : `thoát, còn ${o.left} ổ.`}`))),
    ];
  }
  // ---------- a catch, step by step ----------
  const row = (u, ...kids) => h('div', { class: 'row stage-row' }, h('strong', {}, you(u)), ...kids);
  const handRow = (u, cs, note) => row(u, note && h('small', {}, note), h('div', { class: 'hand static dhand small' }, cs.map((c) => cardEl(c))));
  const draw = {
    bluffdeck(s, v) {
      const r = v.reveal, n = s.k === 'catch' ? 0 : s.k === 'card' ? s.n : r.cards.length;
      const cards = h('div', { class: 'stage-cards' }, r.cards.map((c, i) => (i < n ? h('span', { class: `stage-card ${isTrue(c, r.table) ? 'true' : 'false'}${s.k === 'card' && i === n - 1 ? ' turn-up' : ''}` }, cardEl(face(c))) : h('span', { class: 'dcard back', 'aria-hidden': 'true' }))));
      if (s.k === 'round') return { title: 'Vòng mới', body: [h('div', { class: 'stage-cards' }, cardEl(tableCard(v.table))), h('p', {}, `Lá bàn là ${v.table}. ${you(v.turn)} đi trước.`)] };
      if (s.k === 'verdict') return { tone: r.liar ? ' lie' : ' truth', title: r.liar ? `${you(r.by)} nói dối!` : `${you(r.by)} nói thật!`, body: [cards, h('p', {}, r.liar ? `Bắt đúng. ${you(r.loser)} phải bóp cò.` : `Bắt sai. ${you(r.loser)} phải bóp cò.`)] };
      return { title: `${you(r.caller)} bắt ${you(r.by)}!`, body: [cards, h('p', {}, `${you(r.by)} úp ${r.cards.length} lá và nói là ${r.table}`)] };
    },
    bluffpoker(s, v) {
      const r = v.reveal;
      if (s.k === 'round') return { title: 'Vòng mới', body: h('p', {}, `Chia bài mới. ${you(v.turn)} hô trước.`) };
      if (s.k === 'catch') return { title: `${you(r.caller)} bắt ${you(r.bid.u)}!`, body: h('p', {}, `${you(r.bid.u)} đã hô: ${bidText(r.bid)}`) };
      const hands = Object.entries(r.hands).map(([u, cs]) => handRow(u, cs));
      return s.k === 'hands' ? { title: `Có ${bidText(r.bid)} không?`, body: hands } : { tone: r.exists ? ' truth' : ' lie', title: r.exists ? 'Có thật!' : 'Không có!', body: [hands, h('p', {}, `${r.exists ? 'Bắt sai' : 'Bắt đúng'}. ${you(r.loser)} phải bóp cò.`)] };
    },
    gunpoker(s, v) {
      const r = v.reveal;
      if (s.k === 'round') return { title: 'Vòng mới', body: h('p', {}, `${r.winners.map(you).join(', ')} an toàn. Chia bài mới.`) };
      return { title: 'Ngửa bài!', body: [r.board?.length > 0 && h('div', { class: 'row stage-row' }, h('strong', {}, 'Trên bàn'), h('div', { class: 'hand static dhand small' }, r.board.map((c) => cardEl(c)))),
        Object.entries(r.hands).map(([u, cs]) => handRow(u, cs, PK_NAME[r.type[u]])), h('p', {}, `${r.winners.map(you).join(', ')} cao nhất, an toàn. Mức đạn ${r.stake}.`)] };
    },
    liardice(s, v) {
      const r = v.reveal, f = die[r.bid.face];
      if (s.k === 'round') return { title: 'Vòng mới', body: h('p', {}, `Đổ lại xúc xắc. ${you(v.turn)} cược trước.`) };
      if (s.k === 'catch') return { title: `${you(r.caller)} bắt ${you(r.bid.u)}!`, body: h('p', {}, `${you(r.bid.u)} đã cược: ít nhất ${r.bid.count} con ${f}`) };
      const rows = Object.entries(r.dice).map(([u, ds]) => row(u, h('span', { class: 'dice stage-dice' }, ds.map((d) => h('span', { class: d === r.bid.face ? 'on' : '' }, die[d])))));
      if (s.k === 'hands') return { title: `Đếm con ${f}`, body: rows };
      const ok = r.have >= r.bid.count;
      return { tone: ok ? ' truth' : ' lie', title: `Có ${r.have} con ${f}, cược ${r.bid.count}`, body: [rows, h('p', {}, `${ok ? 'Bắt sai' : 'Bắt đúng'}. ${you(r.loser)} ${v.traps ? 'phải bóp cò.' : 'mất 1 xúc xắc.'}`)] };
    },
  };
  const gun = (left, out, spin) => h('div', { class: 'stage-gun' }, trapBox(left, out, spin));
  const sd = showdown({ you, uid, draw, gun, render, done });
  const stageView = () => {
    const g = sd.guns();
    return [sd.stage(), Object.keys(g.traps).length > 0 && h('div', { class: 'bar-seats' }, Object.keys(g.traps).map((u) => h('div', { class: 'bar-seat' + (g.out.includes(u) ? ' gone' : '') }, h('strong', {}, you(u)), h('small', {}, g.out.includes(u) ? 'bị loại' : `còn ${g.traps[u]} ổ`), trapBox(g.traps[u], g.out.includes(u)))))];
  };

  return { screens: { bluffdeck, bluffpoker, roles, gunpoker }, show: { take: sd.take, busy: sd.busy, stop: sd.stop, view: stageView } };
}
