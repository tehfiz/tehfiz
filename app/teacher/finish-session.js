/* ═══════════════════════════════════════════════════════════════════════
   finish-session.js — TehfizFinish — f29
   Loaded by the teacher app only, from /app/teacher/finish-session.js?v=f29.

   f29: two cards, Today and Next lesson. Everything about today is in the
   first; the day and what to prepare are together in the second. What was
   heard needs no answer: it is finished unless "Repeat from today" is tapped.
   What was not heard is already in the list to prepare, with a × to take it
   off. The student is in the header; a session's name shows only when typed.

   f28: Next lesson says what was assigned for today and what to prepare for next
   time under their own titles. Each part shows all its choices, the current
   one filled. What stays or repeats is in the list for next time.

   f27 (0036): Next lesson starts from what the student was to prepare, part by
   part: heard = Done, not heard = stays, heard in part = the rest stays. A tap
   changes a part (Done, Keep, Repeat); what comes next is added to it. The day
   is separate and can be left open. A lesson sent before and finished again
   leaves the assignment alone. Undo send puts the assignment back too.

   f26: the student box starts with the name typed in the session panel, with
   "Create a code for …" under it; the Sent screen offers the invitation while
   the student has not joined. No code is offered before the account is approved.

   f24: Finish, Save, Report and Export first check that every mistake is
   inside a segment (index.html segSaveGuard, v4_445).

   f23: Send clears the lesson from the app once sending has finished, or
   once it is queued (no connection). Clearing never touches the send: the
   send and the queue both read the saved copy of the lesson by its id, never
   the app's open lesson. The Sent screen stays up with its choices, and
   closing it no longer asks "What next?" (the f21 question is gone). Undo
   send opens the lesson in the app again and returns to the form, as f18.
   "Save without sending" still leaves the lesson open.

   f22: clock times follow Settings → Clock (12-hour unless 24-hour).

   f21 (stage 9, decided 17 Nov): a lesson that was already sent and is
   finished again (Edit in Sessions) says "Send again to …": it replaces the
   student's copy. Keeping the change on this device only is a small link
   below. Closing the Sent screen without choosing what comes next asks first:
   the lesson stays open in the app, and marks added to it change it.

   f18: after "Undo send" the sheet goes back to the Finish form, so the
   lesson can be changed and sent again, or sent to someone else.

   f17: the Sent screen can take the send back ("Undo send") or give the
   lesson to another student ("Send to a different student"). Both put the
   first student's map back as it was; a move adds the lesson to the other
   student's map. The next lesson that was set is left alone.

   f16: editing the next lesson shows the map with this session's new lesson
   already added (when Map is on). New lessons default to 30 minutes.

   f15: the next lesson's plan is not filled in from the map any more; a
   lesson already planned keeps its plan, otherwise "Suggest from the map".

   f14: archived students only come up in the student box when typed for.

   Replaces the five-button session footer (Save · Send · Report · Clear ·
   Save & Export) with one decision at the end of a lesson:

     footer      [ Finish session ] [ More ▴ ]
                 More: Save now · Report for a parent · Export .qrs ·
                       Start a new session · Discard this session…
     Finish  →   a sheet: student (needed to send), length — or, if the timer
                 never ran, how long it was — session name, what was heard,
                 a note for the student. Send · Save without sending · Copy report
     Sent    →   what happened (sent / queued offline / saved), then the next
                 move: Start the next student · New session for <name> ·
                 Copy report · Review

   Nothing about saving or sending is new: the sheet writes into the existing
   session form, calls saveSession(), and sends through TehfizSync. Closing the
   sheet with ✕ puts everything back as it was, timer included.

   Self-contained: namespace window.TehfizFinish, DOM in #tfsRoot and the
   footer's #tfsMoreBtn, CSS prefixed .tfs-. It calls, and nothing else:
     TehfizSync.{isSignedIn,isActive,who,roster,currentStudent,pickStudent,
                 createStudent,sendSession,sendState,billing,unsend,moveSession}
     app: saveSession, finalizeSegments, autoSessionName, buildSessionObj,
          buildTextReport, exportCurrentQRS, openShare, clearResume,
          resetCurrent, getSessions, reviewSessionObject, startTimerTicking,
          toggleTimer, setTimerDisplay, formatDate, sessionInstant, showToast,
          and the state it reads: timerSec, timerRunning, mistakes, segments,
          _currentSessionId
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TEHFIZ_FINISH_VERSION = 'f29';

let open_ = false, view = 'form', moreOpen = false;
let st = null;   // the sheet's working state, see begin()

const $ = (id) => document.getElementById(id);
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function sync() { return window.TehfizSync || null; }
function compact() { return document.body.classList.contains('compact-ui'); }
function toast(m) { if (typeof showToast === 'function') showToast(m); }
function minsText(sec) {
  const m = Math.round((sec || 0) / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
}

/* ── CSS ────────────────────────────────────────────────────────────────── */
function injectCss() {
  if ($('tfsCss')) return;
  const el = document.createElement('style');
  el.id = 'tfsCss';
  el.textContent = `
.tfs-wrap{position:fixed;inset:0;z-index:1150;display:flex;align-items:center;justify-content:center;padding:16px;
  font-family:var(--ui-font);color:var(--ink);}
.tfs-scrim{position:absolute;inset:0;background:rgba(23,25,28,.5);}
.tfs-sheet{position:relative;width:100%;max-width:600px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;
  background:var(--parchment);border:1px solid var(--border2);border-radius:14px;overflow:hidden;
  box-shadow:0 18px 48px rgba(23,25,28,.3);}
body.compact-ui .tfs-wrap{padding:0;align-items:flex-end;}
body.compact-ui .tfs-sheet{max-width:none;max-height:94vh;border-radius:16px 16px 0 0;border:none;}
.tfs-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;background:var(--surface,#fff);
  border-bottom:1px solid var(--border);}
body.compact-ui .tfs-head{background:var(--parchment);border-bottom:none;padding:6px 16px 6px;}
.tfs-head h2{margin:0;font-size:19px;font-weight:600;}
.tfs-head.tfs-head-plain{background:transparent;border-bottom:none;padding:10px 12px 0;}
.tfs-grab{display:none;width:40px;height:4px;border-radius:999px;background:var(--parchment3);margin:8px auto 0;}
body.compact-ui .tfs-grab{display:block;}
.tfs-x{width:40px;height:40px;flex:none;border:1px solid var(--border2);border-radius:8px;background:var(--surface,#fff);color:var(--ink);
  cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}
.tfs-x:hover{background:var(--parchment2);}
.tfs-body{flex:1 1 auto;overflow:auto;padding:16px 18px;display:flex;flex-direction:column;gap:16px;}
body.compact-ui .tfs-body{padding:4px 16px 14px;gap:14px;}
.tfs-l{font-size:12px;font-weight:500;letter-spacing:.05em;color:var(--ink3);text-transform:uppercase;display:block;margin-bottom:6px;}
.tfs-boxh{display:flex;align-items:center;justify-content:space-between;gap:10px;}
.tfs-chk{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--ink2);margin-top:6px;}
.tfs-nxrow{display:flex;gap:8px;}
.tfs-nxrow .tfs-in{flex:1;min-width:0;}
.tfs-nxl{display:flex;align-items:center;gap:10px;}
.tfs-nxl label{width:84px;flex:none;font-size:13px;color:var(--ink2);}
.tfs-nxl .tfs-in{flex:1;min-width:0;height:40px;}
.tfs-l b{color:var(--red);font-weight:500;text-transform:none;letter-spacing:0;}
.tfs-in{width:100%;box-sizing:border-box;height:46px;padding:0 12px;border:1px solid var(--border2);border-radius:8px;
  background:var(--surface,#fff);color:var(--ink);font:400 16px var(--ui-font);}
.tfs-in:focus,.tfs-ta:focus{outline:2px solid var(--gold);outline-offset:0;border-color:transparent;}
.tfs-ta{width:100%;box-sizing:border-box;min-height:64px;padding:10px 12px;border:1px solid var(--border2);border-radius:8px;
  background:var(--surface,#fff);color:var(--ink);font:400 15px var(--ui-font);resize:vertical;}
.tfs-stu{position:relative;}
.tfs-bound{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;padding:0 6px 0 12px;
  border:1px solid var(--border);border-radius:10px;background:var(--surface,#fff);font-size:15px;}
.tfs-bound b{font-weight:600;}
/* f9: the summary card and its foldable lines */
.tfs-card{background:var(--surface,#fff);border:1px solid var(--border);border-radius:12px;overflow:hidden;}
/* The body is a flex column that scrolls: its children must not shrink, or
   the card is squashed and clipped instead of the body scrolling. */
.tfs-body > *{flex-shrink:0;}
.tfs-sum{padding:11px 14px;display:flex;flex-direction:column;gap:5px;}
.tfs-title{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;}
.tfs-title span{font-size:16px;font-weight:600;}
.tfs-title-in{height:40px;font-weight:600;}
.tfs-inl{background:none;border:none;padding:0;font:400 13px var(--ui-font);color:var(--ink2);text-decoration:underline;cursor:pointer;}
.tfs-rows{display:flex;flex-direction:column;}
.tfs-r{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:8px 14px;
  border-top:1px solid var(--border);cursor:pointer;color:var(--ink);font-family:var(--ui-font);}
.tfs-r:hover{background:var(--parchment2);}
.tfs-r:focus-visible{outline:2px solid var(--gold);outline-offset:-2px;}
.tfs-rk{width:84px;flex:none;font-size:13px;color:var(--ink3);}
.tfs-rv{flex:1;min-width:0;font-size:14px;}
.tfs-rv small{display:block;font-size:12px;color:var(--ink3);margin-top:1px;}
.tfs-chev{flex:none;color:var(--ink3);font-size:18px;line-height:1;transition:transform .15s;}
.tfs-r.open .tfs-chev{transform:rotate(90deg);}
.tfs-exp{padding:4px 14px 14px;display:flex;flex-direction:column;gap:9px;}
.tfs-sw{appearance:none;-webkit-appearance:none;flex:none;width:40px;height:24px;border-radius:999px;background:var(--parchment3);position:relative;cursor:pointer;margin:0;transition:background .15s;}
.tfs-sw::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s;}
.tfs-sw:checked{background:var(--green,#3e9b2f);}
.tfs-sw:checked::after{left:19px;}
.tfs-sw:focus-visible{outline:2px solid var(--gold);outline-offset:2px;}
.tfs-dur{background:var(--amber-bg,#fff3cd);border:1px solid var(--lvl1-yellow,#c9a227);border-radius:10px;padding:8px 12px;display:flex;flex-direction:column;gap:4px;}
.tfs-dur .tfs-dim{color:var(--amber,#5c3a00);}
.tfs-durl{font-size:14px;font-weight:600;color:var(--amber,#5c3a00);margin-right:2px;}
.tfs-dur .tfs-min{width:64px;height:40px;font-size:16px;}
.tfs-dur .tfs-chip{height:36px;padding:0 12px;}
.tfs-chip.on,.tfs-chip.on:hover{background:var(--ink);color:var(--parchment);border-color:var(--ink);}
.tfs-durfoot{gap:12px;}
.tfs-durfoot .tfs-chk{font-size:13px;}
.tfs-their{font-size:13px;color:var(--ink2);}
.tfs-plan{display:flex;flex-direction:column;gap:4px;}
.tfs-their:empty{display:none;}
.tfs-h{font-size:16px;font-weight:600;color:var(--ink);}
.tfs-title .tfs-dim{font-weight:400;font-size:13px;}
.tfs-title .tfs-inl{margin-left:auto;}
.tfs-named{font-size:14px;font-weight:600;}
.tfs-who{font-size:14px;color:var(--ink2);margin-top:2px;}
.tfs-r-plain,.tfs-r-plain:hover{cursor:default;background:none;}
.tfs-next{padding:11px 14px 14px;display:flex;flex-direction:column;gap:12px;overflow:visible;}
.tfs-k{display:flex;gap:12px;}
.tfs-k>.tfs-rk{padding-top:1px;}
.tfs-k>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;}
.tfs-next small{display:block;font-size:12px;color:var(--ink3);margin-top:1px;}
.tfs-item{align-items:center;}
.tfs-del{flex:none;width:36px;height:36px;margin:-6px -8px -6px 0;border:none;border-radius:8px;background:none;color:var(--ink3);font:400 20px/1 var(--ui-font);cursor:pointer;}
.tfs-del:hover{background:var(--parchment2);color:var(--ink);}
.tfs-del:focus-visible{outline:2px solid var(--gold);outline-offset:-2px;}
.tfs-next .tfs-chip{height:auto;min-height:38px;}
.tfs-mini{height:auto;min-height:34px;padding:4px 12px;font-size:13px;text-align:left;}
.tfs-links{display:flex;justify-content:center;gap:18px;flex-wrap:wrap;}
.tfs-links .tfs-link{min-height:36px;padding:4px;}
.tfs-notice{font-size:13px;color:var(--ink);background:var(--parchment2);border:1px solid var(--border2);border-radius:10px;padding:10px 12px;margin-bottom:12px;}
.tfs-fix{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--border2);border-radius:10px;font-size:13px;color:var(--ink2);}
.tfs-fix label{font-weight:600;color:var(--ink);}
.tfs-fixsel{font:400 15px var(--ui-font);min-height:44px;padding:6px 10px;border:1px solid var(--border2);border-radius:8px;background:var(--parchment);color:var(--ink);width:100%;}
.tfs-bound > span:first-child{margin-right:auto;}
.tfs-code{font:400 12px 'IBM Plex Mono',monospace;background:var(--gold-pale);color:var(--ink2);padding:2px 7px;border-radius:4px;}
.tfs-change{height:36px;padding:0 10px;border:none;background:transparent;color:var(--ink2);font:500 13px var(--ui-font);
  cursor:pointer;border-radius:6px;text-decoration:underline;}
.tfs-ac{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:5;background:var(--surface,#fff);border:1px solid var(--border2);
  border-radius:8px;box-shadow:0 10px 24px rgba(23,25,28,.14);padding:4px;max-height:240px;overflow:auto;}
.tfs-ac button{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;width:100%;
  min-height:42px;padding:0 12px;border-radius:6px;font-size:15px;cursor:pointer;color:var(--ink);}
.tfs-ac button:hover,.tfs-ac button.hi{background:var(--gold-pale);}
.tfs-ac .tfs-ac-new{color:var(--ink2);font-size:14px;}
.tfs-ac-empty{padding:10px 12px;font-size:13px;color:var(--ink3);}
.tfs-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.tfs-min{width:84px;flex:none;font:500 18px 'IBM Plex Mono',monospace;}
.tfs-dim{font-size:13px;color:var(--ink3);}
.tfs-warn{background:var(--amber-bg,#fff3cd);border:1px solid var(--lvl1-yellow,#c9a227);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;}
.tfs-warn-t{font-size:15px;font-weight:600;color:var(--amber,#5c3a00);}
.tfs-warn .tfs-dim{color:var(--amber,#5c3a00);}
.tfs-chip{height:40px;padding:0 14px;border:1px solid var(--border2);border-radius:999px;background:var(--surface,#fff);color:var(--ink);
  font:500 14px var(--ui-font);cursor:pointer;}
.tfs-chip:hover{background:var(--parchment2);}
.tfs-chk{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink2);cursor:pointer;}
.tfs-chk input{width:18px;height:18px;accent-color:var(--gold);}
.tfs-box{background:var(--surface,#fff);border:1px solid var(--border);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;}
.tfs-seg{display:flex;justify-content:space-between;gap:10px;font-size:14px;}
.tfs-seg b{font-weight:600;}
.tfs-seg .tfs-v{font:400 13px 'IBM Plex Mono',monospace;color:var(--ink3);white-space:nowrap;}
.tfs-mk{font-size:13px;color:var(--ink2);}
.tfs-date{display:flex;justify-content:space-between;align-items:center;font-size:14px;color:var(--ink2);}
.tfs-foot{padding:14px 18px 18px;border-top:1px solid var(--border);background:var(--surface,#fff);display:flex;flex-direction:column;gap:10px;}
body.compact-ui .tfs-foot{padding:12px 16px;padding-bottom:max(16px, env(safe-area-inset-bottom));}
.tfs-pri{height:52px;border:none;border-radius:10px;background:var(--gold);color:var(--on-gold);font:600 16px var(--ui-font);cursor:pointer;}
.tfs-pri:disabled{background:var(--parchment3);color:var(--ink2);cursor:default;}
.tfs-sec2{display:flex;gap:10px;}
.tfs-again{font-size:12.5px;color:var(--ink2);text-align:center;margin-top:-2px;}
.tfs-sec{flex:1 1 0;min-height:44px;border:1px solid var(--border2);border-radius:8px;background:var(--surface,#fff);color:var(--ink);
  font:500 14px var(--ui-font);cursor:pointer;padding:0 8px;}
.tfs-sec.strong{border-color:var(--ink);}
.tfs-sec:hover{background:var(--parchment2);}
.tfs-err{font-size:13px;color:var(--red);}
.tfs-done-h{display:flex;align-items:center;gap:14px;}
.tfs-ok{width:48px;height:48px;flex:none;border-radius:50%;background:var(--green-bg);color:var(--green);display:flex;
  align-items:center;justify-content:center;}
.tfs-ok.q{background:var(--amber-bg,#fff3cd);color:var(--amber,#8a5a00);}
.tfs-done-h h2{margin:0;font-size:20px;}
.tfs-done-h p{margin:2px 0 0;font-size:14px;color:var(--ink2);}
.tfs-grid{background:var(--parchment2);border-radius:10px;padding:12px 14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}
.tfs-grid span{display:block;font-size:12px;color:var(--ink3);}
.tfs-grid b{font-size:15px;font-weight:500;}
.tfs-retry{display:flex;margin:12px 0 2px;}
.tfs-retry .tfs-sec{flex:0 1 auto;padding:0 18px;}
.tfs-link{align-self:center;background:none;border:none;color:var(--ink);text-decoration:underline;font:400 14px var(--ui-font);
  cursor:pointer;padding:8px;min-height:40px;}
/* Footer: Finish · More */
.tracker-footer.tfs-footer{flex-wrap:nowrap;gap:8px;padding:10px 12px;}
.tfs-footer .tfs-finish{flex:1 1 auto;height:48px;border:none;border-radius:8px;background:var(--gold);color:var(--on-gold);
  font:600 15px var(--ui-font);cursor:pointer;}
.tfs-footer .tfs-finish:hover{filter:brightness(1.12);}
.tfs-footer .tfs-morebtn{flex:none;width:84px;height:48px;border:1px solid var(--ink);border-radius:8px;background:var(--gold-pale);
  color:var(--ink);font:500 14px var(--ui-font);cursor:pointer;}
.tfs-footer .tfs-state{display:block;font:400 12px var(--ui-font);opacity:.8;}
.tfs-more{position:fixed;z-index:1140;width:260px;background:var(--surface,#fff);border:1px solid var(--border2);border-radius:10px;
  box-shadow:0 12px 30px rgba(23,25,28,.2);padding:6px;display:flex;flex-direction:column;font-family:var(--ui-font);}
.tfs-more button{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 12px;font-size:14px;border-radius:6px;color:var(--ink);
  display:flex;flex-direction:column;gap:2px;min-height:44px;justify-content:center;}
.tfs-more button:hover,.tfs-more button:focus-visible{background:var(--parchment2);}
.tfs-more small{font-size:12px;color:var(--ink3);}
.tfs-more .danger{color:var(--red);}
.tfs-more hr{border:none;height:1px;background:var(--border);margin:4px 6px;}
.tfs-confirm{display:flex;flex-direction:column;gap:8px;padding:8px 10px;font-size:13px;color:var(--ink2);}
.tfs-confirm .row{display:flex;gap:6px;}
.tfs-confirm .row button{flex:1;justify-content:center;align-items:center;text-align:center;border:1px solid var(--border2);}
.tfs-confirm .row .danger{border-color:var(--red);}
`;
  document.head.appendChild(el);
}

