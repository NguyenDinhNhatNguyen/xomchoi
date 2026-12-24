// Big announcements in the middle of the screen: every game must tell the table what just happened.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wolfNews, liarNews, tableNews, HOT } from '../js/news.js';
import { GAMES as FUN } from '../js/games/fun/engine.js';
import { GAMES as DECK } from '../js/games/deck/engine.js';

const you = (u) => ({ me: 'Bạn', a: 'An', b: 'Bình' })[u];
const texts = (l) => l.map((x) => x.text);
const wolf = (p) => ({ phase: 'discuss', round: 1, n: 1, lines: [], seats: ['me', 'a', 'b'], ...p });
const say = (l) => ({ died: `${you(l.uid)} đã chết trong đêm.`, peace: 'Đêm qua không ai chết.', votes: 'Phiếu: An 2', noLynch: 'Không ai bị treo cổ.' })[l.t] ?? '';

test('Ma sói: báo đêm xuống, trời sáng, ai chết, bỏ phiếu và phe thắng', () => {
  const night = wolf({ phase: 'night' });
  assert.deepEqual(texts(wolfNews(wolf(), night, 'me', you, say)), ['Đêm xuống']);
  const dawn = wolf({ lines: [{ t: 'morning', n: 1 }, { t: 'died', uid: 'a', by: 'night' }] });
  assert.deepEqual(texts(wolfNews(night, dawn, 'me', you, say)), ['Trời sáng', 'An đã chết trong đêm.']);
  const two = wolf({ lines: [{ t: 'died', uid: 'a', by: 'night' }, { t: 'died', uid: 'b', by: 'night' }] });
  assert.deepEqual(texts(wolfNews(night, two, 'me', you, say)), ['Trời sáng', 'An và Bình đã chết']);
  assert.deepEqual(texts(wolfNews(night, wolf({ lines: [{ t: 'died', uid: 'me', by: 'night' }] }), 'me', you, say)), ['Trời sáng', 'Bạn đã chết!']);
  assert.deepEqual(texts(wolfNews(night, wolf({ lines: [{ t: 'peace' }] }), 'me', you, say)), ['Trời sáng', 'Đêm qua không ai chết.']);
  assert.deepEqual(texts(wolfNews(wolf(), wolf({ phase: 'vote' }), 'me', you, say)), ['Bỏ phiếu: treo cổ ai?']);
  assert.deepEqual(texts(wolfNews(wolf({ phase: 'vote' }), wolf({ phase: 'over', won: ['me'], lines: [{ t: 'votes' }] }), 'me', you, say, 'Dân làng thắng!')), ['Dân làng thắng!'], 'dòng đếm phiếu không bật lên');
});

test('Vừa vào phòng hoặc tải lại trang thì không báo lại chuyện cũ', () => {
  const p = wolf({ lines: [{ t: 'died', uid: 'a' }] });
  assert.deepEqual(wolfNews(null, p, 'me', you, say), []);
  assert.deepEqual(tableNews(null, { kind: 'ludo', phase: 'play', round: 1, lines: [{ uid: 'a', text: 'đá một ngựa về chuồng' }], seats: ['a', 'b', 'me'] }, 'me', you), []);
  assert.deepEqual(liarNews(null, { phase: 'vote' }, 'me', you), []);
});

test('Trò bàn: báo bắt đầu, việc lớn, tới lượt mình, ai thắng. Việc nhỏ thì không', () => {
  const base = { kind: 'ludo', phase: 'play', round: 1, seats: ['a', 'b', 'me'], lines: [], waiting: ['a'] };
  assert.deepEqual(texts(tableNews({ phase: 'lobby' }, base, 'me', you, { title: 'Cờ cá ngựa' })), ['Cờ cá ngựa: bắt đầu!']);
  assert.deepEqual(texts(tableNews(base, { ...base, lines: [{ uid: 'a', text: 'đổ 4' }] }, 'me', you)), []);
  assert.deepEqual(texts(tableNews(base, { ...base, lines: [{ uid: 'a', text: 'đi ngựa 2, đá một ngựa về chuồng' }], waiting: ['me'] }, 'me', you)), ['An đi ngựa 2, đá một ngựa về chuồng', 'Tới lượt bạn!']);
  assert.deepEqual(texts(tableNews(base, { ...base, phase: 'over', waiting: [], result: { winners: ['b'], text: '' } }, 'me', you)), ['Bình thắng!']);
  assert.deepEqual(texts(tableNews(base, { ...base, phase: 'over', waiting: [], result: { winners: ['me'], text: '' } }, 'me', you)), ['Bạn thắng!']);
  assert.deepEqual(texts(tableNews({ ...base, seats: ['a', 'me'] }, { ...base, seats: ['a', 'me'], waiting: ['me'] }, 'me', you)), [], 'hai người thì không nhắc lượt liên tục');
});

