/* ═══════════════════════════════════════════════════════════════════════
   lesson-live.js — TehfizLive — ll2 (23 Dec 2026)

   Keeps the lesson being taught safe when the browser puts the app away.

   1. KEEP. From the moment the timer starts until the lesson is saved, sent
      or cleared, the open lesson is copied to this device: when something
      changes the clock, after a mark, when the app is hidden, and every
      15 seconds. Phones and Chrome's Memory Saver close tabs that are not in
      use; before this, coming back started the app empty: the clock at zero,
      and a lesson with no marks yet gone altogether.
   2. BRING BACK. On opening, a kept lesson is put back as it was (student,
      stages, marks, clock, the verse on screen). A clock that was running is
      still running, and the time away is counted.
   3. ASK. The timer (index.html, syncTimer) follows the real clock, so it also
      counts a lesson somebody forgot to stop. After an hour or more away, a
      bar says how long and offers to leave that time out. Nothing is changed
      unless the teacher taps it.

   4. LATE START (ll2, Emad: only if unobtrusive). When the first mark starts
      the clock because nobody pressed Start, +5 / +10 / +15 min sit under the
      timer for 12 seconds and go by themselves. Tapping adds the time missed.

   Where the copy is: sessionStorage (this tab: reload, or a tab the browser
   discarded) and localStorage (the installed app closed and opened again).
   Only one tab may use the localStorage copy: the one holding the browser
   lock 'tehfiz-live', which the browser frees when that tab goes. So a second
   tab never opens the lesson the first is teaching.
   Nothing is sent anywhere. A copy older than 12 hours is dropped (a lesson
   with marks is in Sessions as always).

   Interface: TehfizLive.{isOn, started, changed, drop, back, late}, called from the timer,
   autosave, resetCurrent, loadSessionIntoEditor and finish-session.js.
   DOM #tllBar, #tllLate, CSS .tll-. Storage key tehfiz_live_lesson.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'll2';
const KEY = 'tehfiz_live_lesson';
const ASK_MS = 60 * 60000, MAX_MS = 12 * 3600000, EVERY_MS = 15000;

let on = false, hiddenAt = 0, restoring = false;
let locked = false, release = null;
const $ = (id) => document.getElementById(id);

/* ── the lock ───────────────────────────────────────────────────────────── */
// true when this tab holds it. Browsers without locks: act as the only tab.
function lock() {
  if (locked) return Promise.resolve(true);
  if (!navigator.locks) { locked = true; return Promise.resolve(true); }
  return new Promise((res) => {
    navigator.locks.request('tehfiz-live', { ifAvailable: true }, (l) => {
      if (!l) { res(false); return undefined; }
      locked = true; res(true);
      return new Promise((r) => { release = r; });
    }).catch(() => res(false));
  });
}
function unlock() { if (release) release(); release = null; locked = false; }

/* ── the copy ───────────────────────────────────────────────────────────── */
function read(store) {
  try {
    const v = JSON.parse(store.getItem(KEY));
    return v && v.sess && Date.now() - v.at < MAX_MS ? v : null;
  } catch (e) { return null; }
}
function forget() {
  try { sessionStorage.removeItem(KEY); } catch (e) {}
  if (locked) try { localStorage.removeItem(KEY); } catch (e) {}
}
function snapshot() {
  syncTimer();
  /* buildSessionObj settles the lesson's date and identity the first time it
     runs. That belongs to the first real save, not to a copy taken early. */
  const instant = _sessionInstant, origin = _sessionOriginId;
  const sess = buildSessionObj();
  const pinned = instant != null;
  _sessionInstant = instant; _sessionOriginId = origin;
  sess.id = _currentSessionId;
  if (!pinned) { sess.isoDate = null; }
  if (!origin) delete sess.originId;
  return { at: Date.now(), sess, sec: timerSec, running: timerRunning,
    name: $('sessionName').value, student: $('studentName').value,
    gone: hiddenAt, auto: segments.filter((g) => g.typeAuto).map((g) => g.id),
    active: activeSegmentId, autoOff: _segAutoOff, saved: sessionSaved,
    at_s: _posNavLastSurah || 0, at_a: _posNavLastAyah || 0 };
}
function keep() {
  if (!on || restoring) return;
  let t;
  try { t = JSON.stringify(snapshot()); } catch (e) { return; }
  try { sessionStorage.setItem(KEY, t); } catch (e) {}
  if (locked) try { localStorage.setItem(KEY, t); } catch (e) {}
}

