// Ma sói "Ngôi làng" screens: a map with one numbered house per player. Tapping a house is the move.
import { h, show, coach, logBox } from '../../ui.js';
import { botControls } from '../../bots.js';
import { pic } from '../../pics.js';
import * as V from './village.js';

export const VART = { doctor: '🩺', locker: '🔒', sentry: '💂', finder: '🕵️', trapper: '🪤', inciter: '📣', dreamer: '💭', wolf: '🐺', survivor: '🛡️', killer: '🔪', bomber: '🧨' };
const SIDE = { village: 'Phe Dân', wolf: 'Phe Sói', solo: 'Phe riêng' };
const ROOFS = ['#a8442f', '#3f6f8f', '#5f7f3a', '#8a5a9a', '#b8782a', '#3f7f74', '#9a3f5f', '#6b6250', '#4f5fa0', '#a06a4a', '#567a52', '#7a4a3a'];
const label = (r) => V.VROLES[r].name;

const house = (i, dead, night) => `<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M43 14V5h6v14z" fill="#6e5f50"/><path d="M9 22h42v26H9z" fill="${dead ? '#77726a' : '#ead9b5'}" stroke="#33261a" stroke-width="1.5"/>
<path d="M3 24 30 4l27 20z" fill="${dead ? '#4a4744' : ROOFS[i % ROOFS.length]}" stroke="#33261a" stroke-width="1.5"/><path d="M14 19h32M21 13h18" stroke="#0003" stroke-width="1.5"/>
<path d="M36 31h11v17H36z" fill="${dead ? '#3f3a36' : '#6b4526'}" stroke="#33261a"/><circle cx="44.5" cy="40" r="1" fill="#e7c25a"/>
<path d="M14 30h14v10H14z" fill="${dead ? '#26231f' : night ? '#ffd866' : '#9cc6dd'}" stroke="#33261a"/><path d="M21 30v10M14 35h14" stroke="#33261a"/>
${dead ? '<path d="M11 29l20 12M31 28 11 42M34 33l15 12M49 33 34 45" stroke="#9a7a50" stroke-width="3"/>' : ''}
<circle cx="30" cy="16" r="6" fill="#f7f0dc" stroke="#33261a"/><text x="30" y="19" text-anchor="middle" font-size="8" font-weight="700" fill="#2b1f14">${i + 1}</text></svg>`;

const spot = (i, n) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [50 + 39 * Math.cos(a), 50 + 39.5 * Math.sin(a)]; };
const ground = (n, links, night) => {
  const tree = (x, y) => `<path d="M${x - .7} ${y}h1.4v4h-1.4z" fill="#4d3520"/><path d="M${x} ${y - 7}l4 8h-8z" fill="${night ? '#1f4436' : '#3f7a45'}"/>`;
  const at = Array.from({ length: n }, (_, i) => spot(i, n));
  return `<svg class="vground" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h100v100H0z" fill="${night ? '#1c2f3a' : '#8fb163'}"/>
<g stroke="${night ? '#4a4a48' : '#d8c08a'}" stroke-width="4" fill="none"><ellipse cx="50" cy="50" rx="24" ry="24"/>${at.map(([x, y]) => `<path d="M${50 + (x - 50) * .6} ${50 + (y - 50) * .6}L${x} ${y}"/>`).join('')}</g>
${tree(38, 42)}${tree(63, 60)}${tree(60, 38)}<ellipse cx="50" cy="53" rx="6" ry="3.4" fill="#7d7a74"/><ellipse cx="50" cy="51.5" rx="6" ry="3" fill="#a5a199"/><ellipse cx="50" cy="51.5" rx="4" ry="1.9" fill="#1f3f52"/><path d="M44.8 51v-8M55.2 51v-8" stroke="#5b3b1e"/><path d="M42.5 43.5 50 38l7.5 5.5z" fill="#8d3b2b"/>
${links.map(([a, b, c]) => `<path d="M${at[a]}Q50 50 ${at[b]}" stroke="${c}" stroke-width="1.2" stroke-dasharray="2.5 1.8" fill="none"/>`).join('')}</svg>`;
};

