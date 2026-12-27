/* ═══════════════════════════════════════════════════════════════════════
   account-tab.js — TehfizAccountTab — tat6
   Loaded by the teacher app only, from /app/teacher/account-tab.js?v=tat6,
   after shared/tehfiz-account.js.

   Settings → Account (Emad, 16 Dec): one place for who you are on Tehfīz.
     • Google account: who is signed in in this browser, and Sign out. A
       student's code + PIN in the student app is named too, with its own.
     • Teaching: Your teacher profile, or Google's button to sign in to teach
       (tat5: here and nowhere else; the old pop-up is gone).
     • Google Drive (tat6): name sync, and what is in the Drive. The box is
       filled by name-sync.js.
     • Learning, parents and puzzles: the Google account the student app and
       Puzzles use (TehfizAccount). Underneath they are two tokens (a teacher
       token can't open a learner's record, and the other way round), but one
       person: the same Google email, signed out together (tat4). Roles are
       ticked here, and Learn / Puzzles open from here or from the Menu's app
       switcher.

   A page can hold one live Google button (the last one set up gets every
   answer), so signed out the tab shows one: to teach, unless the person
   picks Learn and Puzzles.

   TehfizAccountTab.render(el) is called by switchSetTab('account');
   say(msg) shows a message under the teacher's button.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizAccountTab) return;
const VERSION = 'tat6';
const A = () => window.TehfizAccount;
const S = () => window.TehfizSync;

function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let root = null, err = '', busy = false, confirmAdult = null;
let forLearn = false, teachErr = '';   // which Google button is up, and what went wrong with the teacher's

const low = (x) => String(x || '').toLowerCase();
const teachWho = () => (S() && S().who ? S().who() : null);
const learnWho = () => (A() && A().token() && A().me()) || null;
const twoOf = () => { const w = teachWho(), m = learnWho(); return w && m && low(w.email) !== low(m.email) ? [w.email, m.email] : null; };
const NOTE = (t) => '<div class="tat-note">' + t + '</div>';
const SECT = '<div class="edit-form-group" style="border-top:.5px solid var(--border);padding-top:10px;margin-top:10px;">';

/* tat4 (Emad): one Google account per browser, one Sign out for all of it. */
function whoHtml() {
  const w = teachWho(), m = learnWho(), two = twoOf();
  // Two accounts, left from before v4_469: one has to go.
  if (two) {
    return '<div class="edit-form-group"><label>Two Google accounts are signed in</label>' +
      '<div class="tat-line"><strong>' + esc(two[0]) + '</strong> to teach, and <strong>' + esc(two[1]) + '</strong> for Learn and Puzzles. ' +
        'A browser now has one at a time. Which one stays?</div>' +
      '<div class="tat-row"><button class="btn-m" data-tat="keep-teach">Keep ' + esc(two[0]) + '</button>' +
        '<button class="btn-m" data-tat="keep-learn">Keep ' + esc(two[1]) + '</button></div>' +
      NOTE('The other is signed out of this browser. Nothing is deleted.') + '</div>' + codeHtml();
  }
  const e = w ? w.email : m ? m.email : '';
  if (!e) return codeHtml();
  return '<div class="edit-form-group"><label>Google account</label>' +
    '<div class="tat-line">Signed in as <strong>' + esc(e) + '</strong></div>' +
    '<div class="tat-row"><button class="btn-m" data-tat="signout">Sign out</button></div>' +
    NOTE('Signs you out of teaching, Learn and Puzzles in this browser.' + (w ? ' Your lessons and student names stay on this device for when you sign in again.' : '')) + '</div>' + codeHtml();
}
/* The student app in this browser may be signed in with a student's code + PIN. */
function codeOf() {
  const c = A() && A().codeSignIn ? A().codeSignIn() : null;
  if (!c) return '';
  let recs = []; try { recs = JSON.parse(localStorage.getItem('tehfiz_learner_recs') || '[]') || []; } catch { recs = []; }
  return learnWho() && recs.some((r) => r.code === c.code) ? '' : c.code;
}
function codeHtml() {
  const c = codeOf();
  return c ? SECT + '<label>Student app</label><div class="tat-line">Signed in with the code <strong>' + esc(c) + '</strong> in this browser.</div>' +
    '<div class="tat-row"><button class="btn-m" data-tat="code-out">Sign out of the code</button></div></div>' : '';
}