function started() {
  on = true; keep();
  if (!locked) lock().then((ok) => { if (!ok) return; if (on) keep(); else unlock(); });
}
function drop() {
  if (restoring) return;
  on = false; hideBar(); hideLate(); forget(); unlock();
}

/* ── bringing it back ───────────────────────────────────────────────────── */
async function boot() {
  const own = read(sessionStorage);
  // Nothing kept: leave the lock alone, another tab may want it.
  let shared = null; try { shared = localStorage.getItem(KEY); } catch (e) {}
  if (!own && !shared) return;
  const mine = await lock();
  // A duplicated tab starts with a copy of the other tab's sessionStorage.
  if (!mine && (!own || shared)) { try { sessionStorage.removeItem(KEY); } catch (e) {} return; }
  const k = own || read(localStorage);
  if (!k) { forget(); unlock(); return; }
  // Something was already begun while this was loading: that wins.
  if (timerRunning || mistakes.length || _currentSessionId != null) { return; }
  await restore(k);
}
async function restore(k) {
  restoring = true;
  let moved;
  try {
    moved = loadSessionIntoEditor(k.sess);       // runs up to loading the pages at once
    _currentSessionId = k.sess.id || null;
    if (!k.sess.isoDate) { _sessionInstant = null; syncSessionDateInput(); }
    sessionSaved = !!k.saved;
    _segAutoOff = !!k.autoOff;
    $('sessionName').value = k.name || '';
    $('studentName').value = k.student || $('studentName').value;
    segments.forEach((g) => { if ((k.auto || []).includes(g.id)) g.typeAuto = true; });
    if (segments.some((g) => g.id === k.active)) activeSegmentId = k.active;
    renderSegments();
    if (typeof renderSetupSummary === 'function') renderSetupSummary();
    const away = Math.max(0, Date.now() - k.at);
    setTimerSec(k.sec + (k.running ? Math.floor(away / 1000) : 0));
    if (k.running) startTimerTicking();
    _setTimerBtnLabel(k.running ? '⏸' : '▶', k.running ? 'Pause' : 'Resume');
    on = true;
    showToast(k.running ? 'Your lesson is back, timer still running' : 'Your lesson is back, timer paused');
    if (k.running) back(Math.max(away, k.gone ? Date.now() - k.gone : 0));
  } finally { restoring = false; }
  keep();
  try { await moved; } catch (e) {}
  if (k.at_s && k.at_a && window.TehfizHeader && TehfizHeader.goVerse) {
    setTimeout(() => { try { TehfizHeader.goVerse(k.at_s, k.at_a); } catch (e) {} }, 600);
  }
}

