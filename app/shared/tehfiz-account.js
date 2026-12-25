/* ═══════════════════════════════════════════════════════════════════════
   tehfiz-account.js — TehfizAccount — a8
   a5 (Emad): one Google account per browser. Signing out here signs out of
   teaching as well, signing in as someone else replaces whoever was signed in,
   in every tab, and the hifz record the account had open closes with it.
   An adult's Google sign-in for Tehfiz (server: account.js, migration 0022).
   Shared by the student app (adult learners, later parents) and the Puzzles
   app. Teachers keep their own sign-in in the teacher app.

   window.TehfizAccount
     mountButton(host, {role, onDone(account), onNeedsAdult(confirm), onError(msg)})
         draws Google's button in host. A first sign-in comes back through
         onNeedsAdult: nothing is stored until confirm() is called, which sends
         the same Google answer again with "18 or over" ticked.
     signOut(opts)      sign the person out of this browser: Learn, parents, Puzzles and
                        teaching ({keepTeacher:true}: not teaching)
     teacher()          the teacher sign-in in this browser {email, status}, or null
     codeSignOut()      sign out a student's code + PIN, from a page other than the student app
     token()            the account token, or null
     me()               the cached account {id, name, email, roles[], adult}, or null
     refresh()          fetch me again (null when signed out)
     roles(), hasRole(r), addRole(r), removeRole(r)
     api(path, opts)    fetch with the account token; 401 signs out
     exportData()       everything held for the account, as an object
     deleteAccount()    deletes the account and its own records
     onChange(fn)       fn(account|null) after sign in, sign out or a change

   Stored on the device: tehfiz_account_token (the token) and
   tehfiz_account_me (the account as last fetched, for drawing before the
   network answers). Nothing else.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizAccount) return;

const VERSION = 'a8';
const GOOGLE_CLIENT_ID = '142230941138-hk9t4a97vngre0rik8lvtfm7drec66kt.apps.googleusercontent.com';
const K = { token: 'tehfiz_account_token', me: 'tehfiz_account_me', api: 'tehfiz_account_api' };

function apiBase() {
  let o = null;
  try { o = localStorage.getItem(K.api); if (o === null) o = localStorage.getItem('tehfiz_claim_api'); } catch {}
  if (o !== null) return o.replace(/\/+$/, '');
  return location.protocol === 'file:' ? 'http://localhost:8788' : '';
}
function get(k) { try { return localStorage.getItem(k); } catch { return null; } }
function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} }

let tok = get(K.token);
let acct = null;
try { acct = tok ? JSON.parse(get(K.me) || 'null') : null; } catch { acct = null; }
const listeners = new Set();
function emit() { listeners.forEach((fn) => { try { fn(acct); } catch (e) { console.error(e); } }); }
function keep(a) { acct = a || null; set(K.me, a ? JSON.stringify(a) : null); emit(); }

async function api(path, opts = {}) {
  const headers = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (tok && !opts.noAuth) headers.Authorization = 'Bearer ' + tok;
  let res;
  try {
    res = await fetch(apiBase() + path, { method: opts.method || 'GET', headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body) });
  } catch { const e = new Error('You seem to be offline.'); e.status = 0; throw e; }
  let data = null;
  try { data = await res.json(); } catch {}
  // Only if this is still the sign-in the answer is about.
  if (res.status === 401 && !opts.noAuth && headers.Authorization === 'Bearer ' + tok) signOut({ keepTeacher: true });
  if (!res.ok) { const e = new Error((data && data.error) || ('http ' + res.status)); e.status = res.status; throw e; }
  return data;
}

/* ── Google Identity Services ─────────────────────────────────────────── */
let gsiP = null;
function loadGsi() {
  if (window.google && google.accounts && google.accounts.id) return Promise.resolve(true);
  if (gsiP) return gsiP;
  gsiP = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true; s.defer = true;
    s.onload = () => resolve(true);
    s.onerror = () => { gsiP = null; resolve(false); };
    document.head.appendChild(s);
  });
  return gsiP;
}
/* A signed one-time value from our API that Google copies into its answer;
   the API checks it (auth.js). Fetched for each button, so it is always fresh. */