/* ── state ──────────────────────────────────────────────────────────────── */
function bound() { return sync() && sync().currentStudent ? sync().currentStudent() : null; }
function canSync() { return !!(sync() && sync().isSignedIn && sync().isSignedIn()); }
function canCreate() { return canSync() && (!sync().isActive || sync().isActive()); }
function rosterList() { return sync() && sync().roster ? sync().roster() : []; }

function begin() {
  const nameEl = $('sessionName'), remEl = $('sessionRemarks');
  if (typeof syncTimer === 'function') syncTimer();   // f25: the clock as of this moment
  st = {
    wasRunning: !!timerRunning,
    timerBefore: timerSec,
    /* Under a minute counts as untimed: the timer auto-starts on the first
       mistake, so a few seconds on the clock usually means it was started by
       that and paused, not that the lesson took seconds. */
    untimed: timerSec < 60,
    ranSome: timerSec > 0 && timerSec < 60,
    minutes: timerSec >= 60 ? Math.max(1, Math.round(timerSec / 60)) : guessMinutes(),
    leaveUntimed: false,
    name: nameEl ? nameEl.value : '',
    autoName: (typeof autoSessionName === 'function' ? autoSessionName(segments) : '') || '',
    note: remEl ? remEl.value : '',
    query: bound() ? '' : String(($('studentName') || {}).value || '').trim(), acOpen: false, acHi: 0, picking: !bound(),
    typedName: ($('studentName') || {}).value || '',
    error: '', busy: false, failed: false, retrying: false,
    result: null, report: '', sessId: null, studentAfter: null,
    /* f6: the teacher's own grade (grades.js), the next lesson and the map
       update (profile.js). `next` is filled on first render, once the
       student's plan is known. */
    grades: {}, next: null, mapOn: true,
    /* f9: which lines of the summary card are open, and the name being edited. */
    open: {}, renaming: false,
    /* f21: this lesson was sent before (opened again with Edit), and the
       question asked when the Sent screen is closed without a next step. */
    wasSent: (() => { try { return _currentSessionId != null && !!sync() && !!sync().sendState && sync().sendState(_currentSessionId) === 'sent'; } catch (e) { return false; } })(),
  };
  if (timerRunning) toggleTimer();     // the lesson is over; Resume comes back on ✕
}

