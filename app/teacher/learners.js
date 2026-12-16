/* ═══════════════════════════════════════════════════════════════════════
   learners.js — TehfizLearners — lr2
   Loaded by the teacher app only, from /app/teacher/learners.js?v=lr2.
   lr2 (0025): parentInvite(id), parents(id), removeParent(id, accountId) for the Profile.

   Adult learners with their own Google account (server: learners.js, 0024).

   TehfizLearners.openLink()        Students → New student → "Add an existing student" (was ⋯ → "Add a student with their own
                                    account": the teacher types the code the
                                    learner gave them (e.g. 7KQ2-M9XA).
   TehfizLearners.invite(id)        a link inviting an existing student (18+) to
                                    their own account → {link, expires_at}
   TehfizLearners.adminRender(host) Admin → Teacher requests: learners asking
                                    for a teacher, matched by hand.

   Names never leave the device here either: a learner added by code arrives
   in the roster as a code, and the teacher names them as usual.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizLearners) return;
const VERSION = 'lr3';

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
function day(ms) { try { return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } }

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

/* ── Admin → Teacher requests ─────────────────────────────────────────── */
const GOAL = { new: 'Memorising new portions', revision: 'Revising what they hold', tajweed: 'Tajweed', mixed: 'A mix' };
const PREF = { any: '', male: 'Wants a male teacher', female: 'Wants a female teacher' };
let adm = { data: null, host: null, err: '', busy: null, closing: null };

function teacherOpt(t) {
  const bits = [t.name || t.email, t.gender, t.country, t.languages, t.student_count + ' students'].filter(Boolean).join(' · ');
  return '<option value="' + esc(t.id) + '">' + (t.recommend_students ? '★ ' : '') + esc(bits) + '</option>';
}
function reqCard(r, teachers) {
  const d = r.details || {};
  const lines = [
    d.age ? 'For a child aged ' + d.age.replace('-', '–') + ' (contact: the parent)' : '', GOAL[d.goal] || '', d.level ? 'Now: ' + d.level : '', d.times ? 'Times: ' + d.times + (d.tz ? ' (' + d.tz + ')' : '') : '',
    d.languages ? 'Languages: ' + d.languages : '', PREF[d.teacher] || '', d.note ? 'Note: ' + d.note : '',
  ].filter(Boolean);
  const head = '<div class="tlr-rq-h"><strong>' + esc(r.email) + '</strong><span class="tlr-mono">' + esc(r.code) + '</span>' +
    '<span class="tlr-mut">' + esc(day(r.created_at)) + '</span>' +
    '<span class="tlr-st ' + esc(r.status) + '">' + esc(r.status) + '</span></div>';
  const body = '<ul class="tlr-rq-d">' + lines.map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>';
  if (r.status !== 'open') {
    return '<div class="tlr-rq done">' + head + body +
      (r.teacher ? '<div class="tlr-mut">Matched with ' + esc(r.teacher.name || r.teacher.email) + ' (' + esc(r.teacher.email) + ')</div>' : '') +
      (r.note ? '<div class="tlr-mut">Note: ' + esc(r.note) + '</div>' : '') + '</div>';
  }
  const busy = adm.busy === r.id;
  if (adm.closing === r.id) {
    return '<div class="tlr-rq">' + head + body +
      '<label class="tlr-mut" for="tlrNote-' + esc(r.id) + '">Close without a match. Optional note for your records:</label>' +
      '<input class="tlr-input" id="tlrNote-' + esc(r.id) + '" maxlength="600">' +
      '<div class="tlr-row"><button class="tlr-btn pri" data-tlr="do-close" data-id="' + esc(r.id) + '"' + (busy ? ' disabled' : '') + '>Close request</button>' +
      '<button class="tlr-btn" data-tlr="cancel-close">Back</button></div></div>';
  }
  return '<div class="tlr-rq">' + head + body +
    '<div class="tlr-row"><select class="tlr-input" id="tlrT-' + esc(r.id) + '"><option value="">Choose a teacher…</option>' +
      teachers.map(teacherOpt).join('') + '</select></div>' +
    '<label class="tlr-chk"><input type="checkbox" id="tlrN-' + esc(r.id) + '" checked> Email both of them an introduction</label>' +
    '<div class="tlr-row"><button class="tlr-btn pri" data-tlr="match" data-id="' + esc(r.id) + '"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Matching…' : 'Match') + '</button>' +
      '<button class="tlr-btn" data-tlr="ask-close" data-id="' + esc(r.id) + '">Close…</button></div>' +
    '<p class="tlr-mut">Matching adds them to that teacher’s Students list. ★ = teacher said they’d take new students.</p></div>';
}
function adminPaint() {
  const h = adm.host; if (!h) return;
  if (!adm.data) { h.innerHTML = '<div class="tad-empty">' + (adm.err ? esc(adm.err) : 'Loading…') + '</div>'; return; }
  const open = adm.data.requests.filter((r) => r.status === 'open');
  const rest = adm.data.requests.filter((r) => r.status !== 'open');
  h.innerHTML = '<div class="tlr-adm">' + (adm.err ? '<div class="tlr-err">' + esc(adm.err) + '</div>' : '') +
    (open.length ? open.map((r) => reqCard(r, adm.data.teachers)).join('') : '<div class="tad-empty">No one is waiting for a teacher.</div>') +
    (rest.length ? '<div class="tlr-sub">Last 90 days</div>' + rest.map((r) => reqCard(r, adm.data.teachers)).join('') : '') + '</div>';
}
async function adminRender(host) {
  adm.host = host; adm.err = ''; adm.busy = null; adm.closing = null;
  adminPaint();
  try { adm.data = await api('/api/admin/requests'); } catch (e) { adm.err = e.message; }
  adminPaint();
  return adm.data;
}
async function adminAct(id, body) {
  adm.busy = id; adm.err = ''; adminPaint();
  try {
    const d = await api('/api/admin/requests/' + encodeURIComponent(id), { method: 'POST', body });
    adm.data = d; adm.closing = null;
    if (body.action === 'match') toast(body.notify === false ? 'Matched' : d.mailed ? 'Matched, and both emailed' : 'Matched. Email didn’t send: write to them yourself');
  } catch (e) { adm.err = e.message; }
  adm.busy = null; adminPaint();
}