async function nonce() {
  try { const r = await fetch(apiBase() + '/api/auth/nonce'); const j = r.ok ? await r.json() : null; return (j && j.nonce) || null; }
  catch { return null; }
}

/* GSI keeps one configuration per page, so the latest button's handlers are
   the ones a credential goes to. */
let current = null;
async function onCredential(resp) {
  const h = current; if (!h || !resp || !resp.credential) return;
  const send = async (adult) => {
    try {
      const d = await api('/api/account/google', { method: 'POST', noAuth: true,
        body: { credential: resp.credential, adult: !!adult, role: h.role || undefined } });
      if (d && d.needsAdult) { if (h.onNeedsAdult) h.onNeedsAdult(() => send(true), d.email || ''); return; }
      if (acct && acct.id !== d.account.id) dropRecord(recordOpen());
      const t = teacher();
      if (t && !sameEmail(t.email, d.account.email)) dropTeacher();
      tok = d.token; set(K.token, tok); set(NOPICK, null); keep(d.account);
      if (h.onDone) h.onDone(d.account);
    } catch (e) { if (h.onError) h.onError(e.message || 'Sign-in failed.'); }
  };
  send(false);
}

async function mountButton(host, opts = {}) {
  if (!host) return;
  host.textContent = 'Loading Google sign-in…';
  const [ok, n] = await Promise.all([loadGsi(), nonce()]);
  if (!ok || !n) { host.textContent = 'Google sign-in could not load. Check your connection and try again.'; return; }
  if (!host.isConnected) return;   // a6: redrawn while Google was loading; another button may be up
  current = opts;
  window.tehfizGsi = 'account';   // the teacher app draws its own button: whoever set Google up last gets the answer
  try {
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onCredential,
      use_fedcm_for_prompt: true, nonce: n, auto_select: false });
    host.textContent = '';
    google.accounts.id.renderButton(host, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill' });
  } catch {
    host.textContent = 'Google sign-in is not available from ' + location.origin + '.';
  }
}

/* ── a5: one person per browser ───────────────────────────────────────── */
const T = { token: 'tehfiz_sync_token', who: 'tehfiz_sync_teacher' };
const C = { token: 'tehfiz_claim_token', code: 'tehfiz_claim_code', wipe: 'tehfiz_claim_wipe' };
const readJ = (k) => { try { return JSON.parse(get(k) || 'null'); } catch { return null; } };
const sameEmail = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
function teacher() { return get(T.token) ? readJ(T.who) : null; }
/* The teacher app, when it is this page, hears the event; in another tab, its
   storage listener. A teacher's lessons and names stay on the device. */
function dropTeacher() {
  set(T.token, null); set(T.who, null);
  try { window.dispatchEvent(new CustomEvent('tehfiz-teacher-out')); } catch {}
}
/* The record this account had open in the student app. A code + PIN that isn't
   one of the account's records is someone else's sign-in and stays. */
function recordOpen() { return !!get(C.token) && (readJ('tehfiz_learner_recs') || []).some((r) => r.code === get(C.code)); }
function dropRecord(own) {
  ['tehfiz_learner', 'tehfiz_learner_recs', 'tehfiz_learner_dev', 'tehfiz_child_names_tok'].forEach((k) => set(k, null));
  if (own) codeSignOut();
}
function codeSignOut() {
  if (window.TehfizClaim && window.TehfizClaim.signOut) { window.TehfizClaim.signOut(true); return; }
  set(C.token, null); set(C.code, null); set('tehfiz_journey_plan', null);
  set(C.wipe, '1');   // the student app takes its lessons off the device when it next opens
}

function signOut(opts) {
  const had = !!tok, own = had && recordOpen(), keepT = !!(opts && opts.keepTeacher);
  if (!keepT && get(T.token)) dropTeacher();
  tok = null; set(K.token, null);
  set(NOPICK, get(T.token) ? '1' : null);   // a3: don't pick the teacher sign-in up again
  try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch {}
  if (had || acct) keep(null);
  dropRecord(own);
}

