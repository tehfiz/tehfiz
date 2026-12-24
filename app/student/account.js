/* ═══════════════════════════════════════════════════════════════════════
   account.js — TehfizLearner — l16
   l16: naming a child as the last step of signing in closes the panel
   l15: the Puzzles line says rounds are kept with the account (they are, since pz22)
   l14 (Emad): one Google account per browser. Signing out signs out of
   teaching and Puzzles too; a teacher signed in here is offered their own
   account first; every signed-in state shows a way to sign out.
   l13: a parent's names for their children can sync through their own Google
   Drive (student/child-names.js, on the Your children screen)
   Loaded by the student viewer only, after shared/tehfiz-account.js.

   Adults memorising on their own: "Continue with Google" on the log-in
   screen, a confirmation that they are 18 or over the first time, then their
   own hifz record. The record is an ordinary nameless student row with a
   code; the account asks the server for a device token for it and hands that
   to the log-in panel (TehfizClaim.adopt), so sessions, practice, the map and
   calendar all work exactly as for a student with a code and PIN.

   l2 (0024): the rest of the adult way in —
     • an existing student signed in with code + PIN can move that record into
       their own Google account ("Move to my own account" on the signed-in
       screen), keeping its history and teachers;
     • a teacher's invite link (/app/student/?invite=…) does the same without
       the code and PIN;
     • Your teachers: who can see the record, with Remove;
     • Add a teacher: a one-use code the learner gives a teacher (7 days);
     • Find me a teacher: a short request the owner matches by hand.

   l3: moving a record into a Google account that already started one of its
   own (signed in with Google first, then moved). If that one has no lessons
   and no teacher, "Put them together" keeps the moved record, brings over its
   practice (and its map when the moved one has none) and deletes it; else
   the learner can pick a different Google account.
   Unlink from Google (Your account): while a teacher is linked, the record
   goes back to its code and a new PIN, lessons and teachers kept.

   l4 (0025): parents and roles.
     • One account can hold the adult's own record ('self') and children:
       'child' (a nameless record the parent keeps; the child's name is a
       label on this device only, tehfiz_child_labels) and 'linked' (a child
       with a teacher, added with the child's code + PIN or a teacher's
       ?parent= invite). Whose record is open is picked in the header
       (TehfizHeader people(), h14); each record's device token is kept in
       tehfiz_learner_dev so switching doesn't make a new device each time.
     • First sign-in asks what brings them here (my own hifz / my child).
     • Your account → What I use Tehfīz for: Memorising myself, Parent,
       Puzzles (roles; unticking only hides, records stay).
     • Find a teacher for a child: same form plus the child's age band; all
       contact goes to the parent.
     • Settings gets an Account tab (Emad): the same account screens drawn
       inside Settings instead of the log-in panel (host 'settings'), so roles
       and everything each role brings are in one place.

   l5 (Emad, after testing l4):
     • Settings → Account also holds what the log-in pop-up has: this
       device's sign-in (code + PIN rows: teachers, Change PIN, Sign out, Move
       to my own account; or Log in with a code) above the Google account.
     • The pop-up says when Google is signed in too but the open record is a
       code + PIN one (it isn't the Google account's), with a way to it.
     • /app/student/?start=learner (the app switcher's Learn) opens the
       Google account's own record, or a child's, instead of whatever code
       the device had open.
     • Settings is split into tabs like the teacher app's: Display, General,
       Keyboard (only where there is one), Account.

   l12: what the Today screen (student/today.js) asks for: current(), requests(),
   openFor(); a 'tehfiz-record' event when the record or its requests change.

   l11: a parent can add another teacher to a child whose record a teacher
   keeps (a code, as for the parent's own child records), and remove one they
   added. Find a teacher: what is missing is said beside the button, and a sent
   request shows when it was sent.

   Lives inside the log-in panel (TehfizClaim). The panel calls:
     entryHtml()         the Google way in, under the code + PIN form
     pairedHtml(code)    rows for the signed-in screen: account rows for the
                         account's own record; for any other record the usual
                         rows plus "Move to my own account"
     html()/mounted(el)  the panel's 'learner' view, drawn here
   and journey.js calls canEditMap() / saveMap() (j11).

   /app/student/?start=learner opens straight at the Google step: the
   homepage's "I'm memorising" door and the Puzzles app's "become a learner"
   link point there.

   Stored on the device: tehfiz_learner — {id, code, can_edit_map} of the
   account's own record, so the map knows it may be edited before the network
   answers. Removed on sign out.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizLearner) return;

const VERSION = 'l19';
const KEY = 'tehfiz_learner';
const A = () => window.TehfizAccount;
const C = () => window.TehfizClaim;

function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
function readRec() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
function writeRec(r) { try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY); } catch {} }
/* l4: every record of the account (self + children), device tokens, labels */
const KEY_RECS = 'tehfiz_learner_recs', KEY_DEV = 'tehfiz_learner_dev', KEY_LAB = 'tehfiz_child_labels';
function readJ(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch { return d; } }
function writeJ(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function acctId() { const m = A() && A().me(); return m ? m.id : ''; }
function labels() { return (readJ(KEY_LAB, {}) || {})[acctId()] || {}; }
const CN = () => window.TehfizChildNames || null;
const whereNames = () => (CN() ? CN().where() : 'Kept on this phone only. Tehfīz never receives children’s names.');
/* synced: it came from the parent's Drive, so it isn't news for it */
function setLabel(id, text, synced) {
  const all = readJ(KEY_LAB, {}) || {}, a = acctId();
  all[a] = all[a] || {};
  if (text) all[a][id] = String(text).trim().slice(0, 40); else delete all[a][id];
  writeJ(KEY_LAB, all);
  if (!synced && CN()) CN().edited(id, !text);
}
function labelOf(r) {
  if (!r) return '';
  if (r.kind === 'self') return 'Me';
  const l = labels()[r.id];
  if (l) return l;
  const kids = recs.filter((x) => x.kind !== 'self');
  return 'Child ' + (kids.indexOf(r) + 1);
}
function subOf(r) {
  if (r.kind === 'self') return r.teachers ? 'My own hifz · with a teacher' : 'My own hifz';
  if (r.kind === 'child') return r.teachers ? 'Has a teacher' : 'You manage · no teacher yet';
  return 'Taught · ' + r.code;
}
/* l12 (Emad): a parent's child who has a teacher signs in on their own; the parent looks on. */
function signsIn(r) { return 'Your child still signs in on their own device, with the code <strong>' + esc(r.code) + '</strong> and their PIN.'; }
function hasRole(x) { return !!(A() && A().hasRole && A().hasRole(x)); }
function shown() {
  // Unticking a role only hides its records here (Your account → What I use Tehfīz for).
  return recs.filter((r) => (r.kind === 'self' ? hasRole('learner') : hasRole('parent')));
}
function cur() { const c = C() && C().code(); return c ? recs.find((r) => r.code === c) || null : null; }
function claimToken() { try { return localStorage.getItem('tehfiz_claim_token'); } catch { return null; } }
function day(ms) { try { return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); } catch { return ''; } }

let rec = A() && A().token() ? readRec() : null;
let recs = A() && A().token() ? (readJ(KEY_RECS, []) || []) : [];
let tgt = null;                // the record the teachers / request / label views are about
let parentToken = null;        // ?parent= invite from a teacher
// signin | adult | start | account | delete | move | invite | teachers | addteacher | request
let step = 'signin';
let after = null;              // what signing in is for: null | 'move' | 'invite'
let inviteToken = null;
let confirmAdult = null, askedEmail = '';   // askedEmail: the Google address being confirmed
let err = '', busy = false;
let teachers = null, tcode = null, requests = null;
let form = {};                 // the request form's answers, kept across redraws
let combining = false;         // the move is waiting on "Put them together"

/* l6: one sign-in at a time. A device is signed in with Google OR with a
   code + PIN, never both: a code that isn't in the Google account has to be
   moved in, added as a child, or signed out (or Google signed out instead). */
const googleOn = () => !!(A() && A().token());
function foreign() { const c = C(); return !!(googleOn() && c && c.isPaired() && c.code() && !mine(c.code())); }
/* l14: the teacher sign-in in this browser (the teacher app's), if there is one */
const teach = () => (A() && A().teacher ? A().teacher() : null);
const sameMail = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
function outSub() { return teach() ? 'Teaching and Puzzles too, in this browser' : ''; }
function clashHtml() {
  const g = A().me(), code = C().code();
  return '<p class="tcl-lead"><strong>Signed in twice on this device</strong></p>' +
    '<p class="tcl-lead">With Google' + (g ? ' as <strong>' + esc(g.email) + '</strong>' : '') + ', and with the code <strong>' +
      esc(code) + '</strong> and its PIN. Only one can be signed in. Whose record is ' + esc(code) + '?</p>' +
    /* l9 (review M2): the child's option comes first and neither is highlighted,
       so a parent on a child's device can't move the child's record by habit. */
    '<button class="tcl-btn" data-tla="clash-child">My child’s: add it to my children</button>' +
    '<p class="tcl-note" style="font-style:normal">The teacher keeps the record; you see it in your account. The child’s code and PIN keep working.</p>' +
    '<button class="tcl-btn" data-tla="move">Mine (I’m 18 or over): move it into my account</button>' +
    '<p class="tcl-note" style="font-style:normal">Your lessons, map, practice and teachers come with it. The code and PIN stop working.</p>' +
    '<div class="tcl-row"><button class="tcl-btn" data-tla="clash-code-out">Sign out of the code</button>' +
      '<button class="tcl-btn" data-tla="signout">Sign out of Google</button></div>' +
    (teach() ? '<p class="tcl-note">Signing out of Google signs you out of teaching in this browser too.</p>' : '');
}

function mine(code) { return !!(code && A() && A().token() && recs.some((r) => r.code === code)); }
const T = () => tgt || rec;    // the record a view is about
const isMe = () => !tgt || tgt.kind === 'self';
const whose = (own, other) => (isMe() ? own : other.split('{n}').join(esc(labelOf(tgt))));

/* ── the panel's 'learner' view ───────────────────────────────────────── */
let host = 'panel';            // l4: 'panel' (the log-in panel) | 'settings' (Settings → Account)
function show(s) { step = s; err = ''; busy = false; redraw(); }
function redraw() {
  const pane = host === 'settings' && document.getElementById('tlaSettingsPane');
  if (pane) { pane.innerHTML = html(); mounted(pane); return; }
  if (C() && C().showView) C().showView('learner');
}
function back() {
  if (host === 'settings') return show(A() && A().token() ? (recs.length ? 'account' : 'start') : 'signin');
  if (C() && C().showView) C().showView(C().isPaired() ? 'paired' : 'code');
}
function closeSettings() { const m = document.getElementById('settingsModal'); if (m) m.classList.remove('open'); }
function fail(e) { busy = false; err = (e && e.message) || 'Something went wrong.'; redraw(); }