/* First mistake to last, as a starting figure for a lesson whose timer never
   ran. Needs two timestamped mistakes; anything less is no evidence at all. */
function guessMinutes() {
  const ts = (mistakes || []).map((m) => Date.parse(m.isoTime)).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (ts.length < 2) return null;
  const min = Math.round((ts[ts.length - 1] - ts[0]) / 60000);
  return min >= 1 ? min : null;
}
function guessText() {
  const ts = (mistakes || []).map((m) => Date.parse(m.isoTime)).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (ts.length < 2) return '';
  const f = (n) => new Date(n).toLocaleTimeString(undefined, (typeof tehfizTimeOpts === 'function' ? tehfizTimeOpts() : { hour: '2-digit', minute: '2-digit' }));
  return f(ts[0]) + ' → ' + f(ts[ts.length - 1]);
}

function effectiveSec() {
  if (!st.untimed) {
    // Unchanged minutes keep the timer's exact seconds; only an edit rounds.
    if (st.minutes === Math.max(1, Math.round(st.timerBefore / 60))) return st.timerBefore;
    return (st.minutes || 0) * 60;
  }
  if (st.leaveUntimed || !st.minutes) return 0;
  return st.minutes * 60;
}

/* "bills as 45 min" — only when the rounding actually changes the figure. */
function billingNote() {
  const b = bound(), bill = sync() && sync().billing;
  const sec = effectiveSec();
  if (!b || !bill || !sec) return '';
  // f20: the rounding rule. Rounded on the period's total, one lesson has no billed time of its own.
  const rule = bill.rule(bill.rate(b.id));
  if (rule.step <= 1 || rule.mode === 'total') return '';
  const billed = bill.billedSec(sec, rule.step, rule.after);
  if (billed === sec) return '';
  return 'Bills as ' + minsText(billed) + ' · ' + (rule.after
    ? bill.stepText(rule.step) + ' steps, the next from ' + rule.after + ' min over'
    : 'rounded up to ' + bill.stepText(rule.step));
}

/* ── render ─────────────────────────────────────────────────────────────── */
const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* f9: the sheet is short by default. One summary card carries everything:
   the session's name and what was heard, then one line each for Duration,
   Strength, Next lesson, Map and Note, every one already filled in. Tapping a
   line opens it to change it. Nothing is hidden, only folded; values carry
   on whether a line is open or not. */
function studentField() {
  const b = bound();
  if (!canSync()) {
    return '<div><label class="tfs-l" for="tfsName">Student</label>' +
      '<input class="tfs-in" id="tfsName" value="' + esc(st.typedName) + '" placeholder="Student name" autocomplete="off">' +
      '<div class="tfs-dim" style="margin-top:6px;">Sign in to send sessions to students. This one will be saved on this device.</div></div>';
  }
  if (b && !st.picking) {
    return '';   // f29: in the header
  }
  return '<div class="tfs-stu"><label class="tfs-l" for="tfsStu">Student <b>· needed to send</b></label>' +
    '<input class="tfs-in" id="tfsStu" value="' + esc(st.query) + '" placeholder="Type a name or code" autocomplete="off" ' +
      'role="combobox" aria-expanded="' + st.acOpen + '" aria-controls="tfsAc">' +
    (st.acOpen ? acHtml() : '') + '</div>' +
    // f26: the name already typed in the session panel, one tap from a code.
    (!st.acOpen && st.query.trim() && canCreate()
      ? '<button class="tfs-sec" type="button" data-tfs="create" style="margin-top:8px;">＋ Create a code for “' + esc(st.query.trim()) + '”</button>' : '') +
    (canCreate() ? '' : '<div class="tfs-dim" style="margin-top:6px;">Your account is waiting for approval. This session will be saved on this device, and you can send it later.</div>');
}
function acMatches() {
  const q = st.query.trim().toLowerCase();
  // f14: archived students only come up when typed for.
  const list = rosterList().filter((s) => !s.archived || q);
  const hit = (s) => !q || (s.name || '').toLowerCase().includes(q) || (s.code || '').toLowerCase().includes(q);
  return list.filter(hit).sort((a, b) => (a.name || '~').localeCompare(b.name || '~')).slice(0, 30);
}
function acHtml() {
  const hits = acMatches();
  const q = st.query.trim();
  return '<div class="tfs-ac" id="tfsAc" role="listbox">' +
    (hits.length ? hits.map((s, i) => '<button type="button" role="option" class="' + (i === st.acHi ? 'hi' : '') +
      '" data-tfs="pick" data-id="' + esc(s.id) + '">' + esc(s.name || 'Unnamed') +
      ' <span class="tfs-code">' + esc(s.code) + '</span></button>').join('')
      : '<div class="tfs-ac-empty">No student matches “' + esc(q) + '”</div>') +
    (canCreate() ? '<button type="button" class="tfs-ac-new" data-tfs="create">+ Create a code' + (q ? ' for “' + esc(q) + '”' : '') + '</button>' : '') +
  '</div>';
}

/* The timer never ran: the one question that has to be answered, on one line.
   A timed lesson shows its length as a line in the card instead. */
function durationAsk() {
  if (!st.untimed) return '';
  const g = guessText();
  return '<div class="tfs-dur">' +
    '<div class="tfs-row"><label class="tfs-durl" for="tfsMin">Duration</label>' +
      '<input class="tfs-in tfs-min" id="tfsMin" inputmode="numeric" aria-label="Minutes" placeholder="min" value="' +
        esc(st.minutes == null ? '' : st.minutes) + '"' + (st.leaveUntimed ? ' disabled' : '') + '>' +
      [30, 45, 60].map((n) => '<button class="tfs-chip' + (st.minutes === n && !st.leaveUntimed ? ' on' : '') + '" type="button" data-tfs="mins" data-n="' + n + '"' +
        (st.leaveUntimed ? ' disabled' : '') + '>' + n + '</button>').join('') +
      '</div>' +
    '<div class="tfs-row tfs-durfoot"><label class="tfs-chk"><input type="checkbox" id="tfsUntimed"' + (st.leaveUntimed ? ' checked' : '') + '>Untimed</label>' +
    '<span class="tfs-dim">' + (st.leaveUntimed ? 'Counts as no time on invoices.'
      : (st.ranSome ? 'The timer ran under a minute.' : 'The timer never ran.') +
        (g && st.minutes != null ? ' Prefilled from your first mistake to your last (' + esc(g) + ').' : '')) + '</span></div>' +
  '</div>';
}

/* One foldable line of the summary card. `body` is a function, only called
   when the line is open. */
function line(k, label, val, sub, body) {
  const o = !!st.open[k];
  return '<button type="button" class="tfs-r' + (o ? ' open' : '') + '" data-tfs="fold" data-k="' + k + '" aria-expanded="' + o + '">' +
      '<span class="tfs-rk">' + label + '</span>' +
      '<span class="tfs-rv">' + val + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '<span class="tfs-chev" aria-hidden="true">›</span></button>' +
    (o ? '<div class="tfs-exp">' + body() + '</div>' : '');
}

function durationLine() {
  if (st.untimed) return '';
  const note = billingNote();
  return line('dur', 'Duration', esc(st.minutes) + ' min', esc(note), () =>
    '<div class="tfs-row"><input class="tfs-in tfs-min" id="tfsMin" inputmode="numeric" aria-label="Minutes" value="' + esc(st.minutes) + '">' +
      '<span>min</span></div>' +
    '<div class="tfs-dim" id="tfsBill">' + esc(note) + '</div>');
}

