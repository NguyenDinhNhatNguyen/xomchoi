// Tiny realtime store: Firebase when configured, otherwise localStorage so
// several tabs of one browser can play together for testing.
import { firebaseConfig } from './config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
export const isLocal = !firebaseConfig || new URLSearchParams(location.search).has('local');

let impl;

async function initFirebase() {
  const { initializeApp } = await import(SDK + 'firebase-app.js');
  const auth = await import(SDK + 'firebase-auth.js');
  const db = await import(SDK + 'firebase-database.js');
  const app = initializeApp(firebaseConfig);
  const a = auth.getAuth(app);
  const cred = await auth.signInAnonymously(a);
  const d = db.getDatabase(app);
  const r = (p) => db.ref(d, p);
  return {
    uid: cred.user.uid,
    get: async (p) => (await db.get(r(p))).val(),
    set: (p, v) => db.set(r(p), v),
    update: (p, v) => db.update(r(p), v),
    remove: (p) => db.remove(r(p)),
    watch: (p, cb) => db.onValue(r(p), (s) => cb(s.val()), () => cb(null)),
    // Marks the player offline when the connection drops, online again on reconnect.
    presence(p) {
      const off = db.onValue(r('.info/connected'), (s) => {
        if (!s.val()) return;
        db.onDisconnect(r(p)).set(false).then(() => db.set(r(p), true)).catch(() => {});
      });
      // leaving or being sent out: stop marking this player online again
      return () => { off(); db.onDisconnect(r(p)).cancel().catch(() => {}); };
    },
  };
}

function initLocal() {
  const KEY = 'choichung-localdb';
  let uid = sessionStorage.getItem('choichung-uid');
  if (!uid) sessionStorage.setItem('choichung-uid', (uid = 'u' + Math.random().toString(36).slice(2, 10)));
  const load = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const at = (root, p) => p.split('/').reduce((o, k) => (o == null ? null : o[k] ?? null), root);
  const listeners = new Set();
  const notify = () => listeners.forEach((l) => l());
  window.addEventListener('storage', (e) => e.key === KEY && notify());
  function write(p, v) {
    const root = load();
    const keys = p.split('/');
    let o = root;
    for (const k of keys.slice(0, -1)) o = o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {};
    if (v == null) delete o[keys.at(-1)];
    else o[keys.at(-1)] = structuredClone(v);
    localStorage.setItem(KEY, JSON.stringify(root));
    notify();
  }
  return {
    uid,
    get: async (p) => at(load(), p),
    set: async (p, v) => write(p, v),
    update: async (p, v) => Object.entries(v).forEach(([k, x]) => write(p + '/' + k, x)),
    remove: async (p) => write(p, null),
    watch(p, cb) {
      let last;
      const l = () => {
        const v = at(load(), p);
        const s = JSON.stringify(v);
        if (s !== last) (last = s), cb(v);
      };
      listeners.add(l);
      l();
      return () => listeners.delete(l);
    },
    presence(p) {
      write(p, true);
      // shortcut: closing a tab does not mark it offline in local test mode.
      return () => {};
    },
  };
}

export async function init() {
  impl = isLocal ? initLocal() : await initFirebase();
  return impl.uid;
}

export const uid = () => impl.uid;
export const get = (p) => impl.get(p);
export const set = (p, v) => impl.set(p, v);
export const update = (p, v) => impl.update(p, v);
export const remove = (p) => impl.remove(p);
export const watch = (p, cb) => impl.watch(p, cb);
export const presence = (p) => impl.presence(p);