const W = () => (busy ? '<div class="tcl-busy">Working…</div>' : '');
const E = () => (err ? '<div class="tcl-err">' + esc(err.charAt(0).toUpperCase() + err.slice(1)) + '</div>' : '');
const BACK = (to) => (host === 'settings' && !to && ['account', 'signin', 'start'].includes(step) ? ''
  : '<div class="tcl-row"><button class="tcl-btn" data-tla="' + (to || 'back') + '">Back</button></div>');

function googleStep(lead, moving, act, verb) {
  const me = A() && A().token() && A().me();
  if (moving && me) {
    return E() + W() + lead +
      '<button class="tcl-btn tcl-primary" data-tla="' + (act || 'do-move') + '">' + (verb || 'Move it to ') + esc(me.email) + '</button>' +
      '<p class="tcl-note" style="font-style:normal"><button class="tcl-linkbtn" data-tla="other-google">Use a different Google account</button></p>' + BACK();
  }
  const t = teach(), as = t && t.status === 'active' && !me ? t : null;
  return E() + W() + lead +
    (as ? '<button class="tcl-btn tcl-primary" data-tla="as-teacher">Continue as ' + esc(as.email) + '</button>' +
      '<p class="tcl-note" style="font-style:normal">You’re signed in to teach with this account. Or choose another below: ' +
      'that signs ' + esc(as.email) + ' out of teaching in this browser.</p>' : '') +
    '<div id="tlaGoogle" class="tla-google"></div>' + BACK();
}

function deviceHtml() {
  const c = C();
  if (!c) return '';
  const code = c.isPaired() ? c.code() : '';
  if (foreign()) return '<div class="tla-sect">' + E() + W() + clashHtml() + '</div><p class="tcl-lbl">Google account</p>';
  if (googleOn() && !code) return '';
  let h = '<p class="tcl-lbl" style="margin-top:0">On this device</p>';
  if (!code || !mine(code)) {
    // l7: the log-in panel itself (sign in, first PIN, code, teachers, PIN, sign out), drawn here.
    return '<div class="tla-sect">' + h + '<div id="tlaDevHost" class="tla-devhost"></div></div><p class="tcl-lbl">Google account</p>';
  } else {
    const r = recs.find((x) => x.code === code);
    h += '<p class="tcl-note" style="font-style:normal">Showing <strong>' + esc(r && r.kind !== 'self' ? labelOf(r) + '’s' : 'your own') + '</strong> record (' +
      esc(code) + '), through your Google account. ' + esc(lastChecked()) + '.</p>' +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="dev-pull">Check for new sessions</button></div>';
  }
  return '<div class="tla-sect">' + h + '</div><p class="tcl-lbl">Google account</p>';
}

/* l12 (Emad): said wherever a parent joins */
const KEEPS = 'Your child doesn’t need one: they sign in with their own code and PIN.';

function html() {
  if (step === 'addparent') return addParentHtml();
  if (step === 'parentdone') return handBack ? parentDoneHtml() : (step = googleOn() ? 'account' : 'signin', html());
  if (step === 'parenthere') {
    return googleStep('<p class="tcl-lead"><strong>Parent: sign in with Google</strong></p>' +
      '<p class="tcl-lead">This record (' + esc(C().code()) + ') is added to your account, so you can follow it from your own phone. ' +
      'Then you choose: hand the device back, or stay signed in here.</p>' +
      '<p class="tcl-lead">Use your own Google account, not your child’s. ' + KEEPS + '</p>' +
      '<p class="tcl-note" style="font-style:normal">Already use Tehfīz (as a parent, a learner or a teacher)? Use the same Google account.</p>', false);
  }
  if (step === 'name') {
    const me = A().me() || {};
    return E() + W() + '<p class="tcl-lead"><strong>Your name</strong></p>' +
      '<p class="tcl-lead">Your teachers see this name, and so does your child’s teacher. It isn’t shown to anyone else.</p>' +
      '<form class="tcl-form" data-tlaform="name"><label class="tcl-lbl" for="tlaName">Name</label>' +
      '<input class="tcl-input" id="tlaName" maxlength="60" autocomplete="name" value="' + esc(me.name || '') + '">' +
      '<button type="submit" class="tcl-btn tcl-primary">Save</button></form>' +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="go-account">Back</button></div>';
  }
  if (step === 'clash') return foreign() ? E() + W() + clashHtml() + BACK() : (step = googleOn() ? (recs.length ? 'account' : 'start') : 'signin', html());
  if (host === 'settings' && ['account', 'start', 'signin'].includes(step)) return deviceHtml() + viewHtml();
  return viewHtml();
}
function viewHtml() {
  // l14: already signed in with Google and no record open: the account, with Sign out, not the Google button again.
  if (step === 'signin' && googleOn() && !busy) step = recs.length ? 'account' : 'start';
  const me = A() && A().me();
  /* l12 (Emad): a parent is asked whose account it is, not their age. The yes
     is still the adult confirmation the server keeps. */
  if (step === 'adult' && (after === 'parent' || after === 'parent-here')) {
    return E() + W() +
      '<p class="tcl-lead"><strong>Is this your own Google account?</strong></p>' +
      '<p class="tcl-lead">' + (askedEmail ? 'You chose <strong style="overflow-wrap:anywhere">' + esc(askedEmail) + '</strong>. ' : '') +
        'It should belong to you, the parent or guardian, and not to your child.</p>' +
      '<button class="tcl-btn tcl-primary" data-tla="adult-yes">Yes, it’s mine</button>' +
      '<button class="tcl-btn" data-tla="adult-other">Use a different Google account</button>' +
      '<p class="tcl-note">Google accounts here are for adults. ' + KEEPS + ' Nothing is saved until you confirm. ' +
      '<a href="/privacy/#accounts" target="_blank" rel="noopener">What we keep</a></p>';
  }
  if (step === 'adult') {
    return E() + W() +
      '<p class="tcl-lead"><strong>Are you 18 or over?</strong></p>' +
      '<p class="tcl-lead">Tehfīz accounts are for adults. A child keeps using the code their teacher gives them.</p>' +
      '<button class="tcl-btn tcl-primary" data-tla="adult-yes">I’m 18 or over</button>' + BACK() +
      '<p class="tcl-note">Nothing is saved until you confirm. ' +
      '<a href="/privacy/#accounts" target="_blank" rel="noopener">What we keep</a></p>';
  }
  if (step === 'move') {
    return googleStep(
      '<p class="tcl-lead"><strong>Move to your own account</strong></p>' +
      '<p class="tcl-lead">For students who are 18 or over. Sign in with Google and this record becomes yours: ' +
      'your lessons, map and practice come with you, and your teachers stay linked.</p>' +
      '<p class="tcl-lead">From then on you sign in with Google, on any device. Your code and PIN stop working, ' +
      'and other devices signed in with them are signed out.</p>' +
      '<p class="tcl-note" style="font-style:normal"><strong>Is this your child’s record?</strong> Don’t move it: go back and add it to your children instead.</p>', true);
  }
  if (step === 'invite') {
    return googleStep(
      '<p class="tcl-lead"><strong>Your teacher invited you to your own account</strong></p>' +
      '<p class="tcl-lead">For students who are 18 or over. Sign in with Google and your record becomes yours: ' +
      'your lessons, map and practice come with you, and your teacher stays linked. ' +
      'From then on you sign in with Google instead of a code and PIN.</p>', true);
  }
  if (step === 'combine') {
    return E() + W() +
      '<p class="tcl-lead"><strong>' + esc(me ? me.email : 'This Google account') + ' already has a hifz record</strong></p>' +
      '<p class="tcl-lead">You started one when you first signed in with Google. It has no lessons and no teacher, ' +
      'so the two can go together: we keep the record ' + (after === 'invite' ? 'your teacher sent' : 'you’re moving') +
      ', with its lessons and teachers, bring over any practice from the new one, and its map if this record has none. ' +
      'Then the new one is deleted.</p>' +
      '<button class="tcl-btn tcl-primary" data-tla="do-combine">Put them together</button>' +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="other-google">Use a different Google account</button></div>' + BACK();
  }
  if (step === 'start') {
    return E() + W() +
      '<p class="tcl-lead">Signed in as <strong>' + esc(me ? me.email : '') + '</strong>.</p>' +
      '<p class="tcl-lead"><strong>What brings you here?</strong></p>' +
      '<button class="tcl-btn tcl-primary" data-tla="create">My own hifz</button>' +
      '<p class="tcl-note" style="font-style:normal">Mark what you have memorised, practise with Recall and Spot drills, ' +
      'and ask for a teacher when you want one. It’s free.</p>' +
      '<button class="tcl-btn" data-tla="addchild">My child’s hifz</button>' +
      '<p class="tcl-note" style="font-style:normal">Follow a child who has a teacher, or start a record for your child ' +
      'and ask us to find one. You can do both, and change it later.</p>' +
      '<p class="tcl-note">Already a student with a code and PIN? Sign out here, sign in with your code, ' +
      'then choose “Move to my own account”. A device is signed in one way at a time.</p>' +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="signout">Sign out</button></div>';
  }
  if (step === 'teachers') {
    const list = teachers === null ? '<div class="tcl-busy">Loading…</div>'
      : teachers.length ? teachers.map((t) =>
          '<div class="tcl-teacher' + (t.current ? '' : ' past') + '"><div class="tcl-teacher-name">' + esc(t.name) +
            (t.current ? '' : '<span class="tcl-teacher-tag">before</span>') + '</div>' +
          '<div class="tcl-teacher-sub">' + (t.current ? whose('Can see your record and send you lessons', 'Can see {n}’s record and send lessons')
            : whose('No longer sees your record', 'No longer sees {n}’s record')) + '</div>' +
          (t.can_remove ? '<button class="tcl-linkbtn" data-tla="ask-remove" data-tid="' + esc(t.id) + '">Remove</button>' : '') + '</div>').join('')
      : '<p class="tcl-lead">' + whose('No teacher can see your record yet.', 'No teacher can see {n}’s record yet.') + '</p>';
    const ask = teachers && teachers.find((t) => t.ask);
    return E() + W() + (isMe() ? '' : '<p class="tcl-lead"><strong>' + esc(labelOf(tgt)) + '’s teachers</strong></p>') + list +
      (ask ? '<div class="tcl-err" style="background:none">Remove ' + esc(ask.name) + '? ' +
          whose('They stop seeing your record and can’t send you lessons. ', 'They stop seeing {n}’s record and can’t send lessons. ') +
          'Lessons they already sent stay with you.<div class="tcl-row" style="margin-top:8px">' +
          '<button class="tcl-btn tcl-primary" data-tla="do-remove" data-tid="' + esc(ask.id) + '">Remove</button>' +
          '<button class="tcl-btn" data-tla="teachers">Cancel</button></div></div>' : '') +
      (T() && T().kind === 'linked'
        ? '<div class="tcl-row"><button class="tcl-btn" data-tla="addteacher">Add another teacher</button></div>' +
          '<p class="tcl-note">' + esc(labelOf(tgt)) + '’s first teacher keeps this record. You can view it, and add or remove other teachers yourself.</p>'
        : '<div class="tcl-row"><button class="tcl-btn" data-tla="addteacher">Add a teacher</button>' +
          '<button class="tcl-btn" data-tla="request">' + whose('Find me a teacher', 'Find a teacher for {n}') + '</button></div>') +
      BACK(isMe() ? 'go-account' : 'children');
  }
  if (step === 'addteacher') {
    return E() + W() +
      '<p class="tcl-lead"><strong>Add a teacher</strong></p>' +
      '<p class="tcl-lead">' + whose('Give your teacher this code.', 'Give {n}’s teacher this code.') + ' They type it in Tehfīz under Students → New student → ' +
      '“Add an existing student”. ' + whose('Then they can see your record and send you lessons.', 'Then they can see {n}’s record and send lessons.' + (T() && T().kind === 'linked' ? ' Each teacher sees the lessons the others send.' : ' Lessons and messages about {n} come to you.')) + '</p>' +
      (tcode ? '<div class="tcl-paired"><div class="tcl-code-big">' + esc(tcode.code) + '</div>' +
          '<div class="tcl-when">Works once, until ' + esc(day(tcode.expires_at)) + '</div></div>' +
          '<div class="tcl-row"><button class="tcl-btn" data-tla="copy-tcode">Copy</button>' +
          (navigator.share ? '<button class="tcl-btn" data-tla="share-tcode">Share…</button>' : '') + '</div>'
        : '<button class="tcl-btn tcl-primary" data-tla="make-tcode">Make a code</button>') +
      '<p class="tcl-note">Only give it to a teacher you trust. You can remove them at any time.</p>' + BACK('teachers');
  }
  if (step === 'request') return W() + requestHtml();   // its errors are beside the button
  if (step === 'account') {
    const open = requests && requests.find((r) => r.status === 'open');
    const matched = requests && requests.find((r) => r.status === 'matched');
    return E() + W() +
      '<p class="tcl-lead">Signed in with Google as <strong>' + esc(me ? me.email : '') + '</strong>.</p>' +
      nameHtml() +
      (open ? '<p class="tcl-note" style="font-style:normal">You asked for a teacher on ' + esc(day(open.created_at)) + '. We’ll email you.</p>'
        : matched && Date.now() - matched.updated_at < 30 * 86400000
          ? '<p class="tcl-note" style="font-style:normal">We introduced you to ' + esc(matched.teacher ? matched.teacher.name : 'a teacher') + '. Check your email.</p>' : '') +
      rolesHtml() +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="export">Download my data</button>' +
        '<button class="tcl-btn" data-tla="ask-delete">Delete my account</button></div>' +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="signout">Sign out</button></div>' +
      (outSub() ? '<p class="tcl-note" style="font-style:normal">Signs you out of teaching and Puzzles too, in this browser.</p>' : '') +
      (rec ? '<p class="tcl-note" style="font-style:normal"><button class="tcl-linkbtn" data-tla="ask-unlink">Unlink my record from Google</button></p>' : '') +
      BACK() +
      '<p class="tcl-note">Records have no names on them; children’s names stay with you. Your email is used to sign you in, and is shared with a teacher only if you ask us to find one. ' +
      '<a href="/privacy/#accounts" target="_blank" rel="noopener">Privacy</a></p>';
  }
  if (step === 'children') return E() + W() + childrenHtml();
  if (step === 'addchild') return E() + W() + addChildHtml();
  if (step === 'label') {
    return E() + W() +
      '<p class="tcl-lead"><strong>What do you call this child?</strong></p>' +
      '<form class="tcl-form" data-tlaform="label">' +
      '<input class="tcl-input" id="tlaLabel" maxlength="40" value="' + esc(tgt && labels()[tgt.id] || '') + '" placeholder="e.g. Maryam">' +
      '<button type="submit" class="tcl-btn tcl-primary">Save</button></form>' +
      '<p class="tcl-note">' + whereNames() + '</p>' +
      (tgt && tgt.kind === 'linked' ? '<p class="tcl-note" style="font-style:normal;margin-bottom:12px">' + signsIn(tgt) + '</p>' : '') + BACK('children');
  }
  if (step === 'forget') {
    const n = esc(labelOf(tgt));
    if (tgt && tgt.kind === 'linked') {
      return E() + W() + '<p class="tcl-lead"><strong>Remove ' + n + ' from your account?</strong></p>' +
        '<p class="tcl-lead">The record stays with ' + n + '’s teacher. You can add it again with the code and PIN.</p>' +
        '<button class="tcl-btn tcl-primary" data-tla="do-forget">Remove</button>' + BACK('children');
    }
    return E() + W() + '<p class="tcl-lead"><strong>Delete ' + n + '’s record?</strong></p>' +
      '<p class="tcl-lead">This deletes the record, its map, practice and any lessons on it, from Tehfīz and this device. ' +
      (tgt && tgt.teachers ? n + '’s teacher loses them too. ' : '') + 'It can’t be undone.</p>' +
      '<label class="tcl-lbl" for="tlaDel">Type DELETE to confirm</label>' +
      '<input class="tcl-input" id="tlaDel" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<button class="tcl-btn tcl-primary" data-tla="do-forget">Delete ' + n + '’s record</button>' + BACK('children');
  }
  if (step === 'parent') {
    return googleStep(
      '<p class="tcl-lead"><strong>You’re invited to follow your child’s hifz</strong></p>' +
      '<p class="tcl-lead">For parents and guardians. Sign in with <strong>your own</strong> Google account and you’ll see your child’s ' +
      'lessons, their next lesson and what is due for practice. Their teacher keeps the record.</p>' +
      '<p class="tcl-lead"><strong>Your child still signs in themselves</strong>, on their own device, with the code from their teacher and their PIN. ' +
      'That is where they practise.</p>', !!(A() && A().token()), 'do-parent', 'Add to ');
  }
  if (step === 'unlink') {
    if (!rec || !rec.teachers) {
      return '<p class="tcl-lead"><strong>Unlink from Google</strong></p>' +
        '<p class="tcl-lead">Only a record with a teacher can go back to a code and PIN, because your teacher is the one ' +
        'who can reset a forgotten PIN. Add a teacher first, or keep signing in with Google.</p>' +
        '<button class="tcl-btn" data-tla="teachers">Your teachers</button>' + BACK('go-account');
    }
    return E() + W() +
      '<p class="tcl-lead"><strong>Unlink from Google</strong></p>' +
      '<p class="tcl-lead">Your record goes back to its code, <strong>' + esc(rec.code) + '</strong>, with a new PIN. ' +
      'Your lessons, map, practice and teachers stay. This device stays signed in with the code and is signed out of Google, ' +
      'and so are other devices signed in with Google. Your Google account stays, without the record.</p>' +
      '<form class="tcl-form" data-tlaform="unlink">' +
      '<label class="tcl-lbl" for="tlaPin1">New 4-digit PIN</label>' +
      '<input class="tcl-input" id="tlaPin1" inputmode="numeric" maxlength="4" autocomplete="new-password">' +
      '<label class="tcl-lbl" for="tlaPin2">The same PIN again</label>' +
      '<input class="tcl-input" id="tlaPin2" inputmode="numeric" maxlength="4" autocomplete="new-password">' +
      '<button type="submit" class="tcl-btn tcl-primary">Unlink and use my code</button></form>' +
      '<p class="tcl-note">Write the code and PIN down. If you forget the PIN, your teacher can reset it.</p>' + BACK('go-account');
  }
  if (step === 'delete') {
    return E() + W() +
      '<p class="tcl-lead"><strong>Delete your account?</strong></p>' +
      '<p class="tcl-lead">This deletes your account, your hifz record, your memorisation map, your practice ' +
      'history and the lessons on it, from Tehfīz and from this device. Your teachers lose them too. It can’t be undone.</p>' +
      (CN() && CN().isOn() ? '<p class="tcl-lead">The children’s names in your Google Drive are not deleted with it. To delete them, go to Your children first and turn off name sync everywhere.</p>' : '') +
      '<label class="tcl-lbl" for="tlaDel">Type DELETE to confirm</label>' +
      '<input class="tcl-input" id="tlaDel" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<button class="tcl-btn tcl-primary" data-tla="delete">Delete everything</button>' + BACK('go-account');
  }
  // signin
  return googleStep(
    '<p class="tcl-lead"><strong>Continue with Google</strong></p>' +
    '<p class="tcl-lead">For adults: memorising yourself (with or without a teacher), or <strong>following your child as a parent</strong>. ' +
    'The same button signs in both, and one account can do both. Your record, practice and children are on any device you sign in on.</p>') +
    '<p class="tcl-note">A child with a code from their teacher uses that instead, on the previous screen.</p>';
}