/* ── f6: your grade, the next lesson, the map ───────────────────────────── */
function liveSess() {
  return { segments: segments || [], mistakes: mistakes || [], teacherGrade: (typeof _sessionTeacherGrade !== 'undefined' ? _sessionTeacherGrade : null),
           focus: (typeof _currentFocus !== 'undefined' ? _currentFocus : null) };
}
function gradeOf(p) { return Object.prototype.hasOwnProperty.call(st.grades, p.key) ? st.grades[p.key] : p.grade; }
function strengthLine() {
  if (!window.TehfizGrades) return '';
  window.TehfizGrades.injectCss();
  st.gradeParts = window.TehfizGrades.parts(liveSess());
  if (!st.gradeParts.length) return '';
  const whole = st.gradeParts.find((p) => p.key === 'both' || p.key === 'session') || st.gradeParts[0];
  const g = gradeOf(whole);
  const graded = st.gradeParts.some((p) => gradeOf(p));
  let val;
  if (g) {
    const pct = teacherSetPct(g), bk = teacherSetBand(g);
    const band = bk ? STRENGTH_MODEL.bands.find((b) => b.key === bk) : strengthBand(pct);
    val = (pct != null ? pct + '% · ' : '') + esc(band.label);
  } else if (whole.computed != null) {
    val = whole.computed + '% · ' + esc(strengthBand(whole.computed).label);
  } else val = '<span class="tfs-dim">Not enough recited to compute</span>';
  const sub = graded ? 'Your grade' + (whole.computed != null ? ' · computed ' + whole.computed + '%' : '')
    : '';
  return line('grade', 'Strength', val, sub, () =>
    window.TehfizGrades.rowsHtml(st.gradeParts, st.grades) +
    '<div class="tfs-dim">' + (graded ? '' : 'Computed from the mistakes. Tap to give your own. ') + 'A %, a band or both. Each is kept as you gave it, beside the computed score.</div>');
}
function recitedRanges() {
  return (segments || []).filter((sg) => sg.mode !== 'spot').map((sg) => segOrdered(sg))
    .filter((o) => keyValid(o.startKey) && keyValid(o.endKey)).map((o) => [o.startKey, o.endKey]);
}
/* Fills st.next from the student's schedule and map the first time, and
   returns the map preview (or null) for the Map line.
   f12: st.next = {on, fromTimetable, noPlan, at, len, plan, note, replaces}.
   The plan is the lesson already planned for that time if there is one,
   else what the map suggests. */
function T() { return window.TehfizTime || null; }
/* f27: how much of each part of the assignment this session heard.
   heard: 'all' | 'some' | 'none'; rest: what is left of a part heard in part. */
function partsOf(plan) {
  const got = { recite: new Set(), spot: new Set() }, types = new Set();
  (segments || []).map((sg) => segOrdered(sg)).forEach((o) => {
    if (!keyValid(o.startKey)) return;
    types.add((o.mode === 'spot' ? 'spot' : 'recite') + (o.type || ''));
    if (!keyValid(o.endKey)) return;
    const a = keyAbs(o.startKey), b = keyAbs(o.endKey), s = got[o.mode === 'spot' ? 'spot' : 'recite'];
    for (let v = Math.min(a, b); v <= Math.max(a, b); v++) s.add(v);
  });
  return (plan || []).map((p) => {
    const m = p.mode === 'spot' ? 'spot' : 'recite';
    if (!p.start || !p.end) { const all = types.has(m + p.type); return { p, heard: all ? 'all' : 'none', state: all ? 'done' : 'keep' }; }
    const a = keyAbs(p.start), b = keyAbs(p.end), left = [];
    for (let v = a; v <= b; v++) if (!got[m].has(v)) left.push(v);
    if (!left.length) return { p, heard: 'all', state: 'done' };
    // A spot test asks from places in the range, so any of it is the test done.
    if (left.length === b - a + 1) return { p, heard: 'none', state: 'keep' };
    if (m === 'spot') return { p, heard: 'all', state: 'done' };
    const k = (n) => { const v = verseFromAbs(n); return v.surah + ':' + v.ayah; }, s = k(left[0]), e = k(left[left.length - 1]);
    return { p, heard: 'some', state: 'keep', rest: { type: p.type, mode: 'recite', start: s, end: e, label: describeRange(s, e) } };
  });
}
function keptOf(n) { return n.parts.filter((x) => x.state !== 'done').map((x) => (x.state === 'keep' && x.rest ? x.rest : x.p)); }
function rebuildNext(n) { n.plan = keptOf(n).concat(n.extra); }
const segKey = (p) => [p.type, p.mode === 'spot' ? 'spot' : 'recite', p.start || '', p.end || '', p.start ? '' : p.text || ''].join('|');
/* The plan as the editor left it, back into parts kept and parts added. */
function fromEditor(n, plan) {
  const left = plan.slice(), take = (p) => { const i = left.findIndex((x) => segKey(x) === segKey(p)); if (i < 0) return false; left.splice(i, 1); return true; };
  n.parts.forEach((x) => {
    if (x.rest && take(x.rest)) x.state = 'keep';
    else if (take(x.p)) x.state = x.heard === 'none' ? 'keep' : 'repeat';
    else x.state = 'done';
  });
  n.extra = left; n.plan = plan;
}
const partText = (p) => '<b>' + esc(p.mode === 'spot' ? 'Spot test' : stageName(p.type)) + '</b> · ' + esc(p.label || p.text || (p.start ? describeRange(p.start, p.end) : ''));
/* f29: everything the student will prepare, in one list, each with a ×. */
function nextRows(n) {
  const row = (p, tag, set) => '<div class="tfs-seg tfs-item"><span>' + partText(p) + (tag ? '<small>' + tag + '</small>' : '') + '</span>' +
    '<button type="button" class="tfs-del" ' + set + ' aria-label="Take off ' + esc(p.label || p.text || p.start || '') + '">×</button></div>';
  return n.parts.map((x, i) => x.state === 'done' ? '' : row(x.state === 'keep' && x.rest ? x.rest : x.p,
      x.state === 'repeat' ? 'Repeat' : x.rest ? 'Left from today' : 'Not heard today', 'data-tfs="nxpart" data-i="' + i + '" data-s="done"')).join('') +
    n.extra.map((p, i) => row(p, '', 'data-tfs="nxdrop" data-i="' + i + '"')).join('');
}
/* What can come back from today: heard parts to repeat, others taken off. */
function backRows(n) {
  const rep = [], put = [];
  n.parts.forEach((x, i) => {
    const b = (p, to) => '<button type="button" id="tfsNx' + i + to + '" class="tfs-chip tfs-mini" data-tfs="nxpart" data-i="' + i + '" data-s="' + to + '">' + partText(p) + '</button>';
    if (x.state === 'done' && x.heard !== 'all') put.push(b(x.rest || x.p, 'keep'));
    if (x.state === 'done' && x.heard === 'all' || x.state === 'keep' && x.rest) rep.push(b(x.p, 'repeat'));
  });
  const r = (t, l) => l.length ? '<div class="tfs-row"><span class="tfs-dim">' + t + '</span>' + l.join('') + '</div>' : '';
  return r('Put back', put) + r('Repeat from today', rep);
}
function suggestFor(P, id, pages) {
  const sug = P.suggestNext(id, pages);
  let planned = null, occ = null, planAt = 0;
  if (T() && P.ttOf) {
    const tt = P.ttOf(id); tt.next_lesson = null;
    occ = T().occurrences(tt, Date.now() + 60000, Date.now() + 15 * 86400000)[0] || null;
    // f27: the earliest lesson planned ahead, its date passed or not, once
    // nothing is left of the assignment.
    const w = P.waiting ? P.waiting(id, _currentSessionId) : null;
    if (w) { planned = w.plan.map((x) => ({ ...x })); planAt = Date.parse(w.at); occ = occ || w; if (occ.at !== planAt) occ = { ...occ, note: w.note || '' }; }
  }
  // f15: a lesson already planned keeps its plan; otherwise the plan starts
  // empty — the map's suggestion is one tap (Suggest), not filled in for you.
  return { at: sug.at ? +sug.at : null, len: sug.len || 0, fromTimetable: sug.fromTimetable,
           plan: planned || [], note: (planned && occ && occ.note) || '', planAt };
}
function planState() {
  const P = window.TehfizProfile, b = bound();
  if (!P || !b || !canSync()) return null;
  P.planFor(b.id, () => { if (open_ && st && view === 'form') { readForm(); render(); } });
  const pv = P.previewLesson(b.id, recitedRanges());
  const plan = P.planFor(b.id);
  const pages = pv ? pv.pages : (plan && plan.map ? plan.map.pages : null);
  if (!st.next || st.next.sid !== b.id) {   // f27: another student chosen starts over
    const s = suggestFor(P, b.id, pages);
    const w = P.workOf ? P.workOf(b.id) : null, parts = partsOf(w && w.plan), kept = parts.some((x) => x.state !== 'done');
    st.next = { sid: b.id, on: !st.wasSent, fromTimetable: s.fromTimetable, noPlan: !plan, at: s.at || 0, len: s.len || 30, replaces: null,
      parts, extra: kept ? [] : s.plan, planAt: kept ? 0 : s.planAt, plan: [], note: kept ? (w.note || '') : s.note };
    rebuildNext(st.next);
  } else if (st.next.noPlan && plan) {
    // The plan arrived after the form opened: fill whatever is still empty.
    const s = suggestFor(P, b.id, pages);
    st.next.noPlan = false;
    const w = P.workOf ? P.workOf(b.id) : null;
    if (!st.next.parts.length && w) st.next.parts = partsOf(w.plan);
    if (!keptOf(st.next).length && !st.next.extra.length) { st.next.extra = s.plan; st.next.planAt = s.planAt; if (!st.next.note) st.next.note = s.note; }
    else if (w && !st.next.note) st.next.note = w.note || '';
    rebuildNext(st.next);
    if (!st.next.at && s.at) { st.next.fromTimetable = true; st.next.at = s.at; st.next.len = s.len || 30; }
  }
  return { pv };
}
function nextWhen(n) {
  if (!n.at) return '';
  return T() ? T().whenText(n.at) : new Date(n.at).toLocaleString();
}
function stageName(id) { return typeof sessionTypeLabel === 'function' ? sessionTypeLabel(id) : id; }
function nextCard(ps) {
  if (!ps) return '';
  const n = st.next, b = bound();
  const head = '<div class="tfs-title"><span class="tfs-h">Next lesson</span>';
  if (!n.on) return '<section class="tfs-card tfs-next" aria-label="Next lesson">' + head + '</div><div class="tfs-row"><span class="tfs-dim">Left as it is</span>' +
    '<button type="button" class="tfs-inl" data-tfs="nxon">Change it</button></div></section>';
  const P = window.TehfizProfile, their = n.at && P && P.theirLine ? P.theirLine(b.id, n.at) : '';
  const k = (l, body) => '<div class="tfs-k"><span class="tfs-rk">' + l + '</span><div>' + body + '</div></div>';
  return '<section class="tfs-card tfs-next" aria-label="Next lesson">' + head +
      (st.wasSent ? '<button type="button" class="tfs-inl" data-tfs="nxoff">Leave it as it was</button>' : '') + '</div>' +
    k('Day', '<div class="tfs-seg"><span>' + (n.at ? esc(nextWhen(n)) : 'No day set yet') + (their ? '<small>' + esc(their) + '</small>' : '') + '</span>' +
      '<button type="button" class="tfs-inl" data-tfs="nxchange">' + (n.at ? 'Change' : 'Set a day') + '</button></div>') +
    k('To prepare', (nextRows(n) || '<div class="tfs-dim">Nothing yet</div>') +
      '<div class="tfs-row"><button type="button" class="tfs-chip" data-tfs="nxplan">' + (n.plan.length ? 'Add or change…' : 'Add…') + '</button>' +
        (!n.extra.length && P && P.suggestPlan ? '<button type="button" class="tfs-chip" data-tfs="nxsuggest" title="Suggest from the map">Suggest</button>' : '') + '</div>' +
      backRows(n)) +
  '</section>';
}
/* The lesson editor, for the next lesson: nothing is stored until the
   session is saved, so it hands the lesson back. */
