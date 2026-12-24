// Vụ án ở làng screen, plugged into fun/ui.js RENDER. The notebook is both the picker (tap a name) and the grid of marks (tap a box).
import { h, callout, coach, confirmBox } from '../../ui.js';
import { play as sound } from '../../fx.js';
import { CARDS, TYPE_NAME, ofType, steps, typeOf } from './case.js';
import { deduce } from './case-bot.js';

const K = '#2b2018';
const face = (hair, cloth, extra = '') => `<path d="M6 40q2-11 14-11t14 11z" fill="${cloth}" stroke="${K}" stroke-width="1.3"/><ellipse cx="20" cy="18" rx="8.5" ry="10" fill="#e8bd92" stroke="${K}" stroke-width="1.3"/>${hair}<circle cx="16.5" cy="18" r="1.1" fill="${K}"/><circle cx="23.5" cy="18" r="1.1" fill="${K}"/><path d="M17 23.500q3 1.8 6 0" fill="none" stroke="${K}" stroke-width="1.2"/>${extra}`;
const p = (d, fill, w = 1.3) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/>`;
const ART = [
  face(p('M9 13q11-4 22 0l-2-6q-9-4-18 0z', '#2e2a45'), '#6b4a8f', '<path d="M14 21q6 4 12 0-2 9-6 9t-6-9z" fill="#d9d4cc"/>'),
  face(p('M10 17q0-13 10-13t10 13l3 10q-5-3-5-10-8-1-10-5-1 6-5 7l-5 8z', '#8e2f3c'), '#c2414b', '<circle cx="20" cy="31" r="2.5" fill="#f0b429"/>'),
  face(p('M11 15q1-10 9-10t9 10q-4-4-9-3t-9 3z', '#1d1a17'), '#e9e4d6', '<path d="M12 18h7M21 18h7" stroke="#2b2018" stroke-width="1"/><circle cx="16.5" cy="18" r="3.2" fill="none" stroke="#2b2018"/><circle cx="23.5" cy="18" r="3.2" fill="none" stroke="#2b2018"/>'),
  face(p('M3 15L20 2l17 13q-17-4-34 0z', '#e5cf8e'), '#3c7a6a', '<path d="M12 15q0 12 3 16M28 15q0 12-3 16" fill="none" stroke="#2b2018" stroke-width="1.4"/>'),
  face(p('M12 13q8-3 16 0l-1-8q-7-3-14 0z', '#33567a'), '#33567a', '<path d="M17 24.500h6l-1.5 10h-3z" fill="#f4f1ea" stroke="#2b2018" stroke-width=".8"/><path d="M14 14.500l4 1M26 14.500l-4 1" stroke="#d9d4cc" stroke-width="2"/>'),
  face(p('M11 14q9-5 18 0-1-4-3-6l2-4-5 2q-9-1-12 8z', '#4a3524'), '#8a6a3c', '<path d="M29 30h8v6h-8z" fill="#a8703a" stroke="#2b2018"/><path d="M28 27l6 5" stroke="#2b2018" stroke-width="1.6"/>'),
  p('M4 34L20 18l4 4L9 38z', '#8a5227') + p('M20 18l9-13q8 5 5 15l-10 2z', '#a9b1bb'),
  p('M17 3h6v16h-6z', '#8a5227') + p('M14 17h12l1 9H13z', '#b98a4a') + p('M8 25h24l-3 12H11z', '#6b6f78'),
  '<path d="M10 14c0-8 20-8 20 0s-20 8-20 15 20 7 20-1" fill="none" stroke="#b98a4a" stroke-width="5"/><path d="M10 14c0-8 20-8 20 0s-20 8-20 15 20 7 20-1" fill="none" stroke="#2b2018" stroke-width="1" stroke-dasharray="2 3"/>',
  p('M16 4h8v8q9 5 7 16-1 8-11 8T9 28q-2-11 7-16z', '#8fbf9b') + '<path d="M11 25h18q0 9-9 9t-9-9z" fill="#5a3b7d"/><path d="M15 3h10v3H15z" fill="#8a5227"/><circle cx="17" cy="19" r="1.6" fill="#2b2018"/><circle cx="23" cy="19" r="1.6" fill="#2b2018"/>',
  p('M17 14h4v24h-4z', '#8a5227') + p('M6 6h26l-2 9H17l-6 6-7-3z', '#8a929d'),
  p('M12 14h16l2 16H10z', '#f3d98a') + '<path d="M20 19q5 6 0 10-5-4 0-10z" fill="#d9542b"/>' + p('M10 30h20v5H10zM14 9h12v5H14z', '#6b4526') + '<path d="M14 9q6-9 12 0" fill="none" stroke="#2b2018" stroke-width="1.5"/>',
  p('M3 24h34q-3 9-9 9H12q-6 0-9-9z', '#8a5227') + p('M19 6v17M19 7l11 13H19z', '#f1e6cc') + '<path d="M2 37q5-4 9 0t9 0 9 0 9 0" fill="none" stroke="#4c7fb0" stroke-width="2.2"/>',
  p('M6 17h28v18H6z', '#d9b98a') + p('M4 17l4-11h24l4 11q-4 5-8 0-4 5-8 0-4 5-8 0-4 5-8 0z', '#c2414b') + p('M12 25h16v10H12z', '#8a5227'),
  p('M8 18h24v18H8z', '#cfc3a7') + p('M3 19Q20 14 20 4q0 10 17 15z', '#7b3b2a') + p('M17 26h6v10h-6zM11 22h4v5h-4zM25 22h4v5h-4z', '#4a3524'),
  p('M12 18h16l3 19H9z', '#cfc3a7') + p('M9 18L20 8l11 10z', '#7b3b2a') + '<path d="M20 15L6 5M20 15L34 5M20 15L8 28M20 15l12 13" stroke="#8a5227" stroke-width="3.4"/><circle cx="20" cy="15" r="2.4" fill="#2b2018"/>',
  p('M8 20h24v16H8z', '#d9b98a') + p('M2 20q5-1 7-7h22q2 6 7 7z', '#a33a2c') + p('M13 20h3v16h-3zM24 20h3v16h-3z', '#7b3b2a') + '<circle cx="20" cy="8" r="3" fill="#f0b429" stroke="#2b2018"/>',
  p('M8 22h24v14H8z', '#9a9488') + p('M6 20h28v4H6z', '#7a756b') + '<path d="M10 20V6h20v14M8 6h24" fill="none" stroke="#6b4526" stroke-width="2.6"/><path d="M20 6v7" stroke="#2b2018"/>' + p('M16 13h8l-1 6h-6z', '#8a5227'),
  p('M2 24h36v14H2z', '#7fa65a') + '<path d="M8 36V20M14 36V17M20 36V19M26 36V16M32 36V20" stroke="#b8892b" stroke-width="2"/><path d="M8 20q4-1 3-5M14 17q4-1 3-5M20 19q4-1 3-5M26 16q4-1 3-5M32 20q4-1 3-5" fill="none" stroke="#e3b63c" stroke-width="3"/>',
  '<path d="M10 38V4M20 38V2M30 38V5" stroke="#4f8a4a" stroke-width="4.5"/><path d="M8 14h4M8 25h4M18 12h4M18 24h4M28 15h4M28 27h4" stroke="#2b2018" stroke-width="1.3"/><path d="M12 10l6-4M22 16l6-4M12 22l5-3M32 11l5-4" stroke="#7fb36a" stroke-width="3"/>',
  p('M10 20h20v16H10z', '#8b8577') + p('M5 20l15-12 15 12z', '#5b574d') + p('M16 26h8v10h-8z', '#2b2018') + '<path d="M28 9q6-6 8 0" fill="none" stroke="#2b2018" stroke-width="1.4"/><circle cx="7" cy="8" r="4" fill="#f3e3ad"/><path d="M12 24l3 4-2 4" fill="none" stroke="#2b2018"/>',
];
function cardPic(c, cls = '') {
  const s = h('span', { class: `cpic t${typeOf(c)} ${cls}`, 'aria-hidden': 'true' });
  s.innerHTML = `<svg viewBox="0 0 40 40">${ART[c]}</svg>`;
  return s;
}
const big = (c) => h('span', { class: 'ccard' }, cardPic(c), h('b', {}, CARDS[c].name));
const MARKS = ['', '?', '✗', '✓'];

export function caseScreen({ you, name, send, render, uid }) {
  let trio = [null, null, null], seen, store = '', marks = {};
  function announce(v) {
    const n = v.cases.length, key = `${n}|${v.lastCase?.shownBy}|${v.out}`;
    if (seen !== undefined && key !== seen.key) {
      const newOut = v.out.find((u) => !seen.out.includes(u));
      if (newOut) { sound(['alert']); callout('', `${you(newOut)} kết án sai`, 'bad'); }
      else if (n && v.lastCase.asker === uid && v.lastCase.card != null) callout('', `${you(v.lastCase.shownBy)} cho bạn xem: ${CARDS[v.lastCase.card].name}`, 'good');
      else if (n && v.phase === 'after' && !v.lastCase.shownBy) callout('', 'Không ai bác bỏ được!', 'good');
    }
    seen = { key, out: v.out };
  }
  const saveMarks = () => { try { sessionStorage.setItem(store, JSON.stringify(marks)); } catch { /* private mode: marks last until the page closes */ } };
  return function casefile(v, me) {
    announce(v);
    const mine = v.hand != null, out = v.out.includes(uid), my = !!me?.waiting;
    if (mine && store !== `case|${v.seats}|${v.hand}`) { store = `case|${v.seats}|${v.hand}`; trio = [null, null, null]; try { marks = JSON.parse(sessionStorage.getItem(store)) ?? {}; } catch { marks = {}; } }
    if (v.walk && mine && v.phase === 'ask' && my) trio[2] = 12 + v.pos[uid];
    const full = trio.every((c) => c != null), act = () => ({ who: trio[0], how: trio[1], where: trio[2] });
    const canAsk = my && v.phase === 'ask' && !(v.walk && v.noAsk === v.pos[uid]);
    const q = v.lastCase;
    const accuse = async () => { if (await confirmBox(`Kết án ${trio.map((c) => CARDS[c].name).join(', ')}? Sai thì bạn hết quyền phá án.`, 'Kết án')) { send({ kind: 'accuse', ...act() }); trio = [null, null, null]; } };
    const tip = !me ? null : my && v.phase === 'show' ? `${you(v.ask.asker)} đang hỏi. Chọn một lá để cho riêng người đó xem.`
      : out ? 'Bạn đã kết án sai nên chỉ còn đưa lá bác bỏ.'
        : my && v.phase === 'move' ? `Tới lượt bạn: được đi tối đa ${v.roll} bước. Chạm một nơi trên bản đồ, hoặc đứng yên.`
          : canAsk ? `Tới lượt bạn: chạm tên trong sổ để chọn ${v.walk ? 'nghi phạm và hung khí' : 'nghi phạm, hung khí và nơi'}, rồi nêu nghi vấn.`
            : my ? 'Xem lại sổ. Chắc chắn thì chọn đủ ba lá rồi kết án, chưa chắc thì hết lượt.'
              : v.phase === 'show' ? `Chờ ${you(v.ask.by)} đưa lá bác bỏ...` : `Chờ ${you(v.turn)}...`;
    const auto = mine ? deduce(v, uid, 1) : null; // what is certain from cards seen and from who passed
    const cols = mine ? [uid, ...v.seats.filter((u) => u !== uid)] : [];
    const cell = (c, u) => {
      const a = auto[c][u], id = `${c}:${u}`, m = a === true ? 3 : a === false ? 2 : marks[id] ?? 0;
      if (a !== undefined) return h('td', { class: `auto m${m}`, 'aria-label': `${CARDS[c].name}, ${you(u)}: ${a ? 'có' : 'không có'}` }, MARKS[m]);
      return h('td', {}, h('button', { class: `m${m}`, 'aria-label': `${CARDS[c].name}, ${you(u)}: ${['chưa rõ', 'nghi', 'không có', 'có'][m]}`, onclick: () => { marks[id] = (m + 1) % 4; saveMarks(); render(); } }, MARKS[m]));
    };
    const pickable = my && !out && (canAsk || v.phase === 'after' || v.phase === 'ask' || v.phase === 'move');
    return [
      v.answer && h('div', { class: 'box ccase' }, h('strong', {}, 'Đáp án vụ án'), h('div', { class: 'ctrio' }, v.answer.map(big))),
      v.pos && h('div', { class: 'cmap', role: 'group', 'aria-label': 'Bản đồ làng' }, ofType(2).map((c) => {
        const at = c - 12, ok = my && v.phase === 'move' && steps(v.pos[uid], at) <= v.roll;
        return h(ok ? 'button' : 'div', { class: 'cplace' + (ok ? ' ok' : ''), onclick: ok ? () => send({ kind: 'move', to: at }) : null }, cardPic(c), h('b', {}, CARDS[c].name),
          h('span', { class: 'cpawns' }, v.seats.map((u, i) => v.pos[u] === at && h('i', { class: `cp${i}`, title: you(u) }, u === uid ? 'Bạn' : name(u).slice(0, 2)))));
      })),
      q && h('div', { class: 'box ccase' },
        h('p', {}, h('strong', {}, you(q.asker)), ' nghi:'),
        h('div', { class: 'ctrio' }, q.trio.map((c) => h('span', { class: q.card === c ? 'shown' : '' }, big(c)))),
        h('p', { class: 'muted' }, [q.passed.length ? `Không có lá nào: ${q.passed.map(you).join(', ')}. ` : '', q.shownBy ? `${you(q.shownBy)} đã bác bỏ${q.card != null ? ` bằng ${CARDS[q.card].name}` : ' bằng một lá kín'}.` : v.phase === 'show' ? `${you(v.ask.by)} đang chọn lá...` : 'Không ai bác bỏ được!'])),
      coach(tip, my),
      my && v.phase === 'show' && h('div', { class: 'ctrio' }, v.ask.trio.filter((c) => v.hand.includes(c)).map((c) => h('button', { class: 'cshow', onclick: () => send({ kind: 'show', card: c }) }, big(c)))),
      my && !out && v.phase !== 'show' && h('div', { class: 'cpick' },
        h('div', { class: 'ctrio' }, trio.map((c, t) => (c == null ? h('span', { class: 'ccard empty' }, TYPE_NAME[t]) : big(c)))),
        h('div', { class: 'row center wrap' },
          canAsk && h('button', { class: 'primary', disabled: !full, onclick: () => { send({ kind: 'ask', ...act() }); } }, 'Nêu nghi vấn'),
          h('button', { disabled: !full, onclick: accuse }, 'Kết án'),
          h('button', { onclick: () => send({ kind: 'end' }) }, v.phase === 'after' ? 'Hết lượt' : 'Bỏ qua, hết lượt'))),
      mine && h('div', { class: 'cbook' }, h('h3', {}, 'Sổ tay thám tử'),
        h('p', { class: 'muted' }, 'Dấu xanh là máy ghi chắc chắn. Chạm ô trống để tự ghi: ? nghi, ✗ không có, ✓ có.'),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, ''), cols.map((u) => h('th', { scope: 'col' }, u === uid ? 'Bạn' : name(u).replace(' (bot)', '').slice(0, 5))))),
          [0, 1, 2].map((t) => h('tbody', {}, h('tr', { class: 'chead' }, h('th', { colspan: String(cols.length + 1) }, TYPE_NAME[t])),
            ofType(t).map((c) => {
              const held = v.known[c], cant = !pickable || (t === 2 && v.walk && v.phase === 'ask' && canAsk);
              return h('tr', { class: held ? 'held' : cols.every((u) => auto[c][u] === false) ? 'sure' : '' },
                h('th', { scope: 'row' }, h('button', { class: 'cname' + (trio[t] === c ? ' sel' : ''), disabled: cant, onclick: () => { trio[t] = trio[t] === c ? null : c; render(); } }, cardPic(c, 'sm'), CARDS[c].name)),
                cols.map((u) => cell(c, u)));
            }))))),
    ];
  };
}
