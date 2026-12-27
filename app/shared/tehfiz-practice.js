/* ═══════════════════════════════════════════════════════════════════════════
   tehfiz-practice.js — TehfizPractice — pr10 (15 Dec 2026)
   Loaded by both apps, from /app/shared/tehfiz-practice.js?v=pr22.

   pr10: the practice bars sit under the app's header instead of over it, so
   Menu, View and the juz / page controls stay usable while practising; the
   bars hide while one of the app's dialogs is open. On phones (also on
   their side: max-height 500px counts as compact) the top bar is one row,
   with the settings folded behind ⚙. Recall always starts at the start of its range (it used to start at
   the first hidden word of whatever juz was loaded, e.g. after a whole-Quran
   Spot drill).

   pr9: Spot drill reaches a spot in a juz that is not loaded: after goVerse
   it waits for the page to be drawn (pages far from view are placeholders),
   and if that fails loads the juz itself (loadJuz) and tries again. The
   spot is framed rather than centred: the cue's first line near the top,
   the spot about two thirds down, blank lines under it (also when the spot
   opens a page and its cue is at the foot of the page before). Keys: Space
   shows, then Space again is Knew it; N is Needed it (1 / 2 still work).

   pr8: in Line mode the pace is lines a minute (1–30, prefs.lineSpeed),
   kept apart from words a minute (Word mode); the slider, S / D and the
   readout follow whichever mode is on.

   pr7: Paced "Hint, then word" waits a set time (Wait ½ s, 1 s, 2 s, 3 s;
   prefs.hintWait) between a word's hint and the word; the gap between words
   is still the words-a-minute pace. "Letters" is called hints everywhere
   ("All hints" for the old First letters switch). In the chooser, Recall or
   Spot drill with no portion opens the range picker and then starts.

   pr6: Space is Show only again (it clashed: Space both brought the spot back
   and showed). Back to the spot is B or Home, or a tap on its button.

   pr5: Spot drill keys follow the buttons, left to right: Needed it 1,
   Knew it 2. When the spot scrolls out of sight a "Back to the spot" button
   shows above the bottom bar (pr6: B, Home or a tap brings it back).

   pr4: Paced has a third choice, "Letter, then word": the next word's first
   letter shows one beat before the word itself. Spot drill's cue can be 1, 2,
   3, 5 or 7 lines.

   pr3: "Practice" is the set of tools; Menu → Practice (M) asks which one,
   with the portion and Change at the top (1 Recall, 2 Spot drill, Enter
   repeats the last). Recall is the hide-and-reveal exercise below. Spot drill
   replaces the joins drill: the portion is hidden on the mushaf except a cue
   (the 1 or 2 lines before the spot, and the words before it on its own line);
   Show (Space, a tap) brings out the next 3 or 5 lines or the rest of the page;
   Needed it (N or 1) / Knew it (Space or 2) moves to the next spot, without end. Weak: the
   app's weak places (the viewer: the student's marked Hifz mistakes) plus
   wherever a peek, hint or Needed it was recorded on this device; a place
   needed comes back more often, one known less (tehfiz_practice_spots).
   Random: any verse start, ruku and page joins three times as likely. Paced
   goes to 300 words a minute (steps of 10 above 100).

   pr2: Word / Line is its own switch, and Paced is a switch on top of it, so
   paced reveals go a word or a line at a time (the pace stays in words a
   minute, so a line waits as long as its words). Pause / Resume, also on the
   auto-scroll on/off key (A). Paced can reveal hints instead of words: the
   first letters come by themselves and the reader brings out each whole word
   by hand (Space, a tap).
   Paced speeds up and slows down with the auto-scroll keys (S / D by
   default, or whatever Settings → Keyboard gives them), 5 words a minute a
   press, with the pace shown in the bar. The slider lets go of the keyboard
   once set: a slider that kept focus took the arrow keys and Space, so → moved
   the slider instead of revealing a word.

   pr13 (15 Dec): Practice and Puzzles are two spaces. M opens the Practice
   home: the portion, Recall, Spot drill and "Drill my weak spots", then a
   dashboard from this device's log (days practised, time, pages, Knew it %,
   a calendar of minutes, when each juz was last revised, weak spots, the
   log). Puzzles (Q) live in tehfiz-puzzles.js with their own home. The bars
   are tidied: one row with a ⚙ panel on wide screens, a floating pill on
   small ones. Runs now record the pages they went over (pgs); a weak spot
   known three times in a row on different days leaves the list (stats r/d).
   New optional hook: lessons() → [{at, a, b}] for "last revised".

   Practice from memory on the mushaf itself (mock-up agreed 8 Dec).

   · Hide and reveal. The words of the chosen portion are hidden in place, so
     the page keeps its shape (where a line starts and ends is still a cue) and
     the verse markers stay. They come back as the reader recites:
       Space, →, Page Down or a tap on the page   the next word, whole
       ↓ or F                                     a hint: its first letter
                                                  only; again reveals it
       ← or Backspace                             step back
       press and hold a hidden word               peek (noted)
       Esc                                        end, with the summary
     Word or Line: a press brings out one word, or the rest of the line. Paced
     (a switch on top of either) brings them out by itself at a set pace, with
     Pause; or brings out only hints, leaving whole words to the reader. "First
     letters"
     shows every hidden word's first letter at once. Hints and full reveals mix
     freely, word by word. Most foot pedals send Page Down or an arrow key.
   · Spot drill (pr3, below the chooser code): a cue is shown, the reader
     recites what comes next, then Show, then Knew it / Needed it.
   · Each run is kept on this device (tehfiz_practice_log) and follows the
     person to their others: a student's through cfg.sync (pr17, pr22), a
     teacher's through TehfizCloud (window.TehfizPractice.own).

   The app hands over (init):
     app            'viewer' | 'teacher'
     defaultRange() → {a, b, only?, label} absolute verses (absVerse), or null
     weakPlaces(range) → [{s, a, pos, w, why}] places to drill in Weak (optional)
     pickRange(cur, done)   opens the app's range picker; done({a, b, label})
     goVerse(s, a)  → Promise: the mushaf at that verse (loads its juz)
     past           true: a "Past mistakes" switch (the marks the mushaf already
                    draws, shown again on revealed words); false: marks hidden
     who()          a label for the log (student code), optional
     isMushaf()     false when the page is not showing the mushaf, optional

   Words are the apps' own .qcf-word spans: data-s/-a (viewer) or
   data-surah/-ayah (teacher), data-pos, and data-word (encoded text_uthmani,
   used for hints and the summary). The mushaf font draws a word as one shape,
   so a hint is drawn in the Uthmani text font over the hidden word.

   Self-contained: namespace TehfizPractice, CSS .tzp-* (injected once), DOM
   #tzpTop, #tzpBot, #tzpSheet on <body>, body classes tzp-on / tzp-nopast /
   tzp-compact. Uses absVerse, verseFromAbs, SURAH_NAMES, AYAH_COUNTS from the
   shared file. Keys work while open and give way to typing in a box.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'pr24';
const SPEED_MIN = 10, SPEED_MAX = 300, SPEED_STEP = 5;
const LSPEED_MIN = 1, LSPEED_MAX = 30;
const lineMode = () => prefs.unit === 'line';
const speedStep = (v, up) => (up ? (v >= 100 ? 10 : 5) : (v > 100 ? 10 : 5));
const K_SPOTS = 'tehfiz_practice_spots';   // {'s:a:p': {k: knew, n: needed, t: last, s: step 1–3, due: day (ms), st: 'ready'|'cleared', ts: when st was set, d: last day stepped}}
const K_PREF = 'tehfiz_practice_prefs';   // {mode, speed, allFirst, past}
const K_LOG = 'tehfiz_practice_log';      // [{at, app, who, kind, label, a, b, secs, words, hints, peeks, known, total}]
const LOG_MAX = 1200;   // pr22: runs made on other devices are here too
const HOLD_MS = 280;

let cfg = { app: 'viewer', defaultRange: null, pickRange: null, goVerse: null, past: false, who: null, isMushaf: null, weakPlaces: null, mapPages: null };
let ex = 'recall', lastRange = null, chooserOpen = false;
let SP = null;   // spot drill: {src, key, el, open, cueFrom, showTo, n, knew, needed, list:[], recent:[], why, t0}
let on = false, range = null;
let cursor = 0, history = [], hints = new Set(), peeks = new Map(), hintText = new Map();
let t0 = 0, timer = null, painting = 0, mo = null, busy = false, finished = false, paused = false, hintTo = 0;
const PREF0 = { unit: 'word', paced: false, pacedWhat: 'words', hintWait: 1, speed: 40, lineSpeed: 6, allFirst: false, past: false, last: 'recall', spotSrc: 'weak', cue: 1, show: 3 };
let prefs = (() => {
  let p; try { p = Object.assign({}, PREF0, JSON.parse(localStorage.getItem(K_PREF) || '{}')); } catch (e) { p = Object.assign({}, PREF0); }
  if (p.mode) { if (p.mode === 'line') p.unit = 'line'; if (p.mode === 'paced') p.paced = true; delete p.mode; }   // pr1 kept one "mode"
  return p;
})();
const savePrefs = () => { try { localStorage.setItem(K_PREF, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
window.addEventListener('storage', (e) => {   // pr22: changed in another tab, or on another device (tehfiz-cloud.js)
  if (e.key !== K_PREF || on) return;
  try { prefs = Object.assign({}, PREF0, JSON.parse(localStorage.getItem(K_PREF) || '{}')); } catch (x) { /* keep these */ }
});

const E = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (id) => document.getElementById(id);
// phones, upright or on their side (a phone on its side is wide but short)
const compact = () => !!(window.matchMedia && (window.matchMedia('(max-width: 640px)').matches || window.matchMedia('(max-height: 500px)').matches));
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── words on the page ───────────────────────────────────────────────────── */
function wS(el) { return +(el.dataset.s || el.dataset.surah || 0); }
function wA(el) { return +(el.dataset.a || el.dataset.ayah || 0); }
function wAbs(el) { return absVerse(wS(el), wA(el)); }
function wKey(el) { return wAbs(el) * 1000 + (+el.dataset.pos || 0); }
function wText(el) { try { return decodeURIComponent(el.dataset.word || ''); } catch (e) { return el.dataset.word || ''; } }
function firstLetter(t) {
  const s = String(t || '').replace(/^[\s۞۩]+/, '');
  const m = s.match(/^.[ؐ-ًؚ-ٰٟۖ-ۭ]*/);
  return m ? m[0] : s.charAt(0);
}
function inRange(abs) { return range && abs >= range.a && abs <= range.b && (!range.only || range.only.has(abs)); }
function words() { return document.querySelectorAll('.mushaf-page .qcf-word'); }
function rangeWords() {
  const out = [];
  words().forEach((el) => { const v = wAbs(el); if (inRange(v)) out.push(el); });
  return out;
}
function refOf(key) { const v = verseFromAbs(Math.floor(key / 1000)); return v ? v.surah + ':' + v.ayah : ''; }
function labelFor(a, b) {
  const x = verseFromAbs(a), y = verseFromAbs(b);
  if (!x || !y) return '';
  const n = (s) => (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[s - 1]) || ('Surah ' + s);
  if (x.surah === y.surah) {
    if (x.ayah === 1 && y.ayah === AYAH_COUNTS[y.surah - 1]) return n(x.surah);
    return n(x.surah) + ' ' + x.ayah + (y.ayah !== x.ayah ? '–' + y.ayah : '');
  }
  return n(x.surah) + ' ' + x.ayah + ' – ' + n(y.surah) + ' ' + y.ayah;
}

/* ── painting ────────────────────────────────────────────────────────────── */
function nextEl() { return nextFrom(cursor); }
function nextFrom(from) {
  let best = null, bk = Infinity;
  words().forEach((el) => {
    const v = wAbs(el); if (!inRange(v)) return;
    const k = wKey(el); if (k >= from && k < bk) { bk = k; best = el; }
  });
  return best;
}
function paint() {
  painting = 0;
  if (!on) return;
  if (ex === 'spot') { paintSpot(); return; }
  const nx = nextEl(), nk = nx ? wKey(nx) : -1;
  words().forEach((el) => {
    const v = wAbs(el), inR = inRange(v), k = wKey(el), h = inR && k >= cursor;
    const cl = el.classList;
    cl.toggle('tzp-in', inR);
    cl.toggle('tzp-h', h);
    const hint = h && (prefs.allFirst || hints.has(k) || k < hintTo);
    cl.toggle('tzp-hint', hint);
    if (hint) { if (!el.dataset.tzpHint) el.dataset.tzpHint = firstLetter(wText(el)); } else if (el.dataset.tzpHint) delete el.dataset.tzpHint;
    cl.toggle('tzp-next', k === nk);
    cl.toggle('tzp-washint', inR && !h && hints.has(k));
    cl.toggle('tzp-waspeek', inR && !h && peeks.has(k));
  });
  status();
}
function repaintSoon() { if (!painting) painting = requestAnimationFrame(paint); }
function clearPaint() {
  document.querySelectorAll('.qcf-word.tzp-in,.qcf-word.tzp-h,.qcf-word.tzp-next,.qcf-word.tzp-spot,.qcf-word.tzp-shown').forEach((el) => {
    el.classList.remove('tzp-in', 'tzp-h', 'tzp-hint', 'tzp-next', 'tzp-washint', 'tzp-waspeek', 'tzp-peek', 'tzp-spot', 'tzp-shown');
    if (el.dataset.tzpHint) delete el.dataset.tzpHint;
  });
}
function follow(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const top = ($('tzpTop') ? $('tzpTop').getBoundingClientRect().bottom : 0) + 24;
  const bot = ($('tzpBot') ? $('tzpBot').getBoundingClientRect().top : window.innerHeight) - 40;
  if (r.top < top || r.bottom > bot) el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
}