// Sentences for the event log and the announcements.
export function villageLine(l, name) {
  switch (l.t) {
    case 'morning': return h('strong', {}, `Sáng ngày ${l.n}`);
    case 'peace': return 'Đêm qua không ai chết.';
    case 'died': return `${name(l.uid)} ${l.by === 'lynch' ? 'bị treo cổ' : 'đã chết trong đêm'}. ${l.role ? `Vai: ${label(l.role)}.` : 'Vai đã bị xóa dấu.'}`;
    case 'incited': return `Có người xúi giục: hôm nay ${name(l.uid)} có sẵn ${l.votes} phiếu.`;
    case 'votes': { const e = Object.entries(l.count).sort((a, b) => b[1] - a[1]); return (e.length ? 'Phiếu: ' + e.map(([u, c]) => `${name(u)} ${c}`).join(', ') : 'Không ai bỏ phiếu') + `. Cần ${l.need} phiếu mới treo cổ.`; }
    case 'noLynch': return 'Không ai bị treo cổ.';
    default: return '';
  }
}
function noteText(n, name) {
  const at = `Đêm ${n.n}: `;
  if (n.t === 'locked') return at + 'cửa nhà bạn bị khóa, bạn không ra ngoài được.';
  if (n.t === 'trapped') return at + 'bạn dính bẫy nên không dùng được năng lực.';
  if (n.t === 'find') return at + `${name(n.target)} là ${label(n.roles[0])} hoặc ${label(n.roles[1])}.`;
  if (n.t === 'watch') return at + `ghé nhà ${name(n.target)} có ${n.guests.length ? n.guests.map(name).join(', ') : 'không ai cả'}.`;
  return '';
}

export function villageLobby(root, ctx, { n, intro, modeBar, timeBox, setup, start, render }) {
  const on = setup.villageOn;
  const deck = V.suggestSet(Math.min(V.MAX, Math.max(n, V.MIN)), on), c = {};
  for (const r of deck) c[r] = (c[r] || 0) + 1;
  const bad = n < V.MIN || n > V.MAX;
  const box = (title, roles) => h('div', { class: 'box' }, h('h2', {}, title), roles.map((r) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: !!on[r], onchange: (e) => { on[r] = e.target.checked; render(); } }), h('span', {}, h('strong', {}, label(r)), ` - ${V.VROLES[r].desc}`))));
  show(root, intro, modeBar, botControls(ctx),
    h('ul', { class: 'intro' }, h('li', {}, 'Mỗi người một căn nhà. Đêm đến, chọn một nhà để ghé hoặc ở nhà. Ghé nhà ai là dùng năng lực lên người đó.'),
      h('li', {}, 'Có một người hoang tưởng: máy báo sai vai cho họ, kết quả họ nhận được cũng sai.'), h('li', {}, 'Ngày đầu chỉ bàn. Từ ngày hai, phải quá nửa số phiếu mới treo cổ được.')),
    h('p', { class: bad ? 'warn' : '' }, `Đang có ${n} người, cần ${V.MIN}-${V.MAX}.`),
    h('p', { class: 'muted' }, `Bộ vai: ${Object.entries(c).map(([r, k]) => label(r) + (k > 1 ? ` x${k}` : '')).join(', ')}.`),
    box('Vai phe Dân', Object.keys(V.VROLES).filter((r) => V.VROLES[r].side === 'village')), box('Vai phe riêng', V.SOLO), timeBox,
    h('button', { class: 'primary', onclick: start, disabled: bad }, 'Bắt đầu'));
}