/* ── l4: roles, children ──────────────────────────────────────────────── */
/* l7 (Emad): the name teachers see. A teacher's comes from their teacher profile. */
function nameHtml() {
  const me = A().me() || {};
  if (me.name_from === 'teacher') {
    return '<p class="tcl-note" style="font-style:normal">Your name: <strong>' + esc(me.name || '') + '</strong>, from your teacher profile.</p>';
  }
  return '<p class="tcl-note" style="font-style:normal">Your name: <strong>' + esc(me.name || 'not set') + '</strong>. ' +
    'Teachers see it. <button class="tcl-linkbtn" data-tla="ask-name">Change</button></p>';
}
async function saveName() {
  const v = ((document.getElementById('tlaName') || {}).value || '').trim();
  if (!v) { err = 'Type your name.'; return redraw(); }
  busy = true; err = ''; redraw();
  try { await A().setName(v); busy = false; show('account'); toast('Name saved'); } catch (e) { fail(e); }
}
function rolesHtml() {
  const box = (role, label, sub) => '<label class="tla-check tla-role"><input type="checkbox" data-tlarole="' + role + '"' +
    (hasRole(role) ? ' checked' : '') + '> <span><strong>' + label + '</strong><br>' + sub + '</span></label>';
  const kids = recs.filter((r) => r.kind !== 'self');
  return '<p class="tcl-lbl" style="margin-top:6px">What I use Tehfīz for</p>' +
    box('learner', 'Memorising myself', rec ? 'Your own hifz record' : 'Start your own record') +
    (hasRole('learner') ? (rec
      ? '<div class="tcl-row"><button class="tcl-btn" data-tla="teachers">Your teachers</button></div>'
      : '<div class="tcl-row"><button class="tcl-btn" data-tla="create">Start my hifz record</button></div>') : '') +
    box('parent', 'Parent', kids.length ? kids.length + (kids.length === 1 ? ' child' : ' children') : 'Follow or manage a child’s hifz') +
    (hasRole('parent') ? '<div class="tcl-row"><button class="tcl-btn" data-tla="children">Your children</button>' +
      '<button class="tcl-btn" data-tla="addchild">Add a child</button></div>' : '') +
    // l6 (Emad): Puzzles come with your own hifz record, no tick needed.
    (hasRole('learner')
      ? '<p class="tla-check tla-role" style="padding-left:24px"><span><strong>Puzzles</strong><br>Included with your hifz record</span></p>'
      : box('puzzles', 'Puzzles', 'Quran memorisation puzzles. Your rounds are kept with your account')) +
    (hasRole('puzzles') ? '<div class="tcl-row"><a class="tcl-btn" href="/puzzles/">Open Puzzles</a></div>' : '');
}
function childrenHtml() {
  const kids = recs.filter((r) => r.kind !== 'self');
  const open = cur();
  return '<p class="tcl-lead"><strong>Your children</strong></p>' +
    (kids.length ? kids.map((r) =>
      '<div class="tcl-teacher"><div class="tcl-teacher-name">' + esc(labelOf(r)) +
        (open && open.id === r.id ? '<span class="tcl-teacher-tag">open</span>' : '') + '</div>' +
      '<div class="tcl-teacher-sub">' + esc(subOf(r)) + '</div>' +
      '<div class="tla-acts">' +
        (open && open.id === r.id ? '' : '<button class="tcl-linkbtn" data-tla="open-rec" data-rid="' + esc(r.id) + '">Open</button>') +
        '<button class="tcl-linkbtn" data-tla="ask-label" data-rid="' + esc(r.id) + '">Rename</button>' +
        '<button class="tcl-linkbtn" data-tla="child-teachers" data-rid="' + esc(r.id) + '">' + (r.kind === 'linked' || r.teachers ? 'Teachers' : (requests || []).some((q) => q.status === 'open' && q.student_id === r.id) ? 'Teacher requested' : 'Find a teacher') + '</button>' +
        '<button class="tcl-linkbtn" data-tla="ask-forget" data-rid="' + esc(r.id) + '">' + (r.kind === 'linked' ? 'Remove' : 'Delete') + '</button>' +
      '</div></div>').join('')
      : '<p class="tcl-lead">No children yet.</p>') +
    '<div class="tcl-row"><button class="tcl-btn" data-tla="addchild">Add a child</button></div>' + (kids.length && CN() ? CN().html() : '') + BACK('go-account') +
    (kids.some((r) => r.kind === 'linked') ? '<p class="tcl-note" style="font-style:normal">A child with a code still signs in on their own device, with that code and their PIN. ' +
      'Practice is there, not here.</p>' : '') +
    '<p class="tcl-note">' + whereNames() + ' It only keeps a nameless record.</p>';
}
function addChildHtml() {
  const f = form;
  return '<p class="tcl-lead"><strong>Add a child</strong></p>' +
    '<label class="tcl-lbl" for="tlaKid">What do you call your child?</label>' +
    '<input class="tcl-input" id="tlaKid" data-keep="1" maxlength="40" value="' + esc(f.tlaKid || '') + '" placeholder="e.g. Maryam">' +
    '<p class="tcl-note">' + whereNames() + '</p>' +
    '<p class="tcl-lead" style="margin-top:14px"><strong>My child has a teacher on Tehfīz</strong><br>' +
      'Type the code and PIN your child signs in with. You’ll see their lessons and next lesson. They keep signing in with the code and PIN on their own device.</p>' +
    '<form class="tcl-form" data-tlaform="linkchild">' +
    '<input class="tcl-input" id="tlaKidCode" data-keep="1" value="' + esc(f.tlaKidCode || '') + '" placeholder="CODE-XXXX" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase">' +
    '<input class="tcl-input" id="tlaKidPin" inputmode="numeric" maxlength="4" placeholder="PIN" autocomplete="off">' +
    '<button type="submit" class="tcl-btn tcl-primary">Add my child</button></form>' +
    '<p class="tcl-note">No code? Ask the teacher to send you a parent invite from your child’s Profile.</p>' +
    '<p class="tcl-lead" style="margin-top:14px"><strong>No teacher yet</strong><br>' +
      'Start a record for your child: mark what they’ve memorised, practise together, and ask us to find a teacher.</p>' +
    '<button class="tcl-btn" data-tla="new-child">Start a record for my child</button>' +
    BACK(recs.some((r) => r.kind !== 'self') ? 'children' : 'go-account');
}