/* ── moving on ───────────────────────────────────────────────────────────── */
async function ensureNext() {
  let el = nextEl();
  if (el || !range) return el;
  // Nothing hidden is on the page: the rest may be in a juz not loaded yet.
  let v = Math.max(range.a, Math.floor(cursor / 1000));
  const loaded = new Set(); words().forEach((w) => loaded.add(wAbs(w)));
  while (v <= range.b && (loaded.has(v) || (range.only && !range.only.has(v)))) v++;
  if (v > range.b || !cfg.goVerse || busy) return null;
  const p = verseFromAbs(v);
  busy = true;
  try { await cfg.goVerse(p.surah, p.ayah); } catch (e) { /* leave it */ }
  busy = false;
  paint();
  return nextEl();
}
async function step(kind) {           // kind: 'word' | 'line'; returns how many words came out
  if (!on || finished) return 0;
  const el = await ensureNext();
  if (!el) { finish(); return 0; }
  if (!t0) t0 = Date.now();
  history.push(cursor);
  const k = unitEnd(el, kind || prefs.unit), n = countBetween(cursor, k);
  cursor = k + 1;
  paint();
  const nx = await ensureNext();
  if (!nx) finish(); else follow(nx);
  return n;
}
// The last key of the unit that starts at el: el itself, or the rest of its line.
function unitEnd(el, unit) {
  let k = wKey(el);
  if (unit === 'line') {
    const ln = el.closest('.msl');
    if (ln) ln.querySelectorAll('.qcf-word').forEach((w) => { if (inRange(wAbs(w))) k = Math.max(k, wKey(w)); });
  }
  return k;
}
function countBetween(from, to) {
  let n = 0; words().forEach((w) => { const k = wKey(w); if (k >= from && k <= to && inRange(wAbs(w))) n++; }); return Math.max(1, n);
}
// Paced hints: the first letters run ahead; whole words only by hand.
function hintAhead() {
  const from = Math.max(cursor, hintTo);
  const el = nextFrom(from);
  if (!el) return 0;               // hints have reached the end of what is on the page
  if (!t0) t0 = Date.now();
  const k = unitEnd(el, prefs.unit), n = countBetween(from, k);
  hintTo = k + 1;
  paint(); follow(el);
  return n;
}
async function hint() {
  if (!on || finished) return;
  const el = await ensureNext();
  if (!el) { finish(); return; }
  const k = wKey(el);
  if (hints.has(k) || prefs.allFirst || k < hintTo) { step('word'); return; }
  if (!t0) t0 = Date.now();
  hints.add(k); hintText.set(k, wText(el));
  paint(); follow(el);
}
function back() {
  if (!on || !history.length) return;
  if (finished) closeSheet();
  finished = false;
  cursor = history.pop();
  paint(); follow(nextEl());
  pacedRestart();
}
function showAll() {
  if (!on) return;
  history.push(cursor);
  cursor = (range.b + 1) * 1000;
  paint(); finish();
}
// The pace is in words a minute: after a line of 8 words, the next comes 8 words' time later.
const perWord = () => Math.round(60000 / Math.max(SPEED_MIN, prefs.speed));
const perLine = () => Math.round(60000 / Math.max(LSPEED_MIN, +prefs.lineSpeed || 6));
// the gap after a reveal of n words: in Line mode one line's time, whatever its length
const gapAfter = (n) => (lineMode() ? perLine() : perWord() * Math.max(1, n || 1));
function pacedRestart() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (on && !finished && prefs.paced && !paused) timer = setTimeout(pacedTick, lineMode() ? perLine() : perWord());
}
async function pacedTick() {
  timer = null;
  if (!on || finished || !prefs.paced || paused) return;
  let n = 1;
  if (!busy) {
    if (prefs.pacedWhat === 'hints') n = hintAhead();
    else if (prefs.pacedWhat === 'lead') {
      // pr7: the hint, then after prefs.hintWait seconds the word; then the pace's gap.
      const nx = nextEl();
      if (nx && wKey(nx) >= hintTo && !prefs.allFirst && !hints.has(wKey(nx))) {
        hintAhead();
        if (on && !finished && prefs.paced && !paused && !timer) timer = setTimeout(pacedTick, Math.round((+prefs.hintWait || 1) * 1000));
        return;
      }
      n = await step(prefs.unit);
    } else n = await step(prefs.unit);
  }
  if (on && !finished && prefs.paced && !paused && !timer) timer = setTimeout(pacedTick, gapAfter(n));
}
function togglePause() {
  if (!prefs.paced) return;
  paused = !paused; mountBars(); pacedRestart();
}

/* ── peeking: press and hold a hidden word ───────────────────────────────── */
let holdT = null, held = null, justPeeked = false;
function onDown(e) {
  if (!on || swallow) return;
  const w = e.target.closest && e.target.closest('.qcf-word.tzp-h');
  if (!w) return;
  holdT = setTimeout(() => {
    held = w; w.classList.add('tzp-peek'); justPeeked = true;
    const k = wKey(w); if (!peeks.has(k)) peeks.set(k, wText(w));
    if (!t0) t0 = Date.now();
    status();
  }, HOLD_MS);
}
function onUp() {
  clearTimeout(holdT); holdT = null;
  if (held) { held.classList.remove('tzp-peek'); held = null; setTimeout(() => { justPeeked = false; }, 50); }
}
function onClick(e) {
  if (!on) return;
  if (e.target.closest && e.target.closest('#tzpTop,#tzpBot,#tzpSheet,#tzpHome')) return;
  const pg = e.target.closest && e.target.closest('.mushaf-page');
  if (!pg) return;
  if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); return; }   // that tap only closed the ⚙ panel
  // The page is the reveal button: no marking, no tooltips while practising.
  e.preventDefault(); e.stopPropagation();
  const f = document.activeElement; if (f && f.classList && f.classList.contains('qcf-word')) f.blur();
  if (justPeeked) return;
  if (ex === 'spot') { if (SP && !SP.open) spotShow(); return; }
  step();
}
function onKey(e) {
  if (window.TehfizHeader && TehfizHeader.isOpen && TehfizHeader.isOpen()) return;   // the app's menu / View has the keys
  if (chooserOpen) { chooserKey(e); return; }
  if (!on) return;
  const t = e.target;
  if (t && t.type === 'range' && t.closest && t.closest('#tzpTop')) t.blur();   // the pace slider never keeps the keys
  else if (t && (t.closest && t.closest('input,textarea,select,[contenteditable="true"]'))) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('tzpSheet') && $('tzpSheet').classList.contains('open') && e.key !== 'Escape') return;
  if (window.TehfizRange && TehfizRange.isOpen && TehfizRange.isOpen()) return;   // the range picker is open
  // Paced: the auto-scroll keys set the pace.
  if (panOpen && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); panOpen = false; mountBars(); return; }
  if (prefs.paced && ex === 'recall') {
    const nm = keyName(e), sl = keyFor('asSlower', 's'), fa = keyFor('asFaster', 'd'), pa = keyFor('asToggle', 'a');
    if (nm && (nm === sl || nm === fa)) { e.preventDefault(); e.stopImmediatePropagation(); if (lineMode()) setSpeed(prefs.lineSpeed + (nm === fa ? 1 : -1)); else setSpeed(prefs.speed + (nm === fa ? speedStep(prefs.speed, true) : -speedStep(prefs.speed, false))); return; }
    if (nm && nm === pa) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) togglePause(); return; }
  }
  if (ex === 'spot') { spotKey(e); return; }
  let did = true;
  switch (e.key) {
    case ' ': case 'ArrowRight': case 'PageDown': case 'Enter': step(); break;
    case 'ArrowDown': case 'f': case 'F': hint(); break;
    case 'ArrowLeft': case 'Backspace': case 'PageUp': back(); break;
    case 'Escape': if ($('tzpSheet') && $('tzpSheet').classList.contains('open')) close(); else finish(); break;
    case 'm': case 'M': chooser(); break;
    default: did = false;
  }
  if (did) { e.preventDefault(); e.stopImmediatePropagation(); }
}

/* ── chrome: the two bars and the summary ───────────────────────────────── */
/* pr13: the bars, tidied (mock-up agreed 15 Dec). Wide screens: ONE row —
   the exercise (▾ = the Practice home), the portion, the counts, Paced (Recall),
   ⚙ and End; with Paced on, a slim row holds only Pause and the speed. Small
   screens: a floating pill top right (exercise · counts · ▶/❚❚ · ⚙ · ✕).
   Everything chosen once and left alone sits in the ⚙ panel, remembered. */
const UNITS = [['word', 'Word'], ['line', 'Line']];
const PW = [['words', 'Words'], ['lead', 'Hint, then word'], ['hints', 'Hints only']];
const HW = [[0.5, '½ s'], [1, '1 s'], [2, '2 s'], [3, '3 s']];
const kbd = (id, d) => `<kbd class="tzp-k">${E(String(keyFor(id, d)).replace('Shift+', '⇧').toUpperCase())}</kbd>`;
let panOpen = false, swallow = false;
const seg = (attr, opts, cur, label) => `<span class="tzp-seg" role="group" aria-label="${label}">${opts.map(([k, n]) => `<button data-${attr}="${k}" aria-pressed="${String(cur) === String(k)}">${n}</button>`).join('')}</span>`;
const onOff = (a, v, label) => `<span class="tzp-seg" role="group" aria-label="${label}"><button data-a="${a}" data-v="0" aria-pressed="${!v}">Off</button><button data-a="${a}" data-v="1" aria-pressed="${!!v}">On</button></span>`;
const panRow = (l, h) => `<div class="tzp-prow"><span class="tzp-pl">${l}</span><span class="tzp-pv">${h}</span></div>`;
function speedHtml(c) {
  const keys = c ? '' : ' ' + kbd('asSlower', 's') + kbd('asFaster', 'd');
  return lineMode()
    ? `<input type="range" min="${LSPEED_MIN}" max="${LSPEED_MAX}" step="1" value="${prefs.lineSpeed}" aria-label="Lines a minute"><span class="tzp-mono" data-o="spd">${prefs.lineSpeed}</span>&nbsp;lines/min${keys}`
    : `<input type="range" min="${SPEED_MIN}" max="${SPEED_MAX}" step="${SPEED_STEP}" value="${prefs.speed}" aria-label="Words a minute"><span class="tzp-mono" data-o="spd">${prefs.speed}</span>&nbsp;words/min${keys}`;
}
function panelHtml(c) {
  const rows = [];
  if (ex === 'spot' && range.drill) {
    rows.push(panRow('Spots', '<span>Your weak spots, the ones due today first</span>'));
    rows.push(panRow('Cue', seg('cue', [[1, '1 line'], [2, '2'], [3, '3'], [5, '5'], [7, '7 lines']], prefs.cue, 'Lines shown before the spot')));
    rows.push(panRow('Then show', '<span>The rest of the spot’s ayah</span>'));
    if (c) rows.push(panRow('So far', `<span class="tzp-pnum"><b>${SP ? SP.n : 0}</b> spot${SP && SP.n === 1 ? '' : 's'} · <b>${SP ? SP.knew : 0}</b> knew · <b>${SP ? SP.needed : 0}</b> needed</span>`));
  } else if (ex === 'spot') {
    rows.push(panRow('Spots from', seg('src', [['weak', 'Weak places'], ['random', 'Random']], prefs.spotSrc, 'Where the spots come from')));
    rows.push(panRow('Cue', seg('cue', [[1, '1 line'], [2, '2'], [3, '3'], [5, '5'], [7, '7 lines']], prefs.cue, 'Lines shown before the spot')));
    rows.push(panRow('Then show', seg('show', [[3, '3 lines'], [5, '5 lines'], ['page', 'Rest of page']], prefs.show, 'How much Show brings out')));
    if (c) rows.push(panRow('So far', `<span class="tzp-pnum"><b>${SP ? SP.n : 0}</b> spot${SP && SP.n === 1 ? '' : 's'} · <b>${SP ? SP.knew : 0}</b> knew · <b>${SP ? SP.needed : 0}</b> needed</span>`));
  } else {
    rows.push(panRow('Reveal', seg('u', UNITS, prefs.unit, 'Reveal a word or a line at a time')));
    if (c) rows.push(panRow('Paced', onOff('paced', prefs.paced, 'Reveal by itself at a set pace')));
    if (prefs.paced) rows.push(panRow('By itself', seg('pw', PW, prefs.pacedWhat, 'What comes by itself')));
    if (prefs.paced && prefs.pacedWhat === 'lead') rows.push(panRow('Wait', seg('hw', HW, +prefs.hintWait, 'Wait between the hint and the word')));
    if (c && prefs.paced) rows.push(panRow('Speed', `<span class="tzp-pace">${speedHtml(true)}</span>`));
    rows.push(panRow('All hints', onOff('first', prefs.allFirst, 'A hint on every hidden word')));
    if (cfg.past) rows.push(panRow('Past mistakes', onOff('past', prefs.past, 'Your marked mistakes, shown on revealed words')));
    if (c) rows.push(panRow('So far', `<span class="tzp-pnum"><b data-o="hn">0</b> hints · <b data-o="pk">0</b> peeks</span>`));
  }
  rows.push(panRow('Portion', `<span class="tzp-plbl">${E(range.label)}</span><button class="tzp-chip" data-a="change">Change…</button>`));
  return `<div class="tzp-pan" role="group" aria-label="Practice settings">${rows.join('')}</div>`;
}
function recallBot(c) {
  return c
    ? `<button class="tzp-btn" data-a="back" aria-label="Step back">↶</button><button class="tzp-btn" data-a="hint">Hint</button><button class="tzp-btn tzp-pri" data-a="next">Reveal</button><button class="tzp-btn" data-a="end" aria-label="End">■</button>`
    : `<span class="tzp-st" data-o="st"></span><span class="tzp-sp"></span><button class="tzp-btn" data-a="back">↶ Step back <kbd>←</kbd></button><button class="tzp-btn" data-a="all">Show all</button><button class="tzp-btn" data-a="hint">Hint <kbd>↓</kbd></button><button class="tzp-btn tzp-pri" data-a="next">Reveal ${prefs.unit === 'line' ? 'line' : 'word'} <kbd>Space</kbd></button>`;
}
function spotBot(c) {
  const open = SP && SP.open;
  const why = SP && SP.key ? (SP.fellBack ? 'No weak places here yet, so random · ' : '') + SP.why + ' · ' + refOf(SP.key) : '';
  return c
    ? (open ? `<button class="tzp-btn" data-a="send" aria-label="End">■</button><button class="tzp-btn" data-a="sno">Needed it</button><button class="tzp-btn tzp-pri" data-a="sok">Knew it</button><button class="tzp-btn" data-a="sskip" aria-label="Next spot">→</button>`
            : `<button class="tzp-btn" data-a="send" aria-label="End">■</button><button class="tzp-btn" data-a="sskip">Skip</button><button class="tzp-btn tzp-pri" data-a="sshow">Show</button><span></span>`)
    : `<span class="tzp-st">${E(why)}</span><span class="tzp-sp"></span>` + (open
      ? `<button class="tzp-btn" data-a="sno">Needed it <kbd>N</kbd></button><button class="tzp-btn tzp-pri" data-a="sok">Knew it <kbd>Space</kbd></button>`
      : `<button class="tzp-btn" data-a="sskip">Skip <kbd>→</kbd></button><button class="tzp-btn tzp-pri" data-a="sshow">Show <kbd>Space</kbd></button>`);
}
function barsHtml() {
  const c = compact(), spot = ex === 'spot', name = spot ? 'Spot drill' : 'Recall', end = spot ? 'send' : 'end';
  let top;
  if (c) {
    const cnt = spot ? `<span class="tzp-fc" aria-label="Knew it, needed it"><b>${SP ? SP.knew : 0}</b>✓ <b>${SP ? SP.needed : 0}</b>✗</span>`
      : `<span class="tzp-fc"><b data-o="hn">0</b> hints</span>`;
    const run = prefs.paced && !paused;
    const pp = spot ? '' : `<button class="tzp-fb" data-a="pp" aria-label="${!prefs.paced ? 'Paced' : paused ? 'Resume' : 'Pause'}" aria-pressed="${run}">${run ? '❚❚' : '▶'}</button>`;
    top = `<div class="tzp-pill2"><button class="tzp-fn" data-a="choose" aria-label="${name}: Practice home">${name}</button>${cnt}${pp}<button class="tzp-fb${panOpen ? ' on' : ''}" data-a="opts" aria-expanded="${panOpen}" aria-label="Settings">⚙</button><button class="tzp-fb" data-a="${end}" aria-label="End">✕</button></div>`;
  } else {
    const counts = spot
      ? `<span class="tzp-cnt"><b class="tzp-mono">${SP ? SP.n : 0}</b> spot${SP && SP.n === 1 ? '' : 's'} · <b class="tzp-mono">${SP ? SP.knew : 0}</b> knew · <b class="tzp-mono">${SP ? SP.needed : 0}</b> needed</span>`
      : `<span class="tzp-cnt"><b class="tzp-mono" data-o="hn">0</b> hints · <b class="tzp-mono" data-o="pk">0</b> peeks</span>`;
    const paced = spot ? '' : `<button class="tzp-chip" data-a="paced" aria-pressed="${prefs.paced}" title="Reveal by itself at a set pace">${prefs.paced ? '● Paced' : '▶ Paced'}</button>`;
    top = `<div class="tzp-row"><button class="tzp-chip tzp-ex" data-a="choose" title="Practice home">${name} ▾</button><span class="tzp-lbl">${E(range.label)}</span><span class="tzp-sp"></span>${counts}${paced}<button class="tzp-chip tzp-gear" data-a="opts" aria-expanded="${panOpen}" aria-label="Settings" title="Settings">⚙</button><button class="tzp-chip" data-a="${end}">End</button></div>`;
    if (!spot && prefs.paced) top += `<div class="tzp-row tzp-pacerow"><span class="tzp-sp"></span><span class="tzp-pace"><button class="tzp-chip tzp-pause" data-a="pause" aria-pressed="${paused}">${paused ? '▶ Resume' : '❚❚ Pause'} ${kbd('asToggle', 'a')}</button>${speedHtml(false)}</span></div>`;
  }
  if (panOpen) top += panelHtml(c);
  return { top, bot: spot ? spotBot(c) : recallBot(c) };
}
function mountBars() {
  let top = $('tzpTop'), bot = $('tzpBot');
  if (!top) { top = document.createElement('div'); top.id = 'tzpTop'; top.className = 'tzp-top'; document.body.appendChild(top); top.addEventListener('click', onBar); top.addEventListener('input', onInput); top.addEventListener('change', onChange); }
  if (!bot) { bot = document.createElement('div'); bot.id = 'tzpBot'; bot.className = 'tzp-bot'; document.body.appendChild(bot); bot.addEventListener('click', onBar); }
  const h = barsHtml();
  top.innerHTML = h.top; bot.innerHTML = h.bot;
  top.classList.toggle('tzp-float', compact());
  document.body.classList.toggle('tzp-compact', compact());
  placeBars();
  status();
  if (ex === 'spot') backSoon();
}
/* pr10: the practice bar sits under the app's own header, which stays usable
   (Menu, View, the juz and page controls), instead of covering it. */