function teachHtml() {
  const w = teachWho();
  return SECT + '<label>Teaching</label>' +
    (w
      ? (w.pending ? '<div class="tat-line"><strong>Waiting for approval.</strong> Accounts are approved by hand, usually within a day, and we email you. Until then you can’t add students or send to them; everything else works.</div>' : '') +
        (S().openProfile ? '<div class="tat-row"><button class="btn-m" data-tat="profile">Your teacher profile</button></div>' : '') +
        NOTE('Your teacher profile is only seen by the Tehfīz team. Tick “Recommend students to me” there if you have room for students.')
      : teachIn()) + '</div>';
}
function teachIn() {
  const m = learnWho();
  if (forLearn && !m) return '<div class="tat-line">Not signed in to teach on this device.</div>' +
    '<div class="tat-row"><button class="btn-m" data-tat="t-signin">Sign in to teach</button></div>';
  return '<div class="tat-line">' + (m
      ? 'Not signed in to teach on this device. Use the same account, <strong>' + esc(m.email) + '</strong>: another one would sign it out.'
      : 'Teachers: sign in with the Google account you teach under, to add students and send them their lessons.') + '</div>' +
    '<div id="tatTeach" class="tat-g"></div>' +
    (teachErr ? '<div class="tat-err" role="alert">' + esc(teachErr) + '</div>' : '') +
    '<details class="tat-adv"><summary>Advanced</summary>' +
      '<label>API address<input id="tatApi" value="' + esc(S().apiAddress()) + '" placeholder="(same origin)"></label>' +
      '<label>Paste a session token<input id="tatTok" placeholder="for local testing only"></label>' +
      '<div class="tat-row"><button class="btn-m" data-tat="token">Use token</button></div></details>';
}

function driveHtml() {
  const w = teachWho();
  return w && !w.pending && window.TehfizNameSync ? SECT + '<label>Google Drive</label><div data-tns-box="settings"></div></div>' : '';
}

function learnHtml() {
  const a = A();
  if (!a) return '';
  const me = learnWho(), w = teachWho();
  const head = SECT + '<label>Learning, parents and puzzles</label>';
  const bad = err ? '<div class="tat-err">' + esc(err) + '</div>' : '';
  if (!me && !w && !forLearn) {
    return head + '<div class="tat-note" style="margin-bottom:8px">Memorising yourself, following your child, or only here for the puzzles?</div>' +
      '<div class="tat-row"><button class="btn-m" data-tat="l-signin">Sign in for Learn and Puzzles</button></div>' +
      NOTE('A student with a code from your teacher? <a href="/app/student/">Go to the student app</a>') + '</div>';
  }
  if (!me) {
    const same = w && !w.pending;
    return head +
      '<div class="tat-note" style="margin-bottom:8px">Also memorising yourself, following your child, or playing Quran puzzles?' +
        (same ? ' Use the same account for those.' : ' Sign in with Google. If you teach too, use the account you teach with.') + '</div>' +
      (same
        ? '<div class="tat-row"><button class="btn-m" data-tat="same"' + (busy ? ' disabled' : '') + '>Use ' + esc(w.email) + ' for Learn and Puzzles</button></div>' +
          NOTE('To use a different Google account, sign out first.')
        : confirmAdult
        ? '<div class="tat-line"><strong>Are you 18 or over?</strong> Tehfīz accounts are for adults.</div>' +
          '<div class="tat-row"><button class="btn-m pri" data-tat="adult">I’m 18 or over</button><button class="btn-m" data-tat="adult-no">Cancel</button></div>'
        : '<div id="tatGoogle" class="tat-g"></div>') + bad + '</div>';
  }
  const box = (role, label, sub) => '<label class="tat-check"><input type="checkbox" data-tatrole="' + role + '"' +
    (a.hasRole(role) ? ' checked' : '') + (busy ? ' disabled' : '') + '> <span><strong>' + label + '</strong> · ' + sub + '</span></label>';
  return head +
    '<div class="tat-note">Name shown to your teachers and your child’s teacher: <strong>' + esc(me.name || '') + '</strong>' +
      (me.name_from === 'teacher' ? ', from your teacher profile.' : '.') + '</div>' +
    '<div class="tat-note">What I use Tehfīz for, besides teaching:</div>' +
    box('learner', 'Memorising myself', 'your own hifz record and practice') +
    box('parent', 'Parent', 'follow or manage your children’s hifz') +
    (a.hasRole('learner') ? '<div class="tat-line" style="padding-left:21px"><strong>Puzzles</strong> · included with your hifz record</div>'
      : box('puzzles', 'Puzzles', 'scores kept on your account')) +
    '<div class="tat-row">' +
      (a.hasRole('learner') || a.hasRole('parent') ? '<a class="btn-m" href="/app/student/?start=learner">Open Learn</a>' : '') +
      (a.hasRole('puzzles') ? '<a class="btn-m" href="/puzzles/">Open Puzzles</a>' : '') + '</div>' +
    '<div class="tat-note">Children, your own record, teachers and requests are managed in the student app, under Settings → Account.</div>' + bad + '</div>';
}

