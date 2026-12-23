/* ═══════════════════════════════════════════════════════════════════════
   child-names.js — TehfizChildNames — cn1
   Loaded by the student app only, before student/account.js, from
   /app/student/child-names.js?v=cn1.

   What a parent calls their children is kept on their device and never sent to
   the Tehfīz server. This optional sync keeps a copy in the parent's OWN Google
   Drive, in the hidden folder Google gives each app (appDataFolder), so the
   names follow them to every device they sign in on. The browser talks to
   Google directly. The teacher's name-sync.js does the same for students; a
   parent who also teaches has two separate files and two separate switches.

   Permission: https://www.googleapis.com/auth/drive.appdata, asked for when
   the parent turns it on. The access token lasts an hour; after that Google
   only renews it from a tap ("Sync now").

   Merge, per child: a blank never replaces a name. A rename since the last sync
   goes to the other side. Two names typed separately: the parent picks one, and
   until then neither side changes. A child whose record the parent deleted
   leaves the file.

   Drive copy deleted on another device: this one turns itself off instead of
   writing the names back.

   localStorage:
     tehfiz_child_names      {accountId: {on, file, base, asks, gone, last, dirty}}
     tehfiz_child_names_tok  {t, exp, acct}, dropped at sign-out
   Needs from account.js, through init(): me(), kids(), labels(), setLabel(),
   redraw(), changed().
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'cn1';
const CLIENT_ID = '142230941138-hk9t4a97vngre0rik8lvtfm7drec66kt.apps.googleusercontent.com';   // the site's, as in tehfiz-account.js
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME = 'tehfiz-child-names.json', TYPE = 'tehfiz-child-names';
const FILES = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const K = 'tehfiz_child_names', KT = 'tehfiz_child_names_tok';

let H = null, busy = false, again = false, status = '', bad = false, offOpen = false;
let client = null, wait = null, timer = null;
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const acct = () => { const m = H && H.me(); return m ? m.id : ''; };
const state = (id) => (get(K) || {})[id || acct()] || {};
function save(id, patch) { const all = get(K) || {}; all[id] = { ...(all[id] || {}), ...patch }; put(K, all); }
const isOn = () => !!(acct() && state().on);
const asks = () => (isOn() && state().asks) || {};
function say(t, isBad) { status = t; bad = !!isBad; const el = document.getElementById('tcnStatus'); if (el) { el.textContent = line(); el.classList.toggle('bad', bad); } }
function ago(ms) {
  const s = Math.max(0, Date.now() - ms) / 1000;
  return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago'
    : new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
const line = () => status || (state().dirty ? 'Changes waiting. Tap Sync now.' : state().last ? 'Synced ' + ago(state().last) + '.' : '');

/* ── Google ───────────────────────────────────────────────────────────── */
function token() { const t = get(KT); return t && t.t && t.acct === acct() && t.exp > Date.now() ? t.t : null; }
const ready = () => !!(window.google && google.accounts && google.accounts.oauth2);
let loading = null;
function load() {
  if (ready()) return Promise.resolve(true);
  if (loading) return loading;
  loading = new Promise((ok) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => ok(ready());
    s.onerror = () => { loading = null; ok(false); };
    document.head.appendChild(s);
  });
  return loading;
}
/* Must run inside a tap, with nothing awaited first: Google's window is blocked otherwise. */
function ask(then) {
  if (!ready()) {
    say('Loading Google. Tap again in a moment.');
    load().then((ok) => say(ok ? 'Ready. Tap again.' : 'Google could not load. Check your connection.', !ok));
    return;
  }
  if (!client) client = google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPE, callback: gotToken,
    error_callback: (e) => { wait = null; say(e && e.type === 'popup_closed' ? 'Google’s window was closed, so nothing was synced.' : 'Could not reach Google. Try again.', true); } });
  const a = new Uint8Array(16); crypto.getRandomValues(a);
  wait = { state: Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''), acct: acct(), then };
  client.requestAccessToken({ prompt: '', login_hint: H.me().email, state: wait.state });
}
function gotToken(r) {
  const w = wait; wait = null;
  // An answer that isn't to our own question, or for an account that has signed out since, is ignored.
  if (!r || !w || r.state !== w.state || w.acct !== acct()) return say('Google sign-in did not complete. Try again.', true);
  if (r.error) return say('Google did not allow it. Names stay on this device.', true);
  if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return say('Drive access was not allowed, so names stay on this device only.', true);
  put(KT, { t: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60000, acct: w.acct });
  w.then();
}
async function drive(url, o = {}) {
  const t = token();
  if (!t) throw Object.assign(new Error('no token'), { code: 'token' });
  const r = await fetch(url, { ...o, headers: { ...(o.headers || {}), Authorization: 'Bearer ' + t } });
  if (r.status === 401) { put(KT, null); throw Object.assign(new Error('expired'), { code: 'token' }); }
  if (!r.ok) throw Object.assign(new Error('Google Drive said ' + r.status), { status: r.status });
  return r;
}
async function find() {
  const q = encodeURIComponent("name='" + FILE_NAME + "' and trashed=false");
  const j = await (await drive(FILES + '?spaces=appDataFolder&q=' + q + '&fields=files(id)&orderBy=modifiedTime desc')).json();
  return j.files && j.files[0] ? j.files[0].id : null;
}
async function read(id) {
  try {
    const j = await (await drive(FILES + '/' + encodeURIComponent(id) + '?alt=media')).json();
    return j && j.type === TYPE && j.children ? j.children : {};
  } catch (e) { if (e.status === 404) return null; throw e; }
}
async function write(id, children) {
  const body = JSON.stringify({ type: TYPE, version: 1, updated: Date.now(), children });
  if (id) { await drive(UPLOAD + '/' + encodeURIComponent(id) + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }); return id; }
  const b = 'tcn' + Math.random().toString(36).slice(2) + Date.now();
  const multi = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' }) +
    '\r\n--' + b + '\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--' + b + '--';
  return (await (await drive(UPLOAD + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: multi })).json()).id;
}

