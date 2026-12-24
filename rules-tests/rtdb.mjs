// Tiny client for the Realtime Database emulator's REST API. Reusable in other projects: copy this file.
// No SDK needed: the emulator accepts unsigned ID tokens, so any uid can be faked for rules tests.
export const PROJECT = process.env.GCLOUD_PROJECT || 'demo-choichung';
const HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const NS = `${PROJECT}-default-rtdb`;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

// An unsigned token for this uid (accepted by the emulator only, never by real Firebase).
export function token(uid) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, iat: now, exp: now + 3600, auth_time: now, sub: uid, user_id: uid, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
}

// as: a uid, 'owner' (bypasses rules) or null (signed out). Returns { ok, status, body }.
export async function call(method, path, as, body) {
  const url = new URL(`http://${HOST}/${path.replace(/^\/+/, '')}.json`);
  url.searchParams.set('ns', NS);
  const headers = { 'Content-Type': 'application/json' };
  if (as === 'owner') headers.Authorization = 'Bearer owner';
  else if (as) url.searchParams.set('auth', token(as));
  const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { ok: res.ok, status: res.status, body: text ? JSON.parse(text) : null };
}
export const get = (path, as) => call('GET', path, as);
export const put = (path, as, v) => call('PUT', path, as, v);
export const del = (path, as) => call('DELETE', path, as);

export async function loadRules(text) { const r = await call('PUT', '.settings/rules', 'owner', JSON.parse(text)); if (!r.ok) throw new Error('rules not loaded: ' + JSON.stringify(r.body)); }
export const reset = () => put('', 'owner', null);
