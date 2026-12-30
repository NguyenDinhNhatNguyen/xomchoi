// Screens for the dice games. Each one takes (view, me) and returns nodes; choices not sent yet live in this closure.
import { h } from '../../ui.js';
import { sum } from './lib.js';
import { colScore } from './knuckle.js';
import { CATS, UPPER, options, upper } from './yacht.js';
import { setScore, picks, OPEN } from './farkle.js';
import { EVENTS, RUN_MAX, runScore } from './deca.js';
import * as QX from './qwixx.js';
import * as QO from './qwinto.js';
import { railsScreen } from './rails-ui.js';

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
// One drawn die. n = 0 is a die not rolled yet. props: tint, held, onclick, rolling, off, label
export function die(n, { tint = 'w', held, onclick, rolling, off, label, small } = {}) {
  const el = h(onclick ? 'button' : 'span', { class: `xd t-${tint}${held ? ' held' : ''}${rolling ? ' roll' : ''}${off ? ' off' : ''}${small ? ' sm' : ''}`, type: onclick ? 'button' : null, role: onclick ? null : 'img', 'aria-label': label ?? (n ? `Xúc xắc ${n}` : 'Xúc xắc chưa đổ'), 'aria-pressed': onclick && held != null ? String(!!held) : null, onclick: onclick ?? null });
  el.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect class="xb" x="1.500" y="1.500" width="37" height="37" rx="8"/><rect class="xf" x="4" y="3.500" width="32" height="31" rx="7"/>${PIPS[n].map((i) => `<circle class="xp" cx="${11 + (i % 3) * 9}" cy="${10 + Math.floor(i / 3) * 9}" r="${n === 1 ? 4.6 : 3.3}"/>`).join('')}</svg>`; // fixed markup
  return el;
}

export function diceScreens({ you, name, send, render, uid }) {
  let keep = [], stamp = '', thrown = '', pole = 3;
  // Forget choices made for an older throw; tell whether these dice were just thrown.
  const sync = (kind, v) => { const k = `${kind}:${v.n}:${v.turn}:${v.phase ?? ''}`; if (k !== stamp) { stamp = k; keep = []; } };
  const isNew = (kind, v) => { const k = `${kind}:${v.n}`, fresh = thrown !== '' && thrown !== k; thrown = k; return fresh; };
  const toggle = (i) => { keep = keep.includes(i) ? keep.filter((x) => x !== i) : [...keep, i]; render(); };
  const tray = (...kids) => h('div', { class: 'xd-tray' }, kids);
  const act = (...kids) => h('div', { class: 'row wrap xd-act' }, kids);
  const btn = (label, onclick, { main, off } = {}) => h('button', { class: main ? 'primary' : '', disabled: !!off, onclick }, label);
  const turnOf = (v) => (v.turn === uid ? 'Lượt của bạn' : `Lượt của ${name(v.turn)}`);

  // ---------- Phá cột ----------
  function knuckle(v, me) {
    const seats = Object.keys(v.cols), low = seats.includes(uid) ? uid : seats[0], up = seats.find((u) => u !== low), my = me?.waiting, fresh = isNew('knuckle', v);
    const board = (u, top) => h('div', { class: `kn-board${top ? ' top' : ''}${v.turn === u && me !== null ? ' turn' : ''}` },
      h('div', { class: 'kn-who' }, h('strong', {}, you(u)), h('span', {}, `${v.scores[u]} điểm`)),
      h('div', { class: 'kn-cols' }, v.cols[u].map((c, i) => {
        const open = my && u === uid && c.length < 3, hit = v.last?.hit && v.last.c === i && v.last.u !== u;
        const slots = [0, 1, 2].map((k) => (c[k] ? die(c[k], { tint: ['w', 'y', 'b'][c.filter((x) => x === c[k]).length - 1], rolling: fresh && v.last?.u === u && v.last.c === i && k === c.length - 1 }) : h('span', { class: 'kn-slot' })));
        if (top) slots.reverse();
        const pts = h('b', { class: 'kn-pts' }, String(colScore(c)));
        const kids = top ? [pts, slots] : [slots, pts];
        return h(open ? 'button' : 'div', { class: `kn-col${open ? ' open' : ''}${hit && fresh ? ' hit' : ''}`, 'aria-label': `Cột ${i + 1}, ${c.length ? c.join(', ') : 'trống'}, ${colScore(c)} điểm`, onclick: open ? () => send({ kind: 'put', c: i }) : null }, kids);
      })));
    return [h('div', { class: 'xd-table kn' }, board(up, true),
      me !== null && h('div', { class: 'kn-mid' }, h('span', {}, my ? 'Bạn đổ ra' : `${name(v.turn)} đổ ra`), die(v.die, { rolling: fresh }), h('span', {}, my ? 'chạm một cột của bạn' : 'đang chọn cột')),
      board(low, false))];
  }

  // ---------- Mười ba ô ----------
  function yacht(v, me) {
    sync('yacht', v);
    const my = me?.waiting, seats = Object.keys(v.cards), fresh = isNew('yacht', v), opt = my && v.rolls ? options(v.cards[uid], v.dice, v.bonus) : {};
    if (my && v.rolls && stamp !== yacht.at) { yacht.at = stamp; keep = v.rolls > 1 ? yacht.sent ?? [] : []; }
    const row = (c) => h('tr', {}, h('th', { scope: 'row' }, CATS[c]), seats.map((u) => {
      const got = v.cards[u][c], can = u === uid && Object.hasOwn(opt, c);
      return h('td', { class: (v.last?.u === u && v.last.cat === c ? 'new' : '') + (u === uid ? ' me' : '') }, got != null ? String(got) : can ? h('button', { class: opt[c] ? 'good' : 'zero', 'aria-label': `Ghi ${opt[c]} điểm vào ${CATS[c]}`, onclick: () => send({ kind: 'score', cat: c }) }, String(opt[c])) : '');
    }));
    const line = (label, f) => h('tr', { class: 'sum' }, h('th', { scope: 'row' }, label), seats.map((u) => h('td', {}, f(v.cards[u], u))));
    const dice = v.rolls ? v.dice : [0, 0, 0, 0, 0];
    return [
      me !== null && h('div', { class: 'xd-table' }, h('p', { class: 'xd-say' }, my ? (!v.rolls ? 'Bấm Đổ để bắt đầu lượt.' : v.rolls < 3 ? 'Chạm viên muốn giữ rồi đổ lại, hoặc chạm một ô sáng để ghi điểm.' : 'Hết lần đổ. Chạm một ô sáng để ghi điểm.') : turnOf(v)),
        tray(dice.map((n, i) => die(n, { held: my && v.rolls ? keep.includes(i) : null, rolling: fresh && !(yacht.sent ?? []).includes(i), onclick: my && v.rolls && v.rolls < 3 ? () => toggle(i) : null }))),
        my && v.rolls < 3 && act(btn(v.rolls ? `Đổ lại ${5 - keep.length} viên (còn ${3 - v.rolls} lần)` : 'Đổ 5 viên', () => { yacht.sent = v.rolls ? [...keep] : []; send({ kind: 'roll', keep }); }, { main: true, off: keep.length === 5 }))),
      h('div', { class: 'xd-scroll' }, h('table', { class: 'ya-card' },
        h('thead', {}, h('tr', {}, h('th', {}, ''), seats.map((u) => h('th', { scope: 'col', class: u === v.turn && me !== null ? 'turn' : '' }, you(u))))),
        h('tbody', {}, UPPER.map(row), line('Thưởng (cần 63)', (c) => (upper(c) >= 63 ? '+35' : `${upper(c)}/63`)), Object.keys(CATS).filter((c) => !UPPER.includes(c)).map(row),
          Object.values(v.cards).some((c) => c.extra) && line('Năm viên nữa', (c) => (c.extra ? `+${c.extra}` : '')), line('Tổng', (_c, u) => String(v.scores[u]))))),
    ];
  }

  // ---------- Đổ nữa không ----------
  function farkle(v, me) {
    sync('farkle', v);
    const my = me?.waiting, fresh = isNew('farkle', v), chosen = keep.map((i) => v.dice[i]), pts = setScore(chosen), at = v.acc + pts, left = v.left - keep.length || 6;
    const useful = my && v.phase === 'pick' ? new Set(picks(v.dice).flatMap((p) => p.idx)) : new Set();
    const short = my && !v.scores[uid] && at < OPEN;
    return [
      me !== null && h('div', { class: 'xd-table' },
        h('p', { class: 'xd-say' }, my ? (v.phase === 'start' ? 'Bấm Đổ 6 viên.' : 'Chạm các viên có điểm để giữ.') : turnOf(v)),
        v.last && v.phase === 'start' && h('div', { class: `fa-last${v.last.bust ? ' bad' : ''}` }, v.last.bust && h('div', { class: 'xd-mini' }, v.last.dice.map((d) => die(d, { small: true }))), h('span', {}, v.last.bust ? `${you(v.last.u)} đổ hụt, mất ${v.last.pts} điểm` : `${you(v.last.u)} ghi ${v.last.pts} điểm`)),
        tray((v.phase === 'start' ? Array(6).fill(0) : v.dice).map((n, i) => die(n, { held: useful.has(i) ? keep.includes(i) : null, off: my && v.phase === 'pick' && !useful.has(i), rolling: fresh && v.phase === 'pick', onclick: useful.has(i) ? () => toggle(i) : null }))),
        v.kept.length > 0 && h('div', { class: 'xd-kept' }, h('small', {}, 'Đã giữ'), v.kept.map((s) => h('div', { class: 'xd-mini' }, s.map((d) => die(d, { small: true }))))),
        h('p', { class: 'fa-pot' }, 'Điểm trong lượt: ', h('b', {}, String(v.acc)), pts > 0 && h('b', { class: 'plus' }, ` + ${pts}`)),
        my && (v.phase === 'start' ? act(btn('Đổ 6 viên', () => send({ kind: 'roll' }), { main: true })) : [
          act(btn(`Đổ tiếp ${left} viên`, () => send({ kind: 'keep', idx: keep, then: 'roll' }), { main: true, off: !pts }), btn(pts ? `Dừng, ghi ${at} điểm` : 'Dừng, ghi điểm', () => send({ kind: 'keep', idx: keep, then: 'bank' }), { off: !pts || short })),
          h('p', { class: 'xd-note' }, keep.length && !pts ? 'Trong các viên đang chọn có viên không ghi điểm.' : pts && short ? `Lần đầu ghi điểm cần ít nhất ${OPEN} điểm trong một lượt.` : '')])),
      h('div', { class: 'box fa-race' }, h('small', { class: 'muted' }, v.closer ? `${you(v.closer)} đã tới ${v.goal}. Mỗi người còn lại một lượt cuối.` : `Đích: ${v.goal} điểm`),
        Object.keys(v.scores).map((u) => h('div', { class: 'fa-lane' }, h('span', {}, you(u)), h('span', { class: 'fa-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.min(100, (v.scores[u] / v.goal) * 100)}%` })), h('b', {}, String(v.scores[u]))))),
      my && h('details', { class: 'box' }, h('summary', {}, 'Bảng điểm'), h('ul', { class: 'xd-list' }, ['Một viên 1: 100. Một viên 5: 50.', 'Ba viên 1: 300. Ba viên giống nhau khác: số đó x 100.', 'Bốn giống nhau 1000, năm 2000, sáu 3000.', 'Sảnh 1-6, ba đôi, bốn cộng một đôi: 1500. Hai bộ ba: 2500.'].map((t) => h('li', {}, t)))),
    ];
  }

  // ---------- Mười môn phối hợp ----------
  const HOW = {
    sets: (e) => `${e.sets > 1 ? `Đổ từng nhóm ${e.per} viên, đủ ${e.sets} nhóm.` : 'Đổ 5 viên một lúc.'} Được đổ lại tổng cộng 5 lần. ${e.plain ? 'Cộng hết các viên.' : 'Số 6 bị trừ 6 điểm.'}`,
    long: () => `Chạy đà: mỗi lần giữ ít nhất 1 viên, tổng không quá ${RUN_MAX}. Dừng lại thì nhảy bằng đúng số viên đã giữ, càng cao càng tốt.`,
    shot: () => 'Đổ từng viên, tối đa 8 viên. Ra số 1 là phạm quy. Dừng lúc nào cũng được.',
    height: (e) => (e.free ? 'Chọn số viên để đổ. Tổng phải bằng hoặc cao hơn mức, và không có số 1. Mỗi mức 3 lần.' : 'Đổ 5 viên, tổng phải bằng hoặc cao hơn mức. Mỗi mức 3 lần.'),
    freeze: (e) => `Mỗi lần đổ phải giữ ít nhất 1 viên số ${e.odd ? 'lẻ' : 'chẵn'}. Không có viên nào giữ được là phạm quy.`,
  };
  function deca(v, me) {
    sync('deca', v);
    const seats = Object.keys(v.marks), e = EVENTS[v.ev], t = v.t, my = me?.waiting, fresh = isNew('deca', v);
    const board = h('div', { class: 'xd-scroll' }, h('table', { class: 'ya-card de-card' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), seats.map((u) => h('th', { scope: 'col', class: u === v.turn ? 'turn' : '' }, you(u))))),
      h('tbody', {}, EVENTS.map((x, i) => h('tr', { class: i === v.ev ? 'now' : '' }, h('th', { scope: 'row' }, x.name), seats.map((u) => h('td', {}, v.marks[u][i] != null ? String(v.marks[u][i]) : i === v.ev && v.best[u] ? `(${v.best[u]})` : '')))),
        h('tr', { class: 'sum' }, h('th', { scope: 'row' }, v.medals ? 'Điểm huy chương' : 'Tổng'), seats.map((u) => h('td', {}, String(v.scores[u])))))));
    if (me === null || !e || !t) return [board];
    const free = e.type === 'freeze' || e.type === 'long', ok = (n) => e.type !== 'freeze' || n % 2 === e.odd;
    const canPick = my && free && !t.foul, got = keep.map((i) => t.cur[i]), now = sum(t.frozen) + sum(got);
    const run = e.type === 'long' && t.stage === 'run';
    const score = e.type === 'sets' ? runScore(t.frozen, e.plain) : sum(t.frozen);
    let ctl = null;
    if (my && t.foul) ctl = act(btn('Tiếp', () => send({ kind: 'next' }), { main: true }));
    else if (my && e.type === 'sets') ctl = act(btn(`Giữ, được ${runScore(t.cur, e.plain)}`, () => send({ kind: 'keep' }), { main: true }), btn(`Đổ lại (còn ${t.re} lần)`, () => send({ kind: 'roll' }), { off: !t.re }));
    else if (my && e.type === 'shot') ctl = act(btn(t.frozen.length ? 'Đẩy tiếp' : 'Đẩy viên đầu', () => send({ kind: 'roll' }), { main: true }), btn(`Dừng, được ${score}`, () => send({ kind: 'stop' }), { off: !t.frozen.length }));
    else if (my && e.type === 'height') ctl = [
      e.free && h('div', { class: 'row de-n' }, btn('Bớt', () => { pole = Math.max(1, pole - 1); render(); }, { off: pole < 2 }), h('strong', {}, `${pole} viên`), btn('Thêm', () => { pole = Math.min(8, pole + 1); render(); }, { off: pole > 7 })),
      act(btn(`Nhảy mức ${v.height}`, () => send({ kind: 'jump', n: e.free ? pole : 5 }), { main: true }), t.tries === 3 && btn('Bỏ qua mức này', () => send({ kind: 'skip' })), t.tries === 3 && btn('Dừng môn này', () => send({ kind: 'quit' })))];
    else if (canPick) ctl = act(
      btn(e.type === 'long' && !run ? (keep.length === t.cur.length ? `Giữ hết, được ${now}` : 'Giữ và đổ tiếp') : 'Giữ và đổ tiếp', () => send({ kind: 'freeze', idx: keep, then: 'roll' }), { main: true, off: !keep.length }),
      !(e.type === 'long' && !run) && btn(run ? `Nhảy với ${t.frozen.length + keep.length} viên` : `Dừng, được ${now}`, () => send({ kind: 'freeze', idx: keep, then: 'stop' }), { off: !keep.length || (run && now > RUN_MAX) }));
    const last = v.last && v.last.u !== v.turn && !t.foul ? v.last : null;
    const where = e.type === 'height' ? `Mức ${v.height}, còn ${t.tries} lần` : e.tries > 1 ? `Lượt thử ${v.attempt}/${e.tries}` : '';
    return [
      h('div', { class: 'xd-table de' },
        h('div', { class: 'de-head' }, h('span', { class: 'de-no' }, `${v.ev + 1}/10`), h('div', {}, h('strong', {}, e.name), h('small', {}, HOW[e.type](e)))),
        h('div', { class: 'de-sub' }, h('span', {}, turnOf(v)), h('b', {}, where)),
        last && h('p', { class: 'fa-last' }, `${you(last.u)}, ${EVENTS[last.ev].name}: ${last.pts == null ? (last.height ? `hỏng mức ${last.height}` : 'phạm quy') : last.height ? `qua mức ${last.pts}` : `${last.pts} điểm`}`),
        e.type !== 'height' && t.frozen.length > 0 && h('div', { class: 'xd-kept' }, h('small', {}, run ? `Đà: ${score}/${RUN_MAX}` : `Đã giữ: ${score}`), h('div', { class: 'xd-mini' }, t.frozen.map((d) => die(d, { small: true, off: e.type === 'sets' && d === 6 && !e.plain })))),
        run && keep.length > 0 && h('p', { class: `xd-note${now > RUN_MAX ? ' bad' : ''}` }, `Giữ thêm thì đà là ${now}${now > RUN_MAX ? ', phạm quy' : ''}`),
        tray(t.cur.length ? t.cur.map((d, i) => die(d, { held: canPick && ok(d) ? keep.includes(i) : null, off: (free && !ok(d)) || !!t.foul, rolling: fresh, onclick: canPick && ok(d) ? () => toggle(i) : null })) : t.foul ? null : h('span', { class: 'xd-empty' }, e.type === 'height' ? (e.free ? 'Chọn số viên rồi nhảy' : 'Sẵn sàng nhảy') : 'Sẵn sàng đẩy tạ')),
        t.foul && h('p', { class: 'xd-note bad' }, `Phạm quy: ${t.foul}.`), ctl),
      board,
    ];
  }

  // ---------- Bốn hàng màu ----------
  function qwixx(v, me) {
    const my = me?.waiting, seats = Object.keys(v.cards), fresh = isNew('qwixx', v), over = me === null, white = v.w[0] + v.w[1], keys = Object.keys(QX.ROWS);
    const can = {};
    if (my && v.phase === 'white') for (const r of QX.whites(v, uid)) can[`${r}${QX.posOf(r, white)}`] = { kind: 'mark', row: r };
    if (my && v.phase === 'colour') for (const o of QX.colours(v, uid)) can[`${o.row}${QX.posOf(o.row, v.w[o.w] + v.c[o.row])}`] = { kind: 'mark', ...o };
    const card = (u, small) => h('div', { class: `qx-card${small ? ' small' : ''}${v.turn === u && !over ? ' turn' : ''}` }, small && h('div', { class: 'kn-who' }, h('strong', {}, you(u)), h('span', {}, `${v.scores[u]} điểm`)),
      keys.map((r) => { const m = v.cards[u][r], lock = v.closed.includes(r); return h('div', { class: `qx-row c-${r}${lock ? ' lock' : ''}`, role: 'group', 'aria-label': `Hàng ${QX.ROWS[r]}${lock ? ', đã khóa' : ''}` },
        Array.from({ length: 11 }, (_, i) => { const on = m.includes(i), go = u === uid && !small ? can[`${r}${i}`] : null; return h(go ? 'button' : 'span', { class: `qx-c${on ? ' on' : ''}${!on && i < (m.at(-1) ?? -1) ? ' gone' : ''}${go ? ' go' : ''}`, 'aria-label': go ? `Gạch ${QX.valueAt(r, i)} hàng ${QX.ROWS[r]}` : null, onclick: go ? () => send(go) : null }, String(QX.valueAt(r, i))); }),
        !small && h('b', { class: 'qx-s' }, String(QX.rowScore(m)))); }),
      h('div', { class: 'qx-pen' }, h('small', {}, 'Phạt'), [0, 1, 2, 3].map((i) => h('i', { class: i < v.cards[u].pen ? 'on' : '' })), !small && h('span', {}, `${v.scores[u]} điểm`)));
    const mustPay = v.turn === uid && !v.used;
    return [
      !over && h('div', { class: 'xd-table' }, h('p', { class: 'xd-say' }, my ? (v.phase === 'white' ? `Hai viên trắng cộng lại là ${white}. Chạm một ô sáng để gạch, hoặc bỏ qua.` : 'Bước 2: cộng một viên trắng với một viên màu.') : v.phase === 'white' ? `Hai viên trắng là ${white}. Chờ người khác chọn (${v.chosen.length}/${seats.length}).` : `${name(v.turn)} đang chọn viên màu`),
        tray(v.w.map((n) => die(n, { rolling: fresh })), h('span', { class: 'qx-gap', 'aria-hidden': 'true' }), keys.map((k) => !v.closed.includes(k) && die(v.c[k], { tint: k, rolling: fresh, off: v.phase === 'white', label: `Viên ${QX.ROWS[k]} ${v.c[k]}` }))),
        my && act(btn(v.phase === 'colour' && mustPay ? 'Bỏ qua, chịu phạt 5 điểm' : 'Bỏ qua', () => send({ kind: 'pass' })))),
      v.cards[uid] && card(uid, false),
      h('div', { class: 'qx-others' }, seats.filter((u) => u !== uid).map((u) => card(u, true))),
    ];
  }

  // ---------- Ba hàng số ----------
  const TINT = { o: 'o', y: 'y', v: 'v' };
  function qwinto(v, me) {
    sync('qwinto', v);
    const my = me?.waiting, seats = Object.keys(v.cards), fresh = isNew('qwinto', v), over = me === null;
    const go = new Set(my && v.phase === 'write' ? QO.spots(v.cards[uid], v.dice, v.value).map((s) => `${s.row}${s.c}`) : []);
    const sheet = (u, small) => h('div', { class: `qo-sheet${small ? ' small' : ''}${v.turn === u && !over ? ' turn' : ''}` }, small && h('div', { class: 'kn-who' }, h('strong', {}, you(u)), h('span', {}, `${v.scores[u]} điểm`)),
      QO.KEYS.map((r) => h('div', { class: `qo-row c-${r}`, role: 'group', 'aria-label': `Hàng ${QO.ROWS[r]}` }, QO.SHEET[r].map((x, c) => { if (x === 'x') return h('span', { class: 'qo-x' }); const n = v.cards[u][r][c], can = u === uid && !small && go.has(`${r}${c}`); return h(can ? 'button' : 'span', { class: `qo-c${x === 'p' ? ' pent' : ''}${n != null ? ' on' : ''}${can ? ' go' : ''}`, 'aria-label': can ? `Ghi ${v.value} vào hàng ${QO.ROWS[r]}, ô ${c + 1}` : null, onclick: can ? () => send({ kind: 'write', row: r, c }) : null }, h('span', {}, n != null ? String(n) : '')); }))),
      h('div', { class: 'qx-pen' }, h('small', {}, 'Phạt'), [0, 1, 2, 3].map((i) => h('i', { class: i < v.cards[u].pen ? 'on' : '' })), !small && h('span', {}, `${v.scores[u]} điểm`)));
    const pickDice = my && v.phase === 'choose';
    return [
      !over && h('div', { class: 'xd-table' }, h('p', { class: 'xd-say' }, pickDice ? 'Chạm để chọn 1-3 viên màu muốn đổ.' : my && v.phase === 'again' ? `Tổng là ${v.value}. Lấy số này hay đổ lại một lần?` : v.phase === 'write' ? (my ? `Ghi số ${v.value} vào một ô sáng, hoặc bỏ qua.` : `Số ${v.value}. Chờ người khác ghi (${v.chosen.length}/${seats.length}).`) : `${name(v.turn)} đang đổ`),
        tray(QO.KEYS.map((k) => die(v.faces[k] ?? 0, { tint: TINT[k], held: pickDice ? keep.includes(k) : null, off: v.phase !== 'choose' && !v.dice.includes(k), rolling: fresh && v.dice.includes(k), label: `Viên ${QO.ROWS[k]}${v.faces[k] ? ` ${v.faces[k]}` : ''}`, onclick: pickDice ? () => toggle(k) : null }))),
        pickDice && act(btn(`Đổ ${keep.length || ''} viên`.replace('  ', ' '), () => send({ kind: 'roll', dice: keep }), { main: true, off: !keep.length })),
        my && v.phase === 'again' && act(btn(`Lấy số ${v.value}`, () => send({ kind: 'ok' }), { main: true }), btn('Đổ lại', () => send({ kind: 'again' }))),
        my && v.phase === 'write' && act(btn(v.turn === uid ? 'Bỏ qua, chịu phạt 5 điểm' : 'Bỏ qua', () => send({ kind: 'pass' })))),
      v.cards[uid] && sheet(uid, false),
      h('div', { class: 'qx-others' }, seats.filter((u) => u !== uid).map((u) => sheet(u, true))),
    ];
  }

  const rails = railsScreen({ you, name, send, render, uid, die, tray, act, btn, isNew });
  return { knuckle, yacht, farkle, deca, qwixx, qwinto, rails };
}