function placeBars() {
  const tb = document.getElementById('topbar'), top = $('tzpTop');
  const r = tb && tb.getClientRects().length ? tb.getBoundingClientRect() : null;
  const h = r && r.bottom > 0 ? Math.round(r.bottom) : 0;
  document.body.style.setProperty('--tzp-hdr', h + 'px');
  if (top) document.body.style.setProperty('--tzp-toph', Math.round(top.getBoundingClientRect().height) + 'px');
}
function status() {
  placeBars();
  const hn = document.querySelector('#tzpTop [data-o="hn"]'); if (hn) hn.textContent = hints.size;
  const pk = document.querySelector('#tzpTop [data-o="pk"]'); if (pk) pk.textContent = peeks.size;
  const st = document.querySelector('#tzpBot [data-o="st"]');
  if (st && range) {
    const nx = nextEl();
    const v = nx ? verseFromAbs(wAbs(nx)) : null;
    st.textContent = finished ? 'Done' : (v ? 'Next: ' + v.surah + ':' + v.ayah : '');
  }
}
function keyName(e) {
  const k = e.key; if (!k || k.length !== 1) return null;
  return /[A-Z]/.test(k) ? 'Shift+' + k : (e.shiftKey && /[a-z]/.test(k) ? 'Shift+' + k.toUpperCase() : k);
}
function keyFor(id, def) {
  try { const a = window.TehfizKeys && TehfizKeys.list().find((x) => x.id === id); return a ? a.key : def; } catch (e) { return def; }
}
function setSpeed(v) {
  let cur;
  if (lineMode()) { cur = prefs.lineSpeed = Math.max(LSPEED_MIN, Math.min(LSPEED_MAX, Math.round(v))); }
  else { if (v > 100) v = Math.round(v / 10) * 10; cur = prefs.speed = Math.max(SPEED_MIN, Math.min(SPEED_MAX, Math.round(v))); }
  savePrefs();
  const s = document.querySelector('#tzpTop [data-o="spd"]'); if (s) s.textContent = cur;
  const r = document.querySelector('#tzpTop input[type=range]'); if (r && +r.value !== cur) r.value = cur;
  pacedRestart();
}
function onInput(e) {
  if (e.target.type !== 'range') return;
  setSpeed(+e.target.value);
}
function onChange(e) { if (e.target.type === 'range') e.target.blur(); }
function setPref(k, v) { prefs[k] = v; savePrefs(); mountBars(); paint(); pacedRestart(); }
function onBar(e) {
  const b = e.target.closest('button'); if (!b) return;
  const pk = { first: 'allFirst', past: 'past', paced: 'paced' }[b.dataset.a];
  if (pk && b.dataset.v != null && !!+b.dataset.v === !!prefs[pk]) return;   // the ⚙ panel's Off / On: already so
  if (b.dataset.u) { setPref('unit', b.dataset.u); return; }
  if (b.dataset.pw) { setPref('pacedWhat', b.dataset.pw); return; }
  if (b.dataset.hw) { setPref('hintWait', +b.dataset.hw); return; }
  const a = b.dataset.a;
  if (a === 'next') step();
  else if (a === 'hint') hint();
  else if (a === 'back') back();
  else if (a === 'all') showAll();
  else if (a === 'end') finish();
  else if (a === 'unit') setPref('unit', prefs.unit === 'line' ? 'word' : 'line');
  else if (a === 'paced') { paused = false; setPref('paced', !prefs.paced); }
  else if (a === 'pause') togglePause();
  else if (a === 'first') { prefs.allFirst = !prefs.allFirst; savePrefs(); mountBars(); paint(); }
  else if (a === 'past') { prefs.past = !prefs.past; savePrefs(); document.body.classList.toggle('tzp-nopast', !prefs.past); mountBars(); }
  else if (a === 'change') change();
  else if (a === 'choose') chooser();
  else if (a === 'opts') { panOpen = !panOpen; mountBars(); }
  else if (a === 'pp') { if (!prefs.paced) { paused = false; setPref('paced', true); } else togglePause(); }
  else if (a === 'sshow') spotShow();
  else if (a === 'sok') spotMark(true);
  else if (a === 'sno') spotMark(false);
  else if (a === 'sskip') spotNext();
  else if (a === 'send') spotFinish();
  if (b.dataset.src) { prefs.spotSrc = b.dataset.src; savePrefs(); spotPool(); spotNext(); }
  if (b.dataset.cue) { prefs.cue = +b.dataset.cue; savePrefs(); spotFrame(); mountBars(); paint(); }
  if (b.dataset.show) { prefs.show = b.dataset.show === 'page' ? 'page' : +b.dataset.show; savePrefs(); spotFrame(); mountBars(); paint(); }
}
/* pr11: the portion picker is TehfizPuzzles' one picker (memorised parts,
   quick buttons, refine, custom stretches); the app's range picker is the
   fallback when that module is not loaded. */
let pzInit = false;
function puzzles() {
  const P = window.TehfizPuzzles;
  if (P && !pzInit) { pzInit = true; P.init({ /* pr20: + player */ app: cfg.app, who: cfg.app === 'teacher' ? null : cfg.who, goVerse: cfg.goVerse, pickRange: cfg.pickRange, mapPages: cfg.mapPages, player: cfg.player }); }
  return P || null;
}
function pickPortion(cur, done) {
  const P = puzzles();
  if (P) P.pickPortion(cur, done); else if (cfg.pickRange) cfg.pickRange(cur, done);
}
function change() {
  if (!cfg.pickRange && !puzzles()) return;
  if (panOpen) { panOpen = false; mountBars(); }
  if (timer) { clearTimeout(timer); timer = null; }
  pickPortion(range.base || range, (r) => { if (r && r.a && r.b) (ex === 'spot' ? startSpot(r) : start(r)); else pacedRestart(); });
}

function sheet() {
  let s = $('tzpSheet');
  if (!s) {
    s = document.createElement('div'); s.id = 'tzpSheet'; s.className = 'tzp-sheet';
    s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true');
    document.body.appendChild(s);
    s.addEventListener('click', (e) => {
      if (e.target === s) { if (chooserOpen) closeChooser(); else close(); return; }
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'again') { const r0 = range.base || range; closeSheet(); start({ a: r0.a, b: r0.b, only: r0.only || null, label: r0.label }); }
      else if (a === 'weak') { closeSheet(); practiseWeak(); }
      else if (a === 'done') close();
      else if (a === 'home') { close(); chooser(); }
      else if (a === 'back') back();
      else if (a === 'tospot') { const r = range; closeSheet(); startSpot(r); }
      else if (a === 'torecall') { const r = range; closeSheet(); start(r); }
      else if (a === 'more') { closeSheet(); SP.done = false; spotNext(); }
      else if (b.dataset.go) { pickFromChooser(b.dataset.go); }
      else if (a === 'cchange') { chooserChange(); }
    });
  }
  return s;
}
function closeSheet() { const s = $('tzpSheet'); if (s) { s.classList.remove('open'); s.innerHTML = ''; } }
function list(map) {
  return [...map.entries()].sort((x, y) => x[0] - y[0])
    .map(([k, t]) => `<span class="tzp-w"><span dir="rtl">${E(t)}</span><small>${E(refOf(k))}</small></span>`).join('');
}
function finish() {
  if (!on || finished) return;
  finished = true;
  if (timer) { clearTimeout(timer); timer = null; }
  const secs = t0 ? Math.max(1, Math.round((Date.now() - t0) / 1000)) : 0;
  const n = rangeWords().length;
  log({ kind: 'practice', label: range.label, a: range.a, b: range.b, secs, words: n, pgs: revealedPages(),
        hints: [...hints.keys()].map(refOfKey), peeks: [...peeks.keys()].map(refOfKey) });
  const pl = (x, w) => x + ' ' + w + (x === 1 ? '' : 's');
  const time = secs >= 60 ? Math.floor(secs / 60) + ' min ' + (secs % 60) + ' s' : secs + ' s';
  const weak = new Set([...hints.keys(), ...peeks.keys()].map((k) => Math.floor(k / 1000)));
  const s = sheet();
  s.innerHTML = `<div class="tzp-card">
    <h3>${E(range.label)}</h3>
    <p class="tzp-sub">${E(time)} · ${pl(hints.size, 'hint')} · ${pl(peeks.size, 'peek')}</p>
    ${peeks.size ? `<div class="tzp-h4">Peeked at</div><div class="tzp-ws">${list(peeks)}</div>` : ''}
    ${hints.size ? `<div class="tzp-h4">Hint taken</div><div class="tzp-ws">${list(hintText)}</div>` : ''}
    ${!hints.size && !peeks.size ? '<p class="tzp-clean">No hints and no peeks: clean from memory.</p>' : ''}
    <div class="tzp-acts">
      <button class="tzp-btn tzp-pri" data-a="again">Practise again</button>
      ${weak.size ? `<button class="tzp-btn" data-a="weak">Just those ${weak.size === 1 ? 'verse' : weak.size + ' verses'}</button>` : ''}
      <button class="tzp-btn" data-a="tospot">Spot drill</button>
      <button class="tzp-btn" data-a="back">↶ Step back</button>
      <button class="tzp-btn" data-a="home">Practice home</button>
      <button class="tzp-btn" data-a="done">Done</button>
    </div></div>`;
  s.classList.add('open');
  status();
  const f = s.querySelector('[data-a="again"]'); if (f) f.focus();
}
function refOfKey(k) { return refOf(k) + ':' + (k % 1000); }
function practiseWeak() {
  const only = new Set([...hints.keys(), ...peeks.keys()].map((k) => Math.floor(k / 1000)));
  if (!only.size) return;
  const a = Math.min(...only), b = Math.max(...only);
  const base = range.base || { a: range.a, b: range.b, label: range.label, only: range.only };
  start({ a, b, only, label: 'The verses you needed help with', base });
}
function log(entry) {
  try {
    const arr = JSON.parse(localStorage.getItem(K_LOG) || '[]');
    arr.push(Object.assign({ at: Date.now(), app: cfg.app, who: cfg.who ? cfg.who() : null }, entry));
    localStorage.setItem(K_LOG, JSON.stringify(arr.slice(-LOG_MAX)));
  } catch (e) { /* full or private: the run still happened */ }
  syncSoon(true);
}

/* pr17: practice reaching the teacher. Only where the app gives cfg.sync (the viewer, when paired):
   runs not sent yet and spots changed since the last send go up in one call (numbers and Quran
   positions only); the reply brings the teacher's decisions (clear / keep), which win over the
   device's copy. Nothing sent stays queued here until a call goes through. */
