/* ═══════════════════════════════════════════════════════════════════════
   name-sync.js — TehfizNameSync — n8
   Loaded by the teacher app from /app/teacher/name-sync.js?v=n8, after the
   TehfizSync module.

   It is one line: where the names and time zones are kept, when they last
   synced, and Turn on sync / Connect this device / Sync now. n8: the line is in
   three places: the foot of the Students list (#tnsBox), Student times
   (data-tns-box="mini": the line and its one button) and Settings → Account
   (data-tns-box="settings"), which also has "See what’s in your Drive": every
   file Tehfiz has in the hidden folder, read from Google when it is opened and
   only shown, never changed. Whoever draws a box calls render().

   Student names live only on the teacher's device; the Tehfiz server has no
   name column and never receives one. This optional feature keeps a copy of
   the name list in the teacher's OWN Google Drive, in the hidden app folder
   Google gives each app (appDataFolder), so names follow the teacher to every
   device they sign in on. The browser talks to Google directly — the names
   still never pass through Tehfiz's server.

   Permission: https://www.googleapis.com/auth/drive.appdata — Tehfiz can see
   only files it created in that hidden folder, nothing else in the Drive.
   Asked for once, when the teacher turns sync on, through Google's token
   popup (Google Identity Services token model). Access tokens last an hour;
   while one is valid every name change is pushed within a couple of seconds.
   When it has expired, the panel shows "Sync now" — Google only allows the
   popup that renews it from a tap.

   Account flag (n2): the server keeps a plain yes/no "name sync is on" for
   the teacher (GET/PUT /api/profile/name-sync) — never any names. A device
   that signs in while it is on offers "Connect this device" (one tap; Google
   needs a tap to open its window). Turning off can be for this device only,
   or for every device.

   n3: each student's own time zone travels with the name ({n, z}), for the
   same reason: it is about the student and stays off the Tehfiz server.

   Merge (n6): the name and the time zone each carry the time they were last
   changed. A blank never replaces a name. A rename made on one device since
   they last agreed goes to the others. When a student has two different names
   that were typed separately, nothing changes until the teacher picks one.
   (Until n5 one time covered both, so a device with no name that set a time
   zone could wipe the name everywhere.)
   Students removed from this device are left alone in the Drive copy.

   n7: bill-to names and payment details from Invoices go with the names, in a
   file of their own in the same folder (tehfiz-invoice-names.json): they too
   are other people's names, or the teacher's bank account, so not for the
   Tehfiz server. What changed here since the two last agreed goes up; anything
   else comes from the Drive.

   Self-contained:
     namespace      TehfizNameSync
     localStorage   tehfiz_names_*
     CSS classes    .tns-*
     DOM            fills #tnsBox and every [data-tns-box]
   Needs from TehfizSync: roster(), applyNames(), who(), isActive(), api(),
   googleClientId,
   and the 'tehfiz:names-changed' event it fires whenever it saves the roster.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TEHFIZ_NAMESYNC_VERSION = 'n8';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME = 'tehfiz-student-names.json';
const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const K = {
  on: 'tehfiz_names_on',        // '1' when this device syncs
  tok: 'tehfiz_names_tok',      // {t, exp, email}
  meta: 'tehfiz_names_meta',    // {studentId: lastChangedMs}
  snap: 'tehfiz_names_snap',    // {studentId: name} as last seen
  last: 'tehfiz_names_last',    // {at, n} last successful sync
  base: 'tehfiz_names_base',    // {studentId: name} this device and the Drive last agreed on
  asks: 'tehfiz_names_asks',    // {studentId: {mine, theirs, code}} waiting for the teacher
  dirty: 'tehfiz_names_dirty',  // '1' when local changes are waiting
  file: 'tehfiz_names_file',    // Drive file id
  inv: 'tehfiz_names_inv',      // n7: {file, b: {studentId: name}, p: payment details} last agreed for invoices
  onAt: 'tehfiz_names_on_at',   // when this device last turned it on/off (ms)
  optout: 'tehfiz_names_optout',// email: "not on this device", so no offer
};
const SS_LATER = 'tehfiz_names_later';   // sessionStorage: "Not now" until the tab closes

/* ── helpers ────────────────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const sync = () => window.TehfizSync || null;
function get(k, fb) { try { const v = localStorage.getItem(k); return v === null ? fb : JSON.parse(v); } catch { return fb; } }
function put(k, v) { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
function isOn() { return get(K.on, null) === '1'; }
function who() { const s = sync(); return s && s.who ? s.who() : null; }
function rosterNow() { const s = sync(); return s && s.roster ? s.roster() : []; }
// n3: what is tracked per student — the name and the time zone together.
function keyOf(s) { return (s.name || '') + '\u0001' + (s.tz || ''); }
function ago(ms) {
  const d = Math.max(0, Date.now() - ms) / 1000;
  if (d < 60) return 'just now';
  if (d < 3600) return Math.round(d / 60) + ' min ago';
  if (d < 86400) return Math.round(d / 3600) + ' h ago';
  try { return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch { return ''; }
}

let busy = false, status = '', statusErr = false, pushTimer = null, tokenClient = null, pendingState = null, afterToken = null;

/* ── token (Google Identity Services, token model) ─────────────────── */
function token() {
  const t = get(K.tok, null);
  const me = who();
  if (!t || !t.t || t.exp < Date.now()) return null;
  if (me && t.email && me.email && t.email !== me.email) return null;  // another account signed in
  return t.t;
}