function openNextEditor(only) {
  const b = bound();
  if (!window.TehfizLesson || !b || !st.next) return;
  const n = st.next;
  // f13: the next lesson is usually one already on the schedule; the editor
  // treats it as that lesson (moving it), not as a clash.
  let from = null;
  if (T() && window.TehfizProfile && window.TehfizProfile.ttOf) {
    const want = n.replaces ? Date.parse(n.replaces) : n.at;
    if (want) {
      const occs = T().occurrences(window.TehfizProfile.ttOf(b.id), want - 60000, want + 60000);
      from = occs.find((o) => Math.abs(o.at - want) < 60000) || null;
    }
  }
  // f16: the editor's range picker and Suggest see the map as it will be once
  // this lesson is added, not as it was before the session.
  const ps = planState(), pv = ps && ps.pv;
  window.TehfizLesson.open({ sid: b.id, mode: 'draft', only, title: (only === 'plan' ? 'What to prepare · ' : 'Next lesson · ') + (b.name || b.code), moveFrom: from,
    pages: pv && st.mapOn ? pv.pages : null,
    onClear: only === 'plan' ? null : () => { if (!st) return; st.next.at = 0; st.next.replaces = null; render(); },
    draft: { at: n.at || null, len: n.len || 30, plan: n.plan, note: n.note, replaces: n.replaces },
    onDone: (r) => {
      if (!st || !r) return;
      st.next.on = true;
      if (only !== 'time') { fromEditor(st.next, r.plan); st.next.note = r.note; }
      if (only !== 'plan') { if (r.at !== st.next.at) st.next.fromTimetable = false; Object.assign(st.next, { at: r.at, len: r.len, replaces: r.replaces || null }); }
      render();
    } });
}
function mapLine(ps) {
  const pv = ps && ps.pv;
  if (!pv || !pv.added.length) return '';
  return '<label class="tfs-r tfs-r-sw"><span class="tfs-rk">Map</span>' +
    '<span class="tfs-rv">Add ' + esc(pv.addedText) + ' as the new lesson</span>' +
    '<input type="checkbox" class="tfs-sw" id="tfsMapOn"' + (st.mapOn ? ' checked' : '') + ' aria-label="Add to the map"></label>';
}
function noteLine() {
  const b = bound(), nm = b ? (b.name || b.code) : 'the student';
  const t = st.note.trim();
  return line('note', 'Note', t ? esc(t.length > 60 ? t.slice(0, 58) + '…' : t) : '<span class="tfs-dim">Add a note for ' + esc(nm) + '</span>', '', () =>
    '<textarea class="tfs-ta" id="tfsNote" rows="2" placeholder="Shown with this session in their viewer">' + esc(st.note) + '</textarea>');
}

function heardRows() {
  const segs = (segments || []).map((sg) => segOrdered(sg)).filter((o) => keyValid(o.startKey));
  return segs.map((o) => {
    const range = keyValid(o.endKey) ? describeRange(o.startKey, o.endKey) : o.startKey.split(':').slice(0, 2).join(':') + ' → …';
    return '<div class="tfs-seg"><span><b>' + esc(sessionTypeLabel(o.type || 'unassigned')) + '</b>' +
      (o.mode === 'spot' ? ' (spot test)' : '') + ' · ' + esc(range) + '</span></div>';
  }).join('') || '<div class="tfs-dim">No range marked. The session is named from where the mistakes are.</div>';
}
function mistakeRow() {
  const ms = mistakes || [];
  let taj = 0; const lv = {};
  ms.forEach((m) => {
    const cat = (getType(m.type) || {}).category;
    if (cat === 'tajweed') { taj++; return; }
    lv[m.correction || 'c0'] = (lv[m.correction || 'c0'] || 0) + 1;
  });
  const parts = CORRECTION_TYPES.filter((c) => lv[c.id]).map((c) => lv[c.id] + ' at ' + c.shortLabel);
  if (taj) parts.push(taj + ' tajweed');
  return '<div class="tfs-r tfs-r-plain"><span class="tfs-rk">Mistakes</span><span class="tfs-rv">' +
    (!ms.length ? 'None' : parts.length === 1 ? esc(parts[0]) : ms.length + (parts.length ? ' · ' + esc(parts.join(', ')) : '')) + '</span></div>';
}
function titleHtml() {
  const nm = st.name.trim();
  return '<div class="tfs-title"><span class="tfs-h">Today</span><span class="tfs-dim">' + esc(dateText()) + '</span>' +
      (st.renaming ? '' : '<button type="button" class="tfs-inl" data-tfs="rename">' + (nm ? 'Rename' : 'Name it') + '</button>') + '</div>' +
    (st.renaming ? '<input class="tfs-in tfs-title-in" id="tfsSName" value="' + esc(st.name) + '" placeholder="' +
      esc(st.autoName || 'Named from what was recited') + '" aria-label="Session name">'
      : nm ? '<div class="tfs-named">' + esc(nm) + '</div>' : '');
}

function dateText() {
  try {
    const d = sessionInstant();
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  } catch { return ''; }
}

function sendLabel() {
  const b = bound();
  if (!canSync()) return null;
  const w = sync().who && sync().who();
  if (w && w.pending) return { text: 'Sending opens once your account is approved', disabled: true };
  if (!b) return { text: 'Send · choose a student first', disabled: true };
  return { text: st.busy ? 'Sending…'
    : st.failed ? 'Try sending again'
    : (st.wasSent ? 'Send again to ' : 'Send to ') + (b.name || b.code), disabled: st.busy };
}

function formHtml() {
  const s = sendLabel(), b = bound();
  const ps = planState();
  return '<div class="tfs-grab"></div>' +
    '<div class="tfs-head"><div><h2 id="tfsTitle">Finish session</h2>' +
      (b && canSync() && !st.picking ? '<div class="tfs-who">' + esc(b.name || b.code) + ' <button class="tfs-inl" type="button" data-tfs="change" aria-label="Change student">Change</button></div>' : '') + '</div>' +
      '<button class="tfs-x" type="button" data-tfs="close" aria-label="Back to the session">' + ICON_X + '</button></div>' +
    '<div class="tfs-body">' +
      (st.notice ? '<div class="tfs-notice" role="status">' + esc(st.notice) + '</div>' : '') +
      studentField() +
      durationAsk() +
      '<section class="tfs-card" aria-label="Today">' +
        '<div class="tfs-sum">' + titleHtml() + heardRows() + '</div>' +
        '<div class="tfs-rows">' + mistakeRow() + durationLine() + strengthLine() + mapLine(ps) + noteLine() + '</div>' +
      '</section>' +
      nextCard(ps) +
      (st.error ? '<div class="tfs-err" role="alert">' + esc(st.error) + '</div>' : '') +
    '</div>' +
    '<div class="tfs-foot">' +
      (s ? '<button class="tfs-pri" type="button" data-tfs="send"' + (s.disabled ? ' disabled' : '') + '>' + esc(s.text) + '</button>'
         : '<button class="tfs-pri" type="button" data-tfs="save">Save session</button>') +
      (s && st.wasSent ? '<div class="tfs-again">Already sent: this replaces the copy ' + esc((bound() || {}).name || 'the student') + ' sees.</div>' : '') +
      '<div class="tfs-links">' +
        (s ? '<button class="tfs-link" type="button" data-tfs="save">' + (st.wasSent ? 'Keep the change on this device only' : 'Save without sending') + '</button>' : '') +
        '<button class="tfs-link" type="button" data-tfs="copy">Copy report</button>' +
      '</div>' +
    '</div>';
}