test('Tên người trong câu {uid} được thay bằng biệt danh', () => {
  const base = { kind: 'west', phase: 'play', round: 1, seats: ['a', 'b', 'me'], lines: [], waiting: ['a'] };
  assert.deepEqual(texts(tableNews(base, { ...base, lines: [{ uid: 'a', text: 'bắn {b}. {b} mất 1 máu' }] }, 'me', you)), ['An bắn Bình']);
});

test('Ai là gián điệp: báo tả từ, bỏ phiếu, ai bị loại, kết quả', () => {
  const p = { phase: 'describe', round: 1, alive: ['a', 'b', 'me'] };
  assert.deepEqual(texts(liarNews({ phase: 'lobby' }, p, 'me', you)), ['Xem từ của bạn rồi lần lượt tả!']);
  assert.deepEqual(texts(liarNews(p, { ...p, phase: 'vote' }, 'me', you)), ['Bỏ phiếu: ai là gián điệp?']);
  assert.deepEqual(texts(liarNews({ ...p, phase: 'vote' }, { ...p, round: 2, lastOut: { uid: 'a' }, alive: ['b', 'me'] }, 'me', you)), ['An bị loại']);
  assert.deepEqual(texts(liarNews({ ...p, phase: 'vote' }, { ...p, phase: 'result', result: { winner: 'liar', liar: 'a' } }, 'me', you)), ['Gián điệp là An. Gián điệp thắng!']);
});

test('Trò nào cũng được xét: có danh sách việc lớn, hoặc ghi rõ là màn hình tự báo', () => {
  for (const k of [...Object.keys(FUN), ...Object.keys(DECK)]) assert.ok(k in HOT, `${k} chưa có trong HOT`);
});

test('Chơi lại ngay sau khi hết ván thì báo bắt đầu, và feed phân biệt vừa vào phòng với ván mới', async () => {
  const { feed } = await import('../js/news.js');
  const base = { kind: 'ludo', phase: 'play', seats: ['a', 'b', 'me'], lines: [], waiting: ['a'] };
  const make = (p, n) => tableNews(p, n, 'me', you);
  assert.deepEqual(texts(make({ ...base, phase: 'over', result: {} }, base)), ['Bắt đầu!']);
  const shown = [], show = (_, t) => shown.push(t);
  feed(show)(null, base, make);
  assert.deepEqual(shown, [], 'vừa vào giữa ván: im lặng');
  const f = feed(show); f(null, null, make); f(null, base, make);
  assert.deepEqual(shown, ['Bắt đầu!'], 'đang ở sảnh thì ván mới mở');
});

test('Ổ Trứng Rồng: báo trứng nở, bị chặn, tới lượt và người thắng', async () => {
  const { eggNews } = await import('../js/news.js');
  const base = { phase: 'turn', seats: ['a', 'b', 'me'], turn: 'a', lines: [] };
  const line = (l) => ({ boom: 'Trứng nở! An bị loại.', draw: 'An rút 1 lá.' })[l.t];
  assert.deepEqual(texts(eggNews(base, { ...base, turn: 'me', lines: [{ t: 'draw' }, { t: 'boom' }] }, 'me', you, line)), ['Trứng nở! An bị loại.', 'Tới lượt bạn!']);
  assert.deepEqual(texts(eggNews(base, { ...base, phase: 'over', winner: 'a', lines: [{ t: 'win' }] }, 'me', you, line)), ['An thắng!']);
});

test('Ma sói: treo cổ xong vào đêm ngay thì báo người bị treo trước, rồi mới báo đêm xuống. Tin chết có hình', () => {
  const line = (l) => ({ died: `${you(l.uid)} bị treo cổ.`, noLynch: 'Không ai bị treo cổ.' })[l.t];
  const r = wolfNews(wolf({ phase: 'vote' }), wolf({ phase: 'night', lines: [{ t: 'died', uid: 'a', by: 'lynch' }] }), 'me', you, line);
  assert.deepEqual(texts(r), ['An bị treo cổ.', 'Đêm xuống']);
  assert.deepEqual(r.map((x) => x.art), ['rope', 'moon']);
  const n = wolfNews(wolf({ phase: 'night' }), wolf({ lines: [{ t: 'died', uid: 'a', by: 'night' }] }), 'me', you, say);
  assert.deepEqual(n.map((x) => x.art), ['sun', 'grave']);
});
