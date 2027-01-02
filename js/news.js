// Pure: what to announce in the middle of the screen when a game's public state changes. Returns [{ text, tone }], shown by announce() in ui.js.
import { newLines } from './cues.js';

const say = (text, tone = 'info', art) => ({ text, tone, art }); // art: a drawing for big moments, see CALL_ART in ui.js
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const started = (prev, next) => prev && next && next.phase !== 'lobby' && (prev.phase === 'lobby' || prev.round !== next.round || (prev.phase === 'over' && next.phase !== 'over'));
const same = (prev, next) => prev && next && prev.phase !== 'lobby' && next.phase !== 'lobby' && !started(prev, next);

// Feeds a game's watcher into the announcer. An empty state seen earlier means we sat in the lobby, so the next state is a new game;
// a state on the very first call means we joined or reloaded in the middle: stay silent.
export function feed(show) {
  let seen = false;
  return (prev, next, make) => {
    const from = prev ?? (seen ? { phase: 'lobby' } : null);
    seen = true;
    if (next) for (const n of make(from, next)) show(n.art, n.text, n.tone);
  };
}

// Which log lines are big news, per game. null: that screen announces its own events. Small moves stay in the log only.
export const HOT = {
  ludo: /đá một|về đích|xuất/, oanquan: /ăn \d/, dots: /khép/, halma: /về đích|loại/, domino: /hết quân|Ván tắc|được \d+ điểm/, train: /hết quân|Ván tắc|mở đoàn tàu/, forty: /cam kết|^hô|^chọn|chia lại/, mahjong: /^(phỗng|kháng|ăn|Ù|Tự bốc|Hết quân)/,
  estate: /phá sản|Kẹt xe|^mua|đấu giá|hội chợ|bay tới|đồng ý đổi|trả nợ|thuê|hội|thưởng|phạt/i, tusac: /^(ăn|làm khạp)/, tamcuc: /^(ăn|trình)/, xqmahjong: /^(ù|Hết quân)/, loto: /kinh/i, slap: /đập/, spot: /tìm ra|chạm sai/,
  gold: /gãy|sửa|sập|vàng|soi/, bomb: /không hợp lệ|gạch từ/, oldmaid: /đôi/, gofish: /được \d+ lá|trúng lá/, memory: /trúng cặp/, liardice: /^cược/,
  wall: /đứng ngoài/, stack: /thả trượt|đứng ngoài/, dash: /về đích|đứng ngoài/, hop: /vấp|đứng ngoài/, land: /^xong/, conquest: /chiếm được|bị loại|đổi thẻ/, island: /đổ ra 7|xây làng|lên phố|dời bọn cướp|dùng lá|đổi hàng với/, quiz: /hết giờ/, jumble: /Đáp án/, rebus: /Đáp án/, songs: /đáp án|ra đề|bỏ lượt/i, wave: /gợi ý|hết giờ/, codes: /gợi ý|:|dừng/, draw: /đoán đúng|hết giờ|bỏ lượt/, truthdare: /quay trúng/, twotruths: /lật câu/, whomost: null, guess: null,
  trio: /gom đủ/, skull: /lật trúng|thắng thử thách|hô/, wine: /uống|Ngửa ly/, spy: /đoán/, rats: /gặp/, cuttle: /đánh|phá|cướp|chặn|phải dùng/, regicide: /Hạ được|Joker|Không đủ/,
  fox: /hắng lượt|đổi lá chủ/, parade: /phải lấy|đủ 6 màu|Hết chồng/, safari: /hết vòng/, second: /về nhì/, ninety: /ăn lượt|ngửa|Hết ván bài/, flags: /Chiếm cờ|Đào ngũ|Phản bội|Điều quân|Trinh sát/, haggis: /bom|cược|hết bài|Hết vòng/, tichu: /hô Tichu|bom|Rồng|hết bài|ước|Hết vòng/, rummi: /mở bài|hết quân|thắng ván/,
  knuckle: /phá/, yacht: /ghi (50|40|30|25) điểm/, farkle: /đổ hụt|dừng, ghi/, deca: /phạm quy|hết môn/, qwixx: /khóa hàng|bị phạt/, qwinto: /bị phạt/, rails: null, tenzi: /gom đủ/,
  ships: null, faces: /^(hỏi|đoán|trả lời)/, ice: /rơi thêm/, tower: null, croc: null, pirate: null, greed: /nổ|bắt một người/, bluffdeck: /^úp/, bluffpoker: /^hô/, gunpoker: /^tố/, roles: /./,
  relay: null, forge: null, fakeart: null, champ: null, witness: /^(mở vật chứng|chấm|nộp|chốt dùng)/,
  west: /^(bắn|thách|giam|cướp|phá|thả)|nổ tung|ngồi tù/, case: /nghi |kết án/,
  tienlen: /tứ quý|đôi thông|hết bài|tới trắng/, xidach: /xét bài/, poker: /tố|tất tay|bỏ bài/, baicao: null, baucua: null, cheat: /bắt nói dối/, hearts: /phạt/, court: /khai|bắt|chặn|dâng sớ|mất vai/, letter: /./, feast: null, sam: /tứ quý|sâm|hết bài|tới trắng/, phom: /ăn lá|móm|hạ phỏm|ù!/, maubinh: null,
};
const REALTIME = ['slap', 'spot', 'loto', 'bomb', 'quiz', 'jumble', 'rebus', 'songs', 'wall', 'stack', 'dash', 'hop', 'draw', 'relay', 'forge', 'champ', 'tenzi'];