const K_SYNC = 'tehfiz_practice_sync';   // {since: server time of the last reply, spotT: newest spot change sent, sent: [run ids]}
let syncing = false, syncT = 0, syncTimer = 0;
const pulled = new Set();   // pr21: records whose spots were fetched since the app opened
function changed() { try { window.dispatchEvent(new CustomEvent('tehfiz-practice')); } catch (e) { /* no listeners */ } }
function syncState() { try { const o = JSON.parse(localStorage.getItem(keyFor_(K_SYNC)) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function syncSoon(now) {
  if (!cfg.sync) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncPractice().catch(() => {}); }, now ? 1500 : 8000);
}
function runId(x) { return String(x.at) + (x.kind === 'spot' ? 's' : 'r'); }
async function syncPractice(force) {
  if (!cfg.sync || syncing) return null;
  // pr18: a call within 20 s of the last one waits for the rest of the 20 s instead of being dropped
  // (before, a run ending soon after start-up stayed on the device until the app was next opened)
  if (!force && Date.now() - syncT < 20000) { clearTimeout(syncTimer); syncTimer = setTimeout(() => { syncPractice().catch(() => {}); }, 20000 - (Date.now() - syncT) + 200); return null; }
  syncing = true; syncT = Date.now();
  try {
    const me = cfg.who ? cfg.who() : null;
    const S = syncState(), sent = new Set(S.sent || []);
    const runs = logEntries().filter((x) => (x.kind === 'practice' || x.kind === 'spot') && !sent.has(runId(x))).slice(-200).map((x) => ({
      id: runId(x), at: x.at, kind: x.kind === 'spot' ? 'spot' : 'recall', secs: Math.round(+x.secs || 0), label: x.label || '',
      pages: entryPages(x), spots: x.spots, knew: x.knew, peeks: (x.peeks || []).length, hints: (x.hints || []).length,
    }));
    const st = spotStats(), spotT = S.spotT || 0;
    let maxT = spotT;
    const spots = Object.entries(st).filter(([, x]) => x && (x.t || 0) > spotT).slice(0, 600).map(([ref, x]) => {
      spotNorm(x); maxT = Math.max(maxT, x.t || 0);
      return { ref, s: x.s, due: x.due, st: x.st || null, ts: x.ts, by: x.by, k: x.k || 0, n: x.n || 0, t: x.t || Date.now() };
    });
    /* pr21: once per record after the app opens, the spots other devices sent come back too, so what a
       child practised on their own phone is not still due on their parent's. The newer change wins. */
    const pull = !pulled.has(me);
    const res = await cfg.sync({ runs, spots, since: S.since || 0, ...(pull ? { pull: 1 } : {}) });
    if (!res || !res.ok) return null;
    if ((cfg.who ? cfg.who() : null) !== me) { syncT = 0; syncSoon(true); return null; }   // another record was opened meanwhile
    runs.forEach((r) => sent.add(r.id));
    // decisions: the teacher's clear / keep, newest last
    let news = false;
    const st2 = spotStats();
    if (pull && Array.isArray(res.history) && addRuns(res.history, me)) news = true;   // pr22
    if (pull && Array.isArray(res.all)) {
      pulled.add(me);
      const day = new Date().toDateString();
      res.all.forEach((r) => {
        const x = st2[r.ref];
        if (x && (x.t || 0) >= r.updated_at) return;
        const on = new Date(r.updated_at).toDateString();
        st2[r.ref] = { k: r.knew || 0, n: r.needed || 0, t: r.updated_at, s: r.step || 1, due: r.due, st: r.state || undefined,
          ts: r.state_at || undefined, by: r.cleared_by || undefined, dec: r.decided_at || (x && x.dec) || undefined, d: on === day && !r.decided_at ? day : null };
        news = true;
      });
    }
    (res.decisions || []).forEach((d) => {
      const x = spotNorm(st2[d.ref] || { k: 0, n: 0 });
      if ((x.dec || 0) >= d.decided_at) return;
      if (d.decision === 'clear') { x.st = 'cleared'; x.by = 'teacher'; x.ts = d.decided_at; x.due = null; }
      else { x.st = undefined; x.ts = undefined; x.by = undefined; x.s = 1; x.due = dayStart(Date.now()); x.d = null; }
      x.dec = d.decided_at; st2[d.ref] = x; news = true;
    });
    if (news) saveStats(st2);
    try { localStorage.setItem(keyFor_(K_SYNC), JSON.stringify({ since: res.now || S.since || 0, spotT: maxT, sent: [...sent].slice(-400) })); } catch (e) { /* full */ }
    if (news) redrawHome();
    return res;
  } finally { syncing = false; }
}

/* pr22: runs made on this person's other devices. How many hints and peeks is known, not where. */
function addRuns(rows, me) {
  let arr = []; try { arr = JSON.parse(localStorage.getItem(K_LOG) || '[]'); } catch (e) { arr = []; }
  if (!Array.isArray(arr)) arr = [];
  const S = syncState(), sent = new Set(S.sent || []), have = new Set(logEntries().map(runId)), many = (n) => new Array(Math.min(500, +n || 0)).fill('');
  const add = rows.filter((r) => r && r.at && !have.has(r.id));
  rows.forEach((r) => sent.add(r.id));
  add.forEach((r) => arr.push({ at: r.at, app: cfg.app, who: me, kind: r.kind === 'spot' ? 'spot' : 'practice', label: r.label || '', secs: r.secs || 0, pgs: r.pages || [],
    ...(r.kind === 'spot' ? { spots: r.spots || 0, knew: r.knew || 0 } : { hints: many(r.hints), peeks: many(r.peeks) }) }));
  if (!add.length) return false;
  arr.sort((a, b) => a.at - b.at);
  try { localStorage.setItem(K_LOG, JSON.stringify(arr.slice(-LOG_MAX))); } catch (e) { return false; }
  return true;
}

/* ── open / close ────────────────────────────────────────────────────────── */
async function start(r) {
  if (!r || !r.a || !r.b) return;
  injectCss();
  if (cfg.isMushaf && !cfg.isMushaf()) { if (typeof showToast === 'function') showToast('Practice works on the mushaf'); return; }
  if (typeof stopAutoScroll === 'function') { try { stopAutoScroll(); } catch (e) { /* not running */ } }
  if (on) clearPaint();
  range = { a: Math.min(r.a, r.b), b: Math.max(r.a, r.b), only: r.only || null, label: r.label || labelFor(Math.min(r.a, r.b), Math.max(r.a, r.b)), base: r.base || null };
  if (!r.base) lastRange = { a: range.a, b: range.b, only: range.only, label: range.label };
  ex = 'recall'; SP = null; chooserOpen = false;
  on = true; finished = false;
  cursor = range.a * 1000; history = []; hints = new Set(); peeks = new Map(); hintText = new Map(); t0 = 0; hintTo = 0; paused = false;
  closeSheet();
  document.body.classList.add('tzp-on');
  document.body.classList.toggle('tzp-nopast', !(cfg.past && prefs.past));
  mountBars();
  if (!mo) { mo = new MutationObserver(() => { if (on) repaintSoon(); }); }
  mo.observe(document.body, { childList: true, subtree: true });
  paint();
  // pr10: go to the start of the range, even when another part of it is what is loaded (a whole-Quran range)
  const k0 = (range.only ? Math.min(...range.only) : range.a) * 1000 + 1;
  let first = findKey(k0);
  if (!first) { first = await reach(k0); if (!on || ex !== 'recall') return; paint(); }
  if (first) {
    await settled(first, 3000); if (!on || ex !== 'recall') return;
    follow(nextEl());
    // a jump still landing elsewhere can carry the page away again: check, and put it right without animation
    setTimeout(() => { if (on && ex === 'recall') { const nx = nextEl(); const r = nx && nx.getBoundingClientRect(); if (r && (r.bottom < 0 || r.top > innerHeight)) nx.scrollIntoView({ block: 'center' }); } }, 900);
  }
  pacedRestart();
}
async function open(r) {
  if (r) { start(r); return; }
  chooser();
}
function close() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (on && !finished && t0) {
    log({ kind: 'practice', label: range.label, a: range.a, b: range.b, secs: Math.round((Date.now() - t0) / 1000), words: rangeWords().length, pgs: revealedPages(),
          hints: [...hints.keys()].map(refOfKey), peeks: [...peeks.keys()].map(refOfKey), unfinished: true });
  }
  if (on && ex === 'spot' && SP && SP.n && !SP.logged) spotLog();
  on = false; finished = false; SP = null;
  if (mo) mo.disconnect();
  clearPaint();
  closeSheet();
  ['tzpTop', 'tzpBot', 'tzpBack'].forEach((id) => { const x = $(id); if (x) x.remove(); });
  document.body.classList.remove('tzp-on', 'tzp-nopast', 'tzp-compact');
  document.body.style.removeProperty('--tzp-hdr'); document.body.style.removeProperty('--tzp-toph');
}

/* ── pr13: the Practice home (M) ─────────────────────────────────────────────
   Serious and plain: the portion and the two exercises at the top, then how it
   is going, worked out from this device's practice log (tehfiz_practice_log):
   days practised this week (a day = 5 minutes or more of Recall or Spot
   drill; puzzles don't count), time, pages gone over, Knew it % in Spot
   drill; a calendar of minutes a day; when each juz was last revised (the
   app's lessons count too, cfg.lessons); the weak spots, worst first; and the
   log itself. A weak spot leaves the list once it is known three times in a
   row on different days. */
const EXES = [['recall', 'Recall', 'The words are hidden. Bring them back one at a time as you recite, with hints, peeks and a paced mode.'],
              ['spot', 'Spot drill', 'A line is shown. Recite what comes next, then say honestly whether you knew it.']];
