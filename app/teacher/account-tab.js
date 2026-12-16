/* ═══════════════════════════════════════════════════════════════════════
   account-tab.js — TehfizAccountTab — tat1
   Loaded by the teacher app only, from /app/teacher/account-tab.js?v=tat1,
   after shared/tehfiz-account.js.

   Settings → Account (Emad, 16 Dec): one place for who you are on Tehfīz.
     • Teaching: the teacher sign-in (TehfizSync), Your teacher profile,
       Sign out — or Sign in to teach.
     • Learning, parents and puzzles: the Google account the student app and
       Puzzles use (TehfizAccount). The same Google email can be both; the
       two sign-ins are kept apart on purpose (a teacher token can't open a
       learner's record, and the other way round). Roles are ticked here,
       and Learn / Puzzles open from here or from the Menu's app switcher.

   TehfizAccountTab.render(el) is called by switchSetTab('account').
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizAccountTab) return;
const VERSION = 'tat3';
const A = () => window.TehfizAccount;
const S = () => window.TehfizSync;

function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let root = null, err = '', busy = false, confirmAdult = null;

function teachHtml() {
  const w = S() && S().who ? S().who() : null;
  return '<div class="edit-form-group"><label>Teaching</label>' +
    (w
      ? '<div class="tat-line">Signed in to teach as <strong>' + esc(w.email) + '</strong>' +
          (w.pending ? ' · waiting for approval' : '') + '</div>' +
        '<div class="tat-row">' +
          (S().openProfile ? '<button class="btn-m" data-tat="profile">Your teacher profile</button>' : '') +
          '<button class="btn-m" data-tat="t-signout">Sign out</button></div>' +
        '<div class="tat-note">Your teacher profile is only seen by the Tehfīz team. Tick “Recommend students to me” there if you have room for students.</div>'
      : '<div class="tat-line">Not signed in to teach on this device.</div>' +
        '<div class="tat-row"><button class="btn-m pri" data-tat="t-signin">Sign in to teach</button></div>') +
    '</div>';
}

function learnHtml() {
  const a = A();
  if (!a) return '';
  const me = a.token() && a.me();
  const head = '<div class="edit-form-group" style="border-top:.5px solid var(--border);padding-top:10px;margin-top:10px;">' +
    '<label>Learning, parents and puzzles</label>';
  if (!me) {
    return head +
      '<div class="tat-note" style="margin-bottom:8px">Also memorising yourself, following your child, or playing Quran puzzles? ' +
        'Those use a Google sign-in of their own, in the student app and Puzzles. It can be the same Google account you teach with. ' +
        'You can do this later from the student app too.</div>' +
      (confirmAdult
        ? '<div class="tat-line"><strong>Are you 18 or over?</strong> Tehfīz accounts are for adults.</div>' +
          '<div class="tat-row"><button class="btn-m pri" data-tat="adult">I’m 18 or over</button><button class="btn-m" data-tat="adult-no">Cancel</button></div>'
        : '<div id="tatGoogle" class="tat-g"></div>') +
      (err ? '<div class="tat-err">' + esc(err) + '</div>' : '') + '</div>';
  }
  const box = (role, label, sub) => '<label class="tat-check"><input type="checkbox" data-tatrole="' + role + '"' +
    (a.hasRole(role) ? ' checked' : '') + (busy ? ' disabled' : '') + '> <span><strong>' + label + '</strong> · ' + sub + '</span></label>';
  return head +
    '<div class="tat-line">Signed in with Google as <strong>' + esc(me.email) + '</strong></div>' +
    '<div class="tat-note">Name shown to your teachers and your child’s teacher: <strong>' + esc(me.name || '') + '</strong>' +
      (me.name_from === 'teacher' ? ', from your teacher profile.' : '.') + '</div>' +
    '<div class="tat-note">What I use Tehfīz for, besides teaching:</div>' +
    box('learner', 'Memorising myself', 'your own hifz record and practice') +
    box('parent', 'Parent', 'follow or manage your children’s hifz') +
    (a.hasRole('learner') ? '<div class="tat-line" style="padding-left:21px"><strong>Puzzles</strong> · included with your hifz record</div>'
      : box('puzzles', 'Puzzles', 'scores kept on your account')) +
    '<div class="tat-row">' +
      (a.hasRole('learner') || a.hasRole('parent') ? '<a class="btn-m" href="/app/student/?start=learner">Open Learn</a>' : '') +
      (a.hasRole('puzzles') ? '<a class="btn-m" href="/puzzles/">Open Puzzles</a>' : '') +
      '<button class="btn-m" data-tat="a-signout">Sign out of this</button></div>' +
    '<div class="tat-note">Children, your own record, teachers and requests are managed in the student app, under Settings → Account.</div>' +
    (err ? '<div class="tat-err">' + esc(err) + '</div>' : '') + '</div>';
}

function render(el) {
  if (el) root = el;
  if (!root) return;
  root.innerHTML = teachHtml() + learnHtml();
  const g = root.querySelector('#tatGoogle');
  if (g && A()) A().mountButton(g, {
    onNeedsAdult: (confirm) => { confirmAdult = confirm; render(); },
    onDone: () => { confirmAdult = null; err = ''; render(); },
    onError: (m) => { err = m; render(); },
  });
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tat]');
  if (!t || !root || !root.contains(t)) return;
  const a = t.dataset.tat;
  const closeSettings = () => { const m = document.getElementById('settingsModal'); if (m) m.classList.remove('open'); };
  if (a === 'profile') { closeSettings(); S().openProfile(); return; }
  if (a === 't-signin') { closeSettings(); if (S().openPanel) S().openPanel(); return; }
  if (a === 't-signout') { S().signOut(); setTimeout(render, 50); return; }
  if (a === 'a-signout') { A().signOut(); render(); return; }
  if (a === 'adult') { const f = confirmAdult; confirmAdult = null; render(); if (f) f(); return; }
  if (a === 'adult-no') { confirmAdult = null; render(); return; }
});
document.addEventListener('change', async (e) => {
  const el = e.target;
  if (!el || !el.dataset || !el.dataset.tatrole || !root || !root.contains(el)) return;
  busy = true; err = ''; render();
  try { if (el.checked) await A().addRole(el.dataset.tatrole); else await A().removeRole(el.dataset.tatrole); }
  catch (x) { err = (x && x.message) || 'Not saved'; }
  busy = false; render();
  try { if (window.TehfizHeader) TehfizHeader.refreshMenu(); } catch {}
});
if (window.TehfizAccount && TehfizAccount.onChange) TehfizAccount.onChange(() => { if (root && root.offsetParent) render(); });

const st = document.createElement('style');
st.textContent =
  '.tat-line{font-size:13px;color:var(--ink2);margin:2px 0 8px;line-height:1.5;}' +
  '.tat-note{font-size:12px;color:var(--ink3);line-height:1.5;margin-top:6px;}' +
  '.tat-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;}.tat-row a.btn-m{text-decoration:none;display:inline-flex;align-items:center;}' +
  '.edit-form-group .tat-check{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.5;color:var(--ink2);margin:6px 0;font-weight:400;}' +
  '.tat-check input{margin-top:3px;flex:none;}' +
  '.tat-g{min-height:44px;display:flex;align-items:center;}' +
  '.tat-err{font-size:12px;color:var(--danger, #b3261e);margin-top:6px;}';
document.head.appendChild(st);

window.TehfizAccountTab = { version: VERSION, render };
})();