function doneHtml() {
  const r = st.result;
  const who = st.studentAfter;
  const nm = who ? (who.name || who.code) : '';
  // f26: not joined yet, so nobody has seen it: the invitation comes next.
  const live = who && sync() && sync().student ? sync().student(who.id) : null;
  const toInvite = !!(live && !live.claimed && !live.own_account && !live.parent_account && window.TehfizLearners && window.TehfizLearners.inviteSheet);
  const head = r === 'sent' && st.wasSent && !st.movedFrom ? { t: 'Updated for ' + nm, p: 'The copy in their viewer is replaced by this one.', q: false }
    : r === 'saved' && st.wasSent ? { t: 'Saved on this device only', p: nm + ' still sees the copy sent before. Send it again from Sessions to replace it.', q: true }
    : r === 'sent' ? { t: 'Sent to ' + nm, p: (st.movedFrom ? 'Moved from ' + st.movedFrom + '. ' : '') + (toInvite ? 'It is waiting for them. They haven’t joined yet, so send them their invitation.' : 'It is in their viewer now, with every mistake on the page.'), q: false }
    : r === 'queued' ? { t: 'Not sent yet — saved on this device',
        p: 'There is no connection right now. It sends to ' + nm + ' by itself as soon as the connection is back, ' +
           'even if you close this or start the next student. Sessions shows it as Queued until then.', q: true }
    : { t: 'Saved on this device', p: nm ? 'Not sent. You can send it later from Sessions.' : 'Not sent — no student was linked.', q: true };
  const okIcon = head.q
    ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
    : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const sess = st.sessObj || {};
  const n = (sess.mistakes || []).length;
  return '<div class="tfs-grab"></div>' +
    '<div class="tfs-head tfs-head-plain"><span></span>' +
      '<button class="tfs-x" type="button" data-tfs="close-done" aria-label="Close">' + ICON_X + '</button></div>' +
    '<div class="tfs-body" style="padding-top:0;">' +
      '<div class="tfs-done-h"><div class="tfs-ok' + (head.q ? ' q' : '') + '">' + okIcon + '</div>' +
        '<div><h2 id="tfsTitle">' + esc(head.t) + '</h2><p>' + esc(head.p) + '</p></div></div>' +
      (r === 'queued'
        ? '<div class="tfs-retry"><button class="tfs-sec strong" type="button" data-tfs="retry"' +
            (st.retrying ? ' disabled' : '') + '>' + (st.retrying ? 'Trying…' : 'Try sending now') + '</button></div>'
        : '') +
      (toInvite ? '<div class="tfs-retry"><button class="tfs-sec strong" type="button" data-tfs="invite">Invite ' + esc(nm) + '</button></div>' : '') +
      '<div class="tfs-grid">' +
        '<div><span>Date</span><b>' + esc(st.doneDate || '') + '</b></div>' +
        '<div><span>Length</span><b>' + esc(st.doneSec ? minsText(st.doneSec) : 'untimed') + '</b></div>' +
        '<div><span>Mistakes</span><b>' + n + '</b></div>' +
      '</div>' +
    '</div>' +
    '<div class="tfs-foot">' +
      '<span class="tfs-l" style="margin:0;">Next</span>' +
      '<button class="tfs-pri" type="button" data-tfs="next">Start the next student</button>' +
      '<div class="tfs-sec2">' +
        (who ? '<button class="tfs-sec strong" type="button" data-tfs="again">New session for ' + esc(who.name || who.code) + '</button>' : '') +
        '<button class="tfs-sec" type="button" data-tfs="copy-done">Copy report for a parent</button>' +
      '</div>' +
      '<button class="tfs-link" type="button" data-tfs="review">Review this session</button>' +
      fixHtml(r, who) +
    '</div>';
}
/* f17: sent to the wrong student, or sent too soon. */
function fixHtml(r, who) {
  if (!who || (r !== 'sent' && r !== 'queued') || !sync().unsend) return '';
  const nm = who.name || who.code;
  const mapNote = st.mapPv && st.mapPv.before ? ' It also comes off their map.' : '';
  if (st.fix === 'undo') {
    return '<div class="tfs-fix"><span>Take it back from ' + esc(nm) + '? It stays saved on this device.' + mapNote + '</span>' +
      '<div class="tfs-sec2"><button class="tfs-sec strong" type="button" data-tfs="do-undo"' + (st.fixBusy ? ' disabled' : '') + '>' + (st.fixBusy ? 'Undoing…' : 'Undo send') + '</button>' +
      '<button class="tfs-sec" type="button" data-tfs="fix-cancel">Keep it sent</button></div></div>';
  }
  if (st.fix === 'move') {
    const others = rosterList().filter((s) => s.id !== who.id && !s.archived)
      .sort((a, b) => (a.name || '~' + a.code).localeCompare(b.name || '~' + b.code));
    if (!others.length) return '<div class="tfs-fix"><span>There is no other student to send it to yet.</span>' +
      '<div class="tfs-sec2"><button class="tfs-sec" type="button" data-tfs="fix-cancel">Back</button></div></div>';
    return '<div class="tfs-fix"><label for="tfsMoveTo">Send it to this student instead of ' + esc(nm) + '</label>' +
      '<select id="tfsMoveTo" class="tfs-fixsel">' + others.map((s) => '<option value="' + esc(s.id) + '">' + esc(s.name ? s.name + ' · ' + s.code : s.code) + '</option>').join('') + '</select>' +
      '<span>' + esc(nm) + ' stops seeing it.' + (mapNote ? ' It comes off their map and goes onto the other student’s.' : '') + ' What ' + esc(nm) + ' is to prepare goes back to how it was before you sent it. The other student’s stays as it is.</span>' +
      '<div class="tfs-sec2"><button class="tfs-sec strong" type="button" data-tfs="do-move"' + (st.fixBusy ? ' disabled' : '') + '>' + (st.fixBusy ? 'Moving…' : 'Send to them') + '</button>' +
      '<button class="tfs-sec" type="button" data-tfs="fix-cancel">Cancel</button></div></div>';
  }
  return '<div class="tfs-links"><button class="tfs-link" type="button" data-tfs="fix-undo">Undo send</button>' +
    '<button class="tfs-link" type="button" data-tfs="fix-move">Send to a different student…</button></div>';
}
async function doUndo() {
  if (!st || st.fixBusy) return;
  st.fixBusy = true; render();
  let r = 'error';
  try { r = await sync().unsend(st.sessId); } catch (e) { r = 'error'; }
  if (!st) return;
  st.fixBusy = false;
  if (r !== 'undone') { toast(r === 'offline' ? 'No connection — it is still sent. Try again when you are online.' : 'Could not undo the send. Try again.'); render(); return; }
  const who = st.studentAfter;
  // f23: the lesson was cleared when it was sent; open it in the app again,
  // so the form below writes into it as before.
  if (st.cleared) {
    const s = (getSessions() || []).find((x) => String(x.id) === String(st.sessId));
    if (s && typeof loadSessionIntoEditor === 'function') { try { await loadSessionIntoEditor(s); } catch (e) {} }
    if (!st) return;
    st.cleared = false;
  }
  st.mapBack = !!(st.mapPv && st.mapPv.before && window.TehfizProfile && window.TehfizProfile.restoreMap && window.TehfizProfile.restoreMap(st.mapFor, st.mapPv.before));
  st.mapPv = null;
  if (st.before && window.TehfizProfile && window.TehfizProfile.restore) window.TehfizProfile.restore(st.before);   // f27
  st.before = null;
  // f18: back to the form, everything as it was when it was sent.
  st.notice = 'Send undone. It is no longer in ' + (who ? (who.name || who.code) : 'the student') + '’s viewer' +
    (st.mapBack ? ' or on their map' : '') + '. Change what you need and send it again, or choose another student.';
  st.fix = null; st.result = null; st.movedFrom = ''; st.failed = false; st.error = '';
  view = 'form'; render();
}
async function doMove() {
  if (!st || st.fixBusy) return;
  const sel = $('tfsMoveTo'), to = sel && rosterList().find((s) => s.id === sel.value);
  if (!to) return;
  st.fixBusy = true; render();
  let r = 'error';
  try { r = await sync().moveSession(st.sessId, to.id); } catch (e) { r = 'error'; }
  if (!st) return;
  st.fixBusy = false;
  if (r !== 'moved' && r !== 'queued') { toast(r === 'offline' ? 'No connection — it has not moved. Try again when you are online.' : 'Could not move it. Try again.'); render(); return; }
  const P = window.TehfizProfile, from = st.studentAfter;
  // The first student's map goes back; the lesson joins the other student's.
  const had = !!(st.mapPv && st.mapPv.before);
  if (had && P && P.restoreMap) P.restoreMap(st.mapFor, st.mapPv.before);
  st.mapPv = null;
  if (st.before && P && P.restore) P.restore(st.before);   // f27: their assignment too
  st.before = P && P.snapshot ? P.snapshot(to.id) : null;
  if (had && P) { st.mapPv = P.applyLesson(to.id, recitedRanges()); st.mapFor = to.id; }
  // The session still open in the app is this one: bind it to the new student
  // too. f23: not once it has been cleared — the app holds a fresh lesson then.
  if (!st.cleared && sync().pickStudent) sync().pickStudent(to.id);
  st.movedFrom = from ? (from.name || from.code) : '';
  st.studentAfter = { id: to.id, code: to.code, name: to.name || '' };
  st.fix = null; st.result = r === 'queued' ? 'queued' : 'sent'; render();
}

/* Replacing the form blurs the focused field, and a blur can fire "change",
   whose handler renders again in the middle of this one. Nested calls wait
   and run once this render is done. */