/* For the header's "Whose record" picker (TehfizHeader h14). */
function people() {
  if (!(A() && A().token())) return null;
  const list = shown();
  if (!list.length) return null;
  const c = cur();
  return {
    list: list.map((r) => ({ id: r.id, label: labelOf(r), sub: subOf(r), current: !!(c && c.id === r.id) })),
    pick: (id) => { const r = recs.find((x) => x.id === id); if (r) openRecord(r, true).catch((e) => toast(e.message || 'Could not open it')); },
    add: hasRole('parent') ? { label: 'Add a child', run: () => { tgt = null; show('addchild'); } } : null,
  };
}
function currentLabel(code) {
  const r = mine(code) ? recs.find((x) => x.code === code) : null;
  if (!r) return '';
  return r.kind === 'self' ? ((A().me() && A().me().name) || 'Me') : labelOf(r);
}
function tellRecord() { try { window.dispatchEvent(new CustomEvent('tehfiz-record')); } catch {} }
function refreshPeople() {
  tellRecord();
  try { if (window.TehfizHeader && TehfizHeader.refreshPeople) TehfizHeader.refreshPeople(); } catch {}
  paintNav();
}

/* ── l7: the account button (top right) and its dropdown ──────────────── */
function navLabel() {
  const c = C();
  if (!c || !c.isPaired()) return googleOn() ? 'Me' : '';   // l14
  if (foreign()) return 'Me';
  const r = cur();
  return r ? labelOf(r) : 'Me';
}
function paintNav() {
  const b = document.getElementById('tclNavBtn'), w = navLabel();
  if (!b || !w) return;
  b.innerHTML = '<svg class="tzh-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span class="tla-navl">' + esc(w) + '</span><span class="tla-navc">\u25BE</span>';
  b.title = 'Account · ' + w;
}
function lastChecked() {
  const t = C() && C().lastPull && C().lastPull();
  if (!t) return 'Not checked yet';
  try { return 'Last checked ' + new Date(t).toLocaleTimeString([], typeof tehfizTimeOpts === 'function' ? tehfizTimeOpts() : { hour: 'numeric', minute: '2-digit' }); } catch { return ''; }
}
let dropOpen = false;
function closeDrop() { const d = document.getElementById('tlaDrop'); if (d) d.remove(); dropOpen = false; }
function dropHtml() {
  const c = C(), it = (a, label, sub, extra) => '<button type="button" role="menuitem" class="tla-di" data-tla="' + a + '"' + (extra || '') + '>' +
    label + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
  const sep = '<div class="tla-dsep"></div>';
  /* l14: a teacher trying a student's code, or two Google accounts left from before */
  const t = teach(), other = t && !(googleOn() && sameMail(t.email, (A().me() || {}).email));
  const teachRow = () => (other ? it('drop-tout', 'Sign out of teaching', 'Also signed in here to teach, as ' + esc(t.email)) : '');
  if (googleOn()) {
    const me = A().me(), now = cur(), list = shown();
    return '<div class="tla-dh">Signed in with Google<small>' + esc(me ? me.email : '') + '</small></div>' + sep +
      (list.length ? '<div class="tla-dl">Whose record</div>' + list.map((r) =>
        it('drop-rec', (now && now.id === r.id ? '✓ ' : '<span class="tla-dsp"></span>') + esc(labelOf(r)), esc(subOf(r)), ' data-rid="' + esc(r.id) + '"')).join('') : '') +
      (hasRole('parent') ? it('drop-addchild', '<span class="tla-dsp"></span>＋ Add a child') : '') + sep +
      it('drop-pull', 'Check for new sessions', esc(lastChecked())) +
      it('drop-settings', 'Account settings') +
      teachRow() +
      it('drop-gout', 'Sign out', outSub());
  }
  return '<div class="tla-dh">Signed in with a code<small>' + esc(c.code()) + ' · ' + esc(lastChecked()) + '</small></div>' + sep +
    it('drop-pull', 'Check for new sessions') +
    it('drop-teachers', 'Your teachers') +
    it('drop-pin', 'Change PIN') + sep +
    it('drop-gmail', 'Link my Gmail', '18 or over: sign in with Google instead of a code') +
    it('drop-parent', 'Add a parent', 'Your parent follows your lessons from their phone') + sep +
    it('drop-settings', 'Account settings') +
    teachRow() +
    it('drop-cout', 'Sign out', teach() ? 'Of the code ' + esc(c.code()) + ' only' : '');
}
function navClick(btn) {
  const c = C();
  if (!c) return;
  if (dropOpen) return closeDrop();
  // Signed out, signed in twice, or Google with no record open: the panel, as before.
  if (!c.isPaired() || foreign()) return c.open();
  const d = document.createElement('div');
  d.id = 'tlaDrop'; d.className = 'tla-drop'; d.setAttribute('role', 'menu');
  d.innerHTML = dropHtml();
  document.body.appendChild(d);
  const r = btn.getBoundingClientRect();
  d.style.top = Math.round(r.bottom + 6) + 'px';
  d.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
  dropOpen = true;
  const f = d.querySelector('[role=menuitem]'); if (f) f.focus();
}
document.addEventListener('mousedown', (e) => { if (dropOpen && !e.target.closest('#tlaDrop, #tclNavBtn')) closeDrop(); }, true);
document.addEventListener('keydown', (e) => { if (dropOpen && e.key === 'Escape') { closeDrop(); const b = document.getElementById('tclNavBtn'); if (b) b.focus(); } });
window.addEventListener('resize', () => { if (dropOpen) closeDrop(); });
function inPanel(s) { host = 'panel'; tgt = null; step = s; err = ''; busy = false; C().showView('learner'); }

/* l7: "Add a parent", from a code + PIN sign-in: a one-use link (14 days) the
   parent opens on their phone to add this record to their Google account. */