/* ── the sync ─────────────────────────────────────────────────────────── */
async function run() {
  const id = acct();
  if (!id || !state(id).on) return;
  if (busy) { again = true; return; }
  if (!token()) { say(''); return; }
  busy = true; say('Syncing…');
  // Everything below is for this account: a sign-out in the middle stops it.
  const same = () => { if (acct() !== id || !state(id).on) throw Object.assign(new Error('stopped'), { code: 'stop' }); };
  try {
    const before = state(id);
    let file = before.file || null, remote = file ? await read(file) : null;
    if (!remote) { file = await find(); remote = file ? await read(file) : null; }
    same();
    if (!remote && before.file) {
      // It was there and is gone: deleted from another device. Don't write it back.
      save(id, { on: false, file: null, base: null, asks: null, dirty: false, last: null });
      put(KT, null); H.toast('Name sync was turned off and its Drive copy deleted. The names stay on this device.');
      return;
    }
    const st = state(id), base = st.base || {}, gone = st.gone || [], asking = {}, out = { ...(remote || {}) };
    gone.forEach((x) => { delete out[x]; delete base[x]; });
    let got = 0;
    const L = H.labels();
    H.kids().forEach((k) => {
      const mine = L[k.id] || '', r = out[k.id], theirs = r && typeof r.n === 'string' ? r.n.trim().slice(0, 40) : '';
      if (!mine && !theirs) return;
      let keep = mine;
      if (mine !== theirs && theirs) {
        if (!mine || base[k.id] === mine) keep = theirs;            // no name here, or renamed on another device
        else if (base[k.id] !== theirs) { asking[k.id] = { mine, theirs }; return; }
      }
      if (keep !== mine) { H.setLabel(k.id, keep); got++; }
      base[k.id] = keep;
      out[k.id] = { n: keep, c: k.code };
    });
    if (!remote || JSON.stringify(remote) !== JSON.stringify(out)) file = await write(remote ? file : null, out);
    same();
    // A name typed while this ran has set dirty again: `again` runs once more for it.
    save(id, { file, base, asks: Object.keys(asking).length ? asking : null, gone: null, last: Date.now(), dirty: again });
    say('');
    if (got) H.changed();
  } catch (e) {
    if (e.code === 'token') say('Tap Sync now to reconnect to Google Drive.');
    else if (e.code !== 'stop') say('Could not sync (' + e.message + '). The names are safe on this device.', true);
  } finally {
    busy = false;
    if (again) { again = false; soon(); }
    H.redraw();
  }
}
function soon() { clearTimeout(timer); timer = setTimeout(run, 800); }

/* account.js: a name was typed here, or a record the parent started was deleted. */
function edited(kid, removed) {
  const id = acct(); if (!id || !state(id).on) return;
  const st = state(id), a = { ...(st.asks || {}) }; delete a[kid];
  save(id, { dirty: true, asks: Object.keys(a).length ? a : null, ...(removed ? { gone: [...(st.gone || []), kid] } : {}) });
  if (busy) again = true; else soon();
}
function pick(kid, which) {
  const id = acct(), st = state(id), a = (st.asks || {})[kid]; if (!a) return;
  // The Drive name becomes the one last agreed on, so whichever is kept wins the next merge.
  save(id, { base: { ...(st.base || {}), [kid]: a.theirs } });
  if (which === 'theirs') H.setLabel(kid, a.theirs);
  edited(kid); H.changed(); H.redraw();
  if (!token()) ask(run);
}
function signedOut() { put(KT, null); wait = null; status = ''; bad = offOpen = false; clearTimeout(timer); }
/* The account is gone: so is its state here. */
function forget(id) { const all = get(K) || {}; delete all[id]; put(K, Object.keys(all).length ? all : null); signedOut(); }