function render(el) {
  if (el) { root = el; forLearn = false; teachErr = ''; if (S() && S().forgetAfter) S().forgetAfter(); }   // opened afresh
  if (!root) return;
  root.innerHTML = whoHtml() + (twoOf() ? '' : teachHtml() + driveHtml() + learnHtml());
  if (window.TehfizNameSync) window.TehfizNameSync.render();
  const t = root.querySelector('#tatTeach');
  if (t && S()) S().mountSignIn(t, (m) => { teachErr = m; render(); });
  const g = root.querySelector('#tatGoogle');
  if (g && A()) A().mountButton(g, {
    onNeedsAdult: (confirm) => { confirmAdult = confirm; render(); },
    onDone: () => { confirmAdult = null; err = ''; forLearn = false; render(); },
    onError: (m) => { err = m; render(); },
  });
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tat]');
  if (!t || !root || !root.contains(t)) return;
  const a = t.dataset.tat;
  const closeSettings = () => { const m = document.getElementById('settingsModal'); if (m) m.classList.remove('open'); };
  if (a === 'profile') { closeSettings(); S().openProfile(); return; }
  if (a === 't-signin' || a === 'l-signin') { forLearn = a === 'l-signin'; confirmAdult = null; err = teachErr = ''; if (S().forgetAfter && forLearn) S().forgetAfter(); render(); return; }
  if (a === 'token') {
    const v = (id) => root.querySelector(id).value.trim();
    S().useToken(v('#tatApi'), v('#tatTok')).then(() => render(), (x) => { teachErr = x.message; render(); });
    return;
  }
  if (a === 'signout') { err = ''; if (teachWho()) S().signOut(); else A().signOut(); render(); return; }
  if (a === 'keep-teach') { A().signOut({ keepTeacher: true }); render(); return; }
  if (a === 'keep-learn') { A().dropTeacher(); render(); return; }
  if (a === 'code-out') { A().codeSignOut(); render(); return; }
  if (a === 'same') {
    busy = true; err = ''; render();
    A().pickUp({ force: true }).then((got) => { busy = false; err = got ? '' : 'That didn’t work. Check your connection and try again.'; render(); });
    return;
  }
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
const again = () => { if (root && root.offsetParent) render(); };
if (window.TehfizAccount && TehfizAccount.onChange) TehfizAccount.onChange(again);
window.addEventListener('tehfiz-teacher-out', again);
window.addEventListener('tehfiz-teacher-change', () => { teachErr = ''; again(); });
window.addEventListener('storage', (e) => { if (/^tehfiz_(sync|claim)_token$/.test(e.key || '')) setTimeout(again, 0); });

const st = document.createElement('style');
st.textContent =
  '.tat-line{font-size:13px;color:var(--ink2);margin:2px 0 8px;line-height:1.5;}' +
  '.tat-note{font-size:12px;color:var(--ink3);line-height:1.5;margin-top:6px;}' +
  '.tat-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;}.tat-row a.btn-m{text-decoration:none;color:inherit;display:inline-flex;align-items:center;}' +
  '.edit-form-group .tat-check{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.5;color:var(--ink2);margin:6px 0;font-weight:400;}' +
  '.tat-check input{margin-top:3px;flex:none;}' +
  '.tat-g{min-height:44px;display:flex;align-items:center;}' +
  '.edit-form-group .tat-adv{font-size:12px;color:var(--ink3);margin-top:4px;}.tat-adv summary{cursor:pointer;}' +
  '.edit-form-group .tat-adv label{display:block;font-size:12px;font-weight:400;margin-top:8px;}.tat-adv input{display:block;width:100%;box-sizing:border-box;margin-top:3px;}' +
  '.tat-note a{color:var(--amber);}' +
  '#tatRoot>.edit-form-group:first-child{border-top:none!important;padding-top:0!important;margin-top:0!important;}' +
  '.tat-err{font-size:12px;color:var(--danger, #b3261e);margin-top:6px;}';
document.head.appendChild(st);

window.TehfizAccountTab = { version: VERSION, render, say: (m) => { teachErr = m; render(); } };
})();