async function refresh() {
  if (!tok) return null;
  try { keep(await api('/api/account/me')); } catch (e) { if (e.status === 401) return null; }
  return acct;
}

function roles() { return (acct && acct.roles) || []; }
/* a3 (Emad): a page with its own sign-in (Puzzles) picks up the sign-ins this
   browser already has. A teacher signed in to the teacher app: the account for
   the same email, no Google step (POST /api/account/from-teacher). Not after
   "Sign out" here. A child on a code + PIN gets no account: codeSignIn() says
   which code, and codeMap() reads that record's memorisation map. */
const NOPICK = 'tehfiz_account_nopickup';
async function pickUp(opts = {}) {
  if (tok) return acct;
  const tt = get('tehfiz_sync_token');
  if (!tt || (get(NOPICK) === '1' && !opts.force)) return null;
  if (get(C.token) && !opts.force) return null;   // a5: a student's code + PIN is in use here; don't put the teacher over it
  try {
    const r = await fetch(apiBase() + '/api/account/from-teacher', { method: 'POST',
      headers: { Authorization: 'Bearer ' + tt, 'Content-Type': 'application/json' }, body: JSON.stringify({ role: opts.role }) });
    if (!r.ok) return null;
    const d = await r.json();
    tok = d.token; set(K.token, tok); set(NOPICK, null); keep(d.account);
    return acct;
  } catch { return null; }
}
function codeSignIn() {
  const t = get(C.token), c = get(C.code);
  return t && c ? { code: c } : null;
}
async function codeMap() {
  const t = get('tehfiz_claim_token');
  if (!t) return null;
  try {
    const r = await fetch(apiBase() + '/api/student/plan', { headers: { Authorization: 'Bearer ' + t } });
    if (!r.ok) return null;
    const d = await r.json();
    return d.map || null;
  } catch { return null; }
}
async function setName(name) { keep(await api('/api/account/name', { method: 'POST', body: { name } })); return acct; }   // a2
async function changeRole(body) { keep(await api('/api/account/roles', { method: 'POST', body })); return acct; }

/* a7: the account is deleted. The puzzles played in this browser stay in it, as a guest's; the notes of
   what was agreed with the server go. */
function leftHere() {
  const id = window.TehfizCloud && acct ? TehfizCloud.person(acct.email) : null; if (!id) return;
  ['tehfiz_puzzle_log', 'tehfiz_puzzle_prefs', 'tehfiz_puzzle_comp_ms', 'tehfiz_puzzles_map'].forEach((k) => {
    const v = get(k + ':' + id); if (v != null && get(k) == null) set(k, v);
    set(k + ':' + id, null);
  });
  set('tehfiz_puzzle_sync:' + id, null); if (!teacher()) set('tehfiz_cloud:' + id, null);
}

/* a5: signed in, out or as someone else in another tab. */
window.addEventListener('storage', (e) => {
  if (e.key !== K.token && e.key !== null) return;
  const now = get(K.token);
  if (now === tok) return;
  tok = now; acct = tok ? readJ(K.me) : null;
  emit();
});

window.TehfizAccount = {
  version: VERSION,
  mountButton, signOut, refresh, api,
  teacher, dropTeacher, codeSignOut,                            // a5
  token: () => tok,
  me: () => acct,
  roles, hasRole: (r) => roles().includes(r),
  addRole: (r) => changeRole({ add: r }),
  setName,                                         // a2: parents and learners (teachers: profile name)
  pickUp, codeSignIn, codeMap,                     // a3: Puzzles picks up the teacher / code sign-in
  removeRole: (r) => changeRole({ remove: r }),
  exportData: () => api('/api/account/export'),
  deleteAccount: async () => { const r = await api('/api/account', { method: 'DELETE', body: { confirm: 'DELETE' } }); leftHere(); signOut({ keepTeacher: true }); return r; },
  onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
};
})();
