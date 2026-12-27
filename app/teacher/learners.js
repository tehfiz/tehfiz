/* ═══════════════════════════════════════════════════════════════════════
   learners.js — TehfizLearners — lr7
   Loaded by the teacher app only, from /app/teacher/learners.js?v=lr7.
   lr7: the invitation window keeps one size: every tab has the same parts, before
   and after its link is made.
   lr6: the parent's invitation says whose Google account to use, and that the
   student still signs in with their own code.
   lr5: newStudent() asks the name first, then makes the code; inviteSheet(id, kind)
   is the message to send: the student's link, code and what to do; or a link to
   join with Google (adults); or a link for a parent. Copy, WhatsApp or Share.
   Links never carry a name; the message has the first name because the teacher
   sends it themselves, like the lesson reminders (remind.js).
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
const VERSION = 'lr7';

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
    '<p>An adult with their own Google account, or a parent, makes this code in the student app: <em>Your account → Your teachers → Add a teacher</em> ' +
      '(for a child: <em>Your children → Teacher</em>). Type it here and the student joins your list, with their lessons, map and practice.</p>' +
    (linkErr ? '<div class="tlr-err">' + esc(linkErr) + '</div>' : '') +
    '<form data-tlrform="link"><label for="tlrCode">Their code</label>' +
    '<input id="tlrCode" class="tlr-input" placeholder="7KQ2-M9XA" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12">' +
    '<div class="tlr-row"><button type="submit" class="tlr-btn pri"' + (linkBusy ? ' disabled' : '') + '>' + (linkBusy ? 'Adding…' : 'Add student') + '</button>' +
    '<button type="button" class="tlr-btn" data-tlr="close">Cancel</button></div></form>' +
    '<p class="tlr-mut">You don’t need to send them a code or PIN: they already have their own way in.</p></div>';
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

/* ── lr5: a new student, then their invitation ────────────────────────── */
const S = () => window.TehfizSync || null;
let dlg = null, inv = null;   // inv: {sid, kind, links:{self,parent}, err, busy, text}
function dialog() {
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.className = 'tlr-dlg'; dlg.setAttribute('aria-labelledby', 'tlrDTitle'); dlg.setAttribute('closedby', 'any');
  document.body.appendChild(dlg);
  // The app's shortcuts listen on the document; keys pressed in here are not for them.
  dlg.addEventListener('keydown', (e) => e.stopPropagation());
  dlg.addEventListener('close', () => { dlg.innerHTML = ''; inv = null; });
  dlg.addEventListener('click', onDialogClick);
  dlg.addEventListener('submit', (e) => { e.preventDefault(); createNew(); });
  dlg.addEventListener('input', (e) => { if (e.target.id === 'tlrMsg' && inv) inv.edited[inv.kind] = e.target.value; });
  return dlg;
}
function openDialog(html) {
  const d = dialog(); d.innerHTML = html;
  if (!d.open) d.showModal();
}
const headHtml = (t) => '<div class="tlr-head"><h2 id="tlrDTitle">' + esc(t) + '</h2><button type="button" class="tlr-x" data-inv="close" aria-label="Close">✕</button></div>';

function newHtml(name, err, busy) {
  return headHtml('New student') +
    '<form class="tlr-form"><label for="tlrNew">What do you call them?</label>' +
    '<input id="tlrNew" class="tlr-input" maxlength="60" autocomplete="off" value="' + esc(name || '') + '" placeholder="e.g. Yusuf"' + (busy ? ' disabled' : ' autofocus') + '>' +
    '<p class="tlr-mut">Only you see this name. It stays on this device and is never sent to Tehfīz.</p>' +
    (err ? '<div class="tlr-err" role="alert">' + esc(err) + '</div>' : '') +
    '<div class="tlr-row"><button type="submit" class="tlr-btn pri"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Creating…' : 'Create student') + '</button>' +
    '<button type="button" class="tlr-btn" data-inv="close">Cancel</button></div></form>';
}
function newStudent() { openDialog(newHtml('')); const i = $('tlrNew'); if (i) i.focus(); }
let creating = false;
async function createNew() {
  if (creating) return;
  const name = (($('tlrNew') || {}).value || '').trim();
  const fail = (m) => { if (dlg && dlg.open) { dlg.innerHTML = newHtml(name, m); const i = $('tlrNew'); if (i) i.focus(); } else toast(m); };
  if (!name) return fail('Type a name first.');
  creating = true; dlg.innerHTML = newHtml(name, '', true);
  try {
    const s = await S().createStudent(name);
    if (S().render) S().render();
    if (dlg.open) inviteSheet(s.id); else toast('Code ' + s.code + ' created for ' + name);
  } catch (e) { fail('Could not create a code: ' + ((e && e.message) || 'offline')); }
  finally { creating = false; }
}