let plink = null;
function claimApi() {
  let o = null; try { o = localStorage.getItem('tehfiz_claim_api'); } catch {}
  if (o !== null) return o.replace(/\/+$/, '');
  return location.protocol === 'file:' ? 'http://localhost:8788' : '';
}
async function makeParentLink() {
  busy = true; err = ''; redraw();
  try {
    const r = await fetch(claimApi() + '/api/student/parent-invite', { method: 'POST',
      headers: { Authorization: 'Bearer ' + claimToken(), 'Content-Type': 'application/json' }, body: '{}' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Could not make a link');
    plink = d; busy = false; redraw();
  } catch (e) { fail(e); }
}
/* l8 (Emad): the parent signs in on this device instead. The record joins their
   account, then Google signs out here again, so the child is never left inside
   the parent's account (one sign-in at a time; the code + PIN stays). */
/* l10 (Emad): after linking, the parent chooses. Hand the device back (Google
   signs out, the child's code + PIN stays: the default, as it's usually the
   child's phone), or stay signed in as the parent here (the code + PIN signs
   out and the record opens through the parent's account). */
let handBack = null;   // { tok, code, id, email } while the parent is choosing
async function parentHere() {
  const tok = claimToken(), code = C().code();
  const d = await A().api('/api/account/students/link', { method: 'POST', body: { device_token: tok } });
  await A().refresh().catch(() => {});
  await loadRecords().catch(() => {});
  handBack = { tok, code: code || d.code, id: d.id, email: (A().me() && A().me().email) || '' };
  watchHandBack();
  after = null; busy = false;
  show('parentdone');
}
async function giveBack() {
  const h = handBack; handBack = null;
  A().signOut(); forgetLocal();
  if (h && h.tok && C().adopt) await C().adopt(h.tok, h.code, { quiet: true });   // the child's sign-in, as it was
  if (host === 'settings') show('signin'); else C().showView('paired');
  toast('Done. ' + (h && h.code ? h.code + ' is signed in again.' : ''));
}
async function stayParent() {
  const h = handBack; handBack = null;
  busy = true; err = ''; redraw();
  try {
    if (C().signOut) C().signOut(true);   // the child's code + PIN leaves this device
    const r = h && recs.find((x) => x.id === h.id);
    busy = false;
    if (!hasRole('parent')) await A().addRole('parent').catch(() => {});
    if (r) {
      await openRecord(r, true);
      if (!labels()[r.id]) { host = 'panel'; tgt = r; naming = true; step = 'label'; err = ''; C().showView('learner'); }   // what you call them, on this device
    }
    else show('account');
  } catch (e) { fail(e); }
}
// Closing the panel (or Settings) without choosing hands the device back: the safe default.
function watchHandBack() {
  ['tclOverlay', 'settingsModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el || el.dataset.tlaHb) return;
    el.dataset.tlaHb = '1';
    new MutationObserver(() => {
      const open = el.classList.contains(id === 'tclOverlay' ? 'tcl-on' : 'open');
      if (!open && handBack) giveBack();
    }).observe(el, { attributes: true, attributeFilter: ['class'] });
  });
}
function parentDoneHtml() {
  const h = handBack || {};
  return E() + W() + '<p class="tcl-lead"><strong>Done: ' + esc(h.code || 'this record') + ' is in your account</strong></p>' +
    '<p class="tcl-lead">' + (h.email ? esc(h.email) + ' now follows it. ' : '') +
    'On your own phone, open tehfiz.com/app/student, tap the account button at the top right and choose <em>Continue with Google</em> with the same account.</p>' +
    '<button class="tcl-btn tcl-primary" data-tla="give-back">Give the device back</button>' +
    '<p class="tcl-note" style="font-style:normal">Signs your Google account out here. Your child carries on with their code and PIN.</p>' +
    '<button class="tcl-btn" data-tla="stay-parent">This is my device: stay signed in</button>' +
    '<p class="tcl-note" style="font-style:normal">You see the record here through your account, with your other children. ' +
      'The code + PIN sign-in leaves this device (it keeps working on others).</p>';
}
function addParentHtml() {
  return E() + W() + '<p class="tcl-lead"><strong>Add a parent</strong></p>' +
    '<p class="tcl-lead">Your parent can see your lessons, next lesson and practice on their own phone, with their Google account.</p>' +
    '<button class="tcl-btn tcl-primary" data-tla="parent-here">My parent is here</button>' +
    '<p class="tcl-note" style="font-style:normal">They sign in with Google on this device. Then Google signs out again, ' +
      'and you keep using your code and PIN.</p>' +
    '<p class="tcl-lbl">Or send them a link</p>' +
    '<p class="tcl-note" style="font-style:normal">They open it on their own phone. It works once, for 14 days.</p>' +
    (plink ? '<div class="tcl-paired"><div class="tcl-when" style="word-break:break-all">' + esc(plink.link) + '</div></div>' +
        '<div class="tcl-row"><button class="tcl-btn" data-tla="copy-plink">Copy</button>' +
        (navigator.share ? '<button class="tcl-btn" data-tla="share-plink">Share…</button>' : '') + '</div>'
      : '<button class="tcl-btn" data-tla="make-plink">Make a link</button>') +
    '<p class="tcl-note">Or, on your parent’s phone: they sign in with Google, choose Add a child, and type your code and PIN. ' +
    'You keep using your code and PIN, and your teacher can see who follows your record.</p>' +
    '<div class="tcl-row"><button class="tcl-btn" data-tla="back">Back</button></div>';
}

/* ── find me a teacher ────────────────────────────────────────────────── */
function requestHtml() {
  const open = requests && T() && requests.find((r) => r.status === 'open' && r.student_id === T().id);
  if (open) {
    return '<p class="tcl-lead"><strong>' + whose('Request sent', 'Request sent for {n}') + '</strong></p>' +
      '<p class="tcl-lead">Sent on ' + esc(day(open.created_at)) + '. We match learners and teachers by hand, so it can take a few days. We’ll email you when we’ve found someone.</p>' +
      '<div class="tcl-row"><button class="tcl-btn" data-tla="withdraw" data-rid="' + esc(open.id) + '">Withdraw my request</button></div>' + BACK('teachers');
  }
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })();
  const f = form;
  const opt = (v, l, on, key) => '<option value="' + v + '"' + ((f[key] ? f[key] === v : on) ? ' selected' : '') + '>' + l + '</option>';
  const val = (k) => ' value="' + esc(f[k] || '') + '"';
  return '<p class="tcl-lead"><strong>' + whose('Find me a teacher', 'Find a teacher for {n}') + '</strong></p>' +
    '<p class="tcl-lead">Tell us a little and we’ll look for a teacher who fits. We match by hand, so it can take a few days.' +
    whose('', ' Replies and the first lesson link come to you, not to {n}.') + '</p>' +
    '<form class="tcl-form" data-tlaform="request">' +
    (isMe() ? '' : '<label class="tcl-lbl" for="tlaAge">' + esc(labelOf(tgt)) + '’s age</label>' +
      '<select class="tcl-input" id="tlaAge">' + ['4-6', '7-9', '10-12', '13-15', '16-17'].map((v) =>
        opt(v, v.replace('-', '–'), v === '7-9', 'tlaAge')).join('') + '</select>') +
    '<label class="tcl-lbl" for="tlaGoal">What would you like help with?</label>' +
    '<select class="tcl-input" id="tlaGoal">' + opt('new', 'Memorising new portions', false, 'tlaGoal') + opt('revision', 'Revising what I hold', false, 'tlaGoal') +
      opt('tajweed', 'Tajweed', false, 'tlaGoal') + opt('mixed', 'A mix', true, 'tlaGoal') + '</select>' +
    '<label class="tcl-lbl" for="tlaLevel">' + whose('Where are you now?', 'Where is {n} now?') + '</label>' +
    '<input class="tcl-input" id="tlaLevel"' + val('tlaLevel') + ' maxlength="120" placeholder="e.g. Juz 30, and revising 3 juz">' +
    '<label class="tcl-lbl" for="tlaTimes">Days and times that suit you</label>' +
    '<input class="tcl-input" id="tlaTimes"' + val('tlaTimes') + ' maxlength="300" placeholder="e.g. weekday evenings, Saturday mornings">' +
    '<input type="hidden" id="tlaTz" value="' + esc(tz) + '">' +
    '<label class="tcl-lbl" for="tlaLang">' + whose('Languages you’re comfortable in', 'Languages {n} is comfortable in') + '</label>' +
    '<input class="tcl-input" id="tlaLang"' + val('tlaLang') + ' maxlength="120" placeholder="e.g. English, Urdu">' +
    '<label class="tcl-lbl" for="tlaPref">Teacher</label>' +
    '<select class="tcl-input" id="tlaPref">' + opt('any', 'No preference', true, 'tlaPref') + opt('male', 'A male teacher', false, 'tlaPref') + opt('female', 'A female teacher', false, 'tlaPref') + '</select>' +
    '<label class="tcl-lbl" for="tlaNote">Anything else (optional)</label>' +
    '<textarea class="tcl-input" id="tlaNote" rows="3" maxlength="600">' + esc(f.tlaNote || '') + '</textarea>' +
    '<label class="tla-check"><input type="checkbox" id="tlaShare"' + (f.tlaShare ? ' checked' : '') + '> Share my email and these answers with the teacher you introduce me to.</label>' +
    (err ? '<div class="tcl-err" id="tlaReqErr" role="alert">' + esc(err.charAt(0).toUpperCase() + err.slice(1)) + '</div>' : '') +
    '<button type="submit" class="tcl-btn tcl-primary">Send my request</button>' +
    '</form>' +
    (tz ? '<p class="tcl-note">Your time zone (' + esc(tz) + ') is sent with it.</p>' : '') +
    '<p class="tcl-note">An introduction is not a recommendation: please make your own checks before lessons start.</p>' +
    BACK('teachers');
}

async function unlink() {
  const v = (id) => ((document.getElementById(id) || {}).value || '').trim();
  const p1 = v('tlaPin1'), p2 = v('tlaPin2');
  if (!/^\d{4}$/.test(p1)) { err = 'The PIN is 4 digits.'; return redraw(); }
  if (p1 !== p2) { err = 'The two PINs don’t match.'; return redraw(); }
  busy = true; err = ''; redraw();
  try {
    const d = await A().api('/api/account/students/' + encodeURIComponent(rec.id) + '/unlink', { method: 'POST', body: { pin: p1 } });
    const dev = readJ(KEY_DEV, {}) || {}; delete dev[rec.id]; writeJ(KEY_DEV, dev);
    setRecs(recs.filter((r) => r.kind !== 'self').map((r) => ({ ...r })));
    teachers = null; tcode = null; requests = null;
    await C().adopt(d.token, d.code, { quiet: true });
    // l6: one sign-in at a time, and this device now uses the code.
    A().signOut(); forgetLocal();
    if (C().close) C().close();
    step = 'signin'; busy = false;   // l17: it worked; the old step said "Only a record with a teacher can…" now that the record is out of the account
    if (host === 'settings') { redraw(); closeSettings(); }
    if (window.TehfizJourney && window.TehfizJourney.refresh) window.TehfizJourney.refresh();
    toast('Unlinked. Sign in with ' + d.code + ' and your PIN from now on');
  } catch (e) { fail(e); }
}

async function sendRequest() {
  const v = (id) => ((document.getElementById(id) || {}).value || '').trim();
  const share = document.getElementById('tlaShare');
  if (!share || !share.checked) { err = 'Tick the box so we can introduce you to a teacher.'; return redraw(); }
  if (!v('tlaTimes')) { err = 'Tell us which days and times suit you.'; return redraw(); }
  busy = true; err = ''; redraw();
  try {
    const d = await A().api('/api/account/requests', { method: 'POST', body: {
      student_id: T().id, share_email: true,
      details: { goal: v('tlaGoal'), level: v('tlaLevel'), times: v('tlaTimes'), tz: v('tlaTz'), age: isMe() ? '' : v('tlaAge'),
                 languages: v('tlaLang'), teacher: v('tlaPref'), note: v('tlaNote') } } });
    requests = d.requests || []; form = {};
    busy = false; show('request');   // now says when it was sent
    tellRecord();
  } catch (e) { fail(e); }
}

