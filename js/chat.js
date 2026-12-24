// Room chat by channel (CH1-CH8 in docs/wolf-rules.md). The host writes who may use each channel to
// rooms/{code}/chatAccess; each player may read only their own line there (CH13), so we watch one path per channel.
import * as net from './net.js';
import { h, icon } from './ui.js';
import { CHANNELS, MAX_TEXT, YES_NO, validVoice } from './chatrules.js';

// { all: [uids], ... } -> { all: { uid: true }, ... } for Firebase; empty channels are left out.
export const accessMap = (a) => Object.fromEntries(Object.entries(a).filter(([, l]) => Array.isArray(l) && l.length).map(([ch, l]) => [ch, Object.fromEntries(l.map((u) => [u, true]))]));

export function mountChat({ base, uid, isHost, names, onVoice }) {
  let access = {}, roleOf = {}, meta = {}, open = false, cur = 'all', text = '';
  const msgs = {}, unread = {}, offs = {};
  const name = (u) => names()[u]?.name ?? '???';
  const mine = () => CHANNELS.filter(([ch]) => access[ch]).map(([ch]) => ch);

  const panel = h('details', { class: 'chat' });
  panel.addEventListener('toggle', () => { open = panel.open; if (open) unread[cur] = 0; paint(); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { panel.open = false; } });

  function follow() { // watch only the channels we may read
    // Firebase cancels a watch for good when its read is refused, so drop them while chat is off and watch again after.
    const want = new Set(meta.chatOff ? [] : mine());
    for (const ch of Object.keys(offs)) if (!want.has(ch)) { offs[ch](); delete offs[ch]; }
    for (const ch of want) if (!offs[ch]) offs[ch] = net.watch(`${base}/chat/${ch}`, (v) => {
      const list = Object.entries(v || {}).sort((a, b) => a[1].at - b[1].at);
      const before = msgs[ch]?.length ?? 0;
      msgs[ch] = list.map(([, m]) => m);
      if (!(open && cur === ch)) unread[ch] = (unread[ch] ?? 0) + Math.max(0, msgs[ch].length - before);
      paint();
    });
    if (!want.has(cur)) cur = [...want][0] ?? 'all';
  }

  // Built once so typing keeps focus while new messages arrive.
  const input = h('input', { maxlength: MAX_TEXT, placeholder: 'Nhập tin nhắn', 'aria-label': 'Tin nhắn',
    oninput: (e) => { text = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') send(); } });
  const yesNo = () => roleOf[cur] === 'yesno'; // CH12

  async function send(fixed) {
    const t = (fixed ?? text).trim().slice(0, MAX_TEXT);
    if (!t || !access[cur]) return;
    if (fixed == null) { text = ''; input.value = ''; }
    await net.set(`${base}/chat/${cur}/${Date.now()}-${uid.slice(0, 6)}`, { u: uid, t, at: Date.now() });
    paint();
  }

  function paint() {
    const typing = document.activeElement === input;
    const chans = mine();
    const total = chans.reduce((n, ch) => n + (unread[ch] ?? 0), 0);
    const closed = meta.chatOff ? 'Chủ phòng đã tắt chat.' : !chans.length ? 'Chat đang đóng. Ban đêm thì làng im lặng.' : null;
    const list = h('ol', { class: 'chat-list' }, (msgs[cur] ?? []).slice(-50).map((m) => h('li', { class: m.u === uid ? 'me' : '' }, h('b', {}, name(m.u) + ': '), m.t)));
    panel.replaceChildren(...[
      h('summary', { 'aria-label': open ? 'Đóng tin nhắn' : total ? `Tin nhắn, ${total} tin mới` : 'Tin nhắn', title: 'Tin nhắn' }, icon('chat'), open && h('span', { class: 'chat-title' }, chans.length === 1 && !closed ? CHANNELS.find(([c]) => c === chans[0])[1] : 'Tin nhắn'), open && icon('close'), total > 0 && !open ? h('span', { class: 'chat-badge' }, String(total)) : null),
      chans.length > 1 && h('div', { class: 'chat-tabs', role: 'tablist' }, chans.map((ch) => h('button', {
        role: 'tab', 'aria-selected': String(ch === cur), class: ch === cur ? 'on' : '', onclick: () => { cur = ch; unread[ch] = 0; paint(); },
      }, CHANNELS.find(([c]) => c === ch)[1], unread[ch] ? ` (${unread[ch]})` : ''))),
      closed ? h('p', { class: 'muted' }, closed) : [list, yesNo()
        ? h('div', { class: 'row chat-send' }, h('small', { class: 'muted' }, 'Con Ma chỉ trả lời:'), YES_NO.map((a) => h('button', { onclick: () => send(a) }, a)))
        : h('div', { class: 'row chat-send' }, input, h('button', { class: 'primary', onclick: () => send() }, 'Gửi'))],
      isHost && h('div', { class: 'chat-host' },
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !meta.chatOff, onchange: (e) => net.set(`${base}/meta/chatOff`, !e.target.checked) }), 'Bật chat cho phòng'),
        h('label', {}, 'Link mời kênh thoại Discord', h('input', { value: meta.voice ?? '', placeholder: 'https://discord.gg/...', maxlength: 100,
          onchange: (e) => { const v = e.target.value.trim(); if (!v) net.remove(`${base}/meta/voice`); else if (validVoice(v)) net.set(`${base}/meta/voice`, v); else { e.target.value = meta.voice ?? ''; e.target.setCustomValidity('Chỉ nhận link https://discord.gg/... hoặc https://discord.com/invite/...'); e.target.reportValidity(); } } })))].flat().filter(Boolean));
    if (open) list.scrollTop = list.scrollHeight;
    if (typing) input.focus();
  }

  const stops = [
    ...CHANNELS.flatMap(([ch]) => [
      net.watch(`${base}/chatAccess/${ch}/${uid}`, (v) => { access[ch] = v === true; follow(); paint(); }),
      net.watch(`${base}/chatRole/${ch}/${uid}`, (v) => { roleOf[ch] = v ?? null; paint(); }),
    ]),
    net.watch(`${base}/meta`, (v) => { meta = v || {}; follow(); onVoice?.(validVoice(meta.voice) ? meta.voice : null); paint(); }),
  ];
  paint();
  return { el: panel, stop: () => { stops.forEach((f) => f()); Object.values(offs).forEach((f) => f()); } };
}
