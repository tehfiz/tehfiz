/* ═══════════════════════════════════════════════════════════════════════
   learners.js — TehfizLearners — lr4
   Loaded by the teacher app only, from /app/teacher/learners.js?v=lr4.
   lr4: Admin → Teacher requests moved to teacher/manage.js.
   lr2 (0025): parentInvite(id), parents(id), removeParent(id, accountId) for the Profile.

   Adult learners with their own Google account (server: learners.js, 0024).

   TehfizLearners.openLink()        Students → New student → "Add an existing student" (was ⋯ → "Add a student with their own
                                    account": the teacher types the code the
                                    learner gave them (e.g. 7KQ2-M9XA).
   TehfizLearners.invite(id)        a link inviting an existing student (18+) to
                                    their own account → {link, expires_at}

   Names never leave the device here either: a learner added by code arrives
   in the roster as a code, and the teacher names them as usual.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizLearners) return;
const VERSION = 'lr4';

const $ = (id) => document.getElementById(id);
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
function apiBase() {
  let o = null; try { o = localStorage.getItem('tehfiz_sync_api'); } catch {}
  if (o !== null) return o.replace(/\/+$/, '');
  return location.protocol === 'file:' ? 'http://localhost:8788' : '';
}
async function api(path, opts = {}) {
  const headers = {};
  let tok = null; try { tok = localStorage.getItem('tehfiz_sync_token'); } catch {}
  if (tok) headers.Authorization = 'Bearer ' + tok;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try { res = await fetch(apiBase() + path, { method: opts.method || 'GET', headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) }); }
  catch { throw new Error('You seem to be offline.'); }
  let d = null; try { d = await res.json(); } catch {}
  if (!res.ok) { const e = new Error(cap((d && d.error) || ('http ' + res.status))); e.status = res.status; throw e; }
  return d;
}
function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }

/* ── add a learner by their code ──────────────────────────────────────── */
let linkErr = '', linkBusy = false;
function linkHtml() {
  return '<div class="tlr-box" role="dialog" aria-modal="true" aria-labelledby="tlrTitle">' +
    '<div class="tlr-head"><span id="tlrTitle">Add an existing student</span>' +
      '<button class="tlr-x" data-tlr="close" aria-label="Close">✕</button></div>' +
    '<p>Adults who signed up with Google give you a code from <em>Your account → Your teachers → Add a teacher</em>. ' +
      'Type it here and they join your Students list, with their lessons, map and practice.</p>' +
    (linkErr ? '<div class="tlr-err">' + esc(linkErr) + '</div>' : '') +
    '<form data-tlrform="link"><label for="tlrCode">Their code</label>' +
    '<input id="tlrCode" class="tlr-input" placeholder="7KQ2-M9XA" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12">' +
    '<div class="tlr-row"><button type="submit" class="tlr-btn pri"' + (linkBusy ? ' disabled' : '') + '>' + (linkBusy ? 'Adding…' : 'Add student') + '</button>' +
    '<button type="button" class="tlr-btn" data-tlr="close">Cancel</button></div></form>' +
    '<p class="tlr-mut">They sign in with Google, so there’s no code or PIN for you to send them.</p></div>';
}
function openLink() {
  let o = $('tlrOverlay');
  if (!o) { o = document.createElement('div'); o.id = 'tlrOverlay'; o.className = 'tlr-overlay'; document.body.appendChild(o); }
  linkErr = ''; linkBusy = false;
  o.innerHTML = linkHtml(); o.hidden = false;
  setTimeout(() => { const i = $('tlrCode'); if (i) i.focus(); }, 30);
}
function closeLink() { const o = $('tlrOverlay'); if (o) { o.hidden = true; o.innerHTML = ''; } }
async function submitLink() {
  const code = ($('tlrCode') || {}).value || '';
  linkBusy = true; linkErr = ''; $('tlrOverlay').innerHTML = linkHtml(); $('tlrCode').value = code;
  try {
    const d = await api('/api/students/link', { method: 'POST', body: { code } });
    closeLink();
    if (window.TehfizSync && window.TehfizSync.refreshRoster) await window.TehfizSync.refreshRoster();
    toast(d.student && d.student.already ? 'Already in your list: ' + d.student.code : 'Added ' + (d.student ? d.student.code : '') + ' — give them a name');
    if (d.student && window.TehfizProfile && window.TehfizProfile.open) window.TehfizProfile.open(d.student.id);
  } catch (e) {
    linkBusy = false; linkErr = e.message; $('tlrOverlay').innerHTML = linkHtml(); $('tlrCode').value = code;
  }
}