const DAY_MIN = 300;   // a practice day: five minutes or more
const WEAK_N = 12;
const pad2 = (n) => (n < 10 ? '0' : '') + n;
const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const weekStart = (t) => { const d = new Date(dayStart(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };   // Monday
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const sname = (s) => (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[s - 1]) || ('Surah ' + s);
function pageOfAbs(v) {   // the page a verse starts on
  let lo = 0, hi = PAGE_FIRST_VERSE_ABS.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (PAGE_FIRST_VERSE_ABS[m] <= v) lo = m; else hi = m - 1; }
  return lo + 1;
}
const juzOfPage = (p) => { let j = 1; for (let i = 0; i < 30; i++) if (JUZ_PAGES[i] <= p) j = i + 1; return j; };
function pagesIn(a, b, only) { const s = new Set(); for (let v = a; v <= b; v++) if (!only || only.has(v)) s.add(pageOfAbs(v)); return s; }
function fmtDur(s) {
  s = Math.round(+s || 0);
  if (s < 60) return s + ' s';
  const m = Math.round(s / 60);
  return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h ' + pad2(m % 60) + 'm';
}
function fmtWhen(t) {
  const d = new Date(t), now = Date.now(), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  if (dayStart(t) === dayStart(now)) return 'Today ' + hm;
  if (dayStart(t) === dayStart(addDays(now, -1))) return 'Yesterday ' + hm;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
function logEntries() {
  let arr = [];
  try { arr = JSON.parse(localStorage.getItem(K_LOG) || '[]'); } catch (e) { arr = []; }
  let me = null; try { me = cfg.who ? cfg.who() : null; } catch (e) { me = null; }
  return (Array.isArray(arr) ? arr : []).filter((x) => x && x.at && (!me || (x.who ? x.who === me : (x.app || 'viewer') === cfg.app)));   // pr22: a teacher's own runs are not the student's
}
// the pages a run went over: kept since pr13; older runs are worked out as well as they can be
function entryPages(x) {
  if (Array.isArray(x.pgs)) return x.pgs;
  if (x.kind === 'practice' && !x.unfinished && x.a && x.b && pageOfAbs(x.b) - pageOfAbs(x.a) <= 40) return [...pagesIn(x.a, x.b, null)];
  if (x.kind === 'spot') return [...new Set((x.needed || []).map((r) => { const k = refToKey(r); return k ? pageOfAbs(Math.floor(k / 1000)) : 0; }).filter(Boolean))];
  return [];
}
function revealedPages() {
  if (!range) return [];
  const hi = Math.min(range.b, Math.floor((cursor - 1) / 1000));
  return hi >= range.a ? [...pagesIn(range.a, hi, range.only)] : [];
}
function mapStr() {
  let p = null; try { p = cfg.mapPages ? cfg.mapPages() : null; } catch (e) { p = null; }
  return (typeof p === 'string' && p.length === 1208 && /[orn]/.test(p)) ? p : null;
}
function memJuz() {   // juz with anything memorised, from the map; null when there is no map
  const m = mapStr(); if (!m) return null;
  const out = new Array(31).fill(false);
  for (let h = 0; h < 1208; h++) if (m[h] !== '-') out[juzOfPage(Math.floor(h / 2) + 1)] = true;
  return out;
}
function juzLast(L) {
  const last = new Array(31).fill(0);
  L.forEach((x) => { if (x.kind !== 'practice' && x.kind !== 'spot') return; entryPages(x).forEach((p) => { const j = juzOfPage(p); if (x.at > last[j]) last[j] = x.at; }); });
  let ls = []; try { ls = cfg.lessons ? (cfg.lessons() || []) : []; } catch (e) { ls = []; }
  ls.forEach((l) => {
    if (!l || !l.at || !l.a || !l.b) return;
    const j0 = juzOfPage(pageOfAbs(Math.min(l.a, l.b))), j1 = juzOfPage(pageOfAbs(Math.max(l.a, l.b)));
    for (let j = j0; j <= j1; j++) if (l.at > last[j]) last[j] = +l.at;
  });
  return last;
}
// Weak places in R, each {key, w, why, tags:{t teacher-marked, n needed, p peeked, h hint}}. Recent ones count more.
function weakCandidates(R) {
  const pool = new Map(), stats = spotStats(), now = Date.now();
  const inR = (v) => v >= R.a && v <= R.b && (!R.only || R.only.has(v));
  const rw = (at) => (at ? Math.pow(0.5, Math.max(0, (now - at) / 864e5) / 30) + 0.25 : 1);
  const add = (key, w, why, tag, n) => {
    if (!key || !inR(Math.floor(key / 1000))) return;
    let c = pool.get(key);
    if (!c) { c = { key, w: 0, why, tags: { t: 0, n: 0, p: 0, h: 0 } }; pool.set(key, c); }
    c.w += w; c.tags[tag] += n || 1;
  };
  const back2 = (k) => { const pos = k % 1000; return k - Math.min(2, Math.max(0, pos - 1)); };
  let reset = false;
  Object.values(stats).forEach(spotNorm);
  (cfg.weakPlaces ? (cfg.weakPlaces(R) || []) : []).forEach((p) => {
    const k = back2(absVerse(p.s, p.a) * 1000 + (p.pos || 1));
    const st = stats[refOf(k) + ':' + (k % 1000)];
    if (st && st.st && p.at && p.at > (st.ts || 0)) { st.st = undefined; st.ts = undefined; st.s = 1; st.due = null; reset = true; }   // pr16: marked wrong again after it was cleared
    add(k, p.w || 1, p.why || 'Marked wrong before', 't');
  });
  // pr17 (Emad): a ready spot that a later lesson went over with no mistake marked there clears by itself
  if (cfg.app !== 'teacher' && cfg.lessons) {
    let L = null; try { L = cfg.lessons() || []; } catch (e) { L = []; }
    Object.entries(stats).forEach(([ref, st]) => {
      if (!st || st.st !== 'ready') return;
      const k = refToKey(ref), v = k ? Math.floor(k / 1000) : 0;
      const hit = L.find((l) => l.at > (st.ts || 0) && v >= l.a && v <= l.b);
      if (hit) { st.st = 'cleared'; st.by = 'lesson'; st.ts = hit.at; st.t = Date.now(); reset = true; }
    });
  }
  if (reset) saveStats(stats);
  logEntries().forEach((x) => {
    const f = rw(x.at);
    (x.peeks || []).forEach((ref) => { const k = refToKey(ref); if (k) add(back2(k), f, 'You peeked here', 'p'); });
    (x.hints || []).forEach((ref) => { const k = refToKey(ref); if (k) add(back2(k), 0.6 * f, 'You took a hint here', 'h'); });
  });
  Object.entries(stats).forEach(([ref, st]) => { if (st.n) add(refToKey(ref), 0.5, 'You needed it here', 'n', st.n); });
  return { pool, stats };
}
let homeReady = [];
function weakTop(max) {
  const { pool, stats } = weakCandidates({ a: 1, b: 6236, only: null });
  const byV = new Map(), ready = new Map(), now = Date.now();
  pool.forEach((c) => {
    const st = stats[refOf(c.key) + ':' + (c.key % 1000)];
    const v = Math.floor(c.key / 1000);
    if (st && st.st) { if (st.st === 'ready' && !ready.has(v)) ready.set(v, { key: c.key, ts: st.ts || 0 }); return; }   // pr16: past the 7-day review
    const score = c.w * (st ? (1 + 1.5 * (st.n || 0)) / (1 + (st.k || 0)) : 1);
    const due = st ? spotDue(st) : 0, o = byV.get(v);
    if (!o) byV.set(v, { key: c.key, score, due, tags: Object.assign({}, c.tags) });
    else { o.score += score; o.due = Math.min(o.due, due); Object.keys(o.tags).forEach((k) => { o.tags[k] += c.tags[k]; }); }
  });
  homeReady = [...ready.values()].sort((x, y) => y.ts - x.ts);
  const today = dayStart(now);
  // due ones first (most needed first), then by date
  return [...byV.values()].sort((x, y) => ((x.due <= today ? 0 : 1) - (y.due <= today ? 0 : 1)) || (x.due <= today ? y.score - x.score : (x.due - y.due) || (y.score - x.score))).slice(0, max);
}
function weakRange(list) {
  const only = new Set(list.map((c) => Math.floor(c.key / 1000)));
  if (!only.size) return null;
  return { a: Math.min(...only), b: Math.max(...only), only, label: 'Your weak spots (' + only.size + ')', drill: true };
}

let homeR = null, homeWeak = [];
function curPortion() {
  const P0 = puzzles();
  return (on && range && !range.base && !range.drill) ? range : (lastRange || (cfg.defaultRange ? cfg.defaultRange() : null) || (P0 && P0.defaultPortion ? P0.defaultPortion() : null));
}
function calHtml(days, now) {
  const w0 = weekStart(now), start = addDays(w0, -25 * 7), today = dayStart(now);
  const lvl = (s) => (!s ? 0 : s < DAY_MIN ? 1 : s < 900 ? 2 : s < 1800 ? 3 : 4);
  let cells = ['M', '', 'W', '', 'F', '', 'S'].map((d) => `<em>${d}</em>`).join('');
  for (let i = 0; i < 26 * 7; i++) {
    const t = addDays(start, i), d = days.get(dayKey(t)), s = d ? d.secs : 0;
    if (t > today) { cells += '<i class="fut"></i>'; continue; }
    const lab = new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + (s ? fmtDur(s) + ' · ' + [...d.kinds].map((k) => (k === 'spot' ? 'Spot drill' : 'Recall')).join(', ') : 'no practice');
    cells += `<i data-l="${lvl(s)}"${t === today ? ' class="today"' : ''} title="${E(lab)}"></i>`;
  }
  return `<div class="tzp-cal" role="img" aria-label="Minutes practised each day, last 26 weeks">${cells}</div>`;
}
function homeHtml() {
  const L = logEntries(), now = Date.now(), w0 = weekStart(now), w1 = addDays(w0, -7);
  const P = L.filter((x) => x.kind === 'practice' || x.kind === 'spot');
  const days = new Map();
  P.forEach((x) => { const k = dayKey(x.at); const d = days.get(k) || { secs: 0, kinds: new Set() }; d.secs += +x.secs || 0; d.kinds.add(x.kind); days.set(k, d); });
  const inWk = (x, w) => x.at >= w && x.at < addDays(w, 7);
  const daysIn = (w) => { let n = 0; for (let i = 0; i < 7; i++) { const d = days.get(dayKey(addDays(w, i))); if (d && d.secs >= DAY_MIN) n++; } return n; };
  const secsIn = (w) => P.filter((x) => inWk(x, w)).reduce((t, x) => t + (+x.secs || 0), 0);
  const pagesWk = (w) => { const s = new Set(); P.filter((x) => inWk(x, w)).forEach((x) => entryPages(x).forEach((p) => s.add(p))); return s.size; };
  const knewIn = (w) => { let k = 0, n = 0; P.filter((x) => x.kind === 'spot' && inWk(x, w)).forEach((x) => { k += +x.knew || 0; n += +x.spots || 0; }); return n ? Math.round(k / n * 100) : null; };
  const k0 = knewIn(w0), k1 = knewIn(w1);
  const r = homeR;
  homeWeak = weakTop(WEAK_N);
  const today = dayStart(now), dueN = homeWeak.filter((c) => c.due <= today).length;
  const dueTxt = (d) => (d <= today ? 'Due today' : d <= addDays(today, 1) ? 'Tomorrow' : 'Due ' + new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }));
  const card = (k, n, d, i) => `<button class="tzp-ccard${prefs.last === k ? ' last' : ''}" data-go="${k}"><kbd class="tzp-k2">${i}</kbd><span><b>${n}</b><small>${d}</small></span></button>`;
  const resume = on && !finished ? `<div class="tzp-resume"><span>${ex === 'spot' ? 'Spot drill' : 'Recall'} in progress · ${E(range.label)}</span><span class="tzp-sp"></span><button class="tzp-btn tzp-sm tzp-pri" data-a="resume">Back to it <kbd>Esc</kbd></button></div>` : '';
  const start = `<div class="tzp-hcard tzp-start">${resume}
      <div class="tzp-crange"><span>${r ? E(r.label || labelFor(r.a, r.b)) : 'Choose a portion first'}</span><button class="tzp-btn tzp-sm" data-a="cchange">${r ? 'Change' : 'Choose'}</button></div>
      ${EXES.map(([k, n, d], i) => card(k, n, d, i + 1)).join('')}
      <button class="tzp-ccard tzp-weakgo" data-go="weak" ${homeWeak.length ? '' : 'disabled'}><kbd class="tzp-k2">3</kbd><span><b>Drill my weak spots</b><small>${homeWeak.length ? 'A Spot drill over the ' + (homeWeak.length === 1 ? 'one place' : homeWeak.length + ' places') + ' below, the ones due today first.' : 'Nothing to drill yet. Places you needed help with show up here.'}</small></span></button>
    </div>`;
  const tile = (lab, big, sub) => `<div class="tzp-tile"><span>${lab}</span><b>${big}</b><small>${sub}</small></div>`;
  const tiles = `<div class="tzp-tiles">
      ${tile('Days practised', daysIn(w0) + '<small> of 7</small>', 'this week · ' + daysIn(w1) + ' last week')}
      ${tile('Time', fmtDur(secsIn(w0)), 'this week · ' + fmtDur(secsIn(w1)) + ' last week')}
      ${tile('Pages gone over', pagesWk(w0), 'this week · ' + pagesWk(w1) + ' last week')}
      ${tile('Knew it', k0 == null ? '–' : k0 + '%', 'of drill spots' + (k1 == null ? '' : ' · ' + k1 + '% last week'))}
    </div>`;
  const cal = `<div class="tzp-hcard"><div class="tzp-hrow"><h3>How often</h3><span class="tzp-sp"></span><span class="tzp-scale">less <i data-l="0"></i><i data-l="1"></i><i data-l="2"></i><i data-l="3"></i><i data-l="4"></i> more</span></div>
      ${calHtml(days, now)}<p class="tzp-note">Each square is a day. A day counts as practised from 5 minutes of Recall or Spot drill. Hover or press a square for its minutes.</p></div>`;
  const last = juzLast(L), mem = memJuz();
  const stale = [];
  let jz = '';
  for (let j = 1; j <= 30; j++) {
    const t = last[j], age = t ? (now - t) / 864e5 : Infinity, m = mem ? mem[j] : !!t;
    let cls = age < 7 ? 'f0' : age < 14 ? 'f1' : age < 21 ? 'f2' : age <= 30 ? 'f3' : '';
    if (!cls) { if (mem && m) { cls = 'stale'; stale.push(j); } else cls = t ? 'old' : 'no'; }
    const tip = 'Juz ' + j + ': ' + (t ? 'last gone over ' + new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (age < 1 ? ' (today)' : ' (' + Math.floor(age) + ' day' + (Math.floor(age) === 1 ? '' : 's') + ' ago)') : 'not gone over yet') + (mem && m ? '' : mem ? ' · not memorised' : '');
    jz += `<button class="tzp-jz ${cls}" data-jz="${j}" title="${E(tip)}" aria-label="${E(tip)}">${j}</button>`;
  }
  const ands = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const fresh = `<div class="tzp-hcard"><h3>When each juz was last revised</h3><div class="tzp-jmap">${jz}</div>
      <div class="tzp-hrow tzp-note"><span><i class="tzp-sw f0"></i> this week</span><span><i class="tzp-sw f2"></i> 2–3 weeks</span>${mem ? '<span><i class="tzp-sw stale"></i> memorised, not for a month</span>' : ''}</div>
      <p class="tzp-note">${cfg.lessons ? 'Counts your lessons and your own practice. ' : 'Counts your own practice. '}${stale.length ? (stale.length > 6 ? stale.length + ' memorised juz' : 'Juz ' + ands(stale)) + ' haven’t been gone over in a month. ' : ''}Tap a juz to make it the portion.</p></div>`;
  const tagHtml = (t) => [t.t ? `<span class="tzp-tag dark">${cfg.app === 'teacher' ? 'Marked' : 'Teacher marked'}${t.t > 1 ? ' ×' + t.t : ''}</span>` : '',
    t.n ? `<span class="tzp-tag">Needed${t.n > 1 ? ' ×' + t.n : ''}</span>` : '', t.p ? `<span class="tzp-tag">Peeked${t.p > 1 ? ' ×' + t.p : ''}</span>` : '',
    t.h ? `<span class="tzp-tag">Hint${t.h > 1 ? ' ×' + t.h : ''}</span>` : ''].join('');
  const weak = `<div class="tzp-hcard"><div class="tzp-hrow"><h3>Weak spots that need attention</h3><span class="tzp-sp"></span>${homeWeak.length ? `<button class="tzp-btn tzp-sm tzp-pri" data-go="weak">Drill ${homeWeak.length === 1 ? 'it' : 'these ' + homeWeak.length}</button>` : ''}</div>
      ${dueN ? `<div class="tzp-due"><b>Due today: ${dueN}</b></div>` : ''}
      ${homeWeak.length ? `<div class="tzp-weak">${homeWeak.map((c) => { const v = verseFromAbs(Math.floor(c.key / 1000)); return `<div class="tzp-wrow"><span class="tzp-wref"><b>${E(sname(v.surah))}</b> ${v.surah}:${v.ayah}</span><span class="tzp-wtags">${tagHtml(c.tags)}</span><span class="tzp-wdue${c.due <= today ? ' now' : ''}">${E(dueTxt(c.due))}</span><button class="tzp-btn tzp-sm" data-gov="${v.surah}:${v.ayah}">Go</button></div>`; }).join('')}</div>`
        : '<p class="tzp-clean">No weak spots right now.</p>'}
      ${homeReady.length && cfg.app !== 'teacher' ? `<div class="tzp-ready"><b>Ready for your teacher to check: ${homeReady.length}</b><span class="tzp-note">${homeReady.slice(0, 8).map((c) => { const v = verseFromAbs(Math.floor(c.key / 1000)); return v.surah + ':' + v.ayah; }).join(', ')}${homeReady.length > 8 ? ' …' : ''}</span></div>` : ''}
      <p class="tzp-note">Ranked from ${cfg.weakPlaces ? 'what your teacher marked and ' : ''}what you needed in practice, with recent ones counting more. A spot comes back the next day, then after 3 days, then after 7; Needed it starts it again. ${cfg.app === 'teacher' ? 'Known after 7 days, it leaves the list.' : 'Known after 7 days, it waits for your teacher to check it.'}</p></div>`;
  const recent = P.filter((x) => x.at >= addDays(dayStart(now), -29)).slice().reverse();
  const res = (x) => (x.kind === 'spot'
    ? (x.spots ? (x.knew || 0) + ' of ' + x.spots + ' knew' : 'no spots')
    : ((x.hints || []).length || (x.peeks || []).length ? [(x.hints || []).length ? (x.hints.length + ' hint' + (x.hints.length === 1 ? '' : 's')) : '', (x.peeks || []).length ? (x.peeks.length + ' peek' + (x.peeks.length === 1 ? '' : 's')) : ''].filter(Boolean).join(' · ') : 'clean')) + (x.unfinished ? ' · stopped' : '');
  const logT = `<div class="tzp-hcard"><div class="tzp-hrow"><h3>Practice log</h3><span class="tzp-sp"></span><span class="tzp-note">Last 30 days · ${recent.length} session${recent.length === 1 ? '' : 's'}</span></div>
      ${recent.length ? `<div class="tzp-tblw"><table class="tzp-tbl"><tr><th>When</th><th>Exercise</th><th>Portion</th><th class="n">Time</th><th class="n">Result</th></tr>
        ${recent.slice(0, 40).map((x) => `<tr><td>${E(fmtWhen(x.at))}</td><td>${x.kind === 'spot' ? 'Spot drill' : 'Recall'}</td><td>${E(x.label || '')}</td><td class="n">${E(fmtDur(x.secs))}</td><td class="n">${E(res(x))}</td></tr>`).join('')}</table></div>`
        : '<p class="tzp-note">Nothing yet. Runs of Recall and Spot drill show up here.</p>'}</div>`;
  return `<div class="tzp-htop"><div class="tzp-htopin"><b>Practice</b><span class="tzp-sp"></span><kbd class="tzp-k">Esc</kbd><button class="tzp-hx" data-a="hclose" aria-label="Close">✕</button></div></div>
    <div class="tzp-hframe">
      <div class="tzp-hcols">${start}<div class="tzp-hstack">${tiles}${cal}</div></div>
      <div class="tzp-hcols">${fresh}${weak}</div>
      ${logT}
    </div>`;
}
function homeEl() {
  let h = $('tzpHome');
  if (!h) {
    h = document.createElement('div'); h.id = 'tzpHome'; h.className = 'tzp-home';
    h.setAttribute('role', 'dialog'); h.setAttribute('aria-modal', 'true'); h.setAttribute('aria-label', 'Practice');
    document.body.appendChild(h);
    h.addEventListener('click', onHomeClick);
  }
  return h;
}
function chooser() {   // the Practice home (the old name is kept: other code calls it)
  injectCss();
  if (timer) { clearTimeout(timer); timer = null; }
  panOpen = false;
  homeR = curPortion();
  chooserOpen = true;
  const h = homeEl();
  h.innerHTML = homeHtml();
  h.classList.add('open');
  document.body.classList.add('tzp-homeon');
  const f = h.querySelector('.tzp-ccard.last') || h.querySelector('.tzp-ccard');
  if (f) f.focus({ preventScroll: true });
}
function redrawHome() { const h = $('tzpHome'); if (h && chooserOpen) { const y = h.scrollTop; h.innerHTML = homeHtml(); h.scrollTop = y; } }
function onHomeClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'hclose' || a === 'resume') { closeChooser(); return; }
  if (a === 'cchange') { chooserChange(); return; }
  if (b.dataset.go) { pickFromChooser(b.dataset.go); return; }
  if (b.dataset.jz) {
    const j = +b.dataset.jz, P = puzzles();
    const r = (P && P.portionOfJuz) ? P.portionOfJuz(j) : null;
    const a0 = PAGE_FIRST_VERSE_ABS[JUZ_PAGES[j - 1] - 1], b0 = j === 30 ? 6236 : PAGE_FIRST_VERSE_ABS[JUZ_PAGES[j] - 1] - 1;
    lastRange = r || { a: a0, b: b0, only: null, label: 'Juz ' + j };
    homeR = lastRange; redrawHome();
    const f = $('tzpHome').querySelector('.tzp-ccard'); if (f) f.focus({ preventScroll: true });
    return;
  }
  if (b.dataset.gov) { const [s, v] = b.dataset.gov.split(':').map(Number); closeChooser(); if (on) close(); if (cfg.goVerse) cfg.goVerse(s, v); }
}
function chooserRange() { return homeR; }
function closeChooser() {
  chooserOpen = false;
  const h = $('tzpHome'); if (h) { h.classList.remove('open'); h.innerHTML = ''; }
  document.body.classList.remove('tzp-homeon');
  if (on) { mountBars(); pacedRestart(); }
}
function pickFromChooser(k) {
  if (k === 'weak') { const r = weakRange(homeWeak); if (!r) return; chooserOpen = false; closeChooser(); startSpot(r); return; }
  const r = chooserRange();
  prefs.last = k; savePrefs();
  if (!r) { chooserChange(k); return; }   // no portion yet: choose one, then straight in
  closeChooser();
  go(k, r);
}
function go(k, r) { if (k === 'spot') startSpot(r); else start(r); }
function chooserChange(then) {
  if (!cfg.pickRange && !puzzles()) return;
  const cur = chooserRange();
  pickPortion(cur, (x) => {
    if (x && x.a && x.b) {
      lastRange = { a: x.a, b: x.b, only: x.only || null, label: x.label || labelFor(x.a, x.b) };
      homeR = lastRange;
      if (typeof then === 'string') { closeChooser(); go(then, lastRange); return; }
    }
    redrawHome();
  });
}
function chooserKey(e) {
  const t = e.target; if (t && t.closest && t.closest('input,textarea,select')) return;
  if (window.TehfizRange && TehfizRange.isOpen && TehfizRange.isOpen()) return;
  if (window.TehfizPuzzles && (TehfizPuzzles.pickOpen() || TehfizPuzzles.isOpen())) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  let did = true;
  if (e.key === '1') pickFromChooser('recall');
  else if (e.key === '2') pickFromChooser('spot');
  else if (e.key === '3') pickFromChooser('weak');
  else if (e.key === 'Enter' && !(t && t.closest && t.closest('button'))) pickFromChooser(prefs.last || 'recall');
  else if (e.key === 'Escape' || keyName(e) === keyFor('practice', 'm')) closeChooser();   // the app's own key handler stands aside while a dialog is up
  else if (keyName(e) === keyFor('puzzles', 'q') && window.TehfizPuzzles && TehfizPuzzles.home) TehfizPuzzles.home();
  else if (e.key.length === 1) { e.stopImmediatePropagation(); return; }   // the app's letter keys stay quiet behind the home
  else did = false;
  if (did) { e.preventDefault(); e.stopImmediatePropagation(); }
}

/* ── spot drill ──────────────────────────────────────────────────────────── */
function lines() { return [...document.querySelectorAll('.mushaf-page .msl')].filter((l) => l.querySelector('.qcf-word')); }
function lineKeys(l) { let lo = Infinity, hi = 0; l.querySelectorAll('.qcf-word').forEach((w) => { const k = wKey(w); lo = Math.min(lo, k); hi = Math.max(hi, k); }); return [lo, hi]; }
function findKey(key) {
  const v = verseFromAbs(Math.floor(key / 1000)); if (!v) return null;
  const pos = key % 1000;
  return document.querySelector(`.mushaf-page .qcf-word[data-s="${v.surah}"][data-a="${v.ayah}"][data-pos="${pos}"],.mushaf-page .qcf-word[data-surah="${v.surah}"][data-ayah="${v.ayah}"][data-pos="${pos}"]`);
}
/* pr21: each record on this device has its own spots and its own sync state. They were one per device, so
   a parent switching between children mixed the two schedules and sent one child's spots as the other's.
   What was kept before belongs to the first record opened after the update. */