/* ── mounting the Google button ───────────────────────────────────────── */
function mounted(body) {
  const dh = body.querySelector('#tlaDevHost');
  if (dh && C() && C().embed) C().embed(dh); else if (C() && C().unembed) C().unembed();
  const host = body.querySelector('#tlaGoogle');
  if (host && A()) A().mountButton(host, {
    role: after === 'move' || after === 'invite' ? 'learner' : after === 'parent-here' ? 'parent' : undefined,   // l4: roles come with the first record (self or child)
    onNeedsAdult: (confirm, email) => { confirmAdult = confirm; askedEmail = email || ''; show('adult'); },
    onDone: () => afterSignIn(),
    onError: (m) => { err = m; redraw(); },
  });
  { const e = body.querySelector('#tlaReqErr'); if (e) e.scrollIntoView({ block: 'center' }); }
  if (step === 'delete') { const i = body.querySelector('#tlaDel'); if (i) setTimeout(() => i.focus(), 30); }
}

/* ── flows ────────────────────────────────────────────────────────────── */
function setRecs(list) {
  recs = (list || []).map((x) => ({ id: x.id, code: x.code, kind: x.kind || (x.relation === 'self' ? 'self' : 'linked'),
    can_edit_map: !!x.can_edit_map, teachers: x.teachers || 0 }));
  rec = recs.find((r) => r.kind === 'self') || null;
  writeRec(rec); writeJ(KEY_RECS, recs);
  if (tgt) tgt = recs.find((r) => r.id === tgt.id) || null;
  refreshPeople();
}
async function loadRecords() {
  const d = await A().api('/api/account/students');
  setRecs(d.students);
  return rec;
}
async function loadRequests() {
  try { requests = (await A().api('/api/account/requests')).requests || []; } catch { requests = requests || []; }
}

/* Open one of the account's records in the viewer. The record's device token
   is kept per record, so switching back and forth doesn't add devices. */
async function openRecord(r, switching) {
  r = r || rec;
  if (!r) return;
  const dev = readJ(KEY_DEV, {}) || {};
  let tok = dev[r.id];
  if (!tok) {
    const d = await A().api('/api/account/students/' + encodeURIComponent(r.id) + '/device', {
      method: 'POST', body: { label: 'Google · ' + (navigator.platform || 'device') } });
    tok = d.token; dev[r.id] = tok; writeJ(KEY_DEV, dev);
  }
  try { localStorage.setItem('tehfiz_learner_last', r.id); } catch {}
  await C().adopt(tok, r.code, { quiet: true });
  if (C().close) C().close();
  if (host === 'settings') { closeSettings(); }
  if (window.TehfizJourney && window.TehfizJourney.refresh) window.TehfizJourney.refresh();
  refreshPeople();
  if (switching) toast(r.kind === 'self' ? 'Your own record' : labelOf(r) + '’s record');
}
function lastRecord() {
  let id = null; try { id = localStorage.getItem('tehfiz_learner_last'); } catch {}
  const list = shown();
  return list.find((r) => r.id === id) || list.find((r) => r.kind === 'self') || list[0] || null;
}

/* Moving a record in: with this device's code + PIN sign-in, or an invite. */
async function adopt() {
  const body = after === 'invite' ? { invite: inviteToken } : { device_token: claimToken() };
  if (combining) body.combine = true;
  const d = await A().api('/api/account/students/adopt', { method: 'POST', body });
  after = null; inviteToken = null; combining = false;
  if (location.search.indexOf('invite=') >= 0) {
    try { history.replaceState(null, '', location.pathname); } catch {}
  }
  await loadRecords();
  const dev = readJ(KEY_DEV, {}) || {}; dev[d.id] = d.token; writeJ(KEY_DEV, dev);
  await C().adopt(d.token, d.code, { quiet: true });
  if (C().close) C().close();
  if (window.TehfizJourney && window.TehfizJourney.refresh) window.TehfizJourney.refresh();
  refreshPeople();
  toast(d.already ? 'Signed in' : 'Done — from now on, sign in with Google');
}

async function afterSignIn() {
  busy = true; err = ''; redraw();
  try {
    if (after === 'parent') { await linkInvite(); return; }
    if (after === 'parent-here') { await parentHere(); return; }
    if (after) { if (!A().hasRole('learner')) await A().addRole('learner'); await adopt(); busy = false; return; }
    await loadRecords();
    busy = false;
    if (foreign()) return show('clash');
    const r = lastRecord();
    if (r) {
      await openRecord(r); toast('Signed in');
      // l13: a new device: say who is who, or bring the names from Drive
      if (shown().some((x) => x.kind !== 'self' && !labels()[x.id])) { host = 'panel'; tgt = null; step = 'children'; C().showView('learner'); }
    }
    else show('start');
  } catch (e) {
    // The account already started its own record, and the two can go together.
    if (after && !combining && e && e.status === 409 && /already started a hifz record/i.test(e.message || '')) return show('combine');
    combining = false; fail(e);
  }
}

async function create() {
  busy = true; err = ''; redraw();
  try {
    if (!hasRole('learner')) await A().addRole('learner');
    const d = await A().api('/api/account/students', { method: 'POST', body: { relation: 'self' } });
    setRecs(d.students);
    busy = false;
    if (!rec) throw new Error('Could not start your record. Try again.');
    await openRecord(rec);
    toast('Your hifz record is ready. Mark what you’ve memorised in My journey.');
    if (window.TehfizJourney) setTimeout(() => window.TehfizJourney.open(), 400);
  } catch (e) { fail(e); }
}

async function loadTeachers() {
  teachers = null; redraw();
  try { teachers = (await A().api('/api/account/students/' + encodeURIComponent(T().id) + '/teachers')).teachers || []; }
  catch (e) { teachers = []; err = e.message; }
  redraw();
}

async function exportData() {
  busy = true; err = ''; redraw();
  try {
    const d = await A().exportData();
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tehfiz-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    busy = false; redraw();
  } catch (e) { fail(e); }
}

async function del() {
  const v = (document.getElementById('tlaDel') || {}).value || '';
  if (v.trim().toUpperCase() !== 'DELETE') { err = 'Type DELETE to confirm.'; return redraw(); }
  busy = true; err = ''; redraw();
  try {
    const a = acctId();
    await A().deleteAccount();
    rec = null; writeRec(null); recs = []; writeJ(KEY_RECS, null); writeJ(KEY_DEV, null);
    const all = readJ(KEY_LAB, {}) || {}; delete all[a]; writeJ(KEY_LAB, all);
    if (CN()) CN().forget(a);
    refreshPeople();
    if (C().signOut) C().signOut();
    toast('Your account was deleted');
  } catch (e) { fail(e); }
}

/* Sign out of both: the account on this device, and the record it opened. */
function signOut() {
  const opened = C() && mine(C().code());
  if (A()) A().signOut();
  forgetLocal();
  if (opened && C().signOut) C().signOut();
  else back();
}
/* What the account left on this device, but not children's labels: they are
   the parent's, on the parent's phone, and come back at the next sign-in. */
function forgetLocal() {
  rec = null; writeRec(null); recs = []; writeJ(KEY_RECS, null); writeJ(KEY_DEV, null); tgt = null;
  requests = null; teachers = null; tcode = null;
  if (CN()) CN().signedOut();
  refreshPeople();
}

/* ── l4: children ─────────────────────────────────────────────────────── */
async function newChild() {
  const label = ((document.getElementById('tlaKid') || {}).value || '').trim();
  if (!label) { err = 'Type what you call your child first.'; return redraw(); }
  busy = true; err = ''; redraw();
  try {
    const d = await A().api('/api/account/students', { method: 'POST', body: { relation: 'child' } });
    setLabel(d.id, label);
    await A().refresh().catch(() => {});
    await loadRecords();
    form = {};
    const r = recs.find((x) => x.id === d.id);
    busy = false;
    await openRecord(r);
    toast(label + '’s record is ready. Mark what they’ve memorised in Journey.');
  } catch (e) { fail(e); }
}
async function linkChild() {
  const v = (id) => ((document.getElementById(id) || {}).value || '').trim();
  const label = v('tlaKid');
  if (!label) { err = 'Type what you call your child first.'; return redraw(); }
  if (!v('tlaKidCode') || !/^\d{4}$/.test(v('tlaKidPin'))) { err = 'Type your child’s code and 4-digit PIN.'; return redraw(); }
  const code = v('tlaKidCode'), pin = v('tlaKidPin');   // read before the redraw below clears the PIN box
  busy = true; err = ''; redraw();
  try {
    const d = await A().api('/api/account/students/link', { method: 'POST', body: { code, pin } });
    setLabel(d.id, label);
    await A().refresh().catch(() => {});
    await loadRecords();
    form = {};
    busy = false;
    await openRecord(recs.find((x) => x.id === d.id));
    toast(label + ' added');
  } catch (e) { fail(e); }
}
/* l6: the child's code + PIN is signed in on this device: add that record to the
   parent's children with its device token (proves the same as the PIN). */
async function clashChild() {
  busy = true; err = ''; redraw();
  try {
    const tok = claimToken();
    const d = await A().api('/api/account/students/link', { method: 'POST', body: { device_token: tok } });
    await A().refresh().catch(() => {});
    await loadRecords();
    const dev = readJ(KEY_DEV, {}) || {}; if (tok && !dev[d.id]) { dev[d.id] = tok; writeJ(KEY_DEV, dev); }
    busy = false;
    tgt = recs.find((x) => x.id === d.id) || null;
    if (tgt && !labels()[tgt.id]) { naming = true; return show('label'); }
    if (tgt) await openRecord(tgt);
  } catch (e) { fail(e); }
}
async function linkInvite() {
  const d = await A().api('/api/account/students/link', { method: 'POST', body: { invite: parentToken } });
  after = null; parentToken = null;
  try { history.replaceState(null, '', location.pathname); } catch {}
  await A().refresh().catch(() => {});
  await loadRecords();
  busy = false;
  tgt = recs.find((x) => x.id === d.id) || null;
  if (tgt && !labels()[tgt.id]) { naming = true; return show('label'); }
  await openRecord(tgt);
}
let naming = false;   // l16: the name is asked as the last step of signing in
async function saveLabel() {
  const v = ((document.getElementById('tlaLabel') || {}).value || '').trim();
  if (!v) { err = 'Type a name, or go back.'; return redraw(); }
  setLabel(tgt.id, v);
  refreshPeople();
  const opened = cur();
  if (!opened || opened.id !== tgt.id) { await openRecord(tgt).catch(() => {}); return; }
  if (naming) { naming = false; if (C().close) C().close(); if (host === 'settings') closeSettings(); return; }   // l16: part of signing in, so done
  show('children');
}
async function forget() {
  if (!tgt) return;
  const owned = tgt.kind === 'child';
  if (owned && ((document.getElementById('tlaDel') || {}).value || '').trim().toUpperCase() !== 'DELETE') {
    err = 'Type DELETE to confirm.'; return redraw();
  }
  busy = true; err = ''; redraw();
  try {
    await A().api('/api/account/students/' + encodeURIComponent(tgt.id) + '/forget', { method: 'POST', body: owned ? { confirm: 'DELETE' } : {} });
    const gone = tgt, wasOpen = cur() && cur().id === gone.id;
    const dev = readJ(KEY_DEV, {}) || {}; delete dev[gone.id]; writeJ(KEY_DEV, dev);
    if (owned) setLabel(gone.id, null);
    tgt = null;
    await loadRecords();
    busy = false;
    if (wasOpen) {
      const next = lastRecord();
      if (next) await openRecord(next); else if (C().signOut) C().signOut();
    } else show('children');
    toast(owned ? 'Deleted' : 'Removed');
  } catch (e) { fail(e); }
}
async function toggleRole(role, on) {
  busy = true; err = ''; redraw();
  try {
    if (on) await A().addRole(role); else await A().removeRole(role);
    busy = false; redraw(); refreshPeople();
  } catch (e) { fail(e); }
}