let gisLoading = null;
function loadGis() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve(true);
  if (gisLoading) return gisLoading;
  gisLoading = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve(!!(window.google && google.accounts && google.accounts.oauth2));
    s.onerror = () => { gisLoading = null; resolve(false); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

function randomState() {
  const a = new Uint8Array(16); crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

function ensureClient() {
  if (tokenClient) return tokenClient;
  if (!(window.google && google.accounts && google.accounts.oauth2)) return null;
  const s = sync();
  if (!s || !s.googleClientId) return null;
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: s.googleClientId,
    scope: SCOPE,
    callback: onToken,
    error_callback: (e) => {
      pendingState = null;
      setStatus(e && e.type === 'popup_closed' ? 'Google sign-in window was closed — names not synced.' : 'Could not reach Google. Try Sync now again.', true);
    },
  });
  return tokenClient;
}

/* Must run inside a tap: Google blocks the popup otherwise. Nothing async may
   come before requestAccessToken, which is why the library is loaded early. */
function requestToken(then) {
  const c = ensureClient();
  if (!c) {
    loadGis().then(() => render());
    setStatus('Loading Google… tap again in a moment.', false);
    return;
  }
  const me = who();
  pendingState = randomState();
  afterToken = then || null;
  /* prompt '' : Google shows its permission screen only if this Google
     account has not already allowed it (e.g. on another device). Otherwise a
     quick account window opens and closes by itself. */
  c.requestAccessToken({ prompt: '', login_hint: me ? me.email : undefined, state: pendingState });
}

function onToken(resp) {
  /* The state we sent must come back unchanged: a response that did not
     start from this tap is ignored (cross-site request forgery guard). */
  if (!resp || !pendingState || resp.state !== pendingState) {
    pendingState = null;
    setStatus('Google sign-in did not complete. Try again.', true);
    return;
  }
  pendingState = null;
  if (resp.error) { setStatus('Google said: ' + resp.error, true); return; }
  if (!google.accounts.oauth2.hasGrantedAllScopes(resp, SCOPE)) {
    setLocal(false);
    setStatus('Drive access was not allowed, so names stay on this device only.', true);
    render();
    return;
  }
  const me = who();
  put(K.tok, { t: resp.access_token, exp: Date.now() + (Number(resp.expires_in) || 3600) * 1000 - 60000, email: me ? me.email : null });
  const then = afterToken; afterToken = null;
  if (then) then(); else run();
}

/* ── Drive (appDataFolder only) ─────────────────────────────────────── */
async function drive(url, opts = {}) {
  const t = token();
  if (!t) { const e = new Error('no token'); e.code = 'token'; throw e; }
  const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + t } });
  if (res.status === 401) { put(K.tok, null); const e = new Error('expired'); e.code = 'token'; throw e; }
  if (!res.ok) { const e = new Error('Drive ' + res.status); e.code = 'http'; e.status = res.status; throw e; }
  return res;
}

async function findFile() {
  const cached = get(K.file, null);
  if (cached) return cached;
  const q = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
  const r = await drive(`${DRIVE}/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`);
  const j = await r.json();
  const id = j.files && j.files[0] ? j.files[0].id : null;
  if (id) put(K.file, id);
  return id;
}

async function readRemote(id) {
  try {
    const r = await drive(`${DRIVE}/files/${encodeURIComponent(id)}?alt=media`);
    const j = await r.json();
    return j && j.type === 'tehfiz-names' && j.students ? j : null;
  } catch (e) {
    if (e.status === 404) { put(K.file, null); return null; }   // file gone (any other failure: try again later)
    throw e;
  }
}