function keyFor_(base) {
  let me = null; try { me = cfg.who ? cfg.who() : null; } catch (e) { me = null; }
  if (!me) return base;
  const k = base + ':' + me;
  try { const old = localStorage.getItem(base); if (old != null) { if (localStorage.getItem(k) == null) localStorage.setItem(k, old); localStorage.removeItem(base); } } catch (e) { /* full */ }
  return k;
}
function spotStats() { try { return JSON.parse(localStorage.getItem(keyFor_(K_SPOTS)) || '{}'); } catch (e) { return {}; } }
function saveStats(o) {
  try {
    const ks = Object.keys(o);
    if (ks.length > 600) ks.sort((x, y) => (o[x].t || 0) - (o[y].t || 0)).slice(0, ks.length - 600).forEach((k) => delete o[k]);
    localStorage.setItem(keyFor_(K_SPOTS), JSON.stringify(o));
    changed();
  } catch (e) { /* full */ }
}
/* pr16 (Emad, 15 Dec): the 1/3/7-day review schedule. A spot starts at step 1, due today. Knew it moves it
   up a step (step 2 comes back in 3 days, step 3 in 7), at most once a day; Needed it sends it back to step
   1, due tomorrow. Knew it at step 3 makes it ready for the teacher to check (the viewer; it leaves the
   list only when the teacher clears it), or clears it (the teacher app: the teacher's own practice). A
   new mistake marked there in a lesson after that sends it back to step 1. Older stats (r = known in a
   row on different days) are read as: r >= 3 → ready/cleared, otherwise step 1 due today. */
const IVL = [0, 1, 3, 7];
function spotNorm(x) {
  if (!x) return x;
  if (x.s == null && !x.st) {
    if ((x.r || 0) >= 3) { x.st = cfg.app === 'teacher' ? 'cleared' : 'ready'; x.ts = x.t || Date.now(); }
    else { x.s = 1; x.due = null; }
  }
  return x;
}
function spotDue(x) { return !x || x.st ? null : (x.due || 0); }   // 0 = due now
function isDue(x, now) { const d = spotDue(x); return d != null && d <= dayStart(now || Date.now()); }
function spotStep(x, ok) {
  const now = Date.now(), today = dayStart(now), tday = new Date(now).toDateString();
  spotNorm(x);
  if (ok) {
    x.k = (x.k || 0) + 1;
    if (!x.st && x.d !== tday) {
      if ((x.s || 1) >= 3) { x.st = cfg.app === 'teacher' ? 'cleared' : 'ready'; x.ts = now; x.due = null; }
      else { x.s = (x.s || 1) + 1; x.due = addDays(today, IVL[x.s]); }
      x.d = tday;
    }
  } else { x.n = (x.n || 0) + 1; x.s = 1; x.due = addDays(today, 1); x.st = undefined; x.ts = undefined; x.d = tday; }
  delete x.r;
  x.t = now;
  return x;
}
const refToKey = (ref) => { const [s1, a1, p1] = String(ref).split(':').map(Number); return s1 && a1 ? absVerse(s1, a1) * 1000 + (p1 || 1) : null; };
// The candidates, each {key, w, why}. Weak places start two words before the place.
function spotPool() {
  // pr13: the weak places come from weakCandidates (shared with the Practice home); a weak-spots drill (range.drill) always uses them
  const w = (prefs.spotSrc === 'weak' || range.drill) ? weakCandidates(range) : { pool: new Map(), stats: spotStats() };
  const pool = w.pool, stats = w.stats;
  const add = (key, wt, why) => { if (!key || !inRange(Math.floor(key / 1000))) return; const c = pool.get(key); if (c) c.w += wt; else pool.set(key, { key, w: wt, why }); };
  const weakN = pool.size, few = weakN < 6;
  let fillW = 1;
  if (weakN) { let tot = 0, cnt = 0; pool.forEach((c) => { tot += c.w; }); for (let v = range.a; v <= range.b; v++) if (!range.only || range.only.has(v)) cnt++; fillW = (tot * 0.3) / Math.max(1, cnt); }   // a handful of weak places: mix in the rest of the portion, rarely
  if (few) {
    for (let v = range.a; v <= range.b; v++) {
      if (range.only && !range.only.has(v)) continue;
      const pv = verseFromAbs(v - 1), isJoin = pv && typeof rukuEndAt === 'function' && rukuEndAt(pv.surah, pv.ayah);
      const wt = (isJoin ? 3 : 1) * fillW;
      if (!pool.has(v * 1000 + 1)) add(v * 1000 + 1, wt, isJoin ? 'Random · after the end of a ruku' : 'Random · a verse start');
    }
  }
  // what happened here before: needed comes back more, known less
  pool.forEach((c) => { const st = stats[refOf(c.key) + ':' + (c.key % 1000)]; if (st) c.w *= (1 + 1.5 * (st.n || 0)) / (1 + (st.k || 0)); });
  // pr16: weak spots past the 7-day review stay out; the rest carry their due day
  pool.forEach((c, k) => { const st = spotNorm(stats[refOf(c.key) + ':' + (c.key % 1000)]); if (st && st.st && !/^Random/.test(c.why)) pool.delete(k); else c.due = st ? spotDue(st) : 0; });
  SP.pool = [...pool.values()];
  SP.fellBack = (prefs.spotSrc === 'weak' || range.drill) && !SP.pool.some((c) => !/^Random/.test(c.why));
}
function spotPick() {
  const recent = new Set(SP.recent.slice(-3));
  let pool = SP.pool.filter((c) => !recent.has(c.key));
  if (!pool.length) pool = SP.pool;
  // pr16: weak spots: the ones due today first, then the ones due soonest
  if ((prefs.spotSrc === 'weak' || (range && range.drill)) && pool.length) {
    const today = dayStart(Date.now()), weak = pool.filter((c) => !/^Random/.test(c.why));
    const due = weak.filter((c) => (c.due || 0) <= today && !SP.list.some((x) => x.key === c.key));
    if (due.length) pool = due;
    else if (weak.length) { const m = Math.min(...weak.map((c) => c.due || 0)); const soon = weak.filter((c) => (c.due || 0) <= addDays(m, 1)); if (soon.length) pool = soon; }
  }
  if (!pool.length) return null;
  let tot = pool.reduce((t, c) => t + c.w, 0), x = Math.random() * tot;
  for (const c of pool) { x -= c.w; if (x <= 0) return c; }
  return pool[pool.length - 1];
}
// Cue: the lines before the spot (1 or 2) and its own line up to it. Show: from the spot, 3 or 5 lines or the rest of the page.
function spotFrame() {
  if (!SP || !SP.el) return;
  const L = lines(), ln = SP.el.closest('.msl'), i = L.indexOf(ln);
  if (i < 0) return;
  const c0 = L[Math.max(0, i - (prefs.cue || 1))];
  SP.cueFrom = c0 && c0 !== ln ? lineKeys(c0)[0] : lineKeys(ln)[0];
  if (i - (prefs.cue || 1) < 0 && c0 === ln) SP.cueFrom = lineKeys(ln)[0];
  let last;
  if (prefs.show === 'page') { const pg = ln.closest('.mushaf-page'); const own = L.filter((l) => l.closest('.mushaf-page') === pg); last = own[own.length - 1]; if (L.indexOf(last) < i + 2) last = L[Math.min(L.length - 1, i + 2)]; }
  else last = L[Math.min(L.length - 1, i + (+prefs.show || 3) - 1)];
  SP.showTo = lineKeys(last)[1];
  // pr14: a weak-spots drill shows only the rest of the spot's own ayah, so the other spots nearby stay hidden
  if (range && range.drill) { const v = Math.floor(SP.key / 1000); let hi = SP.key; words().forEach((el) => { if (wAbs(el) === v) hi = Math.max(hi, wKey(el)); }); SP.showTo = hi; }
}
function paintSpot() {
  words().forEach((el) => {
    const v = wAbs(el), inR = range.drill ? true : inRange(v), k = wKey(el), cl = el.classList;   // pr14: a drill hides the whole page around the spot
    const vis = !SP || !SP.key ? false : ((k >= SP.cueFrom && k < SP.key) || (SP.open && k >= SP.key && k <= SP.showTo));
    cl.toggle('tzp-in', inR);
    cl.toggle('tzp-h', inR && !vis);
    cl.toggle('tzp-next', !!(SP && SP.key === k && !SP.open));
    cl.toggle('tzp-spot', !!(SP && SP.key === k));
    cl.toggle('tzp-shown', !!(SP && SP.open && inR && k >= SP.key && k <= SP.showTo));
    cl.remove('tzp-hint', 'tzp-washint', 'tzp-waspeek');
  });
  status();
}
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
async function waitFor(key, ms) {
  const t = Date.now();
  for (;;) { const el = findKey(key); if (el || Date.now() - t > ms) return el; await sleep(150); }
}
// pr9: bring a word into the DOM, wherever it is: goVerse, wait for the page to be drawn, else load its juz
async function reach(key) {
  let el = findKey(key);
  if (el) return el;
  const v = verseFromAbs(Math.floor(key / 1000)); if (!v) return null;
  busy = true;
  try {
    const st = document.querySelector('#tzpBot .tzp-st'); if (st) st.textContent = 'Going to ' + v.surah + ':' + v.ayah + '…';
    if (cfg.goVerse) { try { await cfg.goVerse(v.surah, v.ayah); } catch (e) { /* try the next way */ } }
    el = await waitFor(key, 4000);
    if (!el && typeof loadJuz === 'function' && typeof mzJuzForVerse === 'function') {
      try { await loadJuz(mzJuzForVerse(v.surah, v.ayah)); } catch (e) { /* no network */ }
      if (cfg.goVerse) { try { await cfg.goVerse(v.surah, v.ayah); } catch (e) { /* drawn anyway */ } }
      el = await waitFor(key, 4000);
    }
  } finally { busy = false; }
  return el;
}
// pr9: frame the spot: the cue's first line near the top, the spot two thirds down, blank lines below.
function scroller(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 2) return p;
  }
  return null;
}
function frameSpot(smooth) {
  if (!SP || !SP.el || !SP.el.isConnected) return;
  const t = $('tzpTop'), b = $('tzpBot');
  const T = (t ? t.getBoundingClientRect().bottom : 0) + 12, B = (b ? b.getBoundingClientRect().top : innerHeight) - 12;
  const ln = SP.el.closest('.msl') || SP.el, lr = ln.getBoundingClientRect();
  const cueEl = findKey(SP.cueFrom), cr = (cueEl && (cueEl.closest('.msl') || cueEl).getBoundingClientRect()) || lr;
  let delta = lr.top - (T + (B - T) * 0.62);                 // spot two thirds down
  if (cr.top - delta < T) delta = cr.top - T;                  // keep the cue's first line in view…
  if (lr.bottom - delta > B - lr.height * 2) delta = lr.bottom - (B - lr.height * 2);   // …but never at the cost of the spot and a line under it
  if (Math.abs(delta) < 2) return;
  const sc = scroller(SP.el), behavior = smooth && !reduced() ? 'smooth' : 'auto';
  if (sc) sc.scrollBy({ top: delta, behavior }); else window.scrollBy({ top: delta, behavior });
}
// after a jump the app's own scroll can still be running: wait until the page stops moving
async function settled(el, ms) {
  const sc = scroller(el), pos = () => (sc ? sc.scrollTop : window.scrollY);
  const t = Date.now(); let last = pos(), still = 0;
  while (Date.now() - t < ms && still < 3) { await sleep(120); const p = pos(); still = Math.abs(p - last) < 1 ? still + 1 : 0; last = p; }
}
async function spotNext() {
  if (!on || ex !== 'spot' || !SP) return;
  const c = spotPick();
  if (!c) { spotFinish(); return; }
  SP.key = c.key; SP.why = c.why; SP.open = false; SP.recent.push(c.key);
  SP.jumped = !findKey(c.key);
  SP.el = await reach(c.key);
  if (!on || !SP || SP.key !== c.key) return;
  if (!SP.el) { SP.pool = SP.pool.filter((x) => x.key !== c.key); if (SP.pool.length) spotNext(); else spotFinish(); return; }
  spotFrame(); mountBars(); paint();
  if (SP.jumped) { await settled(SP.el, 3500); if (!on || !SP || SP.key !== c.key) return; if (!SP.el.isConnected) { SP.el = findKey(c.key); spotFrame(); paint(); } }
  frameSpot(true);
  // pages above can still be laying out (or the app's own jump still landing) and push the spot away: frame again
  const k0 = SP.key;
  setTimeout(() => { if (on && SP && SP.key === k0) { if (!SP.el.isConnected) SP.el = findKey(k0); spotFrame(); paint(); frameSpot(true); } setTimeout(backSoon, 450); }, 900);
}
function spotShow() { if (!SP || !SP.key || SP.open) return; SP.open = true; mountBars(); paint(); }
/* pr5: the spot out of sight → a button to bring it back. */
function spotAway() {
  if (!SP || !SP.el) return 0;
  if (!SP.el.isConnected) return 1;   // its page was swapped for a placeholder
  const r = SP.el.getBoundingClientRect(), t = $('tzpTop'), b = $('tzpBot');
  const top = t ? t.getBoundingClientRect().bottom : 0, bot = b ? b.getBoundingClientRect().top : innerHeight;
  const ln = SP.el.closest('.msl'), lr = ln ? ln.getBoundingClientRect() : r;
  if (lr.bottom < top + 8 || !r.width) return -1;    // above
  if (lr.top > bot - 8) return 1;                    // below
  return 0;
}
function spotBackPill() {
  let p = $('tzpBack');
  const away = on && ex === 'spot' && !$('tzpSheet')?.classList.contains('open') ? spotAway() : 0;
  if (!away) { if (p) p.hidden = true; return; }
  if (!p) {
    p = document.createElement('button'); p.id = 'tzpBack'; p.type = 'button'; p.className = 'tzp-back';
    p.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); spotGoBack(); });
    document.body.appendChild(p);
  }
  const b = $('tzpBot');
  p.style.bottom = ((b ? innerHeight - b.getBoundingClientRect().top : 0) + 12) + 'px';
  p.innerHTML = (away < 0 ? '↑' : '↓') + ' Back to the spot' + (compact() ? '' : ' <kbd>B</kbd>');
  p.hidden = false;
}
let backQ = 0;
function backSoon() { if (!backQ) backQ = requestAnimationFrame(() => { backQ = 0; spotBackPill(); }); }
async function spotGoBack() {
  if (!SP || !SP.key) return;
  if (!SP.el || !SP.el.isConnected) { const k = SP.key; const el = await reach(k); if (!SP || SP.key !== k) return; SP.el = el; spotFrame(); paint(); }
  if (SP.el) frameSpot(true);
  setTimeout(backSoon, 450);
}
function spotMark(ok) {
  if (!SP || !SP.open) return;
  const ref = refOf(SP.key) + ':' + (SP.key % 1000), st = spotStats();
  const x = st[ref] || { k: 0, n: 0 }, today = new Date().toDateString();
  void today; spotStep(x, ok); st[ref] = x; saveStats(st);   // pr16: the 1/3/7 schedule
  SP.n++; if (ok) SP.knew++; else SP.needed++;
  SP.list.push({ ref, ok, key: SP.key });
  // within the run too: a needed place comes round sooner
  const c = SP.pool.find((p) => p.key === SP.key); if (c) c.w = ok ? c.w * 0.5 : c.w * 2;
  spotNext();
}
function spotKey(e) {
  let did = true;
  switch (e.key) {
    case ' ': case 'Enter': case 'ArrowDown':
      if (busy || e.repeat) break;   // a held Space must not show and then mark
      if (SP && !SP.open) spotShow(); else if (SP && SP.open) spotMark(true); else did = false;
      break;
    case 'n': case 'N': if (SP && SP.open) spotMark(false); break;
    case 'Home': case 'b': case 'B': if (SP && SP.el) spotGoBack(); break;
    case '1': if (SP && SP.open) spotMark(false); break;
    case '2': if (SP && SP.open) spotMark(true); break;
    case 'ArrowRight': case 'PageDown': spotNext(); break;
    case 'Escape': if ($('tzpSheet') && $('tzpSheet').classList.contains('open')) close(); else spotFinish(); break;
    case 'm': case 'M': chooser(); break;
    default: did = false;
  }
  if (did) { e.preventDefault(); e.stopImmediatePropagation(); }
}
function spotLog() {
  SP.logged = true;
  log({ kind: 'spot', src: prefs.spotSrc, label: range.label, a: range.a, b: range.b, secs: Math.round((Date.now() - SP.t0) / 1000),
        spots: SP.n, knew: SP.knew, needed: SP.list.filter((x) => !x.ok).map((x) => x.ref),
        pgs: [...new Set(SP.list.map((x) => { const k = refToKey(x.ref); return k ? pageOfAbs(Math.floor(k / 1000)) : 0; }).filter(Boolean))] });
}
function spotFinish() {
  if (!on || ex !== 'spot' || !SP) return;
  if (SP.n && !SP.logged) spotLog();
  const needed = [...new Set(SP.list.filter((x) => !x.ok).map((x) => x.ref.split(':').slice(0, 2).join(':')))];
  const s = sheet();
  s.innerHTML = `<div class="tzp-card"><h3>Spot drill · ${E(range.label)}</h3>
    <p class="tzp-sub">${SP.n} spot${SP.n === 1 ? '' : 's'} · ${SP.knew} knew · ${SP.needed} needed</p>
    ${needed.length ? `<div class="tzp-h4">Needed it</div><div class="tzp-ws">${needed.map((r) => `<span class="tzp-w"><small>${E(r)}</small></span>`).join('')}</div>
      <p class="tzp-note">These come back more often next time you choose Weak.</p>` : (SP.n ? '<p class="tzp-clean">Every spot known.</p>' : '')}
    <div class="tzp-acts"><button class="tzp-btn tzp-pri" data-a="more">Keep going</button><button class="tzp-btn" data-a="torecall">Recall this portion</button><button class="tzp-btn" data-a="home">Practice home</button><button class="tzp-btn" data-a="done">Done</button></div></div>`;
  s.classList.add('open');
  const f = s.querySelector('[data-a="more"]'); if (f) f.focus();
}
async function startSpot(r) {
  if (!r || !r.a || !r.b) return;
  injectCss();
  if (cfg.isMushaf && !cfg.isMushaf()) { if (typeof showToast === 'function') showToast('Practice works on the mushaf'); return; }
  if (typeof stopAutoScroll === 'function') { try { stopAutoScroll(); } catch (e) { /* not running */ } }
  if (timer) { clearTimeout(timer); timer = null; }
  if (on) clearPaint();
  range = { a: Math.min(r.a, r.b), b: Math.max(r.a, r.b), only: r.only || null, label: r.label || labelFor(Math.min(r.a, r.b), Math.max(r.a, r.b)), base: null, drill: !!r.drill };
  if (!r.drill) lastRange = { a: range.a, b: range.b, only: range.only, label: range.label };
  chooserOpen = false;
  ex = 'spot'; on = true; finished = false; t0 = Date.now();
  SP = { key: null, el: null, open: false, n: 0, knew: 0, needed: 0, list: [], recent: [], pool: [], t0: Date.now() };
  closeSheet();
  document.body.classList.add('tzp-on');
  document.body.classList.toggle('tzp-nopast', true);
  if (!mo) { mo = new MutationObserver(() => { if (on) repaintSoon(); }); }
  mo.observe(document.body, { childList: true, subtree: true });
  spotPool();
  mountBars(); paint();
  spotNext();
}