/* l5: open the Google account's own record (or the last child), whatever code
   the device had open. With none yet: the account screens. */
async function goMine() {
  if (!(A() && A().token())) return show('signin');
  try { await loadRecords(); } catch {}
  // l6 (Emad): Learn opens your own record; children are a tap away in the record picker.
  const r = shown().find((x) => x.kind === 'self') || lastRecord();
  if (r) return openRecord(r, true).catch(fail);
  show(recs.length ? 'account' : 'start');
}

/* Signing in for a move: already signed in → straight on. */
function startMove(kind) { after = kind; show(kind); }

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-tla]');
  if (!t) return;
  const a = t.dataset.tla;
  if (a === 'start') return show(A() && A().token() ? (recs.length ? 'account' : 'start') : 'signin');
  if (a === 'children') { tgt = null; show('children'); if (!requests) loadRequests().then(redraw); return; }
  if (a === 'dev-login') { closeSettings(); return C().open(); }
  if (a === 'dev-pull') { C().sync(); toast('Checking for new sessions'); return; }
  if (a === 'dev-teachers') { closeSettings(); return C().showView('teachers'); }
  if (a === 'dev-pin') { closeSettings(); return C().showView('changepin'); }
  if (a === 'dev-signout') { C().signOut(); return setTimeout(redraw, 50); }
  if (a === 'go-mine') return goMine();
  if (a.startsWith('drop-')) {
    closeDrop();
    if (a === 'drop-rec') { const r = recs.find((x) => x.id === t.dataset.rid); if (r) openRecord(r, true).catch(fail); return; }
    if (a === 'drop-addchild') { if (!hasRole('parent')) A().addRole('parent').catch(() => {}); return inPanel('addchild'); }
    if (a === 'drop-pull') { C().sync(); toast('Checking for new sessions'); return; }
    if (a === 'drop-settings') return openSettingsOn('account');
    if (a === 'drop-gout') return signOut();
    if (a === 'drop-teachers') return C().showView('teachers');
    if (a === 'drop-pin') return C().showView('changepin');
    if (a === 'drop-gmail') { after = 'move'; return inPanel('move'); }
    if (a === 'drop-parent') { plink = null; return inPanel('addparent'); }
    if (a === 'drop-cout') return C().signOut();
    if (a === 'drop-tout') { A().dropTeacher(); return toast('Signed out of teaching'); }
    return;
  }
  if (a === 'as-teacher') {
    busy = true; err = ''; redraw();
    const got = await A().pickUp({ force: true, role: after === 'move' || after === 'invite' ? 'learner' : after === 'parent-here' ? 'parent' : undefined });
    if (!got) return fail(new Error('That didn’t work. Use the Google button below.'));
    return afterSignIn();
  }
  if (a === 'ask-name') return show('name');
  if (a === 'give-back') return giveBack();
  if (a === 'stay-parent') return stayParent();
  if (a === 'parent-here') { after = 'parent-here'; return show('parenthere'); }
  if (a === 'ask-parent') { plink = null; return show('addparent'); }
  if (a === 'make-plink') return makeParentLink();
  if (a === 'copy-plink') { try { await navigator.clipboard.writeText(plink.link); toast('Link copied'); } catch { toast('Could not copy'); } return; }
  if (a === 'share-plink') { try { await navigator.share({ title: 'Tehfīz', text: 'Follow my hifz on Tehfīz', url: plink.link }); } catch {} return; }
  if (a === 'clash-code-out') { C().signOut(true); return goMine(); }
  if (a === 'clash-child') return clashChild();
  if (a === 'addchild') {
    if (!hasRole('parent')) { A().addRole('parent').then(refreshPeople).catch(() => {}); }
    tgt = null; return show('addchild');
  }
  if (a === 'new-child') return newChild();
  if (a === 'open-rec') { const r = recs.find((x) => x.id === t.dataset.rid); if (r) openRecord(r, true).catch(fail); return; }
  if (a === 'ask-label') { naming = false; tgt = recs.find((x) => x.id === t.dataset.rid) || null; return show('label'); }
  if (a === 'child-teachers') {
    tgt = recs.find((x) => x.id === t.dataset.rid) || null;
    if (tgt && tgt.kind === 'child' && !tgt.teachers) { show('request'); if (!requests) loadRequests().then(redraw); return; }
    show('teachers'); return loadTeachers();
  }
  if (a === 'ask-forget') { tgt = recs.find((x) => x.id === t.dataset.rid) || null; return show('forget'); }
  if (a === 'do-forget') return forget();
  if (a === 'do-parent') return afterSignIn();
  if (a === 'back') { after = null; combining = false; return back(); }
  if (a === 'adult-yes') { const f = confirmAdult; confirmAdult = null; busy = true; redraw(); if (f) f(); else show('signin'); return; }
  if (a === 'adult-other') { confirmAdult = null; return show(after === 'parent' ? 'parent' : 'parenthere'); }
  if (a === 'create') return create();
  if (a === 'go-account') { tgt = null; show('account'); loadRequests().then(redraw); return; }
  if (a === 'export') return exportData();
  if (a === 'ask-delete') return show('delete');
  if (a === 'delete') return del();
  if (a === 'signout') return signOut();
  if (a === 'move') return startMove('move');
  if (a === 'do-move') return afterSignIn();
  if (a === 'ask-unlink') return show('unlink');
  if (a === 'do-combine') { combining = true; return afterSignIn(); }
  if (a === 'other-google') {
    // Sign out of this Google account only; the code + PIN sign-in stays.
    if (A()) A().signOut({ keepTeacher: true });   // whoever is chosen next replaces a teacher signed in here
    forgetLocal(); combining = false;
    return show(after || 'move');
  }
  if (a === 'teachers') { if (!t.closest('.tcl-err')) tgt = tgt && step !== 'account' ? tgt : null; show('teachers'); return loadTeachers(); }
  if (a === 'ask-remove') { (teachers || []).forEach((x) => { x.ask = x.id === t.dataset.tid; }); return redraw(); }
  if (a === 'do-remove') {
    busy = true; redraw();
    try { teachers = (await A().api('/api/account/students/' + encodeURIComponent(T().id) + '/teachers/' +
            encodeURIComponent(t.dataset.tid) + '/remove', { method: 'POST' })).teachers || []; busy = false; redraw(); }
    catch (x) { fail(x); }
    loadRecords().catch(() => {});      // no teacher left: the map is theirs to mark again
    return;
  }
  if (a === 'addteacher') { tcode = null; show('addteacher'); return; }
  if (a === 'make-tcode') {
    busy = true; redraw();
    try { tcode = await A().api('/api/account/students/' + encodeURIComponent(T().id) + '/teacher-code', { method: 'POST' }); busy = false; redraw(); }
    catch (x) { fail(x); }
    return;
  }
  if (a === 'copy-tcode' && tcode) {
    try { await navigator.clipboard.writeText(tcode.code); toast('Copied'); } catch { toast(tcode.code); }
    return;
  }
  if (a === 'share-tcode' && tcode) {
    try { await navigator.share({ text: (isMe() ? 'My Tehfīz code for you to add me as your student: ' : 'My child’s Tehfīz code for you to add them as your student: ') + tcode.code }); } catch {}
    return;
  }
  if (a === 'request') { show('request'); if (!requests) loadRequests().then(redraw); return; }
  if (a === 'withdraw') {
    busy = true; redraw();
    try { requests = (await A().api('/api/account/requests/' + encodeURIComponent(t.dataset.rid) + '/withdraw', { method: 'POST' })).requests || [];
          busy = false; redraw(); tellRecord(); }
    catch (x) { fail(x); }
  }
});
['input', 'change'].forEach((ev) => document.addEventListener(ev, (e) => {
  const el = e.target;
  if (!(el && el.id && el.closest && (el.closest('[data-tlaform="request"]') || el.dataset.keep))) return;
  form[el.id] = el.type === 'checkbox' ? el.checked : el.value;
}));
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el && el.dataset && el.dataset.tlarole) toggleRole(el.dataset.tlarole, el.checked);
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest && e.target.closest('[data-tlaform]');
  if (!f) return;
  e.preventDefault();
  const k = f.dataset.tlaform;
  if (k === 'unlink') unlink();
  if (k === 'name') saveName();
  else if (k === 'label') saveLabel();
  else if (k === 'linkchild') linkChild();
  else sendRequest();
});

/* ── hooks for the log-in panel ───────────────────────────────────────── */
function entryHtml() {
  if (host === 'settings') return '';
  return '<div class="tla-or"><span>or</span></div>' +
    '<button class="tcl-btn" data-tla="start">Adult learner or parent? Continue with Google</button>';
}
function pairedHtml(code) {
  if (mine(code)) {
    const me = A().me(), r = recs.find((x) => x.code === code);
    return '<p class="tcl-note" style="font-style:normal">Signed in with Google' + (me ? ' as ' + esc(me.email) : '') + '.' +
      (r && r.kind !== 'self' ? ' Showing <strong>' + esc(labelOf(r)) + '</strong>’s record.' : '') + '</p>' +
      (shown().length > 1 ? '<p class="tcl-note" style="font-style:normal">Switch with the round button beside Menu, or in the Menu.</p>' : '') +
      '<div class="tcl-row">' +
        '<button class="tcl-btn" data-tla="go-account">Your account</button>' +
        '<button class="tcl-btn" data-tla="signout">Sign out</button>' +
      '</div>';
  }
  // l6: never both at once.
  if (foreign()) return E() + W() + clashHtml();
  // A code + PIN record: the panel's usual rows, and the way to move it.
  return '<div class="tcl-row">' +
      '<button class="tcl-btn" data-tcl="teachers">Your teachers</button>' +
      '<button class="tcl-btn" data-tcl="changepin">Change PIN</button>' +
    '</div>' +
    '<div class="tcl-row">' +
      '<button class="tcl-btn" data-tcl="unpair">Sign out</button>' +
    '</div>' +
    '<p class="tcl-note" style="font-style:normal">18 or over? <button class="tcl-linkbtn" data-tla="move">Move to my own account</button> ' +
      'and sign in with Google instead.</p>' +
    '<p class="tcl-note" style="font-style:normal"><button class="tcl-linkbtn" data-tla="ask-parent">Add a parent</button> ' +
      'so they can follow your lessons from their phone.</p>';
}

