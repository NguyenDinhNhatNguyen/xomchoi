// Ai là gián điệp screens (was Kẻ nói dối). The host device also runs the rules (liar.js) and is
// the only one that knows every word.
import * as net from '../../net.js';
import { h, show, toast, coach, callout } from '../../ui.js';
import { play } from '../../fx.js';
import { liarCues } from '../../cues.js';
import { feed, liarNews } from '../../news.js';
import { createGame, castVote, allVoted, tally, privateFor, guessWord, parsePairs, eliminate, phaseSeconds, MODES, MIN_PLAYERS, MAX_PLAYERS } from './liar.js';
import { PAIRS } from './words.js';
import { now } from '../../clock.js';
import { ADULT_PAIRS } from '../adultwords.js';
import { describe, voteFor, guessFor } from './bot.js';
import { isBot, botControls, botRunner } from '../../bots.js';

// A folded note with a question mark: the word card's back, drawn instead of an emoji.
const NOTE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 6h18l6 6v22H8z" fill="#fbf8f1" stroke="currentColor" stroke-width="2"/><path d="M26 6v6h6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 17q0-4 4-4t4 4q0 3-4 4v3M20 28v1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const noteArt = () => { const s = h('span', { class: 'word-art' }); s.innerHTML = NOTE; return s; }; // fixed markup