/* ── CSS ─────────────────────────────────────────────────────────────────── */
let cssDone = false;
function injectCss() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement('style'); st.id = 'tzpCss';
  st.textContent = `
.tzp-back{position:fixed;left:50%;transform:translateX(-50%);z-index:1250;display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:20px;border:none;background:var(--chrome,#17191c);color:#fff;font:600 14px var(--ui-font,system-ui,sans-serif);box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;}
.tzp-back[hidden]{display:none;}
.tzp-back kbd{font:500 11px ui-monospace,monospace;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:0 5px;color:rgba(255,255,255,.75);}
.tzp-top,.tzp-bot{position:fixed;left:0;right:0;z-index:1050;font-family:var(--ui-font,system-ui,sans-serif);color:#e8e9ea;background:var(--chrome,#17191c);}
.tzp-top{top:var(--tzp-hdr,0px);padding:8px 12px;display:flex;flex-direction:column;gap:6px;box-shadow:0 1px 0 rgba(0,0,0,.25);font-size:13px;}
.tzp-bot{bottom:0;padding:8px 12px calc(8px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--parchment,#fff);color:var(--ink,#17191c);border-top:1px solid var(--border,rgba(0,0,0,.15));}
.tzp-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;}
.tzp-row[hidden],.tzp-pace[hidden]{display:none!important;}
.tzp-sp{flex:1;}
.tzp-lbl{opacity:.85;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto;}
.tzp-chip{background:#26292e;border:1px solid #4a5058;color:#fff;border-radius:16px;padding:6px 11px;font:500 13px var(--ui-font,system-ui,sans-serif);cursor:pointer;min-height:32px;}
.tzp-chip[aria-pressed="true"]{background:#e8e9ea;color:#17191c;}
.tzp-seg{display:inline-flex;border:1px solid #4a5058;border-radius:16px;overflow:hidden;}
.tzp-seg button{background:transparent;color:#cfd2d6;border:0;padding:6px 11px;font:500 13px var(--ui-font,system-ui,sans-serif);cursor:pointer;min-height:32px;}
.tzp-seglbl{align-self:center;padding:0 4px 0 11px;font:500 12px var(--ui-font,system-ui,sans-serif);color:#9aa0a8;}
.tzp-seg button[aria-pressed="true"]{background:#e8e9ea;color:#17191c;}
.tzp-pill{display:inline-flex;gap:5px;align-items:center;background:#26292e;border-radius:14px;padding:4px 10px;font-size:12.5px;}
.tzp-mono{font-family:ui-monospace,'IBM Plex Mono',monospace;font-weight:600;}
.tzp-pace{display:inline-flex;align-items:center;gap:6px;}
.tzp-pace input{width:110px;accent-color:#e8e9ea;}
.tzp-chip,.tzp-seg button{white-space:nowrap;}
body.tzp-compact .tzp-pace{flex-wrap:nowrap;width:100%;}
body.tzp-compact .tzp-pace input{flex:1;width:auto;min-width:60px;}
body.tzp-compact .tzp-pause{min-width:40px;}
.tzp-k{font:500 11px ui-monospace,monospace;border:1px solid #4a5058;border-radius:4px;padding:0 5px;color:#cfd2d6;}
.tzp-btn{background:var(--parchment,#fff);color:var(--ink,#17191c);border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:8px;padding:8px 13px;font:500 14px var(--ui-font,system-ui,sans-serif);cursor:pointer;min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;}
.tzp-btn.tzp-pri{background:var(--ink,#17191c);color:var(--parchment,#fff);border-color:var(--ink,#17191c);}
.tzp-btn kbd{font:500 11px ui-monospace,monospace;border:1px solid currentColor;border-radius:4px;padding:0 5px;opacity:.6;}
.tzp-chip:focus-visible,.tzp-btn:focus-visible,.tzp-seg button:focus-visible{outline:2px solid var(--gold,#c9a227);outline-offset:2px;}
.tzp-st{font-size:13px;color:var(--ink3,#626973);}
body.tzp-compact .tzp-bot{display:grid;grid-template-columns:52px 1fr 1.4fr 52px;}
body.tzp-compact .tzp-top .tzp-seg button{padding:6px 9px;}
body.tzp-compact .tzp-top .tzp-chip{padding:6px 9px;}
body.tzp-compact .tzp-top .tzp-row{gap:6px;}
body.tzp-compact .tzp-bot .tzp-btn{min-height:52px;font-size:15px;}
body.tzp-on{padding-bottom:72px;}
body.tzp-on #pageContent{padding-top:calc(var(--tzp-toph,0px) + 14px)!important;scroll-padding-top:var(--tzp-toph,0px);}
body.tzp-on:has(.modal-bg.open, .sessions-overlay.open, #tsyOverlay.tsy-on, .tcl-overlay.tcl-on) :is(.tzp-top,.tzp-bot,.tzp-back){visibility:hidden;}
body.tzp-on .mushaf-page{cursor:pointer;touch-action:manipulation;-webkit-touch-callout:none;}
body.tzp-on .qcf-word.tzp-h{color:transparent!important;-webkit-text-fill-color:transparent;background:var(--parchment3,#e3e3de)!important;background-clip:content-box!important;border-bottom-color:transparent!important;box-shadow:none!important;position:relative;}
body.tzp-on .qcf-word.tzp-h.tzp-next{box-shadow:inset 0 -3px 0 var(--ink,#17191c)!important;}
body.tzp-on .qcf-word.tzp-hint::after{content:attr(data-tzp-hint);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'UthmanicHafs','Scheherazade New','Amiri',serif;font-size:.8em;line-height:1;color:var(--ink3,#626973);-webkit-text-fill-color:var(--ink3,#626973);direction:rtl;pointer-events:none;}
body.tzp-on .qcf-word.tzp-peek{color:var(--ink,#17191c)!important;-webkit-text-fill-color:currentColor;background:var(--gold-pale,#fdf3d4)!important;}
body.tzp-on .qcf-word.tzp-peek::after{content:none;}
body.tzp-on .qcf-word.tzp-washint,body.tzp-on .qcf-word.tzp-waspeek{position:relative;}
body.tzp-on .qcf-word.tzp-washint::before{content:"";position:absolute;top:-2px;right:-1px;width:6px;height:6px;border-radius:50%;background:var(--ink3,#626973);}
body.tzp-on .qcf-word.tzp-waspeek::after{content:"";position:absolute;top:-2px;left:-1px;width:6px;height:6px;border-radius:50%;background:var(--gold,#c9a227);}
body.tzp-on.tzp-nopast .qcf-word.tzp-in:not(.tzp-h){background:none!important;border-bottom-color:transparent!important;box-shadow:none!important;}
body.tzp-on.tzp-nopast .pm-span-box,body.tzp-on.tzp-nopast .pm-span-n{display:none!important;}
body.tzp-on .qcf-word.tzp-in:hover{background:none;}
.tzp-sheet{position:fixed;inset:0;z-index:1300;background:rgba(10,12,14,.38);display:none;align-items:flex-end;justify-content:center;padding:16px;}
.tzp-sheet.open{display:flex;}
@media(min-width:641px){.tzp-sheet{align-items:center;}}
.tzp-card{background:var(--parchment,#fff);color:var(--ink,#17191c);border-radius:14px;padding:18px;width:min(560px,100%);max-height:85vh;overflow:auto;font-family:var(--ui-font,system-ui,sans-serif);box-shadow:0 12px 40px rgba(0,0,0,.25);}
.tzp-card h3{margin:0 0 4px;font-size:18px;}
.tzp-sub{margin:0 0 10px;color:var(--ink2,#3f444b);}
.tzp-h4{font-size:13px;color:var(--ink3,#626973);margin:10px 0 4px;}
.tzp-ws{display:flex;flex-wrap:wrap;gap:6px 12px;}
.tzp-w{display:inline-flex;align-items:baseline;gap:5px;background:var(--gold-pale,#fdf3d4);border-radius:6px;padding:2px 8px;}
.tzp-w span{font-family:'UthmanicHafs','Scheherazade New','Amiri',serif;font-size:20px;}
.tzp-w small{font:12px ui-monospace,monospace;color:var(--ink3,#626973);}
.tzp-clean{color:var(--green,#2d6a4f);}
.tzp-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;align-items:center;}
.tzp-jhead{display:flex;align-items:center;gap:8px;margin-bottom:6px;}
.tzp-jhead span{color:var(--ink3,#626973);font-size:13px;}
.tzp-jhead .tzp-pill{background:var(--parchment2,#ecece8);color:var(--ink,#17191c);}
.tzp-cue{font-family:'UthmanicHafs','Scheherazade New','Amiri',serif;font-size:26px;line-height:1.9;text-align:right;}
.tzp-ans{font-family:'UthmanicHafs','Scheherazade New','Amiri',serif;font-size:26px;min-height:56px;border-radius:8px;background:var(--parchment3,#e3e3de);padding:6px 12px;display:flex;align-items:center;justify-content:flex-end;text-align:right;}
.tzp-ans:not(.open){font:14px var(--ui-font,system-ui,sans-serif);color:var(--ink3,#626973);justify-content:flex-start;}
.tzp-ans.open{background:transparent;box-shadow:inset 0 0 0 1px var(--border,rgba(0,0,0,.15));}
.tzp-choose{display:grid;gap:10px;}
.tzp-crange{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--parchment2,#ecece8);border-radius:8px;padding:6px 6px 6px 12px;font-size:14px;}
.tzp-btn.tzp-sm{min-height:34px;padding:5px 12px;font-size:13px;}
.tzp-ccard{display:flex;gap:12px;align-items:flex-start;text-align:left;background:var(--parchment,#fff);color:var(--ink,#17191c);border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:10px;padding:12px;font:inherit;font-family:var(--ui-font,system-ui,sans-serif);cursor:pointer;}
.tzp-ccard:hover,.tzp-ccard:focus-visible{border-color:var(--ink,#17191c);outline:none;}
.tzp-ccard.last{box-shadow:inset 3px 0 0 var(--gold,#c9a227);}
.tzp-ccard[disabled]{opacity:.45;cursor:default;}
.tzp-cgroup{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3,#626973);margin-top:4px;}
.tzp-ccard>span:nth-child(2){flex:1;}
.tzp-best{font:500 12px ui-monospace,monospace;color:var(--ink3,#626973);white-space:nowrap;align-self:center;}
.tzp-ccard b{display:block;font-size:16px;}.tzp-ccard small{display:block;color:var(--ink2,#3f444b);font-size:14px;line-height:1.4;margin-top:2px;}
.tzp-k2{font:500 12px ui-monospace,monospace;border:1px solid var(--border2,rgba(0,0,0,.25));border-radius:4px;padding:1px 6px;color:var(--ink3,#626973);}
.tzp-ex{background:#e8e9ea!important;color:#17191c!important;font-weight:600!important;}
.tzp-note{font-size:13px;color:var(--ink3,#626973);margin:6px 0 0;}
/* pr14: the spot stands out: an amber block with a ring while hidden, the ring stays once shown */
body.tzp-on{--tzp-spotc:#c2620f;}
:root[data-tz-mode="dark"] body.tzp-on{--tzp-spotc:#f0a060;}
body.tzp-on .qcf-word.tzp-spot{position:relative;border-radius:5px;}
body.tzp-on .qcf-word.tzp-h.tzp-spot{background:color-mix(in srgb,var(--tzp-spotc) 38%,transparent)!important;background-clip:border-box!important;box-shadow:0 0 0 3px var(--tzp-spotc)!important;animation:tzpSpot 1.6s ease-out 2;}
body.tzp-on .qcf-word.tzp-h.tzp-spot::after{content:"؟";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 .65em var(--ui-font,system-ui,sans-serif);color:var(--tzp-spotc);-webkit-text-fill-color:var(--tzp-spotc);pointer-events:none;}
body.tzp-on .qcf-word.tzp-spot:not(.tzp-h){outline:2px solid var(--tzp-spotc);outline-offset:2px;}
@keyframes tzpSpot{0%{box-shadow:0 0 0 3px var(--tzp-spotc),0 0 0 3px color-mix(in srgb,var(--tzp-spotc) 60%,transparent);}100%{box-shadow:0 0 0 3px var(--tzp-spotc),0 0 0 14px transparent;}}
@media(prefers-reduced-motion:reduce){body.tzp-on .qcf-word.tzp-h.tzp-spot{animation:none;}}
body.tzp-on .qcf-word.tzp-shown{background:color-mix(in srgb,var(--green,#2d6a4f) 10%,transparent)!important;}
@media print{.tzp-top,.tzp-bot,.tzp-sheet{display:none!important;}}
/* pr13: bar A (one row, ⚙ panel) and bar B (floating pill, small screens) */
.tzp-cnt{font-size:12.5px;color:#cfd2d6;white-space:nowrap;}
.tzp-cnt b{color:#fff;}
.tzp-gear{min-width:36px;padding:6px 9px;}
.tzp-gear[aria-expanded="true"],.tzp-fb.on{background:#e8e9ea;color:#17191c;}
.tzp-pan{position:absolute;top:calc(100% + 4px);right:12px;width:max-content;max-width:min(560px,calc(100vw - 24px));max-height:calc(100vh - var(--tzp-hdr,0px) - 140px);overflow:auto;background:var(--chrome,#17191c);color:#e8e9ea;border:1px solid #3a3f45;border-radius:12px;padding:12px 14px;box-shadow:0 12px 32px rgba(0,0,0,.35);display:grid;gap:9px;}
.tzp-prow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.tzp-pl{flex:0 0 104px;color:#9aa0a8;font-size:12.5px;}
.tzp-pv{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;min-width:0;}
.tzp-plbl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.tzp-pnum b{font-family:ui-monospace,'IBM Plex Mono',monospace;}
.tzp-top.tzp-float{left:auto;right:8px;top:calc(var(--tzp-hdr,0px) + 8px);padding:0;background:transparent;box-shadow:none;}
.tzp-pill2{display:flex;align-items:center;gap:2px;background:var(--chrome,#17191c);color:#e8e9ea;border-radius:22px;padding:3px 4px 3px 4px;box-shadow:0 6px 18px rgba(0,0,0,.28);}
.tzp-fn{background:none;border:0;color:#fff;font:600 13.5px var(--ui-font,system-ui,sans-serif);padding:8px 8px 8px 12px;cursor:pointer;min-height:38px;}
.tzp-fc{font-size:13px;color:#cfd2d6;padding:0 6px;white-space:nowrap;}
.tzp-fc b{color:#fff;font-family:ui-monospace,'IBM Plex Mono',monospace;}
.tzp-fb{background:transparent;border:0;color:#fff;font-size:15px;min-width:38px;min-height:38px;border-radius:19px;cursor:pointer;}
.tzp-fb[aria-pressed="true"]{background:#3a3f45;}
.tzp-top.tzp-float .tzp-pan{right:0;width:min(400px,calc(100vw - 16px));}
.tzp-top.tzp-float .tzp-pl{flex-basis:88px;}
.tzp-fn:focus-visible,.tzp-fb:focus-visible{outline:2px solid var(--gold,#c9a227);outline-offset:1px;}
/* pr13: the Practice home */
.tzp-home{position:fixed;inset:0;z-index:1290;background:var(--parchment2,#ecece8);display:none;overflow:auto;font-family:var(--ui-font,system-ui,sans-serif);color:var(--ink,#17191c);
  --tzp-g1:#e3f4dc;--tzp-g2:#b5dfa8;--tzp-g3:#79c266;--tzp-g4:#3e9b2f;--tzp-hole:rgba(23,25,28,.08);--tzp-warm:#b8560c;}
:root[data-tz-mode="dark"] .tzp-home{--tzp-g1:#1f3a19;--tzp-g2:#2f5a27;--tzp-g3:#4f8f43;--tzp-g4:#7bc96a;--tzp-hole:rgba(232,233,234,.08);--tzp-warm:#e08a4a;}
.tzp-home.open{display:block;}
body.tzp-homeon{overflow:hidden;}
.tzp-htop{position:sticky;top:0;z-index:2;background:var(--chrome,#17191c);color:#e8e9ea;padding:8px 14px;}
.tzp-htopin{max-width:1100px;margin:0 auto;display:flex;align-items:center;gap:8px;min-height:36px;}
.tzp-htopin b{font-size:16px;}
.tzp-hx{background:none;border:0;color:inherit;font-size:18px;cursor:pointer;min-width:40px;min-height:36px;}
.tzp-hframe{max-width:1100px;margin:0 auto;padding:14px 14px 40px;display:grid;gap:14px;}
.tzp-hcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:14px;align-items:start;}
.tzp-hstack{display:grid;gap:14px;}
@media(max-width:860px){.tzp-hcols{grid-template-columns:minmax(0,1fr);}}
.tzp-hcard{background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:12px;padding:14px;display:grid;gap:10px;min-width:0;}
.tzp-hcard h3{margin:0;font-size:15px;}
.tzp-hrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.tzp-start .tzp-ccard{width:100%;}
.tzp-weakgo:not([disabled]){border-color:var(--tzp-warm);}
.tzp-resume{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--gold-pale,#fdf3d4);border-radius:8px;padding:6px 6px 6px 12px;font-size:14px;}
.tzp-resume kbd{font:500 11px ui-monospace,monospace;opacity:.7;}
.tzp-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}
@media(max-width:620px){.tzp-tiles{grid-template-columns:repeat(2,minmax(0,1fr));}}
.tzp-tile{background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:10px;padding:10px 12px;min-width:0;}
.tzp-tile span{font-size:12.5px;color:var(--ink3,#626973);}
.tzp-tile b{display:block;font:600 24px ui-monospace,'IBM Plex Mono',monospace;line-height:1.25;}
.tzp-tile b small{font-size:14px;color:var(--ink3,#626973);font-weight:500;}
.tzp-tile>small{display:block;font-size:12px;color:var(--ink2,#3f444b);margin-top:2px;}
.tzp-cal{display:grid;grid-template-rows:repeat(7,13px);grid-auto-flow:column;grid-auto-columns:13px;gap:3px;overflow-x:auto;padding:2px;}
.tzp-cal em{font:normal 10px ui-monospace,monospace;color:var(--ink3,#626973);line-height:13px;}
.tzp-cal i,.tzp-scale i{display:block;width:13px;height:13px;border-radius:3px;background:var(--tzp-hole);}
.tzp-scale{display:inline-flex;align-items:center;gap:3px;font-size:12px;color:var(--ink3,#626973);}
.tzp-cal i.fut{background:none;}
.tzp-home [data-l="1"]{--l:var(--tzp-g1);}.tzp-home [data-l="2"]{--l:var(--tzp-g2);}.tzp-home [data-l="3"]{--l:var(--tzp-g3);}.tzp-home [data-l="4"]{--l:var(--tzp-g4);}
.tzp-cal i[data-l]:not([data-l="0"]),.tzp-scale i[data-l]:not([data-l="0"]){background:var(--l);}
.tzp-cal i.today{box-shadow:0 0 0 2px var(--ink,#17191c);}
.tzp-jmap{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;}
@media(max-width:520px){.tzp-jmap{grid-template-columns:repeat(6,1fr);}}
.tzp-jz{aspect-ratio:1.45;border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:6px;background:var(--parchment,#fff);color:var(--ink2,#3f444b);font:500 12.5px ui-monospace,'IBM Plex Mono',monospace;cursor:pointer;padding:0;}
.tzp-jz.f0,.tzp-sw.f0{background:var(--tzp-g4);color:#fff;border-color:transparent;}
.tzp-jz.f1{background:var(--tzp-g3);color:var(--ink,#17191c);border-color:transparent;}
.tzp-jz.f2,.tzp-sw.f2{background:var(--tzp-g2);color:var(--ink,#17191c);border-color:transparent;}
.tzp-jz.f3{background:var(--tzp-g1);color:var(--ink,#17191c);border-color:transparent;}
:root[data-tz-mode="dark"] .tzp-jz.f0,:root[data-tz-mode="dark"] .tzp-jz.f1{color:#17191c;}
.tzp-jz.stale,.tzp-sw.stale{box-shadow:inset 0 0 0 2px var(--tzp-warm);color:var(--tzp-warm);border-color:transparent;}
.tzp-jz.no{opacity:.5;}
.tzp-jz:hover,.tzp-jz:focus-visible{outline:2px solid var(--ink,#17191c);outline-offset:1px;}
.tzp-sw{display:inline-block;width:10px;height:10px;border-radius:2px;vertical-align:-1px;margin-right:3px;}
.tzp-weak{display:grid;}
.tzp-wrow{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--border,rgba(0,0,0,.12));flex-wrap:wrap;}
.tzp-wref{min-width:150px;font-size:14px;}
.tzp-wref b{font-weight:600;}
.tzp-wtags{flex:1;display:flex;gap:5px;flex-wrap:wrap;}
.tzp-wdue{font-size:12.5px;color:var(--ink3,#626973);white-space:nowrap;}
.tzp-wdue.now{color:var(--ink,#17191c);font-weight:600;}
.tzp-due{font-size:13.5px;}
.tzp-ready{display:grid;gap:3px;background:var(--parchment2,rgba(0,0,0,.04));border-radius:10px;padding:8px 10px;font-size:13.5px;}
.tzp-tag{font-size:12px;border-radius:10px;padding:2px 8px;background:var(--parchment2,#ecece8);color:var(--ink2,#3f444b);}
.tzp-tag.dark{background:var(--ink,#17191c);color:var(--parchment,#fff);}
.tzp-tblw{overflow-x:auto;}
.tzp-tbl{width:100%;border-collapse:collapse;font-size:13.5px;}
.tzp-tbl th{text-align:left;font-weight:500;color:var(--ink3,#626973);font-size:12.5px;padding:5px 6px;border-bottom:1px solid var(--border,rgba(0,0,0,.12));}
.tzp-tbl td{padding:6px;border-bottom:1px solid var(--border,rgba(0,0,0,.12));white-space:nowrap;}
.tzp-tbl td:nth-child(3){white-space:normal;}
.tzp-tbl .n{text-align:right;}
.tzp-tbl td.n{font-family:ui-monospace,'IBM Plex Mono',monospace;font-size:12.5px;}
@media(max-width:520px){.tzp-hframe{padding:10px 8px 30px;}.tzp-tbl th:nth-child(3),.tzp-tbl td:nth-child(3){display:none;}}
@media print{.tzp-home{display:none!important;}}
`;
  document.head.appendChild(st);
}