/* ── events ───────────────────────────────────────────────────────────── */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tlr]'); if (!t) {
    const o = $('tlrOverlay'); if (o && !o.hidden && e.target === o) closeLink();
    return;
  }
  const a = t.dataset.tlr, id = t.dataset.id;
  if (a === 'close') return closeLink();
  if (a === 'match') {
    const tid = ($('tlrT-' + id) || {}).value;
    if (!tid) { adm.err = 'Choose a teacher first.'; return adminPaint(); }
    return adminAct(id, { action: 'match', teacher_id: tid, notify: !!($('tlrN-' + id) || {}).checked });
  }
  if (a === 'ask-close') { adm.closing = id; return adminPaint(); }
  if (a === 'cancel-close') { adm.closing = null; return adminPaint(); }
  if (a === 'do-close') return adminAct(id, { action: 'close', note: ($('tlrNote-' + id) || {}).value || '' });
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
  '.tlr-mut{font-size:12.5px;color:var(--ink3);}' +
  '.tlr-mono{font-family:"IBM Plex Mono",monospace;font-size:12.5px;}' +
  '.tlr-adm{display:flex;flex-direction:column;gap:10px;}' +
  '.tlr-sub{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);margin-top:10px;}' +
  '.tlr-rq{border:1px solid var(--border);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;}' +
  '.tlr-rq.done{opacity:.75;}' +
  '.tlr-rq-h{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;}' +
  '.tlr-rq-d{margin:0;padding-left:18px;font-size:13px;color:var(--ink2);}' +
  '.tlr-st{font-size:11px;text-transform:uppercase;letter-spacing:.06em;border:1px solid var(--border2);border-radius:20px;padding:1px 8px;}' +
  '.tlr-st.open{border-color:var(--amber,#b7791f);color:var(--amber,#b7791f);}' +
  '.tlr-chk{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--ink2);}';
document.head.appendChild(st);

window.TehfizLearners = { version: VERSION, openLink, invite, adminRender, parentInvite, parents, removeParent };
})();