export function mount(root, ctx) {
  const base = `rooms/${ctx.code}`;
  // JSON text everywhere: Firebase drops empty lists, refuses undefined, and the rules take only text in inbox.
  const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return null; } };
  let pub = null, mine = null, revealed = false, game = null, guessText = '', sayText = '';
  const setup = { mode: 'odd', words: '', adult: false, white: false, say: 30, vote: 60 }; // GD1-GD4, GD10; white = the Mũ trắng checkbox (engine mode 'white')
  const tell = feed(callout);
  const name = (u) => ctx.players()[u]?.name ?? '???';
  const timer = h('p', { class: 'spy-clock', role: 'timer' });
  const PHASE_LABEL = { describe: 'để tả', vote: 'để bầu', guess: 'để đoán' };
  const unsubs = [
    net.watch(`${base}/public`, (raw) => { const v = parse(raw); const old = pub; play(liarCues(old, v, ctx.uid)); pub = v; tell(old, v, (a, b) => liarNews(a, b, ctx.uid, (u) => (u === ctx.uid ? 'Bạn' : name(u)))); if (v?.phase !== 'describe') revealed = false; render(); }),
    net.watch(`${base}/private/${ctx.uid}`, (v) => { mine = parse(v); render(); }),
  ];

  if (ctx.isHost) {
    net.get(`${base}/hostState`).then((s) => { game ??= parse(s); });
    unsubs.push(net.watch(`${base}/inbox`, onInbox));
  }

  async function start() {
    const players = Object.entries(ctx.players())
      .filter(([, p]) => p.online)
      .sort((a, b) => a[1].joinedAt - b[1].joinedAt)
      .map(([u]) => u);
    try {
      const own = parsePairs(setup.words);
      game = { ...createGame({ players, mode: setup.white && setup.mode === 'odd' ? 'white' : setup.mode, pairs: own.length ? own : setup.adult ? ADULT_PAIRS : PAIRS }), round: (pub?.round || 0) + 1, times: { say: setup.say, vote: setup.vote } };
    } catch (e) {
      return toast(e.message);
    }
    await net.remove(`${base}/inbox`);
    await net.set(`${base}/private`, Object.fromEntries(players.map((u) => [u, JSON.stringify(privateFor(game, u))])));
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/public`, JSON.stringify({ phase: 'describe', round: game.round, players: game.players, order: game.order, alive: game.alive ?? null, white: !!game.white, lastOut: null, said: [], ends: endsFor('describe') }));
    bots.poke();
  }
  // GD15: the host closes a phase when its clock runs out. now() stands still while the room is paused.
  function endsFor(phase) { const s = phaseSeconds(game.times, phase, (game.alive ?? game.players).length); return s ? now() + s * 1000 : null; }
  function showTime() {
    const left = pub?.ends && PHASE_LABEL[pub.phase] ? Math.max(0, Math.ceil((pub.ends - now()) / 1000)) : null;
    timer.textContent = left == null ? '' : `Còn ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} ${PHASE_LABEL[pub.phase]}`;
  }
  let closed = null; // the deadline already handled, so one phase is closed once
  const tick = setInterval(() => {
    showTime();
    if (!ctx.isHost || !game || !pub?.ends || closed === pub.ends || now() < pub.ends) return;
    closed = pub.ends;
    if (pub.phase === 'describe') openVote();
    else if (pub.phase === 'vote') finish();
    else if (pub.phase === 'guess') { game = guessWord(game, ''); if (game.white) nextRound(pub.pending); else finish(pub.pending); }
  }, 500);
  function guesser() { return game?.pendingGuess ?? game?.liar; } // hoisted: the inbox watch can fire during mount

  async function openVote() {
    await net.set(`${base}/public`, JSON.stringify({ ...pub, phase: 'vote', voted: [], ends: endsFor('vote') }));
    bots.poke();
  }

  const level = (u) => ctx.players()[u]?.level;
  const spoken = () => (game.said ?? []).filter((x) => x.r === game.round); // this round only
  const bots = botRunner(async () => { // one clue or one vote per poke (GD11-GD13)
    if (!ctx.isHost || !game) return;
    const who = game.alive ?? game.players;
    if (pub?.phase === 'describe') {
      const b = game.order.find((x) => isBot(x) && !spoken().some((s) => s.u === x));
      if (b) await hear(b, describe(privateFor(game, b), game.said ?? []));
      return bots.poke();
    }
    if (pub?.phase !== 'vote') return;
    const u = who.find((x) => isBot(x) && !(x in game.votes));
    if (!u) return;
    const others = who.filter((x) => x !== u);
    game = castVote(game, u, voteFor(u, privateFor(game, u), game.said ?? [], others, level(u)));
    await net.set(`${base}/hostState`, JSON.stringify(game));
    if (allVoted(game)) return finish();
    await net.set(`${base}/public`, JSON.stringify({ ...pub, voted: Object.keys(game.votes) }));
    bots.poke();
  });

  async function hear(u, t) { // GD12
    if (spoken().some((x) => x.u === u)) return;
    game = { ...game, said: [...(game.said ?? []), { u, t, r: game.round }] };
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/public`, JSON.stringify({ ...pub, said: game.said }));
  }

  // GD6-GD9: the Mũ trắng mode eliminates one player per round until someone wins.
  async function nextRound(r) {
    if (!r) { // a vote just closed
      r = tally(game);
      game = eliminate(game);
    }
    if (game.pendingGuess) {
      await net.set(`${base}/hostState`, JSON.stringify(game));
      await net.set(`${base}/public`, JSON.stringify({ ...pub, phase: 'guess', ends: endsFor('guess'), alive: game.alive, lastOut: game.lastOut, pending: { ...r, accused: game.pendingGuess, winner: null } }));
      if (isBot(game.pendingGuess)) { game = guessWord(game, guessFor((game.said ?? []).filter((x) => x.u !== game.white), level(game.white))); return nextRound(r); }
      return;
    }
    if (game.winner) return finish(r);
    game = { ...game, round: game.round + 1 };
    await net.set(`${base}/hostState`, JSON.stringify(game));
    await net.set(`${base}/public`, JSON.stringify({ ...pub, phase: 'describe', ends: endsFor('describe'), round: game.round, order: game.order, alive: game.alive, lastOut: game.lastOut, voted: [], pending: null }));
    bots.poke();
  }

  async function finish(r = tally(game)) {
    if (game.white && !game.winner) return nextRound();
    const result = { count: r.count, accused: r.accused, winner: game.winner ?? r.winner, liar: game.liar, white: game.white ?? null, common: game.common, odd: game.odd, blank: game.blank, guess: game.spyGuess ?? null };
    if (result.winner === 'guess') { // GD3: the blank spy was caught and gets one guess
      await net.set(`${base}/public`, JSON.stringify({ ...pub, phase: 'guess', ends: endsFor('guess'), voted: Object.keys(game.votes), pending: { ...r, winner: null } }));
      if (isBot(game.liar)) { game = guessWord(game, guessFor((game.said ?? []).filter((x) => x.u !== game.liar), level(game.liar))); return finish(r); }
      return;
    }
    await net.set(`${base}/public`, JSON.stringify({ ...pub, phase: 'result', ends: null, voted: Object.keys(game.votes), result }));
  }

  async function onInbox(raw) {
    const inbox = raw && Object.fromEntries(Object.entries(raw).map(([u, m]) => [u, parse(m)]));
    const gu = guesser();
    if (game && pub?.phase === 'guess' && inbox?.[gu]?.guess != null && inbox[gu].round === game.round) {
      game = guessWord(game, inbox[gu].guess);
      return game.white ? nextRound(pub.pending) : finish(pub.pending);
    }
    if (game && pub?.phase === 'describe' && inbox) {
      for (const [u, m] of Object.entries(inbox)) if (m?.round === game.round && typeof m.say === 'string' && m.say.trim() && game.order.includes(u)) await hear(u, m.say.trim().slice(0, 80));
      return;
    }
    if (!game || pub?.phase !== 'vote' || !inbox) return;
    let g = game;
    for (const [u, msg] of Object.entries(inbox)) {
      if (msg?.round !== g.round || !msg.target || g.votes[u] === msg.target) continue;
      try { g = castVote(g, u, msg.target); } catch { /* ignore votes from spectators or bad targets */ }
    }
    if (g === game) return;
    game = g;
    await net.set(`${base}/hostState`, JSON.stringify(game));
    if (allVoted(game)) return finish();
    await net.set(`${base}/public`, JSON.stringify({ ...pub, voted: Object.keys(game.votes) }));
  }

  let myVote = null;
  const vote = (target) => {
    myVote = { round: pub.round, target };
    render();
    return net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify(myVote));
  };

  // GD12: typing the clue is optional; it lets bots and people who missed it know what was said.
  function sayBox() {
    if (!(pub.alive ?? pub.players).includes(ctx.uid) || (pub.said ?? []).some((x) => x.u === ctx.uid && x.r === pub.round)) return null;
    const say = () => { if (sayText.trim()) { net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: pub.round, say: sayText.trim() })); sayText = ''; } };
    return h('div', { class: 'box' }, h('label', {}, 'Câu tả của bạn (nói miệng thì bỏ trống cũng được, nhưng bot chỉ đọc được câu gõ)',
      h('input', { maxlength: 80, value: sayText, oninput: (e) => { sayText = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') say(); } })), h('button', { onclick: say }, 'Gửi câu tả'));
  }

  function render() {
    showTime();
    const inGame = pub?.players?.includes(ctx.uid);
    const hostBtn = (label, fn) => ctx.isHost && h('button', { class: 'primary', onclick: fn }, label);
    if (!pub || pub.phase === 'lobby') {
      const online = Object.values(ctx.players()).filter((p) => p.online).length;
      return show(root,
        h('ul', { class: 'muted intro' }, h('li', {}, 'Mọi người nhận cùng một từ, riêng gián điệp nhận từ khác hoặc không có từ.'), h('li', {}, 'Lần lượt tả từ của mình bằng một câu, rồi bầu ra gián điệp.'), h('li', {}, 'Kiểu từ hơi khác: chính gián điệp cũng không biết mình là gián điệp.')),
        ctx.isHost && h('div', { class: 'box' },
          h('label', {}, 'Kiểu chơi', h('select', { onchange: (e) => { setup.mode = e.target.value; render(); } }, MODES.filter(([k]) => k !== 'white').map(([k, l]) => h('option', { value: k, selected: k === setup.mode }, l)))),
          h('label', {}, 'Thời gian tả, mỗi người', h('select', { onchange: (e) => { setup.say = Number(e.target.value); } }, [15, 30, 45, 60, 0].map((s) => h('option', { value: s, selected: s === setup.say }, s ? `${s} giây` : 'Không giới hạn')))),
          h('label', {}, 'Thời gian bầu và đoán từ', h('select', { onchange: (e) => { setup.vote = Number(e.target.value); } }, [30, 60, 90, 120, 0].map((s) => h('option', { value: s, selected: s === setup.vote }, s ? `${s} giây` : 'Không giới hạn')))),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: setup.white && setup.mode === 'odd', disabled: setup.mode !== 'odd', onchange: (e) => { setup.white = e.target.checked; } }), 'Thêm Mũ trắng (từ 5 người, loại dần nhiều vòng)'),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: setup.adult, onchange: (e) => { setup.adult = e.target.checked; } }), 'Bộ từ người lớn (nhậu, hẹn hò, đi làm, tiền nong)'),
          h('label', {}, 'Bộ từ riêng (để trống thì dùng bộ có sẵn). Mỗi dòng một cặp: từ chung / từ của gián điệp',
            h('textarea', { rows: 4, placeholder: 'Ví dụ: tên bài hát A / tên bài hát B', oninput: (e) => { setup.words = e.target.value; } }, setup.words))),
        ctx.isHost && botControls(ctx),
        ctx.isHost && h('p', { class: 'muted' }, 'Bot tự tả từ và bầu theo câu mọi người đã gõ. Với bộ từ riêng hoặc từ người lớn, bot chỉ tả chung chung và bầu đại.'),
        h('p', {}, `Cần ${MIN_PLAYERS}-${MAX_PLAYERS} người. Đang có ${online}.`),
        ctx.isHost ? h('button', { class: 'primary', onclick: start, disabled: online < MIN_PLAYERS }, 'Bắt đầu') : h('p', { class: 'muted' }, 'Chờ chủ phòng bắt đầu...'));
    }
    const order = h('ol', { class: 'speak-order' }, pub.order.map((u, i) => h('li', { class: u === ctx.uid ? 'me' : '' },
      h('b', {}, String(i + 1)), h('span', {}, name(u) + (u === ctx.uid ? ' (bạn)' : '')), i === 0 && h('small', {}, 'nói trước'), ...(pub.said ?? []).filter((x) => x.u === u).map((x) => h('q', {}, x.t)))));
    if (!inGame && pub.phase !== 'result') {
      return show(root, timer, h('p', {}, 'Bạn vào giữa ván, chờ ván sau nhé.'), h('h3', {}, 'Thứ tự nói'), order);
    }
    const ROLE = { liar: 'gián điệp', white: 'Mũ trắng', villager: 'dân' };
    const lastOut = pub.lastOut && h('div', { class: 'card' }, h('p', {}, `Vòng trước: ${name(pub.lastOut.uid)} bị loại, là ${ROLE[pub.lastOut.role]}.`));
    const tie = pub.white && pub.round > 1 && pub.phase === 'describe' && !pub.lastOut && h('div', { class: 'card' }, h('p', {}, 'Vòng trước hòa phiếu, không ai bị loại.'));
    const alive = pub.alive ?? pub.players;
    if (pub.white && !alive.includes(ctx.uid) && pub.phase !== 'result' && pub.phase !== 'guess') {
      return show(root, timer, lastOut, h('p', {}, 'Bạn đã bị loại. Ngồi xem mọi người chơi tiếp nhé, đừng gợi ý.'), h('h3', {}, 'Thứ tự nói'), order,
        pub.phase === 'describe' ? hostBtn('Mở bỏ phiếu', openVote) : [h('p', { class: 'muted' }, `Đã bầu ${(pub.voted || []).length}/${alive.length}.`), hostBtn('Chốt phiếu ngay', finish)]); // the host keeps running the game after being voted out
    }
    if (pub.phase === 'describe') {
      return show(root,
        timer, lastOut, tie,
        coach(revealed ? 'Nhớ từ rồi úp lại. Tới lượt thì tả từ bằng một câu, đừng nói thẳng từ.' : 'Che màn hình rồi chạm vào thẻ để xem từ của bạn.', true),
        h('button', { class: 'word-card ' + (revealed ? 'up' : 'down'), 'aria-pressed': String(revealed), onclick: () => { revealed = !revealed; render(); } },
          revealed ? (mine?.white ? [h('small', {}, 'Bạn là'), h('strong', {}, 'Mũ trắng'), h('small', {}, 'Bạn không có từ. Nghe mọi người tả để đoán từ chung. Chạm để úp lại')]
            : mine?.spy ? [h('small', {}, 'Bạn là'), h('strong', {}, 'Gián điệp'), h('small', {}, 'Nghe mọi người tả để đoán từ chung. Chạm để úp lại')]
            : [h('small', {}, 'Từ của bạn'), h('strong', {}, mine?.word ?? '...'), h('small', {}, 'Chạm để úp lại')])
            : [noteArt(), h('strong', {}, 'Chạm để xem từ'), h('small', {}, 'Đừng để ai nhìn màn hình')]),
        h('h3', {}, 'Thứ tự nói'), order, sayBox(),
        ctx.isHost && h('p', { class: 'muted' }, pub.ends ? 'Hết giờ thì máy tự mở bỏ phiếu. Mọi người tả xong sớm thì bấm luôn.' : 'Mọi người tả xong một vòng thì bấm Mở bỏ phiếu.'), hostBtn('Mở bỏ phiếu', openVote));
    }
    if (pub.phase === 'vote') {
      const voted = pub.voted || [];
      return show(root, timer,
        coach(voted.includes(ctx.uid) ? 'Bạn đã bầu. Chạm người khác nếu muốn đổi phiếu.' : 'Chạm vào người bạn nghi là gián điệp.', !voted.includes(ctx.uid)),
        h('h3', {}, pub.white ? 'Bầu loại ai?' : 'Ai là gián điệp?'),
        h('div', { class: 'suspects' }, alive.filter((u) => u !== ctx.uid).map((u) =>
          h('button', { class: 'suspect', 'aria-pressed': String(myVote?.round === pub.round && myVote.target === u), onclick: () => vote(u) },
            name(u)))),
        h('p', { class: 'muted' }, `Đã bầu ${voted.length}/${alive.length}. Bấm người khác để đổi phiếu.`),
        voted.includes(ctx.uid) && h('p', {}, 'Bạn đã bầu.'),
        ...(pub.said?.length ? [h('h3', {}, 'Mọi người đã tả'), order] : []),
        hostBtn('Chốt phiếu ngay', finish));
    }
    if (pub.phase === 'guess') {
      const spy = pub.pending.accused === ctx.uid;
      const who = pub.white ? 'Mũ trắng' : 'gián điệp';
      return show(root, timer,
        h('div', { class: 'card' }, h('h2', {}, `${name(pub.pending.accused)} là ${who}!`), h('p', {}, pub.white ? 'Mũ trắng được đoán từ chung một lần. Đoán đúng thì thắng một mình.' : 'Gián điệp được đoán từ chung một lần. Đoán đúng thì vẫn thắng.')),
        spy ? h('div', { class: 'box' }, h('label', {}, 'Từ chung là gì?', h('input', { maxlength: 40, value: guessText, oninput: (e) => { guessText = e.target.value; },
          onkeydown: (e) => { if (e.key === 'Enter' && guessText.trim()) net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: pub.round, guess: guessText.trim() })); } })),
          h('button', { class: 'primary', onclick: () => guessText.trim() && net.set(`${base}/inbox/${ctx.uid}`, JSON.stringify({ round: pub.round, guess: guessText.trim() })) }, 'Đoán'))
          : h('p', { class: 'muted' }, `Chờ ${name(pub.pending.accused)} đoán từ...`));
    }
    const r = pub.result;
    const winnersOf = (x) => ({ liar: [x.liar], white: [x.white], both: [x.liar, x.white], villagers: pub.players.filter((u) => u !== x.liar && u !== x.white) }[x.winner] ?? []);
    return show(root,
      h('div', { class: 'card ' + (winnersOf(r).includes(ctx.uid) ? 'win' : 'lose') }, // coloured for the viewer
        h('h2', {}, { liar: 'Gián điệp thắng!', white: 'Mũ trắng thắng!', both: 'Gián điệp và Mũ trắng cùng thắng!', villagers: 'Dân làng thắng!' }[r.winner]),
        !r.white && h('p', {}, r.accused ? `Bị bầu nhiều nhất: ${name(r.accused)}` : 'Hòa phiếu, không ai bị bắt.'),
        h('p', {}, `Gián điệp là ${name(r.liar)}`), r.white && h('p', {}, `Mũ trắng là ${name(r.white)}`), r.guess && h('p', {}, `Đoán từ: ${r.guess}`)),
      h('div', { class: 'word-pair' },
        h('div', { class: 'word-card up' }, h('small', {}, 'Từ của mọi người'), h('strong', {}, r.common)),
        h('div', { class: 'word-card up odd' }, h('small', {}, `Từ của ${name(r.liar)}`), h('strong', {}, r.blank ? '(không có từ)' : r.odd))),
      h('h3', {}, 'Số phiếu'),
      h('div', { class: 'vote-bars' }, Object.entries(r.count || {}).sort((a, b) => b[1] - a[1]).map(([u, n]) =>
        h('div', { class: 'vote-bar' + (u === r.liar ? ' liar' : '') }, h('span', {}, name(u) + (u === r.liar ? ' (gián điệp)' : '')),
          h('i', { style: `--w:${Math.round((100 * n) / Math.max(1, pub.players.length - 1))}%` }), h('b', {}, String(n))))),
      hostBtn('Ván mới', start));
  }

  render();
  return { rerender: render, unmount: () => { clearInterval(tick); bots.stop(); unsubs.forEach((f) => f()); } };
}