let rendering = false, renderAgain = false;
function render() {
  if (rendering) { renderAgain = true; return; }
  rendering = true;
  try { renderNow(); } finally { rendering = false; }
  if (renderAgain) { renderAgain = false; Promise.resolve().then(render); }
}
function renderNow() {
  const root = $('tfsRoot');
  if (!root) return;
  if (!open_) { root.innerHTML = ''; return; }
  const focusId = document.activeElement && document.activeElement.id;
  const caret = document.activeElement && typeof document.activeElement.selectionStart === 'number'
    ? document.activeElement.selectionStart : null;
  // Keep the scroll position: redrawing the sheet (a band tap, a checkbox)
  // must not throw the teacher back to the top of the form.
  const oldBody = root.querySelector('.tfs-body');
  const keepScroll = oldBody && root.dataset.view === view ? oldBody.scrollTop : 0;
  root.dataset.view = view;
  root.innerHTML = '<div class="tfs-wrap"><div class="tfs-scrim" data-tfs="' + (view === 'done' ? 'close-done' : 'close') + '"></div>' +
    '<div class="tfs-sheet" role="dialog" aria-modal="true" aria-labelledby="tfsTitle">' +
    (view === 'done' ? doneHtml() : formHtml()) + '</div></div>';
  watchQueued();
  const newBody = root.querySelector('.tfs-body');
  if (newBody && keepScroll) newBody.scrollTop = keepScroll;
  if (focusId) {
    const el = $(focusId);
    if (el) { el.focus({ preventScroll: true }); if (caret != null && el.setSelectionRange) try { el.setSelectionRange(caret, caret); } catch {} }
  }
}

/* ── open / close ───────────────────────────────────────────────────────── */
function open() {
  /* v4_445: mistakes outside every segment are settled before the lesson is
     finished (index.html segSaveGuard); Finish opens once they are. */
  if (typeof segSaveGuard === 'function' && !segSaveGuard(open)) return;
  closeMore();
  injectCss();
  begin();
  open_ = true; view = 'form';
  render();
  const first = $('tfsStu') || $('tfsMin');
  if (first && !compact()) first.focus();
}
/* ✕ on the form: nothing has been committed, so put the clock back the way
   it was — a Finish tapped by mistake mid-lesson must cost nothing. */
function cancel() {
  if (st && st.wasRunning && !timerRunning) startTimerTicking();
  open_ = false; st = null; render();
}
function closeDone() { open_ = false; st = null; render(); }

/* ── commit ─────────────────────────────────────────────────────────────── */
function readForm() {
  const v = (id) => { const el = $(id); return el ? el.value : null; };
  if (v('tfsMin') != null && !st.leaveUntimed) {
    const n = parseInt(v('tfsMin'), 10);
    st.minutes = Number.isFinite(n) && n > 0 ? Math.min(n, 600) : (st.untimed ? null : st.minutes);
  }
  if (v('tfsSName') != null) st.name = v('tfsSName');
  if (v('tfsNote') != null) st.note = v('tfsNote');
  if (v('tfsName') != null) st.typedName = v('tfsName');
}