/* ── lr2 (0025): parents ──────────────────────────────────────────────── */
async function parentInvite(id) { return api('/api/students/' + encodeURIComponent(id) + '/parent-invite', { method: 'POST' }); }
async function parents(id) { return (await api('/api/students/' + encodeURIComponent(id) + '/parents')).parents || []; }
async function removeParent(id, aid) {
  return (await api('/api/students/' + encodeURIComponent(id) + '/parents/' + encodeURIComponent(aid) + '/remove', { method: 'POST' })).parents || [];
}

/* ── invite an existing student ───────────────────────────────────────── */
async function invite(id) {
  return api('/api/students/' + encodeURIComponent(id) + '/invite', { method: 'POST' });
}

/* ── events ───────────────────────────────────────────────────────────── */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tlr]'); if (!t) {
    const o = $('tlrOverlay'); if (o && !o.hidden && e.target === o) closeLink();
    return;
  }
  if (t.dataset.tlr === 'close') return closeLink();
});
document.addEventListener('submit', (e) => {
  if (!(e.target.closest && e.target.closest('[data-tlrform="link"]'))) return;
  e.preventDefault(); submitLink();
});
document.addEventListener('keydown', (e) => {
  const o = $('tlrOverlay');
  if (e.key === 'Escape' && o && !o.hidden) { e.stopPropagation(); closeLink(); }
}, true);

const st = document.createElement('style');
st.textContent =
  '.tlr-overlay{position:fixed;inset:0;z-index:4000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;}' +
  '.tlr-overlay[hidden]{display:none;}' +
  '.tlr-box{background:var(--surface,#fff);color:var(--ink);border-radius:14px;max-width:440px;width:100%;padding:18px 20px;display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.55;box-shadow:0 10px 40px rgba(0,0,0,.25);}' +
  '.tlr-box p{margin:0;color:var(--ink2);}' +
  '.tlr-box form{display:flex;flex-direction:column;gap:8px;}' +
  '.tlr-head{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:16px;}' +
  '.tlr-x{background:none;border:0;font-size:16px;cursor:pointer;color:var(--ink2);padding:6px;}' +
  '.tlr-input{width:100%;height:40px;border:1px solid var(--border2);border-radius:8px;padding:0 10px;background:var(--parchment,#fff);color:var(--ink);font:inherit;}' +
  '#tlrCode{font-family:"IBM Plex Mono",monospace;letter-spacing:.08em;text-transform:uppercase;font-size:16px;}' +
  '.tlr-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}' +
  '.tlr-btn{height:40px;padding:0 14px;border:1px solid var(--border2);border-radius:8px;background:var(--surface,#fff);color:var(--ink);font:inherit;font-weight:500;cursor:pointer;}' +
  '.tlr-btn.pri{background:var(--ink);color:var(--surface,#fff);border-color:var(--ink);}' +
  '.tlr-btn[disabled]{opacity:.6;cursor:default;}' +
  '.tlr-err{border:1px solid var(--red);color:var(--red);border-radius:8px;padding:8px 10px;font-size:13px;}' +
  '.tlr-mut{font-size:12.5px;color:var(--ink3);}';
document.head.appendChild(st);

window.TehfizLearners = { version: VERSION, openLink, invite, parentInvite, parents, removeParent };
})();