async function writeRemote(id, doc, name = FILE_NAME) {
  const body = JSON.stringify(doc);
  if (id) {
    await drive(`${UPLOAD}/files/${encodeURIComponent(id)}?uploadType=media`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body,
    });
    return id;
  }
  const boundary = 'tns' + randomState();
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify({ name, parents: ['appDataFolder'], mimeType: 'application/json' }) +
    `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await drive(`${UPLOAD}/files?uploadType=multipart&fields=id`, {
    method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: multipart,
  });
  const j = await r.json();
  if (name === FILE_NAME) put(K.file, j.id);
  return j.id;
}

/* ── change tracking ────────────────────────────────────────────────── */
/* n6: when the name and the time zone were last changed here, apart. n5 kept
   one time for both, as a number: it is read as both. */
function stamps(m) {
  if (m && typeof m === 'object') return { n: m.n || 0, z: m.z || 0 };
  return { n: Number(m) || 0, z: Number(m) || 0 };
}
/* Called on every roster save: what differs from the last snapshot was
   "changed now". */
function noteChanges() {
  const snap = get(K.snap, null);
  const meta = get(K.meta, {});
  const now = Date.now();
  const next = {};
  let changed = 0;
  rosterNow().forEach((s) => {
    next[s.id] = keyOf(s);
    if (!snap) return;
    // A snapshot from n2 holds the name alone; read it as name + no zone.
    const [wn, wz] = String(snap[s.id] || '').split('\u0001');
    const m = stamps(meta[s.id]);
    let c = false;
    if ((wn || '') !== (s.name || '')) { m.n = now; c = true; }
    if ((wz || '') !== (s.tz || '')) { m.z = now; c = true; }
    if (c) { meta[s.id] = m; changed++; }
  });
  put(K.snap, next);
  if (changed) { put(K.meta, meta); put(K.dirty, '1'); }
  return changed;
}

function resnap() {
  const next = {};
  rosterNow().forEach((s) => { next[s.id] = keyOf(s); });
  put(K.snap, next);
}

/* ── the merge ──────────────────────────────────────────────────────── */
/* A Drive record: {n, z, c, at} from n5, plus {nt, zt} from n6 on. `at` is
   still written, for devices on an older version. */
function readRec(r) {
  const at = r.at || 0;
  return { n: r.n || '', z: r.z || '', c: r.c || '',
    nt: r.nt != null ? r.nt : (r.n ? at : 0), zt: r.zt != null ? r.zt : (r.z ? at : 0) };
}
/* Which name to keep: {n, nt}, or {ask:true} when only the teacher can say.
   base = the name this device and the Drive last agreed on. */
function mergeName(L, R, base, old) {
  if (L.n === R.n) return { n: L.n, nt: Math.max(L.nt, R.nt) };
  if (!R.n) return L;                       // a blank never replaces a name
  if (!L.n) return R;
  if (L.auto && !R.auto) return R;          // here it is only the Google account's own name
  if (R.auto && !L.auto) return L;
  if (base !== undefined) {
    if (base === R.n) return L;             // renamed here since
    if (base === L.n) return R;             // renamed on another device since
  } else if (old) {
    return L.nt > R.nt ? L : R;             // synced by an older version: the newer one, as before
  }
  return { ask: true };                     // two names, typed separately
}
function mergeZone(L, R) {
  if (L.z === R.z) return { z: L.z, zt: Math.max(L.zt, R.zt) };
  if (L.zt !== R.zt) return L.zt > R.zt ? L : R;
  return L.z ? L : R;
}

/* ── the sync ───────────────────────────────────────────────────────── */
async function run() {
  if (!isOn() || busy) return;
  if (!token()) { setStatus(get(K.dirty, null) ? 'Changes waiting — tap Sync now.' : 'Tap Sync now to bring names up to date.', false); return; }
  busy = true; setStatus('Syncing…', false);
  try {
    noteChanges();
    let id = await findFile();
    let remote = id ? await readRemote(id) : null;
    // n6: the file this device remembered is gone: look for another, or start one.
    if (id && !remote && !get(K.file, null)) { id = await findFile(); remote = id ? await readRemote(id) : null; }
    const rStu = (remote && remote.students) || {};
    const meta = get(K.meta, {}), known = get(K.base, null), base = known || {};
    // The first sync after an update from n5: it kept no agreed names, only times.
    const old = !known && !!get(K.last, null), asks = {};
    const local = {};
    rosterNow().forEach((s) => {
      const m = stamps(meta[s.id]);
      local[s.id] = { n: s.name || '', z: s.tz || '', c: s.code || '', nt: m.n, zt: m.z, acct: s.account_name || '' };
    });

    const out = {};
    const apply = {}, applyZ = {};
    const ids = new Set([...Object.keys(rStu), ...Object.keys(local)]);
    ids.forEach((sid) => {
      const L = local[sid];
      if (!rStu[sid]) {
        if (L.n || L.z || L.nt || L.zt) out[sid] = rec(L.n, L.z, L.c, L.nt, L.zt);
        base[sid] = L.n;
        return;
      }
      if (!L) { out[sid] = rStu[sid]; return; }       // not on this device: keep it in Drive
      const R = readRec(rStu[sid]);
      if (L.acct) { L.auto = L.n === L.acct && !L.nt; R.auto = R.n === L.acct; }
      const z = mergeZone(L, R);
      let n = mergeName(L, R, base[sid], old);
      if (n.ask) {
        // Neither side changes until the teacher has chosen.
        asks[sid] = { mine: L.n, theirs: R.n, code: L.c };
        n = R;
      } else {
        base[sid] = n.n;
        if (n.n !== L.n) apply[sid] = n.n;
        meta[sid] = { n: n.nt, z: z.zt };
      }
      if (n === R && asks[sid]) meta[sid] = { n: L.nt, z: z.zt };
      out[sid] = rec(n.n, z.z, L.c || R.c, n.nt, z.zt);
      if (z.z !== L.z) applyZ[sid] = z.z;
    });

    const changedLocal = Object.keys(apply).length;
    if (Object.keys(applyZ).length && sync().applyTz) sync().applyTz(applyZ);
    if (changedLocal) sync().applyNames(apply);
    if ((changedLocal || Object.keys(applyZ).length) && window.TehfizTzConv) window.TehfizTzConv.refresh();
    put(K.meta, meta);
    if (changedLocal || Object.keys(applyZ).length) resnap();   // these came from Drive: not new edits here
    const doc = { type: 'tehfiz-names', version: 1, updated: Date.now(), students: out };
    const same = remote && JSON.stringify(remote.students) === JSON.stringify(out);
    if (!same) await writeRemote(id, doc);
    put(K.base, base);
    put(K.asks, Object.keys(asks).length ? asks : null);
    put(K.dirty, null);
    put(K.last, { at: Date.now(), n: Object.keys(out).length });
    setStatus('', false);
    await runInv();
    if (changedLocal) toast(changedLocal + ' name' + (changedLocal === 1 ? '' : 's') + ' updated from your Google Drive');
  } catch (e) {
    if (e.code === 'token') setStatus('Tap Sync now to reconnect to Google Drive.', false);
    else setStatus('Sync failed (' + e.message + '). Your names are safe on this device; try Sync now.', true);
  } finally {
    busy = false;
    render();
  }
}
function rec(n, z, c, nt, zt) {
  return { n, c: c || '', at: Math.max(nt, zt), nt, zt, ...(z ? { z } : {}) };
}

/* ── n7: the names and payment details on invoices ──────────────────── */
const INV_FILE = 'tehfiz-invoice-names.json', L_BILL = 'tehfiz_inv_billto', L_PAY = 'tehfiz_inv_payment';
const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
async function findInv() {
  const q = encodeURIComponent(`name='${INV_FILE}' and trashed=false`);
  const j = await (await drive(`${DRIVE}/files?spaces=appDataFolder&q=${q}&fields=files(id)&orderBy=modifiedTime desc`)).json();
  return j.files && j.files[0] ? j.files[0].id : null;
}
async function runInv(again) {
  const A = plain(get(K.inv, null)), bill = plain(get(L_BILL, null)), pay = plain(get(L_PAY, null)), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const id = A.file || await findInv();
  let R = null;
  if (id) {
    try { R = await (await drive(`${DRIVE}/files/${encodeURIComponent(id)}?alt=media`)).json(); }
    catch (e) { if (e.status !== 404) throw e; put(K.inv, { ...A, file: null }); if (!again) await runInv(true); return; }   // the file is gone: another, or a new one
  }
  const base = R ? plain(A.b) : {};           // no file: nothing was agreed, so nothing here counts as deleted there
  const rb = plain(R && R.billto), rp = plain(R && R.payment), out = {};
  new Set([...Object.keys(rb), ...Object.keys(bill)]).forEach((sid) => {
    const l = bill[sid] || '', r = rb[sid] || '', b = base[sid] || '';
    const v = l === r ? l : (l !== b ? (l || (r === b ? '' : r)) : r);      // changed here since: ours, but a blank never replaces a newer name
    if (v) out[sid] = v;
  });
  const p = eq(pay, rp) ? rp : !Object.keys(rp).length ? pay : (Object.keys(pay).length && A.p && !eq(pay, A.p)) ? pay : rp;
  if (!eq(out, bill)) put(L_BILL, out);
  if (!eq(p, pay)) put(L_PAY, p);
  let file = id;
  if ((!R || !eq(out, rb) || !eq(p, rp)) && (id || Object.keys(out).length || Object.keys(p).length)) file = await writeRemote(id, { type: 'tehfiz-invoice-names', version: 1, updated: Date.now(), billto: out, payment: p }, INV_FILE);
  put(K.inv, { file, b: out, p });
}

/* ── n6: two names for one student: the teacher chooses ──────────────── */
let askDlg = null;
function asksNow() { return isOn() ? get(K.asks, null) || {} : {}; }
function asksCount() { return Object.keys(asksNow()).length; }
function openAsks() {
  const a = asksNow(), ids = Object.keys(a); if (!ids.length) return;
  if (!askDlg) {
    askDlg = document.createElement('dialog');
    askDlg.className = 'tns-dlg'; askDlg.setAttribute('aria-labelledby', 'tnsAskT');
    askDlg.addEventListener('keydown', (e) => e.stopPropagation());   // not for the app's shortcuts
    askDlg.addEventListener('submit', (e) => { e.preventDefault(); saveAsks(); });
    document.body.appendChild(askDlg);
  }
  askDlg.innerHTML =
    '<h2 id="tnsAskT">Which name should stay?</h2>' +
    '<p class="tns-p">' + (ids.length === 1 ? 'This student has' : 'These students have') + ' one name on this device and another in your Google Drive. ' +
      'The one you keep goes to all your devices.</p>' +
    (ids.length > 1 ? '<div class="tns-row"><button type="button" class="tsy-btn" data-tns="ask-all" data-v="mine">All from this device</button>' +
      '<button type="button" class="tsy-btn" data-tns="ask-all" data-v="theirs">All from Drive</button></div>' : '') +
    '<form>' + ids.map((sid) =>
      '<fieldset class="tns-ask"><legend>' + esc(a[sid].code) + '</legend>' +
        ['mine', 'theirs'].map((v) => '<label><input type="radio" name="tnsA_' + esc(sid) + '" value="' + v + '" required>' +
          '<span><b>' + esc(a[sid][v]) + '</b><small>' + (v === 'mine' ? 'On this device' : 'In your Google Drive') + '</small></span></label>').join('') +
      '</fieldset>').join('') +
    '<div class="tns-row"><button type="submit" class="tsy-btn tns-pri">Keep these names</button>' +
      '<button type="button" class="tsy-chip-btn" data-tns="ask-close">Decide later</button></div></form>';
  if (!askDlg.open) askDlg.showModal();
}
function saveAsks() {
  const a = asksNow(), base = get(K.base, {}), meta = get(K.meta, {}), names = {};
  Object.keys(a).forEach((sid) => {
    const pick = askDlg.querySelector('input[name="tnsA_' + CSS.escape(sid) + '"]:checked');
    if (!pick) return;
    // The other name is now the one "last agreed on", so the kept one wins the next merge.
    if (pick.value === 'mine') { base[sid] = a[sid].theirs; meta[sid] = { ...stamps(meta[sid]), n: Date.now() }; }
    else { base[sid] = a[sid].theirs; names[sid] = a[sid].theirs; }
    delete a[sid];
  });
  put(K.base, base); put(K.meta, meta); put(K.asks, Object.keys(a).length ? a : null); put(K.dirty, '1');
  if (Object.keys(names).length) { sync().applyNames(names); resnap(); if (window.TehfizTzConv) window.TehfizTzConv.refresh(); }
  askDlg.close();
  render();
  if (token()) run(); else requestToken(run);
}

function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { if (isOn()) run(); }, 1500);
}

async function removeFromDrive() {
  for (const id of [await findFile(), await findInv()]) if (id) await drive(`${DRIVE}/files/${encodeURIComponent(id)}`, { method: 'DELETE' });
  put(K.inv, null);
  put(K.file, null); put(K.base, null); put(K.asks, null); put(K.last, null);
}

/* ── account flag (server yes/no, never names) ─────────────────────── */
let acct = null;            // {on, at} for acctFor
let acctFor = null;         // email it was read for
let acctLoading = false;
let acctTried = 0;          // n8: a read that failed is not tried again for half a minute

function setLocal(on) {
  put(K.on, on ? '1' : null);
  put(K.onAt, Date.now());
  if (on) put(K.optout, null);
}
function canAsk() { const s = sync(); return !!(s && s.api && s.isActive && s.isActive()); }

async function pushFlag(on) {
  if (!canAsk()) return;
  if (acct) acct = { ...acct, on: !!on };      // n8: what is on screen follows at once
  try {
    const r = await sync().api('/api/profile/name-sync', { method: 'PUT', body: { on: !!on } });
    if (r && typeof r.on === 'boolean') { acct = r; const me = who(); acctFor = me ? me.email : null; render(); }
  } catch {}            // best effort: the next sign-in reconciles
}

/* Read the flag once per signed-in account, then reconcile this device. */
async function checkAccount() {
  const me = who();
  if (!me || !me.email || !canAsk()) return;
  if (acctFor === me.email || acctLoading || Date.now() - acctTried < 30000) return;
  acctLoading = true; acctTried = Date.now();
  try {
    const r = await sync().api('/api/profile/name-sync');
    if (!r || typeof r.on !== 'boolean') return;
    acct = r; acctFor = me.email; acctTried = 0;
    const localAt = get(K.onAt, 0) || 0;
    if (isOn() && !r.on) {
      if (r.at && r.at > localAt) {
        // Turned off on another device after this one turned it on.
        put(K.on, null); put(K.onAt, r.at);
        toast('Name sync was turned off on another device');
      } else {
        pushFlag(true);   // this device turned it on before the account flag existed
      }
    }
  } catch {} finally { acctLoading = false; render(); }
}

function offerWanted() {
  const me = who();
  return !!(acct && acct.on && !isOn() && me && acctFor === me.email && get(K.optout, null) !== me.email);
}

/* A small bar at the bottom of the app, so a teacher on a new device sees the
   offer without opening the Students panel. */
function paintBar() {
  let bar = $('tnsBar');
  let later = false; try { later = sessionStorage.getItem(SS_LATER) === '1'; } catch {}
  // Student times has the same button at the end of its list, which the bar would cover on a phone.
  const n = asksCount(), want = later || (window.TehfizTzConv && window.TehfizTzConv.isOpen()) ? '' : n ? 'ask' + n : offerWanted() ? 'offer' : '';
  if (bar && bar.dataset.w !== want) { bar.remove(); bar = null; }
  if (!want || bar) return;
  bar = document.createElement('div');
  bar.id = 'tnsBar'; bar.className = 'tns-bar'; bar.setAttribute('role', 'status'); bar.dataset.w = want;
  bar.innerHTML = n ? '<span class="tns-bar-t">' + (n === 1 ? 'One student has' : n + ' students have') + ' a different name in your Google Drive. Which should stay?</span>' +
    '<span class="tns-bar-b"><button type="button" class="tsy-btn tns-pri" data-tns="ask">Choose</button>' +
    '<button type="button" class="tsy-chip-btn" data-tns="later">Not now</button></span>'
    : '<span class="tns-bar-t">Name sync is on for your account. Connect this device to get your student names.</span>' +
    '<span class="tns-bar-b"><button type="button" class="tsy-btn tns-pri" data-tns="connect">Connect</button>' +
    '<button type="button" class="tsy-chip-btn" data-tns="later">Not now</button></span>';
  document.body.appendChild(bar);
}

/* ── UI ─────────────────────────────────── */
function setStatus(msg, err) { status = msg; statusErr = !!err; paintStatus(); }
function paintStatus() {
  const last = get(K.last, null);
  document.querySelectorAll('[data-tns-st]').forEach((el) => {
    el.textContent = status || (isOn() && last ? 'Synced ' + ago(last.at) : '');
    el.classList.toggle('tns-err', statusErr);
  });
}

function render() {
  paintBar();
  const boxes = document.querySelectorAll('#tnsBox,[data-tns-box]');
  if (!boxes.length) return;
  const s = sync();
  const signed = s && s.isSignedIn && s.isSignedIn();
  if (!signed) { boxes.forEach((b) => fill(b, '')); return; }
  checkAccount();
  /* The panel's "names are on this device only" warning is untrue while
     syncing is on, so it steps aside. */
  const warn = document.querySelector('#tsyBody .tsy-warnbox');
  if (warn) warn.hidden = isOn();
  boxes.forEach((b) => fill(b, lineHtml(b.dataset.tnsBox || 'list')));
  paintStatus();
  loadGis();      // so a later tap can open Google's popup straight away
}
/* Only what changed is drawn again, so a button keeps its focus through a sync. */
function fill(box, html) { if (box._tns !== html) { box._tns = html; box.innerHTML = html; } }

/* n4: one line. */
const WHY = 'Student names are kept on this device and never sent to the Tehf\u012bz server. This protects your ' +
  'students\u2019 privacy: they are children, and no identifiable record of them is kept anywhere but with you. ' +
  'Clearing site data or switching devices leaves you with codes and no names \u2014 so turn on name sync, which keeps ' +
  'a copy in a private Tehf\u012bz folder in your own Google Drive (the folder can\u2019t see anything else there), ' +
  'or export the roster from \u22ef and keep it somewhere safe.';
let whyOpen = false;
function lineHtml(where) {
  const mini = where === 'mini', mine = !!acct && acctFor === (who() || {}).email;
  const acctOn = !isOn() && mine && acct.on;
  const dot = isOn() ? 'ok' : acctOn ? 'mid' : '';
  const text = isOn() ? 'Names and time zones sync with your Google Drive' : acctOn ? 'Name sync is on for your account' : 'Names and time zones are on this device only';
  const n = asksCount();
  const btn = isOn()
    ? (n ? '<button type="button" class="tsy-btn tns-pri" data-tns="ask">Choose ' + (n === 1 ? 'a name' : n + ' names') + '</button>' : '') + '<button type="button" class="tsy-btn" data-tns="now">\u21bb Sync now</button>' +
      (mini ? '' : '<button type="button" class="tsy-chip-btn" data-tns="off">Turn off</button>')
    : acctOn ? '<button type="button" class="tsy-btn tns-pri" data-tns="connect">Connect this device</button>'
             : '<button type="button" class="tsy-btn tns-pri" data-tns="on">Turn on sync</button>';
  return '<div class="tns-line"><span class="tns-dot ' + dot + '"></span>' +
      '<span class="tns-lt"><span>' + text + '</span><span class="tns-status" data-tns-st></span></span>' +
      (mini ? '' : '<button type="button" class="tns-why" data-tns="why" aria-expanded="' + whyOpen + '">Why?</button>') +
      '<span class="tns-btns">' + btn + '</span></div>' +
    (mini ? '' : '<p class="tns-p tns-whyp"' + (whyOpen ? '' : ' hidden') + '>' + WHY + '</p>' +
    (isOn() ? '<div class="tns-off" hidden>' +
      '<p class="tns-p">Names already on a device stay there either way.</p>' +
      '<div class="tns-row"><button type="button" class="tsy-btn" data-tns="off-here">Turn off on this device only</button>' +
      '<button type="button" class="tsy-btn" data-tns="off-all">Turn off on all devices</button>' +
      '<button type="button" class="tsy-btn tns-danger" data-tns="off-delete">Turn off everywhere and delete the Drive copy</button>' +
      '<button type="button" class="tsy-chip-btn" data-tns="off-cancel">Cancel</button></div></div>' : '')) +
    // Turned off everywhere can still leave a copy there, so it is offered to anyone who has had it on.
    (where === 'settings' && (isOn() || (mine && (acct.on || acct.at))) ? '<div class="tns-row tns-seer"><button type="button" class="tsy-btn" data-tns="see">See what\u2019s in your Drive</button></div>' : '');
}

/* ── n8: what is in the Drive, read from Google each time ───────────── */
const CHILD_FILE = 'tehfiz-child-names.json';      // student/child-names.js: a parent who also teaches
let seeDlg = null, seeN = 0;
function openSee() {
  if (!seeDlg) {
    seeDlg = document.createElement('dialog');
    seeDlg.className = 'tns-dlg tns-see'; seeDlg.setAttribute('aria-labelledby', 'tnsSeeT');
    seeDlg.innerHTML = '<div class="tns-seeh"><h2 id="tnsSeeT">What\u2019s in your Google Drive</h2>' +
      '<button type="button" class="tsy-btn" data-tns="see-close" aria-label="Close">\u2715</button></div><div class="tns-seeb" aria-live="polite"></div>';
    seeDlg.addEventListener('keydown', (e) => e.stopPropagation());   // not for the app's shortcuts
    seeDlg.addEventListener('click', (e) => { if (e.target === seeDlg) seeDlg.close(); });
    seeDlg.addEventListener('close', () => { seeN++; seeDlg.lastElementChild.innerHTML = ''; });   // nothing read is kept on the page
    document.body.appendChild(seeDlg);
  }
  if (!seeDlg.open) seeDlg.showModal();
  readSee();
}
async function readSee() {
  const my = ++seeN, body = seeDlg.lastElementChild;
  body.innerHTML = '<p class="tns-p">Reading your Drive\u2026</p>';
  let html;
  try {
    const j = await (await drive(`${DRIVE}/files?spaces=appDataFolder&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc&pageSize=100`)).json();
    const files = j.files || [];
    const docs = await Promise.all(files.map(async (f) => ([FILE_NAME, INV_FILE, CHILD_FILE].includes(f.name)
      ? (await drive(`${DRIVE}/files/${encodeURIComponent(f.id)}?alt=media`)).json() : null)));
    html = seeHtml(files, docs);
  } catch (e) {
    html = '<p class="tns-p">' + (e.code === 'token' ? 'Google needs you to connect again.' : 'Could not read your Drive (' + esc(e.message) + ').') + '</p>' +
      '<div class="tns-row"><button type="button" class="tsy-btn tns-pri" data-tns="see">Try again</button></div>';
  }
  if (my === seeN && seeDlg.open) body.innerHTML = html;
}
function zoneText(z) {
  const T = window.TehfizTime; if (!z) return 'No time zone';
  if (!T || !T.city) return z;
  const c = T.city(z), l = T.country ? T.country(z) : '';
  return c + (l && l !== c ? ', ' + l : '');
}
function seeHtml(files, docs) {
  const here = {}; rosterNow().forEach((s) => { here[s.id] = s; });
  const inDrive = {}; files.forEach((f, i) => { if (f.name === FILE_NAME) Object.entries(plain(plain(docs[i]).students)).forEach(([id, r]) => { inDrive[id] = inDrive[id] || plain(r); }); });
  const code = (c) => (c ? '<code>' + esc(c) + '</code>' : '');
  const row = (a, b) => '<li><span>' + a + '</span><span>' + b + '</span></li>';
  const list = (rows) => (rows.length ? '<ul>' + rows.join('') + '</ul>' : '<p class="tns-p">Empty.</p>');
  const seen = {};
  const parts = files.map((f, i) => {
    const d = plain(docs[i]), old = seen[f.name]; seen[f.name] = 1;
    let title = 'Another file: ' + f.name, inner = '';
    if (f.name === FILE_NAME) {
      const all = Object.entries(plain(d.students)).map(([id, r]) => ({ id, ...plain(r) }))
        .sort((x, y) => !x.n - !y.n || String(x.n || '').localeCompare(String(y.n || '')));
      title = 'Student names and time zones (' + all.length + ')';
      inner = list(all.map((r) => row('<b>' + esc(r.n || 'No name') + '</b>' + code(r.c) + (here[r.id] ? '' : '<small>Not on this device</small>'), esc(zoneText(r.z)))));
    } else if (f.name === INV_FILE) {
      const pay = plain(d.payment), L = { from: 'Your name on invoices', phone: 'Phone', due: 'Days to pay', howto: 'How to pay' };
      const bills = Object.entries(plain(d.billto)).map(([id, v]) => { const s = here[id] || {}, r = inDrive[id] || {}; return row('Bill to, for ' + (s.name || r.n ? esc(s.name || r.n) : code(s.code || r.c) || 'a student no longer listed'), '<b>' + esc(v) + '</b>'); });
      title = 'From your invoices';
      inner = list(bills.concat(Object.keys(pay).filter((k) => pay[k] !== '' && pay[k] != null).map((k) => row(esc(L[k] || k), '<b>' + esc(typeof pay[k] === 'object' ? JSON.stringify(pay[k]) : pay[k]) + '</b>'))));
    } else if (f.name === CHILD_FILE) {
      const kids = Object.values(plain(d.children)).map(plain);
      title = 'Your children\u2019s names (' + kids.length + ')';
      inner = list(kids.map((r) => row('<b>' + esc(r.n || 'No name') + '</b>' + code(r.c), '')));
    }
    const at = Date.parse(f.modifiedTime), size = Number(f.size) || 0;
    return '<section><h3>' + esc(title) + (old ? ' \u00b7 older copy' : '') + '</h3>' + inner +
      '<p class="tns-p tns-meta">' + (at ? 'Saved ' + esc(new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) : '') +
        (size ? ' \u00b7 ' + (size < 1024 ? size + ' bytes' : Math.round(size / 1024) + ' KB') : '') + '</p></section>';
  });
  if (!files.length) return '<p class="tns-p">Tehf\u012bz has nothing in your Drive.</p>';
  return '<p class="tns-p">This is everything Tehf\u012bz has there, read from Google just now.' + (isOn() && get(K.dirty, null) ? ' <strong>Changes on this device are still waiting to sync.</strong>' : '') + '</p>' + parts.join('') +
    '<p class="tns-p tns-meta">Google keeps these files in a hidden folder, so you won\u2019t find them by browsing your Drive. ' +
    (seen[FILE_NAME] ? 'Beside each student there is also the number Tehf\u012bz knows them by, and when the name and time zone last changed.' : '') + '</p>';
}

const offBox = (b) => b.closest('#tnsBox,[data-tns-box]').querySelector('.tns-off');
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-tns]');
  if (!b) return;
  const act = b.dataset.tns;
  if (act === 'ask') { openAsks(); return; }
  if (act === 'see') { if (token()) openSee(); else requestToken(openSee); return; }
  if (act === 'see-close') { seeDlg.close(); return; }
  if (act === 'ask-close') { askDlg.close(); return; }
  if (act === 'ask-all') { askDlg.querySelectorAll('input[value="' + b.dataset.v + '"]').forEach((i) => { i.checked = true; }); return; }
  if (act === 'why') { whyOpen = !whyOpen; render(); return; }
  if (act === 'on' || act === 'connect') {
    requestToken(() => { setLocal(true); put(K.snap, null); noteChanges(); pushFlag(true); render(); run(); });
  } else if (act === 'later') {
    try { sessionStorage.setItem(SS_LATER, '1'); } catch {}
    paintBar();
  } else if (act === 'now') {
    if (token()) run(); else requestToken(run);
  } else if (act === 'off') {
    offBox(b).hidden = false;
  } else if (act === 'off-cancel') {
    offBox(b).hidden = true;
  } else if (act === 'off-here') {
    setLocal(false); const me = who(); if (me) put(K.optout, me.email);
    setStatus('', false); render(); toast('Name sync is off on this device');
  } else if (act === 'off-all') {
    setLocal(false); pushFlag(false); setStatus('', false); render(); toast('Name sync is off on all your devices');
  } else if (act === 'off-delete') {
    const finish = async () => {
      try { await removeFromDrive(); } catch (err) { setStatus('Could not delete the Drive copy: ' + err.message, true); return; }
      const t = token();
      if (t && google.accounts.oauth2.revoke) google.accounts.oauth2.revoke(t, () => {});
      put(K.tok, null); setLocal(false); put(K.last, null); pushFlag(false);
      setStatus('', false); render(); toast('Name sync is off, and the Drive copy is deleted');
    };
    if (token()) finish(); else requestToken(finish);
  }
});

window.addEventListener('tehfiz:names-changed', () => {
  if (!isOn()) return;
  if (noteChanges()) { if (token()) schedulePush(); else setStatus('Changes waiting — tap Sync now.', false); }
});

window.addEventListener('tehfiz:invoice-names', () => {   // n7
  if (!isOn()) return;
  if (token()) schedulePush(); else setStatus('Changes waiting — tap Sync now.', false);
});

/* Fill the box whenever the Students panel re-renders it. */
function watch() {
  const root = document.getElementById('tsyRoot') || document.body;
  new MutationObserver(() => { const box = $('tnsBox'); if (box && !box.childElementCount) render(); })
    .observe(root, { childList: true, subtree: true });
}

function boot() {
  watch();
  /* Sign-in happens after boot, in another module; look for it briefly, then
     again whenever the tab comes back into view. */
  let tries = 0;
  const t = setInterval(() => { if (who() || ++tries > 60) { clearInterval(t); if (who()) { checkAccount(); loadGis(); } } }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (acctFor !== (who() || {}).email) checkAccount(); paintBar(); } });
  if (isOn()) {
    noteChanges();
    if (token()) run();
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

/* Styles: tokens only, so themes and dark mode follow. */
const css = document.createElement('style');
css.textContent =
  '.tns-p{margin:4px 0 8px;font-size:13px;line-height:1.5;color:var(--ink2);}' +
  '.tns-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}' +
  '.tns-status{font-size:12px;color:var(--ink3);}' +
  '.tns-status.tns-err{color:var(--red);}' +
  '.tns-pri{background:var(--gold);color:var(--on-gold);border-color:var(--gold);}' +
  '.tns-danger{color:var(--red);border-color:var(--red);}' +
  '.tns-off{margin-top:8px;padding-top:8px;border-top:1px solid var(--border);}' +
  '.tns-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9000;' +
    'display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;max-width:min(560px,calc(100vw - 24px));box-sizing:border-box;' +
    'padding:10px 12px;border-radius:10px;background:var(--surface,#fff);color:var(--ink);border:1px solid var(--border2);' +
    'box-shadow:0 6px 24px rgba(0,0,0,.18);font-size:13px;line-height:1.45;}' +
  '.tns-bar-t{flex:1 1 240px;}' +
  '.tns-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border:1px solid var(--border2);border-radius:10px;padding:8px 10px;background:var(--surface,#fff);}' +
  '.tns-dot{width:9px;height:9px;border-radius:50%;background:var(--amber);flex:none;}' +
  '.tns-dot.ok{background:var(--green);}.tns-dot.mid{background:var(--gold);}' +
  '.tns-lt{display:flex;flex-direction:column;font-size:13px;color:var(--ink2);flex:1 1 150px;min-width:0;}' +
  '.tns-lt .tns-status{font-size:11.5px;}' +
  '.tns-why{border:0;background:none;color:var(--amber);text-decoration:underline;font:13px var(--ui-font);cursor:pointer;padding:0 2px;}' +
  '.tns-btns{display:flex;gap:6px;margin-left:auto;}' +
  '.tns-whyp{margin:8px 2px 0;}' +
  '.tns-dlg{border:0;border-radius:14px;padding:18px 20px;max-width:440px;width:calc(100vw - 24px);max-height:calc(100dvh - 24px);box-sizing:border-box;' +
    'overflow:auto;overscroll-behavior:contain;background:var(--surface,#fff);color:var(--ink);font:14px/1.5 var(--ui-font);box-shadow:0 10px 40px rgba(0,0,0,.25);margin:auto;}' +
  '.tns-dlg::backdrop{background:rgba(0,0,0,.45);overflow:hidden;overscroll-behavior:contain;}' +
  '.tns-dlg h2{margin:0 0 4px;font-size:17px;font-weight:600;}' +
  '.tns-dlg form{display:flex;flex-direction:column;gap:12px;margin-top:10px;}' +
  '.tns-ask{border:1px solid var(--border2);border-radius:10px;padding:4px 12px 8px;margin:0;}' +
  '.tns-ask legend{font:500 12px "IBM Plex Mono",monospace;color:var(--ink3);padding:0 4px;}' +
  '.tns-ask label{display:flex;gap:10px;align-items:center;padding:8px 0;cursor:pointer;}' +
  '.tns-ask label+label{border-top:1px solid var(--border);}' +
  '.tns-ask span{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;}.tns-ask small{color:var(--ink3);font-size:12px;}' +
  '.tns-seer{margin-top:8px;}' +
  '.tns-see{max-width:520px;}.tns-seeh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px;}.tns-seeh h2{margin:0;}' +
  '.tns-see h3{margin:14px 0 4px;font-size:14px;font-weight:600;overflow-wrap:anywhere;}' +
  '.tns-see ul{list-style:none;margin:0;padding:0;border:1px solid var(--border2);border-radius:10px;}' +
  '.tns-see li{display:flex;justify-content:space-between;gap:4px 14px;padding:8px 12px;font-size:13.5px;}.tns-see li+li{border-top:1px solid var(--border);}' +
  '.tns-see li>span{min-width:0;overflow-wrap:anywhere;white-space:pre-line;}.tns-see li>span:last-child{text-align:right;color:var(--ink2);}' +
  '.tns-see b{font-weight:600;color:var(--ink);}.tns-see li>span:first-child b{margin-right:8px;}.tns-see code{font:12px "IBM Plex Mono",monospace;color:var(--ink3);white-space:nowrap;}.tns-see small{display:block;font-size:12px;color:var(--ink3);}' +
  '.tns-meta{font-size:12px;color:var(--ink3);margin:6px 0 0;}' +
  '.tns-bar-b{display:flex;gap:8px;margin-left:auto;}';
document.head.appendChild(css);

window.TehfizNameSync = { run, isOn, render, checkAccount, version: TEHFIZ_NAMESYNC_VERSION };
})();
