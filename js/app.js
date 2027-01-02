// Lobby: create or join a room, list players, mount the chosen game.
import * as net from './net.js';
import { setOpening, cupArt, clearCallouts, aboutBox, reportBox, h, show, toast, tiles, icon, confirmBox, helpBox } from './ui.js';
import { guide, familyOf, MOVES } from './help.js';
import { moveCards } from './games/board/howto-ui.js';
import { supportUrl } from './config.js';
import * as liar from './games/liar/ui.js';
import * as wolf from './games/wolf/ui.js';
import * as card from './games/card/ui.js';
import * as egg from './games/egg/ui.js';
import * as board from './games/board/ui.js';
import * as deck from './games/deck/ui.js';
import { isMuted, setMuted, sound } from './fx.js';
import { isBot, removeBot } from './bots.js';
import * as clock from './clock.js';

import * as fun from './games/fun/ui.js';
import { art } from './art.js';
import { GROUPS, entry, groupOf, roomGame, seatsText } from './games/catalog.js';
import { mountChat, accessMap } from './chat.js';
import { roomAccess } from './chatrules.js';
import { COUNTS, fresh, record, leaders } from './series.js';
const SCREENS = { wolf, liar, card, egg, board, deck, fun };
const app = document.getElementById('app');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O: easy to read aloud
const store = {
  get name() { return localStorage.getItem('choichung-name') || ''; },
  set name(v) { localStorage.setItem('choichung-name', v); },
  get room() { return localStorage.getItem('choichung-room'); },
  set room(v) { v ? localStorage.setItem('choichung-room', v) : localStorage.removeItem('choichung-room'); },
};

const cleanName = (s) => s.trim().replace(/\s+/g, ' ').slice(0, 16);
const cleanCode = (s) => s.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const joinUrl = (code) => `${location.origin}${location.pathname}?r=${code}${net.isLocal ? '&local' : ''}`;