/* ── for journey.js (j11) ─────────────────────────────────────────────── */
function canEditMap() { const r = cur(); return !!(r && r.can_edit_map && A() && A().token()); }
async function saveMap(pages, recentAuto, ayahs) {
  if (!canEditMap()) return { ok: false, error: 'Your teacher keeps this map now.' };
  const r = cur();
  try {
    await A().api('/api/account/students/' + encodeURIComponent(r.id) + '/map', {
      method: 'PUT', body: { pages, recent_auto: recentAuto !== false, ayahs: ayahs || '' } });
    return { ok: true };
  } catch (e) {
    if (e.status === 409) { r.can_edit_map = false; writeJ(KEY_RECS, recs); if (r.kind === 'self') writeRec(r); }
    return { ok: false, error: e.status === 409 ? 'Your teacher keeps this map now.' : (e.message || 'Not saved.') };
  }
}

/* ── start ────────────────────────────────────────────────────────────── */
/* ── l4: Settings → Account ───────────────────────────────────────────── */
function settingsTabs() {
  const modal = document.querySelector('#settingsModal .modal');
  if (!modal || document.getElementById('tlaSettingsPane')) return;
  const sub = modal.querySelector('.modal-sub');
  const touchOnly = window.matchMedia && matchMedia('(hover:none) and (pointer:coarse)').matches;
  const DISPLAY = ['modeChoice', 'themeChoice', 'pageStyleChoice', 'pageSpreadChoice', 'lineSpacingChoice', 'rukuSwitch', 'latinSwitch', 'progSwitch'];
  const tabOf = (el) => {
    if (el.classList.contains('modal-title') || el.classList.contains('modal-sub') || el.classList.contains('modal-btns') || el.tagName === 'STYLE') return 'all';
    if (el.querySelector && el.querySelector('#tzkSettings')) return 'keys';
    if (el.querySelector && DISPLAY.some((id) => el.querySelector('#' + id))) return 'display';
    return 'general';
  };
  const TABS = [['display', 'Display'], ['general', 'General'], ['keys', 'Keyboard'], ['account', 'Account']]
    .filter(([k]) => k !== 'keys' || !touchOnly);
  const tabs = document.createElement('div');
  tabs.className = 'tla-stabs'; tabs.setAttribute('role', 'tablist');
  tabs.innerHTML = TABS.map(([k, l], i) => '<button type="button" role="tab" data-tlatab="' + k + '" aria-selected="' + (i === 0) + '">' + l + '</button>').join('');
  const pane = document.createElement('div');
  pane.id = 'tlaSettingsPane'; pane.className = 'tla-spane'; pane.hidden = true;
  (sub || modal.querySelector('.modal-title')).insertAdjacentElement('afterend', tabs);
  tabs.insertAdjacentElement('afterend', pane);
  // The first section of a tab has no rule above it.
  const setTab = (which) => {
    tabs.querySelectorAll('[data-tlatab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tlatab === which)));
    let first = true;
    Array.from(modal.children).forEach((el) => {
      if (el === tabs || el === pane) return;
      const t = tabOf(el);
      if (t === 'all') { if (el.classList.contains('modal-sub')) el.style.display = which === 'account' ? 'none' : ''; return; }
      const on = t === which;
      el.style.display = on ? '' : 'none';
      if (on) { el.style.borderTopColor = first ? 'transparent' : ''; el.style.marginTop = first ? '0' : ''; first = false; }
      if (on && t === 'keys') { if (el.tagName === 'DETAILS') el.open = true; if (window.TehfizKeys) TehfizKeys.renderSettings(document.getElementById('tzkSettings')); }
    });
    pane.hidden = which !== 'account';
    if (which === 'account') {
      host = 'settings';
      step = A() && A().token() ? (recs.length ? 'account' : 'start') : 'signin';
      err = ''; busy = false; redraw();
      if (A() && A().token()) loadRequests().then(() => { if (host === 'settings') redraw(); });
    } else if (host === 'settings') { host = 'panel'; pane.innerHTML = ''; if (C() && C().unembed) C().unembed(); }
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tlatab]'); if (b) setTab(b.dataset.tlatab); });
  // Settings opens on Display each time; the account screens go back to the pop-up when it closes.
  let wasOpen = false;
  new MutationObserver(() => {
    const open = document.getElementById('settingsModal').classList.contains('open');
    if (open && !wasOpen) setTab(want || 'display');
    if (!open && wasOpen) { want = null; if (host === 'settings') { host = 'panel'; pane.innerHTML = ''; if (C() && C().unembed) C().unembed(); } }
    wasOpen = open;
  }).observe(document.getElementById('settingsModal'), { attributes: true, attributeFilter: ['class'] });
  window.TehfizLearner.settingsTab = setTab;
  setTab('display');
}
let want = null;   // a tab to open Settings on (openSettingsOn)
function openSettingsOn(tab) {
  want = tab;
  if (typeof window.openSettings === 'function') window.openSettings();
  const m = document.getElementById('settingsModal');
  if (m && m.classList.contains('open') && window.TehfizLearner.settingsTab) window.TehfizLearner.settingsTab(tab);
}

function boot() {
  settingsTabs();
  if (CN()) {
    CN().init({ me: () => (A() && A().token() && A().me()) || null, kids: () => recs.filter((r) => r.kind !== 'self'), labels,
      setLabel: (id, n) => setLabel(id, n, true), toast, changed: refreshPeople,
      redraw: () => { if (step === 'children') redraw(); } });
    // After the records are known; without a tap, so only while Google's permission still holds.
    setTimeout(() => CN().run(), 2500);
  }
  // l14: someone else signed in, in another tab: start again as them (the claim panel watches the code).
  let was = acctId();
  if (A()) A().onChange((acct) => {
    if (was && acct && acct.id !== was && recs.length) { location.reload(); return; }
    was = acct ? acct.id : '';
    if (!acct) forgetLocal(); else refreshPeople();
  });
  // Refresh quietly: a teacher may have been linked since (map no longer editable).
  if (A() && A().token()) {
    A().refresh().then((acct) => { if (acct) return loadRecords(); }).catch(() => {});
  }
  const q = new URLSearchParams(location.search);
  if (q.get('parent') && C()) {
    parentToken = q.get('parent'); after = 'parent';
    setTimeout(() => show('parent'), 200);
  } else if (q.get('invite') && C()) {
    inviteToken = q.get('invite');
    setTimeout(() => startMove('invite'), 200);
  } else if (q.get('start') === 'learner' && C() && !(C().isPaired() && cur() && cur().kind === 'self')) {   // l6: own record
    try { history.replaceState(null, '', location.pathname); } catch {}
    setTimeout(() => goMine(), 200);
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

const st = document.createElement('style');
st.textContent =
  '.tla-or{display:flex;align-items:center;gap:10px;margin:16px 0 10px;color:var(--ink3);font-size:12px;}' +
  '.tla-or::before,.tla-or::after{content:"";flex:1;height:1px;background:var(--border2);}' +
  '.tla-google{display:flex;justify-content:center;min-height:44px;align-items:center;margin:6px 0 12px;' +
    'font-size:13px;color:var(--ink3);text-align:center;}' +
  '.tla-check{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.5;color:var(--ink2);margin:10px 0 12px;}' +
  '.tla-check input{margin-top:3px;flex:none;}' +
  'select.tcl-input{appearance:auto;}textarea.tcl-input{resize:vertical;}' +
  '.tla-acts{display:flex;flex-wrap:wrap;gap:14px;margin-top:4px;}' +
  '.tla-stabs{display:flex;gap:4px;margin:4px 0 12px;border-bottom:1px solid var(--border);}' +
  '.tla-stabs button{flex:1;padding:8px 6px;border:0;border-bottom:2px solid transparent;background:none;color:var(--ink3);' +
    'font:inherit;font-size:14px;font-weight:600;cursor:pointer;margin-bottom:-1px;}' +
  '.tla-stabs button[aria-selected="true"]{color:var(--ink);border-bottom-color:currentColor;}' +
  '.tla-spane .tcl-btn{width:100%;}.tla-spane .tcl-row .tcl-btn{width:auto;flex:1;}' +
  '.tla-sect{border-bottom:1px solid var(--border);padding-bottom:10px;margin-bottom:12px;}' +
  '.tla-stabs{position:sticky;top:-1px;z-index:1;background:inherit;}' +
  '.tla-role{margin:8px 0 4px;}.tla-role span{font-size:13px;}' +
  '.tla-navl{margin-left:5px;max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block;vertical-align:bottom;}' +
  '.tla-navc{margin-left:4px;font-size:10px;opacity:.7;}' +
  '.tla-drop{position:fixed;z-index:950;min-width:240px;max-width:min(320px,calc(100vw - 16px));max-height:75vh;overflow-y:auto;' +
    'background:var(--parchment);color:var(--ink);border:1px solid var(--border2);border-radius:12px;padding:6px;' +
    'box-shadow:0 10px 30px rgba(0,0,0,.25);font-family:var(--ui-font);}' +
  '.tla-dh{padding:6px 10px 8px;font-size:13px;font-weight:600;}.tla-dh small,.tla-di small{display:block;font-weight:400;font-size:12px;color:var(--ink3);margin-top:1px;}' +
  '.tla-dl{padding:6px 10px 2px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3);}' +
  '.tla-di{display:block;width:100%;text-align:left;background:none;border:0;border-radius:8px;padding:7px 10px;font:inherit;font-size:14px;color:inherit;cursor:pointer;}' +
  '.tla-di:hover,.tla-di:focus-visible{background:rgba(127,127,127,.16);outline:none;}' +
  '.tla-dsp{display:inline-block;width:1.3em;}' +
  '.tla-dsep{height:1px;background:var(--border);margin:5px 4px;}' +
  '.tla-devhost .tcl-btn{width:100%;}.tla-devhost .tcl-row .tcl-btn{width:auto;flex:1;}' +
  '[data-tlaform] .tcl-input{font-family:inherit;font-size:15px;letter-spacing:normal;text-transform:none;text-align:left;}';
document.head.appendChild(st);

/* l12: for the Today screen (student/today.js) */
function current() { const r = cur(); return r && googleOn() ? { id: r.id, code: r.code, kind: r.kind, teachers: r.teachers, label: labelOf(r) } : null; }
let asking = false;
function askRequests() { if (asking) return; asking = true; loadRequests().then(() => { requests = requests || []; asking = false; tellRecord(); }); }
function openFor(s, id) {
  const r = recs.find((x) => x.id === id); if (!r) return;
  host = 'panel'; tgt = r.kind === 'self' ? null : r; step = s; err = ''; busy = false; tcode = null;
  C().showView('learner');
  if (s === 'request' && !requests) loadRequests().then(redraw);
}
/* A parent looking at a child who signs in themselves. Not a record the parent
   started: that one has no sign-in of its own, so the child uses it here. */
function watching() { const r = current(); return !!r && r.kind === 'linked'; }
window.TehfizLearner = { current, watching, requests: () => requests, loadRequests: askRequests, openFor, version: VERSION, entryHtml, pairedHtml, html, mounted, canEditMap, saveMap, ownsCode: mine,
  people, currentLabel,                                                            // l4
  openSettingsOn, goMine,                                                          // l5
  navClick, navLabel,                                                              // l7: the account button
  googleOn,                                                                        // l6: the panel shows no code log-in while Google is on
  open: () => show(A() && A().token() ? (recs.length ? 'account' : 'start') : 'signin') };
})();