/* Write the sheet back into the session form, then save through the app. */
function commit() {
  readForm();
  const sec = effectiveSec();
  if (sec !== timerSec && (sec > 0 || st.leaveUntimed)) {
    timerSec = sec;
    setTimerDisplay();
  }
  const nameEl = $('sessionName'), remEl = $('sessionRemarks'), stuEl = $('studentName');
  if (nameEl) nameEl.value = st.name.trim();
  if (remEl) remEl.value = st.note.trim();
  if (stuEl && !canSync() && st.typedName.trim()) {
    stuEl.value = st.typedName.trim();
    stuEl.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (typeof finalizeSegments === 'function') finalizeSegments();
  // f6: the teacher's grade goes onto the segments and the session first, so
  // the saved record carries it.
  if (window.TehfizGrades && Object.keys(st.grades).length && typeof setSessionTeacherGrade === 'function') {
    window.TehfizGrades.apply(st.grades, segments, setSessionTeacherGrade);
  }
  saveSession();
  // f6: the map and the next lesson, for a linked student.
  const b = bound();
  if (b && window.TehfizProfile && canSync()) {
    // f17: kept, so an undone or moved send can put this map back.
    const TP = window.TehfizProfile, n = st.next && st.next.sid === b.id ? st.next : null;
    st.before = TP.snapshot ? TP.snapshot(b.id) : null;   // f27: for an undone send
    if (st.mapOn) { st.mapPv = TP.applyLesson(b.id, recitedRanges()); st.mapFor = b.id; }
    // f27: what to prepare, apart from the day. Left alone when it was never read.
    if (n && n.on && TP.saveWork && !(n.noPlan && !n.plan.length)) {
      TP.saveWork(b.id, { plan: n.plan, note: n.note }, keptOf(n).concat(n.parts.filter((x) => x.state !== 'done').map((x) => x.p)));
      if (n.planAt && TP.usedPlan) TP.usedPlan(b.id, n.planAt);
    }
    if (n && n.on && !n.at && !n.noPlan) TP.saveNextLesson(b.id, null);
    if (n && n.on && n.at) {
      TP.saveNextLesson(b.id, { at: new Date(n.at).toISOString(), len: n.len || 0,
        ...(n.replaces ? { replaces: n.replaces } : {}) });
    }
  }
  if (window.TehfizLive) TehfizLive.drop();   // f25: saved, so no copy to bring back
  st.sessId = _currentSessionId;
  st.sessObj = (getSessions() || []).find((x) => x.id === _currentSessionId) || buildSessionObj();
  st.report = typeof buildTextReport === 'function' ? buildTextReport(st.sessObj) : '';
  st.doneSec = sec;
  st.doneDate = dateText().replace(/^Today, /, '');
  st.studentAfter = bound();
}

async function doSend() {
  if (st.busy) return;
  readForm();
  if (st.untimed && !st.leaveUntimed && !st.minutes) {
    st.error = 'Enter the duration, or tick “Untimed”.';
    render(); return;
  }
  st.busy = true; st.error = ''; render();
  commit();
  let r = 'error';
  try { r = await sync().sendSession(st.sessId); } catch (e) { r = 'error'; }
  st.busy = false;
  if (r === 'sent' || r === 'queued') {
    st.result = r; st.failed = false; st.notice = ''; view = 'done';
    clearSent();   // f23: after the send has returned
    render(); return;
  }
  st.failed = r === 'error';
  st.error = r === 'inactive' ? 'Your account is waiting for approval. The session is saved on this device.'
    : r === 'nostudent' ? 'Choose a student first.'
    /* Said plainly because the worry is losing the lesson: it is already
       saved, the screen can be left, and there are two ways to send later. */
    : 'Could not send. The session is saved on this device, so nothing is lost and you can leave this screen. ' +
      'Try again now, or send it later from Sessions.';
  render();
  // The message sits at the end of a scrolling body, below the fold on most
  // screens; bring it into view so the outcome of the tap is seen.
  const er = document.querySelector('#tfsRoot .tfs-err');
  if (er) er.scrollIntoView({ block: 'nearest' });
}
/* The queued screen's "Try sending now". sendSession pushes directly (it does
   not wait for the queue's next round) and dequeues on success. */
/* f23: sent (or safely queued from the saved copy): take it out of the app. */
function clearSent() {
  if (!st || st.cleared) return;
  st.cleared = true;
  try { resetCurrent(); } catch (e) {}
}
async function doRetry() {
  if (!st || st.retrying) return;
  st.retrying = true; render();
  let r = 'error';
  try { r = await sync().sendSession(st.sessId); } catch (e) { r = 'error'; }
  if (!st) return;
  st.retrying = false;
  if (r === 'sent') st.result = 'sent';
  else toast('Still not sent — it keeps trying by itself');
  render();
}

/* While the queued screen is open, notice when the queue sends it in the
   background (the minute timer, or the app coming back online) and say so. */
let queuedWatch = null;
function watchQueued() {
  const want = open_ && view === 'done' && st && st.result === 'queued';
  if (want && !queuedWatch) {
    queuedWatch = setInterval(() => {
      if (!open_ || view !== 'done' || !st || st.result !== 'queued') { clearInterval(queuedWatch); queuedWatch = null; return; }
      if (sync() && sync().sendState && sync().sendState(st.sessId) === 'sent') { st.result = 'sent'; render(); }
    }, 3000);
  }
}

function doSave() {
  readForm();
  if (st.untimed && !st.leaveUntimed && !st.minutes) {
    st.error = 'Enter the duration, or tick “Untimed”.';
    render(); return;
  }
  commit();
  st.result = 'saved'; view = 'done'; render();
}
async function copyText(txt) {
  if (!txt) { toast('Nothing to copy'); return; }
  try { await navigator.clipboard.writeText(txt); toast('Report copied'); return; } catch {}
  const ta = document.createElement('textarea');
  ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Report copied'); } catch { toast('Could not copy'); }
  ta.remove();
}
function doCopyForm() {
  readForm();
  const sess = buildSessionObj();
  if (st.name.trim()) sess.sessionName = st.name.trim();
  if (st.note.trim()) sess.remarks = st.note.trim();
  copyText(buildTextReport(sess));
}

/* ── student picking ────────────────────────────────────────────────────── */
function pickId(id) {
  if (sync().pickStudent(id)) { st.picking = false; st.acOpen = false; st.query = ''; st.error = ''; }
  render();
}
async function createFromQuery() {
  const name = st.query.trim();
  st.acOpen = false; st.error = ''; render();
  try {
    const s = await sync().createStudent(name);
    sync().pickStudent(s.id);
    st.picking = false; st.query = '';
    toast('Code ' + s.code + ' created' + (name ? ' for ' + name : ''));
  } catch (e) {
    st.error = 'Could not create a code: ' + ((e && e.message) || 'offline');
  }
  render();
}

/* ── More menu (footer) ─────────────────────────────────────────────────── */
let confirmDiscard = false;
function moreHtml() {
  if (confirmDiscard) {
    const state = sync() && sync().sendState && _currentSessionId != null ? sync().sendState(_currentSessionId) : 'none';
    return '<div class="tfs-confirm"><b style="color:var(--ink);font-size:14px;">Discard this session?</b>' +
      '<span>' + (state === 'sent'
        ? 'It was already sent. This removes it from this device only — to take it back from the student, hide it from Sessions → Student’s view.'
        : 'Its mistakes and timing are deleted from this device. This cannot be undone.') + '</span>' +
      '<div class="row"><button type="button" data-tfsm="discard-no">Keep it</button>' +
      '<button type="button" class="danger" data-tfsm="discard-yes">Discard</button></div></div>';
  }
  return '<button type="button" data-tfsm="save"><span>Save now</span><small>Already saved after every mistake</small></button>' +
    '<button type="button" data-tfsm="report">Report for a parent</button>' +
    '<button type="button" data-tfsm="export">Export .qrs file</button>' +
    '<button type="button" data-tfsm="new"><span>Start a new session</span><small>Keeps this one in Sessions</small></button>' +
    '<hr><button type="button" class="danger" data-tfsm="discard">Discard this session…</button>';
}
function openMore() {
  injectCss();
  const btn = $('tfsMoreBtn');
  if (!btn) return;
  let m = $('tfsMore');
  if (!m) { m = document.createElement('div'); m.id = 'tfsMore'; m.className = 'tfs-more'; m.setAttribute('role', 'menu');
            document.body.appendChild(m); m.addEventListener('click', onMoreClick); }
  m.innerHTML = moreHtml();
  const r = btn.getBoundingClientRect();
  m.style.display = 'flex';
  m.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
  m.style.bottom = Math.max(8, window.innerHeight - r.top + 8) + 'px';
  m.style.left = 'auto'; m.style.top = 'auto';
  moreOpen = true; btn.setAttribute('aria-expanded', 'true');
}
function closeMore() {
  const m = $('tfsMore'); confirmDiscard = false;
  if (m) m.style.display = 'none';
  moreOpen = false;
  const b = $('tfsMoreBtn'); if (b) b.setAttribute('aria-expanded', 'false');
}
function toggleMore() { if (moreOpen) closeMore(); else openMore(); }

function onMoreClick(e) {
  /* Handled here, not passed on: "Discard…" redraws this menu as a confirm,
     which detaches the button that was clicked, and the page-wide "click
     outside closes the menu" check then saw a target in no menu at all and
     closed it before the confirm could show (f2). */
  e.stopPropagation();
  const t = e.target.closest('[data-tfsm]'); if (!t) return;
  const a = t.dataset.tfsm;
  if (a === 'discard') { confirmDiscard = true; openMore(); return; }
  if (a === 'discard-no') { closeMore(); return; }
  closeMore();
  /* v4_445: the same check as Finish, before saving, sharing or exporting. */
  const act = a === 'save' ? saveSession : a === 'report' ? openShare : a === 'export' ? exportCurrentQRS : null;
  if (act) { if (typeof segSaveGuard !== 'function' || segSaveGuard(act)) act(); }
  else if (a === 'new') clearResume();
  else if (a === 'discard-yes') discard();
}
/* Remove the in-progress session from this device and start clean. The
   server copy, if any, is untouched — see the confirm text. */
function discard() {
  const id = _currentSessionId;
  if (id != null) {
    /* f25: through the app's store. Written straight to the browser's quick
       copy, the store kept the lesson and put it back with its next save. */
    const list = (getSessions() || []).filter((x) => x.id !== id);
    if (!putSessions(list)) { toast('Could not discard it. Try again.'); return; }
  }
  resetCurrent();
  if (typeof renderSessionsList === 'function') renderSessionsList();
  toast('Session discarded');
}

/* ── events ─────────────────────────────────────────────────────────────── */
document.addEventListener('click', (e) => {
  if (moreOpen && !e.target.closest('#tfsMore, #tfsMoreBtn')) closeMore();
  const root = $('tfsRoot');
  if (!root || !root.contains(e.target)) return;
  if (st && view === 'form' && window.TehfizGrades && st.gradeParts && window.TehfizGrades.handle(e, st.grades, st.gradeParts)) { readForm(); render(); return; }
  const t = e.target.closest('[data-tfs]');
  if (!t) { if (st && st.acOpen && !e.target.closest('.tfs-stu')) { st.acOpen = false; render(); } return; }
  const a = t.dataset.tfs;
  if (a === 'close') return cancel();
  if (a === 'close-done') return closeDone();
  if (a === 'change') { st.picking = true; st.acOpen = true; render(); const i = $('tfsStu'); if (i) i.focus(); return; }
  if (a === 'pick') return pickId(t.dataset.id);
  if (a === 'fold') {
    readForm(); const k = t.dataset.k;
    st.open[k] = !st.open[k]; render();
    const f = st.open[k] && { dur: 'tfsMin', note: 'tfsNote' }[k];
    if (f && $(f) && !compact()) $(f).focus();
    return;
  }
  if (a === 'rename') { readForm(); st.renaming = true; render(); const i = $('tfsSName'); if (i) { i.focus(); i.select(); } return; }
  if (a === 'nxon' && st.next) { readForm(); st.next.on = true; render(); return; }
  if (a === 'nxchange' && st.next) { readForm(); return openNextEditor('time'); }
  if (a === 'nxplan' && st.next) { readForm(); return openNextEditor('plan'); }
  if (a === 'nxdrop' && st.next) { readForm(); st.next.extra.splice(+t.dataset.i, 1); rebuildNext(st.next); render(); return; }
  if (a === 'nxpart' && st.next) {
    readForm(); const x = st.next.parts[+t.dataset.i]; if (!x) return;
    x.state = t.dataset.s; rebuildNext(st.next); render(); return;
  }
  if (a === 'nxsuggest' && st.next) {
    readForm();
    const P = window.TehfizProfile, b = bound(), ps = planState();
    const pages = ps && ps.pv && st.mapOn ? ps.pv.pages : null;
    const plan = P && b ? P.suggestPlan(b.id, pages) : [];
    if (!plan.length) { toast('Mark what ' + (b.name || b.code) + ' has memorised on the map to get suggestions'); return; }
    const kept = new Set(keptOf(st.next).map((p) => p.type));
    st.next.extra = plan.filter((p) => !kept.has(p.type)); st.next.planAt = 0; rebuildNext(st.next); render(); return;
  }
  if (a === 'nxoff' && st.next) { readForm(); st.next.on = false; render(); return; }
  if (a === 'create') return createFromQuery();
  if (a === 'mins') { readForm(); st.minutes = +t.dataset.n; st.error = ''; render(); return; }
  if (a === 'send') return doSend();
  if (a === 'retry') return doRetry();
  if (a === 'save') return doSave();
  if (a === 'copy') return doCopyForm();
  if (a === 'invite') { if (st.studentAfter) window.TehfizLearners.inviteSheet(st.studentAfter.id); return; }
  if (a === 'copy-done') return copyText(st.report);
  if (a === 'fix-undo' || a === 'fix-move') { st.fix = a.slice(4); render(); return; }
  if (a === 'fix-cancel') { st.fix = null; render(); return; }
  if (a === 'do-undo') return doUndo();
  if (a === 'do-move') return doMove();
  if (a === 'next') {
    const cl = st.cleared; closeDone(); if (!cl) resetCurrent();
    if (!compact()) { const n = $('studentName'); if (n) n.focus(); }
    toast('Ready for the next student');
    return;
  }
  if (a === 'again') {
    const who = st.studentAfter, cl = st.cleared; closeDone(); if (!cl) resetCurrent();
    if (who) sync().pickStudent(who.id);
    toast('New session' + (who ? ' for ' + (who.name || who.code) : ''));
    return;
  }
  if (a === 'review') {
    const s = (getSessions() || []).find((x) => x.id === st.sessId) || st.sessObj;
    closeDone();
    if (s && typeof reviewSessionObject === 'function') reviewSessionObject(s);
  }
});

document.addEventListener('input', (e) => {
  if (!open_ || !st) return;
  const id = e.target.id;
  if (id === 'tfsStu') { st.query = e.target.value; st.acOpen = true; st.acHi = 0; render(); return; }
  if (id === 'tfsMin') {
    const n = parseInt(e.target.value, 10);
    st.minutes = Number.isFinite(n) && n > 0 ? n : null;
    const b = $('tfsBill'); if (b) b.textContent = billingNote();
  }
});
document.addEventListener('focusin', (e) => {
  if (open_ && st && e.target.id === 'tfsStu' && !st.acOpen) { st.acOpen = true; render(); }
});
document.addEventListener('change', (e) => {
  if (!open_ || !st) return;
  if (e.target.id === 'tfsUntimed') { readForm(); st.leaveUntimed = e.target.checked; st.error = ''; render(); return; }
  if (e.target.id === 'tfsMapOn') { st.mapOn = e.target.checked; return; }
  if (window.TehfizGrades && st.gradeParts && window.TehfizGrades.handle(e, st.grades, st.gradeParts)) { readForm(); render(); }
});

/* While the sheet is open the app's single-key shortcuts must not fire, and
   Escape closes the sheet. Capture phase, so this runs before the app's own
   document listener. */
document.addEventListener('keydown', (e) => {
  // A Profile or the lesson editor opened from the sheet sits on top: its keys are its own.
  if (window.TehfizProfile && window.TehfizProfile.isOpen()) return;
  if (window.TehfizLesson && window.TehfizLesson.isOpen()) return;
  if (moreOpen && e.key === 'Escape') { e.stopPropagation(); closeMore(); return; }
  if (!open_) return;
  if (e.key === 'Escape') {
    e.stopPropagation(); e.preventDefault();
    if (st && st.acOpen) { st.acOpen = false; render(); return; }
    if (view === 'done') closeDone(); else cancel();
    return;
  }
  if (e.target.id === 'tfsStu' && st && st.acOpen) {
    const hits = acMatches();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      st.acHi = Math.max(0, Math.min(hits.length - 1, st.acHi + (e.key === 'ArrowDown' ? 1 : -1)));
      render();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (hits[st.acHi]) pickId(hits[st.acHi].id); else createFromQuery();
    }
  }
  e.stopPropagation();
}, true);

function mount() {
  injectCss();
  if (!$('tfsRoot')) { const r = document.createElement('div'); r.id = 'tfsRoot'; document.body.appendChild(r); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

window.TehfizFinish = { open, toggleMore, closeMore, isOpen: () => open_, version: TEHFIZ_FINISH_VERSION };
})();