export function names(list, you) { const n = list.map(you); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} và ${n.at(-1)}`; }

// Start, my turn and the winner: the same for every game. opt: { title, mine(state) -> is it my move, winners(state) -> uids }
export function commonNews(prev, next, uid, you, opt) {
  if (started(prev, next)) return [say(`${opt.title ? `${opt.title}: b` : 'B'}ắt đầu!`, 'start')];
  if (!same(prev, next)) return [];
  if (next.phase === 'over') {
    if (prev.phase === 'over') return [];
    const w = opt.winners(next) ?? [];
    return [w.length ? { ...say(`${names(w, you)} thắng!`, w.includes(uid) ? 'good' : 'bad'), art: 'cup' } : say('Hết ván!')];
  }
  return next.seats?.length > 2 && opt.mine(next) && !opt.mine(prev) ? [say('Tới lượt bạn!', 'good')] : [];
}

// Góc Tiệc, Quán Nói Dối, Đoán chữ, board games with many players, and Bài lá: lines are { uid, text }
export function tableNews(prev, next, uid, you, { title } = {}) {
  const out = [];
  if (same(prev, next)) {
    const hot = HOT[next.kind];
    for (const l of hot ? newLines(prev.lines, next.lines) : []) {
      if (!l.text || !hot.test(l.text)) continue;
      if (next.kind === 'conquest' && !/^đổi thẻ/.test(l.text)) { // bots take many regions a turn: tell only what matters to this player
        const [, place, foe] = l.text.match(/^đánh (.+?) của \{([^{}]+)\}/) ?? [], gone = l.text.match(/\{([^{}]+)\} bị loại/)?.[1];
        if (gone) out.push(say(`${you(gone)} bị loại!`, gone === uid ? 'bad' : 'good')); else if (l.uid === uid) out.push(say(`Chiếm được ${place}!`, 'good')); else if (foe === uid) out.push(say(`${you(l.uid)} chiếm ${place} của bạn!`, 'bad'));
        continue;
      }
      const text = l.text.split(/\. |, chờ/)[0].replace(/\{([^{}]+)\}/g, (_, u) => you(u));
      out.push(say(l.uid ? `${you(l.uid)} ${text}` : cap(text)));
    }
  }
  const mine = (p) => !REALTIME.includes(next?.kind) && !!p.waiting?.includes(uid);
  return [...out, ...commonNews(prev, next, uid, you, { title, mine, winners: (p) => p.result?.winners ?? (p.result?.winner ? [p.result.winner] : []) })];
}

const NIGHT = ['night', 'witch'], QUIET = ['morning', 'votes', 'pass', 'will'];
// lineText(l) is the sentence the log shows; win is the headline of the result page
export function wolfNews(prev, next, uid, you, lineText, win) {
  if (started(prev, next)) return [say('Ván bắt đầu. Xem vai của bạn!')];
  if (!same(prev, next)) return [];
  const out = [], dark = (p) => NIGHT.includes(p.phase);
  if (dark(prev) && !dark(next) && next.phase !== 'over') out.push(say('Trời sáng', 'good', 'sun'));
  const fresh = newLines(prev.lines, next.lines), dead = fresh.filter((l) => l.t === 'died');
  const art = (l) => (l.by === 'lynch' || !l.by ? 'rope' : 'grave');
  if (dead.some((l) => l.uid === uid)) out.push(say('Bạn đã chết!', 'bad', 'grave'));
  const others = dead.filter((l) => l.uid !== uid);
  if (others.length > 1) out.push(say(`${names(others.map((l) => l.uid), you)} đã chết`, 'bad', 'grave'));
  else if (others.length) out.push(say(lineText(others[0]), 'bad', art(others[0])));
  for (const l of fresh) if (l.t !== 'died' && !QUIET.includes(l.t)) { const t = lineText(l); if (t) out.push(say(t, l.t === 'boom' ? 'bad' : l.t === 'peace' ? 'good' : 'info', { peace: 'calm', noLynch: 'calm' }[l.t])); }
  if (dark(next) && !dark(prev)) out.push(say('Đêm xuống', 'bad', 'moon')); // after the hanging that ended the day
  if (next.phase === 'vote' && prev.phase !== 'vote') out.push(say('Bỏ phiếu: treo cổ ai?'));
  if (next.phase === 'over' && prev.phase !== 'over') out.push(say(win ?? 'Hết ván!', next.won?.includes(uid) ? 'good' : 'bad', 'cup'));
  return out;
}

export function liarNews(prev, next, uid, you) {
  if (!prev || !next || next.phase === 'lobby') return [];
  if (prev.phase === 'lobby' || (prev.phase === 'result' && next.phase !== 'result')) return [say('Xem từ của bạn rồi lần lượt tả!')];
  const out = [], u = next.lastOut?.uid;
  if (u && u !== prev.lastOut?.uid) out.push(say(`${you(u)} bị loại`, u === uid ? 'bad' : 'info'));
  if (next.phase === prev.phase) return out;
  if (next.phase === 'vote') out.push(say('Bỏ phiếu: ai là gián điệp?'));
  if (next.phase === 'guess') out.push(say(`${you(next.pending?.accused)} bị lộ và được đoán từ một lần`));
  if (next.phase === 'result') {
    const r = next.result, won = (r.winner === 'liar') === (r.liar === uid);
    out.push(say(`Gián điệp là ${you(r.liar)}. ${r.winner === 'liar' ? 'Gián điệp' : r.winner === 'white' ? 'Mũ trắng' : 'Phe thường'} thắng!`, won ? 'good' : 'bad'));
  }
  return out;
}

const EGG = ['nope', 'noped', 'saved', 'revive', 'timer', 'timerboom', 'arma', 'shielded', 'boom', 'stole', 'named', 'claimed', 'bell'];
export function eggNews(prev, next, uid, you, lineText) {
  const out = same(prev, next) ? newLines(prev.lines, next.lines).filter((l) => EGG.includes(l.t)).map((l) => say(lineText(l), /boom/.test(l.t) ? 'bad' : l.t === 'saved' || l.t === 'revive' ? 'good' : 'info')) : [];
  return [...out, ...commonNews(prev, next, uid, you, { mine: (p) => p.phase === 'turn' && p.turn === uid, winners: (p) => (p.winner ? [p.winner] : []) })];
}

export function boardNews(prev, next, uid, you) {
  const out = same(prev, next) ? newLines(prev.lines, next.lines).filter((l) => l.check).map(() => say('Chiếu!', 'bad')) : [];
  if (next.kind === 'chess' && same(prev, next) && newLines(prev.lines, next.lines).some((l) => /nổ mất/.test(l.text))) out.push(say('Nổ!', 'bad'));
  if (next.kind === 'chess' && same(prev, next)) for (const l of newLines(prev.lines, next.lines)) if (/^dùng lá|bất tử nên/.test(l.text)) out.push(say(cap(l.text), 'bad')); // Giữ cao điểm
  if (next.kind === 'maths' && same(prev, next)) for (const l of newLines(prev.lines, next.lines)) if (l.cap) out.push(say(l.text.split('. ').at(-1)));
  if (next.kind === 'beasts' && same(prev, next)) for (const l of newLines(prev.lines, next.lines)) for (const m of l.text.matchAll(/, ([^,]+) sập bẫy/g)) out.push(say(`${m[1]} sập bẫy!`, 'bad'));
  if (next.kind === 'grapes' && same(prev, next) && prev.lines.length < 2 && next.lines.length === 2) out.push(say(`${you(next.seats[next.lines[1].side])} chọn sau nên đi trước`));
  if (next.kind === 'hideout' && same(prev, next)) for (const l of newLines(prev.lines, next.lines)) { const [, fight] = l.text.split(': '); if (fight) out.push(say(cap(fight))); }
  if (next.kind === 'shobu' && same(prev, next) && newLines(prev.lines, next.lines).some((l) => /rơi khỏi bàn/.test(l.text))) out.push(say('Một quân rơi khỏi bàn!', 'bad'));
  if (next.kind === 'triarmy' && same(prev, next)) for (const l of newLines(prev.lines, next.lines)) {
    if (/bắn rơi/.test(l.text)) out.push(say('Máy bay bị bắn rơi!', 'bad'));
    for (const m of l.text.matchAll(/([^.]+) thành anh hùng/g)) out.push(say(`${m[1].trim()} thành anh hùng!`));
  }
  return [...out, ...commonNews(prev, next, uid, you, { mine: () => false, winners: (p) => (p.result?.winner ? [p.result.winner] : []) })].map((n) => (n.text === 'Hết ván!' ? say('Hòa!') : n));
}
