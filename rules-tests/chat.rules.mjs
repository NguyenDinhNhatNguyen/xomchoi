// Firebase rules for the room chat, CH1-CH12 (docs/wolf-rules.md). Run with: npm run test:rules (needs Java 21+ and firebase-tools)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { get, put, del, loadRules, reset } from './rtdb.mjs';

const R = 'rooms/ABCD';
const msg = (u, t = 'xin chào') => ({ u, t, at: Date.now() });
test.before(async () => { await loadRules(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')); });
test.beforeEach(async () => {
  await reset();
  await put(`${R}/host`, 'owner', 'host');
  await put(`${R}/chatAccess`, 'owner', { all: { host: true, an: true }, wolf: { soi: true }, spirit: { ma: true, thay: true } });
  await put(`${R}/chatRole`, 'owner', { spirit: { ma: 'yesno' } });
});

test('CH1: người có tên trong kênh thì gửi và đọc được', async () => {
  assert.ok((await put(`${R}/chat/all/1`, 'an', msg('an'))).ok);
  assert.ok((await get(`${R}/chat/all`, 'an')).ok);
});

test('CH1: người không có tên thì không gửi và không đọc được kênh đó', async () => {
  assert.equal((await put(`${R}/chat/wolf/1`, 'an', msg('an'))).ok, false, 'dân gửi vào kênh Sói');
  await put(`${R}/chat/wolf/1`, 'soi', msg('soi'));
  assert.equal((await get(`${R}/chat/wolf`, 'an')).ok, false, 'dân đọc kênh Sói');
  assert.equal((await get(`${R}/chat/all`, null)).ok, false, 'chưa đăng nhập');
});

test('Tin phải đúng người gửi, dài 1-200 chữ, không sửa tin cũ', async () => {
  assert.equal((await put(`${R}/chat/all/1`, 'an', msg('host'))).ok, false, 'mạo danh');
  assert.equal((await put(`${R}/chat/all/1`, 'an', msg('an', 'x'.repeat(201)))).ok, false, 'quá dài');
  assert.equal((await put(`${R}/chat/all/1`, 'an', msg('an', ''))).ok, false, 'rỗng');
  assert.equal((await put(`${R}/chat/all/1`, 'an', { ...msg('an'), extra: 1 })).ok, false, 'thêm trường lạ');
  assert.ok((await put(`${R}/chat/all/1`, 'an', msg('an'))).ok);
  assert.equal((await put(`${R}/chat/all/1`, 'an', msg('an', 'sửa'))).ok, false, 'sửa tin đã gửi');
});

test('Chỉ chủ phòng ghi được danh sách kênh và vai trong kênh', async () => {
  assert.equal((await put(`${R}/chatAccess/wolf/an`, 'an', true)).ok, false);
  assert.equal((await put(`${R}/chatRole/spirit/an`, 'an', 'yesno')).ok, false);
  assert.ok((await put(`${R}/chatAccess/wolf/an`, 'host', true)).ok);
});

test('CH7: chủ phòng tắt chat thì không ai gửi được', async () => {
  assert.ok((await put(`${R}/meta/chatOff`, 'host', true)).ok);
  assert.equal((await put(`${R}/chat/all/1`, 'an', msg('an'))).ok, false);
});

test('CH12: Con Ma chỉ gửi được Có hoặc Không, Thầy đồng gõ tự do', async () => {
  assert.equal((await put(`${R}/chat/spirit/1`, 'ma', msg('ma', 'Sói là An'))).ok, false);
  assert.ok((await put(`${R}/chat/spirit/2`, 'ma', msg('ma', 'Có'))).ok);
  assert.ok((await put(`${R}/chat/spirit/3`, 'ma', msg('ma', 'Không'))).ok);
  assert.ok((await put(`${R}/chat/spirit/4`, 'thay', msg('thay', 'An có phải Sói không?'))).ok);
});

test('Chủ phòng xóa được tin, người khác thì không', async () => {
  await put(`${R}/chat/all/1`, 'an', msg('an'));
  assert.equal((await del(`${R}/chat/all/1`, 'an')).ok, false);
  assert.ok((await del(`${R}/chat/all/1`, 'host')).ok);
});

test('CH8: chỉ nhận link mời Discord', async () => {
  assert.ok((await put(`${R}/meta/voice`, 'host', 'https://discord.gg/abc123')).ok);
  assert.ok((await put(`${R}/meta/voice`, 'host', 'https://discord.com/invite/abc-123')).ok);
  for (const bad of ['http://discord.gg/abc', 'https://evil.com/?https://discord.gg/x', 'javascript:alert(1)', 'https://discord.gg/a b']) assert.equal((await put(`${R}/meta/voice`, 'host', bad)).ok, false, bad);
  assert.equal((await put(`${R}/meta/voice`, 'an', 'https://discord.gg/abc123')).ok, false, 'không phải chủ phòng');
});

test('CH13: người chơi chỉ đọc được dòng tên mình trong danh sách kênh', async () => {
  assert.equal((await get(`${R}/chatAccess`, 'an')).ok, false, 'đọc cả danh sách');
  assert.equal((await get(`${R}/chatAccess/wolf`, 'an')).ok, false, 'đọc danh sách kênh Sói');
  assert.equal((await get(`${R}/chatAccess/wolf/soi`, 'an')).ok, false, 'dò tên người khác');
  assert.equal((await get(`${R}/chatRole/spirit`, 'an')).ok, false, 'dò ai là Con Ma');
  const mine = await get(`${R}/chatAccess/all/an`, 'an');
  assert.ok(mine.ok); assert.equal(mine.body, true);
  const no = await get(`${R}/chatAccess/wolf/an`, 'an');
  assert.ok(no.ok, 'dòng của mình ở kênh không được vào vẫn đọc được, trả về rỗng'); assert.equal(no.body, null);
  assert.equal((await get(`${R}/chatRole/spirit/ma`, 'ma')).body, 'yesno');
});

test('CH14: chủ phòng không đọc được kênh mình không được vào, nhưng xóa được cả mục chat', async () => {
  await put(`${R}/chat/wolf/1`, 'soi', msg('soi'));
  assert.equal((await get(`${R}/chat/wolf`, 'host')).ok, false, 'chủ phòng đọc kênh Sói');
  assert.ok((await get(`${R}/chat/all`, 'host')).ok, 'chủ phòng vẫn đọc kênh mình được vào');
  assert.equal((await del(`${R}/chat`, 'an')).ok, false, 'người chơi xóa cả mục chat');
  assert.ok((await del(`${R}/chat`, 'host')).ok);
  assert.equal((await get(`${R}/chat/wolf`, 'owner')).body, null);
  assert.equal((await put(`${R}/chat`, 'host', { all: { 1: msg('host') } })).ok, false, 'chủ phòng ghi đè cả mục chat');
});

test('CH15: mốc xóa chat chỉ chủ phòng ghi, phải là chữ ngắn', async () => {
  assert.ok((await put(`${R}/meta/chatEpoch`, 'host', '2n')).ok);
  assert.equal((await put(`${R}/meta/chatEpoch`, 'host', 5)).ok, false);
  assert.equal((await put(`${R}/meta/chatEpoch`, 'an', '3d')).ok, false);
});

test('Báo lỗi: ai đã đăng nhập cũng gửi được, không ai đọc hay sửa được', async () => {
  const rep = (t, more = {}) => ({ t, at: Date.now(), where: 'wolf', ua: 'test', ...more });
  assert.ok((await put('reports/1', 'an', rep('Bấm nút không ăn'))).ok);
  assert.ok((await put('reports/2', 'an', rep('Có kèm lỗi', { err: 'TypeError: x' }))).ok);
  assert.equal((await get('reports', 'an')).ok, false, 'đọc cả danh sách');
  assert.equal((await get('reports/1', 'an')).ok, false, 'đọc một báo lỗi');
  assert.equal((await put('reports/1', 'an', rep('sửa'))).ok, false, 'sửa báo lỗi cũ');
  assert.equal((await del('reports/1', 'an')).ok, false, 'xóa báo lỗi');
  assert.equal((await put('reports/3', null, rep('x'))).ok, false, 'chưa đăng nhập');
  assert.equal((await put('reports/4', 'an', rep(''))).ok, false, 'rỗng');
  assert.equal((await put('reports/5', 'an', rep('x'.repeat(501)))).ok, false, 'quá dài');
  assert.equal((await put('reports/6', 'an', rep('x', { la: 1 }))).ok, false, 'trường lạ');
});