/* ── wiring ──────────────────────────────────────────────────────────────── */
let wired = false;
function init(c) {
  cfg = Object.assign(cfg, c || {});
  // pr15: Puzzles (Q) has its own entry now, so it gets the app's hooks (map, who, goVerse, keys) at start-up, not only once Practice has been opened
  if (window.TehfizPuzzles) { pzInit = false; puzzles(); }
  if (cfg.sync) syncSoon(false);   // pr17: anything practised offline goes up soon after start-up
  if (wired) return; wired = true;
  document.addEventListener('click', onClick, true);
  // pr13: a tap outside the ⚙ panel closes it (and reveals nothing)
  document.addEventListener('pointerdown', (e) => {
    swallow = false;
    if (!on || !panOpen || (e.target.closest && e.target.closest('#tzpTop,#tzqPick'))) return;
    panOpen = false; mountBars(); swallow = true;
  }, true);
  document.addEventListener('pointerdown', onDown, true);
  // No focus ring on a tapped word (the teacher app's words take focus).
  document.addEventListener('mousedown', (e) => { if (on && e.target.closest && e.target.closest('.mushaf-page .qcf-word')) e.preventDefault(); }, true);
  document.addEventListener('pointerup', onUp, true);
  document.addEventListener('pointercancel', onUp, true);
  document.addEventListener('contextmenu', (e) => { if (on && e.target.closest && e.target.closest('.mushaf-page')) e.preventDefault(); }, true);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', () => { if (on && document.body.classList.contains('tzp-compact') !== compact()) mountBars(); });
  document.addEventListener('scroll', () => { if (on && ex === 'spot') backSoon(); }, { capture: true, passive: true });
  window.addEventListener('resize', () => { if (on && ex === 'spot') backSoon(); });
  window.addEventListener('resize', () => { if (on) placeBars(); });
}

/* pr19: the progress report's practice line, from this device: days with 5+ minutes
   in the last 30, and spots ready for the teacher (the viewer) */
function summary() {
  const now = Date.now(), from = dayStart(now - 29 * 864e5), per = new Map();
  logEntries().forEach((x) => { if ((x.kind === 'practice' || x.kind === 'spot') && x.at >= from) { const d = dayStart(x.at); per.set(d, (per.get(d) || 0) + (+x.secs || 0)); } });
  const days = [...per.values()].filter((v) => v >= 300).length;
  const st = spotStats(); let ready = 0;
  Object.values(st).forEach((x) => { if (x && x.st === 'ready') ready++; });
  return { days, any: per.size > 0, ready };
}
function reportLine(s, you) {
  if (!s || (!s.any && !s.ready)) return '';
  const bits = [(s.days ? 'Practised ' + s.days + ' day' + (s.days === 1 ? '' : 's') : 'Practised, but no day of 5+ minutes,') + ' in the last 30'];
  if (s.ready) bits.push(s.ready + ' spot' + (s.ready === 1 ? '' : 's') + ' ready ' + (you ? 'for your teacher to check' : 'to check'));
  return bits.join(' · ');
}
/* pr21: for the student app's Today screen (student/today.js). due(): the weak spots due today, most needed
   first, and when the next one comes; startDue(): the Spot drill over them. */
const dueList = () => { const today = dayStart(Date.now()), all = weakTop(600); return { today: all.filter((c) => c.due <= today), later: all.filter((c) => c.due > today) }; };
function due() {
  const x = dueList();
  return { n: x.today.length, each: WEAK_N, next: x.later.length ? x.later[0].due : null,
    list: x.today.map((c) => { const v = verseFromAbs(Math.floor(c.key / 1000)); return { s: v.surah, a: v.ayah, pos: c.key % 1000 || 1 }; }) };
}
function startDue() { if (cfg && cfg.off && cfg.off()) return false; const r = weakRange(dueList().today.slice(0, WEAK_N)); if (!r) return false; if (chooserOpen) closeChooser(); startSpot(r); return on; }
/* pr22: the teacher's own practice, for TehfizCloud (a student's goes through cfg.sync). */
const ownData = {
  spots: () => { cfg.who(); return localStorage.getItem(keyFor_(K_SPOTS)) || ''; },
  setSpots: (v) => { localStorage.setItem(keyFor_(K_SPOTS), v || '{}'); changed(); redrawHome(); },
  log: () => { const o = {}; logEntries().forEach((x) => { const y = { ...x }; delete y.who; o[runId(x)] = y; }); return JSON.stringify(o); },
  setLog: (v) => {
    const me = cfg.who(), mine = Object.values(JSON.parse(v || '{}')).map((x) => ({ ...x, who: me })), ids = new Set(logEntries());
    let arr = JSON.parse(localStorage.getItem(K_LOG) || '[]'); const keep = new Set([...ids].map((x) => JSON.stringify(x)));
    arr = arr.filter((x) => !keep.has(JSON.stringify(x))).concat(mine).sort((a, b) => a.at - b.at);
    localStorage.setItem(K_LOG, JSON.stringify(arr.slice(-LOG_MAX))); changed(); redrawHome();
  },
};

window.TehfizPractice = {
  own: ownData,
  due, startDue, syncNow: () => { syncT = 0; return syncPractice().catch(() => null); },
  summary, reportLine,
  init, open, close, start, startSpot, chooser,
  isOpen: () => on,
  toggle: () => { if (cfg && cfg.off && cfg.off()) return; if (chooserOpen) { closeChooser(); return; } if (window.TehfizPuzzles && TehfizPuzzles.closeHome) TehfizPuzzles.closeHome(); chooser(); },
  _sync: (f) => syncPractice(f !== false),   // pr17: tests
  home: chooser, closeHome: () => { if (chooserOpen) closeChooser(); }, homeOpen: () => chooserOpen,
  _weak: () => weakTop(WEAK_N).map((c) => [c.key, +c.score.toFixed(3), c.tags]),
  labelFor,
  version: VERSION,
  _pool: () => SP && SP.pool.map((c) => [c.key, +c.w.toFixed(3), c.why]),
  _state: () => ({ on, ex, range, cursor, hints: hints.size, peeks: peeks.size, finished, chooser: chooserOpen,
    spot: SP && { key: SP.key, open: SP.open, n: SP.n, knew: SP.knew, needed: SP.needed, why: SP.why, cueFrom: SP.cueFrom, showTo: SP.showTo, pool: SP.pool.length } }),   // for tests
};
})();