/* ── on the "Your children" screen ────────────────────────────────────── */
const btn = (act, t, cls) => '<button type="button" class="' + (cls || 'tcl-btn') + '" data-tcn="' + act + '">' + t + '</button>';
const note = (t) => '<p class="tcl-note" style="font-style:normal">' + t + '</p>';
function html() {
  if (!H || !acct()) return '';
  load();                                             // so the tap can open Google's window at once
  const unnamed = H.kids().some((k) => !H.labels()[k.id]);
  const stat = '<p class="tcl-note tcn-st' + (bad ? ' bad' : '') + '" id="tcnStatus" role="status">' + esc(line()) + '</p>';
  if (!isOn()) {
    return '<div class="tcn">' + '<p class="tcl-lead"><strong>' + (unnamed ? 'Names missing on this phone?' : 'Names on all your devices') + '</strong></p>' +
      note((unnamed ? 'If you turned on name sync on another device, bring the names here from your Google Drive. If not, tap Rename. '
        : 'The names are on this phone only. You can also keep them in your own Google Drive, so they are on every device you sign in on. ') +
        'Tehfīz never receives them, and can’t see anything else in your Drive.') +
      btn('on', unnamed ? 'Get names from Google Drive' : 'Turn on name sync') + stat + '</div>';
  }
  const a = asks(), kids = H.kids();
  return '<div class="tcn"><p class="tcl-lead"><strong>Names sync with your Google Drive</strong></p>' +
    Object.keys(a).map((x) => { const k = kids.find((r) => r.id === x); return !k ? '' :
      '<div class="tcn-ask">' + note('Two names for ' + esc(k.code) + '. Which should stay?') + '<div class="tcl-row">' +
      '<button type="button" class="tcl-btn" data-tcn="mine" data-kid="' + esc(x) + '">' + esc(a[x].mine) + '<small>On this phone</small></button>' +
      '<button type="button" class="tcl-btn" data-tcn="theirs" data-kid="' + esc(x) + '">' + esc(a[x].theirs) + '<small>In your Drive</small></button></div></div>'; }).join('') +
    stat +
    (offOpen ? note('The names already on your devices stay there.') + btn('off-here', 'Turn off on this phone') + btn('off-all', 'Turn off everywhere and delete the Drive copy') + btn('off', 'Cancel', 'tcl-linkbtn')
      : '<div class="tcl-row">' + btn('now', 'Sync now') + btn('off', 'Turn off') + '</div>') + '</div>';
}
/* Where a name goes, for the notes beside the name boxes. */
const where = () => (isOn() ? 'Kept on this phone and in your own Google Drive.' : 'Kept on this phone only.') + ' Tehfīz never receives children’s names.';

async function dropCopy() {
  const id = acct();
  try {
    const file = await find();
    if (file) await drive(FILES + '/' + encodeURIComponent(file), { method: 'DELETE' });
  } catch (e) { return say('Could not delete the Drive copy (' + e.message + '). Try again.', true); }
  save(id, { on: false, file: null, base: null, asks: null, gone: null, last: null, dirty: false });
  put(KT, null); offOpen = false; say(''); H.redraw(); H.toast('Name sync is off and the Drive copy is deleted');
}
document.addEventListener('click', (e) => {
  const t = e.target.closest && e.target.closest('[data-tcn]'); if (!t || !H || !acct()) return;
  const a = t.dataset.tcn, id = acct();
  if (a === 'on') return ask(() => { save(id, { on: true, dirty: true, base: null, file: null }); H.redraw(); run(); });
  if (a === 'now') return token() ? run() : ask(run);
  if (a === 'mine' || a === 'theirs') return pick(t.dataset.kid, a);
  if (a === 'off') { offOpen = !offOpen; return H.redraw(); }
  if (a === 'off-here') { save(id, { on: false, file: null, base: null, asks: null, dirty: false, last: null }); put(KT, null); offOpen = false; status = ''; H.redraw(); return H.toast('Name sync is off on this phone'); }
  if (a === 'off-all') return token() ? dropCopy() : ask(dropCopy);
});

const st = document.createElement('style');
st.textContent = '.tcn{border-top:1px solid var(--border);border-bottom:1px solid var(--border);margin:14px 0;padding:12px 0;}.tcn .tcl-note{margin-bottom:10px;}.tcn-st:empty{display:none;}.tcn-st.bad{color:var(--red);}' +
  '.tcn-ask .tcl-btn{height:auto;min-width:0;overflow-wrap:anywhere;padding:8px;}.tcn-ask small{display:block;font-weight:400;font-size:12px;opacity:.75;}';
document.head.appendChild(st);

window.TehfizChildNames = { version: VERSION, init: (h) => { H = h; }, html, where, isOn, run, edited, signedOut, forget };
})();