// Bug reports go to reports/ in the database: anyone may write one, nobody can read them from the site.
let lastErr = '';
window.addEventListener('error', (e) => { lastErr = `${e.message} @ ${e.filename?.split('/').pop()}:${e.lineno}`; });
window.addEventListener('unhandledrejection', (e) => { lastErr = String(e.reason?.message ?? e.reason); });
const report = (where) => reportBox(async (t) => (await online(), net.set)(`reports/${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
  { t, at: Date.now(), where: where.slice(0, 40), ua: navigator.userAgent.slice(0, 250), ...(lastErr && { err: lastErr.slice(0, 300) }) }));

async function newCode() {
  for (let i = 0; i < 20; i++) {
    const c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    if (!(await net.get(`rooms/${c}/host`))) return c;
  }
  throw new Error('Không tạo được mã phòng, thử lại nhé');
}

// Every game under its theme; the buttons on top narrow it to one theme. Used by the home page and by "Đổi trò".
let onlyGroup = null;
function gamePicker(onPick, current, groups = GROUPS) {
  const box = h('div', { class: 'picker' });
  const paint = () => box.replaceChildren(
    h('div', { class: 'themes', role: 'group', 'aria-label': 'Chọn nhóm trò' }, [{ id: null, name: 'Tất cả', color: 'var(--accent)' }, ...groups].map((g) => h('button', {
      type: 'button', class: 'theme' + (g.id === onlyGroup ? ' on' : ''), style: `--tc:${g.color}`, 'aria-pressed': String(g.id === onlyGroup), onclick: () => { onlyGroup = g.id; paint(); },
    }, g.name))),
    ...groups.filter((g) => !groups.some((x) => x.id === onlyGroup) || g.id === onlyGroup).map((g) => h('section', { class: 'theme-block', style: `--tc:${g.color}` },
      h('h3', {}, g.name, h('small', {}, `${g.games.length} trò`)),
      tiles(g.games.map(entry).map((e) => ({ id: e.id, name: e.name, note: seatsText(e), color: g.color })), onPick, current, true))));
  paint();
  return box;
}

function home(prefill = '') {
  const nameIn = h('input', { maxlength: 16, placeholder: 'Biệt danh, đừng dùng tên thật', value: store.name, autocomplete: 'off' });
  const codeIn = h('input', { maxlength: 4, placeholder: 'ABCD', value: prefill, autocomplete: 'off', class: 'code-in' });
  const gameTiles = gamePicker((id) => (entry(id).screen === 'solo' ? alone(id) : create(id)));
  const needName = () => {
    const n = cleanName(nameIn.value);
    if (!n) toast('Nhập biệt danh trước nhé');
    else store.name = n;
    return n;
  };
  async function create(game) {
    if (!needName()) return;
    try {
      await online();
      const code = await newCode();
      await net.set(`rooms/${code}/host`, net.uid());
      await net.set(`rooms/${code}/meta`, { game, createdAt: Date.now() });
      enter(code);
    } catch (e) { toast(e.message); }
  }
  async function join() {
    const code = cleanCode(codeIn.value);
    if (!needName()) return;
    if (code.length !== 4) return toast('Mã phòng có 4 chữ cái');
    try { await online(); } catch (e) { return toast(e.message); }
    if (!(await net.get(`rooms/${code}/host`))) return toast('Không thấy phòng ' + code);
    enter(code);
  }
  const last = store.room;
  app.className = 'home';
  // One centred column: title, one "join" strip, then the game grid. Same order on phone and desktop.
  show(app,
    h('header', { class: 'hero' },
      h('h1', {}, 'Xóm Chơi'),
      h('p', {}, 'Game cho cả nhà và bạn bè. Mỗi người một điện thoại, không cần tài khoản.')),
    h('form', { class: 'join-bar', onsubmit: (e) => { e.preventDefault(); join(); } },
      h('label', {}, 'Biệt danh', nameIn),
      h('label', {}, 'Mã phòng', codeIn),
      h('button', { class: 'primary' }, 'Vào phòng'),
      last && h('button', { type: 'button', class: 'link', onclick: () => { codeIn.value = last; join(); } }, `Vào lại phòng ${last}`)),
    h('section', { class: 'games' }, h('h2', {}, 'Hoặc tạo phòng mới: chạm vào một trò'), gameTiles),
    h('footer', { class: 'site' },
      h('span', {}, 'Làm cho gia đình và bạn bè chơi vui. Điểm trong game là điểm ảo.'),
      h('button', { class: 'icon-btn', onclick: () => report('home') }, icon('bug'), 'Báo lỗi'),
      h('button', { class: 'icon-btn', onclick: aboutBox }, icon('info'), 'Thông tin'),
      supportUrl && h('a', { class: 'icon-btn', href: supportUrl, target: '_blank', rel: 'noopener' }, icon('coffee'), 'Mời mình ly cà phê'),
      net.isLocal && h('span', {}, 'Chế độ thử: mở nhiều tab để giả làm nhiều người.')));
}

// A game for one: no nickname, no room, nothing sent to the database.
async function alone(id) {
  const { mount } = await import('./games/solo/screen.js');
  const q = net.isLocal ? '&local' : '';
  history.replaceState(null, '', `${location.pathname}?solo=${id}${q}`);
  mount(app, id, () => { history.replaceState(null, '', location.pathname + (net.isLocal ? '?local' : '')); home(); });
  scrollTo(0, 0);
}

async function enter(code) {
  const base = `rooms/${code}`;
  const uid = net.uid();
  const host = await net.get(`${base}/host`);
  const meta = await net.get(`${base}/meta`);
  let current = roomGame(meta, await net.get(`${base}/family`));
  if (!current) return toast('Phòng này dùng game chưa hỗ trợ');
  if (await net.get(`${base}/kicked/${uid}`)) return toast('Chủ phòng đã mời bạn ra khỏi phòng này');
  const me = await net.get(`${base}/players/${uid}`);
  await net.set(`${base}/players/${uid}`, { name: store.name, joinedAt: me?.joinedAt ?? Date.now(), online: true });
  const stopPresence = net.presence(`${base}/players/${uid}/online`);
  store.room = code;
  history.replaceState(null, '', joinUrl(code));

  let players = {}, people = {}, bots = {}, kicked = false;
  const list = h('ul', { class: 'players' });
  const gameRoot = h('div', { class: 'game' });
  // Invite panel: the link, a copy or share button, and the QR code in one place.
  const qrBox = h('div', { class: 'qr box', hidden: true });
  const copyLink = async () => {
    const url = joinUrl(code);
    if (navigator.share) return navigator.share({ title: 'Vào phòng ' + code, url }).catch(() => {});
    await navigator.clipboard.writeText(url);
    toast('Đã chép link');
  };
  const inviteBtn = h('button', { class: 'icon-btn', 'aria-expanded': 'false', onclick: () => {
    qrBox.hidden = !qrBox.hidden;
    inviteBtn.setAttribute('aria-expanded', String(!qrBox.hidden));
    if (qrBox.hidden) return;
    let img = null;
    if (window.qrcode) { const qr = window.qrcode(0, 'M'); qr.addData(joinUrl(code)); qr.make(); img = h('img', { src: qr.createDataURL(6, 2), alt: 'Mã QR để vào phòng ' + code }); }
    qrBox.replaceChildren(h('p', {}, `Mã phòng ${code}. Quét mã hoặc gửi link cho bạn bè.`), img,
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: copyLink }, icon('link'), navigator.share ? 'Chia sẻ link' : 'Chép link')));
  } }, icon('link'), 'Mời');
  const muteBtn = h('button', { class: 'icon-btn icon-only', onclick: () => { setMuted(!isMuted()); paintMute(); } });
  const paintMute = () => {
    const label = isMuted() ? 'Đang tắt tiếng, bấm để bật' : 'Đang có tiếng, bấm để tắt';
    muteBtn.replaceChildren(icon(isMuted() ? 'mute' : 'sound'));
    muteBtn.setAttribute('aria-label', label);
    muteBtn.title = label;
    muteBtn.setAttribute('aria-pressed', String(!isMuted()));
  };
  paintMute();
  // Pause: anyone asks, the host pauses once more than half of the people ask, only the host resumes.
  let pause = {};
  const pauseBtn = h('button', { class: 'icon-btn', hidden: true, onclick: () => net.set(`${base}/pause/asks/${uid}`, pause.asks?.[uid] ? null : true) });
  const pauseBox = h('div', { class: 'pause-box', hidden: true, role: 'status' });
  // one write, so nobody sees "not paused" while the old asks are still there and pauses again
  const resume = () => net.set(`${base}/pause`, { total: (Number(pause.total) || 0) + (Date.now() - pause.at) });
  const paintPause = () => {
    clock.setPause(pause);
    const asks = Object.keys(pause.asks || {}).filter((u) => pause.asks[u]);
    const humans = Object.keys(people).filter((u) => people[u].online !== false);
    if (host === uid && !pause.at && clock.decide(pause.asks, humans)) net.update(`${base}/pause`, { at: Date.now() });
    const mine = !!pause.asks?.[uid];
    pauseBtn.replaceChildren(icon('pause'), pause.at ? 'Đang dừng' : mine ? `Đã xin (${asks.length}/${humans.length})` : asks.length ? `Tạm dừng (${asks.length}/${humans.length})` : 'Tạm dừng');
    pauseBtn.setAttribute('aria-pressed', String(mine));
    pauseBtn.disabled = !!pause.at;
    gameRoot.inert = !!pause.at;
    gameRoot.classList.toggle('paused', !!pause.at);
    pauseBox.hidden = !pause.at;
    if (pause.at) pauseBox.replaceChildren(h('strong', {}, 'Đang tạm dừng'), h('span', { class: 'muted' }, `Người xin: ${asks.map((u) => players[u]?.name || '?').join(', ') || 'chủ phòng'}`),
      host === uid ? h('button', { class: 'primary', onclick: resume }, icon('play'), 'Chơi tiếp') : h('span', { class: 'muted' }, 'Chờ chủ phòng bấm Chơi tiếp.'));
  };
  // Leaving in layers: mid-game "Rời" asks first; the host can stop the game and go back to the room lobby.
  let playing = false, wasPlaying = null;
  // Open in the lobby, folded once a game starts so the game sits at the top. The player may still open it.
  const playersBox = h('details', { class: 'box', open: true }, h('summary', {}, 'Người chơi'), list);
  const parsePub = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return null; } };
  const lobbyBtn = h('button', { class: 'icon-btn', hidden: true, onclick: async () => {
    if (!(await confirmBox('Dừng ván này và về sảnh của phòng? Mọi người sẽ về chỗ chọn trò.', 'Về sảnh'))) return;
    game.unmount();
    await Promise.all(['hostState', 'inbox', 'private', 'public'].map((k) => net.remove(`${base}/${k}`)));
    gameRoot.replaceChildren();
    game = mountGame();
  } }, icon('home'), 'Về sảnh');
  const exit = () => { chat.stop(); store.room = null; clock.setPause(null); game.unmount(); unsub(); stopPresence?.(); history.replaceState(null, '', location.pathname + (net.isLocal ? '?local' : '')); home(); };
  const leave = async () => {
    if (playing && !(await confirmBox(host === uid ? 'Bạn là chủ phòng. Rời giữa ván thì ván dừng cho tới khi bạn vào lại. Vẫn rời?' : 'Rời phòng giữa ván?', 'Rời phòng'))) return;
    await net.set(`${base}/players/${uid}/online`, false).catch(() => {}); // so the others see "đã rời phòng"
    const last = host === uid && !Object.entries(people).some(([u, p]) => u !== uid && p.name && p.online !== false);
    exit();
    // The host was the last one here: nothing said or played in the room stays online.
    if (last) await Promise.all(['hostState', 'inbox', 'extra', 'private', 'public', 'chat', 'chatAccess', 'chatRole', 'bots', 'pause'].map((k) => net.remove(`${base}/${k}`))
      .concat(Object.keys(people).map((u) => net.remove(`${base}/players/${u}`)))).catch(() => {});
  };
  const kick = async (u) => {
    if (!(await confirmBox(`Mời ${players[u]?.name || 'người này'} ra khỏi phòng? Người đó sẽ không vào lại được phòng này.`, 'Mời ra'))) return;
    await net.set(`${base}/kicked/${u}`, true);
    await net.remove(`${base}/players/${u}`);
  };
  // Room notices: who came, left, came back, was sent out, which bot was added or removed. Not on the first load.
  let seenPeople = null, seenBots = null;
  const notice = (msg) => { toast(msg); sound('join'); };
  const diff = (old, now, added, gone, kind) => {
    if (old) for (const [u, p] of Object.entries(now)) {
      if (u === uid || !p.name) continue;
      const was = old[u];
      if (!was?.name) notice(added(p.name));
      else if (kind && was.online !== false && p.online === false) notice(`${p.name} đã rời phòng`);
      else if (kind && was.online === false && p.online !== false) notice(`${p.name} đã quay lại`);
    }
    if (old) for (const [u, p] of Object.entries(old)) if (u !== uid && p.name && !now[u]?.name) notice(gone(p.name));
  };

  // Room chat (CH1-CH8): Ma sói writes its own access while a game runs; otherwise everyone in the room shares one channel.
  const voiceBtn = h('a', { class: 'icon-btn', target: '_blank', rel: 'noopener noreferrer', hidden: true }, 'Vào kênh thoại');
  const chat = mountChat({ base, uid, isHost: host === uid, names: () => players, onVoice: (url) => { voiceBtn.hidden = !url; if (url) voiceBtn.href = url; } });
  let lastAccess = '', pubKnown = false; // pubKnown: never overwrite a running game's access before we have read its state
  const syncAccess = () => {
    if (host !== uid || !pubKnown || (current.id === 'wolf' && playing)) return;
    const open = roomAccess(people, uid);
    if (!open) return;
    const a = JSON.stringify(accessMap(open));
    if (a !== lastAccess) { lastAccess = a; net.set(`${base}/chatAccess`, JSON.parse(a)); }
  };

  // The chosen game, shown in the lobby. The host can change it for any other game without making a new room.
  const gameName = h('small', {});
  const gameBar = h('div', { class: 'game-bar', hidden: true });
  const switchGame = () => {
    const d = h('dialog', { class: 'help pick', 'aria-label': 'Đổi trò' },
      h('div', { class: 'row pick-head' }, h('h2', {}, 'Đổi trò'), h('button', { class: 'icon-btn', onclick: () => d.close() }, 'Đóng')),
      gamePicker(async (id) => {
        d.close();
        d.remove();
        if (id === current.id) return;
        try {
          await Promise.all(['hostState', 'inbox', 'private', 'public'].map((k) => net.remove(`${base}/${k}`))); // the next screen must not load this game's state
          await net.set(`${base}/family`, { f: entry(id).screen, kind: id });
        } catch (e) { toast(e.message); }
      }, current.id, GROUPS.filter((g) => g.id !== 'solo')));
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
    d.querySelector('.tile.on')?.scrollIntoView({ block: 'center' });
  };
  // Several games in a row (NV1-NV6): the host's device counts, everyone sees the table after each game.
  let series = fresh(), pubNow = null;
  const seriesBox = h('div', { class: 'series', hidden: true });
  const saveSeries = (s) => { series = s; paintSeries(); if (host === uid) net.set(`${base}/meta/series`, JSON.stringify(s)); };
  const nextGame = () => { saveSeries({ ...series, nextAt: null }); game.again(); };
  const secs = h('b', {});
  const between = h('section', { class: 'between', hidden: true, 'aria-label': 'Kết quả ván' }); // NV2: one panel tells who won, the score and what comes next
  let looking = null; // the game whose panel was put away to look at the table
  setOpening(() => [art(current.id), series.n === 1 ? null : `Ván ${series.played + 1}${series.n ? `/${series.n}` : ''}`]);
  const paintSeries = () => {
    const phase = pubNow?.phase === 'over' && game?.busy?.() ? 'play' : pubNow?.phase ?? 'lobby', mineRoom = host === uid;
    between.hidden = true;
    seriesBox.hidden = !game?.again || (series.n === 1 && (phase !== 'lobby' || !mineRoom));
    if (seriesBox.hidden) return;
    const of = series.n ? `/${series.n}` : '', count = (n) => (n ? `${n} ván` : 'Không giới hạn');
    if (phase === 'lobby') {
      return seriesBox.replaceChildren(h('strong', {}, 'Chơi liên tiếp'), ...(mineRoom
        ? [h('div', { class: 'pick' }, COUNTS.map((n) => h('button', { type: 'button', class: 'chip-btn' + (n === series.n ? ' on' : ''), 'aria-pressed': String(n === series.n), onclick: () => saveSeries(fresh(n)) }, count(n))))]
        : [h('span', {}, count(series.n))]));
    }
    const row = Object.entries(series.wins).sort((a, b) => b[1] - a[1]), top = leaders(series), nameOf = (u) => (u === uid ? 'Bạn' : u === 'duo' ? 'Người thứ hai' : players[u]?.name ?? 'Người đã rời');
    if (phase !== 'over' || !series.round) return seriesBox.replaceChildren(h('strong', {}, `Ván ${series.played + 1}${of}`), h('span', { class: 'muted' }, row.slice(0, 6).map(([u, w]) => `${nameOf(u)} ${w}`).join(' · ')));
    const won = series.last ?? [];
    seriesBox.replaceChildren(h('strong', {}, `Xong ván ${series.played}${of}`), h('button', { class: 'link', onclick: () => { looking = null; paintSeries(); } }, 'Xem tỉ số'));
    if (looking === series.round) return;
    clearCallouts();
    between.hidden = false;
    between.replaceChildren(h('div', { class: 'between-in' }, ...[
      won.length > 0 && cupArt(),
      h('p', { class: 'between-who' }, won.length ? `${won.map(nameOf).join(', ')} thắng ván ${series.played}` : `Ván ${series.played} hòa`),
      h('h2', {}, !series.done ? `Tỉ số sau ${series.played}${of} ván` : !top.length ? 'Hết trận, không ai thắng ván nào' : top.length > 1 ? `Hòa chung cuộc: ${top.map(nameOf).join(', ')}` : `${nameOf(top[0])} thắng cả trận!`),
      h('ol', { class: 'series-table' }, row.map(([u, w]) => h('li', { class: top.includes(u) ? 'top' : '' }, h('span', {}, nameOf(u)), series.last?.includes(u) && h('small', {}, '+1'), h('b', {}, w)))),
      series.nextAt && h('p', { class: 'between-next' }, 'Ván mới sau ', secs, ' giây'),
      mineRoom && !series.done && h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: nextGame }, 'Sang ván mới luôn'),
        series.nextAt && h('button', { onclick: () => saveSeries({ ...series, nextAt: null }) }, 'Khoan đã'),
        h('button', { onclick: () => saveSeries({ ...series, nextAt: null, done: true }) }, 'Kết thúc trận')),
      h('button', { class: 'link', onclick: () => { looking = series.round; paintSeries(); } }, 'Ẩn bảng, xem lại bàn'),
    ].filter(Boolean)));
    tickSeries();
  };
  const onPublic = (p) => {
    pubNow = p;
    setTimeout(settle); // after the game screen has read the same update
  };
  let unsettled = false;
  const settle = () => {
    const p = pubNow, phase = p?.phase ?? 'lobby';
    unsettled = phase === 'over' && !!game?.busy?.(); // the last move is still being shown: count the game when it ends
    if (unsettled) return;
    if (host === uid && series.n !== 1) {
      if (phase === 'over') { const s = record(series, p, clock.now()); if (s !== series) return saveSeries(s); }
      else if (phase === 'lobby') { if (series.played) return saveSeries(fresh(series.n)); }
      else if (series.done) return saveSeries(fresh(series.n));
      else if (series.nextAt) return saveSeries({ ...series, nextAt: null });
    }
    paintSeries();
  };
  const tickSeries = () => {
    if (unsettled) return settle();
    if (!series.nextAt || pubNow?.phase !== 'over') return;
    const ms = series.nextAt - clock.now();
    secs.textContent = Math.max(0, Math.ceil(ms / 1000));
    if (host === uid && ms <= 0 && !document.hidden) nextGame(); // nobody watching: do not keep playing by itself
  };
  const seriesTimer = setInterval(tickSeries, 500);
  const mountGame = () => {
    const g = groupOf(current.id);
    gameName.textContent = current.name;
    gameBar.style.setProperty('--tc', g?.color ?? 'var(--accent)');
    gameBar.replaceChildren(h('span', { class: 'tile-icon', 'aria-hidden': 'true' }, art(current.id)),
      h('div', {}, h('strong', {}, current.name), h('small', {}, `${g ? g.name + ' · ' : ''}${seatsText(current)}`)),
      host === uid ? h('button', { onclick: switchGame }, 'Đổi trò') : '');
    return SCREENS[current.screen].mount(gameRoot, { ...ctx, initial: current.id });
  };

  app.className = 'room';
  show(app,
    h('header', { class: 'room-head' },
      h('div', {}, gameName, h('div', { class: 'code' }, code)),
      h('div', { class: 'row' },
        muteBtn,
        pauseBtn,
        h('button', { class: 'icon-btn', onclick: () => { helpBox(guide, familyOf(current.id), current.id, (kind, head) => (head === MOVES ? moveCards(kind) : null)); } }, icon('help'), 'Cách chơi'),
        inviteBtn,
        h('button', { class: 'icon-btn icon-only', title: 'Báo lỗi', 'aria-label': 'Báo lỗi', onclick: () => report(current.id) }, icon('bug')),
        voiceBtn,
        host === uid && lobbyBtn,
        h('button', { class: 'icon-btn quiet', onclick: leave }, icon('exit'), 'Rời'))),
    qrBox,
    playersBox,
    pauseBox,
    gameBar,
    seriesBox, between,
    gameRoot,
    chat.el);

  const ctx = { code, uid, isHost: host === uid, players: () => players };
  let game = mountGame();
  try { series = { ...series, ...JSON.parse(meta.series) }; } catch { /* no series yet */ }
  paintSeries();
  const redraw = () => {
    players = { ...people, ...bots };
    list.replaceChildren(...Object.entries(players)
      .filter(([, p]) => p.name)
      .sort((a, b) => a[1].joinedAt - b[1].joinedAt)
      .map(([u, p]) => h('li', { class: p.online ? 'on' : 'off' }, p.name, u === host ? ' (chủ phòng)' : '', u === uid ? ' (bạn)' : '',
        isBot(u) && host === uid && h('button', { class: 'link', onclick: () => removeBot(code, u) }, 'Bỏ'),
        !isBot(u) && u !== uid && host === uid && h('button', { class: 'link', onclick: () => kick(u) }, 'Mời ra'))));
    paintPause();
    game.rerender();
    paintSeries();
    syncAccess();
  };
  const offs = [
    net.watch(`${base}/family`, (v) => {
      const next = roomGame(meta, v);
      if (!next || next.id === current.id) return;
      current = next;
      game.unmount();
      gameRoot.replaceChildren();
      game = mountGame();
      if (host !== uid) toast(`Chủ phòng đổi sang ${current.name}`);
    }),
    net.watch(`${base}/players`, (v) => { people = v || {}; diff(seenPeople, people, (n) => `${n} vào phòng`, (n) => `${n} đã bị mời ra khỏi phòng`, true); seenPeople = people; redraw();
      // A host who left while we were offline cleared the list: put our name back.
      if (v && !v[uid]?.name && !kicked) net.set(`${base}/players/${uid}`, { name: store.name, joinedAt: Date.now(), online: true }).catch(() => {}); }),
    net.watch(`${base}/bots`, (v) => { bots = v || {}; diff(seenBots, bots, (n) => `Đã thêm ${n}`, (n) => `Đã bỏ ${n}`, false); seenBots = bots; redraw(); }),
    net.watch(`${base}/kicked/${uid}`, (v) => { if (v) { kicked = true; toast('Chủ phòng đã mời bạn ra khỏi phòng'); exit(); } }),
    net.watch(`${base}/pause`, (v) => { pause = v || {}; paintPause(); game.rerender(); }),
    net.watch(`${base}/public`, (v) => { const p = parsePub(v); onPublic(p); playing = !!p && !['lobby', 'over', 'result'].includes(p.phase); lobbyBtn.hidden = pauseBtn.hidden = !playing; gameBar.hidden = !!p && p.phase !== 'lobby'; pubKnown = true; if (!playing) lastAccess = ''; syncAccess(); if (playing !== wasPlaying) playersBox.open = !playing; if (host === uid && wasPlaying === false && playing) net.remove(`${base}/chat`); wasPlaying = playing; })]; // liar ends on 'result'
  if (host !== uid) offs.push(net.watch(`${base}/meta/series`, (v) => { const s = parsePub(v); if (s) { series = s; paintSeries(); } }));
  const unsub = () => { clearInterval(seriesTimer); offs.forEach((f) => f()); };
}

const soloId = new URLSearchParams(location.search).get('solo');
// The home page and the games for one open at once; only a room has to wait for the connection.
const ready = net.init();
ready.catch(() => toast('Chưa kết nối được. Trò chơi một mình vẫn mở được, muốn vào phòng thì tải lại trang.'));
async function online() {
  const slow = setTimeout(() => toast('Đang kết nối...'), 500);
  try { await ready; } catch (e) { throw new Error('Không kết nối được: ' + e.message); } finally { clearTimeout(slow); }
}
if (entry(soloId)?.screen === 'solo') alone(soloId);
else home(cleanCode(new URLSearchParams(location.search).get('r') || ''));