/* ── the bar: "that was a long time" ────────────────────────────────────── */
function css() {
  if ($('tllCss')) return;
  const el = document.createElement('style'); el.id = 'tllCss';
  el.textContent = `
.tll-bar{position:fixed;left:50%;transform:translateX(-50%);top:64px;z-index:1100;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;
  display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border-radius:12px;border:1px solid var(--lvl1-yellow,#c9a227);
  background:var(--amber-bg,#fff3cd);color:var(--amber,#5c3a00);font:400 14px var(--ui-font);box-shadow:0 10px 28px rgba(23,25,28,.22);}
.tll-bar span{flex:1 1 260px;}
.tll-bar button{min-height:40px;padding:0 14px;border-radius:8px;border:1px solid var(--border2);background:var(--surface,#fff);color:var(--ink);
  font:500 14px var(--ui-font);cursor:pointer;}
.tll-late{position:fixed;z-index:1090;display:flex;align-items:center;gap:4px;height:36px;padding:0 4px 0 12px;border-radius:0 0 10px 10px;
  background:var(--chrome);color:var(--on-ink);font:400 13px var(--ui-font);white-space:nowrap;box-shadow:0 8px 20px rgba(23,25,28,.2);
  transition:opacity .3s;}
.tll-late.out{opacity:0;pointer-events:none;}
.tll-late button{all:unset;box-sizing:border-box;height:36px;min-width:40px;padding:0 8px;text-align:center;font-weight:600;cursor:pointer;border-radius:6px;}
.tll-late button:hover{background:var(--chrome-3);}
.tll-late button:focus-visible{outline:2px solid var(--gold);outline-offset:-2px;}`;
  document.head.appendChild(el);
}
function hideBar() { const b = $('tllBar'); if (b) b.remove(); }
function lengthText(ms) {
  const m = Math.round(ms / 60000), h = Math.floor(m / 60);
  return (h ? h + ' h' : '') + (h && m % 60 ? ' ' : '') + (m % 60 ? (m % 60) + ' min' : '');
}
// The running clock just took in `ms` spent away from the app.
function back(ms) {
  if (!timerRunning || ms < ASK_MS) return;
  css(); hideBar();
  const cut = Math.floor(ms / 1000);
  const b = document.createElement('div');
  b.id = 'tllBar'; b.className = 'tll-bar'; b.setAttribute('role', 'status');
  b.innerHTML = '<span>The timer kept running while you were away for ' + lengthText(ms) + '.</span>' +
    '<button type="button" data-tll="cut">Leave that out</button><button type="button" data-tll="keep">Keep it</button>';
  b.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tll]'); if (!t) return;
    if (t.dataset.tll === 'cut') {
      syncTimer(); setTimerSec(Math.max(0, timerSec - cut)); persistCurrentSessionEdit(); keep();
      showToast('Timer set back to ' + formatDurationSec(timerSec));
    }
    hideBar();
  });
  document.body.appendChild(b);
}

/* ── the late start ─────────────────────────────────────────────────────── */
const LATE_MS = 12000;
let lateTo = null;
function hideLate() { clearTimeout(lateTo); const b = $('tllLate'); if (b) b.remove(); }
function lateSoon(ms) {
  clearTimeout(lateTo);
  lateTo = setTimeout(() => { const b = $('tllLate'); if (!b) return; b.classList.add('out'); lateTo = setTimeout(hideLate, 300); }, ms);
}
function late() {
  const g = $('timerGroupDesktop'), r = g && g.getBoundingClientRect();
  if (!r || !r.width || !timerRunning) return;
  css(); hideLate();
  const b = document.createElement('div');
  b.id = 'tllLate'; b.className = 'tll-late'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Add the minutes before the timer started');
  b.innerHTML = '<span>Started earlier?</span>' + [5, 10, 15].map((n) =>
    '<button type="button" data-n="' + n + '" aria-label="Add ' + n + ' minutes">+' + n + '</button>').join('') + '<span style="padding-right:8px">min</span>';
  b.style.top = Math.round(r.bottom) + 'px';
  b.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
  // Not a tap on the page behind, and the keyboard stays where it was.
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', (e) => {
    const t = e.target.closest('[data-n]'); if (!t) return;
    const add = t.dataset.n * 60;
    syncTimer(); setTimerSec(timerSec + add);
    // The marks made so far were that much later into the lesson too.
    mistakes.forEach((m) => { if (m.timerStamp) m.timerStamp = formatDurationSec(parseDurationSec(m.timerStamp) + add); });
    persistCurrentSessionEdit(); keep();
    lateSoon(3000);   // a second tap adds more
  });
  document.body.appendChild(b);
  lateSoon(LATE_MS);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); keep(); return; }
  const away = hiddenAt ? Date.now() - hiddenAt : 0;
  hiddenAt = 0;
  syncTimer();
  back(away);
});
window.addEventListener('pagehide', keep);
setInterval(() => { if (on && timerRunning) keep(); }, EVERY_MS);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => boot().catch(() => {}));
else boot().catch(() => {});

window.TehfizLive = { isOn: () => on, started, changed: keep, drop, back, late, version: VERSION };
})();