const ui = { use: 'bite', peek: false, round: null };
export function villageScreen(root, ctx, { pub, mine, name, send, timer, hostBtn, extraBtn, gmBox, log, backToLobby, win, render }) {
  const me = ctx.uid, seats = pub.seats, night = pub.phase === 'night', a = mine?.action, cur = mine?.mine ?? null;
  if (ui.round !== pub.round) Object.assign(ui, { round: pub.round, peek: false, use: 'bite' });
  if (a?.bite && !a.trade) ui.use = 'bite';
  const opts = !a ? [] : a.bite && ui.use === 'bite' ? a.bite : a.options;
  const go = (u) => send(a.bite ? { target: u, use: ui.use } : { target: u });
  const idx = (u) => seats.indexOf(u), links = [];
  if (night) {
    for (const [w, x] of Object.entries(mine?.packVotes ?? {})) if (w !== me && x.target) links.push([idx(w), idx(x.target), x.use === 'bite' ? '#ff6b5e' : '#c9a6ff']);
    if (cur?.target) links.push([idx(me), idx(cur.target), cur.use === 'bite' ? '#ff6b5e' : '#ffd866']);
  }
  const map = h('div', { class: 'vmap' + (night ? ' night' : '') });
  map.innerHTML = ground(seats.length, links, night); // numbers and fixed colours only
  seats.forEach((u, i) => {
    const [x, y] = spot(i, seats.length), dead = !pub.alive.includes(u), can = opts.includes(u), on = cur?.target === u;
    const art = h('span', { class: 'vhouse' });
    art.innerHTML = house(i, dead, night);
    const tag = [u === me && 'bạn', dead && 'đã chết', pub.incited?.[u] && `${pub.incited[u]} phiếu sẵn`, a?.bombs?.includes(u) && 'có pháo', mine?.pack?.includes(u) && u !== me && 'Sói'].filter(Boolean).join(', ');
    map.append(h('button', { class: `vlot${dead ? ' dead' : ''}${on ? ' on' : ''}${can ? ' can' : ''}${u === me ? ' me' : ''}`, style: `left:${x}%;top:${y}%`, disabled: !can, 'aria-pressed': String(on),
      'aria-label': `Nhà ${i + 1}, ${name(u)}${tag ? `, ${tag}` : ''}`, onclick: () => go(u) }, art, h('strong', {}, name(u)), tag && h('small', {}, tag)));
  });
  const title = pub.phase === 'over' ? 'Hết ván' : night ? `Đêm ${pub.n}` : pub.phase === 'vote' ? `Ngày ${pub.n}: bỏ phiếu` : `Ngày ${pub.n}: thảo luận`;
  const full = (r) => label(r.role) + (r.trade ? ` (nghề ${V.TRADES[r.trade].name})` : r.fake ? ` (tưởng mình là ${label(r.fake)})` : '');

  if (pub.phase === 'over') return show(root,
    h('div', { class: 'card ' + (pub.won.includes(me) ? 'win' : 'lose') }, h('h2', {}, win)), pub.won.length > 0 && h('p', {}, 'Người thắng: ' + pub.won.map(name).join(', ')),
    h('h3', {}, 'Vai của mọi người'), h('ul', { class: 'people' }, seats.map((u) => h('li', { class: pub.alive.includes(u) ? '' : 'dead' }, `${name(u)}: ${full(pub.roles[u])}`))),
    map, log, ctx.isHost && h('button', { class: 'primary', onclick: backToLobby }, 'Ván mới'));

  const stage = (...kids) => h('div', { class: 'wolf-stage ' + (night ? 'is-night' : 'is-day') },
    h('div', { class: 'sky' }, h('span', { class: 'sky-art', 'aria-hidden': 'true' }, pic(night ? '🌙' : '☀️')), h('h2', {}, title), timer), kids);
  const done = pub.needed > 0 && h('p', { class: 'muted' }, `Đã xong ${pub.acted}/${pub.needed}.`);
  if (!seats.includes(me) || !mine) return show(root, stage(!ctx.isHost && coach('Ván đang chạy, chờ ván sau nhé.', false)), ctx.isHost && gmBox(), map, done, hostBtn, log);

  const r = V.VROLES[mine.role];
  const card = h('button', { class: `role-card ${ui.peek ? 'up side-' + r.side : 'down'}`, 'aria-pressed': String(ui.peek), 'aria-label': ui.peek ? `Vai của bạn: ${r.name}. Chạm để úp lại` : 'Chạm để xem vai của bạn', onclick: () => { ui.peek = !ui.peek; render(); } },
    ui.peek ? [h('span', { class: 'role-art', 'aria-hidden': 'true' }, pic(VART[mine.role])), h('span', { class: 'role-side' }, SIDE[r.side]), h('strong', {}, r.name), h('small', {}, r.desc),
      mine.trade && h('small', { class: 'role-pack' }, `Nghề của bạn: ${V.TRADES[mine.trade].name}. ${V.TRADES[mine.trade].desc}`),
      mine.pack && h('small', { class: 'role-pack' }, 'Bầy Sói: ' + mine.pack.map((w) => `${name(w)} (${V.TRADES[mine.trades[w]].name})`).join(', '))]
      : [h('span', { class: 'role-art', 'aria-hidden': 'true' }, pic('🌕')), h('strong', {}, 'Vai của bạn'), h('small', {}, 'Chạm để lật xem. Che màn hình khỏi người bên cạnh.')]);

  const hint = !mine.alive ? 'Bạn đã chết. Đừng nói gì nữa, chỉ xem tiếp nhé.'
    : a?.kind === 'vote' ? (cur ? 'Đã bỏ phiếu. Đổi ý thì chạm nhà khác.' : 'Chạm nhà người bạn muốn treo cổ.')
      : a ? (cur ? 'Đã chọn xong. Đổi ý thì chạm nhà khác.' : 'Chạm một căn nhà để ghé, hoặc ở nhà.')
        : pub.n === 1 ? 'Ngày đầu chỉ bàn, chưa treo cổ ai.' : 'Bàn xem ai là Sói. Có người hoang tưởng nên đừng tin hết.';
  const choice = (text, on, act) => h('button', { class: 'choice', 'aria-pressed': String(!!on), onclick: act }, text);
  // Only what the role already knows, so a covered role card must cover this too: shown as part of the player's own screen.
  const ask = !a ? null : a.kind === 'vote' ? 'Treo cổ ai?' : a.bite ? (ui.use === 'bite' ? 'Đêm nay cắn ai?' : `Dùng nghề ${V.TRADES[mine.trade].name} ở nhà ai?`) : mine.role === 'survivor' || a.can === false ? 'Đêm nay ghé chơi nhà ai?' : V.VROLES[mine.role].ask;
  const panel = a && h('div', { class: 'box' }, h('h2', {}, ask),
    a.bite && h('div', { class: 'choices', role: 'group', 'aria-label': 'Việc đêm nay' }, choice('Đi cắn', ui.use === 'bite', () => { ui.use = 'bite'; render(); }),
      a.trade && choice(`Dùng nghề ${V.TRADES[mine.trade].name}`, ui.use === 'trade', () => { ui.use = 'trade'; render(); })),
    a.left != null && mine.role !== 'survivor' && h('p', { class: 'muted' }, a.can ? `Còn ${a.left} lần xúi giục.` : a.left ? 'Từ đêm 2 mới xúi giục được.' : 'Đã hết lượt xúi giục.'),
    h('div', { class: 'choices' },
      a.protect && choice(`Ở nhà, tự bảo vệ (còn ${a.left} đêm)`, cur?.protect, () => send({ protect: true })),
      a.bombs?.length > 0 && choice(`Ở nhà, châm nổ hết ${a.bombs.length} quả`, cur?.detonate, () => send({ detonate: true })),
      choice(a.kind === 'vote' ? 'Bỏ phiếu trắng' : 'Ở nhà', cur && !cur.target && !cur.protect && !cur.detonate, () => send({}))));
  show(root, stage(coach(hint, !!a && !cur), card), map, panel,
    mine.notes.length > 0 && h('div', { class: 'box' }, h('h2', {}, 'Bạn biết'), h('ul', {}, mine.notes.map((n) => h('li', {}, noteText(n, name))).reverse())),
    extraBtn(), done, hostBtn, pub.roleSet && h('p', { class: 'muted' }, 'Bộ vai: ' + Object.entries(pub.roleSet).map(([x, k]) => label(x) + (k > 1 ? ` x${k}` : '')).join(', ')), log);
}
export const villageLog = (lines, name) => logBox(lines.map((l) => h('li', {}, villageLine(l, name))));
export const villageRole = (p) => label(p.role) + (p.trade ? ` (nghề ${V.TRADES[p.trade].name})` : p.fake ? ` (tưởng là ${label(p.fake)})` : '') + (p.alive ? '' : ' (đã chết)');