/* kind: 'code' the student's code and PIN · 'self' an adult's own Google account · 'parent' */
const first = (s) => String(s.name || '').trim().split(/\s+/)[0] || '';
const joined = (s) => !!(s.claimed || s.own_account || s.parent_account);
function kindsFor(s) {
  if (s.own_account) return [];
  if (s.parent_account) return ['parent'];
  return joined(s) ? ['parent', 'self'] : ['code', 'parent', 'self'];
}
const KIND = { code: 'Code and PIN', parent: 'A parent', self: 'Adult, with Google' };
const day = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
function message(s, kind) {
  const n = first(s);
  if (kind === 'code') {
    return 'Assalamu alaikum,\n\n' + (n ? 'Here is ' + n + '’s way into Tehfīz, to see each lesson and its mistakes on the page.' : 'Here is your way into Tehfīz, to see each lesson and its mistakes on the page.') +
      '\n\n1. Open ' + location.origin + '/app/student/#code=' + s.code +
      '\n2. The code is ' + s.code +
      '\n3. Choose a 4-number PIN and remember it.\n\nKeep the code and PIN private.';
  }
  const l = inv && inv.links[kind];
  if (!l) return '';
  if (kind === 'self') {
    return 'Assalamu alaikum' + (n ? ' ' + n : '') + ',\n\nPlease join me on Tehfīz to see your lessons and practise between them. ' +
      'Open this link and sign in with your Google account (for adults, 18 or over):\n\n' + l.link +
      '\n\nThe link works once, until ' + day(l.expires_at) + '.';
  }
  return 'Assalamu alaikum,\n\nYou can follow ' + (n ? n + '’s' : 'your child’s') + ' lessons on Tehfīz: what was recited, the next lesson and what to practise. ' +
    'Open this link and sign in with your own Google account, not your child’s:\n\n' + l.link + '\n\nThe link works once, until ' + day(l.expires_at) + '.' +
    (s.parent_account ? '' : '\n\n' + (n || 'Your child') + (s.claimed
      ? ' still signs in on their own device, with the code ' + s.code + ' and their PIN.'
      : ' signs in on their own device: open ' + location.origin + '/app/student/#code=' + s.code + ' there and choose a PIN.'));
}
const NOTE = {
  code: 'They open the link, choose a PIN, and their lessons are there. You never see the PIN.',
  parent: 'For the parent’s own Google account. The student still signs in with their code and PIN, and you keep the record. Make one link per parent.',
  self: 'For students who are 18 or over. Their lessons, map and practice move into their own account, you stay their teacher, and the code and PIN stop working.',
};
function inviteHtml() {
  const s = S() && S().student(inv.sid); if (!s) return headHtml('Invite') + '<p>This student is no longer in your list.</p>';
  const kinds = kindsFor(s), k = inv.kind;
  const who = s.name || s.code;
  if (!kinds.length) return headHtml('Invite ' + who) + '<p>' + esc(who) + ' already signs in with their own Google account, so there is nothing to send.</p>';
  const needsLink = k !== 'code' && !inv.links[k];
  const off = needsLink ? ' disabled' : '';
  const text = inv.edited[k] != null ? inv.edited[k] : message(s, k);
  return headHtml('Invite ' + who) +
    (kinds.length > 1 ? '<div class="tlr-seg" role="group" aria-label="Who is it for?">' + kinds.map((x) =>
      '<button type="button" data-inv="kind" data-k="' + x + '" aria-pressed="' + (x === k) + '">' + KIND[x] + '</button>').join('') + '</div>' : '') +
    same(kinds, k, (x) => '<p>' + NOTE[x] + '</p>') +
    (needsLink
      ? '<span class="tlr-lab">Message</span><div class="tlr-msg tlr-wait">' +
          (inv.err ? '<div class="tlr-err" role="alert">' + esc(inv.err) + '</div>' : '') +
          '<button type="button" class="tlr-btn pri" data-inv="make"' + (inv.busy ? ' disabled' : '') + '>' + (inv.busy ? 'Making the link…' : 'Make the invitation') + '</button></div>'
      : '<label class="tlr-lab" for="tlrMsg">Message</label><textarea id="tlrMsg" class="tlr-msg">' + esc(text) + '</textarea>') +
    '<div class="tlr-row"><button type="button" class="tlr-btn pri tlr-copy" data-inv="copy"' + off + '>Copy message</button>' +
      '<button type="button" class="tlr-btn" data-inv="wa"' + off + '>Send on WhatsApp</button>' +
      (navigator.share ? '<button type="button" class="tlr-btn" data-inv="share"' + off + '>Share…</button>' : '') + '</div>' +
    same(kinds, k, (x) => '<p class="tlr-mut">Nothing is sent until you send it. ' + (x === 'code' ? 'You can find this again under Invite on their card.' : 'A link works once, for 14 days.') + '</p>');
}
/* Every tab's text in one place, only the open tab's seen: the tallest sets the height for all. */
function same(kinds, k, f) {
  return '<div class="tlr-same">' + kinds.map((x) => '<div' + (x === k ? '' : ' class="off" aria-hidden="true"') + '>' + f(x) + '</div>').join('') + '</div>';
}
function paintInvite(focus) {
  if (!inv) return;
  openDialog(inviteHtml());
  const f = focus && dlg.querySelector(focus); if (f) f.focus();
}
function inviteSheet(sid, kind) {
  const s = S() && S().student(sid); if (!s) return;
  const kinds = kindsFor(s);
  inv = { sid, kind: kinds.includes(kind) ? kind : kinds[0] || 'code', links: {}, edited: {}, err: '', busy: false };
  paintInvite(kinds.length ? '[data-inv="copy"]:enabled,[data-inv="make"]' : '[data-inv="close"]');
}
async function makeLink() {
  const my = inv, k = my.kind; if (my.busy) return;
  my.busy = true; my.err = ''; paintInvite();
  try { my.links[k] = k === 'parent' ? await parentInvite(my.sid) : await invite(my.sid); }
  catch (e) { my.err = 'Could not make the link: ' + ((e && e.message) || 'offline'); }
  my.busy = false;
  if (inv === my) paintInvite(my.links[k] ? '[data-inv="copy"]' : '[data-inv="make"]');
}
async function copyMsg(btn) {
  const ta = $('tlrMsg'); if (!ta) return;
  let ok = false;
  try { await navigator.clipboard.writeText(ta.value); ok = true; }
  catch { try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch {} }
  // Said on the button: a toast would sit under the dialog.
  btn.textContent = ok ? 'Copied ✓' : 'Select the text and copy it';
  clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = 'Copy message'; }, 2500);
}
function onDialogClick(e) {
  const t = e.target.closest('[data-inv]');
  if (!t) {   // closedby="any" is not in every browser yet: a press on the backdrop closes it
    if (e.target === dlg && !('closedBy' in dlg)) {
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    }
    return;
  }
  const a = t.dataset.inv;
  if (a === 'close') return dlg.close();
  if (!inv) return;
  if (a === 'kind') { inv.kind = t.dataset.k; inv.err = ''; return paintInvite('[data-inv="kind"][aria-pressed="true"]'); }
  if (a === 'make') return makeLink();
  if (a === 'copy') return copyMsg(t);
  const text = ($('tlrMsg') || {}).value || '';
  if (a === 'wa') { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); return; }
  if (a === 'share') navigator.share({ text }).catch(() => {});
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
  '.tlr-mut{font-size:12.5px;color:var(--ink3);}' +
  '.tlr-dlg{border:0;border-radius:14px;padding:0;max-width:460px;width:calc(100vw - 24px);max-height:calc(100dvh - 24px);background:var(--surface,#fff);color:var(--ink);font:14px/1.55 var(--ui-font);box-shadow:0 10px 40px rgba(0,0,0,.25);margin:auto;}' +
  '.tlr-dlg[open]{display:flex;flex-direction:column;gap:12px;padding:18px 20px;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;}' +
  '.tlr-dlg::backdrop{background:rgba(0,0,0,.45);overflow:hidden;overscroll-behavior:contain;}' +
  '.tlr-dlg p{margin:0;color:var(--ink2);}.tlr-dlg p.tlr-mut{color:var(--ink3);}' +
  '.tlr-dlg h2{margin:0;font-size:17px;font-weight:600;min-width:0;overflow-wrap:anywhere;}' +
  '.tlr-form{display:flex;flex-direction:column;gap:8px;}.tlr-form label,.tlr-lab{font-weight:600;font-size:13px;}' +
  '.tlr-lab{margin-bottom:-6px;}' +
  '.tlr-seg{flex:none;display:flex;border:1px solid var(--border2);border-radius:9px;overflow:hidden;}' +
  '.tlr-seg button{flex:1 1 auto;min-height:38px;padding:4px 8px;border:0;background:none;color:var(--ink2);font:500 13px/1.25 var(--ui-font);cursor:pointer;}' +
  '.tlr-seg button+button{border-left:1px solid var(--border2);}' +
  '.tlr-seg button[aria-pressed="true"]{background:var(--ink);color:var(--surface,#fff);}' +
  '.tlr-msg{width:100%;box-sizing:border-box;border:1px solid var(--border2);border-radius:10px;padding:10px 12px;background:var(--parchment,#fff);color:var(--ink);font:14px/1.5 var(--ui-font);resize:none;height:min(338px,40dvh);min-height:150px;}' +
  '.tlr-wait{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;border-style:dashed;}' +
  '.tlr-same{display:grid;}.tlr-same>div{grid-area:1/1;}.tlr-same>.off{visibility:hidden;}' +
  '.tlr-copy{min-width:126px;}';
document.head.appendChild(st);

window.TehfizLearners = { version: VERSION, openLink, newStudent, inviteSheet, invite, parentInvite, parents, removeParent };
})();
